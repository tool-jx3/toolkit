/** 鏡頭：照角度算出眼睛在哪裡、一個點拍在畫面的哪裡，再把整個標題剛好框住。 */
import type { Built, Vec } from './build';
import type { TitleDoc } from './doc';

export type Cam = TitleDoc['cam'];
export interface Eye {
  at: Vec;
  /** 畫面的右、上、前（單位向量） */
  right: Vec;
  up: Vec;
  ahead: Vec;
  far: number;
}
export interface Frame {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const RAD = Math.PI / 180;
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const blend = (a: Vec, b: Vec, k: number): Vec => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
/** 繞著 axis 轉 */
const spin = (v: Vec, axis: Vec, deg: number): Vec => {
  const a = deg * RAD;
  const c = cross(axis, v);
  const k = dot(axis, v) * (1 - Math.cos(a));
  return [0, 1, 2].map(
    (i) =>
      (v[i] as number) * Math.cos(a) + (c[i] as number) * Math.sin(a) + (axis[i] as number) * k,
  ) as unknown as Vec;
};

/** 仰角是正的＝從下面往上看；離多遠跟著標題的寬度，兩端的傾斜才會一樣 */
export function eyeOf(cam: Cam, { low, high }: Pick<Built, 'low' | 'high'>, yaw = 0): Eye {
  const aim: Vec = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, Math.min(0, high[2])];
  const half = Math.max((high[0] - low[0]) / 2, (high[1] - low[1]) * 0.75, 4);
  const dist = (half * 1.15) / Math.tan((Math.max(1, cam.fov) * RAD) / 2) + Math.max(0, high[2]);
  const p = cam.pitch * RAD;
  const y = (cam.yaw + yaw) * RAD;
  const out: Vec = [Math.sin(y) * Math.cos(p), -Math.sin(p), Math.cos(y) * Math.cos(p)];
  const at = blend(aim, out, dist);
  let ahead: Vec = [-out[0], -out[1], -out[2]];
  let right = unit(cross(ahead, [0, 1, 0]));
  let up = cross(right, ahead);
  ahead = spin(ahead, right, cam.tilt);
  up = spin(up, right, cam.tilt);
  right = spin(right, ahead, cam.roll);
  up = spin(up, ahead, cam.roll);
  return { at, right, up, ahead, far: dist };
}
/** 畫面上的位置（離中心多遠，距離 1 的地方）與深度 */
export function project(eye: Eye, x: number, y: number, z: number): [number, number, number] {
  const v: Vec = [x - eye.at[0], y - eye.at[1], z - eye.at[2]];
  const d = dot(v, eye.ahead);
  const k = Math.max(0.01, d);
  return [dot(v, eye.right) / k, dot(v, eye.up) / k, d];
}
export function frameOf(built: Built, eyes: readonly Eye[]): Frame {
  const f: Frame = { left: 9e9, right: -9e9, top: -9e9, bottom: 9e9 };
  for (const eye of eyes)
    for (const { faces, hull } of built.pieces)
      for (const list of [faces.pos, hull])
        for (let i = 0; i < list.length; i += 3) {
          const [x, y] = project(
            eye,
            list[i] as number,
            list[i + 1] as number,
            list[i + 2] as number,
          );
          if (x < f.left) f.left = x;
          if (x > f.right) f.right = x;
          if (y < f.bottom) f.bottom = y;
          if (y > f.top) f.top = y;
        }
  return f.right > f.left ? f : { left: -1, right: 1, top: 0.3, bottom: -0.3 };
}
const RATIO = { fit: 0, '1:1': 1, '16:9': 16 / 9, '4:3': 4 / 3, '3:1': 3, '9:16': 9 / 16 } as const;
/** 四周留白（含外圈、發光、影子），再補成選的比例 */
export function padFrame(
  f: Frame,
  d: Pick<TitleDoc, 'aspect' | 'pad' | 'ring' | 'glow' | 'shadow'>,
): Frame {
  const w = f.right - f.left;
  const more = w * (0.004 + d.pad / 100 + d.ring / 1000 + d.glow / 1200 + d.shadow / 1400);
  let hw = w / 2 + more;
  let hh = (f.top - f.bottom) / 2 + more;
  const a = RATIO[d.aspect];
  if (a) {
    if (hw / hh < a) hw = hh * a;
    else hh = hw / a;
  }
  const [cx, cy] = [(f.left + f.right) / 2, (f.top + f.bottom) / 2];
  return { left: cx - hw, right: cx + hw, top: cy + hh, bottom: cy - hh };
}
export const ratioOf = (f: Frame): number => (f.right - f.left) / (f.top - f.bottom);

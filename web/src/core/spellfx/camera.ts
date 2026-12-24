/** 鏡頭：繞著特效看 */
import { add, cross, dot, times } from './math';
import type { Camera, Vec3 } from './types';

export interface View {
  right: Vec3;
  up: Vec3;
  /** 從特效指向鏡頭 */
  eye: Vec3;
  /** 畫面高度等於幾公分 */
  span: number;
  /** 畫面正中央對著哪裡 */
  at: Vec3;
  perspective: number;
  aspect: number;
  /** 畫面高度幾個像素（太細的線要加寬） */
  height: number;
  shift: readonly [number, number];
}
export const FRONT: Camera = { yaw: 0.45, pitch: 0.32, zoom: 1, flat: false, x: 0, y: 0 };
export const MAX_PITCH = 1.55;

export function viewOf(
  cam: Camera,
  spell: { span: number; focus: number },
  width: number,
  height: number,
): View {
  const c = Math.cos(cam.yaw);
  const s = Math.sin(cam.yaw);
  const a = Math.cos(cam.pitch);
  const b = Math.sin(cam.pitch);
  return {
    right: [c, s, 0],
    up: [s * b, -c * b, a],
    eye: [-s * a, c * a, b],
    span: (spell.span / cam.zoom) * Math.max(1, (height / width) * 0.93),
    at: [0, 0, spell.focus],
    perspective: cam.flat ? 0 : 0.64 / cam.zoom,
    aspect: width / height,
    height,
    shift: [cam.x, cam.y],
  };
}
/** 空間裡的一點 → 畫面（−1～1，y 朝上）；在鏡頭後面回傳 null */
export function project(v: View, p: Vec3): readonly [number, number] | null {
  const q = add(p, v.at, -1);
  const w = 1 - (dot(q, v.eye) * v.perspective) / v.span;
  if (w < 0.05) return null;
  return [
    (2 * dot(q, v.right)) / (v.span * v.aspect * w) + v.shift[0] / v.aspect,
    (2 * dot(q, v.up)) / (v.span * w) + v.shift[1],
  ];
}
/** 畫面上的一點打在水平面 z 上的哪裡；看不到那個平面時 null */
export function pick(v: View, x: number, y: number, z: number): Vec3 | null {
  const px = ((x - v.shift[0] / v.aspect) * v.aspect) / 2;
  const py = (y - v.shift[1]) / 2;
  const side = add(times(v.right, px), v.up, py);
  /* 起點在 at ＋ side × span，往畫面裡走 side × perspective − eye */
  const way = add(times(side, v.perspective), v.eye, -1);
  if (Math.abs(way[2]) < 1e-4) return null;
  const start = add(v.at, side, v.span);
  const t = (z - start[2]) / way[2];
  if (v.perspective > 0 && t < -v.span / v.perspective) return null;
  return add(start, way, t);
}
/** 換到這一層自己的方向來看（整層轉過的時候） */
export function localView(
  v: View,
  axes: readonly [Vec3, Vec3, Vec3],
): Pick<View, 'right' | 'up' | 'eye'> {
  const into = (d: Vec3): Vec3 => [dot(d, axes[0]), dot(d, axes[1]), dot(d, axes[2])];
  const right = into(v.right);
  const up = into(v.up);
  return { right, up, eye: cross(right, up) };
}

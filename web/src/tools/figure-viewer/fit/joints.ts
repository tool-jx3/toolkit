/** 裝骨架用的點（規格 3.10）：使用者可以拖的，和從這些點算出來的整副骨架。純計算 */
import type { P3 } from './grid';

export const POINTS = [
  'head',
  'neck',
  'hips',
  'leftUpperArm',
  'leftLowerArm',
  'leftHand',
  'leftTip',
  'rightUpperArm',
  'rightLowerArm',
  'rightHand',
  'rightTip',
  'leftUpperLeg',
  'leftLowerLeg',
  'leftFoot',
  'leftToes',
  'rightUpperLeg',
  'rightLowerLeg',
  'rightFoot',
  'rightToes',
] as const;
export type PointId = (typeof POINTS)[number];
export type Points = Record<PointId, P3>;
/** 模型怎麼站：躺著、背對的要先轉；身高是公分 */
export interface Stand {
  /** 往前翻幾個 90° */
  tip: number;
  /** 往左轉幾個 90° */
  yaw: number;
  tall: number;
}
/** 裝好的骨架：模型怎麼站、關節在哪裡（公尺） */
export interface Fit extends Stand {
  points: Points;
}
export const TALL = { min: 50, max: 250 } as const;
export const POINT_LABEL: Record<PointId, string> = {
  head: '下巴後面',
  neck: '脖子下端',
  hips: '骨盆',
  leftUpperArm: '左肩',
  leftLowerArm: '左手肘',
  leftHand: '左手腕',
  leftTip: '左手指尖',
  rightUpperArm: '右肩',
  rightLowerArm: '右手肘',
  rightHand: '右手腕',
  rightTip: '右手指尖',
  leftUpperLeg: '左大腿根',
  leftLowerLeg: '左膝蓋',
  leftFoot: '左腳踝',
  leftToes: '左腳掌',
  rightUpperLeg: '右大腿根',
  rightLowerLeg: '右膝蓋',
  rightFoot: '右腳踝',
  rightToes: '右腳掌',
};
/** 點和點之間畫的線 */
export const LINES: readonly (readonly [PointId, PointId])[] = [
  ['head', 'neck'],
  ['neck', 'hips'],
  ...(['left', 'right'] as const).flatMap((s): [PointId, PointId][] => [
    ['neck', `${s}UpperArm`],
    [`${s}UpperArm`, `${s}LowerArm`],
    [`${s}LowerArm`, `${s}Hand`],
    [`${s}Hand`, `${s}Tip`],
    ['hips', `${s}UpperLeg`],
    [`${s}UpperLeg`, `${s}LowerLeg`],
    [`${s}LowerLeg`, `${s}Foot`],
    [`${s}Foot`, `${s}Toes`],
  ]),
];
export const twinOf = (id: PointId): PointId | null =>
  id.startsWith('left')
    ? (id.replace('left', 'right') as PointId)
    : id.startsWith('right')
      ? (id.replace('right', 'left') as PointId)
      : null;

const mix = (a: P3, b: P3, t: number): P3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
/** 每根骨頭從哪裡開始（VRM 標準骨架的名字） */
export function bonesFrom(p: Points): Map<string, P3> {
  const out = new Map<string, P3>([
    ['hips', p.hips],
    ['spine', mix(p.hips, p.neck, 0.2)],
    ['chest', mix(p.hips, p.neck, 0.47)],
    ['upperChest', mix(p.hips, p.neck, 0.72)],
    ['neck', p.neck],
    ['head', p.head],
  ]);
  for (const s of ['left', 'right'] as const) {
    const arm = p[`${s}UpperArm`];
    /* 鎖骨：從胸口上面、脖子旁邊開始 */
    const root = mix(p.hips, p.neck, 0.93);
    out.set(`${s}Shoulder`, [root[0] + (arm[0] - root[0]) * 0.22, root[1], root[2]]);
    out.set(`${s}UpperArm`, arm);
    out.set(`${s}LowerArm`, p[`${s}LowerArm`]);
    out.set(`${s}Hand`, p[`${s}Hand`]);
    out.set(`${s}UpperLeg`, p[`${s}UpperLeg`]);
    out.set(`${s}LowerLeg`, p[`${s}LowerLeg`]);
    out.set(`${s}Foot`, p[`${s}Foot`]);
    out.set(`${s}Toes`, p[`${s}Toes`]);
  }
  return out;
}
/** 壞掉的存檔：缺一點就不算 */
export function pointsOf(raw: unknown): Points | null {
  if (!raw || typeof raw !== 'object') return null;
  const out = {} as Points;
  for (const id of POINTS) {
    const v = (raw as Record<string, unknown>)[id];
    if (!Array.isArray(v) || v.length !== 3) return null;
    if (!v.every((n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 10))
      return null;
    out[id] = [v[0], v[1], v[2]];
  }
  return out;
}
export function fitOf(raw: unknown): Fit | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const points = pointsOf(r.points);
  if (!points) return null;
  const quarter = (v: unknown): number => (typeof v === 'number' ? Math.trunc(v) & 3 : 0);
  const tall = typeof r.tall === 'number' && Number.isFinite(r.tall) ? r.tall : 165;
  return {
    tip: quarter(r.tip),
    yaw: quarter(r.yaw),
    tall: Math.max(TALL.min, Math.min(TALL.max, tall)),
    points,
  };
}

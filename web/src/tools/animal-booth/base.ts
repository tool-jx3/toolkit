/** 玩偶的骨架與身體的基本形狀：頭、身體、手、腳。衣服照這些形狀往外長。 */
import {
  egg,
  type Field,
  grown,
  half,
  moved,
  type P3,
  place,
  type Shape,
  spin,
  stick,
  union,
} from '@/core/sdf';
import { pair, puff } from './kit';

/** 每根骨頭在上一層的位置（玩偶站好、手垂下時） */
export const JOINTS = {
  /** 腳底是 0 */
  body: [0, 2.35, 0],
  head: [0, 5.15, 0],
  arm: [2.55, 4.35, 0.2],
  leg: [1.8, 0.2, 0.15],
  tail: [0, 0.9, -2.9],
  skirt: [0, 2.3, 0],
  wing: [0, 3.5, -2.6],
} as const satisfies Record<string, P3>;

/* ---------- 頭（原點在脖子，中心在 y＝4.6） ---------- */
export const HEAD_AT: P3 = [0, 4.6, 0];
export const HEAD_R: P3 = [6.25, 5.3, 5.35];
export const headShapes: readonly Shape[] = [
  puff(HEAD_AT, HEAD_R, 2.2),
  pair(egg([2.7, 3.1, 1.1], [3.9, 3.4, 4.2])),
];
export const HEAD_K = 2.4;
export const headSolid = union(headShapes, HEAD_K);
/** 從頭的中心往這個方向（度；az＝0 是正面、90 是玩偶的左邊）走到表面 */
export function onHead(az: number, el: number, out = 0): P3 {
  const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180];
  const d: P3 = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  let t = 3;
  for (let i = 0; i < 40; i++)
    t -= headSolid.f(HEAD_AT[0] + d[0] * t, HEAD_AT[1] + d[1] * t, HEAD_AT[2] + d[2] * t);
  return [
    HEAD_AT[0] + d[0] * (t + out),
    HEAD_AT[1] + d[1] * (t + out),
    HEAD_AT[2] + d[2] * (t + out),
  ];
}
/** 把形狀放到頭的表面：形狀的 +z 朝外、+y 朝上 */
export function stickOn(s: Shape, az: number, el: number, out = 0, roll = 0, size = 1): Shape {
  const q = spin(-el, az, roll);
  return place({ p: onHead(az, el, out), q, s: size }, s);
}

/* ---------- 身體（原點在骨盆，y 從 -0.7 到 6.6） ---------- */
export const bodyShapes: readonly Shape[] = [
  egg([0, 2.05, 0.1], [3.7, 3.05, 3.3]),
  egg([0, 4.3, 0], [2.7, 2.1, 2.4]),
];
export const BODY_K = 1.6;
export const bodySolid = union(bodyShapes, BODY_K);
/** 身體往外長 t，只留 low 到 high */
export function torso(t: number, low: number, high: number, flare = 0): Shape {
  const s = bodySolid;
  return {
    f: (x, y, z) => {
      const d = s.f(x, y, z) - t - (flare ? flare * Math.max(0, 1 - (y - low) / 1.6) : 0);
      const e = Math.max(low - y, y - high) + 0.18;
      return Math.max(d + 0.18, e) > 0 && d + 0.18 > 0 && e > 0
        ? Math.hypot(d + 0.18, e) - 0.18
        : Math.max(d, e - 0.18);
    },
    at: s.at,
    r: s.r + t + flare,
  };
}

/* ---------- 手（原點在肩膀，往 -y 長） ---------- */
export const ARM_LENGTH = 3.7;
export const armShapes: readonly Shape[] = [
  stick([0, 0, 0], [0, -2.7, 0.05], 0.95, 1.2),
  egg([0, -2.75, 0.1], [1.3, 1.3, 1.3]),
];
/** 袖子：從肩膀到 -to；t＝比手厚多少，bell＝袖口多張開 */
export function sleeve(to: number, t = 0.24, bell = 0): Shape {
  return {
    f: (x, y, z) => {
      const v = Math.min(1, Math.max(0, -y / 2.7));
      const w = Math.min(1, Math.max(0, -y / to));
      const r = 0.95 + 0.27 * v + t + bell * w * w;
      const d = Math.hypot(x, z) - r;
      const e = Math.max(-to - y, y - 0.0) + 0.16;
      const top = Math.hypot(x, Math.max(0, y), z) - r;
      if (y > -0.2) return top * 0.92;
      return (
        (d + 0.16 > 0 && e > 0 ? Math.hypot(d + 0.16, e) - 0.16 : Math.max(d, e - 0.16)) *
        (bell ? 0.8 : 0.95)
      );
    },
    at: [0, -to / 2, 0],
    r: to / 2 + 1.4 + t + bell,
  };
}

/* ---------- 腳（原點在大腿根，腳底 y＝-2.55） ---------- */
export const FOOT_Y = -2.55;
export const legShapes: readonly Shape[] = [
  stick([0, 0.3, 0], [0, -1.1, 0], 1.55, 1.5),
  egg([0, -1.35, 0.7], [1.62, 1.3, 2.15]),
];
export const legSolid: Shape = {
  ...union(legShapes, 1),
  f: (
    (s: Shape, floor: Field): Field =>
    (x, y, z) =>
      Math.max(s.f(x, y, z), floor(x, y, z))
  )(union(legShapes, 1), half([0, -1, 0], -FOOT_Y)),
};
/** 褲管：從大腿根到腳底上面 low */
export function trouser(low: number, t = 0.24, wide = 0): Shape {
  const len = -FOOT_Y - low;
  return {
    f: (x, y, z) => {
      const w = Math.min(1, Math.max(0, -y / len));
      // 腳背往前凸，褲管跟著腳的形狀走，前面稍微高一點露出腳尖
      const d = Math.min(
        legSolid.f(x, y, z) - t - wide * w,
        Math.hypot(x, Math.max(0, y), z) - 1.62 - t - wide * w,
      );
      const e = -len - y + Math.max(0, z - 1.2) * 0.35 + 0.16;
      return (d + 0.16 > 0 && e > 0 ? Math.hypot(d + 0.16, e) - 0.16 : Math.max(d, e - 0.16)) * 0.9;
    },
    at: [0, -len / 2 + 0.6, 0.4],
    r: len / 2 + 2.6 + t + wide,
  };
}
export const fat = (list: readonly Shape[], t: number): Shape[] => list.map((s) => grown(s, t));
/** 轉一轉再放 */
export const put = (s: Shape, p: P3, x = 0, y = 0, z = 0, k = 1): Shape =>
  moved(s, p, spin(x, y, z), k);

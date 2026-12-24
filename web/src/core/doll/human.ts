/**
 * 人體的外形（規格 3.12）：用 `core/sdf` 把骨架外面的肌肉、脂肪融成一整塊平滑的身體，全部是本站自己定的形狀。
 * 先擺成手張開的樣子做一次（貼著身體的手才不會黏住），再由 `skin.ts` 跟著關節彎。
 */
import { Quaternion, Vector3 } from 'three';
import {
  egg,
  type Field,
  type Frame,
  type Hoop,
  type Mesh,
  meshSolids,
  minus,
  moved,
  type P3,
  place,
  type Shape,
  type Solid,
  spin,
  stick,
  toWorld,
  tube,
} from '@/core/sdf';
import {
  type Body,
  type Fingers,
  fingerBones,
  type Joint,
  type Metrics,
  metricsOf,
  type Placement,
  placeJoints,
  SIDES,
  type Side,
  signOf,
  zeroJoints,
} from './skeleton';
import { bindSkin, type Fields, flipSkin, type Skin } from './skin';

/** 做身體時的姿勢：手張開、腳分開一點 */
export const BIND_ARM = 38;
export const BIND_LEG = 8;
export function bindPose(m: Metrics): Placement {
  const j = zeroJoints();
  for (const s of SIDES) {
    j[`arm${s}`] = [0, 0, BIND_ARM];
    j[`thigh${s}`] = [0, 0, BIND_LEG];
  }
  return placeJoints(m, j, m.rest.hips);
}

/** 一層一層的形狀大概多粗：肌肉、脂肪、骨頭各自推多少 */
interface Build {
  /** 肌肉 0～2，1＝標準 */
  mus: number;
  /** 脂肪 0～2，1＝標準 */
  fat: number;
  bust: number;
  limb: number;
  shoulder: number;
  chest: number;
  waist: number;
  hip: number;
}
const buildOf = (b: Body): Build => ({
  mus: b.muscle / 100,
  fat: b.fat / 100,
  bust: b.bust / 100,
  limb: b.limb / 100,
  shoulder: b.shoulder / 100,
  chest: b.chest / 100,
  waist: b.waist / 100,
  hip: b.hip / 100,
});
/** 前後不會跟左右一樣寬那麼多 */
const depth = (k: number) => 0.35 + 0.65 * k;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 往外推 o 公分 */
const thicker = (list: readonly Hoop[], o: number): Hoop[] =>
  list.map(([y, w, f, b, x]) => [y, Math.max(0.6, w + o), f + o, b - o, x ?? 0]);

type Add = (shape: Shape, k: number, group?: number) => void;

function torso(b: Build, add: Add): void {
  const { mus, fat, hip, waist, chest, shoulder } = b;
  const top = 0.45 * chest + 0.55 * shoulder;
  const soft = Math.max(0, fat - 1);
  const lean = Math.max(0, 1 - fat);
  const [hd, wd, cd] = [depth(hip), depth(waist), depth(chest)];
  /* 從胯下到脖子一條；高度從骨盆的關節算 */
  add(
    tube([
      [-12.5, 3.4 * hip, 4.0, -4.6 * hd],
      [-9.5, 9.4 * hip, 6.4 * hd, -8.2 * hd],
      [-5.5, 13.8 * hip + soft * 1.5, 8.2 * hd + soft, -9.6 * hd - soft * 1.4],
      [-1, 14.6 * hip + soft * 2.4, 8.9 * hd + soft * 2.4, -9.8 * hd - soft * 1.8],
      [4, 14.4 * mix(hip, waist, 0.3) + soft * 3.2, 8.9 * hd + soft * 4, -8.6 * hd - soft * 1.8],
      [
        9,
        13.4 * mix(hip, waist, 0.7) + soft * 4.2 - lean * 0.5,
        8.5 * mix(hd, wd, 0.7) + soft * 5.2 - lean,
        -7.2 * wd - soft * 2,
      ],
      [
        14,
        12.5 * waist + soft * 4.4 - lean * 0.6,
        8.2 * wd + soft * 5 - lean,
        -6.9 * wd - soft * 2.2,
      ],
      [
        19,
        12.9 * mix(waist, chest, 0.3) + soft * 3.6 - lean * 0.4,
        8.5 * mix(wd, cd, 0.3) + soft * 4 - lean * 0.6,
        -7.7 * wd - soft * 2,
      ],
      [
        25,
        14.0 * mix(waist, chest, 0.7) + soft * 2.4,
        9.6 * mix(wd, cd, 0.7) + soft * 2.6,
        -8.8 * cd - soft * 1.6,
      ],
      [31, 14.9 * chest + soft * 1.6, 10.2 * cd + soft * 1.6, -9.7 * cd - soft * 1.4],
      [37, 15.3 * chest + soft * 1.2, 10.0 * cd + soft * 0.8, -10.1 * cd - soft * 1.2],
      [42.5, 15.6 * top + soft, 8.6 * cd + soft * 0.5, -9.6 * cd - soft],
      [46.5, 13.0 * top, 6.4 * cd, -8.2 * cd],
      [49.5, 8.0 * top, 4.8, -6.8],
      [52.5, 4.6, 3.4, -5.6],
    ]),
    0,
  );
  const front = 9.8 * cd + soft * 1.1;
  const rear = -9.9 * cd - soft * 1.3;
  for (const s of [1, -1]) {
    /* 肩膀：把手臂接到身上，手舉起來也不會斷 */
    add(egg([14.6 * s * shoulder, 45.4, -0.8], [5.4, 4.6, 5.4 * depth(b.limb)]), 4);
    /* 斜方肌、鎖骨、肩胛 */
    add(
      stick([2.4 * s, 56, -3], [14.6 * s * shoulder, 47.6, -2], 1.9 + 0.7 * mus, 1.7 + 0.8 * mus),
      5,
    );
    add(
      stick([1.8 * s, 46.2, 4.7 * cd], [14.4 * s * shoulder, 48.2, 1.4], 0.7, 0.8),
      1.6 + soft * 2 + mus * 0.5,
    );
    add(
      moved(
        egg([0, 0, 0], [4.8, 6.8, 2]),
        [7.8 * s * top, 37, rear + 2.3 - 0.4 * mus],
        spin(4, 0, 10 * s),
      ),
      3.5,
    );
    /* 胸肌、闊背肌 */
    add(
      moved(
        egg([0, 0, 0], [7.8 * chest, 6.4, 2.4]),
        [7.2 * s * chest, 36.8, front - 3.6 + 0.75 * mus],
        spin(8, 16 * s, 8 * s),
      ),
      3.6 - lean,
    );
    if (b.bust > 0) {
      const r = 3.4 + 3.2 * b.bust;
      add(
        moved(
          egg([0, 0, 0], [r * 1.08, r, r * 0.92]),
          [7.4 * s * chest, 33.4 - b.bust, front - r * 0.92 + 0.3 + b.bust * 3.4],
          spin(4, 12 * s),
        ),
        4,
      );
    }
    add(
      moved(
        egg([0, 0, 0], [3.2 + 0.9 * mus, 11, 4.8 + 0.4 * mus]),
        [11.4 * s * chest + soft * s, 31, -3.8 * cd],
        spin(0, 0, -9 * s),
      ),
      4,
    );
    /* 屁股、腰側 */
    add(
      egg(
        [6.9 * s * hip, -6.4, -5.2 * hd - soft * 0.8],
        [6.7 * hip + soft, 7.4 + soft * 0.6, 4.9 * hd + 0.6 * mus + soft * 1.2],
      ),
      3,
    );
    add(egg([10.0 * s * hip, -2, 0.2], [4.8 * hip + soft * 1.4, 7.5, 7.0 * hd + soft]), 5);
    /* 腹肌兩條、背溝兩邊 */
    add(
      egg([3.2 * s, 17, 6.7 * wd + soft * 1.6 - lean], [3.2, 14, 1.0 + 0.75 * mus + lean * 0.5]),
      1.6 + soft * 3,
    );
    add(egg([3.3 * s, 20, -5.3 * wd - soft * 1.6], [3.0, 16, 1.5 + 0.7 * mus]), 2.4 + soft * 2);
  }
  if (soft > 0) add(egg([0, 6, 5 * wd + soft * 3], [10 * waist, 10, 5 + soft * 4]), 6);
}
const limbs = (b: Build): number => (b.mus - 1) * 0.55 + Math.max(-0.5, b.fat - 1) * 1.15;
function arm(b: Build, m: Metrics, s: Side, at: Placement, add: Add): void {
  const t = b.limb;
  const k = signOf(s);
  const { mus } = b;
  const soft = Math.max(0, b.fat - 1);
  const blur = 1.6 + soft * 1.5;
  const [u, f] = [m.upper, m.fore];
  const o = limbs(b);
  const top = put(at, `arm${s}`, add);
  const low = put(at, `fore${s}`, add);
  const T = (list: readonly Hoop[]): Hoop[] =>
    thicker(
      list.map(([y, w, a, c, x]) => [y, w * t, a * t, c * t, (x ?? 0) * k]),
      o,
    );
  top(
    tube(
      T([
        [1.5, 2.9, 3.2, -3.2, 0],
        [-0.06 * u, 3.7, 4.1, -4.1, 0.2],
        [-0.25 * u, 3.8, 4.2, -4.2, 0.2],
        [-0.55 * u, 3.4, 3.8, -3.9],
        [-0.85 * u, 3.3, 3.0, -3.2],
        [-0.98 * u, 3.1, 2.7, -2.8],
        [-1.06 * u, 2.7, 2.3, -2.5],
      ]),
      { end: 2.4 },
    ),
    3,
  );
  /* 三角肌、二頭肌、三頭肌 */
  top(
    egg(
      [0.9 * k * t, -0.17 * u, 0.1],
      [3.3 * t + 1.1 * mus + soft * 0.5, 0.25 * u, 3.7 * t + 1.0 * mus + soft * 0.6],
    ),
    2.6,
  );
  top(
    egg([-0.2 * k, -0.52 * u, 1.8 * t], [2.4 * t + 0.4 * mus, 0.27 * u, 1.5 * t + 1.05 * mus]),
    blur,
  );
  top(
    egg(
      [0.4 * k, -0.42 * u, -1.9 * t],
      [2.6 * t + 0.5 * mus, 0.29 * u, 1.6 * t + 0.95 * mus + soft * 0.6],
    ),
    blur,
  );
  top(egg([0, -u, -2.4 * t], [1.9 * t, 1.9, 1.5 * t]), 1.6);
  /* 腋下前後兩條：胸肌、闊背肌接到上臂 */
  const chest = put(at, 'chest', add);
  const inner = new Vector3(-0.6 * k, -0.2 * u, 0)
    .applyQuaternion(at[`arm${s}`].q)
    .add(at[`arm${s}`].p)
    .sub(at.chest.p);
  chest(stick([9 * k * b.chest, 19.5, 6 * depth(b.chest)], [inner.x, inner.y, 1.6], 3.0, 2.2), 3.4);
  chest(
    stick([10 * k * b.chest, 14.5, -5 * depth(b.chest)], [inner.x, inner.y, -1.6], 3.0, 2.2),
    3.4,
  );
  low(
    tube(
      T([
        [2, 2.8, 2.3, -2.5],
        [-0.02 * f, 3.2, 2.9, -2.9],
        [-0.1 * f, 3.5, 3.3, -3.1],
        [-0.3 * f, 3.3, 3.3, -2.9],
        [-0.6 * f, 2.5, 2.9, -2.4],
        [-0.85 * f, 1.95, 2.7, -2.4],
        [-1.0 * f, 1.85, 2.75, -2.5],
        [-1.1 * f, 1.7, 2.7, -2.5],
      ]).map(
        ([y, w, a, c, x], i) =>
          [
            y,
            w - (i > 4 ? o * 0.7 : 0),
            a - (i > 4 ? o * 0.7 : 0),
            c + (i > 4 ? o * 0.7 : 0),
            x,
          ] as const,
      ),
      { end: 1 },
    ),
    2.4,
  );
  /* 前臂外側與內側 */
  low(
    egg([1.3 * k * t, -0.2 * f, 1.1 * t], [1.6 * t + 0.8 * mus, 0.27 * f, 2.0 * t + 0.4 * mus]),
    blur,
  );
  low(egg([-1.3 * k * t, -0.25 * f, -0.4], [1.5 * t + 0.7 * mus, 0.27 * f, 2.2 * t]), blur);
  low(egg([1.1 * k, -0.97 * f, -2.0], [0.9, 1.0, 0.9]), 0.9);
}
function leg(b: Build, m: Metrics, s: Side, at: Placement, add: Add): void {
  const t = b.limb;
  const k = signOf(s);
  const { mus } = b;
  const soft = Math.max(0, b.fat - 1);
  const blur = 2.2 + soft * 1.5;
  const [u, f] = [m.thigh, m.shin];
  const o = limbs(b);
  const top = put(at, `thigh${s}`, add);
  const low = put(at, `shin${s}`, add);
  const T = (list: readonly Hoop[], push: number): Hoop[] =>
    thicker(
      list.map(([y, w, a, c, x]) => [y, w * t, a * t, c * t, (x ?? 0) * k]),
      push,
    );
  top(
    tube(
      T(
        [
          [6, 4.6, 5.0, -5.4, 1.6],
          [2, 6.6, 6.8, -7.2, 1.0],
          [-0.1 * u, 8.2, 8.2, -8.5, 0.4],
          [-0.3 * u, 7.7, 8.1, -7.9],
          [-0.6 * u, 6.2, 6.8, -6.5],
          [-0.86 * u, 4.7, 5.1, -5.2],
          [-0.98 * u, 4.2, 4.2, -4.5],
          [-1.05 * u, 3.8, 3.4, -4.0],
        ],
        o + soft * 0.9,
      ),
      { end: 3 },
    ),
    4,
  );
  top(egg([-2.6 * k * t, -0.16 * u, -0.4], [5.2 * t + soft, 0.22 * u, 6.2 * t + soft]), blur);
  /* 大腿前面、膝蓋內外的肌肉、大腿後面 */
  top(
    egg([0.9 * k, -0.48 * u, 3.6 * t], [3.7 * t + 0.7 * mus, 0.38 * u, 2.7 * t + 1.1 * mus]),
    blur,
  );
  top(
    egg([-2.7 * k * t, -0.82 * u, 2.6 * t], [1.8 * t + 0.5 * mus, 0.12 * u, 1.6 * t + 0.6 * mus]),
    blur,
  );
  top(
    egg([3.0 * k * t, -0.72 * u, 2.2 * t], [1.8 * t + 0.6 * mus, 0.16 * u, 2.0 * t + 0.5 * mus]),
    blur * 0.8,
  );
  top(
    egg([-0.4 * k, -0.55 * u, -3.4 * t], [3.9 * t + 0.5 * mus, 0.34 * u, 2.7 * t + 0.8 * mus]),
    blur,
  );
  low(egg([0, 0.6, 2.9 * t + soft * 0.4], [2.5 * t, 3.2, 1.7]), 2.2);
  low(
    tube(
      T(
        [
          [3, 3.6, 3.3, -3.8],
          [0, 4.2, 4.0, -4.4],
          [-0.08 * f, 4.4, 4.2, -4.8],
          [-0.25 * f, 4.6, 3.9, -5.4],
          [-0.5 * f, 3.8, 3.5, -4.5],
          [-0.75 * f, 2.75, 2.9, -3.4],
          [-0.92 * f, 2.55, 2.9, -3.3],
          [-1.05 * f, 2.6, 3.0, -3.4],
        ],
        o * 0.8,
      ),
      { end: 1.5 },
    ),
    2.4,
  );
  /* 小腿肚（內側低一點）、脛骨前面 */
  low(
    egg([-1.9 * k * t, -0.3 * f, -3.0 * t], [2.1 * t + 0.6 * mus, 0.22 * f, 2.3 * t + 0.8 * mus]),
    blur * 0.7,
  );
  low(
    egg([1.9 * k * t, -0.26 * f, -2.9 * t], [2.1 * t + 0.6 * mus, 0.2 * f, 2.2 * t + 0.8 * mus]),
    blur * 0.7,
  );
  low(
    egg([1.7 * k * t, -0.32 * f, 1.4 * t], [1.8 * t + 0.4 * mus, 0.27 * f, 2.0 * t + 0.3 * mus]),
    blur,
  );
}
/** 把形狀放到某個關節的座標裡 */
const put =
  (at: Placement, j: Joint, add: Add) =>
  (shape: Shape, k: number, group = 0): void =>
    add(place(frameOf(at[j]), shape), k, group);
const frameOf = ({ p, q }: { p: Vector3; q: Quaternion }, s = 1): Frame => ({
  p: [p.x, p.y, p.z],
  q: [q.x, q.y, q.z, q.w],
  s,
});

function neck(b: Build, at: Placement, add: Add): void {
  const n = put(at, 'neck', add);
  const w = 0.45 + 0.55 * b.limb + (b.mus - 1) * 0.12 + Math.max(0, b.fat - 1) * 0.18;
  n(
    tube(
      [
        [-7, 5.6 * w, 3.8, -5.6],
        [-2, 5.1 * w, 3.9, -4.9],
        [3, 4.8 * w, 4.4, -4.6],
        [8, 5.0 * w, 5.0, -5.0],
        [13, 3.8 * w, 3.4, -4.0],
      ],
      { end: 1.5 },
    ),
    3.2,
  );
  for (const s of [1, -1])
    n(stick([4.4 * s * w, 9.5, -1.2], [1.2 * s, -3.4, 4.4], 1.0 + 0.25 * b.mus, 0.8), 1.6);
}

/** 頭：沒有表情的臉，只有眉骨、眼窩、鼻子、嘴唇、耳朵 */
function head(b: Body, at: Placement, add: (s: Solid) => void): void {
  const h = b.head / 100;
  const round = Math.min(1, Math.max(0, (b.head - 125) / 80));
  const jaw = (a: number, c: number) => a + (c - a) * round;
  const wide = 1 + round * 0.14;
  const f = frameOf(at.head, h);
  const solid = (shape: Shape, k: number, mode: Solid['mode'] = 'add', group = 0) =>
    add({ ...place(f, squash(shape, wide)), k: k * h, mode, group, tone: 0 });
  const heavy = Math.max(0, b.fat / 100 - 1);
  solid(egg([0, 12.9, -0.9], [7.5, 9.0, 9.3]), 3);
  solid(egg([0, 8.6, -2.6], [6.6, 6.6, 7.2]), 3);
  /* 臉、下巴 */
  solid(
    tube(
      [
        [jaw(-1.0, -0.2), 2.2, jaw(8.0, 7.0), jaw(3.6, 1.6)],
        [jaw(1.2, 1.6), jaw(4.1, 4.9) + heavy * 0.8, jaw(8.6, 8.2), jaw(0.4, -1.4)],
        [4.2, jaw(5.6, 6.5) + heavy * 0.7, 8.7, -3],
        [8, jaw(6.4, 7.0) + heavy * 0.3, 8.6, -4],
        [12, 6.5, 8.6, -4],
        [16, 6.0, 7.7, -4],
        [19, 4.4, 5.8, -4],
      ],
      { end: 1.2 },
    ),
    2.4,
  );
  solid(egg([0, jaw(0.6, 1.4), jaw(7.5, 7.3)], [1.7, 1.2, 1.5]), 2.0);
  for (const s of [1, -1]) {
    solid(egg([4.2 * s, 7.4, 5.7], [2.1, 1.9, 2.0]), 3.4);
    solid(
      moved(egg([0, 0, 0], [2.4, 0.6, 0.8]), [2.9 * s, 12.1, 7.3], spin(0, 24 * s, -4 * s)),
      2.0,
    );
  }
  /* 眼窩挖進去，再放回眼皮 */
  for (const s of [1, -1]) solid(egg([3.1 * s, 10.0, 10.0], [1.6, 1.1, 1.2]), 2.2, 'cut');
  const face = 0;
  for (const s of [1, -1]) solid(egg([3.1 * s, 9.9, 7.15], [1.75, 1.2, 1.4]), 0.5, 'add', face);
  /* 鼻子 */
  solid(stick([0, 11.0, 8.5], [0, 7.6, 10.1], 0.6, 0.75), 1.3, 'add', face);
  for (const s of [1, -1]) solid(egg([0.85 * s, 7.1, 9.3], [0.7, 0.6, 0.9]), 0.7, 'add', face);
  solid(egg([0, 7.2, 10.0], [0.75, 0.65, 0.8]), 0.5, 'add', face);
  /* 嘴唇 */
  solid(egg([0, 4.0, 8.0], [2.4, 1.6, 0.95]), 1.6, 'add', face);
  solid(egg([0, 4.45, 8.85], [1.9, 0.42, 0.6]), 0.45, 'add', face);
  solid(egg([0, 3.5, 8.75], [1.6, 0.5, 0.6]), 0.45, 'add', face);
  /* 耳朵 */
  for (const s of [1, -1]) {
    const ear: Frame = { p: [7.1 * s, 9.2, -0.6], q: spin(-8, 24 * s, -4 * s), s: 1 };
    const shell = minus(
      egg([0, 0, 0], [0.8, 2.9, 1.8]),
      egg([0.8 * s, 0.2, 0.2], [0.6, 2, 1.05]),
      0.3,
    );
    solid(place(ear, shell), 0.6);
  }
}
/** 頭很大時臉要寬一點 */
const squash = (s: Shape, w: number): Shape =>
  w === 1
    ? s
    : { f: (x, y, z) => s.f(x / w, y, z), at: [s.at[0] * w, s.at[1], s.at[2]], r: s.r * w };

function foot(s: Side, b: Build, at: Placement, add: Add): void {
  const k = signOf(s);
  const f = put(at, `foot${s}`, add);
  const t = put(at, `toe${s}`, add);
  const o = 0.92 + 0.08 * b.limb;
  const flat = (list: readonly Hoop[], end: number): Shape =>
    moved(
      tube(
        list.map(([z, w, up, down, x]) => [z, w * o, -down, -up, (x ?? 0) * k] as const),
        { end },
      ),
      [0, 0, 0],
      spin(90),
    );
  for (const g of [0, 1, 2, 3, 4]) {
    f(
      flat(
        [
          [-6.3, 2.0, -3.6, -6.7],
          [-4, 2.9, -0.6, -7.4],
          [0, 3.2, 1.6, -7.4],
          [4, 3.5, -1.0, -7.3, 0.1],
          [8, 4.1, -3.4, -7.35, 0.2],
          [12, 4.6, -4.7, -7.45, 0.3],
          [14, 4.4, -5.3, -7.4, 0.3],
        ],
        1.2,
      ),
      1.4,
      g,
    );
    /* 腳趾：大拇趾在內側 */
    const x = [-2.9, -0.9, 0.75, 2.2, 3.45][g]! * k;
    const len = [4.6, 4.9, 4.4, 3.6, 2.6][g]!;
    const r = [1.12, 0.78, 0.74, 0.7, 0.68][g]!;
    const from = [0, 0, -0.4, -1.1, -2.0][g]!;
    t(
      stick([x * 0.98, r - 1.6, from - 1.4], [x * 0.92, r - 1.9, from + len * 0.55], r * 1.05, r),
      0.7,
      g,
    );
    t(
      stick(
        [x * 0.92, r - 1.9, from + len * 0.55],
        [x * 0.88, r * 0.9 - 1.9, from + len],
        r,
        r * 0.88,
      ),
      0.4,
      g,
    );
  }
  /* 腳踝 */
  for (const [x, y, z] of [
    [2.5 * k, 0.4, -0.6],
    [-2.5 * k, 1.1, 0.2],
  ] as const)
    f(egg([x, y, z], [1.0, 1.4, 1.3]), 1);
}

const solidsOf = (fill: (add: Add) => void): Solid[] => {
  const out: Solid[] = [];
  fill((shape, k, group = 0) => out.push({ ...shape, k, group, tone: 0 }));
  return out;
};
/** 某一節附近的範圍（自己的座標 → 做身體時的座標） */
function near(f: Frame, low: P3, high: P3): { low: P3; high: P3 } {
  const spots = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
    toWorld(f, [i & 1 ? high[0] : low[0], i & 2 ? high[1] : low[1], i & 4 ? high[2] : low[2]]),
  );
  const pick = (g: (...v: number[]) => number) =>
    [0, 1, 2].map((k) => g(...spots.map((p) => p[k]!))) as unknown as P3;
  return { low: pick(Math.min), high: pick(Math.max) };
}

/** 腋下分界用的：軀幹最大的那一條，和兩隻上臂 */
function fieldsOf(b: Build, m: Metrics, at: Placement): Fields {
  const least =
    (list: readonly Shape[]): Field =>
    (x, y, z) => {
      let d = Number.POSITIVE_INFINITY;
      for (const s of list) d = Math.min(d, s.f(x, y, z));
      return d;
    };
  const some = (n: number, fill: (add: Add) => void) => least(solidsOf(fill).slice(0, n));
  return {
    core: some(1, (add) => torso(b, put(at, 'hips', add))),
    arm: {
      L: some(2, (add) => arm(b, m, 'L', at, add)),
      R: some(2, (add) => arm(b, m, 'R', at, add)),
    },
  };
}

export const PARTS = ['body', 'head', 'foot', 'foot', 'hand', 'hand'] as const;
export interface Human {
  bind: Placement;
  m: Metrics;
  /** 做手的時候手指的樣子 */
  fingers: Fingers;
  /** 身體、頭、左腳、右腳、左手、右手（和 `PARTS` 同一個順序） */
  skins: readonly Skin[];
}
/** 做手的時候手指的樣子：張開一點，每一根都分得開 */
export const BIND_HAND: Fingers = {
  thumb: 0,
  index: 14,
  middle: 14,
  ring: 14,
  pinky: 14,
  spread: 45,
  hook: 0,
};
/** 切開的那一圈方向不準，丟掉；兩塊本來就疊著一小段 */
function trim(mesh: Mesh, f: Frame, y: number, dir: 1 | -1): Mesh {
  const q = new Quaternion(...f.q).invert();
  const v = new Vector3();
  const ok = (i: number) => {
    v.fromArray(mesh.position, i * 3);
    v.x -= f.p[0];
    v.y -= f.p[1];
    v.z -= f.p[2];
    return (v.applyQuaternion(q).y - y) * dir > 0;
  };
  const { index } = mesh;
  const out: number[] = [];
  for (let i = 0; i < index.length; i += 3)
    if (ok(index[i]!) && ok(index[i + 1]!) && ok(index[i + 2]!))
      out.push(index[i]!, index[i + 1]!, index[i + 2]!);
  return { ...mesh, index: Uint32Array.from(out) };
}
/**
 * 照體型做一次：細的約 0.5 秒（在 Worker 裡做，見 `humans.ts`），`rough` 約 0.1 秒（拖滑桿時先看）。
 * 換姿勢、彎手指都不用重做。
 */
export function buildHuman(body: Body, rough = false): Skin[] {
  const m = metricsOf(body);
  const at = bindPose(m);
  const b = buildOf(body);
  const far = fieldsOf(b, m, at);
  const cell = (v: number) => v * (rough ? 2 : 1);
  const trunk = (add: Add) => {
    torso(b, put(at, 'hips', add));
    neck(b, at, add);
  };
  const main = solidsOf((add) => {
    trunk(add);
    for (const s of SIDES) {
      arm(b, m, s, at, add);
      leg(b, m, s, at, add);
    }
  });
  const trunkSkin = bindSkin(meshSolids(main, { cell: cell(1.15), soft: 5 }).mesh, m, at, far);
  /* 頭 */
  const top = solidsOf(trunk);
  head(body, at, (s) => top.push(s));
  const hs = body.head / 100;
  const skull = trim(
    meshSolids(top, {
      cell: cell(0.36) * Math.max(1, hs),
      soft: 3.4,
      within: near(frameOf(at.head), [-13 * hs, -9, -14 * hs], [13 * hs, 24 * hs, 16 * hs]),
    }).mesh,
    { p: [0, 0, 0], q: [0, 0, 0, 1], s: 1 },
    at.neck.p.y + 2.3,
    1,
  );
  /* 腳與手只做左邊，右邊反過來就好 */
  const sole = solidsOf((add) => {
    leg(b, m, 'L', at, (shape, k) => {
      for (const g of [0, 1, 2, 3, 4]) add(shape, k, g);
    });
    foot('L', b, at, add);
  });
  const shoe = trim(
    meshSolids(sole, {
      cell: cell(0.42),
      soft: 2.4,
      within: near(frameOf(at.footL), [-8, -9.5, -9], [8, 6.5, 21]),
    }).mesh,
    frameOf(at.footL),
    4.2,
    -1,
  );
  const size = body.hand / 100;
  const palm = frameOf(at.handL, size);
  const wrist = solidsOf((add) => {
    arm(b, m, 'L', at, add);
    hand(b, (shape, k, group) => add(place(palm, shape), k * size, group));
  });
  const glove = trim(
    meshSolids(wrist, {
      cell: cell(0.3) * size,
      soft: 1.6,
      within: near(palm, [-12, -21, -12], [12, 5, 16]),
    }).mesh,
    frameOf(at.handL),
    3.4,
    -1,
  );
  const f = bindSkin(shoe, m, at, far);
  const h = bindSkin(glove, m, at, far, { side: 'L', size, fingers: BIND_HAND });
  return [trunkSkin, bindSkin(skull, m, at, far), f, flipSkin(f), h, flipSkin(h)];
}

/** 左手（手腕也在裡面，才接得順） */
function hand(b: Build, add: Add): void {
  const plump = Math.max(0, b.fat - 1) * 0.2;
  Object.values(fingerBones(BIND_HAND, 'L')).forEach((bones, g) => {
    add(
      tube(
        [
          [-9.3, 1.05, 3.7, -3.5, 0.15],
          [-6.5, 1.35, 3.9, -3.55, 0.05],
          [-3, 1.5, 3.4, -3.1, 0],
          [0.6, 1.6, 2.5, -2.4, 0],
        ],
        { end: 0.8 },
      ),
      1.6,
      g,
    );
    /* 大拇指根、小指側的肉 */
    add(moved(egg([0, 0, 0], [1.25, 2.9, 1.4]), [-0.75, -3.7, 2.0], spin(-24)), 0.9, g);
    add(egg([-0.7, -5.2, -2.1], [1.0, 2.9, 1.2]), 0.9, g);
    bones.forEach((v, i) => {
      const r = v.r * (0.94 - i * 0.02) + plump;
      add(stick([v.a.x, v.a.y, v.a.z], [v.b.x, v.b.y, v.b.z], r, r * 0.9), i ? 0.25 : 0.7, g);
    });
  });
}

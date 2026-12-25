/**
 * 立體預覽的人台：照量身尺寸做的橫切面（布會碰到的形狀和畫出來的是同一份）。
 * 座標和紙型一樣，y＝0 是頸側、面向 ＋z、穿的人的左手在 ＋x。全部放大到胸圍 84 的比例再算。
 */
import { type Lathe, latheDistance, type Mover, POSE_SIZE } from '@/core/cloth';
import { clamp, lerp } from './geom';
import type { Measures, Who } from './sizes';

export interface Solid {
  name: 'torso' | 'head' | 'arm' | 'leg';
  shape: Lathe;
  /** 跟著哪一節：0 不動、1 左手、2 右手 */
  bone: number;
}
export interface Body {
  solids: Solid[];
  /** 三節的位置（四元數、位置、大小） */
  pose: Float32Array;
  movers: Mover[];
  /** 這個高度的軀幹：半寬、半深、前後中心 */
  torso: (y: number) => [number, number, number];
  /** 左手：肩膀的軸心、往下的方向、往外的方向、粗細 */
  arm: { at: [number, number]; down: [number, number]; out: [number, number]; r: number };
  waistY: number;
  floor: number;
  top: number;
  tip: [number, number];
  crotch: number;
  distance: (x: number, y: number, z: number, arms?: boolean) => number;
  /** 從中軸往這個方向，最外面的身體在多遠；arms＝手臂也算 */
  reach: (y: number, dx: number, dz: number, pad: number, arms?: boolean) => number;
}
const TAN = Math.tan((20 * Math.PI) / 180);
/** 手臂往外張幾度 */
const ARM = (38 * Math.PI) / 180;

/** 橢圓的半寬：一圈多長、深是寬的幾倍 */
function ellipse(round: number, k: number): [number, number] {
  const h = ((1 - k) / (1 + k)) ** 2;
  const per = Math.PI * (1 + k) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  const a = round / per;
  return [a, a * k];
}
type Row = readonly [y: number, halfWide: number, halfDeep: number, x?: number, z?: number];
/** 幾個高度的橫切面 → 一格一格的表，中間照平滑的曲線接 */
function lathe(rows: readonly Row[], gap: number): Lathe {
  const list = [...rows].sort((a, b) => a[0] - b[0]);
  const [lo, hi] = [list[0]![0], list.at(-1)![0]];
  const count = Math.max(4, Math.ceil((hi - lo) / gap) + 1);
  const step = (hi - lo) / (count - 1);
  const out = new Float32Array(count * 4);
  const at = (y: number, c: number): number => {
    let i = 0;
    while (i < list.length - 2 && list[i + 1]![0] < y) i++;
    const v = (k: number) => list[clamp(k, 0, list.length - 1)]!;
    const [p, q] = [v(i), v(i + 1)];
    const h = q[0] - p[0] || 1;
    const t = clamp((y - p[0]) / h, 0, 1);
    const g = (a: Row, b: Row) => ((b[c] ?? 0) - (a[c] ?? 0)) / (b[0] - a[0] || 1);
    const s = g(p, q);
    const s0 = i > 0 ? g(v(i - 1), p) : s;
    const s1 = i < list.length - 2 ? g(q, v(i + 2)) : s;
    const m0 = s0 * s <= 0 ? 0 : (2 * s0 * s) / (s0 + s);
    const m1 = s1 * s <= 0 ? 0 : (2 * s1 * s) / (s1 + s);
    const [t2, t3] = [t * t, t * t * t];
    return (
      (p[c] ?? 0) * (2 * t3 - 3 * t2 + 1) +
      m0 * h * (t3 - 2 * t2 + t) +
      (q[c] ?? 0) * (3 * t2 - 2 * t3) +
      m1 * h * (t3 - t2)
    );
  };
  let radius = 0;
  let [cx, cz] = [0, 0];
  for (let k = 0; k < count; k++) {
    const y = lo + step * k;
    for (let c = 0; c < 4; c++) out[k * 4 + c] = at(y, c + 1);
    for (const c of [0, 1]) out[k * 4 + c] = Math.max(0.12, out[k * 4 + c]!);
    cx += out[k * 4 + 2]! / count;
    cz += out[k * 4 + 3]! / count;
  }
  const cy = (lo + hi) / 2;
  for (let k = 0; k < count; k++)
    radius = Math.max(
      radius,
      Math.hypot(
        Math.max(out[k * 4]!, out[k * 4 + 1]!) +
          Math.hypot(out[k * 4 + 2]! - cx, out[k * 4 + 3]! - cz),
        lo + step * k - cy,
      ),
    );
  return {
    kind: 'lathe',
    axis: 1,
    from: lo,
    gap: step,
    count,
    rows: out,
    centre: [cx, cy, cz],
    radius,
  };
}
/** 兩端收圓的蓋子 */
const cap = (y: number, a: number, b: number, h: number, x = 0, z = 0): Row[] =>
  [0.45, 0.8, 1].map((k) => [
    y + h * k,
    a * Math.sqrt(1 - k * k * 0.995),
    b * Math.sqrt(1 - k * k * 0.995),
    x,
    z,
  ]);

export function bodyOf(m: Measures, who: Who): Body {
  const plush = who === 'plush';
  const N = m.neck * 0.2;
  const half = m.shoulder / 2;
  const tip: [number, number] = [half, -(half - N) * TAN];
  const armY = -m.armDepth - 2;
  const waistY = -N * 0.32 - m.back;
  const hipY = waistY - m.hipDrop;
  const crotch = waistY - m.rise;
  /* 量到地板，布還差地板一點點 */
  const floor = waistY - m.leg - 1.5;
  const k = plush ? 0.86 : who === 'child' ? 0.8 : 0.73;
  const [bw, bd] = ellipse(m.bust * 0.985, k);
  const [ww, wd] = ellipse(m.waist * 0.985, k);
  const [hw, hd] = ellipse(m.hip * 0.985, plush ? 0.86 : 0.74);
  const nr = (m.neck / (Math.PI * 2)) * 0.9;
  const headH = plush ? (m.head / Math.PI) * 0.92 : m.head * (who === 'doll' ? 0.38 : 0.41);
  const above = Math.max(m.height - (0 - floor), headH + (plush ? 0 : 2.8));
  const headY = above - headH / 2;
  const shoulderW = Math.max(half - 1.1, bw * 0.96);
  const torsoRows: Row[] = [
    [headY, nr * 0.95, nr * 0.95],
    [2, nr, nr],
    /* 脖子根部前低後高：前面的中心往後、後面留著肩胛骨，領口才落在該在的地方 */
    [0, N * 0.92, nr * 0.98, 0, -0.3],
    [tip[1] * 0.5, lerp(N, half, 0.46), nr * 0.98, 0, -0.7],
    [tip[1] - 0.8, shoulderW, lerp(nr, bd, 0.26), 0, -1.3],
    [lerp(tip[1], armY, 0.2), lerp(shoulderW, bw, 0.25), lerp(nr, bd, 0.42), 0, -1.6],
    [lerp(tip[1], armY, 0.55), lerp(shoulderW, bw, 0.7), lerp(nr, bd, 0.8), 0, -0.9],
    [armY - 1.5, bw, bd],
    [waistY, ww, wd],
    [hipY, hw, hd],
    [crotch + 1.5, hw * 0.93, hd * 0.9],
    [crotch - 1.5, hw * 0.55, hd * 0.6],
  ];
  const shapeT = lathe(torsoRows, 0.8);

  /* 頭：蛋形，下面窄 */
  const [hx, hz] = ellipse(m.head * 0.97, plush ? 1 : 1.2);
  const headRows: Row[] = [-1, -0.92, -0.7, -0.35, 0.05, 0.45, 0.75, 0.93, 1].map((t) => {
    const w = Math.sqrt(Math.max(0.004, 1 - t * t)) * (t < 0 && !plush ? lerp(1, 0.8, -t) : 1);
    return [headY + (t * headH) / 2, hx * w, hz * w, 0, plush ? 0 : 0.8];
  });

  /* 手臂：自己的座標從肩膀往下是負的 */
  const r = m.upper / (Math.PI * 2);
  const rw = m.wrist / (Math.PI * 2);
  const rh = m.hand / (Math.PI * 2);
  const hand = plush ? rw * 1.1 : m.arm * 0.29;
  const armRows: Row[] = [
    ...cap(-r * 0.1, r * 1.02, r * 1.02, r * 0.9),
    [-r * 0.1, r * 1.02, r * 1.02],
    [-m.arm * 0.3, r, r],
    [-m.arm * 0.52, lerp(r, rw, 0.38), lerp(r, rw, 0.38)],
    [-m.arm * 0.66, lerp(r, rw, 0.42), lerp(r, rw, 0.42)],
    [-m.arm, rw, rw],
    [-m.arm - hand * 0.45, rh * 0.8, rh * 1.12],
    [-m.arm - hand * 0.85, rh * 0.55, rh * 0.8],
    [-m.arm - hand, 0.2, 0.3],
  ];

  /* 腿 */
  const thigh = (m.hip * (plush ? 0.5 : 0.585)) / (Math.PI * 2);
  const ankle = plush ? thigh * 0.92 : (m.hip * 0.25) / (Math.PI * 2);
  const lx = Math.max(hw * 0.5, thigh * 0.98);
  const L = crotch - floor;
  const legRow = (t: number, w: number): Row => [
    crotch - L * t,
    w,
    w * 1.05,
    lerp(lx, lx * 0.86, t),
    0,
  ];
  const legRows: Row[] = [
    ...cap(crotch, thigh * 0.94, thigh * 0.98, Math.min(5, m.rise * 0.4), lx),
    legRow(0, thigh * 0.97),
    legRow(0.45, lerp(thigh, ankle, 0.52)),
    legRow(0.62, lerp(thigh, ankle, 0.5)),
    legRow(0.93, ankle),
    legRow(1, ankle * 0.98),
  ];

  const out: [number, number] = [Math.cos(ARM), Math.sin(ARM)];
  const down: [number, number] = [Math.sin(ARM), -Math.cos(ARM)];
  const at: [number, number] = [tip[0] - out[0] * r * 1.05 - 0.4, tip[1] - out[1] * r * 1.05 - 0.2];
  const pose = new Float32Array(POSE_SIZE * 3);
  pose.set([0, 0, 0, 1, 0, 0, 0, 1], 0);
  const h = ARM / 2;
  pose.set([0, 0, Math.sin(h), Math.cos(h), at[0], at[1], 0, 1], POSE_SIZE);
  pose.set([0, 0, -Math.sin(h), Math.cos(h), -at[0], at[1], 0, 1], POSE_SIZE * 2);
  const arm = lathe(armRows, 0.8);
  const leg = lathe(legRows, 1);
  const other = lathe(
    legRows.map(([y, a, b, x, z]) => [y, a, b, -(x ?? 0), z]),
    1,
  );
  const solids: Solid[] = [
    { name: 'torso', shape: shapeT, bone: 0 },
    { name: 'head', shape: lathe(headRows, 0.7), bone: 0 },
    { name: 'arm', shape: arm, bone: 1 },
    { name: 'arm', shape: arm, bone: 2 },
    { name: 'leg', shape: leg, bone: 0 },
    { name: 'leg', shape: other, bone: 0 },
  ];
  const tmp = [0, 0, 0, 0];
  const distance = (x: number, y: number, z: number, arms = true): number => {
    let best = Infinity;
    for (const s of solids) {
      if (s.bone && !arms) continue;
      let [px, py] = [x, y];
      if (s.bone) {
        const side = s.bone === 1 ? 1 : -1;
        const [dx, dy] = [x - side * at[0], y - at[1]];
        const [c, n] = [Math.cos(ARM), side * Math.sin(ARM)];
        px = dx * c + dy * n;
        py = -dx * n + dy * c;
      }
      if (latheDistance(s.shape, px, py, z, tmp)) best = Math.min(best, tmp[0]!);
    }
    return best;
  };
  return {
    solids,
    pose,
    movers: solids.map((s) => ({
      shape: s.shape,
      bone: s.bone,
      limb: s.name === 'arm' ? s.bone : s.name === 'leg' ? (s.shape === leg ? 3 : 4) : 0,
    })),
    torso: (y) => {
      const s = shapeT;
      const f = clamp((y - s.from) / s.gap, 0, s.count - 1.001);
      const i = Math.floor(f);
      const v = (c: number) => lerp(s.rows[i * 4 + c]!, s.rows[i * 4 + 4 + c]!, f - i);
      return [v(0), v(1), v(3)];
    },
    arm: { at, down, out, r },
    waistY,
    floor,
    top: headY + headH / 2,
    tip,
    crotch,
    distance,
    reach: (y, dx, dz, pad, arms = false) => {
      for (let v = arms ? 48 : 36; v > 0; v -= 0.7)
        if (distance(dx * v, y, dz * v, arms) < pad) return v + 0.7;
      return 0;
    },
  };
}

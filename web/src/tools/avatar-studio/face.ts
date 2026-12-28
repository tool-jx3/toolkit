/**
 * 五官：眼睛、睫毛、眉毛、嘴、腮紅與臉上的記號，全部是貼在臉上的薄片。
 *
 * 先在「臉的正面」這張平面上畫（x 往角色的左邊、y 往上，公分），再照 FaceMap 貼到臉上。
 * 同一張臉換表情時，每一片的點數都不會變，只有位置會動——存 VRM 時才能做成表情的變形。
 */
import type { FaceMap, HeadModel } from './head';
import { Builder, type Geo } from './mesh';

type P2 = readonly [number, number];
type Curve = (u: number) => number;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* ---------- 眼睛的形狀 ---------- */

/** 眼角（內 −1、外 1）之間的上緣、下緣；單位是眼睛的半寬 */
interface EyeForm {
  up: readonly P2[];
  low: readonly P2[];
}
const form = (up: readonly P2[], low: readonly P2[]): EyeForm => ({ up, low });
export const EYE_FORMS = {
  round: form(
    [
      [-1, -0.12],
      [-0.78, 0.42],
      [-0.35, 0.8],
      [0.15, 0.9],
      [0.65, 0.68],
      [1, 0.05],
    ],
    [
      [-1, -0.12],
      [-0.6, -0.62],
      [0, -0.82],
      [0.6, -0.7],
      [1, 0.05],
    ],
  ),
  almond: form(
    [
      [-1, -0.16],
      [-0.7, 0.28],
      [-0.2, 0.62],
      [0.3, 0.68],
      [0.75, 0.48],
      [1, 0.1],
    ],
    [
      [-1, -0.16],
      [-0.55, -0.5],
      [0, -0.64],
      [0.6, -0.5],
      [1, 0.1],
    ],
  ),
  sharp: form(
    [
      [-1, -0.24],
      [-0.7, 0.16],
      [-0.2, 0.52],
      [0.35, 0.68],
      [0.8, 0.6],
      [1, 0.36],
    ],
    [
      [-1, -0.24],
      [-0.5, -0.56],
      [0.05, -0.62],
      [0.6, -0.34],
      [1, 0.36],
    ],
  ),
  droop: form(
    [
      [-1, 0.04],
      [-0.75, 0.48],
      [-0.3, 0.76],
      [0.2, 0.74],
      [0.7, 0.4],
      [1, -0.22],
    ],
    [
      [-1, 0.04],
      [-0.6, -0.5],
      [0, -0.74],
      [0.6, -0.68],
      [1, -0.22],
    ],
  ),
  cat: form(
    [
      [-1, -0.32],
      [-0.75, 0.2],
      [-0.3, 0.68],
      [0.25, 0.84],
      [0.75, 0.7],
      [1, 0.42],
    ],
    [
      [-1, -0.32],
      [-0.6, -0.62],
      [0, -0.7],
      [0.55, -0.42],
      [1, 0.42],
    ],
  ),
  half: form(
    [
      [-1, -0.08],
      [-0.72, 0.24],
      [-0.25, 0.36],
      [0.3, 0.36],
      [0.76, 0.26],
      [1, 0],
    ],
    [
      [-1, -0.08],
      [-0.6, -0.54],
      [0, -0.7],
      [0.6, -0.58],
      [1, 0],
    ],
  ),
  narrow: form(
    [
      [-1, -0.1],
      [-0.65, 0.16],
      [-0.15, 0.36],
      [0.35, 0.4],
      [0.8, 0.28],
      [1, 0.12],
    ],
    [
      [-1, -0.1],
      [-0.5, -0.32],
      [0, -0.38],
      [0.6, -0.24],
      [1, 0.12],
    ],
  ),
  fox: form(
    [
      [-1, -0.3],
      [-0.6, 0.02],
      [-0.1, 0.32],
      [0.4, 0.48],
      [0.8, 0.48],
      [1, 0.42],
    ],
    [
      [-1, -0.3],
      [-0.5, -0.42],
      [0, -0.38],
      [0.6, -0.08],
      [1, 0.42],
    ],
  ),
  doll: form(
    [
      [-1, -0.1],
      [-0.86, 0.5],
      [-0.45, 0.98],
      [0.1, 1.08],
      [0.68, 0.84],
      [1, 0.05],
    ],
    [
      [-1, -0.1],
      [-0.66, -0.74],
      [0, -0.98],
      [0.66, -0.82],
      [1, 0.05],
    ],
  ),
  stern: form(
    [
      [-1, -0.2],
      [-0.7, -0.02],
      [-0.2, 0.3],
      [0.3, 0.5],
      [0.78, 0.52],
      [1, 0.24],
    ],
    [
      [-1, -0.2],
      [-0.5, -0.5],
      [0, -0.58],
      [0.6, -0.4],
      [1, 0.24],
    ],
  ),
  sleepy: form(
    [
      [-1, 0],
      [-0.72, 0.3],
      [-0.25, 0.42],
      [0.3, 0.34],
      [0.76, 0.12],
      [1, -0.2],
    ],
    [
      [-1, 0],
      [-0.6, -0.46],
      [0, -0.66],
      [0.6, -0.6],
      [1, -0.2],
    ],
  ),
  bright: form(
    [
      [-1, -0.18],
      [-0.82, 0.44],
      [-0.4, 0.92],
      [0.2, 1.0],
      [0.74, 0.8],
      [1, 0.2],
    ],
    [
      [-1, -0.18],
      [-0.62, -0.66],
      [0, -0.78],
      [0.58, -0.56],
      [1, 0.2],
    ],
  ),
} as const satisfies Record<string, EyeForm>;
export type EyeShape = keyof typeof EYE_FORMS;
export const EYE_SHAPES = Object.keys(EYE_FORMS) as EyeShape[];

/** 通過這些點的平滑曲線 */
function curveOf(points: readonly P2[]): Curve {
  const n = points.length;
  const slope = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)] as P2;
    const b = points[Math.min(n - 1, i + 1)] as P2;
    return i === 0 || i === n - 1
      ? 1.6 * (((b[1] as number) - a[1]) / (b[0] - a[0] || 1))
      : ((b[1] - a[1]) / (b[0] - a[0] || 1)) * 1 + p[0] * 0;
  });
  return (u) => {
    let i = 0;
    while (i < n - 2 && u > (points[i + 1] as P2)[0]) i++;
    const [a, b] = [points[i], points[i + 1]] as [P2, P2];
    const h = b[0] - a[0];
    const t = clamp((u - a[0]) / h, 0, 1);
    const [t2, t3] = [t * t, t * t * t];
    return (
      a[1] * (2 * t3 - 3 * t2 + 1) +
      h * (slope[i] as number) * (t3 - 2 * t2 + t) +
      b[1] * (-2 * t3 + 3 * t2) +
      h * (slope[i + 1] as number) * (t3 - t2)
    );
  };
}

export const LASHES = ['simple', 'wing', 'long', 'doll', 'heavy', 'soft', 'ink'] as const;
export type LashKind = (typeof LASHES)[number];
export const BROW_KINDS = [
  'soft',
  'straight',
  'arch',
  'sharp',
  'thick',
  'short',
  'thin',
  'droop',
] as const;
export type BrowKind = (typeof BROW_KINDS)[number];
export const NOSES = ['dot', 'shade', 'line', 'none'] as const;
export type NoseKind = (typeof NOSES)[number];
export const MARKS = [
  'mole-eye',
  'mole-mouth',
  'freckles',
  'scar-cheek',
  'scar-eye',
  'scar-nose',
  'star',
  'tear',
  'heart',
  'stubble',
  'whiskers',
  'stripe',
  'fang-paint',
  'plaster',
  'crescent',
] as const;
export type MarkKind = (typeof MARKS)[number];

export interface Face {
  eye: EyeShape;
  /** 百分比 */
  eyeSize: number;
  eyeWidth: number;
  eyeHeight: number;
  /** 兩眼的距離、上下、傾斜（−100～100） */
  eyeGap: number;
  eyeY: number;
  eyeTilt: number;
  iris: number;
  lash: LashKind;
  lashSize: number;
  lowerLash: boolean;
  crease: boolean;
  brow: BrowKind;
  browSize: number;
  browY: number;
  browTilt: number;
  nose: NoseKind;
  mouthSize: number;
  mouthY: number;
  /** 0～100 */
  lips: number;
  blush: number;
  shadow: number;
  fang: boolean;
  marks: MarkKind[];
}

/** 表情：0 是平常 */
export interface Expression {
  /** 眼睛張開多少（1＝平常） */
  openL: number;
  openR: number;
  /** 下眼瞼往上、閉起來是笑眼 */
  joy: number;
  browY: number;
  /** 正的＝生氣（內側往下） */
  browTilt: number;
  browBend: number;
  /** 只有一邊挑眉 */
  browOdd: number;
  gazeX: number;
  gazeY: number;
  /** 瞳孔大小（1＝平常） */
  pupil: number;
  shine: boolean;
  mouth: MouthKind;
  open: number;
  width: number;
  smile: number;
  /** 圓嘴（o） */
  round: number;
  teeth: number;
  tongue: number;
  skew: number;
  blush: number;
  gloom: number;
  tears: number;
  sweat: number;
  anger: number;
}
export const MOUTHS = ['soft', 'cat', 'wave', 'flat', 'peak'] as const;
export type MouthKind = (typeof MOUTHS)[number];
export const NEUTRAL: Expression = {
  openL: 1,
  openR: 1,
  joy: 0,
  browY: 0,
  browTilt: 0,
  browBend: 0,
  browOdd: 0,
  gazeX: 0,
  gazeY: 0,
  pupil: 1,
  shine: true,
  mouth: 'soft',
  open: 0,
  width: 1,
  smile: 0.25,
  round: 0,
  teeth: 0,
  tongue: 0,
  skew: 0,
  blush: 0,
  gloom: 0,
  tears: 0,
  sweat: 0,
  anger: 0,
};

export type Ink =
  | 'white'
  | 'whiteShade'
  | 'irisL'
  | 'irisR'
  | 'lash'
  | 'crease'
  | 'brow'
  | 'mouth'
  | 'mouthIn'
  | 'teeth'
  | 'tongue'
  | 'lip'
  | 'blush'
  | 'eyeshadow'
  | 'nose'
  | 'mark'
  | 'paint'
  | 'plaster'
  | 'gloom'
  | 'tear'
  | 'anger';
export interface Layer {
  id: string;
  ink: Ink;
  geo: Geo;
  /** 疊在第幾層：越大越外面 */
  order: number;
}

/** 平面上的形狀 → 貼到臉上 */
class Paper {
  constructor(
    private readonly map: FaceMap,
    private readonly lift: number,
  ) {}
  readonly b = new Builder();
  dot(x: number, y: number, u = 0, v = 0): number {
    const [nx, ny, nz] = this.map.normal(x, y);
    const d = this.lift;
    return this.b.vertex(x + nx * d, y + ny * d, this.map.z(x, y) + nz * d, nx, ny, nz, u, v);
  }
  /** 上緣、下緣之間填滿 */
  band(
    x: (t: number) => number,
    low: (t: number) => number,
    up: (t: number) => number,
    n: number,
    m: number,
  ): this {
    const start = this.b.count;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        this.dot(x(t), mix(low(t), up(t), j / m), t, j / m);
      }
    const w = n + 1;
    const flip = x(1) < x(0);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = start + j * w + i;
        if (flip) this.b.quad(a, a + w, a + w + 1, a + 1);
        else this.b.quad(a, a + 1, a + w + 1, a + w);
      }
    return this;
  }
  /** 沿著線畫一筆，兩邊的粗細可以不同 */
  stroke(path: (t: number) => P2, wide: (t: number) => number, n: number, bias = 0): this {
    const start = this.b.count;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const [x, y] = path(t);
      const [x0, y0] = path(Math.max(0, t - 0.01));
      const [x1, y1] = path(Math.min(1, t + 0.01));
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      const [nx, ny] = [-(y1 - y0) / l, (x1 - x0) / l];
      const w = Math.max(0, wide(t)) / 2;
      this.dot(x + nx * w * (1 + bias), y + ny * w * (1 + bias), t, 1);
      this.dot(x - nx * w * (1 - bias), y - ny * w * (1 - bias), t, 0);
    }
    for (let i = 0; i < n; i++) {
      const a = start + i * 2;
      const [p, q] = [path(i / n), path((i + 1) / n)];
      void p;
      void q;
      this.b.quad(a + 1, a + 3, a + 2, a);
    }
    return this;
  }
  /** 一圈的形狀；r(角度) */
  blob(cx: number, cy: number, r: (a: number) => P2, n = 24, rings = 3): this {
    const mid = this.dot(cx, cy, 0.5, 0.5);
    for (let k = 1; k <= rings; k++)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const [x, y] = r(a);
        const s = k / rings;
        this.dot(cx + x * s, cy + y * s, 0.5 + (Math.cos(a) * s) / 2, 0.5 + (Math.sin(a) * s) / 2);
      }
    const id = (k: number, i: number) => mid + 1 + (k - 1) * n + (i % n);
    for (let i = 0; i < n; i++) {
      this.b.tri(mid, id(1, i), id(1, i + 1));
      for (let k = 1; k < rings; k++)
        this.b.quad(id(k, i), id(k + 1, i), id(k + 1, i + 1), id(k, i + 1));
    }
    return this;
  }
  poly(points: readonly P2[]): this {
    const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
    const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
    const mid = this.dot(cx, cy);
    const ids = points.map(([x, y]) => this.dot(x, y));
    let area = 0;
    points.forEach(([x, y], i) => {
      const q = points[(i + 1) % points.length] as P2;
      area += x * q[1] - q[0] * y;
    });
    ids.forEach((a, i) => {
      const c = ids[(i + 1) % ids.length] as number;
      if (area > 0) this.b.tri(mid, a, c);
      else this.b.tri(mid, c, a);
    });
    return this;
  }
}

export const EYE_Y = 7.7;
const EYE_X = 3.62;
export interface EyePlace {
  x: number;
  y: number;
  /** 半寬、高度的單位 */
  a: number;
  b: number;
  tilt: number;
}
export function eyePlace(f: Face, h: HeadModel): EyePlace {
  if (h.spots) return { ...h.spots.eye, tilt: 0 };
  const a = 2.12 * (f.eyeSize / 100) * (f.eyeWidth / 100);
  const wide = 1 + (h.shape.width / 100) * 0.08;
  return {
    x: (EYE_X + (f.eyeGap / 100) * 0.75) * wide,
    y: EYE_Y + (f.eyeY / 100) * 1.1,
    a,
    b: 2.12 * (f.eyeSize / 100) * (f.eyeHeight / 100),
    tilt: (f.eyeTilt / 100) * 0.3,
  };
}
export const mouthPlace = (f: Face, h: HeadModel): { y: number; w: number } => ({
  y: h.spots?.mouthY ?? 2.45 + (f.mouthY / 100) * 0.7 - (h.shape.chinLength / 100) * 0.4,
  w: 1.22 * (f.mouthSize / 100),
});

interface Lids {
  up: Curve;
  low: Curve;
  open: number;
}
function lidsOf(f: Face, open: number, joy: number): Lids {
  const e: EyeForm = EYE_FORMS[f.eye];
  const [U, L] = [curveOf(e.up), curveOf(e.low)];
  const o = clamp(open, 0, 1.3);
  const arch: Curve = (u) =>
    mix(L(u) * 0.72, 0.42 * (1 - u * u) - 0.16 + (L(-1) + L(1)) * 0.25, joy);
  /* 笑的時候下眼瞼往上推 */
  const lowOpen: Curve = (u) => L(u) + joy * 0.3 * (1 - u * u) * Math.min(1, o);
  return {
    open: o,
    up: (u) => mix(arch(u), U(u), o),
    low: (u) => mix(arch(u), lowOpen(u), clamp(o * 2.4, 0, 1)),
  };
}

const LIFT = 0.035;
/** 整個轉到側面時，眼睛、嘴巴往旁邊移幾公分 */
const SLIDE = { eye: 0.95, mouth: 1.3 } as const;
/** 眼睛附近的一整組（左邊；右邊把 x 反過來） */
function eyeLayers(f: Face, h: HeadModel, x: Expression, side: 1 | -1, near: number): Layer[] {
  const front = eyePlace(f, h);
  const p = { ...front, x: front.x + near * SLIDE.eye };
  const open = side === 1 ? x.openL : x.openR;
  const lids = lidsOf(f, open, x.joy);
  const [ct, st] = [Math.cos(p.tilt), Math.sin(p.tilt)];
  /* 眼睛的座標（u 往外、v 往上）→ 臉的平面 */
  const to = (u: number, v: number): P2 => {
    const [a, b] = [u * p.a, v * p.b];
    return [side * (p.x + a * ct - b * st), p.y + a * st + b * ct];
  };
  const s = side === 1 ? 'L' : 'R';
  const out: Layer[] = [];
  const add = (id: string, ink: Ink, order: number, draw: (paper: Paper) => void) => {
    const paper = new Paper(h.face, LIFT * order);
    draw(paper);
    out.push({ id: `${id}${s}`, ink, geo: fixWinding(paper.b.done()), order });
  };
  /** 眼睛座標裡的帶子 */
  const area = (paper: Paper, low: Curve, up: Curve, n: number, m: number, from = -1, till = 1) => {
    const start = paper.b.count;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = mix(from, till, i / n);
        const [px, py] = to(u, mix(low(u), up(u), j / m));
        paper.dot(px, py, i / n, j / m);
      }
    const w = n + 1;
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = start + j * w + i;
        paper.b.quad(a, a + 1, a + w + 1, a + w);
      }
  };
  add('white', 'white', 1, (g) => area(g, lids.low, lids.up, 26, 8));

  /* 虹膜：一圈一圈的點，超出眼瞼的夾回眼瞼上 */
  const size = f.iris / 100;
  const [rx, ry] = [0.62 * size * (1 - 0.12 * near), (0.8 * size * p.a) / p.b];
  const gx = clamp(x.gazeX, -1, 1) * 0.3 * side - 0.03;
  const gy = clamp(x.gazeY, -1, 1) * 0.24 + 0.02;
  add('iris', side === 1 ? 'irisL' : 'irisR', 2, (g) => {
    const RINGS = 12;
    const N = 40;
    const spot = (r: number, a: number): number => {
      const u = clamp(gx + Math.cos(a) * r * rx, -0.985, 0.985);
      const v = clamp(gy + Math.sin(a) * r * ry, lids.low(u), Math.max(lids.low(u), lids.up(u)));
      const [px, py] = to(u, v);
      /* 貼圖照真正的位置：右眼不左右相反，反光才會在同一邊 */
      const tu = ((u - gx) / rx) * side;
      return g.dot(px, py, 0.5 + tu / 2, 0.5 + (v - gy) / ry / 2);
    };
    const mid = spot(0, 0);
    for (let r = 1; r <= RINGS; r++)
      for (let i = 0; i < N; i++) spot(r / RINGS, (i / N) * Math.PI * 2);
    const id = (r: number, i: number) => mid + 1 + (r - 1) * N + (i % N);
    for (let i = 0; i < N; i++) {
      g.b.tri(mid, id(1, i), id(1, i + 1));
      for (let r = 1; r < RINGS; r++)
        g.b.quad(id(r, i), id(r + 1, i), id(r + 1, i + 1), id(r, i + 1));
    }
  });
  /* 上眼瞼在眼睛上的影子 */
  add('lidShade', 'whiteShade', 3, (g) =>
    area(
      g,
      (u) => Math.max(lids.low(u), lids.up(u) - 0.24 * Math.min(1, lids.open)),
      lids.up,
      24,
      2,
      -0.99,
      0.99,
    ),
  );

  /* 睫毛 */
  const k = f.lash;
  const heavy =
    (f.lashSize / 100) *
    { simple: 0.72, wing: 1, long: 1, doll: 1.12, heavy: 1.5, soft: 0.8, ink: 1.45 }[k];
  const shut = 1 - Math.min(1, lids.open);
  add('lash', 'lash', 5, (g) => {
    const thick = (u: number) => heavy * (0.075 + 0.165 * ease(-1, 0.75, u)) * (1 - 0.32 * shut);
    /* 眼角外面再拉出去一點 */
    const tail = {
      simple: 0.1,
      wing: 0.3,
      long: 0.26,
      doll: 0.22,
      heavy: 0.36,
      soft: 0.14,
      ink: 0.4,
    }[k];
    const end = 1 + tail;
    const slope = lids.up(1) - lids.up(0.9);
    const base: Curve = (u) =>
      u <= 1
        ? lids.up(u)
        : lids.up(1) + (u - 1) * mix(0.42, slope * 2, shut * 0.7) * (k === 'soft' ? 0.4 : 1);
    const over: Curve = (u) => {
      const t = u <= 0.7 ? 1 : 1 - ease(0.7, end, u);
      return base(u) + thick(Math.min(u, 1)) * t * ease(-1.06, -0.72, u);
    };
    const under: Curve = (u) => base(u) - (u < 1 ? 0.045 : 0.045 * (1 - (u - 1) / tail));
    area(g, under, over, 34, 2, -1.04, end);
    /* 一根一根的 */
    const roots: number[] = {
      simple: [],
      soft: [],
      wing: [0.82],
      long: [0.5, 0.74, 0.94],
      doll: [-0.55, -0.1, 0.35, 0.7, 0.95],
      heavy: [0.35, 0.62, 0.84, 1],
      ink: [0.66, 0.92],
    }[k];
    for (const r of roots) {
      const len = heavy * (0.2 + 0.2 * Math.max(0, r));
      const lean = 0.35 + 0.7 * r;
      const w = 0.085;
      const v0 = over(r) - thick(Math.min(1, r)) * 0.5;
      const dir = 1 - 1.7 * shut;
      const tip: P2 = [r + len * lean, v0 + (thick(Math.min(1, r)) * 0.5 + len * 0.8) * dir];
      g.poly([
        to(r - w, v0),
        to(r + w, v0),
        to((r + w + tip[0]) / 2 + 0.02, (v0 + tip[1]) / 2),
        to(...tip),
        to((r - w + tip[0]) / 2 - 0.01, (v0 + tip[1]) / 2 + 0.03 * dir),
      ]);
    }
  });
  const soft = f.lowerLash ? 1 : 0.55;
  add('lashLow', 'lash', 5, (g) => {
    const w = (u: number) =>
      soft * heavy * 0.075 * ease(-0.25, 0.7, u) * clamp(lids.open * 2, 0, 1);
    area(
      g,
      (u) => lids.low(u) - w(u),
      (u) => lids.low(u) + w(u) * 0.2,
      22,
      1,
      -0.3,
      1,
    );
    if (f.lowerLash)
      for (const r of [0.45, 0.66, 0.85]) {
        const v0 = lids.low(r);
        const l = 0.15 * heavy * clamp(lids.open * 2, 0, 1);
        g.poly([to(r - 0.04, v0), to(r + 0.05, v0), to(r + l * 0.8, v0 - l)]);
      }
  });
  if (f.crease)
    add('crease', 'crease', 3, (g) => {
      const gap = 0.2 + heavy * 0.2;
      const c: Curve = (u) =>
        lids.up(u) + gap * (0.65 + 0.35 * (1 - u * u)) * (0.4 + 0.6 * Math.min(1, lids.open));
      area(
        g,
        (u) => c(u) - 0.018 * (1 - u ** 2 * 0.8),
        (u) => c(u) + 0.026 * (1 - u ** 2 * 0.8),
        20,
        1,
        -0.7,
        0.92,
      );
    });
  if (f.shadow > 0)
    add('eyeshadow', 'eyeshadow', 1, (g) =>
      area(
        g,
        (u) => lids.up(u) - 0.1,
        (u) => lids.up(u) + 0.42 * (0.6 + 0.4 * (1 - u * u)),
        20,
        6,
        -0.95,
        1.12,
      ),
    );

  /* 眉毛 */
  const bs = f.browSize / 100;
  const odd = x.browOdd * (side === 1 ? 1 : -1);
  const by =
    p.y + p.b * 1.02 + 1.05 + (f.browY / 100) * 0.9 + x.browY * 0.75 + Math.max(0, odd) * 0.7;
  const turn = (f.browTilt / 100) * 0.35 + x.browTilt * 0.42;
  const B: Record<BrowKind, { len: number; w: number; bend: number; tilt: number; taper: number }> =
    {
      soft: { len: 1, w: 0.3, bend: 0.28, tilt: 0, taper: 0.8 },
      straight: { len: 1, w: 0.32, bend: 0.06, tilt: 0.04, taper: 0.6 },
      arch: { len: 1.05, w: 0.27, bend: 0.5, tilt: 0.05, taper: 0.9 },
      sharp: { len: 1.08, w: 0.36, bend: 0.2, tilt: 0.24, taper: 1 },
      thick: { len: 0.96, w: 0.58, bend: 0.2, tilt: 0.06, taper: 0.6 },
      short: { len: 0.5, w: 0.5, bend: 0.12, tilt: 0, taper: 0.35 },
      thin: { len: 1.08, w: 0.16, bend: 0.4, tilt: 0, taper: 0.7 },
      droop: { len: 0.95, w: 0.32, bend: 0.22, tilt: -0.2, taper: 0.7 },
    };
  const b = B[f.brow];
  add('brow', 'brow', 6, (g) => {
    const half = 1.75 * b.len;
    const a = b.tilt + turn;
    const bend = b.bend + x.browBend * 0.35;
    const path = (t: number): P2 => {
      const u = t * 2 - 1;
      const lx = u * half;
      const ly = bend * (1 - u * u) - (u > 0 ? bend * 0.25 * u : 0);
      return [
        side * (p.x * 0.98 + 0.12 + lx * Math.cos(a) - ly * Math.sin(a)),
        by + lx * Math.sin(a) + ly * Math.cos(a),
      ];
    };
    g.stroke(
      path,
      (t) => bs * b.w * ease(-0.04, 0.12, t) * (1 - b.taper * ease(0.35, 1, t)) + 0.02,
      22,
    );
  });
  return out;
}

/** 每一片都朝外：面積是負的就翻過來（攤平的薄片朝前就好） */
function fixWinding(g: Geo): Geo {
  const p = g.position;
  let area = 0;
  for (let i = 0; i < g.index.length; i += 3) {
    const [a, b, c] = [g.index[i], g.index[i + 1], g.index[i + 2]].map(
      (v) => (v as number) * 3,
    ) as [number, number, number];
    area +=
      ((p[b] as number) - (p[a] as number)) * ((p[c + 1] as number) - (p[a + 1] as number)) -
      ((p[c] as number) - (p[a] as number)) * ((p[b + 1] as number) - (p[a + 1] as number));
  }
  if (area >= 0) return g;
  const index = g.index.slice();
  for (let i = 0; i < index.length; i += 3) {
    const t = index[i + 1] as number;
    index[i + 1] = index[i + 2] as number;
    index[i + 2] = t;
  }
  return { ...g, index };
}

function mouthLayers(f: Face, h: HeadModel, x: Expression, aside: number): Layer[] {
  const m = mouthPlace(f, h);
  const w = m.w * x.width * mix(1, 0.52, x.round);
  const o = clamp(x.open, 0, 1.2) * (0.62 + 0.38 * (f.mouthSize / 100));
  const mid: Curve = (u) => {
    const lift = x.smile * 0.5 * (u * u - 0.32) * (1 - 0.6 * x.round) + x.skew * 0.22 * u;
    if (x.mouth === 'cat')
      return lift * 0.35 - 0.24 * Math.sin(Math.PI * Math.min(1, Math.abs(u))) + 0.08;
    if (x.mouth === 'wave') return 0.13 * Math.sin(u * Math.PI * 2.5) + lift * 0.4;
    if (x.mouth === 'flat') return lift * 0.15;
    if (x.mouth === 'peak') return 0.24 - 0.42 * Math.abs(u);
    return lift;
  };
  const dome: Curve = (u) => Math.max(0, 1 - Math.abs(u) ** mix(2.6, 2, x.round)) ** 0.62;
  const up: Curve = (u) => mid(u) + o * mix(0.16, 0.75, x.round) * dome(u);
  const low: Curve = (u) => mid(u) - o * mix(1.42, 0.95, x.round) * dome(u);
  const X = (t: number) => (t * 2 - 1) * w + aside * SLIDE.mouth;
  const at = (c: Curve) => (t: number) => m.y + c(t * 2 - 1);
  const out: Layer[] = [];
  const add = (id: string, ink: Ink, order: number, draw: (g: Paper) => void) => {
    const g = new Paper(h.face, LIFT * order);
    draw(g);
    out.push({ id, ink, geo: fixWinding(g.b.done()), order });
  };
  add('mouthIn', 'mouthIn', 2, (g) => g.band(X, at(low), at(up), 28, 8));
  /* 舌頭與牙齒只佔嘴裡的一部分，張多大就露多少 */
  const inside = (u: number, v: number) => mix(low(u), up(u), v);
  add('tongue', 'tongue', 3, (g) =>
    g.band(
      (t) => X(0.18 + t * 0.64),
      (t) =>
        m.y + inside((0.18 + t * 0.64) * 2 - 1, 0) - x.tongue * 0.55 * Math.sin(Math.PI * t) ** 0.7,
      (t) => m.y + inside((0.18 + t * 0.64) * 2 - 1, mix(0.12, 0.44, Math.sin(Math.PI * t))),
      18,
      4,
    ),
  );
  add('teeth', 'teeth', 4, (g) => {
    const deepT = mix(0.17, 1, clamp(x.teeth, 0, 1)) * (x.teeth > 0.001 || o > 0.35 ? 1 : 0);
    g.band(
      (t) => X(0.07 + t * 0.86),
      (t) => m.y + inside((0.07 + t * 0.86) * 2 - 1, 1 - deepT),
      (t) => m.y + inside((0.07 + t * 0.86) * 2 - 1, 1),
      22,
      3,
    );
    if (f.fang)
      for (const s of [1, -1]) {
        const c = s * 0.5;
        const at = X((c + 1) / 2);
        const y = m.y + up(c) + 0.015;
        const l = 0.24 + 0.1 * Math.min(1, o);
        g.poly([
          [at - 0.12, y],
          [at, y - l],
          [at + 0.12, y],
        ]);
      }
  });
  const line = 0.085 * (0.7 + 0.3 * (f.mouthSize / 100));
  add('mouthUp', 'mouth', 5, (g) =>
    g.stroke(
      (t) => [X(t), at(up)(t)],
      (t) => line * (0.35 + 0.65 * Math.sin(Math.PI * t) ** 0.5) * (1 + 0.25 * Math.min(1, o * 3)),
      30,
    ),
  );
  add('mouthLow', 'mouth', 5, (g) =>
    g.stroke(
      (t) => [X(t), at(low)(t)],
      (t) => (o > 0.02 ? 1 : 0.0) * line * (0.3 + 0.7 * Math.sin(Math.PI * t) ** 0.5),
      30,
    ),
  );
  /* 牙齒全露（咬牙）時中間畫一條線 */
  add('clench', 'mouth', 5, (g) =>
    g.stroke(
      (t) => [X(0.05 + 0.9 * t), m.y + inside((0.05 + 0.9 * t) * 2 - 1, 0.5)],
      () => (x.teeth > 0.9 ? line * 0.7 : 0),
      20,
    ),
  );
  if (f.lips > 0)
    add('lip', 'lip', 1, (g) => {
      const full = 0.42;
      const c: Curve = (u) => 1 - Math.abs(u) ** 2.4;
      g.band(X, (t) => at(low)(t) - full * 0.95 * c(t * 2 - 1), at(low), 24, 3);
      g.band(
        X,
        at(up),
        (t) => {
          const u = t * 2 - 1;
          return at(up)(t) + full * 0.62 * c(u) * (1 - 0.35 * Math.exp(-((u / 0.16) ** 2)));
        },
        24,
        3,
      );
    });
  return out;
}

const star = (cx: number, cy: number, r: number, n = 5, k = 0.42): P2[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / n;
    const d = i % 2 ? r * k : r;
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d] as const;
  });

function markLayers(f: Face, h: HeadModel, x: Expression): Layer[] {
  const p = eyePlace(f, h);
  const m = mouthPlace(f, h);
  const out: Layer[] = [];
  const add = (id: string, ink: Ink, order: number, draw: (g: Paper) => void) => {
    const g = new Paper(h.face, LIFT * order);
    draw(g);
    out.push({ id, ink, geo: fixWinding(g.b.done()), order });
  };
  const noseY = 4.95 + (h.shape.noseY / 100) * 0.9;
  if (f.nose === 'dot')
    add('nose', 'nose', 1, (g) =>
      g.blob(0.16, noseY - 0.42, (a) => [Math.cos(a) * 0.17, Math.sin(a) * 0.1], 14, 1),
    );
  if (f.nose === 'shade')
    add('nose', 'nose', 1, (g) =>
      g.poly([
        [0.02, noseY - 0.62],
        [0.46, noseY - 0.46],
        [0.42, noseY - 0.14],
        [0.12, noseY + 0.1],
      ]),
    );
  if (f.nose === 'line')
    add('nose', 'nose', 1, (g) =>
      g.stroke(
        (t) => [0.3 - 0.36 * t * t, noseY + 0.9 - 1.35 * t],
        (t) => 0.09 * Math.sin(Math.PI * (0.1 + 0.8 * t)),
        12,
      ),
    );
  const cheekY = p.y - p.b * 0.95 - 0.5;
  add('blush', 'blush', 1, (g) => {
    for (const s of [1, -1])
      g.blob(s * (p.x + 0.75), cheekY, (a) => [Math.cos(a) * 1.75, Math.sin(a) * 0.95], 22, 4);
  });
  /* 害羞的斜線 */
  add('blushLine', 'mark', 2, (g) => {
    const on = clamp((x.blush - 0.55) * 3, 0, 1);
    for (const s of [1, -1])
      for (let i = -1; i <= 1; i++)
        g.stroke(
          (t) => [s * (p.x + 0.6) + i * 0.5 + (t - 0.5) * 0.34, cheekY + (t - 0.5) * 0.7],
          (t) => on * 0.07 * Math.sin(Math.PI * (0.1 + 0.8 * t)),
          6,
        );
  });
  for (const k of f.marks) {
    if (k === 'mole-eye')
      add(k, 'mark', 2, (g) =>
        g.blob(p.x + 1.15, cheekY + 0.55, (a) => [Math.cos(a) * 0.13, Math.sin(a) * 0.13], 12, 1),
      );
    if (k === 'mole-mouth')
      add(k, 'mark', 2, (g) =>
        g.blob(-1.35, m.y - 0.65, (a) => [Math.cos(a) * 0.12, Math.sin(a) * 0.12], 12, 1),
      );
    if (k === 'freckles')
      add(k, 'nose', 2, (g) => {
        for (const s of [1, -1])
          for (const [i, [dx, dy]] of [
            [-1.2, 0.1],
            [-0.5, 0.35],
            [0.1, -0.1],
            [0.8, 0.25],
            [-0.8, -0.35],
            [1.2, -0.2],
          ].entries()) {
            const r = 0.09 + (i % 3) * 0.018;
            g.blob(
              s * (p.x - 0.2 + (dx as number)),
              cheekY + 0.35 + (dy as number),
              (a) => [Math.cos(a) * r, Math.sin(a) * r],
              8,
              1,
            );
          }
      });
    if (k === 'scar-cheek')
      add(k, 'mark', 2, (g) => {
        g.stroke(
          (t) => [-4.9 + t * 2.4, cheekY - 0.7 + t * 0.9],
          (t) => 0.15 * Math.sin(Math.PI * (0.06 + 0.88 * t)),
          12,
        );
        for (const t of [0.25, 0.5, 0.75])
          g.stroke(
            (v) => [
              -4.9 + t * 2.4 - 0.12 + v * 0.24 + 0.05,
              cheekY - 0.7 + t * 0.9 + 0.36 - v * 0.72,
            ],
            (v) => 0.08 * Math.sin(Math.PI * (0.1 + 0.8 * v)),
            5,
          );
      });
    if (k === 'scar-eye')
      add(k, 'mark', 4, (g) => {
        g.stroke(
          (t) => [-p.x - 0.5 + t * 0.7, p.y + p.b + 1.9 - t * 1.5],
          (t) => 0.17 * Math.sin(Math.PI * (0.1 + 0.7 * t)),
          8,
        );
        g.stroke(
          (t) => [-p.x + 0.35 + t * 0.55, p.y - p.b * 0.85 - t * 1.9],
          (t) => 0.17 * Math.sin(Math.PI * (0.25 + 0.72 * t)),
          8,
        );
      });
    if (k === 'scar-nose')
      add(k, 'mark', 2, (g) => {
        g.stroke(
          (t) => [-1.9 + t * 3.8, noseY + 0.75 + Math.sin(t * Math.PI) * 0.18],
          (t) => 0.13 * Math.sin(Math.PI * (0.05 + 0.9 * t)),
          16,
        );
        for (const u of [-1.0, 0, 1.0])
          g.stroke(
            (v) => [u, noseY + 1.2 - v * 0.62],
            () => 0.07,
            4,
          );
      });
    if (k === 'star') add(k, 'paint', 2, (g) => g.poly(star(p.x + 0.9, cheekY - 0.15, 0.62)));
    if (k === 'heart')
      add(k, 'paint', 2, (g) =>
        g.blob(
          p.x + 0.9,
          cheekY - 0.1,
          (a) => {
            const t = a - Math.PI / 2;
            const s = Math.sin(t);
            return [
              0.52 * s ** 3 * -1,
              0.036 *
                (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
            ];
          },
          36,
          2,
        ),
      );
    if (k === 'tear')
      add(k, 'paint', 2, (g) =>
        g.blob(
          -p.x - 0.5,
          cheekY - 0.35,
          (a) => [
            Math.cos(a) * 0.36 * (1 - 0.62 * Math.max(0, Math.sin(a))),
            Math.sin(a) * (Math.sin(a) > 0 ? 0.85 : 0.4),
          ],
          28,
          2,
        ),
      );
    if (k === 'crescent')
      add(k, 'paint', 2, (g) => {
        const y = p.y + p.b + 3.2;
        g.stroke(
          (t) => {
            const a = mix(-0.3, Math.PI + 0.3, t) + Math.PI;
            return [Math.cos(a) * 0.85, y + Math.sin(a) * 0.85];
          },
          (t) => 0.42 * Math.sin(Math.PI * t),
          26,
        );
      });
    if (k === 'stubble')
      add(k, 'mark', 2, (g) => {
        const m = mouthPlace(f, h);
        /* 一點一點的短鬍子：下巴、嘴角旁邊、人中兩側，照固定的間隔錯開 */
        for (let row = 0; row < 7; row++)
          for (let i = -9; i <= 9; i++) {
            const x = (i + (row % 2 ? 0.5 : 0)) * 0.44;
            const y = 0.25 + row * 0.52 + Math.abs(x) * 0.12;
            const nearLips = Math.abs(x) < m.w + 0.5 && Math.abs(y - m.y) < 0.62;
            const above = y > m.y + 0.6 && (Math.abs(x) > 2.1 || Math.abs(x) < 0.25);
            if (nearLips || above || y > m.y + 1.5 || Math.abs(x) > 4.1 - row * 0.12) continue;
            g.stroke(
              (t) => [x + t * 0.03 * i, y + 0.11 - t * 0.22],
              () => 0.055,
              2,
            );
          }
      });
    if (k === 'whiskers')
      add(k, 'mark', 2, (g) => {
        for (const s of [1, -1])
          for (const i of [0, 1, 2])
            g.stroke(
              (t) => [s * (3.5 + t * 2.1), 3.55 - i * 0.72 + (1 - i) * t * 0.35],
              (t) => 0.1 * Math.sin(Math.PI * (0.08 + 0.84 * t)),
              10,
            );
      });
    if (k === 'stripe')
      add(k, 'paint', 2, (g) => {
        for (const s of [1, -1])
          for (const i of [0, 1])
            g.stroke(
              (t) => [s * (p.x - 0.7 + t * 2.7), cheekY + 0.15 - i * 0.62 - t * 0.1],
              (t) => 0.32 * ease(0, 0.12, t) * (1 - 0.5 * t),
              12,
            );
      });
    if (k === 'fang-paint')
      add(k, 'paint', 2, (g) => {
        for (const s of [1, -1])
          g.poly([
            [s * (p.x - 0.35), cheekY + 0.45],
            [s * (p.x + 0.55), cheekY + 0.42],
            [s * (p.x + 0.12), cheekY - 1.5],
          ]);
      });
    if (k === 'plaster')
      add(k, 'plaster', 2, (g) => {
        const [cx, cy] = [p.x + 0.55, cheekY - 0.25];
        const a = -0.32;
        const at = (u: number, v: number): P2 => [
          cx + u * Math.cos(a) - v * Math.sin(a),
          cy + u * Math.sin(a) + v * Math.cos(a),
        ];
        g.poly(
          Array.from({ length: 24 }, (_, i) => {
            const t = (i / 24) * Math.PI * 2;
            const c = Math.cos(t);
            return at(Math.sign(c) * Math.min(1.25, Math.abs(c) * 1.7), Math.sin(t) * 0.5);
          }),
        );
      });
  }
  /* 漫畫的記號：沒有用到時縮成一點 */
  add('gloom', 'gloom', 7, (g) => {
    const on = x.gloom > 0.01 ? 1 : 0;
    g.band(
      (t) => (t * 2 - 1) * 7.2 * on,
      (t) => mix(14, p.y - 0.4 + Math.abs(t * 2 - 1) * 0.8, on),
      () => 15.5,
      28,
      12,
    );
  });
  add('tears', 'tear', 7, (g) => {
    const on = clamp(x.tears, 0, 1);
    for (const s of [1, -1]) {
      const lx = s * (p.x + p.a * 0.55);
      const top = p.y - p.b * 0.55;
      g.blob(lx, top - 0.3 * on, (a) => [Math.cos(a) * 0.42 * on, Math.sin(a) * 0.36 * on], 18, 2);
      const run = ease(0.45, 1, x.tears);
      g.stroke(
        (t) => [lx + s * 0.12 * t, top - 0.3 - t * 4.1 * run],
        (t) => run * (0.3 + 0.28 * t) * ease(1.02, 0.9, t),
        14,
      );
    }
  });
  add('sweat', 'tear', 7, (g) => {
    const on = clamp(x.sweat, 0, 1);
    g.blob(
      -6.2,
      p.y + 3.4,
      (a) => [
        Math.cos(a) * 0.55 * on * (1 - 0.7 * Math.max(0, Math.sin(a))),
        Math.sin(a) * on * (Math.sin(a) > 0 ? 1.35 : 0.62),
      ],
      28,
      2,
    );
  });
  add('anger', 'anger', 8, (g) => {
    const on = clamp(x.anger, 0, 1);
    const [cx, cy] = [5.0, p.y + p.b + 3.2];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.35;
      g.stroke(
        (t) => {
          const u = (t * 2 - 1) * 0.62;
          const v = 0.3 + 0.55 * u * u * 1.6;
          const [lx, ly] = [u, v];
          return [
            cx + on * (lx * Math.cos(a) - ly * Math.sin(a)) * 1.15,
            cy + on * (lx * Math.sin(a) + ly * Math.cos(a)) * 1.15,
          ];
        },
        (t) => on * 0.2 * Math.sin(Math.PI * (0.12 + 0.76 * t)),
        10,
      );
    }
  });
  return out;
}

/**
 * aside：鏡頭繞到哪一邊（−1～1，正的＝看著角色的左臉），0 是正面。
 * 正面畫對的臉，轉到側面眼睛和嘴巴會擠在邊緣，所以跟著往看得到的那一邊移一點，和漫畫家畫側臉一樣。
 */
export const faceLayers = (f: Face, h: HeadModel, x: Expression, aside = 0): Layer[] => [
  ...eyeLayers(f, h, x, 1, Math.max(0, aside)),
  ...eyeLayers(f, h, x, -1, Math.max(0, -aside)),
  ...mouthLayers(f, h, x, aside),
  ...markLayers(f, h, x),
];

export const plainFace = (): Face => ({
  eye: 'round',
  eyeSize: 100,
  eyeWidth: 100,
  eyeHeight: 100,
  eyeGap: 0,
  eyeY: 0,
  eyeTilt: 0,
  iris: 100,
  lash: 'wing',
  lashSize: 100,
  lowerLash: false,
  crease: true,
  brow: 'soft',
  browSize: 100,
  browY: 0,
  browTilt: 0,
  nose: 'dot',
  mouthSize: 100,
  mouthY: 0,
  lips: 0,
  blush: 35,
  shadow: 0,
  fang: false,
  marks: [],
});

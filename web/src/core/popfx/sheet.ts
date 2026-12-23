/** 動畫風特效的共用底子：設定、一格裡有哪些東西、寫東西用的紙與緩動。 */
import { createRandom } from '@/core/timeline/random';
import type { Pt } from '@/core/vector/kit';
import { Goo, type GooShape } from './goo';
import type { PopShape } from './shapes';

export const POP_KINDS = [
  'burst',
  'rise',
  'fountain',
  'swirl',
  'beat',
  'shoot',
  'crack',
  'gather',
  'puff',
  'orbit',
  'fall',
  'firework',
  'blast',
  'cross',
  'ripple',
  'spin',
  'beads',
  'chain',
  'stripe',
  'flood',
  'cloud',
  'dust',
  'dash',
  'steam',
  'splash',
  'splat',
  'drip',
  'boil',
  'slosh',
] as const;
export type PopKind = (typeof POP_KINDS)[number];
export const POP_LABEL: Record<PopKind, string> = {
  burst: '爆開',
  rise: '往上飄',
  fountain: '噴泉',
  swirl: '漩渦',
  beat: '心跳',
  shoot: '流星',
  crack: '碎裂',
  gather: '聚成形狀',
  puff: '一個個冒出',
  orbit: '繞圈',
  fall: '落下',
  firework: '煙火',
  blast: '色塊爆開',
  cross: '十字閃光',
  ripple: '圓圈擴散',
  spin: '弧線繞圈',
  beads: '圓點四散',
  chain: '連環爆',
  stripe: '長條劃過',
  flood: '蓋滿畫面',
  cloud: '煙霧炸開',
  dust: '落地揚塵',
  dash: '衝刺煙尾',
  steam: '往上冒煙',
  splash: '水花濺起',
  splat: '液體噴開',
  drip: '往下流',
  boil: '咕嘟冒泡',
  slosh: '液體漩渦',
};
/** 動作的分類：圖案是一顆一顆的，後三類是會黏在一起、蝕空的色塊 */
export const POP_GROUPS = [
  {
    id: 'shape',
    label: '圖案',
    kinds: [
      'burst',
      'rise',
      'fountain',
      'swirl',
      'beat',
      'shoot',
      'crack',
      'gather',
      'puff',
      'orbit',
      'fall',
      'firework',
    ],
  },
  {
    id: 'pop',
    label: '普普',
    kinds: ['blast', 'cross', 'ripple', 'spin', 'beads', 'chain', 'stripe', 'flood'],
  },
  { id: 'smoke', label: '軟煙', kinds: ['cloud', 'dust', 'dash', 'steam'] },
  { id: 'liquid', label: '液體', kinds: ['splash', 'splat', 'drip', 'boil', 'slosh'] },
] as const satisfies readonly { id: string; label: string; kinds: readonly PopKind[] }[];
export type PopGroup = (typeof POP_GROUPS)[number]['id'];
export const popGroup = (kind: PopKind): PopGroup =>
  POP_GROUPS.find((g) => (g.kinds as readonly PopKind[]).includes(kind))!.id;

/** 頭尾相接、可以一直播的 */
export const LOOPS: ReadonlySet<PopKind> = new Set([
  'rise',
  'beat',
  'puff',
  'orbit',
  'fall',
  'steam',
  'drip',
  'boil',
]);
/** 鋪滿整個畫面的（位置不用調） */
export const WIDE: ReadonlySet<PopKind> = new Set(['rise', 'fall', 'flood', 'drip', 'boil']);
/** 可以轉方向的 */
export const AIMED: ReadonlySet<PopKind> = new Set([
  'fountain',
  'shoot',
  'puff',
  'stripe',
  'dash',
  'steam',
  'splash',
]);
/** 建議的長度（秒） */
export const POP_SECONDS: Record<PopKind, number> = {
  burst: 2,
  rise: 5,
  fountain: 2.5,
  swirl: 2.5,
  beat: 2.4,
  shoot: 2.5,
  crack: 2.5,
  gather: 3,
  puff: 3,
  orbit: 3,
  fall: 5,
  firework: 3,
  blast: 1.6,
  cross: 1.2,
  ripple: 1.4,
  spin: 1.6,
  beads: 1.5,
  chain: 2.4,
  stripe: 1.4,
  flood: 2.4,
  cloud: 1.8,
  dust: 1.6,
  dash: 1.6,
  steam: 4,
  splash: 1.6,
  splat: 1.6,
  drip: 4,
  boil: 4,
  slosh: 2,
};

export interface PopFx {
  kind: PopKind;
  /** null＝用文字（外圍的點改成圓形） */
  shape: PopShape | null;
  width: number;
  height: number;
  /** 一輪幾秒 */
  seconds: number;
  /** 中心，0～1（鋪滿畫面的用不到） */
  x: number;
  y: number;
  /** 倍率：整體大小、小圖案的大小、數量、散開的範圍 */
  scale: number;
  size: number;
  amount: number;
  spread: number;
  /** 方向（度，0＝照原本的方向，順時針） */
  angle: number;
  seed: number;
  /** 普普、軟煙、液體：另外撒一些圖案進去 */
  mix: boolean;
}
export const defaultPopFx = (kind: PopKind, width: number, height: number): PopFx => ({
  kind,
  shape: 'heart',
  width,
  height,
  seconds: POP_SECONDS[kind],
  x: 0.5,
  y: 0.5,
  scale: 1,
  size: 1,
  amount: 1,
  spread: 1,
  angle: 0,
  seed: 1,
  mix: false,
});

export type Mark =
  | {
      type: 'shape';
      x: number;
      y: number;
      /** 高（px） */
      size: number;
      /** 度 */
      rotate: number;
      /** 0＝實心，1＝不見 */
      hole: number;
      /** 0～1：用第幾個顏色 */
      tone: number;
      /** 先挖掉底下的，和別的圖案之間留一道縫（光圈不挖） */
      solid: boolean;
      /** 只畫這些多邊形都包到的部分（圖案的座標，100 × 100） */
      clips?: readonly (readonly Pt[])[];
    }
  /** 尾巴與光線：沿著點走，粗細從 0 到 width（needle＝兩頭都尖） */
  | { type: 'streak'; points: readonly Pt[]; width: number; needle: boolean; tone: number }
  /** 碎片 */
  | { type: 'chip'; points: readonly Pt[]; tone: number }
  /** 在圖案上挖一道裂縫（圖案的座標） */
  | {
      type: 'cut';
      x: number;
      y: number;
      size: number;
      rotate: number;
      points: readonly Pt[];
      width: number;
    }
  /** 融在一起的色塊（even-odd 填滿） */
  | {
      type: 'goo';
      loops: readonly (readonly Pt[])[];
      /** 第幾個顏色：0 主色、1 第二層或陰影、2 點綴；不夠就輪回來 */
      ink: number;
      /** base＝一塊新的；over＝疊在上面的另一塊；inner＝同一塊裡的內圈；lit＝同一塊的亮面 */
      part: GooPart;
    };
export type GooPart = 'base' | 'over' | 'inner' | 'lit';
export interface GooInk {
  ink: number;
  /** 往裡縮多少（短邊＝1） */
  inset?: number;
  /** 光從哪裡來：只畫和往這個方向移開的自己重疊的部分 */
  lit?: Pt;
}

export const TAU = Math.PI * 2;
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const frac = (v: number) => {
  const f = v - Math.floor(v);
  return f > 1 - 1e-9 ? 0 : f;
};
export const out3 = (t: number) => 1 - (1 - t) ** 3;
export const out5 = (t: number) => 1 - (1 - t) ** 5;
export const in2 = (t: number) => t * t;
export const soft = (t: number) => t * t * (3 - 2 * t);
/** 彈出來：超過一點再回來 */
export const pop = (t: number) =>
  t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2;
/** 開始消失就先挖出一個看得到的洞 */
export const hollow = (u: number, a: number, b: number) => {
  const p = seg(u, a, b);
  return p <= 0 ? 0 : 0.36 + 0.64 * p ** 0.75;
};
export const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * seg(t, a, b));

/** 一格的紙：座標以中心為原點、短邊為 1，寫進去時換成 px */
export class Sheet {
  readonly marks: Mark[] = [];
  readonly s: number;
  private readonly cx: number;
  private readonly cy: number;
  constructor(readonly fx: PopFx) {
    this.s = Math.min(fx.width, fx.height) * fx.scale;
    this.cx = fx.x * fx.width;
    this.cy = fx.y * fx.height;
  }
  at(x: number, y: number): Pt {
    return [this.cx + x * this.s, this.cy + y * this.s];
  }
  shape(
    x: number,
    y: number,
    size: number,
    o: {
      rotate?: number;
      hole?: number;
      tone?: number;
      solid?: boolean;
      clips?: readonly (readonly Pt[])[];
    } = {},
  ): void {
    const hole = o.hole ?? 0;
    if (size <= 0.002 || hole >= 0.985) return;
    const [px, py] = this.at(x, y);
    this.marks.push({
      type: 'shape',
      x: px,
      y: py,
      size: size * this.s,
      rotate: o.rotate ?? 0,
      hole,
      tone: o.tone ?? 0,
      solid: o.solid ?? true,
      ...(o.clips ? { clips: o.clips } : {}),
    });
  }
  /** 往外擴的光圈：只剩左右兩道的細線 */
  ring(p: number, from: number, to: number, x = 0, y = 0, tone = 0): void {
    if (p <= 0 || p >= 1) return;
    this.shape(x, y, lerp(from, to, out3(p)), { hole: lerp(0.84, 0.985, p), solid: false, tone });
  }
  streak(points: readonly Pt[], width: number, needle = false, tone = 0): void {
    if (width <= 0.0008 || points.length < 2) return;
    this.marks.push({
      type: 'streak',
      points: points.map(([x, y]) => this.at(x, y)),
      width: width * this.s,
      needle,
      tone,
    });
  }
  /** 從中心射出去的一根光線 */
  needle(a: number, r0: number, r1: number, p: number, width: number, x = 0, y = 0): void {
    if (p <= 0 || p >= 1) return;
    const tip = lerp(r0, r1, out3(clamp(p * 1.6)));
    const end = lerp(r0, r1, in2(p));
    this.streak(
      [
        [x + Math.cos(a) * end, y + Math.sin(a) * end],
        [x + Math.cos(a) * tip, y + Math.sin(a) * tip],
      ],
      width * (1 - p) ** 0.5,
      true,
    );
  }
  /** 一塊融在一起的色塊，由外（下）往內（上）上色；很大的形狀格子可以粗一點（rough） */
  goo(shape: GooShape, inks: readonly GooInk[], over = false, rough = 1): void {
    const { fx, s } = this;
    const pad = 0.08;
    const [x0, y0] = [-this.cx / s - pad, -this.cy / s - pad];
    const view = { x0, y0, x1: x0 + fx.width / s + 2 * pad, y1: y0 + fx.height / s + 2 * pad };
    const goo = Goo.of(shape, view, (rough * Math.min(6, Math.max(1.5, s / 180))) / s);
    if (!goo) return;
    for (const [i, { ink, inset = 0, lit }] of inks.entries()) {
      const loops = (lit ? goo.lit(...lit) : goo).edges(inset);
      if (!loops.length) {
        if (i === 0) return;
        continue;
      }
      this.marks.push({
        type: 'goo',
        loops: loops.map((l) => l.map(([x, y]) => this.at(x, y))),
        ink,
        part: i === 0 ? (over ? 'over' : 'base') : lit ? 'lit' : 'inner',
      });
    }
  }
  chip(points: readonly Pt[], tone = 0): void {
    this.marks.push({ type: 'chip', points: points.map(([x, y]) => this.at(x, y)), tone });
  }
}
export type Motion = (g: Sheet, u: number) => void;
export const count = (n: number, amount: number) => Math.max(1, Math.round(n * amount));
export const rnd = (fx: PopFx, tag = '') => createRandom(`pop-${fx.kind}-${fx.seed}${tag}`);

/** 往四面八方散開的一群；u 是這一群自己的時間 */
export function scatter(
  g: Sheet,
  u: number,
  tag: string,
  o: { n: number; near: number; far: number; big: number; x?: number; y?: number; flat?: number },
): void {
  const r = rnd(g.fx, tag);
  const n = count(o.n, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + r.range(0.1, 0.9))) / n - Math.PI / 2;
    const reach = lerp(o.near, o.far, r.next()) * g.fx.spread;
    const size = o.big * lerp(0.28, 1, r.next() ** 2.2) * g.fx.size;
    const late = r.range(0, 0.1);
    const end = r.range(0.45, 0.68);
    const tilt = r.signed() * 24;
    const tone = r.next();
    const p = seg(u, late, 0.62 + late);
    if (u < late) continue;
    const d = reach * out5(p);
    g.shape(
      (o.x ?? 0) + Math.cos(a) * d,
      (o.y ?? 0) + Math.sin(a) * d * (o.flat ?? 0.82) + 0.05 * in2(u),
      size * pop(seg(u, late, late + 0.16)),
      { rotate: tilt, hole: hollow(u, end, end + 0.27), tone },
    );
  }
}
/** 鋪滿畫面的：每一顆自己的一生（p）走完就重來，頭尾看不見，所以接得起來 */
export function across(g: Sheet, u: number, up: boolean, share = 1): void {
  const { fx } = g;
  const r = rnd(fx);
  const wide = fx.width / g.s / 2;
  const tall = fx.height / g.s / 2;
  const n = count((up ? 26 : 30) * share * Math.max(0.5, (wide * tall) / 0.44), fx.amount);
  const list: { size: number; draw: () => void }[] = [];
  for (let i = 0; i < n; i++) {
    const x = lerp(-wide, wide, (i + r.next()) / n);
    const size = lerp(0.045, 0.18, r.next() ** 1.7) * fx.size;
    /* 一輪走一次或兩次：小的（遠的）慢 */
    const turns = r.next() < 0.3 ? 2 : 1;
    const phase = r.next();
    const waves = r.range(0.8, 1.9);
    const start = r.next();
    const sway = r.range(0.02, 0.055) * fx.spread;
    const tone = r.next();
    const spin = r.signed();
    const base = r.range(-0.1, 0.95);
    const rise = r.range(0.5, 0.85);
    const p = frac(phase + turns * u);
    const wag = Math.sin(TAU * (start + waves * p));
    list.push({
      size,
      draw: () =>
        up
          ? g.shape(
              x + wag * sway,
              lerp(base * tall, base * tall - rise * tall * 1.5, p),
              size * pop(seg(p, 0, 0.12)),
              { rotate: wag * 15, hole: hollow(p, 0.7, 0.98), tone },
            )
          : g.shape(x + wag * sway * 1.6, lerp(-tall - size, tall + size, p), size, {
              rotate: spin * 200 * p + wag * 16,
              tone,
            }),
    });
  }
  for (const v of list.sort((a, b) => a.size - b.size)) v.draw();
}
export const turned = (g: Sheet, x: number, y: number): Pt => {
  const a = (g.fx.angle * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

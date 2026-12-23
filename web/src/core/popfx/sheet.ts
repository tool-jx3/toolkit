/** 動畫風特效的共用底子：設定、一格裡有哪些東西、寫東西用的紙與緩動。 */
import { createRandom } from '@/core/timeline/random';
import type { Pt } from '@/core/vector/kit';
import { Goo, type GooShape } from './goo';
import type { PopShape } from './shapes';

/** 一種動作：名字與建議的長度（秒） */
const k = (label: string, seconds: number) => ({ label, seconds });
/** 動作照種類分。「圖案」是一顆一顆的；普普、軟煙、液體是會黏在一起、蝕空的色塊；其他是平塗的圖形 */
const CATALOG = {
  shape: {
    label: '圖案',
    kinds: {
      burst: k('爆開', 2),
      rise: k('往上飄', 5),
      fountain: k('噴泉', 2.5),
      swirl: k('漩渦', 2.5),
      beat: k('心跳', 2.4),
      shoot: k('流星', 2.5),
      crack: k('碎裂', 2.5),
      gather: k('聚成形狀', 3),
      puff: k('一個個冒出', 3),
      orbit: k('繞圈', 3),
      fall: k('落下', 5),
      firework: k('煙火', 3),
    },
  },
  emote: {
    label: '情緒',
    kinds: {
      vein: k('怒筋跳動', 1.6),
      huff: k('氣呼呼', 1.6),
      sweat: k('冒冷汗', 2.4),
      spray: k('汗水飛濺', 1.4),
      notice: k('突然注意到', 1.6),
      bulb: k('靈光燈泡', 2),
      zzz: k('呼呼大睡', 3.6),
      snot: k('鼻涕泡泡', 3),
      gloom: k('陰沉直線', 2.4),
      blush: k('臉紅', 2),
      silence: k('沉默點點', 2.4),
      dizzy: k('頭昏眼花', 2.4),
      tangle: k('心亂如麻', 3),
      tears: k('淚流不止', 1.6),
      shock: k('晴天霹靂', 1.2),
      glare: k('互瞪火花', 1.2),
      soul: k('靈魂出竅', 3),
      bloom: k('心花怒放', 3),
    },
  },
  shine: {
    label: '閃亮',
    kinds: {
      glint: k('星芒綻放', 1.2),
      prism: k('菱形綻放', 1.2),
      compass: k('羅盤星芒', 1.4),
      gleam: k('一道反光', 1.2),
      comet: k('星塵拖尾', 1.8),
      twinkle: k('一閃一閃', 3),
      halo: k('光環環繞', 3),
      bubbles: k('泡泡上升', 5),
    },
  },
  hit: {
    label: '衝擊',
    kinds: {
      impact: k('打中', 1),
      comic: k('漫畫爆炸框', 2.4),
      beams: k('放射光束', 1.4),
      shockwave: k('地面衝擊波', 1.2),
      shatter: k('畫面碎裂', 2.2),
      focus: k('集中線', 1.2),
      speed: k('速度線', 1.2),
    },
  },
  status: {
    label: '狀態',
    kinds: {
      up: k('能力提升', 2),
      down: k('能力下降', 2),
      heal: k('恢復', 2.4),
      levelup: k('升級', 2.4),
      guard: k('防護罩', 2.4),
      aura: k('鬥氣', 1.6),
      gust: k('旋風', 1.6),
      freeze: k('結冰', 2.4),
      poison: k('中毒', 3),
      strike: k('落雷', 1),
      bind: k('鎖鏈束縛', 2.4),
    },
  },
  eerie: {
    label: '怪異',
    kinds: {
      eye: k('睜開的眼睛', 3),
      eyes: k('滿是眼睛', 4),
      tentacle: k('觸手伸出', 3),
      rift: k('空間裂縫', 2.6),
      hypno: k('催眠漩渦', 3),
      omen: k('星辰連線', 3),
      creep: k('黑暗侵蝕', 4),
      hands: k('手印', 3),
    },
  },
  cover: {
    label: '轉場',
    kinds: {
      bands: k('斜帶掃過', 1.8),
      halftone: k('網點蓋滿', 1.8),
      tiles: k('菱格翻滿', 1.8),
      rounds: k('圓形套色', 1.8),
      stamp: k('圖案蓋滿', 2),
    },
  },
  pop: {
    label: '普普',
    kinds: {
      blast: k('色塊爆開', 1.6),
      cross: k('十字閃光', 1.2),
      ripple: k('圓圈擴散', 1.4),
      spin: k('弧線繞圈', 1.6),
      beads: k('圓點四散', 1.5),
      chain: k('連環爆', 2.4),
      stripe: k('長條劃過', 1.4),
      flood: k('蓋滿畫面', 2.4),
    },
  },
  smoke: {
    label: '軟煙',
    kinds: {
      cloud: k('煙霧炸開', 1.8),
      dust: k('落地揚塵', 1.6),
      dash: k('衝刺煙尾', 1.6),
      steam: k('往上冒煙', 4),
    },
  },
  liquid: {
    label: '液體',
    kinds: {
      splash: k('水花濺起', 1.6),
      splat: k('液體噴開', 1.6),
      drip: k('往下流', 4),
      boil: k('咕嘟冒泡', 4),
      slosh: k('液體漩渦', 2),
    },
  },
} as const;
export type PopGroup = keyof typeof CATALOG;
/** 某幾類的動作 */
export type PopIn<G extends PopGroup> = { [K in G]: keyof (typeof CATALOG)[K]['kinds'] }[G];
export type PopKind = PopIn<PopGroup>;
export const POP_GROUPS = (Object.keys(CATALOG) as PopGroup[]).map((id) => ({
  id,
  label: CATALOG[id].label as string,
  kinds: Object.keys(CATALOG[id].kinds) as PopKind[],
}));
export const POP_KINDS: readonly PopKind[] = POP_GROUPS.flatMap((g) => g.kinds);
const each = <V>(pick: (v: { label: string; seconds: number }) => V) =>
  Object.fromEntries(
    Object.values(CATALOG).flatMap((g) => Object.entries(g.kinds).map(([id, v]) => [id, pick(v)])),
  ) as Record<PopKind, V>;
export const POP_LABEL = each((v) => v.label);
/** 建議的長度（秒） */
export const POP_SECONDS = each((v) => v.seconds);
export const popGroup = (kind: PopKind): PopGroup =>
  POP_GROUPS.find((g) => g.kinds.includes(kind))!.id;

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
  'vein',
  'huff',
  'sweat',
  'spray',
  'notice',
  'bulb',
  'zzz',
  'snot',
  'gloom',
  'blush',
  'silence',
  'dizzy',
  'tangle',
  'tears',
  'shock',
  'glare',
  'soul',
  'bloom',
  'twinkle',
  'halo',
  'bubbles',
  'focus',
  'speed',
  'up',
  'down',
  'heal',
  'aura',
  'gust',
  'poison',
  'eyes',
  'hypno',
  'creep',
]);
/** 鋪滿整個畫面的（位置不用調） */
export const WIDE: ReadonlySet<PopKind> = new Set([
  'rise',
  'fall',
  'flood',
  'drip',
  'boil',
  'twinkle',
  'bubbles',
  'speed',
  'eyes',
  'creep',
  'hands',
  'bands',
  'halftone',
  'tiles',
]);
/** 可以轉方向的 */
export const AIMED: ReadonlySet<PopKind> = new Set([
  'fountain',
  'shoot',
  'puff',
  'stripe',
  'dash',
  'steam',
  'splash',
  'notice',
  'spray',
  'comet',
  'gleam',
  'impact',
  'speed',
  'up',
  'down',
  'tentacle',
  'rift',
  'bands',
  'halftone',
  'tiles',
]);
/** 在色塊、圖形之外自己就會用到選的圖案（或字）的 */
export const MARKED: ReadonlySet<PopKind> = new Set(['stamp']);
/** 會不會一直循環：循環的動作打開「只播一次」就不循環 */
export const popLoops = (fx: Pick<PopFx, 'kind' | 'once'>): boolean =>
  LOOPS.has(fx.kind) && !fx.once;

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
  /** 圖案以外的種類：另外撒一些圖案進去（漫畫爆炸框是放在框的中間） */
  mix: boolean;
  /** 循環的動作改成只播一次：彈出來、演完、縮回去（鋪滿畫面的用不到） */
  once: boolean;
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
  once: false,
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
      /** 直的邊（圖形）；沒有寫的是滑順的曲線、even-odd。solid＝nonzero（重疊不會變成洞，洞要反方向繞）、holes＝even-odd */
      sharp?: 'solid' | 'holes';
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
  /** 平塗的圖形：直接給輪廓（一圈一圈的點）。單一顏色時 lit 不畫，over、inner 用一道縫隔開 */
  flat(
    loops: readonly (readonly Pt[])[],
    ink = 0,
    part: GooPart = 'base',
    sharp: 'solid' | 'holes' = 'solid',
  ): void {
    const list = loops.filter((l) => l.length > 2);
    if (!list.length) return;
    this.marks.push({
      type: 'goo',
      loops: list.map((l) => l.map(([x, y]) => this.at(x, y))),
      ink,
      part,
      sharp,
    });
  }
  /** 看得到的範圍（中心為原點）的一半 */
  get wide(): number {
    return this.fx.width / this.s / 2;
  }
  get tall(): number {
    return this.fx.height / this.s / 2;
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

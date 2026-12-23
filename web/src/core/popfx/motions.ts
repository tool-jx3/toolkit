/**
 * 動畫風特效的動作（純計算）：給設定與時間，回傳這一格要畫的東西（由後往前）。
 * 平塗、沒有漸層也沒有半透明：消失是從中間挖空、剩下一圈細線、斷成兩道弧再不見。
 * 循環的動作（LOOPS）頭尾相接；其他的從空的開始、在結束前全部消失，重播也不會跳。
 */
import { createRandom } from '@/core/timeline/random';
import type { Pt } from '@/core/vector/kit';
import { outline, type PopShape } from './shapes';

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
};
/** 頭尾相接、可以一直播的 */
export const LOOPS: ReadonlySet<PopKind> = new Set(['rise', 'beat', 'puff', 'orbit', 'fall']);
/** 鋪滿整個畫面的（位置不用調） */
export const WIDE: ReadonlySet<PopKind> = new Set(['rise', 'fall']);
/** 可以轉方向的 */
export const AIMED: ReadonlySet<PopKind> = new Set(['fountain', 'shoot', 'puff']);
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
    };

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const frac = (v: number) => {
  const f = v - Math.floor(v);
  return f > 1 - 1e-9 ? 0 : f;
};
const out3 = (t: number) => 1 - (1 - t) ** 3;
const out5 = (t: number) => 1 - (1 - t) ** 5;
const in2 = (t: number) => t * t;
const soft = (t: number) => t * t * (3 - 2 * t);
/** 彈出來：超過一點再回來 */
const pop = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2);
/** 開始消失就先挖出一個看得到的洞 */
const hollow = (u: number, a: number, b: number) => {
  const p = seg(u, a, b);
  return p <= 0 ? 0 : 0.36 + 0.64 * p ** 0.75;
};
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * seg(t, a, b));

/** 一格的紙：座標以中心為原點、短邊為 1，寫進去時換成 px */
class Sheet {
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
  chip(points: readonly Pt[], tone = 0): void {
    this.marks.push({ type: 'chip', points: points.map(([x, y]) => this.at(x, y)), tone });
  }
}
type Motion = (g: Sheet, u: number) => void;
const count = (n: number, amount: number) => Math.max(1, Math.round(n * amount));
const rnd = (fx: PopFx, tag = '') => createRandom(`pop-${fx.kind}-${fx.seed}${tag}`);

/** 往四面八方散開的一群；u 是這一群自己的時間 */
function scatter(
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
/** 繞著中心的弧線，越來越短 */
function arcs(g: Sheet, p: number, r0: number, r1: number, n: number, tag: string): void {
  if (p <= 0 || p >= 1) return;
  const r = rnd(g.fx, tag);
  for (let i = 0; i < n; i++) {
    const a0 = (TAU * (i + r.range(0, 0.6))) / n;
    const long = r.range(0.7, 1.15) * (1 - p) ** 0.7;
    const radius = lerp(r0, r1, out3(p)) * r.range(0.92, 1.12);
    const turn = 0.9 * out3(p);
    g.streak(
      Array.from({ length: 13 }, (_, k) => {
        const a = a0 + turn + long * (k / 12 - 0.5);
        return [Math.cos(a) * radius, Math.sin(a) * radius] as Pt;
      }),
      0.024 * (1 - p) ** 0.6,
      true,
    );
  }
}

const burst: Motion = (g, u) => {
  g.ring(seg(u, 0.05, 0.3), 0.36, 0.74);
  g.ring(seg(u, 0.12, 0.42), 0.36, 0.94 * g.fx.spread);
  arcs(g, seg(u, 0.1, 0.46), 0.3, 0.46 * g.fx.spread, 3, 'arc');
  scatter(g, seg(u, 0.07, 0.97), 'bits', { n: 30, near: 0.24, far: 0.68, big: 0.13 });
  const p = seg(u, 0, 0.14);
  if (p > 0)
    g.shape(0, 0, 0.32 * pop(p) * (1 + 0.05 * seg(u, 0.14, 0.6)), {
      hole: hollow(u, 0.42, 0.68),
    });
};

/** 鋪滿畫面的：每一顆自己的一生（p）走完就重來，頭尾看不見，所以接得起來 */
function across(g: Sheet, u: number, up: boolean): void {
  const { fx } = g;
  const r = rnd(fx);
  const wide = fx.width / g.s / 2;
  const tall = fx.height / g.s / 2;
  const n = count((up ? 26 : 30) * Math.max(0.5, (wide * tall) / 0.44), fx.amount);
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
const turned = (g: Sheet, x: number, y: number): Pt => {
  const a = (g.fx.angle * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

const fountain: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [bx, by] = turned(g, 0, 0.36);
  const up = ((g.fx.angle - 90) * Math.PI) / 180;
  for (let i = -2; i <= 2; i++)
    g.needle(
      up + i * 0.3,
      0.03,
      0.42 - Math.abs(i) * 0.07,
      seg(u, 0.01 * Math.abs(i), 0.24),
      0.03,
      bx,
      by,
    );
  const n = count(30, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const at = 0.02 + 0.3 * (i / n) + r.range(0, 0.03);
    const side = r.signed() * 0.62 * g.fx.spread;
    const top = r.range(0.42, 0.86);
    const size = lerp(0.045, 0.13, r.next() ** 1.6) * g.fx.size;
    const end = r.range(0.56, 0.72);
    const tilt = r.signed();
    const tone = r.next();
    const p = seg(u, at, at + 0.66);
    if (p <= 0 || p >= 1) continue;
    /* 上得快、下得慢一點，沒落到底就消失 */
    const q = p ** 0.72;
    const x = side * q;
    const y = -top * 4 * q * (1 - q) * 0.98 + 0.1 * q * q;
    const [ox, oy] = turned(g, x, y);
    g.shape(bx + ox, by + oy, size * pop(seg(p, 0, 0.14)), {
      rotate: tilt * 60 * p,
      hole: hollow(p, end, end + 0.26),
      tone,
    });
  }
};

const swirl: Motion = (g, u) => {
  const r = rnd(g.fx);
  const heads = Math.min(8, count(3, g.fx.amount));
  const where = (a0: number, reach: number, turns: number, v: number): Pt => {
    const p = out3(clamp(v));
    const a = a0 + TAU * turns * p;
    const d = reach * (0.06 + 0.94 * p);
    return [Math.cos(a) * d, Math.sin(a) * d * 0.8];
  };
  const reach = 0.44 * g.fx.spread;
  const fade = seg(u, 0.6, 0.9);
  for (let i = 0; i < heads; i++) {
    const a0 = (TAU * i) / heads;
    if (u > 0.04)
      for (const [k, w] of [
        [1, 0.022],
        [0.93, 0.01],
      ] as const)
        g.streak(
          Array.from({ length: 25 }, (_, j) => {
            const [x, y] = where(a0, reach, 1.25, u - 0.2 * (1 - fade) * (1 - j / 24));
            return [x * k, y * k] as Pt;
          }),
          w * (1 - fade) * seg(u, 0.04, 0.12),
        );
  }
  const bits = count(14, g.fx.amount);
  for (let i = 0; i < bits; i++) {
    const a0 = (TAU * i) / bits + r.signed() * 0.3;
    const at = r.range(0, 0.14);
    const far = r.range(0.25, 0.85);
    const size = r.range(0.026, 0.06) * g.fx.size;
    const end = r.range(0.58, 0.72);
    const tone = r.next();
    const [x, y] = where(a0, reach * far, 1.05, u - at);
    g.shape(x, y, size * pop(seg(u, at, at + 0.12)), {
      rotate: 40 * (u - 0.5),
      hole: hollow(u, end, end + 0.24),
      tone,
    });
  }
  for (let i = 0; i < heads; i++) {
    const [x, y] = where((TAU * i) / heads, reach, 1.25, u);
    g.shape(x, y, 0.13 * g.fx.size * pop(seg(u, 0, 0.12)), {
      rotate: 24 * Math.sin(TAU * (u + i / heads)),
      hole: hollow(u, 0.68, 0.95),
      tone: heads > 1 ? i / heads : 0,
    });
  }
};

const beat: Motion = (g, u) => {
  const beats = Math.max(1, Math.round(g.fx.seconds / 1.2));
  const b = frac(u * beats);
  g.ring(seg(b, 0.04, 0.42), 0.5, 0.86);
  g.ring(seg(b, 0.2, 0.6), 0.5, 1.04 * g.fx.spread);
  arcs(g, seg(b, 0.05, 0.6), 0.36, 0.52 * g.fx.spread, 3, 'arc');
  const at = Math.floor(u * beats + 1e-9) % beats;
  scatter(g, seg(b, 0.04, 0.99), `bits-${at}`, { n: 20, near: 0.42, far: 0.74, big: 0.1 });
  const k = 1 + 0.17 * bump(b, 0, 0.2) - 0.05 * bump(b, 0.18, 0.3) + 0.09 * bump(b, 0.26, 0.46);
  g.shape(0, 0, 0.42 * k);
};

const shoot: Motion = (g, u) => {
  const r = rnd(g.fx);
  const fly = (v: number): Pt => {
    const p = clamp(v);
    return turned(g, lerp(-0.78, 0.34, p) * g.fx.spread, 0.16 - 0.34 * p - 0.13 * bump(p, 0, 1));
  };
  const LAND = 0.42;
  const now = (v: number) => soft(clamp(v / LAND)) * 0.6 + clamp(v / LAND) * 0.4;
  const head = now(u);
  const n = count(24, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const s = (i + r.next()) / n;
    const side = r.signed() * 0.07;
    const size = r.range(0.022, 0.07) * g.fx.size;
    const last = r.range(0.2, 0.34);
    const tilt = r.signed() * 30;
    const tone = r.next();
    if (head <= s) continue;
    /* 飛過去的那一刻才留下來 */
    let born = 0;
    for (let v = 0; v <= LAND; v += LAND / 60)
      if (now(v) <= s) born = v;
      else break;
    const age = u - born;
    const [x, y] = fly(s);
    g.shape(
      x + side * out3(clamp(age * 5)),
      y + side + 0.12 * in2(clamp(age * 2)),
      size * pop(seg(age, 0, 0.06)),
      {
        rotate: tilt,
        hole: hollow(age, last * 0.5, last),
        tone,
      },
    );
  }
  const [x, y] = fly(head);
  const gone = seg(u, LAND - 0.04, LAND + 0.1);
  if (u > 0)
    g.streak(
      Array.from({ length: 21 }, (_, j) => fly(head - 0.5 * (1 - gone) * (1 - j / 20))),
      0.05 * (1 - gone) * seg(u, 0, 0.06),
    );
  g.ring(seg(u, LAND, LAND + 0.22), 0.24, 0.56, x, y);
  scatter(g, seg(u, LAND, 0.97), 'end', { n: 16, near: 0.14, far: 0.34, big: 0.08, x, y, flat: 1 });
  const [px, py] = fly(head - 0.04);
  const lean = Math.max(-26, Math.min(26, (Math.atan2(y - py, Math.abs(x - px)) * 180) / Math.PI));
  g.shape(x, y, (0.15 + 0.1 * pop(seg(u, LAND, LAND + 0.12))) * pop(seg(u, 0, 0.08)), {
    rotate: head < 1 ? 16 + lean * 0.5 : 16 * (1 - seg(u, LAND, LAND + 0.1)),
    hole: hollow(u, 0.62, 0.86),
  });
};

/** 裂縫：從上到下的鋸齒（圖案的座標） */
export const CRACK: readonly Pt[] = [
  [2, -64],
  [-3, -22],
  [9, -10],
  [-9, 6],
  [7, 19],
  [-4, 32],
  [1, 64],
];
const crack: Motion = (g, u) => {
  const SPLIT = 0.34;
  const SIZE = 0.5;
  if (u < SPLIT) {
    const shake = seg(u, 0.16, SPLIT);
    const x = shake > 0 ? 0.008 * Math.sin(u * 150) * shake : 0;
    const size = SIZE * pop(seg(u, 0, 0.12));
    g.shape(x, 0, size);
    const p = seg(u, 0.15, SPLIT - 0.04);
    if (p > 0) {
      const [px, py] = g.at(x, 0);
      const long = p * (CRACK.length - 1);
      const points = CRACK.slice(0, Math.floor(long) + 1);
      const [a, b] = [CRACK[Math.floor(long)]!, CRACK[Math.floor(long) + 1]];
      if (b) points.push([lerp(a[0], b[0], long % 1), lerp(a[1], b[1], long % 1)]);
      g.marks.push({
        type: 'cut',
        x: px,
        y: py,
        size: size * g.s,
        rotate: 0,
        points,
        width: 2 + 3 * p,
      });
    }
    return;
  }
  const p = seg(u, SPLIT, 0.96);
  for (const a of [-1.62, -1.2, 1.5, 1.95])
    g.needle(a, 0.12, 0.46, seg(u, SPLIT - 0.01, SPLIT + 0.16), 0.026);
  const r = rnd(g.fx);
  const n = count(20, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const a = r.range(0, TAU);
    const y0 = r.range(-0.2, 0.2);
    const far = r.range(0.16, 0.56) * g.fx.spread;
    const size = r.range(0.012, 0.034) * g.fx.size;
    const spin = r.signed() * 9;
    const end = r.range(0.55, 1);
    const tone = r.next();
    const corners = Array.from({ length: 3 }, () => r.range(0.6, 1.2));
    const k = 1 - seg(p, end * 0.4, end);
    if (k <= 0) continue;
    const d = far * out3(p);
    const [x, y] = [Math.cos(a) * d, y0 + Math.sin(a) * d * 0.7 + 0.32 * p * p];
    g.chip(
      corners.map((c, j): Pt => {
        const t = spin * p + (TAU * j) / 3;
        return [x + Math.cos(t) * size * c * k, y + Math.sin(t) * size * c * k];
      }),
      tone,
    );
  }
  /* 兩半各切成四片：先一起分開，再一片一片錯開、變薄 */
  const apart = out3(seg(u, SPLIT, 0.62));
  const fall = seg(u, 0.52, 0.94);
  const EDGE = [-70, -20, 2, 22, 70];
  for (const side of [-1, 1] as const) {
    const half: Pt[] = [...CRACK, [side * 90, 64], [side * 90, -64]];
    for (let k = 0; k < 4; k++) {
      const thin = clamp(fall * 1.25 - 0.08 * k);
      if (thin >= 1) continue;
      const tilt = side * 9;
      const y0 = lerp(EDGE[k]!, Math.max(EDGE[k]!, -50), thin > 0 ? 1 : 0);
      const y1 = lerp(EDGE[k + 1]!, Math.min(EDGE[k + 1]!, 50), thin > 0 ? 1 : 0);
      const cut = ((y1 - y0) * thin) / 2;
      const band: Pt[] = [
        [-90, y0 + cut + tilt],
        [90, y0 + cut - tilt],
        [90, y1 - cut - tilt],
        [-90, y1 - cut + tilt],
      ];
      g.shape(
        side * (0.1 * apart + 0.05 * out3(fall) + 0.012 * k * fall) * Math.max(0.6, g.fx.spread),
        0.02 * apart + (0.03 + 0.045 * k) * in2(fall),
        SIZE,
        {
          rotate: side * (12 * apart + 8 * fall),
          clips: thin > 0 ? [half, band] : [half],
          solid: false,
        },
      );
      /* 還沒切開時一整片就夠 */
      if (thin <= 0 && fall <= 0) break;
    }
  }
};

const gather: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.max(8, count(26, g.fx.amount));
  const grow = 1 + 0.16 * out3(seg(u, 0.6, 0.76));
  const reach = 0.0078 * g.fx.spread;
  outline(g.fx.shape, n).forEach(([ox, oy], i) => {
    const at = 0.02 + r.next() * 0.26;
    const land = at + 0.24;
    const a = Math.atan2(oy, ox) + r.signed() * 0.8;
    const far = r.range(0.75, 1.05);
    const size = r.range(0.05, 0.078) * g.fx.size;
    const tone = r.next();
    const end = 0.72 + 0.12 * (i / n);
    if (u < at) return;
    const go = (v: number): Pt => {
      const p = soft(seg(v, at, land));
      return [
        lerp(Math.cos(a) * far, ox * reach * grow, p),
        lerp(Math.sin(a) * far, oy * reach * grow, p),
      ];
    };
    const [x, y] = go(u);
    if (u < land + 0.05)
      g.streak(
        [go(u - 0.07), go(u - 0.035), [x, y]],
        0.02 * (1 - seg(u, land, land + 0.05)),
        false,
        tone,
      );
    g.shape(x, y, size * pop(seg(u, at, at + 0.08)) * (1 + 0.35 * bump(u, 0.56, 0.7)), {
      hole: hollow(u, end, end + 0.13),
      tone,
    });
  });
  for (let i = 0; i < 8; i++)
    g.needle(
      (TAU * (i + 0.5)) / 8,
      0.42 * g.fx.spread,
      0.62 * g.fx.spread,
      seg(u, 0.57, 0.74),
      0.022,
    );
  g.ring(seg(u, 0.57, 0.78), 0.3, 0.7);
  g.shape(0, 0, 0.1 * pop(seg(u, 0.4, 0.5)) + 0.2 * pop(seg(u, 0.54, 0.64)), {
    hole: hollow(u, 0.74, 0.96),
  });
};

const puff: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(24, count(4, g.fx.amount));
  const list = Array.from({ length: n }, (_, i) => ({
    p: frac(u + i / n),
    side: r.signed(),
    phase: r.next(),
    size: r.range(0.13, 0.2) * g.fx.size,
    tone: i / n,
  }));
  /* 新冒出來的在前面 */
  for (const v of list.sort((a, b) => b.p - a.p)) {
    const wag = Math.sin(TAU * (v.phase + 1.2 * v.p));
    const [x, y] = turned(
      g,
      (v.side * 0.13 * out3(v.p) + wag * 0.035) * g.fx.spread,
      0.3 - 0.62 * v.p ** 0.85,
    );
    g.shape(x, y, v.size * pop(seg(v.p, 0, 0.13)) * lerp(0.75, 1.1, v.p), {
      rotate: wag * 13,
      hole: hollow(v.p, 0.66, 0.94),
      tone: v.tone,
    });
  }
};

const orbit: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(40, count(9, g.fx.amount));
  const list = Array.from({ length: n }, (_, i) => {
    const a = TAU * (u + i / n);
    return { a, near: (Math.sin(a) + 1) / 2, i, bob: r.next(), k: r.range(0.8, 1.15) };
  });
  for (const v of list.sort((a, b) => a.near - b.near))
    g.shape(
      Math.cos(v.a) * 0.46 * g.fx.spread,
      Math.sin(v.a) * 0.15 * g.fx.spread + 0.02 * Math.sin(TAU * (u * 2 + v.bob)),
      0.13 * v.k * g.fx.size * lerp(0.5, 1.1, v.near),
      { rotate: 14 * Math.sin(TAU * (u + v.bob)), tone: v.i / n },
    );
};

const firework: Motion = (g, u) => {
  const r = rnd(g.fx);
  const shells = Math.min(9, count(3, g.fx.amount));
  for (let k = 0; k < shells; k++) {
    const at = 0.4 * (k / Math.max(1, shells));
    const x =
      lerp(-0.5, 0.5, shells > 1 ? ((k * 2 + 1) % shells) / (shells - 1) : 0.5) * g.fx.spread;
    const y = r.range(-0.26, -0.02);
    const reach = r.range(0.24, 0.34) * Math.min(1.5, Math.max(0.6, g.fx.spread));
    const size = r.range(0.05, 0.07) * g.fx.size;
    const bend = r.signed() * 0.05;
    const tone = k / shells;
    const v = seg(u, at, at + 0.58);
    if (v <= 0 || v >= 1) continue;
    const UP = 0.24;
    if (v < UP + 0.06) {
      const line = (s: number): Pt => {
        const p = out3(clamp(s / UP));
        return [x + bend * (1 - p), lerp(0.56, y, p)];
      };
      g.streak(
        Array.from({ length: 9 }, (_, j) =>
          line(v - 0.12 * (1 - seg(v, UP, UP + 0.06)) * (1 - j / 8)),
        ),
        0.018 * (1 - seg(v, UP, UP + 0.06)),
        false,
        tone,
      );
      if (v < UP) g.shape(...line(v), size * 0.8, { tone });
    }
    const w = seg(v, UP, 1);
    if (w <= 0) continue;
    g.ring(seg(w, 0, 0.36), 0.1, reach * 2.2, x, y, tone);
    for (const [n, far, big, turn] of [
      [12, 1, 1, 0],
      [7, 0.5, 0.8, 0.3],
    ] as const)
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n - Math.PI / 2 + turn;
        const go = (s: number): Pt => {
          const d = reach * far * out5(clamp(s * 1.3));
          return [x + Math.cos(a) * d, y + Math.sin(a) * d + 0.1 * s * s];
        };
        g.streak([go(w - 0.16), go(w - 0.08), go(w)], 0.014 * (1 - seg(w, 0.1, 0.5)), false, tone);
        g.shape(...go(w), size * big * pop(seg(w, 0, 0.16)), {
          hole: hollow(w, 0.52 + 0.1 * (i % 2), 0.92),
          tone,
        });
      }
    g.shape(x, y, 0.12 * g.fx.size * pop(seg(w, 0, 0.14)), { hole: hollow(w, 0.24, 0.5), tone });
  }
};

const MOTIONS: Record<PopKind, Motion> = {
  burst,
  rise: (g, u) => across(g, u, true),
  fountain,
  swirl,
  beat,
  shoot,
  crack,
  gather,
  puff,
  orbit,
  fall: (g, u) => across(g, u, false),
  firework,
};
/** 第 t 秒要畫的東西（由後往前）；循環的動作超過一輪會繞回來 */
export function popMarks(fx: PopFx, t: number): Mark[] {
  const wide = WIDE.has(fx.kind);
  const g = new Sheet(wide ? { ...fx, x: 0.5, y: 0.5 } : fx);
  const u = t / fx.seconds;
  MOTIONS[fx.kind](g, LOOPS.has(fx.kind) ? frac(u) : clamp(u));
  return g.marks;
}

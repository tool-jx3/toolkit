/**
 * 動態圖形編排的規則（純計算，不碰畫布）：登場、退場、一直動、中途變化各有哪些，某一刻每一個零件在哪裡、多大、轉幾度。
 * 位移以零件自己的大小為 1，換尺寸匯出時動作不變。
 */
import { EASE, type EasingName, hashSigned, hashUnit } from '@/core/timeline';
import type { OutlineId } from './outlines';

const TAU = Math.PI * 2;
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/* ---------- 有哪些 ---------- */

export const ENTRY_IDS = [
  'none',
  'fade',
  'up',
  'down',
  'left',
  'right',
  'pop',
  'zoom',
  'stretch',
  'tall',
  'flip',
  'spin',
  'swing',
  'roll',
  'skew',
  'scatter',
  'burst',
  'blur',
  'wipe',
  'iris',
  'draw',
  'glitch',
] as const;
export type EntryId = (typeof ENTRY_IDS)[number];

export const MOVE_IDS = [
  'updown',
  'leftright',
  'circle',
  'swing',
  'spin',
  'coin',
  'pulse',
  'heartbeat',
  'jelly',
  'shake',
  'blink',
  'march',
  'trace',
] as const;
export type MoveId = (typeof MOVE_IDS)[number];
export interface MoveSpec {
  /** 幅度的單位（'%'＝零件的大小）；null＝沒有幅度 */
  unit: '%' | '°' | null;
  amount: number;
  max: number;
  times: number;
  /** 只對圖形有用 */
  shapeOnly?: boolean;
}
export const MOVES: Record<MoveId, MoveSpec> = {
  updown: { unit: '%', amount: 12, max: 200, times: 2 },
  leftright: { unit: '%', amount: 12, max: 200, times: 2 },
  circle: { unit: '%', amount: 12, max: 200, times: 1 },
  swing: { unit: '°', amount: 12, max: 90, times: 2 },
  spin: { unit: null, amount: 0, max: 0, times: 1 },
  coin: { unit: null, amount: 0, max: 0, times: 1 },
  pulse: { unit: '%', amount: 10, max: 100, times: 2 },
  heartbeat: { unit: '%', amount: 18, max: 100, times: 2 },
  jelly: { unit: '%', amount: 14, max: 60, times: 3 },
  shake: { unit: '%', amount: 4, max: 60, times: 20 },
  blink: { unit: '%', amount: 100, max: 100, times: 4 },
  march: { unit: null, amount: 0, max: 0, times: 2, shapeOnly: true },
  trace: { unit: '%', amount: 25, max: 95, times: 1, shapeOnly: true },
};
export const MAX_TIMES = 60;
export interface MoveItem {
  id: MoveId;
  amount: number;
  /** 整段動畫裡做幾次：整數，循環才接得起來 */
  times: number;
}
export const newMove = (id: MoveId): MoveItem => ({
  id,
  amount: MOVES[id].amount,
  times: MOVES[id].times,
});

export const ORDERS = ['first', 'last', 'center', 'edges', 'random'] as const;
export type Order = (typeof ORDERS)[number];

/** 中途變化：從 at 開始，花 seconds 秒變成這樣；沒寫的維持原樣 */
export interface Step {
  id: string;
  at: number;
  seconds: number;
  ease: EasingName;
  /** 走過去的路彎多少（%；正的往左手邊彎） */
  bend: number;
  x?: number;
  y?: number;
  size?: number;
  turn?: number;
  alpha?: number;
  color?: string;
  shape?: OutlineId;
}
export const STEP_KEYS = ['place', 'size', 'turn', 'alpha', 'color', 'shape'] as const;
export type StepKey = (typeof STEP_KEYS)[number];
export const MAX_STEPS = 8;

/* ---------- 一個零件的姿勢 ---------- */

export interface Pose {
  /** 位移（零件的大小為 1） */
  dx: number;
  dy: number;
  sx: number;
  sy: number;
  /** 度 */
  rot: number;
  skew: number;
  alpha: number;
  /** 模糊（零件的大小為 1） */
  blur: number;
  /** 描到哪裡、擦出多少、圓洞開多大（1＝全部） */
  draw: number;
  wipe: number;
  iris: number;
  /** 故障的程度 */
  glitch: number;
  /** 虛線往前流了幾個間隔 */
  march: number;
  /** 只亮一段在輪廓上跑：[亮的長度, 跑到哪裡]，null＝沒有 */
  trace: readonly [number, number] | null;
}
export const REST: Pose = {
  dx: 0,
  dy: 0,
  sx: 1,
  sy: 1,
  rot: 0,
  skew: 0,
  alpha: 1,
  blur: 0,
  draw: 1,
  wipe: 1,
  iris: 1,
  glitch: 0,
  march: 0,
  trace: null,
};
export const compose = (a: Pose, b: Pose): Pose => ({
  dx: a.dx + b.dx,
  dy: a.dy + b.dy,
  sx: a.sx * b.sx,
  sy: a.sy * b.sy,
  rot: a.rot + b.rot,
  skew: a.skew + b.skew,
  alpha: a.alpha * b.alpha,
  blur: Math.max(a.blur, b.blur),
  draw: Math.min(a.draw, b.draw),
  wipe: Math.min(a.wipe, b.wipe),
  iris: Math.min(a.iris, b.iris),
  glitch: Math.max(a.glitch, b.glitch),
  march: a.march + b.march,
  trace: b.trace ?? a.trace,
});

/**
 * 登場、退場的姿勢。k：0＝還沒出現、1＝完全就位（曲線可以稍微超出）；u：同一段的等速進度，淡入淡出用它。
 * side：1＝登場、−1＝退場——位移與轉的方向相反，所以「往上」不管進出都是往上走。
 */
export function entryPose(
  kind: EntryId,
  k: number,
  u: number,
  side: 1 | -1,
  index: number,
  seed: number,
): Pose {
  if (kind === 'none') return u <= 0 ? { ...REST, alpha: 0 } : REST;
  const away = 1 - k;
  const far = away * side;
  const soft = clamp01(u * 2.5);
  const p: Pose = { ...REST, alpha: soft };
  switch (kind) {
    case 'fade':
      return { ...p, alpha: clamp01(k) };
    case 'up':
      return { ...p, dy: far * 0.9 };
    case 'down':
      return { ...p, dy: -far * 0.9 };
    case 'left':
      return { ...p, dx: far * 1.2 };
    case 'right':
      return { ...p, dx: -far * 1.2 };
    case 'pop':
      return { ...p, sx: Math.max(0, k), sy: Math.max(0, k) };
    case 'zoom':
      return { ...p, sx: 1 + away * 2.2, sy: 1 + away * 2.2 };
    case 'stretch':
      return { ...REST, alpha: u <= 0 ? 0 : 1, sx: Math.max(0, k) };
    case 'tall':
      return { ...REST, alpha: u <= 0 ? 0 : 1, sy: Math.max(0, k) };
    case 'flip':
      return { ...p, sx: Math.cos(clamp01(away) * Math.PI * 0.5), alpha: clamp01(u * 4) };
    case 'spin':
      return { ...p, sx: Math.max(0, k), sy: Math.max(0, k), rot: -far * 270 };
    case 'swing':
      return { ...p, rot: -far * 60, dy: far * 0.4 };
    case 'roll':
      return { ...p, rot: -far * 360, dx: -far * 2 };
    case 'skew':
      return { ...p, skew: far * 45, dx: -far * 1.6 };
    case 'scatter':
      return {
        ...p,
        dx: away * hashSigned(index, 11, seed) * 4,
        dy: away * hashSigned(index, 12, seed) * 4,
        rot: away * hashSigned(index, 13, seed) * 220,
      };
    case 'burst':
      return {
        ...p,
        dx: away * Math.cos(hashUnit(index, 14, seed) * TAU) * 3,
        dy: away * Math.sin(hashUnit(index, 14, seed) * TAU) * 3,
        sx: Math.max(0, lerp(0.2, 1, k)),
        sy: Math.max(0, lerp(0.2, 1, k)),
      };
    case 'blur':
      return { ...p, blur: clamp01(away) * 0.35 };
    case 'wipe':
      return { ...REST, alpha: u <= 0 ? 0 : 1, wipe: clamp01(k) };
    case 'iris':
      return { ...REST, alpha: u <= 0 ? 0 : 1, iris: clamp01(k) };
    case 'draw':
      return { ...REST, alpha: u <= 0 ? 0 : 1, draw: clamp01(k) };
    case 'glitch':
      return { ...REST, alpha: u <= 0 ? 0 : clamp01(0.35 + u), glitch: clamp01(away) };
  }
}

const heart = (p: number): number => {
  const beat = (at: number, w: number) => Math.exp(-(((p - at) / w) ** 2));
  return beat(0.18, 0.07) + 0.6 * beat(0.42, 0.08);
};
/** 一直動的姿勢。turn：做到第幾次（整數時回到原位） */
export function movePose({ id, amount }: MoveItem, turn: number, seed: number): Pose {
  const a = amount / 100;
  const f = turn - Math.floor(turn);
  const s = Math.sin(f * TAU);
  switch (id) {
    case 'updown':
      return { ...REST, dy: -s * a };
    case 'leftright':
      return { ...REST, dx: s * a };
    case 'circle':
      return { ...REST, dx: Math.sin(f * TAU) * a, dy: (1 - Math.cos(f * TAU)) * a };
    case 'swing':
      return { ...REST, rot: s * amount };
    case 'spin':
      return { ...REST, rot: f * 360 };
    case 'coin':
      return { ...REST, sx: Math.cos(f * TAU) };
    case 'pulse': {
      const k = 1 + ((1 - Math.cos(f * TAU)) / 2) * a;
      return { ...REST, sx: k, sy: k };
    }
    case 'heartbeat': {
      const k = 1 + heart(f) * a;
      return { ...REST, sx: k, sy: k };
    }
    case 'jelly':
      return { ...REST, sx: 1 + s * a, sy: 1 - s * a };
    case 'shake': {
      if (f === 0) return REST;
      const n = Math.floor(turn * 2);
      return {
        ...REST,
        dx: hashSigned(n, 21, seed) * a,
        dy: hashSigned(n, 22, seed) * a,
        rot: hashSigned(n, 23, seed) * a * 40,
      };
    }
    case 'blink':
      return { ...REST, alpha: 1 - ((1 - Math.cos(f * TAU)) / 2) * a };
    case 'march':
      return { ...REST, march: turn * 4 };
    case 'trace':
      return { ...REST, trace: [Math.max(0.02, a), f] };
  }
}

/* ---------- 先後 ---------- */

/** 每個零件排在第幾個（0 起；中間往外、兩邊往內時兩個同時） */
export function ranks(count: number, order: Order, seed: number): number[] {
  const list = Array.from({ length: count }, (_, i) => i);
  const mid = (count - 1) / 2;
  switch (order) {
    case 'first':
      return list;
    case 'last':
      return list.map((i) => count - 1 - i);
    case 'center':
      return list.map((i) => Math.floor(Math.abs(i - mid) + 0.001));
    case 'edges':
      return list.map((i) => Math.floor(mid + 0.001) - Math.floor(Math.abs(i - mid) + 0.001));
    case 'random': {
      const by = list.map((i) => [hashUnit(i, 31, seed), i] as const).sort((a, b) => a[0] - b[0]);
      const out = new Array<number>(count).fill(0);
      by.forEach(([, i], rank) => {
        out[i] = rank;
      });
      return out;
    }
  }
}

/* ---------- 某一刻 ---------- */

/** 時間的設定（圖層的一部分） */
export interface Timed {
  start: number;
  end: number;
  inKind: EntryId;
  inSeconds: number;
  inEase: EasingName;
  outKind: EntryId;
  outSeconds: number;
  outEase: EasingName;
  /** 一個接一個，隔幾秒 */
  cascade: number;
  moves: readonly MoveItem[];
  /** 一直動時，零件之間錯開多少（%） */
  spread: number;
}
/**
 * 第 index 個零件在 t 秒的姿勢；還沒出現或已經離開時是 null。
 * delay：它比第一個晚幾秒；last：最晚的那個晚幾秒（退場時最後一個剛好在 end 走完）。
 */
export function poseAt(
  l: Timed,
  t: number,
  duration: number,
  index: number,
  count: number,
  delay: number,
  last: number,
  seed: number,
): Pose | null {
  const stays = l.outKind === 'none' && l.end >= duration - 1e-6;
  const from = l.start + delay;
  if (t < from - 1e-9 || (!stays && t >= l.end - 1e-9)) return null;
  let p = REST;
  if (l.inKind !== 'none') {
    const u = clamp01((t - from) / Math.max(0.01, l.inSeconds));
    if (u < 1) p = entryPose(l.inKind, EASE[l.inEase](u), u, 1, index, seed);
  }
  if (l.outKind !== 'none') {
    const begin = l.end - l.outSeconds - (last - delay);
    const u = clamp01((t - begin) / Math.max(0.01, l.outSeconds));
    if (u >= 1) return null;
    if (u > 0)
      p = compose(p, entryPose(l.outKind, 1 - EASE[l.outEase](u), 1 - u, -1, index, seed + 7));
  }
  for (const m of l.moves) {
    const shift = count > 1 ? (index / count) * (l.spread / 100) : 0;
    p = compose(p, movePose(m, (t / duration) * m.times + shift, seed + index));
  }
  return p;
}

/** 圖層本身（還沒加上登場那些）在某一刻的位置、大小、樣子 */
export interface Base {
  x: number;
  y: number;
  size: number;
  turn: number;
  alpha: number;
  color: string;
  shape: OutlineId;
}
export interface Look extends Base {
  /** 正在變成哪個圖形、變到哪裡 */
  toShape: OutlineId;
  shapeK: number;
}
const channel = (c: string, i: number) => Number.parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
export function mixHex(a: string, b: string, t: number): string {
  const k = clamp01(t);
  if (k === 0) return a;
  if (k === 1) return b;
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(lerp(channel(a, i), channel(b, i), k))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
/** 照先後排好的變化 */
export const sortedSteps = (steps: readonly Step[]): Step[] =>
  [...steps].sort((a, b) => a.at - b.at);
/** steps 要先用 sortedSteps 排好。aspect：畫面的寬 ÷ 高（位置是百分比，走彎路時要換算成一樣的單位） */
export function lookAt(base: Base, steps: readonly Step[], t: number, aspect = 1): Look {
  const s: Look = {
    x: base.x,
    y: base.y,
    size: base.size,
    turn: base.turn,
    alpha: base.alpha,
    color: base.color,
    shape: base.shape,
    toShape: base.shape,
    shapeK: 0,
  };
  for (const step of steps) {
    if (t < step.at) break;
    const u = clamp01((t - step.at) / Math.max(0.01, step.seconds));
    const k = u >= 1 ? 1 : EASE[step.ease](u);
    if (step.x !== undefined || step.y !== undefined) {
      const x = step.x ?? s.x;
      const y = step.y ?? s.y;
      const dx = x - s.x;
      const dy = y - s.y;
      /* 彎的路：中間往旁邊推出去，頭尾不動 */
      const side = (4 * k * (1 - k) * step.bend) / 100;
      s.x += dx * k + (dy * side) / aspect;
      s.y += dy * k - dx * aspect * side;
    }
    if (step.size !== undefined) s.size = Math.max(0, lerp(s.size, step.size, k));
    if (step.turn !== undefined) s.turn = lerp(s.turn, step.turn, k);
    if (step.alpha !== undefined)
      s.alpha = Math.min(100, Math.max(0, lerp(s.alpha, step.alpha, k)));
    if (step.color !== undefined) s.color = mixHex(s.color, step.color, k);
    if (step.shape !== undefined) {
      if (s.toShape !== s.shape) s.shape = s.toShape;
      s.toShape = step.shape;
      s.shapeK = k;
      if (k === 1) {
        s.shape = step.shape;
        s.shapeK = 0;
      }
    }
  }
  return s;
}

/* ---------- 複製、排列 ---------- */

export const ARRANGES = ['row', 'column', 'ring', 'grid', 'nest', 'random'] as const;
export type Arrange = (typeof ARRANGES)[number];
export interface Slot {
  /** 離中心多遠（零件的大小為 1） */
  x: number;
  y: number;
  turn: number;
  scale: number;
}
/** gap：間隔（1＝零件的大小）；face：環狀時朝外 */
export function slots(n: number, how: Arrange, gap: number, face: boolean, seed: number): Slot[] {
  const at = (x: number, y: number, turn = 0, scale = 1): Slot => ({ x, y, turn, scale });
  if (n <= 1) return [at(0, 0)];
  const list = Array.from({ length: n }, (_, i) => i);
  switch (how) {
    case 'row':
      return list.map((i) => at((i - (n - 1) / 2) * gap, 0));
    case 'column':
      return list.map((i) => at(0, (i - (n - 1) / 2) * gap));
    case 'ring':
      return list.map((i) => {
        const a = (i / n) * TAU;
        return at(Math.sin(a) * gap, -Math.cos(a) * gap, face ? (i / n) * 360 : 0);
      });
    case 'grid': {
      const cols = Math.ceil(Math.sqrt(n));
      const rows = Math.ceil(n / cols);
      return list.map((i) =>
        at(((i % cols) - (cols - 1) / 2) * gap, (Math.floor(i / cols) - (rows - 1) / 2) * gap),
      );
    }
    case 'nest':
      /* 一圈包一圈：由大到小；gap 越大，差得越多 */
      return list.map((i) => at(0, 0, 0, Math.max(0.02, 1 - ((i / n) * Math.min(2, gap)) / 1.2)));
    case 'random':
      return list.map((i) =>
        at(
          hashSigned(i, 41, seed) * gap * 1.6,
          hashSigned(i, 42, seed) * gap * 1.6,
          face ? hashSigned(i, 43, seed) * 180 : 0,
          0.5 + hashUnit(i, 44, seed) * 0.7,
        ),
      );
  }
}

/**
 * 圖片動態的規則（純計算，不碰畫布）：有哪些動作、效果、登場退場，時間怎麼分段，某一刻圖在哪裡、轉幾度。
 * 距離一律以圖的長邊為 1，換尺寸匯出時動作不變。
 */
import { EASE, hashUnit, loopNoise } from '@/core/timeline';

const TAU = Math.PI * 2;
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** 不會是負的小數部分 */
export const frac = (v: number): number => v - Math.floor(v);
/** 0 → 1 → 0，一輪一次 */
export const wave01 = (p: number): number => (1 - Math.cos(p * TAU)) / 2;

/* ---------- 有哪些 ---------- */

export const MOTION_IDS = [
  'updown',
  'leftright',
  'diagonal',
  'circle',
  'eight',
  'drift',
  'path',
  'spin',
  'pendulum',
  'sway',
  'tilt',
  'coin',
  'card',
  'breathe',
  'heartbeat',
  'hop',
  'jelly',
  'shake',
  'tremble',
  'hit',
  'ripple',
  'flag',
  'skew',
  'turnback',
  'wind',
] as const;
export type MotionId = (typeof MOTION_IDS)[number];
export type MotionGroup = 'basic' | 'move' | 'turn' | 'flip' | 'scale' | 'shake' | 'warp';
/** 組別、幅度的單位（'%'＝圖的長邊）、幅度的預設與上限、預設來回幾次 */
export interface MotionSpec {
  group: MotionGroup;
  unit: '%' | '°' | null;
  amount: number;
  max: number;
  times: number;
}
const m = (
  group: MotionGroup,
  unit: MotionSpec['unit'],
  amount: number,
  max: number,
  times = 1,
): MotionSpec => ({ group, unit, amount, max, times });
export const MOTIONS: Record<MotionId, MotionSpec> = {
  updown: m('basic', '%', 5, 60),
  leftright: m('basic', '%', 5, 60),
  diagonal: m('basic', '%', 5, 60),
  circle: m('move', '%', 5, 60),
  eight: m('move', '%', 8, 60),
  drift: m('move', '%', 6, 40),
  path: m('move', null, 0, 0),
  spin: m('turn', null, 0, 0),
  pendulum: m('turn', '°', 14, 90),
  sway: m('turn', '°', 6, 45, 2),
  tilt: m('turn', '°', 28, 70),
  coin: m('flip', null, 0, 0),
  card: m('flip', null, 0, 0),
  breathe: m('scale', '%', 6, 60),
  heartbeat: m('scale', '%', 14, 60, 3),
  hop: m('scale', '%', 18, 80, 3),
  jelly: m('scale', '%', 12, 50, 2),
  shake: m('shake', '%', 2, 15, 12),
  tremble: m('shake', '%', 1, 10, 24),
  hit: m('shake', '%', 8, 40),
  ripple: m('warp', '%', 2, 15),
  flag: m('warp', '%', 5, 20, 2),
  skew: m('warp', '°', 8, 40),
  turnback: m('turn', '°', 90, 360),
  wind: m('warp', '%', 9, 40, 2),
};

export const SKIN_IDS = [
  'shine',
  'metal',
  'glow',
  'orbit',
  'shadow',
  'bloom',
  'caustic',
  'flicker',
  'outline',
  'hue',
  'gray',
  'focus',
  'chroma',
  'flash',
  'pixel',
  'glitch',
  'scan',
  'dropout',
  'holo',
  'noise',
  'inner',
  'echo',
  'tint',
  'rainbow',
  'vivid',
  'vhs',
  'corrupt',
  'wave',
  'heat',
  'edges',
  'erode',
  'flame',
  'aura',
] as const;
export const AROUND_IDS = [
  'rays',
  'after',
  'sparkle',
  'ember',
  'bubble',
  'smoke',
  'spark',
  'ring',
  'hearts',
  'puff',
  'stars',
  'petals',
  'notes',
  'mblur',
  'drip',
  'bolt',
] as const;
export type SkinId = (typeof SKIN_IDS)[number];
export type AroundId = (typeof AROUND_IDS)[number];
export type EffectId = SkinId | AroundId;
export const EFFECT_IDS: readonly EffectId[] = [...SKIN_IDS, ...AROUND_IDS];
export const isAround = (id: EffectId): id is AroundId =>
  (AROUND_IDS as readonly string[]).includes(id);
export type EffectGroup = 'light' | 'color' | 'digital' | 'warp' | 'matter' | 'pop';
export interface EffectSpec {
  group: EffectGroup;
  strength: number;
  times: number;
  /** 有顏色可以選的：預設的顏色 */
  color?: string;
  /** 有「不規則」可以調的：預設多少 */
  random?: number;
  /** 沒有「次數」的（一直都一樣） */
  steady?: boolean;
}
export const EFFECTS: Record<EffectId, EffectSpec> = {
  shine: { group: 'light', strength: 75, times: 1, color: '#ffffff' },
  metal: { group: 'light', strength: 60, times: 1, color: '#ffffff' },
  glow: { group: 'light', strength: 75, times: 1, color: '#7ff5d2' },
  orbit: { group: 'light', strength: 85, times: 1, color: '#7fe8ff' },
  shadow: { group: 'light', strength: 55, times: 1, color: '#000000' },
  bloom: { group: 'light', strength: 60, times: 1 },
  caustic: { group: 'light', strength: 60, times: 1, color: '#aef2ff' },
  flicker: { group: 'light', strength: 56, times: 2, random: 45 },
  outline: { group: 'light', strength: 40, times: 1, color: '#ffffff', random: 0 },
  rays: { group: 'light', strength: 60, times: 1, color: '#ffe58a' },
  hue: { group: 'color', strength: 100, times: 1 },
  gray: { group: 'color', strength: 100, times: 1 },
  focus: { group: 'color', strength: 45, times: 1 },
  chroma: { group: 'color', strength: 40, times: 1 },
  flash: { group: 'color', strength: 80, times: 2, color: '#ffffff' },
  pixel: { group: 'digital', strength: 45, times: 1 },
  glitch: { group: 'digital', strength: 55, times: 3, random: 60 },
  scan: { group: 'digital', strength: 50, times: 1, color: '#9affc8' },
  dropout: { group: 'digital', strength: 50, times: 3, random: 60 },
  holo: { group: 'digital', strength: 80, times: 2, color: '#59e0ff' },
  noise: { group: 'digital', strength: 45, times: 1, steady: true },
  after: { group: 'matter', strength: 55, times: 1, steady: true },
  sparkle: { group: 'matter', strength: 60, times: 2, color: '#fff3b8' },
  ember: { group: 'matter', strength: 60, times: 1, color: '#ff8a2b' },
  bubble: { group: 'matter', strength: 50, times: 1, color: '#bff0ff' },
  smoke: { group: 'matter', strength: 60, times: 1, color: '#2a1036' },
  spark: { group: 'matter', strength: 60, times: 3, color: '#a9d4ff', random: 60 },
  ring: { group: 'matter', strength: 60, times: 2, color: '#ffffff' },
  hearts: { group: 'pop', strength: 50, times: 1, color: '#ff7fab' },
  puff: { group: 'pop', strength: 50, times: 1, color: '#ff5c8a' },
  stars: { group: 'pop', strength: 50, times: 1, color: '#ffd84d' },
  petals: { group: 'pop', strength: 50, times: 1, color: '#ffc0d8' },
  notes: { group: 'pop', strength: 50, times: 1, color: '#7fd0ff' },
  inner: { group: 'light', strength: 80, times: 1, color: '#ffe9a0' },
  echo: { group: 'light', strength: 60, times: 1, color: '#7fe8ff' },
  tint: { group: 'color', strength: 85, times: 1, color: '#ff7a59', random: 0 },
  rainbow: { group: 'color', strength: 85, times: 1 },
  vivid: { group: 'color', strength: 50, times: 1, random: 0 },
  vhs: { group: 'digital', strength: 55, times: 2 },
  corrupt: { group: 'digital', strength: 60, times: 2, random: 60 },
  wave: { group: 'warp', strength: 50, times: 2 },
  heat: { group: 'warp', strength: 50, times: 2 },
  mblur: { group: 'warp', strength: 50, times: 1, steady: true },
  edges: { group: 'color', strength: 100, times: 1, color: '#7fe8ff', random: 0 },
  erode: { group: 'matter', strength: 55, times: 1, color: '#ff8a3c' },
  flame: { group: 'matter', strength: 60, times: 2, color: '#ff7a1a' },
  aura: { group: 'matter', strength: 60, times: 1, color: '#6fb2ff' },
  drip: { group: 'matter', strength: 50, times: 1, color: '#8fd3ff' },
  bolt: { group: 'matter', strength: 70, times: 2, color: '#a9d4ff', random: 60 },
};

export type EntryGroup = 'basic' | 'move' | 'mask' | 'light' | 'digital' | 'matter';
/** 登場與退場共用：退場就是倒著演（只有登場或只有退場好看的另外標） */
const ENTRY = {
  none: ['basic'],
  fade: ['basic'],
  blur: ['basic'],
  up: ['move'],
  down: ['move'],
  left: ['move'],
  right: ['move'],
  zoom: ['move'],
  slam: ['move'],
  pop: ['move'],
  spin: ['move'],
  coin: ['move'],
  card: ['move'],
  stretch: ['move'],
  drop: ['move', 'in'],
  hang: ['move', 'in'],
  fall: ['move', 'out'],
  wipeR: ['mask'],
  wipeL: ['mask'],
  wipeD: ['mask'],
  wipeU: ['mask'],
  slant: ['mask'],
  open: ['mask'],
  iris: ['mask'],
  clock: ['mask'],
  blinds: ['mask'],
  comb: ['mask'],
  white: ['light'],
  black: ['light'],
  beam: ['light'],
  warp: ['light'],
  glitch: ['digital'],
  pixel: ['digital'],
  scan: ['digital'],
  static: ['digital'],
  melt: ['matter'],
  dissolve: ['matter'],
  burn: ['matter'],
  sand: ['matter'],
  shards: ['matter'],
  ink: ['matter'],
  spring: ['move'],
  peel: ['move'],
  swirl: ['move'],
  gather: ['light'],
  split: ['mask'],
  diamond: ['mask'],
  luma: ['mask'],
  brush: ['mask'],
  trace: ['light'],
  vhs: ['digital'],
  corrupt: ['digital'],
  jpeg: ['digital'],
  slash: ['matter'],
  smoke: ['matter'],
  freeze: ['matter'],
  motif: ['matter'],
} as const satisfies Record<string, readonly [EntryGroup, ('in' | 'out')?]>;
export type EntryId = keyof typeof ENTRY;
export const ENTRY_IDS = Object.keys(ENTRY) as EntryId[];
export const entryGroup = (id: EntryId): EntryGroup => ENTRY[id][0];
const only = (id: EntryId): 'in' | 'out' | undefined =>
  (ENTRY[id] as readonly string[])[1] as never;
export const IN_IDS = ENTRY_IDS.filter((id) => only(id) !== 'out');
export const OUT_IDS = ENTRY_IDS.filter((id) => only(id) !== 'in');

/** 可以選顏色的登場與退場：預設的顏色 */
export const ENTRY_COLOR: Partial<Record<EntryId, string>> = {
  white: '#ffffff',
  burn: '#ff7a1a',
  peel: '#f4efe4',
  trace: '#fff1b0',
  slash: '#ffffff',
  smoke: '#9aa0ad',
  freeze: '#bfe9ff',
  motif: '#ffb0cb',
};
/** 自己有彈跳、快慢的（快慢曲線不套） */
export const OWN_EASE: ReadonlySet<EntryId> = new Set(['pop', 'drop', 'hang', 'spring']);

/* ---------- 時間 ---------- */

export interface Timing {
  inKind: EntryId;
  inSeconds: number;
  main: number;
  outKind: EntryId;
  outSeconds: number;
  /** 登場後、退場前先停一下；播完空一段 */
  holdIn: number;
  holdOut: number;
  gap: number;
  /** 登場、退場時動作要不要繼續（關掉時停在動作的開頭、結尾） */
  inMoves: boolean;
  outMoves: boolean;
  loop: boolean;
  /** 頭尾接起來（只有接不起來的時候才用得到） */
  seam: boolean;
  seamSeconds: number;
}
export interface Plan {
  /** 每一段開始的時間（秒） */
  hold1: number;
  main: number;
  hold2: number;
  out: number;
  gap: number;
  total: number;
  /** 尾巴用幾秒疊回第一格（0＝不用） */
  seam: number;
}
export function plan(d: Timing, openPath = false): Plan {
  const hold1 = d.inKind === 'none' ? 0 : d.inSeconds;
  const main = hold1 + d.holdIn;
  const hold2 = main + d.main;
  const out = hold2 + d.holdOut;
  const gap = out + (d.outKind === 'none' ? 0 : d.outSeconds);
  const end = gap + d.gap;
  /* 頭尾都是空的、或頭尾都是動作的起點，本來就接得起來 */
  const bare = d.inKind === 'none' && d.outKind === 'none';
  const closed = (bare && !openPath) || (d.inKind !== 'none' && d.outKind !== 'none');
  /* 只有退場：先完全消失，再另外花時間慢慢回到第一格；其他的疊在最後那一小段 */
  const back = d.inKind === 'none' && d.outKind !== 'none';
  const need = d.loop && d.seam && !closed && (back || d.gap === 0);
  const total = need && back ? end + d.seamSeconds : end;
  return {
    hold1,
    main,
    hold2,
    out,
    gap,
    total,
    seam: need ? Math.min(d.seamSeconds, total / 2) : 0,
  };
}
export interface Moment {
  /** 動作的進度：主要的那段是 0～1，登場時是負的、退場時超過 1 */
  motion: number;
  /** 效果的進度：從登場完到退場前是 0～1 */
  effect: number;
  /** 登場演了多少（1＝演完）、退場演了多少（0＝還沒） */
  entered: number;
  left: number;
  blank: boolean;
}
export function momentAt(d: Timing, p: Plan, t: number): Moment {
  const main = Math.max(0.001, d.main);
  const span = Math.max(0.001, p.out - p.hold1);
  const motion =
    t < p.hold1
      ? d.inMoves
        ? (t - p.hold1) / main
        : 0
      : t < p.main
        ? 0
        : t < p.hold2
          ? (t - p.main) / main
          : t < p.out
            ? 1
            : d.outMoves
              ? 1 + (t - p.out) / main
              : 1;
  return {
    motion,
    effect: (t - p.hold1) / span,
    entered: p.hold1 > 0 ? clamp01(t / p.hold1) : 1,
    left: p.gap > p.out ? clamp01((t - p.out) / (p.gap - p.out)) : 0,
    blank: d.gap > 0 && t >= p.gap,
  };
}

/** 效果可以只用在其中幾段：登場、主要的那段、退場 */
export const PHASES = ['in', 'main', 'out'] as const;
export type Phase = (typeof PHASES)[number];
/** 換段時花多久淡入淡出（秒） */
const RAMP = 0.2;
/** 只用在某幾段的效果，這一刻有多強（0～1） */
export function phaseWeight(on: readonly Phase[], p: Plan, t: number): number {
  const [a, b, c] = PHASES.map((v) => on.includes(v)) as [boolean, boolean, boolean];
  const hasIn = p.hold1 > 0;
  const hasOut = p.gap > p.out;
  const near = (d: number) => clamp01(d / RAMP);
  if (hasIn && t < p.hold1) return a ? (b ? 1 : near(p.hold1 - t)) : 0;
  if (hasOut && t >= p.out) return c ? (b ? 1 : near(t - p.out)) : 0;
  if (!b) return 0;
  return Math.min(a || !hasIn ? 1 : near(t - p.hold1), c || !hasOut ? 1 : near(p.out - t));
}

/* ---------- 某一刻的姿勢 ---------- */

export interface Pose {
  /** 圖中心的位移（長邊＝1，往右、往下是正的） */
  x: number;
  y: number;
  /** 度，順時針 */
  rot: number;
  sx: number;
  sy: number;
  /** 繞直的軸、橫的軸轉幾度（立體） */
  yaw: number;
  pitch: number;
  /** 橫向歪斜（度） */
  skew: number;
  alpha: number;
  /** 水波、旗子的起伏：幅度（長邊＝1）與相位（圈） */
  ripple: number;
  ripplePhase: number;
  flag: number;
  flagPhase: number;
  /** 被風吹：固定下面（負的＝固定上面） */
  wind: number;
  windPhase: number;
}
export const REST: Readonly<Pose> = {
  x: 0,
  y: 0,
  rot: 0,
  sx: 1,
  sy: 1,
  yaw: 0,
  pitch: 0,
  skew: 0,
  alpha: 1,
  ripple: 0,
  ripplePhase: 0,
  flag: 0,
  flagPhase: 0,
  wind: 0,
  windPhase: 0,
};
/** 繞著中心上方 top 的一點轉：中心跟著擺 */
const hang = (deg: number, top: number): Partial<Pose> => {
  const a = (deg * Math.PI) / 180;
  return { rot: deg, x: -Math.sin(a) * top, y: Math.cos(a) * top - top };
};

export interface MotionItem {
  id: MotionId;
  /** 幅度（單位看 MOTIONS） */
  amount: number;
  /** 主要的那段裡來回幾次 */
  times: number;
}
export const PIVOTS = ['center', 'top', 'bottom', 'left', 'right'] as const;
export type Pivot = (typeof PIVOTS)[number];
/** 來回、繞一圈回到起點、走到終點就停 */
export const PATH_WAYS = ['back', 'round', 'once'] as const;
export type PathWay = (typeof PATH_WAYS)[number];
/** 圖的方向：不變、朝著前進的方向轉、往左走時左右翻過來 */
export const PATH_FACES = ['keep', 'turn', 'flip'] as const;
export type PathFace = (typeof PATH_FACES)[number];
export type EaseKey = keyof typeof EASE;
export interface MoveSettings {
  motions: readonly MotionItem[];
  ease: EaseKey;
  /** 轉動、放大縮小以哪裡為準 */
  pivot: Pivot;
  /** 自訂移動的終點（長邊的 %）、中間經過的點、走法 */
  pathX: number;
  pathY: number;
  pathBends: readonly (readonly [number, number])[];
  pathCurve: boolean;
  pathWay: PathWay;
  pathFace: PathFace;
  /** 往反方向轉 */
  reverse: boolean;
  seed: number;
}

/** 路線上的點（長邊＝1），從起點到終點；繞圈的最後回到起點 */
export function pathPoints(d: MoveSettings): [number, number][] {
  const list: [number, number][] = [
    [0, 0],
    ...d.pathBends.map(([x, y]): [number, number] => [x / 100, y / 100]),
    [d.pathX / 100, d.pathY / 100],
  ];
  if (d.pathWay === 'round') list.push([0, 0]);
  if (!d.pathCurve || list.length < 3) return list;
  /* 平滑的曲線：經過每一個點（Catmull–Rom），切成小段 */
  const round = d.pathWay === 'round';
  const n = list.length - 1;
  const at = (i: number): [number, number] =>
    round ? list[((i % n) + n) % n]! : list[Math.min(n, Math.max(0, i))]!;
  const out: [number, number][] = [list[0]!];
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 1; j <= 12; j++) {
      const u = j / 12;
      const mix = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * u +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u * u +
          (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u * u * u);
      out.push([mix(0), mix(1)]);
    }
  }
  return out;
}
/** 走到路線的 k（0～1，照長度）時在哪裡、往哪個方向（弧度） */
export function alongPath(
  points: readonly (readonly [number, number])[],
  k: number,
): { x: number; y: number; angle: number } {
  const legs = points
    .slice(1)
    .map((b, i) => Math.hypot(b[0] - points[i]![0], b[1] - points[i]![1]));
  const total = legs.reduce((a, b) => a + b, 0);
  const [x0, y0] = points[0]!;
  if (total < 1e-9) return { x: x0, y: y0, angle: 0 };
  let left = clamp01(k) * total;
  let i = 0;
  while (i < legs.length - 1 && left > legs[i]!) left -= legs[i++]!;
  const [a, b] = [points[i]!, points[i + 1]!];
  const u = legs[i]! ? Math.min(1, left / legs[i]!) : 0;
  return {
    x: lerp(a[0], b[0], u),
    y: lerp(a[1], b[1], u),
    angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
  };
}
/** 以圖上的一點（長邊＝1，圖的中心是 0）為準轉動、縮放時，中心要跟著移多少 */
function around([px, py]: readonly [number, number], deg: number, sx = 1, sy = 1): Partial<Pose> {
  const a = (deg * Math.PI) / 180;
  const [x, y] = [px * sx, py * sy];
  return {
    x: px - (x * Math.cos(a) - y * Math.sin(a)),
    y: py - (x * Math.sin(a) + y * Math.cos(a)),
  };
}
const pivotOf = (p: Pivot, wide: number, tall: number): readonly [number, number] => [
  p === 'left' ? -wide / 2 : p === 'right' ? wide / 2 : 0,
  p === 'top' ? -tall / 2 : p === 'bottom' ? tall / 2 : 0,
];

function motionPose(
  it: MotionItem,
  q: number,
  d: MoveSettings,
  tall: number,
  wide: number,
): Partial<Pose> {
  const pin = pivotOf(d.pivot, wide, tall);
  const { unit } = MOTIONS[it.id];
  const a = unit === '%' ? it.amount / 100 : it.amount;
  const s = Math.sin(q * TAU);
  const dir = d.reverse ? -1 : 1;
  /* 整段的進度：亂數一輪要等於整段，次數才不會讓每次都一樣 */
  const whole = q / it.times;
  switch (it.id) {
    case 'updown':
      return { y: -s * a };
    case 'leftright':
      return { x: s * a * dir };
    case 'diagonal':
      return { x: s * a * 0.72 * dir, y: -s * a * 0.72 };
    case 'circle':
      return { x: s * a * dir, y: -Math.cos(q * TAU) * a };
    case 'eight':
      return { x: s * a * dir, y: Math.sin(q * TAU * 2) * a * 0.45 };
    case 'drift':
      return {
        x: loopNoise(d.seed, whole, { harmonics: 2 + it.times, channel: 0 }) * a * 1.4,
        y: loopNoise(d.seed, whole, { harmonics: 2 + it.times, channel: 1 }) * a * 1.4,
        rot: loopNoise(d.seed, whole, { harmonics: 1 + it.times, channel: 2 }) * a * 50,
      };
    case 'path': {
      const f = frac(q);
      const back = d.pathWay === 'back';
      const k = back ? wave01(q) : d.pathWay === 'once' ? (q <= 0 ? 0 : q >= it.times ? 1 : f) : f;
      const { x, y, angle } = alongPath(pathPoints(d), k);
      if (d.pathFace === 'keep') return { x, y };
      /* 往回走的那一半，方向相反 */
      const go = back && f >= 0.5 ? angle + Math.PI : angle;
      if (d.pathFace === 'turn') return { x, y, rot: (go * 180) / Math.PI };
      return { x, y, sx: Math.cos(go) < -1e-6 ? -1 : 1 };
    }
    case 'spin':
      return { rot: 360 * q * dir, ...around(pin, 360 * q * dir) };
    case 'turnback': {
      const rot = wave01(q) * a * dir;
      return { rot, ...around(pin, rot) };
    }
    case 'pendulum':
      return hang(s * a * dir, tall / 2);
    case 'sway':
      return d.pivot === 'center'
        ? { rot: s * a * dir, x: s * a * 0.0016 * dir }
        : { rot: s * a * dir, ...around(pin, s * a * dir) };
    case 'tilt':
      return { yaw: s * a * dir, pitch: Math.cos(q * TAU) * a * 0.45 };
    case 'coin':
      return { yaw: 360 * q * dir };
    case 'card':
      return { pitch: 360 * q * dir };
    case 'breathe': {
      const k = 1 + wave01(q) * a;
      return { sx: k, sy: k, ...around(pin, 0, k, k) };
    }
    case 'heartbeat': {
      const f = frac(q);
      const beat = (at: number, w: number) => Math.exp(-(((f - at) / w) ** 2));
      const k = 1 + a * (beat(0.16, 0.055) + 0.6 * beat(0.36, 0.06));
      return { sx: k, sy: k, ...around(pin, 0, k, k) };
    }
    case 'hop': {
      const f = frac(q);
      const up = f < 0.12 || f > 0.88 ? 0 : 4 * ((f - 0.12) / 0.76) * (1 - (f - 0.12) / 0.76);
      /* 起跳前、落地時壓扁 */
      const near =
        f < 0.12
          ? Math.sin((f / 0.12) * Math.PI)
          : f > 0.88
            ? Math.sin(((f - 0.88) / 0.12) * Math.PI)
            : 0;
      const sq = near * Math.min(0.22, a * 0.7);
      return { y: -up * a + (sq * tall) / 2, sx: 1 + sq * 0.8, sy: 1 - sq };
    }
    case 'jelly':
      return { sx: 1 + s * a, sy: 1 - s * a, ...around(pin, 0, 1 + s * a, 1 - s * a) };
    case 'shake':
    case 'tremble': {
      /* 每一下換一個位置，整段的下數是整數，頭尾接得起來 */
      const n = Math.max(1, Math.round(it.times));
      const i = Math.floor(q);
      const k = it.id === 'shake' ? smooth(q - i) : 1;
      const at = (j: number, c: number) => hashUnit(d.seed, ((j % n) + n) % n, c) * 2 - 1;
      const v = (c: number) => lerp(at(i, c), at(i + 1, c), k);
      return { x: v(1) * a, y: v(2) * a, rot: it.id === 'shake' ? v(3) * a * 90 : 0 };
    }
    case 'hit': {
      const f = frac(q);
      const v = Math.exp(-f * 7) * Math.sin(f * TAU * 5);
      return { x: v * a * dir, rot: v * a * 40 * dir };
    }
    case 'ripple':
      return { ripple: a, ripplePhase: q };
    case 'flag':
      return { flag: a, flagPhase: q * dir };
    case 'skew':
      return { skew: s * a * dir };
    case 'wind':
      return { wind: d.pivot === 'top' ? -a : a, windPhase: q * dir };
  }
}
const smooth = (u: number): number => u * u * (3 - 2 * u);

/** 把好幾個姿勢疊在一起：位移、角度相加，倍率相乘 */
export function addPose(a: Pose, b: Partial<Pose>): Pose {
  return {
    x: a.x + (b.x ?? 0),
    y: a.y + (b.y ?? 0),
    rot: a.rot + (b.rot ?? 0),
    sx: a.sx * (b.sx ?? 1),
    sy: a.sy * (b.sy ?? 1),
    yaw: a.yaw + (b.yaw ?? 0),
    pitch: a.pitch + (b.pitch ?? 0),
    skew: a.skew + (b.skew ?? 0),
    alpha: a.alpha * (b.alpha ?? 1),
    ripple: b.ripple ?? a.ripple,
    ripplePhase: b.ripplePhase ?? a.ripplePhase,
    flag: b.flag ?? a.flag,
    flagPhase: b.flagPhase ?? a.flagPhase,
    wind: b.wind ?? a.wind,
    windPhase: b.windPhase ?? a.windPhase,
  };
}
/** 動作的進度 → 姿勢。tall、wide＝圖的高與寬（長邊＝1） */
export function poseAt(d: MoveSettings, progress: number, tall: number, wide = 1): Pose {
  const e = EASE[d.ease];
  return d.motions.reduce((pose, it) => {
    const q = progress * it.times;
    const i = Math.floor(q);
    /* 曲線套在每一次裡面 */
    return addPose(pose, motionPose(it, i + e(q - i), d, tall, wide));
  }, REST as Pose);
}
/** 有沒有走到別的地方就不回來的動作（頭尾接不起來） */
export const isOpenPath = (d: MoveSettings): boolean =>
  d.pathWay === 'once' &&
  d.motions.some((v) => v.id === 'path') &&
  (d.pathX !== 0 || d.pathY !== 0);

/** 登場到 k（0＝還沒出現，1＝到位）時的姿勢；遮罩、溶解這類在 entry.ts 另外改像素。raw 是沒套曲線的進度 */
export function entryPose(id: EntryId, k: number, raw: number, tall: number): Partial<Pose> {
  const away = 1 - k;
  const soft = clamp01(raw * 2.2);
  switch (id) {
    case 'fade':
      return { alpha: clamp01(k) };
    case 'blur':
      return { alpha: clamp01(k * 1.3) };
    case 'up':
      return { y: away * 0.6, alpha: soft };
    case 'down':
      return { y: -away * 0.6, alpha: soft };
    case 'left':
      return { x: -away * 0.6, alpha: soft };
    case 'right':
      return { x: away * 0.6, alpha: soft };
    case 'zoom':
      return { sx: lerp(0.3, 1, k), sy: lerp(0.3, 1, k), alpha: soft };
    case 'slam':
      return { sx: lerp(2.4, 1, k), sy: lerp(2.4, 1, k), alpha: soft };
    case 'pop': {
      const v = Math.max(0, EASE.back(clamp01(raw)));
      return { sx: v, sy: v };
    }
    case 'spring': {
      const v = Math.max(0, EASE.spring(clamp01(raw)));
      return { sx: v, sy: v, alpha: clamp01(raw * 8) };
    }
    case 'swirl':
      return { rot: -120 * away, sx: lerp(0.25, 1, k), sy: lerp(0.25, 1, k), alpha: soft };
    case 'vhs':
    case 'corrupt':
    case 'jpeg':
      return { alpha: clamp01(raw * 2.5) };
    case 'spin':
      return { rot: -270 * away, sx: Math.max(0, k), sy: Math.max(0, k), alpha: soft };
    case 'coin':
      return { yaw: -270 * away, alpha: soft };
    case 'card':
      return { pitch: 90 * away, alpha: soft };
    case 'stretch':
      return { sx: lerp(1.5, 1, k), sy: Math.max(0, k), alpha: soft };
    case 'drop': {
      const v = EASE.bounce(clamp01(raw));
      return { y: (v - 1) * 1.1, alpha: clamp01(raw * 6) };
    }
    case 'hang':
      return {
        ...hang(-55 * Math.exp(-raw * 4) * Math.cos(raw * TAU * 1.75) * (1 - raw ** 4), tall / 2),
        alpha: clamp01(raw * 5),
      };
    case 'fall':
      return { y: away * 1.1, rot: away * 35, alpha: soft };
    case 'warp':
      return { sx: lerp(0.06, 1, k ** 1.5), sy: lerp(1.6, 1, k), alpha: soft };
    case 'white':
    case 'black':
      return { alpha: clamp01(raw * 3) };
    default:
      return {};
  }
}

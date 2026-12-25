import { type AssetImageRef, createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { withPolish } from '@/core/polish';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { EASING_CHOICES, type EasingName } from '@/core/timeline';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import { FLOW_IDS, type FlowId } from './flow';
import { OUTLINE_IDS, type OutlineId } from './outlines';
import {
  ARRANGES,
  type Arrange,
  type Base,
  ENTRY_IDS,
  type EntryId,
  MAX_STEPS,
  MAX_TIMES,
  MOVE_IDS,
  MOVES,
  type MoveItem,
  ORDERS,
  type Order,
  type Step,
  type Timed,
} from './rules';

export const TOOL_ID = 'motion-layers';
export const KINDS = ['text', 'shape', 'emblem', 'flow', 'image', 'lottie'] as const;
export type Kind = (typeof KINDS)[number];
export const PAINTS = ['fill', 'line', 'both'] as const;
export type PaintKind = (typeof PAINTS)[number];
export const UNITS = ['char', 'line', 'all'] as const;
export type Unit = (typeof UNITS)[number];
export const ALIGNS = ['left', 'center', 'right'] as const;
export type Align = (typeof ALIGNS)[number];
export const BLENDS = ['normal', 'add', 'screen', 'multiply', 'erase'] as const;
export type Blend = (typeof BLENDS)[number];
export const EASES = EASING_CHOICES.map((e) => e.value);
export const MAX_LAYERS = 30;
export const MAX_COPIES = 36;
export const MAX_SECONDS = 20;

/** 一層。位置是畫面的 %（中央 50, 50）；大小是畫面短邊的 %（文字時是字高） */
export interface Layer extends Base, Timed {
  id: string;
  name: string;
  on: boolean;
  kind: Kind;

  text: string;
  font: FontValue;
  align: Align;
  /** 字距（字高的 %） */
  spacing: number;
  /** 行高（字高的 %） */
  leading: number;
  unit: Unit;

  emblem: EmblemId;
  image: AssetImageRef | null;
  lottie: AssetImageRef | null;
  /** Lottie 的長度（秒）與播放速度（%） */
  film: number;
  speed: number;
  again: boolean;
  flow: FlowId;
  cells: number;
  shine: number;
  flowTimes: number;

  /** 高是寬的百分之幾 */
  ratio: number;
  paint: PaintKind;
  /** 顏色 2：漸層的另一頭；流光的中間色 */
  color2: string;
  color3: string;
  gradient: boolean;
  gradientTurn: number;
  lineColor: string;
  /** 線的粗細、虛線的長度（大小的 %） */
  lineWidth: number;
  dash: number;

  copies: number;
  arrange: Arrange;
  /** 間隔（大小的 %） */
  gap: number;
  face: boolean;

  order: Order;
  steps: Step[];

  glow: number;
  glowColor: string;
  /** 殘影：幾個、隔幾秒 */
  echo: number;
  echoGap: number;
  blend: Blend;
  /** 只在下面那一層的形狀裡顯示 */
  clip: boolean;
}
export interface MotionDoc {
  width: number;
  height: number;
  duration: number;
  loop: boolean;
  backOn: boolean;
  back: string;
  seed: number;
  /** 由下往上 */
  layers: Layer[];
}
const FONT: FontValue = { source: 'google', family: 'Noto Sans TC', weight: 900 };
export const KIND_NAME: Record<Kind, string> = {
  text: '文字',
  shape: '圖形',
  emblem: '紋樣',
  flow: '流光',
  image: '圖片',
  lottie: 'Lottie',
};
const blank = (duration: number): Layer => ({
  id: 'layer',
  name: '',
  on: true,
  kind: 'shape',
  x: 50,
  y: 50,
  size: 30,
  turn: 0,
  alpha: 100,
  color: '#ffffff',
  shape: 'circle',
  text: '文字',
  font: FONT,
  align: 'center',
  spacing: 4,
  leading: 125,
  unit: 'char',
  emblem: 'sun',
  image: null,
  lottie: null,
  film: 1,
  speed: 100,
  again: true,
  flow: 'glass',
  cells: 9,
  shine: 70,
  flowTimes: 1,
  ratio: 100,
  paint: 'fill',
  color2: '#8f7bff',
  color3: '#ffffff',
  gradient: false,
  gradientTurn: 90,
  lineColor: '#ffffff',
  lineWidth: 4,
  dash: 0,
  copies: 1,
  arrange: 'ring',
  gap: 120,
  face: true,
  start: 0,
  end: duration,
  inKind: 'pop',
  inSeconds: 0.6,
  inEase: 'back',
  outKind: 'fade',
  outSeconds: 0.4,
  outEase: 'in',
  cascade: 0,
  order: 'first',
  moves: [],
  spread: 0,
  steps: [],
  glow: 0,
  glowColor: '#8f7bff',
  echo: 0,
  echoGap: 0.05,
  blend: 'normal',
  clip: false,
});
/** 各種圖層剛加進來時的樣子 */
const START: Record<Kind, Partial<Layer>> = {
  text: { size: 16, inKind: 'up', inEase: 'back', cascade: 0.06 },
  shape: {},
  emblem: { size: 36 },
  flow: {
    size: 100,
    ratio: 56,
    shape: 'square',
    color: '#05060f',
    color2: '#3b3fd8',
    color3: '#ffc9a8',
    inKind: 'fade',
    inEase: 'out',
    x: 50,
  },
  image: { size: 60 },
  lottie: { size: 60, inKind: 'none', outKind: 'none' },
};
export const newLayer = (
  kind: Kind,
  id: string,
  duration: number,
  o: Partial<Layer> = {},
): Layer => ({
  ...blank(duration),
  ...START[kind],
  ...o,
  kind,
  id,
});
/** 沒用過的編號 */
export function freshId(used: readonly { id: string }[], head: string): string {
  let n = used.length + 1;
  while (used.some((u) => u.id === `${head}${n}`)) n++;
  return `${head}${n}`;
}
/** 清單上顯示的名字 */
export const layerName = (l: Layer, shapeName: string, emblemName: string): string => {
  if (l.name.trim()) return l.name.trim();
  if (l.kind === 'text') return l.text.trim().split('\n')[0]?.slice(0, 16) || '（沒有字）';
  if (l.kind === 'shape') return shapeName;
  if (l.kind === 'emblem') return emblemName;
  if (l.kind === 'image') return l.image?.name.replace(/\.[^.]+$/, '') || '圖片';
  if (l.kind === 'lottie') return l.lottie?.name.replace(/\.[^.]+$/, '') || 'Lottie';
  return '流光';
};

/* ---------- 讀回 ---------- */

const secs = (v: unknown, f: number, min: number, max: number): number =>
  Math.round(asNumber(v, f, min, max) * 100) / 100;
const tenth = (v: unknown, f: number, min: number, max: number): number =>
  Math.round(asNumber(v, f, min, max) * 10) / 10;
const ease = (v: unknown, f: EasingName): EasingName => asOneOf(v, EASES, f);

function readStep(raw: unknown, i: number): Step {
  const r = asRecord(raw);
  const s: Step = {
    id: `s${i + 1}`,
    at: secs(r.at, 1, 0, MAX_SECONDS),
    seconds: secs(r.seconds, 0.6, 0.01, MAX_SECONDS),
    ease: ease(r.ease, 'smooth'),
    bend: asInt(r.bend, 0, -200, 200),
  };
  if (r.x !== undefined || r.y !== undefined) {
    s.x = tenth(r.x, 50, -50, 150);
    s.y = tenth(r.y, 50, -50, 150);
  }
  if (r.size !== undefined) s.size = tenth(r.size, 30, 0, 400);
  if (r.turn !== undefined) s.turn = asInt(r.turn, 0, -3600, 3600);
  if (r.alpha !== undefined) s.alpha = asInt(r.alpha, 100, 0, 100);
  if (r.color !== undefined) s.color = asHex(r.color, '#ffffff');
  if (r.shape !== undefined) s.shape = asOneOf(r.shape, OUTLINE_IDS, 'star5');
  return s;
}
function readLayer(raw: unknown, i: number, duration: number): Layer {
  const r = asRecord(raw);
  const kind = asOneOf(r.kind, KINDS, 'shape');
  const f = newLayer(kind, `l${i + 1}`, duration);
  const font = asRecord(r.font);
  const start = secs(r.start, f.start, 0, duration - 0.1);
  const moves = asArray(r.moves).flatMap((v): MoveItem[] => {
    const m = asRecord(v);
    const id = m.id as MoveItem['id'];
    if (!MOVE_IDS.includes(id)) return [];
    const s = MOVES[id];
    return [
      {
        id,
        amount: s.unit ? tenth(m.amount, s.amount, 0, s.max) : 0,
        times: asInt(m.times, s.times, 1, MAX_TIMES),
      },
    ];
  });
  return {
    id: `l${i + 1}`,
    name: asText(r.name, '', 30),
    on: asBool(r.on, true),
    kind,
    x: tenth(r.x, f.x, -50, 150),
    y: tenth(r.y, f.y, -50, 150),
    size: tenth(r.size, f.size, 1, 400),
    turn: asInt(r.turn, f.turn, -360, 360),
    alpha: asInt(r.alpha, f.alpha, 0, 100),
    color: asHex(r.color, f.color),
    shape: asOneOf<OutlineId>(r.shape as OutlineId, OUTLINE_IDS, f.shape),
    text: asText(r.text, f.text, 200),
    font: {
      source: asOneOf(font.source, ['google', 'local', 'upload'] as const, FONT.source),
      family: asText(font.family, FONT.family, 200) || FONT.family,
      weight: asInt(font.weight, FONT.weight, 100, 900),
    },
    align: asOneOf(r.align, ALIGNS, f.align),
    spacing: asInt(r.spacing, f.spacing, -40, 300),
    leading: asInt(r.leading, f.leading, 60, 300),
    unit: asOneOf(r.unit, UNITS, f.unit),
    emblem: asOneOf<EmblemId>(r.emblem as EmblemId, EMBLEM_IDS, f.emblem),
    image: asImageRef(r.image),
    lottie: asImageRef(r.lottie),
    film: secs(r.film, f.film, 0.01, 600),
    speed: asInt(r.speed, f.speed, 10, 400),
    again: asBool(r.again, f.again),
    flow: asOneOf(r.flow, FLOW_IDS, f.flow),
    cells: asInt(r.cells, f.cells, 1, 24),
    shine: asInt(r.shine, f.shine, 0, 100),
    flowTimes: asInt(r.flowTimes, f.flowTimes, 1, 12),
    ratio: asInt(r.ratio, f.ratio, 1, 1000),
    paint: asOneOf(r.paint, PAINTS, f.paint),
    color2: asHex(r.color2, f.color2),
    color3: asHex(r.color3, f.color3),
    gradient: asBool(r.gradient, f.gradient),
    gradientTurn: asInt(r.gradientTurn, f.gradientTurn, 0, 360),
    lineColor: asHex(r.lineColor, f.lineColor),
    lineWidth: tenth(r.lineWidth, f.lineWidth, 0.1, 60),
    dash: tenth(r.dash, f.dash, 0, 60),
    copies: asInt(r.copies, f.copies, 1, MAX_COPIES),
    arrange: asOneOf(r.arrange, ARRANGES, f.arrange),
    gap: asInt(r.gap, f.gap, 0, 5000),
    face: asBool(r.face, f.face),
    start,
    end: secs(r.end, duration, start + 0.1, duration),
    inKind: asOneOf(r.inKind, ENTRY_IDS, f.inKind) as EntryId,
    inSeconds: secs(r.inSeconds, f.inSeconds, 0.05, 10),
    inEase: ease(r.inEase, f.inEase),
    outKind: asOneOf(r.outKind, ENTRY_IDS, f.outKind) as EntryId,
    outSeconds: secs(r.outSeconds, f.outSeconds, 0.05, 10),
    outEase: ease(r.outEase, f.outEase),
    cascade: secs(r.cascade, f.cascade, 0, 2),
    order: asOneOf(r.order, ORDERS, f.order),
    moves: moves.filter((v, k) => moves.findIndex((o) => o.id === v.id) === k),
    spread: asInt(r.spread, f.spread, 0, 400),
    steps: asArray(r.steps).slice(0, MAX_STEPS).map(readStep),
    glow: asInt(r.glow, f.glow, 0, 100),
    glowColor: asHex(r.glowColor, f.glowColor),
    echo: asInt(r.echo, f.echo, 0, 10),
    echoGap: secs(r.echoGap, f.echoGap, 0.01, 0.5),
    blend: asOneOf(r.blend, BLENDS, f.blend),
    clip: asBool(r.clip, f.clip),
  };
}
const EMPTY = {
  width: 1280,
  height: 720,
  duration: 4,
  loop: true,
  backOn: false,
  back: '#12101c',
  seed: 1,
};
export function normalize(raw: unknown): MotionDoc {
  const d = asRecord(raw);
  const duration = secs(d.duration, EMPTY.duration, 0.5, MAX_SECONDS);
  const layers = Array.isArray(d.layers) ? d.layers : null;
  return {
    width: asInt(d.width, EMPTY.width, 32, 1920),
    height: asInt(d.height, EMPTY.height, 32, 1920),
    duration,
    loop: asBool(d.loop, EMPTY.loop),
    backOn: asBool(d.backOn, EMPTY.backOn),
    back: asHex(d.back, EMPTY.back),
    seed: asInt(d.seed, EMPTY.seed, 1, 99999),
    layers: (layers ?? firstLayers(duration))
      .slice(0, MAX_LAYERS)
      .map((l, i) => readLayer(l, i, duration)),
  };
}
/** 第一次打開時的樣子：地點字卡 */
const firstLayers = (duration: number): Layer[] =>
  [
    newLayer('shape', '', duration, {
      shape: 'slash',
      ratio: 14,
      size: 118,
      y: 51,
      color: '#6a4df5',
      inKind: 'stretch',
      inEase: 'out',
      inSeconds: 0.5,
      outKind: 'stretch',
      outSeconds: 0.35,
    }),
    newLayer('text', '', duration, {
      text: '第一章',
      size: 9,
      y: 34,
      color: '#d9d2ff',
      start: 0.5,
      inKind: 'fade',
      inEase: 'out',
      cascade: 0.08,
      spacing: 30,
    }),
    newLayer('text', '', duration, {
      text: '雨夜的洋館',
      size: 15,
      y: 51.5,
      start: 0.3,
      cascade: 0.07,
    }),
    newLayer('shape', '', duration, {
      shape: 'line',
      size: 60,
      y: 66,
      start: 0.6,
      inKind: 'draw',
      inEase: 'smooth',
      inSeconds: 0.7,
      lineWidth: 1,
      color: '#d9d2ff',
    }),
  ].map((l, i) => ({ ...l, id: `l${i + 1}` }));
export const initialDoc = (): MotionDoc => ({
  ...EMPTY,
  layers: firstLayers(EMPTY.duration),
});
/** 改總長：跟到最後的圖層一起跟到最後，其他的不超過 */
export function setDuration(d: MotionDoc, seconds: number): void {
  const before = d.duration;
  const next = secs(seconds, before, 0.5, MAX_SECONDS);
  d.duration = next;
  for (const l of d.layers) {
    l.end = l.end >= before - 1e-6 ? next : Math.min(l.end, next);
    l.start = Math.max(0, Math.min(l.start, secs(l.end - 0.1, 0, 0, next)));
  }
}
export const tool = createDocTool(
  withPolish<MotionDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID, { moving: true });
export const assetIds = (d: MotionDoc) => d.layers.flatMap((l) => [l.image?.id, l.lottie?.id]);

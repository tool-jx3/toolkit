/**
 * 表情圖層（still2rig-psd 的 eye_smile、blush、eyes_*、tears、sweat、anger_mark 與成對的嘴；規格 1.16、3.8）。不依賴 WebGL 與 DOM。
 *
 * 參考 still2rig-psd（MIT）的 configs/expression-presets.json、src/expressionPresets.mjs、
 * webui 的 eyeDrawing.mjs、eyeExpression.mjs、mouthExpression.mjs、extendedAvatarMotion.ts（嘴寬）改寫：
 * - 強度：每個表情圖層一個 0～1 的值（預設 0）；有那個圖層時才有作用。
 * - 眼睛：每一邊同時只顯示一種畫（一般、笑眼、六種畫好的眼睛），選強度最大的（一般＝1 − 其他的最大值，所以一種表情過了 0.5 就換）。
 *   換畫時閉著眼（張開度 ≤ 0.12）直接換，睜著眼時 0.25 秒交叉淡化（原作在 0.25 秒內把眼睛的輪廓變形過去再換，本站沒有輪廓變形，D20）。
 *   笑眼本身就是閉起來的弧線，眨眼時不變；畫好的眼睛在張開度 ≤ 0.12 時換成閉眼的圖，眉毛只在閉眼時出現（那張畫自己有眉毛）。
 * - 嘴巴：張開的畫（一般、笑嘴、圓嘴、嘴角下垂）依強度的比例選最大的（差 0.04 以上才換），閉上的畫：嘴角下垂 ≥ 0.5 → mouth_frown、
 *   笑嘴 ≥ 0.5 而且有成對的閉嘴 → mouth_smile_close、其他 → mouth_close。開合的淡入淡出和一般的嘴巴相同（D21）。
 * - 沒有成對閉嘴的笑嘴與圓嘴在不說話時也微微張開（笑嘴 0.22 × 強度、圓嘴 0.4 × 強度）；麥克風或攝影機的嘴巴沒有聲音時閉上。
 */
import { EXPRESSION_SLOTS } from './rigger';

/** 表情圖層的強度（設定 JSON 的 `extra`；模型有這些圖層時才寫，規格 3.3） */
export const EXTRA_DEFS = [
  { key: 'eyeSmile', part: 'eye_smile' },
  { key: 'eyeSmileL', part: 'eye_smile' },
  { key: 'eyeSmileR', part: 'eye_smile' },
  { key: 'eyeAngry', part: 'eyes_angry' },
  { key: 'eyeSad', part: 'eyes_sad' },
  { key: 'eyeHalf', part: 'eyes_half' },
  { key: 'eyeSurprised', part: 'eyes_surprised' },
  { key: 'eyeShy', part: 'eyes_shy' },
  { key: 'eyeFlustered', part: 'eyes_flustered' },
  { key: 'mouthLaugh', part: 'mouth_laugh' },
  { key: 'mouthRound', part: 'mouth_round' },
  { key: 'mouthFrown', part: 'mouth_frown' },
  { key: 'blush', part: 'blush' },
  { key: 'tears', part: 'tears' },
  { key: 'sweat', part: 'sweat' },
  { key: 'angerMark', part: 'anger_mark' },
  { key: 'armFront', part: 'arm_front' },
] as const;

export type ExtraKey = (typeof EXTRA_DEFS)[number]['key'];
export type Extras = Record<ExtraKey, number>;
export const EXTRA_KEYS: readonly ExtraKey[] = EXTRA_DEFS.map((d) => d.key);

export const defaultExtras = (): Extras =>
  Object.fromEntries(EXTRA_KEYS.map((k) => [k, 0])) as Extras;

/** 表情的強度（手臂以外）：攝影機的嘴寬只在這些都是 0 時選嘴巴 */
export const EXPRESSION_KEYS: readonly ExtraKey[] = EXTRA_KEYS.filter((k) => k !== 'armFront');

/** 畫好的眼睛（eyes_*）：畫的名稱 → 強度 */
export const DRAWN_EYES = [
  { drawing: 'angry', part: 'eyes_angry', key: 'eyeAngry' },
  { drawing: 'sad', part: 'eyes_sad', key: 'eyeSad' },
  { drawing: 'surprised', part: 'eyes_surprised', key: 'eyeSurprised' },
  { drawing: 'shy', part: 'eyes_shy', key: 'eyeShy' },
  { drawing: 'flustered', part: 'eyes_flustered', key: 'eyeFlustered' },
  { drawing: 'half', part: 'eyes_half', key: 'eyeHalf' },
] as const satisfies readonly { drawing: string; part: string; key: ExtraKey }[];

export type EyeDrawing = 'neutral' | 'smile' | (typeof DRAWN_EYES)[number]['drawing'];

/** 張開度在這以下時當作閉著眼（畫好的眼睛換成閉眼的圖；換畫不用淡化） */
export const DRAWN_BLINK_OPEN = 0.12;
/** 睜著眼換畫的時間（秒） */
export const EYE_SWITCH_SECONDS = 0.25;

/** 表情圖層的部位名（rigger 的部位表，blush 另外看） */
export const EXPRESSION_PARTS: ReadonlySet<string> = EXPRESSION_SLOTS;

/** 成對的嘴的圖（張開／閉上） */
export const MOUTH_OPEN_DRAWINGS = ['mouth_open', 'mouth_laugh', 'mouth_round', 'mouth_frown_open'];
export const MOUTH_CLOSE_DRAWINGS = ['mouth_close', 'mouth_smile_close', 'mouth_frown'];
/** 一般的嘴以外的嘴的畫（有其中一個時才選嘴巴的畫） */
export const MOUTH_ALT_PARTS = [
  'mouth_laugh',
  'mouth_round',
  'mouth_frown_open',
  'mouth_smile_close',
  'mouth_frown',
];
export const isMouthDrawing = (bn: string): boolean =>
  MOUTH_OPEN_DRAWINGS.includes(bn) || MOUTH_CLOSE_DRAWINGS.includes(bn);

/* ---------- 有哪些圖層 ---------- */

/** 模型有的表情圖層與手臂（部位名，左右分開的眼睛記在 eyes） */
export interface ExpressionLayers {
  /** 有的部位名（eye_smile、mouth_laugh、blush、arm_front…） */
  parts: ReadonlySet<string>;
  /** 每一邊有的眼睛的畫（smile 與 DRAWN_EYES 的 drawing） */
  eyes: { L: ReadonlySet<string>; R: ReadonlySet<string> };
}

/** 部件清單 → 有的表情圖層（arm_front：同時有一般與「手放在身前」的手臂） */
export function expressionLayersOf(
  all: readonly { bn: string; side: 'L' | 'R' | null; unknown?: boolean }[],
  /** 「手放在身前」換得了（量得到肩膀的一般手臂與身前的手臂都有）；沒給時只看部位名 */
  frontSwap?: boolean,
): ExpressionLayers {
  /* 照改版前當未分類的（單獨的眼淚、汗、生氣符號，D17）不算 */
  const parts = all.filter((p) => !p.unknown);
  const bns = new Set(parts.map((p) => p.bn));
  const set = new Set<string>();
  for (const bn of bns) if (EXPRESSION_PARTS.has(bn) || bn === 'blush') set.add(bn);
  const hasArm = bns.has('arm_right') || bns.has('arm_left');
  const hasFront = bns.has('arm_right_front') || bns.has('arm_left_front');
  if (frontSwap ?? (hasArm && hasFront)) set.add('arm_front');
  const eyes = { L: new Set<string>(), R: new Set<string>() };
  for (const p of parts) {
    if (!p.side) continue;
    if (p.bn === 'eye_smile') eyes[p.side].add('smile');
    const d = DRAWN_EYES.find((x) => x.part === p.bn);
    if (d) eyes[p.side].add(d.drawing);
  }
  return { parts: set, eyes };
}

/** 這個強度有沒有作用（有對應的圖層） */
export const extraAvailable = (k: ExtraKey, layers: ExpressionLayers): boolean =>
  layers.parts.has(EXTRA_DEFS.find((d) => d.key === k)?.part ?? '');

/** 有任何表情圖層（手臂以外）：設定 JSON 寫 `extra`、顯示「表情圖層」區塊 */
export const hasExpressionLayers = (layers: ExpressionLayers): boolean =>
  [...layers.parts].some((p) => p !== 'arm_front');

/* ---------- 畫好的表情（原作的 9 種表情） ---------- */

export const EXPRESSION_IDS = [
  'neutral',
  'joy',
  'shy',
  'angry',
  'sad',
  'surprised',
  'flustered',
  'unamused',
  'wink',
] as const;
export type ExpressionId = (typeof EXPRESSION_IDS)[number];

/** 每種表情設的強度（沒寫的是 0）；照原作的 expression-presets.json */
export const EXPRESSIONS: Record<ExpressionId, Partial<Extras>> = {
  neutral: {},
  joy: { eyeSmile: 1, blush: 0.25, mouthLaugh: 1 },
  shy: { eyeShy: 1, blush: 1 },
  angry: { eyeAngry: 1, mouthFrown: 1 },
  sad: { eyeSad: 1, mouthFrown: 1, tears: 1 },
  surprised: { eyeSurprised: 1, mouthRound: 1 },
  flustered: { eyeFlustered: 1, sweat: 1 },
  unamused: { eyeHalf: 1 },
  wink: { eyeSmileL: 1 },
};

/** 一定要有的畫（沒有時按鈕停用）；一般隨時可以用 */
const REQUIRED: Record<ExpressionId, string[]> = {
  neutral: [],
  joy: ['eye_smile'],
  shy: ['eyes_shy'],
  angry: ['eyes_angry'],
  sad: ['eyes_sad'],
  surprised: ['eyes_surprised'],
  flustered: ['eyes_flustered'],
  unamused: ['eyes_half'],
  /* 原作沒有笑眼時改用閉眼眨一眼；本站的「表情預設」已經有左眼／右眼眨眼，這裡只用笑眼（D22） */
  wink: ['eye_smile'],
};

export const expressionAvailable = (id: ExpressionId, layers: ExpressionLayers): boolean =>
  REQUIRED[id].every((p) => layers.parts.has(p));

/** 套用一種表情：表情的強度全部換掉（沒有的畫設 0），手臂不動 */
export function expressionValues(id: ExpressionId, layers: ExpressionLayers, cur: Extras): Extras {
  const out = { ...cur };
  for (const k of EXPRESSION_KEYS) {
    const v = EXPRESSIONS[id][k] ?? 0;
    out[k] = extraAvailable(k, layers) ? v : 0;
  }
  return out;
}

/** 目前的強度剛好是哪一種表情（按鈕的按下狀態）；都不是時 null */
export function matchExpression(cur: Extras, layers: ExpressionLayers): ExpressionId | null {
  for (const id of EXPRESSION_IDS) {
    if (id === 'neutral' || !expressionAvailable(id, layers)) continue;
    const want = expressionValues(id, layers, cur);
    if (EXPRESSION_KEYS.every((k) => Math.abs(want[k] - cur[k]) < 1e-9)) return id;
  }
  return EXPRESSION_KEYS.every((k) => cur[k] === 0) ? 'neutral' : null;
}

/* ---------- 每一格：眼睛的畫 ---------- */

export interface EyeView {
  /** 顯示中的畫 */
  drawing: EyeDrawing;
  /** 交叉淡化中：從哪一張畫 */
  from: EyeDrawing | null;
  /** 交叉淡化的進度（0～1，smoothstep 前） */
  t: number;
}

const smooth = (t: number): number => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};

/** 每一邊的眼睛的畫的強度（只算那一邊有的畫） */
export function eyeWeights(x: Extras, side: 'L' | 'R', have: ReadonlySet<string>) {
  const w: Record<string, number> = {};
  const sideSmile = side === 'L' ? x.eyeSmileL : x.eyeSmileR;
  if (have.has('smile')) w.smile = Math.max(0, Math.min(1, Math.max(x.eyeSmile, sideSmile)));
  for (const d of DRAWN_EYES)
    if (have.has(d.drawing)) w[d.drawing] = Math.max(0, Math.min(1, x[d.key]));
  const top = Math.max(0, ...Object.values(w));
  w.neutral = 1 - top;
  return w as Partial<Record<EyeDrawing, number>>;
}

/** 選眼睛的畫：比目前的大 0.001 以上才換 */
export function chooseEye(cur: EyeDrawing, w: Partial<Record<EyeDrawing, number>>): EyeDrawing {
  let best = cur;
  for (const [k, v] of Object.entries(w) as [EyeDrawing, number][]) {
    if (v > (w[best] ?? 0)) best = k;
  }
  return (w[best] ?? 0) > (w[cur] ?? 0) + 0.001 ? best : cur;
}

/* ---------- 每一格：嘴巴的畫 ---------- */

export interface MouthLayers {
  laugh: boolean;
  round: boolean;
  /** 笑嘴與成對的閉嘴（mouth_close、mouth_laugh、mouth_smile_close 都有） */
  smilePair: boolean;
  /** 嘴角下垂的閉嘴（mouth_frown） */
  frown: boolean;
  /** 嘴角下垂成對（mouth_close、mouth_frown、mouth_frown_open 都有） */
  frownPair: boolean;
}

export function mouthLayersOf(parts: ReadonlySet<string>): MouthLayers {
  const close = parts.has('mouth_close');
  return {
    laugh: parts.has('mouth_laugh'),
    round: parts.has('mouth_round'),
    smilePair: close && parts.has('mouth_laugh') && parts.has('mouth_smile_close'),
    frown: parts.has('mouth_frown'),
    frownPair: close && parts.has('mouth_frown') && parts.has('mouth_frown_open'),
  };
}

type MouthShape = 'base' | 'laugh' | 'round' | 'frown';
const OPEN_OF: Record<MouthShape, string> = {
  base: 'mouth_open',
  laugh: 'mouth_laugh',
  round: 'mouth_round',
  frown: 'mouth_frown_open',
};

export interface MouthView {
  /** 張開時的畫 */
  open: string;
  /** 閉上時的畫 */
  close: string;
  /** 一般的嘴的比例（形狀（笑）的變形乘上這個） */
  base: number;
  /** 不說話時至少張開多少（沒有成對閉嘴的笑嘴、圓嘴） */
  restOpen: number;
}

/** 依強度選嘴巴的畫（cur：目前張開的畫，差 0.04 以上才換） */
export function resolveMouth(
  x: Extras,
  m: MouthLayers,
  has: ReadonlySet<string>,
  cur: MouthShape,
): MouthView & { shape: MouthShape } {
  const c01 = (v: number) => Math.max(0, Math.min(1, v));
  let laugh = m.laugh ? c01(x.mouthLaugh) : 0;
  let round = m.round ? c01(x.mouthRound) : 0;
  const frown = m.frown ? c01(x.mouthFrown) : 0;
  const frownW = m.frownPair ? frown : 0;
  const total = Math.max(1, laugh + round + frownW);
  laugh /= total;
  round /= total;
  const sad = frownW / total;
  const w: Partial<Record<MouthShape, number>> = {
    base: Math.max(0, 1 - laugh - round - sad),
    ...(m.laugh ? { laugh } : {}),
    ...(m.round ? { round } : {}),
    ...(m.frownPair ? { frown: sad } : {}),
  };
  const shapes = Object.keys(w) as MouthShape[];
  const ranked = shapes.sort((a, b) => (w[b] ?? 0) - (w[a] ?? 0));
  let shape: MouthShape = w[cur] === undefined ? ranked[0] : cur;
  if ((w[ranked[0]] ?? 0) > (w[shape] ?? 0) + 0.04) shape = ranked[0];
  const smileStrength = m.smilePair ? laugh : 0;
  const close =
    frown >= 0.5 ? 'mouth_frown' : smileStrength >= 0.5 ? 'mouth_smile_close' : 'mouth_close';
  const open = has.has(OPEN_OF[shape]) ? OPEN_OF[shape] : 'mouth_open';
  return {
    shape,
    open,
    close,
    base: w.base ?? 1,
    restOpen: (m.smilePair ? 0 : 0.22 * laugh) + 0.4 * round,
  };
}

/** 麥克風或攝影機的嘴巴沒有聲音時，沒有成對閉嘴的笑嘴與圓嘴也閉上（張開度 0.025～0.1 之間逐漸） */
export const mouthRestWeight = (voice: number | null): number =>
  voice === null ? 1 : smooth((voice - 0.025) / 0.075);

/**
 * 攝影機的笑臉（嘴角上揚，0～1）選笑嘴：沒有表情的強度時，笑嘴＝smoothstep((笑臉 − 0.25) ÷ 0.52)。
 * 原作用嘴形（撅嘴＝圓嘴、拉開＝笑嘴）；本站的追蹤只有特徵點、沒有嘴形的係數，只選笑嘴（D23）。
 */
export function trackedLaugh(smile: number): number {
  return smile > 0 ? smooth((smile - 0.25) / 0.52) : 0;
}

/* ---------- 一格的表情（engine 算，fadeAlpha 用） ---------- */

export interface ExpressionFrame {
  eyes: { L: EyeView; R: EyeView };
  mouth: MouthView;
  /** 表情的強度（平滑之後） */
  x: Extras;
}

/** 眼睛的部件在某一張畫下的不透明度（neutral 的值由呼叫端用原本的算法給） */
export function eyeDrawingAlpha(
  bn: string,
  fade: string | null,
  drawing: EyeDrawing,
  open: number,
  neutral: number,
): number {
  if (drawing === 'neutral') return EYE_DRAWING_PARTS.has(bn) ? 0 : neutral;
  if (drawing === 'smile') {
    if (bn === 'eye_smile') return 1;
    if (fade === 'eyeOpen' || fade === 'eyeClose' || fade === 'eyeClose2') return 0;
    if (EYE_DRAWING_PARTS.has(bn)) return 0;
    return neutral;
  }
  const shown = open > DRAWN_BLINK_OPEN ? 1 : 0;
  const mine = DRAWN_EYES.find((d) => d.drawing === drawing)?.part;
  if (bn === mine) return shown;
  if (EYE_DRAWING_PARTS.has(bn)) return 0;
  if (fade === 'eyeOpen' || fade === 'eyeClose2') return 0;
  if (fade === 'eyeClose') return 1 - shown;
  if (bn === 'eyebrow') return 1 - shown;
  return neutral;
}

/** 眼睛的畫的部件（eye_smile、eyes_*） */
export const EYE_DRAWING_PARTS: ReadonlySet<string> = new Set([
  'eye_smile',
  ...DRAWN_EYES.map((d) => d.part),
]);

/** 跟著眼睛的畫切換的部位（有左右） */
export const EYE_VIEW_PARTS: ReadonlySet<string> = new Set([
  'eyewhite',
  'irides',
  'eyelash',
  'eye_close',
  'eye_close2',
  'eyebrow',
  ...EYE_DRAWING_PARTS,
]);

/** 交叉淡化中的不透明度 */
export function viewAlpha(view: EyeView, alphaOf: (d: EyeDrawing) => number): number {
  const cur = alphaOf(view.drawing);
  if (!view.from || view.t >= 1) return cur;
  const k = smooth(view.t);
  return alphaOf(view.from) * (1 - k) + cur * k;
}

/** 每一格更新一邊的眼睛：選畫、閉著眼直接換、睜著眼淡化 0.25 秒 */
export function stepEye(
  view: EyeView,
  w: Partial<Record<EyeDrawing, number>>,
  open: number,
  dt: number,
): EyeView {
  const next = chooseEye(view.drawing, w);
  if (next !== view.drawing) {
    if (open <= DRAWN_BLINK_OPEN) return { drawing: next, from: null, t: 1 };
    return { drawing: next, from: view.drawing, t: 0 };
  }
  if (!view.from) return view;
  const t = view.t + dt / EYE_SWITCH_SECONDS;
  return t >= 1 ? { drawing: view.drawing, from: null, t: 1 } : { ...view, t };
}

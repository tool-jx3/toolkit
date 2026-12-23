import {
  AIMED,
  POP_KINDS,
  POP_SECONDS,
  POP_SHAPES,
  type PopFx,
  type PopKind,
  type PopLook,
  type PopShape,
} from '@/core/popfx';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';

export const TOOL_ID = 'anime-fx';
export const MARKS = [...POP_SHAPES, 'text'] as const;
export type MarkId = PopShape | 'text';
export const GLOSSES = ['cut', 'white', 'none'] as const;
/** 抽格：每秒換幾格（0＝平滑） */
export const STEPS = ['0', '12', '8'] as const;
export const SIZES = [
  '1280x720',
  '960x540',
  '1920x1080',
  '800x800',
  '400x400',
  '720x1280',
] as const;
export const MAX_COLORS = 5;
export interface AnimeFxDoc {
  kind: PopKind;
  mark: MarkId;
  text: string;
  colors: string[];
  gloss: PopLook['gloss'];
  outlined: boolean;
  outline: string;
  /** 以下都是 % */
  outlineWidth: number;
  scale: number;
  size: number;
  amount: number;
  spread: number;
  /** 中心的位置，% */
  x: number;
  y: number;
  /** 度 */
  angle: number;
  /** 一輪幾秒的 10 倍（25＝2.5 秒） */
  tenths: number;
  steps: (typeof STEPS)[number];
  width: number;
  height: number;
  seed: number;
}
export const initialDoc = (): AnimeFxDoc => ({
  kind: 'burst',
  mark: 'heart',
  text: '喜歡',
  colors: ['#ff6f9f', '#ffb3cd', '#ffffff'],
  gloss: 'cut',
  outlined: false,
  outline: '#5a1f3c',
  outlineWidth: 100,
  scale: 100,
  size: 100,
  amount: 100,
  spread: 100,
  x: 50,
  y: 50,
  angle: 0,
  tenths: POP_SECONDS.burst * 10,
  steps: '0',
  width: 1280,
  height: 720,
  seed: 1,
});
export function normalize(raw: unknown): AnimeFxDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const kind = asOneOf(d.kind, POP_KINDS, f.kind);
  const colors = asArray(d.colors)
    .slice(0, MAX_COLORS)
    .map((c) => asHex(c, f.colors[0]!));
  return {
    kind,
    mark: asOneOf(d.mark, MARKS, f.mark),
    text: asText(d.text, f.text, 8),
    colors: colors.length ? colors : f.colors,
    gloss: asOneOf(d.gloss, GLOSSES, f.gloss),
    outlined: asBool(d.outlined, f.outlined),
    outline: asHex(d.outline, f.outline),
    outlineWidth: asInt(d.outlineWidth, 100, 40, 250),
    scale: asInt(d.scale, 100, 20, 250),
    size: asInt(d.size, 100, 40, 250),
    amount: asInt(d.amount, 100, 20, 300),
    spread: asInt(d.spread, 100, 40, 200),
    x: asInt(d.x, 50, 0, 100),
    y: asInt(d.y, 50, 0, 100),
    angle: asInt(d.angle, 0, -180, 180),
    tenths: asInt(d.tenths, POP_SECONDS[kind] * 10, 10, 120),
    steps: asOneOf(d.steps, STEPS, f.steps),
    width: asInt(d.width, f.width, 100, 1920),
    height: asInt(d.height, f.height, 100, 1920),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<AnimeFxDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export const fxOf = (d: AnimeFxDoc): PopFx => ({
  kind: d.kind,
  shape: d.mark === 'text' ? null : d.mark,
  width: d.width,
  height: d.height,
  seconds: d.tenths / 10,
  x: d.x / 100,
  y: d.y / 100,
  scale: d.scale / 100,
  size: d.size / 100,
  amount: d.amount / 100,
  spread: d.spread / 100,
  angle: AIMED.has(d.kind) ? d.angle : 0,
  seed: d.seed,
});
export const lookOf = (d: AnimeFxDoc): PopLook => ({
  colors: d.colors,
  gloss: d.gloss,
  outline: d.outlined ? d.outline : null,
  outlineWidth: d.outlineWidth,
  text: d.text.trim(),
});
/** 抽格：同一格停久一點，像手繪動畫（一拍二、一拍三） */
export const stepped = (t: number, steps: AnimeFxDoc['steps']): number => {
  const n = Number(steps);
  return n ? Math.floor(t * n + 1e-6) / n : t;
};
/** 換動作：長度沒改過才換成那一種建議的 */
export function setKind(d: AnimeFxDoc, kind: PopKind): void {
  if (d.tenths === POP_SECONDS[d.kind] * 10) d.tenths = POP_SECONDS[kind] * 10;
  d.kind = kind;
}
/** 配色 */
export const PALETTES = [
  ['粉紅', '#ff6f9f', '#ffb3cd', '#ffffff'],
  ['白色', '#ffffff'],
  ['金色', '#ffc83d', '#fff0a8', '#ff9d2e'],
  ['彩色', '#ff6f91', '#ffc857', '#6fdc9a', '#5cc6ff', '#b48cff'],
  ['天空', '#58b8ff', '#bfe8ff', '#ffffff'],
  ['薄荷', '#3fcfa4', '#c4f5e2', '#fff3b0'],
  ['紫夜', '#8d5cf6', '#d6b8ff', '#ff8ad4'],
  ['鮮血', '#c3132f', '#7d0a20', '#ff5a5a'],
  ['黑色', '#1d1a22'],
] as const satisfies readonly (readonly [name: string, ...colors: string[]])[];

export interface Scene {
  id: string;
  name: string;
  set: Partial<AnimeFxDoc> & Pick<AnimeFxDoc, 'kind' | 'mark'>;
}
const colors = (name: (typeof PALETTES)[number][0]): string[] =>
  PALETTES.find((p) => p[0] === name)!.slice(1);
/** 跑團常用的情境：套上去只換動作、圖案、顏色與份量，尺寸與位置不動 */
export const SCENES: readonly Scene[] = [
  { id: 'love', name: '怦然心動', set: { kind: 'beat', mark: 'heart', colors: colors('粉紅') } },
  {
    id: 'affection',
    name: '好感上升',
    set: { kind: 'puff', mark: 'heart', colors: colors('粉紅') },
  },
  { id: 'heartbreak', name: '失戀', set: { kind: 'crack', mark: 'heart', colors: colors('粉紅') } },
  {
    id: 'critical',
    name: '大成功',
    set: { kind: 'burst', mark: 'star', colors: colors('金色'), amount: 130 },
  },
  { id: 'fumble', name: '大失敗', set: { kind: 'crack', mark: 'skull', colors: colors('紫夜') } },
  { id: 'heal', name: '治癒', set: { kind: 'rise', mark: 'sparkle', colors: colors('薄荷') } },
  {
    id: 'magic',
    name: '魔法環繞',
    set: { kind: 'orbit', mark: 'sparkle', colors: colors('紫夜'), amount: 140 },
  },
  {
    id: 'song',
    name: '唱歌',
    set: { kind: 'puff', mark: 'note', colors: colors('天空'), amount: 130 },
  },
  {
    id: 'surprise',
    name: '驚訝',
    set: { kind: 'burst', mark: 'exclaim', colors: colors('金色'), amount: 50 },
  },
  { id: 'doubt', name: '疑問', set: { kind: 'puff', mark: 'question', colors: colors('天空') } },
  {
    id: 'angry',
    name: '生氣',
    set: { kind: 'beat', mark: 'anger', colors: colors('鮮血'), amount: 60 },
  },
  { id: 'wish', name: '流星許願', set: { kind: 'shoot', mark: 'star', colors: colors('金色') } },
  {
    id: 'festival',
    name: '祭典煙火',
    set: { kind: 'firework', mark: 'dot', colors: colors('彩色'), amount: 170 },
  },
  {
    id: 'party',
    name: '慶祝',
    set: { kind: 'fountain', mark: 'star', colors: colors('彩色'), amount: 160 },
  },
  { id: 'spring', name: '櫻花', set: { kind: 'fall', mark: 'flower', colors: colors('粉紅') } },
  {
    id: 'bats',
    name: '蝙蝠四散',
    set: { kind: 'burst', mark: 'bat', colors: colors('黑色'), amount: 130, size: 130 },
  },
];
/** 套上情境：沒寫的份量回到 100% */
export function applyScene(d: AnimeFxDoc, s: Scene): void {
  Object.assign(d, { amount: 100, size: 100, spread: 100, angle: 0, gloss: 'cut' }, s.set, {
    colors: [...(s.set.colors ?? d.colors)],
    tenths: POP_SECONDS[s.set.kind] * 10,
  });
}

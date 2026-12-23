import type { FontValue } from '@/core/fonts';
import {
  AIMED,
  LOOPS,
  MARKED,
  POP_GROUPS,
  POP_KINDS,
  POP_SECONDS,
  POP_SHAPES,
  type PopFx,
  type PopGroup,
  type PopKind,
  type PopLook,
  type PopShape,
  popGroup,
  WIDE,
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
  /** 自己打的字的字型；family 空白＝預設（系統的繁中黑體） */
  font: FontValue;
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
  /** 圖案以外的種類：另外撒一些圖案 */
  mix: boolean;
  /** 循環的動作改成只播一次 */
  once: boolean;
  /** 貼紙白邊 */
  rim: boolean;
  rimColor: string;
  rimWidth: number;
  shadow: boolean;
  shadowColor: string;
  /** 濃度與距離，% */
  shadowAlpha: number;
  shadowFar: number;
  glow: boolean;
  glowColor: string;
  glowSize: number;
}
export const initialDoc = (): AnimeFxDoc => ({
  kind: 'burst',
  mark: 'heart',
  text: '喜歡',
  font: { source: 'local', family: '', weight: 900 },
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
  mix: false,
  once: false,
  rim: false,
  rimColor: '#ffffff',
  rimWidth: 100,
  shadow: false,
  shadowColor: '#1b1430',
  shadowAlpha: 35,
  shadowFar: 100,
  glow: false,
  glowColor: '#fff3b0',
  glowSize: 100,
});
export function normalize(raw: unknown): AnimeFxDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const kind = asOneOf(d.kind, POP_KINDS, f.kind);
  const font = asRecord(d.font);
  const colors = asArray(d.colors)
    .slice(0, MAX_COLORS)
    .map((c) => asHex(c, f.colors[0]!));
  return {
    kind,
    mark: asOneOf(d.mark, MARKS, f.mark),
    text: asText(d.text, f.text, 8),
    font: {
      source: asOneOf(font.source, ['google', 'local', 'upload'] as const, f.font.source),
      family: asText(font.family, '', 200).trim(),
      weight: asInt(font.weight, f.font.weight, 100, 900),
    },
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
    mix: asBool(d.mix, f.mix),
    once: asBool(d.once, f.once),
    rim: asBool(d.rim, f.rim),
    rimColor: asHex(d.rimColor, f.rimColor),
    rimWidth: asInt(d.rimWidth, 100, 30, 300),
    shadow: asBool(d.shadow, f.shadow),
    shadowColor: asHex(d.shadowColor, f.shadowColor),
    shadowAlpha: asInt(d.shadowAlpha, f.shadowAlpha, 5, 100),
    shadowFar: asInt(d.shadowFar, 100, 20, 400),
    glow: asBool(d.glow, f.glow),
    glowColor: asHex(d.glowColor, f.glowColor),
    glowSize: asInt(d.glowSize, 100, 20, 400),
  };
}
export const tool = createDocTool<AnimeFxDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 循環、而且不是鋪滿畫面的，可以改成只播一次 */
export const canOnce = (kind: PopKind): boolean => LOOPS.has(kind) && !WIDE.has(kind);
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
  mix: d.mix,
  once: d.once && canOnce(d.kind),
});
export const lookOf = (d: AnimeFxDoc): PopLook => ({
  colors: d.colors,
  gloss: d.gloss,
  outline: d.outlined ? d.outline : null,
  outlineWidth: d.outlineWidth,
  text: d.text.trim(),
  font: d.font,
  rim: d.rim ? d.rimColor : null,
  rimWidth: d.rimWidth,
  shadow: d.shadow
    ? d.shadowColor +
      Math.round(d.shadowAlpha * 2.55)
        .toString(16)
        .padStart(2, '0')
    : null,
  shadowFar: d.shadowFar,
  glow: d.glow ? d.glowColor : null,
  glowSize: d.glowSize,
});
/** 這個設定會不會畫到圖案（圖案以外的種類沒有混入圖案時，多半用不到） */
export const usesMark = (d: Pick<AnimeFxDoc, 'kind' | 'mix'>): boolean =>
  d.mix || popGroup(d.kind) === 'shape' || MARKED.has(d.kind);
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
/** 換種類：跳到那一類的第一種動作 */
export function setGroup(d: AnimeFxDoc, id: PopGroup): void {
  if (popGroup(d.kind) !== id) setKind(d, POP_GROUPS.find((g) => g.id === id)!.kinds[0]!);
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
  ['普普', '#fdf3a0', '#79ecc8', '#ef3b6e'],
  ['汽水', '#a5ecff', '#2f8fe0', '#ffffff'],
  ['奶油煙', '#fffaf0', '#d3c2b8', '#a98f86'],
  ['火焰', '#ffd23f', '#ff6a2b', '#fff6c9'],
  ['毒液', '#a5e63f', '#4c8f1f', '#eaffb8'],
  ['魔藥', '#c78bff', '#6a35c9', '#7dffd4'],
  ['冷汗', '#6cc8ff', '#ffffff', '#2f7fd6'],
  ['怒火', '#e8263c', '#ff8a3d', '#ffe08a'],
  ['陰沉', '#4b4a7d', '#7f86c4', '#2a2847'],
  ['燈泡', '#ffd84a', '#fff7cf', '#7a6248'],
  ['幽魂', '#ffffff', '#b9cdf2', '#4a5a8a'],
  ['冰晶', '#8fdcff', '#e4f8ff', '#ffffff'],
  ['雷光', '#ffe23f', '#ff9d2e', '#ffffff'],
  ['鬥氣', '#ff5a36', '#c3132f', '#ffd23f'],
  ['鋼鐵', '#b8c0cc', '#79828f', '#ffd98a'],
  ['邪眼', '#f4efdc', '#b4182d', '#1a0d14'],
  ['深淵', '#241a3d', '#6b3fa0', '#7dffd4'],
  ['觸手', '#8a5bc7', '#4a2b80', '#e7a8ff'],
  ['漫畫', '#ffdf3f', '#ef4323', '#1d1a22'],
] as const satisfies readonly (readonly [name: string, ...colors: string[]])[];

export interface Scene {
  id: string;
  name: string;
  set: Partial<AnimeFxDoc> & Pick<AnimeFxDoc, 'kind' | 'mark'>;
}
const colors = (name: (typeof PALETTES)[number][0]): string[] =>
  PALETTES.find((p) => p[0] === name)!.slice(1);
/** 色塊的情境：像手繪動畫一樣每秒 12 格 */
const goo = (
  id: string,
  name: string,
  kind: PopKind,
  palette: (typeof PALETTES)[number][0],
  more: Partial<AnimeFxDoc> = {},
): Scene => ({
  id,
  name,
  set: { mark: 'heart', steps: '12', ...more, kind, colors: colors(palette) },
});
/** 平塗圖形的情境：抽格一樣每秒 12 格 */
const flat = goo;
const emote = (
  id: string,
  name: string,
  kind: PopKind,
  palette: (typeof PALETTES)[number][0],
  more: Partial<AnimeFxDoc> = {},
): Scene => flat(id, name, kind, palette, { rim: true, ...more });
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
  emote('fury', '火冒三丈', 'vein', '怒火'),
  emote('hmph', '哼！', 'huff', '幽魂', { outlined: true, outline: '#4a5a8a', rim: false }),
  emote('nervous', '冷汗直流', 'sweat', '冷汗'),
  emote('panic', '手忙腳亂', 'spray', '冷汗'),
  emote('notice', '咦？', 'notice', '金色'),
  emote('bulb', '想到了！', 'bulb', '燈泡'),
  emote('asleep', '睡著了', 'zzz', '天空'),
  emote('doze', '打瞌睡', 'snot', '冰晶'),
  emote('gloom', '心情低落', 'gloom', '陰沉', { rim: false }),
  emote('shy', '害羞', 'blush', '粉紅', { rim: false, spread: 110 }),
  emote('speechless', '無言以對', 'silence', '幽魂', {
    outlined: true,
    outline: '#3a3f5c',
    rim: false,
  }),
  emote('stunned', '暈頭轉向', 'dizzy', '金色'),
  emote('confused', '腦袋打結', 'tangle', '陰沉'),
  emote('weep', '嚎啕大哭', 'tears', '冷汗'),
  emote('shocked', '大受打擊', 'shock', '紫夜'),
  emote('rivals', '針鋒相對', 'glare', '雷光', { rim: false }),
  emote('spirit', '嚇到魂飛', 'soul', '幽魂', { rim: false, outlined: true, outline: '#4a5a8a' }),
  emote('happy', '開心得冒花', 'bloom', '粉紅'),
  flat('sparkling', '閃亮登場', 'glint', '金色'),
  flat('crystal', '晶瑩剔透', 'prism', '普普'),
  flat('guiding', '指引之星', 'compass', '天空', { glow: true, glowColor: '#bfe8ff' }),
  flat('glasses', '眼鏡反光', 'gleam', '冰晶'),
  flat('comet', '許願流星', 'comet', '金色', { glow: true }),
  flat('starry', '滿天星光', 'twinkle', '金色', { steps: '0' }),
  flat('holy', '神聖光環', 'halo', '金色', { glow: true, steps: '0' }),
  flat('underwater', '水中泡泡', 'bubbles', '天空', { steps: '0' }),
  flat('punch', '一拳打中', 'impact', '怒火'),
  flat('boom', '漫畫爆炸', 'comic', '漫畫', { shadow: true }),
  flat('onomatopoeia', '狀聲詞', 'comic', '漫畫', {
    shadow: true,
    mix: true,
    mark: 'text',
    text: '碰！',
  }),
  flat('cutin', '必殺技登場', 'beams', '普普'),
  flat('stomp', '震地一擊', 'shockwave', '奶油煙'),
  flat('mirror', '鏡子碎裂', 'shatter', '冰晶'),
  flat('attention', '全場注目', 'focus', '白色'),
  flat('running', '全力奔跑', 'speed', '白色'),
  flat('buff', '能力提升', 'up', '怒火'),
  flat('debuff', '能力下降', 'down', '陰沉'),
  flat('recover', '恢復體力', 'heal', '薄荷'),
  flat('levelup', '等級提升', 'levelup', '金色', { glow: true }),
  flat('barrier', '展開結界', 'guard', '天空', { glow: true, glowColor: '#58b8ff' }),
  flat('aura', '鬥志燃燒', 'aura', '鬥氣'),
  flat('wind', '風之魔法', 'gust', '薄荷'),
  flat('frozen', '冰封', 'freeze', '冰晶'),
  flat('poisoned', '中毒', 'poison', '毒液'),
  flat('thunder', '天打雷劈', 'strike', '雷光', { glow: true, glowColor: '#fff3b0' }),
  flat('chained', '鎖鏈束縛', 'bind', '鋼鐵', { outlined: true, outline: '#3b4250' }),
  flat('watched', '被盯上了', 'eye', '邪眼', { rim: true, rimColor: '#1a0d14' }),
  flat('paranoia', '到處都是眼睛', 'eyes', '邪眼', { outlined: true, outline: '#1a0d14' }),
  flat('deepone', '深海的觸手', 'tentacle', '觸手'),
  flat('gate', '異界之門', 'rift', '深淵', { glow: true, glowColor: '#b48cff' }),
  flat('trance', '催眠', 'hypno', '紫夜', { steps: '0' }),
  flat('stars-align', '星辰歸位', 'omen', '白色', { glow: true, glowColor: '#8d5cf6' }),
  flat('corruption', '理智侵蝕', 'creep', '深淵', { steps: '0' }),
  flat('bloodhands', '血手印', 'hands', '鮮血'),
  flat('wipe', '快速換場', 'bands', '普普'),
  flat('printed', '漫畫網點', 'halftone', '粉紅'),
  flat('checker', '菱格翻頁', 'tiles', '紫夜'),
  flat('target', '圓形開場', 'rounds', '汽水'),
  flat('heart-wipe', '愛心轉場', 'stamp', '粉紅'),
  flat('cat-wipe', '貓貓轉場', 'stamp', '紫夜', { mark: 'cat' }),
  goo('debut', '華麗登場', 'blast', '普普', { shadow: true }),
  goo('idea', '靈光一閃', 'cross', '普普'),
  goo('explode', '爆炸', 'blast', '火焰', { spread: 120 }),
  goo('barrage', '連環爆破', 'chain', '火焰', { amount: 150 }),
  goo('curtain', '換場景', 'flood', '普普'),
  goo('halo', '變身光環', 'ripple', '粉紅', { mix: true, mark: 'star', glow: true }),
  goo('ribbon', '緞帶環繞', 'spin', '天空', { amount: 150 }),
  goo('candy', '糖果散落', 'beads', '彩色', { amount: 160, shadow: true }),
  goo('rush', '高速劃過', 'stripe', '紫夜', { amount: 160 }),
  goo('vanish', '煙霧消失', 'cloud', '奶油煙'),
  goo('landing', '重重落地', 'dust', '奶油煙'),
  goo('dashing', '衝刺', 'dash', '奶油煙'),
  goo('miasma', '毒霧', 'steam', '毒液'),
  goo('plunge', '落水', 'splash', '汽水'),
  goo('blood', '血跡噴濺', 'splat', '鮮血'),
  goo('slime', '黏液流下', 'drip', '毒液'),
  goo('cauldron', '魔藥大釜', 'boil', '魔藥'),
  goo('vortex', '魔力漩渦', 'slosh', '魔藥', { glow: true, glowColor: '#b48cff' }),
];
/** 套上情境：沒寫的份量回到 100%，抽格、描邊、白邊、影子、光暈照情境 */
export function applyScene(d: AnimeFxDoc, s: Scene): void {
  const plain: Partial<AnimeFxDoc> = {
    amount: 100,
    size: 100,
    spread: 100,
    angle: 0,
    gloss: 'cut',
    steps: '0',
    mix: false,
    once: false,
    outlined: false,
    rim: false,
    rimColor: '#ffffff',
    shadow: false,
    glow: false,
  };
  Object.assign(d, plain, s.set, {
    colors: [...(s.set.colors ?? d.colors)],
    tenths: POP_SECONDS[s.set.kind] * 10,
  });
}

import { DEFAULT_FONT, type FontValue } from '@/core/fonts';
import {
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import type { EasingName } from '@/core/timeline';
import { MODES, type Timing } from './timeline';
import { parseValue } from './values';

export const TOOL_ID = 'number-fx';
/** 四類、37 種 */
export const FAMILIES = {
  type: [
    'roll',
    'count',
    'drop',
    'push',
    'blur',
    'pop',
    'scramble',
    'retype',
    'strike',
    'slash',
    'glitch',
    'particle',
  ],
  board: [
    'flip',
    'odometer',
    'slot',
    'segment',
    'dots',
    'score',
    'elevator',
    'calendar',
    'stepper',
  ],
  meter: ['countdown', 'progress', 'ring', 'gauge', 'watch', 'ruler', 'dial', 'bars', 'spark'],
  tally: ['dice', 'pips', 'candle', 'tally', 'abacus', 'like', 'badge'],
} as const;
export type FamilyId = keyof typeof FAMILIES;
export type StyleId = (typeof FAMILIES)[FamilyId][number];
export const FAMILY_IDS = Object.keys(FAMILIES) as FamilyId[];
export const STYLE_IDS: readonly StyleId[] = FAMILY_IDS.flatMap((f) => [...FAMILIES[f]]);
export const familyOf = (s: StyleId): FamilyId =>
  FAMILY_IDS.find((f) => (FAMILIES[f] as readonly string[]).includes(s))!;
/** 這些看「滿格是多少」 */
export const HAS_MAX: ReadonlySet<StyleId> = new Set([
  'progress',
  'ring',
  'gauge',
  'watch',
  'dial',
  'pips',
  'candle',
  'dice',
]);
/** 滾動、翻動的方向可以改 */
export const HAS_TREND: ReadonlySet<StyleId> = new Set([
  'roll',
  'push',
  'blur',
  'flip',
  'dice',
  'like',
]);
/** 看得出曲線的 */
export const HAS_EASE: ReadonlySet<StyleId> = new Set([
  'roll',
  'count',
  'drop',
  'push',
  'odometer',
  'progress',
  'ring',
  'gauge',
  'watch',
  'ruler',
  'dial',
  'bars',
  'stepper',
]);
export const ICON_IDS = [
  'heart',
  'star',
  'diamond',
  'drop',
  'bolt',
  'shield',
  'skull',
  'person',
] as const;
export type IconId = (typeof ICON_IDS)[number];
export const TALLY_IDS = ['zheng', 'bars'] as const;
export type TallyId = (typeof TALLY_IDS)[number];
export const TRENDS = ['auto', 'up', 'down'] as const;
export const TINTS = ['none', 'during', 'after'] as const;
export const BACKDROPS = ['none', 'card', 'fill'] as const;
export const EASES = [
  'out',
  'snap',
  'smooth',
  'back',
  'spring',
  'bounce',
  'linear',
] as const satisfies readonly EasingName[];
export const SIZES = ['800x400', '1280x720', '960x540', '600x600', '400x200', '1920x1080'] as const;

export interface NumberFxDoc extends Timing {
  style: StyleId;
  caption: string;
  /** 停下來之後才出現的字 */
  result: string;
  /** 寫出差多少（−7） */
  delta: boolean;
  max: number;
  icon: IconId;
  tally: TallyId;
  trend: (typeof TRENDS)[number];
  ease: (typeof EASES)[number];
  font: FontValue;
  ink: string;
  accent: string;
  /** 重點色上面的字 */
  accentInk: string;
  plate: string;
  outlined: boolean;
  outline: string;
  outlineWidth: number;
  tint: (typeof TINTS)[number];
  shake: boolean;
  backdrop: (typeof BACKDROPS)[number];
  backColor: string;
  seed: number;
  scale: number;
  width: number;
  height: number;
}

/** 每一種變化最看得出來的數字（小圖用；沒改過數字的人換樣式時也跟著換） */
export const SAMPLE: Record<StyleId, readonly [from: string, to: string, max?: number]> = {
  roll: ['65', '58'],
  count: ['0', '128'],
  drop: ['256', '128'],
  push: ['7', '8'],
  blur: ['42', '47'],
  pop: ['24', '25'],
  scramble: ['1926', '2026'],
  retype: ['2048', '1024'],
  strike: ['$29', '$19'],
  slash: ['99', '1'],
  glitch: ['404', '666'],
  particle: ['12', '36'],
  flip: ['09', '10'],
  odometer: ['0128', '0136'],
  slot: ['128', '777'],
  segment: ['28', '35'],
  dots: ['39', '18'],
  score: ['2:1', '3:1'],
  elevator: ['B1', '4'],
  calendar: ['21', '22'],
  stepper: ['5', '6'],
  countdown: ['4', '3'],
  progress: ['80', '35', 100],
  ring: ['18%', '72%', 100],
  gauge: ['40', '95', 120],
  watch: ['00:00', '00:41'],
  ruler: ['160', '175'],
  dial: ['3', '9', 12],
  bars: ['30', '58'],
  spark: ['36', '58'],
  dice: ['1', '17', 20],
  pips: ['5', '3', 5],
  candle: ['4', '3', 4],
  tally: ['7', '13'],
  abacus: ['15', '36'],
  like: ['99', '100'],
  badge: ['2', '3'],
};
export const initialDoc = (): NumberFxDoc => ({
  style: 'roll',
  mode: 'once',
  from: '65',
  to: '58',
  list: '65\n62\n58\n41',
  back: false,
  lead: 0.5,
  change: 1.2,
  hold: 0.8,
  tick: 1,
  tail: 1.5,
  caption: 'SAN',
  result: '',
  delta: true,
  max: 99,
  icon: 'heart',
  tally: 'zheng',
  trend: 'auto',
  ease: 'out',
  font: { ...DEFAULT_FONT, weight: 900 },
  ink: '#ffffff',
  accent: '#e5484d',
  accentInk: '#ffffff',
  plate: '#25222e',
  outlined: true,
  outline: '#17151d',
  outlineWidth: 50,
  tint: 'none',
  shake: false,
  backdrop: 'none',
  backColor: '#17151d',
  seed: 1,
  scale: 100,
  width: 800,
  height: 400,
});
const asFont = (raw: unknown, f: FontValue): FontValue => {
  const d = asRecord(raw);
  return {
    source: asOneOf(d.source, ['google', 'local', 'upload'] as const, f.source),
    family: asText(d.family, f.family, 120) || f.family,
    weight: asInt(d.weight, f.weight, 100, 900),
  };
};
/** 秒，留到 0.05 */
const asSeconds = (v: unknown, f: number, min: number, max: number) =>
  Math.round(asNumber(v, f, min, max) * 20) / 20;
export function normalize(raw: unknown): NumberFxDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    style: asOneOf(d.style, STYLE_IDS, f.style),
    mode: asOneOf(d.mode, MODES, f.mode),
    from: asText(d.from, f.from, 12),
    to: asText(d.to, f.to, 12),
    list: asText(d.list, f.list, 400),
    back: asBool(d.back, f.back),
    lead: asSeconds(d.lead, f.lead, 0, 5),
    change: asSeconds(d.change, f.change, 0.1, 8),
    hold: asSeconds(d.hold, f.hold, 0, 5),
    tick: asSeconds(d.tick, f.tick, 0.2, 5),
    tail: asSeconds(d.tail, f.tail, 0, 8),
    caption: asText(d.caption, f.caption, 16),
    result: asText(d.result, f.result, 16),
    delta: asBool(d.delta, f.delta),
    max: asNumber(d.max, f.max, 1, 1_000_000),
    icon: asOneOf(d.icon, ICON_IDS, f.icon),
    tally: asOneOf(d.tally, TALLY_IDS, f.tally),
    trend: asOneOf(d.trend, TRENDS, f.trend),
    ease: asOneOf(d.ease, EASES, f.ease),
    font: asFont(d.font, f.font),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    accentInk: asHex(d.accentInk, f.accentInk),
    plate: asHex(d.plate, f.plate),
    outlined: asBool(d.outlined, f.outlined),
    outline: asHex(d.outline, f.outline),
    outlineWidth: asInt(d.outlineWidth, f.outlineWidth, 10, 120),
    tint: asOneOf(d.tint, TINTS, f.tint),
    shake: asBool(d.shake, f.shake),
    backdrop: asOneOf(d.backdrop, BACKDROPS, f.backdrop),
    backColor: asHex(d.backColor, f.backColor),
    seed: asInt(d.seed, 1, 1, 99999),
    scale: asInt(d.scale, 100, 20, 110),
    width: asInt(d.width, f.width, 100, 1920),
    height: asInt(d.height, f.height, 100, 1920),
  };
}
export const tool = createDocTool<NumberFxDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 滿格至少要放得下出現的數字：整百、整十往上取 */
export const roomFor = (values: readonly string[]): number => {
  const top = Math.max(1, ...values.map((v) => Math.abs(parseValue(v)?.value ?? 0)));
  if (top <= 12) return Math.ceil(top);
  const p = 10 ** Math.floor(Math.log10(top));
  return Math.ceil(top / p) * p;
};
const isSample = (d: NumberFxDoc) => {
  const [a, b] = SAMPLE[d.style];
  return d.mode === 'once' && d.from === a && d.to === b;
};
/** 換樣式：數字還是範例的就換成那一種的範例，改過的不動 */
export function setStyle(d: NumberFxDoc, style: StyleId): void {
  if (isSample(d)) {
    const [from, to, max] = SAMPLE[style];
    d.from = from;
    d.to = to;
    d.max = max ?? roomFor([from, to]);
  } else if (HAS_MAX.has(style)) {
    const need = roomFor([d.from, d.to]);
    if (d.max < need) d.max = need;
  }
  d.style = style;
}
/** 小圖：同樣的顏色與字型，換成範例的數字 */
export function thumbDoc(d: NumberFxDoc, style: StyleId): NumberFxDoc {
  const [from, to, max] = SAMPLE[style];
  return {
    ...d,
    style,
    mode: 'once',
    from,
    to,
    max: max ?? roomFor([from, to]),
    back: false,
    lead: 0.3,
    change: 1.1,
    tail: 0.7,
    caption: style === 'calendar' ? '12 月' : '',
    result: '',
    delta: false,
    tint: 'none',
    shake: false,
    backdrop: 'none',
    scale: 100,
    width: 192,
    height: 120,
  };
}

/** 配色：數字、重點、重點上的字、牌子、外框 */
export const PALETTES = [
  ['紅黑', '#ffffff', '#e5484d', '#ffffff', '#25222e', '#17151d'],
  ['米白', '#2a2622', '#d9402b', '#ffffff', '#f4efe3', '#fffdf7'],
  ['琥珀', '#ffb43a', '#ff6a3d', '#1c1206', '#231a10', '#140e07'],
  ['螢光綠', '#7dff9b', '#d8ff4f', '#0c1f12', '#0e1f16', '#06120b'],
  ['冰藍', '#eaf6ff', '#39b8ff', '#06202f', '#17304a', '#0b1a2b'],
  ['粉紅', '#ffffff', '#ff6f9f', '#ffffff', '#7a2f55', '#5a1f3c'],
  ['黃金', '#fff3c9', '#e0a526', '#2b1c04', '#3a2a14', '#1f1508'],
  ['紫夜', '#f0e6ff', '#a974ff', '#ffffff', '#2c1f4a', '#170f2b'],
  ['鮮血', '#ff5a5f', '#e0162c', '#ffffff', '#1b0a0d', '#0c0305'],
] as const satisfies readonly (readonly [
  name: string,
  ink: string,
  accent: string,
  accentInk: string,
  plate: string,
  outline: string,
])[];
export function applyPalette(d: NumberFxDoc, name: string): void {
  const p = PALETTES.find((x) => x[0] === name);
  if (p) [, d.ink, d.accent, d.accentInk, d.plate, d.outline] = p;
}

export interface Scene {
  id: string;
  name: string;
  palette: (typeof PALETTES)[number][0];
  set: Partial<NumberFxDoc> & Pick<NumberFxDoc, 'style'>;
}
/** 跑團常用的情境：換掉數字、樣式與顏色，字型、尺寸不動 */
export const SCENES: readonly Scene[] = [
  {
    id: 'san',
    name: 'SAN 減少',
    palette: '紅黑',
    set: { style: 'roll', from: '65', to: '58', caption: 'SAN', delta: true, tint: 'during' },
  },
  {
    id: 'hp',
    name: 'HP 受傷',
    palette: '紅黑',
    set: {
      style: 'progress',
      from: '12',
      to: '5',
      max: 12,
      caption: 'HP',
      delta: true,
      shake: true,
    },
  },
  {
    id: 'hearts',
    name: '生命剩三顆',
    palette: '粉紅',
    set: { style: 'pips', from: '5', to: '3', max: 5, icon: 'heart' },
  },
  {
    id: 'd20',
    name: '擲 D20',
    palette: '黃金',
    set: { style: 'dice', from: '1', to: '20', max: 20, change: 1.8, result: '大成功！' },
  },
  {
    id: 'd100',
    name: '擲百面骰',
    palette: '紫夜',
    set: {
      style: 'slot',
      from: '00',
      to: '96',
      caption: '1D100 ≦ 60',
      change: 2.4,
      result: '大失敗……',
    },
  },
  {
    id: 'bomb',
    name: '炸彈倒數',
    palette: '鮮血',
    set: {
      style: 'segment',
      mode: 'count',
      from: '00:10',
      to: '00:00',
      change: 0.25,
      tick: 1,
      result: 'BOOM',
    },
  },
  {
    id: 'start',
    name: '開場倒數',
    palette: '冰藍',
    set: { style: 'countdown', mode: 'count', from: '5', to: '0', change: 0.35, tick: 1 },
  },
  {
    id: 'round',
    name: '第幾回合',
    palette: '紅黑',
    set: { style: 'flip', from: '03', to: '04', caption: '回合' },
  },
  {
    id: 'day',
    name: '過了一天',
    palette: '米白',
    set: { style: 'calendar', from: '21', to: '22', caption: '12 月' },
  },
  {
    id: 'midnight',
    name: '午夜零時',
    palette: '紅黑',
    set: { style: 'flip', from: '23:59', to: '00:00', change: 1 },
  },
  {
    id: 'year',
    name: '回到過去',
    palette: '紫夜',
    set: { style: 'scramble', from: '2026', to: '1926', caption: '西元', change: 1.8 },
  },
  {
    id: 'love',
    name: '好感度',
    palette: '粉紅',
    set: { style: 'like', from: '45', to: '60', icon: 'heart', delta: true },
  },
  {
    id: 'reward',
    name: '獲得報酬',
    palette: '黃金',
    set: {
      style: 'count',
      from: '0',
      to: '12,480',
      caption: '獲得金幣',
      change: 2,
      ease: 'snap',
      delta: false,
    },
  },
  {
    id: 'sync',
    name: '同步率',
    palette: '冰藍',
    set: { style: 'ring', from: '18%', to: '72%', max: 100, caption: '同步率', change: 2 },
  },
  {
    id: 'lift',
    name: '電梯下樓',
    palette: '琥珀',
    set: { style: 'elevator', from: '3', to: 'B4', change: 4 },
  },
  {
    id: 'survivors',
    name: '剩下幾個人',
    palette: '鮮血',
    set: { style: 'slash', from: '8', to: '7', caption: '生還者', change: 1.4 },
  },
  {
    id: 'candles',
    name: '蠟燭熄滅',
    palette: '琥珀',
    set: { style: 'candle', from: '6', to: '5', max: 6, change: 1.6, tail: 2 },
  },
  {
    id: 'match',
    name: '比分',
    palette: '紅黑',
    set: { style: 'score', from: '2:1', to: '3:1', caption: '玩家／主持人' },
  },
  {
    id: 'infection',
    name: '侵蝕值上升',
    palette: '螢光綠',
    set: {
      style: 'gauge',
      mode: 'list',
      list: '20\n45\n60\n98',
      max: 100,
      caption: '侵蝕值',
      ease: 'back',
      delta: true,
    },
  },
  {
    id: 'victims',
    name: '第幾個被害者',
    palette: '鮮血',
    set: { style: 'tally', from: '3', to: '4', caption: '被害者' },
  },
];
/** 套上情境：沒寫的回到預設；字型、尺寸、大小不動 */
export function applyScene(d: NumberFxDoc, s: Scene): void {
  const { font, width, height, scale, outlined, outlineWidth, seed } = d;
  Object.assign(
    d,
    initialDoc(),
    { caption: '', delta: false },
    { font, width, height, scale, outlined, outlineWidth, seed },
    s.set,
  );
  if (s.set.max === undefined) d.max = roomFor([d.from, d.to]);
  applyPalette(d, s.palette);
}
/** 字型要先載入哪些字 */
export const charsOf = (d: NumberFxDoc): string =>
  `0123456789+−-%:.,B${d.caption}${d.result}${d.mode === 'list' ? d.list : `${d.from}${d.to}`}`;
/** 欄位下面的提醒 */
export function problems(d: NumberFxDoc): { from?: string; to?: string } {
  if (d.mode !== 'count') return {};
  const bad = (s: string) =>
    parseValue(s) ? undefined : '一格一格數要填數字或時間，例如 10 或 01:00。';
  const [from, to] = [bad(d.from), bad(d.to)];
  return { from, to };
}

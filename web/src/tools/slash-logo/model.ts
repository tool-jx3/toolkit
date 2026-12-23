import type { FontValue } from '@/core/fonts';
import type { CornerStyle } from '@/core/path/rings';
import { withPolish } from '@/core/polish';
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
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';

export const TOOL_ID = 'slash-logo';
export const TITLE_MAX = 30;
export const ARRANGES = ['flat', 'step', 'wave', 'grow', 'arch'] as const;
export type Arrange = (typeof ARRANGES)[number];
export const CUTS = [
  'sweep',
  'bottom',
  'top',
  'turns',
  'sides',
  'mixed',
  'line',
  'stripes',
  'first',
  'none',
] as const;
export type Cut = (typeof CUTS)[number];
/** 單獨一個字的切法 */
export const CHAR_CUTS = [
  'auto',
  'bottom',
  'top',
  'left',
  'right',
  'both',
  'whole',
  'none',
] as const;
export type CharCut = (typeof CHAR_CUTS)[number];
export const PAINTS = ['flow', 'each'] as const;
export type PaintKind = (typeof PAINTS)[number];
export const ICONS = ['none', 'play', 'emblem'] as const;
export type Icon = (typeof ICONS)[number];
export const DECORS = ['none', 'underline', 'sides', 'speed'] as const;
export type Decor = (typeof DECORS)[number];
export const MOTIONS = ['slide', 'slash', 'wipe'] as const;
export type Motion = (typeof MOTIONS)[number];
export const LINE_ALIGNS = ['left', 'center', 'right'] as const;
export type LineAlign = (typeof LINE_ALIGNS)[number];

export interface CharLook {
  /** 大小（%） */
  size: number;
  /** 移動（字高的 %） */
  dx: number;
  dy: number;
  cut: CharCut;
  /** 切多少（%）；cut 不是 auto 時才用 */
  amount: number;
  /** null＝跟著整體的顏色 */
  color: string | null;
  /** 筆畫往四邊拉長（字高的 %） */
  left: number;
  right: number;
  up: number;
  down: number;
}
export const PLAIN_CHAR: CharLook = {
  size: 100,
  dx: 0,
  dy: 0,
  cut: 'auto',
  amount: 40,
  color: null,
  left: 0,
  right: 0,
  up: 0,
  down: 0,
};

/** 樣子：範本會換掉的部分 */
export interface LogoLook {
  font: FontValue;
  skew: number;
  /** 字寬（%） */
  wide: number;
  /** 字距（字高的 %） */
  gap: number;
  /** 第一個字、假名的大小（%） */
  first: number;
  kana: number;
  arrange: Arrange;
  bounce: number;
  /** 曲線變直線 */
  facet: number;
  corner: CornerStyle;
  cornerSize: number;
  /** 頭尾拉長 */
  flair: number;
  cut: Cut;
  amount: number;
  angle: number;
  jitter: number;
  seam: number;
  paint: PaintKind;
  colors: string[];
  ink: string;
  edge: number;
  edgeColor: string;
  shadow: number;
  shadowColor: string;
  decor: Decor;
  /** 沒有底色時存成透明；預覽會鋪棋盤格 */
  background: string | null;
}
export interface LogoDoc extends LogoLook {
  title: string;
  /** 每個字的調整，順序同標題（包含換行）；null＝沒有調整 */
  chars: (CharLook | null)[];
  vertical: boolean;
  lineAlign: LineAlign;
  /** 第二行起往右退（字高的 %） */
  indent: number;
  lineGap: number;
  seed: number;
  subLeft: string;
  subRight: string;
  subFont: FontValue;
  subSize: number;
  /** 佔標題寬度的 % */
  subWidth: number;
  subGap: number;
  subAbove: boolean;
  subSlant: boolean;
  icon: Icon;
  emblem: EmblemId;
  motion: Motion;
  /** 登場幾秒（0.1 秒） */
  enter: number;
  /** 停多久（0.1 秒） */
  hold: number;
}
const google = (family: string, weight: number): FontValue => ({
  source: 'google',
  family,
  weight,
});
const BASE: LogoLook = {
  font: google('Noto Sans TC', 700),
  skew: 14,
  wide: 106,
  gap: 5,
  first: 126,
  kana: 90,
  arrange: 'flat',
  bounce: 40,
  facet: 0,
  corner: 'round',
  cornerSize: 26,
  flair: 26,
  cut: 'sweep',
  amount: 46,
  angle: 24,
  jitter: 45,
  seam: 0,
  paint: 'flow',
  colors: ['#f2566b', '#ff9d6c', '#ffd977', '#7fdca4', '#31b7d6'],
  ink: '#25262c',
  edge: 0,
  edgeColor: '#ffffff',
  shadow: 0,
  shadowColor: '#25262c',
  decor: 'none',
  background: null,
};
const look = (change: Partial<LogoLook>): LogoLook => ({ ...BASE, ...change });
export interface Preset {
  id: string;
  name: string;
  look: LogoLook;
}
export const PRESETS: readonly Preset[] = [
  { id: 'dawn', name: '破曉', look: BASE },
  {
    id: 'neon',
    name: '夜光',
    look: look({
      colors: ['#ff3d9a', '#a45bff', '#38c8ff'],
      ink: '#f7f7ff',
      background: '#15132b',
      cut: 'turns',
      seam: 14,
      facet: 30,
      corner: 'chamfer',
      cornerSize: 22,
    }),
  },
  {
    id: 'blood',
    name: '血月',
    look: look({
      font: google('Noto Serif TC', 900),
      skew: 8,
      wide: 100,
      colors: ['#5c0a18', '#c3142f', '#ff5a4a'],
      ink: '#f3ece6',
      background: '#120a0d',
      cut: 'line',
      amount: 42,
      angle: 9,
      seam: 10,
      cornerSize: 0,
      first: 140,
    }),
  },
  {
    id: 'mecha',
    name: '機甲',
    look: look({
      font: google('Noto Sans TC', 900),
      skew: 18,
      wide: 118,
      facet: 70,
      corner: 'chamfer',
      cornerSize: 34,
      cut: 'bottom',
      amount: 34,
      angle: 0,
      jitter: 0,
      seam: 22,
      colors: ['#ff7a18', '#ffb52e'],
      ink: '#1d2736',
      decor: 'sides',
      flair: 40,
    }),
  },
  {
    id: 'candy',
    name: '糖果',
    look: look({
      font: google('Huninn', 400),
      skew: 6,
      wide: 104,
      cornerSize: 50,
      cut: 'top',
      amount: 44,
      paint: 'each',
      colors: ['#ff7eb0', '#ffb84d', '#5ed0b4', '#6aa8ff', '#b68bff'],
      ink: '#5a3a63',
      edge: 34,
      edgeColor: '#ffffff',
      shadow: 16,
      shadowColor: '#f3b9d2',
      arrange: 'wave',
      bounce: 36,
      background: '#fff0f6',
      flair: 0,
    }),
  },
  {
    id: 'deep',
    name: '深海',
    look: look({
      font: google('Chiron Hei HK', 700),
      colors: ['#0b3a6b', '#0f8bb0', '#7ce7dc'],
      ink: '#0c1c33',
      cut: 'stripes',
      amount: 38,
      angle: 32,
      skew: 12,
      seam: 0,
    }),
  },
  {
    id: 'gold',
    name: '鎏金',
    look: look({
      font: google('Noto Serif TC', 700),
      skew: 0,
      wide: 98,
      gap: 12,
      cornerSize: 0,
      cut: 'sides',
      amount: 40,
      angle: 28,
      colors: ['#8a5a14', '#d9a63c', '#fff0b8', '#c98f2b'],
      ink: '#f8f1df',
      background: '#1c1712',
      decor: 'underline',
      first: 116,
      flair: 0,
    }),
  },
  {
    id: 'comic',
    name: '熱血',
    look: look({
      font: google('Noto Sans TC', 900),
      skew: 16,
      wide: 100,
      gap: 0,
      cut: 'mixed',
      amount: 48,
      colors: ['#ffd400', '#ff7a00', '#ff2d2d'],
      ink: '#1a1a1a',
      edge: 30,
      shadow: 34,
      shadowColor: '#1a1a1a',
      arrange: 'grow',
      bounce: 45,
      cornerSize: 0,
      facet: 25,
    }),
  },
  {
    id: 'mint',
    name: '薄荷汽水',
    look: look({
      font: google('Noto Sans TC', 500),
      colors: ['#2fc3a6', '#8be8c4', '#c9f27a'],
      ink: '#26505c',
      skew: 12,
      cornerSize: 40,
      cut: 'top',
      amount: 36,
      gap: 10,
    }),
  },
  {
    id: 'glitch',
    name: '錯位訊號',
    look: look({
      font: google('Noto Sans TC', 900),
      skew: 0,
      wide: 110,
      facet: 45,
      cornerSize: 0,
      cut: 'stripes',
      amount: 30,
      angle: 0,
      seam: 16,
      jitter: 80,
      colors: ['#00e5ff', '#ff2bd6'],
      ink: '#f4f4f4',
      background: '#0d0f14',
      decor: 'speed',
      first: 100,
      flair: 30,
    }),
  },
  {
    id: 'violet',
    name: '魔女',
    look: look({
      font: google('Cactus Classical Serif', 400),
      skew: 10,
      wide: 100,
      cut: 'turns',
      amount: 50,
      angle: 36,
      colors: ['#6a2bb8', '#c24bd0', '#ff9ac0'],
      ink: '#2b1838',
      cornerSize: 0,
      facet: 35,
      first: 150,
      arrange: 'arch',
      bounce: 30,
      flair: 10,
    }),
  },
  {
    id: 'ink',
    name: '墨與朱',
    look: look({
      font: google('Chiron Sung HK', 900),
      skew: 0,
      wide: 100,
      cut: 'first',
      colors: ['#c8321f', '#e2553a'],
      ink: '#1b1a19',
      cornerSize: 0,
      first: 150,
      flair: 0,
      gap: 8,
      background: '#f6f1e6',
    }),
  },
  {
    id: 'steel',
    name: '冷鋼',
    look: look({
      font: google('Chocolate Classical Sans', 400),
      skew: 20,
      wide: 124,
      facet: 55,
      corner: 'chamfer',
      cornerSize: 20,
      cut: 'line',
      amount: 50,
      angle: 6,
      seam: 8,
      colors: ['#5f7388', '#b9c9d6', '#7d92a6'],
      ink: '#22303d',
      decor: 'speed',
      flair: 50,
    }),
  },
  {
    id: 'aurora',
    name: '極光',
    look: look({
      colors: ['#4d6bff', '#22c7c7', '#7ff0a0', '#e6ff8a'],
      ink: '#eef4ff',
      background: '#0f1b2e',
      cut: 'sweep',
      amount: 60,
      angle: 30,
      jitter: 60,
      decor: 'underline',
    }),
  },
];
export const LOOK_KEYS = Object.keys(BASE) as (keyof LogoLook)[];
export const lookOf = (d: LogoLook): LogoLook =>
  Object.fromEntries(LOOK_KEYS.map((k) => [k, d[k]])) as unknown as LogoLook;
const sameLook = (a: LogoLook, b: LogoLook) =>
  LOOK_KEYS.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));
/** 現在的樣子是哪一個範本；改過就不是 */
export const presetOf = (d: LogoLook): string | undefined =>
  PRESETS.find((p) => sameLook(p.look, d))?.id;
export function applyPreset(d: LogoDoc, id: string): void {
  const p = PRESETS.find((v) => v.id === id);
  if (p) Object.assign(d, structuredClone(p.look));
}
/** 現成的漸層 */
export const PALETTES: readonly { name: string; colors: readonly string[] }[] = [
  { name: '破曉', colors: BASE.colors },
  { name: '夜光', colors: ['#ff3d9a', '#a45bff', '#38c8ff'] },
  { name: '血月', colors: ['#5c0a18', '#c3142f', '#ff5a4a'] },
  { name: '火焰', colors: ['#ffd400', '#ff7a00', '#ff2d2d'] },
  { name: '深海', colors: ['#0b3a6b', '#0f8bb0', '#7ce7dc'] },
  { name: '鎏金', colors: ['#8a5a14', '#d9a63c', '#fff0b8', '#c98f2b'] },
  { name: '薄荷', colors: ['#2fc3a6', '#8be8c4', '#c9f27a'] },
  { name: '糖果', colors: ['#ff7eb0', '#ffb84d', '#5ed0b4', '#6aa8ff', '#b68bff'] },
  { name: '魔女', colors: ['#6a2bb8', '#c24bd0', '#ff9ac0'] },
  { name: '極光', colors: ['#4d6bff', '#22c7c7', '#7ff0a0', '#e6ff8a'] },
  { name: '晚霞', colors: ['#3b3a8f', '#b2508e', '#ff9a76'] },
  { name: '霓虹', colors: ['#00e5ff', '#ff2bd6'] },
  { name: '冷鋼', colors: ['#5f7388', '#b9c9d6', '#7d92a6'] },
  { name: '森林', colors: ['#1f4d3a', '#5b8c4a', '#d7c96a'] },
];
export const MIN_COLORS = 1;
export const MAX_COLORS = 6;

export const initialDoc = (): LogoDoc => ({
  ...structuredClone(BASE),
  title: '幽霧鎮夜話！',
  chars: [],
  vertical: false,
  lineAlign: 'left',
  indent: 60,
  lineGap: 14,
  seed: 1,
  subLeft: 'TALES FROM',
  subRight: 'MISTY TOWN',
  subFont: google('Michroma', 400),
  subSize: 13,
  subWidth: 62,
  subGap: 16,
  subAbove: false,
  subSlant: false,
  icon: 'play',
  emblem: 'crescent',
  motion: 'slide',
  enter: 14,
  hold: 20,
});
const asFont = (raw: unknown, f: FontValue): FontValue => {
  const v = asRecord(raw);
  const family = asText(v.family, '', 120).trim();
  if (!family) return f;
  return {
    source: asOneOf(v.source, ['google', 'local', 'upload'] as const, f.source),
    family,
    weight: asInt(v.weight, f.weight, 100, 900),
  };
};
const asChar = (raw: unknown): CharLook | null => {
  if (!raw || typeof raw !== 'object') return null;
  const d = asRecord(raw);
  const f = PLAIN_CHAR;
  const c: CharLook = {
    size: asInt(d.size, f.size, 40, 220),
    dx: asInt(d.dx, 0, -300, 300),
    dy: asInt(d.dy, 0, -300, 300),
    cut: asOneOf(d.cut, CHAR_CUTS, f.cut),
    amount: asInt(d.amount, f.amount, 5, 95),
    color: d.color === null ? null : asHex(d.color, '') || null,
    left: asInt(d.left, 0, 0, 300),
    right: asInt(d.right, 0, 0, 300),
    up: asInt(d.up, 0, 0, 300),
    down: asInt(d.down, 0, 0, 300),
  };
  return isPlain(c) ? null : c;
};
export const isPlain = (c: CharLook): boolean =>
  (Object.keys(PLAIN_CHAR) as (keyof CharLook)[]).every(
    (k) => c[k] === PLAIN_CHAR[k] || (k === 'amount' && c.cut === 'auto'),
  );
/** 最多三行，每行不分長短，共 30 個字 */
export const cleanTitle = (v: string): string =>
  [...v.replace(/\r/g, '').split('\n').slice(0, 3).join('\n')].slice(0, TITLE_MAX).join('');
export function normalize(raw: unknown): LogoDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const title = cleanTitle(asText(d.title, f.title, TITLE_MAX * 2));
  const colors = asArray(d.colors)
    .map((c) => asHex(c, ''))
    .filter(Boolean)
    .slice(0, MAX_COLORS);
  return {
    title,
    chars: [...title].map((_, i) => asChar(asArray(d.chars)[i])),
    vertical: asBool(d.vertical, f.vertical),
    lineAlign: asOneOf(d.lineAlign, LINE_ALIGNS, f.lineAlign),
    indent: asInt(d.indent, f.indent, 0, 300),
    lineGap: asInt(d.lineGap, f.lineGap, -30, 100),
    seed: asInt(d.seed, f.seed, 1, 99999),
    font: asFont(d.font, f.font),
    skew: asInt(d.skew, f.skew, -30, 30),
    wide: asInt(d.wide, f.wide, 60, 170),
    gap: asInt(d.gap, f.gap, -20, 60),
    first: asInt(d.first, f.first, 60, 220),
    kana: asInt(d.kana, f.kana, 60, 120),
    arrange: asOneOf(d.arrange, ARRANGES, f.arrange),
    bounce: asInt(d.bounce, f.bounce, 0, 100),
    facet: asInt(d.facet, f.facet, 0, 100),
    corner: asOneOf(d.corner, ['round', 'chamfer'] as const, f.corner),
    cornerSize: asInt(d.cornerSize, f.cornerSize, 0, 60),
    flair: asInt(d.flair, f.flair, 0, 150),
    cut: asOneOf(d.cut, CUTS, f.cut),
    amount: asInt(d.amount, f.amount, 5, 95),
    angle: asInt(d.angle, f.angle, -60, 60),
    jitter: asInt(d.jitter, f.jitter, 0, 100),
    seam: asInt(d.seam, f.seam, 0, 60),
    paint: asOneOf(d.paint, PAINTS, f.paint),
    colors: colors.length ? colors : f.colors,
    ink: asHex(d.ink, f.ink),
    edge: asInt(d.edge, f.edge, 0, 100),
    edgeColor: asHex(d.edgeColor, f.edgeColor),
    shadow: asInt(d.shadow, f.shadow, 0, 100),
    shadowColor: asHex(d.shadowColor, f.shadowColor),
    decor: asOneOf(d.decor, DECORS, f.decor),
    background: d.background === null ? null : asHex(d.background, '') || f.background,
    subLeft: asText(d.subLeft, f.subLeft, 40),
    subRight: asText(d.subRight, f.subRight, 40),
    subFont: asFont(d.subFont, f.subFont),
    subSize: asInt(d.subSize, f.subSize, 6, 50),
    subWidth: asInt(d.subWidth, f.subWidth, 20, 120),
    subGap: asInt(d.subGap, f.subGap, 0, 80),
    subAbove: asBool(d.subAbove, f.subAbove),
    subSlant: asBool(d.subSlant, f.subSlant),
    icon: asOneOf(d.icon, ICONS, f.icon),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    motion: asOneOf(d.motion, MOTIONS, f.motion),
    enter: asInt(d.enter, f.enter, 5, 50),
    hold: asInt(d.hold, f.hold, 0, 60),
  };
}
/** 改標題：前後沒變的字保留各自的調整 */
export function retitle(d: LogoDoc, next: string): void {
  const [a, b] = [[...d.title], [...cleanTitle(next)]];
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail++;
  d.chars = b.map((_, i) => {
    if (i < head) return d.chars[i] ?? null;
    if (i >= b.length - tail) return d.chars[a.length - (b.length - i)] ?? null;
    /* 一個字換成另一個字：調整留著 */
    return a.length === b.length ? (d.chars[i] ?? null) : null;
  });
  d.title = b.join('');
}
/** 改一個字的調整；改回原樣就拿掉 */
export function editChar(d: LogoDoc, i: number, change: (c: CharLook) => void): void {
  const n = [...d.title].length;
  if (i < 0 || i >= n) return;
  while (d.chars.length < n) d.chars.push(null);
  const c = { ...PLAIN_CHAR, ...d.chars[i] };
  change(c);
  d.chars[i] = isPlain(c) ? null : c;
}
/** 換一種：顏色、切法、角度重新配；字、字型、副標不動 */
export function shuffle(d: LogoDoc, random: () => number): void {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
  const between = (a: number, b: number) => Math.round(a + random() * (b - a));
  d.seed = between(1, 99999);
  d.colors = [...pick(PALETTES).colors];
  d.cut = pick(CUTS.filter((c) => c !== 'none' && c !== 'first'));
  d.amount = between(32, 58);
  d.angle = between(4, 38);
  d.jitter = between(0, 80);
  d.skew = between(6, 20);
  d.seam = pick([0, 0, 0, 10, 18]);
  d.facet = pick([0, 0, 25, 50, 75]);
  d.corner = pick(['round', 'chamfer']);
  d.cornerSize = between(0, 40);
  d.first = between(100, 145);
}
export const tool = createDocTool(
  withPolish<LogoDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);

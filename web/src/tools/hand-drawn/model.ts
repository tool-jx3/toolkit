import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  BLOOM_SHAPES,
  type BloomShape,
  FILLERS,
  type FillerId,
  FLOWER_IDS,
  type FlowerId,
  isPiece,
  PIECE_IDS,
  STYLE_IDS,
  type StyleId,
} from '@/core/handdrawn';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { createRandom } from '@/core/vector/kit';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'hand-drawn';

export const MODES = { piece: '圖案', bloom: '花束', layout: '版面' } as const;
export type Mode = keyof typeof MODES;

export const LAYOUTS = {
  ticket: ['入場券', 760, 1700],
  record: ['唱片房規卡', 1400, 1080],
  player: ['播放列', 1600, 420],
  number: ['數字棋', 600, 600],
  stamp: ['郵票', 720, 920],
  badge: ['圓章標籤', 720, 720],
  frame: ['立繪框', 1000, 1400],
  mesh: ['網格底板', 1200, 1200],
  room: ['房間樣板', 1440, 1440],
} as const;
export type LayoutId = keyof typeof LAYOUTS;
export const LAYOUT_IDS = Object.keys(LAYOUTS) as LayoutId[];

export const WINDOWS = {
  arch: '拱形',
  lobed: '花窗',
  oval: '橢圓',
  octagon: '八角',
  star: '尖拱',
} as const;
export type WindowId = keyof typeof WINDOWS;
export const TOKENS = {
  petal: '花形',
  cloud: '雲朵',
  round: '圓形',
  gem: '寶石',
  drop: '水滴',
  twin: '兩個圓',
} as const;
export type TokenId = keyof typeof TOKENS;
export const PATTERNS = {
  marble: '大理石',
  dots: '圓點',
  stripes: '斜紋',
  mesh: '網格',
  plain: '素色',
} as const;
export type PatternId = keyof typeof PATTERNS;
export const ARTS = { piece: '圖案', bloom: '花束', image: '自己的圖' } as const;
export type ArtId = keyof typeof ARTS;

export const FONTS = {
  serif: ['明體', '"Playfair Display", "Noto Serif TC"', ['Playfair Display', 'Noto Serif TC']],
  roman: ['羅馬大寫', '"Cinzel", "Noto Serif TC"', ['Cinzel', 'Noto Serif TC']],
  kai: ['手寫楷體', '"LXGW WenKai TC"', ['LXGW WenKai TC']],
  round: ['圓體', '"Huninn"', ['Huninn']],
  antique: ['古風', '"Zen Antique", "Noto Serif TC"', ['Zen Antique', 'Noto Serif TC']],
} as const;
export type FontId = keyof typeof FONTS;

export interface Colors {
  hue1: string;
  hue2: string;
  hue3: string;
  accent: string;
  leaf: string;
  ink: string;
  paper: string;
  back: string;
}
const c = (
  hue1: string,
  hue2: string,
  hue3: string,
  accent: string,
  leaf: string,
  back: string,
): Colors => ({
  hue1,
  hue2,
  hue3,
  accent,
  leaf,
  ink: '#2b2d35',
  paper: '#ffffff',
  back,
});
/** 配色：名字與八個顏色 */
export const PALETTES: readonly (readonly [string, Colors])[] = [
  ['群青', c('#5b62d6', '#8f9be8', '#d9b8e6', '#d99a35', '#4f6d66', '#cfd3f0')],
  ['胭脂', c('#d3416a', '#f08aa0', '#f4c4b4', '#d99a35', '#5d7259', '#f6d3dc')],
  ['朱紅', c('#d8433a', '#ef8a5c', '#f3c98b', '#c99432', '#56663f', '#f5cfc6')],
  ['柑橘', c('#e58a2b', '#f0b64a', '#e8674f', '#b8742a', '#55584a', '#f6e2bf')],
  ['檸檬', c('#d9b92c', '#f0dc7c', '#a9bf52', '#b98a2c', '#5c6048', '#f3f0c3')],
  ['嫩葉', c('#6fa83c', '#aacb68', '#f0d56b', '#c8973a', '#46594a', '#d5e6bd')],
  ['孔雀綠', c('#1f9a92', '#76c9b8', '#f2b6a0', '#d29a3a', '#3f5557', '#c5e8e2')],
  ['天空', c('#3b93cf', '#8dc6ea', '#f4d58a', '#d99a35', '#4b7466', '#cde6f5')],
  ['紫藤', c('#9a5cc4', '#c39ae0', '#f0b8d8', '#cf9a3c', '#5a6f5e', '#e2d1f0')],
  ['櫻花', c('#ec94b0', '#f7c6d2', '#c9a2d8', '#dcae5c', '#7b9470', '#fbe6ec')],
  ['灰藍', c('#8199a8', '#b4c5cd', '#d8c7b4', '#b39a68', '#50585e', '#dfe6ea')],
  ['秋葉', c('#b5562f', '#d99a3c', '#7d7a3a', '#c98b2c', '#5a4a3c', '#ecdcc2')],
  ['黑白', c('#3a3d46', '#7b808c', '#b8bcc6', '#8c8f98', '#3a3d46', '#e4e5e9')],
  [
    '夜色',
    { ...c('#7f8cf0', '#e06a9c', '#f2d06a', '#e3b04a', '#6e7f8c', '#1d1d2b'), ink: '#1a1a24' },
  ],
];
export const PALETTE_NAMES = PALETTES.map(([name]) => name);

export const PACKS = {
  set: '這一類的圖案',
  all: '全部的圖案',
  colors: '十四種配色',
  styles: '七種筆觸',
  numbers: '數字 1～12',
} as const;
export type PackId = keyof typeof PACKS;

export interface DrawnDoc extends Colors {
  name: string;
  mode: Mode;
  piece: string;
  shape: BloomShape;
  flower1: FlowerId;
  flower2: FlowerId | 'none';
  flower3: FlowerId | 'none';
  filler: FillerId | 'none';
  amount: number;
  bloomSize: number;
  bow: boolean;
  layout: LayoutId;
  window: WindowId;
  token: TokenId;
  pattern: PatternId;
  art: ArtId;
  image: AssetImageRef | null;
  /** 深色的紙 */
  dark: boolean;
  title: string;
  script: string;
  body: string;
  small: string;
  number: string;
  font: FontId;
  style: StyleId;
  rough: number;
  grain: number;
  density: number;
  /** 底下墊一層紙色：疊在深色背景上顏色才不會變暗；墨線關掉就只剩線 */
  under: boolean;
  /** 白邊的粗細（像貼紙） */
  border: number;
  /** 輸出的長邊 */
  side: number;
  seed: number;
  pack: PackId;
}

export const TEXTS: Record<
  LayoutId,
  Pick<DrawnDoc, 'title' | 'script' | 'body' | 'small' | 'number'>
> = {
  ticket: {
    title: '月下音樂會',
    script: 'Night Concert',
    body: '入場券',
    small: '12.24　19:30　舊城劇院',
    number: '07',
  },
  record: {
    title: '房規',
    script: 'House Rule',
    body: '決定性成功：5 以下\n大失敗：96 以上\n孤注一擲：每人一次\n幸運可以花費',
    small: 'SIDE A',
    number: '33',
  },
  player: {
    title: '雨停之前',
    script: 'Now Playing',
    body: '1:24／3:45',
    small: '第一幕',
    number: '01',
  },
  number: { title: '', script: '', body: '', small: '', number: '1' },
  stamp: {
    title: '遠方的信',
    script: 'Letter',
    body: '夜間郵局',
    small: '不列入郵資',
    number: '50',
  },
  badge: { title: '調查中', script: 'Session', body: '今晚有團・請勿打擾', small: '', number: '' },
  frame: {
    title: '角色名字',
    script: 'Character',
    body: '',
    small: '一句台詞寫在這裡',
    number: '',
  },
  mesh: {
    title: '角色名字',
    script: 'My character',
    body: 'HP\nMP\nSAN',
    small: '職業　年齡　出身',
    number: '02',
  },
  room: {
    title: '花開的房間',
    script: 'Welcome',
    body: '戰鬥\n成長\n房規\n其他',
    small: '月下音樂會',
    number: '07',
  },
};

export const initialDoc = (): DrawnDoc => ({
  name: '',
  mode: 'piece',
  piece: 'anemone',
  shape: 'bouquet',
  flower1: 'anemone',
  flower2: 'rose',
  flower3: 'daisy',
  filler: 'olive',
  amount: 55,
  bloomSize: 100,
  bow: true,
  layout: 'ticket',
  window: 'arch',
  token: 'petal',
  pattern: 'marble',
  art: 'bloom',
  image: null,
  dark: true,
  ...TEXTS.ticket,
  font: 'serif',
  ...PALETTES[0]![1],
  style: 'watercolor',
  rough: 100,
  grain: 100,
  density: 80,
  under: true,
  border: 0,
  side: 1000,
  seed: 1,
  pack: 'set',
});

const keys = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as K[];
export function normalize(raw: unknown): DrawnDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const more = ['none', ...FLOWER_IDS] as const;
  return {
    name: asText(d.name, f.name, 30),
    mode: asOneOf(d.mode, keys(MODES), f.mode),
    piece: isPiece(d.piece) ? d.piece : f.piece,
    shape: asOneOf(d.shape, keys(BLOOM_SHAPES), f.shape),
    flower1: asOneOf(d.flower1, FLOWER_IDS, f.flower1),
    flower2: asOneOf(d.flower2, more, f.flower2),
    flower3: asOneOf(d.flower3, more, f.flower3),
    filler: asOneOf(d.filler, ['none', ...FILLERS] as const, f.filler),
    amount: asInt(d.amount, f.amount, 20, 100),
    bloomSize: asInt(d.bloomSize, f.bloomSize, 60, 150),
    bow: asBool(d.bow, f.bow),
    layout: asOneOf(d.layout, LAYOUT_IDS, f.layout),
    window: asOneOf(d.window, keys(WINDOWS), f.window),
    token: asOneOf(d.token, keys(TOKENS), f.token),
    pattern: asOneOf(d.pattern, keys(PATTERNS), f.pattern),
    art: asOneOf(d.art, keys(ARTS), f.art),
    image: asImageRef(d.image),
    dark: asBool(d.dark, f.dark),
    title: asText(d.title, f.title, 40),
    script: asText(d.script, f.script, 40),
    body: asText(d.body, f.body, 300),
    small: asText(d.small, f.small, 60),
    number: asText(d.number, f.number, 4),
    font: asOneOf(d.font, keys(FONTS), f.font),
    hue1: asHex(d.hue1, f.hue1),
    hue2: asHex(d.hue2, f.hue2),
    hue3: asHex(d.hue3, f.hue3),
    accent: asHex(d.accent, f.accent),
    leaf: asHex(d.leaf, f.leaf),
    ink: asHex(d.ink, f.ink),
    paper: asHex(d.paper, f.paper),
    back: asHex(d.back, f.back),
    style: asOneOf(d.style, STYLE_IDS, f.style),
    rough: asInt(d.rough, f.rough, 0, 250),
    grain: asInt(d.grain, f.grain, 0, 160),
    density: asInt(d.density, f.density, 20, 100),
    under: asBool(d.under, f.under),
    border: asInt(d.border, f.border, 0, 12),
    side: asInt(d.side, f.side, 200, 3000),
    seed: asInt(d.seed, 1, 1, 99999),
    pack: asOneOf(d.pack, keys(PACKS), f.pack),
  };
}
export const tool = createDocTool<DrawnDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: DrawnDoc) => [d.image?.id];

/* ---------- 動作 ---------- */

export const reseed = (d: DrawnDoc): void => {
  d.seed = (d.seed % 99999) + 1;
};
export const paletteOf = (d: DrawnDoc): string =>
  PALETTES.find(([, p]) => (keys(p) as (keyof Colors)[]).every((k) => p[k] === d[k]))?.[0] ??
  'custom';
export const applyPalette = (d: DrawnDoc, name: string): void => {
  const p = PALETTES.find(([n]) => n === name);
  if (p) Object.assign(d, p[1]);
};
/** 換版面：文字沒改過就換成新版面的範例 */
export function applyLayout(d: DrawnDoc, id: LayoutId): void {
  const old = TEXTS[d.layout];
  for (const k of keys(old)) if (d[k] === old[k]) d[k] = TEXTS[id][k];
  d.layout = id;
}
/** 這種排法有地方綁蝴蝶結 */
export const canTie = (shape: BloomShape): boolean => shape !== 'arch' && shape !== 'scatter';
export const flowersOf = (d: DrawnDoc): FlowerId[] =>
  [d.flower1, d.flower2, d.flower3].filter((f): f is FlowerId => f !== 'none');

/** 隨機配一個：換圖案或花、配色、種子；筆觸與文字不動 */
export function shuffle(d: DrawnDoc): void {
  reseed(d);
  const r = createRandom(`hand-drawn-${d.seed}`);
  Object.assign(d, r.pick(PALETTES)[1]);
  d.piece = r.pick(PIECE_IDS);
  d.shape = r.pick(keys(BLOOM_SHAPES));
  const pool = [...FLOWER_IDS];
  const take = () => pool.splice(r.int(0, pool.length - 1), 1)[0]!;
  d.flower1 = take();
  d.flower2 = take();
  d.flower3 = r.next() < 0.7 ? take() : 'none';
  d.filler = r.pick(['none', ...FILLERS] as const);
  d.amount = r.int(35, 85);
  d.window = r.pick(keys(WINDOWS));
  d.token = r.pick(keys(TOKENS));
  d.pattern = r.pick(keys(PATTERNS));
}

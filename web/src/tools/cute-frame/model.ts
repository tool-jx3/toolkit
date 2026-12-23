import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { createRandom } from '@/core/vector/kit';
import { type Colors, MOTIFS, type MotifId } from '@/core/vector/motifs';
import { asImageRef } from '@/ui/DocImage';
import { CORNER_IDS, type CornerId } from './corners';
import { LINE_IDS, type LineId } from './lines';

export const TOOL_ID = 'cute-frame';

export const SIZES = {
  story: ['9:16 限時動態', 1080, 1920],
  feed: ['4:5 貼文', 1080, 1350],
  photo: ['3:4 直式照片', 1200, 1600],
  square: ['1:1 頭像', 1080, 1080],
  wide: ['16:9 橫式', 1920, 1080],
  classic: ['4:3 橫式照片', 1440, 1080],
} as const;
export type SizeId = keyof typeof SIZES;
export const SIZE_IDS = Object.keys(SIZES) as SizeId[];
export const MIN_SIDE = 200;
export const MAX_SIDE = 4096;

export const MIDS = { none: '沒有', one: '一個', three: '大小三個', swash: '兩側捲線' } as const;
export type MidId = keyof typeof MIDS;
export const MID_SIDES = { all: '四邊', tb: '上下', lr: '左右', top: '只有上面' } as const;
export type MidSides = keyof typeof MID_SIDES;
export const MATS = {
  none: '沒有',
  plain: '單色',
  gingham: '格紋',
  dots: '點點',
  stripes: '條紋',
  hearts: '小愛心',
} as const;
export type MatId = keyof typeof MATS;
export const MAT_EDGES = { straight: '平的', scallop: '荷葉邊', lace: '蕾絲' } as const;
export type MatEdge = keyof typeof MAT_EDGES;
export const CAPTIONS = {
  none: '沒有',
  plain: '只有字',
  line: '字和橫線',
  banner: '緞帶',
} as const;
export type CaptionId = keyof typeof CAPTIONS;
export const FONTS = {
  round: ['圓體', 'Huninn'],
  hand: ['手寫楷體', 'LXGW WenKai TC'],
  serif: ['明體', 'Noto Serif TC'],
  script: ['英文花體', 'Great Vibes'],
} as const;
export type FontId = keyof typeof FONTS;
const keys = <K extends string>(o: Record<K, unknown>): K[] => Object.keys(o) as K[];

/** 範本會換掉的部分（尺寸、文字、照片不動） */
export interface FrameLook extends Colors {
  line: LineId;
  lineMotif: MotifId;
  corner: CornerId;
  cornerMotif: MotifId;
  mid: MidId;
  midMotif: MotifId;
  midSides: MidSides;
  scatter: boolean;
  scatterMotif: MotifId;
  /** 0～100 */
  scatterAmount: number;
  mat: MatId;
  matEdge: MatEdge;
  /** 邊離圖片邊緣多遠（短邊是 1080 時的 px） */
  margin: number;
  radius: number;
}
export interface FrameDoc extends FrameLook {
  name: string;
  size: SizeId | 'custom';
  width: number;
  height: number;
  /** 底紙的寬度 */
  matWidth: number;
  /** 裝飾的大小、線的粗細（%） */
  scale: number;
  weight: number;
  /** 外面描一圈邊，照片很花時也看得清楚 */
  edge: number;
  edgeColor: string;
  caption: CaptionId;
  text: string;
  font: FontId;
  textSize: number;
  photo: AssetImageRef | null;
  photoX: number;
  photoY: number;
  photoZoom: number;
  /** 照片後面的底色 */
  back: string;
  seed: number;
}

export const PALETTES: readonly (readonly [name: string, colors: Colors])[] = [
  ['草莓牛奶', { main: '#f29bb7', sub: '#fff3f6', accent: '#e56f97', leaf: '#a9cfa4' }],
  ['櫻花', { main: '#f4b3c8', sub: '#ffe3ec', accent: '#f0c75e', leaf: '#b5d3a0' }],
  ['香檳玫瑰', { main: '#d9a79c', sub: '#fdf4ec', accent: '#d8b061', leaf: '#a8b48c' }],
  ['薰衣草', { main: '#b7a2e0', sub: '#f5f0ff', accent: '#8f79cf', leaf: '#a5c8b1' }],
  ['天空汽水', { main: '#8fc1ec', sub: '#f0f9ff', accent: '#f7a9c0', leaf: '#9fd3c0' }],
  ['薄荷', { main: '#8fd0bd', sub: '#f0fcf7', accent: '#f3b5c2', leaf: '#79b894' }],
  ['蜂蜜檸檬', { main: '#f3cd6b', sub: '#fffbe9', accent: '#ee9f5a', leaf: '#a9c77c' }],
  ['純白', { main: '#ffffff', sub: '#ffffff', accent: '#f6e3b0', leaf: '#e4efe0' }],
  ['古典金', { main: '#c9a050', sub: '#fbf3dc', accent: '#a9323f', leaf: '#8f9a63' }],
  ['地雷系', { main: '#f07fae', sub: '#fbe7f1', accent: '#2b2430', leaf: '#5d5566' }],
  ['黑玫瑰', { main: '#a3203a', sub: '#efe4e1', accent: '#26202a', leaf: '#3f4a3c' }],
  ['黑蕾絲', { main: '#2b2530', sub: '#4a4252', accent: '#b9a3c9', leaf: '#5d6a5b' }],
  ['巧克力莓果', { main: '#8c5a4a', sub: '#fbeee6', accent: '#dd5a78', leaf: '#8ea86f' }],
  ['星夜', { main: '#8ea6e8', sub: '#eef1ff', accent: '#f7d97a', leaf: '#8fc3c9' }],
  ['聖誕', { main: '#cf3f4a', sub: '#ffffff', accent: '#e3b94c', leaf: '#3f8a5c' }],
];
export const paletteOf = (d: Colors): string =>
  PALETTES.find(
    ([, c]) => c.main === d.main && c.sub === d.sub && c.accent === d.accent && c.leaf === d.leaf,
  )?.[0] ?? 'custom';
export function applyPalette(d: Colors, name: string): void {
  const p = PALETTES.find(([n]) => n === name);
  if (p) Object.assign(d, p[1]);
}

const base: Omit<FrameLook, keyof Colors> = {
  line: 'thin',
  lineMotif: 'heart',
  corner: 'none',
  cornerMotif: 'heart',
  mid: 'none',
  midMotif: 'heart',
  midSides: 'all',
  scatter: false,
  scatterMotif: 'sparkle',
  scatterAmount: 40,
  mat: 'none',
  matEdge: 'straight',
  margin: 56,
  radius: 36,
};
type Preset = readonly [id: string, name: string, palette: string, look: Partial<typeof base>];
const RAW_PRESETS: readonly Preset[] = [
  [
    'ribbon',
    '緞帶信箋',
    '草莓牛奶',
    { line: 'dots', corner: 'ribbon', mid: 'one', cornerMotif: 'heartLine' },
  ],
  ['hearts', '愛心密語', '草莓牛奶', { line: 'motifDots', lineMotif: 'heart', corner: 'cluster' }],
  [
    'lace',
    '蕾絲手帕',
    '純白',
    {
      line: 'lace',
      corner: 'none',
      mid: 'one',
      midMotif: 'bow',
      midSides: 'top',
      margin: 40,
      radius: 60,
    },
  ],
  [
    'sakura',
    '櫻花飄落',
    '櫻花',
    {
      line: 'thin',
      corner: 'sprig',
      cornerMotif: 'sakura',
      scatter: true,
      scatterMotif: 'sakura',
      scatterAmount: 35,
    },
  ],
  [
    'rose',
    '玫瑰庭園',
    '香檳玫瑰',
    {
      line: 'double',
      corner: 'sprig',
      cornerMotif: 'rose',
      mid: 'swash',
      midMotif: 'rose',
      midSides: 'tb',
    },
  ],
  [
    'angel',
    '天使羽翼',
    '純白',
    {
      line: 'sparkle',
      corner: 'single',
      cornerMotif: 'wing',
      scatter: true,
      scatterMotif: 'sparkle',
      scatterAmount: 45,
    },
  ],
  [
    'jewel',
    '寶石盒',
    '薰衣草',
    { line: 'beads', corner: 'cluster', cornerMotif: 'gem', mid: 'three', midMotif: 'gem' },
  ],
  [
    'pearl',
    '珍珠項鍊',
    '香檳玫瑰',
    { line: 'pearls', corner: 'drape', cornerMotif: 'bow', margin: 44, radius: 70 },
  ],
  [
    'simple',
    '簡單愛心',
    '草莓牛奶',
    { line: 'thin', corner: 'none', mid: 'one', midMotif: 'heart', midSides: 'tb', margin: 48 },
  ],
  [
    'bows',
    '蝴蝶結排排站',
    '天空汽水',
    { line: 'motif', lineMotif: 'bow', corner: 'none', margin: 60 },
  ],
  [
    'gingham',
    '野餐格紋',
    '蜂蜜檸檬',
    {
      line: 'dash',
      corner: 'single',
      cornerMotif: 'daisy',
      mat: 'gingham',
      matEdge: 'scallop',
      margin: 34,
      radius: 30,
    },
  ],
  [
    'strawberry',
    '草莓蛋糕',
    '草莓牛奶',
    {
      line: 'scallop',
      corner: 'cluster',
      cornerMotif: 'strawberry',
      mid: 'one',
      midMotif: 'strawberry',
      midSides: 'tb',
      margin: 40,
    },
  ],
  [
    'antique',
    '古董卷草',
    '古典金',
    {
      line: 'double',
      corner: 'scroll',
      cornerMotif: 'rose',
      mid: 'swash',
      midMotif: 'crown',
      midSides: 'top',
    },
  ],
  [
    'doily',
    '蕾絲墊',
    '薰衣草',
    {
      line: 'thin',
      corner: 'fan',
      cornerMotif: 'bow',
      mid: 'one',
      midMotif: 'heart',
      midSides: 'tb',
      margin: 40,
    },
  ],
  [
    'jirai',
    '地雷系',
    '地雷系',
    {
      line: 'chain',
      corner: 'cluster',
      cornerMotif: 'bow',
      mid: 'one',
      midMotif: 'cross',
      midSides: 'all',
    },
  ],
  [
    'gothic',
    '黑玫瑰',
    '黑玫瑰',
    {
      line: 'vine',
      lineMotif: 'rose',
      corner: 'single',
      cornerMotif: 'rose',
      mid: 'one',
      midMotif: 'cross',
      midSides: 'tb',
      margin: 64,
    },
  ],
  [
    'blackLace',
    '黑色蕾絲',
    '黑蕾絲',
    {
      line: 'none',
      corner: 'single',
      cornerMotif: 'gem',
      mat: 'plain',
      matEdge: 'lace',
      margin: 40,
      radius: 40,
    },
  ],
  [
    'night',
    '星夜',
    '星夜',
    {
      line: 'sparkle',
      corner: 'trail',
      cornerMotif: 'star',
      mid: 'one',
      midMotif: 'moon',
      midSides: 'top',
      scatter: true,
      scatterMotif: 'star',
      scatterAmount: 25,
    },
  ],
  [
    'cats',
    '貓咪午睡',
    '蜂蜜檸檬',
    { line: 'motifDots', lineMotif: 'paw', corner: 'cluster', cornerMotif: 'cat' },
  ],
  [
    'bunny',
    '兔子雲朵',
    '天空汽水',
    {
      line: 'wave',
      corner: 'single',
      cornerMotif: 'bunny',
      mid: 'three',
      midMotif: 'cloud',
      midSides: 'tb',
    },
  ],
  [
    'butterfly',
    '蝶之花園',
    '薰衣草',
    { line: 'vine', lineMotif: 'daisy', corner: 'cluster', cornerMotif: 'butterfly', margin: 66 },
  ],
  [
    'candy',
    '糖果店',
    '薄荷',
    {
      line: 'rope',
      corner: 'cluster',
      cornerMotif: 'candy',
      mid: 'one',
      midMotif: 'candy',
      midSides: 'tb',
    },
  ],
  [
    'stripes',
    '條紋星星',
    '薄荷',
    {
      line: 'none',
      corner: 'single',
      cornerMotif: 'star',
      mat: 'stripes',
      matEdge: 'scallop',
      margin: 46,
      radius: 60,
    },
  ],
  [
    'polka',
    '點點手帕',
    '天空汽水',
    {
      line: 'none',
      corner: 'single',
      cornerMotif: 'bow',
      mat: 'dots',
      matEdge: 'lace',
      margin: 46,
      radius: 60,
    },
  ],
  [
    'princess',
    '公主信箋',
    '草莓牛奶',
    {
      line: 'twist',
      corner: 'bracket',
      cornerMotif: 'gem',
      mid: 'swash',
      midMotif: 'crown',
      midSides: 'top',
      margin: 58,
    },
  ],
  [
    'snow',
    '聖誕夜',
    '聖誕',
    {
      line: 'loops',
      corner: 'sprig',
      cornerMotif: 'bow',
      scatter: true,
      scatterMotif: 'snow',
      scatterAmount: 35,
    },
  ],
];
export const PRESETS: readonly { id: string; name: string; look: FrameLook }[] = RAW_PRESETS.map(
  ([id, name, palette, look]) => ({
    id,
    name,
    look: { ...base, ...PALETTES.find(([n]) => n === palette)![1], ...look },
  }),
);
export const applyPreset = (d: FrameDoc, id: string): void => {
  const p = PRESETS.find((v) => v.id === id);
  if (p) Object.assign(d, p.look);
};
/** 現在的樣子是哪個範本（改過就沒有） */
export const presetOf = (d: FrameLook): string =>
  PRESETS.find((p) => keys(p.look).every((k) => p.look[k] === d[k]))?.id ?? '';

export const initialDoc = (): FrameDoc => ({
  name: '可愛相框',
  size: 'story',
  width: 1080,
  height: 1920,
  ...PRESETS[0]!.look,
  matWidth: 66,
  scale: 100,
  weight: 100,
  edge: 0,
  edgeColor: '#ffffff',
  caption: 'none',
  text: '今天也要可愛',
  font: 'round',
  textSize: 56,
  photo: null,
  photoX: 0,
  photoY: 0,
  photoZoom: 100,
  back: '#fff7f9',
  seed: 1,
});

export function normalize(raw: unknown): FrameDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const motif = (v: unknown, or: MotifId) => asOneOf(v, MOTIFS, or);
  return {
    name: asText(d.name, f.name, 30),
    size: asOneOf(d.size, [...SIZE_IDS, 'custom'] as const, f.size),
    width: asInt(d.width, f.width, MIN_SIDE, MAX_SIDE),
    height: asInt(d.height, f.height, MIN_SIDE, MAX_SIDE),
    main: asHex(d.main, f.main),
    sub: asHex(d.sub, f.sub),
    accent: asHex(d.accent, f.accent),
    leaf: asHex(d.leaf, f.leaf),
    line: asOneOf(d.line, LINE_IDS, f.line),
    lineMotif: motif(d.lineMotif, f.lineMotif),
    corner: asOneOf(d.corner, CORNER_IDS, f.corner),
    cornerMotif: motif(d.cornerMotif, f.cornerMotif),
    mid: asOneOf(d.mid, keys(MIDS), f.mid),
    midMotif: motif(d.midMotif, f.midMotif),
    midSides: asOneOf(d.midSides, keys(MID_SIDES), f.midSides),
    scatter: asBool(d.scatter, f.scatter),
    scatterMotif: motif(d.scatterMotif, f.scatterMotif),
    scatterAmount: asInt(d.scatterAmount, f.scatterAmount, 0, 100),
    mat: asOneOf(d.mat, keys(MATS), f.mat),
    matEdge: asOneOf(d.matEdge, keys(MAT_EDGES), f.matEdge),
    margin: asInt(d.margin, f.margin, 10, 160),
    radius: asInt(d.radius, f.radius, 0, 300),
    matWidth: asInt(d.matWidth, f.matWidth, 20, 200),
    scale: asInt(d.scale, f.scale, 40, 180),
    weight: asInt(d.weight, f.weight, 50, 250),
    edge: asInt(d.edge, f.edge, 0, 14),
    edgeColor: asHex(d.edgeColor, f.edgeColor),
    caption: asOneOf(d.caption, keys(CAPTIONS), f.caption),
    text: asText(d.text, f.text, 40),
    font: asOneOf(d.font, keys(FONTS), f.font),
    textSize: asInt(d.textSize, f.textSize, 24, 140),
    photo: asImageRef(d.photo),
    photoX: asInt(d.photoX, 0, -100, 100),
    photoY: asInt(d.photoY, 0, -100, 100),
    photoZoom: asInt(d.photoZoom, 100, 20, 400),
    back: asHex(d.back, f.back),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<FrameDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: FrameDoc) => [d.photo?.id];

/** 換一個亂數（散落的位置） */
export const reseed = (d: FrameDoc): void => {
  d.seed = (d.seed % 99999) + 1;
};
/** 隨機配一個（尺寸、文字、照片不動） */
export function shuffle(d: FrameDoc): void {
  reseed(d);
  const r = createRandom(`cute-frame-${d.seed}`);
  Object.assign(d, r.pick(PALETTES)[1]);
  /* 圖案最多兩種，才像一套 */
  const [a, b] = [r.pick(MOTIFS), r.pick(MOTIFS)];
  d.corner = r.pick(CORNER_IDS.slice(1));
  d.line = r.pick(
    d.corner === 'fan' ? (['thin', 'dots', 'dash', 'double'] as const) : LINE_IDS.slice(1),
  );
  d.lineMotif = b;
  d.cornerMotif = a;
  d.mid = r.pick(keys(MIDS));
  d.midMotif = b;
  d.midSides = r.pick(keys(MID_SIDES));
  d.scatter = r.next() < 0.3;
  d.scatterMotif = a;
  d.scatterAmount = r.int(20, 50);
  d.mat = r.next() < 0.3 ? r.pick(keys(MATS).slice(1)) : 'none';
  d.matEdge = r.pick(keys(MAT_EDGES));
  d.margin = d.mat === 'none' ? r.int(44, 70) : 34;
  d.radius = r.int(0, 80);
}

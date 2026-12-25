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
import { ALL_PIECES, asPieceId, type PieceId } from './arts';

export const TOOL_ID = 'witch-barrier';
export const THEMES = [
  'sweets',
  'theater',
  'garden',
  'clock',
  'library',
  'carnival',
  'ocean',
  'hospital',
  'school',
  'space',
] as const;
export type Theme = (typeof THEMES)[number];
export const LAYOUTS = ['tunnel', 'stage', 'float'] as const;
export type Layout = (typeof LAYOUTS)[number];
export const SIZES = ['1920x1080', '1280x720', '960x540', '1080x1920', '1200x1200'] as const;
export type SizeId = (typeof SIZES)[number];
/** 底、三個主要的顏色、線條與陰影 */
export type Palette = [string, string, string, string, string];
export const PALETTES: Record<Theme, Palette> = {
  sweets: ['#ffe3ea', '#f0668f', '#7fd0c8', '#f7c948', '#5a2440'],
  theater: ['#2a1226', '#c2203f', '#e8b64a', '#5b3f8f', '#12060f'],
  garden: ['#dfe9c4', '#d8446c', '#4e8f55', '#f0a93c', '#26331f'],
  clock: ['#e4d5b4', '#8a4b2a', '#3f6f7d', '#d9a13b', '#2c1f18'],
  library: ['#efe6d2', '#3a4f86', '#b5423a', '#c99a4a', '#1f1d2b'],
  carnival: ['#19204a', '#ef4d5c', '#35b6c9', '#ffd04f', '#0c0d24'],
  ocean: ['#123a56', '#f0718a', '#2fa7a5', '#f2cf73', '#06182a'],
  hospital: ['#e4eee9', '#c8324a', '#6fa9a4', '#e6c06a', '#24343a'],
  school: ['#f3e3c0', '#d9553f', '#3f7f6b', '#efb63a', '#2d2a33'],
  space: ['#1b1440', '#e56bb0', '#5b8def', '#ffd76b', '#0a0720'],
};
/** 花紋紙、塗鴉的種類 */
export const PAPERS = [
  'check',
  'stripe',
  'dot',
  'diamond',
  'zigzag',
  'heart',
  'plain',
  'grid',
  'plaid',
  'star',
  'wave',
  'scale',
  'letters',
  'eyes',
] as const;
export type Paper = (typeof PAPERS)[number];
export const DOODLE_IDS = [
  'swirl',
  'zigzag',
  'star',
  'heart',
  'loops',
  'crown',
  'flower',
  'house',
  'moon',
  'ghost',
  'infinity',
  'arrow',
] as const;
export type DoodleId = (typeof DOODLE_IDS)[number];
/** 背景：一整張；前景：只有四周、中間透明，疊在角色前面 */
export const LAYERS = ['back', 'front'] as const;
export type LayerId = (typeof LAYERS)[number];
/** 一張剪紙（或館藏圖）：位置是畫面寬高的 %（中心點），大小是短邊的 % */
export interface Piece {
  id: PieceId;
  x: number;
  y: number;
  size: number;
  /** 角度 */
  turn: number;
  flip: boolean;
  /** 從上面吊下來的線 */
  hang: boolean;
  /** 三種配色輪流 */
  tone: number;
  /** 深色的紙邊 */
  dark: boolean;
}
/** 花紋紙的外形：扇貝圈、星芒圈、歪歪的圈、碎紙、長條 */
export const SHAPES = ['scallop', 'burst', 'jag', 'scrap', 'panel'] as const;
export type Shape = (typeof SHAPES)[number];
/** 花紋紙可以用的顏色有幾種（`scenery` 的 `sheetTones`） */
export const TONES = 8;
/** 一張花紋紙：size 是寬，短邊的 % */
export interface Sheet {
  shape: Shape;
  /** 外形用到的亂數，照順序；不夠的用中間值 */
  rough: number[];
  x: number;
  y: number;
  size: number;
  turn: number;
  paper: Paper;
  /** 底色與花紋的顏色 */
  a: number;
  b: number;
  /** 花紋的大小（1080 高時的像素） */
  grain: number;
  /** 高是寬的幾倍 */
  ratio: number;
  /** 房間牆上的圓窗：只有淡淡的底色。1＝底色，2＝底色混花紋的顏色 */
  pale: number;
}
/** 一筆蠟筆塗鴉 */
export interface Doodle {
  id: DoodleId;
  rough: number[];
  x: number;
  y: number;
  size: number;
  turn: number;
  /** 白、主色、配色、點綴、深色 */
  color: number;
  /** 粗細（1080 高時的像素） */
  thick: number;
}
/** 一條魔女文字的紙條：size 是高，短邊的 %；long 是長，畫面寬的 % */
export interface Strip {
  x: number;
  y: number;
  size: number;
  long: number;
  turn: number;
  dark: boolean;
  /** 從第幾個字開始 */
  from: number;
  /** 中間留空的地方斷開（前景） */
  gap: boolean;
}
/** 可以在畫面上點選、移動的四種東西，與它們在 `LayerDoc` 的欄位 */
export interface Items {
  pieces: Piece;
  scribbles: Doodle;
  strips: Strip;
  sheets: Sheet;
}
export const KINDS = ['pieces', 'scribbles', 'strips', 'sheets'] as const;
export type Kind = (typeof KINDS)[number];
export const ITEM_MAX: Record<Kind, number> = {
  pieces: 150,
  scribbles: 80,
  strips: 12,
  sheets: 40,
};
/** 可以整類關掉的東西 */
export const PARTS = [...KINDS, 'window', 'floor', 'gloom', 'grain'] as const;
export type Part = (typeof PARTS)[number];
/** 每一層各自的內容 */
export interface LayerDoc {
  /** theme＝用主題的剪紙；pick＝只用自己挑的 */
  source: 'theme' | 'pick';
  /** 用主題的時候也混進館藏的老照片與物品 */
  mix: boolean;
  props: PieceId[];
  doodles: DoodleId[];
  /** 東西有多少、多大（%） */
  amount: number;
  size: number;
  /** 塗鴉有多少（%） */
  scribble: number;
  /** 中間空多大（%） */
  clear: number;
  /** 魔女文字；空的就不寫 */
  runes: string;
  seed: number;
  /** 整類關掉的 */
  hide: Part[];
  /** 自動排的時候不要的剪紙：拿掉之後其他的位置不變 */
  skip: PieceId[];
  /** 自己擺的（後面的在上面）；null＝自動排 */
  pieces: Piece[] | null;
  scribbles: Doodle[] | null;
  strips: Strip[] | null;
  sheets: Sheet[] | null;
}
export interface BarrierDoc {
  theme: Theme;
  colors: Palette;
  canvas: SizeId;
  /** 正在編輯哪一層；both＝兩層一起看 */
  layer: LayerId;
  both: boolean;
  /** 背景的紙 */
  layout: Layout;
  papers: Paper[];
  /** 邊緣變暗（%） */
  gloom: number;
  /** 抖動的幅度（%，0＝不動）、一秒換幾格、一輪幾秒 */
  boil: number;
  rate: number;
  seconds: number;
  back: LayerDoc;
  front: LayerDoc;
}
const initialLayer = (more: Partial<LayerDoc> = {}): LayerDoc => ({
  source: 'theme',
  mix: false,
  props: [],
  doodles: [...DOODLE_IDS],
  amount: 100,
  size: 100,
  scribble: 70,
  clear: 40,
  runes: 'WELCOME TO THE SWEET DREAM',
  seed: 1,
  hide: [],
  skip: [],
  pieces: null,
  scribbles: null,
  strips: null,
  sheets: null,
  ...more,
});
export const initialDoc = (): BarrierDoc => ({
  theme: 'sweets',
  colors: [...PALETTES.sweets],
  canvas: '1920x1080',
  layer: 'back',
  both: false,
  layout: 'tunnel',
  papers: [...PAPERS],
  gloom: 45,
  boil: 60,
  rate: 5,
  seconds: 2,
  back: initialLayer(),
  /* 疊在背景上不要太擠：少一點、大一點，不貼紙條 */
  front: initialLayer({ amount: 50, size: 140, scribble: 25, runes: '' }),
});
/** 現在看到的是哪些 */
export type View = LayerId | 'both';
export const viewOf = (d: Pick<BarrierDoc, 'layer' | 'both'>): View => (d.both ? 'both' : d.layer);
/** 清單裡認得的、不重複的，照固定的順序 */
const known = <V extends string>(raw: unknown, all: readonly V[], fallback: readonly V[]): V[] => {
  if (!Array.isArray(raw)) return [...fallback];
  const got = new Set<unknown>(raw);
  return all.filter((v) => got.has(v));
};
const r2 = (v: number): number => Math.round(v * 100) / 100;
/** 位置、大小與角度：夾在範圍裡、只留兩位小數 */
function fixPlace(p: Record<string, unknown>, size: number, min: number, max: number) {
  const turn = asNumber(p.turn, 0, -36000, 36000) % 360;
  return {
    x: r2(asNumber(p.x, 50, -30, 130)),
    y: r2(asNumber(p.y, 50, -30, 130)),
    size: r2(asNumber(p.size, size, min, max)),
    turn: r2(turn > 180 ? turn - 360 : turn <= -180 ? turn + 360 : turn),
  };
}
const asRough = (v: unknown): number[] =>
  asArray(v)
    .slice(0, 60)
    .map((n) => Math.round(asNumber(n, 0, 0, 100) * 1000) / 1000);
/** 每一種東西大小的範圍（%） */
export const SIZE_RANGE: Record<Kind, readonly [number, number]> = {
  pieces: [2, 150],
  scribbles: [2, 100],
  strips: [2, 40],
  sheets: [4, 400],
};
/** 整理成可以存的；認不得的回傳 null */
export const FIX: { [K in Kind]: (raw: unknown) => Items[K] | null } = {
  pieces: (raw) => {
    const p = asRecord(raw);
    const id = asPieceId(p.id);
    if (!id) return null;
    return {
      id,
      ...fixPlace(p, 16, ...SIZE_RANGE.pieces),
      flip: asBool(p.flip, false),
      hang: asBool(p.hang, false),
      tone: asInt(p.tone, 0, 0, 2),
      dark: asBool(p.dark, false),
    };
  },
  scribbles: (raw) => {
    const p = asRecord(raw);
    const id = DOODLE_IDS.find((v) => v === p.id);
    if (!id) return null;
    return {
      id,
      rough: asRough(p.rough),
      ...fixPlace(p, 10, ...SIZE_RANGE.scribbles),
      color: asInt(p.color, 0, 0, 4),
      thick: r2(asNumber(p.thick, 4, 1, 20)),
    };
  },
  strips: (raw) => {
    if (typeof raw !== 'object' || raw === null) return null;
    const p = asRecord(raw);
    return {
      ...fixPlace(p, 5.4, ...SIZE_RANGE.strips),
      long: r2(asNumber(p.long, 124, 5, 200)),
      dark: asBool(p.dark, false),
      from: asInt(p.from, 0, 0, 80),
      gap: asBool(p.gap, false),
    };
  },
  sheets: (raw) => {
    const p = asRecord(raw);
    const shape = SHAPES.find((v) => v === p.shape);
    if (!shape) return null;
    return {
      shape,
      rough: asRough(p.rough),
      ...fixPlace(p, 50, ...SIZE_RANGE.sheets),
      paper: asOneOf(p.paper, PAPERS, 'plain'),
      a: asInt(p.a, 0, 0, TONES - 1),
      b: asInt(p.b, 1, 0, TONES - 1),
      grain: r2(asNumber(p.grain, 28, 8, 120)),
      ratio: Math.round(asNumber(p.ratio, 1, 0.1, 20) * 1000) / 1000,
      pale: asInt(p.pale, 0, 0, 2),
    };
  },
};
/** 一整串整理過；null＝自動排 */
export const fixList = <K extends Kind>(kind: K, raw: unknown): Items[K][] | null =>
  Array.isArray(raw)
    ? raw
        .map(FIX[kind])
        .filter((p) => p !== null)
        .slice(0, ITEM_MAX[kind])
    : null;
function normalizeLayer(raw: unknown, f: LayerDoc): LayerDoc {
  const d = asRecord(raw);
  return {
    source: asOneOf(d.source, ['theme', 'pick'] as const, f.source),
    mix: asBool(d.mix, f.mix),
    props: known(d.props, ALL_PIECES, f.props),
    doodles: known(d.doodles, DOODLE_IDS, f.doodles),
    amount: asInt(d.amount, f.amount, 20, 200),
    size: asInt(d.size, f.size, 50, 200),
    scribble: asInt(d.scribble, f.scribble, 0, 200),
    clear: asInt(d.clear, f.clear, 0, 80),
    runes: asText(d.runes, f.runes, 80),
    seed: asInt(d.seed, 1, 1, 99999),
    hide: known(d.hide, PARTS, f.hide),
    skip: known(d.skip, ALL_PIECES, f.skip),
    pieces: fixList('pieces', d.pieces),
    scribbles: fixList('scribbles', d.scribbles),
    strips: fixList('strips', d.strips),
    sheets: fixList('sheets', d.sheets),
  };
}
export function normalize(raw: unknown): BarrierDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const theme = asOneOf(d.theme, THEMES, f.theme);
  const colors = asArray(d.colors);
  const papers = known(d.papers, PAPERS, f.papers);
  /* 2026-12-23 以前只有一層：layer 是 scene（整張背景）或 frame（前景框），內容直接放在最外面 */
  const old = d.back === undefined && d.front === undefined;
  const wasFrame = old && d.layer === 'frame';
  return {
    theme,
    colors: PALETTES[theme].map((c, i) => asHex(colors[i], c)) as Palette,
    canvas: asOneOf(d.canvas, SIZES, f.canvas),
    layer: wasFrame ? 'front' : asOneOf(d.layer, LAYERS, f.layer),
    both: asBool(d.both, f.both),
    layout: asOneOf(d.layout, LAYOUTS, f.layout),
    /* 一種都不要可以；全部認不得就用原本的 */
    papers: papers.length || (Array.isArray(d.papers) && !d.papers.length) ? papers : f.papers,
    gloom: asInt(d.gloom, f.gloom, 0, 100),
    boil: asInt(d.boil, f.boil, 0, 100),
    rate: asInt(d.rate, f.rate, 2, 12),
    seconds: asInt(d.seconds, f.seconds, 1, 6),
    back: normalizeLayer(old ? d : d.back, f.back),
    front: normalizeLayer(wasFrame ? d : d.front, f.front),
  };
}
export const tool = createDocTool(
  withPolish<BarrierDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);

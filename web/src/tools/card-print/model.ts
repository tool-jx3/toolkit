/**
 * 卡牌與小冊子列印的資料：卡片尺寸與紙張的預設集、兩個分頁的設定、存檔的整理。
 * 長度一律 mm（PDF 輸出時才換成 pt）。規格：docs/refactor/specs/card-print.md。
 */
import type { AssetImageRef } from '@/core/assets';

export const TOOL_ID = 'card-print';
/** 專案檔與自動儲存的資料版本 */
export const DATA_VERSION = 1;

export const MM_PER_IN = 25.4;
const inch = (v: number): number => Math.round(v * MM_PER_IN * 1000) / 1000;

/* ---------- 卡片尺寸（規格 3.1；數值照 rpg-cards，另加本站的兩種） ---------- */

export interface CardSizePreset {
  id: string;
  /** 成品寬、高（mm） */
  w: number;
  h: number;
  /** 原作的寫法是英寸 */
  inch?: boolean;
}

export const CARD_SIZES: readonly CardSizePreset[] = [
  { id: 'poker-mm', w: 63, h: 88 },
  { id: 'poker-in', w: inch(2.5), h: inch(3.5), inch: true },
  { id: 'bridge-mm', w: 57, h: 89 },
  { id: 'bridge-in', w: inch(2.25), h: inch(3.5), inch: true },
  { id: 'euro', w: 59, h: 92 },
  { id: 'jp-small', w: 59, h: 86 },
  { id: 'id-card', w: 54, h: 86 },
  { id: 'small', w: inch(3), h: inch(2), inch: true },
  { id: 'large', w: inch(3.5), h: inch(5), inch: true },
  { id: 'jumbo', w: inch(3.5), h: inch(5.5), inch: true },
  { id: 'mini-mm', w: 44, h: 68 },
  { id: 'mini-in', w: inch(1.75), h: inch(2.5), inch: true },
  { id: 'tarot-mm', w: 70, h: 120 },
  { id: 'tarot-in', w: inch(2.75), h: inch(4.75), inch: true },
  { id: 'tarot-l-mm', w: 89, h: 146 },
  { id: 'tarot-l-in', w: inch(3.5), h: inch(5.75), inch: true },
  { id: 'business-mm', w: 85, h: 55 },
  { id: 'business-in', w: inch(3.5), h: inch(2), inch: true },
  { id: 'domino', w: inch(1.75), h: inch(3.5), inch: true },
  { id: 'index-s', w: inch(3), h: inch(4.5), inch: true },
  { id: 'index-m', w: inch(3), h: inch(5), inch: true },
  { id: 'index-l', w: inch(3), h: inch(5.5), inch: true },
  { id: 'index-xl', w: inch(4.75), h: inch(7), inch: true },
  { id: 'square-s', w: inch(3), h: inch(3), inch: true },
  { id: 'square-m', w: inch(3.5), h: inch(3.5), inch: true },
  { id: 'square-l', w: inch(4.75), h: inch(4.75), inch: true },
  { id: 'postcard', w: inch(7.5), h: inch(5), inch: true },
];

export const CUSTOM = 'custom';

/** 卡片的寬高範圍（mm） */
export const CARD_MIN = 10;
export const CARD_MAX = 400;

/* ---------- 紙張 ---------- */

export interface PaperPreset {
  id: string;
  /** 直式的寬、高（mm） */
  w: number;
  h: number;
}

export const PAPERS: readonly PaperPreset[] = [
  { id: 'A4', w: 210, h: 297 },
  { id: 'A3', w: 297, h: 420 },
  { id: 'A5', w: 148, h: 210 },
  { id: 'B4', w: 257, h: 364 },
  { id: 'B5', w: 182, h: 257 },
  { id: 'Letter', w: inch(8.5), h: inch(11) },
  { id: 'Legal', w: inch(8.5), h: inch(14) },
];

/** 紙張的寬高範圍（mm） */
export const PAPER_MIN = 50;
export const PAPER_MAX = 1200;

export type Orientation = 'portrait' | 'landscape';

export interface PaperSetting {
  /** PAPERS 的 id、'custom'（小冊子另有 'match'＝原稿兩頁並排） */
  preset: string;
  /** 自訂的寬、高（mm；直式的寫法，方向另外算） */
  w: number;
  h: number;
  orientation: Orientation;
}

/** 紙張的實際寬高（mm，已套用方向）；找不到預設時用自訂的值 */
export function paperSize(p: PaperSetting): { w: number; h: number } {
  const preset = PAPERS.find((x) => x.id === p.preset);
  const base = preset ? { w: preset.w, h: preset.h } : { w: p.w, h: p.h };
  const short = Math.min(base.w, base.h);
  const long = Math.max(base.w, base.h);
  return p.orientation === 'landscape' ? { w: long, h: short } : { w: short, h: long };
}

/* ---------- 卡牌 ---------- */

export interface CardItem {
  id: string;
  /** 名稱（預設是檔名，不含副檔名） */
  name: string;
  front: AssetImageRef;
  /** 這張自己的背面（null＝用共用的背面） */
  back: AssetImageRef | null;
  /** 印幾張 */
  count: number;
}

export type Fit = 'cover' | 'contain' | 'stretch';
export type BleedFill = 'extend' | 'included';
export type CardTurn = 'auto' | 'upright' | 'sideways';
export type Duplex = 'long' | 'short' | 'front';
export type CutLines = 'none' | 'edge' | 'full';

export interface CardsSettings {
  /** CARD_SIZES 的 id 或 'custom' */
  sizePreset: string;
  /** 成品寬、高（mm；預設集的值也寫在這裡） */
  w: number;
  h: number;
  paper: PaperSetting;
  /** 四邊的留白（mm；印表機印不到的範圍） */
  margin: number;
  /** 卡片之間的間距（mm） */
  gap: number;
  /** 出血（每邊，mm） */
  bleed: number;
  bleedFill: BleedFill;
  fit: Fit;
  /** 圖片和卡片的方向（直、橫）不同時轉 90 度 */
  autoRotate: boolean;
  /** 卡片在紙上的方向 */
  turn: CardTurn;
  /** 每頁張數：自動（放得下的最多）或自訂 */
  autoGrid: boolean;
  cols: number;
  rows: number;
  cutLines: CutLines;
  cornerMarks: boolean;
  /** 背面也畫裁切標記 */
  backMarks: boolean;
  duplex: Duplex;
  /** 雙面的偏移校正：從正面對著光看，背面往右、往下偏了幾 mm */
  offsetX: number;
  offsetY: number;
}

export interface CardsDoc {
  cards: CardItem[];
  /** 共用的背面 */
  back: AssetImageRef | null;
  settings: CardsSettings;
}

export const COUNT_MAX = 99;
export const CARDS_MAX = 500;
/** 合計張數的上限 */
export const TOTAL_MAX = 2000;
export const MARGIN_MAX = 50;
export const GAP_MAX = 30;
export const BLEED_MAX = 10;
export const OFFSET_MAX = 20;
export const GRID_MAX = 50;

/* ---------- 小冊子 ---------- */

export type Binding = 'saddle' | 'sections';
export type BlankPlace = 'end' | 'before-back';
export type BookletFlip = 'short' | 'long';
export type PageScale = 'fit' | 'actual';

export interface BookletSource {
  /** PDF 存在這個瀏覽器的 id（內容的雜湊） */
  id: string;
  name: string;
  bytes: number;
  pages: number;
}

export interface BookletSettings {
  binding: Binding;
  /** 分台時每台幾張紙 */
  sheetsPerSection: number;
  /** 紙張（'match'＝原稿兩頁並排；方向固定橫式） */
  paper: PaperSetting;
  /** 中縫留白（兩頁之間，mm） */
  gutter: number;
  /** 爬移補償：最內側那張往中縫移幾 mm */
  creep: number;
  blanks: BlankPlace;
  scale: PageScale;
  flip: BookletFlip;
  offsetX: number;
  offsetY: number;
}

export interface BookletDoc {
  source: BookletSource | null;
  settings: BookletSettings;
}

export const SHEETS_MAX = 20;
export const GUTTER_MAX = 30;
export const CREEP_MAX = 20;

export interface PrintDoc {
  cards: CardsDoc;
  booklet: BookletDoc;
}

/* ---------- 預設值 ---------- */

export const initialCardsSettings = (): CardsSettings => ({
  sizePreset: 'poker-mm',
  w: 63,
  h: 88,
  paper: { preset: 'A4', w: 210, h: 297, orientation: 'portrait' },
  margin: 5,
  gap: 0,
  bleed: 0,
  bleedFill: 'extend',
  fit: 'cover',
  autoRotate: true,
  turn: 'auto',
  autoGrid: true,
  cols: 3,
  rows: 3,
  cutLines: 'edge',
  cornerMarks: false,
  backMarks: false,
  duplex: 'long',
  offsetX: 0,
  offsetY: 0,
});

export const initialBookletSettings = (): BookletSettings => ({
  binding: 'saddle',
  sheetsPerSection: 4,
  paper: { preset: 'A4', w: 210, h: 297, orientation: 'landscape' },
  gutter: 0,
  creep: 0,
  blanks: 'end',
  scale: 'fit',
  flip: 'short',
  offsetX: 0,
  offsetY: 0,
});

export const initialDoc = (): PrintDoc => ({
  cards: { cards: [], back: null, settings: initialCardsSettings() },
  booklet: { source: null, settings: initialBookletSettings() },
});

/* ---------- 存檔的整理（缺欄位、被改壞時回到預設或夾回範圍） ---------- */

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

function num(v: unknown, fallback: number, min: number, max: number, digits = 2): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  const k = 10 ** digits;
  return clamp(Math.round(v * k) / k, min, max);
}

function int(v: unknown, fallback: number, min: number, max: number): number {
  return num(v, fallback, min, max, 0);
}

function pick<T extends string>(v: unknown, list: readonly T[], fallback: T): T {
  return list.includes(v as T) ? (v as T) : fallback;
}

const str = (v: unknown, max = 200): string => (typeof v === 'string' ? v.slice(0, max) : '');

export function normalizeImage(v: unknown): AssetImageRef | null {
  if (!isObj(v) || typeof v.id !== 'string' || !v.id) return null;
  const width = int(v.width, 0, 0, 100000);
  const height = int(v.height, 0, 0, 100000);
  if (width < 1 || height < 1) return null;
  return { id: v.id.slice(0, 80), name: str(v.name), width, height };
}

function normalizePaper(
  v: unknown,
  fallback: PaperSetting,
  extra: readonly string[],
): PaperSetting {
  const p = isObj(v) ? v : {};
  const ids = [...PAPERS.map((x) => x.id), CUSTOM, ...extra];
  return {
    preset: pick(p.preset, ids, fallback.preset),
    w: num(p.w, fallback.w, PAPER_MIN, PAPER_MAX, 1),
    h: num(p.h, fallback.h, PAPER_MIN, PAPER_MAX, 1),
    orientation: pick(p.orientation, ['portrait', 'landscape'] as const, fallback.orientation),
  };
}

export function normalizeCardsSettings(v: unknown): CardsSettings {
  const d = initialCardsSettings();
  const s = isObj(v) ? v : {};
  const sizePreset = pick(s.sizePreset, [...CARD_SIZES.map((x) => x.id), CUSTOM], d.sizePreset);
  const preset = CARD_SIZES.find((x) => x.id === sizePreset);
  return {
    sizePreset,
    w: preset ? preset.w : num(s.w, d.w, CARD_MIN, CARD_MAX, 1),
    h: preset ? preset.h : num(s.h, d.h, CARD_MIN, CARD_MAX, 1),
    paper: normalizePaper(s.paper, d.paper, []),
    margin: num(s.margin, d.margin, 0, MARGIN_MAX, 1),
    gap: num(s.gap, d.gap, 0, GAP_MAX, 1),
    bleed: num(s.bleed, d.bleed, 0, BLEED_MAX, 1),
    bleedFill: pick(s.bleedFill, ['extend', 'included'] as const, d.bleedFill),
    fit: pick(s.fit, ['cover', 'contain', 'stretch'] as const, d.fit),
    autoRotate: typeof s.autoRotate === 'boolean' ? s.autoRotate : d.autoRotate,
    turn: pick(s.turn, ['auto', 'upright', 'sideways'] as const, d.turn),
    autoGrid: typeof s.autoGrid === 'boolean' ? s.autoGrid : d.autoGrid,
    cols: int(s.cols, d.cols, 1, GRID_MAX),
    rows: int(s.rows, d.rows, 1, GRID_MAX),
    cutLines: pick(s.cutLines, ['none', 'edge', 'full'] as const, d.cutLines),
    cornerMarks: typeof s.cornerMarks === 'boolean' ? s.cornerMarks : d.cornerMarks,
    backMarks: typeof s.backMarks === 'boolean' ? s.backMarks : d.backMarks,
    duplex: pick(s.duplex, ['long', 'short', 'front'] as const, d.duplex),
    offsetX: num(s.offsetX, 0, -OFFSET_MAX, OFFSET_MAX, 1),
    offsetY: num(s.offsetY, 0, -OFFSET_MAX, OFFSET_MAX, 1),
  };
}

export function normalizeBookletSettings(v: unknown): BookletSettings {
  const d = initialBookletSettings();
  const s = isObj(v) ? v : {};
  const paper = normalizePaper(s.paper, d.paper, ['match']);
  return {
    binding: pick(s.binding, ['saddle', 'sections'] as const, d.binding),
    sheetsPerSection: int(s.sheetsPerSection, d.sheetsPerSection, 1, SHEETS_MAX),
    /* 小冊子的紙一律橫放（兩頁並排） */
    paper: { ...paper, orientation: 'landscape' },
    gutter: num(s.gutter, d.gutter, 0, GUTTER_MAX, 1),
    creep: num(s.creep, d.creep, 0, CREEP_MAX, 1),
    blanks: pick(s.blanks, ['end', 'before-back'] as const, d.blanks),
    scale: pick(s.scale, ['fit', 'actual'] as const, d.scale),
    flip: pick(s.flip, ['short', 'long'] as const, d.flip),
    offsetX: num(s.offsetX, 0, -OFFSET_MAX, OFFSET_MAX, 1),
    offsetY: num(s.offsetY, 0, -OFFSET_MAX, OFFSET_MAX, 1),
  };
}

export function normalizeCard(v: unknown, used: Set<string>): CardItem | null {
  if (!isObj(v)) return null;
  const front = normalizeImage(v.front);
  if (!front) return null;
  let id = typeof v.id === 'string' && v.id ? v.id.slice(0, 40) : newId();
  while (used.has(id)) id = newId();
  used.add(id);
  return {
    id,
    name: str(v.name, 120),
    front,
    back: normalizeImage(v.back),
    count: int(v.count, 1, 1, COUNT_MAX),
  };
}

export function normalizeDoc(v: unknown): PrintDoc {
  const d = isObj(v) ? v : {};
  const c = isObj(d.cards) ? d.cards : {};
  const b = isObj(d.booklet) ? d.booklet : {};
  const used = new Set<string>();
  const cards = (Array.isArray(c.cards) ? c.cards : [])
    .map((x) => normalizeCard(x, used))
    .filter((x): x is CardItem => !!x)
    .slice(0, CARDS_MAX);
  const src = isObj(b.source) ? b.source : null;
  const source: BookletSource | null =
    src && typeof src.id === 'string' && src.id
      ? {
          id: src.id.slice(0, 80),
          name: str(src.name),
          bytes: int(src.bytes, 0, 0, Number.MAX_SAFE_INTEGER),
          pages: int(src.pages, 1, 1, 100000),
        }
      : null;
  return {
    cards: {
      cards,
      back: normalizeImage(c.back),
      settings: normalizeCardsSettings(c.settings),
    },
    booklet: { source, settings: normalizeBookletSettings(b.settings) },
  };
}

let seq = 0;
/** 卡片的 id（同一次開頁不重複） */
export function newId(): string {
  seq = (seq + 1) % 1e6;
  return `c${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** 合計張數 */
export const totalCards = (cards: readonly CardItem[]): number =>
  cards.reduce((n, c) => n + c.count, 0);

/** 檔名（不含副檔名）當卡片名稱 */
export function nameFromFile(name: string): string {
  const base = name.split('/').pop() ?? name;
  return base.replace(/\.[^.]+$/, '').slice(0, 120);
}

/** 卡片的圖：正面、這張的背面（沒有時共用的背面） */
export function backOf(card: CardItem, shared: AssetImageRef | null): AssetImageRef | null {
  return card.back ?? shared;
}

/** 文件用到的所有圖片 id */
export function docImageIds(d: PrintDoc): string[] {
  const ids: string[] = [];
  for (const c of d.cards.cards) {
    ids.push(c.front.id);
    if (c.back) ids.push(c.back.id);
  }
  if (d.cards.back) ids.push(d.cards.back.id);
  return ids;
}

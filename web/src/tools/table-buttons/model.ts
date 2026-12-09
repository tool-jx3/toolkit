/**
 * 隨機表按鈕產生器的資料（規格 docs/refactor/specs/table-buttons.md 第 3 節）：隨機表、按鈕圖的樣式、盤面上的面板、匯出設定。
 *
 * 存檔、專案檔讀回來的東西都是任何人都能改的輸入，所以一律經過 normalizeDoc 整理：字數與筆數有上限、
 * 數值夾在範圍內、顏色只收 #rrggbb、id 不重複、面板只留指到存在的表的。
 */
import type { FontValue } from '@/core/fonts';
import { DEFAULT_GRADIENT, type Gradient } from '@/core/gradient';
import { ICON_IDS, type IconId } from './icons';
import { normalizeLineBreaks, oneLine as toOneLine } from './lines';

export const TOOL_ID = 'table-buttons';
/** 專案檔與自動存檔的資料版本 */
export const DATA_VERSION = 1;

export const TABLE_MAX = 50;
/** 一張表的列數上限（＝可能的骰值上限） */
export const ROW_MAX = 1000;
export const PANEL_MAX = 100;

/** 字數上限（碼位） */
export const LIMITS = {
  name: 60,
  dice: 12,
  range: 20,
  text: 2000,
  label: 60,
  sub: 60,
} as const;

export interface RollRow {
  id: string;
  /** 骰值：一個數字或範圍（「1-3」「4〜6」） */
  range: string;
  /** 結果（可以換行；指令裡寫成 \n） */
  text: string;
}

export type IconPos = 'left' | 'top';
export type BgKind = 'solid' | 'gradient' | 'none';
export type BorderStyle = 'solid' | 'double' | 'dashed';
export type ImageFit = 'cover' | 'contain';

export interface ImageRef {
  /** 資產庫（core/assets）的 id */
  id: string;
  name: string;
  width: number;
  height: number;
}

/**
 * 按鈕圖的樣式。長度（字級、邊框、圓角、留白、圖示）的單位是「CCFOLIA 的 px」：1 格＝24 px；
 * 匯出的畫質是每格 48 px 時，畫出來是這個值的 2 倍（3.6）。
 */
export interface ButtonStyle {
  /** 寬、高（格） */
  w: number;
  h: number;
  font: FontValue;
  fontSize: number;
  textColor: string;
  /** 文字外框的粗細（0＝不加） */
  outline: number;
  outlineColor: string;
  /** 副標的字級（主文字的百分比） */
  subScale: number;
  bg: BgKind;
  bgColor: string;
  gradient: Gradient;
  border: number;
  borderColor: string;
  borderStyle: BorderStyle;
  radius: number;
  padding: number;
  iconPos: IconPos;
  iconSize: number;
  /** 圖示的顏色跟著文字色 */
  iconFollow: boolean;
  iconColor: string;
  image: ImageRef | null;
  imageFit: ImageFit;
  /** 底圖的不透明度（0～1） */
  imageOpacity: number;
}

export interface RollTable {
  id: string;
  name: string;
  dice: string;
  rows: RollRow[];
  /** 按鈕上的字（空白時用表名） */
  label: string;
  /** 副標（空白時不畫） */
  sub: string;
  /** 副標後面接骰子算式 */
  showDice: boolean;
  icon: IconId;
  style: ButtonStyle;
}

/** 盤面上的一個面板：左上角（格；原點在盤面中央，同 CCFOLIA）；大小跟著表的按鈕大小 */
export interface Panel {
  id: string;
  tableId: string;
  x: number;
  y: number;
}

export interface BoardSettings {
  /** 盤面大小（格；只是預覽的參考） */
  width: number;
  height: number;
  /** 吸附格線：拖曳與方向鍵以 grid 格為單位 */
  snap: boolean;
  grid: number;
  /** 自動排列的欄數與間隔（格） */
  columns: number;
  gap: number;
}

/** 每格幾 px（匯出的畫質） */
export const QUALITY_CHOICES = [24, 48, 72] as const;
export type Quality = (typeof QUALITY_CHOICES)[number];

export interface OutputSettings {
  quality: Quality;
  /** 面板鎖定（CCFOLIA 上不能拖動） */
  locked: boolean;
  /** 面板的備註寫表名 */
  memo: boolean;
}

export interface Doc {
  tables: RollTable[];
  panels: Panel[];
  board: BoardSettings;
  output: OutputSettings;
}

/* ---------- 範圍 ---------- */

export const RANGES = {
  w: [1, 40],
  h: [1, 20],
  fontSize: [6, 120],
  outline: [0, 12],
  subScale: [30, 100],
  border: [0, 24],
  radius: [0, 120],
  padding: [0, 60],
  iconSize: [8, 120],
  boardW: [1, 200],
  boardH: [1, 200],
  grid: [1, 20],
  columns: [1, 20],
  gap: [0, 20],
  /** 面板的座標（格） */
  pos: [-1000, 1000],
} as const;

/* ---------- id ---------- */

const ID_CHARS = 'abcdefghijkmnpqrstuvwxyz23456789';

function randomInt(n: number): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] % n;
}

export function randomId(length = 6): string {
  let s = '';
  for (let i = 0; i < length; i++) s += ID_CHARS[randomInt(ID_CHARS.length)];
  return s;
}

/** 不和 used 重複的新 id（加進 used） */
export function uniqueId(used: Set<string>, length = 6): string {
  for (;;) {
    const id = randomId(length);
    if (!used.has(id)) {
      used.add(id);
      return id;
    }
  }
}

/* ---------- 預設值 ---------- */

export const DEFAULT_TEXT_FONT: FontValue = {
  source: 'google',
  family: 'Noto Sans TC',
  weight: 700,
};

export function defaultStyle(): ButtonStyle {
  return {
    w: 12,
    h: 4,
    font: { ...DEFAULT_TEXT_FONT },
    fontSize: 22,
    textColor: '#2b2f36',
    outline: 0,
    outlineColor: '#ffffff',
    subScale: 50,
    bg: 'solid',
    bgColor: '#ffffff',
    gradient: structuredClone(DEFAULT_GRADIENT),
    border: 2,
    borderColor: '#9aa4b2',
    borderStyle: 'solid',
    radius: 10,
    padding: 8,
    iconPos: 'left',
    iconSize: 30,
    iconFollow: true,
    iconColor: '#2b2f36',
    image: null,
    imageFit: 'cover',
    imageOpacity: 1,
  };
}

/** 新的表：1D6、六列 */
export function newTable(id: string, name = '', style: ButtonStyle = defaultStyle()): RollTable {
  const used = new Set<string>();
  return {
    id,
    name,
    dice: '1D6',
    rows: Array.from({ length: 6 }, (_, i) => ({
      id: uniqueId(used),
      range: String(i + 1),
      text: '',
    })),
    label: '',
    sub: '',
    showDice: true,
    icon: 'dice-5',
    style: structuredClone(style),
  };
}

export function initialDoc(): Doc {
  return {
    tables: [],
    panels: [],
    board: { width: 40, height: 30, snap: true, grid: 1, columns: 2, gap: 1 },
    output: { quality: 48, locked: false, memo: true },
  };
}

/* ---------- 整理（讀回存檔、專案檔） ---------- */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function str(v: unknown, max: number, oneLine = false): string {
  let s = typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
  s = oneLine ? toOneLine(s) : normalizeLineBreaks(s);
  const chars = Array.from(s);
  return chars.length > max ? chars.slice(0, max).join('') : s;
}

function num(v: unknown, [lo, hi]: readonly [number, number], fallback: number, int = true) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  const r = int ? Math.round(n) : n;
  return Math.min(hi, Math.max(lo, r));
}

const COLOR_RE = /^#[0-9a-f]{6}$/;
function color(v: unknown, fallback: string): string {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return COLOR_RE.test(s) ? s : fallback;
}

function oneOf<T extends string>(v: unknown, list: readonly T[], fallback: T): T {
  return list.includes(v as T) ? (v as T) : fallback;
}

function normalizeFont(v: unknown, fallback: FontValue): FontValue {
  if (!isObj(v)) return { ...fallback };
  const source = oneOf(v.source, ['google', 'local', 'upload'] as const, fallback.source);
  const family = str(v.family, 100, true).trim();
  const weight = num(v.weight, [100, 900], fallback.weight);
  return family ? { source, family, weight } : { ...fallback, weight };
}

function normalizeGradient(v: unknown): Gradient {
  const g = structuredClone(DEFAULT_GRADIENT);
  if (!isObj(v)) return g;
  const kind = oneOf(v.kind, ['linear', 'radial'] as const, 'linear');
  const angle = num(v.angle, [-360, 360], 90, false);
  const stops = Array.isArray(v.stops)
    ? v.stops
        .filter(isObj)
        .slice(0, 8)
        .map((s) => ({
          offset: num(s.offset, [0, 1], 0, false),
          color: /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(String(s.color ?? '').toLowerCase())
            ? String(s.color).toLowerCase()
            : '#000000',
        }))
    : [];
  return { kind, angle, stops: stops.length >= 2 ? stops : g.stops };
}

function normalizeImage(v: unknown): ImageRef | null {
  if (!isObj(v)) return null;
  const id = str(v.id, 80, true).trim();
  if (!/^[0-9a-zA-Z_-]+$/.test(id)) return null;
  return {
    id,
    name: str(v.name, 120, true),
    width: num(v.width, [1, 100000], 1),
    height: num(v.height, [1, 100000], 1),
  };
}

export function normalizeStyle(v: unknown): ButtonStyle {
  const d = defaultStyle();
  if (!isObj(v)) return d;
  return {
    w: num(v.w, RANGES.w, d.w),
    h: num(v.h, RANGES.h, d.h),
    font: normalizeFont(v.font, d.font),
    fontSize: num(v.fontSize, RANGES.fontSize, d.fontSize),
    textColor: color(v.textColor, d.textColor),
    outline: num(v.outline, RANGES.outline, d.outline),
    outlineColor: color(v.outlineColor, d.outlineColor),
    subScale: num(v.subScale, RANGES.subScale, d.subScale),
    bg: oneOf(v.bg, ['solid', 'gradient', 'none'] as const, d.bg),
    bgColor: color(v.bgColor, d.bgColor),
    gradient: normalizeGradient(v.gradient),
    border: num(v.border, RANGES.border, d.border),
    borderColor: color(v.borderColor, d.borderColor),
    borderStyle: oneOf(v.borderStyle, ['solid', 'double', 'dashed'] as const, d.borderStyle),
    radius: num(v.radius, RANGES.radius, d.radius),
    padding: num(v.padding, RANGES.padding, d.padding),
    iconPos: oneOf(v.iconPos, ['left', 'top'] as const, d.iconPos),
    iconSize: num(v.iconSize, RANGES.iconSize, d.iconSize),
    iconFollow: v.iconFollow !== false,
    iconColor: color(v.iconColor, d.iconColor),
    image: normalizeImage(v.image),
    imageFit: oneOf(v.imageFit, ['cover', 'contain'] as const, d.imageFit),
    imageOpacity: num(v.imageOpacity, [0, 1], d.imageOpacity, false),
  };
}

function normalizeTable(v: Obj, used: Set<string>): RollTable {
  const idRaw = str(v.id, 20, true);
  const id = /^[0-9a-z]+$/.test(idRaw) && !used.has(idRaw) ? idRaw : uniqueId(used);
  used.add(id);
  const rowIds = new Set<string>();
  const rows = (Array.isArray(v.rows) ? v.rows : [])
    .filter(isObj)
    .slice(0, ROW_MAX)
    .map((r) => {
      const rid = str(r.id, 20, true);
      const okId = /^[0-9a-z]+$/.test(rid) && !rowIds.has(rid) ? rid : uniqueId(rowIds);
      rowIds.add(okId);
      return {
        id: okId,
        range: str(r.range, LIMITS.range, true),
        text: str(r.text, LIMITS.text),
      };
    });
  return {
    id,
    name: str(v.name, LIMITS.name, true),
    dice: str(v.dice, LIMITS.dice, true),
    rows,
    label: str(v.label, LIMITS.label, true),
    sub: str(v.sub, LIMITS.sub, true),
    showDice: v.showDice !== false,
    icon: oneOf(v.icon, ICON_IDS, 'none'),
    style: normalizeStyle(v.style),
  };
}

export function normalizeDoc(v: unknown): Doc {
  const d = initialDoc();
  if (!isObj(v)) return d;
  const used = new Set<string>();
  const tables = (Array.isArray(v.tables) ? v.tables : [])
    .filter(isObj)
    .slice(0, TABLE_MAX)
    .map((t) => normalizeTable(t, used));
  const tableIds = new Set(tables.map((t) => t.id));
  const panelIds = new Set<string>();
  const panels = (Array.isArray(v.panels) ? v.panels : [])
    .filter(isObj)
    .filter((p) => tableIds.has(String(p.tableId)))
    .slice(0, PANEL_MAX)
    .map((p) => {
      const pid = str(p.id, 20, true);
      const id = /^[0-9a-z]+$/.test(pid) && !panelIds.has(pid) ? pid : uniqueId(panelIds);
      panelIds.add(id);
      return {
        id,
        tableId: String(p.tableId),
        x: num(p.x, RANGES.pos, 0),
        y: num(p.y, RANGES.pos, 0),
      };
    });
  const b = isObj(v.board) ? v.board : {};
  const o = isObj(v.output) ? v.output : {};
  return {
    tables,
    panels,
    board: {
      width: num(b.width, RANGES.boardW, d.board.width),
      height: num(b.height, RANGES.boardH, d.board.height),
      snap: b.snap !== false,
      grid: num(b.grid, RANGES.grid, d.board.grid),
      columns: num(b.columns, RANGES.columns, d.board.columns),
      gap: num(b.gap, RANGES.gap, d.board.gap),
    },
    output: {
      quality: QUALITY_CHOICES.includes(Number(o.quality) as Quality)
        ? (Number(o.quality) as Quality)
        : d.output.quality,
      locked: o.locked === true,
      memo: o.memo !== false,
    },
  };
}

/** 資產庫裡用到的圖（專案檔、開頁的整理） */
export function docAssetIds(d: Doc): string[] {
  const ids = new Set<string>();
  for (const t of d.tables) if (t.style.image) ids.add(t.style.image.id);
  return [...ids];
}

/** 按鈕上的主文字：按鈕的字 → 表名 → 「表」 */
export function buttonLabel(t: Pick<RollTable, 'label' | 'name'>, fallback: string): string {
  return t.label.trim() || t.name.trim() || fallback;
}

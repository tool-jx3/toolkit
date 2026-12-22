/**
 * 資料模型（規格第 2、3 節）：一份作業有四種謎題各自的設定，共用標題、說明、解開後的文字、題號與外觀。
 * 讀回（自動儲存、專案檔）時一律整理過；題目本身不存，照設定與題號重新產生（同樣的設定一定得到同一張）。
 */
import type { FontValue } from '@/core/fonts';
import { PAPER_TEXTURE_IDS, type PaperTextureId } from '@/core/paperTexture';
import { KINDS, type PuzzleKind } from './make';
import { MAZE_GATES, MAZE_MAX, MAZE_MIN, type MazeSettings } from './maze';
import { PICTURE_MAX, PICTURE_MIN } from './nonogram';
import type { Level4 } from './sudoku';
import { GRID_MAX, GRID_MIN, type Level3, type WordSettings } from './wordsearch';

export { KINDS, type PuzzleKind };

export const TOOL_ID = 'puzzle-sheet';
export const DATA_VERSION = 1;
export const HISTORY_LIMIT = 60;
export const SEED_MAX = 999_999;
export const LIST_MAX = 6000;
export const TEXT_MAX = 600;
export const TITLE_MAX = 60;
export const MESSAGE_MAX = 200;
/** 一個符號、9 個代號的長度上限（一個表情符號可能由好幾個字元組成） */
export const MARK_MAX = 12;
export const SYMBOLS_MAX = 120;
/** 數織的字：每行 3 個、最多 3 行（一個字 11 格，40 格放得下 3 個） */
export const PIXEL_TEXT_MAX = 9;

/** 詞表怎麼印：列出詞、只印提示、只寫幾個字、不印 */
export type WordShow = 'words' | 'hints' | 'lengths' | 'none';
export const WORD_SHOWS: readonly WordShow[] = ['words', 'hints', 'lengths', 'none'];

export type PictureSource = 'draw' | 'text' | 'image';
export const PICTURE_SOURCES: readonly PictureSource[] = ['draw', 'text', 'image'];

/** 縮小的灰階照片（最長邊 PHOTO_MAX；格子從它算，不用留原圖） */
export interface Photo {
  name: string;
  w: number;
  h: number;
  /** 灰階（0 黑～255 白，一列接一列）的 base64 */
  gray: string;
}

export interface NonogramDoc {
  source: PictureSource;
  cols: number;
  rows: number;
  /** 0／1，一列接一列 */
  bits: string;
  text: string;
  photo: Photo | null;
  /** 多暗才塗（0～100） */
  threshold: number;
  invert: boolean;
  /** 不能不猜時先給幾格 */
  help: boolean;
}

export interface Look {
  theme: ThemeId;
  titleFont: FontValue;
  bodyFont: FontValue;
  /** 線的粗細（倍率） */
  line: number;
  /** 找字的格線 */
  grid: boolean;
  texture: PaperTextureId;
  /** 污漬與摺痕 0～100 */
  wear: number;
  wearSeed: number;
}

export const THEME_IDS = [
  'white',
  'ivory',
  'parchment',
  'kraft',
  'mint',
  'blueprint',
  'night',
  'crimson',
] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export interface Doc {
  kind: PuzzleKind;
  /** 題號：同樣的設定與題號得到同一張 */
  seed: number;
  title: string;
  note: string;
  /** 印出自動寫的玩法一行 */
  rule: boolean;
  /** 解開後的文字（玩家的 HTML） */
  ending: string;
  words: { list: string; show: WordShow } & WordSettings;
  maze: { startLabel: string; goalLabel: string } & MazeSettings;
  nonogram: NonogramDoc;
  sudoku: { level: Level4; code: string; symbols: string };
  look: Look;
}

export const DEFAULT_TITLE_FONT: FontValue = {
  source: 'google',
  family: 'Noto Serif TC',
  weight: 700,
};
export const DEFAULT_BODY_FONT: FontValue = {
  source: 'google',
  family: 'Noto Sans TC',
  weight: 500,
};

export function blankDoc(): Doc {
  return {
    kind: 'words',
    seed: 1,
    title: '',
    note: '',
    rule: true,
    ending: '',
    words: {
      list: '',
      show: 'words',
      level: 2,
      auto: true,
      cols: 12,
      rows: 12,
      filler: 'auto',
      custom: '',
      message: '',
      tail: 'mark',
      mark: '・',
      upper: true,
    },
    maze: {
      cols: 16,
      rows: 16,
      level: 2,
      gates: 'corner',
      message: '',
      upper: true,
      startLabel: '入口',
      goalLabel: '出口',
    },
    nonogram: {
      source: 'draw',
      cols: 15,
      rows: 15,
      bits: '0'.repeat(225),
      text: '',
      photo: null,
      threshold: 50,
      invert: false,
      help: true,
    },
    sudoku: { level: 2, code: '', symbols: '' },
    look: {
      theme: 'white',
      titleFont: { ...DEFAULT_TITLE_FONT },
      bodyFont: { ...DEFAULT_BODY_FONT },
      line: 1,
      grid: true,
      texture: 'none',
      wear: 0,
      wearSeed: 1,
    },
  };
}

/* ---------- 讀回時的整理 ---------- */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {};
const text = (v: unknown, def: string, max: number) =>
  typeof v === 'string' ? Array.from(v).slice(0, max).join('') : def;
const bool = (v: unknown, def: boolean) => (typeof v === 'boolean' ? v : def);
const int = (v: unknown, def: number, lo: number, hi: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def;
const oneOf = <T extends string>(v: unknown, list: readonly T[], def: T): T =>
  list.includes(v as T) ? (v as T) : def;
const gradeOf = <T extends number>(v: unknown, max: number, def: T): T =>
  (Number.isInteger(v) && (v as number) >= 1 && (v as number) <= max ? v : def) as T;

function font(v: unknown, def: FontValue): FontValue {
  const f = obj(v);
  const source = oneOf(f.source, ['google', 'local', 'upload'] as const, 'google');
  if (typeof f.family !== 'string' || !f.family.trim() || f.source !== source) return { ...def };
  return { source, family: f.family.slice(0, 120), weight: int(f.weight, def.weight, 100, 900) };
}

/** 灰階照片：尺寸與資料長度要對得上 */
function photo(v: unknown): Photo | null {
  const p = obj(v);
  const { w, h, gray } = p;
  if (typeof w !== 'number' || typeof h !== 'number' || typeof gray !== 'string') return null;
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 || w > 400 || h > 400)
    return null;
  if (gray.length !== Math.ceil((w * h) / 3) * 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(gray))
    return null;
  return { name: text(p.name, '', 120), w, h, gray };
}

export function normalizeDoc(raw: unknown, base: Doc = blankDoc()): Doc {
  const d = obj(raw);
  const w = obj(d.words);
  const m = obj(d.maze);
  const n = obj(d.nonogram);
  const s = obj(d.sudoku);
  const k = obj(d.look);
  const b = base;
  const cols = int(n.cols, b.nonogram.cols, PICTURE_MIN, PICTURE_MAX);
  const rows = int(n.rows, b.nonogram.rows, PICTURE_MIN, PICTURE_MAX);
  const bits =
    typeof n.bits === 'string' && n.bits.length === cols * rows && /^[01]*$/.test(n.bits)
      ? n.bits
      : cols === b.nonogram.cols && rows === b.nonogram.rows && !('bits' in n)
        ? b.nonogram.bits
        : '0'.repeat(cols * rows);
  return {
    kind: oneOf(d.kind, KINDS, b.kind),
    seed: int(d.seed, b.seed, 1, SEED_MAX),
    title: text(d.title, b.title, TITLE_MAX),
    note: text(d.note, b.note, TEXT_MAX),
    rule: bool(d.rule, b.rule),
    ending: text(d.ending, b.ending, TEXT_MAX),
    words: {
      list: text(w.list, b.words.list, LIST_MAX),
      show: oneOf(w.show, WORD_SHOWS, b.words.show),
      level: gradeOf<Level3>(w.level, 3, b.words.level),
      auto: bool(w.auto, b.words.auto),
      cols: int(w.cols, b.words.cols, GRID_MIN, GRID_MAX),
      rows: int(w.rows, b.words.rows, GRID_MIN, GRID_MAX),
      filler: oneOf(w.filler, ['auto', 'words', 'custom'] as const, b.words.filler),
      custom: text(w.custom, b.words.custom, 400),
      message: text(w.message, b.words.message, MESSAGE_MAX),
      tail: oneOf(w.tail, ['mark', 'random'] as const, b.words.tail),
      mark: text(w.mark, b.words.mark, MARK_MAX),
      upper: bool(w.upper, b.words.upper),
    },
    maze: {
      cols: int(m.cols, b.maze.cols, MAZE_MIN, MAZE_MAX),
      rows: int(m.rows, b.maze.rows, MAZE_MIN, MAZE_MAX),
      level: gradeOf<Level3>(m.level, 3, b.maze.level),
      gates: oneOf(m.gates, MAZE_GATES, b.maze.gates),
      message: text(m.message, b.maze.message, MESSAGE_MAX),
      upper: bool(m.upper, b.maze.upper),
      startLabel: text(m.startLabel, b.maze.startLabel, 12),
      goalLabel: text(m.goalLabel, b.maze.goalLabel, 12),
    },
    nonogram: {
      source: oneOf(n.source, PICTURE_SOURCES, b.nonogram.source),
      cols,
      rows,
      bits,
      text: text(n.text, b.nonogram.text, 40),
      photo: 'photo' in n ? photo(n.photo) : b.nonogram.photo,
      threshold: int(n.threshold, b.nonogram.threshold, 0, 100),
      invert: bool(n.invert, b.nonogram.invert),
      help: bool(n.help, b.nonogram.help),
    },
    sudoku: {
      level: gradeOf<Level4>(s.level, 4, b.sudoku.level),
      code: text(s.code, b.sudoku.code, SYMBOLS_MAX),
      symbols: text(s.symbols, b.sudoku.symbols, SYMBOLS_MAX),
    },
    look: {
      theme: oneOf(k.theme, THEME_IDS, b.look.theme),
      titleFont: font(k.titleFont, b.look.titleFont),
      bodyFont: font(k.bodyFont, b.look.bodyFont),
      line:
        typeof k.line === 'number' && Number.isFinite(k.line)
          ? Math.min(2.5, Math.max(0.5, Math.round(k.line * 10) / 10))
          : b.look.line,
      grid: bool(k.grid, b.look.grid),
      texture: oneOf(k.texture, PAPER_TEXTURE_IDS, b.look.texture),
      wear: int(k.wear, b.look.wear, 0, 100),
      wearSeed: int(k.wearSeed, b.look.wearSeed, 1, SEED_MAX),
    },
  };
}

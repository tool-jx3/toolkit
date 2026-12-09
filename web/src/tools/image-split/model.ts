/**
 * 大圖分割器的狀態（自動儲存、專案檔、復原）與讀回時的整理（規格 3.9）。純資料，不依賴瀏覽器。
 */

/** 原圖的種類（依檔頭判斷） */
export type SourceKind = 'png' | 'jpeg' | 'webp' | 'gif' | 'bmp' | 'avif' | 'other';
export const SOURCE_KINDS: readonly SourceKind[] = [
  'png',
  'jpeg',
  'webp',
  'gif',
  'bmp',
  'avif',
  'other',
];

/** 放進來的圖（圖片本身在資產庫，這裡只記 id 與資訊） */
export interface SplitImageRef {
  /** 資產庫的 id */
  id: string;
  name: string;
  width: number;
  height: number;
  kind: SourceKind;
  /** 動圖（APNG、GIF、動態 WebP，2 格以上） */
  animated: boolean;
  frames: number;
  /** 總長（毫秒；靜態圖 0） */
  durationMs: number;
  /** 檔案大小（位元組） */
  bytes: number;
  /** WebP 是不是無損（其他格式 false） */
  lossless: boolean;
}

export type ResizeMode = 'none' | 'percent' | 'width';
export type OutputFormat = 'auto' | 'png' | 'jpeg' | 'webp';
export type OriginMode = 'center' | 'custom';
export type RoomKind = 'scene' | 'panels';

export interface SplitSettings {
  resize: { mode: ResizeMode; percent: number; width: number };
  /** 每塊的上限：寬高（px）、檔案大小（KB，1 KB＝1,000 位元組；未滿） */
  limit: { width: number; height: number; kb: number };
  board: {
    /** 1 格＝幾 px（圖的像素） */
    cellPx: number;
    align: boolean;
    pad: boolean;
    origin: OriginMode;
    x: number;
    y: number;
  };
  output: {
    format: OutputFormat;
    jpegQuality: number;
    webpLossless: boolean;
    webpQuality: number;
    /** JPG 的透明處與補邊的底色 */
    background: string;
    /** 檔名開頭（空白＝圖片的檔名） */
    prefix: string;
  };
  room: { kind: RoomKind };
}

export interface SplitState {
  image: SplitImageRef | null;
  settings: SplitSettings;
}

/* ---------- 數值（規格第 1、3 節） ---------- */

export const DEFAULT_LIMIT = { width: 1280, height: 720, kb: 1000 } as const;
export const RANGES = {
  percent: { min: 10, max: 400 },
  width: { min: 16, max: 16384 },
  limitSide: { min: 64, max: 8192 },
  kb: { min: 100, max: 20000 },
  cellPx: { min: 4, max: 512 },
  origin: { min: -9999, max: 9999 },
  quality: { min: 50, max: 100 },
} as const;
export const PREFIX_MAX = 40;
export const DEFAULT_CELL_PX = 24;

/** 1 KB＝1,000 位元組（規格 D3） */
export const KB = 1000;
/** 每塊的檔案大小一定要小於這個值 */
export const limitBytes = (s: SplitSettings): number => s.limit.kb * KB;

export function defaultSettings(): SplitSettings {
  return {
    resize: { mode: 'none', percent: 100, width: 0 },
    limit: { ...DEFAULT_LIMIT },
    board: { cellPx: DEFAULT_CELL_PX, align: true, pad: true, origin: 'center', x: 0, y: 0 },
    output: {
      format: 'auto',
      jpegQuality: 92,
      webpLossless: true,
      webpQuality: 90,
      background: '#ffffff',
      prefix: '',
    },
    room: { kind: 'scene' },
  };
}

export function initialState(): SplitState {
  return { image: null, settings: defaultSettings() };
}

/* ---------- 讀回時的整理 ---------- */

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function num(v: unknown, fallback: number, min: number, max: number, int = true): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  const c = Math.min(max, Math.max(min, n));
  return int ? Math.round(c) : c;
}

function oneOf<T extends string>(v: unknown, list: readonly T[], fallback: T): T {
  return typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback;
}

const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);

const HEX_RE = /^#[0-9a-f]{6}$/i;

function normalizeImage(raw: unknown): SplitImageRef | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !raw.id) return null;
  const width = num(raw.width, 0, 0, 1e6);
  const height = num(raw.height, 0, 0, 1e6);
  if (!(width > 0 && height > 0)) return null;
  const frames = num(raw.frames, 1, 1, 100000);
  return {
    id: raw.id,
    name: typeof raw.name === 'string' ? raw.name : '',
    width,
    height,
    kind: oneOf(raw.kind, SOURCE_KINDS, 'other'),
    animated: bool(raw.animated, false) && frames > 1,
    frames,
    durationMs: num(raw.durationMs, 0, 0, 1e9, false),
    bytes: num(raw.bytes, 0, 0, 1e12),
    lossless: bool(raw.lossless, false),
  };
}

/** 存檔、專案檔讀回時整理：缺的補預設、數字夾到範圍、不認得的選項用預設 */
export function normalizeState(raw: unknown): SplitState {
  const d = defaultSettings();
  const src = isObj(raw) ? raw : {};
  const s = isObj(src.settings) ? src.settings : {};
  const resize = isObj(s.resize) ? s.resize : {};
  const limit = isObj(s.limit) ? s.limit : {};
  const board = isObj(s.board) ? s.board : {};
  const output = isObj(s.output) ? s.output : {};
  const room = isObj(s.room) ? s.room : {};
  return {
    image: normalizeImage(src.image),
    settings: {
      resize: {
        mode: oneOf(resize.mode, ['none', 'percent', 'width'] as const, d.resize.mode),
        percent: num(resize.percent, d.resize.percent, RANGES.percent.min, RANGES.percent.max),
        width: num(resize.width, 0, 0, RANGES.width.max),
      },
      limit: {
        width: num(limit.width, d.limit.width, RANGES.limitSide.min, RANGES.limitSide.max),
        height: num(limit.height, d.limit.height, RANGES.limitSide.min, RANGES.limitSide.max),
        kb: num(limit.kb, d.limit.kb, RANGES.kb.min, RANGES.kb.max),
      },
      board: {
        cellPx: num(board.cellPx, d.board.cellPx, RANGES.cellPx.min, RANGES.cellPx.max),
        align: bool(board.align, d.board.align),
        pad: bool(board.pad, d.board.pad),
        origin: oneOf(board.origin, ['center', 'custom'] as const, d.board.origin),
        x: num(board.x, 0, RANGES.origin.min, RANGES.origin.max),
        y: num(board.y, 0, RANGES.origin.min, RANGES.origin.max),
      },
      output: {
        format: oneOf(output.format, ['auto', 'png', 'jpeg', 'webp'] as const, d.output.format),
        jpegQuality: num(
          output.jpegQuality,
          d.output.jpegQuality,
          RANGES.quality.min,
          RANGES.quality.max,
        ),
        webpLossless: bool(output.webpLossless, d.output.webpLossless),
        webpQuality: num(
          output.webpQuality,
          d.output.webpQuality,
          RANGES.quality.min,
          RANGES.quality.max,
        ),
        background:
          typeof output.background === 'string' && HEX_RE.test(output.background)
            ? output.background.toLowerCase()
            : d.output.background,
        prefix: typeof output.prefix === 'string' ? output.prefix.slice(0, PREFIX_MAX) : '',
      },
      room: { kind: oneOf(room.kind, ['scene', 'panels'] as const, d.room.kind) },
    },
  };
}

/** 上限和 CCFOLIA 的預設不同 */
export const limitChanged = (s: SplitSettings): boolean =>
  s.limit.width !== DEFAULT_LIMIT.width ||
  s.limit.height !== DEFAULT_LIMIT.height ||
  s.limit.kb !== DEFAULT_LIMIT.kb;

/* ---------- 縮放（規格 F13） ---------- */

export interface Size {
  width: number;
  height: number;
}

/** 縮放後的寬高（四捨五入、至少 1） */
export function scaledSize(src: Size, resize: SplitSettings['resize']): Size {
  if (resize.mode === 'percent') {
    const k = resize.percent / 100;
    return {
      width: Math.max(1, Math.round(src.width * k)),
      height: Math.max(1, Math.round(src.height * k)),
    };
  }
  if (resize.mode === 'width' && resize.width > 0) {
    const w = Math.max(1, Math.round(resize.width));
    return { width: w, height: Math.max(1, Math.round((src.height * w) / src.width)) };
  }
  return { width: src.width, height: src.height };
}

/** 有沒有縮放（尺寸和原圖不同） */
export const isResized = (src: Size, out: Size): boolean =>
  src.width !== out.width || src.height !== out.height;

/* ---------- 上限（規格 3.1） ---------- */

export const INPUT_MAX_BYTES = 200_000_000;
export const MAX_SIDE = 16384;
export const MAX_PIXELS = 100_000_000;
export const MAX_FRAMES = 500;
export const MAX_TILES = 400;

export type SizeProblem =
  | { code: 'side'; width: number; height: number }
  | { code: 'pixels'; pixels: number }
  | { code: 'frames'; frames: number }
  | { code: 'frame-pixels'; total: number };

/** 寬高（與格數）是否在上限內；不行時回傳原因 */
export function sizeProblem(size: Size, frames = 1): SizeProblem | null {
  if (size.width > MAX_SIDE || size.height > MAX_SIDE)
    return { code: 'side', width: size.width, height: size.height };
  const px = size.width * size.height;
  if (px > MAX_PIXELS) return { code: 'pixels', pixels: px };
  if (frames > MAX_FRAMES) return { code: 'frames', frames };
  if (px * frames > MAX_PIXELS) return { code: 'frame-pixels', total: px * frames };
  return null;
}

/* ---------- 輸出格式（規格 3.5） ---------- */

/** 實際編碼的種類 */
export type TileFormat = 'png' | 'apng' | 'jpeg' | 'webp' | 'webp-anim';

export interface ResolvedFormat {
  format: TileFormat;
  /** 0～1；WebP 的 1＝無損；PNG 不用 */
  quality: number;
  /** 副檔名 */
  ext: 'png' | 'jpg' | 'webp';
  mime: string;
  /** 和設定不同（例如動圖選了 JPG、瀏覽器不能編 WebP）時的原因 */
  fallback: 'animated-jpeg' | 'no-webp' | null;
}

/** 照設定與原圖決定這次的格式（webpOk：瀏覽器能不能編 WebP） */
export function resolveFormat(
  image: Pick<SplitImageRef, 'kind' | 'animated' | 'lossless'>,
  output: SplitSettings['output'],
  webpOk: boolean,
): ResolvedFormat {
  let want: 'png' | 'jpeg' | 'webp' = output.format === 'auto' ? autoFormat(image) : output.format;
  let fallback: ResolvedFormat['fallback'] = null;
  if (want === 'jpeg' && image.animated) {
    want = 'png';
    fallback = 'animated-jpeg';
  }
  if (want === 'webp' && !webpOk) {
    want = 'png';
    fallback = 'no-webp';
  }
  if (want === 'jpeg')
    return {
      format: 'jpeg',
      quality: output.jpegQuality / 100,
      ext: 'jpg',
      mime: 'image/jpeg',
      fallback,
    };
  if (want === 'webp') {
    const lossless =
      output.format === 'auto' && image.kind === 'webp' ? image.lossless : output.webpLossless;
    return {
      format: image.animated ? 'webp-anim' : 'webp',
      quality: lossless ? 1 : output.webpQuality / 100,
      ext: 'webp',
      mime: 'image/webp',
      fallback,
    };
  }
  return {
    format: image.animated ? 'apng' : 'png',
    quality: 1,
    ext: 'png',
    mime: 'image/png',
    fallback,
  };
}

/** 「照原檔」的格式：JPG → JPG、WebP → WebP、其他 → PNG */
export function autoFormat(image: Pick<SplitImageRef, 'kind'>): 'png' | 'jpeg' | 'webp' {
  if (image.kind === 'jpeg') return 'jpeg';
  if (image.kind === 'webp') return 'webp';
  return 'png';
}

/** #rrggbb → [r, g, b] */
export function hexRgb(hex: string): [number, number, number] {
  const m = HEX_RE.test(hex) ? hex.slice(1) : 'ffffff';
  return [
    Number.parseInt(m.slice(0, 2), 16),
    Number.parseInt(m.slice(2, 4), 16),
    Number.parseInt(m.slice(4, 6), 16),
  ];
}

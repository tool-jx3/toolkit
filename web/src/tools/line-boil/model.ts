/**
 * 線條抖動產生器的資料：設定的型別、範圍與預設值、預設集、整理（讀存檔與專案檔時）。
 *
 * 參數的範圍、預設值與預設集的數值照原作（規格 3.1、3.2）；預設集的名稱與說明本站自己寫（strings.ts）。
 * 純資料與純函式（Worker、Node 都能用），不 import React 與 DOM。
 */

export const TOOL_ID = 'line-boil';
/** 自動儲存與專案檔的資料版本 */
export const DATA_VERSION = 1;

/** 四種模式：輪廓優先、全體抖動、手繪色偏、線稿化 */
export type BoilMode = 'outline' | 'whole' | 'split' | 'lineart';
export const BOIL_MODES: readonly BoilMode[] = ['outline', 'whole', 'split', 'lineart'];

/** 背景：透明、紙色、白、指定顏色 */
export type Backdrop = 'clear' | 'paper' | 'white' | 'color';
export const BACKDROPS: readonly Backdrop[] = ['clear', 'paper', 'white', 'color'];

/** 紙色（原作的「作画用紙クリーム」同值） */
export const PAPER_COLOR = '#f8f4ea';
export const DEFAULT_BACKDROP_COLOR = '#faf6ee';

/** 長邊上限（0＝原尺寸） */
export const MAX_SIDES = [512, 800, 1200, 1600, 0] as const;
export type MaxSide = (typeof MAX_SIDES)[number];
export const DEFAULT_MAX_SIDE: MaxSide = 800;

/** 原尺寸也不超過這麼多像素（規格 D6：分析要約 20～40 位元組／像素） */
export const ORIGINAL_MAX_PIXELS = 8_000_000;
/** 存進瀏覽器時長邊的上限 */
export const STORE_MAX_SIDE = 4096;

/** 抖動的參數（模式、張數、速度與各種幅度） */
export interface BoilParams {
  mode: BoilMode;
  /** 一個循環的張數 */
  frames: number;
  /** 每秒張數 */
  fps: number;
  /** 抖動幅度（px） */
  wobble: number;
  /** 起伏的週期（px） */
  wave: number;
  /** 筆尖的粗糙（px） */
  grain: number;
  /** 筆尖粗糙的顆粒大小（px；介面上沒有，跟著預設集） */
  grainSize: number;
  /** 筆壓：線寬的呼吸（px） */
  breath: number;
  /** 紙的晃動（px） */
  sway: number;
  /** 輪廓集中度（0～1） */
  focus: number;
  /** 色偏幅度（px） */
  shift: number;
  /** 線稿的墨色 */
  ink: string;
  /** 線稿的門檻（越小撿到越細的線） */
  pickup: number;
  /** 保留原色的淡彩（0～1） */
  tint: number;
}

export interface SourceRef {
  /** 資產庫的 id */
  id: string;
  /** 檔名（不含副檔名；匯出的檔名用） */
  name: string;
  /** 存進資產庫的圖的大小 */
  width: number;
  height: number;
}

/** 固定筆刷的一筆：座標與粗細以原圖的 px 計（換長邊上限時跟著縮放） */
export interface FixStroke {
  /** 塗（固定）或擦 */
  erase: boolean;
  /** 直徑（原圖 px） */
  size: number;
  /** 柔邊 0～100（100＝最柔） */
  soft: number;
  /** [x0, y0, x1, y1, …]（原圖 px，取到 0.1） */
  points: number[];
}

export interface Settings {
  params: BoilParams;
  /** 目前套用的預設集（改了參數就變成 null） */
  preset: PresetId | null;
  /** 亂數種子 */
  seed: number;
  backdrop: Backdrop;
  /** 指定顏色 */
  backdropColor: string;
  maxSide: MaxSide;
  image: SourceRef | null;
  /** 固定筆刷 */
  strokes: FixStroke[];
}

/* ---------- 範圍 ---------- */

export interface Range {
  min: number;
  max: number;
  step: number;
}

export const RANGE = {
  frames: { min: 2, max: 6, step: 1 },
  fps: { min: 3, max: 16, step: 1 },
  wobble: { min: 0, max: 10, step: 0.1 },
  wave: { min: 12, max: 96, step: 1 },
  grain: { min: 0, max: 3, step: 0.05 },
  grainSize: { min: 2, max: 12, step: 0.1 },
  breath: { min: 0, max: 1.6, step: 0.05 },
  sway: { min: 0, max: 2, step: 0.05 },
  focus: { min: 0, max: 1, step: 0.02 },
  shift: { min: 0, max: 8, step: 0.1 },
  pickup: { min: 0.08, max: 0.55, step: 0.01 },
  tint: { min: 0, max: 0.75, step: 0.01 },
} as const satisfies Record<string, Range>;

/** 筆刷（不列入復原的設定） */
export const BRUSH_RANGE = {
  size: { min: 4, max: 240, step: 1, default: 56 },
  soft: { min: 0, max: 100, step: 1, default: 75 },
} as const;

export const SEED_DEFAULT = 2026;
export const SEED_MAX = 99_999;

/** 墨色的色票（原作的四色） */
export const INK_SWATCHES = ['#1f1e1c', '#243b6b', '#b93829', '#5a3e2e'] as const;

export const DEFAULT_PARAMS: BoilParams = {
  mode: 'outline',
  frames: 3,
  fps: 8,
  wobble: 2.3,
  wave: 36,
  grain: 0.75,
  grainSize: 5.5,
  breath: 0.35,
  sway: 0.25,
  focus: 0.8,
  shift: 3.4,
  ink: '#1f1e1c',
  pickup: 0.24,
  tint: 0.16,
};

/* ---------- 預設集（數值照原作；名稱與說明在 strings.ts） ---------- */

export type PresetId = 'soft' | 'sticker' | 'portrait' | 'retro' | 'pencil' | 'burst';

export interface Preset {
  id: PresetId;
  params: Partial<BoilParams>;
  /** 套用時的背景（沒寫＝透明） */
  backdrop?: Backdrop;
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'soft',
    params: {
      mode: 'outline',
      frames: 3,
      fps: 8,
      wobble: 2.3,
      wave: 36,
      grain: 0.75,
      grainSize: 5.5,
      focus: 0.8,
      breath: 0.35,
      sway: 0.25,
      shift: 2.5,
    },
  },
  {
    id: 'sticker',
    params: {
      mode: 'whole',
      frames: 3,
      fps: 6,
      wobble: 3.6,
      wave: 44,
      grain: 0.55,
      grainSize: 6,
      focus: 0.3,
      breath: 0.45,
      sway: 0.6,
      shift: 2.5,
    },
  },
  {
    id: 'portrait',
    params: {
      mode: 'outline',
      frames: 4,
      fps: 10,
      wobble: 1.3,
      wave: 28,
      grain: 0.95,
      grainSize: 4.2,
      focus: 0.92,
      breath: 0.4,
      sway: 0.15,
      shift: 2,
    },
  },
  {
    id: 'retro',
    params: {
      mode: 'split',
      frames: 3,
      fps: 8,
      wobble: 2.1,
      wave: 40,
      grain: 0.7,
      grainSize: 5,
      focus: 0.7,
      breath: 0.35,
      sway: 0.4,
      shift: 3.4,
    },
  },
  {
    id: 'pencil',
    params: {
      mode: 'lineart',
      frames: 4,
      fps: 8,
      wobble: 2.4,
      wave: 34,
      grain: 1.1,
      grainSize: 4.5,
      focus: 0.5,
      breath: 0.5,
      sway: 0.45,
      ink: '#243b6b',
      pickup: 0.24,
      tint: 0.16,
    },
    backdrop: 'paper',
  },
  {
    id: 'burst',
    params: {
      mode: 'outline',
      frames: 4,
      fps: 12,
      wobble: 4.8,
      wave: 26,
      grain: 1.65,
      grainSize: 4,
      focus: 0.72,
      breath: 0.85,
      sway: 0.9,
      shift: 3,
    },
  },
];

export const presetById = (id: PresetId): Preset | undefined => PRESETS.find((p) => p.id === id);

export function defaultSettings(): Settings {
  return {
    params: { ...DEFAULT_PARAMS },
    preset: 'soft',
    seed: SEED_DEFAULT,
    backdrop: 'clear',
    backdropColor: DEFAULT_BACKDROP_COLOR,
    maxSide: DEFAULT_MAX_SIDE,
    image: null,
    strokes: [],
  };
}

/** 套用預設集：預設集有的參數換掉，背景換成預設集的（沒寫＝透明）；種子與其他設定不動 */
export function applyPreset(s: Settings, preset: Preset): void {
  Object.assign(s.params, preset.params);
  s.backdrop = preset.backdrop ?? 'clear';
  s.preset = preset.id;
}

/** 回到預設：參數、背景、種子回到開頁的預設；圖片、長邊上限、固定筆刷不動 */
export function restoreDefaults(s: Settings): void {
  const d = defaultSettings();
  s.params = d.params;
  s.preset = d.preset;
  s.seed = d.seed;
  s.backdrop = d.backdrop;
  s.backdropColor = d.backdropColor;
}

/* ---------- 整理 ---------- */

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** 夾在範圍內、取到 step 的小數位數 */
export function clampToRange(v: number, r: Range): number {
  const c = Math.min(r.max, Math.max(r.min, v));
  const decimals = (String(r.step).split('.')[1] ?? '').length;
  return Number(c.toFixed(decimals));
}

const num = (v: unknown, r: Range, fallback: number): number =>
  finite(v) ? clampToRange(v, r) : fallback;

const HEX = /^#[0-9a-f]{6}$/;
export const normalizeHex = (v: unknown, fallback: string): string => {
  if (typeof v !== 'string') return fallback;
  const s = v.trim().toLowerCase();
  return HEX.test(s) ? s : fallback;
};

const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

export function normalizeParams(raw: unknown): BoilParams {
  const p = isObj(raw) ? raw : {};
  const d = DEFAULT_PARAMS;
  return {
    mode: oneOf(p.mode, BOIL_MODES, d.mode),
    frames: num(p.frames, RANGE.frames, d.frames),
    fps: num(p.fps, RANGE.fps, d.fps),
    wobble: num(p.wobble, RANGE.wobble, d.wobble),
    wave: num(p.wave, RANGE.wave, d.wave),
    grain: num(p.grain, RANGE.grain, d.grain),
    grainSize: num(p.grainSize, RANGE.grainSize, d.grainSize),
    breath: num(p.breath, RANGE.breath, d.breath),
    sway: num(p.sway, RANGE.sway, d.sway),
    focus: num(p.focus, RANGE.focus, d.focus),
    shift: num(p.shift, RANGE.shift, d.shift),
    ink: normalizeHex(p.ink, d.ink),
    pickup: num(p.pickup, RANGE.pickup, d.pickup),
    tint: num(p.tint, RANGE.tint, d.tint),
  };
}

function normalizeSource(raw: unknown): SourceRef | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !raw.id) return null;
  const w = finite(raw.width) ? Math.round(raw.width) : 0;
  const h = finite(raw.height) ? Math.round(raw.height) : 0;
  if (w < 1 || h < 1) return null;
  return {
    id: raw.id,
    name: typeof raw.name === 'string' ? raw.name.slice(0, 80) : '',
    width: w,
    height: h,
  };
}

/**
 * 筆畫的直徑（原圖 px）的範圍：作業圖的 4～240 px 換算回原圖。縮放最小是 1/8（存進瀏覽器的圖長邊最多 4096、
 * 長邊上限最小 512），最大 1（不放大），所以 4～1920。畫的當下與讀回時都夾在這裡，兩邊畫出同一張遮罩。
 */
export const STROKE_SIZE = { min: 4, max: 1920 } as const;

/** 筆畫的直徑：取到 0.1、夾在範圍內 */
export const clampStrokeSize = (v: number): number =>
  Math.min(STROKE_SIZE.max, Math.max(STROKE_SIZE.min, Math.round(v * 10) / 10));

/** 一筆最多這麼多點、最多這麼多筆（存檔不要長得太大） */
export const STROKE_MAX_POINTS = 4000;
export const STROKES_MAX = 400;

function normalizeStroke(raw: unknown): FixStroke | null {
  if (!isObj(raw) || !Array.isArray(raw.points)) return null;
  const pts = raw.points.filter(finite).slice(0, STROKE_MAX_POINTS * 2);
  if (pts.length < 2) return null;
  if (pts.length % 2) pts.pop();
  return {
    erase: raw.erase === true,
    size: clampStrokeSize(finite(raw.size) ? raw.size : BRUSH_RANGE.size.default),
    soft: finite(raw.soft) ? Math.min(100, Math.max(0, Math.round(raw.soft))) : 75,
    points: pts,
  };
}

export function normalizeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!isObj(raw)) return d;
  const preset = PRESETS.some((p) => p.id === raw.preset) ? (raw.preset as PresetId) : null;
  return {
    params: normalizeParams(raw.params),
    preset: raw.preset === undefined ? d.preset : preset,
    seed: finite(raw.seed) ? Math.min(SEED_MAX, Math.max(0, Math.round(raw.seed))) : SEED_DEFAULT,
    backdrop: oneOf(raw.backdrop, BACKDROPS, d.backdrop),
    backdropColor: normalizeHex(raw.backdropColor, d.backdropColor),
    maxSide: MAX_SIDES.includes(raw.maxSide as MaxSide) ? (raw.maxSide as MaxSide) : d.maxSide,
    image: normalizeSource(raw.image),
    strokes: Array.isArray(raw.strokes)
      ? raw.strokes
          .map(normalizeStroke)
          .filter((s): s is FixStroke => !!s)
          .slice(-STROKES_MAX)
      : [],
  };
}

/** 背景的顏色（透明時 null） */
export function backdropRgb(s: Pick<Settings, 'backdrop' | 'backdropColor'>): string | null {
  switch (s.backdrop) {
    case 'paper':
      return PAPER_COLOR;
    case 'white':
      return '#ffffff';
    case 'color':
      return s.backdropColor;
    default:
      return null;
  }
}

/** 影片一定要不透明：透明時鋪紙色 */
export const videoBackdrop = (s: Pick<Settings, 'backdrop' | 'backdropColor'>): string =>
  backdropRgb(s) ?? PAPER_COLOR;

/** 一個循環的長度（秒） */
export const loopSeconds = (p: Pick<BoilParams, 'frames' | 'fps'>): number => p.frames / p.fps;

/** t 秒時是第幾張（0 起；循環） */
export function frameAt(t: number, p: Pick<BoilParams, 'frames' | 'fps'>): number {
  const i = Math.floor(t * p.fps + 1e-6);
  return ((i % p.frames) + p.frames) % p.frames;
}

/** 新的亂數種子（1000～9999，和原作的「換一組亂數」同一個範圍） */
export const newSeed = (random: () => number = Math.random): number =>
  1000 + Math.floor(random() * 9000);

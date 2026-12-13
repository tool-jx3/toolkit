/**
 * 房間版面設計的資料（規格 docs/refactor/specs/room-layout.md 第 3 節）：骨架、人數、配色、背景與前景窗、部件。
 *
 * - 部件的位置與大小以 CCFOLIA 的格為單位（1 格＝24 px），x、y 是左上角（同 CCFOLIA 的面板），一律整數。
 * - 圖片存在資產庫（core/assets），資料只記 id、檔名、尺寸、位元組數。
 * - 存檔、專案檔、原作的作業檔讀回來的東西都是任何人都能改的輸入，一律經過 normalizeDoc 整理。
 * - 房間 ZIP（第二批）：部件的 sceneScope、scenePack.include／start（時間帶的場景組）、mapScene（探索地圖場景）。
 *   CCFOLIA 欄位的值在 zipPlan.ts 決定（只用本站驗證過的值，規格 3.13）。
 */
import { formatHex, normalizeHex, parseColor } from '@/core/color';

export const TOOL_ID = 'room-layout';
/** 專案檔與自動存檔的資料版本 */
export const DATA_VERSION = 1;

/** 部件數上限 */
export const ITEM_MAX = 200;
/** 盤面座標的範圍（格） */
export const COORD_MIN = -400;
export const COORD_MAX = 400;
/** 部件寬高的上限（格） */
export const SIZE_MAX = 400;
/** 前景窗（盤面）的格數範圍：1～120（原作 0～120；本站 0 不收，0 格的前景 CCFOLIA 不顯示） */
export const FIELD_MIN = 1;
export const FIELD_MAX = 120;
/** 堆疊順序的範圍 */
export const Z_MIN = 0;
export const Z_MAX = 200;

export const LIMITS = {
  name: 60,
  text: 80,
  sub: 120,
  memo: 2000,
  label: 60,
  folio: 120,
} as const;

export type SkeletonId = 'wide' | 'compact' | 'portrait' | 'mapMix';
export const SKELETON_IDS: readonly SkeletonId[] = ['wide', 'compact', 'portrait', 'mapMix'];
/** 窗的尺寸變化：寬窗骨架的 48×27／32×18、直式骨架的雜誌／玻璃 */
export type WindowVariant = 'main' | 'alt';
export type PlayerMode = 'duo' | 'two' | 'four' | 'free';
export const PLAYER_MODE_IDS: readonly PlayerMode[] = ['duo', 'two', 'four', 'free'];
export type ThemeId = 'paper' | 'deepsea' | 'neon' | 'gold' | 'vermilion' | 'parchment' | 'noir';
export const THEME_IDS: readonly ThemeId[] = [
  'paper',
  'deepsea',
  'neon',
  'gold',
  'vermilion',
  'parchment',
  'noir',
];
export type FrameStyle =
  | 'hairline'
  | 'gallery'
  | 'grid'
  | 'double'
  | 'lattice'
  | 'letter'
  | 'cinema'
  | 'magazine'
  | 'glass';
export const FRAME_STYLES: readonly FrameStyle[] = [
  'hairline',
  'gallery',
  'grid',
  'double',
  'lattice',
  'letter',
  'cinema',
  'magazine',
  'glass',
];
export type TimeBand = 'dusk' | 'midnight' | 'blackout' | 'eerie' | 'flashback';
export const TIME_BANDS: readonly TimeBand[] = [
  'dusk',
  'midnight',
  'blackout',
  'eerie',
  'flashback',
];
export type BandChoice = TimeBand | 'none';
/** 三種鎖定：裝飾（位置與大小都固定）／只固定大小（可以移動）／不鎖 */
export type LockMode = 'decor' | 'moveOnly' | 'free';
export const LOCK_MODES: readonly LockMode[] = ['decor', 'moveOnly', 'free'];
/**
 * 房間 ZIP 裡出現在哪些場景（規格 3.13.3）：自動（有地圖場景時，外框、標題等封面的裝飾只在封面，其他在所有場景）／
 * 只在封面（地圖場景以外的場景）／只在地圖場景／所有場景
 */
export type SceneScope = 'auto' | 'cover' | 'map' | 'all';
export const SCENE_SCOPES: readonly SceneScope[] = ['auto', 'cover', 'map', 'all'];
export type ItemKind =
  | 'frame'
  | 'title'
  | 'rules'
  | 'memo'
  | 'card'
  | 'standee'
  | 'mapSlot'
  | 'polaroid'
  | 'image';
export const ITEM_KINDS: readonly ItemKind[] = [
  'frame',
  'title',
  'rules',
  'memo',
  'card',
  'standee',
  'mapSlot',
  'polaroid',
  'image',
];
/** 骨架產生的部件的角色（換骨架、換人數時依它找回使用者改過的內容）；使用者自己加的部件沒有 */
export type ItemRole = 'frame' | 'title' | 'rules' | 'memo' | 'info' | 'map' | 'player';
const ROLES: readonly ItemRole[] = ['frame', 'title', 'rules', 'memo', 'info', 'map', 'player'];

export type FontId = 'serif' | 'sans' | 'latinSerif' | 'latinSans' | 'rounded';
export const FONT_IDS: readonly FontId[] = ['serif', 'sans', 'latinSerif', 'latinSans', 'rounded'];
export type Align = 'left' | 'center' | 'right';
export type RuleStyle = 'serif' | 'sans' | 'tag';
export const RULE_STYLES: readonly RuleStyle[] = ['serif', 'sans', 'tag'];
export type RuleLang = 'en' | 'zh';
export type RuleKey = 'house' | 'sanity' | 'combat' | 'growth' | 'dice' | 'other';
export const RULE_KEYS: readonly RuleKey[] = [
  'house',
  'sanity',
  'combat',
  'growth',
  'dice',
  'other',
];
export type CardStyle = 'glass' | 'hairline' | 'shadow' | 'solid';
export const CARD_STYLES: readonly CardStyle[] = ['glass', 'hairline', 'shadow', 'solid'];
export type SlotStyle = 'bracket' | 'glass' | 'minimal';
export const SLOT_STYLES: readonly SlotStyle[] = ['bracket', 'glass', 'minimal'];
export type PaperTone = 'white' | 'cream' | 'black';
export const PAPER_TONES: readonly PaperTone[] = ['white', 'cream', 'black'];

export interface ImageRef {
  /** 資產庫的 id */
  id: string;
  name: string;
  width: number;
  height: number;
  /** 檔案大小（位元組） */
  bytes: number;
  /** 動態 PNG（原樣保留，不重新編碼） */
  apng?: boolean;
}

/** 配色（顏色一律 #rrggbb 或 #rrggbbaa） */
export interface Palette {
  /** 房間背景（單色背景的預設） */
  bg: string;
  /** 外框的底 */
  panel: string;
  line: string;
  lineSoft: string;
  text: string;
  textSub: string;
  accent: string;
  accent2: string;
  card: string;
  cardLine: string;
  glass: string;
  glassLine: string;
  slot: string;
  slotLine: string;
  shadow: string;
  dark: boolean;
}
export const PALETTE_KEYS = [
  'bg',
  'panel',
  'line',
  'lineSoft',
  'text',
  'textSub',
  'accent',
  'accent2',
  'card',
  'cardLine',
  'glass',
  'glassLine',
  'slot',
  'slotLine',
  'shadow',
] as const;

/** 從前景自動配色的三組 */
export type HarmonyId = 'deep' | 'light' | 'contrast';
export const HARMONY_IDS: readonly HarmonyId[] = ['deep', 'light', 'contrast'];
export interface Harmony {
  id: HarmonyId;
  palette: Palette;
}

interface ItemBase {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  lock: LockMode;
  /** 一開始顯示（CCFOLIA 的 active；false＝隱藏待機） */
  active: boolean;
  flipH: boolean;
  flipV: boolean;
  /** 面板的備忘（CCFOLIA 上滑過時顯示） */
  memo: string;
  /** 房間 ZIP 裡出現在哪些場景 */
  sceneScope: SceneScope;
  role?: ItemRole;
}

export interface FrameItem extends ItemBase {
  kind: 'frame';
  style: FrameStyle;
  /** 挖出前景窗 */
  hole: boolean;
  /** 上下的小字 */
  folio: boolean;
  folioTop: string;
  folioBottom: string;
}
export interface TitleItem extends ItemBase {
  kind: 'title';
  text: string;
  sub: string;
  font: FontId;
  vertical: boolean;
  /** 字距（px，每格 24 px 時） */
  tracking: number;
  align: Align;
  shadow: boolean;
  stroke: boolean;
}
export interface RuleEntry {
  key: RuleKey;
  /** 標籤（空白時用預設的名稱） */
  label: string;
  enabled: boolean;
  memo: string;
}
export interface RulesItem extends ItemBase {
  kind: 'rules';
  lang: RuleLang;
  style: RuleStyle;
  vertical: boolean;
  rules: RuleEntry[];
}
export interface MemoItem extends ItemBase {
  kind: 'memo';
  /** 預覽裡標示的文字 */
  guide: string;
}
export interface CardItem extends ItemBase {
  kind: 'card';
  style: CardStyle;
  label: string;
  sub: string;
  /** 不透明度 0.15～1 */
  opacity: number;
  /** 圓角（px，每格 24 px 時）0～24 */
  radius: number;
}
export interface StandeeItem extends ItemBase {
  kind: 'standee';
  /** 名牌（KPC、HO1…） */
  tag: string;
  sub: string;
  style: SlotStyle;
}
export interface MapSlotItem extends ItemBase {
  kind: 'mapSlot';
  label: string;
  image: ImageRef | null;
}
export interface PolaroidItem extends ItemBase {
  kind: 'polaroid';
  tone: PaperTone;
  caption: string;
  date: string;
  /** 傾斜（度）−6～6 */
  tilt: number;
  image: ImageRef | null;
}
export interface ImageItem extends ItemBase {
  kind: 'image';
  image: ImageRef;
  /** 挖過洞的版本（PNG；沒挖過是 null） */
  edited: ImageRef | null;
  /** 不透明度 0～1 */
  opacity: number;
}

export type Item =
  | FrameItem
  | TitleItem
  | RulesItem
  | MemoItem
  | CardItem
  | StandeeItem
  | MapSlotItem
  | PolaroidItem
  | ImageItem;

export interface Room {
  /** 前景（盤面）的寬高（格） */
  fieldWidth: number;
  fieldHeight: number;
  bgMode: 'solid' | 'photo';
  bgColor: string;
  bgPhoto: ImageRef | null;
  fgPhoto: ImageRef | null;
}

export interface ScenePack {
  /** 預覽（與 PNG）用的時間帶 */
  preview: BandChoice;
  /** 房間 ZIP：各做成一個場景的時間帶 */
  include: TimeBand[];
  /** 房間 ZIP：一開始用哪一個（none＝原圖的封面） */
  start: BandChoice;
}

/** 探索地圖場景（房間 ZIP 多一個場景：前景換成地圖） */
export interface MapScene {
  enabled: boolean;
  name: string;
  image: ImageRef | null;
  fieldWidth: number;
  fieldHeight: number;
}

export interface Doc {
  skeleton: SkeletonId;
  variant: WindowVariant;
  players: PlayerMode;
  /** 4 人時先隱藏待機（立繪位的 active＝false） */
  standby: boolean;
  theme: ThemeId;
  /** 強調色（#rrggbb） */
  accent: string;
  /** 套用中的自動配色（null＝用主題） */
  palette: Palette | null;
  /** 從前景抽出的三組 */
  harmonies: Harmony[];
  room: Room;
  scenePack: ScenePack;
  mapScene: MapScene;
  items: Item[];
}

/* ---------- 共用的小工具 ---------- */

let seq = 0;
/** 新的部件 id */
export function newId(prefix = 'p'): string {
  seq += 1;
  return `${prefix}${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export const between = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

const finiteOr = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const int = (v: unknown, fallback: number, lo: number, hi: number): number =>
  between(Math.round(finiteOr(v, fallback)), lo, hi);
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
/** 字串：去掉控制字元（多行時留換行，單行時換成空白）、限制字數（碼位） */
export function cleanText(v: unknown, max: number, fallback = '', multiline = false): string {
  if (typeof v !== 'string') return fallback;
  const src = multiline ? v.replace(/\r\n?/g, '\n') : v;
  const out: string[] = [];
  for (const ch of src) {
    if (out.length >= max) break;
    const c = ch.codePointAt(0) ?? 0;
    if (c < 32 || c === 127) {
      if (multiline && c === 10) out.push(ch);
      else if (!multiline) out.push(' ');
      continue;
    }
    out.push(ch);
  }
  return out.join('');
}
const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback;

/** 顏色：看得懂就換成 #rrggbb（不透明）或 #rrggbbaa，看不懂用 fallback */
export function cleanColor(v: unknown, fallback: string): string {
  if (typeof v !== 'string') return fallback;
  const c = parseColor(v);
  if (!c) return fallback;
  return formatHex(c, c.a < 1);
}
/** 不透明的顏色 #rrggbb */
export function opaque(v: unknown, fallback: string): string {
  if (typeof v !== 'string') return fallback;
  return parseColor(v) ? normalizeHex(v, fallback, false) : fallback;
}

export function normalizeImageRef(v: unknown): ImageRef | null {
  if (!v || typeof v !== 'object') return null;
  const r = v as Record<string, unknown>;
  if (typeof r.id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(r.id)) return null;
  return {
    id: r.id,
    name: cleanText(r.name, 120),
    width: int(r.width, 1, 1, 65535),
    height: int(r.height, 1, 1, 65535),
    bytes: int(r.bytes, 0, 0, 1_000_000_000),
    ...(r.apng === true ? { apng: true } : {}),
  };
}

export function normalizePalette(v: unknown, fallback: Palette): Palette {
  const p = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const out = { dark: bool(p.dark, fallback.dark) } as Palette;
  for (const k of PALETTE_KEYS) out[k] = cleanColor(p[k], fallback[k]);
  return out;
}

/* ---------- 部件 ---------- */

function baseOf(r: Record<string, unknown>, used: Set<string>): ItemBase {
  let id = typeof r.id === 'string' && /^[A-Za-z0-9_.:-]{1,128}$/.test(r.id) ? r.id : newId();
  while (used.has(id)) id = newId();
  used.add(id);
  const width = int(r.width, 4, 1, SIZE_MAX);
  const height = int(r.height, 4, 1, SIZE_MAX);
  return {
    id,
    name: cleanText(r.name, LIMITS.name),
    x: int(r.x, 0, COORD_MIN, COORD_MAX),
    y: int(r.y, 0, COORD_MIN, COORD_MAX),
    width,
    height,
    z: int(r.z, 3, Z_MIN, Z_MAX),
    lock: oneOf(r.lock, LOCK_MODES, 'decor'),
    active: bool(r.active, true),
    flipH: bool(r.flipH, false),
    flipV: bool(r.flipV, false),
    memo: cleanText(r.memo, LIMITS.memo, '', true),
    sceneScope: oneOf(r.sceneScope, SCENE_SCOPES, 'auto'),
    ...(typeof r.role === 'string' && (ROLES as readonly string[]).includes(r.role)
      ? { role: r.role as ItemRole }
      : {}),
  };
}

const RULE_DEFAULT_LABEL_MAX = LIMITS.label;

export function normalizeRules(v: unknown, fallback: readonly RuleEntry[]): RuleEntry[] {
  const list = Array.isArray(v) ? v : [];
  return RULE_KEYS.map((key, i) => {
    const found =
      (list.find((e) => e && typeof e === 'object' && (e as RuleEntry).key === key) as
        | Record<string, unknown>
        | undefined) ?? (list[i] && typeof list[i] === 'object' ? list[i] : undefined);
    const fb = fallback.find((f) => f.key === key) ?? { key, label: '', enabled: true, memo: '' };
    const e = (found ?? {}) as Record<string, unknown>;
    return {
      key,
      label: cleanText(e.label, RULE_DEFAULT_LABEL_MAX, fb.label),
      enabled: bool(e.enabled, fb.enabled),
      memo: found ? cleanText(e.memo, LIMITS.memo, '', true) : fb.memo,
    };
  });
}

/** 一個部件（看不懂的種類、沒有圖的圖片部件回傳 null） */
export function normalizeItem(v: unknown, used: Set<string>): Item | null {
  if (!v || typeof v !== 'object') return null;
  const r = v as Record<string, unknown>;
  const kind = oneOf(r.kind, ITEM_KINDS, 'frame');
  if (r.kind !== kind) return null;
  const image = kind === 'image' ? normalizeImageRef(r.image) : null;
  if (kind === 'image' && !image) return null;
  const b = baseOf(r, used);
  switch (kind) {
    case 'frame':
      return {
        ...b,
        kind,
        style: oneOf(r.style, FRAME_STYLES, 'hairline'),
        hole: bool(r.hole, true),
        folio: bool(r.folio, true),
        folioTop: cleanText(r.folioTop, LIMITS.folio),
        folioBottom: cleanText(r.folioBottom, LIMITS.folio),
      };
    case 'title':
      return {
        ...b,
        kind,
        text: cleanText(r.text, LIMITS.text),
        sub: cleanText(r.sub, LIMITS.sub),
        font: oneOf(r.font, FONT_IDS, 'serif'),
        vertical: bool(r.vertical, false),
        tracking: between(finiteOr(r.tracking, 4), 0, 20),
        align: oneOf(r.align, ['left', 'center', 'right'] as const, 'center'),
        shadow: bool(r.shadow, true),
        stroke: bool(r.stroke, false),
      };
    case 'rules':
      return {
        ...b,
        kind,
        lang: oneOf(r.lang, ['en', 'zh'] as const, 'en'),
        style: oneOf(r.style, RULE_STYLES, 'serif'),
        vertical: bool(r.vertical, false),
        rules: normalizeRules(r.rules, []),
      };
    case 'memo':
      return { ...b, kind, guide: cleanText(r.guide, LIMITS.label) };
    case 'card':
      return {
        ...b,
        kind,
        style: oneOf(r.style, CARD_STYLES, 'glass'),
        label: cleanText(r.label, LIMITS.label),
        sub: cleanText(r.sub, LIMITS.sub),
        opacity: between(finiteOr(r.opacity, 0.85), 0.15, 1),
        radius: between(Math.round(finiteOr(r.radius, 8)), 0, 24),
      };
    case 'standee':
      return {
        ...b,
        kind,
        tag: cleanText(r.tag, LIMITS.label),
        sub: cleanText(r.sub, LIMITS.label),
        style: oneOf(r.style, SLOT_STYLES, 'bracket'),
      };
    case 'mapSlot':
      return {
        ...b,
        kind,
        label: cleanText(r.label, LIMITS.label),
        image: normalizeImageRef(r.image),
      };
    case 'polaroid':
      return {
        ...b,
        kind,
        tone: oneOf(r.tone, PAPER_TONES, 'white'),
        caption: cleanText(r.caption, LIMITS.label),
        date: cleanText(r.date, LIMITS.label),
        tilt: between(Math.round(finiteOr(r.tilt, -2)), -6, 6),
        image: normalizeImageRef(r.image),
      };
    case 'image':
      return {
        ...b,
        kind,
        image: image as ImageRef,
        edited: normalizeImageRef(r.edited),
        opacity: between(finiteOr(r.opacity, 1), 0, 1),
      };
  }
}

/** 資料用到的圖（專案檔、資產庫的整理） */
export function docAssetIds(d: Doc): string[] {
  const ids = new Set<string>();
  const add = (r: ImageRef | null | undefined) => {
    if (r) ids.add(r.id);
  };
  add(d.room.bgPhoto);
  add(d.room.fgPhoto);
  add(d.mapScene.image);
  for (const it of d.items) {
    if (it.kind === 'image') {
      add(it.image);
      add(it.edited);
    } else if (it.kind === 'mapSlot' || it.kind === 'polaroid') add(it.image);
  }
  return [...ids];
}

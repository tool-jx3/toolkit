/**
 * Discord 通話立繪產生器的資料：使用者、外觀預設集、已儲存的組合、目前的組合。
 * 預設值、讀回存檔時的修正（normalizeData），以及清單的增刪規則（規格 F03～F11、F44、F52～F54）。
 * 純函式，不依賴 React 與瀏覽器（單元測試用）。
 */
import { parseDiscordUserId } from '@/ccfolia';
import { normalizeHex } from '@/core/color';
import { isCssColor } from '@/core/css';
import type { FontValue } from '@/core/fonts';
import type { Anchor } from '@/ui';

export type Align = 'left' | 'center' | 'right';
export type BarWidth = 'fit' | 'fill';

/** 由左上到右下（與共用的 AnchorGrid 相同的值） */
export const ANCHOR_IDS: readonly Anchor[] = [
  'top-left',
  'top',
  'top-right',
  'left',
  'center',
  'right',
  'bottom-left',
  'bottom',
  'bottom-right',
];

export type AxisX = 'left' | 'center' | 'right';
export type AxisY = 'top' | 'center' | 'bottom';

/** 錨點的水平與垂直基準 */
export function axesOf(a: Anchor): { x: AxisX; y: AxisY } {
  const i = Math.max(0, ANCHOR_IDS.indexOf(a));
  return {
    x: (['left', 'center', 'right'] as const)[i % 3],
    y: (['top', 'center', 'bottom'] as const)[Math.floor(i / 3)],
  };
}

export interface TachieUser {
  /** Discord 使用者 ID（只有數字） */
  id: string;
  /** 備忘名稱 */
  memo: string;
  /** 畫面上的名字 */
  name: string;
}

export interface NameLabel {
  show: boolean;
  /** 相對於立繪的水平位置（正值往右） */
  x: number;
  /** 相對於立繪的垂直位置（正值往上；從哪個邊算起依錨點） */
  y: number;
  size: number;
  color: string;
  font: FontValue;
  align: Align;
  bold: boolean;
  stroke: boolean;
  strokeWidth: number;
  strokeColor: string;
  bar: boolean;
  barWidth: BarWidth;
  barColor: string;
  /** 0～100 */
  barOpacity: number;
  barRadius: number;
  barPadX: number;
  barPadY: number;
}

export interface Preset {
  id: string;
  name: string;
  /** 圖片存放處的鍵（圖片內容是 data URI 或網址）；沒有圖片時 null */
  image: string | null;
  anchor: Anchor;
  offsetX: number;
  offsetY: number;
  /** 指定寬度 px；null＝原尺寸 */
  width: number | null;
  bounce: boolean;
  bounceHeight: number;
  glow: boolean;
  glowColor: string;
  glowWidth: number;
  blink: boolean;
  /** 週期（毫秒） */
  period: number;
  dim: boolean;
  hideAway: boolean;
  label: NameLabel;
  /**
   * 張嘴的圖（圖片存放處的鍵；2026-12-06 跟進原作的嘴型）。沒有時沒有這個欄位：
   * 沒用嘴型的預設集、存檔與專案檔和以前逐位元組相同。
   */
  mouth?: string;
  /** 每個說話週期張嘴幾次（1～4）；沒有這個欄位＝2 */
  mouthCount?: number;
}

export interface Combo {
  userId: string;
  presetId: string;
}

/**
 * 席位（2026-12-06 跟進原作的「席」）：一個瀏覽器來源＝一個席位。登記幾位候選人（使用者 × 預設集），
 * 通話中的候選人裡排在最上面的那一位顯示在席位的位置；沒有人在通話中時什麼都不顯示。
 */
export interface Seat {
  id: string;
  /** 備忘用的名稱（輸出的開頭說明與下載檔名） */
  name: string;
  /** 席位的位置：誰出現都在這裡（候選人的預設集的位置不用） */
  anchor: Anchor;
  offsetX: number;
  offsetY: number;
  /** 候選人，上面的優先；同一個人只能登記一次 */
  candidates: Combo[];
}

export interface TachieData {
  users: TachieUser[];
  presets: Preset[];
  saved: Combo[];
  /** 第 3 步選中的組合（沒有選或已刪掉時各用清單的第一個） */
  current: { userId: string | null; presetId: string | null };
  /** 席位（第 3 步的「席位（輪替）」）。沒有席位時沒有這個欄位（存檔與專案檔和以前逐位元組相同） */
  seats?: Seat[];
}

export const MIN_PERIOD = 50;
export const MIN_GLOW_WIDTH = 1;
/** 上傳上限 8 MB（1 MB＝10⁶；2026-12-10 和全站的大小統一，以前 × 1024²） */
export const MAX_UPLOAD_BYTES = 8_000_000;
/** 預覽在量到圖片尺寸前暫用的寬度（1920 的 1/5） */
export const PROVISIONAL_WIDTH = 384;
/** 來源（預覽）的基準尺寸 */
export const SOURCE_SIZE = { width: 1920, height: 1080 } as const;

/** 名字的預設字型（裁定：預設用繁中字型） */
export const DEFAULT_LABEL_FONT: FontValue = {
  source: 'google',
  family: 'Noto Sans TC',
  weight: 700,
};

/**
 * 名字標籤的預設值。垂直位置依裁定改成 8（名字框下緣在立繪下緣往上 8px）：
 * 立繪貼著畫面底邊時名字也不會被切掉。其他照規格第 4 節。
 */
export const DEFAULT_LABEL: NameLabel = {
  show: false,
  x: 0,
  y: 8,
  size: 32,
  color: '#ffffff',
  font: DEFAULT_LABEL_FONT,
  align: 'center',
  bold: true,
  stroke: true,
  strokeWidth: 3,
  strokeColor: '#000000',
  bar: false,
  barWidth: 'fit',
  barColor: '#000000',
  barOpacity: 60,
  barRadius: 6,
  barPadX: 12,
  barPadY: 6,
};

/** 新預設集的選項（不含 id、名稱、圖片） */
export const DEFAULT_OPTIONS: Omit<Preset, 'id' | 'name' | 'image'> = {
  anchor: 'bottom-left',
  offsetX: 0,
  offsetY: 0,
  width: null,
  bounce: true,
  bounceHeight: 10,
  glow: true,
  glowColor: '#ffffff',
  glowWidth: 2,
  blink: false,
  period: 750,
  dim: false,
  hideAway: false,
  label: DEFAULT_LABEL,
};

/* ---------- 嘴型（2026-12-06 跟進原作） ---------- */

/** 每個說話週期可以張嘴幾次（原作：動作一次 1～4 次，預設 2） */
export const MOUTH_COUNTS = [1, 2, 3, 4] as const;
export const DEFAULT_MOUTH_COUNT = 2;
/** 閉嘴→張嘴一次最短的時間（毫秒）；算出來比這短時用這個（只有這時候和說話效果對不齊） */
export const MIN_MOUTH_INTERVAL = 50;

const isMouthCount = (v: unknown): v is number =>
  typeof v === 'number' && (MOUTH_COUNTS as readonly number[]).includes(v);

/** 每個週期張嘴幾次（不是 1～4 的整數時當 2） */
export const mouthCountOf = (p: Pick<Preset, 'mouthCount'>): number =>
  isMouthCount(p.mouthCount) ? p.mouthCount : DEFAULT_MOUTH_COUNT;

/**
 * 閉嘴→張嘴一次的時間（毫秒）＝說話效果的週期（輸出的整數毫秒）÷ 次數，至少 50。
 * 除不盡時不四捨五入到整數（和說話效果一起開始，整除才不會越差越多）。
 */
export const mouthStepMs = (p: Pick<Preset, 'period' | 'mouthCount'>): number =>
  Math.max(MIN_MOUTH_INTERVAL, Math.round(Math.max(1, p.period)) / mouthCountOf(p));

/* ---------- 席位（2026-12-06 跟進原作） ---------- */

export function createSeat(id = newId()): Seat {
  return { id, name: '', anchor: 'bottom-left', offsetX: 0, offsetY: 0, candidates: [] };
}

/** 候選人用的預設集：位置換成席位的；「不在頻道時隱藏」不用（席位本來就只顯示通話中的人） */
export function presetInSeat(
  p: Preset,
  seat: Pick<Seat, 'anchor' | 'offsetX' | 'offsetY'>,
): Preset {
  return {
    ...p,
    anchor: seat.anchor,
    offsetX: seat.offsetX,
    offsetY: seat.offsetY,
    hideAway: false,
  };
}

/** 這個人已經是這個席位的候選人了嗎（同一個人只能登記一次） */
export const seatHasUser = (seat: Pick<Seat, 'candidates'>, userId: string): boolean =>
  seat.candidates.some((c) => c.userId === userId);

/** 席位清單（沒有時是空陣列） */
export const seatsOf = (data: Pick<TachieData, 'seats'>): Seat[] => data.seats ?? [];

/** 編輯中的席位：沒有選或已刪掉時用第一個 */
export const effectiveSeat = (data: Pick<TachieData, 'seats'>, id: string | null | undefined) =>
  seatsOf(data).find((s) => s.id === id) ?? seatsOf(data)[0] ?? null;

/** 用到這個人／這個預設集的席位（刪除確認用） */
export const seatsOfUser = (data: Pick<TachieData, 'seats'>, id: string): Seat[] =>
  seatsOf(data).filter((s) => s.candidates.some((c) => c.userId === id));
export const seatsOfPreset = (data: Pick<TachieData, 'seats'>, id: string): Seat[] =>
  seatsOf(data).filter((s) => s.candidates.some((c) => c.presetId === id));

export const DEFAULT_DATA: TachieData = {
  users: [],
  presets: [],
  saved: [],
  current: { userId: null, presetId: null },
};

/** 不重複的 id（預設集、圖片） */
export function newId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
      return crypto.randomUUID();
  } catch {
    /* 不支援時改用時間＋亂數 */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createPreset(id = newId()): Preset {
  return { id, name: '', image: null, ...structuredCloneSafe(DEFAULT_OPTIONS) };
}

function structuredCloneSafe<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/* ---------- 讀回存檔、開啟專案檔時的修正 ---------- */

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const finite = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const atLeast = (v: unknown, min: number, fallback: number): number =>
  Math.max(min, finite(v, fallback));
const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

/** 顏色：合格的寫法轉成小寫 #rrggbb（或 #rrggbbaa）；不合格時改白色（規格 5.） */
export function normalizeColor(v: unknown): string {
  const s = str(v).trim();
  return isCssColor(s) ? normalizeHex(s, '#ffffff') : '#ffffff';
}

function normalizeFont(v: unknown): FontValue {
  if (!isObj(v)) return { ...DEFAULT_LABEL_FONT };
  const source = oneOf(v.source, ['google', 'local', 'upload'] as const, 'google');
  return {
    /* 上傳字型 CSS 用不到（OBS 拿不到使用者的檔案），改成電腦字型 */
    source: source === 'upload' ? 'local' : source,
    family: str(v.family, DEFAULT_LABEL_FONT.family),
    weight: finite(v.weight, DEFAULT_LABEL_FONT.weight),
  };
}

function normalizeLabel(v: unknown): NameLabel {
  const o = isObj(v) ? v : {};
  const d = DEFAULT_LABEL;
  return {
    show: bool(o.show, d.show),
    x: finite(o.x, d.x),
    y: finite(o.y, d.y),
    size: finite(o.size, d.size),
    color: o.color === undefined ? d.color : normalizeColor(o.color),
    font: normalizeFont(o.font),
    align: oneOf(o.align, ['left', 'center', 'right'] as const, d.align),
    bold: bool(o.bold, d.bold),
    stroke: bool(o.stroke, d.stroke),
    strokeWidth: atLeast(o.strokeWidth, 0, d.strokeWidth),
    strokeColor: o.strokeColor === undefined ? d.strokeColor : normalizeColor(o.strokeColor),
    bar: bool(o.bar, d.bar),
    barWidth: oneOf(o.barWidth, ['fit', 'fill'] as const, d.barWidth),
    barColor: o.barColor === undefined ? d.barColor : normalizeColor(o.barColor),
    barOpacity: Math.min(100, atLeast(o.barOpacity, 0, d.barOpacity)),
    barRadius: atLeast(o.barRadius, 0, d.barRadius),
    barPadX: atLeast(o.barPadX, 0, d.barPadX),
    barPadY: atLeast(o.barPadY, 0, d.barPadY),
  };
}

/** 寬度：空白、0 以下、不是數字＝原尺寸（null） */
export function normalizeWidth(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;
}

export function normalizePreset(v: unknown, id?: string): Preset {
  const o = isObj(v) ? v : {};
  const d = DEFAULT_OPTIONS;
  return {
    id: str(o.id) || id || newId(),
    name: str(o.name),
    image: typeof o.image === 'string' && o.image ? o.image : null,
    anchor: oneOf(o.anchor, ANCHOR_IDS, d.anchor),
    offsetX: finite(o.offsetX, d.offsetX),
    offsetY: finite(o.offsetY, d.offsetY),
    width: normalizeWidth(o.width),
    bounce: bool(o.bounce, d.bounce),
    bounceHeight: atLeast(o.bounceHeight, 0, d.bounceHeight),
    glow: bool(o.glow, d.glow),
    glowColor: o.glowColor === undefined ? d.glowColor : normalizeColor(o.glowColor),
    glowWidth: atLeast(o.glowWidth, MIN_GLOW_WIDTH, d.glowWidth),
    blink: bool(o.blink, d.blink),
    period: atLeast(o.period, MIN_PERIOD, d.period),
    dim: bool(o.dim, d.dim),
    hideAway: bool(o.hideAway, d.hideAway),
    label: normalizeLabel(o.label),
    /* 嘴型：有才加欄位（沒用嘴型的預設集和以前逐位元組相同） */
    ...(typeof o.mouth === 'string' && o.mouth ? { mouth: o.mouth } : {}),
    ...(isMouthCount(o.mouthCount) ? { mouthCount: o.mouthCount } : {}),
  };
}

/** 讀回的席位：位置不合格時用左下、0；候選人只留使用者與預設集都還在的，同一個人只留第一筆 */
export function readSeat(
  v: unknown,
  users: readonly TachieUser[],
  presets: readonly Preset[],
): Seat | null {
  if (!isObj(v)) return null;
  const candidates: Combo[] = [];
  for (const c of Array.isArray(v.candidates) ? v.candidates : []) {
    if (!isObj(c)) continue;
    const userId = str(c.userId);
    const presetId = str(c.presetId);
    if (!users.some((u) => u.id === userId) || !presets.some((p) => p.id === presetId)) continue;
    if (candidates.some((x) => x.userId === userId)) continue;
    candidates.push({ userId, presetId });
  }
  return {
    id: str(v.id) || newId(),
    name: str(v.name),
    anchor: oneOf(v.anchor, ANCHOR_IDS, 'bottom-left'),
    offsetX: finite(v.offsetX, 0),
    offsetY: finite(v.offsetY, 0),
    candidates,
  };
}

/**
 * 存檔（或專案檔）→ 可以安全使用的資料：ID 只留數字、同一個 ID 只留最後一筆、數值夾到範圍內、
 * 顏色不合格改白色、已儲存的組合只留兩邊都還在的、目前的選擇找不到時清掉。
 */
export function normalizeData(raw: unknown): TachieData {
  const o = isObj(raw) ? raw : {};
  const users: TachieUser[] = [];
  for (const u of Array.isArray(o.users) ? o.users : []) {
    if (!isObj(u)) continue;
    const id = parseDiscordUserId(str(u.id) || (typeof u.id === 'number' ? String(u.id) : ''));
    if (!id) continue;
    const at = users.findIndex((x) => x.id === id);
    if (at >= 0) users.splice(at, 1);
    users.push({ id, memo: str(u.memo).trim(), name: str(u.name) });
  }
  const presets: Preset[] = [];
  for (const p of Array.isArray(o.presets) ? o.presets : []) {
    if (!isObj(p)) continue;
    const n = normalizePreset(p);
    if (presets.some((x) => x.id === n.id)) n.id = newId();
    presets.push(n);
  }
  const saved: Combo[] = [];
  for (const c of Array.isArray(o.saved) ? o.saved : []) {
    if (!isObj(c)) continue;
    const userId = str(c.userId);
    const presetId = str(c.presetId);
    if (!users.some((u) => u.id === userId) || !presets.some((p) => p.id === presetId)) continue;
    if (saved.some((s) => s.userId === userId && s.presetId === presetId)) continue;
    saved.push({ userId, presetId });
  }
  const cur = isObj(o.current) ? o.current : {};
  const userId = str(cur.userId);
  const presetId = str(cur.presetId);
  const seats: Seat[] = [];
  for (const s of Array.isArray(o.seats) ? o.seats : []) {
    const n = readSeat(s, users, presets);
    if (!n) continue;
    if (seats.some((x) => x.id === n.id)) n.id = newId();
    seats.push(n);
  }
  return {
    users,
    presets,
    saved,
    current: {
      userId: users.some((u) => u.id === userId) ? userId : null,
      presetId: presets.some((p) => p.id === presetId) ? presetId : null,
    },
    /* 沒有席位時不加欄位（存檔與專案檔和以前逐位元組相同） */
    ...(seats.length ? { seats } : {}),
  };
}

/* ---------- 使用者 ---------- */

export interface AddUserResult {
  data: TachieData;
  /** 去掉非數字後是空的 */
  error: boolean;
  /** 這個 ID 已經有了（取代並移到最後） */
  replaced: boolean;
  user: TachieUser | null;
}

/**
 * 新增使用者（F03、F04）：ID 去掉所有非數字字元，空的就是錯誤；名稱去掉前後空白。
 * 同一個 ID 再新增時取代原本那一筆並移到最後（用到他的已儲存組合保留）。
 */
export function addUser(
  data: TachieData,
  input: { id: string; memo: string; name: string },
): AddUserResult {
  const id = parseDiscordUserId(input.id);
  if (!id) return { data, error: true, replaced: false, user: null };
  const user: TachieUser = { id, memo: input.memo.trim(), name: input.name.trim() };
  const replaced = data.users.some((u) => u.id === id);
  return {
    data: { ...data, users: [...data.users.filter((u) => u.id !== id), user] },
    error: false,
    replaced,
    user,
  };
}

/** 席位裡拿掉符合條件的候選人（沒有席位時不加欄位） */
function dropCandidates(data: TachieData, drop: (c: Combo) => boolean): Pick<TachieData, 'seats'> {
  if (!data.seats) return {};
  return {
    seats: data.seats.map((s) =>
      s.candidates.some(drop) ? { ...s, candidates: s.candidates.filter((c) => !drop(c)) } : s,
    ),
  };
}

/** 刪除使用者（F06）：連帶刪掉用到他的已儲存組合與席位的候選人 */
export function removeUser(data: TachieData, id: string): TachieData {
  return {
    ...data,
    users: data.users.filter((u) => u.id !== id),
    saved: data.saved.filter((s) => s.userId !== id),
    current: data.current.userId === id ? { ...data.current, userId: null } : data.current,
    ...dropCandidates(data, (c) => c.userId === id),
  };
}

/* ---------- 預設集 ---------- */

/** 刪除預設集（F09）：連帶刪掉用到它的已儲存組合與席位的候選人 */
export function removePreset(data: TachieData, id: string): TachieData {
  return {
    ...data,
    presets: data.presets.filter((p) => p.id !== id),
    saved: data.saved.filter((s) => s.presetId !== id),
    current: data.current.presetId === id ? { ...data.current, presetId: null } : data.current,
    ...dropCandidates(data, (c) => c.presetId === id),
  };
}

/** 選項恢復預設（F44）：保留 id、名稱與圖片（張嘴的圖也是圖片，保留；張嘴次數回到預設） */
export function resetPresetOptions(p: Preset): Preset {
  return {
    id: p.id,
    name: p.name,
    image: p.image,
    ...structuredCloneSafe(DEFAULT_OPTIONS),
    ...(p.mouth ? { mouth: p.mouth } : {}),
  };
}

/* ---------- 組合 ---------- */

/** 第 3 步實際用的組合：沒有選或選的已被刪掉時，各自用清單的第一個（F52） */
export function effectiveCombo(data: TachieData): {
  user: TachieUser | null;
  preset: Preset | null;
} {
  const user = data.users.find((u) => u.id === data.current.userId) ?? data.users[0] ?? null;
  const preset =
    data.presets.find((p) => p.id === data.current.presetId) ?? data.presets[0] ?? null;
  return { user, preset };
}

export const sameCombo = (a: Combo, b: Combo): boolean =>
  a.userId === b.userId && a.presetId === b.presetId;

/** 儲存目前的組合（F53）；已經存過時不變 */
export function saveCombo(data: TachieData): TachieData {
  const { user, preset } = effectiveCombo(data);
  if (!user || !preset) return data;
  const combo = { userId: user.id, presetId: preset.id };
  if (data.saved.some((s) => sameCombo(s, combo))) return data;
  return { ...data, saved: [...data.saved, combo] };
}

export const comboKey = (c: Combo): string => `${c.userId}\u0000${c.presetId}`;

/** 用到這個人／這個預設集的已儲存組合 */
export const combosOfUser = (data: TachieData, id: string): Combo[] =>
  data.saved.filter((s) => s.userId === id);
export const combosOfPreset = (data: TachieData, id: string): Combo[] =>
  data.saved.filter((s) => s.presetId === id);

/* ---------- 顯示用的名稱 ---------- */

/** 使用者的備忘名稱（空白時 null） */
export const memoOf = (u: TachieUser | null | undefined): string | null =>
  u?.memo.trim() ? u.memo.trim() : null;

/** 「備忘名稱（ID）」，沒有名稱時只有 ID（下拉選單、CSS 註解） */
export function userLabel(u: TachieUser): string {
  const memo = memoOf(u);
  return memo ? `${memo}（${u.id}）` : u.id;
}

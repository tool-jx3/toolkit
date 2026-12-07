/**
 * 證據資料（2026-12-07，規格 1.8～1.16；功能參考 KIIN「探索ハンドアウト・証拠資料制作スタジオ」）的資料與規則：
 * 證據小物、紙張老化、古文書・手記與報紙直書的欄位、簡訊的演出、撕碎、現場桌面。
 *
 * 每一種都是一張線索道具（Handout）的選填欄位：**沒用過的那一張沒有這些欄位**，存檔、專案檔、輸出都和以前逐位元組相同。
 * 座標與大小是畫面 px（＝匯出 1 倍的像素）。
 */
import { multiLine, normalizeColor, normalizeSeed, num, obj, oneLine, pick } from './norm';

/* ---------- 三種狀態（預覽與匯出的選項，不存進專案） ---------- */

export const VIEW_STATES = ['found', 'uv', 'decoded'] as const;
export type ViewState = (typeof VIEW_STATES)[number];

/* ---------- 證據小物 ---------- */

export const MARK_KINDS = [
  'redact',
  'circle',
  'line',
  'cross',
  'stamp',
  'note',
  'blood',
  'tape',
  'uvink',
  'uvseal',
] as const;
export type MarkKind = (typeof MARK_KINDS)[number];

/** 加的按鈕（擦掉的血跡＝血跡打開「擦掉了」） */
export const MARK_ADDS = [
  'redact',
  'circle',
  'line',
  'cross',
  'stamp',
  'note',
  'blood',
  'wiped',
  'tape',
  'uvink',
  'uvseal',
] as const;
export type MarkAdd = (typeof MARK_ADDS)[number];

export interface Mark {
  id: string;
  kind: MarkKind;
  /** 中心（畫面 px） */
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** 角度（度，順時針，−180～180） */
  rot: number;
  color: string;
  /** 印章、便利貼、隱形墨水、UV 印章的字 */
  text: string;
  /** 形狀的亂數（血跡、筆觸）；複製時照舊，所以複本長得一樣 */
  seed: number;
  /** 血跡：擦掉了（平常看不到，UV 下發光） */
  wiped?: boolean;
  /** 塗黑條：解讀後照舊（預設解讀後拿掉） */
  keep?: boolean;
}

export interface MarkDefault {
  w: number;
  h: number;
  color: string;
  text: string;
}

export const MARK_DEFAULTS: Record<MarkKind, MarkDefault> = {
  redact: { w: 140, h: 22, color: '#141414', text: '' },
  circle: { w: 128, h: 60, color: '#c62a1f', text: '' },
  line: { w: 150, h: 12, color: '#c62a1f', text: '' },
  cross: { w: 60, h: 60, color: '#c62a1f', text: '' },
  stamp: { w: 150, h: 60, color: '#b0241b', text: '證物' },
  note: { w: 150, h: 112, color: '#f7e27c', text: '待確認' },
  blood: { w: 110, h: 100, color: '#6d1010', text: '' },
  tape: { w: 160, h: 36, color: '#e8ddbf', text: '' },
  uvink: { w: 210, h: 72, color: '#5ff2ff', text: '鑰匙在鐘裡' },
  uvseal: { w: 150, h: 150, color: '#7df3ff', text: '' },
};

/** 有字的種類 */
export const MARK_HAS_TEXT: ReadonlySet<MarkKind> = new Set(['stamp', 'note', 'uvink', 'uvseal']);
/** 只在 UV 下看得到的種類（血跡另外看「擦掉了」） */
export const MARK_UV_ONLY: ReadonlySet<MarkKind> = new Set(['uvink', 'uvseal']);

export const MARK_MAX = 40;
export const MARK_TEXT_MAX = 200;
export const MARK_SIZE_RANGE = { min: 12, max: 2400 } as const;
/** 新加的往右下錯開 */
export const MARK_STAGGER = 12;

let markSeq = 0;
export function newMarkId(taken: Iterable<string> = []): string {
  const used = new Set(taken);
  for (;;) {
    markSeq = (markSeq + 1) % 1_000_000;
    const id = `m${Date.now().toString(36)}${markSeq.toString(36)}`;
    if (!used.has(id)) return id;
  }
}

/** 新的一個（放在中央，已經有 n 個時往右下錯開） */
export function newMark(
  add: MarkAdd,
  size: { width: number; height: number },
  existing: readonly Mark[],
  seed: number,
): Mark {
  const kind: MarkKind = add === 'wiped' ? 'blood' : add;
  const d = MARK_DEFAULTS[kind];
  const k = existing.length % 10;
  const w = Math.min(d.w, Math.max(MARK_SIZE_RANGE.min, size.width - 24));
  const h = Math.round((d.h * w) / d.w);
  return {
    id: newMarkId(existing.map((m) => m.id)),
    kind,
    cx: Math.round(size.width / 2 + k * MARK_STAGGER),
    cy: Math.round(size.height / 2 + k * MARK_STAGGER),
    w,
    h,
    rot: kind === 'stamp' ? -8 : kind === 'note' ? 3 : 0,
    color: d.color,
    text: d.text,
    seed,
    ...(add === 'wiped' ? { wiped: true } : {}),
  };
}

/** 角度夾回 −180～180 */
export const normalizeRot = (deg: number): number => {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return Math.round(d * 10) / 10;
};

export function normalizeMark(raw: unknown, id: string): Mark | null {
  const o = obj(raw);
  if (!MARK_KINDS.includes(o.kind as MarkKind)) return null;
  const kind = o.kind as MarkKind;
  const d = MARK_DEFAULTS[kind];
  const out: Mark = {
    id,
    kind,
    cx: Math.round(num(o.cx, 192, -4800, 7200) * 10) / 10,
    cy: Math.round(num(o.cy, 264, -4800, 7200) * 10) / 10,
    w: Math.round(num(o.w, d.w, MARK_SIZE_RANGE.min, MARK_SIZE_RANGE.max) * 10) / 10,
    h: Math.round(num(o.h, d.h, MARK_SIZE_RANGE.min, MARK_SIZE_RANGE.max) * 10) / 10,
    rot: normalizeRot(num(o.rot, 0, -1e6, 1e6)),
    color: normalizeColor(o.color, d.color),
    text: MARK_HAS_TEXT.has(kind) ? multiLine(o.text, MARK_TEXT_MAX) : '',
    seed: normalizeSeed(o.seed),
  };
  if (kind === 'blood' && o.wiped === true) out.wiped = true;
  if (kind === 'redact' && o.keep === true) out.keep = true;
  return out;
}

export function normalizeMarks(raw: unknown): Mark[] {
  if (!Array.isArray(raw)) return [];
  const used = new Set<string>();
  const out: Mark[] = [];
  for (const it of raw.slice(0, MARK_MAX)) {
    const rid = obj(it).id;
    const id =
      typeof rid === 'string' && /^[\w-]{1,40}$/.test(rid) && !used.has(rid)
        ? rid
        : newMarkId(used);
    const m = normalizeMark(it, id);
    if (m) {
      used.add(id);
      out.push(m);
    }
  }
  return out;
}

/** 這個小物在這個狀態看得到嗎 */
export function markVisible(m: Mark, state: ViewState): boolean {
  if (MARK_UV_ONLY.has(m.kind)) return state === 'uv';
  if (m.kind === 'blood' && m.wiped) return state === 'uv';
  if (m.kind === 'redact' && state === 'decoded' && !m.keep) return false;
  return true;
}

/** 一般的畫法要不要畫（UV 下發光的部分另外畫）：隱形墨水、UV 印章、擦掉的血跡一律不畫；解讀後拿掉塗黑條 */
export function markDrawn(m: Mark, state: ViewState): boolean {
  if (MARK_UV_ONLY.has(m.kind)) return false;
  if (m.kind === 'blood' && m.wiped) return false;
  if (m.kind === 'redact' && state === 'decoded' && !m.keep) return false;
  return true;
}

/** UV 下會發光的 */
export const markGlows = (m: Mark): boolean => MARK_UV_ONLY.has(m.kind) || m.kind === 'blood';

/* ---------- 紙張老化 ---------- */

export const FOLDS = ['none', 'half', 'cross'] as const;
export type Fold = (typeof FOLDS)[number];

export interface Aging {
  /** 焦邊（周圍燒黃） */
  burn: number;
  /** 污漬斑點 */
  stains: number;
  /** 邊緣破損 */
  edges: number;
  /** 墨水剝落與掠過 */
  wear: number;
  /** 捲曲的陰影 */
  curl: number;
  fold: Fold;
  seed: number;
}

export const AGING_KEYS = ['burn', 'stains', 'edges', 'wear', 'curl'] as const;
export type AgingKey = (typeof AGING_KEYS)[number];

export const newAging = (): Aging => ({
  burn: 0,
  stains: 0,
  edges: 0,
  wear: 0,
  curl: 0,
  fold: 'none',
  seed: 1,
});

export function normalizeAging(raw: unknown): Aging {
  const o = obj(raw);
  const out = newAging();
  for (const k of AGING_KEYS) out[k] = Math.round(num(o[k], 0, 0, 100));
  out.fold = pick(FOLDS, o.fold, 'none');
  out.seed = normalizeSeed(o.seed);
  return out;
}

/** 老化有沒有要畫的東西 */
export const agingActive = (a: Aging | undefined): a is Aging =>
  !!a && (AGING_KEYS.some((k) => a[k] > 0) || a.fold !== 'none');

/* ---------- 古文書・手記 ---------- */

export const DOC_RULES = ['none', 'emboss', 'lined', 'grid'] as const;
export type DocRule = (typeof DOC_RULES)[number];

export interface DocFields {
  /** 編號標籤 */
  tag: string;
  date: string;
  /** 署名 */
  signature: string;
  rule: DocRule;
  /** 朱字（首字裝飾、落款） */
  rubric: boolean;
}

export const DOC_TEXT_MAX = 80;

export const newDocFields = (): DocFields => ({
  tag: '',
  date: '',
  signature: '',
  rule: 'none',
  rubric: true,
});

export function normalizeDoc(raw: unknown): DocFields {
  const o = obj(raw);
  return {
    tag: oneLine(o.tag, DOC_TEXT_MAX),
    date: oneLine(o.date, DOC_TEXT_MAX),
    signature: oneLine(o.signature, DOC_TEXT_MAX),
    rule: pick(DOC_RULES, o.rule, 'none'),
    rubric: o.rubric !== false,
  };
}

/* ---------- 報紙直書 ---------- */

/** 沒有附圖時照片位置的剪影（2026-12-07 補充，規格 F80）：不畫、人形、現場 */
export const NEWS_FIGURES = ['none', 'person', 'scene'] as const;
export type NewsFigure = (typeof NEWS_FIGURES)[number];

export interface NewsFields {
  /** 小標 */
  subhead: string;
  /** 照片說明 */
  caption: string;
  /** 號數・版面（2026-12-07 補充；只在填過時有，橫書與直書都畫在日期列） */
  issue?: string;
  /** 沒有附圖時照片位置的剪影（2026-12-07 補充；只在動過時有，沒有＝不畫） */
  figure?: NewsFigure;
}

export const NEWS_TEXT_MAX = 120;

export const newNewsFields = (): NewsFields => ({ subhead: '', caption: '' });

export function normalizeNews(raw: unknown): NewsFields {
  const o = obj(raw);
  /* 2026-12-07 補充的兩欄：存檔裡有、而且不是預設（空白、不畫）才有（沒有的那一張和以前逐位元組相同） */
  const issue = typeof o.issue === 'string' ? oneLine(o.issue, NEWS_TEXT_MAX) : '';
  const figure = pick(NEWS_FIGURES, o.figure, 'none');
  return {
    subhead: oneLine(o.subhead, NEWS_TEXT_MAX),
    caption: oneLine(o.caption, NEWS_TEXT_MAX),
    ...(issue ? { issue } : {}),
    ...(figure !== 'none' ? { figure } : {}),
  };
}

/** 這一張的剪影（沒有附圖、而且打開剪影時；不畫時 null） */
export const newsFigure = (n: NewsFields | undefined): Exclude<NewsFigure, 'none'> | null =>
  n?.figure && n.figure !== 'none' ? n.figure : null;

/* ---------- 簡訊的演出 ---------- */

export const CHAT_SIDES = ['other', 'self', 'system'] as const;
export type ChatSide = (typeof CHAT_SIDES)[number];
export const CHAT_SIGNALS = ['full', 'low', 'none'] as const;
export type ChatSignal = (typeof CHAT_SIGNALS)[number];
export const CHAT_SCREENS = ['light', 'dark', 'cipher'] as const;
export type ChatScreen = (typeof CHAT_SCREENS)[number];

export interface ChatMessage {
  id: string;
  side: ChatSide;
  /** 發送者名字（對方） */
  name: string;
  /** 頭像色（對方） */
  color: string;
  text: string;
  time: string;
  /** 已讀（自己） */
  read: boolean;
  /** 收回了 */
  recalled: boolean;
  /** 損壞（發現時顯示亂碼） */
  corrupt: boolean;
  /** 亂碼（空白時自動產生） */
  garbled: string;
}

export interface ChatSettings {
  /** 副標（對話對象下面的小字） */
  sub: string;
  /** 狀態列的時間 */
  time: string;
  signal: ChatSignal;
  /** 電量 % */
  battery: number;
  /** 輸入欄的文字（空白時不畫輸入欄） */
  input: string;
  screen: ChatScreen;
  /** 手機外框 */
  frame: boolean;
  /** 畫面裂痕 */
  crack: number;
  /** 液晶雜訊 */
  noise: number;
  seed: number;
  /** 逐則編輯 */
  list: boolean;
  messages: ChatMessage[];
}

export const CHAT_TEXT_MAX = 80;
export const CHAT_MSG_MAX = 60;
export const CHAT_MSG_TEXT_MAX = 500;
export const CHAT_NAME_MAX = 40;
export const CHAT_TIME_MAX = 20;
export const BATTERY_RANGE = { min: 1, max: 100 } as const;
export const DEFAULT_AVATAR = '#5b6b82';

export const newChatSettings = (): ChatSettings => ({
  sub: '',
  time: '',
  signal: 'full',
  battery: 80,
  input: '',
  screen: 'light',
  frame: true,
  crack: 0,
  noise: 0,
  seed: 1,
  list: false,
  messages: [],
});

let msgSeq = 0;
export function newMessageId(taken: Iterable<string> = []): string {
  const used = new Set(taken);
  for (;;) {
    msgSeq = (msgSeq + 1) % 1_000_000;
    const id = `c${Date.now().toString(36)}${msgSeq.toString(36)}`;
    if (!used.has(id)) return id;
  }
}

export const newMessage = (id: string, side: ChatSide = 'other', text = ''): ChatMessage => ({
  id,
  side,
  name: '',
  color: DEFAULT_AVATAR,
  text,
  time: '',
  read: false,
  recalled: false,
  corrupt: false,
  garbled: '',
});

export function cleanMessage(raw: unknown, id: string): ChatMessage {
  const o = obj(raw);
  return {
    id,
    side: pick(CHAT_SIDES, o.side, 'other'),
    name: oneLine(o.name, CHAT_NAME_MAX),
    color: normalizeColor(o.color, DEFAULT_AVATAR),
    text: multiLine(o.text, CHAT_MSG_TEXT_MAX),
    time: oneLine(o.time, CHAT_TIME_MAX),
    read: o.read === true,
    recalled: o.recalled === true,
    corrupt: o.corrupt === true,
    garbled: multiLine(o.garbled, CHAT_MSG_TEXT_MAX),
  };
}

export function normalizeChat(raw: unknown): ChatSettings {
  const o = obj(raw);
  const used = new Set<string>();
  const messages: ChatMessage[] = [];
  for (const it of Array.isArray(o.messages) ? o.messages.slice(0, CHAT_MSG_MAX) : []) {
    const rid = obj(it).id;
    const id =
      typeof rid === 'string' && /^[\w-]{1,40}$/.test(rid) && !used.has(rid)
        ? rid
        : newMessageId(used);
    used.add(id);
    messages.push(cleanMessage(it, id));
  }
  return {
    sub: oneLine(o.sub, CHAT_TEXT_MAX),
    time: oneLine(o.time, CHAT_TEXT_MAX),
    signal: pick(CHAT_SIGNALS, o.signal, 'full'),
    battery: Math.round(num(o.battery, 80, BATTERY_RANGE.min, BATTERY_RANGE.max)),
    input: oneLine(o.input, CHAT_TEXT_MAX),
    screen: pick(CHAT_SCREENS, o.screen, 'light'),
    frame: o.frame !== false,
    crack: Math.round(num(o.crack, 0, 0, 100)),
    noise: Math.round(num(o.noise, 0, 0, 100)),
    seed: normalizeSeed(o.seed),
    list: o.list === true,
    messages,
  };
}

/* ---------- 撕碎與碎紙 ---------- */

export const TEAR_MODES = ['none', 'h2', 'v2', 'diag3', 'cross4', 'shred'] as const;
export type TearMode = (typeof TEAR_MODES)[number];

/** 散開時拖過的一片（2026-12-07 補充，規格 F76）：第幾片（0 起）、從照間距排好的位置再挪多少（畫面 px，整數） */
export interface PieceOffset {
  index: number;
  dx: number;
  dy: number;
}

export interface TearSettings {
  mode: TearMode;
  /** 碎紙機的條數 */
  strips: number;
  /** 裂口的粗糙度 */
  rough: number;
  /** 散開的間距（畫面 px） */
  gap: number;
  /** 散開時隨機傾斜 */
  tilt: boolean;
  seed: number;
  /** 散開時拖過的碎片（只在拖過時有；依 index 排序，沒挪的不記） */
  moved?: PieceOffset[];
}

export const STRIPS_RANGE = { min: 4, max: 8 } as const;
export const GAP_RANGE = { min: 8, max: 72 } as const;
/** 拖過的位移的範圍（畫面 px；介面上再夾在 ±寬、±高） */
export const PIECE_OFFSET_MAX = 2400;
/** 最多幾片（碎紙機 8 條） */
export const PIECES_MAX = 8;

/** 拖過的碎片的整理：index 0～7 的整數、位移取整數夾在 ±2400、同一片只留第一筆、(0, 0) 不記；依 index 排序 */
export function normalizeMoved(raw: unknown): PieceOffset[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const out: PieceOffset[] = [];
  for (const it of raw.slice(0, 64)) {
    const o = obj(it);
    const index =
      typeof o.index === 'number' && Number.isFinite(o.index) ? Math.round(o.index) : -1;
    if (index < 0 || index >= PIECES_MAX || seen.has(index)) continue;
    const dx = Math.round(num(o.dx, 0, -PIECE_OFFSET_MAX, PIECE_OFFSET_MAX));
    const dy = Math.round(num(o.dy, 0, -PIECE_OFFSET_MAX, PIECE_OFFSET_MAX));
    seen.add(index);
    if (dx || dy) out.push({ index, dx, dy });
  }
  return out.sort((a, b) => a.index - b.index);
}

/** 第 index 片拖過的位移（沒拖過時 0, 0） */
export const pieceOffset = (
  t: TearSettings | undefined,
  index: number,
): { dx: number; dy: number } => {
  const m = t?.moved?.find((x) => x.index === index);
  return m ? { dx: m.dx, dy: m.dy } : { dx: 0, dy: 0 };
};

/** 設定第 index 片的位移（(0, 0) 時拿掉；清單空了就拿掉整個欄位） */
export function setPieceOffset(t: TearSettings, index: number, dx: number, dy: number): void {
  const list = (t.moved ?? []).filter((x) => x.index !== index);
  if (dx || dy) list.push({ index, dx: Math.round(dx), dy: Math.round(dy) });
  list.sort((a, b) => a.index - b.index);
  if (list.length) t.moved = list;
  else delete t.moved;
}

export const newTear = (): TearSettings => ({
  mode: 'none',
  strips: 6,
  rough: 50,
  gap: 28,
  tilt: true,
  seed: 1,
});

/** 這種撕法有幾片（不撕＝0；碎紙機＝條數） */
export const tearCount = (mode: TearMode, strips: number): number =>
  mode === 'none'
    ? 0
    : mode === 'h2' || mode === 'v2'
      ? 2
      : mode === 'diag3'
        ? 3
        : mode === 'cross4'
          ? 4
          : strips;

export function normalizeTear(raw: unknown): TearSettings {
  const o = obj(raw);
  const mode = pick(TEAR_MODES, o.mode, 'none');
  const strips = Math.round(num(o.strips, 6, STRIPS_RANGE.min, STRIPS_RANGE.max));
  /* 2026-12-07 補充：拖過的碎片（沒拖過的沒有這個欄位）；不撕時、超過這種撕法的片數的丟掉（驗證後修正） */
  const count = tearCount(mode, strips);
  const moved = normalizeMoved(o.moved).filter((m) => m.index < count);
  return {
    mode,
    strips,
    rough: Math.round(num(o.rough, 50, 0, 100)),
    gap: Math.round(num(o.gap, 28, GAP_RANGE.min, GAP_RANGE.max)),
    tilt: o.tilt !== false,
    seed: normalizeSeed(o.seed),
    ...(moved.length ? { moved } : {}),
  };
}

export const tearActive = (t: TearSettings | undefined): t is TearSettings =>
  !!t && t.mode !== 'none';

/* ---------- 現場桌面 ---------- */

export const DESK_KINDS = ['none', 'wood', 'mat', 'folder'] as const;
export type DeskKind = (typeof DESK_KINDS)[number];

export interface DeskSettings {
  kind: DeskKind;
  /** 加小物 */
  props: boolean;
  seed: number;
}

export const newDesk = (): DeskSettings => ({ kind: 'none', props: true, seed: 1 });

export function normalizeDesk(raw: unknown): DeskSettings {
  const o = obj(raw);
  return {
    kind: pick(DESK_KINDS, o.kind, 'none'),
    props: o.props !== false,
    seed: normalizeSeed(o.seed),
  };
}

export const deskActive = (d: DeskSettings | undefined): d is DeskSettings =>
  !!d && d.kind !== 'none';

/** 桌面四周的留邊：道具長邊的 16%（48～240 px） */
export const deskMargin = (w: number, h: number): number =>
  Math.min(240, Math.max(48, Math.round(Math.max(w, h) * 0.16)));

/* ---------- 其他 ---------- */

/** 本文欄的字：亂碼（損壞的訊息沒有自己寫亂碼時用） */
const GARBLE = '■□▓▒░◆◇※＃％＆＊？！';

/** 自動的亂碼：保留空白與換行，其餘依種子換成方塊與符號（約一半），同一段字每次一樣 */
export function autoGarble(text: string, seed: number): string {
  let s = (seed * 2654435761) >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from(text)
    .map((ch) => {
      if (ch === ' ' || ch === '\n' || ch === '　') return ch;
      const r = next();
      return r < 0.55 ? GARBLE[Math.floor(next() * GARBLE.length)] : ch;
    })
    .join('');
}

/** 字串的雜湊（亂碼的種子：同一段字每次一樣） */
export function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 損壞訊息的亂碼（自己寫的優先） */
export const garbledOf = (m: Pick<ChatMessage, 'garbled' | 'text'>): string =>
  m.garbled.trim() ? m.garbled : autoGarble(m.text, hashText(m.text));

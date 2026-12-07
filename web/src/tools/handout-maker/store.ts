/**
 * 狀態與動作：
 * - useDoc：道具清單（每一張的全部設定；自動儲存、可以復原；滑桿放開、文字欄離開才記一步）；
 * - usePrefs：目前編輯的那一張、分頁、匯出的倍率與範圍（自動儲存，不列入復原）；
 * - 附圖與背景圖存在 IndexedDB 的資產庫（core/assets），狀態只記 id。
 */

import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { createAssetStore, referencedAssetIds } from '@/core/assets';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import type { StagePan, StageZoom } from '@/ui';
import {
  type Aging,
  CHAT_MSG_MAX,
  type ChatMessage,
  type ChatScreen,
  type ChatSettings,
  type DeskSettings,
  type DocFields,
  MARK_MAX,
  type Mark,
  type MarkAdd,
  type NewsFields,
  newAging,
  newChatSettings,
  newDesk,
  newDocFields,
  newMark,
  newMarkId,
  newMessage,
  newMessageId,
  newNewsFields,
  newTear,
  setPieceOffset,
  type TearSettings,
  type ViewState,
} from './evidence';
import { EXAMPLES, exampleHandout } from './examples';
import { parseSms } from './markup';
import {
  blankHandout,
  colorsForTheme,
  DEFAULT_SCALE,
  type ExportScale,
  HANDOUT_MAX,
  type Handout,
  type HandoutState,
  newHandoutId,
  normalizeSize,
  normalizeState,
  SCALES,
  snapSize,
  stateAssetIds,
  THEME_DEFAULTS,
  type ThemeId,
} from './model';
import { randomSeed } from './norm';
import { CHAT_SCREEN_COLORS } from './render/chat';

export const TOOL_ID = 'handout-maker';
/** 專案檔與自動儲存的資料版本 */
export const DATA_VERSION = 1;

/** 第一次開頁：一張基本主題的範例 */
export const initialState = (): HandoutState => ({ items: [exampleHandout(EXAMPLES.basic)] });

export const useDoc = createToolStore<HandoutState>(TOOL_ID, initialState(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeState(persisted, initialState),
  coalesceMs: 0,
  historyLimit: 150,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useDoc.getState().data;
  const fixed = normalizeState(cur, initialState);
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useDoc.getState().replace(fixed);
  useDoc.temporal.getState().clear();
}

/** 滑桿、文字欄：放開（離開）才記一步 */
export const gesture = historyGesture(useDoc);

export const docNow = (): HandoutState => useDoc.getState().data;

/** 復原／重做（手勢中不做事） */
export function historyStep(kind: 'undo' | 'redo'): void {
  if (useDoc.inGesture()) return;
  const t = useDoc.temporal.getState();
  if (kind === 'undo') t.undo();
  else t.redo();
}

/* ---------- 不列入復原的設定 ---------- */

export type TabId = 'content' | 'look' | 'images' | 'evidence';
export type ExportTarget = 'one' | 'all' | 'pack' | 'pieces';
export const TAB_IDS: readonly TabId[] = ['content', 'look', 'images', 'evidence'];
export const EXPORT_TARGETS: readonly ExportTarget[] = ['one', 'all', 'pack', 'pieces'];

/** 證據包要不要含 UV・魯米諾版、GM 用文字、碎片（2026-12-07 補充，規格 F78；發現時與解讀後一定含） */
export interface PackParts {
  uv: boolean;
  gm: boolean;
  pieces: boolean;
}

/** 預設：UV 有東西時含、GM 用文字含、撕碎時含碎片（＝以前的證據包） */
export const PACK_DEFAULT: PackParts = { uv: true, gm: true, pieces: true };

export interface Prefs {
  /** 目前編輯的那一張（找不到時用第一張） */
  active: string;
  tab: TabId;
  scale: ExportScale;
  target: ExportTarget;
  /** 證據包的內容（只在改過勾選時有；沒有＝PACK_DEFAULT，預覽設定的存檔和以前相同） */
  pack?: PackParts;
}

export const initialPrefs = (): Prefs => ({
  active: '',
  tab: 'content',
  scale: DEFAULT_SCALE,
  target: 'one',
});

export const usePrefs = createPreviewStore<Prefs>(TOOL_ID, initialPrefs());

/* 存下來的設定可能被改壞：開頁時整理一次 */
{
  const p = usePrefs.getState().data;
  const pack = p.pack && typeof p.pack === 'object' ? p.pack : null;
  const fixed: Prefs = {
    active: typeof p.active === 'string' ? p.active : '',
    tab: TAB_IDS.includes(p.tab) ? p.tab : 'content',
    scale: SCALES.includes(p.scale) ? p.scale : DEFAULT_SCALE,
    target: EXPORT_TARGETS.includes(p.target) ? p.target : 'one',
    ...(pack
      ? { pack: { uv: pack.uv !== false, gm: pack.gm !== false, pieces: pack.pieces !== false } }
      : {}),
  };
  if (JSON.stringify(fixed) !== JSON.stringify(p)) usePrefs.getState().replace(fixed);
}

export const prefsNow = (): Prefs => usePrefs.getState().data;
export const setPrefs = (patch: Partial<Prefs>): void => usePrefs.getState().patch(patch);

/** 證據包的內容（沒改過時是預設） */
export const packParts = (p: Prefs): PackParts => p.pack ?? PACK_DEFAULT;

/** 勾或不勾證據包的一項（第一次改時才存進預覽設定） */
export function setPackPart(k: keyof PackParts, on: boolean): void {
  setPrefs({ pack: { ...packParts(prefsNow()), [k]: on } });
}

/* ---------- 目前這一張 ---------- */

/** 目前編輯的那一張（prefs 的 id 找不到時是第一張） */
export function activeOf(s: HandoutState, id: string): Handout {
  return s.items.find((h) => h.id === id) ?? s.items[0];
}

export const activeNow = (): Handout => activeOf(docNow(), prefsNow().active);

/** React：目前這張 */
export function useActive(): Handout {
  const id = usePrefs((p) => p.data.active);
  return useDoc((s) => activeOf(s.data, id));
}

/**
 * React：目前這張的幾個欄位（淺比較：只在這些欄位變的時候重畫）。打字時其他區塊不跟著重畫（清單 60 張時每一鍵的工作量）。
 */
export function useActiveSel<T>(pick: (h: Handout) => T): T {
  const id = usePrefs((p) => p.data.active);
  return useDoc(useShallow((s) => pick(activeOf(s.data, id))));
}

/** 改某一張（一次變更＝一步復原，手勢中除外）；找不到時不做事 */
export function editHandout(id: string, recipe: (h: Handout) => void): void {
  if (!docNow().items.some((x) => x.id === id)) return;
  useDoc.getState().update((d) => {
    const h = d.items.find((x) => x.id === id);
    if (h) recipe(h as Handout);
  });
}

/** 改目前這一張 */
export function editActive(recipe: (h: Handout) => void): void {
  editHandout(activeNow().id, recipe);
}

/* ---------- 清單 ---------- */

export const select = (id: string): void => setPrefs({ active: id });

/** 新增的那一張 → 新增時正在編輯的那一張（復原「新增」時選回去） */
const addedFrom = new Map<string, string>();

/*
 * 目前這張不見了（復原新增、重做刪除、讀檔…）：是新增出來的就選回新增前的那一張，否則選同一個位置的那張。
 * 「目前這張」不列入復原（在 prefs 裡），所以要跟著清單調整。
 */
useDoc.subscribe((s, prev) => {
  const id = prefsNow().active;
  const list = s.data.items;
  if (!list.length || list.some((h) => h.id === id)) return;
  const back = addedFrom.get(id);
  if (back && list.some((h) => h.id === back)) {
    select(back);
    return;
  }
  const at = prev.data.items.findIndex((h) => h.id === id);
  const next = list[Math.min(Math.max(0, at), list.length - 1)];
  if (next && id) select(next.id);
});

/** 加一張（放在目前這一張後面）並選取；滿了回傳 null */
export function addHandout(make: (id: string) => Handout): string | null {
  const s = docNow();
  if (s.items.length >= HANDOUT_MAX) return null;
  const id = newHandoutId(s.items.map((h) => h.id));
  const cur = activeNow();
  const at = s.items.findIndex((h) => h.id === cur.id) + 1;
  addedFrom.set(id, cur.id);
  useDoc.getState().update((d) => {
    d.items.splice(at, 0, make(id));
  });
  select(id);
  return id;
}

/** 新增空白的一張：主題、大小、對齊 24 px 跟目前這一張相同 */
export function addBlank(): string | null {
  const cur = activeNow();
  return addHandout((id) => ({
    ...blankHandout(cur.theme, id),
    width: cur.width,
    height: cur.height,
    snap: cur.snap,
  }));
}

/** 目前這一張的副本 */
export function duplicateActive(): string | null {
  const cur = activeNow();
  return addHandout((id) => structuredClone({ ...cur, id }));
}

/** 刪掉一張（至少留一張）；回傳刪掉的那一張 */
export function removeHandout(id: string): Handout | null {
  const s = docNow();
  if (s.items.length <= 1) return null;
  const i = s.items.findIndex((h) => h.id === id);
  if (i < 0) return null;
  const gone = s.items[i];
  const wasActive = activeNow().id === id;
  useDoc.getState().update((d) => {
    d.items.splice(i, 1);
  });
  if (wasActive) {
    const next = docNow().items[Math.min(i, docNow().items.length - 1)];
    if (next) select(next.id);
  }
  return gone;
}

/** 換順序 */
export function moveHandout(from: number, to: number): void {
  const n = docNow().items.length;
  if (from === to || from < 0 || to < 0 || from >= n || to >= n) return;
  useDoc.getState().update((d) => {
    const [h] = d.items.splice(from, 1);
    d.items.splice(to, 0, h);
  });
}

/** 換掉目前這一張（套用範例；id 不變） */
export function replaceActive(next: Handout): void {
  const id = activeNow().id;
  useDoc.getState().update((d) => {
    const i = d.items.findIndex((x) => x.id === id);
    if (i >= 0) d.items[i] = { ...next, id };
  });
}

/* ---------- 設定的動作 ---------- */

/** 換主題：兩個顏色都還是某個主題的預設時一起換成新主題的預設（同原作） */
export function setTheme(theme: ThemeId): void {
  editActive((h) => {
    if (h.theme === theme) return;
    const c = colorsForTheme(h, theme);
    h.theme = theme;
    h.bgColor = c.bgColor;
    h.textColor = c.textColor;
  });
}

export function resetColor(which: 'bg' | 'text'): void {
  editActive((h) => {
    const d = THEME_DEFAULTS[h.theme];
    if (which === 'bg') h.bgColor = d.bg;
    else h.textColor = d.text;
  });
}

/** 開關「對齊 24 px」：打開時寬高馬上對齊 */
export function setSnap(on: boolean): void {
  editActive((h) => {
    h.snap = on;
    if (on) {
      h.width = snapSize(h.width);
      h.height = snapSize(h.height);
    }
  });
}

/** 寬或高（打字中不對齊，離開欄位時才對齊：normalize 由 commit 做） */
export function setSize(which: 'width' | 'height', v: number, commit = false): void {
  editActive((h) => {
    h[which] = commit ? normalizeSize(v, h.snap) : Math.round(v);
  });
}

/* ---------- 資產 ---------- */

export const assets = createAssetStore(TOOL_ID);

/** 目前的狀態與復原紀錄用到的圖（開頁的整理時保留） */
export function referencedImages(): Set<string> {
  return referencedAssetIds(useDoc, stateAssetIds);
}

/* ---------- 重設 ---------- */

/** 換掉整份內容（重設、開啟專案檔；可以復原） */
export function resetAll(next: HandoutState): void {
  useDoc.getState().replace(next);
  select(next.items[0]?.id ?? '');
}

/** 重設：只留一張空白的 */
export const blankState = (): HandoutState => ({ items: [blankHandout('basic')] });

/* ---------- 證據資料（2026-12-07，規格 1.8～1.16） ---------- */

/** 預覽的狀態、比較、散開、選取中的證據小物（不存進專案、不列入復原；重新整理後回到發現時） */
export interface ViewPrefs {
  state: ViewState;
  compare: boolean;
  compareWith: Exclude<ViewState, 'found'>;
  /** 比較的分割線（0～1，左邊的寬度比例） */
  split: number;
  /** 撕碎時散開確認 */
  scatter: boolean;
  /** 選取中的證據小物 */
  mark: string | null;
  /* 2026-12-07 補充（規格 F77）：預覽的倍率、平移、手形 */
  /** 預覽的倍率（'fit'＝符合畫面） */
  zoom: StageZoom;
  /** 預覽的平移（螢幕 px） */
  pan: StagePan;
  /** 手形：在預覽上拖曳＝平移 */
  hand: boolean;
  /* 2026-12-07 補充（規格 F76）：散開時拖曳碎片 */
  /** 選取中的碎片（第幾片） */
  piece: number | null;
  /** 拖曳碎片時，按下的那一刻的這一張（散開的範圍照它算，放開才重算） */
  pieceFrame: Handout | null;
}

export const initialView = (): ViewPrefs => ({
  state: 'found',
  compare: false,
  compareWith: 'uv',
  split: 0.5,
  scatter: false,
  mark: null,
  zoom: 'fit',
  pan: { x: 0, y: 0 },
  hand: false,
  piece: null,
  pieceFrame: null,
});

/** 預覽看全部：符合畫面、平移歸零（快捷鍵 0、舞台的「符合畫面」） */
export const fitView = (): void => setView({ zoom: 'fit', pan: { x: 0, y: 0 } });

export const useView = create<ViewPrefs>(() => initialView());
export const viewNow = (): ViewPrefs => useView.getState();
export const setView = (patch: Partial<ViewPrefs>): void => useView.setState(patch);

/* 換了編輯的那一張：取消選取證據小物與碎片 */
usePrefs.subscribe((s, prev) => {
  if (s.data.active !== prev.data.active && (viewNow().mark || viewNow().piece !== null))
    setView({ mark: null, piece: null });
});

/** 改目前這張的證據小物清單（沒有時建立） */
function editMarks(recipe: (list: Mark[], h: Handout) => void): void {
  editActive((h) => {
    if (!h.marks) h.marks = [];
    recipe(h.marks, h);
  });
}

/** 加一個證據小物（滿了回傳 null） */
export function addMark(add: MarkAdd): Mark | null {
  const cur = activeNow();
  const list = cur.marks ?? [];
  if (list.length >= MARK_MAX) return null;
  const m = newMark(add, cur, list, randomSeed());
  editMarks((l) => {
    l.push(m);
  });
  setView({ mark: m.id });
  return m;
}

export function editMark(id: string, recipe: (m: Mark) => void): void {
  editMarks((l) => {
    const m = l.find((x) => x.id === id);
    if (m) recipe(m);
  });
}

export function removeMark(id: string): Mark | null {
  const gone = activeNow().marks?.find((m) => m.id === id) ?? null;
  if (!gone) return null;
  editMarks((l) => {
    const i = l.findIndex((x) => x.id === id);
    if (i >= 0) l.splice(i, 1);
  });
  if (viewNow().mark === id) setView({ mark: null });
  return gone;
}

/** 複製（往右下錯開 12 px，形狀相同） */
export function duplicateMark(id: string): Mark | null {
  const cur = activeNow();
  const list = cur.marks ?? [];
  const src = list.find((m) => m.id === id);
  if (!src || list.length >= MARK_MAX) return null;
  const copy: Mark = {
    ...src,
    id: newMarkId(list.map((m) => m.id)),
    cx: src.cx + 12,
    cy: src.cy + 12,
  };
  editMarks((l) => {
    const i = l.findIndex((x) => x.id === id);
    l.splice(i + 1, 0, copy);
  });
  setView({ mark: copy.id });
  return copy;
}

/** 疊放順序：往上（後畫）或往下 */
export function moveMark(id: string, dir: 1 | -1): void {
  const list = activeNow().marks ?? [];
  const i = list.findIndex((m) => m.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  editMarks((l) => {
    const [m] = l.splice(i, 1);
    l.splice(j, 0, m);
  });
}

export function setKeepCensor(on: boolean): void {
  editActive((h) => {
    h.keepCensor = on;
  });
}

export function editAging(recipe: (a: Aging) => void): void {
  editActive((h) => {
    if (!h.aging) h.aging = newAging();
    recipe(h.aging);
  });
}

/**
 * 改撕碎的設定。換了撕法、碎紙機的條數或種子時，碎片的形狀與片數都變了，拖過的位置拿掉（回到照間距排；規格 D50）；
 * 寬高、粗糙度、間距、傾斜改了時留著（位移是相對照間距排好的位置）。
 */
export function editTear(recipe: (t: TearSettings) => void): void {
  editActive((h) => {
    if (!h.tear) h.tear = newTear();
    const before = { mode: h.tear.mode, strips: h.tear.strips, seed: h.tear.seed };
    recipe(h.tear);
    const t = h.tear;
    if (t.moved && (t.mode !== before.mode || t.strips !== before.strips || t.seed !== before.seed))
      delete t.moved;
  });
}

/** 散開時挪一片（位移是畫面 px，夾在 ±寬、±高；(0, 0)＝回到照間距排的位置） */
export function movePiece(index: number, dx: number, dy: number): void {
  editActive((h) => {
    if (!h.tear) return;
    const x = Math.max(-h.width, Math.min(h.width, Math.round(dx)));
    const y = Math.max(-h.height, Math.min(h.height, Math.round(dy)));
    setPieceOffset(h.tear, index, x, y);
  });
}

/** 排回原位：拿掉拖過的位置（一步復原） */
export function resetPieces(): void {
  if (!activeNow().tear?.moved) return;
  editActive((h) => {
    if (h.tear) delete h.tear.moved;
  });
}

export function editDesk(recipe: (d: DeskSettings) => void): void {
  editActive((h) => {
    if (!h.desk) h.desk = newDesk();
    recipe(h.desk);
  });
}

export function editDoc(recipe: (d: DocFields) => void): void {
  editActive((h) => {
    if (!h.doc) h.doc = newDocFields();
    recipe(h.doc);
  });
}

/**
 * 改報紙的欄位。號數・版面清空、剪影回到「不畫」時拿掉那個欄位（2026-12-07 補充，驗證後修正）；
 * 拿掉之後 news 只剩空白的小標與照片說明時整個拿掉，回到沒有動過的樣子（存檔和以前相同）。
 */
export function editNews(recipe: (n: NewsFields) => void): void {
  editActive((h) => {
    if (!h.news) h.news = newNewsFields();
    recipe(h.news);
    const n = h.news;
    let dropped = false;
    if (n.issue === '') {
      delete n.issue;
      dropped = true;
    }
    if (n.figure === 'none') {
      delete n.figure;
      dropped = true;
    }
    if (dropped && !n.subhead && !n.caption && !('issue' in n) && !('figure' in n)) delete h.news;
  });
}

export function setVertical(on: boolean): void {
  editActive((h) => {
    h.vertical = on;
  });
}

export function editChat(recipe: (c: ChatSettings, h: Handout) => void): void {
  editActive((h) => {
    if (!h.chat) h.chat = newChatSettings();
    recipe(h.chat, h);
  });
}

/** 本文的每一行轉成訊息（逐則編輯第一次打開時） */
export function messagesFromBody(body: string): ChatMessage[] {
  const used: string[] = [];
  return parseSms(body)
    .slice(0, CHAT_MSG_MAX)
    .map((m) => {
      const id = newMessageId(used);
      used.push(id);
      return newMessage(id, m.sent ? 'self' : 'other', m.text);
    });
}

/** 逐則編輯的開關：第一次打開（清單是空的）時從本文轉 */
export function setChatList(on: boolean): void {
  editChat((c, h) => {
    c.list = on;
    if (on && !c.messages.length) c.messages = messagesFromBody(h.body);
  });
}

/** 換畫面主題：背景與文字顏色還是預設（主題預設或某個畫面主題的預設）時一起換 */
export function setChatScreen(screen: ChatScreen): void {
  editChat((c, h) => {
    const defaults = [
      THEME_DEFAULTS.sms,
      ...Object.values(CHAT_SCREEN_COLORS).map((x) => ({ bg: x.bg, text: x.text })),
    ];
    const isDefault = defaults.some((d) => d.bg === h.bgColor && d.text === h.textColor);
    c.screen = screen;
    if (isDefault) {
      h.bgColor = CHAT_SCREEN_COLORS[screen].bg;
      h.textColor = CHAT_SCREEN_COLORS[screen].text;
    }
  });
}

export function addMessage(): void {
  editChat((c) => {
    if (c.messages.length >= CHAT_MSG_MAX) return;
    c.messages.push(newMessage(newMessageId(c.messages.map((m) => m.id))));
  });
}

export function editMessage(id: string, recipe: (m: ChatMessage) => void): void {
  editChat((c) => {
    const m = c.messages.find((x) => x.id === id);
    if (m) recipe(m);
  });
}

export function moveMessage(id: string, dir: 1 | -1): void {
  editChat((c) => {
    const i = c.messages.findIndex((m) => m.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= c.messages.length) return;
    const [m] = c.messages.splice(i, 1);
    c.messages.splice(j, 0, m);
  });
}

export function removeMessage(id: string): void {
  editChat((c) => {
    const i = c.messages.findIndex((m) => m.id === id);
    if (i >= 0) c.messages.splice(i, 1);
  });
}

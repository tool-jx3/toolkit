/**
 * 狀態：
 * - useDoc：地圖（自動儲存 `trpg-toolkit:point-map`、復原／重做、專案檔）。按鈕、選單各算一步；文字欄從聚焦到離開、
 *   滑桿與拖曳從按下到放開算一步；方向鍵連按併成一步。
 * - useView：不列入復原的畫面狀態（自動儲存）：目前的頁、看哪一版、分頁、對齊格線、筆的設定、匯出與清單的選項。
 * - useUi：工具、選取、畫到一半的東西（不儲存）。
 * - startScreen：開頁的範例畫面（第一次造訪、「新的地圖」之後）。
 */
import { create } from 'zustand';
import { referencedAssetIds } from '@/core/assets';
import {
  createPreviewStore,
  createStartScreen,
  createToolStore,
  historyGesture,
} from '@/core/storage';
import type { Audience } from './edition';
import { assets } from './images';
import {
  blankDoc,
  DATA_VERSION,
  type Doc,
  docImageIds,
  HISTORY_LIMIT,
  INKS,
  type InkId,
  MARK_MAX,
  MARK_MIN,
  normalizeDoc,
  type Page,
  type Pt,
  SHAPES,
  type ShapeId,
  SYMBOLS,
  type SymbolId,
  TOOL_ID,
} from './model';
import { S } from './strings';

export const readDoc = (raw: unknown): Doc => normalizeDoc(raw, S.pages.first);

export const useDoc = createToolStore<Doc>(TOOL_ID, blankDoc(S.pages.first), {
  version: DATA_VERSION,
  migrate: readDoc,
  historyLimit: HISTORY_LIMIT,
  coalesceMs: 0,
});

/* 要在整理存檔之前建立：看有沒有自動儲存過，才知道是不是第一次造訪 */
export const startScreen = createStartScreen(useDoc);
startScreen.get();

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useDoc.getState().data;
  const fixed = readDoc(cur);
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useDoc.getState().replace(fixed);
  useDoc.temporal.getState().clear();
}

const held = historyGesture(useDoc);
/** 滑桿、欄位：放開才記一步復原，也才說這段期間要說的話 */
export const gesture: typeof held = {
  ...held,
  commit: () => {
    held.commit();
    queueMicrotask(sayNow);
  },
};

/**
 * 在地圖上按下時先離開正在打字的欄位：選取一換，欄位就被拿掉，瀏覽器不會送 blur，打字的那一步就不會結束、
 * 之後的動作都併進同一步復原（和 @/ui 的 Tabs 處理的是同一件事）。
 */
export function leaveField(): void {
  const el = typeof document === 'undefined' ? null : document.activeElement;
  if (el instanceof HTMLElement && el.matches('input, textarea, select, [contenteditable]'))
    el.blur();
}
export const docNow = (): Doc => useDoc.getState().data;

/** 一次變更＝一步復原（手勢中除外） */
export function edit(recipe: (d: Doc) => void): void {
  useDoc.getState().update((d) => {
    recipe(d as Doc);
  });
}

/** 還用得到的圖：目前的地圖、復原紀錄、「上次的作業」（開頁的整理不刪它們） */
export function referencedImages(): Set<string> {
  const ids = referencedAssetIds(useDoc, docImageIds);
  const last = startScreen.get().previous;
  if (last) for (const id of docImageIds(readDoc(last.data))) ids.add(id);
  return ids;
}

/* ---------- 不列入復原的畫面狀態 ---------- */

export const TABS = ['item', 'page', 'look'] as const;
export type TabId = (typeof TABS)[number];
export const EXPORT_FORMATS = ['player', 'gm', 'bundle'] as const;
export type ExportFormatId = (typeof EXPORT_FORMATS)[number];
export const LIST_FORMATS = ['text', 'markdown', 'editor'] as const;
export type ListFormat = (typeof LIST_FORMATS)[number];
export const EXPORT_SCALES = [0.5, 1, 2, 3] as const;

export interface ViewState {
  tab: TabId;
  pageId: string;
  audience: Audience;
  snap: boolean;
  /** 新的地點用的外形 */
  shape: Exclude<ShapeId, 'poly'>;
  symbol: SymbolId;
  markSize: number;
  ink: InkId;
  penWidth: number;
  exportFormat: ExportFormatId;
  exportScale: number;
  exportAll: boolean;
  /** 透明底 */
  clear: boolean;
  crop: 'content' | 'sheet';
  listFormat: ListFormat;
  listAudience: Audience;
  printAudience: Audience;
  printPlain: boolean;
  printTall: boolean;
  printList: boolean;
}

const VIEW_DEFAULT: ViewState = {
  tab: 'item',
  pageId: '',
  audience: 'gm',
  snap: true,
  shape: 'rect',
  symbol: 'footprints',
  markSize: 64,
  ink: 'ink',
  penWidth: 4,
  exportFormat: 'player',
  exportScale: 1,
  exportAll: true,
  clear: false,
  crop: 'content',
  listFormat: 'text',
  listAudience: 'gm',
  printAudience: 'gm',
  printPlain: false,
  printTall: true,
  printList: true,
};

export const useView = createPreviewStore<ViewState>(TOOL_ID, VIEW_DEFAULT);

/* 存在瀏覽器的畫面狀態也可能被改壞：開頁時整理一次 */
{
  const v = useView.getState().data as Partial<ViewState>;
  const one = <T>(x: unknown, list: readonly T[], def: T): T =>
    list.includes(x as T) ? (x as T) : def;
  const flag = (x: unknown, def: boolean) => (typeof x === 'boolean' ? x : def);
  const num = (x: unknown, lo: number, hi: number, def: number) =>
    typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : def;
  const who: readonly Audience[] = ['gm', 'player'];
  const fixed: ViewState = {
    tab: one(v.tab, TABS, 'item'),
    pageId: typeof v.pageId === 'string' ? v.pageId : '',
    /* 開頁一律先看 GM 版：上次停在玩家版時，一打開會以為不能改 */
    audience: 'gm',
    snap: flag(v.snap, true),
    shape: one(v.shape, SHAPES.filter((s) => s !== 'poly') as ViewState['shape'][], 'rect'),
    symbol: one(v.symbol, SYMBOLS, VIEW_DEFAULT.symbol),
    markSize: num(v.markSize, MARK_MIN, MARK_MAX, 64),
    ink: one(v.ink, INKS, 'ink'),
    penWidth: num(v.penWidth, 1, 40, 4),
    exportFormat: one(v.exportFormat, EXPORT_FORMATS, 'player'),
    exportScale: one(v.exportScale, EXPORT_SCALES, 1),
    exportAll: flag(v.exportAll, true),
    clear: flag(v.clear, false),
    crop: one(v.crop, ['content', 'sheet'] as const, 'content'),
    listFormat: one(v.listFormat, LIST_FORMATS, 'text'),
    listAudience: one(v.listAudience, who, 'gm'),
    printAudience: one(v.printAudience, who, 'gm'),
    printPlain: flag(v.printPlain, false),
    printTall: flag(v.printTall, true),
    printList: flag(v.printList, true),
  };
  if (JSON.stringify(fixed) !== JSON.stringify(v)) useView.getState().replace(fixed);
}

export const viewNow = (): ViewState => useView.getState().data;
export const patchView = (p: Partial<ViewState>): void => useView.getState().patch(p);

/** 目前的頁（記住的頁不在了時是第一頁） */
export const pageOf = (d: Doc, id: string): Page => d.pages.find((p) => p.id === id) ?? d.pages[0];
export const pageNow = (): Page => pageOf(docNow(), viewNow().pageId);

/* ---------- 工具與選取（不儲存） ---------- */

export const TOOLS = ['select', 'place', 'poly', 'route', 'pen', 'mark'] as const;
export type ToolId = (typeof TOOLS)[number];

export interface UiState {
  tool: ToolId;
  /** 選取的 id（地點、路線、符號、塗鴉混著放） */
  sel: readonly string[];
  /** 正在點的多邊形 */
  poly: readonly Pt[];
  /** 路線工具：先點的那個地點 */
  from: string | null;
  /** 名字欄要聚焦並全選（名字欄做完就關掉） */
  wantName: boolean;
  /** 動作順便做了什麼（App 跳提示；同樣的話再說一次也是新的一個） */
  notice: { text: string } | null;
}

export const useUi = create<UiState>(() => ({
  tool: 'select',
  sel: [],
  poly: [],
  from: null,
  wantName: false,
  notice: null,
}));

export const uiNow = (): UiState => useUi.getState();
export const select = (sel: readonly string[]): void => useUi.setState({ sel });
export const setTool = (tool: ToolId): void => useUi.setState({ tool, poly: [], from: null });

/* 動作做完要說的話：拖曳、滑桿中先記著，放開才說（中間的樣子不算）；連續按的方向鍵停下來才說 */
let unsaid: (() => string | null) | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

function speak(): void {
  const text = unsaid?.();
  unsaid = null;
  /* 上一句還沒顯示出來就接在後面 */
  if (text)
    useUi.setState((s) => ({ notice: { text: s.notice ? `${s.notice.text}；${text}` : text } }));
}

/** 放開了：把記著的話說出來 */
export function sayNow(): void {
  if (!useDoc.inGesture() && !timer) speak();
}

/** 在等停下來的那一句不等了（要做別的動作了）；已經復原的不說 */
export function sayWaiting(): void {
  if (!timer) return;
  clearTimeout(timer);
  timer = null;
  if (useDoc.temporal.getState().futureStates.length) unsaid = null;
  speak();
}

/** wait：再過這麼久（毫秒）都沒有下一次才說 */
export function sayAfter(what: () => string | null, wait = 0): void {
  if (timer) clearTimeout(timer);
  timer = wait ? setTimeout(sayWaiting, wait) : null;
  unsaid = what;
  sayNow();
}

/** 名字欄聚焦並全選（剛新增、按兩下） */
export const askName = (): void => {
  patchView({ tab: 'item' });
  useUi.setState({ wantName: true });
};

/** 換頁：選取清空 */
export function goPage(id: string): void {
  patchView({ pageId: id });
  useUi.setState({ sel: [], poly: [], from: null });
}

export { assets };

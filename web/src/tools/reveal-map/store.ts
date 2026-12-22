/**
 * 狀態：
 * - useDoc：作業（地圖、格子、揭開的範圍、標記、玩家視窗的設定）。自動儲存 `trpg-toolkit:reveal-map`、復原／重做、專案檔。
 *   圖片存在資產庫（IndexedDB），作業只記 id；揭開的範圍壓成文字放在作業裡。
 *   同一個瀏覽器開了兩個 GM 分頁時，一邊改了另一邊跟著更新（storage 事件；背景分頁回到前景時也對一次），
 *   所以舊分頁不會把新的進度蓋掉。跟著更新不列入復原、會清掉那一邊的復原紀錄。
 * - useView：不列入復原的畫面狀態（目前的地圖、工具、黑畫面、玩家視窗停在哪裡…）。
 */
import { createAssetStore, referencedAssetIds } from '@/core/assets';
import {
  createPreviewStore,
  createToolStore,
  getSaveError,
  historyGesture,
  sameData,
} from '@/core/storage';
import {
  cleanDoc,
  DATA_VERSION,
  type Doc,
  docImageIds,
  emptyDoc,
  HISTORY_LIMIT,
  type MapDoc,
  mapById,
  TOOL_ID,
} from './model';
import { PLAYER_VIEWS, type PlayerView } from './scene';

export const mapAssets = createAssetStore(TOOL_ID);

export const useDoc = createToolStore<Doc>(TOOL_ID, emptyDoc(), {
  version: DATA_VERSION,
  migrate: (raw) => cleanDoc(raw) ?? emptyDoc(),
  historyLimit: HISTORY_LIMIT,
  coalesceMs: 0,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useDoc.getState().data;
  const fixed = cleanDoc(cur) ?? emptyDoc();
  if (!sameData(fixed, cur)) useDoc.getState().replace(fixed);
  useDoc.temporal.getState().clear();
}

export const gesture = historyGesture(useDoc);
export const docNow = (): Doc => useDoc.getState().data;

/** 一次變更＝一步復原（手勢中除外） */
export function edit(recipe: (d: Doc) => void): void {
  useDoc.getState().update((d) => {
    recipe(d as Doc);
  });
}

/** 目前的作業與復原紀錄用到的圖 */
export const referencedImages = (): Set<string> => referencedAssetIds(useDoc, docImageIds);

/* ---------- 兩個 GM 分頁 ---------- */

/** 別的分頁存的內容：讀進來（不列入復原、清掉這一邊的復原紀錄）；回傳有沒有換 */
export function applyRemote(stored: string | null): boolean {
  if (!stored) return false;
  try {
    const parsed = JSON.parse(stored) as { state?: { data?: unknown } };
    const next = cleanDoc(parsed?.state?.data);
    if (!next || sameData(next, docNow())) return false;
    const t = useDoc.temporal.getState();
    t.pause();
    useDoc.getState().replace(next);
    t.resume();
    t.clear();
    return true;
  } catch {
    return false;
  }
}

const readStored = (): string | null => {
  try {
    return localStorage.getItem(useDoc.storageKey);
  } catch {
    return null;
  }
};

/** 開始跟著別的分頁更新（App 掛上時） */
export function followOtherTabs(): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === useDoc.storageKey) applyRemote(e.newValue);
  };
  /* 背景的分頁可能被瀏覽器凍結、沒收到事件：回到前景時對一次（自己存不進去時不要拿舊的蓋掉） */
  const onShow = () => {
    if (document.visibilityState === 'visible' && !getSaveError(TOOL_ID)) applyRemote(readStored());
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', onShow);
  document.addEventListener('visibilitychange', onShow);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', onShow);
    document.removeEventListener('visibilitychange', onShow);
  };
}

/* ---------- 不列入復原的畫面狀態 ---------- */

export type TabId = 'maps' | 'reveal' | 'marks' | 'player';
export const TAB_IDS: readonly TabId[] = ['maps', 'reveal', 'marks', 'player'];
export type ToolId =
  | 'hand'
  | 'cells'
  | 'brush'
  | 'rect'
  | 'poly'
  | 'rooms'
  | 'party'
  | 'mark'
  | 'measure'
  | 'align'
  | 'box'
  | 'frame';
export const TOOL_IDS: readonly ToolId[] = [
  'hand',
  'cells',
  'brush',
  'rect',
  'poly',
  'rooms',
  'party',
  'mark',
  'measure',
  'align',
  'box',
  'frame',
];
/** 會揭開或蓋住的工具 */
export const FOG_TOOLS: readonly ToolId[] = ['cells', 'brush', 'rect', 'poly', 'rooms'];

export type ExportKind = 'view' | 'mask';

export interface ViewState {
  tab: TabId;
  tool: ToolId;
  /** 塗的時候蓋住（false＝揭開） */
  hide: boolean;
  /** 目前的地圖（沒有這一張時用第一張） */
  map: string;
  /** 圓刷的直徑（格） */
  brush: number;
  /** 格子工具：點到的格子周圍再幾格 */
  around: number;
  snap: boolean;
  /** GM 的畫面：沒揭開的地方暗多少（0～1） */
  dim: number;
  /** GM 的畫面顯示格線 */
  gmGrid: boolean;
  /** 框幾格來對齊（box 工具） */
  boxCells: number;
  black: boolean;
  /** 換地圖時玩家先看到黑畫面 */
  blackOnSwitch: boolean;
  playerView: PlayerView;
  mark: string;
  exportKind: ExportKind;
  exportScale: number;
  /** 匯出玩家看到的：沒揭開的地方透明 */
  exportClear: boolean;
  exportMarks: boolean;
  /** 只有遮罩：黑白（白＝揭開）；false＝黑幕（揭開的地方透明） */
  exportBw: boolean;
}

export const VIEW_RANGE = {
  brush: [0.2, 20],
  around: [0, 8],
  dim: [0.2, 0.95],
  boxCells: [1, 20],
} as const;
export const EXPORT_SCALES = [0.25, 0.5, 1] as const;

const VIEW_DEFAULT: ViewState = {
  tab: 'maps',
  tool: 'cells',
  hide: false,
  map: '',
  brush: 2,
  around: 1,
  snap: true,
  dim: 0.6,
  gmGrid: true,
  boxCells: 5,
  black: false,
  blackOnSwitch: false,
  playerView: 'all',
  mark: '',
  exportKind: 'view',
  exportScale: 1,
  exportClear: false,
  exportMarks: true,
  exportBw: false,
};

export const useView = createPreviewStore<ViewState>(TOOL_ID, VIEW_DEFAULT);

export function cleanView(raw: Partial<Record<keyof ViewState, unknown>>): ViewState {
  const d = VIEW_DEFAULT;
  const flag = (k: keyof ViewState) =>
    typeof raw[k] === 'boolean' ? (raw[k] as boolean) : (d[k] as boolean);
  const range = (k: keyof typeof VIEW_RANGE) => {
    const v = raw[k];
    const [lo, hi] = VIEW_RANGE[k];
    return typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d[k];
  };
  const pick = <T extends string>(v: unknown, list: readonly T[], or: T): T =>
    list.includes(v as T) ? (v as T) : or;
  const tool = pick(raw.tool, TOOL_IDS, d.tool);
  return {
    tab: pick(raw.tab, TAB_IDS, d.tab),
    /* 對齊、框範圍是一次性的動作：重新整理後回到格子 */
    tool: ['align', 'box', 'frame'].includes(tool) ? d.tool : tool,
    hide: false,
    map: typeof raw.map === 'string' ? raw.map : '',
    brush: range('brush'),
    around: Math.round(range('around')),
    snap: flag('snap'),
    dim: range('dim'),
    gmGrid: flag('gmGrid'),
    boxCells: Math.round(range('boxCells')),
    black: flag('black'),
    blackOnSwitch: flag('blackOnSwitch'),
    playerView: pick(raw.playerView, PLAYER_VIEWS, d.playerView),
    mark: '',
    exportKind: raw.exportKind === 'mask' ? 'mask' : 'view',
    exportScale: (EXPORT_SCALES as readonly number[]).includes(raw.exportScale as number)
      ? (raw.exportScale as number)
      : 1,
    exportClear: flag('exportClear'),
    exportMarks: flag('exportMarks'),
    exportBw: flag('exportBw'),
  };
}

{
  const cur = useView.getState().data;
  const fixed = cleanView(cur as unknown as Record<string, unknown>);
  if (!sameData(fixed, cur)) useView.getState().replace(fixed);
}

export const viewNow = (): ViewState => useView.getState().data;
export const patchView = (p: Partial<ViewState>): void => useView.getState().patch(p);

/** 目前的地圖 */
export const currentMap = (d: Doc = docNow(), v: ViewState = viewNow()): MapDoc | undefined =>
  mapById(d, v.map) ?? d.maps[0];

export function useCurrentMap(): MapDoc | undefined {
  const maps = useDoc((s) => s.data.maps);
  const id = useView((s) => s.data.map);
  return maps.find((m) => m.id === id) ?? maps[0];
}

/** 改目前的地圖 */
export function editMap(recipe: (m: MapDoc, d: Doc) => void, id = currentMap()?.id): void {
  if (!id) return;
  edit((d) => {
    const m = d.maps.find((x) => x.id === id);
    if (m) recipe(m, d);
  });
}

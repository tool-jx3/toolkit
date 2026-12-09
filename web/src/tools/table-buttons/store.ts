/**
 * 狀態：
 * - useDoc：隨機表、按鈕樣式、盤面上的面板、匯出設定（自動儲存 `trpg-toolkit:table-buttons`、復原／重做、專案檔）。
 *   每個按鈕、選單、開關各算一步；文字欄與數字欄從聚焦到離開、滑桿從拖曳到放開、調色盤從按下到放開（GestureScope）、
 *   整次拖曳面板算一步。
 * - useView：不列入復原的畫面狀態（`trpg-toolkit:table-buttons:preview`）：分頁、正在編輯的表、選取的面板。
 * - 底圖存在 IndexedDB 的資產庫（core/assets），狀態只記 id 與大小。
 */
import { createAssetStore, referencedAssetIds } from '@/core/assets';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import {
  DATA_VERSION,
  type Doc,
  docAssetIds,
  initialDoc,
  normalizeDoc,
  type RollTable,
  TOOL_ID,
} from './model';

export const useDoc = createToolStore<Doc>(TOOL_ID, initialDoc(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeDoc(persisted),
  coalesceMs: 0,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useDoc.getState().data;
  const fixed = normalizeDoc(cur);
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useDoc.getState().replace(fixed);
  useDoc.temporal.getState().clear();
}

export const assets = createAssetStore(TOOL_ID);

/** 文字欄、滑桿：離開（放開）才記一步 */
export const gesture = historyGesture(useDoc);

export const docNow = (): Doc => useDoc.getState().data;

/** 一次變更＝一步復原（手勢中除外） */
export function edit(recipe: (d: Doc) => void): void {
  useDoc.getState().update((d) => {
    recipe(d as Doc);
  });
}

/** 目前的狀態與復原紀錄用到的圖（開頁的整理不刪它們） */
export const referencedImages = (): Set<string> => referencedAssetIds(useDoc, docAssetIds);

/* ---------- 不列入復原的畫面狀態 ---------- */

export type TabId = 'tables' | 'style' | 'board' | 'output';
export const TAB_IDS: readonly TabId[] = ['tables', 'style', 'board', 'output'];

export interface ViewState {
  tab: TabId;
  /** 正在編輯的表（沒有或不存在時用第一張） */
  table: string | null;
  /** 選取的面板 */
  panels: string[];
}

export const useView = createPreviewStore<ViewState>(TOOL_ID, {
  tab: 'tables',
  table: null,
  panels: [],
});

/* 存在瀏覽器的畫面狀態也是任何人都能改的輸入：開頁時整理一次 */
{
  const v = useView.getState().data;
  const fixed: ViewState = {
    tab: TAB_IDS.includes(v.tab) ? v.tab : 'tables',
    table: typeof v.table === 'string' ? v.table : null,
    panels: Array.isArray(v.panels) ? v.panels.filter((p) => typeof p === 'string') : [],
  };
  if (JSON.stringify(fixed) !== JSON.stringify(v)) useView.getState().patch(fixed);
}

export const viewNow = (): ViewState => useView.getState().data;

/* 面板被刪掉（或復原、開專案檔）時，選取裡拿掉已經不在的面板 */
useDoc.subscribe((s, prev) => {
  if (s.data.panels === prev.data.panels) return;
  const ids = new Set(s.data.panels.map((p) => p.id));
  const cur = useView.getState().data.panels;
  const next = cur.filter((id) => ids.has(id));
  if (next.length !== cur.length) useView.getState().patch({ panels: next });
});

/** 正在編輯的表（沒有表時 null） */
export function currentTable(d: Doc, tableId: string | null): RollTable | null {
  return d.tables.find((t) => t.id === tableId) ?? d.tables[0] ?? null;
}

export function useCurrentTable(): RollTable | null {
  const tables = useDoc((s) => s.data.tables);
  const id = useView((s) => s.data.table);
  return tables.find((t) => t.id === id) ?? tables[0] ?? null;
}

export const selectTable = (id: string | null): void => useView.getState().patch({ table: id });
export const selectPanels = (ids: string[]): void => useView.getState().patch({ panels: ids });

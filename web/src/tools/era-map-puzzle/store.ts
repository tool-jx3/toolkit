/**
 * 狀態：
 * - useDoc：題目（自動儲存 `trpg-toolkit:era-map-puzzle`、復原／重做 48 步、專案檔）。按鈕、選單、開關各算一步；
 *   文字欄從聚焦到離開、滑桿從拖曳到放開、整次拖曳地點牌算一步；方向鍵連按併成一步。
 * - useView：不列入復原的畫面狀態（`trpg-toolkit:era-map-puzzle:preview`）：分頁、顯示 A／B／並排、選取的牌、
 *   吸附、手形、匯出的格式與倍率。
 * - 圖片存在資產庫（images.ts 的 mapAssets），題目只記 id。
 */
import { referencedAssetIds } from '@/core/assets';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import { mapAssets } from './images';
import {
  DATA_VERSION,
  type Doc,
  docImageIds,
  HISTORY_LIMIT,
  normalizeDoc,
  type Side,
  TOOL_ID,
} from './model';
import { firstSample } from './samples';

export const useDoc = createToolStore<Doc>(TOOL_ID, firstSample(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeDoc(persisted, firstSample()),
  historyLimit: HISTORY_LIMIT,
  coalesceMs: 0,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useDoc.getState().data;
  const fixed = normalizeDoc(cur, firstSample());
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useDoc.getState().replace(fixed);
  useDoc.temporal.getState().clear();
}

/** 文字欄、滑桿：離開（放開）才記一步 */
export const gesture = historyGesture(useDoc);

export const docNow = (): Doc => useDoc.getState().data;

/** 一次變更＝一步復原（手勢中除外） */
export function edit(recipe: (d: Doc) => void): void {
  useDoc.getState().update((d) => {
    recipe(d as Doc);
  });
}

/** 目前的題目與復原紀錄用到的圖（開頁的整理不刪它們） */
export const referencedImages = (): Set<string> => referencedAssetIds(useDoc, docImageIds);

/* ---------- 不列入復原的畫面狀態 ---------- */

export type TabId = 'puzzle' | 'places' | 'map' | 'story';
export const TAB_IDS: readonly TabId[] = ['puzzle', 'places', 'map', 'story'];
export type ShowMode = 'both' | 'a' | 'b';
export const SHOW_MODES: readonly ShowMode[] = ['both', 'a', 'b'];
export type ExportFormatId =
  | 'sheets'
  | 'answer'
  | 'players'
  | 'after'
  | 'bundle'
  | 'script'
  | 'uv'
  | 'rooms';
export const EXPORT_FORMATS: readonly ExportFormatId[] = [
  'sheets',
  'answer',
  'players',
  'after',
  'bundle',
  /* GM 台本（TXT）：2026-12-13 介面質感第四批起匯出區也放（規格 D12 修訂） */
  'script',
  'uv',
  'rooms',
];

export interface ViewState {
  tab: TabId;
  show: ShowMode;
  /** 選取的地點（−1＝沒有） */
  selected: number;
  /** 選取的牌在哪一張（各自移動時方向鍵動這一張） */
  selSide: Side;
  /** 靠近原位時吸附 */
  snap: boolean;
  /** 手形：在牌上也拖曳平移 */
  hand: boolean;
  /** 預覽用 UV 燈照（第三批） */
  uv: boolean;
  exportFormat: ExportFormatId;
  /** 匯出的倍率（1＝1440 × 1656） */
  exportScale: number;
}

/** 窄畫面第一次開頁只顯示 A（兩張並排太小） */
const narrow =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(max-width: 639px)').matches;

const VIEW_DEFAULT: ViewState = {
  tab: 'puzzle',
  show: narrow ? 'a' : 'both',
  selected: -1,
  selSide: 0,
  snap: true,
  hand: false,
  uv: false,
  exportFormat: 'sheets',
  exportScale: 1,
};

export const useView = createPreviewStore<ViewState>(TOOL_ID, VIEW_DEFAULT);

/* 存在瀏覽器的畫面狀態也是任何人都能改的輸入：開頁時整理一次 */
{
  const v = useView.getState().data as Partial<ViewState>;
  const fixed: ViewState = {
    tab: TAB_IDS.includes(v.tab as TabId) ? (v.tab as TabId) : 'puzzle',
    show: SHOW_MODES.includes(v.show as ShowMode) ? (v.show as ShowMode) : VIEW_DEFAULT.show,
    selected: -1,
    selSide: v.selSide === 1 ? 1 : 0,
    snap: v.snap !== false,
    hand: false,
    uv: v.uv === true,
    exportFormat: EXPORT_FORMATS.includes(v.exportFormat as ExportFormatId)
      ? (v.exportFormat as ExportFormatId)
      : 'sheets',
    exportScale: v.exportScale === 0.5 ? 0.5 : 1,
  };
  if (JSON.stringify(fixed) !== JSON.stringify(v)) useView.getState().replace(fixed);
}

export const viewNow = (): ViewState => useView.getState().data;
export const patchView = (p: Partial<ViewState>): void => useView.getState().patch(p);

export { mapAssets };

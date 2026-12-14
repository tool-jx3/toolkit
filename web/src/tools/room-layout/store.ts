/**
 * 狀態：
 * - useDoc：版面（自動儲存 `trpg-toolkit:room-layout`、復原／重做 50 步、專案檔）。按鈕、選單、開關各算一步；
 *   文字欄與數字欄從聚焦到離開、滑桿從拖曳到放開、整次拖曳部件算一步。
 * - useView：不列入復原的畫面狀態（`trpg-toolkit:room-layout:preview`）：分頁、選取、格線、吸附、工作台的底色、
 *   CCFOLIA 介面遮擋的預覽、隱藏待機的部件、PNG 的倍率、房間 ZIP 的選項。
 * - 圖片存在資產庫（images.ts 的 assets），狀態只記 id。
 */

import { CCFOLIA_SCREEN_IDS, type CcfoliaScreenId } from '@/ccfolia';
import { referencedAssetIds } from '@/core/assets';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import { initialDoc, normalizeDoc } from './doc';
import { assets } from './images';
import { DATA_VERSION, type Doc, docAssetIds, TOOL_ID } from './model';
import { ZIP_DEFAULTS, type ZipFormat } from './zipPlan';

export const HISTORY_LIMIT = 50;

export const useDoc = createToolStore<Doc>(TOOL_ID, initialDoc(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeDoc(persisted),
  historyLimit: HISTORY_LIMIT,
  coalesceMs: 0,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useDoc.getState().data;
  const fixed = normalizeDoc(cur);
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

/** 目前的狀態與復原紀錄用到的圖（開頁的整理不刪它們） */
export const referencedImages = (): Set<string> => referencedAssetIds(useDoc, docAssetIds);

/* ---------- 不列入復原的畫面狀態 ---------- */

export type TabId = 'layout' | 'parts' | 'layers';
export const TAB_IDS: readonly TabId[] = ['layout', 'parts', 'layers'];
/**
 * 工作台的底色（規格 F76）。'ui'（跟著介面，2026-12-13 介面質感第三批）：全站共用的工作台——跟著介面的深淺色、
 * 很淡的點格、房間帶陰影；新的預設。已經存的值意思不變（存了 'dark' 的照舊是深色）。
 */
export type Desk = 'ui' | 'dark' | 'gray' | 'light' | 'checker' | 'blueprint';
export const DESKS: readonly Desk[] = ['ui', 'dark', 'gray', 'light', 'checker', 'blueprint'];

export interface OverlayView {
  on: boolean;
  screen: CcfoliaScreenId;
  /** 角色清單的人數 1～4 */
  players: number;
  /** 立繪假人 */
  dummies: boolean;
  /** 手機直式剛進房間的整頁聊天 */
  phoneCover: boolean;
}

export interface ViewState {
  tab: TabId;
  selected: string[];
  grid: boolean;
  snap: boolean;
  desk: Desk;
  overlay: OverlayView;
  /** 隱藏待機的部件畫成半透明 */
  ghosts: boolean;
  /** 改寬高時維持比例 */
  keepRatio: boolean;
  /** PNG 的倍率（1＝每格 24 px） */
  pngScale: 1 | 2;
  /** 房間 ZIP 的圖片格式 */
  zipFormat: ZipFormat;
  /** 房間 ZIP：文字與介面部件 2 倍 */
  zipHiDpi: boolean;
}

const VIEW_DEFAULT: ViewState = {
  tab: 'layout',
  selected: [],
  grid: true,
  snap: true,
  desk: 'ui',
  overlay: { on: false, screen: 'fhd', players: 2, dummies: false, phoneCover: false },
  ghosts: true,
  keepRatio: false,
  pngScale: 1,
  zipFormat: ZIP_DEFAULTS.format,
  zipHiDpi: ZIP_DEFAULTS.hiDpi,
};

export const useView = createPreviewStore<ViewState>(TOOL_ID, VIEW_DEFAULT);

/* 存在瀏覽器的畫面狀態也是任何人都能改的輸入：開頁時整理一次 */
{
  const v = useView.getState().data as Partial<ViewState>;
  const o = (v.overlay ?? {}) as Partial<OverlayView>;
  const fixed: ViewState = {
    tab: TAB_IDS.includes(v.tab as TabId) ? (v.tab as TabId) : 'layout',
    selected: Array.isArray(v.selected) ? v.selected.filter((p) => typeof p === 'string') : [],
    grid: v.grid !== false,
    snap: v.snap !== false,
    /* 認不得的值照改版前退回深色（沒存過的是新的預設「跟著介面」，由預設值合併進來） */
    desk: DESKS.includes(v.desk as Desk) ? (v.desk as Desk) : 'dark',
    overlay: {
      on: o.on === true,
      screen: CCFOLIA_SCREEN_IDS.includes(o.screen as CcfoliaScreenId)
        ? (o.screen as CcfoliaScreenId)
        : 'fhd',
      players:
        typeof o.players === 'number' && Number.isFinite(o.players)
          ? Math.min(4, Math.max(1, Math.round(o.players)))
          : 2,
      dummies: o.dummies === true,
      phoneCover: o.phoneCover === true,
    },
    ghosts: v.ghosts !== false,
    keepRatio: v.keepRatio === true,
    pngScale: v.pngScale === 2 ? 2 : 1,
    zipFormat: v.zipFormat === 'png' ? 'png' : 'webp',
    zipHiDpi: v.zipHiDpi !== false,
  };
  if (JSON.stringify(fixed) !== JSON.stringify(v)) useView.getState().replace(fixed);
}

export const viewNow = (): ViewState => useView.getState().data;
export const select = (ids: string[]): void => useView.getState().patch({ selected: ids });
export const patchOverlay = (o: Partial<OverlayView>): void =>
  useView.getState().update((v) => {
    Object.assign(v.overlay, o);
  });

/* 部件被刪掉（或復原、開專案檔）時，選取裡拿掉已經不在的部件 */
useDoc.subscribe((s, prev) => {
  if (s.data.items === prev.data.items) return;
  const ids = new Set(s.data.items.map((p) => p.id));
  const cur = useView.getState().data.selected;
  const next = cur.filter((id) => ids.has(id));
  if (next.length !== cur.length) useView.getState().patch({ selected: next });
});

export { assets };

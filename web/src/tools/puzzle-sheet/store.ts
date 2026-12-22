/**
 * 狀態：
 * - useDoc：作業（自動儲存 `trpg-toolkit:puzzle-sheet`、復原／重做、專案檔）。按鈕、選單各算一步；
 *   文字欄從聚焦到離開、滑桿從拖曳到放開、手繪從按下到放開算一步。
 * - useView：不列入復原的畫面狀態：分頁、預覽顯示解答、匯出的格式與倍率、透明底。
 * - start：開頁的範本畫面（第一次造訪、「全部重來」之後）。
 */
import {
  createPreviewStore,
  createStartScreen,
  createToolStore,
  historyGesture,
} from '@/core/storage';
import {
  blankDoc,
  DATA_VERSION,
  type Doc,
  HISTORY_LIMIT,
  normalizeDoc,
  SEED_MAX,
  TOOL_ID,
} from './model';

export const useDoc = createToolStore<Doc>(TOOL_ID, blankDoc(), {
  version: DATA_VERSION,
  migrate: (raw) => normalizeDoc(raw),
  historyLimit: HISTORY_LIMIT,
  coalesceMs: 0,
});

export const start = createStartScreen(useDoc);

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回） */
{
  /* 開頁畫面要先看有沒有存檔，再整理 */
  start.get();
  const cur = useDoc.getState().data;
  const fixed = normalizeDoc(cur);
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useDoc.getState().replace(fixed);
  useDoc.temporal.getState().clear();
}

export const gesture = historyGesture(useDoc);
export const docNow = (): Doc => useDoc.getState().data;

/** 一次變更（手勢中時併進那一步） */
export function edit(recipe: (d: Doc) => void): void {
  useDoc.getState().update((d) => {
    recipe(d as Doc);
  });
}

/** 自己成為一步復原的變更（先結束打字中的那一步） */
export function step(recipe: (d: Doc) => void): void {
  useDoc.endGesture();
  edit(recipe);
}

/** 換一題：新的題號（不會和現在相同） */
export function nextSeed(random: () => number = Math.random): void {
  step((d) => {
    let n = d.seed;
    while (n === d.seed) n = 1 + Math.floor(random() * SEED_MAX);
    d.seed = n;
  });
}

export type TabId = 'puzzle' | 'sheet' | 'player';
export const TAB_IDS: readonly TabId[] = ['puzzle', 'sheet', 'player'];
export type FormatId = 'question' | 'answer' | 'html' | 'gm' | 'bundle';
export const FORMAT_IDS: readonly FormatId[] = ['question', 'answer', 'html', 'gm', 'bundle'];

export interface ViewState {
  tab: TabId;
  answer: boolean;
  format: FormatId;
  scale: number;
  transparent: boolean;
  /** 列印的紙 */
  paper: 'a4' | 'a3';
}

const VIEW: ViewState = {
  tab: 'puzzle',
  answer: false,
  format: 'question',
  scale: 1,
  transparent: false,
  paper: 'a4',
};

export const SCALES: readonly number[] = [0.5, 1, 2];

export const useView = createPreviewStore<ViewState>(TOOL_ID, VIEW);

{
  const v = useView.getState().data as Partial<ViewState>;
  const fixed: ViewState = {
    tab: TAB_IDS.includes(v.tab as TabId) ? (v.tab as TabId) : VIEW.tab,
    answer: v.answer === true,
    format: FORMAT_IDS.includes(v.format as FormatId) ? (v.format as FormatId) : VIEW.format,
    scale: SCALES.includes(v.scale as number) ? (v.scale as number) : 1,
    transparent: v.transparent === true,
    paper: v.paper === 'a3' ? 'a3' : 'a4',
  };
  if (JSON.stringify(fixed) !== JSON.stringify(v)) useView.getState().replace(fixed);
}

export const patchView = (p: Partial<ViewState>): void => useView.getState().patch(p);

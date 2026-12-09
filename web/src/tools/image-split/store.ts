/**
 * 狀態與動作：
 * - useSplit：圖片（資產庫的 id 與資訊）與設定（自動儲存、可復原；數字欄、滑桿放開才記一步）；
 * - useSource：解碼好的原圖（只在這次開頁有效；id 換了就重讀）；
 * - useRun：切割的進度與結果（不存；設定改了就失效）。
 * 圖片本身存在 IndexedDB 的資產庫（core/assets），狀態只記 id。
 */
import { create } from 'zustand';
import { createAssetStore, referencedAssetIds } from '@/core/assets';
import { createToolStore, historyGesture } from '@/core/storage';
import {
  initialState,
  normalizeState,
  type SplitImageRef,
  type SplitSettings,
  type SplitState,
} from './model';
import type { RunProgress, RunResult } from './run';
import type { SourceImage } from './source';

export const TOOL_ID = 'image-split';
/** 專案檔與自動儲存的資料版本 */
export const DATA_VERSION = 1;

export const useSplit = createToolStore<SplitState>(TOOL_ID, initialState(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeState(persisted),
  coalesceMs: 0,
  historyLimit: 150,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useSplit.getState().data;
  const fixed = normalizeState(cur);
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useSplit.getState().replace(fixed);
  useSplit.temporal.getState().clear();
}

/** 數字欄、滑桿：放開（離開）才記一步 */
export const gesture = historyGesture(useSplit);

export const assets = createAssetStore(TOOL_ID);

/** 狀態與復原紀錄裡用到的圖片（gc 時保留） */
export const referencedImages = (): Set<string> =>
  referencedAssetIds(useSplit, (d) => [d.image?.id]);

export const splitNow = (): SplitState => useSplit.getState().data;

/** 改設定（一次變更＝一步復原，手勢中除外） */
export function setSettings(recipe: (s: SplitSettings) => void): void {
  useSplit.getState().update((d) => {
    recipe((d as SplitState).settings);
  });
}

export function setImage(image: SplitImageRef | null): void {
  useSplit.getState().update((d) => {
    (d as SplitState).image = image;
  });
}

/* ---------- 解碼好的原圖 ---------- */

export type SourceStatus = 'none' | 'loading' | 'ready' | 'missing' | 'error';

export interface SourceState {
  id: string | null;
  status: SourceStatus;
  source: SourceImage | null;
  /** 正在讀進來的新圖片的檔名（讀好或失敗時 null） */
  pending: string | null;
}

export const useSource = create<SourceState>(() => ({
  id: null,
  status: 'none',
  source: null,
  pending: null,
}));

/* ---------- 切割 ---------- */

export interface SplitResult extends RunResult {
  /** 結果對應的設定（和目前的不同時結果失效） */
  key: string;
  imageId: string;
}

export interface RunState {
  status: 'idle' | 'running' | 'done' | 'error' | 'cancelled';
  progress: RunProgress | null;
  result: SplitResult | null;
  error: string | null;
  /** 選取的塊（0 起算；預覽與清單一起標出） */
  selected: number | null;
}

export const useRun = create<RunState>(() => ({
  status: 'idle',
  progress: null,
  result: null,
  error: null,
  selected: null,
}));

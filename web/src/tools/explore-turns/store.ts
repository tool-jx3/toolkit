/**
 * 狀態：
 * - useExplore：回合、紀錄、遭遇表、計時器、隊伍、設定（自動儲存 `trpg-toolkit:explore-turns`、復原／重做、專案檔）。
 *   讀存檔時先整理（model.sanitizeData）。同一個瀏覽器開了兩個分頁時，一邊改了另一邊跟著更新（不列入復原、清掉那一邊的復原紀錄）。
 * - useUi：不存檔的畫面狀態（擲骰的演出、正在編輯的表）。
 */
import { create } from 'zustand';
import type { StateStorage } from 'zustand/middleware';
import { createToolStore } from '@/core/storage';
import { DATA_VERSION, type ExploreData, initialData, sanitizeData, TOOL_ID } from './model';

function local(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** 讀存檔時先整理；壞掉的存檔當作沒有存檔 */
function exploreStorage(): StateStorage {
  return {
    getItem: (name) => {
      let raw: string | null = null;
      try {
        raw = local()?.getItem(name) ?? null;
      } catch {
        return null;
      }
      if (raw === null) return null;
      try {
        const parsed = JSON.parse(raw) as { state?: { data?: unknown } };
        const data = sanitizeData(parsed?.state?.data);
        if (data) return JSON.stringify({ ...parsed, state: { ...parsed.state, data } });
      } catch {
        /* 壞掉的存檔 */
      }
      return null;
    },
    setItem: (name, value) => {
      const ls = local();
      if (!ls) throw new Error('localStorage 無法使用');
      ls.setItem(name, value);
    },
    removeItem: (name) => {
      try {
        local()?.removeItem(name);
      } catch {
        /* 刪不掉就算了 */
      }
    },
  };
}

export const useExplore = createToolStore<ExploreData>(TOOL_ID, initialData(), {
  otherTabs: 'own',
  version: DATA_VERSION,
  storage: exploreStorage(),
});

export const data = (): ExploreData => useExplore.getState().data;

/** 改資料（0.4 秒內的連續變更合成一步：數字欄、開關連按） */
export function edit(recipe: (d: ExploreData) => void): void {
  useExplore.getState().update((d) => recipe(d as ExploreData));
}

/** 一定算新的一步（推進、處理、撤回、新增、刪除：緊接著的兩次也不合併） */
export function step(recipe: (d: ExploreData) => void): void {
  useExplore.beginGesture();
  edit(recipe);
  useExplore.endGesture();
}

/** 不列入復原的變更（真實時間的計時器到時間了：記成結束） */
export function silent(recipe: (d: ExploreData) => void): void {
  const t = useExplore.temporal.getState();
  t.pause();
  try {
    edit(recipe);
  } finally {
    t.resume();
  }
}

/** 另一個分頁改了存檔：讀進來（不列入復原、清掉這一邊的復原紀錄） */
export function applyRemote(newValue: string | null): boolean {
  if (!newValue) return false;
  try {
    const parsed = JSON.parse(newValue) as { state?: { data?: unknown } };
    const next = sanitizeData(parsed?.state?.data);
    if (!next) return false;
    const t = useExplore.temporal.getState();
    t.pause();
    useExplore.getState().replace(next);
    t.resume();
    t.clear();
    return true;
  } catch {
    return false;
  }
}

/** 開始跟著別的分頁更新（App 掛上時呼叫） */
export function startTabSync(): () => void {
  if (typeof window === 'undefined') return () => {};
  const on = (e: StorageEvent) => {
    if (e.key === useExplore.storageKey && e.storageArea === local()) applyRemote(e.newValue);
  };
  window.addEventListener('storage', on);
  return () => window.removeEventListener('storage', on);
}

export interface UiState {
  /** 正在演出擲骰的紀錄（null＝沒有） */
  rolling: string | null;
  /** 正在編輯的表（null＝對話框關著） */
  editing: string | null;
}

export const useUi = create<UiState>(() => ({ rolling: null, editing: null }));

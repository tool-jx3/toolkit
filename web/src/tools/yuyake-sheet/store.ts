/**
 * 狀態（規格 3.8）：
 * - useTable：這一桌的角色與規則設定（自動存檔 `trpg-toolkit:yuyake-sheet`、復原／重做）。讀回時整理（壞掉的欄位用預設值）。
 * - useView：目前的角色、分頁、顯示比例、PNG 的解析度、夢的分配還沒給予的數量
 *   （`trpg-toolkit:yuyake-sheet:preview`，不列入復原）。
 */
import type { StateStorage } from 'zustand/middleware';
import { createPreviewStore, createToolStore } from '@/core/storage';
import {
  DATA_VERSION,
  initialData,
  type ResourceKey,
  sanitizeData,
  type TableData,
  TOOL_ID,
} from './model';

function local(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function tableStorage(): StateStorage {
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
        const parsed = JSON.parse(raw) as { state?: { data?: unknown }; version?: number };
        const data = sanitizeData(parsed?.state?.data);
        if (data) return JSON.stringify({ ...parsed, state: { ...parsed.state, data } });
      } catch {
        /* 壞掉：當作沒有存檔 */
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

export const useTable = createToolStore<TableData>(TOOL_ID, initialData(), {
  version: DATA_VERSION,
  storage: tableStorage(),
  historyLimit: 150,
});

export type EditorTab = 'info' | 'powers' | 'connections' | 'log';

export interface ViewState {
  currentId: string | null;
  tab: EditorTab;
  /** 顯示比例：'fit'＝配合寬度 */
  zoom: number | 'fit';
  pngScale: number;
  /** 夢的分配：角色 id → 還沒給予的數量 */
  pending: Record<string, number>;
  /** 紀錄分頁的篩選 */
  logFilter: ResourceKey | 'all';
}

export const useView = createPreviewStore<ViewState>(TOOL_ID, {
  currentId: null,
  tab: 'info',
  zoom: 'fit',
  pngScale: 2,
  pending: {},
  logFilter: 'all',
});

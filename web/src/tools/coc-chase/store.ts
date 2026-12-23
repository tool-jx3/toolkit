/**
 * 狀態：
 * - useChase：參與者、地點、兩種規則的進行狀態、日誌、卡庫（自動儲存 `trpg-toolkit:coc-chase`、復原／重做、專案檔）。
 *   讀存檔時先整理（model.sanitizeData）。同一個瀏覽器開了兩個分頁時，一邊改了另一邊跟著更新（不列入復原、清掉那一邊的復原紀錄）。
 * - useUi：不存檔的畫面狀態（右欄的分頁、打開的對話框、最近一次擲骰的建議）。
 */
import { create } from 'zustand';
import type { StateStorage } from 'zustand/middleware';
import { createToolStore } from '@/core/storage';
import { exampleChase } from './examples';
import { type ChaseData, DATA_VERSION, sanitizeData, TOOL_ID } from './model';
import { pruneTies } from './standard';

function local(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** 讀存檔時先整理；壞掉的存檔當作沒有存檔 */
function chaseStorage(): StateStorage {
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

export const useChase = createToolStore<ChaseData>(TOOL_ID, exampleChase(), {
  otherTabs: 'own',
  version: DATA_VERSION,
  storage: chaseStorage(),
});

export const data = (): ChaseData => useChase.getState().data;

/** 改資料（0.4 秒內的連續變更合成一步：開關連按） */
export function edit(recipe: (d: ChaseData) => void): void {
  useChase.getState().update((d) => recipe(d as ChaseData));
}

/**
 * 一定算新的一步（每個按鈕：移動、通過險境、擲骰、加入…）。做完之後整理 DEX 同值的裁定（成員變了的作廢）。
 * 回傳 recipe 的回傳值。
 */
export function doStep<R>(recipe: (d: ChaseData) => R): R {
  let out: R | undefined;
  useChase.beginGesture();
  try {
    edit((d) => {
      out = recipe(d);
      pruneTies(d);
    });
  } finally {
    useChase.endGesture();
  }
  return out as R;
}

/** 另一個分頁改了存檔：讀進來（不列入復原、清掉這一邊的復原紀錄） */
export function applyRemote(newValue: string | null): boolean {
  if (!newValue) return false;
  try {
    const parsed = JSON.parse(newValue) as { state?: { data?: unknown } };
    const next = sanitizeData(parsed?.state?.data);
    if (!next) return false;
    const t = useChase.temporal.getState();
    t.pause();
    useChase.getState().replace(next);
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
    if (e.key === useChase.storageKey && e.storageArea === local()) applyRemote(e.newValue);
  };
  window.addEventListener('storage', on);
  return () => window.removeEventListener('storage', on);
}

export type SideTab = 'log' | 'dice' | 'library' | 'files' | 'rules';

/** 打開的對話框 */
export type DialogState =
  | {
      kind: 'member';
      id: string | null;
      join: boolean;
      side?: 'pursuer' | 'fleeing';
      cardId?: string;
    }
  | { kind: 'spot'; index: number }
  | { kind: 'obstacle'; gap: number }
  | { kind: 'card'; id: string | null; vehicle?: boolean }
  | { kind: 'ccfolia' }
  | { kind: 'help' }
  | { kind: 'adjust'; id: string }
  | null;

export interface UiState {
  tab: SideTab;
  dialog: DialogState;
  /** 最近一次擲骰的建議（通過／失敗），key＝這次檢定是誰、對什麼 */
  hint: { key: string; pass: boolean } | null;
}

export const useUi = create<UiState>(() => ({ tab: 'log', dialog: null, hint: null }));

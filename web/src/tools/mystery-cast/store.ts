/**
 * 狀態：
 * - useCast：劇本名、角色、玩家與希望、配對方式與種子（自動存檔 `trpg-toolkit:mystery-cast`、復原／重做、專案檔）。
 *   讀回存檔時先整理（壞掉的存檔當作沒有存檔）。配對結果不存：每次從這些資料算出來（同樣的種子結果一樣）。
 * - useView：不列入復原的畫面狀態（`trpg-toolkit:mystery-cast:preview`）：分頁、展開的玩家、輸出的形式與文字選項。
 * - useDrafts：填寫頁（玩家那邊）的草稿，依填寫連結的識別碼存（`trpg-toolkit:mystery-cast:form:preview`），最多留 DRAFT_MAX 份。
 */
import type { StateStorage } from 'zustand/middleware';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import { type CastData, DATA_VERSION, initialData, normalizeData, TOOL_ID } from './model';
import type { TextStyle } from './text';

function local(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** 讀存檔時先整理（看不懂的存檔當作沒有存檔） */
function castStorage(): StateStorage {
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
        if (!parsed?.state || typeof parsed.state.data !== 'object') return null;
        const data = normalizeData(parsed.state.data);
        return JSON.stringify({ ...parsed, state: { ...parsed.state, data } });
      } catch {
        return null;
      }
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

/* 每個動作各一步（新增、刪除、排希望、鎖定…）；文字欄用 gesture 合成一步 */
export const useCast = createToolStore<CastData>(TOOL_ID, initialData(), {
  version: DATA_VERSION,
  storage: castStorage(),
  coalesceMs: 0,
});

export const castNow = (): CastData => useCast.getState().data;

/** 文字欄：離開才記一步 */
export const gesture = historyGesture(useCast);

export type TabId = 'roles' | 'players' | 'collect';
export type OutputView = 'text' | 'image';

export interface ViewState {
  tab: TabId;
  /** 正在編輯希望的玩家 */
  openPlayer: string | null;
  output: OutputView;
  textStyle: TextStyle;
  showRank: boolean;
}

export const useView = createPreviewStore<ViewState>(TOOL_ID, {
  tab: 'roles',
  openPlayer: null,
  output: 'text',
  textStyle: 'plain',
  showRank: true,
});

/* 存在瀏覽器的畫面狀態也是任何人都能改的輸入：開頁時整理一次 */
{
  const v = useView.getState().data;
  const fixed: ViewState = {
    tab: ['roles', 'players', 'collect'].includes(v.tab) ? v.tab : 'roles',
    openPlayer: typeof v.openPlayer === 'string' ? v.openPlayer : null,
    output: v.output === 'image' ? 'image' : 'text',
    textStyle: v.textStyle === 'discord' ? 'discord' : 'plain',
    showRank: v.showRank !== false,
  };
  if (JSON.stringify(fixed) !== JSON.stringify(v)) useView.getState().patch(fixed);
}

export interface FormDraft {
  name: string;
  prefs: string[];
  ng: string[];
  message: string;
  /** 這個瀏覽器的填寫者 id（同一個人再送一次時 GM 那邊更新同一位） */
  replyId: string;
  /** 最後修改的時間（只留最近的幾份） */
  at: number;
}

export const DRAFT_MAX = 10;

export const useDrafts = createPreviewStore<{ drafts: Record<string, FormDraft> }>(
  `${TOOL_ID}:form`,
  { drafts: {} },
);

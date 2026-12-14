/**
 * 開頁畫面的狀態（2026-12-13 介面質感第四批，配合 `@/ui` 的 `TemplateStart`）：工具會自動儲存、開頁就回到上次的作業，
 * 所以開頁畫面只在「作業是新的」時出現，不和自動儲存打架：
 * - **第一次造訪**：這個工具還沒有自動儲存（localStorage 沒有 store 的鍵）。
 * - **清空之後**：工具的「新的作業／重設」用 `newWork(reset)` 包起來——先記下目前的作業（「上次的作業」），執行重設，再打開開頁畫面。
 * - **開始了就關掉**：選範本、空白開始、開啟專案檔、回到上次的作業，或在設定裡改了任何東西（作業的內容變了）；
 *   記住「已經開始」，重新整理也不會再出現（直到下一次清空）。
 *
 * 「上次的作業」＝最近一次清空之前的作業。只在還沒開始新的作業時提供（開頁畫面上的入口）；開始了就丟掉——
 * 從那時起「上次的作業」就是自動儲存的這一份（和改版前清空的結果一樣，只是多了一段可以反悔的時間）。
 * 清空前的作業要是有存在別處的圖片（IndexedDB），清空後可能被整理掉；這種工具先不要用 `previous`。
 *
 * 記在 localStorage `trpg-toolkit:start:<工具 id>`：`{"started":true}`，或清空之後
 * `{"started":false,"previous":{"savedAt":<毫秒>,"data":<清空前的作業>}}`。沒有這個鍵（改版前就在用的人）時照舊：
 * 有自動儲存就算已經開始。讀寫失敗（無痕、容量不足）時開頁畫面照常運作，只是記不住。
 *
 * ```ts
 * export const start = createStartScreen(useSettings);
 * const { open, previous } = start.use();
 * <ProjectMenu onReset={() => start.newWork(resetSettings)} … />
 * ```
 */
import { useSyncExternalStore } from 'react';
import type { ToolStore } from './index';

export interface StartScreenState<T> {
  /** 顯示開頁畫面 */
  open: boolean;
  /** 上次的作業（清空之前的；沒有時 null） */
  previous: { savedAt: number; data: T } | null;
}

export interface StartScreen<T> {
  /** React hook：開頁畫面的狀態 */
  use: () => StartScreenState<T>;
  /** 目前的狀態（不訂閱） */
  get: () => StartScreenState<T>;
  /** 開始了（空白開始、關掉開頁畫面）：關掉並記住 */
  start: () => void;
  /** 新的作業：記下目前的作業、執行 reset（工具原本的重設）、打開開頁畫面 */
  newWork: (reset: () => void) => void;
  /** 回到上次的作業（換掉目前的作業，可以復原）並關掉開頁畫面；沒有上次的作業時不做事 */
  resume: () => void;
  /** localStorage 的鍵名 */
  storageKey: string;
}

interface Record_<T> {
  started: boolean;
  previous?: { savedAt: number; data: T };
}

function readRecord<T>(key: string): Record_<T> | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const v = JSON.parse(raw) as Partial<Record_<T>> | null;
    if (!v || typeof v !== 'object' || typeof v.started !== 'boolean') return null;
    const p = v.previous;
    return {
      started: v.started,
      previous:
        p && typeof p === 'object' && typeof p.savedAt === 'number' && 'data' in p
          ? { savedAt: p.savedAt, data: p.data as T }
          : undefined,
    };
  } catch {
    return null;
  }
}

function writeRecord<T>(key: string, rec: Record_<T>): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(rec));
    return true;
  } catch {
    return false;
  }
}

function hasItem(key: string): boolean {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

/**
 * 建立一個工具的開頁畫面狀態（放在工具的 store 旁邊，模組層級建立一次）。
 * 第一次用到（`use`、`get`…）時才讀 localStorage、開始看 store 的變化。
 */
export function createStartScreen<T>(store: ToolStore<T>): StartScreen<T> {
  const id = store.storageKey.replace(/^trpg-toolkit:/, '');
  const key = `trpg-toolkit:start:${id}`;
  let state: StartScreenState<T> | null = null;
  /* 自己在改作業（清空、回到上次）時不當成「開始了」 */
  let busy = false;
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const l of listeners) l();
  };
  const set = (next: StartScreenState<T>) => {
    state = next;
    emit();
  };

  const init = (): StartScreenState<T> => {
    if (state) return state;
    const rec = readRecord<T>(key);
    const open = rec ? !rec.started : !hasItem(store.storageKey);
    state = { open, previous: rec && !rec.started ? (rec.previous ?? null) : null };
    /* 作業的內容變了（設定、範本、開檔、復原…）＝開始了 */
    store.subscribe((s, prev) => {
      if (busy || s.data === prev.data || !state?.open) return;
      markStarted();
    });
    return state;
  };

  const markStarted = () => {
    writeRecord<T>(key, { started: true });
    set({ open: false, previous: null });
  };

  const subscribe = (listener: () => void) => {
    init();
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  return {
    storageKey: key,
    use: () => useSyncExternalStore(subscribe, init, init),
    get: init,
    start: () => {
      init();
      markStarted();
    },
    newWork: (reset) => {
      const now = init();
      const before = store.getState().data;
      busy = true;
      try {
        reset();
      } finally {
        busy = false;
      }
      /*
       * 上次的作業：清空前的作業。還沒開始新的作業就又清空（開頁畫面開著）時留著原本的；清空前後一樣（本來就是新的）時沒有
       */
      const previous = now.open
        ? now.previous
        : JSON.stringify(before) === JSON.stringify(store.getState().data)
          ? null
          : { savedAt: Date.now(), data: before };
      /* 記不住上次的作業（容量不足）時照常清空、打開開頁畫面，只是沒有「上次的作業」 */
      const kept = previous ? writeRecord<T>(key, { started: false, previous }) : false;
      if (!kept) writeRecord<T>(key, { started: false });
      set({ open: true, previous: kept ? previous : null });
    },
    resume: () => {
      const prev = init().previous;
      if (!prev) return;
      busy = true;
      try {
        store.getState().replace(prev.data);
      } finally {
        busy = false;
      }
      markStarted();
    },
  };
}

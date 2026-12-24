/**
 * core/storage：工具設定的自動存檔（Zustand persist → localStorage）、復原／重做（zundo）、
 * IndexedDB 小工具、專案檔、匯出與存檔前要等的背景工作（`createPendingWork`，見 pending.ts）。
 *
 * ```ts
 * const useSettings = createToolStore('battlemap', { cols: 20, rows: 15 });
 * const cols = useSettings((s) => s.data.cols);
 * useSettings.getState().update((d) => { d.cols = 30; });
 * const { undo, redo, canUndo } = useUndoRedo(useSettings);
 * ```
 */
import { type Draft, isDraft, produce } from 'immer';
import { type TemporalState, temporal } from 'zundo';
import { create, type StoreApi, type UseBoundStore, useStore } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { registerLive } from './live';
import { belongsTo, isSavePaused, markUnsaved, pauseSaves } from './tabs';

export * from './docTool';
export * from './idb';
export * from './pending';
export * from './pendingHooks';
export * from './project';
export * from './startScreen';
export * from './tabs';

export interface ToolState<T> {
  data: T;
  /** 用 Immer 的寫法修改：update((d) => { d.fps = 30 }) */
  update: (recipe: (draft: Draft<T>) => void) => void;
  /** 淺層合併：set({ fps: 30 }) */
  patch: (partial: Partial<T>) => void;
  /** 整個換掉（開啟專案檔、套用範本） */
  replace: (data: T) => void;
  /** 回到初始值 */
  reset: () => void;
}

type Tracked<T> = { data: T };

/**
 * 用 Immer 的寫法改一份資料。修改函式順便傳回的值不算數：`update((d) => count(d))` 這種寫法在 TypeScript 裡合法，
 * 直接交給 Immer 卻會丟錯、修改全部不見（按鈕沒反應；2026-12-24）。只有傳回一份新的物件時才當成整份換掉。
 */
function change<T>(data: T, recipe: (draft: Draft<T>) => void): T {
  return produce(data, (draft) => {
    const out = recipe(draft as Draft<T>) as unknown;
    const whole = !!out && typeof out === 'object' && !isDraft(out) && !Array.isArray(out);
    return whole ? (out as typeof draft) : undefined;
  });
}

export type ToolStore<T> = UseBoundStore<StoreApi<ToolState<T>>> & {
  temporal: StoreApi<TemporalState<Tracked<T>>>;
  /** localStorage 的鍵名 */
  storageKey: string;
  initial: T;
  /**
   * 開始一個「手勢」（例如拖滑桿、在文字欄打字）：之後的變更都不記錄，直到 endGesture() 才記成**一步**。
   * 已經在手勢中時呼叫沒有作用。
   */
  beginGesture: () => void;
  /** 結束手勢：有變更時記成一步復原（之後的下一個變更一定是新的一步） */
  endGesture: () => void;
  /** 目前是不是在手勢中 */
  inGesture: () => boolean;
  /** 延後的自動儲存（deferMs）現在就寫；沒有等著寫的時候不做事 */
  flushSave: () => void;
  /**
   * 連續的輸入（按住方向鍵的自動重複、連續滾輪）併成一步復原，看**輸入的時間**（事件的 `timeStamp`），不看處理的時間：
   * 和上一下相隔 `ms` 以內、`key` 相同、中間沒有別的變更（含復原、重做）時併進這一串的第一步（不記新的一步）；
   * 不然記成新的一步（不和前後的變更合併）。沒有變化的那一下（例如夾在邊上）不開始一串。手勢中（拖曳、滑桿）併進手勢。
   * 畫面重畫慢、主執行緒卡住時按鍵處理得晚，處理的間隔可能超過 `ms`；照按鍵的節奏算就不會一下變成一步（2026-12-09）。
   * `at` 沒給（滑鼠拖曳、按鈕、程式）時直接做，和沒有用 repeatStep 一樣（照 coalesceMs 看處理的時間）。
   * 好幾下合在一起套用（同一個畫面更新裡的連續滾輪）時，`from` 給第一下、`at` 給最後一下的時間（2026-12-10）。
   */
  repeatStep: (change: () => void, input: RepeatInput) => void;
  /** 結束這一串連續的輸入（換頁、換選取之後的下一下另算一步） */
  endRepeat: () => void;
};

/** repeatStep 的輸入 */
export interface RepeatInput {
  /** 輸入的時間：事件的 `timeStamp`（和 `performance.now()` 同一個基準，毫秒）；沒給時直接做 */
  at?: number;
  /**
   * 好幾下合在一起套用時（例：同一個畫面更新裡的連續滾輪只套用一次）第一下的時間：和這一串的上一下比的是它，
   * 記下來給下一下比的是 `at`（最後一下）。不給時＝`at`（2026-12-10）
   */
  from?: number;
  /** 和上一下相隔這麼久以內併成一步（毫秒；不給時用 store 的 `coalesceMs`） */
  ms?: number;
  /** 改的對象（換了對象另算一串；不給時不分） */
  key?: string;
}

export interface ToolStoreOptions<T> {
  /** 存檔格式版本；改變資料結構時加 1 並提供 migrate */
  version?: number;
  migrate?: (persisted: unknown, fromVersion: number) => T;
  /** 是否自動存到 localStorage（預設 true） */
  persist?: boolean;
  /** 復原步數上限（預設 100） */
  historyLimit?: number;
  /** 這段時間內的連續變更（例如拖曳滑桿）只算一步，毫秒（預設 400） */
  coalesceMs?: number;
  /** 自訂儲存位置（讀回時要先整理的工具；寫不進去要丟例外，才會有提醒） */
  storage?: StateStorage;
  /** 延後這麼久才寫（毫秒；內容很大、拖曳時不必每一格都寫）；離開頁面、切到背景時立刻寫 */
  deferMs?: number;
  /**
   * 只存一部分欄位（其餘欄位不寫進 localStorage，重新整理後回到初始值）：
   * `partialize: (d) => ({ aspect: d.aspect, range: d.range })`。復原／重做仍涵蓋全部欄位。
   */
  partialize?: (data: T) => Partial<T>;
  /** 寫入 localStorage 失敗（容量不足、被封鎖）時呼叫；不給也不會讓工具停擺（錯誤會被攔下） */
  onPersistError?: (error: unknown) => void;
  /**
   * 同一個工具開在別的分頁、那邊存了不一樣的內容時（見 tabs.ts）：
   * - pause（預設）：這個分頁暫停自動儲存，ToolShell 顯示提醒讓使用者選。
   * - own：工具自己跟著別的分頁更新（例如 combat-tracker），這裡不管。
   */
  otherTabs?: 'pause' | 'own';
  /** 備份時用記憶體裡的內容蓋過 localStorage 的（預設 true）；內容不存在 localStorage 的（dbSave.ts）給 false */
  live?: boolean;
}

/* ---------- 自動存檔狀態 ---------- */

const saveTimes = create<Record<string, number>>(() => ({}));

/** 某個工具最後一次自動存檔的時間（毫秒時間戳；還沒存過為 null） */
export function useSaveStatus(toolId: string): number | null {
  return saveTimes((s) => s[toolId] ?? null);
}

export function getSaveTime(toolId: string): number | null {
  return saveTimes.getState()[toolId] ?? null;
}

const saveErrors = create<Record<string, unknown>>(() => ({}));

/** 某個工具最近一次自動存檔是否失敗（失敗時回傳錯誤，之後成功會清掉） */
export function useSaveError(toolId: string): unknown {
  return saveErrors((s) => s[toolId] ?? null);
}

/** 這個工具有沒有任何一份內容存不進去（包括 `<id>:<名稱>` 的，例如 pair-maker 每個版型各一份；ToolShell 的提醒用） */
export function useAnySaveError(toolId: string): boolean {
  return saveErrors((s) => Object.keys(s).some((k) => s[k] && belongsTo(k, toolId)));
}

/** useSaveError 的非 React 版（room-zip 讀入房間 ZIP 後確認專案存不存得進瀏覽器） */
export function getSaveError(toolId: string): unknown {
  return saveErrors.getState()[toolId] ?? null;
}

const retries = new Map<string, () => void>();

/** 上次沒存進去的再存一次（清出空間之後） */
export function retryFailedSaves(toolId: string): void {
  for (const [id, save] of retries) if (belongsTo(id, toolId) && getSaveError(id)) save();
}

interface TrackingStorage extends StateStorage {
  /** 還沒寫的（deferMs）立刻寫 */
  flush: () => void;
}

/** 一直有變更時，延後的寫入最多等這麼久（毫秒） */
const DEFER_LIMIT_MS = 2000;

function trackingStorage(
  toolId: string,
  base: StateStorage,
  onError?: (error: unknown) => void,
  deferMs = 0,
): TrackingStorage {
  const write = (name: string, value: string): void => {
    /* 別的分頁改過：先不寫，免得整份蓋掉那邊的（tabs.ts） */
    if (isSavePaused(toolId)) {
      markUnsaved(toolId);
      return;
    }
    const done = () => {
      saveTimes.setState({ [toolId]: Date.now() });
      if (saveErrors.getState()[toolId]) saveErrors.setState({ [toolId]: null });
    };
    /* 容量不足或被封鎖：記下來（useSaveError）並通知，工具其餘功能照常 */
    const failed = (error: unknown) => {
      saveErrors.setState({ [toolId]: error });
      onError?.(error);
    };
    try {
      const writing = base.setItem(name, value);
      /* 背景寫入（dbSave.ts）：寫完才算存好 */
      if (writing instanceof Promise) writing.then(done, failed);
      else done();
    } catch (error) {
      failed(error);
    }
  };

  /* 延後的寫入：連續變更只寫最後一次 */
  let waiting: { name: string; value: string; since: number } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    const w = waiting;
    waiting = null;
    if (w) write(w.name, w.value);
  };
  if (deferMs > 0 && typeof window !== 'undefined') {
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
  }

  return {
    getItem: (name) => (waiting?.name === name ? waiting.value : safeGet(base, name)),
    setItem: (name, value) => {
      if (deferMs <= 0) {
        write(name, value);
        return;
      }
      waiting = { name, value, since: waiting?.since ?? Date.now() };
      clearTimeout(timer);
      if (Date.now() - waiting.since >= DEFER_LIMIT_MS) flush();
      else timer = setTimeout(flush, deferMs);
    },
    removeItem: (name) => {
      if (waiting?.name === name) waiting = null;
      safeRemove(base, name);
    },
    flush,
  };
}

/** 讀取失敗（被封鎖、隱私模式）時當作沒有存檔 */
function safeGet(base: StateStorage, name: string): ReturnType<StateStorage['getItem']> {
  try {
    return base.getItem(name);
  } catch {
    return null;
  }
}

function safeRemove(base: StateStorage, name: string): void {
  try {
    void base.removeItem(name);
  } catch {
    /* 刪不掉就算了 */
  }
}

/**
 * 讀寫 localStorage 失敗（容量不足、被封鎖）時不丟例外：讀不到當作沒有存檔、寫不進去就只是不存，
 * 工具照常運作（createPreviewStore 用；createToolStore 另外記錄存檔狀態，見 trackingStorage）。
 */
export function safeStorage(base: StateStorage, onError?: (error: unknown) => void): StateStorage {
  return {
    getItem: (name) => safeGet(base, name),
    setItem: (name, value) => {
      try {
        return base.setItem(name, value);
      } catch (error) {
        onError?.(error);
      }
    },
    removeItem: (name) => safeRemove(base, name),
  };
}

const memoryStorage = (): StateStorage => {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
};

function defaultStorage(): StateStorage {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    /* 隱私模式或被封鎖時改用記憶體 */
  }
  return memoryStorage();
}

/** 存檔的資料與初始值合併：新版加的欄位會有預設值（只合併第一層） */
function mergeData<T>(initial: T, persisted: unknown): T {
  if (
    persisted &&
    typeof persisted === 'object' &&
    !Array.isArray(persisted) &&
    initial &&
    typeof initial === 'object'
  ) {
    return { ...initial, ...(persisted as Partial<T>) };
  }
  return (persisted as T) ?? initial;
}

/**
 * 兩份狀態的內容是否相同（結構相等）：同一個參照直接相同（Immer 沒改到的部分共用參照，所以很快）；
 * 陣列與一般物件逐項比；其他物件（Date、型別陣列…）只比參照。
 */
export function sameData(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!sameData(a[i], b[i])) return false;
    return true;
  }
  const plain = (o: object) => {
    const p = Object.getPrototypeOf(o);
    return p === Object.prototype || p === null;
  };
  if (!plain(a) || !plain(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) {
    if (!Object.hasOwn(b, k)) return false;
    if (!sameData((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
      return false;
  }
  return true;
}

/** 別的分頁寫了這個鍵（清掉的不算） */
function watchStorageKey(key: string, on: (value: string) => void): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('storage', (e) => {
    if (e.key === key && e.newValue !== null && e.storageArea === defaultStorage()) on(e.newValue);
  });
}

/** 別的分頁存的內容和這裡的不一樣（讀不懂的不算） */
function storedElsewhere(value: string, here: unknown): boolean {
  try {
    const there = (JSON.parse(value) as { state?: { data?: unknown } } | null)?.state?.data;
    /* 這裡的也轉成 JSON 再比：值是 undefined 的欄位存檔時本來就不寫 */
    return there !== undefined && !sameData(there, JSON.parse(JSON.stringify(here)));
  } catch {
    return false;
  }
}

/**
 * 建立工具的設定 store：自動存檔（localStorage，鍵名 `trpg-toolkit:<id>`）＋復原／重做。
 * 只有 `data` 會被存檔與記錄歷史。
 */
export function createToolStore<T extends object>(
  toolId: string,
  initial: T,
  options: ToolStoreOptions<T> = {},
): ToolStore<T> {
  const { version = 1, migrate, historyLimit = 100, coalesceMs = 400 } = options;
  const storageKey = `trpg-toolkit:${toolId}`;
  /* 手勢中：記住手勢開始前的狀態，結束時才存成一步 */
  const gesture: { active: boolean; past: Tracked<T> | null } = { active: false, past: null };
  let last = 0;
  let saveStep: ((...args: unknown[]) => void) | null = null;

  const creator = temporal<ToolState<T>, [], [], Tracked<T>>(
    (set, get) => ({
      data: initial,
      update: (recipe) => set({ data: change(get().data, recipe) }),
      patch: (partial) => set({ data: { ...get().data, ...partial } }),
      replace: (data) => set({ data }),
      reset: () => set({ data: initial }),
    }),
    {
      limit: historyLimit,
      partialize: (s) => ({ data: s.data }),
      equality: (a, b) => a.data === b.data,
      /* 連續變更合併成一步：距離上一次變更超過 coalesceMs 才記錄 */
      handleSet: (handleSet) => {
        /* zundo 實際傳進來的是 4 個參數的內部函式，型別宣告只寫了 setState 的 2 個 */
        const save = handleSet as unknown as (...args: unknown[]) => void;
        saveStep = save;
        return (pastState, replace, currentState, deltaState) => {
          if (gesture.active) {
            if (!gesture.past) gesture.past = pastState as unknown as Tracked<T>;
            return;
          }
          const now = Date.now();
          /* coalesceMs 是 0（每個變更各一步）時一律記；不然同一個毫秒裡的兩個變更（0 > 0 不成立）會被併成一步 */
          if (coalesceMs <= 0 || now - last > coalesceMs)
            save(pastState, replace, currentState, deltaState);
          last = now;
        };
      },
    },
  );

  const storage = trackingStorage(
    toolId,
    options.storage ?? defaultStorage(),
    options.onPersistError,
    options.deferMs,
  );
  const store =
    options.persist === false
      ? create<ToolState<T>>()(creator)
      : create<ToolState<T>>()(
          persist(creator, {
            name: storageKey,
            version,
            storage: createJSONStorage(() => storage),
            partialize: (s) => ({
              data: options.partialize ? (options.partialize(s.data) as T) : s.data,
            }),
            migrate: (persisted, from) => {
              const data = (persisted as Tracked<unknown> | undefined)?.data;
              return { data: migrate ? migrate(data, from) : mergeData(initial, data) } as never;
            },
            merge: (persisted, current) => ({
              ...current,
              data: mergeData(initial, (persisted as Tracked<unknown> | undefined)?.data),
            }),
          }),
        );

  const out = store as unknown as ToolStore<T>;
  out.storageKey = storageKey;
  out.initial = initial;
  out.flushSave = storage.flush;
  /* 沒有變更也寫一次（persist 在 setState 時寫） */
  const saveNow = () => {
    out.setState({});
    storage.flush();
  };
  if (options.persist !== false) {
    const stored = (): unknown => {
      const { data } = out.getState();
      return options.partialize ? options.partialize(data) : data;
    };
    /* 備份用記憶體裡的內容：自動儲存失敗時 localStorage 裡的是舊的（live.ts） */
    if (options.live !== false)
      registerLive(storageKey, () => JSON.stringify({ state: { data: stored() }, version }));
    if (options.otherTabs !== 'own') {
      watchStorageKey(storageKey, (value) => {
        if (storedElsewhere(value, stored())) pauseSaves(toolId, saveNow);
      });
    }
  }
  retries.set(toolId, saveNow);
  out.beginGesture = () => {
    if (gesture.active) return;
    gesture.active = true;
    gesture.past = null;
  };
  /** 結束手勢；回傳有沒有記成一步 */
  const closeGesture = (): boolean => {
    if (!gesture.active) return false;
    gesture.active = false;
    const past = gesture.past;
    gesture.past = null;
    const current = { data: out.getState().data };
    let saved = false;
    /* 內容相同（例：打字之後用瀏覽器原生的復原改回原樣）時不記這一步，不會留下一步沒有變化的復原 */
    if (past && !sameData(past.data, current.data) && out.temporal.getState().isTracking) {
      saveStep?.(past, undefined, current, undefined);
      saved = true;
    }
    last = 0;
    return saved;
  };
  out.endGesture = () => {
    closeGesture();
  };
  out.inGesture = () => gesture.active;
  /* 連續的輸入（repeatStep）：這一串最後一下的時間、對象、做完之後的內容（內容不同＝中間有別的變更） */
  let repeat: { at: number; key: string | undefined; data: T } | null = null;
  out.repeatStep = (change, { at, from, ms = coalesceMs, key }) => {
    const run = repeat;
    repeat = null;
    if (at === undefined || gesture.active) {
      change();
      return;
    }
    const before = out.getState().data;
    /* 合在一起套用的好幾下：拿第一下和上一下比 */
    const first = from === undefined ? at : Math.min(from, at);
    if (run && run.data === before && run.key === key && first >= run.at && first - run.at <= ms) {
      /* 接著上一下：不記新的一步（併進這一串的第一步）；已經暫停記錄（呼叫端的 untracked）時照舊 */
      const t = out.temporal.getState();
      const tracking = t.isTracking;
      if (tracking) t.pause();
      try {
        change();
      } finally {
        if (tracking) out.temporal.getState().resume();
      }
      repeat = { at, key, data: out.getState().data };
      return;
    }
    /* 新的一串：第一下自己記一步 */
    out.beginGesture();
    let saved = false;
    try {
      change();
    } finally {
      saved = closeGesture();
    }
    /*
     * 記了一步才開始一串：沒有變化的那一下（夾在邊上）不開始——內容一樣、只換了參照（例：夾值後的新物件）也算沒有變化，
     * 不然下一下會被當成接著這一串、暫停記錄，那一下的變更就沒有自己的復原（2026-12-10）
     */
    if (saved) repeat = { at, key, data: out.getState().data };
  };
  out.endRepeat = () => {
    repeat = null;
  };
  /*
   * 清空復原紀錄時，連續變更的計時也重來：開頁整理、開專案檔、重設都是「取代內容再清空」，
   * 沒重來時 0.4 秒內的下一個變更會併進已經清掉的那一步，不能復原（scratch-card 的 E2E 偶發失敗發現）。
   * 復原、重做、清空都結束連續的輸入（repeatStep）：重做回到同一份內容時也不會接著併。
   */
  const { clear: clearHistory, undo: undoStep, redo: redoStep } = out.temporal.getState();
  out.temporal.setState({
    clear: () => {
      clearHistory();
      last = 0;
      repeat = null;
    },
    /* 復原、重做之後的下一個變更一定算新的一步：併進前一步的話不能復原，重做還會把它蓋掉（2026-12-24） */
    undo: (steps) => {
      last = 0;
      repeat = null;
      undoStep(steps);
    },
    redo: (steps) => {
      last = 0;
      repeat = null;
      redoStep(steps);
    },
  });
  return out;
}

/**
 * 滑桿、數字欄、文字欄的「放開才記一步復原」：
 * ```tsx
 * const g = historyGesture(useSettings);
 * <Slider value={s.size} onChange={g.live((v) => update((d) => { d.size = v; }))} onCommit={g.commit} />
 * <TextInput value={s.name} onFocus={g.begin} onChange={(e) => update(…)} onBlur={g.commit} />
 * ```
 * live(fn) 包住的變更會先開始手勢；commit（滑桿放開、數字欄確定、文字欄離開）結束手勢、記成一步。
 */
export function historyGesture<T>(store: ToolStore<T>) {
  return {
    begin: (): void => store.beginGesture(),
    /*
     * 延到這一輪事件處理完才結束手勢：Radix 滑桿用鍵盤操作時是「先 commit、再 change」，
     * 立刻結束的話，這一步的變更會被併進下一步。
     */
    commit: (): void => queueMicrotask(() => store.endGesture()),
    live:
      <A extends unknown[]>(fn: (...args: A) => void) =>
      (...args: A): void => {
        store.beginGesture();
        fn(...args);
      },
  };
}

/** 回到初始值並清空復原紀錄（「全部重來」確認之後用） */
export function resetToolStore<T>(store: ToolStore<T>, { clearHistory = true } = {}): void {
  store.getState().reset();
  if (clearHistory) store.temporal.getState().clear();
}

/* ---------- 不列入復原的狀態（預覽設定、測試數值…） ---------- */

export interface SideState<T> {
  data: T;
  update: (recipe: (draft: Draft<T>) => void) => void;
  patch: (partial: Partial<T>) => void;
  replace: (data: T) => void;
  reset: () => void;
}

export type SideStore<T> = UseBoundStore<StoreApi<SideState<T>>> & {
  storageKey: string;
  initial: T;
};

export interface SideStoreOptions {
  /** 自動存檔（預設 true） */
  persist?: boolean;
  version?: number;
  storage?: StateStorage;
  /** 寫入 localStorage 失敗（容量不足、被封鎖）時呼叫；不給也不會讓工具停擺（錯誤會被攔下） */
  onPersistError?: (error: unknown) => void;
}

/**
 * 預覽相關的狀態（預覽背景、套用前、測試數值、預覽角色…）：會自動存檔，但**不列入復原**、
 * 也不會被設定的復原／重做改到。鍵名 `trpg-toolkit:<id>:preview`。與 createToolStore 分開，
 * 「全部重來」時兩個都要 reset。localStorage 讀寫失敗時不丟例外（照常運作、只是不存）。
 */
export function createPreviewStore<T extends object>(
  toolId: string,
  initial: T,
  options: SideStoreOptions = {},
): SideStore<T> {
  const storageKey = `trpg-toolkit:${toolId}:preview`;
  const creator = (set: StoreApi<SideState<T>>['setState'], get: () => SideState<T>) => ({
    data: initial,
    update: (recipe: (draft: Draft<T>) => void) => set({ data: change(get().data, recipe) }),
    patch: (partial: Partial<T>) => set({ data: { ...get().data, ...partial } }),
    replace: (data: T) => set({ data }),
    reset: () => set({ data: initial }),
  });
  const store =
    options.persist === false
      ? create<SideState<T>>()(creator)
      : create<SideState<T>>()(
          persist(creator, {
            name: storageKey,
            version: options.version ?? 1,
            storage: createJSONStorage(() =>
              safeStorage(options.storage ?? defaultStorage(), options.onPersistError),
            ),
            partialize: (s) => ({ data: s.data }),
            migrate: (persisted) =>
              ({
                data: mergeData(initial, (persisted as Tracked<unknown> | undefined)?.data),
              }) as never,
            merge: (persisted, current) => ({
              ...current,
              data: mergeData(initial, (persisted as Tracked<unknown> | undefined)?.data),
            }),
          }),
        );
  const out = store as unknown as SideStore<T>;
  out.storageKey = storageKey;
  out.initial = initial;
  return out;
}

/* ---------- 套用範本：換掉一部分、保留一部分 ---------- */

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain =>
  !!v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.getPrototypeOf(v) === Object.prototype;

function cloneDeep<V>(v: V): V {
  if (Array.isArray(v)) return v.map(cloneDeep) as V;
  if (isPlain(v))
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cloneDeep(x)])) as V;
  return v;
}

function mergeDeep(base: unknown, over: unknown): unknown {
  if (over === undefined) return cloneDeep(base);
  if (isPlain(base) && isPlain(over)) {
    const out: Plain = cloneDeep(base);
    for (const [k, v] of Object.entries(over)) out[k] = mergeDeep(base[k], v);
    return out;
  }
  return cloneDeep(over);
}

function copyPath(src: unknown, dst: Plain | unknown[], segs: string[]): void {
  const [head, ...rest] = segs;
  const s = src as Record<string | number, unknown> | null;
  if (!s || typeof s !== 'object') return;
  const keys: (string | number)[] =
    head === '*' ? (Array.isArray(s) ? s.map((_, i) => i) : Object.keys(s)) : [head];
  const d = dst as Record<string | number, unknown>;
  for (const k of keys) {
    if (!(k in s)) continue;
    if (!rest.length) {
      d[k] = cloneDeep(s[k]);
      continue;
    }
    /* 範本沒有這一項（例如陣列比較短）時整項保留目前的值 */
    if (d[k] === null || typeof d[k] !== 'object') {
      d[k] = cloneDeep(s[k]);
      continue;
    }
    copyPath(s[k], d[k] as Plain, rest);
  }
}

export type DeepPartial<T> = T extends (infer U)[]
  ? DeepPartial<U>[]
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

/**
 * 套用範本：範本有給的欄位換成範本的值（物件逐層合併、陣列整個換掉），再把 keep 列出的路徑還原成目前的值。
 * 路徑用「.」分隔，`*` 代表陣列的每一項或物件的每個鍵：
 * ```ts
 * applyTemplate(settings, template.data, {
 *   keep: ['barCount', 'hideExtra', 'bars.*.nameOverride', 'bars.*.critical', 'characters', 'roomUrl', 'fileName'],
 * });
 * ```
 * 回傳新的物件（不改動傳入的值）。
 */
export function applyTemplate<T>(
  current: T,
  template: DeepPartial<T>,
  { keep = [] }: { keep?: readonly string[] } = {},
): T {
  const next = mergeDeep(current, template) as T;
  for (const p of keep) {
    const segs = p.split('.').filter(Boolean);
    if (segs.length) copyPath(current, next as unknown as Plain, segs);
  }
  return next;
}

export interface UndoRedo {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** 清空歷史（例如開啟專案檔後） */
  clear: () => void;
}

/** 在元件裡取得復原／重做 */
export function useUndoRedo<T>(store: ToolStore<T>): UndoRedo {
  const canUndo = useStore(store.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(store.temporal, (s) => s.futureStates.length > 0);
  const t = store.temporal.getState();
  /*
   * 復原／重做之前先結束還開著的手勢（滑桿、欄位聚焦中）：手勢裡的變更先記成一步，再退那一步；
   * 不然退掉的是手勢之前的一步，手勢裡的變更沒有記下來。沒有手勢時 endGesture 什麼都不做。
   * 之後 blur 的 commit（微任務）也是 no-op。
   */
  return {
    undo: () => {
      store.endGesture();
      t.undo();
    },
    redo: () => {
      store.endGesture();
      t.redo();
    },
    canUndo,
    canRedo,
    clear: () => t.clear(),
  };
}

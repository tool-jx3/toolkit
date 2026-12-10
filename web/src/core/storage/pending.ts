/**
 * 正在背景跑、匯出與存檔前要等的工作（2026-12-09，「套用後馬上匯出」的同類問題）。
 *
 * 裁切、加圖的對話框按「套用」就關，存圖、解碼、寫進內容這一段在背景跑（`onConfirm={(r) => void apply(r)}`）；
 * 這時馬上按下載、存專案檔，拿到的是套用前的內容。工具把這段工作登記起來，匯出、存檔前先等它：
 *
 * ```ts
 * export const imageSaves = createPendingWork();
 * <CropDialog onConfirm={(r) => void imageSaves.track(apply(r))} … />
 * const exportPng = async () => {
 *   if (!(await imageSaves.settled())) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' }); // 等到上限還沒好
 *   const data = useStore.getState().data; // 等完才讀內容
 *   …
 * };
 * <ProjectMenu pending={imageSaves} … />  // 存專案檔前也等（共用的專案選單）
 * const busy = usePendingBusy(imageSaves); // 介面要顯示「處理中」時（usePendingStatus 另外分得出 'stalled'）
 * ```
 *
 * - 沒有登記中的工作時 `settled()` 不等（在同一輪的微任務裡結束），輸出和以前相同；
 * - 工作失敗也算結束（不卡住匯出；失敗的提示由工具自己發）；
 * - 等的期間又登記的工作也一起等；
 * - **有上限**（驗證後追加）：每段工作從登記起最多等 `timeoutMs`（預設 30 秒），過了就不再等它（`busy()` 變 false、
 *   `status()` 是 'stalled'），`settled()` 回傳 false——照常輸出，並用 `PENDING_STALLED_NOTICE` 提示「輸出的內容可能不含它」。
 *   之後那段工作做完了就回到 'idle'。存圖永遠不結束（例如 IndexedDB 卡住）時匯出與專案選單不會一直停用。
 * pair-maker 2026-12-09 先在工具裡做了一份（`trackImageSave`／`imagesSaved`，規格 D26），之後搬到這裡共用。
 *
 * **這一頁的加圖**（2026-12-10，沒有對話框的加圖）：選檔、拖放、貼上之後讀檔、解碼、存進圖片庫、寫進內容也在背景跑，
 * 這時按匯出、存專案檔一樣拿到加圖前的內容。`pageImageSaves()` 是這一頁共用的一份（第一次用到時建立）：
 * - 共用的 `FileDrop`／`ImageDrop`／`WindowDrop` 自動登記（讀檔、解碼，和 onFiles／onImages／onDrop 回傳的 promise）；
 * - 共用的 `ProjectMenu`、`ExportPanel` 輸出前自動等它（沒有工作時不等，和以前一樣）；
 * - 工具自己的入口（`pickFiles` 的按鈕、自己接的貼上、網址讀圖）用 `pageImageSaves().track(…)` 登記，
 *   自己的輸出鈕（下載、複製、列印…）前 `await pageImageSaves().settled()`，**等完才讀內容**；
 * - 工具原本的 `imageSaves`（裁切對話框的套用）就是這一份（`export const imageSaves = pageImageSaves()`），只等一次。
 */
import { useSyncExternalStore } from 'react';

/** idle：沒有工作；busy：有還在等的工作；stalled：只剩超過上限、還沒結束的工作（不再等它） */
export type PendingStatus = 'idle' | 'busy' | 'stalled';

/** 一段工作最多等多久（毫秒） */
export const PENDING_TIMEOUT_MS = 30_000;

/** 等到上限還沒存好、照常輸出時的提示（toast 的 title、description） */
export const PENDING_STALLED_NOTICE = {
  title: '有圖片還沒存好',
  description: '等了 30 秒還沒存好，這次輸出的內容可能不含剛加入或剛套用的圖。',
};

export interface PendingWork {
  /** 登記一段工作（回傳原本的 promise；失敗時照樣丟給呼叫的人） */
  track<T>(work: Promise<T>): Promise<T>;
  /**
   * 等目前登記的工作都結束（成功或失敗都算；等的期間又登記的也一起等），每段最多等到登記後的上限；沒有時馬上結束。
   * 回傳 true＝都做完了；false＝有工作超過上限還沒結束（呼叫的人照常輸出、提示 PENDING_STALLED_NOTICE）。
   */
  settled(): Promise<boolean>;
  /** 有沒有還在等的工作（超過上限的不算） */
  busy(): boolean;
  status(): PendingStatus;
  /** status 改變時通知（usePendingBusy、usePendingStatus 用） */
  subscribe(listener: () => void): () => void;
}

export interface PendingWorkOptions {
  /** 一段工作最多等多久（毫秒，預設 PENDING_TIMEOUT_MS） */
  timeoutMs?: number;
}

export function createPendingWork({
  timeoutMs = PENDING_TIMEOUT_MS,
}: PendingWorkOptions = {}): PendingWork {
  /** 還在等的工作（做完或到上限時結束的 promise，不會失敗） */
  const waiting = new Set<Promise<void>>();
  /** 超過上限、還沒結束的工作 */
  const late = new Set<Promise<unknown>>();
  const listeners = new Set<() => void>();
  const status = (): PendingStatus => (waiting.size ? 'busy' : late.size ? 'stalled' : 'idle');
  let last: PendingStatus = 'idle';
  const update = () => {
    const now = status();
    if (now === last) return;
    last = now;
    for (const f of [...listeners]) f();
  };
  return {
    track(work) {
      let done = false;
      const guard = new Promise<void>((resolve) => {
        const timer = setTimeout(() => {
          if (!done) late.add(work);
          resolve();
        }, timeoutMs);
        const finish = () => {
          done = true;
          clearTimeout(timer);
          if (late.delete(work)) update();
          resolve();
        };
        work.then(finish, finish);
      });
      waiting.add(guard);
      update();
      void guard.then(() => {
        waiting.delete(guard);
        update();
      });
      return work;
    },
    async settled() {
      while (waiting.size) await Promise.all([...waiting]);
      return late.size === 0;
    },
    busy: () => waiting.size > 0,
    status,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** React：有沒有還在等的工作（例如存圖時把輸出鈕停用、說明「處理中」） */
export function usePendingBusy(work: PendingWork): boolean {
  return useSyncExternalStore(work.subscribe, work.busy, work.busy);
}

/** React：idle／busy／stalled（超過上限時解除停用、改成提示） */
export function usePendingStatus(work: PendingWork): PendingStatus {
  return useSyncExternalStore(work.subscribe, work.status, work.status);
}

let pageSaves: PendingWork | undefined;

/**
 * 這一頁共用的「還在存的圖」（加圖、套用裁切之後在背景跑的工作；見檔頭）。第一次呼叫時建立，之後同一份。
 * 共用的拖放區自動登記、專案選單與匯出面板自動等它；工具自己的入口與輸出照檔頭的寫法。
 */
export function pageImageSaves(): PendingWork {
  pageSaves ??= createPendingWork();
  return pageSaves;
}

/**
 * 輸出前（工具自己的下載、複製、列印鈕）：這一頁有還在存的圖時回傳等它的 promise（結果同 `settled()`：true＝做完、
 * false＝等到上限），沒有時回傳 null——呼叫的人照舊同步輸出（不多等一輪）：
 *
 * ```ts
 * const wait = imageSavesToWait();
 * if (wait && !(await wait)) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
 * const data = useStore.getState().data; // 等完才讀內容
 * ```
 */
export function imageSavesToWait(): Promise<boolean> | null {
  const saves = pageImageSaves();
  return saves.status() === 'idle' ? null : saves.settled();
}

/**
 * 共用拖放區用：把收到檔案之後的工作登記在 pageImageSaves；失敗時照舊成為未處理的錯誤（主控台看得到，
 * 和沒登記時一樣，不因為登記就被吞掉）。
 */
export function trackDropWork(work: Promise<unknown>): void {
  void pageImageSaves()
    .track(work)
    .then(undefined, (e: unknown) => {
      throw e;
    });
}

/** 回呼的回傳值是不是 promise（拖放區登記 onFiles 回傳的工作用） */
export function isPromiseLike(v: unknown): v is PromiseLike<unknown> {
  return (
    !!v &&
    (typeof v === 'object' || typeof v === 'function') &&
    typeof (v as { then?: unknown }).then === 'function'
  );
}

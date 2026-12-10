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
 */
import { useSyncExternalStore } from 'react';

/** idle：沒有工作；busy：有還在等的工作；stalled：只剩超過上限、還沒結束的工作（不再等它） */
export type PendingStatus = 'idle' | 'busy' | 'stalled';

/** 一段工作最多等多久（毫秒） */
export const PENDING_TIMEOUT_MS = 30_000;

/** 等到上限還沒存好、照常輸出時的提示（toast 的 title、description） */
export const PENDING_STALLED_NOTICE = {
  title: '有圖片還沒存好',
  description: '等了 30 秒還沒存好，這次輸出的內容可能不含剛套用的圖。',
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

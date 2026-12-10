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
 *   await imageSaves.settled();          // 剛套用的圖寫進內容了
 *   const data = useStore.getState().data; // 等完才讀內容
 *   …
 * };
 * <ProjectMenu pending={imageSaves} … />  // 存專案檔前也等（共用的專案選單）
 * const busy = usePendingBusy(imageSaves); // 介面要顯示「處理中」時
 * ```
 *
 * - 沒有登記中的工作時 `settled()` 不等（在同一輪的微任務裡結束），輸出和以前相同；
 * - 工作失敗也算結束（不卡住匯出；失敗的提示由工具自己發）；
 * - 等的期間又登記的工作也一起等。
 * pair-maker 2026-12-09 先在工具裡做了一份（`trackImageSave`／`imagesSaved`，規格 D26），之後搬到這裡共用。
 */
import { useSyncExternalStore } from 'react';

export interface PendingWork {
  /** 登記一段工作（回傳原本的 promise；失敗時照樣丟給呼叫的人） */
  track<T>(work: Promise<T>): Promise<T>;
  /** 等目前登記的工作都結束（成功或失敗都算；等的期間又登記的也一起等）；沒有時馬上結束 */
  settled(): Promise<void>;
  /** 有沒有還沒結束的工作 */
  busy(): boolean;
  /** 從沒事變成有事、或從有事變成沒事時通知（usePendingBusy 用） */
  subscribe(listener: () => void): () => void;
}

export function createPendingWork(): PendingWork {
  const pending = new Set<Promise<unknown>>();
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const f of [...listeners]) f();
  };
  return {
    track(work) {
      pending.add(work);
      if (pending.size === 1) notify();
      const done = () => {
        if (pending.delete(work) && !pending.size) notify();
      };
      work.then(done, done);
      return work;
    },
    async settled() {
      while (pending.size) await Promise.allSettled([...pending]);
    },
    busy: () => pending.size > 0,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** React：有沒有還沒結束的工作（例如存圖時把輸出鈕停用、說明「處理中」） */
export function usePendingBusy(work: PendingWork): boolean {
  return useSyncExternalStore(work.subscribe, work.busy, work.busy);
}

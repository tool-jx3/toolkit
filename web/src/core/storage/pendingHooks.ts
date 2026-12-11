/**
 * `PendingWork`（pending.ts）的 React hooks。和 pending.ts 分開放：pending.ts 不 import React
 * （`@/core/files` 的 pickFiles 用它登記讀檔，Worker 會連帶載到；2026-12-10 第三批）。
 */
import { useSyncExternalStore } from 'react';
import type { PendingStatus, PendingWork } from './pending';

/** React：有沒有還在等的工作（例如存圖時把輸出鈕停用、說明「處理中」） */
export function usePendingBusy(work: PendingWork): boolean {
  return useSyncExternalStore(work.subscribe, work.busy, work.busy);
}

/** React：idle／busy／stalled（超過上限時解除停用、改成提示） */
export function usePendingStatus(work: PendingWork): PendingStatus {
  return useSyncExternalStore(work.subscribe, work.status, work.status);
}

/**
 * 復原／重做（磁鐵跑著時先停下來，免得模擬接著改已經復原的內容）。
 * 方向鍵的連按還沒結束（停 0.5 秒才記一步，keys.ts）時先結束成一步再復原，不會跳過它退到上一步（2026-12-09）。
 * 分頁庫不在復原裡（原作；7.4 第 14 項）：復原、重做之後分頁庫照舊是現在的內容（刪掉分頁時封存的那一筆也留著）。
 */
import { releaseHistory, untracked, useProject } from '../state/store';
import { stopSim, withoutReheat } from './sim';

function keepSheetLib(fn: () => void): void {
  const lib = useProject.getState().data.sheetLib;
  fn();
  if (useProject.getState().data.sheetLib !== lib)
    untracked(() =>
      useProject.getState().update((p) => {
        p.sheetLib = lib as typeof p.sheetLib;
      }),
    );
}

export function undo(): void {
  stopSim();
  releaseHistory('nudge');
  withoutReheat(() => keepSheetLib(() => useProject.temporal.getState().undo()));
}

export function redo(): void {
  stopSim();
  releaseHistory('nudge');
  withoutReheat(() => keepSheetLib(() => useProject.temporal.getState().redo()));
}

/**
 * 工具自己的輸出鈕（下載、列印…；2026-12-10，沒有對話框的加圖）：按下時這一頁有還在存的圖（`@/core/storage` 的
 * `pageImageSaves()`：選檔、拖放、貼上、套用裁切之後在背景存的圖）就先等它，再等一次畫面更新，然後用**最新的一份** handler 跑
 * ——handler 常讀畫面上的值（閉包、hook 讀好的圖），按下時那一份是加圖前的。沒有在存的圖時同步呼叫 handler（和以前一樣）。
 * 等到上限（30 秒）還沒好時照常輸出，跳 PENDING_STALLED_NOTICE（有 UiProvider 時）。
 *
 * ```tsx
 * const [downloadNow, waiting] = useAfterImageSaves(download);
 * <Button onClick={() => void downloadNow()} loading={busy || waiting}>下載 PNG</Button>
 * ```
 * waiting：按下之後還在等圖存好（按鈕顯示處理中）。
 * 複製到剪貼簿這類要使用者手勢的動作不要用它（等太久手勢會失效），改成存圖時停用。
 */
import { useCallback, useRef, useState } from 'react';
import { imageSavesToWait, PENDING_STALLED_NOTICE } from '@/core/storage/pending';
import { useToastIfProvided } from './Toast';
import { useNextCommit } from './useNextCommit';

export function useAfterImageSaves<A extends unknown[], R>(
  handler: (...args: A) => R,
): [run: (...args: A) => R | Promise<Awaited<R>>, waiting: boolean] {
  const latest = useRef(handler);
  latest.current = handler;
  const nextCommit = useNextCommit();
  const toast = useToastIfProvided();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [waiting, setWaiting] = useState(false);
  const run = useCallback(
    (...args: A) => {
      const wait = imageSavesToWait();
      if (!wait) return latest.current(...args);
      setWaiting(true);
      return (async (): Promise<Awaited<R>> => {
        try {
          if (!(await wait)) toastRef.current?.({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
          await nextCommit();
        } finally {
          setWaiting(false);
        }
        return await latest.current(...args);
      })();
    },
    [nextCommit],
  );
  return [run, waiting];
}

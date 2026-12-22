/**
 * 觸控的第一指先等一下：兩指縮放時兩根手指不會同時落下，第一指一落下就塗的話，沒揭開的地方會先送到玩家視窗、
 * 第二指到了才收回（作業沒變，GM 不會發現）。所以在確定只有一指之前，什麼都不塗、不送。
 *
 * - 過了 HOLD_MS 還是一指：從頭補上（按下的那一點與這段時間走過的路），之後照常。
 * - HOLD_MS 之內放開：是點一下或很快的一筆，放開時一次補上。
 * - HOLD_MS 之內第二指落下（或被瀏覽器取消）：整筆丟掉，等於沒發生過。
 *
 * 這段時間裡手指移動了也照樣等：縮放的時候第一指常常先動，用移動多遠分不出來。滑鼠與筆不等。
 */
import type { ViewportDrag, ViewportPointer } from '@/ui/PanZoomViewport';

export const HOLD_MS = 150;

export interface HoldOptions {
  cursor?: string;
  /** 等的時候手指移動（只更新 GM 畫面上的游標） */
  onWait?: (p: ViewportPointer) => void;
  /** 等完要開始時還能不能塗（例如這段時間裡換了地圖） */
  ready?: () => boolean;
}

/** `start` 是真的開始塗的那一刻：塗按下的那一點，回傳之後的拖曳 */
export function holdTouch(
  p: Pick<ViewportPointer, 'pointerType'>,
  start: () => ViewportDrag,
  { cursor, onWait, ready }: HoldOptions = {},
): ViewportDrag {
  if (p.pointerType !== 'touch') return start();
  let drag: ViewportDrag | null = null;
  let done = false;
  let frame = 0;
  const path: ViewportPointer[] = [];
  const begin = () => {
    if (drag || done) return;
    if (ready && !ready()) {
      done = true;
      return;
    }
    drag = start();
    for (const q of path.splice(0)) drag.onMove?.(q);
  };
  /* 時間到了再等一個畫面更新：主執行緒卡住時，第二指可能已經落下、事件還在排隊，要讓它先處理 */
  const timer = setTimeout(() => {
    frame = requestAnimationFrame(begin);
  }, HOLD_MS);
  const stop = () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
  return {
    cursor,
    onMove: (q) => {
      if (drag) drag.onMove?.(q);
      else if (!done) {
        path.push(q);
        onWait?.(q);
      }
    },
    onEnd: (q, moved) => {
      stop();
      begin();
      done = true;
      drag?.onEnd?.(q, moved);
    },
    onCancel: (reason) => {
      stop();
      done = true;
      drag?.onCancel?.(reason);
    },
  };
}

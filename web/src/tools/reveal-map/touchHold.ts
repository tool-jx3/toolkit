/**
 * 觸控的第一指先等一下：兩指縮放時兩根手指不會同時落下，第一指一落下就塗、就送的話，沒揭開的地方（與那裡的
 * 標記、名字）會先到玩家視窗，第二指到了才收回——名字露一下就看到了，作業又沒變，GM 不會發現。分兩段等：
 *
 * - HOLD_MS 之前：什麼都不塗。之後還是一指就從頭補上（按下的那一點與這段時間走過的路）。
 * - SHARE_MS 之前：GM 的畫面照樣塗，但這一筆「還沒確定」（strokeUnsure），送玩家視窗的一邊（host.ts）什麼都不送。
 *   過了還是一指才開始送，之後就即時送。
 * - 放開手指就確定了：馬上塗完、送出（點一下、很快的一筆不必等時間到）。
 * - 第二指在確定之前落下（或被瀏覽器取消）：整筆丟掉，玩家視窗沒收到過任何東西。
 *
 * 這段時間裡手指移動了也照樣等：縮放的時候第一指常常先動，用移動多遠分不出來。滑鼠與筆不等。
 */
import type { ViewportDrag, ViewportPointer } from '@/ui/PanZoomViewport';

/** 從第一指落下算起：開始塗 */
export const HOLD_MS = 150;
/** 從第一指落下算起：開始送給玩家視窗 */
export const SHARE_MS = 400;

/* ---------- 還沒確定的那一筆 ---------- */

let unsure = false;
type Settled = (kept: boolean) => void;
const settled = new Set<Settled>();

/** 正在塗的這一筆還可能是兩指縮放：現在的畫布不可以送給玩家視窗 */
export const strokeUnsure = (): boolean => unsure;

/** 確定了（`kept`：true＝留著、可以送了；false＝取消了，畫布已經變回原本的樣子） */
export function onStrokeSettled(fn: Settled): () => void {
  settled.add(fn);
  return () => {
    settled.delete(fn);
  };
}

export function settleStroke(kept: boolean): void {
  if (!unsure) return;
  unsure = false;
  for (const fn of [...settled]) fn(kept);
}

/* ---------- 拖曳 ---------- */

export interface HoldOptions {
  cursor?: string;
  /** 等的時候手指移動（只更新 GM 畫面上的游標） */
  onWait?: (p: ViewportPointer) => void;
  /** 等完要開始時還能不能塗（例如這段時間裡換了地圖） */
  ready?: () => boolean;
}

/** 過了 ms 再等一個畫面更新：主執行緒卡住時，第二指可能已經落下、事件還在排隊，要讓它先處理 */
function after(ms: number, fn: () => void): () => void {
  let frame = 0;
  const timer = setTimeout(() => {
    frame = requestAnimationFrame(fn);
  }, ms);
  return () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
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
  const path: ViewportPointer[] = [];
  const begin = () => {
    if (drag || done) return;
    if (ready && !ready()) {
      done = true;
      return;
    }
    unsure = true;
    drag = start();
    for (const q of path.splice(0)) drag.onMove?.(q);
  };
  const waits = [after(HOLD_MS, begin), after(SHARE_MS, () => settleStroke(true))];
  const stop = () => {
    for (const off of waits) off();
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
      try {
        drag?.onEnd?.(q, moved);
      } finally {
        settleStroke(true);
      }
    },
    onCancel: (reason) => {
      stop();
      done = true;
      try {
        drag?.onCancel?.(reason);
      } finally {
        /* 先讓畫布變回去，才能說「沒有這一筆」 */
        settleStroke(false);
      }
    },
  };
}

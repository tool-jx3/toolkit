/** 畫頁面的排隊：引擎一次畫一頁；輪到時已經捲走的就跳過 */
import type { RenderedBitmap } from '@/core/pdf';
import { engine } from './actions';

interface Job {
  book: string;
  page: number;
  /** 圖的寬（px） */
  width: number;
  cancelled: boolean;
  done: (result: RenderedBitmap | null) => void;
}

const queue: Job[] = [];
let busy = false;

async function work() {
  if (busy) return;
  busy = true;
  for (let job = queue.shift(); job; job = queue.shift()) {
    if (job.cancelled) continue;
    const result = await engine()
      .render(job.book, job.page, job.width)
      .catch(() => null);
    if (job.cancelled) result?.bitmap.close();
    else job.done(result);
  }
  busy = false;
}

/** 排一頁；回傳取消的函式 */
export function drawPage(
  book: string,
  page: number,
  width: number,
  done: (result: RenderedBitmap | null) => void,
): () => void {
  const job: Job = { book, page, width, done, cancelled: false };
  queue.push(job);
  void work();
  return () => {
    job.cancelled = true;
  };
}

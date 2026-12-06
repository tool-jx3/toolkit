/**
 * 匯出的取消與進度（2026-12 共用層小修）：工具不必各自寫「取消的錯誤」「這是不是取消」「子步驟的進度換算」。
 * 只有小函式、不 import 編碼器，主執行緒、Worker 都可以直接 import 這個檔案（`@/core/encode/cancel`）。
 *
 * ```ts
 * try {
 *   const r = await exportAnimation(source, { signal, onProgress: progressRange(onProgress, 0, 0.95) });
 *   setStatus('success', S.done(formatBytes(r.blob.size)));
 * } catch (e) {
 *   if (isAbortError(e, signal)) setStatus('info', S.cancelled); // 「已取消匯出。」
 *   else setStatus('danger', errorMessage(e));
 * }
 * ```
 */

/** 取消時丟出的錯誤：DOMException（name＝AbortError，訊息「已取消」；和共用的編碼器、匯出區相同） */
export const abortError = (): DOMException => new DOMException('已取消', 'AbortError');

/**
 * 是不是取消：name 是 AbortError 的錯誤（DOMException、經過 Worker 只剩 name 的錯誤），或 signal 已經取消
 * （取消之後才丟出的其他錯誤也算取消，狀態列寫「已取消匯出」而不是失敗）。
 */
export function isAbortError(error: unknown, signal?: AbortSignal | null): boolean {
  if (signal?.aborted) return true;
  return (error as { name?: unknown } | null)?.name === 'AbortError';
}

/** 已經取消就丟出 abortError()（每一格、每一步之前檢查） */
export function throwIfAborted(signal?: AbortSignal | null): void {
  if (signal?.aborted) throw abortError();
}

/**
 * 取消時立刻結束等待（reject abortError()）；原本的 Promise 照樣跑完、結果丟掉。
 * 編碼器的 Worker 被結束後，還在等的呼叫不會自己結束時用。沒有 signal 時原樣回傳。
 */
export function abortable<T>(promise: Promise<T>, signal?: AbortSignal | null): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (v) => {
        signal.removeEventListener('abort', onAbort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener('abort', onAbort);
        reject(e);
      },
    );
  });
}

/** 進度的回呼（0～1，label 是給人看的說明，例如「產生影格 12／30」） */
export type ProgressFn = (ratio: number, label?: string) => void;

/**
 * 把子步驟的 0～1 換算到整體的 from～to（例：編碼佔 0～0.95、打包佔 0.95～1）。
 * 超出 0～1 的值先夾回；沒有 onProgress 時回傳什麼都不做的函式。
 */
export function progressRange(
  onProgress: ProgressFn | null | undefined,
  from: number,
  to: number,
): ProgressFn {
  if (!onProgress) return () => undefined;
  return (ratio, label) => onProgress(from + (to - from) * Math.min(1, Math.max(0, ratio)), label);
}

/** 批次的第 index 個（從 0 起，共 total 個）佔整體的哪一段：progressRange 的簡寫 */
export const batchProgress = (
  onProgress: ProgressFn | null | undefined,
  index: number,
  total: number,
): ProgressFn =>
  progressRange(onProgress, index / Math.max(1, total), (index + 1) / Math.max(1, total));

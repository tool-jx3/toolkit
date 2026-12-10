/**
 * 計時器（規格 F50～F53、3.5）：真實時間（關頁後照樣算：記結束的時刻）與遊戲時間（跟著推進的回合倒數：記結束時的經過分鐘）。
 * 剩下的時間一律從記下的時刻算出來，所以重新整理、關頁再開、復原都對得上。
 */
import { LIMITS, newId, type Timer, type TimerMode } from './model';

/** 剩下多少：真實時間是毫秒，遊戲時間是分鐘 */
export function remaining(t: Timer, now: number, minute: number): number {
  if (t.endsAt === null) return Math.max(0, Math.min(t.total, t.left));
  const left = t.mode === 'real' ? t.endsAt - now : t.endsAt - minute;
  return Math.max(0, Math.min(t.total, left));
}

export type TimerStatus = 'ready' | 'running' | 'paused' | 'ended';

export function timerStatus(t: Timer, now: number, minute: number): TimerStatus {
  const left = remaining(t, now, minute);
  if (left <= 0) return 'ended';
  if (t.endsAt !== null) return 'running';
  return left >= t.total ? 'ready' : 'paused';
}

/** 開始或繼續；已經結束的從頭開始 */
export function startTimer(t: Timer, now: number, minute: number): void {
  const left = remaining(t, now, minute);
  const from = left > 0 ? left : t.total;
  t.left = from;
  t.endsAt = (t.mode === 'real' ? now : minute) + from;
}

/** 暫停：記下剩下的 */
export function pauseTimer(t: Timer, now: number, minute: number): void {
  t.left = remaining(t, now, minute);
  t.endsAt = null;
}

/** 重來：回到滿的、停著 */
export function resetTimer(t: Timer): void {
  t.left = t.total;
  t.endsAt = null;
}

/** 遊戲時間從 before 走到 after 時，這一步結束的計時器 */
export function gameTimersEnded(timers: readonly Timer[], before: number, after: number): Timer[] {
  return timers.filter(
    (t) =>
      t.mode === 'game' &&
      t.endsAt !== null &&
      remaining(t, 0, before) > 0 &&
      remaining(t, 0, after) <= 0,
  );
}

/** 遊戲時間歸零（新的探索）時，跑著的遊戲時間計時器保留剩下的時間 */
export function rebaseGameTimers(timers: Timer[], before: number, after: number): void {
  for (const t of timers) {
    if (t.mode !== 'game' || t.endsAt === null) continue;
    const left = remaining(t, 0, before);
    t.endsAt = after + left;
  }
}

/** 新的計時器（長度：真實時間是毫秒、遊戲時間是分鐘；夾在範圍裡） */
export function makeTimer(name: string, mode: TimerMode, total: number): Timer {
  const [lo, hi] = mode === 'real' ? LIMITS.realMs : LIMITS.gameMin;
  const t = Math.min(hi, Math.max(lo, Math.round(total)));
  return {
    id: newId('t'),
    name: Array.from(name.trim()).slice(0, LIMITS.timerName).join(''),
    mode,
    total: t,
    left: t,
    endsAt: null,
  };
}

/** 大字的倒數（主持人的預覽與玩家視窗共用） */
import { useEffect, useState } from 'react';
import { leftOf, type PlayerState, showLeft } from './model';
import { S } from './strings';

/** 每 0.2 秒重畫一次；分頁在背景時瀏覽器會自己放慢 */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [active]);
  return now;
}
export function Face({ state: s, big }: { state: PlayerState; big?: boolean }) {
  const now = useNow(s.run.state === 'running');
  const left = Math.max(0, leftOf(s.run, now));
  const total = Math.max(1, s.minutes * 60000);
  const part = Math.min(1, left / total);
  const done = s.run.state === 'done';
  return (
    <div
      className="flex w-full min-w-0 flex-col items-center justify-center gap-[2.5cqw] overflow-hidden rounded-lg bg-[#14161a] p-[5cqw] text-center text-[#f3f1ea]"
      style={{ minHeight: big ? '100%' : undefined }}
      data-testid="timer-face"
      data-state={s.run.state}
    >
      <p className="m-0 text-[clamp(0.8rem,2.6cqw,2rem)] opacity-75">
        {[s.title, s.step].filter(Boolean).join('　')}
      </p>
      <h2 className="m-0 break-words font-bold text-[clamp(1.4rem,7cqw,6rem)] leading-tight">
        {s.name || '（沒有名字）'}
      </h2>
      <p
        className="m-0 font-bold font-mono text-[clamp(3rem,21cqw,19rem)] tabular-nums leading-none"
        style={{ color: done ? '#ff6b5c' : undefined }}
        role="timer"
        aria-live="off"
      >
        {showLeft(left)}
      </p>
      <div className="h-[clamp(8px,1.6cqw,20px)] w-full max-w-[90%] overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full"
          style={{ width: `${part * 100}%`, background: s.color }}
        />
      </div>
      <p className="m-0 min-h-[1.5em] whitespace-pre-line break-words text-[clamp(1rem,3.4cqw,2.6rem)]">
        {done ? S.player.done : s.run.state === 'paused' ? S.player.paused : s.note}
      </p>
      {s.next ? (
        <p className="m-0 text-[clamp(0.8rem,2.4cqw,1.8rem)] opacity-70">
          {S.player.next}
          {s.next}
        </p>
      ) : null}
    </div>
  );
}

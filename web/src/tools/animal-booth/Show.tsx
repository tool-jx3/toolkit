/** 開拍的小戲：拉開布幕、每一格倒數 3、2、1、拍，最後把相片印出來。拍到的就是設定好的那幾格。 */
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/ui';
import type { Darkroom, Extras } from './darkroom';
import { usedCuts } from './darkroom';
import { type BoothDoc, tool } from './model';
import { patchView, useView } from './session';
import { cellsOf, develop, layoutOf } from './sheet';
import { beep, ding, shutter, whir } from './sound';

/** 每個數字幾秒、拍完停幾秒 */
const COUNT = 0.75;
const HOLD = 0.95;
const OPEN = 0.9;
const PRINT = 2.4;
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function Show({ room, doc, extras }: { room: Darkroom; doc: BoothDoc; extras: Extras }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLCanvasElement>(null);
  const { sound } = useView((s) => s.data);
  const [shot, setShot] = useState(0);
  const [count, setCount] = useState<number | null>(null);
  const [state, setState] = useState<'open' | 'count' | 'flash' | 'print' | 'done'>('open');
  const cuts = usedCuts(doc);
  const cells = cellsOf(doc.paper);
  const box = cells[Math.min(shot, cells.length - 1)] ?? [0, 0, 1, 1];
  const aspect = box[2] / box[3];
  const l = layoutOf(doc.paper.layout);
  const close = () => patchView({ show: false, tab: 'photo' });

  // biome-ignore lint/correctness/useExhaustiveDependencies: 開演之後照開演時的設定走完
  useEffect(() => {
    let raf = 0;
    let gone = false;
    let last = 0;
    let clock = -OPEN;
    let said = '';
    /* 慢的裝置：畫小一點，倒數才跟得上 */
    let sharp = 1;
    const each = COUNT * 3 + HOLD;
    const paintPage = (n: number) => {
      const c = page.current;
      const x = c?.getContext('2d');
      if (!c || !x) return;
      const k = c.width / l.w;
      x.clearRect(0, 0, c.width, c.height);
      room.sheet(x, tool.now(), k, extras, { slot: 'show', shown: (i) => i < n });
    };
    const say = (key: string, act: () => void) => {
      if (said === key) return;
      said = key;
      act();
    };
    const tick = (now: number) => {
      if (gone) return;
      raf = requestAnimationFrame(tick);
      /* 一格畫太久時時鐘跟著等，才不會跳過閃光那一下 */
      if (last) clock += Math.min(0.25, (now - last) / 1000);
      last = now;
      const t = clock;
      if (t < 0) return;
      const i = Math.floor(t / each);
      if (i >= cuts.length) {
        const p = t - each * cuts.length;
        if (p < PRINT)
          say('print', () => {
            setCount(null);
            setState('print');
            paintPage(cuts.length);
            if (sound) whir();
          });
        else
          say('done', () => {
            setState('done');
            if (sound) ding();
            cancelAnimationFrame(raf);
            gone = true;
          });
        return;
      }
      const u = t - i * each;
      const cut = cuts[i];
      const c = canvas.current;
      const x = c?.getContext('2d');
      if (!cut || !c || !x) return;
      const n = 3 - Math.floor(u / COUNT);
      if (n > 0) {
        say(`${i}-${n}`, () => {
          setShot(i);
          setState('count');
          setCount(n);
          if (sound) beep(n === 1);
        });
        /* 3 的時候還在準備，2 開始擺好 */
        const ready = n < 3 || i === 0;
        const live = ready
          ? cut
          : { ...cut, acts: cut.acts.map((a) => ({ ...a, pose: 'd-bounce' })) };
        const from = performance.now();
        room.shoot(x, c.width, c.height, live, doc.dolls, extras, { t, sharp });
        const took = performance.now() - from;
        if (took > 70) sharp = Math.max(0.3, sharp * 0.75);
        return;
      }
      say(`${i}-0`, () => {
        room.shoot(x, c.width, c.height, cut, doc.dolls, extras);
        develop(x, c.width, c.height, doc.paper.filter);
        setCount(null);
        setState('flash');
        if (sound) shutter();
        paintPage(i + 1);
      });
    };
    paintPage(0);
    raf = requestAnimationFrame(tick);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const printing = state === 'print' || state === 'done';
  const pageW = 300;
  return (
    <div
      className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface"
      data-testid="booth-show"
      data-state={state}
    >
      <div className="flex items-center gap-2 border-b border-border px-2 py-1.5">
        <span className="text-sm text-muted" aria-live="polite">
          {state === 'done'
            ? '印好了！'
            : printing
              ? '正在印…'
              : `第 ${shot + 1} 格，共 ${cuts.length} 格`}
        </span>
        <span className="flex-1" />
        <Button size="sm" variant={state === 'done' ? 'primary' : undefined} onClick={close}>
          {state === 'done' ? '去畫畫、貼貼紙' : '跳過'}
        </Button>
      </div>
      <div className="relative flex h-[min(70dvh,680px)] items-center justify-center gap-4 overflow-hidden bg-[#f7dfe6] p-4 sm:gap-8">
        {printing ? (
          <div className="relative flex h-full flex-col items-center">
            <div className="z-10 h-4 w-[min(360px,80vw)] flex-none rounded-full bg-[#5d4350] shadow-2" />
            <div className="-mt-2 min-h-0 flex-1 overflow-hidden px-3 pb-3">
              <canvas
                ref={(el) => {
                  /* 印的時候換到出口：把畫好的搬過來 */
                  if (!el || el.dataset.done) return;
                  el.dataset.done = '1';
                  const x = el.getContext('2d');
                  if (x) room.sheet(x, tool.now(), el.width / l.w, extras, { slot: 'print' });
                }}
                width={Math.round((l.w / Math.max(l.w, l.h)) * 1000)}
                height={Math.round((l.h / Math.max(l.w, l.h)) * 1000)}
                className="block h-full w-auto max-w-[80vw] object-contain shadow-2"
                style={
                  calm()
                    ? undefined
                    : { animation: `booth-print ${PRINT - 0.2}s cubic-bezier(.3,.1,.4,1) both` }
                }
              />
            </div>
          </div>
        ) : (
          <>
            <div
              className="relative max-h-full min-w-0 flex-1 overflow-hidden rounded-lg border-8 border-white bg-white shadow-2"
              style={{
                aspectRatio: String(aspect),
                maxWidth: `min(100%, calc(min(66dvh, 640px) * ${aspect}))`,
              }}
            >
              <canvas
                ref={canvas}
                width={Math.round(aspect >= 1 ? 720 : 720 * aspect)}
                height={Math.round(aspect >= 1 ? 720 / aspect : 720)}
                className="block size-full"
              />
              {count ? (
                <span
                  key={`${shot}-${count}`}
                  aria-hidden
                  className="absolute inset-0 flex items-center justify-center text-[clamp(72px,22vmin,170px)] font-black text-white [text-shadow:0_4px_18px_rgba(120,40,80,.55)]"
                  style={{ animation: 'booth-count .7s ease-out both' }}
                >
                  {count}
                </span>
              ) : null}
              {state === 'flash' ? (
                <span
                  key={shot}
                  aria-hidden
                  className="absolute inset-0 bg-white"
                  style={{ animation: `booth-flash ${calm() ? 0.9 : 0.6}s ease-out both` }}
                />
              ) : null}
              {state === 'open' ? (
                <span aria-hidden className="absolute inset-0 flex">
                  {[0, 1].map((s) => (
                    <span
                      key={s}
                      className="h-full w-1/2"
                      style={{
                        background:
                          'repeating-linear-gradient(90deg,#e58aa5 0 14px,#f2a9bd 14px 30px,#d9748f 30px 38px)',
                        transformOrigin: s ? 'right' : 'left',
                        animation: `booth-curtain ${OPEN}s ease-in both`,
                      }}
                    />
                  ))}
                </span>
              ) : null}
            </div>
            <canvas
              ref={page}
              width={pageW}
              height={Math.round((pageW * l.h) / l.w)}
              aria-hidden
              className="hidden max-h-full w-[min(24%,170px)] flex-none self-center object-contain shadow-2 sm:block"
            />
          </>
        )}
      </div>
      <style>{`
@keyframes booth-count { from { transform: scale(1.7); opacity: 0 } 25% { transform: scale(1); opacity: 1 } 75% { transform: scale(1); opacity: 1 } to { transform: scale(.8); opacity: 0 } }
@keyframes booth-flash { from { opacity: ${calm() ? 0.35 : 1} } to { opacity: 0 } }
@keyframes booth-curtain { from { transform: scaleX(1) } to { transform: scaleX(0) } }
@keyframes booth-print { from { transform: translateY(-100%) } 30% { transform: translateY(-72%) } 40% { transform: translateY(-70%) } 65% { transform: translateY(-34%) } 72% { transform: translateY(-32%) } to { transform: translateY(0) } }
`}</style>
    </div>
  );
}

/** 錄自己彈的：先數一小節，照格子對齊，寫進紙帶。 */

import { tool } from './model';
import { beatsFor, MAX_BEATS, type Note, TICKS, tidy } from './music';
import { planKit } from './plan';
import { live, viewNow } from './session';

export type RecordState = 'idle' | 'count' | 'on';
let state: RecordState = 'idle';
let taken: Note[] = [];
let zero = 0;
let per = 0.5;
let timer = 0;
let clock: (() => number) | null = null;
const subs = new Set<() => void>();
const say = (s: RecordState) => {
  state = s;
  for (const f of subs) f();
};
export const recorder = {
  state: () => state,
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  },
  async start(): Promise<void> {
    if (state !== 'idle') return;
    live.pause();
    const { ctx, box } = await live.engine();
    const d = tool.now();
    per = 60 / d.bpm;
    taken = [];
    zero = ctx.currentTime + 0.15 + d.bar * per;
    clock = () => ctx.currentTime;
    const old = viewNow().over
      ? planKit().make({ ...d, end: 'stop', laps: 1, stopAt: 100, lead: 0, tail: 0 }).hits
      : [];
    let next = 0;
    let beat = -d.bar;
    /* 節拍器：短短一聲，第一拍高一點 */
    const click = (at: number, first: boolean) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = first ? 1900 : 1300;
      g.gain.setValueAtTime(0.05, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.045);
      o.connect(g).connect(ctx.destination);
      o.start(at);
      o.stop(at + 0.06);
    };
    say('count');
    const feed = () => {
      const until = ctx.currentTime + 0.3;
      while (zero + beat * per < until) {
        const at = zero + beat * per;
        if (at > ctx.currentTime) click(at, ((beat % d.bar) + d.bar) % d.bar === 0);
        beat++;
      }
      while (next < old.length && zero + old[next]!.at < until) {
        const h = old[next++]!;
        box.strike(h.p, Math.max(ctx.currentTime, zero + h.at), 0.7, true);
      }
      if (state === 'count' && ctx.currentTime >= zero - per * 0.5) say('on');
      if (ctx.currentTime > zero + MAX_BEATS * per) recorder.stop();
    };
    clearInterval(timer);
    timer = window.setInterval(feed, 40);
    feed();
  },
  note(p: number): void {
    if (state === 'idle' || !clock) return;
    const snap = viewNow().snap;
    const t = Math.round((((clock() - zero) / per) * TICKS) / snap) * snap;
    if (t >= 0) taken.push({ t, p });
  },
  /** 回傳錄到幾個音 */
  stop(): number {
    if (state === 'idle') return 0;
    clearInterval(timer);
    clock = null;
    live.pause();
    const got = taken;
    taken = [];
    if (got.length)
      tool.edit((d) => {
        const all = viewNow().over ? [...d.notes, ...got] : got;
        const need = beatsFor(all, d.bar);
        d.beats = viewNow().over ? Math.max(d.beats, need) : need;
        d.notes = tidy(all, d.beats);
      });
    void live.engine().then(({ box }) => box.clear());
    say('idle');
    return got.length;
  },
};
/** 彈一個音：螢幕上的鍵、電腦鍵盤、MIDI 鍵盤都走這裡 */
export const press = (p: number): void => {
  live.tap(p);
  recorder.note(p);
};

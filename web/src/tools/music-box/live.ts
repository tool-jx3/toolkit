/** 即時播放：照時間表撥齒、彈一個音、跟著播放錄音。時間以聲音的時鐘為準。 */
import { createPlaybackClock } from '@/ui/usePlayback';
import { type MusicBoxDoc, tool } from './model';
import { COGS, cogTimes, planOf, powerOf } from './offline';
import type { Plan } from './plan';
import { type BoxKit, boxKit, type Wired } from './sound';

/** 一次先排好幾秒內的聲音 */
const AHEAD = 0.35;
export interface Tap {
  /** performance.now() 的毫秒 */
  at: number;
  p: number;
}
export interface LiveBox {
  readonly playing: boolean;
  readonly clock: ReturnType<typeof createPlaybackClock>['clock'];
  plan(): Plan;
  /** 目前第幾秒 */
  time(): number;
  play(from?: number): Promise<void>;
  pause(): void;
  seek(sec: number): void;
  tap(p: number): void;
  /** 錄音用：打開聲音，拿到時鐘與音源 */
  engine(): Promise<{ ctx: AudioContext; box: Wired }>;
  taps(): readonly Tap[];
  /** 文件變了：聲音、時間表重新來 */
  refresh(): void;
  subscribe(fn: () => void): () => void;
  dispose(): void;
}

export function createLive(): LiveBox {
  const kit: BoxKit = boxKit();
  const { clock, set: setClock } = createPlaybackClock(0);
  const subs = new Set<() => void>();
  let ctx: AudioContext | null = null;
  let box: Wired | null = null;
  let doc: MusicBoxDoc = tool.now();
  let plan = planOf(doc);
  let cogs: number[] = [];
  let playing = false;
  let pos = 0;
  /** 聲音時鐘的這一刻是第 0 秒 */
  let zero = 0;
  let sent = 0;
  let sentCog = 0;
  let round = 0;
  let timer = 0;
  let raf = 0;
  let taps: Tap[] = [];
  const tell = () => {
    for (const f of subs) f();
  };
  const isLoop = () => doc.end === 'loop';
  const early = () => (doc.sound.kind === 'eternal' ? kit.SWELL + 0.1 : 0);
  const wake = async () => {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      box = kit.wire(ctx, ctx.destination, doc.sound);
    }
    if (ctx.state !== 'running') await ctx.resume();
  };
  const time = () => {
    if (!playing || !ctx) return pos;
    const t = ctx.currentTime - zero;
    return isLoop() ? ((t % plan.total) + plan.total) % plan.total : Math.max(0, t);
  };
  /** 從 pos 之後的第一個音開始排 */
  const aim = () => {
    const t = playing && ctx ? time() : pos;
    sent = plan.hits.findIndex((h) => h.at >= t - 0.001);
    if (sent < 0) sent = plan.hits.length;
    sentCog = cogs.findIndex((x) => x >= t);
    if (sentCog < 0) sentCog = cogs.length;
    round = playing && ctx && isLoop() ? Math.floor((ctx.currentTime - zero) / plan.total) : 0;
  };
  const feed = () => {
    if (!playing || !ctx || !box) return;
    const now = ctx.currentTime;
    const until = now + AHEAD + early();
    for (let guard = 0; guard < 4000; guard++) {
      if (sent >= plan.hits.length) {
        if (!isLoop() || !plan.hits.length) break;
        sent = 0;
        sentCog = 0;
        round++;
      }
      const h = plan.hits[sent]!;
      const at = zero + round * plan.total + h.at;
      if (at > until) break;
      box.strike(h.p, Math.max(now, at), powerOf(h.i, doc), true);
      sent++;
    }
    while (sentCog < cogs.length) {
      const at = zero + round * plan.total + cogs[sentCog]!;
      if (at > now + AHEAD) break;
      if (at > now - 0.05) box.tick(at);
      sentCog++;
    }
  };
  const halt = () => {
    clearInterval(timer);
    cancelAnimationFrame(raf);
  };
  const frame = () => {
    const t = time();
    if (!isLoop() && t >= plan.total) {
      pos = plan.total;
      playing = false;
      halt();
      setClock(pos);
      tell();
      return;
    }
    setClock(t);
    raf = requestAnimationFrame(frame);
  };
  const begin = () => {
    if (!ctx || !box) return;
    zero = ctx.currentTime + 0.04 - pos;
    playing = true;
    aim();
    if (doc.wind && !isLoop() && pos < 0.15) box.windUp(zero + 0.1);
    halt();
    timer = window.setInterval(feed, 60);
    feed();
    raf = requestAnimationFrame(frame);
  };
  const api: LiveBox = {
    get playing() {
      return playing;
    },
    clock,
    plan: () => plan,
    time,
    async play(from) {
      await wake();
      if (from !== undefined) pos = from;
      if (pos >= plan.total - 0.05) pos = 0;
      box?.clear(true);
      begin();
      tell();
    },
    pause() {
      if (!playing) return;
      pos = time();
      playing = false;
      halt();
      box?.clear(true);
      setClock(pos);
      tell();
    },
    seek(sec) {
      pos = Math.min(plan.total, Math.max(0, sec));
      if (playing) {
        box?.clear(true);
        begin();
      }
      setClock(pos);
      tell();
    },
    tap(p) {
      taps = [...taps.filter((t) => performance.now() - t.at < 6000), { at: performance.now(), p }];
      void wake().then(() => {
        if (ctx) box?.strike(p, ctx.currentTime + 0.004, 0.95);
      });
      tell();
    },
    taps: () => taps,
    async engine() {
      await wake();
      return { ctx: ctx!, box: box! };
    },
    refresh() {
      const next = tool.now();
      if (next === doc) return;
      const beat = plan.beatAt(time());
      const was = doc;
      doc = next;
      if (next.sound !== was.sound) box?.set(next.sound);
      const same =
        next.notes === was.notes &&
        next.beats === was.beats &&
        next.bpm === was.bpm &&
        next.end === was.end &&
        next.laps === was.laps &&
        next.stopAt === was.stopAt &&
        next.wind === was.wind &&
        next.bar === was.bar &&
        next.sound.kind === was.sound.kind &&
        next.sound.room === was.sound.room;
      if (same) return;
      const old = time();
      const lead = plan.lead;
      plan = planOf(doc);
      cogs = cogTimes(plan, doc.bpm / 60, isLoop());
      /* 停在同一拍，不是同一秒 */
      const to = old <= lead ? Math.min(old, plan.lead) : plan.secAt(Math.min(plan.last, beat));
      pos = Math.min(plan.total, to);
      if (playing) {
        box?.clear();
        const c = ctx!;
        zero = c.currentTime - pos;
        aim();
        feed();
      }
      setClock(pos);
      tell();
    },
    subscribe(fn) {
      subs.add(fn);
      return () => {
        subs.delete(fn);
      };
    },
    dispose() {
      halt();
      playing = false;
      box?.close();
      void ctx?.close().catch(() => undefined);
      ctx = null;
      box = null;
    },
  };
  cogs = cogTimes(plan, doc.bpm / 60, isLoop());
  return api;
}
export { COGS };

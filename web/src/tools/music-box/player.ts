/** 給玩家的網頁：一張一張拍好的音樂盒＋現場合成的聲音。自給自足（toString 放進 HTML），不可以用到函式外面的東西。 */
import type { Spark, SparkKit } from './fx';
import type { planKit } from './plan';
import type { BoxKit, SoundSet } from './sound';

export interface PlayerConfig {
  title: string;
  intro: string;
  done: string;
  mode: 'auto' | 'crank';
  w: number;
  h: number;
  /** 蓋子從關到開；最後一張就是打開的樣子 */
  lids: string[];
  /** 會動的範圍，與一輪的每一格 */
  cut: { x: number; y: number; w: number; h: number };
  cycle: string[];
  /** 一輪幾拍 */
  per: number;
  /** 音、齒尖、齒根（0～1） */
  tips: [p: number, x: number, y: number, bx: number, by: number][];
  /** 格、音、格、音… */
  notes: number[];
  beats: number;
  bar: number;
  bpm: number;
  end: 'stop' | 'slow' | 'loop';
  laps: number;
  stopAt: number;
  wind: boolean;
  lead: number;
  tail: number;
  sound: SoundSet;
  star: 'meteor' | 'note' | 'firefly' | 'petal' | 'none';
  starColor: string;
  air: 'none' | 'twinkle' | 'snow' | 'ember' | 'dust';
  range: [low: number, high: number];
  labels: Record<string, string>;
}
export interface PlayerLibs {
  box: () => BoxKit;
  plan: typeof planKit;
  fx: () => SparkKit;
}

export function mountBox(
  root: HTMLElement,
  o: PlayerConfig,
  libs: PlayerLibs,
): { destroy(): void } {
  const kit = libs.box();
  const fx = libs.fx();
  const notes: { t: number; p: number }[] = [];
  for (let i = 0; i + 1 < o.notes.length; i += 2)
    notes.push({ t: o.notes[i] as number, p: o.notes[i + 1] as number });
  const crank = o.mode === 'crank';
  const plan = libs.plan().make({
    notes,
    beats: o.beats,
    bpm: o.bpm,
    end: crank && o.end === 'slow' ? 'stop' : o.end,
    laps: o.laps,
    stopAt: o.stopAt,
    lead: crank ? 0 : o.lead,
    tail: o.tail,
  });
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const say = (k: string) => o.labels[k] || '';

  root.replaceChildren();
  root.classList.add('mb');
  const back = make('div', 'mb-back');
  const frame = make('div', 'mb-frame');
  frame.style.setProperty('--mb-ratio', String(o.w / o.h));
  const canvas = make('canvas', 'mb-canvas');
  canvas.width = o.w;
  canvas.height = o.h;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', o.title || say('name'));
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const cover = make('div', 'mb-cover');
  const foot = make('div', 'mb-foot');
  const end = make('div', 'mb-end');
  end.setAttribute('role', 'status');
  frame.append(canvas, cover);
  root.append(back, frame, end, foot);

  /* 圖：先載好第一張就能看，其他的邊等邊載 */
  const load = (src: string) => {
    const i = new Image();
    i.src = src;
    return i;
  };
  const lids = o.lids.map(load);
  const cycle = o.cycle.map(load);
  const good = (i: HTMLImageElement | undefined) => !!i && i.complete && i.naturalWidth > 0;
  back.style.backgroundImage = `url(${o.lids[o.lids.length - 1]})`;

  type State = 'cover' | 'open' | 'play' | 'done';
  let state: State = 'cover';
  const set = (s: State) => {
    state = s;
    root.dataset.state = s;
  };
  set('cover');
  let ctx: AudioContext | null = null;
  let box: ReturnType<BoxKit['wire']> | null = null;
  let quiet = false;
  let dead = false;
  const sparks: { at: number; p: number; seed: number }[] = [];
  const lit = new Map<number, number>();
  const wall = () => performance.now() / 1000;
  /** 打開蓋子的時刻 */
  let opened = 0;
  let beat = 0;
  /* 自動播放：聲音時鐘的第 0 秒 */
  let zero = 0;
  let sent = 0;
  let shown = 0;
  let round = 0;
  /* 手搖：現在的速度、想要的速度 */
  let speed = 0;
  let want = 0;
  let next = 0;
  let lap = 0;
  let cog = 0;
  let timer = 0;
  let raf = 0;
  let seed = 0;

  const power = (i: number) => {
    const n = notes[i];
    return 0.86 + (n && n.t % (o.bar * 12) === 0 ? 0.08 : 0) + 0.06 * Math.sin(i * 12.9);
  };
  const flash = (p: number) => {
    const t = wall();
    lit.set(p, t);
    sparks.push({ at: t, p, seed: ++seed * 7 + p });
    if (sparks.length > 90) sparks.shift();
  };

  /* ---------- 自動 ---------- */
  const early = o.sound.kind === 'eternal' ? kit.SWELL + 0.1 : 0;
  const feed = () => {
    if (!ctx || !box || state === 'done' || crank) return;
    const now = ctx.currentTime;
    for (let guard = 0; guard < 4000; guard++) {
      if (sent >= plan.hits.length) {
        if (o.end !== 'loop' || !plan.hits.length) break;
        sent = 0;
        round++;
      }
      const h = plan.hits[sent];
      if (!h) break;
      const at = zero + round * plan.total + h.at;
      if (at > now + 0.4 + early) break;
      box.strike(h.p, Math.max(now, at), power(h.i), true);
      sent++;
    }
  };
  const begin = () => {
    beat = 0;
    sent = shown = round = next = lap = 0;
    cog = 0;
    speed = want = 0;
    sparks.length = 0;
    end.replaceChildren();
    opened = wall();
    if (ctx && box) {
      zero = ctx.currentTime + 0.08;
      if (o.wind && !crank && o.end !== 'loop') box.windUp(zero + 0.1);
    }
    set('open');
    clearInterval(timer);
    timer = window.setInterval(feed, 60);
    feed();
    raf ||= requestAnimationFrame(tick);
  };
  const finish = () => {
    if (state === 'done') return;
    set('done');
    clearInterval(timer);
    want = speed = 0;
    dial.hidden = true;
    if (o.done) end.append(make('p', 'mb-done', o.done));
    const again = make('button', 'mb-btn', say('again'));
    again.type = 'button';
    again.addEventListener('click', () => {
      dial.hidden = !crank;
      begin();
    });
    end.append(again);
  };

  /* ---------- 一格 ---------- */
  let was = 0;
  const lead = crank ? 1.1 : Math.max(0.9, o.lead * 0.8 + 0.25);
  const tick = (ms: number) => {
    raf = 0;
    if (dead) return;
    const t = ms / 1000;
    const dt = Math.min(0.1, was ? t - was : 0);
    was = t;
    const now = wall();
    let open = state === 'cover' ? 0 : state === 'open' ? Math.min(1, (now - opened) / lead) : 1;
    if (state === 'open' && open >= 1) set('play');
    open = open * open * (3 - 2 * open);
    if (crank) {
      if (state === 'play' || state === 'open') {
        /* 放手之後慢慢停下來 */
        speed += (want - speed) * (1 - Math.exp(-dt * (want > speed ? 9 : 4.5)));
        if (speed < 0.02 && !want) speed = 0;
        turn((speed * dt * o.bpm) / 60);
      }
    } else if (ctx && state !== 'cover' && state !== 'done') {
      let s = ctx.currentTime - zero;
      const loops = o.end === 'loop' ? Math.max(0, Math.floor(s / plan.total)) : 0;
      if (o.end === 'loop') s -= loops * plan.total;
      beat = plan.beatAt(s) + loops * o.beats;
      while (plan.hits.length) {
        const k = Math.floor(shown / plan.hits.length);
        const h = plan.hits[shown % plan.hits.length];
        if (!h || (k > 0 && o.end !== 'loop') || k > loops || (k === loops && h.at > s)) break;
        flash(h.p);
        shown++;
      }
      if (o.end !== 'loop' && s >= plan.total - 0.4) finish();
    }
    draw(open, now);
    root.dataset.beat = beat.toFixed(2);
    raf = requestAnimationFrame(tick);
  };
  /** 往前轉幾拍 */
  function turn(by: number) {
    if (by <= 0 || !plan.hits.length) return;
    const stop = o.end === 'loop' ? Number.POSITIVE_INFINITY : plan.last;
    const to = Math.min(stop, beat + by);
    for (let guard = 0; guard < 400; guard++) {
      const h = plan.hits[next];
      if (!h) {
        if (o.end !== 'loop') break;
        next = 0;
        lap++;
        continue;
      }
      const at = plan.beatAt(h.at) + lap * o.beats;
      if (at > to) break;
      if (ctx && box) box.strike(h.p, ctx.currentTime + 0.005, power(h.i));
      flash(h.p);
      next++;
    }
    const step = o.bpm / 60 / 9;
    if (Math.floor(to / step) !== cog) {
      cog = Math.floor(to / step);
      if (ctx && box) box.tick(ctx.currentTime + 0.002);
    }
    beat = to;
    if (beat >= stop) {
      want = 0;
      window.setTimeout(() => {
        if (!dead && beat >= stop) finish();
      }, 1800);
    }
  }
  const draw = (open: number, now: number) => {
    const { w, h } = o;
    const last = lids.length - 1;
    const at = open * last;
    const i = Math.floor(at);
    g.globalAlpha = 1;
    g.clearRect(0, 0, w, h);
    const a = lids[i];
    const b = lids[Math.min(last, i + 1)];
    if (good(a)) g.drawImage(a as HTMLImageElement, 0, 0, w, h);
    if (at > i && good(b)) {
      g.globalAlpha = at - i;
      g.drawImage(b as HTMLImageElement, 0, 0, w, h);
      g.globalAlpha = 1;
    }
    if (open >= 1) {
      /* 兩格之間疊起來，轉得比較順 */
      const c = ((beat / o.per) % 1) * cycle.length;
      const k = Math.floor(c);
      const p = cycle[k % cycle.length];
      const q = cycle[(k + 1) % cycle.length];
      const { cut } = o;
      if (good(p)) g.drawImage(p as HTMLImageElement, cut.x, cut.y, cut.w, cut.h);
      if (good(q)) {
        g.globalAlpha = c - k;
        g.drawImage(q as HTMLImageElement, cut.x, cut.y, cut.w, cut.h);
        g.globalAlpha = 1;
      }
    }
    if (state === 'cover') return;
    /* 響的齒亮一下 */
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'butt';
    o.tips.forEach((v, n) => {
      const from = lit.get(v[0]);
      if (from === undefined) return;
      const hot = Math.exp(-(now - from) * 3.2);
      if (hot < 0.03) {
        lit.delete(v[0]);
        return;
      }
      const m = o.tips[n + 1] || o.tips[n - 1] || v;
      g.globalAlpha = Math.min(1, hot);
      g.strokeStyle = o.starColor;
      g.lineWidth = Math.max(1.2, Math.hypot((m[1] - v[1]) * w, (m[2] - v[2]) * h) * 0.7);
      g.beginPath();
      g.moveTo(v[1] * w, v[2] * h);
      g.lineTo(v[3] * w, v[4] * h);
      g.stroke();
    });
    g.restore();
    fx.air(g, w, h, now, o.air, 0);
    if (o.star === 'none') return;
    const spots = new Map(o.tips.map((v) => [v[0], v]));
    const list: Spark[] = [];
    for (const s of sparks) {
      const age = now - s.at;
      const v = spots.get(s.p);
      if (!v || age > fx.LIFE) continue;
      list.push({
        age,
        x: v[1],
        y: v[2],
        high: Math.min(1, Math.max(0, (s.p - o.range[0]) / (o.range[1] - o.range[0]))),
        seed: s.seed,
      });
    }
    fx.draw(g, w, h, list, o.star, o.starColor);
  };

  /* ---------- 操作 ---------- */
  const wake = async () => {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      box = kit.wire(ctx, ctx.destination, quiet ? { ...o.sound, volume: 0 } : o.sound);
    }
    if (ctx.state !== 'running') await ctx.resume();
  };
  const dial = make('button', 'mb-dial');
  dial.type = 'button';
  dial.hidden = true;
  dial.setAttribute('aria-label', say('crank'));
  const arm = make('span', 'mb-arm');
  dial.append(arm, make('span', 'mb-hint', say('crank')));
  let hold = 0;
  let angle = 0;
  let spin = 0;
  const angleOf = (e: PointerEvent) => {
    const r = dial.getBoundingClientRect();
    return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
  };
  const face = () => {
    arm.style.transform = `rotate(${((beat / 2) * 360).toFixed(1)}deg)`;
  };
  dial.addEventListener('pointerdown', (e) => {
    dial.setPointerCapture(e.pointerId);
    angle = angleOf(e);
    spin = 0;
    hold = window.setTimeout(() => {
      want = 1;
    }, 130);
  });
  dial.addEventListener('pointermove', (e) => {
    if (!dial.hasPointerCapture(e.pointerId)) return;
    const a = angleOf(e);
    let d = a - angle;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    angle = a;
    spin += Math.abs(d);
    /* 真的在轉圈：照手的速度，不用自動轉 */
    if (spin > 0.5) {
      clearTimeout(hold);
      want = 0;
      speed = 0;
      if (state === 'play') turn(Math.min(1, (Math.abs(d) / (Math.PI * 2)) * 2));
    }
  });
  const release = () => {
    clearTimeout(hold);
    want = 0;
  };
  dial.addEventListener('pointerup', release);
  dial.addEventListener('pointercancel', release);
  dial.addEventListener('contextmenu', (e) => e.preventDefault());
  dial.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
      e.preventDefault();
      want = 1;
    }
  });
  dial.addEventListener('keyup', release);
  dial.addEventListener('blur', release);
  const spinner = window.setInterval(face, 40);

  const mute = make('button', 'mb-mute', say('mute'));
  mute.type = 'button';
  mute.setAttribute('aria-pressed', 'false');
  mute.addEventListener('click', () => {
    quiet = !quiet;
    mute.setAttribute('aria-pressed', String(quiet));
    mute.textContent = say(quiet ? 'unmute' : 'mute');
    box?.set(quiet ? { ...o.sound, volume: 0 } : o.sound);
  });
  foot.append(dial, mute);
  mute.hidden = true;

  if (o.title) cover.append(make('h1', 'mb-title', o.title));
  if (o.intro) cover.append(make('p', 'mb-intro', o.intro));
  const go = make('button', 'mb-btn', say('open'));
  go.type = 'button';
  go.addEventListener('click', () => {
    go.disabled = true;
    void wake()
      .catch(() => undefined)
      .then(() => {
        if (dead) return;
        cover.remove();
        mute.hidden = false;
        dial.hidden = !crank;
        begin();
        if (crank) dial.focus({ preventScroll: true });
      });
  });
  cover.append(go);
  raf = requestAnimationFrame(tick);
  root.dataset.ready = 'true';

  /* 切到別的分頁：聲音先停住，回來再接著 */
  const seen = () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else void ctx.resume();
  };
  document.addEventListener('visibilitychange', seen);
  return {
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      clearInterval(timer);
      clearInterval(spinner);
      clearTimeout(hold);
      document.removeEventListener('visibilitychange', seen);
      box?.close();
      void ctx?.close().catch(() => undefined);
      root.replaceChildren();
    },
  };
}

export const playerCss = (c: string): string => `
${c}{position:relative;height:100dvh;min-height:320px;overflow:hidden;background:#0c0d14;color:#f6efe0;font-family:"Noto Serif TC","Songti TC",serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;-webkit-user-select:none;user-select:none}
${c} *{box-sizing:border-box}
${c} [hidden]{display:none!important}
${c} .mb-back{position:absolute;inset:-60px;background-size:cover;background-position:center;filter:blur(34px) brightness(.7)}
${c} .mb-frame{position:relative;width:min(100vw,calc((100dvh - 132px) * var(--mb-ratio)));aspect-ratio:var(--mb-ratio)}
${c} .mb-canvas{display:block;width:100%;height:100%;border-radius:10px}
${c} .mb-cover{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;text-align:center;background:rgba(8,9,16,.42);border-radius:10px}
${c} .mb-title{margin:0;font-size:clamp(24px,6vmin,46px);font-weight:600;letter-spacing:.08em;text-shadow:0 2px 14px rgba(0,0,0,.7)}
${c} .mb-intro,${c} .mb-done{margin:0;max-width:34em;font-size:clamp(15px,2.6vmin,19px);line-height:1.9;white-space:pre-wrap;text-shadow:0 1px 8px rgba(0,0,0,.8)}
${c} .mb-btn{font:inherit;font-size:17px;min-height:48px;padding:8px 26px;border-radius:999px;border:1px solid rgba(255,236,190,.75);background:rgba(28,20,12,.78);color:#ffeec4;cursor:pointer}
${c} .mb-btn:hover{background:rgba(70,48,24,.9)}
${c} button:focus-visible{outline:3px solid #ffd98a;outline-offset:3px}
${c} .mb-foot{position:relative;min-height:104px;display:flex;align-items:center;justify-content:center;gap:18px}
${c} .mb-dial{position:relative;width:104px;height:104px;border-radius:50%;border:2px solid rgba(255,226,160,.8);background:radial-gradient(circle,#5a3d1f,#22160b);touch-action:none;cursor:grab;color:#ffeec4;font:inherit}
${c} .mb-dial:active{cursor:grabbing}
${c} .mb-arm{position:absolute;left:50%;top:50%;width:10px;height:44px;margin:-44px 0 0 -5px;border-radius:5px;background:linear-gradient(90deg,#f3d48c,#a57a33);transform-origin:50% 100%}
${c} .mb-arm::after{content:"";position:absolute;left:-7px;top:-8px;width:24px;height:24px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#c98a55,#5d3517)}
${c} .mb-hint{position:absolute;left:0;right:0;bottom:12px;font-size:12px;text-shadow:0 1px 4px #000;pointer-events:none}
${c} .mb-mute{font:inherit;font-size:14px;min-height:44px;padding:6px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.45);color:#fff;cursor:pointer}
${c} .mb-end{position:absolute;left:0;right:0;bottom:118px;display:flex;flex-direction:column;align-items:center;gap:12px;padding:16px;text-align:center;pointer-events:none}
${c} .mb-end>*{pointer-events:auto}
${c} .mb-end .mb-done{padding:12px 20px;border-radius:12px;background:rgba(8,9,16,.66);animation:mb-in 1.2s both}
@keyframes mb-in{from{opacity:0;transform:translateY(8px)}}
@media (prefers-reduced-motion:reduce){${c} .mb-end .mb-done{animation:none}}
`;

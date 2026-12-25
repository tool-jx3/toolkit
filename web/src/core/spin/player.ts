/**
 * 轉得動的檢視器（spin-viewer 規格 3.6）：旋轉立繪的編輯器、匯出的 HTML，和各立體工具的「可以轉的網頁」用同一份。
 * 匯出時用 `toString()` 放進 HTML，所以 `mountSpin` 裡面**不可以**用到函式外面的東西（規則、畫法從 libs 進來）。
 */
import type { paintSpin, SpinBox, SpinLook, SpinRange, spinRules } from './rules';

export interface SpinConfig extends SpinRange {
  title: string;
  width: number;
  height: number;
  box: SpinBox;
  look: SpinLook;
  auto: boolean;
  /** 一圈幾秒（1 倍速） */
  seconds: number;
  fade: boolean;
  /** 網頁的底色 */
  page: string;
  /** 每一張圖的網址（編輯器直接給畫布，這裡是空的） */
  pics: string[];
  faces: { name: string; pic: string }[];
  /** 不是人物、起點不是正面（立體成品）：不寫朝向，也不列「轉到」 */
  plain?: boolean;
}
/** 編輯器：畫布直接拿、改設定重新掛上時接著轉 */
export interface SpinLive {
  frames: readonly (CanvasImageSource | null)[];
  faces: readonly (CanvasImageSource | null)[];
  angle: number;
  playing: boolean | null;
  speed: number;
  fade: boolean | null;
  face: number;
  /** 轉到哪裡時通知（「這個角度」的圖） */
  onAngle?: (angle: number) => void;
}
export interface SpinLibs {
  rules: typeof spinRules;
  paint: typeof paintSpin;
  live?: SpinLive;
}

export function mountSpin(root: HTMLElement, c: SpinConfig, libs: SpinLibs) {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (text: string, go: () => void, cls = '') => {
    const b = make('button', `sv-btn ${cls}`.trim(), text);
    b.type = 'button';
    b.addEventListener('click', go);
    return b;
  };
  const live = libs.live;
  const rules = libs.rules(c);
  const query = new URLSearchParams(live ? '' : location.search);
  /* OBS 的瀏覽器來源，或網址加 ?clean：只有角色，自己一直轉 */
  const clean = !live && ('obsstudio' in window || query.has('clean'));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches && !clean;
  let angle = rules.keep(live?.angle ?? 0);
  let playing = clean || (live?.playing ?? (c.auto && !calm));
  let speed = live?.speed ?? 1;
  let fade = live?.fade ?? c.fade;
  let face = -1;
  /** 正在轉過去的角度；null＝沒有 */
  let goal: number | null = null;
  /** 放手後的慣性（度／秒） */
  let spin = 0;
  let phase = rules.phaseOf(angle);
  let dead = false;
  root.replaceChildren();
  root.classList.add('sv');
  root.classList.toggle('sv-clean', clean);
  if (!live && !clean && c.page) document.body.style.background = c.page;

  const load = (src: string) => {
    if (!src) return null;
    const i = new Image();
    i.src = src;
    return i;
  };
  const pics = live ? [] : c.pics.map(load);
  const wear = live ? [] : c.faces.map((f) => load(f.pic));
  const usable = (v: CanvasImageSource | null | undefined): CanvasImageSource | null =>
    !v || (v instanceof HTMLImageElement && !(v.complete && v.naturalWidth)) ? null : v;
  /** 還沒好的那一張用最近的 */
  const frame = (i: number): CanvasImageSource | null => {
    const list = live ? live.frames : pics;
    const n = c.count;
    for (let k = 0; k <= n; k++)
      for (const j of [i - k, i + k]) {
        const v = usable(list[c.loop ? ((j % n) + n) % n : j]);
        if (v) return v;
      }
    return null;
  };

  const stage = make('div', 'sv-stage');
  const canvas = make('canvas', 'sv-view');
  canvas.width = c.width;
  canvas.height = c.height;
  canvas.tabIndex = clean ? -1 : 0;
  canvas.setAttribute('role', 'img');
  stage.append(canvas);
  root.append(stage);
  const g = canvas.getContext('2d')!;

  /* ---------- 操作 ---------- */
  const pause = () => {
    playing = false;
    if (live) live.playing = false;
    show();
  };
  const turnTo = (to: number) => {
    playing = false;
    if (live) live.playing = false;
    spin = 0;
    next = -1;
    goal = rules.keep(to);
    show();
  };
  const put = (a: number) => {
    angle = rules.keep(a);
    phase = rules.phaseOf(angle, !c.loop && Math.cos(phase * Math.PI * 2) < 0);
    if (Math.abs(rules.toward(angle, 0)) > 5) dress(-1);
  };
  const chips: HTMLButtonElement[] = [];
  const dress = (n: number) => {
    if (face === n) return;
    face = n;
    if (live) live.face = n;
    chips.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i - 1 === n));
    });
    root.dataset.face = String(n);
  };
  /** 換表情：表情只有正面的圖，先轉回正面 */
  const smile = (n: number) => {
    turnTo(0);
    if (n < 0 || !c.faces[n]) dress(-1);
    else if (Math.abs(rules.toward(angle, 0)) < 1) dress(n);
    else next = n;
  };
  let next = -1;
  const toggle = () => {
    playing = !playing;
    if (live) live.playing = playing;
    goal = null;
    spin = 0;
    show();
  };

  const degree = make('span', 'sv-degree');
  const facing = make('span', 'sv-facing');
  const mix = make('span', 'sv-mix');
  const play = button('', toggle, 'sv-main');
  const slider = make('input', 'sv-slider');
  const jumps: { angle: number; b: HTMLButtonElement }[] = [];
  const speeds: { v: number; b: HTMLButtonElement }[] = [];
  const blend = button('淡入淡出', () => {
    fade = !fade;
    if (live) live.fade = fade;
    show();
  });
  function show() {
    play.textContent = playing ? '暫停' : '自動轉';
    root.dataset.playing = String(playing);
    blend.setAttribute('aria-pressed', String(fade));
    for (const s of speeds) s.b.setAttribute('aria-pressed', String(s.v === speed));
  }
  if (!clean) {
    const panel = make('div', 'sv-panel');
    const top = make('div', 'sv-row');
    const read = make('p', 'sv-read');
    read.append(degree, facing);
    const pace = make('div', 'sv-row');
    pace.setAttribute('role', 'group');
    pace.setAttribute('aria-label', '速度');
    for (const v of [0.25, 0.5, 1, 2]) {
      const b = button(`${v}×`, () => {
        speed = v;
        if (live) live.speed = v;
        show();
      });
      b.setAttribute('aria-label', `${v} 倍速`);
      speeds.push({ v, b });
      pace.append(b);
    }
    top.append(read, play, pace);
    if (!c.plain) top.append(blend);
    slider.type = 'range';
    slider.min = String(c.lo);
    slider.max = String(c.loop ? c.hi - 0.5 : c.hi);
    slider.step = '0.5';
    slider.setAttribute('aria-label', '角度');
    slider.addEventListener('input', () => {
      pause();
      goal = null;
      spin = 0;
      put(Number(slider.value));
    });
    const row = make('div', 'sv-jumps');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', '轉到');
    for (const j of rules.jumps) {
      const b = button(j.label, () => turnTo(j.angle));
      jumps.push({ angle: j.angle, b });
      row.append(b);
    }
    panel.append(top, slider);
    if (!c.plain) panel.append(row);
    if (c.faces.length) {
      const list = make('div', 'sv-row');
      list.setAttribute('role', 'group');
      list.setAttribute('aria-label', '表情');
      list.append(make('span', 'sv-label', '表情'));
      for (const [i, f] of [{ name: '原本' }, ...c.faces].entries()) {
        const b = button(f.name || `表情 ${i}`, () => smile(i - 1));
        b.setAttribute('aria-pressed', String(!i));
        chips.push(b);
        list.append(b);
      }
      panel.append(list);
    }
    if (!c.plain) panel.append(mix);
    root.append(panel);
  }

  /* ---------- 拖曳 ---------- */
  let held: { id: number; x: number; at: number; moved: number } | null = null;
  /** 拖過整個角色的寬大約轉半圈 */
  const perPixel = () => 200 / Math.min(520, Math.max(160, canvas.clientWidth));
  const down = (e: PointerEvent) => {
    if (e.button || held) return;
    held = { id: e.pointerId, x: e.clientX, at: performance.now(), moved: 0 };
    canvas.setPointerCapture(e.pointerId);
    goal = null;
    spin = 0;
  };
  const move = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    const dx = e.clientX - held.x;
    const now = performance.now();
    held.moved += Math.abs(dx);
    if (held.moved < 4) return;
    if (playing) pause();
    const dt = Math.max(8, now - held.at) / 1000;
    held.x = e.clientX;
    held.at = now;
    const d = dx * perPixel();
    spin = spin * 0.5 + (d / dt) * 0.5;
    put(angle + d);
  };
  const up = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    const { moved, at } = held;
    held = null;
    if (moved < 4) {
      /* 只是點一下：換下一個表情 */
      spin = 0;
      if (e.type === 'pointerup' && c.faces.length)
        smile(face + 1 < c.faces.length ? face + 1 : -1);
      return;
    }
    if (performance.now() - at > 90 || calm) spin = 0;
    spin = Math.max(-900, Math.min(900, spin));
  };
  if (!clean) {
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    root.addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement;
      if (t !== canvas) return;
      const step = e.shiftKey ? 15 : 3;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        goal = null;
        if (playing) pause();
        put(angle + (e.key === 'ArrowRight' ? step : -step));
      } else if (e.key === 'Home') turnTo(0);
      else if (e.key === ' ') toggle();
      else return;
      e.preventDefault();
    });
    if (!live)
      canvas.addEventListener(
        'wheel',
        (e) => {
          if (e.ctrlKey) return;
          e.preventDefault();
          if (playing) pause();
          goal = null;
          put(angle + Math.max(-20, Math.min(20, (e.deltaY || e.deltaX) * 0.12)));
        },
        { passive: false },
      );
  }
  show();

  /* ---------- 每一格 ---------- */
  let last = performance.now();
  let raf = 0;
  let told = Number.NaN;
  const tick = (now: number) => {
    if (dead) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (goal !== null) {
      const left = rules.toward(angle, goal);
      if (Math.abs(left) < 0.4 || calm) {
        put(goal);
        goal = null;
        if (next >= 0) dress(next);
        next = -1;
      } else put(angle + left * Math.min(1, dt * 9));
    } else if (playing && !held) {
      phase += (dt * speed) / c.seconds;
      angle = rules.auto(phase);
      if (face >= 0 && Math.abs(rules.toward(angle, 0)) > 5) dress(-1);
    } else if (!held && Math.abs(spin) > 4) {
      put(angle + spin * dt);
      spin *= Math.exp(-dt * 3.2);
    }
    const s = rules.at(angle, fade);
    const mood = face >= 0 ? usable(live ? live.faces[face] : wear[face]) : null;
    const a = mood ?? frame(s.a);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    libs.paint(g, c.width, c.height, c.box, a, mood ? null : frame(s.b), mood ? 0 : s.t, c.look);
    if (a) root.dataset.shown = 'yes';
    if (Math.abs(angle - told) < 0.05) return;
    told = angle;
    if (live) {
      live.angle = angle;
      live.onAngle?.(angle);
    }
    const deg = Math.round(angle);
    const name = c.plain ? '' : rules.name(angle);
    root.dataset.angle = String(deg);
    canvas.setAttribute(
      'aria-label',
      [c.title || (c.plain ? '立體圖' : '立繪'), `${deg} 度`, name].filter(Boolean).join('，'),
    );
    if (clean) return;
    degree.textContent = `${deg}°`;
    facing.textContent = name;
    if (document.activeElement !== slider || playing) slider.value = String(angle);
    slider.setAttribute('aria-valuetext', name ? `${deg} 度，${name}` : `${deg} 度`);
    for (const j of jumps)
      j.b.setAttribute('aria-pressed', String(Math.abs(rules.toward(angle, j.angle)) < 22.5));
    mix.textContent =
      s.t > 0.01
        ? `共 ${c.count} 張，現在是第 ${s.a + 1} 張和第 ${s.b + 1} 張疊在一起`
        : `共 ${c.count} 張，現在是第 ${s.a + 1} 張`;
  };
  raf = requestAnimationFrame(tick);
  return {
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };
}

export const spinCss = (s: string): string =>
  [
    `${s}{box-sizing:border-box;width:100%;max-width:760px;margin:0 auto;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:15px;line-height:1.5}`,
    `${s} *{box-sizing:border-box}`,
    `${s} .sv-stage{display:grid;place-items:center;overflow:hidden}`,
    `${s} .sv-view{display:block;max-width:100%;max-height:min(54vh,720px);width:auto;height:auto;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;border-radius:12px}`,
    `${s} .sv-view:active{cursor:grabbing}`,
    `${s} .sv-panel{display:flex;flex-direction:column;gap:10px;margin-top:10px;padding:12px;border-radius:12px;background:#1d212b;color:#eef0f5}`,
    `${s} .sv-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}`,
    `${s} .sv-read{display:flex;flex:1 0 120px;align-items:baseline;gap:8px;margin:0}`,
    `${s} .sv-degree{min-width:3.2ch;font-size:24px;font-weight:700;font-variant-numeric:tabular-nums}`,
    `${s} .sv-btn{display:inline-flex;min-height:40px;min-width:44px;align-items:center;justify-content:center;padding:4px 10px;border:1px solid #69728a;border-radius:9px;background:#2a3040;color:inherit;font:inherit;font-size:14px;cursor:pointer;white-space:nowrap}`,
    `${s} .sv-btn:hover{border-color:#aab4cc}${s} .sv-btn[aria-pressed=true]{border-color:#8fb4ff;background:#2f5fc4;color:#fff}`,
    `${s} .sv-main{min-width:84px;background:#eef0f5;color:#1d212b;font-weight:700}`,
    `${s} .sv-jumps{display:grid;grid-template-columns:repeat(auto-fit,minmax(66px,1fr));gap:6px}`,
    `${s} .sv-slider{display:block;width:100%;height:32px;margin:0;accent-color:#8fb4ff;cursor:pointer}`,
    `${s} .sv-mix,${s} .sv-label{color:#b9c0d0;font-size:13px}`,
    `${s} :focus-visible{outline:3px solid #6f9bff;outline-offset:2px}`,
    `${s}.sv-clean{position:fixed;inset:0;max-width:none}`,
    `${s}.sv-clean .sv-stage{width:100%;height:100%}`,
    `${s}.sv-clean .sv-view{width:100%;height:100%;max-height:none;object-fit:contain;object-position:50% 100%;border-radius:0;cursor:default}`,
  ].join('\n');

/**
 * 展示架（spin-viewer 規格 3.8）：好幾個已經拍好一圈的角色排在同一個畫面，一起轉，也可以拖其中一個。
 * `paintShelf`、`mountShelf` 匯出時用 `toString()` 放進網頁，裡面**不可以**用到函式外面的東西。
 */
import type { SpinBox, SpinRange, spinRules } from './rules';
import type { paintStage, SpinSkin, SpinStage } from './stage';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 一個角色：一圈的圖排在一張大圖裡（由左到右、由上到下） */
export interface ShelfFigure extends SpinRange {
  name: string;
  cols: number;
  /** 大圖裡一格的大小 */
  cw: number;
  ch: number;
  /** 罩子和底座（自己的座標，腳在 stage.cx、stage.foot）、角色在裡面的位置 */
  stage: SpinStage;
  box: SpinBox;
  /** 自己的座標 → 架子：先放大 k 倍，再移到 dx、dy */
  k: number;
  dx: number;
  dy: number;
  /** 在架子上占哪裡：按得到的範圍 */
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface ShelfConfig {
  title: string;
  width: number;
  height: number;
  figures: ShelfFigure[];
  seconds: number;
  auto: boolean;
  /** 網頁的底色 */
  page: string;
  /** 每個角色的大圖、架子的圖（編輯器直接給畫布，這裡是空的） */
  sheets: string[];
  skins: SpinSkin<string>[];
  back: string;
}
export interface ShelfLive {
  sheets: readonly (CanvasImageSource | null)[];
  skins: readonly (SpinSkin | undefined)[];
  back: CanvasImageSource | null;
}
export interface ShelfLibs {
  rules: typeof spinRules;
  paint: typeof paintShelf;
  stage: typeof paintStage;
  live?: ShelfLive;
}

/** 畫一格；angles 是每個角色轉到幾度，chosen 是選到的那一個（-1＝沒有）。畫法從 how 進來 */
export function paintShelf(
  g: Ctx,
  width: number,
  height: number,
  figures: readonly ShelfFigure[],
  { sheets, skins, back }: ShelfLive,
  angles: readonly number[],
  how: { rules: typeof spinRules; stage: typeof paintStage },
  room: { c: HTMLCanvasElement | null },
  chosen = -1,
): void {
  if (back) g.drawImage(back, 0, 0, width, height);
  for (const [i, f] of figures.entries()) {
    const sheet = sheets[i];
    if (!sheet) continue;
    const { a, b, t } = how.rules(f).at(angles[i] ?? 0, true);
    if (!room.c) room.c = document.createElement('canvas');
    const c = room.c;
    if (c.width !== f.cw || c.height !== f.ch) {
      c.width = f.cw;
      c.height = f.ch;
    }
    const p = c.getContext('2d');
    if (!p) return;
    p.clearRect(0, 0, f.cw, f.ch);
    /* 兩張各乘上比例再相加，才不會在中間變透明 */
    for (const [n, k] of [
      [a, 1 - t],
      [b, t],
    ] as const) {
      if (k <= 0) continue;
      p.globalAlpha = k;
      p.globalCompositeOperation = n === a && k === 1 - t ? 'source-over' : 'lighter';
      p.drawImage(
        sheet,
        (n % f.cols) * f.cw,
        Math.floor(n / f.cols) * f.ch,
        f.cw,
        f.ch,
        0,
        0,
        f.cw,
        f.ch,
      );
    }
    p.globalAlpha = 1;
    p.globalCompositeOperation = 'source-over';
    if (i === chosen) {
      const s = g.createRadialGradient(
        f.x + f.w / 2,
        f.y + f.h * 0.6,
        0,
        f.x + f.w / 2,
        f.y + f.h * 0.6,
        f.h * 0.6,
      );
      s.addColorStop(0, 'rgba(255,236,170,.42)');
      s.addColorStop(1, 'rgba(255,236,170,0)');
      g.fillStyle = s;
      g.fillRect(f.x - f.w, f.y - f.h * 0.2, f.w * 3, f.h * 1.4);
    }
    const skin = skins[i] ?? { top: null, side: null, card: null, scene: null };
    const { stage: s, box } = f;
    g.save();
    g.imageSmoothingQuality = 'high';
    g.transform(f.k, 0, 0, f.k, f.dx, f.dy);
    how.stage(g, s.cx * 2, s.foot + s.baseR, s, skin, angles[i] ?? 0, (q) =>
      q.drawImage(c, box.x, box.y, box.w, box.h),
    );
    g.restore();
  }
}

export function mountShelf(root: HTMLElement, c: ShelfConfig, libs: ShelfLibs) {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const live = libs.live;
  const query = new URLSearchParams(live ? '' : location.search);
  const clean = !live && ('obsstudio' in window || query.has('clean'));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches && !clean;
  const each = c.figures.map((f) => {
    const rules = libs.rules(f);
    const angle = rules.keep(0);
    return { f, rules, angle, spin: 0, goal: null as number | null, free: true };
  });
  let playing = clean || (c.auto && !calm);
  let chosen = -1;
  let phase = 0;
  let dead = false;
  root.replaceChildren();
  root.classList.add('sv');
  root.classList.toggle('sv-clean', clean);
  if (!live && !clean && c.page) document.body.style.background = c.page;
  const load = (src: string | null) => {
    if (!src) return null;
    const i = new Image();
    i.src = src;
    return i;
  };
  const ok = (v: CanvasImageSource | null | undefined): CanvasImageSource | null =>
    !v || (v instanceof HTMLImageElement && !(v.complete && v.naturalWidth)) ? null : v;
  const pics = live ? [] : c.sheets.map(load);
  const skins = live
    ? []
    : c.skins.map((v) => ({ top: load(v.top), side: load(v.side), card: load(v.card) }));
  const back = live || clean ? null : load(c.back);
  const stage = make('div', 'sv-stage');
  const canvas = make('canvas', 'sv-view');
  canvas.width = c.width;
  canvas.height = c.height;
  canvas.tabIndex = clean ? -1 : 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    `${c.title || '展示架'}：${c.figures.map((f) => f.name || '沒有名字的角色').join('、')}`,
  );
  stage.append(canvas);
  root.append(stage);
  const g = canvas.getContext('2d')!;

  const chips: HTMLButtonElement[] = [];
  const play = make('button', 'sv-btn sv-main');
  const show = () => {
    play.textContent = playing ? '全部停住' : '一起轉';
    root.dataset.playing = String(playing);
    root.dataset.chosen = String(chosen);
    for (const [i, b] of chips.entries()) b.setAttribute('aria-pressed', String(i === chosen));
  };
  const choose = (i: number) => {
    chosen = chosen === i ? -1 : i;
    show();
  };
  const stop = () => {
    playing = false;
    show();
  };
  const face = (i: number, to = 0) => {
    const e = each[i]!;
    e.free = false;
    e.spin = 0;
    e.goal = e.rules.keep(to);
  };
  if (!clean) {
    const panel = make('div', 'sv-panel');
    const row = make('div', 'sv-row');
    play.type = 'button';
    play.addEventListener('click', () => {
      playing = !playing;
      if (playing) {
        /* 從現在的角度接著轉會各轉各的：先全部轉回同一個起點 */
        phase = 0;
        for (const e of each) {
          e.free = false;
          e.goal = e.rules.auto(0);
        }
      }
      show();
    });
    const front = make('button', 'sv-btn', '都轉回正面');
    front.type = 'button';
    front.addEventListener('click', () => {
      stop();
      for (const i of each.keys()) face(i);
    });
    row.append(play, front);
    if (document.fullscreenEnabled) {
      const full = make('button', 'sv-btn', '全螢幕');
      full.type = 'button';
      full.addEventListener('click', () => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void root.requestFullscreen().catch(() => {});
      });
      row.append(full);
    }
    const names = make('div', 'sv-row');
    names.setAttribute('role', 'group');
    names.setAttribute('aria-label', '角色');
    for (const [i, f] of c.figures.entries()) {
      const b = make('button', 'sv-btn', f.name || `第 ${i + 1} 個`);
      b.type = 'button';
      b.addEventListener('click', () => choose(i));
      chips.push(b);
      names.append(b);
    }
    panel.append(
      row,
      names,
      make('span', 'sv-mix', '左右拖哪一個，哪一個就轉。選一個名字後可以用左右鍵轉。'),
    );
    root.append(panel);
  }

  let held: { id: number; i: number; x: number; at: number; moved: number } | null = null;
  const hit = (e: PointerEvent): number => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) * c.width) / r.width;
    const y = ((e.clientY - r.top) * c.height) / r.height;
    let [best, far] = [-1, Number.POSITIVE_INFINITY];
    for (const [i, f] of c.figures.entries()) {
      const d = Math.abs(x - f.x - f.w / 2);
      if (y > f.y && y < f.y + f.h && d < f.w / 2 && d < far) [best, far] = [i, d];
    }
    return best;
  };
  const move = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    const dx = e.clientX - held.x;
    held.moved += Math.abs(dx);
    if (held.moved < 4) return;
    const t = performance.now();
    const o = each[held.i]!;
    const d = dx * (200 / Math.max(90, (o.f.w * canvas.clientWidth) / c.width));
    o.spin = o.spin * 0.5 + ((d / Math.max(8, t - held.at)) * 1000) / 2;
    o.free = false;
    o.goal = null;
    o.angle = o.rules.keep(o.angle + d);
    held.x = e.clientX;
    held.at = t;
  };
  const up = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    const o = each[held.i]!;
    if (held.moved < 4) {
      o.spin = 0;
      if (e.type === 'pointerup') choose(held.i);
    } else if (performance.now() - held.at > 90 || calm) o.spin = 0;
    o.spin = Math.max(-900, Math.min(900, o.spin));
    held = null;
  };
  if (!clean) {
    canvas.addEventListener('pointerdown', (e) => {
      const i = hit(e);
      if (e.button || held || i < 0) return;
      held = { id: e.pointerId, i, x: e.clientX, at: performance.now(), moved: 0 };
      canvas.setPointerCapture(e.pointerId);
      each[i]!.spin = 0;
    });
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    root.addEventListener('keydown', (e) => {
      if (e.key === ' ' && e.target === canvas) {
        e.preventDefault();
        return play.click();
      }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home') return;
      const o = each[chosen];
      if (!o) return;
      e.preventDefault();
      if (e.key === 'Home') return face(chosen);
      o.free = false;
      o.goal = null;
      o.angle = o.rules.keep(o.angle + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 15 : 5));
    });
  }
  show();

  let last = performance.now();
  let raf = 0;
  const room: { c: HTMLCanvasElement | null } = { c: null };
  const tick = (now: number) => {
    if (dead) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const waiting = playing && each.some((e) => !e.free && e.goal !== null);
    if (playing && !waiting) phase += dt / c.seconds;
    for (const [i, e] of each.entries()) {
      if (held?.i === i) continue;
      if (e.goal !== null) {
        const left = e.rules.toward(e.angle, e.goal);
        if (Math.abs(left) < 0.4 || calm) {
          e.angle = e.goal;
          e.goal = null;
          e.free = playing;
        } else e.angle = e.rules.keep(e.angle + left * Math.min(1, dt * 9));
      } else if (e.free && playing) e.angle = e.rules.auto(phase);
      else if (Math.abs(e.spin) > 4) {
        e.angle = e.rules.keep(e.angle + e.spin * dt);
        e.spin *= Math.exp(-dt * 3.2);
      }
    }
    g.clearRect(0, 0, c.width, c.height);
    const sheets = c.figures.map((_, i) => ok(live ? live.sheets[i] : pics[i]));
    const angles = each.map((e) => e.angle);
    const drawn: ShelfLive = live
      ? { ...live, sheets }
      : {
          sheets,
          back: ok(back),
          skins: skins.map((v) => ({
            top: ok(v.top),
            side: ok(v.side),
            card: ok(v.card),
            scene: null,
          })),
        };
    libs.paint(g, c.width, c.height, c.figures, drawn, angles, libs, room, chosen);
    if (sheets.some(Boolean)) root.dataset.shown = 'yes';
    root.dataset.angles = angles.map((a) => Math.round(a)).join(',');
  };
  raf = requestAnimationFrame(tick);
  return {
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };
}

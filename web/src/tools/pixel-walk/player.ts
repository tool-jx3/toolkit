/**
 * 角色在畫面上走來走去：編輯器的預覽、OBS 與瀏覽器用的 HTML 是同一份。
 * 匯出時用 `toString()` 放進 HTML，所以 `mountStroll` 裡面**不可以**用到函式外面的東西。
 */
import type { StrollId } from './model';
import type { ActionId } from './parts';

export interface StrollSprite {
  name: string;
  /** 每個動作一列、朝右的連續圖（data URL） */
  sheet: string;
  w: number;
  h: number;
  frames: number;
  /** 有哪些動作：第幾列、每一格幾秒 */
  acts: { id: ActionId; row: number; times: number[] }[];
}
export interface StrollConfig {
  title: string;
  /** 編輯器裡的高度；網頁裡用整個視窗 */
  height: number;
  mode: StrollId;
  /** 一點幾個像素 */
  zoom: number;
  speed: number;
  /** 中間會做的事 */
  extra: ActionId[];
  ground: number;
  names: boolean;
  shadow: boolean;
  /** 底色；空字串＝透明 */
  back: string;
  sprites: StrollSprite[];
}

export const strollCss = (s: string): string => `
${s}{position:relative;width:100%;overflow:hidden;border-radius:6px}
${s} canvas{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:manipulation}`;

export function mountStroll(root: HTMLElement, c: StrollConfig) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    `${c.sprites.map((s) => s.name || '像素角色').join('、')}在畫面上走動`,
  );
  root.style.height = c.height ? `${c.height}px` : '100vh';
  root.style.background = c.back || 'transparent';
  root.appendChild(canvas);
  const g = canvas.getContext('2d')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 走一步的距離：腳才不會在地上滑（點／秒） */
  const pace: Partial<Record<ActionId, number>> = { walk: 28, run: 60 };
  let width = 0;
  let height = 0;
  let mouse: number | null = null;
  let last = 0;
  let raf = 0;
  const k = c.zoom;

  const people = c.sprites.map((s, i) => {
    const image = new Image();
    image.src = s.sheet;
    return {
      s,
      image,
      /** 腳底中間的位置（像素） */
      x: ((i + 0.5) / c.sprites.length) * 1000,
      dir: i % 2 && c.mode !== 'cross' ? -1 : 1,
      act: 'idle' as ActionId,
      /** 這個動作做了多久、還要做多久 */
      t: i * 0.13,
      left: 0,
    };
  });
  type Person = (typeof people)[number];
  const actOf = (p: Person, id: ActionId) =>
    p.s.acts.find((a) => a.id === id) ?? p.s.acts.find((a) => a.id === 'idle') ?? p.s.acts[0]!;
  const loop = (p: Person, id: ActionId) => actOf(p, id).times.reduce((a, b) => a + b, 0);
  const start = (p: Person, id: ActionId, seconds: number) => {
    p.act = id;
    p.t = 0;
    p.left = seconds;
  };
  const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
  /** 做一輪中間的事；坐著、睡覺、聊天、舉盾牌久一點 */
  const doExtra = (p: Person) => {
    const id = pick(c.extra);
    const one = loop(p, id);
    const long = ['sit', 'sleep', 'talk', 'guard', 'wave', 'cheer'].includes(id);
    start(p, id, long ? one * Math.max(2, Math.round((3 + Math.random() * 3) / one)) : one);
  };
  const next = (p: Person) => {
    const still = () => start(p, 'idle', 1 + Math.random() * 2);
    if (c.mode === 'stay' || c.mode === 'follow') {
      if (c.extra.length && p.act === 'idle' && Math.random() < 0.6) doExtra(p);
      else still();
      return;
    }
    if (c.mode === 'cross') {
      start(p, 'walk', 1e9);
      return;
    }
    if (p.act === 'walk' || p.act === 'run') {
      if (c.extra.length && Math.random() < 0.55) doExtra(p);
      else still();
      return;
    }
    p.dir = Math.random() < 0.5 ? 1 : -1;
    start(p, 'walk', 2 + Math.random() * 4);
  };
  const size = () => {
    const w = Math.max(1, root.clientWidth);
    const h = Math.max(1, root.clientHeight);
    const old = width;
    width = w;
    height = h;
    canvas.width = w;
    canvas.height = h;
    for (const p of people) p.x = old ? (p.x / old) * w : (p.x / 1000) * w;
  };
  const move = (p: Person, dt: number) => {
    const half = Math.min(width / 2, 18 * k);
    if (c.mode === 'follow' && mouse !== null) {
      const index = people.indexOf(p);
      const goal = mouse - (index - (people.length - 1) / 2) * 30 * k;
      const gap = goal - p.x;
      const moving = p.act === 'walk' || p.act === 'run';
      if (Math.abs(gap) > (moving ? 4 : 16) * k) {
        const id: ActionId = Math.abs(gap) > 110 * k ? 'run' : 'walk';
        if (p.act !== id) start(p, id, 1e9);
        p.dir = gap > 0 ? 1 : -1;
      } else if (moving) start(p, 'idle', 1);
    }
    p.t += dt;
    p.left -= dt;
    if (p.left <= 0) next(p);
    const v = pace[p.act];
    if (!v) return;
    p.x += p.dir * v * k * (c.speed / 100) * dt;
    if (c.mode === 'cross') {
      const out = p.s.w * k * 0.5;
      if (p.x > width + out) p.x = -out;
    } else if (c.mode !== 'follow') {
      if (p.x < half) p.dir = 1;
      if (p.x > width - half) p.dir = -1;
    }
  };
  const draw = () => {
    g.clearRect(0, 0, width, height);
    g.imageSmoothingEnabled = false;
    const floor = Math.round(height * (1 - c.ground / 100));
    for (const p of people) {
      const a = actOf(p, p.act);
      const all = a.times.reduce((m, v) => m + v, 0);
      let t = (p.t * (p.act === 'walk' || p.act === 'run' ? c.speed / 100 : 1)) % all;
      let i = 0;
      while (i < a.times.length - 1 && t >= a.times[i]!) {
        t -= a.times[i]!;
        i++;
      }
      const x = Math.round(p.x);
      if (c.shadow) {
        g.fillStyle = 'rgba(20,14,34,.28)';
        for (const [dy, r] of [
          [-1, 9],
          [0, 11],
          [1, 9],
        ] as const)
          g.fillRect(x - r * k, floor - k + dy * k, r * 2 * k, k);
      }
      if (p.image.complete && p.image.naturalWidth) {
        g.save();
        g.translate(x, floor + 4 * k);
        g.scale(p.dir, 1);
        g.drawImage(
          p.image,
          i * p.s.w,
          a.row * p.s.h,
          p.s.w,
          p.s.h,
          (-p.s.w / 2) * k,
          -p.s.h * k,
          p.s.w * k,
          p.s.h * k,
        );
        g.restore();
      }
      if (c.names && p.s.name) {
        const px = Math.max(12, 5 * k);
        g.font = `700 ${px}px "Noto Sans TC","Microsoft JhengHei",sans-serif`;
        g.textAlign = 'center';
        g.lineJoin = 'round';
        g.lineWidth = px / 4;
        g.strokeStyle = '#1b1426';
        g.fillStyle = '#ffffff';
        const y = Math.min(height - 4, floor + px * 1.2 + k);
        g.strokeText(p.s.name, x, y);
        g.fillText(p.s.name, x, y);
      }
    }
  };
  const step = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    for (const p of people) move(p, dt);
    draw();
    raf = requestAnimationFrame(step);
  };
  const spot = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top] as const;
  };
  const onMove = (e: PointerEvent) => {
    mouse = spot(e)[0];
  };
  const onLeave = () => {
    mouse = null;
  };
  /* 點一下角色：跳一下（或做一件選好的事） */
  const onDown = (e: PointerEvent) => {
    const [x, y] = spot(e);
    const floor = height * (1 - c.ground / 100);
    const hit = [...people]
      .reverse()
      .find((p) => Math.abs(p.x - x) < 16 * k && y < floor + 2 * k && y > floor - 60 * k);
    if (!hit) return;
    const id: ActionId = hit.s.acts.some((a) => a.id === 'jump') ? 'jump' : 'idle';
    start(hit, id, loop(hit, id));
  };
  size();
  for (const p of people) {
    if (!calm) next(p);
    p.image.onload = draw;
  }
  const watch = new ResizeObserver(() => {
    if (root.clientWidth === width && root.clientHeight === height) return;
    size();
    draw();
  });
  watch.observe(root);
  draw();
  if (!calm) {
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointerdown', onDown);
    raf = requestAnimationFrame((now) => {
      last = now;
      step(now);
    });
  }
  return {
    destroy() {
      cancelAnimationFrame(raf);
      watch.disconnect();
    },
  };
}

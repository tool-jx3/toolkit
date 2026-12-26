/** 彈出來的過程：光線、展開、紅藍錯位、故障、掃描線、停住時的小動作、關掉 */
import { makeCanvas } from '@/core/image';
import { hashSigned, hashUnit, timeSlot } from '@/core/timeline/random';
import { alpha as rgba } from '@/core/vector/kit';
import { type Ctx, scaleOf } from './frames';
import type { PopupDoc } from './model';
import type { Still } from './panel';
import { clamp01, easeOut, momentAt, type Plan, planOf, smooth, span } from './timeline';

type Canvas = ReturnType<typeof makeCanvas>;
const TAU = Math.PI * 2;
const canvasOf = (w: number, h: number): { canvas: Canvas; ctx: Ctx } => {
  const canvas = makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
};

/** 停住的樣子，照輸出的倍率各存一份 */
interface Sheets {
  k: number;
  /** 字全部打完的、展開時看到的（要打字時沒有字） */
  full: Canvas;
  start: Canvas;
  /** start 的紅、青 */
  red: Canvas;
  cyan: Canvas;
  work: { canvas: Canvas; ctx: Ctx };
}
/** 每一列、每一欄有東西的範圍（光線照著外形的寬度） */
interface Shape {
  top: number;
  bottom: number;
  left: number;
  right: number;
  row: (y: number) => [number, number];
  col: (x: number) => [number, number];
}
export interface Scene {
  d: PopupDoc;
  still: Still;
  plan: Plan;
  sheets?: Sheets;
  shape?: Shape;
}
export const sceneOf = (d: PopupDoc, still: Still): Scene => ({
  d,
  still,
  plan: planOf(d, still.lines),
});

function sheetsOf(s: Scene, k: number): Sheets {
  if (s.sheets && Math.abs(s.sheets.k - k) < 1e-6) return s.sheets;
  const { still, d } = s;
  const size = [still.W * k, still.H * k] as const;
  const draw = (upto?: number) => {
    const { canvas, ctx } = canvasOf(...size);
    ctx.setTransform(k, 0, 0, k, still.pad * k, still.pad * k);
    still.paint(ctx, upto);
    return canvas;
  };
  const full = draw();
  const start = d.typing && still.lines ? draw(0) : full;
  const part = (color: string) => {
    const { canvas, ctx } = canvasOf(...size);
    ctx.drawImage(start, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(start, 0, 0);
    return canvas;
  };
  s.sheets = {
    k,
    full,
    start,
    red: part('#ff0000'),
    cyan: part('#00ffff'),
    work: canvasOf(...size),
  };
  s.shape ??= shapeOf(start, still);
  return s.sheets;
}
function shapeOf(src: Canvas, still: Still): Shape {
  const n = 160;
  const k = n / Math.max(still.W, still.H);
  const { canvas, ctx } = canvasOf(still.W * k, still.H * k);
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  const { width: w, height: h } = canvas;
  const px = ctx.getImageData(0, 0, w, h).data;
  const rows: ([number, number] | null)[] = Array.from({ length: h }, () => null);
  const cols: ([number, number] | null)[] = Array.from({ length: w }, () => null);
  const grow = (list: ([number, number] | null)[], i: number, v: number) => {
    const r = list[i];
    if (r) {
      r[0] = Math.min(r[0], v);
      r[1] = Math.max(r[1], v + 1);
    } else list[i] = [v, v + 1];
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3]! > 60) {
        grow(rows, y, x);
        grow(cols, x, y);
      }
  const first = (l: unknown[]) => Math.max(0, l.findIndex(Boolean));
  const last = (l: unknown[], all: number) => (l.findLastIndex(Boolean) + 1 || all) / k;
  const { pad } = still;
  const top = rows.some(Boolean) ? first(rows) / k : pad;
  const left = cols.some(Boolean) ? first(cols) / k : pad;
  const at =
    (list: ([number, number] | null)[], a: number, b: number) =>
    (v: number): [number, number] => {
      /* 附近幾列一起看，角落才不會忽寬忽窄 */
      const i = Math.round(v * k);
      let r: [number, number] | null = null;
      for (let j = Math.max(0, i - 2); j <= Math.min(list.length - 1, i + 2); j++) {
        const q = list[j];
        if (q) r = r ? [Math.min(r[0], q[0]), Math.max(r[1], q[1])] : [...q];
      }
      return r ? [r[0] / k, r[1] / k] : [a, b];
    };
  const bottom = last(rows, h);
  const right = last(cols, w);
  return { top, left, bottom, right, row: at(rows, left, right), col: at(cols, top, bottom) };
}

/* ---------- 光 ---------- */
/** 一條光：中間最亮、兩端收尖。畫在原點，沿著 x */
function beam(ctx: Ctx, s: Scene, half: number, thick: number, a: number): void {
  if (a <= 0.01 || half < 1) return;
  const { main } = s.d.colors;
  const blob = (tall: number, wide: number, color: string, strong: number) => {
    ctx.save();
    ctx.scale(wide, tall);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(color, clamp01(a * strong)));
    g.addColorStop(0.3, rgba(color, clamp01(a * strong * 0.5)));
    g.addColorStop(0.65, rgba(color, clamp01(a * strong * 0.13)));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  blob(thick * 11, half * 1.04, main, 0.6);
  const g = ctx.createLinearGradient(-half, 0, half, 0);
  for (const [p, v] of [
    [0, 0],
    [0.06, 0.85],
    [0.5, 1],
    [0.94, 0.85],
    [1, 0],
  ] as const)
    g.addColorStop(p, rgba(main, a * v));
  ctx.fillStyle = g;
  ctx.fillRect(-half, -thick, half * 2, thick * 2);
  blob(thick * 1.7, half * 0.9, '#ffffff', 1);
}
const across = (ctx: Ctx, s: Scene, y: number, thick: number, a: number, grow = 1) => {
  const [l, r] = s.shape!.row(y);
  ctx.save();
  ctx.translate((l + r) / 2, y);
  beam(ctx, s, ((r - l) / 2) * grow, thick, a);
  ctx.restore();
};
const down = (ctx: Ctx, s: Scene, x: number, thick: number, a: number, grow = 1) => {
  const [t, b] = s.shape!.col(x);
  ctx.save();
  ctx.translate(x, (t + b) / 2);
  ctx.rotate(Math.PI / 2);
  beam(ctx, s, ((b - t) / 2) * grow, thick, a);
  ctx.restore();
};
/** flat：上下壓扁多少（1＝圓的） */
function flash(ctx: Ctx, s: Scene, x: number, y: number, r: number, a: number, flat = 1): void {
  if (a <= 0.01 || r < 1) return;
  const { main } = s.d.colors;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, rgba('#ffffff', a));
  g.addColorStop(0.14, rgba(main, a * 0.8));
  g.addColorStop(0.45, rgba(main, a * 0.22));
  g.addColorStop(1, rgba(main, 0));
  ctx.fillStyle = g;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, flat);
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}
/** 下緣的燈：上下壓扁到四周留的邊放得下，才不會被切出一條直線 */
function lamp(ctx: Ctx, s: Scene, r: number, a: number): void {
  const { left, right, bottom } = s.shape!;
  const room = Math.max(unitOf(s) * 4, s.still.H - bottom);
  flash(ctx, s, (left + right) / 2, bottom, r, a, Math.min(1, room / r));
}
const unitOf = (s: Scene) => Math.max(1.2, Math.min(s.still.W, s.still.H) * 0.0055);

/** 展開之前：先亮起來的光 */
function drawLight(ctx: Ctx, s: Scene, u: number): void {
  const { top, bottom, left, right } = s.shape!;
  const [cx, cy] = [(left + right) / 2, (top + bottom) / 2];
  const unit = unitOf(s);
  const a = easeOut(u * 2.2);
  const grow = Math.max(0.04, smooth(u));
  const thick = unit * (0.6 + 0.6 * u);
  const pop = Math.sin(Math.PI * Math.min(1, u * 1.05));
  const size = Math.min(right - left, bottom - top);
  switch (s.d.opening) {
    case 'side':
      down(ctx, s, cx, thick, a, grow);
      break;
    case 'scan':
      across(ctx, s, top, thick, a, grow);
      break;
    case 'project':
      lamp(ctx, s, size * (0.12 + 0.12 * u), a);
      return;
    case 'beam':
    case 'glitch':
      across(ctx, s, cy, thick, a, grow);
      break;
    default:
      across(ctx, s, cy, thick * 0.7, a * 0.8, grow * 0.35);
  }
  flash(ctx, s, cx, s.d.opening === 'scan' ? top : cy, size * 0.32 * pop, 0.95 * pop);
}

/* ---------- 展開 ---------- */
const scanlines = (ctx: Ctx, s: Scene, a: number, scroll: number) => {
  if (a <= 0.01) return;
  const { W, H } = s.still;
  const gap = Math.max(3, Math.min(W, H) / 110);
  const p = new Path2D();
  for (let y = -gap + (scroll % gap); y < H; y += gap) p.rect(0, y, W, gap * 0.42);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = rgba(s.d.colors.base, clamp01(a * 0.6));
  ctx.fill(p);
  ctx.restore();
};
/** 顏色蓋在已經有東西的地方 */
const wash = (ctx: Ctx, s: Scene, color: string, a: number) => {
  if (a <= 0.005) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = rgba(color, clamp01(a));
  ctx.fillRect(0, 0, s.still.W, s.still.H);
  ctx.restore();
};
function draw(ctx: Ctx, s: Scene, shift: number, src?: Canvas): void {
  const { W, H } = s.still;
  const { start, red, cyan } = s.sheets!;
  if (src || shift < 0.5) {
    ctx.drawImage(src ?? start, 0, 0, W, H);
    return;
  }
  ctx.drawImage(red, -shift, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(cyan, shift, 0, W, H);
  ctx.restore();
}
/** 幾條橫的往旁邊錯開 */
function slices(
  ctx: Ctx,
  s: Scene,
  seed: number,
  many: number,
  by: number,
  shift: number,
  src?: Canvas,
): void {
  const { W, H } = s.still;
  for (let i = 0; i < many; i++) {
    const h = Math.max(2, H * (0.012 + 0.04 * hashUnit(seed, i, 21)));
    const y = hashUnit(seed, i, 22) * (H - h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, W, h);
    ctx.clip();
    ctx.clearRect(0, y, W, h);
    ctx.translate(hashSigned(seed, i, 23) * W * 0.07 * by, 0);
    draw(ctx, s, shift, src);
    ctx.restore();
  }
}
/** 展開到 u（0～1）；raw＝還剩多少不穩定 */
function drawOpen(ctx: Ctx, s: Scene, u: number, raw: number, t: number): void {
  const { d, still } = s;
  const { W, H } = still;
  const { top, bottom, left, right } = s.shape!;
  const [cx, cy] = [(left + right) / 2, (top + bottom) / 2];
  const unit = unitOf(s);
  const seed = d.seed * 100 + timeSlot(t, 20);
  const wild = d.opening === 'glitch' ? 2.1 : 1;
  const shift = W * 0.02 * raw * wild * (d.split / 100);
  const cut = (d.glitch / 100) * raw * wild;
  const many =
    cut > 0.06 ? Math.round((d.opening === 'glitch' ? 9 : 4) * Math.min(1.5, d.glitch / 100)) : 0;
  const body = () => {
    draw(ctx, s, shift);
    slices(ctx, s, seed, many, cut, shift);
  };
  const inside = (p: Path2D) => {
    ctx.save();
    ctx.clip(p);
    body();
    ctx.restore();
  };
  const paint = (tint = 1) => {
    wash(ctx, s, d.colors.main, (0.1 + 0.6 * raw) * tint);
    wash(ctx, s, '#ffffff', 0.5 * raw ** 3 * tint);
    scanlines(ctx, s, d.scan / 100, t * 60);
  };
  const box = (x: number, y: number, w: number, h: number) => {
    const p = new Path2D();
    p.rect(x, y, w, h);
    return p;
  };
  const open = smooth(u);
  const line = unit * (1.2 - 0.5 * u);
  const a = 1 - 0.5 * open;
  switch (d.opening) {
    case 'beam': {
      const half = Math.max(1, ((bottom - top) / 2) * open);
      inside(box(0, cy - half, W, half * 2));
      paint();
      for (const y of [cy - half, cy + half]) across(ctx, s, y, line, a);
      return;
    }
    case 'side': {
      const half = Math.max(1, ((right - left) / 2) * open);
      inside(box(cx - half, 0, half * 2, H));
      paint();
      for (const x of [cx - half, cx + half]) down(ctx, s, x, line, a);
      return;
    }
    case 'scan': {
      const y = top + (bottom - top) * open;
      inside(box(0, 0, W, y));
      paint(0.7);
      across(ctx, s, y, line * 1.2, 1);
      return;
    }
    case 'frame': {
      /* 四個角先拉開，圖再一閃一閃亮起來 */
      const q = easeOut(span(u, 0, 0.55));
      const lit = span(u, 0.42, 1);
      if (lit > 0) {
        const on = lit > 0.75 || hashUnit(seed, 1, 24) < 0.35 + lit * 0.7;
        ctx.save();
        ctx.globalAlpha = on ? Math.min(1, 0.35 + lit) : 0.12;
        body();
        ctx.restore();
        paint(0.8);
      }
      const [hw, hh] = [((right - left) / 2) * q, ((bottom - top) / 2) * q];
      const long = Math.min(right - left, bottom - top) * 0.14;
      const p = new Path2D();
      for (const [sx, sy] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ] as const) {
        const [x, y] = [cx - hw * sx, cy - hh * sy];
        p.moveTo(x + Math.min(long, hw) * sx, y);
        p.lineTo(x, y);
        p.lineTo(x, y + Math.min(long, hh) * sy);
      }
      ctx.save();
      ctx.globalAlpha = 1 - span(u, 0.75, 1);
      ctx.strokeStyle = d.colors.main;
      ctx.lineWidth = unit * 1.6;
      ctx.shadowColor = d.colors.main;
      ctx.shadowBlur = unit * 6 * scaleOf(ctx);
      ctx.stroke(p);
      ctx.strokeStyle = rgba('#ffffff', 0.85);
      ctx.lineWidth = unit * 0.6;
      ctx.stroke(p);
      ctx.restore();
      return;
    }
    case 'blocks': {
      const n = 12;
      const side = W / n;
      const rows = Math.ceil(H / side);
      const p = new Path2D();
      const hot = new Path2D();
      const warm = new Path2D();
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          /* 從中間往外，每一塊差一點 */
          const far = Math.hypot((i + 0.5) / n - 0.5, (j + 0.5) / rows - 0.5) / 0.71;
          const at = far * 0.45 + hashUnit(d.seed, i + j * n, 25) * 0.3;
          const v = span(u, at, at + 0.25);
          if (v <= 0) continue;
          const r = [i * side, j * side, side + 0.5, side + 0.5] as const;
          p.rect(...r);
          if (v < 0.45) hot.rect(...r);
          else if (v < 1) warm.rect(...r);
        }
      inside(p);
      paint(0.6);
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = rgba(d.colors.main, 0.92);
      ctx.fill(hot);
      ctx.fillStyle = rgba(d.colors.main, 0.35);
      ctx.fill(warm);
      ctx.restore();
      return;
    }
    case 'shutter': {
      const n = 10;
      const tall = (bottom - top) / n;
      const p = new Path2D();
      const edges: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const v = smooth(span(u, (i / n) * 0.5, (i / n) * 0.5 + 0.5));
        if (v <= 0) continue;
        const h = (tall / 2) * v + (v >= 1 ? 0.6 : 0);
        const y = top + (i + 0.5) * tall;
        p.rect(0, y - h, W, h * 2);
        if (v < 1) edges.push([y - h, 1 - v], [y + h, 1 - v]);
      }
      /* 四周的光暈在最後補上 */
      if (u >= 1) p.rect(0, 0, W, H);
      inside(p);
      paint(0.8);
      for (const [y, k] of edges) across(ctx, s, y, unit * 0.45, 0.3 + 0.6 * k);
      return;
    }
    case 'glitch': {
      if (hashUnit(seed, 2, 26) > 0.35 + u * 0.9) {
        across(ctx, s, cy + hashSigned(seed, 3, 26) * (bottom - top) * 0.4, unit * 0.8, 0.8);
        return;
      }
      body();
      paint(0.7);
      return;
    }
    case 'project': {
      /* 從下面一盞燈往上投影，由下往上顯現 */
      const y = bottom - (bottom - top) * open;
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.45 * open;
      inside(box(0, y, W, H - y));
      ctx.restore();
      paint(0.9);
      const lit = 1 - smooth(span(u, 0.7, 1));
      if (lit > 0) {
        const [l, r] = s.shape!.row(y + 1);
        const g = ctx.createLinearGradient(0, bottom, 0, y);
        g.addColorStop(0, rgba(d.colors.main, 0.55 * lit));
        g.addColorStop(1, rgba(d.colors.main, 0.04 * lit));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx - unit * 5, bottom);
        ctx.lineTo(l, y);
        ctx.lineTo(r, y);
        ctx.lineTo(cx + unit * 5, bottom);
        ctx.fill();
        ctx.restore();
        lamp(ctx, s, Math.min(W, H) * 0.24, lit);
      }
      across(ctx, s, y, line, a);
      return;
    }
    case 'iris': {
      const r = Math.max(1, (Math.hypot(W, H) / 2 + unit * 6) * open);
      const p = new Path2D();
      p.arc(cx, cy, r, 0, TAU);
      inside(p);
      paint(0.8);
      ctx.save();
      ctx.strokeStyle = rgba(d.colors.main, a);
      ctx.lineWidth = unit * 2.4;
      ctx.shadowColor = d.colors.main;
      ctx.shadowBlur = unit * 9 * scaleOf(ctx);
      ctx.stroke(p);
      ctx.strokeStyle = rgba('#ffffff', a);
      ctx.lineWidth = unit;
      ctx.stroke(p);
      ctx.restore();
      return;
    }
    case 'zoom': {
      const v = clamp01(u) - 1;
      const size = 1 + 2.2 * v ** 3 + 1.4 * v ** 2;
      const at = (k: number, alpha: number) => {
        if (k <= 0.02 || alpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cx, cy);
        ctx.scale(k, k);
        ctx.translate(-cx, -cy);
        body();
        ctx.restore();
      };
      for (let i = 3; i > 0; i--) at(size * (1 - 0.16 * i * raw), 0.22 * raw);
      at(size, easeOut(u * 1.8));
      paint(0.8);
      return;
    }
  }
}

/* ---------- 打開之後 ---------- */
/** 一道光從上面掃下來；u 是走到哪裡 */
function band(ctx: Ctx, s: Scene, u: number, strong: number): void {
  const { top, bottom } = s.shape!;
  const tall = (bottom - top) * 0.2;
  const y = top - tall * 0.3 + (bottom - top + tall * 1.3) * u;
  const { main } = s.d.colors;
  const g = ctx.createLinearGradient(0, y - tall, 0, y + tall * 0.25);
  g.addColorStop(0, rgba(main, 0));
  g.addColorStop(0.72, rgba(main, 0.36 * strong));
  g.addColorStop(0.8, rgba('#ffffff', 0.55 * strong));
  g.addColorStop(1, rgba(main, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = g;
  ctx.fillRect(0, y - tall, s.still.W, tall * 1.25);
  ctx.restore();
}
/** env：頭尾是 0，接到前後才不會跳 */
function drawIdle(ctx: Ctx, s: Scene, since: number, env: number): void {
  const { d } = s;
  switch (d.idle) {
    case 'sweep':
      band(ctx, s, (since % 2.2) / 1.5, 0.75 * env);
      break;
    case 'flicker': {
      const slot = timeSlot(since, 14);
      const bad = hashUnit(d.seed, slot, 31);
      if (bad > 0.8) {
        slices(ctx, s, slot + d.seed * 50, 3, 0.55 * env, s.still.W * 0.008 * env, s.sheets!.full);
        wash(ctx, s, d.colors.main, 0.12 * env);
      }
      wash(ctx, s, d.colors.base, 0.16 * env * hashUnit(d.seed, slot, 32));
      break;
    }
    case 'breath':
      wash(ctx, s, d.colors.main, 0.16 * env * (0.5 - 0.5 * Math.cos((since / 1.8) * TAU)));
      break;
    case 'roll':
      scanlines(ctx, s, 0.55 * env, since * 22);
      break;
  }
}
function drawClose(ctx: Ctx, s: Scene, u: number, t: number): void {
  const { d } = s;
  const { full, start } = s.sheets!;
  const { W, H } = s.still;
  const { top, bottom } = s.shape!;
  const cy = (top + bottom) / 2;
  const unit = unitOf(s);
  switch (d.closing) {
    case 'off': {
      /* 舊螢幕關機：壓成一條線，線再縮成一點 */
      const v = smooth(span(u, 0, 0.55));
      if (v < 1) {
        const k = Math.max(0.004, 1 - v);
        ctx.save();
        ctx.translate(0, cy);
        ctx.scale(1, k);
        ctx.translate(0, -cy);
        ctx.drawImage(full, 0, 0, W, H);
        wash(ctx, s, '#ffffff', 0.85 * v);
        ctx.restore();
      }
      const gone = span(u, 0.5, 1);
      across(ctx, s, cy, unit * (1.4 - 0.8 * gone), v * (1 - gone ** 3), Math.max(0.02, 1 - gone));
      break;
    }
    case 'fade':
      ctx.save();
      ctx.globalAlpha = 1 - smooth(u);
      ctx.drawImage(full, 0, 0, W, H);
      ctx.restore();
      break;
    case 'glitch': {
      const slot = timeSlot(t, 20) + d.seed * 70;
      if (hashUnit(slot, 1, 33) < u * 1.05) break;
      ctx.drawImage(full, 0, 0, W, H);
      slices(ctx, s, slot, 10, 0.6 + 1.6 * u, W * 0.02 * u, full);
      wash(ctx, s, d.colors.main, 0.5 * u);
      scanlines(ctx, s, d.scan / 100, t * 60);
      break;
    }
    default: {
      /* 照打開的樣子倒著收；字已經打完了，用打完的那一張 */
      if (u >= 1) break;
      const sheets = s.sheets!;
      sheets.start = full;
      try {
        drawOpen(ctx, s, 1 - u, u * 0.55, t);
      } finally {
        sheets.start = start;
      }
    }
  }
}

/** 畫一格；ctx 已經縮放好，畫布是空的 */
export function paintPopup(ctx: Ctx, s: Scene, t: number): void {
  const { d, still, plan } = s;
  const { W, H } = still;
  const k = scaleOf(ctx);
  const sheets = sheetsOf(s, k);
  const stays = d.closing === 'stay';
  const m = momentAt(plan, t, stays);
  if (m.phase === 'wait') return;
  const keep = d.keep / 100;
  if (m.phase === 'rest' || (m.phase === 'hold' && d.idle === 'none')) {
    if (!keep) {
      ctx.drawImage(sheets.full, 0, 0, W, H);
      return;
    }
  }
  const { canvas, ctx: g } = sheets.work;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(k, 0, 0, k, 0, 0);
  switch (m.phase) {
    case 'light':
      drawLight(g, s, m.u);
      break;
    case 'open':
      drawOpen(g, s, m.u, 1 - easeOut(m.u, 2), t);
      break;
    case 'settle': {
      const left = 1 - smooth(m.u);
      draw(g, s, 0);
      wash(g, s, d.colors.main, 0.1 * left);
      band(g, s, m.u, 1);
      scanlines(g, s, Math.max(keep, (d.scan / 100) * left), t * 60);
      if (d.opening === 'beam' || d.opening === 'side') {
        const { top, bottom, left: l, right } = s.shape!;
        const thick = unitOf(s) * 0.7;
        if (d.opening === 'beam') for (const y of [top, bottom]) across(g, s, y, thick, 0.5 * left);
        else for (const x of [l, right]) down(g, s, x, thick, 0.5 * left);
      }
      break;
    }
    case 'type':
      g.save();
      g.translate(still.pad, still.pad);
      still.paint(g, m.u * still.lines);
      g.restore();
      scanlines(g, s, keep, 0);
      break;
    case 'hold': {
      g.drawImage(sheets.full, 0, 0, W, H);
      const rest = plan.close - t;
      drawIdle(g, s, m.since, smooth(Math.min(1, m.since / 0.25, rest / 0.25)));
      scanlines(g, s, keep, 0);
      break;
    }
    case 'rest':
      g.drawImage(sheets.full, 0, 0, W, H);
      scanlines(g, s, keep, 0);
      break;
    case 'close':
      drawClose(g, s, m.u, t);
      break;
  }
  ctx.drawImage(canvas, 0, 0, W, H);
}

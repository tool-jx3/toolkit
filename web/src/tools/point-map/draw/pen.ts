/**
 * 畫線的工具：描折線（圓角、平滑）、手抖的線、粉筆與紙的顆粒、螢光筆的斜線。
 * 亂數都用固定的種子，同一個東西每次畫的抖動相同（拖曳、匯出、列印一致）。
 */
import { hexRgba } from '@/core/color';
import type { Point } from '@/core/path';
import { createRandom } from '@/core/timeline';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 描一條折線（不清掉目前的路徑） */
export function trace(ctx: Ctx, pts: readonly Point[], closed = false): void {
  pts.forEach((p, i) => {
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  if (closed) ctx.closePath();
}

/** 轉角是圓的折線 */
export function traceRounded(ctx: Ctx, pts: readonly Point[], radius: number): void {
  if (pts.length < 3) {
    trace(ctx, pts);
    return;
  }
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const r = Math.min(
      radius,
      Math.hypot(b.x - a.x, b.y - a.y) / 2,
      Math.hypot(c.x - b.x, c.y - b.y) / 2,
    );
    ctx.arcTo(b.x, b.y, c.x, c.y, r);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

/** 平滑的線（經過相鄰兩點的中點） */
export function traceSmooth(ctx: Ctx, pts: readonly Point[]): void {
  if (pts.length < 3) {
    trace(ctx, pts);
    return;
  }
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const m = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

/** 把折線每隔 step 切一點、往旁邊抖 amount（角的位置照留） */
export function jitter(
  pts: readonly Point[],
  closed: boolean,
  amount: number,
  step: number,
  seed: string,
): Point[] {
  const rnd = createRandom(seed);
  const list = closed ? [...pts, pts[0]] : pts;
  const out: Point[] = [];
  for (let i = 0; i + 1 < list.length; i++) {
    const a = list[i];
    const b = list[i + 1];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    if (L < 0.01) continue;
    const n = Math.max(1, Math.round(L / step));
    const nx = -(b.y - a.y) / L;
    const ny = (b.x - a.x) / L;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const off = rnd.signed() * amount * (k ? 1 : 0.5);
      out.push({ x: a.x + (b.x - a.x) * t + nx * off, y: a.y + (b.y - a.y) * t + ny * off });
    }
  }
  const last = list[list.length - 1];
  if (!closed && last) out.push({ x: last.x, y: last.y });
  return out;
}

/** 折線往旁邊平移（畫雙線用）：每一點照前後兩段的平均法線 */
export function offsetPath(pts: readonly Point[], by: number): Point[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: p.x - ((b.y - a.y) / L) * by, y: p.y + ((b.x - a.x) / L) * by };
  });
}

/* ---------- 顆粒 ---------- */

const GRAIN = 160;
const grains = new Map<string, HTMLCanvasElement | OffscreenCanvas>();

/** 有顆粒的顏色（粉筆的線）：一小塊隨機透明度的圖樣，重複鋪滿；做不出來時回傳原本的顏色 */
export function grainColor(ctx: Ctx, color: string, strength: number): string | CanvasPattern {
  const key = `${color}|${strength}`;
  let tile = grains.get(key);
  if (!tile) {
    const made = makeTile(GRAIN);
    const g = made?.getContext('2d') as Ctx | null;
    if (!made || !g) return color;
    tile = made;
    const rnd = createRandom(`grain:${strength}`);
    g.fillStyle = color;
    g.fillRect(0, 0, GRAIN, GRAIN);
    const img = g.getImageData(0, 0, GRAIN, GRAIN);
    for (let i = 3; i < img.data.length; i += 4) {
      const v = rnd.next();
      img.data[i] = Math.round(255 * (1 - strength * (v < 0.28 ? 1 : v * 0.45)));
    }
    g.putImageData(img, 0, 0);
    if (grains.size > 40) grains.clear();
    grains.set(key, tile);
  }
  return ctx.createPattern(tile as CanvasImageSource, 'repeat') ?? color;
}

function makeTile(size: number): HTMLCanvasElement | OffscreenCanvas | null {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }
  return typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : null;
}

/** 外形裡面用螢光筆斜斜地塗（呼叫端先 clip） */
export function hatch(
  ctx: Ctx,
  box: { x: number; y: number; w: number; h: number },
  color: string,
  alpha: number,
  width: number,
  seed: string,
): void {
  const rnd = createRandom(seed);
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.strokeStyle = hexRgba(color, alpha);
  const slope = 0.34;
  for (let y = box.y - width; y < box.y + box.h + box.w * slope + width; y += width * 0.86) {
    ctx.lineWidth = width * (0.92 + rnd.next() * 0.16);
    ctx.beginPath();
    ctx.moveTo(box.x - 6, y + rnd.signed() * 1.5);
    ctx.lineTo(box.x + box.w + 6, y - box.w * slope + rnd.signed() * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

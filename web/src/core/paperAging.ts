/**
 * 紙張老化（2026-12-13 從 handout-maker 的 `render/aging.ts` 搬來共用；畫法、數值、亂數、指令的順序完全不變，
 * handout-maker 的輸出逐指令相同〔`handout-maker-paper-hash` 測試〕；雙時代地圖謎題的日曬、污漬、摺痕也用它）。
 * 順序：污漬斑點 → 捲曲的陰影 → 摺痕 → 墨水剝落與掠過 → 焦邊 → 邊緣破損（挖成透明）。
 * 每一項用自己的亂數（種子＋項目），改一項不會讓其他項的位置跟著變；形狀以呼叫端的單位決定（呼叫端已經 scale）。
 */
import { hexRgba } from './color';
import { makeCanvas } from './image';
import { createRandom, type Random } from './timeline';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type PaperCanvas = HTMLCanvasElement | OffscreenCanvas;
/** 焦邊圖層的快取（呼叫端給同一個 Map，最多留 12 張） */
export type PaperCache = Map<string, PaperCanvas>;

/** 摺痕：無、對折、十字折 */
export type PaperFold = 'none' | 'half' | 'cross';

/** 老化的各項（0～100）與摺痕、種子 */
export interface PaperAging {
  /** 焦邊（周圍燒黃） */
  burn: number;
  /** 污漬斑點 */
  stains: number;
  /** 邊緣破損（挖成透明） */
  edges: number;
  /** 墨水剝落與掠過（用 bg 的顏色） */
  wear: number;
  /** 捲曲的陰影 */
  curl: number;
  fold: PaperFold;
  seed: number;
}

const rndOf = (a: PaperAging, salt: number): Random => createRandom(a.seed * 1009 + salt);

/** 平滑的一維雜訊（0～1）：每 1 單位一個亂數，中間平滑內插 */
export function noise1(r: Random, n = 64): (t: number) => number {
  const v = Array.from({ length: n + 1 }, () => r.next());
  return (t) => {
    const x = ((t % n) + n) % n;
    const i = Math.floor(x);
    const f = x - i;
    const s = f * f * (3 - 2 * f);
    return v[i] * (1 - s) + v[i + 1] * s;
  };
}

/** 平滑的二維雜訊（0～1） */
function noise2(r: Random, n = 32): (x: number, y: number) => number {
  const v = Array.from({ length: (n + 1) * (n + 1) }, () => r.next());
  const at = (i: number, j: number) => v[(j % (n + 1)) * (n + 1) + (i % (n + 1))];
  return (x, y) => {
    const xx = ((x % n) + n) % n;
    const yy = ((y % n) + n) % n;
    const i = Math.floor(xx);
    const j = Math.floor(yy);
    const fx = xx - i;
    const fy = yy - j;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = at(i, j) * (1 - sx) + at(i + 1, j) * sx;
    const b = at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx;
    return a * (1 - sy) + b * sy;
  };
}

export function paintPaperAging(
  ctx: Ctx,
  a: PaperAging,
  w: number,
  h: number,
  bg: string,
  cache?: PaperCache,
): void {
  ctx.save();
  if (a.stains > 0) stains(ctx, a, w, h);
  if (a.curl > 0) curl(ctx, a, w, h);
  if (a.fold !== 'none') fold(ctx, a, w, h);
  if (a.wear > 0) wear(ctx, a, w, h, bg);
  if (a.burn > 0) ctx.drawImage(burnLayer(a, w, h, cache), 0, 0, w, h);
  if (a.edges > 0) edges(ctx, a, w, h);
  ctx.restore();
}

/** 污漬斑點：幾圈咖啡色的水漬（邊緣深）＋小小的黃斑 */
function stains(ctx: Ctx, a: PaperAging, w: number, h: number): void {
  const r = rndOf(a, 1);
  const k = a.stains / 100;
  const area = (w * h) / (384 * 528);
  const blots = Math.max(1, Math.round(k * 3 * (1 + area * 1.6)));
  for (let i = 0; i < blots; i++) {
    const x = r.next() * w;
    const y = r.next() * h;
    const rad = (14 + r.next() * 48) * (0.6 + k * 0.6);
    const al = 0.04 + k * 0.1 * (0.5 + r.next() * 0.5);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(135, 88, 38, ${al * 0.45})`);
    g.addColorStop(0.82, `rgba(135, 88, 38, ${al * 0.6})`);
    g.addColorStop(0.95, `rgba(110, 68, 25, ${al * 1.7})`);
    g.addColorStop(1, 'rgba(110, 68, 25, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rad, rad * (0.75 + r.next() * 0.4), r.next() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const spots = Math.round((k * w * h) / 2600);
  for (let i = 0; i < spots; i++) {
    ctx.fillStyle = `rgba(125, 78, 30, ${0.12 + r.next() * 0.28 * k})`;
    ctx.beginPath();
    ctx.arc(r.next() * w, r.next() * h, 0.6 + r.next() * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 捲曲的陰影：橫向起伏的明暗＋上下緣淡淡的影子 */
function curl(ctx: Ctx, a: PaperAging, w: number, h: number): void {
  const k = a.curl / 100;
  const r = rndOf(a, 2);
  const g = ctx.createLinearGradient(0, 0, w, 0);
  const ph = r.next() * 0.1;
  g.addColorStop(0, `rgba(0, 0, 0, ${0.14 * k})`);
  g.addColorStop(0.16 + ph, `rgba(255, 255, 255, ${0.1 * k})`);
  g.addColorStop(0.42 + ph, `rgba(0, 0, 0, ${0.06 * k})`);
  g.addColorStop(0.7 + ph * 0.5, `rgba(255, 255, 255, ${0.08 * k})`);
  g.addColorStop(1, `rgba(0, 0, 0, ${0.16 * k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const v = ctx.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, `rgba(0, 0, 0, ${0.08 * k})`);
  v.addColorStop(0.1, 'rgba(0, 0, 0, 0)');
  v.addColorStop(0.9, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, `rgba(0, 0, 0, ${0.1 * k})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

/** 摺痕：一條暗線＋一條亮線，兩側淡淡的明暗 */
function crease(ctx: Ctx, vertical: boolean, at: number, len: number): void {
  const p = Math.round(at);
  const shade = vertical
    ? ctx.createLinearGradient(p - 14, 0, p + 12, 0)
    : ctx.createLinearGradient(0, p - 14, 0, p + 12);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(0.52, 'rgba(0, 0, 0, 0.08)');
  shade.addColorStop(0.56, 'rgba(255, 255, 255, 0.16)');
  shade.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = shade;
  if (vertical) ctx.fillRect(p - 14, 0, 26, len);
  else ctx.fillRect(0, p - 14, len, 26);
  ctx.fillStyle = 'rgba(60, 40, 20, 0.2)';
  if (vertical) ctx.fillRect(p, 0, 1, len);
  else ctx.fillRect(0, p, len, 1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  if (vertical) ctx.fillRect(p + 1, 0, 1, len);
  else ctx.fillRect(0, p + 1, len, 1);
}

function fold(ctx: Ctx, a: PaperAging, w: number, h: number): void {
  const r = rndOf(a, 3);
  crease(ctx, true, w / 2 + r.signed() * 3, h);
  if (a.fold === 'cross') crease(ctx, false, h / 2 + r.signed() * 3, w);
}

/** 墨水剝落與掠過：紙色的細點（字上掉了墨）＋幾道橫向的擦痕 */
function wear(ctx: Ctx, a: PaperAging, w: number, h: number, bg: string): void {
  const r = rndOf(a, 4);
  const k = a.wear / 100;
  const n = Math.round((k * w * h) / 90);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = hexRgba(bg, 0.5 + r.next() * 0.5);
    const s = 0.6 + r.next() * 1.6;
    ctx.fillRect(r.next() * w, r.next() * h, s, s * (0.6 + r.next() * 0.8));
  }
  const streaks = Math.round(k * 6);
  for (let i = 0; i < streaks; i++) {
    const y = r.next() * h;
    const x = r.next() * w * 0.8;
    const len = 30 + r.next() * 140;
    const th = 2 + r.next() * 4;
    const g = ctx.createLinearGradient(x, 0, x + len, 0);
    const al = 0.35 + r.next() * 0.35;
    g.addColorStop(0, hexRgba(bg, 0));
    g.addColorStop(0.2, hexRgba(bg, al));
    g.addColorStop(0.8, hexRgba(bg, al));
    g.addColorStop(1, hexRgba(bg, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, len, th);
  }
}

/** 焦邊的圖層：依離邊緣的距離（加上雜訊）由深褐到透明；低解析度算好再放大（快取） */
function burnLayer(a: PaperAging, w: number, h: number, cache?: PaperCache): PaperCanvas {
  const key = `aging-burn|${a.seed}|${a.burn}|${w}x${h}`;
  const hit = cache?.get(key);
  if (hit) return hit;
  const step = 4;
  const cw = Math.max(1, Math.ceil(w / step));
  const ch = Math.max(1, Math.ceil(h / step));
  const c = makeCanvas(cw, ch);
  const g = c.getContext('2d') as Ctx | null;
  if (!g) return c;
  const img = g.createImageData(cw, ch);
  const k = a.burn / 100;
  const nz = noise2(rndOf(a, 5));
  const reach0 = 6 + 46 * k;
  for (let j = 0; j < ch; j++)
    for (let i = 0; i < cw; i++) {
      const x = (i + 0.5) * step;
      const y = (j + 0.5) * step;
      const d = Math.min(x, y, w - x, h - y);
      const reach = reach0 * (0.5 + nz(x / 55, y / 55));
      const t = Math.max(0, Math.min(1, 1 - d / reach));
      if (t <= 0) continue;
      const al = t ** 1.6 * (0.3 + 0.55 * k);
      const dark = t * t;
      const o = (j * cw + i) * 4;
      img.data[o] = Math.round(150 - 95 * dark);
      img.data[o + 1] = Math.round(96 - 66 * dark);
      img.data[o + 2] = Math.round(38 - 28 * dark);
      img.data[o + 3] = Math.round(al * 255);
    }
  g.putImageData(img, 0, 0);
  if (cache) {
    cache.set(key, c);
    while (cache.size > 12) {
      const first = cache.keys().next().value;
      if (first === undefined) break;
      cache.delete(first);
    }
  }
  return c;
}

/** 邊緣破損：沿著四邊往內咬出不規則的缺口（透明） */
function edges(ctx: Ctx, a: PaperAging, w: number, h: number): void {
  const r = rndOf(a, 6);
  const k = a.edges / 100;
  const nz = noise1(r, 96);
  const bites: { at: number; len: number; deep: number }[] = [];
  const perim = 2 * (w + h);
  const nb = Math.round(k * (2 + perim / 400));
  for (let i = 0; i < nb; i++)
    bites.push({ at: r.next() * perim, len: 10 + r.next() * 40, deep: 4 + r.next() * 14 * k });
  const depthAt = (s: number): number => {
    let d = k * (1 + 7 * nz(s / 30) ** 2);
    for (const b of bites) {
      const u = Math.abs(s - b.at) / (b.len / 2);
      if (u < 1) d += b.deep * (1 - u * u);
    }
    return d;
  };
  const pts: [number, number][] = [];
  const step = 3;
  let s = 0;
  for (let x = 0; x < w; x += step, s += step) pts.push([x, depthAt(s)]);
  for (let y = 0; y < h; y += step, s += step) pts.push([w - depthAt(s), y]);
  for (let x = w; x > 0; x -= step, s += step) pts.push([x, h - depthAt(s)]);
  for (let y = h; y > 0; y -= step, s += step) pts.push([depthAt(s), y]);
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.closePath();
  ctx.strokeStyle = `rgba(90, 60, 30, ${0.22 * k})`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.rect(-10, -10, w + 20, h + 20);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000000';
  ctx.fill('evenodd');
  ctx.restore();
}

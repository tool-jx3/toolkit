/**
 * 揭開的範圍：一張黑白遮罩（1＝揭開），解析度最多長邊 2048 px、300 萬 px，和地圖等比例。
 *
 * - 塗：多邊形（格子、房間、自己圈的）、圓刷的一段、方塊；每個函式回傳改到的範圍（遮罩的 px）。
 *   多邊形以像素中心判斷、左含右不含，相鄰的格子之間不會有縫也不會重疊。
 * - 存：列優先的連續長度（第一段是「蓋著」）→ varint → deflate → base64；全部蓋著時是空字串。
 * - 透明度：每個揭開的像素看離最近的「蓋著」有多遠，貼著蓋著的那一格（含斜的）一定是 0，往內才漸漸變清楚——
 *   放大（雙線性，一個點只看周圍 2 × 2 格）之後也不會有任何沒揭開的地方透出來。
 */
import { deflateSync, inflateSync } from 'fflate';
import { distanceField } from '@/core/image';

export const MASK_SIDE = 2048;
export const MASK_PIXELS = 3_000_000;

export type Mask = Uint8Array<ArrayBuffer>;

/** 遮罩上改到的範圍（含 x0、y0，不含 x1、y1） */
export interface Area {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export type P2 = readonly [number, number];

export interface MaskSize {
  width: number;
  height: number;
  /** 圖的 px × kx、ky ＝ 遮罩的 px */
  kx: number;
  ky: number;
}

/** 圖的寬高 → 遮罩的寬高與換算 */
export function maskSizeOf(w: number, h: number): MaskSize {
  const k = Math.min(1, MASK_SIDE / Math.max(w, h), Math.sqrt(MASK_PIXELS / (w * h)));
  const width = Math.max(1, Math.round(w * k));
  const height = Math.max(1, Math.round(h * k));
  return { width, height, kx: width / w, ky: height / h };
}

export function joinArea(a: Area | null, b: Area | null): Area | null {
  if (!a || !b) return a ?? b;
  return {
    x0: Math.min(a.x0, b.x0),
    y0: Math.min(a.y0, b.y0),
    x1: Math.max(a.x1, b.x1),
    y1: Math.max(a.y1, b.y1),
  };
}

/** 往外擴 d px、夾在遮罩裡；空的時候 null */
export function growArea(a: Area, d: number, w: number, h: number): Area | null {
  const r = {
    x0: Math.max(0, Math.floor(a.x0 - d)),
    y0: Math.max(0, Math.floor(a.y0 - d)),
    x1: Math.min(w, Math.ceil(a.x1 + d)),
    y1: Math.min(h, Math.ceil(a.y1 + d)),
  };
  return r.x1 > r.x0 && r.y1 > r.y0 ? r : null;
}

/** 取樣點比像素中心偏一點點：格線剛好落在像素中心時，兩邊的格子也不會都算到或都漏掉 */
const MID_X = 0.5 + 1.3e-6;
const MID_Y = 0.5 + 0.7e-6;

/** 塗一個多邊形（遮罩的 px；可以有好幾圈，奇偶規則） */
export function paintLoops(
  m: Mask,
  w: number,
  h: number,
  loops: readonly (readonly P2[])[],
  value: 0 | 1,
): Area | null {
  let top = Number.POSITIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const loop of loops)
    for (const [, y] of loop) {
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  if (!(bottom > top)) return null;
  const y0 = Math.max(0, Math.ceil(top - MID_Y));
  const y1 = Math.min(h, Math.ceil(bottom - MID_Y));
  let area: Area | null = null;
  const xs: number[] = [];
  for (let y = y0; y < y1; y++) {
    const sy = y + MID_Y;
    xs.length = 0;
    for (const loop of loops)
      for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
        const [ax, ay] = loop[j];
        const [bx, by] = loop[i];
        if (ay <= sy === by <= sy) continue;
        xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
      }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.max(0, Math.ceil(xs[i] - MID_X));
      const b = Math.min(w, Math.ceil(xs[i + 1] - MID_X));
      if (b <= a) continue;
      m.fill(value, y * w + a, y * w + b);
      area = joinArea(area, { x0: a, y0: y, x1: b, y1: y + 1 });
    }
  }
  return area;
}

export function paintRect(
  m: Mask,
  w: number,
  h: number,
  r: { x: number; y: number; width: number; height: number },
  value: 0 | 1,
): Area | null {
  const { x, y, width, height } = r;
  return paintLoops(
    m,
    w,
    h,
    [
      [
        [x, y],
        [x + width, y],
        [x + width, y + height],
        [x, y + height],
      ],
    ],
    value,
  );
}

/** 圓刷從 a 拖到 b 的一段（兩端是圓的；a＝b 時是一個圓） */
export function paintStroke(
  m: Mask,
  w: number,
  h: number,
  a: P2,
  b: P2,
  radius: number,
  value: 0 | 1,
): Area | null {
  const area = growArea(
    {
      x0: Math.min(a[0], b[0]),
      y0: Math.min(a[1], b[1]),
      x1: Math.max(a[0], b[0]),
      y1: Math.max(a[1], b[1]),
    },
    radius,
    w,
    h,
  );
  if (!area) return null;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const rr = radius * radius;
  for (let y = area.y0; y < area.y1; y++) {
    const py = y + 0.5 - a[1];
    for (let x = area.x0; x < area.x1; x++) {
      const px = x + 0.5 - a[0];
      const t = len > 0 ? Math.min(1, Math.max(0, (px * dx + py * dy) / len)) : 0;
      const ex = px - t * dx;
      const ey = py - t * dy;
      if (ex * ex + ey * ey <= rr) m[y * w + x] = value;
    }
  }
  return area;
}

/** 兩張遮罩不一樣的範圍（一樣時 null） */
export function diffArea(a: Mask, b: Mask, w: number, h: number): Area | null {
  let area: Area | null = null;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let x0 = 0;
    while (x0 < w && a[row + x0] === b[row + x0]) x0++;
    if (x0 === w) continue;
    let x1 = w;
    while (a[row + x1 - 1] === b[row + x1 - 1]) x1--;
    area = joinArea(area, { x0, y0: y, x1, y1: y + 1 });
  }
  return area;
}

/* ---------- 存成文字 ---------- */

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** 遮罩 → 文字（全部蓋著時是空字串） */
export function encodeFog(m: Mask): string {
  const out: number[] = [];
  const put = (n: number) => {
    let v = n;
    while (v > 127) {
      out.push((v & 127) | 128);
      v = Math.floor(v / 128);
    }
    out.push(v);
  };
  let cur = 0;
  let from = 0;
  for (;;) {
    const next = m.indexOf(cur ? 0 : 1, from);
    if (next < 0) break;
    put(next - from);
    from = next;
    cur ^= 1;
  }
  if (!out.length) return '';
  put(m.length - from);
  return toBase64(deflateSync(Uint8Array.from(out), { level: 6 }));
}

/** 解開後最多這麼長（全部是 1 px 一段的最壞情況還多一點；防灌大的壞檔） */
const RUN_BYTES_MAX = MASK_PIXELS * 2;

/** 文字 → 遮罩；大小不合、讀不懂時 null */
export function decodeFog(text: string, w: number, h: number): Mask | null {
  const m = new Uint8Array(w * h);
  if (!text) return m;
  try {
    const bin = atob(text);
    const packed = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) packed[i] = bin.charCodeAt(i);
    /* 給固定大小的輸出：超過時 fflate 丟錯，不會先解出一大塊 */
    const runs = inflateSync(packed, { out: new Uint8Array(Math.min(RUN_BYTES_MAX, w * h + 64)) });
    let at = 0;
    let i = 0;
    let cur: 0 | 1 = 0;
    while (at < m.length) {
      let n = 0;
      let unit = 1;
      let b: number;
      do {
        if (i >= runs.length || unit > 2 ** 35) return null;
        b = runs[i++];
        n += (b & 127) * unit;
        unit *= 128;
      } while (b & 128);
      if (at + n > m.length || (n === 0 && at > 0)) return null;
      if (cur) m.fill(1, at, at + n);
      at += n;
      cur = cur ? 0 : 1;
    }
    return m;
  } catch {
    return null;
  }
}

/** 揭開了幾成（0～1） */
export function revealedRatio(m: Mask): number {
  let n = 0;
  for (let i = 0; i < m.length; i++) n += m[i];
  return m.length ? n / m.length : 0;
}

/* ---------- 透明度 ---------- */

/** 柔化寬度 soft（遮罩的 px）最少 1：邊緣至少有一格的漸變，放大後不會是鋸齒 */
export const softPx = (soft: number): number => Math.max(1, soft);
/** 離蓋著的格子這麼近（斜的一格＝√2，多一點點給浮點數）的還是 0 */
const TOUCHING = Math.SQRT2 + 1e-4;

/**
 * `area` 範圍裡每個像素的透明度（0～255，列優先）。
 * 貼著蓋著的像素（含斜的）是 0，再往內 soft px 以上是 255，中間平滑；圖的邊緣不算蓋著。
 */
export function alphaOf(
  m: Mask,
  w: number,
  h: number,
  area: Area,
  soft: number,
): Uint8Array<ArrayBuffer> {
  const s = softPx(soft);
  const aw = area.x1 - area.x0;
  const ah = area.y1 - area.y0;
  const out = new Uint8Array(aw * ah);
  const win = growArea(area, Math.ceil(s) + 3, w, h) ?? area;
  const ww = win.x1 - win.x0;
  const wh = win.y1 - win.y0;
  const hidden = new Uint8Array(ww * wh);
  let any = false;
  let all = true;
  for (let y = 0; y < wh; y++) {
    const src = (win.y0 + y) * w + win.x0;
    for (let x = 0; x < ww; x++)
      if (m[src + x]) all = false;
      else {
        hidden[y * ww + x] = 1;
        any = true;
      }
  }
  if (all) return out;
  if (!any) return out.fill(255);
  const dist = distanceField(hidden, ww, wh);
  const ox = area.x0 - win.x0;
  const oy = area.y0 - win.y0;
  for (let y = 0; y < ah; y++)
    for (let x = 0; x < aw; x++) {
      const t = (dist[(y + oy) * ww + x + ox] - TOUCHING) / s;
      if (t <= 0) continue;
      out[y * aw + x] = t >= 1 ? 255 : Math.round(t * t * (3 - 2 * t) * 255);
    }
  return out;
}

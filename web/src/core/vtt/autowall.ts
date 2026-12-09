/**
 * 從地圖圖片（RGBA）自動產生牆（參考 Santoro-Capital-UG/gridwallvtt 的做法與預設值，MIT）：
 *
 * - **黑白地城一鍵**（`wallsFromImage`）：亮度低於門檻的像素是牆 → 開運算（先收縮再擴張，去掉細的格線與花紋）→
 *   再閉運算（先擴張再收縮，補起蓋在暗處的淺色格線）→ 沿著牆的邊走出外框（`traceOutlines`）→ 太小的圈（柱子以外的雜點）拿掉 → Douglas–Peucker 簡化 → 一段一段的牆，
 *   端點焊在一起。圖邊大多是暗的（石頭刻出來的地城）時，圖外也當成牆（圖邊不會多一圈牆）。
 * - **點房間地板**（`roomFromImage`）：從點的位置往四方向擴散，顏色和點的地方（5 × 5 的平均）差在容許度以內的都算地板 →
 *   閉運算（先擴張再收縮，補起地板的木紋、接縫）→ 地板裡的洞（桌子、地毯）填滿 → 最外圈 → 簡化 → 牆。
 *   擴散到超過整張圖的 maxShare（預設 72%）、或碰到圖邊而且超過一半時，當成「漏到外面了」，不產生。
 *
 * 單位都是這張圖的 px（呼叫端自己換算成世界座標）。純函式，Node 可以直接測。
 */
import { polylineBarriers, weldBarriers } from './network';
import { simplifyLoop } from './simplify';
import { ringArea, ringLength, traceOutlines } from './trace';
import type { Barrier, Vec } from './types';

export interface WallScanOptions {
  /** 亮度（0～255）低於這個值是牆（預設 105） */
  threshold?: number;
  /** 簡化的容許距離（px，預設 6.5） */
  simplify?: number;
  /** 開運算、閉運算的半徑（px，預設 1；0＝不做） */
  open?: number;
  /** 周長、面積比這個小的圈拿掉（預設 48 px、700 px²） */
  minLoopLength?: number;
  minLoopArea?: number;
  /** 比這個短的牆拿掉（預設 12 px） */
  minSegment?: number;
  /** 端點焊接的距離（預設 6 px） */
  weld?: number;
}

export interface WallScanResult {
  barriers: Barrier[];
  /** 留下的圈數 */
  loops: number;
  /** 簡化前後的點數 */
  rawPoints: number;
  keptPoints: number;
  /** 圖外當成牆（圖邊大多是暗的） */
  darkBorder: boolean;
}

/**
 * 二值遮罩（0＝關、其他＝開）的正方形（邊長 2r＋1）結構元素的擴張（grow）或收縮：先橫向、再縱向，
 * 用滑動視窗數「開的像素」（O(像素數)，和 r 無關）。圖外當成和最近的邊相同（視窗夾在圖裡）。
 * 正方形不會把矩形的角削掉（圓形的會）。回傳 0／1。
 */
export function boxMorph(
  src: Uint8Array,
  width: number,
  height: number,
  r: number,
  grow: boolean,
): Uint8Array {
  const w = width;
  const h = height;
  const out = new Uint8Array(w * h);
  if (r <= 0) {
    for (let i = 0; i < out.length; i++) out[i] = src[i] ? 1 : 0;
    return out;
  }
  const tmp = new Uint8Array(w * h);
  /* 橫向：每一列的滑動視窗 */
  for (let y = 0; y < h; y++) {
    const o = y * w;
    let count = 0;
    for (let k = 0; k <= Math.min(w - 1, r); k++) if (src[o + k]) count++;
    for (let x = 0; x < w; x++) {
      const size = Math.min(w - 1, x + r) - Math.max(0, x - r) + 1;
      tmp[o + x] = grow ? (count > 0 ? 1 : 0) : count === size ? 1 : 0;
      if (x - r >= 0 && src[o + x - r]) count--;
      if (x + r + 1 < w && src[o + x + r + 1]) count++;
    }
  }
  /* 縱向：每一欄的計數一列一列地加減（記憶體照順序讀） */
  const cnt = new Int32Array(w);
  for (let k = 0; k <= Math.min(h - 1, r); k++) {
    const o = k * w;
    for (let x = 0; x < w; x++) if (tmp[o + x]) cnt[x]++;
  }
  for (let y = 0; y < h; y++) {
    const size = Math.min(h - 1, y + r) - Math.max(0, y - r) + 1;
    const o = y * w;
    if (grow) for (let x = 0; x < w; x++) out[o + x] = cnt[x] > 0 ? 1 : 0;
    else for (let x = 0; x < w; x++) out[o + x] = cnt[x] === size ? 1 : 0;
    if (y - r >= 0) {
      const d = (y - r) * w;
      for (let x = 0; x < w; x++) if (tmp[d + x]) cnt[x]--;
    }
    if (y + r + 1 < h) {
      const a = (y + r + 1) * w;
      for (let x = 0; x < w; x++) if (tmp[a + x]) cnt[x]++;
    }
  }
  return out;
}

/** 開運算（去掉比 2r＋1 細的開的部分）與閉運算（補起比 2r＋1 細的縫） */
const openMask = (m: Uint8Array, w: number, h: number, r: number) =>
  boxMorph(boxMorph(m, w, h, r, false), w, h, r, true);
const closeMask = (m: Uint8Array, w: number, h: number, r: number) =>
  boxMorph(boxMorph(m, w, h, r, true), w, h, r, false);

/** RGBA → 是不是暗的（透明的地方不算） */
function darkMask(rgba: ArrayLike<number>, n: number, threshold: number): Uint8Array {
  const m = new Uint8Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    if (rgba[p + 3] < 128) continue;
    const lum = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
    if (lum < threshold) m[i] = 255;
  }
  return m;
}

/** 圖邊一圈的像素有超過一半是開的 */
function mostlyOnBorder(m: Uint8Array, w: number, h: number): boolean {
  let on = 0;
  let all = 0;
  for (let x = 0; x < w; x++) {
    on += (m[x] ? 1 : 0) + (m[(h - 1) * w + x] ? 1 : 0);
    all += 2;
  }
  for (let y = 1; y < h - 1; y++) {
    on += (m[y * w] ? 1 : 0) + (m[y * w + w - 1] ? 1 : 0);
    all += 2;
  }
  return all > 0 && on / all > 0.55;
}

function ringsToBarriers(
  rings: Vec[][],
  w: number,
  h: number,
  o: { simplify: number; minLoopLength: number; minLoopArea: number; minSegment: number },
): { barriers: Barrier[]; loops: number; raw: number; kept: number } {
  let loops = 0;
  let raw = 0;
  let kept = 0;
  const out: Barrier[] = [];
  for (const ring of rings) {
    if (ringLength(ring) < o.minLoopLength) continue;
    if (Math.abs(ringArea(ring)) < o.minLoopArea) continue;
    const simple = simplifyLoop(ring, o.simplify);
    if (simple.length < 3) continue;
    loops++;
    raw += ring.length;
    kept += simple.length;
    /* 圖邊外的點夾回圖裡 */
    const pts = simple.map((p) => ({
      x: Math.min(w, Math.max(0, p.x)),
      y: Math.min(h, Math.max(0, p.y)),
    }));
    out.push(...polylineBarriers(pts, true, o.minSegment));
  }
  return { barriers: out, loops, raw, kept };
}

export function wallsFromImage(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
  opts: WallScanOptions = {},
): WallScanResult {
  const threshold = opts.threshold ?? 105;
  const r = Math.max(0, Math.round(opts.open ?? 1));
  let m = darkMask(rgba, width * height, threshold);
  if (r > 0) m = closeMask(openMask(m, width, height, r), width, height, r);
  const darkBorder = mostlyOnBorder(m, width, height);
  const rings = traceOutlines(m, width, height, darkBorder ? 1 : 0);
  const res = ringsToBarriers(rings, width, height, {
    simplify: opts.simplify ?? 6.5,
    minLoopLength: opts.minLoopLength ?? 48,
    minLoopArea: opts.minLoopArea ?? 700,
    minSegment: opts.minSegment ?? 12,
  });
  const barriers = weldBarriers(res.barriers, {
    radius: opts.weld ?? 6,
    minLength: opts.minSegment ?? 12,
  });
  return { barriers, loops: res.loops, rawPoints: res.raw, keptPoints: res.kept, darkBorder };
}

export interface RoomScanOptions {
  /** 顏色的容許度（0～100，黑白的距離＝100；預設 16） */
  tolerance?: number;
  /** 閉運算的半徑（px，預設 2） */
  close?: number;
  simplify?: number;
  minSegment?: number;
  weld?: number;
  /** 擴散超過整張圖的這個比例時不產生（預設 0.72） */
  maxShare?: number;
}

export interface RoomScanResult {
  status: 'ok' | 'empty' | 'too-big';
  barriers: Barrier[];
  /** 地板的像素數 */
  area: number;
}

const COLOR_MAX = 255 * Math.sqrt(3);

export function roomFromImage(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
  seed: Vec,
  opts: RoomScanOptions = {},
): RoomScanResult {
  const w = width;
  const h = height;
  const sx = Math.floor(seed.x);
  const sy = Math.floor(seed.y);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return { status: 'empty', barriers: [], area: 0 };
  /* 點的地方 5 × 5 的平均色（避免剛好點在木紋的縫上） */
  let cr = 0;
  let cg = 0;
  let cb = 0;
  let cn = 0;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const x = Math.min(w - 1, Math.max(0, sx + dx));
      const y = Math.min(h - 1, Math.max(0, sy + dy));
      const p = (y * w + x) * 4;
      if (rgba[p + 3] < 128) continue;
      cr += rgba[p];
      cg += rgba[p + 1];
      cb += rgba[p + 2];
      cn++;
    }
  if (!cn) return { status: 'empty', barriers: [], area: 0 };
  cr /= cn;
  cg /= cn;
  cb /= cn;
  const limit = ((opts.tolerance ?? 16) / 100) * COLOR_MAX;
  const limit2 = limit * limit;
  const fits = (i: number) => {
    const p = i * 4;
    if (rgba[p + 3] < 128) return false;
    const dr = rgba[p] - cr;
    const dg = rgba[p + 1] - cg;
    const db = rgba[p + 2] - cb;
    return dr * dr + dg * dg + db * db <= limit2;
  };
  const n = w * h;
  const cap = Math.floor(n * (opts.maxShare ?? 0.72));
  const floor = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  const start = sy * w + sx;
  floor[start] = 255;
  queue[tail++] = start;
  while (head < tail) {
    const i = queue[head++];
    const x = i % w;
    if (x > 0 && !floor[i - 1] && fits(i - 1)) {
      floor[i - 1] = 255;
      queue[tail++] = i - 1;
    }
    if (x < w - 1 && !floor[i + 1] && fits(i + 1)) {
      floor[i + 1] = 255;
      queue[tail++] = i + 1;
    }
    if (i >= w && !floor[i - w] && fits(i - w)) {
      floor[i - w] = 255;
      queue[tail++] = i - w;
    }
    if (i < n - w && !floor[i + w] && fits(i + w)) {
      floor[i + w] = 255;
      queue[tail++] = i + w;
    }
    if (tail > cap) return { status: 'too-big', barriers: [], area: tail };
  }
  const area = tail;
  /* 擴散到圖邊、又佔了一半以上：是房間外面（草地、圖的空白），不是房間 */
  if (area > n * 0.5) {
    let edge = false;
    for (let x = 0; x < w && !edge; x++) edge = !!(floor[x] || floor[(h - 1) * w + x]);
    for (let y = 0; y < h && !edge; y++) edge = !!(floor[y * w] || floor[y * w + w - 1]);
    if (edge) return { status: 'too-big', barriers: [], area };
  }
  const r = Math.max(0, Math.round(opts.close ?? 2));
  let m: Uint8Array = floor;
  if (r > 0) m = closeMask(floor, w, h, r);
  /* 洞填滿：從圖邊往裡擴散的「不是地板」以外全部是房間 */
  const room = new Uint8Array(n).fill(1);
  head = 0;
  tail = 0;
  for (let x = 0; x < w; x++)
    for (const i of [x, (h - 1) * w + x])
      if (!m[i] && room[i]) {
        room[i] = 0;
        queue[tail++] = i;
      }
  for (let y = 0; y < h; y++)
    for (const i of [y * w, y * w + w - 1])
      if (!m[i] && room[i]) {
        room[i] = 0;
        queue[tail++] = i;
      }
  while (head < tail) {
    const i = queue[head++];
    const x = i % w;
    let j = i - 1;
    if (x > 0 && room[j] && !m[j]) {
      room[j] = 0;
      queue[tail++] = j;
    }
    j = i + 1;
    if (x < w - 1 && room[j] && !m[j]) {
      room[j] = 0;
      queue[tail++] = j;
    }
    j = i - w;
    if (j >= 0 && room[j] && !m[j]) {
      room[j] = 0;
      queue[tail++] = j;
    }
    j = i + w;
    if (j < n && room[j] && !m[j]) {
      room[j] = 0;
      queue[tail++] = j;
    }
  }
  const rings = traceOutlines(room, w, h, 0);
  /* 點的地方所在的那一塊的最外圈（面積最大的圈） */
  let best: Vec[] | null = null;
  let bestArea = 0;
  for (const ring of rings) {
    const a = Math.abs(ringArea(ring));
    if (a > bestArea) {
      bestArea = a;
      best = ring;
    }
  }
  if (!best) return { status: 'empty', barriers: [], area };
  const res = ringsToBarriers([best], w, h, {
    simplify: opts.simplify ?? 6,
    minLoopLength: 0,
    minLoopArea: 0,
    minSegment: opts.minSegment ?? 10,
  });
  const barriers = weldBarriers(res.barriers, {
    radius: opts.weld ?? 5,
    minLength: opts.minSegment ?? 10,
  });
  return { status: barriers.length ? 'ok' : 'empty', barriers, area };
}

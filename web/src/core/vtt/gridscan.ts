/**
 * 從圖片找格線（參考 CyberDelaai/gridmap-ui 的做法，MIT）：
 *
 * 1. 每一欄（列）數「有幾列在這裡有一條細線」：細線的強度 |2 × 中間 − 左 − 右|（左右各隔 2 px，亮線、暗線都算）
 *    是左右的高峰才算，再用 1-2-1 平滑。格線貫穿整張圖，所以在這兩條曲線上是等距的高峰；
 *    數量而不是強度，牆與家具的粗邊不會蓋過淡的格線。
 * 2. 偵測：兩條曲線各自去掉平均後算自相關，取兩個方向較小的那個（格子是正方形，兩個方向都要有同樣的週期），取最高峰；
 *    再往小的找「也夠高的峰」（避開整數倍），最後看一半的位置是不是也是峰（避開兩格才一條粗線的圖）。
 * 3. 對準（細調）：在大約的格寬附近以 0.02 px 為單位試，每個格寬試所有的偏移，
 *    取「等距的線落在高峰上」最高的一組（曲線在小數位置線性內插）。
 * 4. 最後在細線強度（`strengthProfiles`：強度夾在上限、沿著線分段取低的值，地板的紋路壓下去）上，
 *    每條線在預測的位置附近取高峰的重心（像素 i 的中心是 i＋0.5；範圍只有線的寬度＋2 px，線的寬度從所有線的中位數形狀量），
 *    做最小平方的直線擬合，拿掉離直線太遠的線再擬合：斜率＝格寬、截距＝偏移（正方形時兩個方向共用斜率）。
 *    粗的線、兩個像素寬的線也能對到小數 px。
 *
 * 都是純函式（灰階陣列進、數字出），Node 可以直接測。
 */
import type { GridFit } from './gridfit';

export interface GrayImage {
  /** 灰階 0～255，寬 × 高 */
  data: ArrayLike<number>;
  width: number;
  height: number;
}

/** RGBA → 灰階（透明的地方當成白色） */
export function toGray(rgba: ArrayLike<number>, width: number, height: number): Uint8Array {
  const out = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    out[i] =
      rgba[p + 3] < 128
        ? 255
        : Math.round(0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]);
  }
  return out;
}

const GAP = 2;

function smooth(p: Float64Array): Float64Array {
  const out = new Float64Array(p.length);
  for (let i = 0; i < p.length; i++) {
    const l = p[Math.max(0, i - 1)];
    const r = p[Math.min(p.length - 1, i + 1)];
    out[i] = (l + 2 * p[i] + r) / 4;
  }
  return out;
}

/**
 * 每一欄、每一列的「線」的數量（已平滑）：每個像素的細線強度 |2 × 中間 − 左 − 右|（隔 2 px）≥ 3、
 * 而且是左右（上下）的高峰時算一個。數的是「有幾列在這一欄有一條線」而不是強度：貫穿整張圖的淡的格線
 * 會比牆、家具的粗邊、只在一個區域的地板花紋高。
 */
export function lineProfiles(g: GrayImage): { col: Float64Array; row: Float64Array } {
  const { data, width: w, height: h } = g;
  const T = 3;
  const col = new Float64Array(w);
  const row = new Float64Array(h);
  /* 橫向的強度（找直的線）：一列一列算 */
  const rx = new Float32Array(w);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let x = GAP; x < w - GAP; x++)
      rx[x] = Math.abs(2 * data[o + x] - data[o + x - GAP] - data[o + x + GAP]);
    for (let x = GAP + 1; x < w - GAP - 1; x++) {
      const v = rx[x];
      if (v >= T && v >= rx[x - 1] && v > rx[x + 1]) col[x]++;
    }
  }
  /* 縱向的強度（找橫的線）：留三列輪流用 */
  const rows = [new Float32Array(w), new Float32Array(w), new Float32Array(w)];
  const fill = (y: number, buf: Float32Array) => {
    const o = y * w;
    for (let x = 0; x < w; x++)
      buf[x] = Math.abs(2 * data[o + x] - data[o + x - GAP * w] - data[o + x + GAP * w]);
  };
  if (h > 2 * GAP + 2) {
    fill(GAP, rows[0]);
    fill(GAP + 1, rows[1]);
    for (let y = GAP + 1; y < h - GAP - 1; y++) {
      const prev = rows[(y - GAP - 1) % 3];
      const cur = rows[(y - GAP) % 3];
      const next = rows[(y - GAP + 1) % 3];
      fill(y + 1, next);
      let n = 0;
      for (let x = 0; x < w; x++) {
        const v = cur[x];
        if (v >= T && v >= prev[x] && v > next[x]) n++;
      }
      row[y] = n;
    }
  }
  return { col: smooth(col), row: smooth(row) };
}

/** 分段數與取第幾低（約 1/5 的位置）：只在一部分的段裡有的邊（地板的木紋、磁磚、家具）會被壓下去 */
const STRIPS = 12;

function stripCount(len: number): number {
  return Math.max(1, Math.min(STRIPS, Math.floor(len / 24)));
}

/** 每個位置在各段的值裡取第 q 低的（q＝段數的 1/5，無條件捨去） */
function lowQuantile(strips: Float64Array[], n: number): Float64Array {
  const out = new Float64Array(n);
  const q = Math.floor(strips.length / 5);
  const v = new Float64Array(strips.length);
  for (let i = 0; i < n; i++) {
    for (let s = 0; s < strips.length; s++) v[s] = strips[s][i];
    v.sort();
    out[i] = v[q];
  }
  return out;
}

/**
 * 每一欄、每一列的細線強度（已平滑；最後的重心擬合用，保留小數 px 的位置）。每個像素的強度先夾在
 * 上限（整張圖強度中位數的 4 倍，至少 4），牆、家具的粗邊不會蓋過淡的格線。
 * 沿著線的方向切成最多 12 段，各段分別加總，每個位置取各段裡約 1/5 低的值：格線貫穿整張圖，每一段都有；
 * 地板的木紋、磁磚的縫、家具的邊只在一部分的段裡，會被壓下去，不會把線的重心拉走。
 */
export function strengthProfiles(g: GrayImage): { col: Float64Array; row: Float64Array } {
  const { data, width: w, height: h } = g;
  const hist = new Uint32Array(511);
  let total = 0;
  for (let y = GAP; y < h - GAP; y += 2) {
    const o = y * w;
    for (let x = GAP; x < w - GAP; x += 2) {
      hist[Math.abs(2 * data[o + x] - data[o + x - GAP] - data[o + x + GAP])]++;
      total++;
    }
  }
  let acc = 0;
  let median = 0;
  for (let v = 0; v < hist.length; v++) {
    acc += hist[v];
    if (acc * 2 >= total) {
      median = v;
      break;
    }
  }
  const cap = Math.max(4, median * 4);
  /* 直的線：上下切段 */
  const sy = stripCount(h);
  const colStrips = Array.from({ length: sy }, () => new Float64Array(w));
  for (let y = 0; y < h; y++) {
    const strip = colStrips[Math.min(sy - 1, Math.floor((y * sy) / h))];
    const o = y * w;
    for (let x = GAP; x < w - GAP; x++) {
      const r = Math.abs(2 * data[o + x] - data[o + x - GAP] - data[o + x + GAP]);
      strip[x] += r < cap ? r : cap;
    }
  }
  /* 橫的線：左右切段 */
  const sx = stripCount(w);
  const rowStrips = Array.from({ length: sx }, () => new Float64Array(h));
  const bounds = Array.from({ length: sx + 1 }, (_, i) => Math.round((i * w) / sx));
  for (let y = GAP; y < h - GAP; y++) {
    const o = y * w;
    const up = o - GAP * w;
    const dn = o + GAP * w;
    for (let s = 0; s < sx; s++) {
      let sum = 0;
      for (let x = bounds[s]; x < bounds[s + 1]; x++) {
        const r = Math.abs(2 * data[o + x] - data[up + x] - data[dn + x]);
        sum += r < cap ? r : cap;
      }
      rowStrips[s][y] = sum;
    }
  }
  return { col: smooth(lowQuantile(colStrips, w)), row: smooth(lowQuantile(rowStrips, h)) };
}

/** 去掉平均後的自相關（除以 0 位移的值，−1～1） */
function autocorr(p: Float64Array, maxLag: number): Float64Array {
  const n = p.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += p[i];
  mean /= n || 1;
  const s = new Float64Array(n);
  let v0 = 0;
  for (let i = 0; i < n; i++) {
    s[i] = p[i] - mean;
    v0 += s[i] * s[i];
  }
  v0 /= n || 1;
  const out = new Float64Array(maxLag + 2);
  if (!(v0 > 0)) return out;
  for (let lag = 1; lag <= maxLag + 1 && lag < n; lag++) {
    let sum = 0;
    for (let i = 0; i + lag < n; i++) sum += s[i] * s[i + lag];
    out[lag] = sum / (n - lag) / v0;
  }
  return out;
}

/** 曲線在小數位置的值（線性內插） */
function sampleAt(p: Float64Array, x: number): number {
  if (x <= 0) return p[0];
  const n = p.length - 1;
  if (x >= n) return p[n];
  const i = Math.floor(x);
  const t = x - i;
  return p[i] * (1 - t) + p[i + 1] * t;
}

/** 等距的線（格寬 cell、偏移 off）落在曲線上的平均值 */
function combMean(p: Float64Array, cell: number, off: number): number {
  let s = 0;
  let n = 0;
  for (let x = off; x < p.length - 0.5; x += cell) {
    s += sampleAt(p, x);
    n++;
  }
  return n ? s / n : 0;
}

/** 這個格寬下最好的偏移與分數（分數＝線上的平均 ÷ 整條曲線的平均） */
function bestOffset(p: Float64Array, mean: number, cell: number): { off: number; score: number } {
  const step = cell < 16 ? 0.1 : 0.2;
  let off = 0;
  let best = -1;
  for (let o = 0; o < cell; o += step) {
    const v = combMean(p, cell, o);
    if (v > best) {
      best = v;
      off = o;
    }
  }
  /* 在最好的位置附近再細一點 */
  for (let o = off - step; o <= off + step; o += step / 5) {
    const oo = ((o % cell) + cell) % cell;
    const v = combMean(p, cell, oo);
    if (v > best) {
      best = v;
      off = oo;
    }
  }
  return { off, score: mean > 0 ? best / mean : 0 };
}

const meanOf = (p: Float64Array) => {
  let s = 0;
  for (let i = 0; i < p.length; i++) s += p[i];
  return p.length ? s / p.length : 0;
};

export interface DetectOptions {
  /** 一邊至少／最多幾格（預設 4、100） */
  minCells?: number;
  maxCells?: number;
}

export interface DetectedGrid extends GridFit {
  /** 自相關的信心（兩個方向較小的那個，0～1） */
  confidence: number;
}

/** 偵測方格的格寬與偏移；找不到明顯的格線時 null */
export function detectGrid(g: GrayImage, opts: DetectOptions = {}): DetectedGrid | null {
  const { width: w, height: h } = g;
  const minCells = opts.minCells ?? 4;
  const maxCells = opts.maxCells ?? 100;
  const lo = Math.max(5, Math.ceil(Math.max(w, h) / maxCells));
  const hi = Math.floor(Math.min(w, h) / Math.max(3, minCells));
  if (hi <= lo + 1) return null;
  const { col, row } = lineProfiles(g);
  const ax = autocorr(col, hi + 1);
  const ay = autocorr(row, hi + 1);
  /* 兩個方向都要有同樣的週期（地板的木紋只在一個方向） */
  const both = (lag: number) => Math.min(ax[lag], ay[lag]);
  const isPeak = (lag: number) => both(lag) >= both(lag - 1) && both(lag) >= both(lag + 1);
  let top = lo;
  for (let lag = lo; lag <= hi; lag++) if (both(lag) > both(top)) top = lag;
  if (!(both(top) > 0)) return null;
  /* 最小的「也夠高」的峰＝基本週期（避開兩倍、三倍） */
  let period = top;
  for (let lag = lo; lag < top; lag++) {
    if (isPeak(lag) && both(lag) >= 0.7 * both(top)) {
      period = lag;
      break;
    }
  }
  for (let k = 0; k < 3; k++) {
    /* 一半的附近（±1）最高的峰 */
    const mid = Math.round(period / 2);
    let half = -1;
    for (const c of [mid - 1, mid, mid + 1])
      if (c >= lo && isPeak(c) && (half < 0 || both(c) > both(half))) half = c;
    if (half < 0 || both(half) < 0.5 * both(period)) break;
    period = half;
  }
  const confidence = Math.min(ax[period], ay[period]);
  if (!(confidence >= 0.12)) return null;
  const fit = refineWith(
    col,
    row,
    strengthProfiles(g),
    { cellW: period, cellH: period, offsetX: 0, offsetY: 0 },
    {
      square: true,
      range: 1.2 / period,
    },
  );
  return { ...fit, confidence };
}

export interface RefineOptions {
  /** 寬高同一個值 */
  square?: boolean;
  /** 試的範圍（格寬的比例，預設 ±3%） */
  range?: number;
}

/** 在大約的格線附近對準：格寬以 0.02 px 為單位試，偏移重新找 */
export function refineGrid(g: GrayImage, guess: GridFit, opts: RefineOptions = {}): GridFit {
  const { col, row } = lineProfiles(g);
  return refineWith(col, row, strengthProfiles(g), guess, opts);
}

interface LineHit {
  /** 第幾條線 */
  k: number;
  /** 重心（連續座標） */
  c: number;
  /** 權重 */
  w: number;
}

/** 中位數（會排序傳進來的陣列） */
function midValue(v: number[]): number {
  v.sort((a, b) => a - b);
  const n = v.length;
  return n % 2 ? v[n >> 1] : (v[n / 2 - 1] + v[n / 2]) / 2;
}

/**
 * 線在曲線上的樣子：每條線在預測位置（off＋k × cell，索引座標）前後 r 的曲線取中位數。家具、牆的邊只在幾條線旁邊，
 * 中位數不受影響。回傳中心的修正與半寬：從第一個到最後一個高過一半（底到峰）的位置，裡面高出底的部分的重心。
 */
function lineShape(
  p: Float64Array,
  cell: number,
  off: number,
): { shift: number; half: number } | null {
  const r = Math.max(4, Math.min(Math.floor(cell * 0.3), 40));
  const cols: number[][] = [];
  for (let d = -r; d <= r; d++) cols.push([]);
  for (let k = 0; off + k * cell <= p.length; k++) {
    const at = off + k * cell;
    if (at - r < 0 || at + r > p.length - 1) continue;
    for (let d = -r; d <= r; d++) cols[d + r].push(sampleAt(p, at + d));
  }
  if (cols[0].length < 3) return null;
  const shape = cols.map(midValue);
  let lo = Number.POSITIVE_INFINITY;
  let top = 0;
  for (let i = 0; i < shape.length; i++) {
    lo = Math.min(lo, shape[i]);
    if (shape[i] > shape[top]) top = i;
  }
  if (!(shape[top] > lo)) return null;
  const cut = lo + (shape[top] - lo) * 0.5;
  /* 粗的線是兩個邊各一個峰：從第一個到最後一個高過一半的位置 */
  let a = top;
  let b = top;
  for (let i = 0; i < shape.length; i++) {
    if (shape[i] <= cut) continue;
    a = Math.min(a, i);
    b = Math.max(b, i);
  }
  let sw = 0;
  let sx = 0;
  for (let i = a; i <= b; i++) {
    const w = shape[i] - lo;
    sw += w;
    sx += w * (i - r);
  }
  const shift = sw > 0 ? sx / sw : 0;
  return { shift, half: Math.max(b - r - shift, shift - (a - r), 1) };
}

/** 在 c 前後 span 的範圍（索引座標）裡，高出最低點的部分的重心；沒有時 null */
function centroidNear(p: Float64Array, c: number, span: number): { c: number; w: number } | null {
  const lo = Math.max(0, Math.floor(c - span));
  const hi = Math.min(p.length - 1, Math.ceil(c + span));
  let base = Number.POSITIVE_INFINITY;
  for (let i = lo; i <= hi; i++) base = Math.min(base, p[i]);
  let sw = 0;
  let sx = 0;
  for (let i = lo; i <= hi; i++) {
    const w = p[i] - base;
    sw += w;
    sx += w * i;
  }
  return sw > 0 ? { c: sx / sw, w: sw } : null;
}

/**
 * 每條線的位置（連續座標）：先用所有線的中位數形狀修正中心，再在線的寬度＋2 px 的範圍裡取重心（重新置中再算一次）。
 * 範圍窄，旁邊的牆、家具的邊進不來；太弱、被圖邊切到的不算。權重是高出底的量，夾在中位數（邊多的線不會比較重）。
 */
function lineHits(p: Float64Array, cell: number, off: number): LineHit[] {
  const shape = lineShape(p, cell, off);
  const shift = shape?.shift ?? 0;
  const span = (shape?.half ?? Math.max(2, cell * 0.2)) + 2;
  const out: LineHit[] = [];
  for (let k = 0; off + k * cell <= p.length; k++) {
    const at = off + k * cell + shift;
    if (at - span < 0 || at + span > p.length - 1) continue;
    let hit = centroidNear(p, at, span);
    if (hit && Math.abs(hit.c - at) < span) hit = centroidNear(p, hit.c, span) ?? hit;
    if (hit && Math.abs(hit.c - at) <= span) out.push({ k, c: hit.c + 0.5, w: hit.w });
  }
  if (out.length < 3) return out;
  const med = midValue(out.map((h) => h.w));
  return out.filter((h) => h.w >= med * 0.35).map((h) => ({ ...h, w: Math.min(h.w, med) }));
}

/** 共用斜率的加權最小平方：每組（方向）自己的截距；回傳斜率與各組的截距。點不夠時 null */
function sharedLine(groups: LineHit[][]): { slope: number; icepts: number[] } | null {
  let num = 0;
  let den = 0;
  const means = groups.map((g) => {
    let sw = 0;
    let sk = 0;
    let sc = 0;
    for (const h of g) {
      sw += h.w;
      sk += h.w * h.k;
      sc += h.w * h.c;
    }
    return sw > 0 ? { k: sk / sw, c: sc / sw } : { k: 0, c: 0 };
  });
  groups.forEach((g, i) => {
    for (const h of g) {
      const dk = h.k - means[i].k;
      num += h.w * dk * (h.c - means[i].c);
      den += h.w * dk * dk;
    }
  });
  if (!(den > 0)) return null;
  const slope = num / den;
  return { slope, icepts: means.map((m) => m.c - slope * m.k) };
}

/**
 * 擬合，再拿掉離直線太遠的線（中位數絕對偏差的 3 倍、至少 0.35 px；被旁邊的邊拉走的線）重新擬合，最多三輪。
 * 每組至少留 3 條。
 */
function robustLine(groups: LineHit[][]): { slope: number; icepts: number[] } | null {
  let cur = groups;
  let fit = sharedLine(cur);
  for (let round = 0; round < 3 && fit; round++) {
    const f = fit;
    let changed = false;
    cur = cur.map((g, i) => {
      const res = g.map((h) => Math.abs(h.c - (f.icepts[i] + f.slope * h.k)));
      const mad = midValue([...res]);
      const limit = Math.max(0.35, mad * 3 * 1.4826);
      const kept = g.filter((_, j) => res[j] <= limit);
      if (kept.length < 3 || kept.length === g.length) return g;
      changed = true;
      return kept;
    });
    if (!changed) break;
    fit = sharedLine(cur) ?? fit;
  }
  return fit;
}

/** 擬合後的格線（找不到足夠的線時用梳子的結果，索引座標＋0.5） */
function polish(col: Float64Array, row: Float64Array, comb: GridFit, square: boolean): GridFit {
  let fit: GridFit = {
    ...comb,
    offsetX: comb.offsetX + 0.5,
    offsetY: comb.offsetY + 0.5,
  };
  /* 兩輪：第二輪用第一輪的結果重新找每條線 */
  for (let round = 0; round < 2; round++) {
    const hx = lineHits(col, fit.cellW, fit.offsetX - 0.5);
    const hy = lineHits(row, fit.cellH, fit.offsetY - 0.5);
    if (hx.length < 3 || hy.length < 3) break;
    if (square) {
      const r = robustLine([hx, hy]);
      if (!r || !(r.slope > 2)) break;
      fit = {
        cellW: r.slope,
        cellH: r.slope,
        offsetX: wrap(r.icepts[0], r.slope),
        offsetY: wrap(r.icepts[1], r.slope),
      };
    } else {
      const rx = robustLine([hx]);
      const ry = robustLine([hy]);
      if (!rx || !ry || !(rx.slope > 2) || !(ry.slope > 2)) break;
      fit = {
        cellW: rx.slope,
        cellH: ry.slope,
        offsetX: wrap(rx.icepts[0], rx.slope),
        offsetY: wrap(ry.icepts[0], ry.slope),
      };
    }
  }
  return {
    ...fit,
    offsetX: wrap(fit.offsetX, fit.cellW),
    offsetY: wrap(fit.offsetY, fit.cellH),
  };
}

const wrap = (v: number, m: number) => ((v % m) + m) % m;

function refineWith(
  col: Float64Array,
  row: Float64Array,
  fine: { col: Float64Array; row: Float64Array },
  guess: GridFit,
  opts: RefineOptions,
): GridFit {
  const range = opts.range ?? 0.03;
  const mx = meanOf(col);
  const my = meanOf(row);
  const scan = (p: Float64Array, mean: number, c: number) => {
    let best = { cell: c, off: 0, score: -1 };
    const span = Math.max(0.5, c * range);
    /* 先粗（0.1 px）再細（0.02 px） */
    for (let cell = c - span; cell <= c + span + 1e-9; cell += 0.1) {
      if (cell < 3) continue;
      const r = bestOffset(p, mean, cell);
      if (r.score > best.score) best = { cell, off: r.off, score: r.score };
    }
    const c0 = best.cell;
    for (let cell = c0 - 0.1; cell <= c0 + 0.1 + 1e-9; cell += 0.02) {
      if (cell < 3) continue;
      const r = bestOffset(p, mean, cell);
      if (r.score > best.score) best = { cell, off: r.off, score: r.score };
    }
    return best;
  };
  if (opts.square) {
    /* 兩個方向一起：同一個格寬的分數相加 */
    const c = (guess.cellW + guess.cellH) / 2;
    const span = Math.max(0.5, c * range);
    let best = { cell: c, ox: 0, oy: 0, score: -1 };
    const tryCell = (cell: number) => {
      if (cell < 3) return;
      const rx = bestOffset(col, mx, cell);
      const ry = bestOffset(row, my, cell);
      const score = rx.score + ry.score;
      if (score > best.score) best = { cell, ox: rx.off, oy: ry.off, score };
    };
    for (let cell = c - span; cell <= c + span + 1e-9; cell += 0.1) tryCell(cell);
    const c0 = best.cell;
    for (let cell = c0 - 0.1; cell <= c0 + 0.1 + 1e-9; cell += 0.02) tryCell(cell);
    return polish(
      fine.col,
      fine.row,
      { cellW: best.cell, cellH: best.cell, offsetX: best.ox, offsetY: best.oy },
      true,
    );
  }
  const bx = scan(col, mx, guess.cellW);
  const by = scan(row, my, guess.cellH);
  return polish(
    fine.col,
    fine.row,
    { cellW: bx.cell, cellH: by.cell, offsetX: bx.off, offsetY: by.off },
    false,
  );
}

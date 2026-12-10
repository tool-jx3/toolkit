/**
 * 高品質縮放：Lanczos-3，結果和 Pillow 的 `Image.resize(…, Image.LANCZOS, box=…)` 逐值相同
 * （立繪裁切器的臉部對齊 2026-12-09 新增：原作 retzrs-ops/portrait-cutter 用 Pillow 的 LANCZOS，透明處先預乘再縮）。
 * 縮放的算法照 Pillow（HPND 授權）的 Resample.c，本站自己寫，沒有複製程式碼；以 Pillow 13.0 產生的參考值逐值比對
 * （Pillow 10 以前一律先橫向；原作的 requirements.txt 沒有鎖版本，照現在的 Pillow）。
 *
 * 規則（Pillow 的 8 位元路徑）：
 * - 核心：sinc(x) × sinc(x ÷ 3)，|x| < 3（−3 算、3 不算）。縮小時核心依比例放寬（support ＝ 3 × 比例），放大時不變。
 * - 來源範圍 box 可以是小數（左上角、右下角，以 float32 計）；比例 ＝ (x1 − x0) ÷ 輸出寬（float32 相減後以 double 除）。
 *   第 i 個輸出像素的中心 ＝ x0 ＋ (i ＋ 0.5) × 比例；用到的來源像素 ＝ [trunc(中心 − support ＋ 0.5), trunc(中心 ＋ support ＋ 0.5))，
 *   夾在圖內；權重 ＝ 核心((x − 中心 ＋ 0.5) ÷ max(1, 比例))，總和正規化成 1，再換成 22 位元的定點數（四捨五入，負數往負的方向）。
 * - 順序：整張圖的高度縮小的量大於寬度縮小的量的兩倍時（高 − 輸出高 > 0 而且 > (寬 − 輸出寬) × 2）先縱向、再橫向，
 *   其他時候先橫向、再縱向；兩個方向各自判斷要不要做（尺寸相同而且 box 是整張時不做）。每一步的結果捨入成 0～255
 *   （累加從 2²¹ 開始、右移 22 位元、夾在 0～255）。只做會用到的那幾列、那幾欄。
 * - 透明度：先預乘（`(c × a ＋ 128)` 的 ÷255 捨入），縮完再還原（a 是 0 或 255 時照原值，否則 floor(255 × c ÷ a)、夾到 255）。
 *   透明處的顏色不會滲進邊緣。
 *
 * 大圖不必整張讀進來：`lanczosWindow` 算出要用到的來源範圍，只把那一塊的像素交給 `resizeLanczos`（給 x、y 與整張圖的尺寸）。
 */

/** 來源範圍（原圖座標，可以是小數；x1、y1 不含） */
export interface ResampleBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 一個方向的權重表 */
export interface LanczosAxis {
  /** 每個輸出位置的權重個數上限 */
  ksize: number;
  /** 第一個用到的來源索引 */
  start: Int32Array;
  /** 用到幾個來源像素 */
  count: Int32Array;
  /** 定點數的權重（每個輸出位置 ksize 個，用不到的是 0） */
  weights: Int32Array;
}

/** 定點數的小數位數：32 − 8 − 2 */
const PRECISION_BITS = 22;
const ONE = 1 << PRECISION_BITS;
const HALF = 1 << (PRECISION_BITS - 1);
/** Lanczos-3 的半徑 */
export const LANCZOS_SUPPORT = 3;

function sinc(x: number): number {
  if (x === 0) return 1;
  const t = x * Math.PI;
  return Math.sin(t) / t;
}

/** Lanczos-3 的核心 */
export function lanczosKernel(x: number): number {
  if (x < -LANCZOS_SUPPORT || x >= LANCZOS_SUPPORT) return 0;
  return sinc(x) * sinc(x / LANCZOS_SUPPORT);
}

/**
 * 一個方向的權重表：來源長 inSize、範圍 [in0, in1)（float32）→ 輸出 outSize 個。
 */
export function lanczosAxis(
  inSize: number,
  in0: number,
  in1: number,
  outSize: number,
): LanczosAxis {
  const a = Math.fround(in0);
  const b = Math.fround(in1);
  const scale = Math.fround(b - a) / outSize;
  const filterScale = Math.max(1, scale);
  const support = LANCZOS_SUPPORT * filterScale;
  const ksize = Math.ceil(support) * 2 + 1;
  const start = new Int32Array(outSize);
  const count = new Int32Array(outSize);
  const weights = new Int32Array(outSize * ksize);
  const row = new Float64Array(ksize);
  for (let i = 0; i < outSize; i++) {
    const center = a + (i + 0.5) * scale;
    const inv = 1 / filterScale;
    const lo = Math.max(0, Math.trunc(center - support + 0.5));
    const hi = Math.min(inSize, Math.trunc(center + support + 0.5));
    const n = Math.max(0, Math.min(ksize, hi - lo));
    let sum = 0;
    for (let x = 0; x < n; x++) {
      const w = lanczosKernel((x + lo - center + 0.5) * inv);
      row[x] = w;
      sum += w;
    }
    const base = i * ksize;
    for (let x = 0; x < n; x++) {
      const w = sum !== 0 ? row[x] / sum : row[x];
      weights[base + x] = w < 0 ? Math.trunc(-0.5 + w * ONE) : Math.trunc(0.5 + w * ONE);
    }
    start[i] = lo;
    count[i] = n;
  }
  return { ksize, start, count, weights };
}

const clip8 = (v: number): number => {
  const s = v >> PRECISION_BITS;
  return s < 0 ? 0 : s > 255 ? 255 : s;
};

/** (c × a) ÷ 255 的捨入（整數） */
const mulDiv255 = (c: number, a: number): number => {
  const t = c * a + 128;
  return ((t >> 8) + t) >> 8;
};

/** 兩個方向要不要做（尺寸相同而且 box 是整張時不做） */
function passes(fullW: number, fullH: number, dstW: number, dstH: number, box: ResampleBox) {
  const x0 = Math.fround(box.x0);
  const y0 = Math.fround(box.y0);
  const x1 = Math.fround(box.x1);
  const y1 = Math.fround(box.y1);
  return {
    horizontal: dstW !== fullW || x0 !== 0 || x1 !== dstW,
    vertical: dstH !== fullH || y0 !== 0 || y1 !== dstH,
  };
}

/** 縮放要用到的來源範圍（整數像素；給 `resizeLanczos` 的那一塊至少要包含它） */
export function lanczosWindow(
  fullW: number,
  fullH: number,
  dstW: number,
  dstH: number,
  box: ResampleBox = { x0: 0, y0: 0, x1: fullW, y1: fullH },
): { x: number; y: number; width: number; height: number } {
  const need = passes(fullW, fullH, dstW, dstH, box);
  let x = 0;
  let right = fullW;
  if (need.horizontal) {
    const h = lanczosAxis(fullW, box.x0, box.x1, dstW);
    x = fullW;
    right = 0;
    for (let i = 0; i < dstW; i++) {
      if (!h.count[i]) continue;
      x = Math.min(x, h.start[i]);
      right = Math.max(right, h.start[i] + h.count[i]);
    }
    if (right <= x) right = x;
  }
  const v = lanczosAxis(fullH, box.y0, box.y1, dstH);
  const y = need.vertical || need.horizontal ? v.start[0] : 0;
  const bottom = need.vertical || need.horizontal ? v.start[dstH - 1] + v.count[dstH - 1] : fullH;
  return { x, y, width: right - x, height: Math.max(0, bottom - y) };
}

/** 一塊 RGBA（直接的透明度，不是預乘）；x、y 是它在整張圖裡的位置 */
export interface LanczosSource {
  data: ArrayLike<number>;
  width: number;
  height: number;
  /** 這一塊的左上角在整張圖的位置（預設 0） */
  x?: number;
  y?: number;
  /** 整張圖的尺寸（預設＝這一塊） */
  fullWidth?: number;
  fullHeight?: number;
}

/**
 * Lanczos-3 縮放 RGBA（透明處預乘），回傳 dstW × dstH 的 RGBA（直接的透明度）。
 * box 預設是整張圖；source 只要包含 `lanczosWindow` 的範圍。
 */
export function resizeLanczos(
  source: LanczosSource,
  dstW: number,
  dstH: number,
  box?: ResampleBox,
): Uint8ClampedArray<ArrayBuffer> {
  const ox = source.x ?? 0;
  const oy = source.y ?? 0;
  const fullW = source.fullWidth ?? source.width;
  const fullH = source.fullHeight ?? source.height;
  const b = box ?? { x0: 0, y0: 0, x1: fullW, y1: fullH };
  const sw = source.width;
  const need = passes(fullW, fullH, dstW, dstH, b);
  const v = lanczosAxis(fullH, b.y0, b.y1, dstH);
  const yFirst = need.vertical || need.horizontal ? v.start[0] : 0;
  const yLast = need.vertical || need.horizontal ? v.start[dstH - 1] + v.count[dstH - 1] : fullH;

  const src = source.data;
  const rows = Math.max(0, yLast - yFirst);
  /* 預乘用到的那幾列（第 0 列＝整張圖的 yFirst、第 0 欄＝整張圖的 ox） */
  const pm = new Uint8Array(sw * rows * 4);
  for (let r = 0; r < rows; r++) {
    const from = (yFirst + r - oy) * sw * 4;
    const to = r * sw * 4;
    for (let x = 0; x < sw * 4; x += 4) {
      const a = src[from + x + 3];
      pm[to + x] = mulDiv255(src[from + x], a);
      pm[to + x + 1] = mulDiv255(src[from + x + 1], a);
      pm[to + x + 2] = mulDiv255(src[from + x + 2], a);
      pm[to + x + 3] = a;
    }
  }
  const sameWidth = () => {
    if (ox !== 0 || sw !== dstW) throw new RangeError('來源範圍要包含整個寬度');
  };

  /* Pillow 的順序：高度縮小得比寬度多兩倍以上時先縱向再橫向（比較的是整張圖，不是 box），其他時候先橫向 */
  const horizontalFirst = !(fullH - dstH > 0 && fullH - dstH > (fullW - dstW) * 2);
  let out: Uint8Array<ArrayBuffer>;
  if (horizontalFirst) {
    let cur = pm;
    if (need.horizontal)
      cur = horizontalPass(pm, sw, rows, ox, lanczosAxis(fullW, b.x0, b.x1, dstW), dstW);
    else sameWidth();
    out = need.vertical ? verticalPass(cur, dstW, yFirst, v, dstH) : cur;
  } else {
    /* 這時一定要縱向縮（高度不同） */
    const cur = verticalPass(pm, sw, yFirst, v, dstH);
    if (need.horizontal)
      out = horizontalPass(cur, sw, dstH, ox, lanczosAxis(fullW, b.x0, b.x1, dstW), dstW);
    else {
      sameWidth();
      out = cur;
    }
  }

  /* 還原預乘 */
  const res = new Uint8ClampedArray(out.buffer, out.byteOffset, dstW * dstH * 4);
  for (let i = 0; i < res.length; i += 4) {
    const a = res[i + 3];
    if (a === 0 || a === 255) continue;
    res[i] = Math.min(255, Math.floor((255 * res[i]) / a));
    res[i + 1] = Math.min(255, Math.floor((255 * res[i + 1]) / a));
    res[i + 2] = Math.min(255, Math.floor((255 * res[i + 2]) / a));
  }
  return res;
}

/**
 * 橫向一次：src 寬 sw、rows 列（第 0 欄＝整張圖的 ox）→ 寬 dstW、rows 列。每一步捨入到 0～255。
 */
function horizontalPass(
  src: Uint8Array<ArrayBuffer>,
  sw: number,
  rows: number,
  ox: number,
  h: LanczosAxis,
  dstW: number,
): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(dstW * rows * 4);
  for (let r = 0; r < rows; r++) {
    const line = r * sw * 4;
    const o = r * dstW * 4;
    for (let xx = 0; xx < dstW; xx++) {
      let s0 = HALF;
      let s1 = HALF;
      let s2 = HALF;
      let s3 = HALF;
      const n = h.count[xx];
      const k0 = xx * h.ksize;
      let p = line + (h.start[xx] - ox) * 4;
      for (let k = 0; k < n; k++, p += 4) {
        const w = h.weights[k0 + k];
        s0 += src[p] * w;
        s1 += src[p + 1] * w;
        s2 += src[p + 2] * w;
        s3 += src[p + 3] * w;
      }
      const q = o + xx * 4;
      out[q] = clip8(s0);
      out[q + 1] = clip8(s1);
      out[q + 2] = clip8(s2);
      out[q + 3] = clip8(s3);
    }
  }
  return out;
}

/**
 * 縱向一次：src 寬 w（第 0 列＝整張圖的 oy）→ 寬 w、dstH 列。
 */
function verticalPass(
  src: Uint8Array<ArrayBuffer>,
  w: number,
  oy: number,
  v: LanczosAxis,
  dstH: number,
): Uint8Array<ArrayBuffer> {
  const rowLen = w * 4;
  const out = new Uint8Array(rowLen * dstH);
  for (let yy = 0; yy < dstH; yy++) {
    const n = v.count[yy];
    const k0 = yy * v.ksize;
    const top = (v.start[yy] - oy) * rowLen;
    const o = yy * rowLen;
    for (let x = 0; x < rowLen; x += 4) {
      let s0 = HALF;
      let s1 = HALF;
      let s2 = HALF;
      let s3 = HALF;
      let p = top + x;
      for (let k = 0; k < n; k++, p += rowLen) {
        const wt = v.weights[k0 + k];
        s0 += src[p] * wt;
        s1 += src[p + 1] * wt;
        s2 += src[p + 2] * wt;
        s3 += src[p + 3] * wt;
      }
      out[o + x] = clip8(s0);
      out[o + x + 1] = clip8(s1);
      out[o + x + 2] = clip8(s2);
      out[o + x + 3] = clip8(s3);
    }
  }
  return out;
}

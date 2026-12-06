/**
 * 「自動」的四個選項（規格 F97）：好幾種方法各做一個出框的遮罩，選出彼此真的不一樣、看起來合理的四個，點了才套用。
 * 演算法與數值參考 token-workshop b922955（MIT；05d-suggest.js、05d2-suggest-more.js、05e-snap.js），程式照本站的結構改寫：
 *
 * 1. 分析用的小圖：遮罩大小的 RGBA 區塊平均縮到長邊 ≤ 360（同 autoSubject）；外框的位置換成這張小圖的座標
 *    （中心、外半徑 R、開口 ri；外框裝滿畫布時的位置）。外框對準角色，所以外框中心一帶當成「主體」。
 * 2. 方法（全身＝whole；有的方法只做出框＝pop）：輪廓（分水嶺：中心與四邊各自往外長，在最明顯的輪廓相遇）、
 *    外框附近的輪廓、外框附近的輪廓與顏色、輪廓與顏色、顏色比對（20 群 k-means，中心的顏色＝主體、四邊＝背景）、
 *    相連的背景（本站原本的 autoSubject）、單純的背景（本站原本的軟選取 softAuto）、從中心長出／長得寬一點、
 *    亮與暗（Otsu 分兩群）、和四邊不同（四邊 4 群）；透明背景的圖另外有「圖片的透明度」（本站原本的做法，D23）。
 *    全身的每個再做「只有頭與頭髮」（外框中心往下 0.3 R 以下淡掉）。
 * 3. 貼齊邊緣：不是軟選取、透明度、本站原本那個結果的，輪廓切成一小段一小段，各自沿走廊（原本的輪廓 ± d）裡真的邊緣重走（livewire.ts）。
 * 4. 評分：邊緣強度 × 3，蓋住外框中心、不碰圖邊、不要太大；出框只佔外框帶的一小部分。
 * 5. 挑四個：最好的出框、最好的全身，之後挑「分數＋和已選的差多少」最高的；兩個重疊 90% 以上算同一個。
 *    不夠四個時，用最好的兩個做變化（緊一點、鬆一點、平滑一點、只有頭髮與帽子、到肩膀），最後用圓形補。
 * 6. 本站原本的「自動」的結果一定是四個之一（取代和它重疊 90% 以上的，或最後一個；D57）。
 *
 * 不碰 DOM；分析之間讓出執行緒（呼叫端給 pause），單元測試直接用。
 */
import { softAuto } from './edges';
import {
  buildEdgeMap,
  corridorRoute,
  type Pt,
  routeCost,
  snapToEdge,
  traceOutline,
} from './livewire';
import { autoSubject, hasTransparency, type Mask, maskFromAlpha, type Rgba } from './mask';

/* ---------- 外框的位置與分析用的小圖 ---------- */

/** 外框在遮罩 px 的位置：中心、外半徑、開口（外框寬的內緣） */
export interface RingSpot {
  cx: number;
  cy: number;
  R: number;
  ri: number;
}

/** 分析用的小圖與外框在小圖上的位置（快取跟著它走） */
export interface Grid {
  /** 遮罩（原本）的大小 */
  W: number;
  H: number;
  /** 小圖的大小 */
  w: number;
  h: number;
  n: number;
  /** 小圖 ÷ 遮罩 */
  k: number;
  rgba: Uint8ClampedArray;
  cx: number;
  cy: number;
  R: number;
  ri: number;
  cache: { score?: Float32Array | null; grad?: Uint8Array };
}

/** 長邊 ≤ 360 的分析圖（區塊平均，四捨五入成整數） */
export function makeGrid(img: Rgba, spot: RingSpot): Grid {
  const W = img.width;
  const H = img.height;
  const k = Math.min(1, 360 / Math.max(W, H));
  const w = Math.max(8, Math.round(W * k));
  const h = Math.max(8, Math.round(H * k));
  const n = w * h;
  const sum = new Float32Array(n * 4);
  const cnt = new Float32Array(n);
  for (let y = 0; y < H; y++) {
    const gy = Math.min(h - 1, Math.floor((y * h) / H));
    for (let x = 0; x < W; x++) {
      const g = gy * w + Math.min(w - 1, Math.floor((x * w) / W));
      const p = (y * W + x) * 4;
      for (let c = 0; c < 4; c++) sum[g * 4 + c] += img.data[p + c];
      cnt[g]++;
    }
  }
  const rgba = new Uint8ClampedArray(n * 4);
  for (let g = 0; g < n; g++) {
    const c = cnt[g] || 1;
    for (let j = 0; j < 4; j++) rgba[g * 4 + j] = Math.round(sum[g * 4 + j] / c);
  }
  return {
    W,
    H,
    w,
    h,
    n,
    k,
    rgba,
    cx: (spot.cx * w) / W,
    cy: (spot.cy * h) / H,
    R: spot.R * k,
    ri: spot.ri * k,
    cache: {},
  };
}

/* ---------- 小工具 ---------- */

const sq = (v: number) => v * v;

/** 4 連通的標號：lab（0＝不在裡面）、每一號的大小（sizes[0] 不用） */
export function labelBlobs(
  bin: Uint8Array,
  w: number,
  h: number,
): { lab: Int32Array; sizes: number[] } {
  const n = w * h;
  const lab = new Int32Array(n);
  const sizes = [0];
  const stack = new Int32Array(n);
  let next = 0;
  for (let s = 0; s < n; s++) {
    if (!bin[s] || lab[s]) continue;
    next++;
    let sp = 0;
    let count = 0;
    stack[sp++] = s;
    lab[s] = next;
    while (sp) {
      const i = stack[--sp];
      const x = i % w;
      count++;
      const visit = (j: number) => {
        if (bin[j] && !lab[j]) {
          lab[j] = next;
          stack[sp++] = j;
        }
      };
      if (x > 0) visit(i - 1);
      if (x < w - 1) visit(i + 1);
      if (i >= w) visit(i - w);
      if (i < n - w) visit(i + w);
    }
    sizes[next] = count;
  }
  return { lab, sizes };
}

/**
 * 只留碰到外框中心（半徑 max(2, ri × 0.3)）的塊（都沒有時留最大的），填滿沒接到圖邊的洞；
 * 太小（< 0.4%）或幾乎整張（> 95%）時 null。
 */
export function keepCentre(bin: Uint8Array, G: Grid): Uint8Array | null {
  const { w, h, n, cx, cy, ri } = G;
  const { lab, sizes } = labelBlobs(bin, w, h);
  const keep = new Set<number>();
  const r0 = Math.max(2, ri * 0.3);
  for (let y = Math.max(0, Math.floor(cy - r0)); y <= Math.min(h - 1, Math.ceil(cy + r0)); y++)
    for (let x = Math.max(0, Math.floor(cx - r0)); x <= Math.min(w - 1, Math.ceil(cx + r0)); x++)
      if (sq(x - cx) + sq(y - cy) <= r0 * r0 && lab[y * w + x]) keep.add(lab[y * w + x]);
  if (!keep.size) {
    let big = 0;
    for (let i = 1; i < sizes.length; i++) if (sizes[i] > sizes[big]) big = i;
    if (big) keep.add(big);
  }
  const out = new Uint8Array(n);
  let total = 0;
  for (let i = 0; i < n; i++)
    if (lab[i] && keep.has(lab[i])) {
      out[i] = 1;
      total++;
    }
  /* 洞：從圖邊淹不到的空白 */
  const outside = new Uint8Array(n);
  const stack = new Int32Array(n);
  let sp = 0;
  const seed = (i: number) => {
    if (!out[i] && !outside[i]) {
      outside[i] = 1;
      stack[sp++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    seed(x);
    seed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    seed(y * w);
    seed(y * w + w - 1);
  }
  while (sp) {
    const i = stack[--sp];
    const x = i % w;
    if (x > 0) seed(i - 1);
    if (x < w - 1) seed(i + 1);
    if (i >= w) seed(i - w);
    if (i < n - w) seed(i + w);
  }
  for (let i = 0; i < n; i++)
    if (!out[i] && !outside[i]) {
      out[i] = 1;
      total++;
    }
  return total < n * 0.004 || total > n * 0.95 ? null : out;
}

/** 0／1 的小圖 → 1 px 的軟邊（橫、直各 3 格平均） */
export function softEdge(bin: Uint8Array, w: number, h: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      let c = 0;
      for (let q = Math.max(0, x - 1); q <= Math.min(w - 1, x + 1); q++) {
        s += bin[y * w + q];
        c++;
      }
      tmp[y * w + x] = s / c;
    }
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++) {
      let s = 0;
      let c = 0;
      for (let q = Math.max(0, y - 1); q <= Math.min(h - 1, y + 1); q++) {
        s += tmp[q * w + x];
        c++;
      }
      out[y * w + x] = s / c;
    }
  return out;
}

/** 小圖的不透明度（0～1）放大回遮罩大小（雙線性；小於 10 的歸零） */
export function upscale(alpha: Float32Array, G: Grid): Uint8Array {
  const { W, H, w, h } = G;
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const fy = Math.min(h - 1, Math.max(0, ((y + 0.5) * h) / H - 0.5));
    const y0 = Math.floor(fy);
    const y1 = Math.min(h - 1, y0 + 1);
    const ty = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = Math.min(w - 1, Math.max(0, ((x + 0.5) * w) / W - 0.5));
      const x0 = Math.floor(fx);
      const x1 = Math.min(w - 1, x0 + 1);
      const tx = fx - x0;
      const v =
        (alpha[y0 * w + x0] * (1 - tx) + alpha[y0 * w + x1] * tx) * (1 - ty) +
        (alpha[y1 * w + x0] * (1 - tx) + alpha[y1 * w + x1] * tx) * ty;
      const a = Math.round(Math.min(1, Math.max(0, v)) * 255);
      out[y * W + x] = a < 10 ? 0 : a;
    }
  }
  return out;
}

const keepAndSoften = (bin: Uint8Array | null, G: Grid): Uint8Array | null => {
  const kept = bin ? keepCentre(bin, G) : null;
  return kept ? upscale(softEdge(kept, G.w, G.h), G) : null;
};

/** 小圖的顏色梯度（Sobel，三個色版取最大、÷ 8、四捨五入） */
export function gridGradient(G: Grid): Uint8Array {
  if (G.cache.grad) return G.cache.grad;
  const { w, h, rgba } = G;
  const gr = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let m = 0;
      for (let c = 0; c < 3; c++) {
        const v = (j: number) => rgba[j * 4 + c];
        const gx =
          2 * v(i + 1) + v(i + 1 - w) + v(i + 1 + w) - 2 * v(i - 1) - v(i - 1 - w) - v(i - 1 + w);
        const gy =
          2 * v(i + w) + v(i + w - 1) + v(i + w + 1) - 2 * v(i - w) - v(i - w - 1) - v(i - w + 1);
        const s = (Math.abs(gx) + Math.abs(gy)) / 8;
        if (s > m) m = s;
      }
      gr[i] = Math.min(255, Math.round(m));
    }
  G.cache.grad = gr;
  return gr;
}

/* ---------- 方法：顏色比對 ---------- */

/** 每個像素「像主體」的分數（0～1，0.5 以上算主體）：20 群的顏色，外框中心的顏色＝主體、四邊＝背景，再依離外框的距離加權 */
export function colourScore(G: Grid): Float32Array | null {
  if (G.cache.score !== undefined) return G.cache.score;
  const { w, h, n, rgba, cx, cy, R, ri } = G;
  const K = 20;
  const sample: number[] = [];
  for (let i = 0; i < n; i += 3) sample.push(i);
  const cen = new Float32Array(K * 3);
  for (let c = 0; c < K; c++) {
    const i = sample[Math.floor(((c + 0.5) * sample.length) / K)];
    for (let j = 0; j < 3; j++) cen[c * 3 + j] = rgba[i * 4 + j];
  }
  const nearest = (i: number) => {
    let best = 0;
    let bd = Number.POSITIVE_INFINITY;
    for (let c = 0; c < K; c++) {
      const e =
        sq(rgba[i * 4] - cen[c * 3]) +
        sq(rgba[i * 4 + 1] - cen[c * 3 + 1]) +
        sq(rgba[i * 4 + 2] - cen[c * 3 + 2]);
      if (e < bd) {
        bd = e;
        best = c;
      }
    }
    return best;
  };
  for (let round = 0; round < 6; round++) {
    const acc = new Float32Array(K * 3);
    const num = new Float32Array(K);
    for (const i of sample) {
      const c = nearest(i);
      for (let j = 0; j < 3; j++) acc[c * 3 + j] += rgba[i * 4 + j];
      num[c]++;
    }
    for (let c = 0; c < K; c++)
      if (num[c]) for (let j = 0; j < 3; j++) cen[c * 3 + j] = acc[c * 3 + j] / num[c];
  }
  const group = new Uint8Array(n);
  for (let i = 0; i < n; i++) group[i] = nearest(i);
  const inFg = new Float32Array(K);
  const inBg = new Float32Array(K);
  let nf = 0;
  let nb = 0;
  const rs = Math.max(2, ri * 0.85);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (sq(x - cx) + sq(y - cy) <= rs * rs) {
        inFg[group[i]]++;
        nf++;
      }
      if (x < 3 || y < 3 || x >= w - 3 || y >= h - 3) {
        inBg[group[i]]++;
        nb++;
      }
    }
  if (!nf || !nb) {
    G.cache.score = null;
    return null;
  }
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const c = group[i];
    const f = (inFg[c] + 0.5) / nf;
    const b = (inBg[c] + 0.5) / nb;
    const p = f / (f + b);
    const dist = Math.hypot((i % w) - cx, ((i / w) | 0) - cy) / R;
    const prior = dist < 1.2 ? 1 : Math.max(0.25, 1.2 / dist ** 1.5);
    raw[i] = 0.5 + (p - 0.5) * prior + (dist < 0.6 ? 0.15 : 0);
  }
  /* 5 × 5 平均（單一個怪像素不算數） */
  const tmp = new Float32Array(n);
  const out = new Float32Array(n);
  const r = 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      let c = 0;
      for (let q = Math.max(0, x - r); q <= Math.min(w - 1, x + r); q++) {
        s += raw[y * w + q];
        c++;
      }
      tmp[y * w + x] = s / c;
    }
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++) {
      let s = 0;
      let c = 0;
      for (let q = Math.max(0, y - r); q <= Math.min(h - 1, y + r); q++) {
        s += tmp[q * w + x];
        c++;
      }
      out[y * w + x] = s / c;
    }
  G.cache.score = out;
  return out;
}

function byColour(G: Grid): Uint8Array | null {
  const sc = colourScore(G);
  if (!sc) return null;
  const bin = new Uint8Array(G.n);
  for (let i = 0; i < G.n; i++) bin[i] = sc[i] > 0.5 ? 1 : 0;
  return keepAndSoften(bin, G);
}

/* ---------- 方法：輪廓（分水嶺） ---------- */

/**
 * 中心（半徑 max(2, ri × 0.3)）是主體、圖邊 2 px 是背景，依梯度由低到高一格一格往外長，兩邊在最明顯的輪廓相遇。
 * near：離中心 near × R 以外也當背景；colour：顏色分數 < 0.15、在外框外面的也當背景。
 */
function byOutline(G: Grid, opt: { near?: number; colour?: boolean } = {}): Uint8Array | null {
  const { w, h, n, cx, cy, ri, R } = G;
  const sc = opt.colour ? colourScore(G) : null;
  const gr = gridGradient(G);
  const side = new Uint8Array(n);
  const levels: number[][] = Array.from({ length: 256 }, () => []);
  const rs = Math.max(2, ri * 0.3);
  const far = opt.near ? sq(opt.near * R) : 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const d2 = sq(x - cx) + sq(y - cy);
      if (d2 <= rs * rs) {
        side[i] = 1;
        levels[0].push(i);
      } else if (
        x < 2 ||
        y < 2 ||
        x >= w - 2 ||
        y >= h - 2 ||
        (far && d2 >= far) ||
        (sc && sc[i] < 0.15 && d2 > R * R)
      ) {
        side[i] = 2;
        levels[0].push(i);
      }
    }
  let lv = 0;
  while (lv < 256) {
    const q = levels[lv];
    const i = q.pop();
    if (i === undefined) {
      lv++;
      continue;
    }
    const x = i % w;
    const l = side[i];
    const grow = (j: number) => {
      if (side[j]) return;
      side[j] = l;
      levels[Math.max(lv, gr[j])].push(j);
    };
    if (x > 0) grow(i - 1);
    if (x < w - 1) grow(i + 1);
    if (i >= w) grow(i - w);
    if (i < n - w) grow(i + w);
  }
  const bin = new Uint8Array(n);
  for (let i = 0; i < n; i++) bin[i] = side[i] === 1 ? 1 : 0;
  return keepAndSoften(bin, G);
}

/* ---------- 方法：從中心長出 ---------- */

/** 外框中心（半徑 max(2, ri × 0.3)）的平均色與離散程度 */
function centreColour(G: Grid): { mean: number[]; spread: number; r0: number } | null {
  const { w, h, rgba, cx, cy, ri } = G;
  const r0 = Math.max(2, ri * 0.3);
  const s = [0, 0, 0];
  const s2 = [0, 0, 0];
  let cnt = 0;
  for (let y = Math.max(0, Math.floor(cy - r0)); y <= Math.min(h - 1, Math.ceil(cy + r0)); y++)
    for (let x = Math.max(0, Math.floor(cx - r0)); x <= Math.min(w - 1, Math.ceil(cx + r0)); x++) {
      if (sq(x - cx) + sq(y - cy) > r0 * r0) continue;
      const p = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        s[c] += rgba[p + c];
        s2[c] += rgba[p + c] * rgba[p + c];
      }
      cnt++;
    }
  if (!cnt) return null;
  const mean = s.map((v) => v / cnt);
  let v = 0;
  for (let c = 0; c < 3; c++) v += Math.max(0, s2[c] / cnt - mean[c] * mean[c]);
  return { mean, spread: Math.sqrt(v), r0 };
}

/** 從外框中心往外長：顏色離中心的平均不遠、相鄰像素變化不大；最遠到 (2.2＋wide) × R */
function byGrowth(G: Grid, wide: 0 | 1): Uint8Array | null {
  const { w, h, n, rgba, cx, cy, R } = G;
  const seed = centreColour(G);
  if (!seed) return null;
  const tol = 30 + 30 * wide + 2 * seed.spread;
  const step = tol * 0.45;
  const limit = sq(R * (2.2 + wide));
  const bin = new Uint8Array(n);
  const stack = new Int32Array(n);
  let sp = 0;
  const { r0 } = seed;
  for (let y = Math.max(0, Math.floor(cy - r0)); y <= Math.min(h - 1, Math.ceil(cy + r0)); y++)
    for (let x = Math.max(0, Math.floor(cx - r0)); x <= Math.min(w - 1, Math.ceil(cx + r0)); x++)
      if (sq(x - cx) + sq(y - cy) <= r0 * r0) {
        bin[y * w + x] = 1;
        stack[sp++] = y * w + x;
      }
  const rgbDist = (a: number, b: number) =>
    Math.hypot(
      rgba[a * 4] - rgba[b * 4],
      rgba[a * 4 + 1] - rgba[b * 4 + 1],
      rgba[a * 4 + 2] - rgba[b * 4 + 2],
    );
  const offMean = (j: number) =>
    Math.hypot(
      rgba[j * 4] - seed.mean[0],
      rgba[j * 4 + 1] - seed.mean[1],
      rgba[j * 4 + 2] - seed.mean[2],
    );
  while (sp) {
    const i = stack[--sp];
    const x = i % w;
    const takeBest = (j: number) => {
      if (bin[j]) return;
      const jx = j % w;
      const jy = (j / w) | 0;
      if (sq(jx - cx) + sq(jy - cy) > limit) return;
      if (offMean(j) > tol || rgbDist(i, j) > step) return;
      bin[j] = 1;
      stack[sp++] = j;
    };
    if (x > 0) takeBest(i - 1);
    if (x < w - 1) takeBest(i + 1);
    if (i >= w) takeBest(i - w);
    if (i < n - w) takeBest(i + w);
  }
  return keepAndSoften(bin, G);
}

/* ---------- 方法：亮與暗、和四邊不同（Otsu） ---------- */

/** 直方圖的最佳分界（Otsu）與分得多乾淨（eta 0～1） */
export function otsuSplit(hist: Float64Array, total: number): { t: number; eta: number } {
  let all = 0;
  for (let v = 0; v < 256; v++) all += v * hist[v];
  let wb = 0;
  let sb = 0;
  let best = -1;
  let bt = 128;
  for (let v = 0; v < 256; v++) {
    wb += hist[v];
    if (!wb) continue;
    const wf = total - wb;
    if (!wf) break;
    sb += v * hist[v];
    const between = wb * wf * sq(sb / wb - (all - sb) / wf);
    if (between > best) {
      best = between;
      bt = v;
    }
  }
  const mean = all / total;
  let variance = 0;
  for (let v = 0; v < 256; v++) variance += hist[v] * sq(v - mean);
  return { t: bt, eta: variance ? best / (total * variance) : 0 };
}

/** 亮度或彩度分成兩群（外框 2.4 R 以內），外框中心在的那一群是主體；分不乾淨（eta < 0.25）時 null */
function byLightness(G: Grid): Uint8Array | null {
  const { w, h, n, rgba, cx, cy, R } = G;
  const seed = centreColour(G);
  if (!seed) return null;
  const roi = sq(R * 2.4);
  let best: { v: Uint8Array; t: number; eta: number; high: boolean } | null = null;
  for (const kind of ['light', 'chroma'] as const) {
    const v = new Uint8Array(n);
    const hist = new Float64Array(256);
    let total = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const r = rgba[i * 4];
        const g = rgba[i * 4 + 1];
        const b = rgba[i * 4 + 2];
        v[i] =
          kind === 'light'
            ? Math.round(0.299 * r + 0.587 * g + 0.114 * b)
            : Math.max(r, g, b) - Math.min(r, g, b);
        if (sq(x - cx) + sq(y - cy) <= roi) {
          hist[v[i]]++;
          total++;
        }
      }
    if (total < 50) continue;
    const o = otsuSplit(hist, total);
    const m = seed.mean;
    const mine =
      kind === 'light'
        ? 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]
        : Math.max(...m) - Math.min(...m);
    if (!best || o.eta > best.eta) best = { v, t: o.t, eta: o.eta, high: mine > o.t };
  }
  if (!best || best.eta < 0.25) return null;
  const bin = new Uint8Array(n);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (sq(x - cx) + sq(y - cy) <= roi && best.v[i] > best.t === best.high) bin[i] = 1;
    }
  return keepAndSoften(bin, G);
}

/** 每個像素離四邊的顏色（4 群）多遠：遠的是主體（Otsu 分界；分不乾淨〔eta < 0.2〕時 null） */
function byBorderContrast(G: Grid): Uint8Array | null {
  const { w, h, n, rgba, cx, cy, R } = G;
  const K = 4;
  const edge: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (x < 3 || y < 3 || x >= w - 3 || y >= h - 3) edge.push((y * w + x) * 4);
  if (edge.length < K) return null;
  const cen = new Float32Array(K * 3);
  for (let c = 0; c < K; c++) {
    const p = edge[Math.floor(((c + 0.5) * edge.length) / K)];
    for (let j = 0; j < 3; j++) cen[c * 3 + j] = rgba[p + j];
  }
  for (let round = 0; round < 6; round++) {
    const acc = new Float32Array(K * 3);
    const num = new Float32Array(K);
    for (const p of edge) {
      let bc = 0;
      let bd = Number.POSITIVE_INFINITY;
      for (let c = 0; c < K; c++) {
        const e =
          sq(rgba[p] - cen[c * 3]) +
          sq(rgba[p + 1] - cen[c * 3 + 1]) +
          sq(rgba[p + 2] - cen[c * 3 + 2]);
        if (e < bd) {
          bd = e;
          bc = c;
        }
      }
      for (let j = 0; j < 3; j++) acc[bc * 3 + j] += rgba[p + j];
      num[bc]++;
    }
    for (let c = 0; c < K; c++)
      if (num[c]) for (let j = 0; j < 3; j++) cen[c * 3 + j] = acc[c * 3 + j] / num[c];
  }
  const away = new Uint8Array(n);
  const hist = new Float64Array(256);
  const roi = sq(R * 2.4);
  let total = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      let m = Number.POSITIVE_INFINITY;
      for (let c = 0; c < K; c++)
        m = Math.min(
          m,
          Math.hypot(
            rgba[p] - cen[c * 3],
            rgba[p + 1] - cen[c * 3 + 1],
            rgba[p + 2] - cen[c * 3 + 2],
          ),
        );
      away[i] = Math.min(255, Math.round(m * 0.58));
      if (sq(x - cx) + sq(y - cy) <= roi) {
        hist[away[i]]++;
        total++;
      }
    }
  if (total < 50) return null;
  const o = otsuSplit(hist, total);
  if (o.eta < 0.2) return null;
  const bin = new Uint8Array(n);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (sq(x - cx) + sq(y - cy) <= roi && away[i] > o.t) bin[i] = 1;
    }
  return keepAndSoften(bin, G);
}

/* ---------- 只有頭與頭髮 ---------- */

/** 全身的遮罩只留外框中心往下 cut × R 以上（下面 0.06 R 慢慢淡掉）：身體藏到外框後面 */
export function headOnly(data: Uint8Array, G: Grid, cut = 0.3): Uint8Array {
  const { W, H, k, cy, R } = G;
  const lim = Math.max(1, Math.round((cy + R * cut) / k));
  const out = new Uint8Array(data.length);
  out.set(data.subarray(0, Math.min(H, lim) * W));
  const fade = Math.max(2, Math.round((R * 0.06) / k));
  for (let y = Math.max(0, lim - fade); y < Math.min(H, lim); y++) {
    const a = (lim - y) / fade;
    for (let x = 0; x < W; x++) out[y * W + x] = Math.round(out[y * W + x] * a);
  }
  return out;
}

/* ---------- 評分 ---------- */

/** 遮罩在小圖上的 0／1（每格取左上角對應的遮罩 px，≥ 128） */
export function gridBits(data: Uint8Array, G: Grid): Uint8Array {
  const { W, H, w, h, k } = G;
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = Math.min(H - 1, Math.floor(y / k)) * W;
    for (let x = 0; x < w; x++)
      out[y * w + x] = data[row + Math.min(W - 1, Math.floor(x / k))] >= 128 ? 1 : 0;
  }
  return out;
}

export interface Features {
  /** 輪廓上的平均梯度（0～1） */
  edge: number;
  /** 外框中心（開口半徑的一半以內）蓋住的比例 */
  centre: number;
  /** 圖邊 2 px 被選到的比例 */
  border: number;
  /** 外框帶（開口～外緣）被選到的比例 */
  band: number;
  /** 佔整張的比例 */
  area: number;
  /** 外框外面的量 ÷ 外框帶的格數 */
  out: number;
}

export function measure(bits: Uint8Array, G: Grid): Features {
  const { w, h, n, cx, cy, R, ri } = G;
  const gr = gridGradient(G);
  let area = 0;
  let cen = 0;
  let cenN = 0;
  let bor = 0;
  let borN = 0;
  let band = 0;
  let bandN = 0;
  let edgeSum = 0;
  let edgeN = 0;
  let outside = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = bits[i];
      const r = Math.hypot(x - cx, y - cy);
      area += v;
      if (r < ri * 0.5) {
        cenN++;
        cen += v;
      }
      if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) {
        borN++;
        bor += v;
      }
      if (r > ri && r <= R) {
        bandN++;
        band += v;
      }
      if (r > R) outside += v;
      if (
        v &&
        x > 0 &&
        y > 0 &&
        x < w - 1 &&
        y < h - 1 &&
        (!bits[i - 1] || !bits[i + 1] || !bits[i - w] || !bits[i + w])
      ) {
        edgeSum += gr[i];
        edgeN++;
      }
    }
  return {
    edge: edgeN ? edgeSum / edgeN / 255 : 0,
    centre: cenN ? cen / cenN : 0,
    border: borN ? bor / borN : 0,
    band: bandN ? band / bandN : 0,
    area: area / n,
    out: outside / Math.max(1, bandN),
  };
}

/** 看起來合不合理（越大越好；只是粗略的參考） */
export function plausibility(f: Features, whole: boolean): number {
  let s = f.edge * 3;
  if (f.centre < 0.85) s -= (0.85 - f.centre) * 4;
  s -= f.border * 6;
  if (f.area > 0.6) s -= (f.area - 0.6) * 4;
  if (whole) s -= 0.4 * Math.max(0, f.out - 5);
  else {
    s -= 1.2 * Math.max(0, f.out - 0.05);
    if (f.band > 0.4) s -= (f.band - 0.4) * 3;
    if (f.band < 0.02) s -= (0.02 - f.band) * 25;
  }
  return s;
}

/* ---------- 選項 ---------- */

/** 方法（名稱在 strings.ts） */
export type SuggestMethod =
  | 'outline'
  | 'outlineNear'
  | 'outlineNearColour'
  | 'outlineColour'
  | 'colour'
  | 'connected'
  | 'plain'
  | 'grow'
  | 'growWide'
  | 'light'
  | 'unlike'
  | 'alpha'
  | 'round'
  | 'wideRound'
  | 'tallOval'
  | 'largeRound';

/** 變化（名稱在 strings.ts） */
export type SuggestVariant =
  | 'tighter'
  | 'tighter2'
  | 'looser'
  | 'looser2'
  | 'smoother'
  | 'hair'
  | 'shoulders';

export type SuggestKind = 'whole' | 'pop';

export interface Suggestion {
  id: string;
  method: SuggestMethod;
  variant?: SuggestVariant;
  kind: SuggestKind;
  mask: Mask;
  /**
   * 套用時怎麼處理（規格 F97）：alpha＝圖片的透明度（關掉去光暈）；matte＝軟選取（修邊開著時打開去光暈、關著時變硬）；
   * other＝修邊開著時順便修邊（變成半透明時打開去光暈）
   */
  apply: 'alpha' | 'matte' | 'other';
  /** 本站原本的「自動」的結果（一定在四個選項裡） */
  original?: boolean;
  bits: Uint8Array;
  feat: Features;
  score: number;
}

/** 重疊（交集 ÷ 聯集）到這個以上算同一個 */
export const SAME_OVERLAP = 0.9;

export function overlap(a: Pick<Suggestion, 'bits'>, b: Pick<Suggestion, 'bits'>): number {
  const A = a.bits;
  const B = b.bits;
  let inter = 0;
  let union = 0;
  for (let i = 0; i < A.length; i++)
    if (A[i] | B[i]) {
      union++;
      if (A[i] & B[i]) inter++;
    }
  return union ? inter / union : 1;
}

function makeSuggestion(
  G: Grid,
  s: Omit<Suggestion, 'bits' | 'feat' | 'score' | 'mask'> & { data: Uint8Array },
): Suggestion {
  const { data, ...rest } = s;
  const bits = gridBits(data, G);
  const feat = measure(bits, G);
  return {
    ...rest,
    mask: { width: G.W, height: G.H, data: data as Uint8Array<ArrayBuffer> },
    bits,
    feat,
    score: plausibility(feat, s.kind === 'whole'),
  };
}

/**
 * 最多 count 個彼此不一樣的選項（好的在前）：最好的出框、最好的全身，之後挑「分數＋1.2 ×（1 − 和已選的最大重疊）」最高的。
 * 分數比最好的低很多（< max(−1.2, 最好 − 2.5)）的先不考慮（不夠時 fillUp 另外做）。
 */
export function pickDistinct(all: readonly Suggestion[], count = 4): Suggestion[] {
  const cands = [...all].sort((a, b) => b.score - a.score);
  if (!cands.length) return [];
  const good = cands.filter((c) => c.score >= Math.max(-1.2, cands[0].score - 2.5));
  const chosen: Suggestion[] = [];
  const distinct = (c: Suggestion) => chosen.every((p) => overlap(p, c) < SAME_OVERLAP);
  const add = (c: Suggestion | undefined) => {
    if (c && chosen.length < count && !chosen.includes(c) && distinct(c)) chosen.push(c);
  };
  add(good.find((c) => c.kind === 'pop' && distinct(c)) ?? good[0]);
  add(good.find((c) => c.kind === 'whole' && distinct(c)));
  while (chosen.length < count) {
    let pickNext: Suggestion | null = null;
    let bestValue = Number.NEGATIVE_INFINITY;
    for (const c of good) {
      if (chosen.includes(c) || !distinct(c)) continue;
      const value = c.score + 1.2 * (1 - Math.max(...chosen.map((p) => overlap(p, c))));
      if (value > bestValue) {
        bestValue = value;
        pickNext = c;
      }
    }
    if (!pickNext) break;
    chosen.push(pickNext);
  }
  return chosen;
}

/** 小圖上的擴大（grow）或縮小 steps 次；單數次也看斜角，形狀才圓 */
export function morphBits(
  bits: Uint8Array,
  w: number,
  h: number,
  steps: number,
  grow: boolean,
): Uint8Array {
  let cur = bits;
  for (let s = 0; s < steps; s++) {
    const next = new Uint8Array(w * h);
    const diagonal = (s & 1) === 1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        let v = grow ? cur[i] : 1;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if ((!dx && !dy) || (!diagonal && dx && dy)) continue;
            const nx = x + dx;
            const ny = y + dy;
            const nb = nx < 0 || ny < 0 || nx >= w || ny >= h ? (grow ? 0 : 1) : cur[ny * w + nx];
            if (grow) {
              if (nb) v = 1;
            } else if (!nb) v = 0;
          }
        next[i] = grow ? v : cur[i] && v ? 1 : 0;
      }
    cur = next;
  }
  return cur;
}

const fromBits = (bits: Uint8Array, G: Grid) => upscale(softEdge(bits, G.w, G.h), G);

/** 以外框為準的橢圓（rx、ry、往下 dy，都是 R 的倍數），邊緣 1 px 反鋸齒 */
function ellipseMask(G: Grid, rx: number, ry: number, dy: number): Uint8Array {
  const { W, H, k, cx, cy, R } = G;
  const ex = cx / k;
  const ey = (cy + dy * R) / k;
  const a = (rx * R) / k;
  const b = (ry * R) / k;
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5 - ex) / a;
      const v = (y + 0.5 - ey) / b;
      const rho = Math.hypot(u, v);
      /* 離橢圓邊的距離（px）的一階近似 */
      const gradLen = rho > 1e-9 ? Math.hypot(u / a, v / b) / rho : 1 / Math.min(a, b);
      const d = (rho - 1) / gradLen;
      const cover = Math.min(1, Math.max(0, 0.5 - d));
      out[y * W + x] = Math.round(cover * 255);
    }
  return out;
}

const SHAPES: readonly { method: SuggestMethod; rx: number; ry: number; dy: number }[] = [
  { method: 'round', rx: 1.05, ry: 1.05, dy: 0 },
  { method: 'wideRound', rx: 1.5, ry: 1.5, dy: 0 },
  { method: 'tallOval', rx: 0.85, ry: 1.25, dy: -0.15 },
  { method: 'largeRound', rx: 2, ry: 2, dy: 0 },
];

export type Pause = () => Promise<void>;

/**
 * 不夠 count 個時：最好的兩個各做變化（緊一點、鬆一點〔各兩級〕、平滑一點；全身的再做只有頭髮與帽子、到肩膀），
 * 挑分數高、和已選的不一樣的；最後用圓形補。
 */
export async function fillUp(
  chosen: readonly Suggestion[],
  G: Grid,
  count = 4,
  pause: Pause = async () => undefined,
  shapeApply: Suggestion['apply'] = 'other',
): Promise<Suggestion[]> {
  const out = [...chosen];
  const fits = (c: Suggestion) =>
    out.every((p) => overlap(p, c) < SAME_OVERLAP) && c.feat.area > 0.003 && c.feat.area < 0.95;
  const takeBest = (cands: Suggestion[]) => {
    while (out.length < count) {
      const ok = cands.filter((c) => !out.includes(c) && fits(c)).sort((a, b) => b.score - a.score);
      if (!ok.length) break;
      out.push(ok[0]);
    }
  };
  const step = Math.max(2, Math.round(G.R * 0.07));
  for (const base of chosen.slice(0, 2)) {
    for (const level of [1, 2] as const) {
      if (out.length >= count) break;
      const cands: Suggestion[] = [];
      const vary = (grow: boolean): Suggestion => {
        const v: SuggestVariant = grow
          ? level === 1
            ? 'looser'
            : 'looser2'
          : level === 1
            ? 'tighter'
            : 'tighter2';
        return makeSuggestion(G, {
          id: `${base.id}~${v}`,
          method: base.method,
          variant: v,
          kind: base.kind,
          apply: base.apply === 'alpha' ? 'alpha' : 'other',
          data: fromBits(morphBits(base.bits, G.w, G.h, step * level, grow), G),
        });
      };
      await pause();
      cands.push(vary(false));
      await pause();
      cands.push(vary(true));
      if (level === 1) {
        const s2 = Math.max(2, Math.round(G.R * 0.06));
        const m = (b: Uint8Array, grow: boolean) => morphBits(b, G.w, G.h, s2, grow);
        await pause();
        cands.push(
          makeSuggestion(G, {
            id: `${base.id}~smoother`,
            method: base.method,
            variant: 'smoother',
            kind: base.kind,
            apply: base.apply === 'alpha' ? 'alpha' : 'other',
            data: fromBits(m(m(m(m(base.bits, true), false), false), true), G),
          }),
        );
        if (base.kind === 'whole')
          for (const [cut, v] of [
            [-0.3, 'hair'],
            [0.9, 'shoulders'],
          ] as const) {
            await pause();
            cands.push(
              makeSuggestion(G, {
                id: `${base.id}~${v}`,
                method: base.method,
                variant: v,
                kind: 'pop',
                apply: base.apply,
                data: headOnly(base.mask.data, G, cut),
              }),
            );
          }
      }
      takeBest(cands);
    }
  }
  takeBest(
    SHAPES.map((s) =>
      makeSuggestion(G, {
        id: `shape-${s.method}`,
        method: s.method,
        kind: 'pop',
        apply: shapeApply,
        data: ellipseMask(G, s.rx, s.ry, s.dy),
      }),
    ),
  );
  return out;
}

/* ---------- 貼齊邊緣 ---------- */

/**
 * 自動的輪廓沿真的邊緣重走：最大的三塊（各 ≥ max(300, 選取 × 2%) px）的外圈每 step 個像素放一個錨點
 * （附近 d 以內有明顯更強的邊〔梯度 ≥ 1.5 × 原本＋8〕時移過去），兩個錨點之間只在走廊（原本的外圈 ± d）裡找最省力的路，
 * 新的路明顯沿著更強的邊（平均花費 < 原本的 0.8 倍）才換掉那一段。走廊裡重新填（≥ 128），再做 3 × 3 的軟邊；走廊外面不動。
 */
export async function snapEdges(
  data: Uint8Array,
  img: Rgba,
  pause: Pause = async () => undefined,
): Promise<Uint8Array> {
  const W = img.width;
  const H = img.height;
  const n = W * H;
  const bin = new Uint8Array(n);
  let selected = 0;
  for (let i = 0; i < n; i++)
    if (data[i] >= 128) {
      bin[i] = 1;
      selected++;
    }
  if (selected < 200 || selected > n * 0.97) return data;
  const map = buildEdgeMap(img);
  const { lab, sizes } = labelBlobs(bin, W, H);
  const firstPx = new Int32Array(sizes.length).fill(-1);
  for (let i = 0; i < n; i++) {
    const l = lab[i];
    if (l && firstPx[l] < 0) firstPx[l] = i;
  }
  const blobs: number[] = [];
  for (let l = 1; l < sizes.length; l++)
    if (sizes[l] >= Math.max(300, selected * 0.02)) blobs.push(l);
  blobs.sort((p, q) => sizes[q] - sizes[p]);
  const d = Math.min(8, Math.max(3, Math.round(Math.max(W, H) / 220)));
  const step = Math.max(8, Math.round(Math.max(W, H) / 80));
  const rings = new Uint8Array(n);
  const outlines: { anchors: Pt[]; pieces: Pt[][] }[] = [];
  for (const l of blobs.slice(0, 3)) {
    const f = firstPx[l];
    const path = traceOutline(bin, W, H, f % W, (f / W) | 0);
    if (path.length < 24) continue;
    for (const p of path) rings[p.y * W + p.x] = 1;
    const anchors: Pt[] = [];
    const pieces: Pt[][] = [];
    for (let i = 0; i < path.length; i += step) {
      const o = path[i];
      const q = snapToEdge(map, o, d);
      const stronger = map.grad[q.y * W + q.x] >= 1.5 * map.grad[o.y * W + o.x] + 8;
      anchors.push(stronger ? q : o);
      pieces.push(path.slice(i, i + step + 1));
    }
    if (path.length % step !== 1)
      pieces[pieces.length - 1] = path.slice((pieces.length - 1) * step).concat([path[0]]);
    outlines.push({ anchors, pieces });
  }
  if (!outlines.length) return data;
  /* 走廊：外圈往外 d（先橫後直的方形擴張） */
  const tmp = new Uint8Array(n);
  const corridor = new Uint8Array(n);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!rings[y * W + x]) continue;
      for (let q = Math.max(0, x - d); q <= Math.min(W - 1, x + d); q++) tmp[y * W + q] = 1;
    }
  for (let x = 0; x < W; x++)
    for (let y = 0; y < H; y++) {
      if (!tmp[y * W + x]) continue;
      for (let q = Math.max(0, y - d); q <= Math.min(H - 1, y + d); q++) corridor[q * W + x] = 1;
    }
  const filled = new Uint8Array(n);
  let budget = performance.now();
  for (const { anchors, pieces } of outlines) {
    const poly: Pt[] = [];
    for (let i = 0; i < anchors.length; i++) {
      if (performance.now() - budget > 16) {
        await pause();
        budget = performance.now();
      }
      const a = anchors[i];
      const b = anchors[(i + 1) % anchors.length];
      const route = corridorRoute(map, corridor, a, b, d + 2);
      const old = (pieces[i] ?? []).map((p) => ({ x: p.x + 0.5, y: p.y + 0.5 }));
      const seg =
        route && (!old.length || routeCost(map, route) < routeCost(map, old) * 0.8)
          ? route
          : old.length > 1
            ? old
            : [
                { x: a.x + 0.5, y: a.y + 0.5 },
                { x: b.x + 0.5, y: b.y + 0.5 },
              ];
      for (let j = i === 0 ? 0 : 1; j < seg.length; j++) poly.push(seg[j]);
    }
    fillInto(filled, W, H, poly);
  }
  const hard = new Uint8Array(data);
  for (let i = 0; i < n; i++) if (corridor[i]) hard[i] = filled[i] ? 255 : 0;
  const out = new Uint8Array(hard);
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!corridor[i]) continue;
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += hard[i + dy * W + dx];
      out[i] = Math.round(s / 9);
    }
  return out;
}

/** 多邊形（像素中心在裡面的，非零環繞）填成 1，和原本的取聯集 */
function fillInto(out: Uint8Array, W: number, H: number, pts: readonly Pt[]): void {
  if (pts.length < 3) return;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const p of pts) {
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const xs: { x: number; dir: number }[] = [];
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const cy = y + 0.5;
    xs.length = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      if ((p.y <= cy && q.y > cy) || (q.y <= cy && p.y > cy))
        xs.push({ x: p.x + ((cy - p.y) * (q.x - p.x)) / (q.y - p.y), dir: q.y > p.y ? 1 : -1 });
    }
    if (xs.length < 2) continue;
    xs.sort((a, b) => a.x - b.x);
    let wind = 0;
    for (let k = 0; k < xs.length - 1; k++) {
      wind += xs[k].dir;
      if (!wind) continue;
      const xa = Math.max(0, Math.ceil(xs[k].x - 0.5));
      const xb = Math.min(W, Math.ceil(xs[k + 1].x - 0.5));
      for (let x = xa; x < xb; x++) out[y * W + x] = 1;
    }
  }
}

/* ---------- 全部 ---------- */

interface MethodDef {
  method: SuggestMethod;
  /** 全身（另外做只有頭與頭髮）或只有出框 */
  kind: SuggestKind;
  run: (G: Grid) => Uint8Array | null;
}

const METHODS: readonly MethodDef[] = [
  { method: 'outline', kind: 'whole', run: (G) => byOutline(G) },
  { method: 'outlineNear', kind: 'pop', run: (G) => byOutline(G, { near: 1.7 }) },
  {
    method: 'outlineNearColour',
    kind: 'pop',
    run: (G) => byOutline(G, { near: 1.7, colour: true }),
  },
  { method: 'outlineColour', kind: 'whole', run: (G) => byOutline(G, { colour: true }) },
  { method: 'colour', kind: 'whole', run: byColour },
  { method: 'grow', kind: 'whole', run: (G) => byGrowth(G, 0) },
  { method: 'growWide', kind: 'whole', run: (G) => byGrowth(G, 1) },
  { method: 'light', kind: 'whole', run: byLightness },
  { method: 'unlike', kind: 'whole', run: byBorderContrast },
];

export interface SuggestOptions {
  /** 自動的靈敏度、內縮／外擴、自動時順便修邊（同 F80、F81） */
  sens: number;
  shrink: number;
  fix: boolean;
}

export interface SuggestResult {
  options: Suggestion[];
  grid: Grid;
}

/**
 * 圖片（遮罩大小的 RGBA）與外框的位置 → 最多 4 個選項（太小的圖可能更少）；cancelled() 是 true 時中途放棄（null）。
 * pause：每個方法之間、貼齊邊緣的時候讓出執行緒（瀏覽器才畫得出進度、按得到取消）。
 */
export async function suggestMasks(
  img: Rgba,
  spot: RingSpot,
  opts: SuggestOptions,
  {
    pause = async () => undefined,
    cancelled = () => false,
    count = 4,
  }: { pause?: Pause; cancelled?: () => boolean; count?: number } = {},
): Promise<SuggestResult | null> {
  const G = makeGrid(img, spot);
  const cands: Suggestion[] = [];
  /* 透明背景的圖：邊緣本來就是圖片的透明度，套用時都不修邊、關掉去光暈（同 D23） */
  const seeThrough = hasTransparency(img);
  const plainApply: Suggestion['apply'] = seeThrough ? 'alpha' : 'other';
  const add = (
    method: SuggestMethod,
    kind: SuggestKind,
    data: Uint8Array,
    apply: Suggestion['apply'],
    original = false,
  ) => {
    const s = makeSuggestion(G, {
      id: method,
      method,
      kind,
      apply,
      data,
      ...(original ? { original } : {}),
    });
    cands.push(s);
    if (kind === 'whole')
      cands.push(
        makeSuggestion(G, {
          id: `${method}-head`,
          method,
          kind: 'pop',
          apply,
          data: headOnly(data, G),
        }),
      );
    return s;
  };
  /* 本站原本的「自動」（autoMask）：透明度、軟選取、相連的背景；它的結果一定是選項之一 */
  let original: Suggestion | null = null;
  if (seeThrough) original = add('alpha', 'whole', maskFromAlpha(img).data, 'alpha', true);
  else {
    const soft = softAuto(img, { sens: opts.sens, shrink: opts.shrink });
    if (soft) original = add('plain', 'whole', soft.mask.data, 'matte', true);
  }
  await pause();
  if (cancelled()) return null;
  const connected = autoSubject(img);
  if (connected) {
    /* 原本的結果照原樣（不貼齊）；不是原本的結果時和其他方法一樣先貼齊 */
    const isOriginal = !original;
    const data = isOriginal ? connected.data : await snapEdges(connected.data, img, pause);
    const s = add('connected', 'whole', data, plainApply, isOriginal);
    if (isOriginal) original = s;
  }
  for (const m of METHODS) {
    await pause();
    if (cancelled()) return null;
    let data: Uint8Array | null = null;
    try {
      data = m.run(G);
    } catch {
      data = null;
    }
    if (!data) continue;
    data = await snapEdges(data, img, pause);
    if (cancelled()) return null;
    add(m.method, m.kind, data, plainApply);
  }
  let options = pickDistinct(cands, count);
  if (options.length < count) options = await fillUp(options, G, count, pause, plainApply);
  if (cancelled()) return null;
  /* 原本的結果一定在裡面：取代和它幾乎一樣的那個，沒有時取代最後一個（還不滿時加在後面） */
  if (original && !options.includes(original)) {
    const same = options.findIndex((o) => overlap(o, original as Suggestion) >= SAME_OVERLAP);
    if (same >= 0) options[same] = original;
    else if (options.length < count) options.push(original);
    else options[options.length - 1] = original;
  }
  return { options, grid: G };
}

/** 外框在遮罩 px 的位置（外框裝滿畫布時；擺放的中心、縮放）：圖片 px → 遮罩 px */
export function ringSpotFor(
  image: { width: number; height: number },
  maskSize: { width: number; height: number },
  view: { x: number; y: number; zoom: number; rotate: number; flip: boolean },
  bandFraction: number,
): RingSpot {
  /* 外框裝滿 N × N 的畫布：R＝N ÷ 2；圖片的 px 在棋子上是 2R ÷ 短邊 × 縮放 */
  const scale = (2 / Math.max(1, Math.min(image.width, image.height))) * view.zoom;
  const a = (view.rotate * Math.PI) / 180;
  const co = Math.cos(a);
  const si = Math.sin(a);
  const f = view.flip ? -1 : 1;
  /* 外框中心（R 為單位的 (0,0)）對回圖片：反轉位移、旋轉、縮放、鏡像 */
  const dx = -view.x;
  const dy = -view.y;
  const u = (dx * co + dy * si) / (scale * f) + image.width / 2;
  const v = (-dx * si + dy * co) / scale + image.height / 2;
  const sx = maskSize.width / image.width;
  const sy = maskSize.height / image.height;
  const R = (1 / scale) * sx;
  return { cx: u * sx, cy: v * sy, R, ri: R * (1 - bandFraction) };
}

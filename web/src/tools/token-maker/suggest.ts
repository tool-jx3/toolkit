/**
 * 「自動」的四個選項（規格 F97）：好幾種方法各做一個出框的遮罩，選出彼此真的不一樣、看起來合理的四個，點了才套用。
 * 演算法與數值參考 token-workshop b922955（MIT；自動的選項與貼齊邊緣），程式是本站的寫法：
 *
 * - 分析圖（Grid）：遮罩大小的 RGBA 區塊平均縮到長邊 ≤ 360（同 autoSubject），外框的位置換成分析圖的座標
 *   （中心、外半徑 R、開口 ri；外框裝滿畫布時）。外框對準角色，所以外框中心一帶當成「主體」。
 *   每一格到外框中心的距離、離圖邊幾格只算一次（geometry），各個方法共用。
 * - 方法（全身＝whole；有的只做出框＝pop），都在分析圖上算：
 *   - 輪廓：分水嶺，外框中心（半徑 max(2, 0.3 ri)）與圖邊 2 格各自依梯度由低到高往外長，在最明顯的輪廓相遇；
 *     「外框附近」另外把 1.7 R 以外當背景，「與顏色」另外把顏色分數 < 0.15、在外框外面的當背景；
 *   - 顏色比對：20 群的 k-means，外框中心（0.85 ri）的顏色投主體、圖邊 3 格投背景，再依離外框中心的距離加權、5 × 5 平均；
 *   - 從中心長出：顏色離中心的平均不遠（30＋30 × 寬＋2 × 中心的離散）、相鄰的變化不大（容許的 0.45 倍），最遠 (2.2＋寬) R；
 *   - 亮與暗：亮度或彩度（2.4 R 以內）用 Otsu 分兩群，外框中心在的那一群；分不乾淨（eta < 0.25）時不算；
 *   - 和四邊不同：圖邊 3 格分 4 群，每一格離最近的那群多遠（× 0.58），Otsu 分界（eta < 0.2 時不算）；
 *   - 本站原本的做法：相連的背景（autoSubject）、單純的背景（軟選取 softAuto）、透明背景的圖用圖片的透明度（D23）。
 *   每個結果只留碰到外框中心的塊（都沒碰到時留最大的）、填沒接到圖邊的洞、太小（< 0.4%）或幾乎整張（> 95%）時不算，
 *   1 px 的軟邊後放大回遮罩大小。全身的每個再做「只有頭與頭髮」（外框中心往下 0.3 R 以下淡掉）。
 * - 貼齊邊緣（snapEdges）：不是軟選取、透明度、原本那個結果的，輪廓切成一小段一小段，各自在走廊（原本的輪廓 ± d）裡
 *   沿真的邊緣重走（livewire.ts），明顯沿著更強的邊時才換掉那一段。
 * - 評分（plausibility）：輪廓上的梯度 × 3，扣掉沒蓋住外框中心、碰到圖邊、太大；出框還要只佔外框帶的一小部分。
 * - 挑選（pickDistinct）：最好的出框、最好的全身，之後挑「分數＋1.2 ×（1 − 和已選的最大重疊）」最高的；
 *   兩個重疊 90% 以上算同一個。不夠四個時用最好的兩個做變化（fillUp），最後用圓形補。
 * - 本站原本的「自動」的結果一定是四個之一（取代和它重疊 90% 以上的，或最後一個；D57）；它什麼都沒選到時不算選項
 *   （noOriginal；整張透明的圖沒有選項，和改版前一樣通知找不到主體）。
 *
 * 不碰 DOM。很久的計算寫成產生器（steps.ts），自動的選項每算約 12 ms 讓出一次主執行緒（D59）；單元測試一口氣做完。
 */
import { softAutoSteps } from './edges';
import {
  corridorRoute,
  type EdgeMap,
  edgeMapSteps,
  gradientRow,
  type Pt,
  routeCost,
  snapToEdge,
  traceOutline,
} from './livewire';
import {
  autoSubjectSteps,
  hasTransparency,
  type Mask,
  maskFromAlpha,
  maskIsEmpty,
  type Rgba,
} from './mask';
import { inBands, runSteps, Slicer, SliceStopped, type Steps, untilDone } from './steps';

/* ---------- 外框的位置與分析圖 ---------- */

/** 外框在遮罩 px 的位置：中心、外半徑、開口（外框寬的內緣） */
export interface RingSpot {
  cx: number;
  cy: number;
  R: number;
  ri: number;
}

/** 分析圖的長邊上限（px） */
const ANALYSIS_SIDE = 360;

/** 分析圖與外框在分析圖上的位置（快取跟著它走） */
export interface Grid {
  /** 遮罩（原本）的大小 */
  W: number;
  H: number;
  /** 分析圖的大小 */
  w: number;
  h: number;
  n: number;
  /** 分析圖 ÷ 遮罩 */
  k: number;
  rgba: Uint8ClampedArray;
  cx: number;
  cy: number;
  R: number;
  ri: number;
  cache: { score?: Float32Array | null; grad?: Uint8Array; geo?: Geometry };
}

/** 每一格的位置資訊（很多方法共用） */
interface Geometry {
  /** 到外框中心的距離平方 */
  d2: Float64Array;
  /** 到外框中心的距離 */
  dist: Float64Array;
  /** 離最近的圖邊幾格（最外一圈是 0） */
  depth: Int32Array;
}

/** 長邊 ≤ 360 的分析圖（區塊平均，四捨五入成整數） */
export function makeGrid(img: Rgba, spot: RingSpot): Grid {
  return runSteps(gridSteps(img, spot));
}

function* gridSteps(img: Rgba, spot: RingSpot): Steps<Grid> {
  const W = img.width;
  const H = img.height;
  const k = Math.min(1, ANALYSIS_SIDE / Math.max(W, H));
  const w = Math.max(8, Math.round(W * k));
  const h = Math.max(8, Math.round(H * k));
  const totals = new Float32Array(w * h * 4);
  const hits = new Float32Array(w * h);
  const column = new Int32Array(W);
  for (let x = 0; x < W; x++) column[x] = Math.min(w - 1, Math.floor((x * w) / W));
  const px = img.data;
  yield* inBands(H, 48, (from, to) => {
    for (let y = from; y < to; y++) {
      const rowBase = Math.min(h - 1, Math.floor((y * h) / H)) * w;
      for (let x = 0, p = y * W * 4; x < W; x++, p += 4) {
        const cell = rowBase + column[x];
        totals[cell * 4] += px[p];
        totals[cell * 4 + 1] += px[p + 1];
        totals[cell * 4 + 2] += px[p + 2];
        totals[cell * 4 + 3] += px[p + 3];
        hits[cell]++;
      }
    }
  });
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let q = 0; q < rgba.length; q++) rgba[q] = Math.round(totals[q] / (hits[q >> 2] || 1));
  return {
    W,
    H,
    w,
    h,
    n: w * h,
    k,
    rgba,
    cx: (spot.cx * w) / W,
    cy: (spot.cy * h) / H,
    R: spot.R * k,
    ri: spot.ri * k,
    cache: {},
  };
}

function geometry(G: Grid): Geometry {
  if (G.cache.geo) return G.cache.geo;
  const { w, h, n, cx, cy } = G;
  const geo: Geometry = {
    d2: new Float64Array(n),
    dist: new Float64Array(n),
    depth: new Int32Array(n),
  };
  for (let y = 0, i = 0; y < h; y++) {
    const ey = y - cy;
    for (let x = 0; x < w; x++, i++) {
      const ex = x - cx;
      geo.d2[i] = ex * ex + ey * ey;
      geo.dist[i] = Math.hypot(ex, ey);
      geo.depth[i] = Math.min(x, y, w - 1 - x, h - 1 - y);
    }
  }
  G.cache.geo = geo;
  return geo;
}

/** 外框中心 r 以內的格子（逐列的順序） */
function centreCells(G: Grid, r: number): number[] {
  const { d2 } = geometry(G);
  const lim = r * r;
  const cells: number[] = [];
  for (let i = 0; i < G.n; i++) if (d2[i] <= lim) cells.push(i);
  return cells;
}

/* ---------- 小圖的基本運算 ---------- */

/** 上下左右的鄰格（左、右、上、下的順序）寫進 out，回傳幾個 */
function sides4(i: number, w: number, n: number, out: Int32Array): number {
  let c = 0;
  const x = i % w;
  if (x > 0) out[c++] = i - 1;
  if (x < w - 1) out[c++] = i + 1;
  if (i >= w) out[c++] = i - w;
  if (i < n - w) out[c++] = i + w;
  return c;
}

/** 4 連通的塊：lab（0＝不在裡面）、每一號的大小與逐列掃描時的第一格（[0] 不用） */
export interface Blobs {
  lab: Int32Array;
  sizes: number[];
  firsts: number[];
}

export function labelBlobs(bin: Uint8Array, w: number, h: number): Blobs {
  return runSteps(blobSteps(bin, w, h));
}

function* blobSteps(bin: Uint8Array, w: number, h: number): Steps<Blobs> {
  const n = w * h;
  const found: Blobs = { lab: new Int32Array(n), sizes: [0], firsts: [-1] };
  const { lab, sizes, firsts } = found;
  const queue = new Int32Array(n);
  const nb = new Int32Array(4);
  /* 一段大約 2^16 格；一塊可能很大，標到一半也可以停（這一塊的佇列在外面） */
  let s = 0;
  let head = 0;
  let tail = 0;
  let id = 0;
  yield* untilDone(() => {
    let left = 1 << 16;
    while (left > 0) {
      if (head === tail) {
        if (id) {
          sizes.push(tail);
          id = 0;
        }
        while (s < n && (!bin[s] || lab[s])) s++;
        if (s >= n) return false;
        id = sizes.length;
        firsts.push(s);
        lab[s] = id;
        queue[0] = s;
        head = 0;
        tail = 1;
        s++;
      }
      for (; head < tail && left > 0; head++, left--) {
        const m = sides4(queue[head], w, n, nb);
        for (let t = 0; t < m; t++) {
          const j = nb[t];
          if (bin[j] && !lab[j]) {
            lab[j] = id;
            queue[tail++] = j;
          }
        }
      }
    }
    return true;
  });
  return found;
}

/** 從圖邊往內、只走 wall 是 0 的格子（4 連通）到得了的格子 */
function reachFromFrame(wall: Uint8Array, w: number, h: number): Uint8Array {
  const n = w * h;
  const got = new Uint8Array(n);
  const queue = new Int32Array(n);
  let tail = 0;
  for (let i = 0; i < n; i++) {
    const x = i % w;
    const onFrame = x === 0 || x === w - 1 || i < w || i >= n - w;
    if (onFrame && !wall[i]) {
      got[i] = 1;
      queue[tail++] = i;
    }
  }
  const nb = new Int32Array(4);
  for (let head = 0; head < tail; head++) {
    const m = sides4(queue[head], w, n, nb);
    for (let t = 0; t < m; t++) {
      const j = nb[t];
      if (!wall[j] && !got[j]) {
        got[j] = 1;
        queue[tail++] = j;
      }
    }
  }
  return got;
}

/**
 * 只留碰到外框中心（半徑 max(2, ri × 0.3)）的塊（都沒有時留最大的），填滿沒接到圖邊的洞；
 * 太小（< 0.4%）或幾乎整張（> 95%）時 null。
 */
export function keepCentre(bin: Uint8Array, G: Grid): Uint8Array | null {
  const { lab, sizes } = labelBlobs(bin, G.w, G.h);
  const wanted = new Set<number>();
  for (const i of centreCells(G, Math.max(2, G.ri * 0.3))) if (lab[i]) wanted.add(lab[i]);
  if (!wanted.size) {
    const biggest = sizes.reduce((best, size, id) => (size > sizes[best] ? id : best), 0);
    if (biggest) wanted.add(biggest);
  }
  const out = new Uint8Array(G.n);
  for (let i = 0; i < G.n; i++) if (wanted.has(lab[i])) out[i] = 1;
  const open = reachFromFrame(out, G.w, G.h);
  let count = 0;
  for (let i = 0; i < G.n; i++) {
    if (!open[i]) out[i] = 1;
    count += out[i];
  }
  return count < G.n * 0.004 || count > G.n * 0.95 ? null : out;
}

/** 橫、直各 (2r＋1) 格的平均（圖邊只平均圖裡面的格子） */
function boxBlur(src: ArrayLike<number>, w: number, h: number, r: number): Float32Array {
  const across = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const run = (
    from: ArrayLike<number>,
    to: Float32Array,
    len: number,
    lines: number,
    at: (line: number, k: number) => number,
  ) => {
    for (let line = 0; line < lines; line++)
      for (let k = 0; k < len; k++) {
        const lo = Math.max(0, k - r);
        const hi = Math.min(len - 1, k + r);
        let total = 0;
        for (let q = lo; q <= hi; q++) total += from[at(line, q)];
        to[at(line, k)] = total / (hi - lo + 1);
      }
  };
  run(src, across, w, h, (y, x) => y * w + x);
  run(across, out, h, w, (x, y) => y * w + x);
  return out;
}

/** 分析圖的不透明度（0～1）放大回遮罩大小（雙線性；小於 10 的歸零） */
function* enlargeSteps(alpha: Float32Array, G: Grid): Steps<Uint8Array> {
  const { W, H, w, h } = G;
  const left = new Int32Array(W);
  const right = new Int32Array(W);
  const tx = new Float64Array(W);
  for (let x = 0; x < W; x++) {
    const fx = Math.min(w - 1, Math.max(0, ((x + 0.5) * w) / W - 0.5));
    left[x] = Math.floor(fx);
    right[x] = Math.min(w - 1, left[x] + 1);
    tx[x] = fx - left[x];
  }
  const out = new Uint8Array(W * H);
  yield* inBands(H, 64, (from, to) => {
    for (let y = from; y < to; y++) {
      const fy = Math.min(h - 1, Math.max(0, ((y + 0.5) * h) / H - 0.5));
      const y0 = Math.floor(fy);
      const ty = fy - y0;
      const top = y0 * w;
      const bottom = Math.min(h - 1, y0 + 1) * w;
      for (let x = 0; x < W; x++) {
        const t = tx[x];
        const upper = alpha[top + left[x]] * (1 - t) + alpha[top + right[x]] * t;
        const lower = alpha[bottom + left[x]] * (1 - t) + alpha[bottom + right[x]] * t;
        const v = upper * (1 - ty) + lower * ty;
        const a = Math.round((v < 0 ? 0 : v > 1 ? 1 : v) * 255);
        out[y * W + x] = a < 10 ? 0 : a;
      }
    }
  });
  return out;
}

/** 方法的結果（分析圖的 0／1）→ 只留中心的塊、填洞、1 px 軟邊、放大回遮罩大小 */
function* polishSteps(bin: Uint8Array | null, G: Grid): Steps<Uint8Array | null> {
  const kept = bin && keepCentre(bin, G);
  if (!kept) return null;
  yield;
  return yield* enlargeSteps(boxBlur(kept, G.w, G.h, 1), G);
}

/** 分析圖的顏色梯度（Sobel，三個色版取最大、÷ 8、四捨五入） */
export function gridGradient(G: Grid): Uint8Array {
  if (!G.cache.grad) {
    const grad = new Uint8Array(G.n);
    const pic = { width: G.w, height: G.h, data: G.rgba };
    for (let y = 1; y < G.h - 1; y++) gradientRow(pic, grad, y, true);
    G.cache.grad = grad;
  }
  return G.cache.grad;
}

/* ---------- 顏色分群 ---------- */

/** 最接近的中心（RGB 距離平方；一樣近時取前面的） */
function closestCentre(rgba: Uint8ClampedArray, p: number, centres: Float32Array, K: number) {
  let pick = 0;
  let least = Number.POSITIVE_INFINITY;
  for (let c = 0; c < K; c++) {
    const dr = rgba[p] - centres[c * 3];
    const dg = rgba[p + 1] - centres[c * 3 + 1];
    const db = rgba[p + 2] - centres[c * 3 + 2];
    const e = dr * dr + dg * dg + db * db;
    if (e < least) {
      least = e;
      pick = c;
    }
  }
  return pick;
}

/** RGB 的 k-means：起點是 picks（格子）平均分布的 K 個，跑 6 輪；回傳 K 個中心（r, g, b） */
function* kMeansSteps(
  rgba: Uint8ClampedArray,
  picks: readonly number[],
  K: number,
): Steps<Float32Array> {
  const centres = new Float32Array(K * 3);
  for (let c = 0; c < K; c++) {
    const p = picks[Math.floor(((c + 0.5) * picks.length) / K)] * 4;
    for (let j = 0; j < 3; j++) centres[c * 3 + j] = rgba[p + j];
  }
  for (let round = 0; round < 6; round++) {
    recentre(rgba, picks, centres, K);
    yield;
  }
  return centres;
}

/** k-means 的一輪：每個點歸到最近的中心，中心移到成員的平均 */
function recentre(
  rgba: Uint8ClampedArray,
  picks: readonly number[],
  centres: Float32Array,
  K: number,
) {
  const sums = new Float32Array(K * 3);
  const members = new Float32Array(K);
  for (const i of picks) {
    const c = closestCentre(rgba, i * 4, centres, K);
    for (let j = 0; j < 3; j++) sums[c * 3 + j] += rgba[i * 4 + j];
    members[c]++;
  }
  for (let c = 0; c < K; c++)
    if (members[c]) for (let j = 0; j < 3; j++) centres[c * 3 + j] = sums[c * 3 + j] / members[c];
}

/* ---------- 方法 ---------- */

/** 每一格「像主體」的分數（0～1，0.5 以上算主體）：20 群的顏色，外框中心的顏色投主體、圖邊投背景，再依離外框的距離加權 */
export function colourScore(G: Grid): Float32Array | null {
  return runSteps(colourScoreSteps(G));
}

function* colourScoreSteps(G: Grid): Steps<Float32Array | null> {
  if (G.cache.score !== undefined) return G.cache.score;
  const { n, rgba } = G;
  const picks: number[] = [];
  for (let i = 0; i < n; i += 3) picks.push(i);
  const K = 20;
  const centres = yield* kMeansSteps(rgba, picks, K);
  const group = new Uint8Array(n);
  yield* inBands(n, 1 << 15, (from, to) => {
    for (let i = from; i < to; i++) group[i] = closestCentre(rgba, i * 4, centres, K);
  });
  const raw = colourPrior(G, group, K);
  if (!raw) {
    G.cache.score = null;
    return null;
  }
  yield;
  /* 5 × 5 平均（單一個怪像素不算數） */
  const score = boxBlur(raw, G.w, G.h, 2);
  G.cache.score = score;
  return score;
}

/** 每一群投票（外框中心＝主體、圖邊＝背景）→ 每一格的分數（還沒平均）；沒有票時 null */
function colourPrior(G: Grid, group: Uint8Array, K: number): Float32Array | null {
  const { n, R, ri } = G;
  const { d2, dist, depth } = geometry(G);
  const fgVotes = new Float32Array(K);
  const bgVotes = new Float32Array(K);
  let fgAll = 0;
  let bgAll = 0;
  const core = Math.max(2, ri * 0.85);
  for (let i = 0; i < n; i++) {
    if (d2[i] <= core * core) {
      fgVotes[group[i]]++;
      fgAll++;
    }
    if (depth[i] < 3) {
      bgVotes[group[i]]++;
      bgAll++;
    }
  }
  if (!fgAll || !bgAll) return null;
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const c = group[i];
    const f = (fgVotes[c] + 0.5) / fgAll;
    const b = (bgVotes[c] + 0.5) / bgAll;
    const p = f / (f + b);
    const r = dist[i] / R;
    const prior = r < 1.2 ? 1 : Math.max(0.25, 1.2 / r ** 1.5);
    raw[i] = 0.5 + (p - 0.5) * prior + (r < 0.6 ? 0.15 : 0);
  }
  return raw;
}

function* byColour(G: Grid): Steps<Uint8Array | null> {
  const score = yield* colourScoreSteps(G);
  if (!score) return null;
  const bin = new Uint8Array(G.n);
  for (let i = 0; i < G.n; i++) bin[i] = score[i] > 0.5 ? 1 : 0;
  return yield* polishSteps(bin, G);
}

/** 分水嶺用的佇列：256 級，同一級後進先出 */
class LevelQueue {
  private piles: number[][] = Array.from({ length: 256 }, () => []);
  level = 0;
  put(i: number, level: number): void {
    this.piles[level].push(i);
  }
  /** 最低一級的最後一個；沒有了是 −1 */
  take(): number {
    while (this.level < 256) {
      const pile = this.piles[this.level];
      if (pile.length) return pile.pop() as number;
      this.level++;
    }
    return -1;
  }
}

/**
 * 輪廓：外框中心（半徑 max(2, ri × 0.3)）是主體、圖邊 2 格是背景，依梯度由低到高一格一格往外長，兩邊在最明顯的輪廓相遇。
 * near：離中心 near × R 以外也當背景；withColour：顏色分數 < 0.15、在外框外面的也當背景。
 */
function* byOutline(G: Grid, near = 0, withColour = false): Steps<Uint8Array | null> {
  const score = withColour ? yield* colourScoreSteps(G) : null;
  const grad = gridGradient(G);
  const { d2, depth } = geometry(G);
  const { n, w, R, ri } = G;
  const core = Math.max(2, ri * 0.3);
  const far = near ? near * R * (near * R) : 0;
  /* 1＝主體、2＝背景 */
  const owner = new Uint8Array(n);
  const queue = new LevelQueue();
  for (let i = 0; i < n; i++) {
    let side = 0;
    if (d2[i] <= core * core) side = 1;
    else if (
      depth[i] < 2 ||
      (far > 0 && d2[i] >= far) ||
      (score !== null && score[i] < 0.15 && d2[i] > R * R)
    )
      side = 2;
    if (side) {
      owner[i] = side;
      queue.put(i, 0);
    }
  }
  yield;
  /* 一段長大約 2^15 格 */
  yield* untilDone(() => spread(owner, queue, grad, w, n, 1 << 15));
  const bin = new Uint8Array(n);
  for (let i = 0; i < n; i++) bin[i] = owner[i] === 1 ? 1 : 0;
  return yield* polishSteps(bin, G);
}

/** 分水嶺長 budget 格（梯度低的先長，接在誰旁邊就是誰的）；還沒長完時 true */
function spread(
  owner: Uint8Array,
  queue: LevelQueue,
  grad: Uint8Array,
  w: number,
  n: number,
  budget: number,
): boolean {
  const nb = new Int32Array(4);
  for (let left = budget; left > 0; left--) {
    const i = queue.take();
    if (i < 0) return false;
    const m = sides4(i, w, n, nb);
    for (let t = 0; t < m; t++) {
      const j = nb[t];
      if (owner[j]) continue;
      owner[j] = owner[i];
      queue.put(j, Math.max(queue.level, grad[j]));
    }
  }
  return true;
}

/** 外框中心（半徑 max(2, ri × 0.3)）的格子、平均色與離散程度 */
function centreStats(G: Grid): { cells: number[]; mean: number[]; spread: number } | null {
  const cells = centreCells(G, Math.max(2, G.ri * 0.3));
  if (!cells.length) return null;
  const sum = [0, 0, 0];
  const sum2 = [0, 0, 0];
  for (const i of cells)
    for (let c = 0; c < 3; c++) {
      const v = G.rgba[i * 4 + c];
      sum[c] += v;
      sum2[c] += v * v;
    }
  const mean = sum.map((v) => v / cells.length);
  let variance = 0;
  for (let c = 0; c < 3; c++) variance += Math.max(0, sum2[c] / cells.length - mean[c] * mean[c]);
  return { cells, mean, spread: Math.sqrt(variance) };
}

/** 從外框中心往外長：顏色離中心的平均不遠、相鄰的變化不大；最遠到 (2.2＋wide) × R */
function* byGrowth(G: Grid, wide: 0 | 1): Steps<Uint8Array | null> {
  const start = centreStats(G);
  if (!start) return null;
  const tol = 30 + 30 * wide + 2 * start.spread;
  const stepTol = tol * 0.45;
  const reach = G.R * (2.2 + wide);
  const lim = reach * reach;
  yield;
  const got = growFrom(G, start, lim, tol, stepTol);
  yield;
  return yield* polishSteps(got, G);
}

/** 從外框中心的格子往外淹：離中心 lim（距離平方）以內、顏色離中心的平均 ≤ tol、和相鄰的差 ≤ stepTol */
function growFrom(
  G: Grid,
  start: { cells: number[]; mean: number[] },
  lim: number,
  tol: number,
  stepTol: number,
): Uint8Array {
  const { d2 } = geometry(G);
  const { n, w, rgba } = G;
  const [mr, mg, mb] = start.mean;
  const got = new Uint8Array(n);
  const queue = new Int32Array(n);
  let tail = 0;
  for (const i of start.cells) {
    got[i] = 1;
    queue[tail++] = i;
  }
  const nb = new Int32Array(4);
  for (let head = 0; head < tail; head++) {
    const pi = queue[head] * 4;
    const m = sides4(queue[head], w, n, nb);
    for (let t = 0; t < m; t++) {
      const j = nb[t];
      if (got[j] || d2[j] > lim) continue;
      const pj = j * 4;
      if (Math.hypot(rgba[pj] - mr, rgba[pj + 1] - mg, rgba[pj + 2] - mb) > tol) continue;
      const jump = Math.hypot(
        rgba[pi] - rgba[pj],
        rgba[pi + 1] - rgba[pj + 1],
        rgba[pi + 2] - rgba[pj + 2],
      );
      if (jump > stepTol) continue;
      got[j] = 1;
      queue[tail++] = j;
    }
  }
  return got;
}

/** 直方圖的最佳分界（Otsu：兩群之間的變異最大）與分得多乾淨（eta 0～1） */
export function otsuSplit(hist: Float64Array, total: number): { t: number; eta: number } {
  let sumAll = 0;
  for (let v = 0; v < 256; v++) sumAll += v * hist[v];
  let lowCount = 0;
  let lowSum = 0;
  let bestGap = -1;
  let cut = 128;
  for (let v = 0; v < 256; v++) {
    if (!hist[v]) continue;
    lowCount += hist[v];
    const highCount = total - lowCount;
    if (highCount <= 0) break;
    lowSum += v * hist[v];
    const diff = lowSum / lowCount - (sumAll - lowSum) / highCount;
    const gap = lowCount * highCount * (diff * diff);
    if (gap > bestGap) {
      bestGap = gap;
      cut = v;
    }
  }
  const mean = sumAll / total;
  let spread = 0;
  for (let v = 0; v < 256; v++) spread += hist[v] * ((v - mean) * (v - mean));
  return { t: cut, eta: spread ? bestGap / (total * spread) : 0 };
}

/** 每一格的值（0～255）與 zone（到外框中心的距離平方）以內的直方圖 */
function histogramOf(
  n: number,
  d2: Float64Array,
  zone: number,
  valueAt: (i: number) => number,
): { values: Uint8Array; hist: Float64Array; inZone: number } {
  const values = new Uint8Array(n);
  const hist = new Float64Array(256);
  let inZone = 0;
  for (let i = 0; i < n; i++) {
    values[i] = valueAt(i);
    if (d2[i] <= zone) {
      hist[values[i]]++;
      inZone++;
    }
  }
  return { values, hist, inZone };
}

/** 亮度或彩度分成兩群（外框 2.4 R 以內），外框中心在的那一群是主體；分不乾淨（eta < 0.25）時 null */
function* byLightness(G: Grid): Steps<Uint8Array | null> {
  const start = centreStats(G);
  if (!start) return null;
  const { n, rgba, R } = G;
  const { d2 } = geometry(G);
  const zone = R * 2.4 * (R * 2.4);
  const [mr, mg, mb] = start.mean;
  const scales = [
    {
      of: (r: number, g: number, b: number) => Math.round(0.299 * r + 0.587 * g + 0.114 * b),
      mine: 0.299 * mr + 0.587 * mg + 0.114 * mb,
    },
    {
      of: (r: number, g: number, b: number) => Math.max(r, g, b) - Math.min(r, g, b),
      mine: Math.max(mr, mg, mb) - Math.min(mr, mg, mb),
    },
  ];
  let pick: { values: Uint8Array; t: number; eta: number; above: boolean } | null = null;
  for (const scale of scales) {
    const { values, hist, inZone } = histogramOf(n, d2, zone, (i) =>
      scale.of(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]),
    );
    yield;
    if (inZone < 50) continue;
    const split = otsuSplit(hist, inZone);
    if (!pick || split.eta > pick.eta)
      pick = { values, t: split.t, eta: split.eta, above: scale.mine > split.t };
  }
  if (!pick || pick.eta < 0.25) return null;
  const bin = new Uint8Array(n);
  for (let i = 0; i < n; i++)
    if (d2[i] <= zone && pick.values[i] > pick.t === pick.above) bin[i] = 1;
  return yield* polishSteps(bin, G);
}

/** 每一格離四邊的顏色（圖邊 3 格分 4 群）多遠：遠的是主體（Otsu 分界；分不乾淨〔eta < 0.2〕時 null） */
function* byBorderContrast(G: Grid): Steps<Uint8Array | null> {
  const { n, rgba, R } = G;
  const { d2, depth } = geometry(G);
  const frame: number[] = [];
  for (let i = 0; i < n; i++) if (depth[i] < 3) frame.push(i);
  const K = 4;
  if (frame.length < K) return null;
  const centres = yield* kMeansSteps(rgba, frame, K);
  const zone = R * 2.4 * (R * 2.4);
  const {
    values: away,
    hist,
    inZone,
  } = histogramOf(n, d2, zone, (i) => {
    const p = i * 4;
    let least = Number.POSITIVE_INFINITY;
    for (let c = 0; c < K; c++) {
      const e = Math.hypot(
        rgba[p] - centres[c * 3],
        rgba[p + 1] - centres[c * 3 + 1],
        rgba[p + 2] - centres[c * 3 + 2],
      );
      least = Math.min(least, e);
    }
    return Math.min(255, Math.round(least * 0.58));
  });
  yield;
  if (inZone < 50) return null;
  const split = otsuSplit(hist, inZone);
  if (split.eta < 0.2) return null;
  const bin = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (d2[i] <= zone && away[i] > split.t) bin[i] = 1;
  return yield* polishSteps(bin, G);
}

/* ---------- 只有頭與頭髮 ---------- */

/** 全身的遮罩只留外框中心往下 cut × R 以上（最下面 0.06 R 慢慢淡掉）：身體藏到外框後面 */
export function keepHead(data: Uint8Array, G: Grid, cut = 0.3): Uint8Array {
  const { W, H, k } = G;
  const edgeRow = Math.max(1, Math.round((G.cy + G.R * cut) / k));
  const ramp = Math.max(2, Math.round((G.R * 0.06) / k));
  const out = new Uint8Array(data.length);
  const solidRows = Math.min(H, Math.max(0, edgeRow - ramp));
  out.set(data.subarray(0, solidRows * W));
  for (let y = solidRows; y < Math.min(H, edgeRow); y++) {
    const keep = (edgeRow - y) / ramp;
    for (let i = y * W; i < (y + 1) * W; i++) out[i] = Math.round(data[i] * keep);
  }
  return out;
}

/* ---------- 評分 ---------- */

/** 遮罩在分析圖上的 0／1（每格取左上角對應的遮罩 px，≥ 128） */
export function gridBits(data: Uint8Array, G: Grid): Uint8Array {
  const { W, H, w, h, k } = G;
  const column = new Int32Array(w);
  for (let x = 0; x < w; x++) column[x] = Math.min(W - 1, Math.floor(x / k));
  const bits = new Uint8Array(w * h);
  for (let y = 0, i = 0; y < h; y++) {
    const src = Math.min(H - 1, Math.floor(y / k)) * W;
    for (let x = 0; x < w; x++, i++) bits[i] = data[src + column[x]] >= 128 ? 1 : 0;
  }
  return bits;
}

export interface Features {
  /** 輪廓上的平均梯度（0～1） */
  edge: number;
  /** 外框中心（開口半徑的一半以內）蓋住的比例 */
  centre: number;
  /** 圖邊 2 格被選到的比例 */
  border: number;
  /** 外框帶（開口～外緣）被選到的比例 */
  band: number;
  /** 佔整張的比例 */
  area: number;
  /** 外框外面的量 ÷ 外框帶的格數 */
  out: number;
}

export function measure(bits: Uint8Array, G: Grid): Features {
  const grad = gridGradient(G);
  const { dist, depth } = geometry(G);
  const { n, w, R, ri } = G;
  /* [選到的, 全部] */
  const centre = [0, 0];
  const border = [0, 0];
  const band = [0, 0];
  let area = 0;
  let beyond = 0;
  let rimSum = 0;
  let rimCount = 0;
  for (let i = 0; i < n; i++) {
    const v = bits[i];
    const r = dist[i];
    area += v;
    if (r < ri * 0.5) {
      centre[1]++;
      centre[0] += v;
    }
    if (depth[i] < 2) {
      border[1]++;
      border[0] += v;
    }
    if (r > ri && r <= R) {
      band[1]++;
      band[0] += v;
    }
    if (r > R) beyond += v;
    const onRim =
      v && depth[i] > 0 && (!bits[i - 1] || !bits[i + 1] || !bits[i - w] || !bits[i + w]);
    if (onRim) {
      rimSum += grad[i];
      rimCount++;
    }
  }
  const ratio = ([hit, all]: number[]) => (all ? hit / all : 0);
  return {
    edge: rimCount ? rimSum / rimCount / 255 : 0,
    centre: ratio(centre),
    border: ratio(border),
    band: ratio(band),
    area: area / n,
    out: beyond / Math.max(1, band[1]),
  };
}

const shortOf = (v: number, lim: number) => (v < lim ? lim - v : 0);
const overBy = (v: number, lim: number) => (v > lim ? v - lim : 0);

/** 看起來合不合理（越大越好；只是粗略的參考） */
export function plausibility(f: Features, whole: boolean): number {
  const penalties = [
    shortOf(f.centre, 0.85) * 4,
    f.border * 6,
    overBy(f.area, 0.6) * 4,
    ...(whole
      ? [0.4 * Math.max(0, f.out - 5)]
      : [1.2 * Math.max(0, f.out - 0.05), overBy(f.band, 0.4) * 3, shortOf(f.band, 0.02) * 25]),
  ];
  return penalties.reduce((s, p) => s - p, f.edge * 3);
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
  let both = 0;
  let either = 0;
  for (let i = 0; i < a.bits.length; i++) {
    const p = a.bits[i];
    const q = b.bits[i];
    if (p || q) {
      either++;
      if (p && q) both++;
    }
  }
  return either ? both / either : 1;
}

type Draft = Omit<Suggestion, 'bits' | 'feat' | 'score' | 'mask'> & { data: Uint8Array };

function toSuggestion(G: Grid, draft: Draft): Suggestion {
  const { data, ...about } = draft;
  const bits = gridBits(data, G);
  const feat = measure(bits, G);
  return {
    ...about,
    mask: { width: G.W, height: G.H, data: data as Uint8Array<ArrayBuffer> },
    bits,
    feat,
    score: plausibility(feat, draft.kind === 'whole'),
  };
}

/**
 * 最多 count 個彼此不一樣的選項（好的在前）：最好的出框、最好的全身，之後挑「分數＋1.2 ×（1 − 和已選的最大重疊）」最高的。
 * 分數比最好的低很多（< max(−1.2, 最好 − 2.5)）的先不考慮（不夠時 fillUp 另外做）。
 */
export function pickDistinct(all: readonly Suggestion[], count = 4): Suggestion[] {
  return runSteps(pickSteps(all, count));
}

function* pickSteps(all: readonly Suggestion[], count: number): Steps<Suggestion[]> {
  const ranked = [...all].sort((a, b) => b.score - a.score);
  if (!ranked.length) return [];
  const floor = Math.max(-1.2, ranked[0].score - 2.5);
  const pool = ranked.filter((c) => c.score >= floor);
  const picked: Suggestion[] = [];
  /* 重疊算過的記著（挑的時候同一對會問很多次） */
  const known = new Map<Suggestion, Map<Suggestion, number>>();
  const sameness = (p: Suggestion, c: Suggestion) => {
    let row = known.get(p);
    if (!row) {
      row = new Map();
      known.set(p, row);
    }
    let v = row.get(c);
    if (v === undefined) {
      v = overlap(p, c);
      row.set(c, v);
    }
    return v;
  };
  const differs = (c: Suggestion) => picked.every((p) => sameness(p, c) < SAME_OVERLAP);
  const firstOf = (kind: SuggestKind) => pool.find((c) => c.kind === kind && differs(c));
  const opener = firstOf('pop') ?? pool[0];
  if (opener && picked.length < count) picked.push(opener);
  yield;
  const whole = firstOf('whole');
  if (whole && picked.length < count && !picked.includes(whole)) picked.push(whole);
  while (picked.length < count) {
    let next: Suggestion | null = null;
    let nextValue = Number.NEGATIVE_INFINITY;
    for (const c of pool) {
      if (picked.includes(c) || !differs(c)) continue;
      let closest = Number.NEGATIVE_INFINITY;
      for (const p of picked) closest = Math.max(closest, sameness(p, c));
      const value = c.score + 1.2 * (1 - closest);
      if (value > nextValue) {
        nextValue = value;
        next = c;
      }
    }
    yield;
    if (!next) break;
    picked.push(next);
  }
  return picked;
}

/** 分析圖上的 4 方向／8 方向（擴大、縮小用） */
const FOUR: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const EIGHT: readonly (readonly [number, number])[] = [...FOUR, [-1, -1], [1, -1], [-1, 1], [1, 1]];

/** 分析圖上的擴大（grow）或縮小 times 次；單數次也看斜角，形狀才圓 */
export function morphBits(
  bits: Uint8Array,
  w: number,
  h: number,
  times: number,
  grow: boolean,
): Uint8Array {
  return runSteps(morphSteps(bits, w, h, times, grow));
}

function* morphSteps(
  bits: Uint8Array,
  w: number,
  h: number,
  times: number,
  grow: boolean,
): Steps<Uint8Array> {
  let cur = bits;
  for (let s = 0; s < times; s++) {
    cur = morphOnce(cur, w, h, s % 2 === 1 ? EIGHT : FOUR, grow);
    yield;
  }
  return cur;
}

/** 擴大或縮小一次（ring＝看哪些鄰格） */
function morphOnce(
  cur: Uint8Array,
  w: number,
  h: number,
  ring: readonly (readonly [number, number])[],
  grow: boolean,
): Uint8Array {
  /* 圖外面：擴大時當成空的、縮小時當成選到的 */
  const beyond = grow ? 0 : 1;
  const next = new Uint8Array(w * h);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      let keep = cur[i] ? 1 : 0;
      for (const [dx, dy] of ring) {
        const nx = x + dx;
        const ny = y + dy;
        const v = nx < 0 || ny < 0 || nx >= w || ny >= h ? beyond : cur[ny * w + nx];
        if (grow ? v : !v) {
          keep = grow ? 1 : 0;
          break;
        }
      }
      next[i] = keep;
    }
  return next;
}

/** 以外框為準的橢圓（rx、ry、往下 dy，都是 R 的倍數），邊緣 1 px 反鋸齒 */
function* ovalSteps(G: Grid, rx: number, ry: number, dy: number): Steps<Uint8Array> {
  const { W, H, k, R } = G;
  const ox = G.cx / k;
  const oy = (G.cy + dy * R) / k;
  const a = (rx * R) / k;
  const b = (ry * R) / k;
  const out = new Uint8Array(W * H);
  yield* inBands(H, 64, (from, to) => {
    for (let y = from; y < to; y++) {
      const v = (y + 0.5 - oy) / b;
      for (let x = 0; x < W; x++) {
        const u = (x + 0.5 - ox) / a;
        const rho = Math.hypot(u, v);
        /* 離橢圓邊的距離（px）的一階近似 */
        const slope = rho > 1e-9 ? Math.hypot(u / a, v / b) / rho : 1 / Math.min(a, b);
        const inside = 0.5 - (rho - 1) / slope;
        out[y * W + x] = Math.round((inside < 0 ? 0 : inside > 1 ? 1 : inside) * 255);
      }
    }
  });
  return out;
}

const SHAPES: readonly { method: SuggestMethod; rx: number; ry: number; dy: number }[] = [
  { method: 'round', rx: 1.05, ry: 1.05, dy: 0 },
  { method: 'wideRound', rx: 1.5, ry: 1.5, dy: 0 },
  { method: 'tallOval', rx: 0.85, ry: 1.25, dy: -0.15 },
  { method: 'largeRound', rx: 2, ry: 2, dy: 0 },
];

const LOOSER: readonly SuggestVariant[] = ['looser', 'looser2'];
const TIGHTER: readonly SuggestVariant[] = ['tighter', 'tighter2'];

const naming = (base: Suggestion, variant: SuggestVariant) => ({
  id: `${base.id}~${variant}`,
  method: base.method,
  variant,
});

export interface FillOptions {
  count?: number;
  /** 圓形的套用方式（透明背景的圖是 alpha） */
  shapeApply?: Suggestion['apply'];
  slicer?: Slicer;
}

/**
 * 不夠 count 個時：最好的兩個各做變化（緊一點、鬆一點〔各兩級〕、平滑一點；全身的再做只有頭髮與帽子、到肩膀），
 * 挑分數高、和已選的不一樣的；最後用圓形補。
 */
export async function fillUp(
  chosen: readonly Suggestion[],
  G: Grid,
  { count = 4, shapeApply = 'other', slicer = new Slicer() }: FillOptions = {},
): Promise<Suggestion[]> {
  const out = [...chosen];
  const welcome = (c: Suggestion) =>
    c.feat.area > 0.003 && c.feat.area < 0.95 && out.every((p) => overlap(p, c) < SAME_OVERLAP);
  const admit = (cands: readonly Suggestion[]) => {
    while (out.length < count) {
      const best = cands
        .filter((c) => !out.includes(c) && welcome(c))
        .sort((a, b) => b.score - a.score)[0];
      if (!best) break;
      out.push(best);
    }
  };
  const soften = (bits: Uint8Array) => slicer.run(enlargeSteps(boxBlur(bits, G.w, G.h, 1), G));
  const step = Math.max(2, Math.round(G.R * 0.07));
  const smooth = Math.max(2, Math.round(G.R * 0.06));
  for (const base of chosen.slice(0, 2)) {
    const apply = base.apply === 'alpha' ? 'alpha' : 'other';
    for (const level of [1, 2]) {
      if (out.length >= count) break;
      const cands: Suggestion[] = [];
      for (const grow of [false, true]) {
        const variant = (grow ? LOOSER : TIGHTER)[level - 1];
        const bits = await slicer.run(morphSteps(base.bits, G.w, G.h, step * level, grow));
        const data = await soften(bits);
        cands.push(toSuggestion(G, { ...naming(base, variant), kind: base.kind, apply, data }));
      }
      if (level === 1) {
        /* 平滑一點：擴大、縮小、縮小、擴大 */
        let bits = base.bits;
        for (const grow of [true, false, false, true])
          bits = await slicer.run(morphSteps(bits, G.w, G.h, smooth, grow));
        const data = await soften(bits);
        cands.push(toSuggestion(G, { ...naming(base, 'smoother'), kind: base.kind, apply, data }));
        if (base.kind === 'whole')
          for (const [variant, cut] of [
            ['hair', -0.3],
            ['shoulders', 0.9],
          ] as const) {
            await slicer.breathe();
            const head = keepHead(base.mask.data, G, cut);
            cands.push(
              toSuggestion(G, {
                ...naming(base, variant),
                kind: 'pop',
                apply: base.apply,
                data: head,
              }),
            );
          }
      }
      admit(cands);
    }
  }
  if (out.length < count) {
    const shapes: Suggestion[] = [];
    for (const s of SHAPES) {
      const data = await slicer.run(ovalSteps(G, s.rx, s.ry, s.dy));
      const id = `shape-${s.method}`;
      shapes.push(toSuggestion(G, { id, method: s.method, kind: 'pop', apply: shapeApply, data }));
    }
    admit(shapes);
  }
  return out;
}

/* ---------- 貼齊邊緣 ---------- */

/** rings 往外 d 的方形範圍（先橫後直） */
function* widenSteps(rings: Uint8Array, W: number, H: number, d: number): Steps<Uint8Array> {
  const across = new Uint8Array(W * H);
  yield* inBands(rings.length, 1 << 18, (from, to) => {
    for (let i = from; i < to; i++) {
      if (!rings[i]) continue;
      const y = Math.floor(i / W);
      const x = i - y * W;
      across.fill(1, y * W + Math.max(0, x - d), y * W + Math.min(W - 1, x + d) + 1);
    }
  });
  const out = new Uint8Array(W * H);
  yield* inBands(across.length, 1 << 17, (from, to) => {
    for (let i = from; i < to; i++) {
      if (!across[i]) continue;
      const y = Math.floor(i / W);
      const x = i - y * W;
      for (let yy = Math.max(0, y - d); yy <= Math.min(H - 1, y + d); yy++) out[yy * W + x] = 1;
    }
  });
  return out;
}

/** 外圈每 spacing 個像素一個錨點（附近 d 以內有明顯更強的邊時移過去），與錨點之間原本的那一段 */
function anchorsAlong(
  path: readonly Pt[],
  map: EdgeMap,
  d: number,
  spacing: number,
): { anchors: Pt[]; pieces: Pt[][] } {
  const anchors: Pt[] = [];
  const pieces: Pt[][] = [];
  const strength = (p: Pt) => map.grad[p.y * map.width + p.x];
  for (let i = 0; i < path.length; i += spacing) {
    const here = path[i];
    const moved = snapToEdge(map, here, d);
    anchors.push(strength(moved) >= 1.5 * strength(here) + 8 ? moved : here);
    pieces.push(path.slice(i, i + spacing + 1));
  }
  /* 最後一段接回起點 */
  if (path.length % spacing !== 1)
    pieces[pieces.length - 1] = [...path.slice((pieces.length - 1) * spacing), path[0]];
  return { anchors, pieces };
}

/** 兩個錨點之間：走廊裡新的路明顯沿著更強的邊（平均花費 < 原本的 0.8 倍）才換掉原本的那一段 */
function betterPiece(
  map: EdgeMap,
  corridor: Uint8Array,
  a: Pt,
  b: Pt,
  piece: readonly Pt[],
  d: number,
): Pt[] {
  const route = corridorRoute(map, corridor, a, b, d + 2);
  const before = piece.map((p) => ({ x: p.x + 0.5, y: p.y + 0.5 }));
  if (route && (!before.length || routeCost(map, route) < routeCost(map, before) * 0.8))
    return route;
  if (before.length > 1) return before;
  return [
    { x: a.x + 0.5, y: a.y + 0.5 },
    { x: b.x + 0.5, y: b.y + 0.5 },
  ];
}

/**
 * 自動的輪廓沿真的邊緣重走：最大的三塊（各 ≥ max(300, 選取 × 2%) px）的外圈每 step 個像素放一個錨點，
 * 兩個錨點之間只在走廊（原本的外圈 ± d）裡找最省力的路（betterPiece）。走廊裡重新填（≥ 128），再做 3 × 3 的軟邊；走廊外面不動。
 */
export async function snapEdges(
  data: Uint8Array,
  img: Rgba,
  slicer = new Slicer(),
): Promise<Uint8Array> {
  const W = img.width;
  const H = img.height;
  const n = W * H;
  const { bin, picked } = binarize(data);
  if (picked < 200 || picked > n * 0.97) return data;
  const map = await slicer.run(edgeMapSteps(img));
  const blobs = await slicer.run(blobSteps(bin, W, H));
  const minSize = Math.max(300, picked * 0.02);
  const order: number[] = [];
  for (let id = 1; id < blobs.sizes.length; id++) if (blobs.sizes[id] >= minSize) order.push(id);
  order.sort((p, q) => blobs.sizes[q] - blobs.sizes[p]);
  const d = Math.min(8, Math.max(3, Math.round(Math.max(W, H) / 220)));
  const spacing = Math.max(8, Math.round(Math.max(W, H) / 80));
  const rings = new Uint8Array(n);
  const loops: { anchors: Pt[]; pieces: Pt[][] }[] = [];
  for (const id of order.slice(0, 3)) {
    const first = blobs.firsts[id];
    const path = traceOutline(bin, W, H, first % W, Math.floor(first / W));
    if (path.length < 24) continue;
    for (const p of path) rings[p.y * W + p.x] = 1;
    loops.push(anchorsAlong(path, map, d, spacing));
    await slicer.breathe();
  }
  if (!loops.length) return data;
  const corridor = await slicer.run(widenSteps(rings, W, H, d));
  const filled = new Uint8Array(n);
  for (const { anchors, pieces } of loops) {
    const outline: Pt[] = [];
    for (let i = 0; i < anchors.length; i++) {
      await slicer.breathe();
      const a = anchors[i];
      const b = anchors[(i + 1) % anchors.length];
      const seg = betterPiece(map, corridor, a, b, pieces[i] ?? [], d);
      for (let j = i === 0 ? 0 : 1; j < seg.length; j++) outline.push(seg[j]);
    }
    fillInto(filled, W, H, outline);
  }
  await slicer.breathe();
  const hard = new Uint8Array(data);
  for (let i = 0; i < n; i++) if (corridor[i]) hard[i] = filled[i] ? 255 : 0;
  await slicer.breathe();
  const out = new Uint8Array(hard);
  await slicer.run(
    inBands(H - 2, 128, (from, to) => softenInside(hard, out, corridor, W, 1 + from, 1 + to)),
  );
  return out;
}

/** ≥ 128 的像素是 1；選到幾個 */
function binarize(data: Uint8Array): { bin: Uint8Array; picked: number } {
  const bin = new Uint8Array(data.length);
  let picked = 0;
  for (let i = 0; i < data.length; i++)
    if (data[i] >= 128) {
      bin[i] = 1;
      picked++;
    }
  return { bin, picked };
}

/** 走廊裡的像素換成 3 × 3 的平均（列 from～to，不含圖的最外一圈） */
function softenInside(
  hard: Uint8Array,
  out: Uint8Array,
  corridor: Uint8Array,
  W: number,
  from: number,
  to: number,
): void {
  for (let y = from; y < to; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!corridor[i]) continue;
      const up = i - W;
      const down = i + W;
      let sum = hard[up - 1] + hard[up] + hard[up + 1];
      sum += hard[i - 1] + hard[i] + hard[i + 1];
      sum += hard[down - 1] + hard[down] + hard[down + 1];
      out[i] = Math.round(sum / 9);
    }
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
  run: (G: Grid) => Steps<Uint8Array | null>;
}

const METHODS: readonly MethodDef[] = [
  { method: 'outline', kind: 'whole', run: (G) => byOutline(G) },
  { method: 'outlineNear', kind: 'pop', run: (G) => byOutline(G, 1.7) },
  { method: 'outlineNearColour', kind: 'pop', run: (G) => byOutline(G, 1.7, true) },
  { method: 'outlineColour', kind: 'whole', run: (G) => byOutline(G, 0, true) },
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
  /** 本站原本的「自動」在這張圖什麼都沒選到（選項都是其他方法找的；對話框說明） */
  noOriginal: boolean;
}

export interface SuggestRun {
  /** 讓出主執行緒（每算約 12 ms 呼叫一次） */
  pause?: () => Promise<void> | void;
  /** true 時中途放棄（回傳 null） */
  cancelled?: () => boolean;
  count?: number;
}

/**
 * 圖片（遮罩大小的 RGBA）與外框的位置 → 最多 count 個選項（太小的圖可能更少）；整張透明的圖沒有選項。
 * cancelled() 是 true 時中途放棄（null）。
 */
export async function suggestMasks(
  img: Rgba,
  spot: RingSpot,
  opts: SuggestOptions,
  { pause, cancelled = () => false, count = 4 }: SuggestRun = {},
): Promise<SuggestResult | null> {
  const slicer = new Slicer(pause, cancelled);
  try {
    return await suggestWith(img, spot, opts, slicer, cancelled, count);
  } catch (e) {
    if (e instanceof SliceStopped) return null;
    throw e;
  }
}

async function suggestWith(
  img: Rgba,
  spot: RingSpot,
  opts: SuggestOptions,
  slicer: Slicer,
  cancelled: () => boolean,
  count: number,
): Promise<SuggestResult | null> {
  const G = await slicer.run(gridSteps(img, spot));
  const cands: Suggestion[] = [];
  /* 透明背景的圖：邊緣本來就是圖片的透明度，套用時都不修邊、關掉去光暈（同 D23） */
  const seeThrough = hasTransparency(img);
  const plainApply: Suggestion['apply'] = seeThrough ? 'alpha' : 'other';
  /* 每一格的位置、梯度先算好（第一次跑的程式比較慢，各自一段） */
  geometry(G);
  await slicer.breathe();
  gridGradient(G);
  await slicer.breathe();
  const enlist = async (
    method: SuggestMethod,
    kind: SuggestKind,
    data: Uint8Array,
    apply: Suggestion['apply'],
    original = false,
  ) => {
    await slicer.breathe();
    const s = toSuggestion(G, {
      id: method,
      method,
      kind,
      apply,
      data,
      ...(original ? { original } : {}),
    });
    cands.push(s);
    if (kind === 'whole') {
      await slicer.breathe();
      const head = keepHead(data, G);
      cands.push(toSuggestion(G, { id: `${method}-head`, method, kind: 'pop', apply, data: head }));
    }
    return s;
  };
  /* 本站原本的「自動」（autoMask）：透明度、軟選取、相連的背景；什麼都沒選到時不算選項 */
  let original: Suggestion | null = null;
  if (seeThrough) {
    const alpha = maskFromAlpha(img);
    /* 整張透明：沒有東西可以選（和改版前一樣：找不到明顯的主體） */
    if (maskIsEmpty(alpha)) return { options: [], grid: G, noOriginal: true };
    original = await enlist('alpha', 'whole', alpha.data, 'alpha', true);
  } else {
    const soft = await slicer.run(softAutoSteps(img, { sens: opts.sens, shrink: opts.shrink }));
    if (soft && !maskIsEmpty(soft.mask))
      original = await enlist('plain', 'whole', soft.mask.data, 'matte', true);
  }
  await slicer.breathe();
  if (cancelled()) return null;
  const connected = await slicer.run(autoSubjectSteps(img));
  if (connected) {
    /* 原本的結果照原樣（不貼齊）；不是原本的結果時和其他方法一樣先貼齊 */
    const isOriginal = !original && !maskIsEmpty(connected);
    const data = isOriginal ? connected.data : await snapEdges(connected.data, img, slicer);
    const s = await enlist('connected', 'whole', data, plainApply, isOriginal);
    if (isOriginal) original = s;
  }
  for (const m of METHODS) {
    await slicer.breathe();
    if (cancelled()) return null;
    let data: Uint8Array | null;
    try {
      data = await slicer.run(m.run(G));
    } catch (e) {
      if (e instanceof SliceStopped) throw e;
      data = null;
    }
    if (!data) continue;
    data = await snapEdges(data, img, slicer);
    if (cancelled()) return null;
    await enlist(m.method, m.kind, data, plainApply);
  }
  let options = await slicer.run(pickSteps(cands, count));
  if (options.length < count)
    options = await fillUp(options, G, { count, shapeApply: plainApply, slicer });
  if (cancelled()) return null;
  /* 原本的結果一定在裡面：取代和它幾乎一樣的那個，沒有時取代最後一個（還不滿時加在後面） */
  const pinned = original;
  if (pinned && !options.includes(pinned)) {
    const same = options.findIndex((o) => overlap(o, pinned) >= SAME_OVERLAP);
    if (same >= 0) options[same] = pinned;
    else if (options.length < count) options.push(pinned);
    else options[options.length - 1] = pinned;
  }
  return { options, grid: G, noOriginal: !pinned };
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

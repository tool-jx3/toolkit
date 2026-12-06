/**
 * 沿著圖片真的邊緣找路（live-wire）：磁性套索（規格 F98）與自動的選項「貼齊邊緣」（F97）共用。
 * 演算法與數值參考 token-workshop b922955（MIT；Magnet 與 edge snapping），寫法是本站的：
 *
 * - `buildEdgeMap`／`edgeMapSteps`：每個像素的顏色梯度（三個色版各做 Sobel，|gx|＋|gy| 除以 8，取最大的色版，最多 255）
 *   與「走過這個像素要花多少」：梯度到 97 百分位（至少 24）算滿分，滿分的 40%（至少 20）以下當成紋理、和平地一樣貴，
 *   線才不會被紋理拉走；花費＝0.03＋(1 − t)²。分段的版本（steps.ts）讓自動的選項每算一段讓出主執行緒。
 * - `wireRoute`：兩點之間最省力的路，只能走在導引線（游標走過的地方）reach 以內，離導引線越遠越貴（×(1＋6 × 距離² ÷ reach²)），
 *   平地上跟著手走，只有明顯的邊會把線拉過去。
 * - `snapToEdge`：游標 r 以內最明顯（梯度 × (1 − 距離 ÷ (r＋1))²）的邊；附近沒有比紋理強的邊時不動。
 * - `traceOutline`：二值圖一塊的外圈（Moore 鄰域，從那一塊第一個像素開始）。
 * - `corridorRoute`：只能走在走廊裡的路（自動選項的貼齊）；走廊沒接通時 null。
 *
 * 全部在遮罩的 px 上算（圖片長邊 ≤ 1024），不碰 DOM。
 */
import type { Rgba } from './mask';
import { runSteps, type Steps } from './steps';

export interface EdgeMap {
  width: number;
  height: number;
  /** 每個像素的梯度（0～255；圖的最外一圈是 0） */
  grad: Uint8Array;
  /** 梯度 → 走過一格的花費 */
  cost: Float32Array;
  /** 比這個小的梯度算紋理 */
  floor: number;
}

export interface Pt {
  x: number;
  y: number;
}

/** 八個方向的一步（東起順時針）：位移與長度（斜角照原作用 1.414） */
// biome-ignore lint/suspicious/noApproximativeNumericConstant: 照原作的數值
const DIAGONAL = 1.414;
const STEPS: readonly { dx: number; dy: number; len: number }[] = [
  { dx: 1, dy: 0, len: 1 },
  { dx: 1, dy: 1, len: DIAGONAL },
  { dx: 0, dy: 1, len: 1 },
  { dx: -1, dy: 1, len: DIAGONAL },
  { dx: -1, dy: 0, len: 1 },
  { dx: -1, dy: -1, len: DIAGONAL },
  { dx: 0, dy: -1, len: 1 },
  { dx: 1, dy: -1, len: DIAGONAL },
];

/* ---------- 梯度與花費 ---------- */

const edgeMaps = new WeakMap<Rgba, EdgeMap>();

/** 一列（y）的梯度寫進 grad：三個色版各自的 Sobel，取最大；rounded＝四捨五入（否則捨去小數） */
export function gradientRow(img: Rgba, grad: Uint8Array, y: number, rounded = false): void {
  const W = img.width;
  const px = img.data;
  const up = (y - 1) * W;
  const mid = y * W;
  const down = (y + 1) * W;
  for (let x = 1; x < W - 1; x++) {
    let strongest = 0;
    for (let ch = 0; ch < 3; ch++) {
      const p = (k: number) => px[4 * k + ch];
      const right = p(up + x + 1) + 2 * p(mid + x + 1) + p(down + x + 1);
      const left = p(up + x - 1) + 2 * p(mid + x - 1) + p(down + x - 1);
      const below = p(down + x - 1) + 2 * p(down + x) + p(down + x + 1);
      const above = p(up + x - 1) + 2 * p(up + x) + p(up + x + 1);
      const s = (Math.abs(right - left) + Math.abs(below - above)) / 8;
      if (s > strongest) strongest = s;
    }
    grad[mid + x] = Math.min(255, rounded ? Math.round(strongest) : strongest);
  }
}

/** 梯度 → 紋理的門檻與每個梯度的花費（每 3 個像素取一個做直方圖，97% 的像素在這以下算滿分） */
function costTable(grad: Uint8Array): { cost: Float32Array; floor: number } {
  const counts = new Uint32Array(256);
  let sampled = 0;
  for (let i = 0; i < grad.length; i += 3) {
    counts[grad[i]]++;
    sampled++;
  }
  const target = sampled * 0.97;
  let level = 0;
  for (let seen = counts[0]; seen < target && level < 255; ) seen += counts[++level];
  const full = Math.max(24, level);
  const floor = Math.max(20, Math.round(full * 0.4));
  const span = Math.max(1, full - floor);
  const cost = new Float32Array(256);
  for (let g = 0; g < 256; g++) {
    const t = g < floor ? 0 : Math.min(1, (g - floor) / span);
    cost[g] = 0.03 + (1 - t) ** 2;
  }
  return { cost, floor };
}

/** 一張圖的梯度與花費（依 RGBA 物件快取：同一張圖重複用） */
export function buildEdgeMap(img: Rgba): EdgeMap {
  return runSteps(edgeMapSteps(img));
}

/** 同上，分段算（每 16 列 yield 一次） */
export function* edgeMapSteps(img: Rgba): Steps<EdgeMap> {
  const hit = edgeMaps.get(img);
  if (hit) return hit;
  const grad = new Uint8Array(img.width * img.height);
  for (let y = 1; y < img.height - 1; y++) {
    gradientRow(img, grad, y);
    if (y % 16 === 0) yield;
  }
  /* 分段算的時候別人可能已經算好了 */
  const done = edgeMaps.get(img);
  if (done) return done;
  const map: EdgeMap = { width: img.width, height: img.height, grad, ...costTable(grad) };
  edgeMaps.set(img, map);
  return map;
}

/* ---------- 最小堆（Dijkstra 用；陣列不夠時加倍） ---------- */

class MinHeap {
  private ids = new Int32Array(1024);
  private keys = new Float32Array(1024);
  size = 0;
  clear(): void {
    this.size = 0;
  }
  push(id: number, key: number): void {
    if (this.size === this.ids.length) {
      const ids = new Int32Array(this.size * 2);
      const keys = new Float32Array(this.size * 2);
      ids.set(this.ids);
      keys.set(this.keys);
      this.ids = ids;
      this.keys = keys;
    }
    let at = this.size++;
    while (at > 0) {
      const up = (at - 1) >> 1;
      if (this.keys[up] <= key) break;
      this.ids[at] = this.ids[up];
      this.keys[at] = this.keys[up];
      at = up;
    }
    this.ids[at] = id;
    this.keys[at] = key;
  }
  /** 最小的 key（size > 0 時） */
  peekKey(): number {
    return this.keys[0];
  }
  pop(): number {
    const top = this.ids[0];
    const n = --this.size;
    const movingId = this.ids[n];
    const movingKey = this.keys[n];
    let at = 0;
    for (;;) {
      const left = 2 * at + 1;
      if (left >= n) break;
      const child = left + 1 < n && this.keys[left + 1] < this.keys[left] ? left + 1 : left;
      if (this.keys[child] >= movingKey) break;
      this.ids[at] = this.ids[child];
      this.keys[at] = this.keys[child];
      at = child;
    }
    this.ids[at] = movingId;
    this.keys[at] = movingKey;
    return top;
  }
}

/** 像素 index → 像素中心的點 */
const centreOf = (i: number, W: number): Pt => ({ x: (i % W) + 0.5, y: Math.floor(i / W) + 0.5 });

/* ---------- 導引線附近最省力的路 ---------- */

/** 一次找路用的暫存（只重設碰過的格子，滑鼠移動時才夠快） */
interface WireScratch {
  n: number;
  dist: Float32Array;
  prev: Int32Array;
  inside: Uint8Array;
  /** 離導引線的距離平方 */
  near: Float32Array;
  heap: MinHeap;
}
let wireScratch: WireScratch | null = null;

const clampInt = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/**
 * 從像素 a 到像素 b（整數座標）最省力的路，只走導引線 guide（遮罩的 px）reach 以內的像素；
 * 回傳像素中心（＋0.5）的點列。走不到時（不會發生）回傳直線的兩端。
 */
export function wireRoute(map: EdgeMap, a: Pt, b: Pt, guide: readonly Pt[], reach: number): Pt[] {
  const W = map.width;
  const H = map.height;
  const n = W * H;
  if (wireScratch?.n !== n)
    wireScratch = {
      n,
      dist: new Float32Array(n).fill(Number.POSITIVE_INFINITY),
      prev: new Int32Array(n).fill(-1),
      inside: new Uint8Array(n),
      near: new Float32Array(n),
      heap: new MinHeap(),
    };
  const { dist, prev, inside, near, heap } = wireScratch;
  const touched: number[] = [];
  const r2 = reach * reach;
  /** 以 (cx, cy) 為中心、半徑 reach 的圓裡的格子都可以走，記下離導引線最近的距離平方 */
  const allowAround = (cx: number, cy: number) => {
    const top = Math.max(0, Math.floor(cy - reach));
    const bottom = Math.min(H - 1, Math.ceil(cy + reach));
    for (let y = top; y <= bottom; y++) {
      const ry = (y - cy) ** 2;
      if (ry > r2) continue;
      const half = Math.sqrt(r2 - ry);
      const to = Math.min(W - 1, Math.floor(cx + half));
      for (let x = Math.max(0, Math.ceil(cx - half)); x <= to; x++) {
        const d2 = (x - cx) ** 2 + ry;
        const i = y * W + x;
        if (inside[i]) {
          if (d2 < near[i]) near[i] = d2;
          continue;
        }
        inside[i] = 1;
        near[i] = d2;
        touched.push(i);
      }
    }
  };
  const spacing = Math.max(1, reach / 3);
  guide.forEach((p, k) => {
    allowAround(p.x, p.y);
    if (!k) return;
    const q = guide[k - 1];
    const pieces = Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) / spacing);
    for (let s = 1; s < pieces; s++) {
      const f = s / pieces;
      allowAround(q.x + (p.x - q.x) * f, q.y + (p.y - q.y) * f);
    }
  });
  allowAround(a.x, a.y);
  allowAround(b.x, b.y);
  const from = clampInt(a.y, 0, H - 1) * W + clampInt(a.x, 0, W - 1);
  const goal = clampInt(b.y, 0, H - 1) * W + clampInt(b.x, 0, W - 1);
  heap.clear();
  dist[from] = 0;
  heap.push(from, 0);
  while (heap.size) {
    const stale = heap.peekKey();
    const here = heap.pop();
    if (stale > dist[here]) continue;
    if (here === goal) break;
    const hx = here % W;
    const hy = (here - hx) / W;
    for (const s of STEPS) {
      const x = hx + s.dx;
      const y = hy + s.dy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const next = y * W + x;
      if (!inside[next]) continue;
      const via = dist[here] + map.cost[map.grad[next]] * s.len * (1 + (6 * near[next]) / r2);
      if (via >= dist[next]) continue;
      dist[next] = via;
      prev[next] = here;
      heap.push(next, via);
    }
  }
  const path: Pt[] = [];
  if (Number.isFinite(dist[goal])) {
    for (let i = goal; i >= 0; i = prev[i]) path.push(centreOf(i, W));
    path.reverse();
  } else path.push({ x: a.x + 0.5, y: a.y + 0.5 }, { x: b.x + 0.5, y: b.y + 0.5 });
  for (const i of touched) {
    dist[i] = Number.POSITIVE_INFINITY;
    prev[i] = -1;
    inside[i] = 0;
    near[i] = 0;
  }
  return path;
}

/**
 * 游標附近 r（遮罩的 px）以內最明顯、最近的邊（整數像素）；附近只有紋理（梯度 < floor）時就是游標本身（四捨五入）。
 */
export function snapToEdge(map: EdgeMap, q: Pt, r: number): Pt {
  const W = map.width;
  const H = map.height;
  const ox = Math.round(q.x);
  const oy = Math.round(q.y);
  let best = { x: ox, y: oy, score: 0 };
  const right = Math.min(W - 2, ox + r);
  const bottom = Math.min(H - 2, oy + r);
  for (let y = Math.max(1, oy - r); y <= bottom; y++)
    for (let x = Math.max(1, ox - r); x <= right; x++) {
      const away = Math.hypot(x - ox, y - oy);
      const g = map.grad[y * W + x];
      if (away > r || g < map.floor) continue;
      const score = g * (1 - away / (r + 1)) ** 2;
      if (score > best.score) best = { x, y, score };
    }
  return { x: clampInt(best.x, 0, W - 1), y: clampInt(best.y, 0, H - 1) };
}

/* ---------- 外圈與走廊（自動選項的貼齊） ---------- */

/** (dx, dy)（各 −1～1）是 STEPS 的第幾個方向 */
const DIRECTION_AT = [5, 6, 7, 4, -1, 0, 3, 2, 1];
const directionOf = (dx: number, dy: number) => DIRECTION_AT[(dy + 1) * 3 + (dx + 1)];

/**
 * 二值圖（1＝在裡面）從 (sx, sy)（那一塊在逐行掃描時的第一個像素）開始沿外圈走一圈（Moore 鄰域，順時針），
 * 回傳經過的像素（整數座標，起點在第一個）。
 */
export function traceOutline(bin: Uint8Array, W: number, H: number, sx: number, sy: number): Pt[] {
  const filled = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < W && y < H && bin[y * W + x] === 1;
  const path: Pt[] = [{ x: sx, y: sy }];
  let cur = { x: sx, y: sy };
  /* 「來」的方向：一開始是西邊；從它的下一個方向開始順時針找下一個在裡面的鄰居 */
  let backDir = 4;
  let firstNext = -1;
  const maxSteps = 4 * (W + H) + (W * H) / 4;
  for (let n = 0; n < maxSteps; n++) {
    let turn = 1;
    while (turn <= 8) {
      const s = STEPS[(backDir + turn) % 8];
      if (filled(cur.x + s.dx, cur.y + s.dy)) break;
      turn++;
    }
    if (turn > 8) break;
    const go = STEPS[(backDir + turn) % 8];
    const next = { x: cur.x + go.dx, y: cur.y + go.dy };
    const key = next.y * W + next.x;
    /* 回到起點、而且下一步和第一步一樣：繞完一圈 */
    const backAtStart = cur.x === sx && cur.y === sy && key === firstNext;
    if (backAtStart) break;
    if (firstNext < 0) firstNext = key;
    /* 上一個檢查過、在外面的格子，從新位置看是哪個方向 */
    const empty = STEPS[(backDir + turn - 1) % 8];
    backDir = directionOf(cur.x + empty.dx - next.x, cur.y + empty.dy - next.y);
    cur = next;
    path.push(next);
  }
  return path;
}

/**
 * 像素 a 到 b 只走 corridor（1＝可以走）的最省力的路（花費同 wireRoute 但不看導引線）；只在兩點的外接框往外 pad 的範圍找。
 * 走廊沒接通時 null。回傳像素中心（＋0.5）。
 */
export function corridorRoute(
  map: EdgeMap,
  corridor: Uint8Array,
  a: Pt,
  b: Pt,
  pad: number,
): Pt[] | null {
  const W = map.width;
  const left = Math.max(0, Math.min(a.x, b.x) - pad);
  const top = Math.max(0, Math.min(a.y, b.y) - pad);
  const bw = Math.min(W, Math.max(a.x, b.x) + pad + 1) - left;
  const bh = Math.min(map.height, Math.max(a.y, b.y) + pad + 1) - top;
  if (bw <= 0 || bh <= 0) return null;
  /* 框裡的格子 k ↔ 整張的 index */
  const whole = (k: number) => (top + Math.floor(k / bw)) * W + left + (k % bw);
  const cost = new Float32Array(bw * bh).fill(Number.POSITIVE_INFINITY);
  const from = new Int32Array(bw * bh).fill(-1);
  const settled = new Uint8Array(bw * bh);
  const heap = new MinHeap();
  const start = (a.y - top) * bw + (a.x - left);
  const goal = (b.y - top) * bw + (b.x - left);
  cost[start] = 0;
  heap.push(start, 0);
  while (heap.size) {
    const here = heap.pop();
    if (settled[here]) continue;
    settled[here] = 1;
    if (here === goal) break;
    const hx = here % bw;
    const hy = (here - hx) / bw;
    for (const s of STEPS) {
      const x = hx + s.dx;
      const y = hy + s.dy;
      if (x < 0 || y < 0 || x >= bw || y >= bh) continue;
      const next = y * bw + x;
      const g = whole(next);
      if (settled[next] || !corridor[g]) continue;
      const via = cost[here] + map.cost[map.grad[g]] * s.len;
      if (via >= cost[next]) continue;
      cost[next] = via;
      from[next] = here;
      heap.push(next, via);
    }
  }
  if (!settled[goal]) return null;
  const path: Pt[] = [];
  for (let k = goal; k >= 0; k = from[k]) path.push(centreOf(whole(k), W));
  return path.reverse();
}

/** 一條路的平均花費（點是像素中心） */
export function routeCost(map: EdgeMap, pts: readonly Pt[]): number {
  if (!pts.length) return 0;
  let total = 0;
  for (const p of pts) {
    const x = clampInt(Math.floor(p.x), 0, map.width - 1);
    const y = clampInt(Math.floor(p.y), 0, map.height - 1);
    total += map.cost[map.grad[y * map.width + x]];
  }
  return total / pts.length;
}

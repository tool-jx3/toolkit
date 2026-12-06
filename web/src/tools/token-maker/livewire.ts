/**
 * 沿著圖片真的邊緣找路（live-wire）：磁性套索（規格 F98）與自動的選項「貼齊邊緣」（F97）共用。
 * 演算法與數值參考 token-workshop b922955（MIT；08a-magnetic.js、05e-snap.js），程式照本站的結構改寫：
 *
 * - `buildEdgeMap`：每個像素的顏色梯度（三個色版各做 Sobel，|gx|＋|gy| 除以 8，取最大的色版，最多 255）與
 *   「走過這個像素要花多少」：梯度到 97 百分位（至少 24）算滿分，滿分的 40%（至少 20）以下當成紋理、和平地一樣貴，
 *   線才不會被紋理拉走；花費＝0.03＋(1 − t)²。
 * - `wireRoute`：兩點之間最省力的路，只能走在導引線（游標走過的地方）reach 以內，離導引線越遠越貴（×(1＋6 × 距離² ÷ reach²)），
 *   平地上跟著手走，只有明顯的邊會把線拉過去。
 * - `snapToEdge`：游標 r 以內最明顯（梯度 × (1 − 距離 ÷ (r＋1))²）的邊；附近沒有比紋理強的邊時不動。
 * - `traceOutline`：二值圖一塊的外圈（Moore 鄰域，從那一塊第一個像素開始）。
 * - `corridorRoute`：只能走在走廊裡的路（自動選項的貼齊）；走廊沒接通時 null。
 *
 * 全部在遮罩的 px 上算（圖片長邊 ≤ 1024），不碰 DOM。
 */
import type { Rgba } from './mask';

/** 斜角一步的長度（照原作用 1.414） */
// biome-ignore lint/suspicious/noApproximativeNumericConstant: 照原作的數值
const DIAG = 1.414;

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

const edgeMaps = new WeakMap<Rgba, EdgeMap>();

/** 一張圖的梯度與花費（依 RGBA 物件快取：同一張圖重複用） */
export function buildEdgeMap(img: Rgba): EdgeMap {
  const hit = edgeMaps.get(img);
  if (hit) return hit;
  const W = img.width;
  const H = img.height;
  const px = img.data;
  const grad = new Uint8Array(W * H);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      let best = 0;
      for (let ch = 0; ch < 3; ch++) {
        const at = (j: number) => px[j * 4 + ch];
        const up = i - W;
        const dn = i + W;
        const sx =
          2 * at(i + 1) + at(up + 1) + at(dn + 1) - (2 * at(i - 1) + at(up - 1) + at(dn - 1));
        const sy = 2 * at(dn) + at(dn - 1) + at(dn + 1) - (2 * at(up) + at(up - 1) + at(up + 1));
        const v = (Math.abs(sx) + Math.abs(sy)) / 8;
        if (v > best) best = v;
      }
      grad[i] = best > 255 ? 255 : best;
    }
  }
  /* 每 3 個像素取一個做直方圖：97% 的像素在這以下＝滿分 */
  const hist = new Uint32Array(256);
  for (let i = 0; i < grad.length; i += 3) hist[grad[i]]++;
  const total = Math.ceil(grad.length / 3);
  let full = 24;
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= total * 0.97) {
      full = Math.max(24, v);
      break;
    }
  }
  const floor = Math.max(20, Math.round(full * 0.4));
  const cost = new Float32Array(256);
  for (let v = 0; v < 256; v++) {
    const t = v < floor ? 0 : Math.min(1, (v - floor) / Math.max(1, full - floor));
    cost[v] = 0.03 + (1 - t) * (1 - t);
  }
  const map: EdgeMap = { width: W, height: H, grad, cost, floor };
  edgeMaps.set(img, map);
  return map;
}

export interface Pt {
  x: number;
  y: number;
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
    if (this.size >= this.ids.length) {
      const ids = new Int32Array(this.ids.length * 2);
      const keys = new Float32Array(this.keys.length * 2);
      ids.set(this.ids);
      keys.set(this.keys);
      this.ids = ids;
      this.keys = keys;
    }
    let p = this.size++;
    while (p > 0) {
      const parent = (p - 1) >> 1;
      if (this.keys[parent] <= key) break;
      this.ids[p] = this.ids[parent];
      this.keys[p] = this.keys[parent];
      p = parent;
    }
    this.ids[p] = id;
    this.keys[p] = key;
  }
  /** 最小的 key（size > 0 時） */
  topKey(): number {
    return this.keys[0];
  }
  pop(): number {
    const top = this.ids[0];
    const n = --this.size;
    const lastId = this.ids[n];
    const lastKey = this.keys[n];
    let p = 0;
    for (;;) {
      let c = 2 * p + 1;
      if (c >= n) break;
      if (c + 1 < n && this.keys[c + 1] < this.keys[c]) c++;
      if (this.keys[c] >= lastKey) break;
      this.ids[p] = this.ids[c];
      this.keys[p] = this.keys[c];
      p = c;
    }
    this.ids[p] = lastId;
    this.keys[p] = lastKey;
    return top;
  }
}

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
  if (!wireScratch || wireScratch.n !== n)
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
  /** 以 (cx, cy) 為中心、半徑 reach 的圓裡的格子都可以走 */
  const stamp = (cx: number, cy: number) => {
    const x0 = Math.max(0, Math.floor(cx - reach));
    const x1 = Math.min(W - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - reach));
    const y1 = Math.min(H - 1, Math.ceil(cy + reach));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (d2 > r2) continue;
        const i = y * W + x;
        if (!inside[i]) {
          inside[i] = 1;
          near[i] = d2;
          touched.push(i);
        } else if (d2 < near[i]) near[i] = d2;
      }
  };
  const spacing = Math.max(1, reach / 3);
  for (let k = 0; k < guide.length; k++) {
    const p = guide[k];
    stamp(p.x, p.y);
    if (k > 0) {
      const q = guide[k - 1];
      const steps = Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) / spacing);
      for (let s = 1; s < steps; s++)
        stamp(q.x + ((p.x - q.x) * s) / steps, q.y + ((p.y - q.y) * s) / steps);
    }
  }
  stamp(a.x, a.y);
  stamp(b.x, b.y);
  const from = clampInt(a.y, 0, H - 1) * W + clampInt(a.x, 0, W - 1);
  const to = clampInt(b.y, 0, H - 1) * W + clampInt(b.x, 0, W - 1);
  heap.clear();
  dist[from] = 0;
  heap.push(from, 0);
  while (heap.size) {
    const key = heap.topKey();
    const i = heap.pop();
    if (key > dist[i]) continue;
    if (i === to) break;
    const ix = i % W;
    const iy = (i / W) | 0;
    const base = dist[i];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = ix + dx;
        const ny = iy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (!inside[j]) continue;
        const step = map.cost[map.grad[j]] * (dx && dy ? DIAG : 1) * (1 + (6 * near[j]) / r2);
        const nd = base + step;
        if (nd < dist[j]) {
          dist[j] = nd;
          prev[j] = i;
          heap.push(j, nd);
        }
      }
  }
  const out: Pt[] = [];
  if (Number.isFinite(dist[to])) {
    for (let i = to; i >= 0; i = prev[i]) out.push({ x: (i % W) + 0.5, y: ((i / W) | 0) + 0.5 });
    out.reverse();
  } else out.push({ x: a.x + 0.5, y: a.y + 0.5 }, { x: b.x + 0.5, y: b.y + 0.5 });
  for (const i of touched) {
    dist[i] = Number.POSITIVE_INFINITY;
    prev[i] = -1;
    inside[i] = 0;
    near[i] = 0;
  }
  return out;
}

/**
 * 游標附近 r（遮罩的 px）以內最明顯、最近的邊（整數像素）；附近只有紋理（梯度 < floor）時就是游標本身（四捨五入）。
 */
export function snapToEdge(map: EdgeMap, q: Pt, r: number): Pt {
  const W = map.width;
  const H = map.height;
  const cx = Math.round(q.x);
  const cy = Math.round(q.y);
  let best = 0;
  let bx = cx;
  let by = cy;
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx;
      const y = cy + dy;
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      const g = map.grad[y * W + x];
      if (g < map.floor) continue;
      const w = 1 - d / (r + 1);
      const s = g * w * w;
      if (s > best) {
        best = s;
        bx = x;
        by = y;
      }
    }
  return { x: clampInt(bx, 0, W - 1), y: clampInt(by, 0, H - 1) };
}

/* ---------- 外圈與走廊（自動選項的貼齊） ---------- */

const RING_DX = [1, 1, 0, -1, -1, -1, 0, 1];
const RING_DY = [0, 1, 1, 1, 0, -1, -1, -1];

/**
 * 二值圖（1＝在裡面）從 (sx, sy)（那一塊在逐行掃描時的第一個像素）開始沿外圈走一圈（Moore 鄰域，順時針），
 * 回傳經過的像素（整數座標，起點在第一個）。
 */
export function traceOutline(bin: Uint8Array, W: number, H: number, sx: number, sy: number): Pt[] {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && bin[y * W + x] === 1;
  const out: Pt[] = [{ x: sx, y: sy }];
  let x = sx;
  let y = sy;
  /* 從西邊（剛剛「來」的方向）開始，順時針找下一個在裡面的鄰居 */
  let back = 4;
  let firstStep = -1;
  const limit = 4 * (W + H) + (W * H) / 4;
  for (let guard = 0; guard < limit; guard++) {
    let k = 1;
    for (; k <= 8; k++) {
      const d = (back + k) % 8;
      if (on(x + RING_DX[d], y + RING_DY[d])) break;
    }
    if (k > 8) break;
    const d = (back + k) % 8;
    const nx = x + RING_DX[d];
    const ny = y + RING_DY[d];
    /* 回到起點、而且下一步和第一步相同：繞完一圈 */
    const id = ny * W + nx;
    if (firstStep < 0) firstStep = id;
    else if (x === sx && y === sy && id === firstStep) break;
    /* 新的「來」的方向：新位置看前一個檢查過（在外面）的格子 */
    const pd = (back + k - 1) % 8;
    const bx = x + RING_DX[pd];
    const by = y + RING_DY[pd];
    let nb = 0;
    for (let q = 0; q < 8; q++)
      if (nx + RING_DX[q] === bx && ny + RING_DY[q] === by) {
        nb = q;
        break;
      }
    x = nx;
    y = ny;
    back = nb;
    out.push({ x, y });
  }
  return out;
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
  const H = map.height;
  const x0 = Math.max(0, Math.min(a.x, b.x) - pad);
  const y0 = Math.max(0, Math.min(a.y, b.y) - pad);
  const x1 = Math.min(W, Math.max(a.x, b.x) + pad + 1);
  const y1 = Math.min(H, Math.max(a.y, b.y) + pad + 1);
  const w = x1 - x0;
  const h = y1 - y0;
  if (w <= 0 || h <= 0) return null;
  const n = w * h;
  const dist = new Float32Array(n).fill(Number.POSITIVE_INFINITY);
  const prev = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  const heap = new MinHeap();
  const from = (a.y - y0) * w + (a.x - x0);
  const to = (b.y - y0) * w + (b.x - x0);
  dist[from] = 0;
  heap.push(from, 0);
  while (heap.size) {
    const i = heap.pop();
    if (done[i]) continue;
    done[i] = 1;
    if (i === to) break;
    const ix = i % w;
    const iy = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = ix + dx;
        const ny = iy + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (done[j]) continue;
        const g = (y0 + ny) * W + x0 + nx;
        if (!corridor[g]) continue;
        const nd = dist[i] + map.cost[map.grad[g]] * (dx && dy ? DIAG : 1);
        if (nd < dist[j]) {
          dist[j] = nd;
          prev[j] = i;
          heap.push(j, nd);
        }
      }
  }
  if (!done[to]) return null;
  const out: Pt[] = [];
  for (let i = to; i >= 0; i = prev[i])
    out.push({ x: x0 + (i % w) + 0.5, y: y0 + ((i / w) | 0) + 0.5 });
  return out.reverse();
}

/** 一條路的平均花費（點是像素中心） */
export function routeCost(map: EdgeMap, pts: readonly Pt[]): number {
  if (!pts.length) return 0;
  let s = 0;
  for (const p of pts) {
    const x = Math.min(map.width - 1, Math.max(0, Math.floor(p.x)));
    const y = Math.min(map.height - 1, Math.max(0, Math.floor(p.y)));
    s += map.cost[map.grad[y * map.width + x]];
  }
  return s / pts.length;
}

/**
 * 三個剪影 → 立體（規格 3.2～3.5）。純函式：Worker、主執行緒、Node 都能跑，同樣的輸入結果相同。
 *
 * 1. 交集：三個方向都落在圖案裡的方塊才留下（少用一面時那一面不限制）。
 * 2. 補正：交集常常蓋不滿圖案（那一格的整條視線都被另外兩面擋掉）。每個缺的格子沿著視線找一顆「讓三面一致率的總和增加最多」的方塊補上。
 * 3. 接起來：先丟掉對任何一面都沒有貢獻的碎塊，再用最不影響剪影的路徑把分開的零件接成一塊，最後補實只有稜線相連的地方。
 * 4. 底座：在最低的方塊下面加一片（比立體寬），不影響剪影的計算。
 */
import { cellAlongRay, cellOnFace, FACE_IDS, type FaceId, type Masks } from './views';

export type BaseShape = 'none' | 'square' | 'round';
/** 補正時優先照顧哪一面（even＝三面一樣） */
export type Favour = 'even' | FaceId;

export interface SolidOptions {
  /** 每邊幾格 */
  size: number;
  repair: boolean;
  join: boolean;
  favour: Favour;
  base: BaseShape;
}

/** 格子的內容：0 空、1 立體、2 底座 */
export interface Volume {
  nx: number;
  ny: number;
  nz: number;
  cells: Uint8Array;
}

export interface SolidStats {
  /** 方塊數（不含底座） */
  blocks: number;
  /** 剛取交集時分成幾塊 */
  piecesBefore: number;
  /** 做完之後幾塊（不含底座） */
  pieces: number;
  /** 補正加了幾顆 */
  repaired: number;
  /** 丟掉的碎塊有幾顆 */
  dropped: number;
  /** 接起來加了幾顆 */
  bridged: number;
  /** 補實稜線加了幾顆 */
  sealed: number;
  /** 每一面的一致率（0～1；不用的面 null）：重疊 ÷ 聯集 */
  scores: Record<FaceId, number | null>;
}

export interface SolidResult {
  volume: Volume;
  stats: SolidStats;
  /** 三個方向實際看到的剪影（n × n；1＝有方塊） */
  shadows: Record<FaceId, Uint8Array>;
}

const perFace = <T>(make: (f: FaceId) => T): Record<FaceId, T> => ({
  front: make('front'),
  side: make('side'),
  top: make('top'),
});

/**
 * 三個方向的剪影：每一格的視線上有幾顆方塊（count）、還缺的圖案（missing＝1）、再放一顆就會露到圖案外面的格子（open＝1）；
 * 順便記重疊（inside）與溢出（spill），隨時知道一致率。不用的面 missing、open 都是 0。
 */
class Shadows {
  readonly used: FaceId[];
  readonly count: Record<FaceId, Uint16Array>;
  readonly missing: Record<FaceId, Uint8Array>;
  readonly open: Record<FaceId, Uint8Array>;
  /** 剪影的每一列、每一欄還缺幾格 */
  readonly rowGap: Record<FaceId, Uint16Array>;
  readonly colGap: Record<FaceId, Uint16Array>;
  readonly area: Record<FaceId, number>;
  readonly inside = perFace(() => 0);
  readonly spill = perFace(() => 0);

  constructor(
    readonly n: number,
    readonly masks: Masks,
  ) {
    this.used = FACE_IDS.filter((f) => masks[f]);
    this.count = perFace(() => new Uint16Array(n * n));
    this.missing = perFace((f) => Uint8Array.from(masks[f] ?? new Uint8Array(n * n)));
    this.open = perFace((f) => {
      const m = masks[f];
      return m ? Uint8Array.from(m, (v) => 1 - v) : new Uint8Array(n * n);
    });
    this.area = perFace(() => 0);
    this.rowGap = perFace(() => new Uint16Array(n));
    this.colGap = perFace(() => new Uint16Array(n));
    for (const f of this.used)
      this.missing[f].forEach((v, p) => {
        if (!v) return;
        this.area[f]++;
        this.rowGap[f][Math.floor(p / n)]++;
        this.colGap[f][p % n]++;
      });
  }

  shift(x: number, y: number, z: number, by: 1 | -1): void {
    for (const f of FACE_IDS) {
      const p = cellOnFace(f, this.n, x, y, z);
      const before = this.count[f][p];
      this.count[f][p] = before + by;
      const mask = this.masks[f];
      if (!mask || (by === 1 ? before !== 0 : before !== 1)) continue;
      const bare = by === 1 ? 0 : 1;
      if (mask[p]) {
        this.inside[f] += by;
        this.missing[f][p] = bare;
        this.rowGap[f][Math.floor(p / this.n)] -= by;
        this.colGap[f][p % this.n] -= by;
      } else {
        this.spill[f] += by;
        this.open[f][p] = bare;
      }
    }
  }

  /** 在這裡多一顆方塊時，圖案外面多露出幾格 */
  newSpill(x: number, y: number, z: number): number {
    const { n, open } = this;
    const row = (n - 1 - z) * n;
    return open.front[row + x] + open.side[row + y] + open.top[(n - 1 - y) * n + x];
  }

  score(f: FaceId): number | null {
    if (!this.masks[f]) return null;
    const union = this.area[f] + this.spill[f];
    return union ? this.inside[f] / union : 0;
  }
}

/** 六個鄰居：位移與「不能出界」的檢查用的軸、方向 */
const STEPS: readonly [0 | 1 | 2, 1 | -1][] = [
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [2, 1],
  [2, -1],
];

/** 標出每一塊（面相連才算同一塊）；label 從 1 起，回傳每一塊的方塊數 */
export function labelPieces(v: Volume, only = 0): { label: Int32Array; sizes: number[] } {
  const { nx, ny, nz, cells } = v;
  const span = [nx, ny, nz];
  const stride = [1, nx, nx * ny];
  const solid = (i: number) => (only ? cells[i] === only : cells[i] !== 0);
  const label = new Int32Array(cells.length);
  const queue = new Int32Array(cells.length);
  const sizes: number[] = [];
  for (let start = 0; start < cells.length; start++) {
    if (label[start] || !solid(start)) continue;
    const id = sizes.length + 1;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    label[start] = id;
    while (head < tail) {
      const u = queue[head++];
      for (const [axis, dir] of STEPS) {
        const at = Math.floor(u / stride[axis]) % span[axis];
        if (dir === 1 ? at === span[axis] - 1 : at === 0) continue;
        const w = u + dir * stride[axis];
        if (label[w] || !solid(w)) continue;
        label[w] = id;
        queue[tail++] = w;
      }
    }
    sizes.push(tail);
  }
  return { label, sizes };
}

/** 工作中的立體（n × n × n）與它的剪影 */
interface Work {
  n: number;
  vol: Volume;
  shadows: Shadows;
}

const indexOf = (n: number, x: number, y: number, z: number) => x + n * (y + n * z);

function fillCell(w: Work, x: number, y: number, z: number): boolean {
  const i = indexOf(w.n, x, y, z);
  if (w.vol.cells[i]) return false;
  w.vol.cells[i] = 1;
  w.shadows.shift(x, y, z, 1);
  return true;
}

/** 三個方向的交集 */
function carve(n: number, masks: Masks): Work {
  const w: Work = {
    n,
    vol: { nx: n, ny: n, nz: n, cells: new Uint8Array(n * n * n) },
    shadows: new Shadows(n, masks),
  };
  const { front, side, top } = masks;
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++) {
      if (side && !side[cellOnFace('side', n, 0, y, z)]) continue;
      for (let x = 0; x < n; x++) {
        if (front && !front[cellOnFace('front', n, x, y, z)]) continue;
        if (top && !top[cellOnFace('top', n, x, y, z)]) continue;
        fillCell(w, x, y, z);
      }
    }
  return w;
}

/** 碰到幾顆已經有的方塊（同樣好的位置選連得起來的） */
function contacts(w: Work, x: number, y: number, z: number): number {
  const { n } = w;
  const c = w.vol.cells;
  const i = indexOf(n, x, y, z);
  return (
    (x > 0 && c[i - 1] ? 1 : 0) +
    (x < n - 1 && c[i + 1] ? 1 : 0) +
    (y > 0 && c[i - n] ? 1 : 0) +
    (y < n - 1 && c[i + n] ? 1 : 0) +
    (z > 0 && c[i - n * n] ? 1 : 0) +
    (z < n - 1 && c[i + n * n] ? 1 : 0)
  );
}

/**
 * 補正：缺的每一格沿著視線找一顆最划算的方塊補上。
 *
 * 划算＝各面「離 100% 還差多少」的平方和會變小：補到缺的格子是好處，露到圖案外面是壞處，都用一致率的變化乘上那一面還差多少——
 * 已經比較不像的那一面，壞處也比較重，所以不會把誤差全部推給同一面。favour 那一面再加重。
 * 露出來的一格常常可以讓同一列（欄）的好幾個缺格共用（例如「一」要靠一道牆才立得起來），所以壞處照還缺幾格平分。
 * 先補「一顆同時補好兩面」這類最划算的，再補其他的。回傳加了幾顆。
 */
function fillGaps(w: Work, favour: Favour): number {
  const { n, shadows } = w;
  const care = perFace((f) => (f === favour ? 4 : 1));
  /** 目前補好一格的好處、多露出一格的壞處 */
  const gain = perFace(() => 0);
  const loss = perFace(() => 0);
  const weigh = () => {
    for (const f of shadows.used) {
      const union = shadows.area[f] + shadows.spill[f];
      const score = shadows.inside[f] / union;
      const k = care[f] * (1 - score + 0.02);
      gain[f] = k / union;
      loss[f] = (k * score) / (union + 1);
    }
  };
  let added = 0;
  for (const least of [1.2, 0.4, 0])
    for (const f of shadows.used) {
      const want = shadows.missing[f];
      for (let p = 0; p < want.length; p++) {
        if (!want[p]) continue;
        weigh();
        const floor = least * gain[f];
        /* 另外兩面露出來的一格，在這一面看是同一列還是同一欄 */
        const row1 = shadows.rowGap[f][Math.floor(p / n)];
        const col1 = shadows.colGap[f][p % n];
        const cost = {
          front: loss.front / (f === 'top' ? col1 : f === 'side' ? row1 : 1),
          side: loss.side / (f === 'side' ? 1 : row1),
          top: loss.top / (f === 'top' ? 1 : col1),
        };
        let best = floor;
        let pick: [number, number, number] | null = null;
        for (let d = 0; d < n; d++) {
          const [x, y, z] = cellAlongRay(f, n, p, d);
          const row = (n - 1 - z) * n;
          const over = (n - 1 - y) * n + x;
          const worth =
            shadows.missing.front[row + x] * gain.front -
            shadows.open.front[row + x] * cost.front +
            shadows.missing.side[row + y] * gain.side -
            shadows.open.side[row + y] * cost.side +
            shadows.missing.top[over] * gain.top -
            shadows.open.top[over] * cost.top;
          if (worth <= floor) continue;
          /* 一樣划算時選碰到比較多方塊的（之後少接幾座橋） */
          const v = worth + contacts(w, x, y, z) * gain[f] * 0.02;
          if (v > best) {
            best = v;
            pick = [x, y, z];
          }
        }
        if (pick && fillCell(w, ...pick)) added++;
      }
    }
  return added;
}

/** 對任何一面都沒有貢獻的碎塊（拿掉之後每一格圖案都還有別的方塊擋著）：從小的開始丟，最大的一塊一定留 */
function dropCrumbs(w: Work): number {
  const { label, sizes } = labelPieces(w.vol);
  if (sizes.length < 2) return 0;
  const { n } = w;
  const cellsOf = new Map<number, number[]>();
  const largest = sizes.indexOf(Math.max(...sizes)) + 1;
  for (let i = 0; i < label.length; i++) {
    const id = label[i];
    if (!id || id === largest) continue;
    const list = cellsOf.get(id);
    if (list) list.push(i);
    else cellsOf.set(id, [i]);
  }
  let dropped = 0;
  for (const [, cells] of [...cellsOf].sort((a, b) => a[1].length - b[1].length)) {
    const at = cells.map((i): [number, number, number] => [
      i % n,
      Math.floor(i / n) % n,
      Math.floor(i / (n * n)),
    ]);
    for (const c of at) w.shadows.shift(...c, -1);
    const needed = at.some((c) =>
      w.shadows.used.some((f) => {
        const p = cellOnFace(f, n, ...c);
        return w.shadows.masks[f]?.[p] && !w.shadows.count[f][p];
      }),
    );
    if (needed) for (const c of at) w.shadows.shift(...c, 1);
    else {
      for (const i of cells) w.vol.cells[i] = 0;
      dropped += cells.length;
    }
  }
  return dropped;
}

/** 經過一顆會露出圖案外面的方塊，等於多走幾步 */
const DETOUR = 9;

/**
 * 把分開的零件接成一塊：從每一塊同時往外擴（走過會露出來的地方要多花 DETOUR 步），
 * 在兩塊的範圍相接的地方找最便宜的橋，從便宜的開始一座一座搭到全部相連。回傳加了幾顆。
 */
function bridgePieces(w: Work): number {
  const { n, vol, shadows } = w;
  const { label, sizes } = labelPieces(vol);
  if (sizes.length < 2) return 0;
  const total = vol.cells.length;
  const stride = [1, n, n * n];
  const cost = new Uint16Array(total).fill(0xffff);
  /** 從哪一個鄰居走來的（STEPS 的第幾個；255＝零件本身） */
  const from = new Uint8Array(total).fill(255);
  const buckets: number[][] = Array.from({ length: DETOUR * 3 + 2 }, () => []);
  let waiting = 0;
  for (let i = 0; i < total; i++)
    if (vol.cells[i]) {
      cost[i] = 0;
      buckets[0].push(i);
      waiting++;
    }
  for (let d = 0; waiting > 0; d++) {
    const bucket = buckets[d % buckets.length];
    for (let u = bucket.pop(); u !== undefined; u = bucket.pop()) {
      waiting--;
      if (cost[u] !== d) continue;
      const x = u % n;
      const y = Math.floor(u / n) % n;
      const z = Math.floor(u / (n * n));
      for (let k = 0; k < 6; k++) {
        const [axis, dir] = STEPS[k];
        const next = (axis === 0 ? x : axis === 1 ? y : z) + dir;
        if (next < 0 || next >= n) continue;
        const v = u + dir * stride[axis];
        if (cost[v] <= d + 1) continue;
        const spill = shadows.newSpill(
          axis === 0 ? next : x,
          axis === 1 ? next : y,
          axis === 2 ? next : z,
        );
        const c = d + 1 + spill * DETOUR;
        if (c >= cost[v]) continue;
        cost[v] = c;
        from[v] = k;
        label[v] = label[u];
        buckets[c % buckets.length].push(v);
        waiting++;
      }
    }
  }
  /* 每一對零件之間最便宜的橋 */
  const spans = sizes.length + 1;
  const links = new Map<number, { price: number; a: number; b: number }>();
  for (let u = 0; u < total; u++)
    for (let axis = 0; axis < 3; axis++) {
      if (Math.floor(u / stride[axis]) % n === n - 1) continue;
      const v = u + stride[axis];
      if (label[u] === label[v]) continue;
      const key = Math.min(label[u], label[v]) * spans + Math.max(label[u], label[v]);
      const price = cost[u] + cost[v];
      const old = links.get(key);
      if (!old || price < old.price) links.set(key, { price, a: u, b: v });
    }
  const parent = Array.from({ length: spans }, (_, i) => i);
  const find = (i: number): number => {
    let r = i;
    while (parent[r] !== r) r = parent[r];
    parent[i] = r;
    return r;
  };
  let added = 0;
  const walk = (end: number) => {
    let u = end;
    while (from[u] !== 255) {
      if (fillCell(w, u % n, Math.floor(u / n) % n, Math.floor(u / (n * n)))) added++;
      const [axis, dir] = STEPS[from[u]];
      u -= dir * stride[axis];
    }
  };
  for (const { a, b } of [...links.values()].sort((p, q) => p.price - q.price)) {
    const ra = find(label[a]);
    const rb = find(label[b]);
    if (ra === rb) continue;
    parent[ra] = rb;
    walk(a);
    walk(b);
  }
  return added;
}

/** 兩顆方塊只有一條稜線相連（面沒有貼著）時補一顆：表面才是封閉的，印得出來。回傳加了幾顆 */
function sealEdges(w: Work): number {
  const { n, shadows } = w;
  const c = w.vol.cells;
  const stride = [1, n, n * n];
  const spillAt = (i: number) =>
    shadows.newSpill(i % n, Math.floor(i / n) % n, Math.floor(i / (n * n)));
  let added = 0;
  for (let round = 0; round < 20; round++) {
    let hits = 0;
    for (const [p, q] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      const [sp, sq] = [stride[p], stride[q]];
      const last = [n, n, n];
      last[p]--;
      last[q]--;
      for (let z = 0; z < last[2]; z++)
        for (let y = 0; y < last[1]; y++)
          for (let x = 0, i = n * (y + n * z); x < last[0]; x++, i++) {
            const main = c[i];
            /* 只有斜對角的兩顆有（或只有它們沒有） */
            if (main !== c[i + sp + sq] || c[i + sp] === main || c[i + sq] === main) continue;
            const [one, two] = main ? [i + sp, i + sq] : [i, i + sp + sq];
            /* 兩個空位選露出來比較少的 */
            const pick = spillAt(two) < spillAt(one) ? two : one;
            if (fillCell(w, pick % n, Math.floor(pick / n) % n, Math.floor(pick / (n * n)))) hits++;
          }
    }
    added += hits;
    if (!hits) break;
  }
  return added;
}

/** 底座：立體最低的方塊正下方加一片（方形或圓形），寬度比立體多一圈 */
function addBase(vol: Volume, shape: Exclude<BaseShape, 'none'>): Volume {
  const n = vol.nx;
  const first = vol.cells.indexOf(1);
  if (first < 0) return vol;
  const bottom = Math.floor(first / (n * n));
  const thick = Math.max(2, Math.round(n * 0.055));
  const rim = Math.max(2, Math.round(n * (shape === 'round' ? 0.16 : 0.08)));
  const wide = n + rim * 2;
  const tall = thick + (n - bottom);
  const cells = new Uint8Array(wide * wide * tall);
  for (let y = 0; y < wide; y++)
    for (let x = 0; x < wide; x++) {
      const away = Math.hypot(x + 0.5 - wide / 2, y + 0.5 - wide / 2);
      if (shape === 'round' && away > wide / 2) continue;
      for (let z = 0; z < thick; z++) cells[x + wide * (y + wide * z)] = 2;
    }
  for (let z = bottom; z < n; z++)
    for (let y = 0; y < n; y++) {
      const src = n * (y + n * z);
      cells.set(
        vol.cells.subarray(src, src + n),
        rim + wide * (y + rim + wide * (z - bottom + thick)),
      );
    }
  return { nx: wide, ny: wide, nz: tall, cells };
}

/** 三個剪影 → 立體。每一面的剪影是 size × size；至少要用兩面 */
export function buildSolid(masks: Masks, o: SolidOptions): SolidResult {
  const w = carve(o.size, masks);
  const piecesBefore = labelPieces(w.vol).sizes.length;
  const repaired = o.repair ? fillGaps(w, o.favour) : 0;
  const dropped = o.join ? dropCrumbs(w) : 0;
  const bridged = o.join ? bridgePieces(w) : 0;
  const sealed = o.join ? sealEdges(w) : 0;
  let blocks = 0;
  for (const v of w.vol.cells) blocks += v;
  const seen = (f: FaceId) => Uint8Array.from(w.shadows.count[f], (v) => (v ? 1 : 0));
  return {
    volume: o.base === 'none' || !blocks ? w.vol : addBase(w.vol, o.base),
    shadows: { front: seen('front'), side: seen('side'), top: seen('top') },
    stats: {
      blocks,
      piecesBefore,
      pieces: labelPieces(w.vol).sizes.length,
      repaired,
      dropped,
      bridged,
      sealed,
      scores: {
        front: w.shadows.score('front'),
        side: w.shadows.score('side'),
        top: w.shadows.score('top'),
      },
    },
  };
}

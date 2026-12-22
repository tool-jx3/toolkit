/**
 * 三個剪影 → 立體（規格 3.2～3.5）。純函式：Worker、主執行緒、Node 都能跑，同樣的輸入結果相同。
 *
 * 1. 交集：三個方向都落在圖案裡的方塊才留下（少用一面時那一面不限制）。
 * 2. 補正、接成一塊：交集常常蓋不滿圖案（那一格的整條視線都被另外兩面擋掉），也常常斷成好幾塊。從最大的一塊往外長，
 *    補缺的格子、接離開的零件（join.ts）；接起來關掉時只補格子（fillGaps），不管有沒有連著。
 * 3. 補到表面封閉：只有稜線相連的地方補一顆、包在裡面的空洞（含底座蓋住的）補滿。不論什麼設定都做，3D 列印才讀得進去。
 * 4. 裁到有方塊的範圍，要的話在下面墊一片底座；一致率與剪影照原本的格子算。
 */
import { Grower, gapRegions } from './join';
import { perFace, Shadows } from './shadows';
import { cellAlongRay, cellOnFace, type FaceId, type Masks } from './views';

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
  /** 做完之後幾塊（底座也算） */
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
  /** 每一面露在空的地方（不是貼著圖案的邊）的格數：連接、補上的部分看得到 */
  stray: Record<FaceId, number>;
  /** 補角碰角的地方（表面才封閉）時，每一面多露出幾格 */
  corners: Record<FaceId, number>;
}

export interface SolidResult {
  volume: Volume;
  stats: SolidStats;
  /** 三個方向實際看到的剪影（n × n；1＝有方塊） */
  shadows: Record<FaceId, Uint8Array>;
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
export function labelPieces(v: Volume): { label: Int32Array; sizes: number[] } {
  const { nx, ny, nz, cells } = v;
  const span = [nx, ny, nz];
  const stride = [1, nx, nx * ny];
  const label = new Int32Array(cells.length);
  const queue = new Int32Array(cells.length);
  const sizes: number[] = [];
  for (let start = 0; start < cells.length; start++) {
    if (label[start] || !cells[start]) continue;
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
        if (label[w] || !cells[w]) continue;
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

/** 每一塊有哪些方塊（從大到小） */
function piecesOf(vol: Volume): number[][] {
  const { label, sizes } = labelPieces(vol);
  const lists: number[][] = sizes.map(() => []);
  for (let i = 0; i < label.length; i++) if (label[i]) lists[label[i] - 1].push(i);
  return lists.sort((a, b) => b.length - a.length);
}

const spot = (n: number, i: number): [number, number, number] => [
  i % n,
  Math.floor(i / n) % n,
  Math.floor(i / (n * n)),
];

/** 對任何一面都沒有貢獻的碎塊（拿掉之後每一格圖案都還有別的方塊擋著）：從小的開始丟，最大的一塊一定留 */
function dropCrumbs(w: Work): number {
  const { n, shadows } = w;
  let dropped = 0;
  for (const cells of piecesOf(w.vol).slice(1).reverse()) {
    for (const i of cells) shadows.shift(...spot(n, i), -1);
    const needed = cells.some((i) => {
      const c = spot(n, i);
      return shadows.used.some((f) => shadows.missing[f][cellOnFace(f, n, ...c)]);
    });
    if (needed) for (const i of cells) shadows.shift(...spot(n, i), 1);
    else {
      for (const i of cells) w.vol.cells[i] = 0;
      dropped += cells.length;
    }
  }
  return dropped;
}

/** 補正與接起來的順序：先補哪一面、先接零件還是先補 */
interface Plan {
  faces: readonly FaceId[];
  joinFirst?: boolean;
}

/** 格數少的時候差一格就差很多，三種順序都做、選最像的；格數多時只做第一種 */
const PLANS: readonly Plan[] = [
  { faces: ['top', 'side', 'front'] },
  { faces: ['front', 'top', 'side'] },
  { faces: ['front', 'side', 'top'], joinFirst: true },
];
const FEW_CELLS = 48;

const careOf = (o: SolidOptions) => perFace((f) => (f === o.favour ? 4 : 1));

/** 三面沒有共同的方塊時從哪裡開始：對得上最多面的一格，一樣多時選靠近中間的 */
function firstCell({ n, shadows }: Work): number {
  const mid = (n - 1) / 2;
  let best = -1;
  let pick = 0;
  for (let i = 0; i < n * n * n; i++) {
    const c = spot(n, i);
    const hits = shadows.used.filter((f) => shadows.missing[f][cellOnFace(f, n, ...c)]).length;
    const worth = hits - Math.hypot(...c.map((v) => v - mid)) / (2 * n);
    if (worth > best) {
      best = worth;
      pick = i;
    }
  }
  return pick;
}

/** 接成一塊，順便補正（join.ts）：從最大的一塊長出去 */
function growWhole(w: Work, o: SolidOptions, plan: Plan) {
  const { n, shadows } = w;
  const pieces = piecesOf(w.vol);
  if (!pieces.length && !o.repair) return { dropped: 0, repaired: 0, bridged: 0 };
  const count = () => w.vol.cells.reduce((s, v) => s + v, 0);
  const grower = new Grower({
    n,
    cells: w.vol.cells,
    shadows,
    care: careOf(o),
  });
  if (pieces.length) grower.spread(pieces[0]);
  else grower.plant(firstCell(w));
  const patchAll = () => {
    const start = count();
    if (o.repair)
      for (const f of plan.faces) {
        grower.catchUp();
        for (const region of gapRegions(shadows.missing[f], n)) grower.patch(f, region);
      }
    return count() - start;
  };
  /* 先補缺的圖案：補出來的地方常常順便把離開的零件接上，少搭幾座橋；剩下的再接或丟，最後補一次接上之後才補得到的 */
  let repaired = plan.joinFirst ? 0 : patchAll();
  let dropped = 0;
  const start = count();
  grower.catchUp();
  for (const piece of pieces.slice(1))
    if (grower.settle(piece) === 'dropped') dropped += piece.length;
  const bridged = count() - (start - dropped);
  repaired += patchAll();
  return { dropped, repaired, bridged };
}

/**
 * 補到表面封閉：兩顆方塊只有一條稜線相連時補一顆（選露出來比較少的位置），包在裡面、外面看不到的空洞也補滿。
 * 補了可能又生出新的，做到沒有為止（每一輪都多幾顆，最多補到全滿）。回傳加了幾顆
 */
function sealSurface(w: Work): number {
  const { n, shadows } = w;
  const c = w.vol.cells;
  const stride = [1, n, n * n];
  const spillAt = (i: number) => shadows.newSpill(...spot(n, i));
  let added = 0;
  for (;;) {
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
            const pick = spillAt(two) < spillAt(one) ? two : one;
            if (fillCell(w, ...spot(n, pick))) hits++;
          }
    }
    for (const i of enclosed(w.vol)) if (fillCell(w, ...spot(n, i))) hits++;
    added += hits;
    if (!hits) return added;
  }
}

/** 從外面走不到的空格（包在立體裡面的洞） */
function enclosed({ nx, ny, nz, cells }: Volume): number[] {
  const span = [nx, ny, nz];
  const stride = [1, nx, nx * ny];
  const seen = new Uint8Array(cells.length);
  const queue: number[] = [];
  const visit = (i: number) => {
    if (seen[i] || cells[i]) return;
    seen[i] = 1;
    queue.push(i);
  };
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++)
        if (!x || !y || !z || x === nx - 1 || y === ny - 1 || z === nz - 1)
          visit(x + nx * (y + ny * z));
  for (let u = queue.pop(); u !== undefined; u = queue.pop())
    for (const [axis, dir] of STEPS) {
      const at = Math.floor(u / stride[axis]) % span[axis];
      if (dir === 1 ? at < span[axis] - 1 : at > 0) visit(u + dir * stride[axis]);
    }
  const out: number[] = [];
  for (let i = 0; i < cells.length; i++) if (!cells[i] && !seen[i]) out.push(i);
  return out;
}

/** 有方塊的範圍（最小的角、三邊的長） */
function extent({ nx, ny, nz, cells }: Volume): { min: number[]; size: number[] } {
  const min = [nx, ny, nz];
  const max = [-1, -1, -1];
  for (let z = 0, i = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++, i++)
        if (cells[i])
          [x, y, z].forEach((v, k) => {
            if (v < min[k]) min[k] = v;
            if (v > max[k]) max[k] = v;
          });
  return { min, size: max.map((v, k) => v - min[k] + 1) };
}

/** 裁到有方塊的範圍；有底座時墊在下面，比立體寬一圈，圓形的也蓋得住最低那一層的每一顆 */
function finish(vol: Volume, shape: BaseShape): Volume {
  const { min, size } = extent(vol);
  const long = Math.max(...size);
  const thick = shape === 'none' ? 0 : Math.max(2, Math.round(long * 0.055));
  const rim = shape === 'none' ? 0 : Math.max(2, Math.round(long * 0.08));
  const at = (x: number, y: number, z: number) =>
    vol.cells[x + min[0] + vol.nx * (y + min[1] + vol.ny * (z + min[2]))];
  const mid = [size[0] / 2, size[1] / 2];
  let side = [size[0] + rim * 2, size[1] + rim * 2];
  let radius = 0;
  if (shape === 'square') {
    const wide = Math.max(size[0], size[1]);
    side = size.slice(0, 2).map((v) => v + 2 * (rim + Math.floor((wide - v) / 2)));
  }
  if (shape === 'round') {
    /* 最低那一層離中心最遠的角，和左右前後的寬度加一圈，取大的 */
    radius = Math.max(size[0], size[1]) / 2 + rim;
    for (let y = 0; y < size[1]; y++)
      for (let x = 0; x < size[0]; x++)
        if (at(x, y, 0))
          radius = Math.max(
            radius,
            Math.hypot(Math.abs(x + 0.5 - mid[0]) + 0.5, Math.abs(y + 0.5 - mid[1]) + 0.5) + 1,
          );
    /* 剛好放得下這個圓的格子：最外面一排的中間還在圓裡就再往外一排 */
    side = [0, 1].map((k) => {
      let wide = size[k];
      while (Math.hypot(wide / 2 + 0.5, size[1 - k] % 2 ? 0 : 0.5) <= radius) wide += 2;
      return wide;
    });
  }
  const out: Volume = {
    nx: side[0],
    ny: side[1],
    nz: size[2] + thick,
    cells: new Uint8Array(side[0] * side[1] * (size[2] + thick)),
  };
  const [ox, oy] = [(side[0] - size[0]) / 2, (side[1] - size[1]) / 2];
  const put = (x: number, y: number, z: number, v: number) => {
    out.cells[x + out.nx * (y + out.ny * z)] = v;
  };
  for (let z = 0; z < thick; z++)
    for (let y = 0; y < out.ny; y++)
      for (let x = 0; x < out.nx; x++) {
        const away = Math.hypot(x + 0.5 - out.nx / 2, y + 0.5 - out.ny / 2);
        if (shape === 'square' || away <= radius) put(x, y, z, 2);
      }
  for (let z = 0; z < size[2]; z++)
    for (let y = 0; y < size[1]; y++)
      for (let x = 0; x < size[0]; x++) if (at(x, y, z)) put(x + ox, y + oy, z + thick, 1);
  return out;
}

/** 底座蓋住立體下面的孔，會包出新的空洞：也補滿。空洞的六個方向都有方塊擋著，三個剪影不變。回傳補了幾顆 */
function fillUnderBase(v: Volume): number {
  const holes = enclosed(v);
  for (const i of holes) v.cells[i] = 1;
  return holes.length;
}

/** 照 plan 做一次：交集 → 丟碎塊、補正、接起來 → 補到表面封閉 */
function shape(masks: Masks, o: SolidOptions, plan: Plan) {
  const w = carve(o.size, masks);
  const piecesBefore = labelPieces(w.vol).sizes.length;
  const work = () => {
    if (!o.join) return { repaired: o.repair ? fillGaps(w, o.favour) : 0, dropped: 0, bridged: 0 };
    const crumbs = dropCrumbs(w);
    const grown = growWhole(w, o, plan);
    return { ...grown, dropped: crumbs + grown.dropped };
  };
  const counts = work();
  const before = { ...w.shadows.spill };
  const sealed = sealSurface(w);
  const corners = perFace((f) => w.shadows.spill[f] - before[f]);
  return { w, piecesBefore, ...counts, sealed, corners };
}

/** 三個剪影 → 立體。每一面的剪影是 size × size；至少要用兩面 */
export function buildSolid(masks: Masks, o: SolidOptions): SolidResult {
  const plans = o.join && o.size <= FEW_CELLS ? PLANS : PLANS.slice(0, 1);
  const care = careOf(o);
  const { w, ...counts } = plans
    .map((plan) => shape(masks, o, plan))
    .reduce((a, b) => (b.w.shadows.regret(care) < a.w.shadows.regret(care) - 1e-12 ? b : a));
  const volume = w.vol.cells.includes(1) ? finish(w.vol, o.base) : w.vol;
  if (o.base !== 'none') counts.sealed += fillUnderBase(volume);
  let blocks = 0;
  for (const v of volume.cells) if (v === 1) blocks++;
  return {
    volume,
    shadows: perFace((f) => Uint8Array.from(w.shadows.count[f], (v) => (v ? 1 : 0))),
    stats: {
      ...counts,
      blocks,
      pieces: labelPieces(volume).sizes.length,
      scores: perFace((f) => w.shadows.score(f)),
      stray: perFace((f) => w.shadows.stray[f]),
    },
  };
}

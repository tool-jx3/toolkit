/**
 * 拼圖的切割（純函式）：把 W × H 的長方形切成好幾片，相鄰的兩片共用同一條邊（同一份曲線，所以一定密合）。
 * - 排列：方格（可以歪一點）或不規則（每一片是離它最近的區域，Voronoi）；
 * - 接縫：圓頭凸榫、尖角、波浪、直線；凸向哪一邊與形狀的歪斜由種子決定；
 * - 每條邊都檢查會不會撞到別的邊，會撞就把凸榫縮小，再不行就改直線。
 * 想法參考 weevilgenius/puzzle-generator（MIT）：點 → 分片 → 凸榫 → 幾何檢查；曲線與演算法是本站寫的。
 */
import { createRandom } from '@/core/timeline/random';

export type Vec = readonly [number, number];
/** 一段三次貝茲曲線（直線也用它）：控制點 1、控制點 2、終點 */
export type Curve = readonly [Vec, Vec, Vec];

export const LAYOUTS = ['grid', 'free'] as const;
export const TABS = ['round', 'point', 'wave', 'none'] as const;
export interface CutOptions {
  width: number;
  height: number;
  cols: number;
  rows: number;
  layout: (typeof LAYOUTS)[number];
  tab: (typeof TABS)[number];
  /** 0～100：交點與凸榫歪斜的程度 */
  jitter: number;
  /** 凸榫大小（%，100＝標準） */
  tabSize: number;
  seed: number;
}

export interface Edge {
  a: Vec;
  curves: Curve[];
  /** 兩側的片（外框只有一側） */
  left: number;
  right: number;
}
export interface Piece {
  /** A1、A2…（方格依列與欄；不規則依由上到下、由左到右的順序編號） */
  name: string;
  /** 外形（SVG 的 d，圖的 px） */
  d: string;
  /** 包住外形的範圍 */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 中心（不含凸榫） */
  cx: number;
  cy: number;
  neighbors: number[];
}
export interface Cut {
  width: number;
  height: number;
  pieces: Piece[];
  edges: Edge[];
  /** 所有內部的切線（SVG 的 d） */
  lines: string;
  /** 為了不撞到別的邊而改小或改直的接縫數 */
  adjusted: number;
}

const r2 = (v: number): number => Math.round(v * 100) / 100 || 0;
const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const len = (v: Vec): number => Math.hypot(v[0], v[1]);

/* ---------- 分片：每一片是一個凸多邊形，邊上記著對面是哪一片（-1＝外框） ---------- */

interface Cell {
  points: Vec[];
  /** 第 i 條邊（points[i] → points[i+1]）對面的片 */
  across: number[];
  site: Vec;
}

function gridCells(o: CutOptions, rnd: ReturnType<typeof createRandom>): Cell[] {
  const cw = o.width / o.cols;
  const ch = o.height / o.rows;
  const k = (o.jitter / 100) * 0.16;
  const v: Vec[][] = [];
  for (let r = 0; r <= o.rows; r++) {
    const row: Vec[] = [];
    for (let c = 0; c <= o.cols; c++) {
      const dx = rnd.signed() * k * cw;
      const dy = rnd.signed() * k * ch;
      row.push([c * cw + (c > 0 && c < o.cols ? dx : 0), r * ch + (r > 0 && r < o.rows ? dy : 0)]);
    }
    v.push(row);
  }
  const at = (r: number, c: number) =>
    r < 0 || c < 0 || r >= o.rows || c >= o.cols ? -1 : r * o.cols + c;
  const cells: Cell[] = [];
  for (let r = 0; r < o.rows; r++)
    for (let c = 0; c < o.cols; c++) {
      const p = [v[r]![c]!, v[r]![c + 1]!, v[r + 1]![c + 1]!, v[r + 1]![c]!];
      cells.push({
        points: p,
        across: [at(r - 1, c), at(r, c + 1), at(r + 1, c), at(r, c - 1)],
        site: [
          (p[0]![0] + p[1]![0] + p[2]![0] + p[3]![0]) / 4,
          (p[0]![1] + p[1]![1] + p[2]![1] + p[3]![1]) / 4,
        ],
      });
    }
  return cells;
}

/** 不規則：從長方形開始，和每個別的點的中垂線切一刀，留靠自己的那一半 */
function freeCells(o: CutOptions, rnd: ReturnType<typeof createRandom>): Cell[] {
  const cw = o.width / o.cols;
  const ch = o.height / o.rows;
  const k = 0.3 + (o.jitter / 100) * 0.55;
  let sites: Vec[] = [];
  for (let r = 0; r < o.rows; r++)
    for (let c = 0; c < o.cols; c++)
      sites.push([
        (c + 0.5 + (r % 2 ? 0.22 : -0.22) + rnd.signed() * k * 0.5) * cw,
        (r + 0.5 + rnd.signed() * k * 0.5) * ch,
      ]);
  const cellsOf = (s: Vec[]): Cell[] =>
    s.map((site, i) => {
      let pts: Vec[] = [
        [0, 0],
        [o.width, 0],
        [o.width, o.height],
        [0, o.height],
      ];
      let across = [-1, -1, -1, -1];
      for (let j = 0; j < s.length; j++) {
        if (j === i) continue;
        const other = s[j] as Vec;
        const n = sub(other, site);
        const m: Vec = [(site[0] + other[0]) / 2, (site[1] + other[1]) / 2];
        const side = pts.map((p) => (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]);
        if (side.every((v) => v <= 1e-9)) continue;
        const np: Vec[] = [];
        const na: number[] = [];
        for (let a = 0; a < pts.length; a++) {
          const b = (a + 1) % pts.length;
          const sa = side[a] as number;
          const sb = side[b] as number;
          const pa = pts[a] as Vec;
          const hit = () => add(pa, sub(pts[b] as Vec, pa), sa / (sa - sb));
          if (sa <= 0) {
            np.push(pa);
            na.push(across[a] as number);
            if (sb > 0) {
              np.push(hit());
              na.push(j);
            }
          } else if (sb <= 0) {
            np.push(hit());
            na.push(across[a] as number);
          }
        }
        pts = np;
        across = na;
      }
      /* 太短的邊（角落剛好相碰）併掉 */
      const keep = pts.map((p, a) => len(sub(pts[(a + 1) % pts.length] as Vec, p)) > 0.01);
      return {
        points: pts.filter((_, a) => keep[a]),
        across: across.filter((_, a) => keep[a]),
        site,
      };
    });
  /* 往每片的重心移一次，大小比較平均 */
  sites = cellsOf(sites).map((c) => {
    const g = centroid(c.points);
    return [(c.site[0] + g[0] * 2) / 3, (c.site[1] + g[1] * 2) / 3];
  });
  return cellsOf(sites);
}

function centroid(p: readonly Vec[]): Vec {
  let area = 0;
  let x = 0;
  let y = 0;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length] as Vec;
    const c = a[0] * b[1] - b[0] * a[1];
    area += c;
    x += (a[0] + b[0]) * c;
    y += (a[1] + b[1]) * c;
  });
  return area ? [x / (3 * area), y / (3 * area)] : (p[0] as Vec);
}

/** 點到線段的距離 */
function toSegment(p: Vec, a: Vec, b: Vec): number {
  const d = sub(b, a);
  const t = Math.max(
    0,
    Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)),
  );
  return len(sub(p, add(a, d, t)));
}

/* ---------- 接縫 ---------- */

type Local = readonly [number, number];
type LocalCurve = readonly [Local, Local, Local];

/**
 * 接縫的形狀：沿著邊的座標 t（0～1）與垂直的高度 h，都以邊長為單位；size 是凸榫相對邊長的倍率。
 * shift：凸榫往左右偏；lean：頭歪向一邊。
 */
function profile(tab: CutOptions['tab'], size: number, shift: number, lean: number): LocalCurve[] {
  const c = 0.5 + shift;
  const p = (t: number, h: number): Local => [c + (t + lean * h) * size, h * size];
  if (tab === 'round') {
    /* 肩膀微微下凹 → 收窄的頸 → 圓頭 → 對稱回來 */
    return [
      [[c * 0.45, 0], p(-0.2, -0.05), p(-0.11, 0.07)],
      [p(-0.06, 0.14), p(-0.22, 0.16), p(-0.17, 0.27)],
      [p(-0.12, 0.38), p(0.12, 0.38), p(0.17, 0.27)],
      [p(0.22, 0.16), p(0.06, 0.14), p(0.11, 0.07)],
      [p(0.2, -0.05), [1 - (1 - c) * 0.45, 0], [1, 0]],
    ];
  }
  if (tab === 'point') {
    const line = (a: Local, b: Local): LocalCurve => [
      [a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3],
      [a[0] + ((b[0] - a[0]) * 2) / 3, a[1] + ((b[1] - a[1]) * 2) / 3],
      b,
    ];
    const pts: Local[] = [[0, 0], p(-0.17, 0), p(-0.02, 0.27), p(0.17, 0), [1, 0]];
    return pts.slice(1).map((b, i) => line(pts[i] as Local, b));
  }
  if (tab === 'wave')
    return [
      [
        [0.2, 0.16 * size],
        [0.32 + shift, 0.2 * size],
        [c, 0],
      ],
      [
        [0.68 + shift, -0.2 * size],
        [0.8, -0.16 * size],
        [1, 0],
      ],
    ];
  return [
    [
      [1 / 3, 0],
      [2 / 3, 0],
      [1, 0],
    ],
  ];
}

function toWorld(a: Vec, b: Vec, local: readonly LocalCurve[], flip: boolean): Curve[] {
  const d = sub(b, a);
  const n: Vec = flip ? [d[1], -d[0]] : [-d[1], d[0]];
  const at = ([t, h]: Local): Vec => [a[0] + d[0] * t + n[0] * h, a[1] + d[1] * t + n[1] * h];
  return local.map(([p, q, r], i) => [at(p), at(q), i === local.length - 1 ? b : at(r)] as const);
}

/** 曲線取樣成折線（檢查相交、量範圍） */
export function flatten(a: Vec, curves: readonly Curve[], n = 6): Vec[] {
  const out: Vec[] = [a];
  let p0 = a;
  for (const [p1, p2, p3] of curves) {
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const w0 = u * u * u;
      const w1 = 3 * u * u * t;
      const w2 = 3 * u * t * t;
      const w3 = t * t * t;
      out.push([
        w0 * p0[0] + w1 * p1[0] + w2 * p2[0] + w3 * p3[0],
        w0 * p0[1] + w1 * p1[1] + w2 * p2[1] + w3 * p3[1],
      ]);
    }
    p0 = p3;
  }
  return out;
}

const cross = (o: Vec, a: Vec, b: Vec): number =>
  (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** 兩條折線有沒有相交（共用端點附近不算） */
export function crosses(p: readonly Vec[], q: readonly Vec[], eps: number): boolean {
  const ends = [p[0], p[p.length - 1]].filter((e): e is Vec =>
    [q[0], q[q.length - 1]].some((f) => e && f && len(sub(e, f)) < eps),
  );
  for (let i = 1; i < p.length; i++)
    for (let j = 1; j < q.length; j++) {
      const a = p[i - 1] as Vec;
      const b = p[i] as Vec;
      const c = q[j - 1] as Vec;
      const d = q[j] as Vec;
      if (cross(a, b, c) * cross(a, b, d) >= 0 || cross(c, d, a) * cross(c, d, b) >= 0) continue;
      if (ends.some((e) => Math.min(len(sub(a, e)), len(sub(b, e)), len(sub(c, e))) < eps))
        continue;
      return true;
    }
  return false;
}

const boxOf = (p: readonly Vec[]) => {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of p) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
};
const apart = (a: ReturnType<typeof boxOf>, b: ReturnType<typeof boxOf>): boolean =>
  a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0;

/* ---------- 組合 ---------- */

const curveD = (c: Curve): string =>
  `C${r2(c[0][0])} ${r2(c[0][1])} ${r2(c[1][0])} ${r2(c[1][1])} ${r2(c[2][0])} ${r2(c[2][1])}`;
const reversed = (e: Edge): { a: Vec; curves: Curve[] } => {
  const pts = [e.a, ...e.curves.map((c) => c[2])];
  return {
    a: pts[pts.length - 1] as Vec,
    curves: e.curves.map((c, i) => [c[1], c[0], pts[i] as Vec] as const).reverse(),
  };
};

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function cutPuzzle(o: CutOptions): Cut {
  const rnd = createRandom(`jigsaw:${o.seed}:${o.layout}`);
  const cells = o.layout === 'grid' ? gridCells(o, rnd) : freeCells(o, rnd);
  const inradius = cells.map((c) => {
    const g = centroid(c.points);
    return Math.min(
      ...c.points.map((p, i) => toSegment(g, p, c.points[(i + 1) % c.points.length] as Vec)),
    );
  });
  const mean = Math.sqrt((o.width * o.height) / cells.length);
  const edges: Edge[] = [];
  const plans: { local: (k: number) => LocalCurve[]; flip: boolean; b: Vec }[] = [];
  /** 片 → 依外框順序的邊 */
  const rings: { edge: number; back: boolean }[][] = cells.map(() => []);
  const index = new Map<string, number>();
  cells.forEach((cell, i) => {
    cell.points.forEach((a, k) => {
      const b = cell.points[(k + 1) % cell.points.length] as Vec;
      const j = cell.across[k] as number;
      const key = `${j}:${i}`;
      const seen = j >= 0 ? index.get(key) : undefined;
      if (seen !== undefined) {
        (rings[i] as { edge: number; back: boolean }[]).push({ edge: seen, back: true });
        return;
      }
      /* 對面那片已經處理過卻沒有這條邊（極短、被併掉）：當成直線自己留著 */
      const inner = j > i;
      const length = len(sub(b, a));
      /* 每條邊都抽同樣數量的亂數，改接縫的種類不影響排列 */
      const [flipR, shiftR, leanR, sizeR] = [rnd.next(), rnd.signed(), rnd.signed(), rnd.signed()];
      const jt = o.jitter / 100;
      const room = inner ? Math.min(inradius[i] as number, inradius[j] as number) : 0;
      const base = Math.min(1, (room * 2.1) / length) * (o.tabSize / 100) * (1 + sizeR * 0.12 * jt);
      const straight = !inner || o.tab === 'none' || length < mean * 0.3;
      const tab = straight ? 'none' : o.tab;
      const shift = shiftR * 0.09 * jt;
      const lean = leanR * 0.35 * jt;
      const local = (k: number) =>
        k > 0 ? profile(tab, base * k, shift, lean) : profile('none', 1, 0, 0);
      const flip = flipR < 0.5;
      if (inner) index.set(`${i}:${j}`, edges.length);
      (rings[i] as { edge: number; back: boolean }[]).push({ edge: edges.length, back: false });
      edges.push({ a, curves: toWorld(a, b, local(1), flip), left: i, right: inner ? j : -1 });
      plans.push({ local, flip, b });
    });
  });

  /* 撞到別的邊：縮小，最後改直線 */
  const flat = edges.map((e) => flatten(e.a, e.curves));
  const boxes = flat.map(boxOf);
  const eps = mean * 0.02;
  let adjusted = 0;
  for (const k of [0.75, 0.5, 0]) {
    const bad = new Set<number>();
    for (let i = 0; i < edges.length; i++)
      for (let j = i + 1; j < edges.length; j++) {
        if (apart(boxes[i]!, boxes[j]!)) continue;
        if (!crosses(flat[i]!, flat[j]!, eps)) continue;
        /* 比較短的那條改（長的有空間） */
        const li = len(sub(plans[i]!.b, edges[i]!.a));
        const lj = len(sub(plans[j]!.b, edges[j]!.a));
        const first = edges[i]!.right < 0 ? j : edges[j]!.right < 0 ? i : li < lj ? i : j;
        bad.add(first);
        if (k === 0 && edges[i]!.right >= 0 && edges[j]!.right >= 0) {
          bad.add(i);
          bad.add(j);
        }
      }
    if (!bad.size) break;
    for (const i of bad) {
      const e = edges[i] as Edge;
      const pl = plans[i]!;
      e.curves = toWorld(e.a, pl.b, pl.local(k), pl.flip);
      flat[i] = flatten(e.a, e.curves);
      boxes[i] = boxOf(flat[i]!);
    }
    adjusted = Math.max(adjusted, bad.size);
  }

  const order = cells.map((_, i) => i);
  if (o.layout === 'free') {
    const band = o.height / o.rows;
    order.sort(
      (a, b) =>
        Math.floor(cells[a]!.site[1] / band) - Math.floor(cells[b]!.site[1] / band) ||
        cells[a]!.site[0] - cells[b]!.site[0],
    );
  }
  const names: string[] = [];
  let row = -1;
  let col = 0;
  let prev = -1;
  for (const i of order) {
    const r =
      o.layout === 'grid'
        ? Math.floor(i / o.cols)
        : Math.min(o.rows - 1, Math.floor(cells[i]!.site[1] / (o.height / o.rows)));
    if (r !== prev) {
      row++;
      col = 0;
      prev = r;
    }
    names[i] = `${LETTERS[row % 26]}${++col}`;
  }

  const pieces = cells.map((cell, i): Piece => {
    let d = '';
    const all: Vec[] = [];
    const neighbors = new Set<number>();
    for (const { edge, back } of rings[i]!) {
      const e = edges[edge] as Edge;
      const other = e.left === i ? e.right : e.left;
      if (other >= 0) neighbors.add(other);
      const run = back ? reversed(e) : e;
      if (!d) d = `M${r2(run.a[0])} ${r2(run.a[1])}`;
      d += run.curves.map(curveD).join('');
      all.push(...flatten(run.a, run.curves));
    }
    const b = boxOf(all);
    const g = centroid(cell.points);
    return {
      name: names[i] as string,
      d: `${d}Z`,
      x: r2(b.x0),
      y: r2(b.y0),
      w: r2(b.x1 - b.x0),
      h: r2(b.y1 - b.y0),
      cx: r2(g[0]),
      cy: r2(g[1]),
      neighbors: [...neighbors].sort((x, y) => x - y),
    };
  });
  const lines = edges
    .filter((e) => e.right >= 0)
    .map((e) => `M${r2(e.a[0])} ${r2(e.a[1])}${e.curves.map(curveD).join('')}`)
    .join('');
  return { width: o.width, height: o.height, pieces, edges, lines, adjusted };
}

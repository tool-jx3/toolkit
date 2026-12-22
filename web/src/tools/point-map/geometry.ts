/**
 * 地點的外形（純計算）：外框的點、裡面的一點、點在不在裡面、線和外框的交點。
 * 橢圓用算式求交點，其他外形照多邊形算。
 */
import { type Point, pathBounds } from '@/core/path';
import { pointInPolygon } from '@/core/shapes';
import type { Doodle, Mark, Page, Place } from './model';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 橢圓、圓角取幾點（畫圖、判斷重疊用） */
const ARC_STEPS = 48;

const CORNERS: Partial<Record<Place['shape'], readonly (readonly [number, number])[]>> = {
  rect: [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ],
  hexagon: [
    [0.22, 0],
    [0.78, 0],
    [1, 0.5],
    [0.78, 1],
    [0.22, 1],
    [0, 0.5],
  ],
  octagon: [
    [0.2, 0],
    [0.8, 0],
    [1, 0.28],
    [1, 0.72],
    [0.8, 1],
    [0.2, 1],
    [0, 0.72],
    [0, 0.28],
  ],
  diamond: [
    [0.5, 0],
    [1, 0.5],
    [0.5, 1],
    [0, 0.5],
  ],
};

/** 圓角的半徑 */
export const roundRadius = (p: Pick<Place, 'w' | 'h'>): number => Math.min(p.w, p.h) * 0.28;

const cache = new WeakMap<Place, Point[]>();

/** 外框（順時針、不重複第一點） */
export function outlineOf(p: Place): Point[] {
  const hit = cache.get(p);
  if (hit) return hit;
  const out = buildOutline(p);
  cache.set(p, out);
  return out;
}

function buildOutline(p: Place): Point[] {
  const unit = p.shape === 'poly' && p.corners ? p.corners : CORNERS[p.shape];
  if (unit) return unit.map(([u, v]) => ({ x: p.x + u * p.w, y: p.y + v * p.h }));
  if (p.shape === 'ellipse')
    return Array.from({ length: ARC_STEPS }, (_, i) => {
      const t = (i / ARC_STEPS) * Math.PI * 2;
      return {
        x: p.x + (p.w / 2) * (1 + Math.cos(t)),
        y: p.y + (p.h / 2) * (1 + Math.sin(t)),
      };
    });
  /* 圓角矩形：四個角各四分之一圈 */
  const r = roundRadius(p);
  const n = ARC_STEPS / 6;
  const centers = [
    [p.x + p.w - r, p.y + r, -Math.PI / 2],
    [p.x + p.w - r, p.y + p.h - r, 0],
    [p.x + r, p.y + p.h - r, Math.PI / 2],
    [p.x + r, p.y + r, Math.PI],
  ];
  return centers.flatMap(([cx, cy, from]) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = from + (i / n) * (Math.PI / 2);
      return { x: cx + r * Math.cos(t), y: cy + r * Math.sin(t) };
    }),
  );
}

export const boxOf = (p: Place): Box => ({ x: p.x, y: p.y, w: p.w, h: p.h });

export const centerOf = (p: Box): Point => ({ x: p.x + p.w / 2, y: p.y + p.h / 2 });

export function contains(p: Place, q: Point): boolean {
  if (q.x < p.x || q.y < p.y || q.x > p.x + p.w || q.y > p.y + p.h) return false;
  if (p.shape === 'rect') return true;
  if (p.shape === 'ellipse') {
    const c = centerOf(p);
    return ((q.x - c.x) / (p.w / 2)) ** 2 + ((q.y - c.y) / (p.h / 2)) ** 2 <= 1;
  }
  return pointInPolygon(outlineOf(p), q.x, q.y);
}

/** 水平線 y 落在外形裡的每一段（左、右） */
function spansAt(p: Place, y: number): [number, number][] {
  const pts = outlineOf(p);
  const xs: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (a.y > y !== b.y > y) xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
  }
  xs.sort((m, n) => m - n);
  return Array.from({ length: xs.length >> 1 }, (_, i) => [xs[i * 2], xs[i * 2 + 1]]);
}

/** 其中最寬的一段 */
function widestSpan(p: Place, y: number): { x: number; w: number } | null {
  let best: { x: number; w: number } | null = null;
  for (const [l, r] of spansAt(p, y))
    if (!best || r - l > best.w) best = { x: (l + r) / 2, w: r - l };
  return best;
}

/**
 * 路線從這一點出發、名字以這一點為中心：外框的中心；凹的多邊形中心不在裡面時換成裡面最寬的那一帶的正中間
 * （一條一條水平線量寬度，和最寬的差不到 8% 的算同一帶）。
 */
export function anchorOf(p: Place): Point {
  const c = centerOf(p);
  if (p.shape !== 'poly' || contains(p, c)) return c;
  const rows = Array.from({ length: 23 }, (_, i) => {
    const y = p.y + (p.h * (i + 1)) / 24 + 0.01;
    return { y, span: widestSpan(p, y) };
  });
  const most = Math.max(...rows.map((r) => r.span?.w ?? 0));
  const band = rows.filter((r) => r.span && r.span.w >= most * 0.92);
  const mid = band[band.length >> 1];
  return mid?.span ? { x: mid.span.x, y: mid.y } : c;
}

/** 名字可以用多寬多高（以 anchorOf 為中心） */
export function textRoom(p: Place): { w: number; h: number } {
  const k: Record<Place['shape'], [number, number]> = {
    rect: [0.9, 0.86],
    round: [0.86, 0.84],
    ellipse: [0.76, 0.66],
    hexagon: [0.78, 0.76],
    octagon: [0.86, 0.72],
    diamond: [0.6, 0.5],
    poly: [0.86, 0.6],
  };
  const [kw, kh] = k[p.shape];
  const w = p.shape === 'poly' ? (widestSpan(p, anchorOf(p).y)?.w ?? p.w) : p.w;
  return { w: w * kw, h: p.h * kh };
}

/** 線段 q→r 和外框的交點：在線段上的比例（0～1，由小到大） */
export function crossings(p: Place, q: Point, r: Point): number[] {
  const dx = r.x - q.x;
  const dy = r.y - q.y;
  const out: number[] = [];
  if (p.shape === 'ellipse') {
    const c = centerOf(p);
    const rx = p.w / 2;
    const ry = p.h / 2;
    const fx = (q.x - c.x) / rx;
    const fy = (q.y - c.y) / ry;
    const gx = dx / rx;
    const gy = dy / ry;
    const A = gx * gx + gy * gy;
    const B = 2 * (fx * gx + fy * gy);
    const C = fx * fx + fy * fy - 1;
    const disc = B * B - 4 * A * C;
    if (A > 0 && disc >= 0) {
      const s = Math.sqrt(disc);
      for (const t of [(-B - s) / (2 * A), (-B + s) / (2 * A)]) if (t >= 0 && t <= 1) out.push(t);
    }
    return out;
  }
  const pts = outlineOf(p);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-9) continue;
    const t = ((a.x - q.x) * ey - (a.y - q.y) * ex) / det;
    const u = ((a.x - q.x) * dy - (a.y - q.y) * dx) / det;
    /* 正好穿過角落時兩邊都算到同一點：u 的右端不算，只算一次 */
    if (t >= 0 && t <= 1 && u >= 0 && u < 1) out.push(t);
  }
  return out.sort((m, n) => m - n);
}

/* ---------- 方框 ---------- */

export const grow = (b: Box, by: number): Box => ({
  x: b.x - by,
  y: b.y - by,
  w: b.w + by * 2,
  h: b.h + by * 2,
});

export const boxesTouch = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function overlapArea(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

export function unionBox(list: readonly Box[]): Box | null {
  if (!list.length) return null;
  const x = Math.min(...list.map((b) => b.x));
  const y = Math.min(...list.map((b) => b.y));
  return {
    x,
    y,
    w: Math.max(...list.map((b) => b.x + b.w)) - x,
    h: Math.max(...list.map((b) => b.y + b.h)) - y,
  };
}

/** 方框有多少比例（0～1）在外形裡：一條一條水平線量裡面那幾段有多長 */
export function shareInside(p: Place, b: Box): number {
  if (!boxesTouch(boxOf(p), b)) return 0;
  const rows = 40;
  let sum = 0;
  for (let i = 0; i < rows; i++)
    for (const [l, r] of spansAt(p, b.y + ((i + 0.5) / rows) * b.h))
      sum += Math.max(0, Math.min(r, b.x + b.w) - Math.max(l, b.x));
  return sum / (rows * b.w);
}

/** 線段有沒有穿過方框（碰到邊不算） */
export function segmentHitsBox(q: Point, r: Point, b: Box): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = r.x - q.x;
  const dy = r.y - q.y;
  for (const [d, lo, hi] of [
    [dx, b.x - q.x, b.x + b.w - q.x],
    [dy, b.y - q.y, b.y + b.h - q.y],
  ]) {
    if (Math.abs(d) < 1e-9) {
      if (lo >= 0 || hi <= 0) return false;
      continue;
    }
    const m = Math.min(lo / d, hi / d);
    const n = Math.max(lo / d, hi / d);
    t0 = Math.max(t0, m);
    t1 = Math.min(t1, n);
    if (t0 >= t1) return false;
  }
  return true;
}

/* ---------- 符號、塗鴉 ---------- */

export const markBox = (m: Pick<Mark, 'x' | 'y' | 'size'>): Box => ({
  x: m.x - m.size / 2,
  y: m.y - m.size / 2,
  w: m.size,
  h: m.size,
});

export const doodlePoints = (d: Pick<Doodle, 'pts'>): Point[] => {
  const out: Point[] = [];
  for (let i = 0; i + 1 < d.pts.length; i += 2) out.push({ x: d.pts[i], y: d.pts[i + 1] });
  return out;
};

/** 沿著整條線等距取的點：每一點代表一樣長的一段，數點數就是量長度（不看存了哪幾個轉折點） */
export function strokeSamples(d: Pick<Doodle, 'pts'>): Point[] {
  const pts = doodlePoints(d);
  const legs = pts.slice(1).map((q, i) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y));
  const total = legs.reduce((s, v) => s + v, 0);
  if (!total) return pts.slice(0, 1);
  const n = Math.min(400, Math.max(24, Math.ceil(total / 6)));
  const out: Point[] = [];
  let leg = 0;
  let passed = 0;
  for (let k = 0; k < n; k++) {
    const at = ((k + 0.5) / n) * total;
    while (leg < legs.length - 1 && passed + legs[leg] < at) passed += legs[leg++];
    const t = legs[leg] ? (at - passed) / legs[leg] : 0;
    const [q, r] = [pts[leg], pts[leg + 1]];
    out.push({ x: q.x + (r.x - q.x) * t, y: q.y + (r.y - q.y) * t });
  }
  return out;
}

export function doodleBox(d: Doodle): Box {
  const b = pathBounds(doodlePoints(d));
  return grow({ x: b.x, y: b.y, w: b.w, h: b.h }, d.width / 2);
}

/** 點到折線的距離 */
export function distanceToPath(pts: readonly Point[], q: Point): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[Math.min(i + 1, pts.length - 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = dx * dx + dy * dy;
    const t = L > 0 ? Math.min(1, Math.max(0, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L)) : 0;
    best = Math.min(best, Math.hypot(a.x + dx * t - q.x, a.y + dy * t - q.y));
  }
  return best;
}

/** 手繪的線留下需要的點（Douglas–Peucker），存成整數 */
export function simplify(pts: readonly Point[], tolerance: number): Point[] {
  if (pts.length < 3) return [...pts];
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop() as [number, number];
    let far = -1;
    let worst = tolerance;
    for (let k = i + 1; k < j; k++) {
      const d = distanceToPath([pts[i], pts[j]], pts[k]);
      if (d > worst) {
        worst = d;
        far = k;
      }
    }
    if (far < 0) continue;
    keep[far] = 1;
    stack.push([i, far], [far, j]);
  }
  return pts.filter((_, i) => keep[i]);
}

/* ---------- 多邊形 ---------- */

/** 頁上的點 → 外框＋0～1 的角（多邊形） */
export function cornersToPlace(
  pts: readonly Point[],
): Pick<Place, 'x' | 'y' | 'w' | 'h' | 'corners'> {
  const b = pathBounds(pts);
  const w = Math.max(1, b.w);
  const h = Math.max(1, b.h);
  return {
    x: b.x,
    y: b.y,
    w,
    h,
    corners: pts.map((p) => [(p.x - b.x) / w, (p.y - b.y) / h]),
  };
}

/** 一頁用到的範圍（地點、符號、塗鴉、背景圖；沒有東西時 null）。路線與標示另外加 */
export function pageBox(page: Page): Box | null {
  const list: Box[] = [
    ...page.places.map(boxOf),
    ...page.marks.map(markBox),
    ...page.doodles.map(doodleBox),
  ];
  const b = page.backdrop;
  if (b) {
    /* 背景圖只畫在紙裡：算看得到的部分 */
    const x = Math.max(0, b.x);
    const y = Math.max(0, b.y);
    const w = Math.min(page.w, b.x + b.image.width * b.scale) - x;
    const h = Math.min(page.h, b.y + b.image.height * b.scale) - y;
    if (w > 0 && h > 0) list.push({ x, y, w, h });
  }
  return unionBox(list);
}

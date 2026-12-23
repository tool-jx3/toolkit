/** 把窗戶切成一片一片的玻璃（純計算）。多邊形的座標是圖的 px */
import { createRandom, type Pt } from '@/core/vector/kit';

export type { Pt };
export interface Tile {
  pts: Pt[];
  /** 哪一種玻璃：從第幾組顏色挑（見 draw.ts 的 pick） */
  zone: Zone;
  /** 0～1，同一種裡面的先後（放射、上下的漸變用） */
  tone: number;
  /** 圓片與花瓣排在底下那一片的上面 */
  over?: boolean;
}
export type Zone =
  | 'glass'
  | 'border'
  | 'corner'
  | 'gem'
  | 'petal'
  | 'sky'
  | 'sun'
  | 'hill'
  | 'water'
  | 'lead';

export const WINDOWS = [
  'gothic',
  'round',
  'arch',
  'rect',
  'oval',
  'double',
  'triple',
  'diamond',
] as const;
export type WindowId = (typeof WINDOWS)[number];
export const LAYOUTS = [
  'mosaic',
  'shard',
  'rose',
  'lattice',
  'scale',
  'rays',
  'dawn',
  'sea',
  'picture',
] as const;
export type LayoutId = (typeof LAYOUTS)[number];

const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const polar = (cx: number, cy: number, r: number, a: number): Pt => [
  cx + Math.cos(a) * r,
  cy + Math.sin(a) * r,
];
export const centerOf = (pts: readonly Pt[]): Pt => {
  let [x, y] = [0, 0];
  for (const p of pts) {
    x += p[0];
    y += p[1];
  }
  return [x / pts.length, y / pts.length];
};
export function inside([x, y]: Pt, pts: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = [pts[i]!, pts[j]!];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
      hit = !hit;
  }
  return hit;
}

/* ---------- 窗戶的外框 ---------- */

const arc = (cx: number, cy: number, r: number, a: number, b: number, n = 24): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => polar(cx, cy, r, lerp(a, b, i / n)));
/** 尖拱：兩段圓弧在上面碰頭 */
function gothic(x: number, y: number, w: number, h: number): Pt[] {
  /* 圓心在對邊往外一點，尖頂的高度是寬的 1.02 倍；窗太矮就壓扁 */
  const top = Math.min(h * 0.62, w * 1.02);
  const half = w / 2;
  const r = (half * half + top * top) / (2 * half);
  const a = Math.atan2(top, r - half);
  const base = y + top;
  const left = arc(x + r, base, r, Math.PI, Math.PI + a);
  const right = arc(x + w - r, base, r, -a, 0);
  return [[x, y + h], ...left, ...right.slice(1), [x + w, y + h]];
}
function round(x: number, y: number, w: number, h: number): Pt[] {
  const r = Math.min(w / 2, h);
  return [[x, y + h], ...arc(x + w / 2, y + r, w / 2, Math.PI, TAU, 40), [x + w, y + h]];
}
/** 每一扇窗的外框；m 是離圖邊的距離 */
export function outlines(id: WindowId, w: number, h: number, m: number): Pt[][] {
  const [x, y, W, H] = [m, m, w - m * 2, h - m * 2];
  switch (id) {
    case 'gothic':
      return [gothic(x, y, W, H)];
    case 'arch':
      return [round(x, y, W, H)];
    case 'rect':
      return [
        [
          [x, y],
          [x + W, y],
          [x + W, y + H],
          [x, y + H],
        ],
      ];
    case 'round':
      return [arc(w / 2, h / 2, Math.min(W, H) / 2, 0, TAU, 96).slice(1)];
    case 'oval':
      return [
        Array.from(
          { length: 96 },
          (_, i): Pt => [
            w / 2 + (Math.cos((i / 96) * TAU) * W) / 2,
            h / 2 + (Math.sin((i / 96) * TAU) * H) / 2,
          ],
        ),
      ];
    case 'diamond':
      return [
        [
          [w / 2, y],
          [x + W, h / 2],
          [w / 2, y + H],
          [x, h / 2],
        ],
      ];
    case 'double': {
      const gap = W * 0.05;
      const half = (W - gap) / 2;
      const r = Math.min(W * 0.27, H * 0.24);
      const top = y + r * 1.5;
      return [
        gothic(x, top, half, y + H - top),
        gothic(x + half + gap, top, half, y + H - top),
        arc(w / 2, y + r, r, 0, TAU, 72).slice(1),
      ];
    }
    case 'triple': {
      const gap = W * 0.035;
      const side = (W - gap * 2) * 0.3;
      const mid = W - gap * 2 - side * 2;
      return [
        gothic(x, y + H * 0.16, side, H * 0.84),
        gothic(x + side + gap, y, mid, H),
        gothic(x + side + mid + gap * 2, y + H * 0.16, side, H * 0.84),
      ];
    }
  }
}
export const boxOf = (pts: readonly Pt[]) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};
/** 沿著外框平均取點 */
function walk(pts: readonly Pt[], count: number): Pt[] {
  const ring = [...pts, pts[0]!];
  const steps = ring.slice(1).map((p, i) => Math.hypot(p[0] - ring[i]![0], p[1] - ring[i]![1]));
  const total = steps.reduce((a, v) => a + v, 0);
  const out: Pt[] = [];
  let i = 0;
  let before = 0;
  for (let k = 0; k < count; k++) {
    const want = (k / count) * total;
    while (i < steps.length - 1 && before + steps[i]! < want) before += steps[i++]!;
    const t = steps[i] ? (want - before) / steps[i]! : 0;
    out.push([lerp(ring[i]![0], ring[i + 1]![0], t), lerp(ring[i]![1], ring[i + 1]![1], t)]);
  }
  return out;
}
/** 往內縮（每條邊平移再求交點；轉角太尖就截短） */
export function inset(pts: readonly Pt[], d: number): Pt[] {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[(i + 1) % pts.length]!];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const turn = area > 0 ? 1 : -1;
  const n = pts.length;
  return pts.map((p, i): Pt => {
    const [a, b] = [pts[(i + n - 1) % n]!, pts[(i + 1) % n]!];
    const norm = (u: Pt, v: Pt): Pt => {
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
      return [(-(v[1] - u[1]) / l) * turn, ((v[0] - u[0]) / l) * turn];
    };
    const [m, k] = [norm(a, p), norm(p, b)];
    const s: Pt = [m[0] + k[0], m[1] + k[1]];
    const len = Math.hypot(...s) || 1;
    const far = Math.min(2.2, 2 / Math.max(0.5, len)) * d;
    return [p[0] + (s[0] / len) * far, p[1] + (s[1] / len) * far];
  });
}
/** 外圈一條窄窄的玻璃 */
export function borderTiles(pts: readonly Pt[], band: number): Tile[] {
  const steps = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  });
  const total = steps.reduce((a, v) => a + v, 0);
  const n = Math.max(8, Math.round(total / (band * 2.6) / 2) * 2);
  /* 外框的轉角也要留住，不然會切掉角 */
  const outer = walk(pts, n * 6);
  const inner = inset(pts, band);
  const near = (p: Pt): Pt => {
    let best = inner[0]!;
    let score = Number.POSITIVE_INFINITY;
    for (let i = 0; i < inner.length; i++) {
      const [a, b] = [inner[i]!, inner[(i + 1) % inner.length]!];
      const [vx, vy] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(
        0,
        Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1)),
      );
      const q: Pt = [a[0] + vx * t, a[1] + vy * t];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < score) [best, score] = [q, d];
    }
    return best;
  };
  return Array.from({ length: n }, (_, i): Tile => {
    const run = Array.from({ length: 7 }, (_, k) => outer[(i * 6 + k) % outer.length]!);
    return {
      pts: [...run, ...run.map(near).reverse()],
      zone: i % 2 ? 'corner' : 'border',
      tone: i / n,
    };
  });
}

/* ---------- 切法 ---------- */

/** 用一條線切掉多邊形的一邊：留下離 a 比較近的那一半（k 是左右的壓縮） */
function cut(poly: Pt[], a: Pt, b: Pt, k: number): Pt[] {
  const nx = (b[0] - a[0]) * k * k;
  const ny = b[1] - a[1];
  const c = (nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2;
  const side = (p: Pt) => p[0] * nx + p[1] * ny - c;
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const [p, q] = [poly[i]!, poly[(i + 1) % poly.length]!];
    const [s, t] = [side(p), side(q)];
    if (s <= 0) out.push(p);
    if (s < 0 !== t < 0 && s !== t) {
      const u = s / (s - t);
      out.push([lerp(p[0], q[0], u), lerp(p[1], q[1], u)]);
    }
  }
  return out;
}
/** 離哪個點最近就歸誰；squash < 1 讓格子變成直長的碎片 */
export function voronoi(
  sites: readonly Pt[],
  box: { x: number; y: number; w: number; h: number },
  squash = 1,
): Pt[][] {
  const far = (a: Pt, b: Pt) => Math.hypot((a[0] - b[0]) * squash, a[1] - b[1]);
  return sites.map((s, i) => {
    let poly: Pt[] = [
      [box.x, box.y],
      [box.x + box.w, box.y],
      [box.x + box.w, box.y + box.h],
      [box.x, box.y + box.h],
    ];
    const order = sites
      .map((q, j) => ({ j, d: far(s, q) }))
      .filter((q) => q.j !== i && q.d > 1e-6)
      .sort((a, b) => a.d - b.d);
    let reach = Math.max(...poly.map((p) => far(s, p)));
    for (const { j, d } of order) {
      if (d > reach * 2) break;
      poly = cut(poly, s, sites[j]!, squash);
      if (poly.length < 3) return [];
      reach = Math.max(...poly.map((p) => far(s, p)));
    }
    return poly;
  });
}
type Box = { x: number; y: number; w: number; h: number };
function scatter(box: Box, count: number, seed: string, even: number, squash = 1): Pt[][] {
  const r = createRandom(seed);
  let sites = Array.from(
    { length: count },
    (): Pt => [r.range(box.x, box.x + box.w), r.range(box.y, box.y + box.h)],
  );
  let cells = voronoi(sites, box, squash);
  for (let i = 0; i < Math.round(even / 25); i++) {
    sites = cells.map((c, k) => (c.length ? centerOf(c) : sites[k]!));
    cells = voronoi(sites, box, squash);
  }
  return cells.filter((c) => c.length > 2);
}
/** 圓環的一格 */
const wedge = (cx: number, cy: number, r0: number, r1: number, a: number, b: number): Pt[] => {
  const n = Math.max(2, Math.ceil(Math.abs(b - a) / 0.12));
  return [...arc(cx, cy, r1, a, b, n), ...(r0 > 0.5 ? arc(cx, cy, r0, b, a, n) : [[cx, cy] as Pt])];
};
const disc = (cx: number, cy: number, r: number, n = 28): Pt[] =>
  arc(cx, cy, r, 0, TAU, n).slice(1);

function rose(
  cx: number,
  cy: number,
  radius: number,
  petals: number,
  rings: number,
  seed: string,
): Tile[] {
  const r = createRandom(seed);
  const out: Tile[] = [];
  const kinds = Array.from({ length: rings }, (_, i) =>
    i === 0 ? 'petal' : r.pick(['wedge', 'gem', 'petal', 'wedge', 'point'] as const),
  );
  const core = radius * r.range(0.1, 0.16);
  const weight = kinds.map((k) => (k === 'wedge' ? 0.7 : k === 'gem' ? 0.8 : 1.15));
  const sum = weight.reduce((a, v) => a + v, 0);
  let from = core;
  out.push({ pts: disc(cx, cy, core), zone: 'gem', tone: 0 });
  kinds.forEach((kind, ring) => {
    const to = from + ((radius - core) * weight[ring]!) / sum;
    const n = petals * (ring >= 3 || (kind === 'wedge' && ring > 1) ? 2 : 1);
    const turn = (ring % 2 ? Math.PI / n : 0) - Math.PI / 2;
    const tone = (ring + 1) / (rings + 1);
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * TAU;
      const half = Math.PI / n;
      const mid = (from + to) / 2;
      if (kind === 'wedge') {
        out.push({
          pts: wedge(cx, cy, from, to, a - half, a + half),
          zone: i % 2 ? 'glass' : 'petal',
          tone,
        });
        continue;
      }
      /* 底下一片，上面疊花瓣或圓片 */
      out.push({ pts: wedge(cx, cy, from, to, a, a + half * 2), zone: 'glass', tone });
      if (kind === 'gem') {
        const s = Math.min((to - from) * 0.4, mid * Math.sin(half) * 0.8);
        out.push({ pts: disc(...polar(cx, cy, mid, a), s), zone: 'gem', tone, over: true });
      } else {
        const wide = Math.min(half * 0.92, 0.5);
        const pts: Pt[] = [];
        for (let k = 0; k <= 24; k++) {
          const u = k / 12;
          const t = u <= 1 ? u : 2 - u;
          const side = u <= 1 ? 1 : -1;
          const bulge =
            kind === 'petal' ? Math.sin(t ** 0.8 * Math.PI) ** 0.8 : 1 - Math.abs(t * 2 - 1);
          pts.push(polar(cx, cy, lerp(from, to, 0.04 + t * 0.92), a + side * wide * bulge));
        }
        out.push({ pts, zone: 'petal', tone, over: true });
      }
    }
    from = to;
  });
  return out;
}
/** 往四個角落補滿 */
function around(
  cx: number,
  cy: number,
  radius: number,
  box: Box,
  count: number,
  seed: string,
): Tile[] {
  return scatter(box, count, seed, 50).map((pts): Tile => {
    const c = centerOf(pts);
    return {
      pts,
      zone: 'glass',
      tone: Math.min(1, Math.hypot(c[0] - cx, c[1] - cy) / (radius * 1.6)),
    };
  });
}
function lattice(box: Box, count: number): Tile[] {
  const s = Math.sqrt((box.w * box.h) / Math.max(4, count) / 1.5);
  const [w, h] = [s, s * 1.5];
  const out: Tile[] = [];
  const cols = Math.ceil(box.w / w) + 1;
  const rows = Math.ceil(box.h / (h / 2)) + 1;
  const x0 = box.x + box.w / 2 - Math.round(cols / 2) * w;
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++) {
      const [x, y] = [x0 + (c + (r % 2 ? 0.5 : 0)) * w, box.y + (r * h) / 2];
      out.push({
        pts: [
          [x, y - h / 2],
          [x + w / 2, y],
          [x, y + h / 2],
          [x - w / 2, y],
        ],
        zone: (r + c * 2) % 6 === 0 ? 'gem' : r % 2 ? 'petal' : 'glass',
        tone: r / rows,
      });
    }
  return out;
}
/** 魚鱗：由下往上疊，上面的一排蓋住下面 */
function scales(box: Box, count: number): Tile[] {
  const w = Math.sqrt((box.w * box.h) / Math.max(4, count) / 0.6);
  const step = w * 0.6;
  const cols = Math.ceil(box.w / w) + 1;
  const rows = Math.ceil(box.h / step) + 2;
  const out: Tile[] = [];
  for (let r = rows; r >= 0; r--)
    for (let c = 0; c <= cols; c++) {
      const x = box.x + box.w / 2 + (c - Math.floor(cols / 2) + (r % 2 ? 0.5 : 0)) * w;
      const y = box.y + r * step - step * 0.6;
      const pts: Pt[] = [];
      for (let k = 0; k <= 16; k++) {
        const u = (k / 16) * 2 - 1;
        pts.push([x + (u * w) / 2, y + (1 - Math.abs(u) ** 2.1) * w * 0.85]);
      }
      pts.push([x + w / 2, y - step], [x - w / 2, y - step]);
      out.push({ pts, zone: r % 3 === 0 ? 'petal' : 'glass', tone: r / rows, over: true });
    }
  return out;
}
function rays(
  cx: number,
  cy: number,
  box: Box,
  petals: number,
  count: number,
  seed: string,
): Tile[] {
  const r = createRandom(seed);
  const reach = Math.hypot(
    Math.max(cx - box.x, box.x + box.w - cx),
    Math.max(cy - box.y, box.y + box.h - cy),
  );
  const out: Tile[] = [];
  const per = Math.max(2, Math.round(count / petals));
  const core = reach * 0.12;
  const angles = Array.from(
    { length: petals },
    (_, i) => ((i + r.range(-0.22, 0.22)) / petals) * TAU,
  );
  for (let i = 0; i < petals; i++) {
    const a = angles[i]!;
    const b = i + 1 < petals ? angles[i + 1]! : angles[0]! + TAU;
    let from = core;
    for (let k = 0; k < per; k++) {
      const to =
        k === per - 1 ? reach : core + (reach - core) * ((k + 1 + r.range(-0.3, 0.3)) / per) ** 1.2;
      out.push({
        pts: wedge(cx, cy, from, Math.max(from + 4, to), a, b),
        zone: i % 2 ? 'petal' : 'glass',
        tone: (k + 0.5) / per,
      });
      from = Math.max(from + 4, to);
    }
  }
  out.push({ pts: disc(cx, cy, core), zone: 'gem', tone: 0, over: true });
  return out;
}
/** 一條橫著的色帶，用斜線切成幾片 */
function band(
  top: (x: number) => number,
  bottom: (x: number) => number,
  box: Box,
  pieces: number,
  zone: Zone,
  tone: number,
  seed: string,
): Tile[] {
  const r = createRandom(seed);
  const cuts = [
    0,
    ...Array.from({ length: pieces - 1 }, (_, i) => (i + 1 + r.range(-0.3, 0.3)) / pieces),
    1,
  ];
  const lean = r.range(-0.4, 0.4);
  return cuts.slice(1).map((to, i): Tile => {
    const from = cuts[i]!;
    const pts: Pt[] = [];
    const n = 8;
    for (let k = 0; k <= n; k++) {
      const x = box.x + lerp(from, to, k / n) * box.w;
      pts.push([x, top(x)]);
    }
    for (let k = n; k >= 0; k--) {
      const x = box.x + lerp(from, to, k / n) * box.w;
      const y = bottom(x);
      /* 切線帶一點斜，才不會像格子 */
      const edge = (i === 0 && k === 0) || (to === 1 && k === n);
      pts.push([edge ? x : x + lean * (y - top(x)), y]);
    }
    return { pts, zone, tone: Math.max(0, Math.min(1, tone + r.range(-0.07, 0.07))) };
  });
}
/** 風景：天空、太陽（月亮）、山或海 */
function scene(kind: 'dawn' | 'sea', box: Box, count: number, seed: string): Tile[] {
  const r = createRandom(seed);
  const wave = (y: number, amp: number, k: number, p: number) => (x: number) =>
    y + Math.sin(((x - box.x) / box.w) * k + p) * amp;
  const sx = box.x + box.w * r.range(0.3, 0.7);
  const sy = box.y + box.h * (kind === 'dawn' ? 0.44 : 0.3);
  const s = Math.min(box.w, box.h) * 0.13;
  const out: Tile[] = [];
  const bands = Math.max(4, Math.round(Math.sqrt(count) * 0.8));
  const pieces = Math.max(2, Math.round(count / bands / 2.2));
  /* 天空：從太陽往外一圈一圈的光 */
  const reach = Math.hypot(box.w, box.h);
  const spokes = Math.max(8, pieces * 4);
  for (let b = bands; b > 0; b--) {
    const [r0, r1] = [
      s + (reach - s) * ((b - 1) / bands) ** 1.5,
      s + (reach - s) * (b / bands) ** 1.5,
    ];
    const n = b < 2 ? Math.round(spokes / 2) : spokes;
    for (let i = 0; i < n; i++) {
      const a = ((i + (b % 2) * 0.5) / n) * TAU;
      out.push({
        pts: wedge(sx, sy, r0, r1, a, a + TAU / n),
        zone: 'sky',
        tone: Math.max(0, Math.min(1, b / bands + r.range(-0.08, 0.08))),
      });
    }
  }
  out.push({ pts: disc(sx, sy, s), zone: 'sun', tone: 0.5, over: true });
  const floor = () => box.y + box.h + 4;
  if (kind === 'dawn') {
    const layers = 4;
    for (let i = 0; i < layers; i++) {
      const y = box.y + box.h * lerp(0.55, 0.86, i / (layers - 1));
      const top = wave(y, box.h * r.range(0.03, 0.07), r.range(2.5, 6), r.range(0, 6));
      const tiles = band(
        top,
        floor,
        box,
        Math.max(2, pieces + 1 - (i % 2)),
        'hill',
        i / (layers - 1),
        `${seed}-h${i}`,
      );
      out.push(...tiles.map((t) => ({ ...t, over: true })));
    }
  } else {
    const layers = Math.max(4, Math.round(bands * 0.9));
    for (let i = 0; i < layers; i++) {
      const y = box.y + box.h * lerp(0.5, 0.95, i / (layers - 1));
      const top = wave(y, box.h * (0.012 + i * 0.006), r.range(8, 13), r.range(0, 6));
      out.push(
        ...band(
          top,
          floor,
          box,
          Math.max(2, pieces + (i % 2)),
          'water',
          i / (layers - 1),
          `${seed}-w${i}`,
        ).map((t) => ({
          ...t,
          over: true,
        })),
      );
    }
  }
  return out;
}

export interface Plan {
  window: WindowId;
  layout: LayoutId;
  width: number;
  height: number;
  /** 大約幾片 */
  pieces: number;
  /** 花瓣、光芒的數目 */
  petals: number;
  rings: number;
  /** 大小整齊 0～100 */
  even: number;
  /** 外圈的寬度 %（0＝沒有） */
  band: number;
  seed: number;
}
export interface Glass {
  windows: { outline: Pt[]; inner: Pt[] }[];
  tiles: Tile[];
  /** 圖案放的地方 */
  focus: Pt;
  radius: number;
  unit: number;
}
export const MARGIN = 0.05;
export function build(p: Plan): Glass {
  const unit = Math.min(p.width, p.height);
  const loops = outlines(p.window, p.width, p.height, unit * MARGIN);
  const all = boxOf(loops.flat());
  const windows = loops.map((outline) => ({
    outline,
    inner: p.band
      ? inset(outline, Math.min(boxOf(outline).w, boxOf(outline).h) * 0.0016 * p.band)
      : outline,
  }));
  const main = p.window === 'double' ? loops[2]! : p.window === 'triple' ? loops[1]! : loops[0]!;
  const mb = boxOf(main);
  const tall = p.window === 'gothic' || p.window === 'arch' || p.window === 'triple';
  const focus: Pt = [mb.x + mb.w / 2, mb.y + mb.h * (tall && mb.h > mb.w * 1.2 ? 0.45 : 0.5)];
  const radius = Math.min(mb.w, mb.h) / 2;
  const seed = `glass-${p.seed}`;
  const [cx, cy] = focus;
  const r = radius * (p.band ? 0.86 : 0.96);
  const toned = (pts: Pt[]): Tile => {
    const c = centerOf(pts);
    return { pts, zone: 'glass', tone: Math.max(0, Math.min(1, (c[1] - all.y) / all.h)) };
  };
  const tiles = ((): Tile[] => {
    switch (p.layout) {
      case 'mosaic':
      case 'picture':
        return scatter(all, p.pieces, seed, p.even).map(toned);
      case 'shard':
        return scatter(all, p.pieces, seed, p.even * 0.5, 3.2).map(toned);
      case 'rose':
        return [
          ...around(cx, cy, r, all, Math.max(12, Math.round(p.pieces * 0.6)), seed),
          ...rose(cx, cy, r, p.petals, p.rings, seed).map((t) => ({ ...t, over: true })),
        ];
      case 'lattice':
        return lattice(all, p.pieces);
      case 'scale':
        return scales(all, p.pieces);
      case 'rays':
        return rays(cx, cy, all, p.petals, p.pieces, seed);
      case 'dawn':
      case 'sea':
        return scene(p.layout, all, p.pieces, seed);
    }
  })();
  const edges = p.band
    ? windows.flatMap((w) =>
        borderTiles(w.outline, Math.min(boxOf(w.outline).w, boxOf(w.outline).h) * 0.0016 * p.band),
      )
    : [];
  /* 完全在窗外的不要 */
  const seen = tiles.filter((t) =>
    windows.some(
      (w) => t.pts.some((q) => inside(q, w.inner)) || w.inner.some((q) => inside(q, t.pts)),
    ),
  );
  return {
    windows,
    tiles: [...seen, ...edges.map((t) => ({ ...t, over: true }))],
    focus,
    radius: r,
    unit,
  };
}
/** 點到哪一片：畫在上面的先 */
export function tileAt(g: Glass, p: Pt): number {
  if (!g.windows.some((w) => inside(p, w.outline))) return -1;
  for (let i = g.tiles.length - 1; i >= 0; i--) if (inside(p, g.tiles[i]!.pts)) return i;
  return -1;
}

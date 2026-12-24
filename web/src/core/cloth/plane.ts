/**
 * 紙型 → 三角網格。邊界照指定的段數切，裡面放整齊的方格點（邊的方向對著布紋），再做 Delaunay 三角化。純計算。
 */
export type P2 = readonly [number, number];

/** 紙型的一條邊：折線（曲線先切成很多點），頭尾和前後的邊接在一起 */
export interface Side {
  name: string;
  points: readonly P2[];
  /** 切成幾段；不寫就照格子大小 */
  parts?: number;
}
export interface Flat {
  /** 紙型上的位置（公分） */
  uv: Float64Array;
  tris: Uint32Array;
  /** 每一條邊上的點，照邊的方向排（含頭尾） */
  sides: Record<string, number[]>;
  /** 裡面的點在方格的第幾格（邊界上的點是 null） */
  cell: (readonly [number, number] | null)[];
}

const lengthOf = (pts: readonly P2[]): number => {
  let s = 0;
  for (let i = 1; i < pts.length; i++)
    s += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  return s;
};
export const partsFor = (pts: readonly P2[], step: number): number =>
  Math.max(1, Math.round(lengthOf(pts) / step));
/** 折線上等距的點 */
export function resample(pts: readonly P2[], parts: number): P2[] {
  const total = lengthOf(pts);
  const out: P2[] = [pts[0]!];
  let i = 1;
  let gone = 0;
  for (let k = 1; k < parts; k++) {
    const want = (total * k) / parts;
    for (;;) {
      const [a, b] = [pts[i - 1]!, pts[i]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (gone + len >= want || i === pts.length - 1) {
        const t = len > 0 ? Math.min(1, (want - gone) / len) : 0;
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        break;
      }
      gone += len;
      i++;
    }
  }
  out.push(pts.at(-1)!);
  return out;
}
/** 三個控制點的曲線（紙型的領口、袖襱） */
export function curve(a: P2, b: P2, c: P2, steps = 12): P2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const s = 1 - t;
    return [
      s * s * a[0] + 2 * s * t * b[0] + t * t * c[0],
      s * s * a[1] + 2 * s * t * b[1] + t * t * c[1],
    ] as const;
  });
}
/** 圓弧（角度，度） */
export function arc(cx: number, cy: number, r: number, from: number, to: number, steps = 48): P2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });
}

const cross = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) =>
  (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

/** Delaunay 三角化（Bowyer–Watson，從上一個三角形走過去找，點要大致照順序排） */
export function delaunay(xy: ArrayLike<number>): Uint32Array {
  const n = xy.length / 2;
  let lo = [Infinity, Infinity];
  let hi = [-Infinity, -Infinity];
  for (let i = 0; i < n; i++) {
    lo = [Math.min(lo[0]!, xy[i * 2]!), Math.min(lo[1]!, xy[i * 2 + 1]!)];
    hi = [Math.max(hi[0]!, xy[i * 2]!), Math.max(hi[1]!, xy[i * 2 + 1]!)];
  }
  const size = Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, 1);
  const mx = (lo[0]! + hi[0]!) / 2;
  const my = (lo[1]! + hi[1]!) / 2;
  const X = new Float64Array(n + 3);
  const Y = new Float64Array(n + 3);
  for (let i = 0; i < n; i++) {
    /* 方格的四個點剛好在同一個圓上：抖一點點，結果才固定 */
    const j = Math.sin(i * 12.9898) * 43758.5453;
    const k = Math.sin(i * 78.233) * 12543.123;
    X[i] = xy[i * 2]! + (j - Math.floor(j) - 0.5) * size * 1e-6;
    Y[i] = xy[i * 2 + 1]! + (k - Math.floor(k) - 0.5) * size * 1e-6;
  }
  X.set([mx - 30 * size, mx + 30 * size, mx], n);
  Y.set([my - 20 * size, my - 20 * size, my + 40 * size], n);
  /* 每個三角形三個點與對面的鄰居 */
  const T: number[] = [n, n + 1, n + 2];
  const N: number[] = [-1, -1, -1];
  const dead: boolean[] = [false];
  let last = 0;
  const inCircle = (t: number, px: number, py: number) => {
    const [a, b, c] = [T[t * 3]!, T[t * 3 + 1]!, T[t * 3 + 2]!];
    const ax = X[a]! - px;
    const ay = Y[a]! - py;
    const bx = X[b]! - px;
    const by = Y[b]! - py;
    const cx = X[c]! - px;
    const cy = Y[c]! - py;
    return (
      (ax * ax + ay * ay) * (bx * cy - cx * by) -
        (bx * bx + by * by) * (ax * cy - cx * ay) +
        (cx * cx + cy * cy) * (ax * by - bx * ay) >
      0
    );
  };
  for (let p = 0; p < n; p++) {
    const px = X[p]!;
    const py = Y[p]!;
    /* 走到包住這個點的三角形 */
    let t = last;
    for (let guard = 0; guard < 4 * n + 50; guard++) {
      let next = -1;
      for (let e = 0; e < 3; e++) {
        const a = T[t * 3 + ((e + 1) % 3)]!;
        const b = T[t * 3 + ((e + 2) % 3)]!;
        if (cross(X[a]!, Y[a]!, X[b]!, Y[b]!, px, py) < 0 && N[t * 3 + e]! >= 0) {
          next = N[t * 3 + e]!;
          break;
        }
      }
      if (next < 0) break;
      t = next;
    }
    /* 外接圓包住這個點的都挖掉，剩下的洞和這個點接起來 */
    const bad = [t];
    const seen = new Set(bad);
    const rim: [number, number, number][] = [];
    for (let i = 0; i < bad.length; i++) {
      const u = bad[i]!;
      for (let e = 0; e < 3; e++) {
        const v = N[u * 3 + e]!;
        if (v >= 0 && seen.has(v)) continue;
        if (v >= 0 && inCircle(v, px, py)) {
          seen.add(v);
          bad.push(v);
        } else rim.push([T[u * 3 + ((e + 1) % 3)]!, T[u * 3 + ((e + 2) % 3)]!, v]);
      }
    }
    for (const u of bad) dead[u] = true;
    const first = T.length / 3;
    const byStart = new Map<number, number>();
    rim.forEach(([a, b, v], i) => {
      const id = first + i;
      T.push(p, a, b);
      N.push(v, -1, -1);
      dead.push(false);
      byStart.set(a, id);
      if (v >= 0)
        for (let e = 0; e < 3; e++)
          if (T[v * 3 + ((e + 1) % 3)] === b && T[v * 3 + ((e + 2) % 3)] === a) N[v * 3 + e] = id;
    });
    rim.forEach(([, b], i) => {
      const id = first + i;
      const next = byStart.get(b);
      if (next === undefined) return;
      N[id * 3 + 1] = next;
      N[next * 3 + 2] = id;
    });
    last = first;
  }
  const out: number[] = [];
  for (let t = 0; t < dead.length; t++) {
    if (dead[t]) continue;
    const [a, b, c] = [T[t * 3]!, T[t * 3 + 1]!, T[t * 3 + 2]!];
    if (a < n && b < n && c < n) out.push(a, b, c);
  }
  return new Uint32Array(out);
}

/** 從 a 走到 b，換顏色的地方在幾分之幾（兩頭顏色要不同） */
function border(tone: ToneAt, a: P2, b: P2): number {
  const from = tone(a[0], a[1]);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 9; i++) {
    const t = (lo + hi) / 2;
    if (tone(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) === from) lo = t;
    else hi = t;
  }
  return (lo + hi) / 2;
}
type ToneAt = (u: number, v: number) => number;

/**
 * 紙型切成網格；step＝格子大小（公分）。邊要照順序接成一圈。
 * 給了 tone（哪裡是滾邊、腰帶）的話，靠近分界的點會移到分界上，顏色的邊才是直的。
 */
export function cutFlat(sides: readonly Side[], step: number, tone?: ToneAt): Flat {
  const uv: number[] = [];
  const named: Record<string, number[]> = {};
  const cell: Flat['cell'] = [];
  let first = -1;
  let prev = -1;
  sides.forEach((s, k) => {
    const pts = resample(s.points, s.parts ?? partsFor(s.points, step));
    const ids: number[] = [];
    pts.forEach((p, i) => {
      if (i === 0 && prev >= 0) {
        ids.push(prev);
        return;
      }
      if (k === sides.length - 1 && i === pts.length - 1) {
        ids.push(first);
        return;
      }
      ids.push(uv.length / 2);
      uv.push(p[0], p[1]);
      cell.push(null);
      if (first < 0) first = 0;
    });
    prev = ids.at(-1)!;
    named[s.name] = ids;
  });
  const rim = uv.length / 2;
  const inside = (x: number, y: number) => {
    let odd = false;
    for (let i = 0, j = rim - 1; i < rim; j = i++) {
      const yi = uv[i * 2 + 1]!;
      const yj = uv[j * 2 + 1]!;
      if (yi > y !== yj > y) {
        const xi = uv[i * 2]!;
        if (x < ((uv[j * 2]! - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd;
      }
    }
    return odd;
  };
  const near = (x: number, y: number, d: number) => {
    for (let i = 0, j = rim - 1; i < rim; j = i++) {
      const ax = uv[j * 2]!;
      const ay = uv[j * 2 + 1]!;
      const bx = uv[i * 2]! - ax;
      const by = uv[i * 2 + 1]! - ay;
      const len = bx * bx + by * by;
      const t = len > 0 ? Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / len)) : 0;
      if ((ax + bx * t - x) ** 2 + (ay + by * t - y) ** 2 < d * d) return true;
    }
    return false;
  };
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < rim; i++) {
    x0 = Math.min(x0, uv[i * 2]!);
    x1 = Math.max(x1, uv[i * 2]!);
    y0 = Math.min(y0, uv[i * 2 + 1]!);
    y1 = Math.max(y1, uv[i * 2 + 1]!);
  }
  /* 左右對稱的紙型，格子也要對稱 */
  const cx = (x0 + x1) / 2;
  const half = Math.ceil((x1 - x0) / 2 / step) + 1;
  const rows = Math.ceil((y1 - y0) / step) + 1;
  for (let j = 0; j < rows; j++)
    for (let i = -half; i <= half; i++) {
      const x = cx + i * step;
      const y = y0 + (j + 1) * step;
      if (x < x0 || x > x1 || y > y1 || !inside(x, y) || near(x, y, step * 0.58)) continue;
      uv.push(x, y);
      cell.push([i, j]);
    }
  if (tone) {
    const moved: number[] = [];
    const move = (i: number, dirs: readonly P2[]) => {
      const p: P2 = [uv[i * 2]!, uv[i * 2 + 1]!];
      const mine = tone(p[0], p[1]);
      let best = Infinity;
      let to = p;
      for (const [dx, dy] of dirs) {
        const q: P2 = [p[0] + dx, p[1] + dy];
        if (tone(q[0], q[1]) === mine) continue;
        const t = border(tone, p, q);
        const d = Math.hypot(dx, dy) * t;
        if (d >= best) continue;
        best = d;
        to = [p[0] + dx * t, p[1] + dy * t];
      }
      if (best === Infinity) return;
      /* 分界剛好在兩排中間時兩排都想過來：先到的佔住，不可以疊在一起 */
      for (const j of moved)
        if (Math.hypot(uv[j * 2]! - to[0], uv[j * 2 + 1]! - to[1]) < step * 0.3) return;
      moved.push(i);
      uv[i * 2] = to[0];
      uv[i * 2 + 1] = to[1];
    };
    const corners = new Set(Object.values(named).flatMap((ids) => [ids[0]!, ids.at(-1)!]));
    const toward = (i: number, j: number): P2 => [
      (uv[j * 2]! - uv[i * 2]!) * 0.51,
      (uv[j * 2 + 1]! - uv[i * 2 + 1]!) * 0.51,
    ];
    /* 邊上的點只沿著邊走，縫起來才對得上 */
    const slide = Array.from({ length: rim }, (_, i) => [
      toward(i, (i + rim - 1) % rim),
      toward(i, (i + 1) % rim),
    ]);
    for (let i = 0; i < rim; i++) if (!corners.has(i)) move(i, slide[i]!);
    const around = Array.from({ length: 16 }, (_, k): P2 => {
      const a = (k * Math.PI) / 8;
      return [Math.cos(a) * step * 0.51, Math.sin(a) * step * 0.51];
    });
    for (let i = rim; i < uv.length / 2; i++) move(i, around);
  }
  const all = delaunay(uv);
  const keep: number[] = [];
  for (let t = 0; t < all.length; t += 3) {
    const [a, b, c] = [all[t]!, all[t + 1]!, all[t + 2]!];
    const mx = (uv[a * 2]! + uv[b * 2]! + uv[c * 2]!) / 3;
    const my = (uv[a * 2 + 1]! + uv[b * 2 + 1]! + uv[c * 2 + 1]!) / 3;
    const area =
      cross(uv[a * 2]!, uv[a * 2 + 1]!, uv[b * 2]!, uv[b * 2 + 1]!, uv[c * 2]!, uv[c * 2 + 1]!) / 2;
    if (area < step * step * 0.02 || !inside(mx, my)) continue;
    keep.push(a, b, c);
  }
  return { uv: new Float64Array(uv), tris: new Uint32Array(keep), sides: named, cell };
}

/**
 * 碎裂（2026-12-05）的形狀：本站自己設計的程式產生（不用圖檔）。
 *
 * - 玻璃（glassPattern）：從撞擊點放射出去的裂痕＋一圈圈連起來的環狀裂痕（蜘蛛網），格子就是碎片；
 *   每一段裂痕記著它在第幾階段出現（由外往內三段），還有反光的細長楔形與霧狀的碎面。
 * - 牆（wallPattern）：撞擊點附近密、外圍疏的 Voronoi 碎塊，裂痕是碎塊的邊（兩塊共用的邊只畫一次、
 *   沿邊微微曲折）；同一個花紋編號與數量，「牆面龜裂」「牆面崩塌」的裂痕一樣。
 *
 * 座標是畫面的像素；同一組參數每次產生一樣的形狀（createRandom＋花紋編號）。
 */
import { createRandom, type Random } from '@/core/timeline';

export interface CrackSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** 粗細（px） */
  width: number;
  /** 出現的順序（0～1；玻璃：三個階段之一，牆：離撞擊點的遠近） */
  order: number;
  /** 近端、遠端離撞擊點的距離（÷ 最遠的角落，0～1；慢慢裂開時從近端長到遠端） */
  near: number;
  far: number;
}

export interface Piece {
  /** 多邊形（x0, y0, x1, y1, …） */
  pts: Float64Array;
  cx: number;
  cy: number;
  /** 離撞擊點的距離（÷ 最遠的角落） */
  dist: number;
  /** 0～1 的亂數（每一片自己的：飛的方向、轉動、明暗） */
  rand: number[];
}

export interface Glint {
  pts: Float64Array;
  alpha: number;
  /** 出現的階段（同裂痕的 order） */
  order: number;
}

export interface FracturePattern {
  width: number;
  height: number;
  /** 撞擊點與最遠的角落 */
  px: number;
  py: number;
  reach: number;
  segments: CrackSegment[];
  pieces: Piece[];
  glints: Glint[];
}

const farthest = (x: number, y: number, W: number, H: number) =>
  Math.max(
    Math.hypot(x, y),
    Math.hypot(W - x, y),
    Math.hypot(x, H - y),
    Math.hypot(W - x, H - y),
  ) || 1;

function randoms(rng: Random, n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(rng.next());
  return out;
}

/** 凸多邊形的重心（點的平均）與離撞擊點的距離 */
function pieceOf(pts: Float64Array, px: number, py: number, R: number, rng: Random): Piece {
  let cx = 0;
  let cy = 0;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    cx += pts[i * 2] / n;
    cy += pts[i * 2 + 1] / n;
  }
  return { pts, cx, cy, dist: Math.hypot(cx - px, cy - py) / R, rand: randoms(rng, 8) };
}

/**
 * 把一片（凸多邊形）沿著隨機的一條線切成兩片，直到最長的邊不超過 maxEdge（玻璃碎得比裂痕的格子細）。
 * 切線連接最長的邊與對面的一條邊（各取 30%～70% 的位置）。
 */
function splitPiece(pts: Float64Array, maxEdge: number, rng: Random, depth = 0): Float64Array[] {
  const n = pts.length / 2;
  let longest = 0;
  let li = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const d = Math.hypot(pts[j * 2] - pts[i * 2], pts[j * 2 + 1] - pts[i * 2 + 1]);
    if (d > longest) {
      longest = d;
      li = i;
    }
  }
  if (longest <= maxEdge || depth > 6 || n < 3) return [pts];
  /* 對面的邊：離最長的邊最遠的那一條 */
  const oj = (li + Math.max(1, Math.floor(n / 2))) % n;
  const at = (i: number, t: number): [number, number] => {
    const j = (i + 1) % n;
    return [
      pts[i * 2] + (pts[j * 2] - pts[i * 2]) * t,
      pts[i * 2 + 1] + (pts[j * 2 + 1] - pts[i * 2 + 1]) * t,
    ];
  };
  const a = at(li, 0.3 + rng.next() * 0.4);
  /* 一半的機會切到對面的角（切出三角形的碎片） */
  const b = rng.next() < 0.5 ? at(oj, 0.02) : at(oj, 0.3 + rng.next() * 0.4);
  const p1: number[] = [...a];
  for (let k = (li + 1) % n; ; k = (k + 1) % n) {
    p1.push(pts[k * 2], pts[k * 2 + 1]);
    if (k === oj) break;
  }
  p1.push(...b);
  const p2: number[] = [...b];
  for (let k = (oj + 1) % n; ; k = (k + 1) % n) {
    p2.push(pts[k * 2], pts[k * 2 + 1]);
    if (k === li) break;
  }
  p2.push(...a);
  return [
    ...splitPiece(Float64Array.from(p1), maxEdge, rng, depth + 1),
    ...splitPiece(Float64Array.from(p2), maxEdge, rng, depth + 1),
  ];
}

/* ---------- 玻璃：放射＋環狀 ---------- */

/** 環的半徑（÷ 最遠的角落）：中心很密、往外越來越疏，最外一圈在畫面外 */
const RINGS = [0, 0.035, 0.08, 0.15, 0.25, 0.38, 0.55, 0.76, 1.08];

export interface GlassOptions {
  /** 撞擊點（0～1） */
  center: readonly [number, number];
  /** 放射的裂痕條數 */
  rays: number;
  seed: number;
  /** 畫面高 ÷ 360（線的粗細跟著畫面大小） */
  unit: number;
  /** 反向順序：由內往外三段（預設由外往內） */
  reverse: boolean;
}

export function glassPattern(W: number, H: number, o: GlassOptions): FracturePattern {
  const rng = createRandom(`glass:${o.seed}`);
  const px = o.center[0] * W;
  const py = o.center[1] * H;
  const R = farthest(px, py, W, H);
  const N = Math.max(3, Math.round(o.rays));
  const M = RINGS.length;
  const base = rng.next() * Math.PI * 2;
  const angles: number[] = [];
  for (let k = 0; k < N; k++)
    angles.push(base + ((k + (rng.next() - 0.5) * 0.7) / N) * Math.PI * 2);
  /* 每條放射線在每一圈的點（半徑與角度微微偏移，線會有點彎） */
  const P: [number, number][][] = [];
  for (let k = 0; k < N; k++) {
    const row: [number, number][] = [];
    let wobble = 0;
    for (let j = 0; j < M; j++) {
      if (j === 0) {
        row.push([px, py]);
        continue;
      }
      wobble += (rng.next() - 0.5) * 0.09;
      const r = RINGS[j] * R * (1 + (rng.next() - 0.5) * (j === M - 1 ? 0 : 0.22));
      const a = angles[k] + wobble;
      row.push([px + Math.cos(a) * r, py + Math.sin(a) * r]);
    }
    P.push(row);
  }
  /** 第 j 圈屬於哪個階段（由外往內：外圈 0、中間 1、中心 2） */
  const stageOf = (j: number) => {
    const f = RINGS[Math.min(M - 1, j)];
    const s = f >= 0.38 ? 0 : f >= 0.12 ? 1 : 2;
    return (o.reverse ? 2 - s : s) / 2;
  };
  const u = o.unit;
  const segments: CrackSegment[] = [];
  const glints: Glint[] = [];
  const pieces: Piece[] = [];
  const seg = (a: [number, number], b: [number, number], width: number, order: number) => {
    const na = Math.hypot(a[0] - px, a[1] - py) / R;
    const nb = Math.hypot(b[0] - px, b[1] - py) / R;
    const [p, q, n0, n1] = na <= nb ? [a, b, na, nb] : [b, a, nb, na];
    segments.push({ x0: p[0], y0: p[1], x1: q[0], y1: q[1], width, order, near: n0, far: n1 });
  };
  for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N;
    for (let j = 0; j + 1 < M; j++) {
      /* 放射線：中心粗、外面細 */
      const a = P[k][j];
      const b = P[k][j + 1];
      seg(a, b, u * (j < 2 ? 2.6 : j < 4 ? 1.8 : 1.3), stageOf(j + 1));
      /* 分岔 */
      if (j >= 2 && rng.next() < 0.35) {
        const t = 0.3 + rng.next() * 0.5;
        const sx = a[0] + (b[0] - a[0]) * t;
        const sy = a[1] + (b[1] - a[1]) * t;
        const dir =
          Math.atan2(b[1] - a[1], b[0] - a[0]) +
          (rng.next() < 0.5 ? -1 : 1) * (0.35 + rng.next() * 0.4);
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * (0.25 + rng.next() * 0.35);
        seg(
          [sx, sy],
          [sx + Math.cos(dir) * len, sy + Math.sin(dir) * len],
          u * 0.8,
          stageOf(j + 1),
        );
      }
      /* 環：不是每一段都裂開（中心附近幾乎都有），段的中間微微鼓起 */
      if (j >= 1) {
        const c = P[k2][j];
        const want = j <= 2 ? 0.95 : j <= 5 ? 0.7 : 0.45;
        if (rng.next() < want) {
          const mx = (a[0] + c[0]) / 2;
          const my = (a[1] + c[1]) / 2;
          const bow = (rng.next() - 0.35) * 0.18;
          const m: [number, number] = [mx + (mx - px) * bow, my + (my - py) * bow];
          seg(a, m, u * (j <= 2 ? 1.5 : 1.1), stageOf(j));
          seg(m, c, u * (j <= 2 ? 1.5 : 1.1), stageOf(j));
        }
      }
      /* 碎片：兩條放射線與兩圈之間 */
      const quad = [P[k][j], P[k][j + 1], P[k2][j + 1], P[k2][j]];
      const pts = Float64Array.from(j === 0 ? [px, py, ...quad[1], ...quad[2]] : quad.flat());
      let cx = 0;
      let cy = 0;
      const n = pts.length / 2;
      for (let i = 0; i < n; i++) {
        cx += pts[i * 2] / n;
        cy += pts[i * 2 + 1] / n;
      }
      for (const sub of splitPiece(
        pts,
        R * (0.075 + (0.15 * Math.hypot(cx - px, cy - py)) / R),
        rng,
      ))
        pieces.push(pieceOf(sub, px, py, R, rng));
      /* 反光：細長的楔形，貼著碎片的一條邊（大的碎片偶爾兩道） */
      for (let g = 0; g < (j >= 4 ? 2 : 1); g++) {
        if (j < 1 || rng.next() > 0.62) continue;
        const e0 = rng.next() < 0.5 ? P[k][j] : P[k2][j];
        const e1 = e0 === P[k][j] ? P[k][j + 1] : P[k2][j + 1];
        const t0 = rng.next() * 0.35;
        const t1 = t0 + 0.25 + rng.next() * 0.4;
        const ax = e0[0] + (e1[0] - e0[0]) * t0;
        const ay = e0[1] + (e1[1] - e0[1]) * t0;
        const bx = e0[0] + (e1[0] - e0[0]) * t1;
        const by = e0[1] + (e1[1] - e0[1]) * t1;
        /* 往碎片的中心鼓出去 */
        const bulge = 0.06 + rng.next() * 0.22;
        const mx = (ax + bx) / 2 + (cx - (ax + bx) / 2) * bulge;
        const my = (ay + by) / 2 + (cy - (ay + by) / 2) * bulge;
        glints.push({
          pts: Float64Array.from([ax, ay, mx, my, bx, by]),
          alpha: 0.3 + rng.next() * 0.6,
          order: stageOf(j),
        });
      }
      /* 碎片裡的細裂痕：從一條邊斜斜地往裡面裂一小段，中間折一下 */
      if (j >= 2 && rng.next() < 0.55) {
        const e0 = P[k][j];
        const e1 = P[k][j + 1];
        const t = 0.2 + rng.next() * 0.6;
        const sx = e0[0] + (e1[0] - e0[0]) * t;
        const sy = e0[1] + (e1[1] - e0[1]) * t;
        const toward =
          Math.atan2(cy - sy, cx - sx) + (rng.next() < 0.5 ? -1 : 1) * (0.5 + rng.next() * 0.5);
        const len = Math.hypot(cx - sx, cy - sy) * (0.35 + rng.next() * 0.5);
        const mx = sx + Math.cos(toward) * len * 0.5;
        const my = sy + Math.sin(toward) * len * 0.5;
        const turn = toward + (rng.next() - 0.5) * 0.9;
        seg([sx, sy], [mx, my], u * 0.9, stageOf(j));
        seg(
          [mx, my],
          [mx + Math.cos(turn) * len * 0.5, my + Math.sin(turn) * len * 0.5],
          u * 0.7,
          stageOf(j),
        );
      }
      /* 撞擊點附近：霧狀的碎面（淡淡的一層） */
      if (j === 1) {
        const shrink = 0.86;
        const fp: number[] = [];
        for (let i = 0; i < pts.length; i += 2)
          fp.push(cx + (pts[i] - cx) * shrink, cy + (pts[i + 1] - cy) * shrink);
        glints.push({
          pts: Float64Array.from(fp),
          alpha: 0.06 + rng.next() * 0.1,
          order: stageOf(j),
        });
      }
    }
  }
  /* 撞擊點：壓碎的小碎粒 */
  for (let i = 0; i < 40; i++) {
    const a = rng.next() * Math.PI * 2;
    const r = R * 0.05 * Math.sqrt(rng.next());
    const x = px + Math.cos(a) * r;
    const y = py + Math.sin(a) * r;
    const s2 = u * (0.8 + rng.next() * 1.8);
    const b = rng.next() * 6.28;
    glints.push({
      pts: Float64Array.from([
        x + Math.cos(b) * s2,
        y + Math.sin(b) * s2,
        x + Math.cos(b + 2.2) * s2,
        y + Math.sin(b + 2.2) * s2,
        x + Math.cos(b + 4.1) * s2,
        y + Math.sin(b + 4.1) * s2,
      ]),
      alpha: 0.5 + rng.next() * 0.5,
      order: o.reverse ? 0 : 1,
    });
  }
  /* 撞擊點：短而粗的放射狀楔形 */
  const spikes = 10 + Math.floor(rng.next() * 6);
  for (let i = 0; i < spikes; i++) {
    const a = rng.next() * Math.PI * 2;
    const len = R * (0.03 + rng.next() * 0.06);
    const w = 0.06 + rng.next() * 0.08;
    glints.push({
      pts: Float64Array.from([
        px + Math.cos(a - w) * u * 2,
        py + Math.sin(a - w) * u * 2,
        px + Math.cos(a) * len,
        py + Math.sin(a) * len,
        px + Math.cos(a + w) * u * 2,
        py + Math.sin(a + w) * u * 2,
      ]),
      alpha: 0.7 + rng.next() * 0.3,
      order: o.reverse ? 0 : 1,
    });
  }
  return { width: W, height: H, px, py, reach: R, segments, pieces, glints };
}

/* ---------- 牆：Voronoi 碎塊 ---------- */

export interface WallOptions {
  center: readonly [number, number];
  /** 碎塊數（約） */
  cells: number;
  seed: number;
  unit: number;
}

/** 多邊形被半平面 n·p ≤ c 切下（Sutherland–Hodgman），每條邊記著它來自哪個鄰居（−1＝外框） */
function clip(
  poly: number[],
  tags: number[],
  nx: number,
  ny: number,
  c: number,
  tag: number,
): [number[], number[]] {
  const out: number[] = [];
  const outTags: number[] = [];
  const n = poly.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = poly[i * 2];
    const ay = poly[i * 2 + 1];
    const j = (i + 1) % n;
    const bx = poly[j * 2];
    const by = poly[j * 2 + 1];
    const da = nx * ax + ny * ay - c;
    const db = nx * bx + ny * by - c;
    if (da <= 0) {
      out.push(ax, ay);
      if (db <= 0) outTags.push(tags[i]);
      else {
        const t = da / (da - db);
        outTags.push(tags[i]);
        out.push(ax + (bx - ax) * t, ay + (by - ay) * t);
        outTags.push(tag);
      }
    } else if (db <= 0) {
      const t = da / (da - db);
      out.push(ax + (bx - ax) * t, ay + (by - ay) * t);
      outTags.push(tags[i]);
    }
  }
  return [out, outTags];
}

export function wallPattern(W: number, H: number, o: WallOptions): FracturePattern {
  const rng = createRandom(`wall:${o.seed}`);
  const px = o.center[0] * W;
  const py = o.center[1] * H;
  const R = farthest(px, py, W, H);
  const n = Math.max(4, Math.round(o.cells));
  /* 種子：中心附近密（接受的機率隨距離遞減），外框外面多一圈 */
  const sites: [number, number][] = [];
  const mx = W * 0.08;
  const my = H * 0.08;
  let guard = 0;
  while (sites.length < n && guard++ < n * 200) {
    const x = -mx + rng.next() * (W + 2 * mx);
    const y = -my + rng.next() * (H + 2 * my);
    const d = Math.hypot(x - px, y - py) / R;
    if (rng.next() < 0.18 + 0.82 * Math.exp(-((d / 0.32) ** 2))) sites.push([x, y]);
  }
  const box = [-mx, -my, W + mx, -my, W + mx, H + my, -mx, H + my];
  const pieces: Piece[] = [];
  const segments: CrackSegment[] = [];
  const u = o.unit;
  for (let i = 0; i < sites.length; i++) {
    const [sx, sy] = sites[i];
    let poly = box.slice();
    let tags = [-1, -1, -1, -1];
    for (let j = 0; j < sites.length && poly.length >= 6; j++) {
      if (j === i) continue;
      const [tx, ty] = sites[j];
      const nx = tx - sx;
      const ny = ty - sy;
      const c = (nx * (sx + tx)) / 2 + (ny * (sy + ty)) / 2;
      [poly, tags] = clip(poly, tags, nx, ny, c, j);
    }
    if (poly.length < 6) continue;
    const pts = Float64Array.from(poly);
    let cx = 0;
    let cy = 0;
    const m = poly.length / 2;
    for (let k = 0; k < m; k++) {
      cx += poly[k * 2] / m;
      cy += poly[k * 2 + 1] / m;
    }
    /* 崩落時的碎塊比裂痕的格子細一點（中心附近更碎） */
    const dist = Math.hypot(cx - px, cy - py) / R;
    for (const sub of splitPiece(pts, R * (0.1 + 0.16 * dist), rng))
      pieces.push(pieceOf(sub, px, py, R, rng));
    /* 裂痕：兩塊共用的邊只畫一次（i < 鄰居），沿邊曲折兩下（兩邊共用同一組亂數） */
    for (let k = 0; k < m; k++) {
      const nb = tags[k];
      if (nb < 0 || nb < i) continue;
      const ax = poly[k * 2];
      const ay = poly[k * 2 + 1];
      const bx = poly[((k + 1) % m) * 2];
      const by = poly[((k + 1) % m) * 2 + 1];
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 0.5) continue;
      const er = createRandom(`edge:${o.seed}:${i}:${nb}`);
      const nxp = -(by - ay) / len;
      const nyp = (bx - ax) / len;
      const pts2: [number, number][] = [[ax, ay]];
      for (const t of [0.33, 0.67]) {
        const off = (er.next() - 0.5) * Math.min(len * 0.12, u * 7);
        pts2.push([ax + (bx - ax) * t + nxp * off, ay + (by - ay) * t + nyp * off]);
      }
      pts2.push([bx, by]);
      for (let s = 0; s + 1 < pts2.length; s++) {
        const a = pts2[s];
        const b = pts2[s + 1];
        const na = Math.hypot(a[0] - px, a[1] - py) / R;
        const nb2 = Math.hypot(b[0] - px, b[1] - py) / R;
        const [p, q, n0, n1] = na <= nb2 ? [a, b, na, nb2] : [b, a, nb2, na];
        segments.push({
          x0: p[0],
          y0: p[1],
          x1: q[0],
          y1: q[1],
          width: u * (1.3 + 0.9 * Math.exp(-((n0 / 0.3) ** 2))),
          order: n0,
          near: n0,
          far: n1,
        });
      }
    }
  }
  return { width: W, height: H, px, py, reach: R, segments, pieces, glints: [] };
}

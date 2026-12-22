/**
 * 路線怎麼走（純計算，單元測試鎖住）：從地點中間到地點中間的折線，切到兩端的外框邊上。
 *
 * - 有自己加的彎折點時照彎折點走；沒有時走直線，中間擋著別的地點就繞開（繞法：擋路地點外圍的角當中繼點，找最短的一條）。
 * - 同一對地點有好幾條路線時並排錯開。
 * - 地鐵風格（octo）：只走水平、垂直與 45 度。
 * - 兩個地點重疊或貼在一起時沒有路可以畫（touching），改在相接的地方放記號（joint）。
 */
import { cumulativeLengths, type Point, pathLength, pointAtLength } from '@/core/path';
import {
  anchorOf,
  type Box,
  boxesTouch,
  boxOf,
  contains,
  crossings,
  grow,
  overlapArea,
  segmentHitsBox,
} from './geometry';
import type { Place, Route } from './model';

export interface RouteLine {
  /** 看得到的部分（兩端在外框邊上）；重疊時只有一點 */
  pts: Point[];
  length: number;
  /** 兩個地點疊在一起或貼著：沒有路可以畫 */
  touching: boolean;
  /** 放種類記號的位置（路的中間；重疊時是相接的地方）與那裡的方向 */
  joint: Point;
  angle: number;
}

/** 擋路的地點外面至少留這麼寬 */
export const CLEARANCE = 12;
/** 繞開時離地點多遠 */
const DETOUR_GAP = 28;
/** 同一對地點的路線錯開多寬 */
export const LANE = 30;
/** 多轉一個彎的代價（px）：差不多長時走彎比較少的 */
const BEND_COST = 36;
/** 短於這個長度就當成貼在一起 */
const MIN_VISIBLE = 2;

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** 拿掉重複、在同一條直線上的點 */
function tidy(pts: readonly Point[]): Point[] {
  const out: Point[] = [];
  for (const p of pts) {
    if (out.length && dist(out[out.length - 1], p) < 0.01) continue;
    const a = out[out.length - 2];
    const b = out[out.length - 1];
    if (a && b) {
      const cross = (b.x - a.x) * (p.y - b.y) - (b.y - a.y) * (p.x - b.x);
      const dot = (b.x - a.x) * (p.x - b.x) + (b.y - a.y) * (p.y - b.y);
      if (Math.abs(cross) < 1e-6 && dot > 0) out.pop();
    }
    out.push({ x: p.x, y: p.y });
  }
  return out;
}

/* ---------- 切到外框邊上 ---------- */

/** 折線上兩個長度之間的一段 */
function slice(pts: readonly Point[], from: number, to: number): Point[] {
  const cum = cumulativeLengths(pts);
  const at = (s: number) => {
    const p = pointAtLength(pts, s, { lengths: cum });
    return { x: p.x, y: p.y };
  };
  return tidy([at(from), ...pts.filter((_, i) => cum[i] > from && cum[i] < to), at(to)]);
}

/** 折線和外框每個交點的位置（從起點量的長度） */
function hitsAlong(pts: readonly Point[], place: Place): number[] {
  const cum = cumulativeLengths(pts);
  const out: number[] = [];
  for (let i = 0; i + 1 < pts.length; i++)
    for (const t of crossings(place, pts[i], pts[i + 1]))
      out.push(cum[i] + t * (cum[i + 1] - cum[i]));
  return out;
}

/**
 * 從 a 裡面到 b 裡面的折線 → 看得到的部分。
 * 有自己彎的（direct＝false）：第一次離開 a 到最後一次進入 b，彎到 b 的後面也照走。
 * 沒有彎的：最後一次離開 a 到第一次碰到 b（凹的多邊形不會從缺口底下穿過去）。
 */
export function trimToEdges(raw: readonly Point[], a: Place, b: Place, direct = false): RouteLine {
  const total = pathLength(raw);
  const outs = hitsAlong(raw, a);
  const ins = hitsAlong(raw, b);
  const near = direct ? outs.filter((s) => s < (ins[0] ?? total)).at(-1) : undefined;
  const outOf = near ?? outs[0];
  const into = near !== undefined ? ins[0] : ins.at(-1);
  const from = outOf ?? (contains(a, raw[0]) ? total : 0);
  const to = into ?? (contains(b, raw[raw.length - 1]) ? 0 : total);
  if (to - from >= MIN_VISIBLE) {
    const pts = slice(raw, from, to);
    const length = pathLength(pts);
    const mid = pointAtLength(pts, length / 2);
    return {
      pts,
      length,
      touching: false,
      joint: { x: mid.x, y: mid.y },
      angle: mid.angle,
    };
  }
  const { x, y, angle } =
    outOf === undefined && into === undefined
      ? innerEdge(raw, a, b)
      : pointAtLength(
          raw,
          outOf !== undefined && into !== undefined ? (outOf + into) / 2 : (outOf ?? into ?? 0),
        );
  return { pts: [{ x, y }], length: 0, touching: true, joint: { x, y }, angle };
}

/** 一個在另一個裡面、中心又差不多在同一點：放在小的那個的邊上（往離開大的中心的方向；同一點時往右） */
function innerEdge(raw: readonly Point[], a: Place, b: Place) {
  const small = a.w * a.h < b.w * b.h ? a : b;
  const c = anchorOf(small);
  const other = small === a ? raw[raw.length - 1] : raw[0];
  const L = dist(c, other);
  const tx = L > 1 ? (c.x - other.x) / L : 1;
  const ty = L > 1 ? (c.y - other.y) / L : 0;
  const t = crossings(small, c, { x: c.x + tx * 4000, y: c.y + ty * 4000 })[0] ?? 0;
  return { x: c.x + tx * 4000 * t, y: c.y + ty * 4000 * t, angle: Math.atan2(ty, tx) };
}

/* ---------- 起點與終點 ---------- */

/** 錯開 by 之後仍然在地點裡面（最多到邊上的七成） */
function shifted(place: Place, nx: number, ny: number, by: number): Point {
  const c = anchorOf(place);
  if (!by) return c;
  const s = Math.sign(by);
  const far = { x: c.x + nx * s * 4000, y: c.y + ny * s * 4000 };
  const edge = (crossings(place, c, far)[0] ?? 0) * 4000;
  const d = Math.min(Math.abs(by), edge * 0.7) * s;
  return { x: c.x + nx * d, y: c.y + ny * d };
}

/** 差一點點就水平或垂直時拉成水平、垂直（差距在矮的那個的三成以內，而且兩端還在地點裡面） */
function level(p: Point, q: Point, a: Place, b: Place): [Point, Point] {
  const dx = Math.abs(p.x - q.x);
  const dy = Math.abs(p.y - q.y);
  const flat = dx > dy;
  const near = flat ? dy <= Math.min(a.h, b.h) * 0.3 : dx <= Math.min(a.w, b.w) * 0.3;
  if (!near) return [p, q];
  const m = flat ? (p.y + q.y) / 2 : (p.x + q.x) / 2;
  const p2 = flat ? { x: p.x, y: m } : { x: m, y: p.y };
  const q2 = flat ? { x: q.x, y: m } : { x: m, y: q.y };
  return contains(a, p2) && contains(b, q2) ? [p2, q2] : [p, q];
}

/* ---------- 繞開擋路的地點 ---------- */

const hitCount = (pts: readonly Point[], boxes: readonly Box[]): number => {
  let n = 0;
  for (const b of boxes)
    for (let i = 0; i + 1 < pts.length; i++)
      if (segmentHitsBox(pts[i], pts[i + 1], b)) {
        n++;
        break;
      }
  return n;
};

/** 兩個中繼點之間怎麼走；會碰到 walls 就 null */
type Leg = (p: Point, q: Point, walls: readonly Box[]) => Point[] | null;

const straightLeg: Leg = (p, q, walls) =>
  walls.some((b) => segmentHitsBox(p, q, b)) ? null : [p, q];

/**
 * 最短的繞路（中繼點是擋路地點外圍的角）；繞不過去時 null。
 * 先只看直線碰到的地點，繞好之後又碰到別的再加進來重算：大多數的路線旁邊只有一兩個，地點很多時也快。
 */
export function detour(
  from: Point,
  to: Point,
  obstacles: readonly Box[],
  gap = DETOUR_GAP,
  leg: Leg = straightLeg,
): Point[] | null {
  const near = new Set<Box>();
  let way = leg(from, to, []);
  while (way) {
    const path: Point[] = way;
    const hit = obstacles.filter((b) => !near.has(b) && hitCount(path, [grow(b, CLEARANCE)]));
    if (!hit.length) return path;
    for (const b of hit) near.add(b);
    way = shortest(from, to, [...near], gap, leg);
  }
  return null;
}

/** 避開 obstacles 的最短折線（Dijkstra；中繼點是每個方框外圍的角） */
function shortest(
  from: Point,
  to: Point,
  obstacles: readonly Box[],
  gap: number,
  leg: Leg,
): Point[] | null {
  const walls = obstacles.map((b) => grow(b, CLEARANCE));
  const inWall = (p: Point) =>
    walls.some((b) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h);
  const nodes: Point[] = [from, to];
  for (const b of obstacles) {
    const g = grow(b, gap);
    for (const p of [
      { x: g.x, y: g.y },
      { x: g.x + g.w, y: g.y },
      { x: g.x + g.w, y: g.y + g.h },
      { x: g.x, y: g.y + g.h },
    ])
      if (!inWall(p)) nodes.push(p);
  }
  const cost = nodes.map(() => Number.POSITIVE_INFINITY);
  /** 從哪個中繼點、怎麼走過來 */
  const came: ({ i: number; pts: Point[] } | null)[] = nodes.map(() => null);
  const done = nodes.map(() => false);
  cost[0] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < nodes.length; k++)
      if (!done[k] && cost[k] < Number.POSITIVE_INFINITY && (i < 0 || cost[k] < cost[i])) i = k;
    if (i < 0) return null;
    if (i === 1) break;
    done[i] = true;
    for (let k = 1; k < nodes.length; k++) {
      if (done[k]) continue;
      const c = cost[i] + dist(nodes[i], nodes[k]) + (k === 1 ? 0 : BEND_COST);
      if (c >= cost[k] - 1e-6) continue;
      const pts = leg(nodes[i], nodes[k], walls);
      if (!pts) continue;
      cost[k] = c;
      came[k] = { i, pts };
    }
  }
  const out: Point[] = [to];
  for (let step = came[1]; step; step = came[step.i]) out.unshift(...step.pts.slice(0, -1));
  return out;
}

/* ---------- 只走水平、垂直、45 度 ---------- */

type Elbow = 'middle' | 'first' | 'last';

/** p 到 q：斜的那一段放在中間、先走或後走 */
export function elbow(p: Point, q: Point, where: Elbow): Point[] {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  const d = Math.min(ax, ay);
  if (d < 0.5 || Math.abs(ax - ay) < 0.5) return [p, q];
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  /* 直的那一段在斜的前面走多長 */
  const rest = Math.abs(ax - ay);
  const before = where === 'middle' ? rest / 2 : where === 'first' ? 0 : rest;
  const m = ax > ay ? { x: p.x + sx * before, y: p.y } : { x: p.x, y: p.y + sy * before };
  const n = { x: m.x + sx * d, y: m.y + sy * d };
  return tidy([p, m, n, q]);
}

const ELBOWS: readonly Elbow[] = ['middle', 'first', 'last'];

/** 三種走法裡第一個不碰到東西的 */
const octoLeg: Leg = (p, q, walls) =>
  ELBOWS.map((e) => elbow(p, q, e)).find((pts) => !hitCount(pts, walls)) ?? null;

/** 每一段都換成水平、垂直、45 度；每一段挑擋到最少的走法 */
function octoPath(way: readonly Point[], walls: readonly Box[]): Point[] {
  const out: Point[] = [way[0]];
  for (let i = 0; i + 1 < way.length; i++) {
    let best: Point[] | null = null;
    let least = Number.POSITIVE_INFINITY;
    for (const e of ELBOWS) {
      const leg = elbow(way[i], way[i + 1], e);
      const n = hitCount(leg, walls);
      if (n < least) {
        best = leg;
        least = n;
      }
    }
    out.push(...(best ?? [way[i + 1]]).slice(1));
  }
  return tidy(out);
}

/* ---------- 一條路線、一頁的路線 ---------- */

export interface RouteOptions {
  octo?: boolean;
  /** 和直線垂直錯開多少（同一對地點好幾條時） */
  offset?: number;
  /** 其他地點（不含兩端） */
  others?: readonly Place[];
}

/** 一條路線的走法 */
export function routeLine(
  a: Place,
  b: Place,
  bends: readonly Point[],
  { octo = false, offset = 0, others = [] }: RouteOptions = {},
): RouteLine {
  const ca = anchorOf(a);
  const cb = anchorOf(b);
  const L = dist(ca, cb) || 1;
  const nx = -(cb.y - ca.y) / L;
  const ny = (cb.x - ca.x) / L;
  if (bends.length) {
    const way = [ca, ...bends, cb];
    return trimToEdges(octo ? octoPath(way, []) : tidy(way), a, b);
  }
  const [from, to] = level(shifted(a, nx, ny, offset), shifted(b, nx, ny, offset), a, b);
  /* 和兩端疊在一起的地點繞不開，不算擋路 */
  const boxes = others.map(boxOf).filter((o) => {
    const g = grow(o, CLEARANCE);
    return ![from, to].some((p) => p.x > g.x && p.x < g.x + g.w && p.y > g.y && p.y < g.y + g.h);
  });
  const walls = boxes.map((o) => grow(o, CLEARANCE));
  const direct = octo ? octoPath([from, to], walls) : [from, to];
  const blocked = hitCount(direct, walls);
  let raw = direct;
  let least = blocked;
  const consider = (way: Point[] | null) => {
    const n = way ? hitCount(way, walls) : least;
    if (way && n < least) [raw, least] = [way, n];
  };
  if (blocked) {
    const gap = DETOUR_GAP + Math.abs(offset);
    const round = detour(from, to, boxes, gap);
    consider(round && octo ? octoPath(round, walls) : round);
    /* 繞好的直線換成轉折之後又碰到別的（地鐵）：改成找路的時候就照轉折走 */
    if (least && octo) consider(detour(from, to, boxes, gap, octoLeg));
  }
  return trimToEdges(tidy(raw), a, b, true);
}

/** 一頁上每條路線的走法（只算兩端都在這一頁的） */
export function layoutRoutes(
  places: readonly Place[],
  routes: readonly Route[],
  { octo = false }: { octo?: boolean } = {},
): Map<string, RouteLine> {
  const byId = new Map(places.map((p) => [p.id, p]));
  const here = routes.filter((r) => r.a !== r.b && byId.has(r.a) && byId.has(r.b));
  /* 同一對地點、沒有自己彎的路線：並排 */
  const pairs = new Map<string, Route[]>();
  for (const r of here) {
    if (r.bends.length) continue;
    const key = r.a < r.b ? `${r.a}|${r.b}` : `${r.b}|${r.a}`;
    pairs.set(key, [...(pairs.get(key) ?? []), r]);
  }
  const out = new Map<string, RouteLine>();
  for (const r of here) {
    const a = byId.get(r.a) as Place;
    const b = byId.get(r.b) as Place;
    let offset = 0;
    if (!r.bends.length) {
      const list = pairs.get(r.a < r.b ? `${r.a}|${r.b}` : `${r.b}|${r.a}`) ?? [];
      offset = (list.indexOf(r) - (list.length - 1) / 2) * LANE;
      /* 兩個方向的路線要用同一個基準才會錯開 */
      if (r.a > r.b) offset = -offset;
    }
    const others = places.filter((p) => p.id !== r.a && p.id !== r.b);
    out.set(r.id, routeLine(a, b, r.bends, { octo, offset, others }));
  }
  return out;
}

/* ---------- 標示文字放哪裡 ---------- */

/** 試的位置：沿路的比例 */
const LABEL_AT = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8];
/** 路上、旁邊，再來一步一步往外（很短的路要移到兩邊的地點外面才放得下） */
const LABEL_SIDES = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5];

/**
 * 標示文字的方框（中心在路上，或往旁邊移開）：挑和 avoid（地點、記號、小牌、別的標示）重疊最少的，
 * 其次少蓋住別的路線（others），一樣時靠近中間、放在路上的優先。
 */
export function placeLabel(
  line: RouteLine,
  size: { w: number; h: number },
  avoid: readonly Box[],
  others: readonly RouteLine[] = [],
): Box {
  const cum = cumulativeLengths(line.pts);
  const L = line.length;
  /* 只看路線附近的（標示最遠移到旁邊 110 px 左右） */
  const xs = line.pts.map((p) => p.x);
  const ys = line.pts.map((p) => p.y);
  const reach = grow(
    {
      x: Math.min(...xs),
      y: Math.min(...ys),
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys),
    },
    size.w + size.h + 130,
  );
  const around = avoid.filter((b) => boxesTouch(b, reach));
  const paths = others.filter((o) => o !== line && hitCount(o.pts, [reach])).map((o) => o.pts);
  let best: Box = { x: 0, y: 0, ...size };
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i < (line.touching ? 1 : LABEL_AT.length); i++) {
    const at = line.touching
      ? { ...line.joint, tx: Math.cos(line.angle), ty: Math.sin(line.angle) }
      : pointAtLength(line.pts, L * LABEL_AT[i], { lengths: cum });
    /* 沿法線方向移開多少才不會壓到路：方框在法線方向的半寬 */
    const half = (Math.abs(at.ty) * size.w + Math.abs(at.tx) * size.h) / 2;
    for (const side of LABEL_SIDES) {
      const off = Math.sign(side) * (half + 14 + (Math.abs(side) - 1) * 22);
      const box = {
        x: at.x - at.ty * off - size.w / 2,
        y: at.y + at.tx * off - size.h / 2,
        ...size,
      };
      const hit = around.reduce((s, b) => s + overlapArea(box, b), 0);
      const base = i * 6 + Math.abs(side) * 20 + (side > 0 ? 2 : 0);
      if (base >= least) continue;
      const covered = paths.filter((pts) => hitCount(pts, [box])).length;
      const score = hit * 10 + covered * 60 + base;
      if (score < least - 1e-6) {
        least = score;
        best = box;
      }
    }
  }
  return best;
}

/**
 * 可以拉出新的彎的地方：每一段的中間（index＝新的彎放在第幾個）。還沒有彎時只有一個，在看得到的路的中間。
 */
export function bendAnchors(
  route: Pick<Route, 'bends'>,
  line: RouteLine,
  a: Place,
  b: Place,
): [number, Point][] {
  if (!route.bends.length) return line.touching ? [] : [[0, line.joint]];
  const way = [anchorOf(a), ...route.bends, anchorOf(b)];
  const out: [number, Point][] = [];
  for (let i = 0; i + 1 < way.length; i++) {
    let mid = { x: (way[i].x + way[i + 1].x) / 2, y: (way[i].y + way[i + 1].y) / 2 };
    /* 頭尾兩段有一部分在地點底下：取看得到的那一段的中間 */
    if (!line.touching && i === 0) mid = between(line.pts[0], way[1]);
    if (!line.touching && i === way.length - 2)
      mid = between(way[i], line.pts[line.pts.length - 1]);
    if (dist(way[i], way[i + 1]) > 40) out.push([i, mid]);
  }
  return out;
}

const between = (p: Point, q: Point): Point => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });

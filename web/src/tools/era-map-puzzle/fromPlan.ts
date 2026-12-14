/**
 * 從室內平面圖產生器帶來的房間擺牌（規格 F117、3.20；floor-plan F344）：純函式，Node 可測。
 *
 * - 候選的房間（`planRooms`）：GM 專用的不要；有名字的先（面積大的優先；名字和前面的重複時排到後面、只用位置），
 *   再用沒有名字的補位置。每一間記下擺牌的範圍（L 形用沒缺的那一大塊）與代表點（那一塊的中心）。
 *   換算：房間的座標是那張圖的 px → 圖放進地圖範圍的位置（`imageFrame`）→ 整張地圖的 px。
 * - 擺牌（`placeFromPlan`），牌的大小從 70% 往下每次 2%：
 *   1. 前 6 間，每張牌在自己的房間裡試幾個位置（中心；整張牌放得進房間時靠各邊與角落；放不進時中心在房間裡的幾個點），
 *      找 6 張都不重疊、都在地圖範圍裡的擺法（愈靠房間中心愈先試）；房間不到 6 間時，其他的牌在圖上找空位。
 *   2. 每種大小都擺不下時，從大的牌開始再試一次「換房間」：照候選的順序一間一間加，加進去擺不下的那一間跳過。
 *   3. 還是不行：48% 的牌放在前 6 間的中心，重疊的往兩邊推開（先讓中心留在房間裡，推不開再讓它出房間），
 *      剩下疊在一起的地點回報給呼叫端（交接的通知寫出來）。
 * - 地點 1～6：選到的房間照位置排（由上而下；中心的高低差在較矮那間的一半以內算同一列、由左而右），
 *   找空位的牌接在後面（名字照原本的）。
 * - 房間名：A、B 都寫平面圖上的名字（同一棟建築，兩個時代的用途之後自己改）；截到房間名的上限。
 * - 兩邊的房間一樣（平面圖的事件前後）時兩邊連動；不一樣時 B 用同樣的地點各自擺。原位＝擺好的位置。
 */
import type { HandoffRoom, HandoffRooms } from '@/core/handoff';
import { cardSize, imageFrame } from './geometry';
import {
  CARD_GAP,
  type Doc,
  LIMITS,
  MAP_BOX,
  type MapImage,
  type Pin,
  PLACE_COUNT,
  SIZE_MIN,
  SIZE_WITH_IMAGE,
} from './model';

/** 整張地圖的 px 的範圍 */
interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 一間候選的房間（整張地圖的 px） */
export interface PlanRoom {
  /** 房間名（沒有名字、或和前面的重複時空字串：名字照原本的） */
  name: string;
  /** 擺牌用的範圍（L 形是沒缺的那一大塊） */
  rect: Rect;
  /** 代表點（那一塊的中心） */
  cx: number;
  cy: number;
  /** 圖片在地圖範圍裡的位置（找空位用） */
  frame: Rect;
}

/** 擺牌的結果 */
export interface PlanResult {
  /** 照房間擺的牌數 */
  placed: number;
  /** 換過房間（不是候選的前 6 間） */
  swapped: boolean;
  /** 還疊在一起的地點（1 起算，小到大）；空的＝都擺開了 */
  overlapping: number[];
}

type Point = [number, number];

const MAP_RECT: Rect = {
  x0: MAP_BOX.x,
  y0: MAP_BOX.y,
  x1: MAP_BOX.x + MAP_BOX.w,
  y1: MAP_BOX.y + MAP_BOX.h,
};

/** 房間擺牌用的那一塊（圖的 px）：L 形比較「去掉缺角那一欄」與「去掉缺角那一列」，取大的 */
function roomPiece(r: HandoffRoom): { x: number; y: number; w: number; h: number } {
  if (r.poly || !r.cut) return { x: r.x, y: r.y, w: r.w, h: r.h };
  const { c, w, h } = r.cut;
  const west = c === 'nw' || c === 'sw';
  const north = c === 'nw' || c === 'ne';
  if ((r.w - w) * r.h >= r.w * (r.h - h))
    return { x: west ? r.x + w : r.x, y: r.y, w: r.w - w, h: r.h };
  return { x: r.x, y: north ? r.y + h : r.y, w: r.w, h: r.h - h };
}

/** 候選的房間（優先的在前；最多 24 間）；img＝這一邊的圖的大小 */
export function planRooms(rooms: HandoffRooms, img: { width: number; height: number }): PlanRoom[] {
  const usable = rooms.list.filter((r) => !r.gm);
  const area = (r: HandoffRoom) => r.w * r.h;
  const labelOf = (r: HandoffRoom) => Array.from(r.name.trim()).slice(0, LIMITS.room).join('');
  const byArea = (a: HandoffRoom, b: HandoffRoom) => area(b) - area(a);
  const seen = new Set<string>();
  const unique: HandoffRoom[] = [];
  const again: HandoffRoom[] = [];
  for (const r of usable.filter((x) => labelOf(x)).sort(byArea)) {
    if (seen.has(labelOf(r))) again.push(r);
    else {
      seen.add(labelOf(r));
      unique.push(r);
    }
  }
  const blank = usable.filter((r) => !labelOf(r)).sort(byArea);
  const f = imageFrame(img);
  const sx = f.w / rooms.width;
  const sy = f.h / rooms.height;
  const frame = { x0: f.x, y0: f.y, x1: f.x + f.w, y1: f.y + f.h };
  return [...unique, ...again, ...blank].slice(0, 24).map((r) => {
    const p = roomPiece(r);
    const rect = {
      x0: f.x + p.x * sx,
      y0: f.y + p.y * sy,
      x1: f.x + (p.x + p.w) * sx,
      y1: f.y + (p.y + p.h) * sy,
    };
    return {
      name: unique.includes(r) ? labelOf(r) : '',
      rect,
      cx: (rect.x0 + rect.x1) / 2,
      cy: (rect.y0 + rect.y1) / 2,
      frame,
    };
  });
}

/* ---------- 找擺法 ---------- */

const lin = (a: number, b: number, n: number): number[] =>
  n <= 1 || Math.abs(b - a) < 1e-6
    ? [(a + b) / 2]
    : Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

const insideMap = (p: Point, w: number, h: number) =>
  p[0] - w / 2 >= MAP_RECT.x0 &&
  p[0] + w / 2 <= MAP_RECT.x1 &&
  p[1] - h / 2 >= MAP_RECT.y0 &&
  p[1] + h / 2 <= MAP_RECT.y1;

const byDistance = (to: Point) => (a: Point, b: Point) =>
  Math.hypot(a[0] - to[0], a[1] - to[1]) - Math.hypot(b[0] - to[0], b[1] - to[1]);

/** 一間房間裡試的位置（先整張放得進房間的，再中心在房間裡的；各自愈靠代表點愈前面） */
function roomSpots(r: PlanRoom, w: number, h: number): Point[] {
  const { x0, y0, x1, y1 } = r.rect;
  const rw = x1 - x0;
  const rh = y1 - y0;
  const lattice = (xs: number[], ys: number[]) => xs.flatMap((x) => ys.map((y): Point => [x, y]));
  const fit = lattice(
    rw >= w ? [r.cx, ...lin(x0 + w / 2, x1 - w / 2, 5)] : [r.cx],
    rh >= h ? [r.cy, ...lin(y0 + h / 2, y1 - h / 2, 5)] : [r.cy],
  ).sort(byDistance([r.cx, r.cy]));
  const loose = lattice(
    lin(x0 + rw * 0.12, x1 - rw * 0.12, 5),
    lin(y0 + rh * 0.12, y1 - rh * 0.12, 5),
  ).sort(byDistance([r.cx, r.cy]));
  const out: Point[] = [];
  for (const p of [...fit, ...loose])
    if (
      insideMap(p, w, h) &&
      !out.some((q) => Math.abs(q[0] - p[0]) < 0.5 && Math.abs(q[1] - p[1]) < 0.5)
    )
      out.push(p);
  return out;
}

/** 圖上的空位（沒有房間的牌；愈靠原本的位置愈前面） */
function freeSpots(frame: Rect, home: Point, w: number, h: number): Point[] {
  const x0 = Math.max(frame.x0, MAP_RECT.x0) + w / 2;
  const x1 = Math.min(frame.x1, MAP_RECT.x1) - w / 2;
  const y0 = Math.max(frame.y0, MAP_RECT.y0) + h / 2;
  const y1 = Math.min(frame.y1, MAP_RECT.y1) - h / 2;
  const xs = x1 >= x0 ? lin(x0, x1, 9) : [(x0 + x1) / 2];
  const ys = y1 >= y0 ? lin(y0, y1, 7) : [(y0 + y1) / 2];
  return xs
    .flatMap((x) => ys.map((y): Point => [x, y]))
    .filter((p) => insideMap(p, w, h))
    .sort(byDistance(home));
}

const clash = (a: Point, b: Point, w: number, h: number) =>
  Math.abs(a[0] - b[0]) < w + CARD_GAP && Math.abs(a[1] - b[1]) < h + CARD_GAP;

/** 每張牌從自己的位置裡選一個，彼此不重疊（回溯，選擇少的先排；試太多次就放棄） */
function searchSpots(spots: Point[][], w: number, h: number, limit = 40_000): Point[] | null {
  const order = spots.map((_, i) => i).sort((a, b) => spots[a].length - spots[b].length);
  const pick: Point[] = new Array(spots.length);
  let nodes = 0;
  const rec = (k: number): boolean => {
    if (k === order.length) return true;
    const i = order[k];
    for (const p of spots[i]) {
      if (++nodes > limit) return false;
      if (order.slice(0, k).some((j) => clash(pick[j], p, w, h))) continue;
      pick[i] = p;
      if (rec(k + 1)) return true;
    }
    return false;
  };
  return rec(0) ? pick : null;
}

/** 位置的順序：由上而下，中心的高低差在較矮那間的一半以內算同一列、由左而右 */
function readingOrder(rooms: readonly PlanRoom[]): number[] {
  return rooms
    .map((_, i) => i)
    .sort((a, b) => {
      const ra = rooms[a];
      const rb = rooms[b];
      const tol = Math.min(ra.rect.y1 - ra.rect.y0, rb.rect.y1 - rb.rect.y0) / 2;
      return Math.abs(ra.cy - rb.cy) <= tol ? ra.cx - rb.cx : ra.cy - rb.cy;
    });
}

interface Layout {
  size: number;
  /** 照房間擺的（照位置排好）；points 在它們後面接找空位的牌 */
  rooms: PlanRoom[];
  points: Point[];
  swapped: boolean;
  overlapping: number[];
}

function sizesDown(): number[] {
  const out: number[] = [];
  for (let s = SIZE_WITH_IMAGE; s >= SIZE_MIN; s -= 2) out.push(s);
  return out;
}

/** 這組房間＋找空位的牌：擺得下時回傳位置（房間的在前） */
function tryRooms(chosen: PlanRoom[], free: Point[], w: number, h: number): Point[] | null {
  const frame = chosen[0]?.frame ?? MAP_RECT;
  const spots = [
    ...chosen.map((r) => roomSpots(r, w, h)),
    ...free.map((home) => freeSpots(frame, home, w, h)),
  ];
  if (spots.some((s) => !s.length)) return null;
  return searchSpots(spots, w, h);
}

/** 重疊的牌推開（沿著重疊少的那一軸各退一半）；先讓中心留在房間裡，推不開再讓它出房間 */
function pushApart(points: Point[], rooms: (PlanRoom | null)[], w: number, h: number): void {
  for (const inRoom of [true, false])
    for (let round = 0; round < 300; round++) {
      let moved = false;
      for (let i = 0; i < points.length; i++)
        for (let j = 0; j < i; j++) {
          const a = points[i];
          const b = points[j];
          if (!clash(a, b, w, h)) continue;
          const dx = a[0] - b[0];
          const dy = a[1] - b[1];
          const px = w + CARD_GAP - Math.abs(dx) + 0.5;
          const py = h + CARD_GAP - Math.abs(dy) + 0.5;
          if (px < py) {
            const s = dx === 0 ? 1 : Math.sign(dx);
            a[0] += (s * px) / 2;
            b[0] -= (s * px) / 2;
          } else {
            const s = dy === 0 ? 1 : Math.sign(dy);
            a[1] += (s * py) / 2;
            b[1] -= (s * py) / 2;
          }
          moved = true;
        }
      for (const [i, p] of points.entries()) {
        const r = rooms[i];
        if (inRoom && r) {
          p[0] = Math.min(r.rect.x1, Math.max(r.rect.x0, p[0]));
          p[1] = Math.min(r.rect.y1, Math.max(r.rect.y0, p[1]));
        }
        p[0] = Math.min(MAP_RECT.x1 - w / 2, Math.max(MAP_RECT.x0 + w / 2, p[0]));
        p[1] = Math.min(MAP_RECT.y1 - h / 2, Math.max(MAP_RECT.y0 + h / 2, p[1]));
      }
      if (!moved) break;
    }
}

/** 疊在一起的地點（1 起算） */
function overlappingPlaces(points: Point[], w: number, h: number): number[] {
  const bad = new Set<number>();
  for (let i = 0; i < points.length; i++)
    for (let j = 0; j < i; j++)
      if (clash(points[i], points[j], w, h)) {
        bad.add(i + 1);
        bad.add(j + 1);
      }
  return [...bad].sort((a, b) => a - b);
}

/** 找擺法（3.20 的 1～3）；homes＝「配合圖片排列」排好的 6 張（找空位的牌從這裡附近找） */
function layoutPlan(d: Doc, list: PlanRoom[], homes: Point[]): Layout {
  const want = Math.min(PLACE_COUNT, list.length);
  const [w0, h0] = cardSize(d);
  const dims = (size: number) => [(w0 * size) / d.pins.size, (h0 * size) / d.pins.size] as const;
  const free = homes.slice(want, PLACE_COUNT);
  const done = (chosen: PlanRoom[], pts: Point[], size: number, swapped: boolean): Layout => {
    const order = readingOrder(chosen);
    return {
      size,
      rooms: order.map((i) => chosen[i]),
      points: [...order.map((i) => pts[i]), ...pts.slice(chosen.length)],
      swapped,
      overlapping: [],
    };
  };
  /* 1. 前 6 間，每張牌在自己的房間裡試幾個位置 */
  const top = list.slice(0, want);
  for (const size of sizesDown()) {
    const [w, h] = dims(size);
    const pts = tryRooms(top, free, w, h);
    if (pts) return done(top, pts, size, false);
  }
  /* 2. 換房間：照候選的順序一間一間加，擺不下的跳過 */
  if (list.length > want)
    for (const size of sizesDown()) {
      const [w, h] = dims(size);
      const chosen: PlanRoom[] = [];
      for (const r of list) {
        if (chosen.length === want) break;
        if (tryRooms([...chosen, r], [], w, h)) chosen.push(r);
      }
      if (chosen.length < want) continue;
      const pts = tryRooms(chosen, free, w, h);
      if (pts) return done(chosen, pts, size, true);
    }
  /* 3. 最小的牌放在前 6 間的中心，重疊的推開 */
  const [w, h] = dims(SIZE_MIN);
  const order = readingOrder(top);
  const rooms = order.map((i) => top[i]);
  const points: Point[] = [
    ...rooms.map((r): Point => [r.cx, r.cy]),
    ...free.map((p): Point => [p[0], p[1]]),
  ];
  pushApart(points, [...rooms, ...free.map(() => null)], w, h);
  return {
    size: SIZE_MIN,
    rooms,
    points,
    swapped: false,
    overlapping: overlappingPlaces(points, w, h),
  };
}

const toPin = ([x, y]: Point): Pin => [(x - MAP_BOX.x) / MAP_BOX.w, (y - MAP_BOX.y) / MAP_BOX.h];
const toPoint = ([u, v]: Pin): Point => [MAP_BOX.x + MAP_BOX.w * u, MAP_BOX.y + MAP_BOX.h * v];

const sameRooms = (a: readonly PlanRoom[], b: readonly PlanRoom[]) =>
  a.length === b.length &&
  a.every(
    (r, i) =>
      r.name === b[i].name &&
      Math.abs(r.rect.x0 - b[i].rect.x0) < 0.5 &&
      Math.abs(r.rect.y0 - b[i].rect.y0) < 0.5 &&
      Math.abs(r.rect.x1 - b[i].rect.x1) < 0.5 &&
      Math.abs(r.rect.y1 - b[i].rect.y1) < 0.5,
  );

/**
 * 照房間擺牌（直接改 draft；呼叫端先放好圖、「配合圖片排列」排好 6 張）：lists[side] 是那一邊的候選房間（`planRooms`）。
 * 兩邊的房間一樣時連動；不一樣時 B 用候選順序相同的房間放在它的中心、重疊的推開（各自移動）。原位設成擺好的位置。
 */
export function placeFromPlan(d: Doc, lists: [PlanRoom[], PlanRoom[]]): PlanResult {
  const plan = layoutPlan(d, lists[0], d.pins.a.map(toPoint));
  d.pins.size = plan.size;
  plan.rooms.forEach((r, i) => {
    if (r.name) {
      d.rooms[0][i] = r.name;
      d.rooms[1][i] = r.name;
    }
  });
  const a = plan.points.map(toPin);
  let b: Pin[] | null = null;
  let overlapping = plan.overlapping;
  if (d.clue !== 'position' && !sameRooms(lists[0], lists[1])) {
    const [w, h] = cardSize(d);
    const rooms = plan.rooms.map((r) => lists[1][lists[0].indexOf(r)] ?? null);
    const pts = plan.points.map((p, i): Point => {
      const r = rooms[i];
      return r ? [r.cx, r.cy] : [p[0], p[1]];
    });
    pushApart(pts, rooms, w, h);
    b = pts.map(toPin);
    rooms.forEach((r, i) => {
      if (r?.name) d.rooms[1][i] = r.name;
    });
    overlapping = [...new Set([...overlapping, ...overlappingPlaces(pts, w, h)])].sort(
      (x, y) => x - y,
    );
  }
  d.pins.a = a;
  d.pins.b = b;
  d.pins.homes = [a.map(([u, v]) => [u, v]), (b ?? a).map(([u, v]) => [u, v])];
  return { placed: plan.rooms.length, swapped: plan.swapped, overlapping };
}

/** 收到的圖（A、B；只有一張時兩邊同一張） */
export function setPlanImages(d: Doc, a: MapImage, b: MapImage | null): void {
  d.map.images = [a, b ?? a];
}

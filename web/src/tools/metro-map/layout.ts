/**
 * 路線圖的幾何（純計算）：兩站之間只走水平、垂直與 45 度，轉彎的位置整條線一起挑（轉得最少、不穿過別的站）；
 * 共用同一段的路線並排；站名在八個方向裡挑最不擋的。
 * 參考 transit-diagram-studio 的 network／labels 與 metro-map-maker 的 routePoints 的功能，演算法是本站寫的。
 */
import { estimateTextWidth, num } from '@/core/vector';
import {
  type Anchor,
  type Bend,
  CELL,
  type Line,
  type MetroDoc,
  type Station,
  segKey,
} from './model';

export interface P {
  x: number;
  y: number;
}

/** a → b 的折線（含頭尾） */
export function bendPoints(a: P, b: P, kind: Bend): P[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (kind === 'direct' || ax < 1e-6 || ay < 1e-6 || Math.abs(ax - ay) < 1e-6) return [a, b];
  const m = Math.min(ax, ay);
  const sx = Math.sign(dx) * m;
  const sy = Math.sign(dy) * m;
  if (kind === 'diag') return [a, { x: a.x + sx, y: a.y + sy }, b];
  if (kind === 'straight') return [a, { x: b.x - sx, y: b.y - sy }, b];
  const p = { x: a.x + (dx - sx) / 2, y: a.y + (dy - sy) / 2 };
  return [a, p, { x: p.x + sx, y: p.y + sy }, b];
}

const angle = (a: P, b: P) => Math.atan2(b.y - a.y, b.x - a.x);
function turn(a: number, b: number): number {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return ((d > Math.PI ? Math.PI * 2 - d : d) * 180) / Math.PI;
}
/** 轉角的代價：越急越貴 */
const turnCost = (deg: number) => (deg < 1 ? 0 : deg < 50 ? 1 : deg < 95 ? 4 : deg < 140 ? 10 : 16);

export function distToSegment(p: P, a: P, b: P): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = dx * dx + dy * dy;
  const t = l ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

const reverseBend = (b: Bend): Bend => (b === 'diag' ? 'straight' : b === 'straight' ? 'diag' : b);

/** 一條線每一段的轉彎：動態規劃，總代價最小 */
function chooseBends(
  pts: readonly P[],
  fixed: readonly (Bend | undefined)[],
  others: readonly P[],
): Bend[] {
  const kinds: Bend[] = ['diag', 'straight', 'middle'];
  interface Cell {
    kind: Bend;
    out: number;
    cost: number;
    prev: number;
  }
  const table: Cell[][] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i] as P;
    const b = pts[i + 1] as P;
    const f = fixed[i];
    const row: Cell[] = [];
    for (const kind of f ? [f] : kinds) {
      const line = bendPoints(a, b, kind);
      if (line.length === 2 && !f && kind !== 'diag') continue;
      let own = (line.length - 2) * 1.1;
      for (const o of others) {
        if (Math.hypot(o.x - a.x, o.y - a.y) < 0.1 || Math.hypot(o.x - b.x, o.y - b.y) < 0.1)
          continue;
        for (let k = 0; k + 1 < line.length; k++)
          if (distToSegment(o, line[k] as P, line[k + 1] as P) < 0.7) {
            own += 24;
            break;
          }
      }
      const start = angle(line[0] as P, line[1] as P);
      let best = 0;
      let from = -1;
      const before = table[i - 1];
      if (before) {
        best = Number.POSITIVE_INFINITY;
        before.forEach((c, k) => {
          const v = c.cost + turnCost(turn(c.out, start));
          if (v < best) {
            best = v;
            from = k;
          }
        });
      }
      row.push({
        kind,
        out: angle(line[line.length - 2] as P, line[line.length - 1] as P),
        cost: best + own,
        prev: from,
      });
    }
    table.push(row);
  }
  const out: Bend[] = [];
  const last = table[table.length - 1];
  if (!last) return out;
  let k = 0;
  last.forEach((c, i) => {
    if (c.cost < (last[k] as Cell).cost) k = i;
  });
  for (let i = table.length - 1; i >= 0; i--) {
    const c = (table[i] as Cell[])[k] as Cell;
    out.unshift(c.kind);
    k = c.prev;
  }
  return out;
}

/** 平行移動後的折線：每一小段各有位移，相鄰的取交點；回傳點，與每個原頂點對應的位置 */
function offsetLine(pts: readonly P[], off: readonly number[]): { pts: P[]; at: P[] } {
  const out: P[] = [];
  const at: P[] = [];
  const normal = (i: number): P => {
    const a = pts[i] as P;
    const b = pts[i + 1] as P;
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
  };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i] as P;
    const move = (k: number): P => {
      const n = normal(k);
      return { x: p.x + n.x * (off[k] as number), y: p.y + n.y * (off[k] as number) };
    };
    if (i === 0 || i === pts.length - 1) {
      const q = pts.length < 2 ? p : move(i === 0 ? 0 : i - 1);
      out.push(q);
      at.push(q);
      continue;
    }
    const q1 = move(i - 1);
    const q2 = move(i);
    if (Math.hypot(q1.x - q2.x, q1.y - q2.y) < 0.01) {
      out.push(q1);
      at.push(q1);
      continue;
    }
    const n1 = normal(i - 1);
    const n2 = normal(i);
    const cross = n1.x * n2.y - n1.y * n2.x;
    const dot = n1.x * n2.x + n1.y * n2.y;
    if (Math.abs(cross) < 0.05 || dot < -0.75) {
      out.push(q1, q2);
      at.push({ x: (q1.x + q2.x) / 2, y: (q1.y + q2.y) / 2 });
      continue;
    }
    /* 兩條平行線的交點 */
    const o1 = off[i - 1] as number;
    const o2 = off[i] as number;
    const q = {
      x: p.x + (o1 * n2.y - o2 * n1.y) / cross,
      y: p.y + (o2 * n1.x - o1 * n2.x) / cross,
    };
    out.push(q);
    at.push(q);
  }
  return { pts: out, at };
}

/** 折線的圓角路徑 */
export function roundPath(pts: readonly P[], radius: number): string {
  const first = pts[0];
  if (!first) return '';
  let d = `M${num(first.x)} ${num(first.y)}`;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i] as P;
    const next = pts[i + 1];
    const prev = pts[i - 1] as P;
    if (!next) {
      d += `L${num(p.x)} ${num(p.y)}`;
      continue;
    }
    const l1 = Math.hypot(p.x - prev.x, p.y - prev.y);
    const l2 = Math.hypot(next.x - p.x, next.y - p.y);
    const t = Math.min(radius, l1 / 2, l2 / 2);
    if (t < 0.5 || turn(angle(prev, p), angle(p, next)) < 1) {
      d += `L${num(p.x)} ${num(p.y)}`;
      continue;
    }
    d += `L${num(p.x - ((p.x - prev.x) / l1) * t)} ${num(p.y - ((p.y - prev.y) / l1) * t)}Q${num(p.x)} ${num(p.y)} ${num(p.x + ((next.x - p.x) / l2) * t)} ${num(p.y + ((next.y - p.y) / l2) * t)}`;
  }
  return d;
}

export interface DrawnLine {
  line: Line;
  pts: P[];
}
export interface DrawnStation {
  station: Station;
  /** 每條停靠的線在這一站的位置 */
  dots: { line: Line; p: P }[];
}
export interface MapLayout {
  lines: DrawnLine[];
  stations: DrawnStation[];
  /** 編輯用：每一段的中線與用到它的線 */
  segments: { key: string; a: string; b: string; pts: P[]; lines: string[]; bend: Bend }[];
  /** 站號（R01…）：路線 id → 站 id → 站號 */
  numbers: Map<string, Map<string, string>>;
}

export type View = 'pl' | 'gm';

/** 玩家版看不到的線與站 */
export const lineShown = (l: Line, view: View): boolean => view === 'gm' || l.state !== 'phantom';
export const stationShown = (d: MetroDoc, s: Station, view: View): boolean =>
  view === 'gm' || s.state !== 'phantom' || d.phantom !== 'hide';

/** 站號：照停靠的順序；不存在的車站不編號（不然玩家看得出少一號） */
export function numberStations(d: MetroDoc): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>();
  const by = new Map(d.stations.map((s) => [s.id, s]));
  for (const l of d.lines) {
    const m = new Map<string, string>();
    out.set(l.id, m);
    if (!l.code || l.branch) continue;
    let n = 0;
    for (const sid of l.stops) {
      if (l.skips.includes(sid) || m.has(sid)) continue;
      if (by.get(sid)?.state === 'phantom') m.set(sid, `${l.code}??`);
      else m.set(sid, `${l.code}${String(++n).padStart(2, '0')}`);
    }
  }
  return out;
}

export function layoutMap(d: MetroDoc, view: View): MapLayout {
  const by = new Map(d.stations.map((s) => [s.id, s]));
  const at = (sid: string): P => {
    const s = by.get(sid) as Station;
    return { x: s.x * CELL, y: s.y * CELL };
  };
  const unit = (sid: string): P => by.get(sid) as Station;
  /* 實際畫的站序：玩家版把頭尾的「不存在的車站」去掉，免得線伸出去沒有站 */
  const route = (l: Line): string[] => {
    let s = l.stops;
    if (view === 'pl' && d.phantom === 'hide') {
      const gone = (x?: string) => !!x && by.get(x)?.state === 'phantom';
      let i = 0;
      let j = s.length;
      while (i < j && gone(s[i])) i++;
      while (j > i && gone(s[j - 1])) j--;
      s = s.slice(i, j);
    }
    return l.loop && s.length > 2 ? [...s, s[0] as string] : s;
  };

  /* 轉彎：每一段（兩站之間）只決定一次，共用的線一起走；不存在的線最後才挑，不影響其他線 */
  const bends = new Map<string, Bend>(Object.entries(d.bends));
  const others = d.stations.filter((s) => s.state !== 'phantom');
  const order = [...d.lines].sort(
    (a, b) => Number(a.state === 'phantom') - Number(b.state === 'phantom'),
  );
  for (const l of order) {
    const s = l.loop && l.stops.length > 2 ? [...l.stops, l.stops[0] as string] : l.stops;
    const fixed = s.slice(1).map((b, i) => {
      const a = s[i] as string;
      const v = bends.get(segKey(a, b));
      return v && (a < b ? v : reverseBend(v));
    });
    chooseBends(s.map(unit), fixed, others).forEach((v, i) => {
      const a = s[i] as string;
      const b = s[i + 1] as string;
      const k = segKey(a, b);
      if (!bends.has(k)) bends.set(k, a < b ? v : reverseBend(v));
    });
  }

  /* 並排：同一段有幾條線，各自往旁邊移；正反方向跟著先經過的線，整條路上不會左右互換 */
  const shown = d.lines.filter((l) => lineShown(l, view));
  const seg = new Map<string, { lines: string[]; dir: 1 | -1 }>();
  for (const l of shown) {
    const s = route(l);
    let same = true;
    for (let i = 0; i + 1 < s.length; i++) {
      const a = s[i] as string;
      const b = s[i + 1] as string;
      const k = segKey(a, b);
      const forward = a < b;
      const e = seg.get(k);
      if (e) {
        if (!e.lines.includes(l.id)) e.lines.push(l.id);
        same = (e.dir === 1) === forward;
      } else seg.set(k, { lines: [l.id], dir: forward === same ? 1 : -1 });
    }
  }
  const spacing = d.lineWidth * 1.15;
  const dots = new Map<string, { line: Line; p: P }[]>();
  const lines: DrawnLine[] = [];
  for (const l of shown) {
    const s = route(l);
    if (!s.length) continue;
    const pts: P[] = [at(s[0] as string)];
    const off: number[] = [];
    const where = [0];
    for (let i = 0; i + 1 < s.length; i++) {
      const a = s[i] as string;
      const b = s[i + 1] as string;
      const e = seg.get(segKey(a, b)) as { lines: string[]; dir: 1 | -1 };
      const v = bends.get(segKey(a, b)) as Bend;
      const part = bendPoints(at(a), at(b), a < b ? v : reverseBend(v));
      const travel = (a < b ? 1 : -1) * e.dir;
      const o = (e.lines.indexOf(l.id) - (e.lines.length - 1) / 2) * spacing * travel;
      for (const p of part.slice(1)) {
        pts.push(p);
        off.push(o);
      }
      where.push(pts.length - 1);
    }
    const moved = offsetLine(pts, off);
    /* 環狀線：頭尾接起來 */
    if (l.loop && moved.pts.length > 2) moved.pts.push(moved.pts[0] as P);
    lines.push({ line: l, pts: moved.pts });
    s.forEach((sid, i) => {
      if (l.skips.includes(sid) || (l.loop && i === s.length - 1 && i > 0)) return;
      const list = dots.get(sid) ?? [];
      list.push({ line: l, p: moved.at[where[i] as number] as P });
      dots.set(sid, list);
    });
  }
  const stations: DrawnStation[] = [];
  for (const s of d.stations) {
    if (!stationShown(d, s, view)) continue;
    const list = dots.get(s.id) ?? [];
    /* 玩家版：只有「不存在的線」會停的站，跟著看不到 */
    if (view === 'pl' && !list.length && d.lines.some((l) => l.stops.includes(s.id))) {
      const only = d.lines.filter((l) => l.stops.includes(s.id) && !l.skips.includes(s.id));
      if (only.length && only.every((l) => l.state === 'phantom')) continue;
    }
    stations.push({ station: s, dots: list.length ? list : [] });
  }
  return {
    lines,
    stations,
    segments: [...seg].map(([key, e]) => {
      const [a = '', b = ''] = key.split('|');
      const bend = bends.get(key) as Bend;
      return { key, a, b, pts: bendPoints(at(a), at(b), bend), lines: e.lines, bend };
    }),
    numbers: numberStations(d),
  };
}

/* ---------- 站名的位置 ---------- */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface LabelInput {
  id: string;
  at: P;
  /** 站的記號的半徑（站名離它一點距離） */
  r: number;
  anchor: Anchor;
  /** 每行的字與字級（第一行是站名） */
  rows: { text: string; size: number }[];
  weight: number;
}
export interface LabelPlace {
  id: string;
  box: Box;
  align: 'start' | 'middle' | 'end';
}

const D = Math.SQRT1_2;
const DIRS: Record<Exclude<Anchor, 'auto'>, [number, number]> = {
  e: [1, 0],
  w: [-1, 0],
  n: [0, -1],
  s: [0, 1],
  ne: [D, -D],
  se: [D, D],
  nw: [-D, -D],
  sw: [-D, D],
};
const CANDIDATES: Exclude<Anchor, 'auto'>[] = ['e', 'w', 'se', 'ne', 'sw', 'nw', 's', 'n'];

const overlap = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** 線段落在方框裡的長度（取樣） */
function insideLength(a: P, b: P, box: Box): number {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(l / 4));
  let c = 0;
  for (let i = 0; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n;
    const y = a.y + ((b.y - a.y) * i) / n;
    if (x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h) c++;
  }
  return (c / (n + 1)) * l;
}

export function labelBox(l: LabelInput, dir: Exclude<Anchor, 'auto'>): LabelPlace {
  const w = Math.max(...l.rows.map((r) => estimateTextWidth(r.text, r.size)), 1);
  const h = l.rows.reduce((s, r) => s + r.size * 1.2, 0);
  const [dx, dy] = DIRS[dir];
  const gap = l.r + 5;
  const px = l.at.x + dx * gap;
  const py = l.at.y + dy * gap;
  const x = dx > 0.1 ? px : dx < -0.1 ? px - w : px - w / 2;
  const y = dy > 0.1 ? py : dy < -0.1 ? py - h : py - h / 2;
  return {
    id: l.id,
    box: { x, y, w, h },
    align: dx > 0.1 ? 'start' : dx < -0.1 ? 'end' : 'middle',
  };
}

export function placeLabels(
  labels: readonly LabelInput[],
  lines: readonly { pts: readonly P[]; width: number }[],
  bounds: Box,
): Map<string, LabelPlace> {
  const out = new Map<string, LabelPlace>();
  const put: Box[] = [];
  const manual = labels.filter((l) => l.anchor !== 'auto');
  const auto = labels
    .filter((l) => l.anchor === 'auto')
    .sort((a, b) => b.weight - a.weight || (a.id < b.id ? -1 : 1));
  const marks = labels.map((l) => ({
    id: l.id,
    box: { x: l.at.x - l.r, y: l.at.y - l.r, w: l.r * 2, h: l.r * 2 },
  }));
  for (const l of manual) {
    const p = labelBox(l, l.anchor as Exclude<Anchor, 'auto'>);
    out.set(l.id, p);
    put.push(p.box);
  }
  for (const l of auto) {
    let best: LabelPlace | null = null;
    let bestCost = Number.POSITIVE_INFINITY;
    CANDIDATES.forEach((dir, i) => {
      const p = labelBox(l, dir);
      const b = p.box;
      const wide: Box = { x: b.x - 2, y: b.y - 2, w: b.w + 4, h: b.h + 4 };
      let cost = i * 1.5;
      for (const o of put) if (overlap(wide, o)) cost += 120 + overlap(wide, o) / 8;
      for (const m of marks) if (m.id !== l.id && overlap(wide, m.box)) cost += 70;
      for (const line of lines) {
        const pad = line.width / 2;
        const fat: Box = { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 };
        for (let k = 0; k + 1 < line.pts.length; k++) {
          const n = insideLength(line.pts[k] as P, line.pts[k + 1] as P, fat);
          if (n > 0) cost += 25 + n;
        }
      }
      if (
        b.x < bounds.x ||
        b.y < bounds.y ||
        b.x + b.w > bounds.x + bounds.w ||
        b.y + b.h > bounds.y + bounds.h
      )
        cost += 200;
      if (cost < bestCost) {
        best = p;
        bestCost = cost;
      }
    });
    if (best) {
      out.set(l.id, best);
      put.push((best as LabelPlace).box);
    }
  }
  return out;
}

/* ---------- 怎麼搭車 ---------- */

export interface Leg {
  line: Line;
  stops: string[];
}

/** 最方便的搭法（一站 1、轉乘 4）；到不了是 null */
export function findRoute(d: MetroDoc, from: string, to: string, all = false): Leg[] | null {
  if (from === to) return null;
  const by = new Map(d.stations.map((s) => [s.id, s]));
  const ok = (l: Line) => l.state === 'open' || (all && l.state === 'phantom');
  const stops = (l: Line, s: string) => {
    const x = by.get(s);
    return !!x && !l.skips.includes(s) && (x.state === 'open' || (all && x.state === 'phantom'));
  };
  interface Node {
    s: string;
    l: Line;
    cost: number;
    prev: Node | null;
  }
  const lines = d.lines.filter(ok);
  let open: Node[] = lines
    .filter((l) => l.stops.includes(from) && stops(l, from))
    .map((l) => ({ s: from, l, cost: 0, prev: null }));
  const done = new Set<string>();
  while (open.length) {
    let best = open[0] as Node;
    for (const n of open) if (n.cost < best.cost) best = n;
    open = open.filter((n) => n !== best);
    const k = `${best.s} ${best.l.id}`;
    if (done.has(k)) continue;
    done.add(k);
    if (best.s === to) {
      const legs: Leg[] = [];
      for (let n: Node | null = best; n; n = n.prev) {
        const head = legs[0];
        if (head && head.line === n.l) head.stops.unshift(n.s);
        else legs.unshift({ line: n.l, stops: [n.s] });
      }
      return legs.filter((x) => x.stops.length > 1);
    }
    const { l } = best;
    const n = l.stops.length;
    l.stops.forEach((s, i) => {
      if (s !== best.s) return;
      for (const step of [1, -1]) {
        /* 跳過不停的站 */
        for (let j = i + step, c = 0; c < n; j += step, c++) {
          if ((j < 0 || j >= n) && !l.loop) break;
          const next = l.stops[((j % n) + n) % n] as string;
          if (next === best.s) break;
          if (!stops(l, next)) continue;
          open.push({ s: next, l, cost: best.cost + 1, prev: best });
          break;
        }
      }
    });
    if (stops(l, best.s))
      for (const o of lines)
        if (o !== l && o.stops.includes(best.s) && stops(o, best.s))
          open.push({ s: best.s, l: o, cost: best.cost + 4, prev: best });
  }
  return null;
}

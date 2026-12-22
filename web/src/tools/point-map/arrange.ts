/**
 * 自動排列（規格 F33）：照連線把一頁的地點排開一次。純計算，同樣的資料一定得到同樣的結果。
 *
 * 做法：每一群連在一起的地點先照「隔幾條路」決定彼此該離多遠，從中心往外一圈一圈放好，再反覆往理想的距離靠
 * （stress majorization）；最後把重疊的推開、對齊格線。沒有連線的排成一列放在下面。
 */
import type { Point } from '@/core/path';
import { GRID_STEP, type Place, type Route } from './model';

export interface ArrangeResult {
  /** 地點 id → 新的左上角 */
  at: Map<string, Point>;
  /** 排好之後需要的大小（含四周留白） */
  w: number;
  h: number;
}

/** 四周留白、一條路至少看得到多長、沒有相連的兩個之間至少多寬 */
const EDGE = 60;
const ROUTE_GAP = 90;
const FREE_GAP = 50;
const ROUNDS = 240;

interface Node {
  id: string;
  w: number;
  h: number;
  x: number;
  y: number;
}

/** 每一群（連在一起的地點），大的在前 */
function groupsOf(ids: readonly string[], links: readonly (readonly [string, string])[]) {
  const root = new Map(ids.map((id) => [id, id]));
  const find = (id: string): string => {
    let r = id;
    while (root.get(r) !== r) r = root.get(r) as string;
    return r;
  };
  for (const [a, b] of links) root.set(find(b), find(a));
  const out = new Map<string, string[]>();
  for (const id of ids) out.set(find(id), [...(out.get(find(id)) ?? []), id]);
  return [...out.values()].sort((a, b) => b.length - a.length);
}

/** 兩兩之間隔幾條路 */
function hops(ids: readonly string[], links: readonly (readonly [string, string])[]): number[][] {
  const at = new Map(ids.map((id, i) => [id, i]));
  const next = ids.map(() => new Set<number>());
  for (const [a, b] of links) {
    const i = at.get(a);
    const j = at.get(b);
    if (i === undefined || j === undefined) continue;
    next[i].add(j);
    next[j].add(i);
  }
  return ids.map((_, s) => {
    const d = ids.map(() => -1);
    d[s] = 0;
    const queue = [s];
    for (let k = 0; k < queue.length; k++)
      for (const j of next[queue[k]])
        if (d[j] < 0) {
          d[j] = d[queue[k]] + 1;
          queue.push(j);
        }
    return d;
  });
}

/** 一群的排法（中心座標） */
function solve(nodes: Node[], links: readonly (readonly [string, string])[]): void {
  const n = nodes.length;
  if (n === 1) return;
  const d = hops(
    nodes.map((p) => p.id),
    links,
  );
  const size = nodes.reduce((s, p) => s + Math.hypot(p.w, p.h), 0) / n;
  const step = size * 0.8 + ROUTE_GAP;
  /* 起點：離大家最近的放中間，其他照隔幾條路一圈一圈放；同一圈照鄰居的角度排，少一點交叉 */
  const spread = d.map((row) => Math.max(...row) * 1000 + row.reduce((s, v) => s + v, 0));
  const mid = spread.indexOf(Math.min(...spread));
  const angle = nodes.map(() => 0);
  for (let ring = 1; ring <= Math.max(...d[mid]); ring++) {
    const list = nodes.map((_, i) => i).filter((i) => d[mid][i] === ring);
    const want = (i: number) => {
      const from = nodes.map((_, j) => j).filter((j) => d[mid][j] === ring - 1 && d[i][j] === 1);
      return ring === 1 ? list.indexOf(i) : from.reduce((s, j) => s + angle[j], 0) / from.length;
    };
    const order = list.map((i) => [i, want(i)] as const).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    order.forEach(([i], k) => {
      angle[i] = (k / list.length) * Math.PI * 2 + ring * 0.35;
      nodes[i].x = Math.cos(angle[i]) * step * ring * 1.25;
      nodes[i].y = Math.sin(angle[i]) * step * ring * 0.8;
    });
  }
  /* 往理想的距離靠：每一輪把每個地點移到「大家希望它在的位置」的加權平均 */
  for (let round = 0; round < ROUNDS; round++)
    for (let i = 0; i < n; i++) {
      let sx = 0;
      let sy = 0;
      let sw = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const ideal = d[i][j] * step;
        const weight = 1 / (ideal * ideal);
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const L = Math.hypot(dx, dy) || 1;
        sx += weight * (nodes[j].x + (dx / L) * ideal);
        sy += weight * (nodes[j].y + (dy / L) * ideal);
        sw += weight;
      }
      nodes[i].x = sx / sw;
      nodes[i].y = sy / sw;
    }
  /* 橫的紙比較常用：高的轉成寬的 */
  const wide = Math.max(...nodes.map((p) => p.x)) - Math.min(...nodes.map((p) => p.x));
  const tall = Math.max(...nodes.map((p) => p.y)) - Math.min(...nodes.map((p) => p.y));
  if (tall > wide * 1.1) for (const p of nodes) [p.x, p.y] = [p.y, p.x];
}

/** 推開靠太近的（相連的留得比較寬，路才看得到） */
function separate(nodes: Node[], near: (a: string, b: string) => boolean): void {
  for (let round = 0; round < 400; round++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const gap = near(a.id, b.id) ? ROUTE_GAP * 0.8 : FREE_GAP;
        const ox = (a.w + b.w) / 2 + gap - Math.abs(a.x - b.x);
        const oy = (a.h + b.h) / 2 + gap - Math.abs(a.y - b.y);
        if (ox <= 0.01 || oy <= 0.01) continue;
        moved = true;
        if (ox < oy) {
          const s = a.x < b.x || (a.x === b.x && i < j) ? 1 : -1;
          a.x -= (s * ox) / 2;
          b.x += (s * ox) / 2;
        } else {
          const s = a.y < b.y || (a.y === b.y && i < j) ? 1 : -1;
          a.y -= (s * oy) / 2;
          b.y += (s * oy) / 2;
        }
      }
    if (!moved) return;
  }
}

/** 比紙還寬（例如一長串）時往中間擠，擠不下的自己上下錯開 */
function fold(nodes: Node[], near: (a: string, b: string) => boolean, max: number): void {
  for (let round = 0; round < 8; round++) {
    const left = Math.min(...nodes.map((p) => p.x - p.w / 2));
    const right = Math.max(...nodes.map((p) => p.x + p.w / 2));
    if (right - left <= max) return;
    const mid = (left + right) / 2;
    const k = (max / (right - left)) * 0.96;
    nodes.forEach((p, i) => {
      p.x = mid + (p.x - mid) * k;
      /* 全部在同一條線上時要先有一點高低才推得開 */
      p.y = p.y * 1.05 + (i % 2 ? 1 : -1) * 12;
    });
    separate(nodes, near);
  }
}

const snap = (v: number) => Math.round(v / GRID_STEP) * GRID_STEP;

export function arrangePlaces(
  places: readonly Place[],
  routes: readonly Route[],
  sheet: { w: number; h: number },
  /** 上面多留多少（印標題的時候） */
  head = 0,
): ArrangeResult {
  const ids = new Set(places.map((p) => p.id));
  const links = routes.filter((r) => ids.has(r.a) && ids.has(r.b)).map((r) => [r.a, r.b] as const);
  const pair = new Set(links.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  const near = (a: string, b: string) => pair.has(`${a}|${b}`);
  const byId = new Map(places.map((p) => [p.id, p]));
  const at = new Map<string, Point>();
  /* 一群一群往右放，放不下就換到下一排 */
  const rowW = Math.max(sheet.w, 800) - EDGE * 2;
  let x = 0;
  let y = 0;
  let rowH = 0;
  let maxX = 0;
  for (const group of groupsOf(
    places.map((p) => p.id),
    links,
  )) {
    const nodes = group.map((id) => {
      const p = byId.get(id) as Place;
      return { id, w: p.w, h: p.h, x: 0, y: 0 };
    });
    solve(nodes, links);
    separate(nodes, near);
    fold(nodes, near, Math.max(sheet.w, 1200) - EDGE * 2);
    const left = Math.min(...nodes.map((p) => p.x - p.w / 2));
    const top = Math.min(...nodes.map((p) => p.y - p.h / 2));
    const w = Math.max(...nodes.map((p) => p.x + p.w / 2)) - left;
    const h = Math.max(...nodes.map((p) => p.y + p.h / 2)) - top;
    if (x > 0 && x + w > rowW) {
      x = 0;
      y += rowH + FREE_GAP;
      rowH = 0;
    }
    for (const p of nodes)
      at.set(p.id, { x: x + p.x - p.w / 2 - left, y: y + p.y - p.h / 2 - top });
    x += w + FREE_GAP;
    maxX = Math.max(maxX, x - FREE_GAP);
    rowH = Math.max(rowH, h);
  }
  const needW = maxX + EDGE * 2;
  const needH = y + rowH + EDGE * 2 + head;
  /* 紙比較大時放在中間 */
  const dx = EDGE + Math.max(0, sheet.w - needW) / 2;
  const dy = EDGE + head + Math.max(0, sheet.h - needH) / 2;
  let w = 0;
  let h = 0;
  for (const [id, p] of at) {
    const q = { x: snap(p.x + dx), y: snap(p.y + dy) };
    at.set(id, q);
    const src = byId.get(id) as Place;
    w = Math.max(w, q.x + src.w + EDGE);
    h = Math.max(h, q.y + src.h + EDGE);
  }
  return { at, w: Math.ceil(w), h: Math.ceil(h) };
}

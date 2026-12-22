/**
 * 自動排列（規格 F33）：照連線把一頁的地點排開一次。純計算，同樣的資料一定得到同樣的結果。
 *
 * 做法：每一群連在一起的地點先照「隔幾條路」決定彼此該離多遠，從中心往外一圈一圈放好，再反覆往理想的距離靠
 * （stress majorization）；最後把重疊的推開、對齊格線。沒有連線的排成一列放在下面。
 * 比紙寬（一長串）或超出最大的紙（很多個）時，也試放寬寬度、一列一列排（長的一串像蛇一樣來回），
 * 挑路線短、少穿過別人、紙小的；還放不下就縮小間距。真的放不下時回傳 null。
 */
import type { Point } from '@/core/path';
import { type Box, boxesTouch, centerOf, segmentHitsBox } from './geometry';
import { GRID_STEP, type Place, type Route, SHEET_MAX } from './model';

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
/** 推開時相連的兩個之間留多寬（比沒有相連的寬） */
const LINK_GAP = ROUTE_GAP * 0.8;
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
        const roomX = Math.abs(a.x - b.x) - (a.w + b.w) / 2;
        const roomY = Math.abs(a.y - b.y) - (a.h + b.h) / 2;
        if (Math.max(roomX, roomY) >= LINK_GAP) continue;
        const gap = near(a.id, b.id) ? LINK_GAP : FREE_GAP;
        const [ox, oy] = [gap - roomX, gap - roomY];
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

const widthOf = (nodes: readonly Node[]) =>
  Math.max(...nodes.map((p) => p.x + p.w / 2)) - Math.min(...nodes.map((p) => p.x - p.w / 2));

const snap = (v: number) => Math.round(v / GRID_STEP) * GRID_STEP;

type Links = readonly (readonly [string, string])[];
/** 排好的一種：地點 id → 左上角（從 0,0 算） */
type Spots = Map<string, Point>;

/** 一群一群往右放，放不下就換到下一排 */
function pack(groups: readonly (readonly Node[])[], width: number): Spots {
  const at: Spots = new Map();
  let x = 0;
  let y = 0;
  let rowH = 0;
  for (const nodes of groups) {
    const left = Math.min(...nodes.map((p) => p.x - p.w / 2));
    const top = Math.min(...nodes.map((p) => p.y - p.h / 2));
    const w = Math.max(...nodes.map((p) => p.x + p.w / 2)) - left;
    const h = Math.max(...nodes.map((p) => p.y + p.h / 2)) - top;
    if (x > 0 && x + w > width) {
      x = 0;
      y += rowH + FREE_GAP;
      rowH = 0;
    }
    for (const p of nodes)
      at.set(p.id, { x: x + p.x - p.w / 2 - left, y: y + p.y - p.h / 2 - top });
    x += w + FREE_GAP;
    rowH = Math.max(rowH, h);
  }
  return at;
}

/** 一列一列排：寬度到了就換列 */
function inRows(list: readonly Place[], width: number, gap: number, turn: Turn): Spots {
  const rows: { row: Place[]; w: number }[] = [];
  for (const p of list) {
    const last = rows.at(-1);
    if (last && last.w + gap + p.w <= width) {
      last.row.push(p);
      last.w += gap + p.w;
    } else rows.push({ row: [p], w: p.w });
  }
  const full = Math.max(...rows.map((r) => r.w));
  const at: Spots = new Map();
  let y = 0;
  rows.forEach(({ row, w }, i) => {
    const back = turn === 'snake' && i % 2 === 1;
    if (back) row.reverse();
    else if (turn !== 'snake') row.sort((a, b) => turn(a) - turn(b));
    const tall = Math.max(...row.map((p) => p.h));
    let x = back ? full - w : 0;
    for (const p of row) {
      at.set(p.id, { x, y: y + (tall - p.h) / 2 });
      x += p.w + gap;
    }
    y += tall + gap;
  });
  return at;
}

/** 每一列怎麼排：來回走（單數列從右邊開始，前後兩個永遠在隔壁），或照一個數字由小到大 */
type Turn = 'snake' | ((p: Place) => number);

/** 走訪的順序：每一群從最邊邊的那一個開始一路走到底，再回頭走岔路（先短後長，長的留在最後才不會折回來） */
function walkOrder(groups: readonly (readonly string[])[], links: Links): string[] {
  const out: string[] = [];
  for (const ids of groups) {
    const d = hops(ids, links);
    const far = d.map((row) => Math.max(...row));
    const start = far.indexOf(Math.max(...far));
    const done = new Set<number>();
    const visit = (i: number) => {
      done.add(i);
      out.push(ids[i]);
      const next = ids.map((_, j) => j).filter((j) => d[i][j] === 1);
      /* 離起點越遠的岔路越後面走 */
      const deep = (j: number) => Math.max(...ids.map((_, k) => (d[j][k] < d[i][k] ? d[j][k] : 0)));
      for (const j of next.sort((a, b) => deep(a) - deep(b) || a - b)) if (!done.has(j)) visit(j);
    };
    visit(start);
  }
  return out;
}

/** 排得好不好：路線的總長，加上穿過別的地點的懲罰（愈小愈好） */
function costOf(spots: Spots, byId: ReadonlyMap<string, Place>, links: Links): number {
  const boxes = [...spots].map(([id, q]): [string, Box] => {
    const p = byId.get(id) as Place;
    return [id, { ...q, w: p.w, h: p.h }];
  });
  const mid = new Map(boxes.map(([id, b]) => [id, centerOf(b)]));
  let cost = 0;
  for (const [a, b] of links) {
    const [q, r] = [mid.get(a) as Point, mid.get(b) as Point];
    cost += Math.hypot(q.x - r.x, q.y - r.y);
    for (const [id, box] of boxes)
      if (id !== a && id !== b && segmentHitsBox(q, r, box)) cost += 300;
  }
  return cost;
}

/** 對齊格線、留白、紙比較大時放中間；放不進最大的紙、或有重疊時 null */
function settle(
  spots: Spots,
  byId: ReadonlyMap<string, Place>,
  sheet: { w: number; h: number },
  head: number,
): ArrangeResult | null {
  const size = (id: string) => byId.get(id) as Place;
  const list = [...spots];
  const needW = Math.max(...list.map(([id, q]) => q.x + size(id).w)) + EDGE * 2;
  const needH = Math.max(...list.map(([id, q]) => q.y + size(id).h)) + EDGE * 2 + head;
  const dx = EDGE + Math.max(0, sheet.w - needW) / 2;
  const dy = EDGE + head + Math.max(0, sheet.h - needH) / 2;
  const at: Spots = new Map(list.map(([id, q]) => [id, { x: snap(q.x + dx), y: snap(q.y + dy) }]));
  const boxes = [...at].map(([id, q]) => ({ ...q, w: size(id).w, h: size(id).h }));
  const w = Math.ceil(Math.max(...boxes.map((b) => b.x + b.w)) + EDGE);
  const h = Math.ceil(Math.max(...boxes.map((b) => b.y + b.h)) + EDGE);
  if (w > SHEET_MAX || h > SHEET_MAX) return null;
  if (boxes.some((a, i) => boxes.slice(0, i).some((b) => boxesTouch(a, b)))) return null;
  return { at, w, h };
}

/** 排不進最大的紙時，一列一列排的間距：從寬的開始試 */
const ROW_GAPS = [80, 60, 40, 24] as const;

export function arrangePlaces(
  places: readonly Place[],
  routes: readonly Route[],
  sheet: { w: number; h: number },
  /** 上面多留多少（印標題的時候） */
  head = 0,
): ArrangeResult | null {
  const byId = new Map(places.map((p) => [p.id, p]));
  const links: Links = routes
    .filter((r) => byId.has(r.a) && byId.has(r.b))
    .map((r) => [r.a, r.b] as const);
  const pair = new Set(links.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  const near = (a: string, b: string) => pair.has(`${a}|${b}`);
  const groups = groupsOf(
    places.map((p) => p.id),
    links,
  );
  const solved = groups.map((ids) => {
    const nodes = ids.map((id) => {
      const p = byId.get(id) as Place;
      return { id, w: p.w, h: p.h, x: 0, y: 0 };
    });
    solve(nodes, links);
    separate(nodes, near);
    return nodes;
  });
  /** 一群最寬 max、一排最寬 width */
  const organic = (max: number, width: number) =>
    pack(
      solved.map((nodes) => {
        const own = nodes.map((p) => ({ ...p }));
        fold(own, near, max - EDGE * 2);
        return own;
      }),
      width - EDGE * 2,
    );
  let best: ArrangeResult | null = null;
  let least = Number.POSITIVE_INFINITY;
  const consider = (spots: Spots) => {
    const r = settle(spots, byId, sheet, head);
    if (!r) return;
    /* 紙愈小愈好，比起直的長條寧可橫的 */
    const cost = costOf(r.at, byId, links) + Math.max(r.w, r.h * 1.4);
    if (cost < least) [best, least] = [r, cost];
  };
  const most = Math.max(sheet.w, 1200);
  consider(organic(most, Math.max(sheet.w, 800)));
  /* 不必擠就放得下的，就是它了 */
  if (best && solved.every((nodes) => widthOf(nodes) <= most - EDGE * 2)) return best;
  /* 往兩個方向長 */
  const wide = [2000, 2800, SHEET_MAX - GRID_STEP].filter((w) => w > sheet.w);
  for (const w of wide) consider(organic(w, w));
  /* 一列一列排：走訪的順序（像蛇一樣來回），或照上面排出來的上下左右 */
  const spread = organic(1e6, SHEET_MAX);
  const spot = (p: Place) => spread.get(p.id) as Point;
  const walk = walkOrder(groups, links).map((id) => byId.get(id) as Place);
  const byRow = [...places].sort((a, b) => spot(a).y + a.h / 2 - spot(b).y - b.h / 2);
  const byHeight = [...places].sort((a, b) => b.h - a.h || b.w - a.w);
  const inner = SHEET_MAX - EDGE * 2 - GRID_STEP;
  for (const gap of ROW_GAPS) {
    for (let w = 960; w <= inner; w += 280) {
      consider(inRows(walk, w, gap, 'snake'));
      consider(inRows(byRow, w, gap, (p) => spot(p).x));
    }
    if (best) return best;
  }
  /* 最後不管連線，只求放得下 */
  consider(inRows(byHeight, inner, ROW_GAPS[ROW_GAPS.length - 1], () => 0));
  return best;
}

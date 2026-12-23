/**
 * 流程圖的計算：格子大小、連線的路徑、自動排列、從頁面與內文的連結產生。不碰畫面。
 */
import { type FlowEdge, type FlowNode, newId, nodeLabel, type Page } from './model';

export const NODE_W = 136;
export const NODE_H = 44;
export const DIAMOND_W = 168;
export const DIAMOND_H = 72;
export const SNAP = 10;
const GAP_X = 96;
const GAP_Y = 36;

export const sizeOf = (n: Pick<FlowNode, 'shape'>): { w: number; h: number } =>
  n.shape === 'diamond' ? { w: DIAMOND_W, h: DIAMOND_H } : { w: NODE_W, h: NODE_H };

export const snap = (v: number): number => Math.round(v / SNAP) * SNAP;

export interface Point {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 整張圖的範圍（含留白） */
export function boundsOf(nodes: readonly FlowNode[], pad = 40): Box {
  if (!nodes.length) return { x: -200, y: -80, w: 400, h: 160 };
  let x0 = Number.POSITIVE_INFINITY;
  let y0 = Number.POSITIVE_INFINITY;
  let x1 = Number.NEGATIVE_INFINITY;
  let y1 = Number.NEGATIVE_INFINITY;
  for (const n of nodes) {
    const { w, h } = sizeOf(n);
    x0 = Math.min(x0, n.x - w / 2);
    x1 = Math.max(x1, n.x + w / 2);
    y0 = Math.min(y0, n.y - h / 2);
    y1 = Math.max(y1, n.y + h / 2);
  }
  return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
}

type Side = 'l' | 'r' | 't' | 'b';
const DIR: Record<Side, Point> = {
  l: { x: -1, y: 0 },
  r: { x: 1, y: 0 },
  t: { x: 0, y: -1 },
  b: { x: 0, y: 1 },
};

const port = (n: FlowNode, side: Side): Point => {
  const { w, h } = sizeOf(n);
  return { x: n.x + (DIR[side].x * w) / 2, y: n.y + (DIR[side].y * h) / 2 };
};

/** 從哪一邊出去、從哪一邊進來：看兩個格子之間空出來的是左右還是上下 */
function sides(a: FlowNode, b: FlowNode): [Side, Side] {
  const gapX = Math.abs(b.x - a.x) - (sizeOf(a).w + sizeOf(b).w) / 2;
  const gapY = Math.abs(b.y - a.y) - (sizeOf(a).h + sizeOf(b).h) / 2;
  if (gapX >= 16 || gapX >= gapY) return b.x >= a.x ? ['r', 'l'] : ['l', 'r'];
  return b.y >= a.y ? ['b', 't'] : ['t', 'b'];
}

export interface EdgePath {
  d: string;
  /** 文字放的位置 */
  mid: Point;
  /** 箭頭：尖端與方向（弧度） */
  end: Point & { angle: number };
  start: Point & { angle: number };
}

export function edgePath(a: FlowNode, b: FlowNode): EdgePath {
  const [sa, sb] = sides(a, b);
  const p = port(a, sa);
  const q = port(b, sb);
  const reach = Math.max(24, (Math.abs(q.x - p.x) + Math.abs(q.y - p.y)) * 0.4);
  const c1 = { x: p.x + DIR[sa].x * reach, y: p.y + DIR[sa].y * reach };
  const c2 = { x: q.x + DIR[sb].x * reach, y: q.y + DIR[sb].y * reach };
  const r = (v: number) => Math.round(v * 10) / 10;
  const mix = (k: 'x' | 'y') => (p[k] + 3 * c1[k] + 3 * c2[k] + q[k]) / 8;
  const angle = (s: Side) => Math.atan2(-DIR[s].y, -DIR[s].x);
  return {
    d: `M${r(p.x)} ${r(p.y)}C${r(c1.x)} ${r(c1.y)} ${r(c2.x)} ${r(c2.y)} ${r(q.x)} ${r(q.y)}`,
    mid: { x: r(mix('x')), y: r(mix('y')) },
    end: { ...q, angle: angle(sb) },
    start: { ...p, angle: angle(sa) },
  };
}

export const arrow = (p: Point & { angle: number }, size = 8): string => {
  const at = (da: number, len: number) =>
    `${(p.x - Math.cos(p.angle + da) * len).toFixed(1)} ${(p.y - Math.sin(p.angle + da) * len).toFixed(1)}`;
  return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${at(0.42, size)}L${at(-0.42, size)}Z`;
};

/** 格子裡的字：最多兩行，放不下的用「…」（全文在提示裡） */
export function labelLines(text: string, perLine: number): string[] {
  const units = (s: string) =>
    [...s].reduce((n, c) => n + (c.charCodeAt(0) < 0x2e80 ? 0.55 : 1), 0);
  const chars = [...text];
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < chars.length; i++) {
    if (units(line + chars[i]) > perLine) {
      lines.push(line);
      line = '';
      if (lines.length === 2) {
        lines[1] = `${[...lines[1]].slice(0, -1).join('')}…`;
        return lines;
      }
    }
    line += chars[i];
  }
  if (line) lines.push(line);
  return lines;
}

/* ---------- 自動排列 ---------- */

/** 往回走的連線（繞回去的）不參加分層 */
function backEdges(nodes: readonly FlowNode[], edges: readonly FlowEdge[]): Set<string> {
  const out = new Map<string, FlowEdge[]>(nodes.map((n) => [n.id, []]));
  for (const e of edges) out.get(e.from)?.push(e);
  const state = new Map<string, 1 | 2>();
  const back = new Set<string>();
  const targets = new Set(edges.map((e) => e.to));
  const roots = [...nodes.filter((n) => !targets.has(n.id)), ...nodes];
  for (const root of roots) {
    if (state.has(root.id)) continue;
    const stack: { id: string; next: number }[] = [{ id: root.id, next: 0 }];
    state.set(root.id, 1);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const e = out.get(top.id)?.[top.next++];
      if (!e) {
        state.set(top.id, 2);
        stack.pop();
      } else if (state.get(e.to) === 1) back.add(e.id);
      else if (!state.has(e.to)) {
        state.set(e.to, 1);
        stack.push({ id: e.to, next: 0 });
      }
    }
  }
  return back;
}

/** 由左到右排：每條連線往右走一欄以上；同一欄依前一欄的位置排上下。沒有連線的格子排在最下面一列 */
export function arrange(nodes: readonly FlowNode[], edges: readonly FlowEdge[]): FlowNode[] {
  const linked = new Set(edges.flatMap((e) => [e.from, e.to]));
  const main = nodes.filter((n) => linked.has(n.id));
  const loose = nodes.filter((n) => !linked.has(n.id));
  const back = backEdges(main, edges);
  const forward = edges.filter((e) => !back.has(e.id));
  const layer = new Map(main.map((n) => [n.id, 0]));
  for (let round = 0; round < main.length; round++) {
    let moved = false;
    for (const e of forward) {
      const next = (layer.get(e.from) ?? 0) + 1;
      if (next > (layer.get(e.to) ?? 0)) {
        layer.set(e.to, next);
        moved = true;
      }
    }
    if (!moved) break;
  }
  const columns: FlowNode[][] = [];
  for (const n of main) {
    const c = layer.get(n.id) ?? 0;
    columns[c] ??= [];
    columns[c].push(n);
  }
  const at = new Map<string, number>();
  const place = (list: FlowNode[]) =>
    list.forEach((n, i) => {
      at.set(n.id, i - (list.length - 1) / 2);
    });
  columns.forEach(place);
  const mean = (ids: string[], fallback: number) =>
    ids.length ? ids.reduce((s, id) => s + (at.get(id) ?? 0), 0) / ids.length : fallback;
  for (let round = 0; round < 4; round++) {
    const down = round % 2 === 0;
    for (const list of down ? columns : [...columns].reverse()) {
      const want = new Map(
        list.map((n) => [
          n.id,
          mean(
            forward.flatMap((e) =>
              down ? (e.to === n.id ? [e.from] : []) : e.from === n.id ? [e.to] : [],
            ),
            at.get(n.id) ?? 0,
          ),
        ]),
      );
      list.sort((a, b) => (want.get(a.id) ?? 0) - (want.get(b.id) ?? 0));
      place(list);
    }
  }
  const pos = new Map<string, Point>();
  let x = 0;
  for (const list of columns) {
    const w = Math.max(...list.map((n) => sizeOf(n).w));
    for (const n of list)
      pos.set(n.id, { x: x + w / 2, y: (at.get(n.id) ?? 0) * (DIAMOND_H + GAP_Y) });
    x += w + GAP_X;
  }
  const bottom = main.length
    ? Math.max(...[...pos.values()].map((p) => p.y)) + DIAMOND_H + GAP_Y * 2
    : 0;
  loose.forEach((n, i) => {
    pos.set(n.id, {
      x: (i % 6) * (DIAMOND_W + 24) + DIAMOND_W / 2,
      y: bottom + Math.floor(i / 6) * (DIAMOND_H + 16),
    });
  });
  return nodes.map((n) => {
    const p = pos.get(n.id);
    return p ? { ...n, x: snap(p.x), y: snap(p.y) } : n;
  });
}

/** 新的格子放在哪裡：目前選取的右邊，不疊到別的 */
export function freeSpot(nodes: readonly FlowNode[], near: FlowNode | undefined): Point {
  const start = near ?? nodes[nodes.length - 1];
  const p = start ? { x: start.x + NODE_W + GAP_X, y: start.y } : { x: 0, y: 0 };
  const hit = () =>
    nodes.some((n) => Math.abs(n.x - p.x) < DIAMOND_W && Math.abs(n.y - p.y) < DIAMOND_H);
  while (hit()) p.y += DIAMOND_H + 16;
  return { x: snap(p.x), y: snap(p.y) };
}

export const newNode = (at: Point, page: string | null = null, label = ''): FlowNode => ({
  id: newId('n'),
  page,
  label,
  ...at,
  shape: 'box',
  tint: 'none',
  dashed: false,
});

/**
 * 把還沒放進圖裡的頁都加進來，並照內文裡「連到別頁」的地方連線；已經有的格子與連線不動。
 * 圖本來是空的而且內文沒有任何連結時，照頁面的順序連成一條。
 */
export function addPages(
  nodes: readonly FlowNode[],
  edges: readonly FlowEdge[],
  pages: readonly Page[],
  linksOf: (page: string) => readonly string[],
): { nodes: FlowNode[]; edges: FlowEdge[] } {
  const has = new Map(nodes.flatMap((n) => (n.page ? [[n.page, n] as const] : [])));
  const added: FlowNode[] = [];
  for (const p of pages) {
    if (has.has(p.id)) continue;
    const n = newNode({ x: 0, y: 0 }, p.id);
    has.set(p.id, n);
    added.push(n);
  }
  const all = [...nodes, ...added];
  const pairs = new Set(
    edges.flatMap((e) => [`${e.from}>${e.to}`, ...(e.both ? [`${e.to}>${e.from}`] : [])]),
  );
  const made: FlowEdge[] = [];
  const connect = (from: string | undefined, to: string | undefined) => {
    if (!from || !to || from === to || pairs.has(`${from}>${to}`)) return;
    pairs.add(`${from}>${to}`);
    made.push({ id: newId('e'), from, to, label: '', dashed: false, both: false });
  };
  for (const p of pages)
    for (const to of linksOf(p.id)) connect(has.get(p.id)?.id, has.get(to)?.id);
  if (!nodes.length && !made.length)
    pages.forEach((p, i) => {
      if (i) connect(has.get(pages[i - 1].id)?.id, has.get(p.id)?.id);
    });
  const nextEdges = [...edges, ...made];
  if (!nodes.length) return { nodes: arrange(all, nextEdges), edges: nextEdges };
  /* 原本排好的不動，新的排在下面 */
  const fresh = new Set(added.map((n) => n.id));
  const box = boundsOf(nodes, 0);
  const block = arrange(
    added,
    nextEdges.filter((e) => fresh.has(e.from) && fresh.has(e.to)),
  );
  const top = Math.min(...block.map((n) => n.y), 0);
  return {
    nodes: [
      ...nodes,
      ...block.map((n) => ({
        ...n,
        x: snap(n.x + box.x),
        y: snap(n.y - top + box.y + box.h + DIAMOND_H),
      })),
    ],
    edges: nextEdges,
  };
}

/* ---------- 匯出的 HTML 用的圖 ---------- */

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function shapePath(n: FlowNode): string {
  const { w, h } = sizeOf(n);
  const [x, y] = [n.x - w / 2, n.y - h / 2];
  if (n.shape === 'diamond') return `M${n.x} ${y}L${x + w} ${n.y}L${n.x} ${y + h}L${x} ${n.y}Z`;
  const r = n.shape === 'round' ? h / 2 : 6;
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
}

export const perLine = (n: FlowNode): number => (n.shape === 'diamond' ? 7.5 : 9.5);

/** 靜態的 SVG（顏色由 CSS 給）；href 給有對應頁的格子的連結 */
export function flowSvg(
  nodes: readonly FlowNode[],
  edges: readonly FlowEdge[],
  pages: readonly Page[],
  href: (page: string) => string,
): string {
  if (!nodes.length) return '';
  const b = boundsOf(nodes, 20);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const lines = edges
    .map((e) => {
      const [f, t] = [byId.get(e.from), byId.get(e.to)];
      if (!f || !t) return '';
      const p = edgePath(f, t);
      return `<path class="edge" d="${p.d}"${e.dashed ? ' stroke-dasharray="6 5"' : ''}/><path class="tip" d="${arrow(p.end)}"/>${
        e.both ? `<path class="tip" d="${arrow(p.start)}"/>` : ''
      }${e.label ? `<text class="edge-label" x="${p.mid.x}" y="${p.mid.y + 4}">${esc(e.label)}</text>` : ''}`;
    })
    .join('');
  const boxes = nodes
    .map((n) => {
      const text = nodeLabel(n, pages);
      const rows = labelLines(text, perLine(n));
      const body = `<path class="node" data-tint="${n.tint}" d="${shapePath(n)}"${n.dashed ? ' stroke-dasharray="6 5"' : ''}/>${rows
        .map(
          (l, i) =>
            `<text class="node-label" x="${n.x}" y="${n.y + 5 + (i - (rows.length - 1) / 2) * 16}">${esc(l)}</text>`,
        )
        .join('')}<title>${esc(text)}</title>`;
      return n.page ? `<a href="${esc(href(n.page))}">${body}</a>` : `<g>${body}</g>`;
    })
    .join('');
  return `<svg viewBox="${b.x} ${b.y} ${b.w} ${b.h}" role="img" aria-label="流程圖" style="max-width:${Math.round(b.w)}px">${lines}${boxes}</svg>`;
}

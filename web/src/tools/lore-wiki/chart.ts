/**
 * 關係圖的畫法：先排成很少幾種圖元（路徑、文字、照片），再轉成編輯畫面用的向量圖（`chartPicture`）
 * 與閱讀畫面用的 SVG 文字（`chartSvg`），兩邊的樣子一致。
 */
import { escapeHtml, escapeHtmlAttr } from '@/core/html';
import {
  estimateTextWidth,
  num,
  PICTURE_FONT,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  CHART_SIZES,
  type Chart,
  type ChartEdge,
  type ChartNode,
  type Img,
  type Page,
} from './model';

type Pt = { x: number; y: number };
export type Prim =
  | {
      t: 'path';
      d: string;
      fill?: string;
      stroke?: string;
      width?: number;
      dash?: number[];
      opacity?: number;
    }
  | { t: 'text'; x: number; y: number; text: string; size: number; weight: number; fill: string }
  | {
      t: 'photo';
      image: string;
      /** 整張圖放在哪裡，超出 clip 的不畫 */
      x: number;
      y: number;
      w: number;
      h: number;
      clip: string;
    };

export interface Face {
  image: Exclude<Img, null>;
  /** 看圖的哪裡（0–1）與放大 */
  x: number;
  y: number;
  zoom: number;
}
export interface Who {
  name: string;
  page: Page | null;
  face: Face | null;
}
/** 這個人的名字與圖：自己填的優先，沒填就用頁面的 */
export function whoIs(n: ChartNode, pages: readonly Page[]): Who {
  const page = pages.find((q) => q.id === n.page) ?? null;
  const own = n.image ? { image: n.image, x: 0.5, y: 0, zoom: 1 } : null;
  return { name: n.name || page?.title || '？', page, face: own ?? (page ? pageFace(page) : null) };
}
export const pageFace = (pg: Page): Face | null =>
  pg.info.image
    ? {
        image: pg.info.image,
        x: pg.info.faceX / 100,
        y: pg.info.faceY / 100,
        zoom: pg.info.faceZoom,
      }
    : null;

/** 深色底用淺色的字 */
export function lightness(hex: string): number {
  const v = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (v[0] ?? 0) + 0.7152 * (v[1] ?? 0) + 0.0722 * (v[2] ?? 0);
}
export const inkOn = (hex: string): string => (lightness(hex) > 0.21 ? '#23262d' : '#f6f4ee');

/** 外形（中心在 x, y；r 是半徑） */
function shapePath(shape: ChartNode['shape'], x: number, y: number, r: number): string {
  const pts = (list: [number, number][]) =>
    `M${list.map(([a, b]) => `${num(x + a * r)} ${num(y + b * r)}`).join('L')}Z`;
  if (shape === 'circle')
    return `M${num(x - r)} ${num(y)}A${num(r)} ${num(r)} 0 1 1 ${num(x + r)} ${num(y)}A${num(r)} ${num(r)} 0 1 1 ${num(x - r)} ${num(y)}Z`;
  if (shape === 'diamond')
    return pts([
      [0, -1.12],
      [1.12, 0],
      [0, 1.12],
      [-1.12, 0],
    ]);
  if (shape === 'hexagon')
    return pts([
      [0, -1.06],
      [0.92, -0.53],
      [0.92, 0.53],
      [0, 1.06],
      [-0.92, 0.53],
      [-0.92, -0.53],
    ]);
  const k = r * 0.92;
  const c = r * 0.26;
  return `M${num(x - k + c)} ${num(y - k)}h${num(2 * (k - c))}a${num(c)} ${num(c)} 0 0 1 ${num(c)} ${num(c)}v${num(2 * (k - c))}a${num(c)} ${num(c)} 0 0 1 ${num(-c)} ${num(c)}h${num(-2 * (k - c))}a${num(c)} ${num(c)} 0 0 1 ${num(-c)} ${num(-c)}v${num(-2 * (k - c))}a${num(c)} ${num(c)} 0 0 1 ${num(c)} ${num(-c)}Z`;
}
/** 點在不在外形或名牌裡（gap：多留的空） */
function inside(n: ChartNode, tag: Tag, q: Pt, gap: number): boolean {
  if (Math.abs(q.x - n.x) < tag.w / 2 + gap && q.y > tag.top - gap && q.y < tag.top + tag.h + gap)
    return true;
  const r = n.size / 2;
  const dx = Math.abs(q.x - n.x);
  const dy = Math.abs(q.y - n.y);
  if (n.shape === 'circle') return Math.hypot(dx, dy) < r + gap;
  if (n.shape === 'diamond') return dx + dy < r * 1.12 + gap * 1.41;
  if (n.shape === 'hexagon') return dx < r * 0.92 + gap && dy + dx * 0.576 < r * 1.06 + gap * 1.15;
  return dx < r * 0.92 + gap && dy < r * 0.92 + gap;
}

const NAME = 26;
const SUB = 18;
/** 外形下面的名牌 */
interface Tag {
  names: string[];
  subs: string[];
  w: number;
  h: number;
  top: number;
}
function tagOf(n: ChartNode, name: string): Tag {
  const names = wrapEstimated(name, NAME, Math.max(n.size * 1.5, NAME * 6)).slice(0, 2);
  const subs = n.sub.trim()
    ? wrapEstimated(n.sub.trim(), SUB, Math.max(n.size * 1.7, 200)).slice(0, 2)
    : [];
  const wide = [
    ...names.map((t) => estimateTextWidth(t, NAME)),
    ...subs.map((t) => estimateTextWidth(t, SUB)),
  ];
  return {
    names,
    subs,
    w: Math.max(...wide) + 28,
    h: names.length * (NAME + 6) + subs.length * (SUB + 5) + 8,
    top:
      n.y + (n.size / 2) * (n.shape === 'diamond' ? 1.12 : n.shape === 'hexagon' ? 1.06 : 1) - 12,
  };
}
const pill = (x: number, y: number, w: number, hh: number, r: number): string => {
  const k = Math.min(r, hh / 2, w / 2);
  return `M${num(x + k)} ${num(y)}h${num(w - 2 * k)}a${num(k)} ${num(k)} 0 0 1 ${num(k)} ${num(k)}v${num(hh - 2 * k)}a${num(k)} ${num(k)} 0 0 1 ${num(-k)} ${num(k)}h${num(-(w - 2 * k))}a${num(k)} ${num(k)} 0 0 1 ${num(-k)} ${num(-k)}v${num(-(hh - 2 * k))}a${num(k)} ${num(k)} 0 0 1 ${num(k)} ${num(-k)}Z`;
};

/* ---------- 線 ---------- */

/** 同樣兩個人之間有好幾條線時，各往旁邊彎一點 */
export function autoBend(edges: readonly ChartEdge[], e: ChartEdge): number {
  const same = edges.filter(
    (x) => (x.from === e.from && x.to === e.to) || (x.from === e.to && x.to === e.from),
  );
  if (same.length < 2) return 0;
  const i = same.indexOf(e) - (same.length - 1) / 2;
  /* 彎的方向以兩人的 id 排序決定，來回兩條才不會彎到同一邊 */
  return i * 90 * (e.from < e.to ? 1 : -1);
}

const curveAt = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({
  x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

export interface EdgeLine {
  /** 看得到的部分，等距的點 */
  points: Pt[];
  mid: Pt;
}
export function edgeLine(chart: Chart, e: ChartEdge, pages: readonly Page[]): EdgeLine | null {
  const a = chart.nodes.find((n) => n.id === e.from);
  const b = chart.nodes.find((n) => n.id === e.to);
  if (!a || !b) return null;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const bend = e.bend + autoBend(chart.edges, e);
  const nx = -(b.y - a.y) / len;
  const ny = (b.x - a.x) / len;
  const c = { x: (a.x + b.x) / 2 + nx * bend * 2, y: (a.y + b.y) / 2 + ny * bend * 2 };
  const [ta, tb] = [tagOf(a, whoIs(a, pages).name), tagOf(b, whoIs(b, pages).name)];
  const N = 160;
  const seen: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const q = curveAt(a, c, b, i / N);
    if (!inside(a, ta, q, 9) && !inside(b, tb, q, 9)) seen.push(q);
  }
  if (seen.length < 3) return null;
  return { points: seen, mid: seen[Math.floor(seen.length / 2)] ?? c };
}

function tangent(points: readonly Pt[], i: number): Pt {
  const p0 = points[Math.max(0, i - 2)] ?? { x: 0, y: 0 };
  const p1 = points[Math.min(points.length - 1, i + 2)] ?? p0;
  const l = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
  return { x: (p1.x - p0.x) / l, y: (p1.y - p0.y) / l };
}
const polyline = (pts: readonly Pt[]): string =>
  `M${pts.map((q) => `${num(q.x)} ${num(q.y)}`).join('L')}`;

/** 波浪、鋸齒：沿著線左右擺；頭尾一小段是直的，箭頭才接得好 */
function wiggle(points: readonly Pt[], zig: boolean, amp: number): string {
  const at: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const [q, o] = [points[i], points[i - 1]];
    at.push((at[i - 1] ?? 0) + (q && o ? Math.hypot(q.x - o.x, q.y - o.y) : 0));
  }
  const total = at.at(-1) ?? 0;
  const flat = Math.min(18, total / 5);
  const span = total - flat * 2;
  const waves = Math.max(1, Math.round(span / (zig ? 26 : 34)));
  const pos = (s: number): { q: Pt; n: Pt } => {
    let i = at.findIndex((v) => v >= s);
    if (i < 1) i = 1;
    const [q, o] = [points[i]!, points[i - 1]!];
    const k = (s - (at[i - 1] ?? 0)) / ((at[i] ?? 1) - (at[i - 1] ?? 0) || 1);
    const t = tangent(points, i);
    return {
      q: { x: o.x + (q.x - o.x) * k, y: o.y + (q.y - o.y) * k },
      n: { x: -t.y, y: t.x },
    };
  };
  const out: Pt[] = [points[0]!];
  const steps = waves * (zig ? 4 : 12);
  for (let i = 0; i <= steps; i++) {
    const ph = (i / steps) * waves;
    const f = ph % 1;
    const v = zig
      ? f < 0.25
        ? f * 4
        : f < 0.75
          ? 2 - f * 4
          : f * 4 - 4
      : Math.sin(ph * Math.PI * 2);
    const { q, n } = pos(flat + (span * i) / steps);
    out.push({ x: q.x + n.x * v * amp, y: q.y + n.y * v * amp });
  }
  out.push(points.at(-1)!);
  return polyline(out);
}
function arrowHead(tip: Pt, dir: Pt, s: number): string {
  const back = { x: tip.x - dir.x * s, y: tip.y - dir.y * s };
  const w = s * 0.52;
  return `M${num(tip.x)} ${num(tip.y)}L${num(back.x - dir.y * w)} ${num(back.y + dir.x * w)}L${num(tip.x - dir.x * s * 0.72)} ${num(tip.y - dir.y * s * 0.72)}L${num(back.x + dir.y * w)} ${num(back.y - dir.x * w)}Z`;
}

const LABEL = 21;
function edgePrims(e: ChartEdge, line: EdgeLine, soft: string, ink: string): Prim[] {
  const { points } = line;
  const out: Prim[] = [];
  const s = 12 + e.width * 2.4;
  /* 有箭頭的那一頭少畫一點，線才不會從尖端凸出來 */
  const cut = (list: Pt[], fromEnd: boolean): Pt[] => {
    const tip = fromEnd ? list.at(-1)! : list[0]!;
    const rest = list.filter((q) => Math.hypot(q.x - tip.x, q.y - tip.y) >= s * 0.7);
    return rest.length > 2 ? rest : list;
  };
  let shaft = points;
  if (e.dir !== 'none') shaft = cut(shaft, true);
  if (e.dir === 'both') shaft = cut(shaft, false);
  const amp = 5 + e.width * 0.7;
  const d =
    e.style === 'wavy' || e.style === 'zigzag'
      ? wiggle(shaft, e.style === 'zigzag', amp)
      : polyline(shaft.filter((_, i) => i % 4 === 0 || i === shaft.length - 1));
  out.push({
    t: 'path',
    d,
    stroke: e.color,
    width: e.width,
    ...(e.style === 'dashed' ? { dash: [e.width * 3.2, e.width * 2.4] } : {}),
    ...(e.style === 'dotted' ? { dash: [0.1, e.width * 2.4] } : {}),
  });
  if (e.dir !== 'none')
    out.push({
      t: 'path',
      d: arrowHead(points.at(-1)!, tangent(points, points.length - 1), s),
      fill: e.color,
    });
  if (e.dir === 'both') {
    const t = tangent(points, 0);
    out.push({ t: 'path', d: arrowHead(points[0]!, { x: -t.x, y: -t.y }, s), fill: e.color });
  }
  if (e.label.trim()) {
    const rows = wrapEstimated(e.label.trim(), LABEL, LABEL * 11);
    const w = Math.max(...rows.map((r) => estimateTextWidth(r, LABEL))) + 26;
    const hh = rows.length * (LABEL + 5) + 11;
    out.push({
      t: 'path',
      d: pill(line.mid.x - w / 2, line.mid.y - hh / 2, w, hh, 17),
      fill: soft,
      stroke: e.color,
      width: 2,
    });
    rows.forEach((text, i) => {
      out.push({
        t: 'text',
        x: line.mid.x,
        y: line.mid.y + (i - (rows.length - 1) / 2) * (LABEL + 5),
        text,
        size: LABEL,
        weight: 500,
        fill: ink,
      });
    });
  }
  return out;
}

/* ---------- 人 ---------- */
function nodePrims(n: ChartNode, who: Who, soft: string, ink: string): Prim[] {
  const r = n.size / 2;
  const edge = Math.max(4, n.size * 0.04);
  const out: Prim[] = [
    { t: 'path', d: shapePath(n.shape, n.x, n.y, r), fill: soft, stroke: n.color, width: edge },
  ];
  const inner = shapePath(n.shape, n.x, n.y, r - edge / 2);
  if (who.face) {
    const { image, x, y, zoom } = who.face;
    /* 正方形的取景框剛好蓋住外形 */
    const box = r * (n.shape === 'diamond' ? 2.24 : n.shape === 'hexagon' ? 2.12 : 2);
    const side = Math.min(image.width, image.height) / zoom;
    const k = box / side;
    out.push({
      t: 'photo',
      image: image.id,
      x: n.x - box / 2 - (image.width - side) * x * k,
      y: n.y - box / 2 - (image.height - side) * y * k,
      w: image.width * k,
      h: image.height * k,
      clip: inner,
    });
    out.push({ t: 'path', d: shapePath(n.shape, n.x, n.y, r), stroke: n.color, width: edge });
  } else {
    out.push({ t: 'path', d: inner, fill: n.color, opacity: 0.16 });
    out.push({
      t: 'text',
      x: n.x,
      y: n.y,
      text: [...who.name][0] ?? '？',
      size: r * 0.95,
      weight: 700,
      fill: ink,
    });
  }
  const { names, subs, w, h, top } = tagOf(n, who.name);
  out.push({ t: 'path', d: pill(n.x - w / 2, top, w, h, 12), fill: n.color });
  const on = inkOn(n.color);
  let y = top + 4;
  for (const text of names) {
    out.push({ t: 'text', x: n.x, y: y + (NAME + 6) / 2, text, size: NAME, weight: 700, fill: on });
    y += NAME + 6;
  }
  for (const text of subs) {
    out.push({ t: 'text', x: n.x, y: y + (SUB + 5) / 2, text, size: SUB, weight: 400, fill: on });
    y += SUB + 5;
  }
  return out;
}

function backPrims(c: Chart, w: number, hh: number): Prim[] {
  const ink = inkOn(c.back);
  const base = { t: 'path', stroke: ink, opacity: 0.13 } as const;
  let d = '';
  if (c.pattern === 'dots') {
    for (let y = 25; y < hh; y += 50) for (let x = 25; x < w; x += 50) d += `M${x} ${y}h.1`;
    return [{ ...base, d, width: 5, dash: [], opacity: 0.2 }];
  }
  if (c.pattern === 'grid') {
    for (let x = 50; x < w; x += 50) d += `M${x} 0V${hh}`;
    for (let y = 50; y < hh; y += 50) d += `M0 ${y}H${w}`;
    return [{ ...base, d, width: 1.5 }];
  }
  if (c.pattern === 'rings') {
    for (let r = 90; r < Math.hypot(w, hh) / 2; r += 90)
      d += `M${w / 2 - r} ${hh / 2}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`;
    return [{ ...base, d, width: 1.5 }];
  }
  return [];
}

export interface ChartLayout {
  w: number;
  h: number;
  back: Prim[];
  edges: { edge: ChartEdge; prims: Prim[]; mid: Pt }[];
  nodes: { node: ChartNode; who: Who; prims: Prim[] }[];
}
export function layoutChart(c: Chart, pages: readonly Page[]): ChartLayout {
  const [w, h] = CHART_SIZES[c.size];
  const dark = lightness(c.back) <= 0.36;
  const soft = dark ? '#262b35' : '#ffffff';
  const ink = dark ? '#f1efe9' : '#23262d';
  return {
    w,
    h,
    back: backPrims(c, w, h),
    edges: c.edges.flatMap((edge) => {
      const line = edgeLine(c, edge, pages);
      return line ? [{ edge, prims: edgePrims(edge, line, soft, ink), mid: line.mid }] : [];
    }),
    nodes: c.nodes.map((node) => {
      const who = whoIs(node, pages);
      return { node, who, prims: nodePrims(node, who, soft, ink) };
    }),
  };
}

/* ---------- 兩種輸出 ---------- */
export type Bitmaps = ReadonlyMap<string, CanvasImageSource>;

function toShape(q: Prim, bitmaps: Bitmaps): Shape[] {
  if (q.t === 'text')
    return [
      {
        type: 'text',
        x: q.x,
        y: q.y,
        text: q.text,
        size: q.size,
        weight: q.weight,
        anchor: 'middle',
        fill: q.fill,
      },
    ];
  if (q.t === 'photo') {
    const source = bitmaps.get(q.image);
    return source
      ? [
          {
            type: 'group',
            clip: q.clip,
            items: [{ type: 'image', source, x: q.x, y: q.y, w: q.w, h: q.h }],
          },
        ]
      : [];
  }
  const { t: _, ...rest } = q;
  return [{ type: 'path', cap: 'round', join: 'round', ...rest }];
}
export function chartPicture(c: Chart, pages: readonly Page[], bitmaps: Bitmaps): Picture {
  const l = layoutChart(c, pages);
  return {
    width: l.w,
    height: l.h,
    background: c.back,
    items: [
      ...l.back,
      ...l.edges.flatMap((e) => e.prims),
      ...l.nodes.flatMap((n) => n.prims),
    ].flatMap((q) => toShape(q, bitmaps)),
  };
}

let clips = 0;
function primSvg(q: Prim, image: (id: string) => string): string {
  if (q.t === 'text')
    return `<text x="${num(q.x)}" y="${num(q.y)}" font-size="${num(q.size)}" font-weight="${q.weight}" fill="${q.fill}" text-anchor="middle" dominant-baseline="central">${escapeHtml(q.text)}</text>`;
  if (q.t === 'photo') {
    const id = `lwc${clips++}`;
    return `<clipPath id="${id}"><path d="${q.clip}"/></clipPath><g clip-path="url(#${id})"><image ${image(q.image)} x="${num(q.x)}" y="${num(q.y)}" width="${num(q.w)}" height="${num(q.h)}" preserveAspectRatio="none"/></g>`;
  }
  return `<path d="${q.d}" fill="${q.fill ?? 'none'}"${q.stroke ? ` stroke="${q.stroke}" stroke-width="${num(q.width ?? 1)}" stroke-linecap="round" stroke-linejoin="round"` : ''}${q.dash?.length ? ` stroke-dasharray="${q.dash.map(num).join(' ')}"` : ''}${q.opacity === undefined ? '' : ` opacity="${q.opacity}"`}/>`;
}
/**
 * 閱讀畫面的關係圖：每個人、每條線各一個 `<g>`，按了人只看他的關係（engine.ts）。
 * `image` 傳回圖片的屬性（`data-i="3"`）；`open` 是可以連過去的頁。
 */
export function chartSvg(
  c: Chart,
  pages: readonly Page[],
  image: (id: string) => string,
  open: (pg: Page) => boolean,
): string {
  const l = layoutChart(c, pages);
  const draw = (list: readonly Prim[]) => list.map((q) => primSvg(q, image)).join('');
  const edges = l.edges
    .map(
      ({ edge: e, prims }) =>
        `<g class="e" data-a="${escapeHtmlAttr(e.from)}" data-b="${escapeHtmlAttr(e.to)}" data-dir="${e.dir}" data-label="${escapeHtmlAttr(e.label)}">${draw(prims)}</g>`,
    )
    .join('');
  const nodes = l.nodes
    .map(({ node, who, prims }) => {
      const to = who.page && open(who.page) ? ` data-page="${escapeHtmlAttr(who.page.id)}"` : '';
      return `<g class="n" data-n="${escapeHtmlAttr(node.id)}" data-name="${escapeHtmlAttr(who.name)}"${to} role="button" tabindex="0" aria-pressed="false" aria-label="${escapeHtmlAttr(`${who.name}的關係`)}">${draw(prims)}</g>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${l.w} ${l.h}" role="group" aria-label="${escapeHtmlAttr(c.title)}" font-family="${escapeHtmlAttr(PICTURE_FONT)}"><rect width="${l.w}" height="${l.h}" fill="${c.back}"/>${draw(l.back)}${edges}${nodes}</svg>`;
}

/* ---------- 排整齊 ---------- */

/** 有連線的拉近、太近的推開，最後縮放到剛好放得下 */
export function tidyChart(c: Chart): Pt[] {
  const [w, h] = CHART_SIZES[c.size];
  const n = c.nodes.length;
  if (!n) return [];
  const pos: Pt[] = c.nodes.map((_, i) => ({
    x: Math.cos((i / n) * Math.PI * 2 - Math.PI / 2) * 300 + (i % 2) * 7,
    y: Math.sin((i / n) * Math.PI * 2 - Math.PI / 2) * 300,
  }));
  const index = new Map(c.nodes.map((x, i) => [x.id, i]));
  const links = c.edges.flatMap((e) => {
    const [a, b] = [index.get(e.from), index.get(e.to)];
    return a === undefined || b === undefined ? [] : [[a, b] as const];
  });
  const rest = 330;
  for (let step = 0; step < 400; step++) {
    const heat = 0.12 * (1 - step / 400) + 0.01;
    const f: Pt[] = pos.map((q) => ({ x: -q.x * 0.04, y: -q.y * 0.04 }));
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const [a, b] = [pos[i]!, pos[j]!];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        const push = (rest * rest) / d / d;
        f[i]!.x += (dx / d) * push * 130;
        f[i]!.y += (dy / d) * push * 130;
        f[j]!.x -= (dx / d) * push * 130;
        f[j]!.y -= (dy / d) * push * 130;
      }
    for (const [a, b] of links) {
      const dx = pos[b]!.x - pos[a]!.x;
      const dy = pos[b]!.y - pos[a]!.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = (d - rest) * 0.5;
      f[a]!.x += (dx / d) * pull;
      f[a]!.y += (dy / d) * pull;
      f[b]!.x -= (dx / d) * pull;
      f[b]!.y -= (dy / d) * pull;
    }
    for (let i = 0; i < n; i++) {
      const len = Math.hypot(f[i]!.x, f[i]!.y) || 1;
      const go = Math.min(len * heat, 60) / len;
      pos[i]!.x += f[i]!.x * go;
      pos[i]!.y += f[i]!.y * go;
    }
  }
  const xs = pos.map((q) => q.x);
  const ys = pos.map((q) => q.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const most = Math.max(...c.nodes.map((x) => x.size)) / 2;
  const padX = most + 60;
  const padTop = most + 30;
  const padBottom = most + 80;
  const kx = x1 - x0 < 1 ? 0 : (w - padX * 2) / (x1 - x0);
  const ky = y1 - y0 < 1 ? 0 : (h - padTop - padBottom) / (y1 - y0);
  return pos.map((q) => ({
    x: Math.round(kx ? padX + (q.x - x0) * kx : w / 2),
    y: Math.round(ky ? padTop + (q.y - y0) * ky : h / 2 - 20),
  }));
}

/**
 * 標題 → 切好、上好色的形狀（純計算，Node 也能跑）。
 *
 * 順序：字的外框 → 稜角 → 拉寬 → 拉長筆畫 → 修角 → 排好位置、傾斜 → 沿斜線切成「字色」與「彩色」兩份。
 * 座標：先以字高 EM 排在原點附近，最後整個移進圖裡。
 */
import type { GlyphOutline } from '@/core/fonts/outline';
import {
  type Area,
  areaBox,
  areaFromRings,
  areaPath,
  type Box,
  cornerArea,
  facetArea,
  mapArea,
  type RingPoint,
  type Side,
  splitArea,
  stretchArea,
} from '@/core/path/rings';
import type { Gradient, Picture, Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import { createRandom, lightness, mix } from '@/core/vector/kit';
import { type CharCut, type CharLook, type LogoDoc, PLAIN_CHAR } from './model';

export const EM = 300;
const PAD = 60;
/** 字色墊在彩色下面多少（px） */
const LAP = 0.7;
const RAD = Math.PI / 180;
export type Glyphs = ReadonlyMap<string, GlyphOutline>;
export interface Piece {
  /** 標題裡的第幾個字（含換行） */
  index: number;
  char: string;
  box: Box;
  whole: string;
  ink: string;
  color: string;
  /** 自己的顏色；null＝整體的漸層 */
  paint: string | null;
}
export interface Logo {
  width: number;
  height: number;
  pieces: Piece[];
  /** 標題（不含副標）的範圍 */
  title: Box;
  flow: Gradient | string;
  sub: { d: string; icon: Shape[]; box: Box } | null;
  decor: Shape[];
}

const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}ー]/u;
/** 直排時要轉 90 度的字 */
const TURNED = /[ー—–～〜…‥「」『』（）()〈〉《》【】-]/;
const join = (boxes: readonly (Box | null)[]): Box | null => {
  let out: Box | null = null;
  for (const b of boxes)
    if (b)
      out = out
        ? {
            x0: Math.min(out.x0, b.x0),
            y0: Math.min(out.y0, b.y0),
            x1: Math.max(out.x1, b.x1),
            y1: Math.max(out.y1, b.y1),
          }
        : { ...b };
  return out;
};
const moved = (b: Box, x: number, y: number): Box => ({
  x0: b.x0 + x,
  y0: b.y0 + y,
  x1: b.x1 + x,
  y1: b.y1 + y,
});

/** 加工過的字（單位 em）：同樣的設定只算一次 */
const shaped = new Map<string, Area>();
const fontIds = new WeakMap<GlyphOutline, number>();
let fontId = 0;
function shape(
  g: GlyphOutline,
  o: {
    facet: number;
    wide: number;
    corner: LogoDoc['corner'];
    cornerSize: number;
    ends: Readonly<Record<Side, number>>;
    turn: boolean;
  },
): Area {
  let id = fontIds.get(g);
  if (id === undefined) {
    id = fontId++;
    fontIds.set(g, id);
  }
  const key = `${id}|${JSON.stringify(o)}`;
  const hit = shaped.get(key);
  if (hit) return hit;
  let a = facetArea(areaFromRings(g.rings), (o.facet / 100) ** 1.4 * 0.034);
  if (o.turn) {
    const b = areaBox(a);
    if (b) {
      const [cx, cy] = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
      a = mapArea(a, (x, y) => [cx - (y - cy), cy + (x - cx)]);
    }
  }
  a = mapArea(a, (x, y) => [x * (o.wide / 100), y]);
  for (const side of ['left', 'right', 'up', 'down'] as const)
    a = stretchArea(a, side, o.ends[side] / 100) ?? a;
  a = cornerArea(a, (o.cornerSize / 100) * 0.09, o.corner);
  if (shaped.size > 600) shaped.clear();
  shaped.set(key, a);
  return a;
}
/** 高低與大小的安排：t 是第幾個字（0～1） */
function arranged(d: LogoDoc, i: number, n: number): { k: number; dy: number } {
  const b = d.bounce / 100;
  const t = n > 1 ? i / (n - 1) : 0.5;
  switch (d.arrange) {
    case 'step':
      return { k: 1, dy: -(t - 0.5) * b * 0.9 };
    case 'wave':
      return { k: i % 2 ? 1 - b * 0.14 : 1 + b * 0.08, dy: (i % 2 ? -1 : 1) * b * 0.14 };
    case 'grow':
      return { k: 1 - b * 0.35 + t * b * 0.8, dy: 0 };
    case 'arch': {
      const q = (t - 0.5) * 2;
      return { k: 1 + q * q * b * 0.35, dy: 0 };
    }
    default:
      return { k: 1, dy: 0 };
  }
}
/** 過 (x, y)、方向 angle（度，往右上是正）的線的一邊：side＝1 是線的下面（右下） */
function half(x: number, y: number, angle: number, side: 1 | -1, shift: number): RingPoint[] {
  const [ux, uy] = [Math.cos(angle * RAD), -Math.sin(angle * RAD)];
  const [nx, ny] = [-uy * side, ux * side];
  const far = EM * 60;
  const [px, py] = [x + nx * shift, y + ny * shift];
  return [
    [px - ux * far, py - uy * far],
    [px + ux * far, py + uy * far],
    [px + ux * far + nx * far, py + uy * far + ny * far],
    [px - ux * far + nx * far, py - uy * far + ny * far],
  ];
}
/** 這個字要上色的範圍（shift 是往裡縮多少；負的是往外） */
function charRegion(
  cut: Exclude<CharCut, 'auto'>,
  f: number,
  b: Box,
  angle: number,
  shift: number,
): Area {
  const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
  const mid = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  const low = (q: number) => [half(mid, b.y1 - h * q, angle, 1, shift)];
  const high = (q: number) => [half(mid, b.y0 + h * q, angle, -1, shift)];
  /* 左右切的線也跟著斜，和字的傾斜交叉 */
  const upright = angle >= 0 ? angle + 90 : angle - 90;
  const right = angle >= 0 ? 1 : -1;
  switch (cut) {
    case 'bottom':
      return [low(f)];
    case 'top':
      return [high(f)];
    case 'left':
      return [[half(b.x0 + w * f, cy, upright, -right as 1 | -1, shift)]];
    case 'right':
      return [[half(b.x1 - w * f, cy, upright, right as 1 | -1, shift)]];
    case 'both':
      return [low(f * 0.62), high(f * 0.62)];
    case 'whole':
      return [[half(mid, b.y0 - EM, 0, 1, 0)]];
    default:
      return [];
  }
}
/** 整體的切法輪到這個字時怎麼切；t 是它在標題裡的位置（0～1） */
function autoCut(
  d: LogoDoc,
  i: number,
  t: number,
  roll: number,
): { cut: Exclude<CharCut, 'auto'>; f: number } {
  const a = d.amount / 100;
  switch (d.cut) {
    case 'sweep':
      return t <= 0.5
        ? { cut: 'bottom', f: a * (1.15 - t * 0.9) }
        : { cut: 'top', f: a * (0.3 + t * 0.85) };
    case 'bottom':
      return { cut: 'bottom', f: a };
    case 'top':
      return { cut: 'top', f: a };
    case 'turns':
      return { cut: i % 2 ? 'top' : 'bottom', f: a };
    case 'sides':
      return { cut: i % 2 ? 'right' : 'left', f: a };
    case 'mixed':
      return {
        cut: (['bottom', 'top', 'left', 'right', 'both'] as const)[Math.floor(roll * 5)]!,
        f: a,
      };
    case 'first':
      return { cut: i === 0 ? 'whole' : 'none', f: 1 };
    default:
      return { cut: 'none', f: 0 };
  }
}
/** 橫跨整個標題的切法（一刀、斜條） */
function wideRegion(d: LogoDoc, b: Box, shift: number): Area | null {
  const [cx, cy] = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  if (d.cut === 'line')
    return [[half(cx, b.y1 - (b.y1 - b.y0) * (d.amount / 100), d.angle, 1, shift)]];
  if (d.cut !== 'stripes') return null;
  const random = createRandom(d.seed * 131 + 7).next;
  /* 角度是 0 時是橫的；越斜越像閃電的條紋 */
  const lean = d.angle ? 90 - d.angle : 0;
  const [ux, uy] = [Math.cos(lean * RAD), -Math.sin(lean * RAD)];
  const [nx, ny] = [-uy, ux];
  const reach = (Math.abs(nx) * (b.x1 - b.x0) + Math.abs(ny) * (b.y1 - b.y0)) / 2 + EM * 0.05;
  const step = EM * (d.angle ? 0.95 : 0.36);
  const out: RingPoint[][][] = [];
  for (let s = -reach; s < reach; ) {
    const wide = step * (1 + (random() - 0.5) * (d.jitter / 100) * 1.3);
    const band = wide * (d.amount / 100) * (1 + (random() - 0.5) * (d.jitter / 100));
    const at = s + (wide - band) * random();
    const [p, q] = [at + shift, at + band - shift];
    if (q > p) {
      const far = EM * 60;
      const pt = (u: number, v: number): RingPoint => [cx + ux * u + nx * v, cy + uy * u + ny * v];
      out.push([[pt(-far, p), pt(far, p), pt(far, q), pt(-far, q)]]);
    }
    s += wide;
  }
  return out;
}

interface Placed {
  index: number;
  order: number;
  char: string;
  area: Area;
  box: Box;
  look: CharLook;
}
function place(d: LogoDoc, glyphs: Glyphs): Placed[] {
  const chars = [...d.title];
  const total = chars.filter((c) => c.trim()).length;
  const tan = Math.tan(d.skew * RAD);
  const gap = (0.045 + d.gap / 100) * EM;
  const lines: Placed[][] = [[]];
  let order = 0;
  let cursor = 0;
  chars.forEach((char, index) => {
    if (char === '\n') {
      lines.push([]);
      cursor = 0;
      return;
    }
    const g = glyphs.get(char);
    if (!g) {
      /* 空白，或還沒載入的字：留位置 */
      cursor += EM * (char.trim() ? 0.9 : 0.38);
      if (char.trim()) order++;
      return;
    }
    const look = d.chars[index] ?? PLAIN_CHAR;
    const how = arranged(d, order, total);
    const k =
      EM *
      how.k *
      (look.size / 100) *
      (order === 0 ? d.first / 100 : 1) *
      (KANA.test(char) ? d.kana / 100 : 1);
    const [head, tail] = [order === 0, order === total - 1];
    const small = { left: 'up', right: 'down' } as const;
    const ends = { left: look.left, right: look.right, up: look.up, down: look.down };
    if (head) ends[d.vertical ? small.left : 'left'] += d.flair;
    if (tail) ends[d.vertical ? small.right : 'right'] += d.flair;
    const raw = shape(g, {
      facet: d.facet,
      wide: d.wide,
      corner: d.corner,
      cornerSize: d.cornerSize,
      ends,
      turn: d.vertical && TURNED.test(char),
    });
    const b = areaBox(raw);
    order++;
    if (!b) return;
    const [mx, my] = [(look.dx / 100) * EM, (look.dy / 100 + how.dy) * EM];
    let area: Area;
    if (d.vertical) {
      const cx = (b.x0 + b.x1) / 2;
      const cy = (b.y0 + b.y1) / 2;
      const top = cursor;
      area = mapArea(raw, (x, y) => [
        (x - cx) * k - (y - cy) * k * tan + mx + how.dy * EM,
        top + (y - b.y0) * k + (look.dy / 100) * EM,
      ]);
      cursor += (b.y1 - b.y0) * k + gap;
    } else {
      const left = cursor;
      /* 字的底（基線下 0.08）對齊，傾斜也從那裡算 */
      area = mapArea(raw, (x, y) => {
        const v = (y - 0.08) * k;
        return [left + (x - b.x0) * k - (v + my) * tan + mx, v + my];
      });
      cursor += (b.x1 - b.x0) * k + gap;
    }
    lines[lines.length - 1]!.push({
      index,
      order: order - 1,
      char,
      area,
      box: areaBox(area)!,
      look,
    });
  });
  /* 一行一行擺：橫排往下、直排往左 */
  const boxes = lines.map((l) => join(l.map((p) => p.box)));
  const longest = Math.max(
    0,
    ...boxes.map((b) => (b ? (d.vertical ? b.y1 - b.y0 : b.x1 - b.x0) : 0)),
  );
  let at = 0;
  const out: Placed[] = [];
  lines.forEach((l, n) => {
    const b = boxes[n];
    if (!b) return;
    const size = d.vertical ? b.y1 - b.y0 : b.x1 - b.x0;
    const lead = { left: 0, center: (longest - size) / 2, right: longest - size }[d.lineAlign];
    const along = lead + (d.lineAlign === 'left' ? (n * d.indent * EM) / 100 : 0);
    const [x, y] = d.vertical ? [at - b.x1, along - b.y0] : [along - b.x0, at - b.y0];
    at += d.vertical
      ? -(b.x1 - b.x0) - (d.lineGap / 100) * EM
      : b.y1 - b.y0 + (d.lineGap / 100) * EM;
    for (const p of l)
      out.push({
        ...p,
        area: mapArea(p.area, (px, py) => [px + x, py + y]),
        box: moved(p.box, x, y),
      });
  });
  return out;
}

/** 副標：量好字寬，字距撐到標題的幾 % 寬 */
function subtitle(d: LogoDoc, glyphs: Glyphs, title: Box) {
  const [left, right] = [d.subLeft.trim(), d.subRight.trim()];
  const icon = d.icon !== 'none';
  if (!left && !right && !icon) return null;
  type Item = { w: number; glyph?: GlyphOutline; icon?: boolean };
  let size = (d.subSize / 100) * EM;
  const words = (t: string): Item[] =>
    [...t].map((c) => {
      const g = glyphs.get(c);
      return g ? { w: g.advance, glyph: g } : { w: c.trim() ? 1 : 0.42 };
    });
  const items: Item[] = [
    ...words(left),
    ...(icon ? [{ w: 1.7, icon: true }] : left && right ? [{ w: 0.42 }] : []),
    ...words(right),
  ];
  const natural = items.reduce((a, i) => a + i.w, 0);
  /* 直排的標題很窄：副標照自己的大小，不縮 */
  const want = Math.max(
    Math.max(EM * 1.2, title.x1 - title.x0) * (d.subWidth / 100),
    d.vertical ? natural * size * 1.1 : 0,
  );
  if (natural * size > want) size = want / natural;
  const extra = items.length > 1 ? (want - natural * size) / (items.length - 1) : 0;
  const tan = d.subSlant ? Math.tan(d.skew * RAD) : 0;
  let x = 0;
  const areas: Area[] = [];
  let at: number | null = null;
  for (const i of items) {
    if (i.icon) at = x + (i.w * size) / 2;
    if (i.glyph) {
      const from = x;
      areas.push(
        mapArea(areaFromRings(i.glyph.rings), (px, py) => [
          from + px * size - py * size * tan,
          py * size,
        ]),
      );
    }
    x += i.w * size + extra;
  }
  const area = areas.flat();
  const inkBox = areaBox(area);
  const middle = inkBox ? (inkBox.y0 + inkBox.y1) / 2 : -size * 0.36;
  const r = size * 0.72;
  const box = join([
    inkBox,
    at === null ? null : { x0: at - r, x1: at + r, y0: middle - r, y1: middle + r },
  ]);
  return box && { area, box, icon: at === null ? null : { x: at, y: middle, r } };
}

function gradient(d: LogoDoc, b: Box): Gradient | string {
  if (d.colors.length < 2) return d.colors[0]!;
  const n = d.colors.length - 1;
  const stops = d.colors.map((c, i) => [i / n, c] as const);
  /* 稍微斜一點：左下到右上 */
  return d.vertical
    ? { kind: 'linear', x1: b.x1, y1: b.y0, x2: b.x0 + (b.x1 - b.x0) * 0.4, y2: b.y1, stops }
    : { kind: 'linear', x1: b.x0, y1: b.y1, x2: b.x1, y2: b.y0 + (b.y1 - b.y0) * 0.4, stops };
}
/** 漸層上的一點 */
export function colorAt(colors: readonly string[], t: number): string {
  const p = Math.min(1, Math.max(0, t)) * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(p));
  return colors.length < 2 ? colors[0]! : mix(colors[i]!, colors[i + 1]!, p - i);
}
const slab = (x0: number, x1: number, y0: number, y1: number, lean: number): string =>
  `M${[
    [x0 + lean, y0],
    [x1 + lean, y0],
    [x1, y1],
    [x0, y1],
  ]
    .map((p) => p.map((v) => Math.round(v * 100) / 100).join(' '))
    .join('L')}Z`;

/** small：副標的字（字型和標題不同） */
export function buildLogo(d: LogoDoc, glyphs: Glyphs, small: Glyphs = glyphs): Logo {
  const placed = place(d, glyphs);
  const title = join(placed.map((p) => p.box)) ?? { x0: 0, y0: -EM, x1: EM * 2, y1: 0 };
  const sub = subtitle(d, small, title);
  const thick = EM * 0.045;
  const line = d.decor === 'underline' ? thick * 2.6 : 0;
  const gap = (d.subGap / 100) * EM;
  /* 副標移到標題的上面或下面 */
  const subX = sub ? (title.x0 + title.x1) / 2 - (sub.box.x0 + sub.box.x1) / 2 : 0;
  const subY = sub
    ? d.subAbove
      ? title.y0 - gap - sub.box.y1
      : title.y1 + line + gap - sub.box.y0
    : 0;
  const side = d.decor === 'sides' ? EM * 0.62 : d.decor === 'speed' ? EM * 0.5 : 0;
  const wrap = Math.max((d.edge / 100) * EM * 0.1 + (d.shadow / 100) * EM * 0.16, 0);
  const all = join([
    { ...title, x0: title.x0 - side, x1: title.x1 + side, y1: title.y1 + line },
    sub && moved(sub.box, subX, subY),
  ])!;
  const pad = PAD + wrap;
  const [ox, oy] = [pad - all.x0, pad - all.y0];
  const box = moved(title, ox, oy);
  const slack = (d.seam / 100) * EM * 0.05;
  const inner = wideRegion(d, box, slack);
  const outer = wideRegion(d, box, slack ? -slack : LAP);
  const random = createRandom(d.seed * 7919 + 13).next;
  const along = (b: Box) =>
    d.vertical
      ? ((b.y0 + b.y1) / 2 - box.y0) / Math.max(1, box.y1 - box.y0)
      : ((b.x0 + b.x1) / 2 - box.x0) / Math.max(1, box.x1 - box.x0);
  const pieces = placed.map((p): Piece => {
    const area = mapArea(p.area, (x, y) => [x + ox, y + oy]);
    const b = moved(p.box, ox, oy);
    const t = along(b);
    const [r0, r1, r2] = [random(), random(), random()];
    const own = p.look.cut !== 'auto';
    const auto = autoCut(d, p.order, t, r2);
    const cut = own ? (p.look.cut as Exclude<CharCut, 'auto'>) : auto.cut;
    const j = own ? 0 : d.jitter / 100;
    const f = Math.min(
      0.95,
      Math.max(0.06, (own ? p.look.amount / 100 : auto.f) * (1 + (r0 - 0.5) * j * 0.9)),
    );
    const angle = d.angle + (r1 - 0.5) * j * 30;
    const wide = !own && inner;
    const region = (shift: number, w: Area | null) =>
      wide && w ? w : charRegion(cut, f, b, angle, cut === 'whole' ? 0 : shift);
    const color = splitArea(area, region(slack, inner)).inside;
    /* 沒有縫時，字色多留一點墊在彩色下面，交界才不會透出背景 */
    const ink = splitArea(area, region(slack ? -slack : LAP, outer)).outside;
    return {
      index: p.index,
      char: p.char,
      box: b,
      whole: areaPath(area),
      ink: areaPath(ink),
      color: areaPath(color),
      paint: p.look.color ?? (d.paint === 'each' ? colorAt(d.colors, t) : null),
    };
  });
  const flow = gradient(d, box);
  const mid = colorAt(d.colors, 0.5);
  const icon: Shape[] = [];
  if (sub?.icon) {
    const { x, y, r } = sub.icon;
    const [cx, cy] = [x + subX + ox, y + subY + oy];
    icon.push({ type: 'circle', x: cx, y: cy, r, fill: mid });
    const on = lightness(mid) > 0.62 ? '#1f2026' : '#ffffff';
    icon.push(
      d.icon === 'play'
        ? {
            type: 'path',
            d: `M${cx - r * 0.32} ${cy - r * 0.46}L${cx + r * 0.52} ${cy}L${cx - r * 0.32} ${cy + r * 0.46}Z`,
            fill: on,
            stroke: on,
            width: r * 0.12,
            join: 'round',
          }
        : emblem(d.emblem, cx, cy, r * 1.35, { fill: on, line: mid }),
    );
  }
  return {
    width: Math.ceil(all.x1 - all.x0 + pad * 2),
    height: Math.ceil(all.y1 - all.y0 + pad * 2),
    pieces,
    title: box,
    flow,
    sub: sub && {
      d: areaPath(mapArea(sub.area, (x, y) => [x + subX + ox, y + subY + oy])),
      icon,
      box: moved(sub.box, subX + ox, subY + oy),
    },
    decor: decorShapes(d, box, flow, thick),
  };
}
function decorShapes(d: LogoDoc, b: Box, flow: Gradient | string, thick: number): Shape[] {
  const tan = Math.tan((d.skew || 14) * RAD);
  const h = b.y1 - b.y0;
  const w = b.x1 - b.x0;
  const [first, last] = [d.colors[0]!, d.colors[d.colors.length - 1]!];
  if (d.decor === 'underline') {
    const [y0, y1] = [b.y1 + thick * 1.6, b.y1 + thick * 2.6];
    const lean = (y1 - y0) * 1.4;
    const cut = b.x0 + w * 0.8;
    return [
      { type: 'path', d: slab(b.x0, cut, y0, y1, lean), fill: flow },
      { type: 'path', d: slab(cut + thick * 0.9, b.x1 - thick * 2.2, y0, y1, lean), fill: d.ink },
      { type: 'path', d: slab(b.x1 - thick * 1.3, b.x1, y0, y1, lean), fill: last },
    ];
  }
  if (d.decor === 'sides') {
    const bar = (x: number, q: number, fat: number, fill: string): Shape => {
      const tall = h * q;
      const y = b.y0 + (h - tall) / 2;
      return { type: 'path', d: slab(x, x + thick * fat, y, y + tall, tall * tan), fill };
    };
    return [
      bar(b.x0 - EM * 0.5, 0.92, 1.5, first),
      bar(b.x0 - EM * 0.36, 0.7, 0.7, d.ink),
      bar(b.x1 + EM * 0.2, 0.7, 0.7, d.ink),
      bar(b.x1 + EM * 0.3, 0.92, 1.5, last),
    ];
  }
  if (d.decor === 'speed') {
    const random = createRandom(d.seed * 53 + 3).next;
    return Array.from({ length: 10 }, (_, i): Shape => {
      const left = i % 2 === 0;
      const y = b.y0 + h * (0.06 + (i / 10) * 0.88);
      const fat = thick * (0.22 + random() * 0.5);
      const long = EM * (0.16 + random() * 0.34);
      const x = left
        ? b.x0 - EM * (0.04 + random() * 0.06) - long
        : b.x1 + EM * (0.04 + random() * 0.06);
      return {
        type: 'path',
        d: slab(x, x + long, y, y + fat, fat),
        fill: random() < 0.4 ? d.ink : left ? first : last,
      };
    });
  }
  return [];
}

/* ---------- 畫出來 ---------- */

export interface Pose {
  /** 每個字：字色與彩色各移到哪、多透明；clip 是只露出哪一塊 */
  piece?: (
    p: Piece,
    i: number,
  ) => {
    ink: [x: number, y: number, opacity: number];
    color: [x: number, y: number, opacity: number];
    clip?: string;
    /** 還沒上色：整個字先用字色 */
    plain?: boolean;
  };
  sub?: { opacity: number; dx: number };
  decor?: { opacity: number; dx: number };
  /** 疊在最上面的東西（閃光） */
  over?: readonly Shape[];
}
const STILL = [0, 0, 1] as const;
export function logoPicture(d: LogoDoc, logo: Logo, pose: Pose = {}): Picture {
  const edge = (d.edge / 100) * EM * 0.2;
  const drop = (d.shadow / 100) * EM * 0.16;
  const at = logo.pieces.map((p, i) => pose.piece?.(p, i));
  const shown = <T extends { opacity: number; dx: number }>(o: T | undefined, items: Shape[]) =>
    !o || (o.opacity >= 1 && !o.dx)
      ? items
      : o.opacity <= 0
        ? []
        : ([{ type: 'group', x: o.dx, opacity: o.opacity, items }] as Shape[]);
  const group = (
    i: number,
    [x, y, opacity]: readonly [number, number, number],
    items: Shape[],
  ): Shape[] => {
    if (opacity <= 0.001 || !items.length) return [];
    const clip = at[i]?.clip;
    /* 露出的範圍不跟著字移動 */
    const inner: Shape[] =
      x || y || opacity < 1 ? [{ type: 'group', x, y, opacity, items }] : items;
    return clip ? [{ type: 'group', clip, items: inner }] : inner;
  };
  /* 襯在後面的白邊與影子：整個字一起 */
  const under = (color: string, dx: number, dy: number, width: number): Shape[] => [
    ...logo.pieces.flatMap((p, i) => {
      const [x, y, o] = at[i]?.ink ?? [0, 0, 1];
      return group(
        i,
        [x + dx, y + dy, o],
        [{ type: 'path', d: p.whole, fill: color, stroke: color, width, join: 'round' }],
      );
    }),
    ...(logo.sub
      ? shown(pose.sub, [
          {
            type: 'group',
            x: dx * 0.5,
            y: dy * 0.5,
            items: [
              {
                type: 'path',
                d: logo.sub.d,
                fill: color,
                stroke: color,
                width: width * 0.5,
                join: 'round',
              },
              ...logo.sub.icon
                .slice(0, 1)
                .map(
                  (s): Shape => ({ ...s, fill: color, stroke: color, width: width * 0.5 }) as Shape,
                ),
            ],
          },
        ])
      : []),
  ];
  const items: Shape[] = [
    ...(drop ? under(d.shadowColor, drop, drop, edge || 0.01) : []),
    ...(edge ? under(d.edgeColor, 0, 0, edge) : []),
    ...shown(pose.decor, logo.decor),
    ...logo.pieces.flatMap((p, i) => {
      const { ink = STILL, color = STILL, plain } = at[i] ?? {};
      if (plain) return group(i, ink, [{ type: 'path', d: p.whole, fill: d.ink }]);
      return [
        ...(p.ink ? group(i, ink, [{ type: 'path', d: p.ink, fill: d.ink }]) : []),
        ...(p.color
          ? group(i, color, [{ type: 'path', d: p.color, fill: p.paint ?? logo.flow }])
          : []),
      ];
    }),
    ...(logo.sub
      ? shown(pose.sub, [{ type: 'path', d: logo.sub.d, fill: d.ink }, ...logo.sub.icon])
      : []),
    ...(pose.over ?? []),
  ];
  return {
    width: logo.width,
    height: logo.height,
    background: d.background ?? undefined,
    items,
  };
}
/** 用到的字（去載入外框） */
export const titleChars = (d: LogoDoc): string => [...new Set(d.title.replace(/\s/g, ''))].join('');
export const subChars = (d: LogoDoc): string =>
  [...new Set(`${d.subLeft}${d.subRight}`.replace(/\s/g, ''))].join('');

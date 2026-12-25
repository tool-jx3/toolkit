/** 字、圖示、圖片 → 一格一格的方塊。 */
import type { FontValue } from '@/core/fonts';
import type { GlyphOutline, OutlineBook, OutlineRing } from '@/core/fonts/outline';
import { iconCells } from '@/core/pixelicon/catalog';
import { PALETTES } from '@/core/pixelicon/colors';
import { codeColors } from '@/core/pixelicon/raster';
import type { LayerDoc } from './doc';
import { blockLetter, type Cells, parseCells } from './letters';

/** 自己有格子的像素字型：照它的格子切才不會糊掉 */
const NATIVE: Record<string, number> = {
  'Cubic 11': 12,
  'Fusion Pixel 10px TC': 10,
  'Press Start 2P': 8,
  Silkscreen: 8,
  DotGothic16: 16,
};
export const nativeGrid = (f: FontValue): number | null => NATIVE[f.family] ?? null;

/** 每一格有多少比例在字裡面（一格取 4 × 4 個點，非零環繞） */
function coverage(
  rings: readonly OutlineRing[],
  n: number,
  x0: number,
  y0: number,
  w: number,
  h: number,
) {
  const SUB = 4;
  const out = new Uint8Array(w * h);
  const edges: [number, number, number, number, number][] = [];
  for (const ring of rings)
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i] as readonly [number, number];
      const b = ring[(i + 1) % ring.length] as readonly [number, number];
      if (a[1] === b[1]) continue;
      const down = a[1] < b[1];
      const [p, q] = down ? [a, b] : [b, a];
      edges.push([p[0] * n - x0, p[1] * n - y0, q[0] * n - x0, q[1] * n - y0, down ? 1 : -1]);
    }
  for (let sy = 0; sy < h * SUB; sy++) {
    const y = (sy + 0.5) / SUB;
    const hits: [number, number][] = [];
    for (const [ax, ay, bx, by, dir] of edges)
      if (y >= ay && y < by) hits.push([ax + ((bx - ax) * (y - ay)) / (by - ay), dir]);
    hits.sort((a, b) => a[0] - b[0]);
    let wind = 0;
    for (let i = 0; i < hits.length - 1; i++) {
      wind += (hits[i] as [number, number])[1];
      if (!wind) continue;
      const from = Math.max(0, Math.ceil((hits[i] as [number, number])[0] * SUB - 0.5));
      const to = Math.min(w * SUB, Math.ceil((hits[i + 1] as [number, number])[0] * SUB - 0.5));
      const row = Math.floor(sy / SUB) * w;
      for (let sx = from; sx < to; sx++) {
        const at = row + Math.floor(sx / SUB);
        out[at] = (out[at] as number) + 1;
      }
    }
  }
  return out;
}
/** 往右、往下長幾格；奇數次往右、偶數次往下，字不會一下子糊成一團 */
function thicken({ w, h, cells }: Cells, times: number): Cells {
  let c = cells;
  for (let i = 0; i < times; i++) {
    const next = c.slice();
    const [dx, dy] = i % 2 ? [0, 1] : [1, 0];
    for (let y = dy; y < h; y++)
      for (let x = dx; x < w; x++) if (c[(y - dy) * w + x - dx]) next[y * w + x] = 1;
    c = next;
  }
  return { w, h, cells: c };
}
/** 一個字切成方塊：一個字高（em）切 n 格 */
export function rasterGlyph(g: GlyphOutline, n: number, bold: number, split = 1): Cells {
  const m = n * split;
  /* 上下各留半個字高，注音、聲調才不會被切掉 */
  const [w, h] = [Math.ceil(g.advance * m) + 2 * split + bold, Math.ceil(m * 1.6)];
  const cover = coverage(g.rings, m, -split, -Math.round(m * 1.1), w, h);
  const cells = Uint8Array.from(cover, (v) => (v >= 7 ? 1 : 0));
  return bold ? thicken({ w, h, cells }, bold) : { w, h, cells };
}

const box = (g: Cells) => {
  let [x0, x1, y0, y1] = [g.w, -1, g.h, -1];
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++)
      if (g.cells[y * g.w + x]) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return { x0, x1, y0, y1 };
};
const crop = (g: Cells, x0: number, y0: number, w: number, h: number): Cells => {
  const cells = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [u, v] = [x + x0, y + y0];
      if (u >= 0 && v >= 0 && u < g.w && v < g.h) cells[y * w + x] = g.cells[v * g.w + u] as number;
    }
  return { w, h, cells };
};

/** 一段字會用到、要從字型讀外框的字 */
export const outlineChars = (l: LayerDoc): string =>
  l.kind === 'text'
    ? [...new Set(l.text)]
        .filter((c) => c.trim() && !l.edits[c] && (l.face === 'font' || !blockLetter(c)))
        .join('')
    : '';

export interface Letter {
  char: string;
  /** 空白是 null */
  cells: Cells | null;
}
/** 一段字的每個字；字型切出來的字上下對齊、裁成一樣高 */
export function lettersOf(l: LayerDoc, book: OutlineBook | null): Letter[] {
  const native = nativeGrid(l.font);
  const n = native ?? l.grid;
  /* 像素字型的筆畫只有一格，要加粗時先把每一格切成兩半 */
  const split = native && l.bold ? 2 : 1;
  const chars = [...l.text];
  const raw = new Map<string, Cells>();
  for (const c of new Set(chars)) {
    if (!c.trim() || l.edits[c] || (l.face === 'block' && blockLetter(c))) continue;
    const g = book?.glyphs.get(c);
    if (g) raw.set(c, rasterGlyph(g, n, l.bold, split));
  }
  let [top, bottom] = [Number.POSITIVE_INFINITY, -1];
  for (const g of raw.values()) {
    const b = box(g);
    if (b.x1 < 0) continue;
    top = Math.min(top, b.y0);
    bottom = Math.max(bottom, b.y1);
  }
  return chars.map((char) => {
    if (!char.trim()) return { char, cells: null };
    const mine = l.edits[char];
    if (mine) return { char, cells: parseCells(mine) };
    const block = l.face === 'block' ? blockLetter(char) : undefined;
    if (block) return { char, cells: block };
    const g = raw.get(char);
    const b = g && box(g);
    if (!g || !b || b.x1 < 0) return { char, cells: null };
    return { char, cells: crop(g, b.x0, top, b.x1 - b.x0 + 1, bottom - top + 1) };
  });
}

/* ---------- 圖示與圖片 ---------- */

export interface Picture extends Cells {
  /** 每一格的顏色（和 cells 一樣長） */
  colors: string[];
}
const trim = (p: Picture): Picture | null => {
  const b = box(p);
  if (b.x1 < 0) return null;
  const [w, h] = [b.x1 - b.x0 + 1, b.y1 - b.y0 + 1];
  const colors: string[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) colors.push(p.colors[(y + b.y0) * p.w + x + b.x0] as string);
  return { ...crop(p, b.x0, b.y0, w, h), colors };
};
const INK = codeColors(PALETTES[0]?.[1] as Parameters<typeof codeColors>[0]);
export function iconPicture(id: string): Picture | null {
  const cells = iconCells(id);
  return trim({
    w: 28,
    h: 28,
    cells: Uint8Array.from(cells, (v) => (v ? 1 : 0)),
    colors: Array.from(cells, (v) => INK[v] || '#000000'),
  });
}
/** 圖片縮成幾格；很淡的地方當成沒有 */
export function pixelPicture(rgba: Uint8ClampedArray, w: number, h: number): Picture | null {
  const cells = new Uint8Array(w * h);
  const colors: string[] = [];
  for (let i = 0; i < w * h; i++) {
    const at = (k: number) => rgba[i * 4 + k] as number;
    if (at(3) >= 110) cells[i] = 1;
    /* 一點點色階就好，SVG 才不會太大 */
    const hex = [0, 1, 2].map((k) =>
      Math.min(255, Math.round(at(k) / 12) * 12)
        .toString(16)
        .padStart(2, '0'),
    );
    colors.push(`#${hex.join('')}`);
  }
  return trim({ w, h, cells, colors });
}
export const slab = (l: Pick<LayerDoc, 'slabW' | 'slabH'>): Cells => {
  /* 一格是字高的 1/10；板子的邊剛好切齊 */
  const w = Math.max(1, Math.round(l.slabW / 10));
  const h = Math.max(1, Math.round(l.slabH / 10));
  return { w, h, cells: new Uint8Array(w * h).fill(1) };
};

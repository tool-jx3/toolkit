/** 一格一格的顏色變成圖（每種顏色一條路徑，所以存 SVG 是真的向量）、會動的、排成一張 */
import { iconCells } from '@/core/pixelicon/catalog';
import { mixHex, rampFrom } from '@/core/pixelicon/colors';
import { cellRects, toAbgr } from '@/core/pixelicon/raster';
import type { Picture, Shape } from '@/core/vector';
import { fitSize, text } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import { blit, compose, type Grid, grid, letters, plateOn, put, sizeOf } from './compose';
import { cellsOf, colorsOf, type IconDoc, nameOf, type SheetItem } from './model';

/** 一格一格 → 圖元；dot 是一格幾個像素 */
export function gridShapes(g: Grid, dot: number): Shape[] {
  /* 先編號：cellRects 用編號合併同色的格子 */
  const list = [0];
  const seen = new Map([[0, 0]]);
  const cells = Uint16Array.from(g.px, (v) => {
    let i = seen.get(v);
    if (i === undefined) {
      i = list.push(v) - 1;
      seen.set(v, i);
    }
    return i;
  });
  const d = new Map<number, string[]>();
  for (const r of cellRects(cells, g.width)) {
    const w = r.w * dot;
    const s = `M${r.x * dot} ${r.y * dot}h${w}v${r.h * dot}h${-w}z`;
    const have = d.get(r.c);
    if (have) have.push(s);
    else d.set(r.c, [s]);
  }
  return [...d].map(([c, parts]): Shape => {
    const v = list[c]!;
    const a = v >>> 24;
    const hex = [v & 255, (v >> 8) & 255, (v >> 16) & 255]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('');
    return {
      type: 'path',
      d: parts.join(''),
      fill: `#${hex}`,
      ...(a < 255 ? { opacity: a / 255 } : {}),
    };
  });
}
const picture = (g: Grid, dot: number, background?: string): Picture => ({
  width: g.width * dot,
  height: g.height * dot,
  background,
  items: gridShapes(g, dot),
});
export const iconPicture = (d: IconDoc, pick = d.pick): Picture =>
  picture(compose(cellsOf(d, pick), colorsOf(d), d), d.dot);

/** 一秒 12 格：像素動畫一格一格跳 */
export const FPS = 12;
export function iconClip(d: IconDoc): PictureClip {
  const cells = cellsOf(d, d.pick);
  const colors = colorsOf(d);
  const side = sizeOf(d, d.anim) * d.dot;
  const frames = Math.max(4, Math.round(d.seconds * FPS));
  const cache = new Map<number, Picture>();
  return {
    width: side,
    height: side,
    duration: frames / FPS,
    loop: true,
    frame: (t) => {
      const i = Math.floor(t * FPS + 1e-6) % frames;
      let p = cache.get(i);
      if (!p) {
        p = picture(compose(cells, colors, d, d.anim, i / frames), d.dot);
        cache.set(i, p);
      }
      return p;
    },
  };
}

/* ---------- 排成一張 ---------- */

/** 圖最長的一邊（瀏覽器的畫布有上限） */
const MAX_SIDE = 8192;
const dotFor = (d: IconDoc, w: number, h: number) =>
  Math.max(1, Math.min(d.sheetDot, Math.floor(MAX_SIDE / Math.max(w, h))));
const EMPTY_SHEET: SheetItem[] = [{ icon: '', count: 1, name: '' }];

export function sheetPicture(d: IconDoc): Picture {
  const items = d.sheet.length ? d.sheet : EMPTY_SHEET;
  const colors = colorsOf(d);
  const look = { ...d, pad: 0 };
  const icons = items.map((s) =>
    compose(s.icon ? cellsOf(d, s.icon) : iconCells(''), colors, look),
  );
  const side = icons[0]!.width;
  if (d.layout === 'tile') return tilePicture(d, icons, side);
  const cols = Math.min(d.columns, items.length);
  const rows = Math.ceil(items.length / cols);
  const back = d.sheetClear ? undefined : d.sheetBack;
  if (d.layout === 'plain') {
    const step = side + d.gap;
    const g = grid(cols * step + d.gap, rows * step + d.gap);
    icons.forEach((q, i) => {
      blit(g, q, d.gap + (i % cols) * step, d.gap + Math.floor(i / cols) * step);
    });
    return picture(g, dotFor(d, g.width, g.height), back);
  }
  const [light, base, dark, deep] = rampFrom(d.panelColor, colors.ink);
  const title = d.sheetTitle.trim();
  const head = title ? 14 : 0;
  const edge = 5;
  const card = d.layout === 'cards';
  const cellW = card ? side + 8 : side + 4;
  const cellH = card ? side + 24 : side + 4;
  const stepX = cellW + d.gap;
  const stepY = cellH + d.gap;
  const g = grid(
    cols * stepX - d.gap + (edge + 2) * 2,
    rows * stepY - d.gap + (edge + 2) * 2 + head,
  );
  const dot = dotFor(d, g.width, g.height);
  frame(g, 0, 0, g.width, g.height, [light, base, dark], colors.ink, 3);
  const labels: Shape[] = [];
  const ink = toAbgr(colors.ink);
  items.forEach((s, i) => {
    const x = edge + 2 + (i % cols) * stepX;
    const y = edge + 2 + head + Math.floor(i / cols) * stepY;
    if (card) {
      frame(
        g,
        x,
        y,
        cellW,
        cellH,
        ['#ffffff', mixHex(light, '#ffffff', 0.7), light],
        colors.ink,
        2,
      );
      const no = String(i + 1).padStart(3, '0');
      letters(g, no, toAbgr(dark), x + 4, y + 4);
      blit(g, icons[i]!, x + 4, y + 10);
      for (let k = 3; k < cellW - 3; k += 2) put(g, x + k, y + side + 11, toAbgr(light));
      const label = s.name.trim() || nameOf(d, s.icon);
      const room = (cellW - 6) * dot;
      labels.push(
        text(label, (x + cellW / 2) * dot, (y + side + 17.4) * dot, fitSize(label, 7 * dot, room), {
          fill: colors.ink,
          weight: 700,
          anchor: 'middle',
        }),
      );
      return;
    }
    plateOn(g, 'slot', mixHex(base, deep, 0.35), colors.ink, x, y, cellW);
    if (s.count > 0) blit(g, icons[i]!, x + 2, y + 2);
    if (s.count > 1) {
      const n = String(s.count);
      const [nx, ny] = [x + cellW - 2 - n.length * 4, y + cellH - 8];
      for (const [i2, j2] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [1, 1],
      ] as const)
        letters(g, n, ink, nx + i2, ny + j2);
      letters(g, n, 0xffffffff, nx, ny);
    }
  });
  if (title)
    labels.push(
      text(
        title,
        (g.width / 2) * dot,
        (edge + 6) * dot,
        fitSize(title, 9 * dot, (g.width - 16) * dot),
        { fill: colors.ink, weight: 800, anchor: 'middle' },
      ),
    );
  const p = picture(g, dot, back);
  return { ...p, items: [...p.items, ...labels] };
}
/** 有邊、有亮暗的面板 */
function frame(
  g: Grid,
  x0: number,
  y0: number,
  w: number,
  h: number,
  colors: readonly [light: string, base: string, dark: string],
  ink: string,
  round: number,
): void {
  const [light, base, dark] = colors.map(toAbgr) as [number, number, number];
  const edge = toAbgr(ink);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [ex, ey] = [Math.min(x, w - 1 - x), Math.min(y, h - 1 - y)];
      const corner = ex + ey - round + 1;
      const n = Math.min(ex, ey, corner);
      if (n < 0) continue;
      const low = y > h / 2 ? h - 1 - y <= 2 : false;
      put(
        g,
        x0 + x,
        y0 + y,
        n === 0 ? edge : low ? dark : n === 1 && (x <= 1 || y <= 1 || corner === 1) ? light : base,
      );
    }
}
/** 上下左右都接得起來的花紋：單數排往右錯開半格 */
function tilePicture(d: IconDoc, icons: readonly Grid[], side: number): Picture {
  const cols = Math.min(d.columns, 8);
  const rows = Math.max(2, Math.ceil(icons.length / cols / 2) * 2);
  const step = side + d.gap;
  const g = grid(cols * step, rows * step);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const q = icons[(j * cols + i) % icons.length]!;
      const x = i * step + Math.floor(d.gap / 2) + (j % 2 ? Math.floor(step / 2) : 0);
      const y = j * step + Math.floor(d.gap / 2);
      blit(g, q, x, y);
      if (x + side > g.width) blit(g, q, x - g.width, y);
    }
  return picture(g, dotFor(d, g.width, g.height), d.sheetClear ? undefined : d.sheetBack);
}

/** 小縮圖：現在的配色，沒有別的效果 */
export function drawCells(
  ctx: CanvasRenderingContext2D,
  cells: Uint8Array,
  table: readonly string[],
  side: number,
): void {
  const dot = Math.floor(side / 28);
  const o = Math.floor((side - dot * 28) / 2);
  for (const r of cellRects(cells)) {
    ctx.fillStyle = table[r.c] ?? '#000000';
    ctx.fillRect(o + r.x * dot, o + r.y * dot, r.w * dot, r.h * dot);
  }
}

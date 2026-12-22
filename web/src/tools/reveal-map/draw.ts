/**
 * 畫在地圖上的東西：格線、地點標記、隊伍、名字。GM 的畫面、玩家視窗、匯出共用同一套。
 * ctx 用「畫面」的座標（px），`at` 把圖的座標換過去、`k` 是 1 圖 px 等於幾畫面 px。
 */
import type { Rect } from '@/core/image';
import { placeGrid } from './cells';
import type { GridSettings, MarkIcon, XY } from './model';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface Lens {
  k: number;
  at: (p: XY) => XY;
}

/** 標記的圖形（本站自己畫；24 × 24 的線條） */
export const MARK_PATHS: Record<MarkIcon, string> = {
  pin: 'M12 4.5 18.5 12 12 19.5 5.5 12Z',
  town: 'M4 12.2 12 5l8 7.2M6.5 10.5V19h11v-8.5M10.2 19v-4.6h3.6V19',
  camp: 'M12 5.5 4 19h16ZM12 12.5 9 19M12 12.5 15 19',
  ruin: 'M4.5 19.5h15M7 19.5V9.5M12 19.5V6.5M17 19.5V13M5 9.5h4M10 6.5h4M15.2 13h3.6',
  cave: 'M3.5 19C4 10.5 7 5.5 12 5.5S20 10.5 20.5 19ZM9 19c0-3.8 1-6 3-6s3 2.2 3 6',
  door: 'M7.5 19.5V5h9v14.5M5 19.5h14M13.8 12.2v.6',
  danger: 'M12 4.8 20.5 19h-17ZM12 10.2v4.3M12 16.6v.2',
  treasure: 'M4 11.5C4 8.3 5.8 6.5 8 6.5h8c2.2 0 4 1.8 4 5V18.5H4ZM4 11.8h16M12 10.5v4',
  person:
    'M12 11.2a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2ZM5.8 19.2c.6-3.7 2.9-5.6 6.2-5.6s5.6 1.9 6.2 5.6',
  clue: 'M10.6 15.8a5.2 5.2 0 1 0 0-10.4 5.2 5.2 0 0 0 0 10.4ZM14.4 14.4 19 19',
};
/** 隊伍的棋子 */
export const PARTY_PATH =
  'M12 4.5a3.1 3.1 0 0 1 1.9 5.5L15.5 17h-7l1.6-7A3.1 3.1 0 0 1 12 4.5ZM7 19.5h10';

const INK = '#1c1826';
const PAPER = '#fff7e2';
const PARTY = '#6b46e5';

const paths = new Map<string, Path2D>();
const pathOf = (d: string): Path2D => {
  let p = paths.get(d);
  if (!p) {
    p = new Path2D(d);
    paths.set(d, p);
  }
  return p;
};

/** 標記的半徑（畫面 px）：跟著格子，太小看不到、太大蓋住地圖時夾住；`unit` 是匯出放大時的基準 */
export const markRadius = (cell: number, k: number, unit = 1): number =>
  Math.min(38 * unit, Math.max(10 * unit, cell * k * 0.38));

function badge(ctx: Ctx, c: XY, r: number, fill: string, ink: string, d: string) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.13);
  ctx.strokeStyle = ink;
  ctx.stroke();
  const s = (r * 1.36) / 24;
  ctx.scale(s, s);
  ctx.translate(-12, -12);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(pathOf(d));
  ctx.restore();
}

const FONT = "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif";

/** 有底的一行字（置中；`y` 是上緣） */
export function drawLabel(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  { fill = 'rgba(20,17,28,.82)', ink = '#ffffff' }: { fill?: string; ink?: string } = {},
): void {
  if (!text) return;
  ctx.save();
  ctx.font = `600 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + size * 0.9;
  const h = size * 1.55;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y, w, h, h * 0.3);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.fillText(text, x, y + h / 2 + size * 0.04);
  ctx.restore();
}

export function drawMark(
  ctx: Ctx,
  lens: Lens,
  m: { x: number; y: number; icon: MarkIcon; name: string },
  cell: number,
  {
    dim = false,
    selected = false,
    unit = 1,
  }: { dim?: boolean; selected?: boolean; unit?: number } = {},
): void {
  const c = lens.at(m);
  const r = markRadius(cell, lens.k, unit);
  ctx.save();
  if (dim) ctx.globalAlpha *= 0.72;
  if (selected) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 5 * unit, 0, Math.PI * 2);
    ctx.lineWidth = 3 * unit;
    ctx.strokeStyle = '#ffd24a';
    ctx.stroke();
  }
  badge(ctx, c, r, PAPER, INK, MARK_PATHS[m.icon]);
  drawLabel(ctx, m.name, c.x, c.y + r + 3 * unit, Math.max(12 * unit, r * 0.72));
  ctx.restore();
}

export function drawPartyPiece(ctx: Ctx, lens: Lens, p: XY, cell: number, unit = 1): void {
  const c = lens.at(p);
  const r = markRadius(cell, lens.k, unit) * 1.12;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = r * 0.5;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fillStyle = PARTY;
  ctx.fill();
  ctx.restore();
  badge(ctx, c, r, PARTY, '#ffffff', PARTY_PATH);
}

/** 格子在畫面上小於這個大小時不畫格線（太密看不清楚，也畫得慢） */
export const GRID_MIN_PX = 7;

/** 格線：只畫 `visible`（圖的座標）裡的，超出圖的部分裁掉 */
export function drawGrid(
  ctx: Ctx,
  lens: Lens,
  grid: GridSettings,
  color: string,
  size: { width: number; height: number },
  visible: Rect,
  unit = 1,
): void {
  if (grid.size * lens.k < GRID_MIN_PX) return;
  const x0 = Math.max(0, visible.x);
  const y0 = Math.max(0, visible.y);
  const x1 = Math.min(size.width, visible.x + visible.width);
  const y1 = Math.min(size.height, visible.y + visible.height);
  if (x1 <= x0 || y1 <= y0) return;
  const a = lens.at({ x: 0, y: 0 });
  const b = lens.at({ x: size.width, y: size.height });
  ctx.save();
  ctx.beginPath();
  ctx.rect(a.x, a.y, b.x - a.x, b.y - a.y);
  ctx.clip();
  ctx.beginPath();
  const lines = placeGrid(grid).base.gridLines({
    left: x0 - grid.x,
    top: y0 - grid.y,
    right: x1 - grid.x,
    bottom: y1 - grid.y,
  });
  for (const line of lines)
    line.forEach((p, i) => {
      const q = lens.at({ x: p.x + grid.x, y: p.y + grid.y });
      if (i) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    });
  /* 格子很密的時候淡一點，不要蓋住地圖 */
  ctx.globalAlpha *= Math.min(1, Math.max(0.3, (grid.size * lens.k) / unit / 24));
  ctx.lineWidth = unit;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.restore();
}

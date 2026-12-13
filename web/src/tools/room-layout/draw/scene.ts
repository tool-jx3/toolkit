/**
 * 整個房間的合成（規格 3.5）：背景 → 堆疊順序 0 以下的部件 → 前景窗（時間帶的濾鏡）→ 其他部件（堆疊順序由小到大，
 * 同順序照清單的先後）。前景的位置照本站 board.ts（左上角 −W/2、−H/2；規格 D5）。
 *
 * 座標：盤面 px（1 格＝cellPx，原點在盤面中央）。編輯畫面與 PNG 共用；編輯畫面另外畫隱藏待機的部件（半透明）。
 */
import { boardTopLeft, type GridRect } from '@/ccfolia';
import { applyFilterToCanvas, makeCanvas } from '@/core/image';
import { mix as mixColors } from '../colors';
import type { BandChoice, Doc, Item } from '../model';
import { S } from '../strings';
import { bandOps } from '../timeBands';
import { type DrawEnv, drawCover, drawItem } from './items';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Bitmap = ImageBitmap | HTMLCanvasElement | OffscreenCanvas;

/** 前景窗（格；左上角可能是 .5） */
export function fieldRect(d: Pick<Doc, 'room'>): GridRect {
  const tl = boardTopLeft(d.room.fieldWidth, d.room.fieldHeight);
  return { x: tl.x, y: tl.y, width: d.room.fieldWidth, height: d.room.fieldHeight };
}

/** 房間的範圍（格）：前景窗與部件的聯集（PNG 的大小；預設不算隱藏待機的部件） */
export function roomBounds(d: Pick<Doc, 'room' | 'items'>, includeInactive = false): GridRect {
  const f = fieldRect(d);
  let x0 = f.x;
  let y0 = f.y;
  let x1 = f.x + f.width;
  let y1 = f.y + f.height;
  for (const it of d.items) {
    if (!it.active && !includeInactive) continue;
    x0 = Math.min(x0, it.x);
    y0 = Math.min(y0, it.y);
    x1 = Math.max(x1, it.x + it.width);
    y1 = Math.max(y1, it.y + it.height);
  }
  /* 至少 10 格 × 10 格（同原作的最小輸出） */
  const w = Math.max(10, x1 - x0);
  const h = Math.max(10, y1 - y0);
  return { x: x0, y: y0, width: w, height: h };
}

/** 堆疊順序由小到大（同順序照清單的先後） */
export function zOrder(items: readonly Item[]): Item[] {
  return items
    .map((it, i) => ({ it, i }))
    .sort((a, b) => a.it.z - b.it.z || a.i - b.i)
    .map((e) => e.it);
}

/** 沒有前景圖時的佔位插畫（本站自己畫：夜空、月、遠方的樓房與亮著的窗） */
export function drawPlaceholder(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  env: DrawEnv,
) {
  const p = env.palette;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const skyFill = ctx.createLinearGradient(0, y, 0, y + h);
  skyFill.addColorStop(0, mixColors(p.panel, p.accent, p.dark ? 0.22 : 0.18));
  skyFill.addColorStop(0.7, p.panel);
  skyFill.addColorStop(1, mixColors(p.panel, p.dark ? '#000000' : '#ffffff', 0.25));
  ctx.fillStyle = skyFill;
  ctx.fillRect(x, y, w, h);
  const r = Math.min(w, h) * 0.12;
  const halo = ctx.createRadialGradient(
    x + w * 0.72,
    y + h * 0.26,
    0,
    x + w * 0.72,
    y + h * 0.26,
    r * 3.2,
  );
  halo.addColorStop(0, `${mixColors(p.accent2, '#ffffff', 0.4)}66`);
  halo.addColorStop(1, `${mixColors(p.accent2, '#ffffff', 0.4)}00`);
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = mixColors(p.accent2, '#ffffff', 0.5);
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(x + w * 0.72, y + h * 0.26, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  /* 兩排樓房（高度照固定的序列，每次一樣） */
  const rows = [
    {
      base: 0.78,
      color: mixColors(p.panel, p.text, 0.12),
      step: 0.055,
      hs: [0.1, 0.18, 0.13, 0.22, 0.09, 0.16],
    },
    {
      base: 0.9,
      color: mixColors(p.panel, p.dark ? '#000000' : p.text, 0.35),
      step: 0.08,
      hs: [0.16, 0.08, 0.24, 0.12, 0.2],
    },
  ];
  rows.forEach((row, ri) => {
    ctx.fillStyle = row.color;
    let i = 0;
    for (let bx = x - w * 0.02; bx < x + w; bx += w * row.step, i++) {
      const bh = h * row.hs[i % row.hs.length];
      const by = y + h * row.base - bh;
      ctx.fillRect(bx, by, w * row.step * 0.86, y + h - by);
      if (ri === 0) continue;
      /* 前排的窗 */
      ctx.save();
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.6;
      const cw = Math.max(1, w * 0.008);
      for (let k = 0; k < 3; k++) {
        if ((i + k) % 3 === 0)
          ctx.fillRect(bx + w * row.step * (0.2 + k * 0.22), by + bh * 0.25, cw, cw * 1.4);
      }
      ctx.restore();
    }
  });
  ctx.restore();
}

export interface SceneOptions {
  cellPx: number;
  /** 編輯畫面：隱藏待機的部件畫成半透明（ghosts） */
  ghosts?: boolean;
  /** 時間帶（預設照 doc） */
  band?: BandChoice;
  /** 前景（已套用時間帶的）；不給時現場畫 */
  foreground?: (fg: GridRect) => Bitmap | null;
  /** 部件的畫布（快取）；不給時現場畫 */
  itemCanvas?: (it: Item) => Bitmap | null;
  /** 隱藏待機的部件的外框色 */
  ghostLine?: string;
}

/** 前景圖套用時間帶（cover 到 w × h px） */
export function renderForeground(
  img: Bitmap | null,
  band: BandChoice,
  w: number,
  h: number,
  env: DrawEnv,
): HTMLCanvasElement | OffscreenCanvas {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: band !== 'none' }) as Ctx;
  if (img) drawCover(ctx, img, 0, 0, c.width, c.height);
  else drawPlaceholder(ctx, 0, 0, c.width, c.height, env);
  if (band !== 'none') applyFilterToCanvas(ctx, bandOps(band), { frame: 0 });
  return c;
}

/** 一個部件畫在自己的畫布上（寬高＝格數 × cellPx） */
export function itemCanvas(
  it: Item,
  cellPx: number,
  env: DrawEnv,
): HTMLCanvasElement | OffscreenCanvas {
  const c = makeCanvas(it.width * cellPx, it.height * cellPx);
  const cx = c.getContext('2d') as Ctx;
  cx.imageSmoothingQuality = 'high';
  drawItem(cx, it, cellPx, env);
  return c;
}

/** 畫房間（ctx 已平移到盤面原點，單位 px，1 格＝cellPx） */
export function drawScene(ctx: Ctx, d: Doc, env: DrawEnv, opts: SceneOptions): void {
  const k = opts.cellPx;
  const band = opts.band ?? d.scenePack.preview;
  const items = zOrder(d.items);
  const f = fieldRect(d);
  const drawOne = (it: Item) => {
    if (!it.active && !opts.ghosts) return;
    /* 每個部件先畫在自己的畫布再貼上：外框挖洞（destination-out）只挖自己，不會挖到下面的背景、前景與其他部件 */
    const c = opts.itemCanvas?.(it) ?? itemCanvas(it, k, env);
    ctx.save();
    if (!it.active) ctx.globalAlpha = 0.3;
    ctx.drawImage(c, it.x * k, it.y * k, it.width * k, it.height * k);
    ctx.restore();
    if (!it.active) {
      ctx.save();
      ctx.strokeStyle = opts.ghostLine ?? '#f59e0b';
      ctx.lineWidth = Math.max(1, k / 16);
      ctx.setLineDash([k / 4, k / 6]);
      ctx.strokeRect(it.x * k, it.y * k, it.width * k, it.height * k);
      ctx.restore();
    }
  };
  for (const it of items) if (it.z <= 0) drawOne(it);
  const fg =
    opts.foreground?.(f) ??
    renderForeground(
      d.room.fgPhoto ? (env.image(d.room.fgPhoto.id) ?? null) : null,
      band,
      Math.round(f.width * k),
      Math.round(f.height * k),
      env,
    );
  if (fg) ctx.drawImage(fg, f.x * k, f.y * k, f.width * k, f.height * k);
  for (const it of items) if (it.z > 0) drawOne(it);
}

/** 背景（範圍 bounds，格）：單色或照片（cover） */
export function drawBackground(ctx: Ctx, d: Doc, env: DrawEnv, bounds: GridRect, cellPx: number) {
  const x = bounds.x * cellPx;
  const y = bounds.y * cellPx;
  const w = bounds.width * cellPx;
  const h = bounds.height * cellPx;
  ctx.fillStyle = d.room.bgColor;
  ctx.fillRect(x, y, w, h);
  if (d.room.bgMode === 'photo' && d.room.bgPhoto) {
    const img = env.image(d.room.bgPhoto.id);
    if (img) drawCover(ctx, img, x, y, w, h);
  }
}

export const sceneLabels = S.draw;

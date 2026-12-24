/** 設定圖和模型疊在一起（規格 3.4） */
import { type Canvas, canvasOf, penFor } from '@/tools/spin-viewer/pictures';
import type { ShotSpec, Window2 } from './engine';
import { engine } from './engine';
import type { SheetDoc } from './model';
import type { Plate } from './plates';
import { HIGH, LOW } from './space';

export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** 文件裡和畫模型有關的設定 */
export const shotOf = (
  d: Pick<SheetDoc, 'fit' | 'hidden' | 'source' | 'style'>,
  win: Window2,
  width: number,
  height: number,
  more: Partial<ShotSpec> & { yaw: number },
): ShotSpec => {
  /* 草模本來就對得準，不用再調 */
  const own = d.source !== 'draft';
  return {
    pitch: 0,
    win,
    width,
    height,
    style: d.style,
    dist: d.fit.dist,
    turn: own ? d.fit.turn : 0,
    size: own ? d.fit.size / 100 : 1,
    lift: own ? d.fit.lift / 100 : 0,
    hidden: new Set(own ? d.hidden : []),
    ...more,
  };
};
/** 畫模型並留一份（引擎的畫布下一次就換掉了） */
export function snap(o: ShotSpec): Canvas {
  const out = canvasOf(o.width, o.height);
  const e = engine();
  if (e) penFor(out).drawImage(e.shoot(o), 0, 0);
  return out;
}

const outlines = new WeakMap<Plate, { color: string; canvas: Canvas }>();
/** 只有外框線的設定圖 */
export function outlineOf(p: Plate, color: string): Canvas {
  const hit = outlines.get(p);
  if (hit?.color === color) return hit.canvas;
  const { width: w, height: h } = p.canvas;
  const solid = tinted(p.canvas, color);
  const out = canvasOf(w, h);
  const g = penFor(out);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    g.drawImage(solid, Math.cos(a) * 2.4, Math.sin(a) * 2.4);
  }
  g.globalCompositeOperation = 'destination-out';
  g.drawImage(p.canvas, 0, 0);
  outlines.set(p, { color, canvas: out });
  return out;
}
/** 整個塗成同一個顏色的剪影 */
export function tinted(
  c: CanvasImageSource & { width: number; height: number },
  color: string,
): Canvas {
  const out = canvasOf(c.width, c.height);
  const g = penFor(out);
  g.drawImage(c, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, out.width, out.height);
  return out;
}
/** 設定圖那一張放進這個範圍的畫面要畫在哪裡 */
export function drawPlate(
  g: Pen,
  c: CanvasImageSource,
  half: number,
  win: Window2,
  w: number,
  h: number,
): void {
  const kx = w / (win.x1 - win.x0);
  const ky = h / (win.y1 - win.y0);
  g.drawImage(c, (-half - win.x0) * kx, (win.y1 - HIGH) * ky, 2 * half * kx, (HIGH - LOW) * ky);
}
export const DIFF = { more: '#e5484d', less: '#3e8ef7', same: '#c9cdd4' } as const;

export interface Mixed {
  /** 模型的畫面（已經畫好的） */
  model: CanvasImageSource & { width: number; height: number };
  plate: Plate | null;
  half: number;
  win: Window2;
  overlay: SheetDoc['overlay'];
  mix: number;
  line: string;
}
/** 疊好畫在 (0, 0, w, h) */
export function paintMixed(g: Pen, w: number, h: number, o: Mixed): void {
  const { model, plate, half, win } = o;
  if (!plate || o.overlay === 'none') {
    g.drawImage(model, 0, 0, w, h);
    return;
  }
  if (o.overlay === 'diff') {
    const sheet = canvasOf(w, h);
    drawPlate(penFor(sheet), plate.canvas, half, win, w, h);
    const both = tinted(sheet, DIFF.same);
    const b = penFor(both);
    b.globalCompositeOperation = 'destination-in';
    b.drawImage(model, 0, 0, w, h);
    g.drawImage(tinted(sheet, DIFF.less), 0, 0);
    g.drawImage(tinted(model, DIFF.more), 0, 0, w, h);
    g.drawImage(both, 0, 0);
    return;
  }
  if (o.overlay === 'wipe') {
    const x = (w * o.mix) / 100;
    g.save();
    g.beginPath();
    g.rect(x, 0, w - x, h);
    g.clip();
    g.drawImage(model, 0, 0, w, h);
    g.restore();
    g.save();
    g.beginPath();
    g.rect(0, 0, x, h);
    g.clip();
    drawPlate(g, plate.canvas, half, win, w, h);
    g.restore();
    g.fillStyle = o.line;
    g.fillRect(x - 1, 0, 2, h);
    return;
  }
  g.drawImage(model, 0, 0, w, h);
  if (o.overlay === 'line') drawPlate(g, outlineOf(plate, o.line), half, win, w, h);
  else {
    g.save();
    g.globalAlpha = o.mix / 100;
    drawPlate(g, plate.canvas, half, win, w, h);
    g.restore();
  }
}

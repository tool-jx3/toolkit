/**
 * 畫面的組合（2026-12-07）：一張線索道具（狀態照 env.state）→ 撕碎時「散開」→ 現場桌面。
 * 預覽、匯出這一張、證據包都走這裡；沒有散開、沒有桌面時就是 renderHandout 本身（和以前相同）。
 */
import { type ProgressFn, throwIfAborted } from '@/core/encode/cancel';
import { yieldToEventLoop } from '@/core/encode/frames';
import { makeCanvas } from '@/core/image';
import { deskActive, deskMargin, tearActive } from '../evidence';
import type { Handout } from '../model';
import {
  cutPiece,
  cutPieces,
  growBoxes,
  labelJob,
  labelPixels,
  type Piece,
  pieceBoxes,
  scatterPad,
  scatterPlaces,
  tearGeometry,
} from '../tear';
import type { AnyCanvas, Ctx } from './canvas';
import { drawDesk, drawDeskProps } from './desk';
import { outputSize, renderHandout } from './index';
import type { PaintEnv, PaintResult } from './painter';

export interface ViewOptions {
  /** 撕碎時散開（沒有撕碎時不作用） */
  scatter: boolean;
  /** 帶現場桌面（沒有設定桌面時不作用） */
  desk: boolean;
}

export interface ViewLayout {
  /** 整張的大小（畫面 px） */
  width: number;
  height: number;
  /** 道具的左上角在整張裡的位置（合起來時；證據小物的操作層放這裡） */
  ox: number;
  oy: number;
  scattered: boolean;
  desk: boolean;
}

/** 這個組合實際會不會散開、帶桌面 */
const effective = (h: Handout, o: ViewOptions) => ({
  scatter: o.scatter && tearActive(h.tear),
  desk: o.desk && deskActive(h.desk),
});

/** 整張的大小與道具的位置（不畫） */
export function viewLayout(h: Handout, o: ViewOptions): ViewLayout {
  const e = effective(h, o);
  let width = h.width;
  let height = h.height;
  let ox = 0;
  let oy = 0;
  if (e.scatter && h.tear) {
    const pad = scatterPadOf(h);
    width += pad.x * 2;
    height += pad.y * 2;
    ox = pad.x;
    oy = pad.y;
  }
  if (e.desk) {
    const m = deskMargin(width, height);
    width += m * 2;
    height += m * 2;
    ox += m;
    oy += m;
  }
  return { width, height, ox, oy, scattered: e.scatter, desk: e.desk };
}

function scatterPadOf(h: Handout): { x: number; y: number } {
  if (!h.tear) return { x: 0, y: 0 };
  const g = tearGeometry(h.tear, h.width, h.height);
  const p = scatterPad(h.tear, g, h.width, h.height);
  return { x: Math.ceil(p.x), y: Math.ceil(p.y) };
}

const ctx2d = (c: AnyCanvas): Ctx => {
  const ctx = c.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('無法建立畫布');
  return ctx;
};

/** 碎片的像素（整張畫好之後切，輸出像素） */
export function piecesOf(h: Handout, canvas: AnyCanvas, scale: number): Piece[] {
  if (!h.tear || !tearActive(h.tear)) return [];
  const g = tearGeometry(h.tear, h.width, h.height);
  const pw = canvas.width;
  const ph = canvas.height;
  const data = ctx2d(canvas).getImageData(0, 0, pw, ph).data;
  const labels = labelPixels(g, h.width, h.height, pw, ph, scale);
  return cutPieces(data, labels, pw, ph, g.count);
}

/** 分批切的時候一批大約多少像素（約幾十 ms） */
const STEP_PX = 1 << 21;

/**
 * 碎片的像素，分批做（2026-12-07 修正輪：大張的碎片 ZIP 與證據包）：每一批之間讓出主執行緒、回報進度（0～1）、
 * 檢查取消。結果和 piecesOf 相同。
 */
export async function piecesInSteps(
  h: Handout,
  canvas: AnyCanvas,
  scale: number,
  o: { signal?: AbortSignal; onProgress?: ProgressFn; label?: string } = {},
): Promise<Piece[]> {
  if (!h.tear || !tearActive(h.tear)) return [];
  const report = o.onProgress ?? (() => undefined);
  const g = tearGeometry(h.tear, h.width, h.height);
  const pw = canvas.width;
  const ph = canvas.height;
  const data = ctx2d(canvas).getImageData(0, 0, pw, ph).data;
  const job = labelJob(g, h.width, h.height, pw, ph, scale);
  const rowsPer = Math.max(1, Math.floor(STEP_PX / pw));
  for (let j = 0; j < ph; j += rowsPer) {
    throwIfAborted(o.signal);
    report((0.6 * j) / ph, o.label);
    job.rows(j, j + rowsPer);
    await yieldToEventLoop();
  }
  const box = pieceBoxes(g.count, pw, ph);
  for (let j = 0; j < ph; j += rowsPer) {
    throwIfAborted(o.signal);
    report(0.6 + (0.3 * j) / ph, o.label);
    growBoxes(box, data, job.out, pw, j, Math.min(ph, j + rowsPer));
    await yieldToEventLoop();
  }
  const out: Piece[] = [];
  for (const [k, b] of box.entries()) {
    throwIfAborted(o.signal);
    report(0.9 + (0.1 * k) / box.length, o.label);
    const p = cutPiece(data, job.out, pw, b, k);
    if (p) out.push(p);
    await yieldToEventLoop();
  }
  report(1, o.label);
  return out;
}

/** 一片畫成畫布 */
export function pieceCanvas(p: Piece): AnyCanvas {
  const c = makeCanvas(p.width, p.height);
  const ctx = ctx2d(c);
  const img = ctx.createImageData(p.width, p.height);
  img.data.set(p.data);
  ctx.putImageData(img, 0, 0);
  return c;
}

/** 畫整張（狀態、散開、桌面） */
export function renderView(
  h: Handout,
  env: PaintEnv,
  o: ViewOptions,
): { canvas: AnyCanvas; result: PaintResult; layout: ViewLayout } {
  const base = renderHandout(h, env);
  const frame = viewLayout(h, o);
  if (!frame.scattered && !frame.desk) return { ...base, layout: frame };
  const scale = env.scale;
  let content: AnyCanvas = base.canvas;
  let cw = h.width;
  let ch = h.height;
  if (frame.scattered && h.tear) {
    const pad = scatterPadOf(h);
    cw = h.width + pad.x * 2;
    ch = h.height + pad.y * 2;
    const size = outputSize({ width: cw, height: ch }, scale);
    const sc = makeCanvas(size.width, size.height);
    const ctx = ctx2d(sc);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const g = tearGeometry(h.tear, h.width, h.height);
    const places = scatterPlaces(h.tear, g);
    for (const p of piecesOf(h, base.canvas, scale)) {
      const pl = places[p.index] ?? { dx: 0, dy: 0, rot: 0 };
      const cx = pad.x + (p.x + p.width / 2) / scale + pl.dx;
      const cy = pad.y + (p.y + p.height / 2) / scale + pl.dy;
      ctx.save();
      ctx.translate(cx, cy);
      if (pl.rot) ctx.rotate((pl.rot * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 6 * scale;
      ctx.shadowOffsetY = 2 * scale;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        pieceCanvas(p),
        -p.width / scale / 2,
        -p.height / scale / 2,
        p.width / scale,
        p.height / scale,
      );
      ctx.restore();
    }
    content = sc;
  }
  if (frame.desk && h.desk) {
    const m = deskMargin(cw, ch);
    const size = outputSize({ width: frame.width, height: frame.height }, scale);
    const dc = makeCanvas(size.width, size.height);
    const ctx = ctx2d(dc);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawDesk(ctx, h.desk.kind, frame.width, frame.height, h.desk.seed, scale);
    ctx.save();
    if (!frame.scattered) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 14 * scale;
      ctx.shadowOffsetX = 3 * scale;
      ctx.shadowOffsetY = 6 * scale;
    }
    ctx.drawImage(content, m, m, cw, ch);
    ctx.restore();
    if (h.desk.props)
      drawDeskProps(
        ctx,
        { x: frame.ox, y: frame.oy, w: h.width, h: h.height },
        m,
        h.desk.seed,
        scale,
      );
    content = dc;
  }
  return { canvas: content, result: base.result, layout: frame };
}

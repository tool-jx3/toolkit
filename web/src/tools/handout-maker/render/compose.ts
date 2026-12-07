/**
 * 畫面的組合（2026-12-07）：一張線索道具（狀態照 env.state）→ 撕碎時「散開」→ 現場桌面。
 * 預覽、匯出這一張、證據包都走這裡；沒有散開、沒有桌面時就是 renderHandout 本身（和以前相同）。
 * 2026-12-07 補充（規格 F76）：散開時拖過的碎片照存著的位移畫，整張的範圍加大到放得下（`scatterBox`）；
 * 預覽拖曳時用 `frameOf`（按下時的那一張）固定範圍、用 `pieces` 重用切好的碎片，每一步只重新排碎片。
 */
import { type ProgressFn, throwIfAborted } from '@/core/encode/cancel';
import { yieldToEventLoop } from '@/core/encode/frames';
import { makeCanvas } from '@/core/image';
import { deskActive, deskMargin, pieceOffset, tearActive } from '../evidence';
import type { Handout } from '../model';
import {
  cutPiece,
  cutPieces,
  growBoxes,
  labelJob,
  labelPixels,
  type Piece,
  pieceBoxes,
  type ScatterBox,
  scatterBox,
  scatterPlaces,
  tearGeometry,
} from '../tear';
import type { AnyCanvas, Ctx } from './canvas';
import { drawDesk, drawDeskProps } from './desk';
import { outputSize, renderHandout, snapsPixels } from './index';
import type { PaintEnv, PaintResult } from './painter';

export interface ViewOptions {
  /** 撕碎時散開（沒有撕碎時不作用） */
  scatter: boolean;
  /** 帶現場桌面（沒有設定桌面時不作用） */
  desk: boolean;
  /**
   * 散開的範圍照這一張算（預覽拖曳碎片時給按下時的那一張：拖曳中範圍不變，放開才重算；2026-12-07 補充）。
   * 不給時照要畫的那一張。
   */
  frameOf?: Handout;
  /** 切好的碎片的快取（預覽用；key 相同時不重畫整張、不重切；2026-12-07 補充） */
  pieces?: { holder: PieceCache; key: string };
}

/** 切好的碎片（預覽拖曳碎片時重用）：key 由呼叫端算（碎片位移以外的內容、倍率、狀態、圖片、字型） */
export interface PieceCache {
  key: string;
  pieces: Piece[] | null;
  canvases: AnyCanvas[];
  result: PaintResult;
}

export const emptyPieceCache = (): PieceCache => ({
  key: '',
  pieces: null,
  canvases: [],
  result: { overflow: false },
});

/** 散開時每一片畫在哪裡（整張的座標，畫面 px；預覽的碎片操作層用） */
export interface PiecePlace {
  index: number;
  /** 中心 */
  cx: number;
  cy: number;
  /** 裁掉空白之後的大小（畫面 px） */
  width: number;
  height: number;
  /** 傾斜（度） */
  rot: number;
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
    const box = scatterBoxOf(o.frameOf ?? h, h);
    width += box.left + box.right;
    height += box.top + box.bottom;
    ox = box.left;
    oy = box.top;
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

/**
 * 散開時四邊的留白：撕法照 h，拖過的碎片照 frame 那一張（預覽拖曳中＝按下時的那一張）；
 * 兩張的撕法、大小不同時（不會在拖曳中發生）照 h 自己的。
 */
function scatterBoxOf(frame: Handout, h: Handout): ScatterBox {
  const t = h.tear;
  if (!t) return { left: 0, top: 0, right: 0, bottom: 0 };
  const same =
    frame.tear?.mode === t.mode &&
    frame.tear.strips === t.strips &&
    frame.tear.seed === t.seed &&
    frame.tear.gap === t.gap &&
    frame.tear.tilt === t.tilt &&
    frame.width === h.width &&
    frame.height === h.height;
  const g = tearGeometry(t, h.width, h.height);
  return scatterBox(t, g, h.width, h.height, same ? (frame.tear?.moved ?? []) : (t.moved ?? []));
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

/** 畫整張（狀態、散開、桌面）；散開時 `places` 是每一片畫在哪裡（整張的座標） */
export function renderView(
  h: Handout,
  env: PaintEnv,
  o: ViewOptions,
): { canvas: AnyCanvas; result: PaintResult; layout: ViewLayout; places?: PiecePlace[] } {
  const frame = viewLayout(h, o);
  if (!frame.scattered && !frame.desk) return { ...renderHandout(h, env), layout: frame };
  const scale = env.scale;
  let content: AnyCanvas;
  let result: PaintResult;
  let cw = h.width;
  let ch = h.height;
  let places: PiecePlace[] | undefined;
  if (frame.scattered && h.tear) {
    const cut = cutForView(h, env, o.pieces);
    result = cut.result;
    const box = scatterBoxOf(o.frameOf ?? h, h);
    cw = h.width + box.left + box.right;
    ch = h.height + box.top + box.bottom;
    const size = outputSize({ width: cw, height: ch }, scale);
    const sc = makeCanvas(size.width, size.height);
    const ctx = ctx2d(sc);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const g = tearGeometry(h.tear, h.width, h.height);
    const spots = scatterPlaces(h.tear, g);
    places = [];
    for (const [i, p] of cut.pieces.entries()) {
      const pl = spots[p.index] ?? { dx: 0, dy: 0, rot: 0 };
      const off = pieceOffset(h.tear, p.index);
      let cx = box.left + (p.x + p.width / 2) / scale + pl.dx + off.dx;
      let cy = box.top + (p.y + p.height / 2) / scale + pl.dy + off.dy;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 6 * scale;
      ctx.shadowOffsetY = 2 * scale;
      if (snapsPixels(env) && !pl.rot) {
        /* 1.5 倍、不傾斜：左上角對齊輸出的像素，一個像素對一個像素貼上（2026-12-07 補充） */
        const left = Math.round(cx * scale - p.width / 2);
        const top = Math.round(cy * scale - p.height / 2);
        cx = (left + p.width / 2) / scale;
        cy = (top + p.height / 2) / scale;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(cut.canvases[i], left, top);
      } else {
        ctx.translate(cx, cy);
        if (pl.rot) ctx.rotate((pl.rot * Math.PI) / 180);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(
          cut.canvases[i],
          -p.width / scale / 2,
          -p.height / scale / 2,
          p.width / scale,
          p.height / scale,
        );
      }
      ctx.restore();
      places.push({
        index: p.index,
        cx,
        cy,
        width: p.width / scale,
        height: p.height / scale,
        rot: pl.rot,
      });
    }
    content = sc;
  } else {
    const base = renderHandout(h, env);
    content = base.canvas;
    result = base.result;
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
    if (!snapsPixels(env)) ctx.drawImage(content, m, m, cw, ch);
    else {
      /* 1.5 倍（2026-12-07）：道具整塊對齊輸出的像素貼上（不重新取樣，字與線不會再糊一次） */
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(content, Math.round(m * scale), Math.round(m * scale));
    }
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
    if (places) {
      const m = deskMargin(cw, ch);
      places = places.map((p) => ({ ...p, cx: p.cx + m, cy: p.cy + m }));
    }
  }
  return places
    ? { canvas: content, result, layout: frame, places }
    : { canvas: content, result, layout: frame };
}

/**
 * 散開用的碎片：整張畫好再切（同 piecesOf）。給了快取而且 key 相同時直接用切好的（預覽拖曳碎片時每一步不重畫整張）。
 */
function cutForView(
  h: Handout,
  env: PaintEnv,
  cache: ViewOptions['pieces'],
): { pieces: Piece[]; canvases: AnyCanvas[]; result: PaintResult } {
  const holder = cache?.holder;
  if (holder?.pieces && holder.key === cache?.key)
    return { pieces: holder.pieces, canvases: holder.canvases, result: holder.result };
  const base = renderHandout(h, env);
  const pieces = piecesOf(h, base.canvas, env.scale);
  const canvases = pieces.map(pieceCanvas);
  if (holder && cache) {
    holder.key = cache.key;
    holder.pieces = pieces;
    holder.canvases = canvases;
    holder.result = base.result;
  }
  return { pieces, canvases, result: base.result };
}

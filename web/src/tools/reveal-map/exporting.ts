/** 匯出目前的地圖：玩家看到的 PNG、只有遮罩的 PNG（原圖的大小 × 倍率；從原圖取，不是縮小過的）。 */
import { safeFileName } from '@/core/files';
import { canvasToBlob, limitScale, makeCanvas } from '@/core/image';
import type { ExportContext, ExportOutput } from '@/ui';
import { context, cutRevealed } from './compose';
import { drawGrid, drawMark, drawPartyPiece, type Lens } from './draw';
import { isShown, surfaceNow } from './engine';
import type { Doc, MapDoc } from './model';
import { playerState } from './scene';
import { mapAssets, type ViewState } from './store';
import { S } from './strings';

/** 匯出的大小（原圖 × 倍率；超過瀏覽器畫得出來的大小時縮小） */
export function exportSize(map: MapDoc, scale: number): { width: number; height: number } {
  const w = map.image.width * scale;
  const h = map.image.height * scale;
  const k = limitScale(w, h, { maxPixels: 80_000_000, maxSide: 16_000 });
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
}

type Options = Pick<
  ViewState,
  'exportKind' | 'exportScale' | 'exportClear' | 'exportMarks' | 'exportBw'
>;

export async function exportMap(
  doc: Doc,
  map: MapDoc,
  o: Options,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const s = surfaceNow();
  if (!s || s.map !== map.id) throw new Error(S.board.loading);
  const { width, height } = exportSize(map, o.exportScale);
  onProgress(0.1);
  const canvas =
    o.exportKind === 'mask'
      ? drawMask(doc, o.exportBw, width, height)
      : await drawPlayerView(doc, map, o, width, height);
  signal.throwIfAborted();
  onProgress(0.6);
  const blob = await canvasToBlob(canvas, 'image/png').catch(() => {
    throw new Error(S.exports.failed);
  });
  signal.throwIfAborted();
  onProgress(1);
  return {
    blob,
    fileName: `${safeFileName(S.exports.file(o.exportKind, map.name))}.png`,
    width,
    height,
  };
}

/** 遮罩：黑幕＝蓋著的地方是玩家看到的顏色、揭開的地方透明；黑白＝白是揭開 */
function drawMask(doc: Doc, bw: boolean, width: number, height: number) {
  const s = surfaceNow();
  const out = makeCanvas(width, height);
  const ctx = context(out);
  if (!s) return out;
  ctx.imageSmoothingQuality = 'low';
  if (bw) {
    ctx.drawImage(s.alpha, 0, 0, width, height);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    return out;
  }
  ctx.fillStyle = doc.play.fogColor;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.drawImage(s.alpha, 0, 0, width, height);
  return out;
}

async function drawPlayerView(doc: Doc, map: MapDoc, o: Options, width: number, height: number) {
  const s = surfaceNow();
  if (!s) throw new Error(S.board.loading);
  /* 輸出比工作用的圖大時才需要原圖 */
  const big = width > s.image.width;
  const blob = big ? await mapAssets.get(map.image.id) : undefined;
  const full = blob ? await createImageBitmap(blob).catch(() => null) : null;
  try {
    const out = cutRevealed({
      image: full ?? s.image,
      alpha: s.alpha,
      width,
      height,
      box: { x: 0, y: 0, w: width, h: height },
    });
    const ctx = context(out);
    if (!o.exportClear) {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = doc.play.fogColor;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (o.exportMarks) {
      const k = width / map.image.width;
      const lens: Lens = { k, at: (p) => ({ x: p.x * k, y: p.y * k }) };
      const live = { black: false, view: 'all', gmRect: null } as const;
      const st = playerState(doc, map, live, isShown);
      /* 線寬、標記的上下限照「長邊 1600 px 的畫面」放大 */
      const unit = Math.max(1, Math.max(width, height) / 1600);
      const all = { x: 0, y: 0, width: map.image.width, height: map.image.height };
      if (st.grid) drawGrid(ctx, lens, st.grid, st.grid.color, map.image, all, unit);
      for (const m of st.marks) drawMark(ctx, lens, m, st.cell, { unit });
      if (st.party) drawPartyPiece(ctx, lens, st.party, st.cell, unit);
    }
    return out;
  } finally {
    full?.close();
  }
}

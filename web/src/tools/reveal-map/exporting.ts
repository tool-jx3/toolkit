/** 匯出目前的地圖：玩家看到的 PNG、只有遮罩的 PNG（原圖的大小 × 倍率；從原圖取，不是縮小過的）。 */
import { safeFileName } from '@/core/files';
import { canvasToBlob, deviceResolutionLimits, limitScale, makeCanvas } from '@/core/image';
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

/** 檔名裡的日期時間：20261222_091503 */
export function stamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const day = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  return `${day}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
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
    fileName: `${safeFileName(
      o.exportKind === 'view'
        ? S.exports.viewFile(stamp(new Date()))
        : S.exports.maskFile(map.name),
    )}.png`,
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
  /*
   * 一律從原圖、原圖的大小把沒揭開的像素清掉，要縮小的話清完才縮：先縮的話，邊緣的像素會混到旁邊沒揭開的顏色
   * （工作用的圖也是縮小過的，同樣的道理）。原圖太大、這台裝置畫不出來時才用工作用的圖。
   */
  const { width: fw, height: fh } = map.image;
  const fits = limitScale(fw, fh, { maxPixels: 80_000_000, ...deviceResolutionLimits() }) === 1;
  const blob = fits && fw > s.image.width ? await mapAssets.get(map.image.id) : undefined;
  const full = blob ? await createImageBitmap(blob).catch(() => null) : null;
  try {
    const image = full ?? s.image;
    const size = { width: image.width, height: image.height };
    const cut = cutRevealed({
      image,
      alpha: s.alpha,
      ...size,
      box: { x: 0, y: 0, w: size.width, h: size.height },
    });
    const out = size.width === width && size.height === height ? cut : makeCanvas(width, height);
    const ctx = context(out);
    if (out !== cut) {
      /* 畫布裡是預乘的：清掉的像素顏色與透明度都是 0，縮小時不會混進來 */
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(cut, 0, 0, width, height);
    }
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

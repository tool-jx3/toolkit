/** 存檔：整張相紙、沖洗用的 4×6、每一格分開、去背、會動的。 */
import { loadAssetBitmaps } from '@/core/assets';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { fontCss } from '@/core/fonts';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { Darkroom, type Extras, sheetSize, usedCuts } from './darkroom';
import { loadFonts } from './hooks';
import { drawMarks } from './marks';
import { assets, type BoothDoc, imageIds } from './model';
import { lease } from './session';
import { cellsOf } from './sheet';
import { S } from './strings';

const PHOTO = 1600;
/** 會動的：大約多少像素 */
const MOVING = 600_000;
export const MAX_SIDE = 4096;
export const isMoving = (f: string): boolean =>
  f === 'gif' || f === 'webp' || f === 'apng' || f === 'mp4';
export function baseSize(d: BoothDoc, format: string, cut = 0): { width: number; height: number } {
  const page = sheetSize(d);
  if (isMoving(format)) {
    /* 照面積算：直條的才不會太細 */
    const k = Math.min(
      Math.sqrt(MOVING / (page.width * page.height)),
      1400 / Math.max(page.width, page.height),
    );
    return {
      width: Math.round((page.width * k) / 2) * 2,
      height: Math.round((page.height * k) / 2) * 2,
    };
  }
  if (format === 'print') return paperOf(d);
  if (format === 'alpha' || format === 'zip') {
    const box = cellsOf(d.paper)[cut] ?? cellsOf(d.paper)[0];
    const k = PHOTO / Math.max(box?.[2] ?? 1, box?.[3] ?? 1);
    return { width: Math.round((box?.[2] ?? 1) * k), height: Math.round((box?.[3] ?? 1) * k) };
  }
  return page;
}
/** 4×6 吋（300 dpi）；直條、橫條一張放兩份 */
const LONG = 1800;
const SHORT = 1200;
const paperOf = (d: BoothDoc) => {
  const { width, height } = sheetSize(d);
  return height >= width ? { width: SHORT, height: LONG } : { width: LONG, height: SHORT };
};
export const copiesOf = (d: BoothDoc): number => {
  const { width, height } = sheetSize(d);
  return Math.max(width, height) / Math.min(width, height) > 2.4 ? 2 : 1;
};
const nameOf = (d: BoothDoc) =>
  safeFileName(d.paper.caption.replace(/\n/g, ' ').trim() || S.file, {
    fallback: S.file,
    maxLength: 40,
  });

function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}
/** 匯出前：零件、字型、自己的圖都要好 */
async function prepare(room: Darkroom, d: BoothDoc, signal?: AbortSignal): Promise<Extras> {
  const ids = [...new Set(imageIds(d).filter((x): x is string => !!x))];
  const [bitmaps] = await Promise.all([
    loadAssetBitmaps(assets, ids),
    loadFonts(d).catch(() => false),
    room.parts.ready(Darkroom.needs(d.dolls, usedCuts(d)), signal),
  ]);
  throwIfAborted(signal);
  return {
    image: (id) => bitmaps.get(id) ?? null,
    font: (px) => fontCss(d.font, px),
    sign: `export|${d.font.family}|${d.font.weight}`,
  };
}

export async function exportBooth(
  room: Darkroom,
  d: BoothDoc,
  set: ExportSettings,
  cut: number,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const x = await prepare(room, d, signal);
  const base = baseSize(d, set.format, cut);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const own = sheetSize(d);
  const name = nameOf(d);
  lease.busy = true;
  try {
    if (set.format === 'png' || set.format === 'jpeg') {
      const { canvas, ctx } = page(width, height);
      room.sheet(ctx, d, width / own.width, x, { slot: 'out' });
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.94);
      return { blob, fileName: `${name}.${set.format === 'jpeg' ? 'jpg' : 'png'}`, width, height };
    }
    if (set.format === 'print') {
      const { canvas, ctx } = page(width, height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      const n = copiesOf(d);
      const tall = own.height >= own.width;
      const [bw, bh] =
        n === 2 ? (tall ? [width / 2, height] : [width, height / 2]) : [width, height];
      const k = Math.min(bw / own.width, bh / own.height);
      const one = page(Math.round(own.width * k), Math.round(own.height * k));
      room.sheet(one.ctx, d, k, x, { slot: 'out' });
      for (let i = 0; i < n; i++)
        ctx.drawImage(
          one.canvas,
          (tall ? i * bw : 0) + (bw - one.canvas.width) / 2,
          (tall ? 0 : i * bh) + (bh - one.canvas.height) / 2,
        );
      const blob = await canvasToBlob(canvas, 'image/png');
      return {
        blob,
        fileName: `${name}_4x6.png`,
        width,
        height,
        details: [
          { label: '沖洗', value: n === 2 ? '4×6 吋一張，中間剪開就是兩份' : '4×6 吋一張' },
        ],
      };
    }
    if (set.format === 'alpha') {
      const { canvas, ctx } = page(width, height);
      const c = d.cuts[cut] ?? d.cuts[0];
      if (c) room.shoot(ctx, width, height, c, d.dolls, x, { bare: true });
      return {
        blob: await canvasToBlob(canvas, 'image/png'),
        fileName: `${name}_去背_${cut + 1}.png`,
        width,
        height,
      };
    }
    if (set.format === 'zip') {
      const { zipSync } = await import('fflate');
      const files: Record<string, Uint8Array> = {};
      const cells = cellsOf(d.paper);
      const cuts = usedCuts(d);
      for (const [i, c] of cuts.entries()) {
        const box = cells[i];
        if (!box) continue;
        const k = (PHOTO / Math.max(box[2], box[3])) * set.scale;
        const { canvas, ctx } = page(Math.round(box[2] * k), Math.round(box[3] * k));
        ctx.drawImage(
          room.print('out-one', canvas.width, canvas.height, c, d.dolls, d.paper.filter, x).canvas,
          0,
          0,
        );
        ctx.scale(k, k);
        ctx.translate(-box[0], -box[1]);
        drawMarks(
          ctx,
          d.paper,
          d.marks.filter((m) => m.on === i),
          x,
          k,
        );
        const blob = await canvasToBlob(canvas, 'image/png');
        throwIfAborted(signal);
        files[`${String(i + 1).padStart(2, '0')}.png`] = new Uint8Array(await blob.arrayBuffer());
        onProgress((i + 1) / cuts.length);
      }
      return {
        blob: new Blob([zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>], {
          type: 'application/zip',
        }),
        fileName: `${name}_${cuts.length} 張.zip`,
        details: [{ label: '照片', value: `${cuts.length} 張 PNG` }],
      };
    }
    const loop = d.seconds;
    if (set.format === 'mp4') {
      const size = { width: Math.floor(width / 2) * 2, height: Math.floor(height / 2) * 2 };
      const shape = { ...size, fps: set.fps };
      const plan = await findMoviePlan({
        ...shape,
        audio: null,
        videoCodecs: ['avc1'],
        profiles: ['high', 'main', 'baseline'],
      }).catch(() => null);
      if (!plan) throw new Error('這個瀏覽器不能存 MP4，請改用 GIF、WebP 或 APNG。');
      const frameCount = Math.max(2, Math.round(loop * set.fps));
      const { canvas, ctx } = page(size.width, size.height);
      const blob = await encodeMovie({
        ...shape,
        plan,
        frameCount,
        signal,
        audio: null,
        keyFrameInterval: set.fps,
        renderFrame: (i: number) => {
          room.sheet(ctx, d, size.width / own.width, x, {
            slot: 'out',
            t: i / set.fps,
            loop: frameCount / set.fps,
          });
          return canvas;
        },
        onProgress: (done: number, total: number) => onProgress(done / total),
      });
      return {
        blob,
        fileName: `${name}.mp4`,
        ...size,
        frames: frameCount,
        duration: frameCount / set.fps,
      };
    }
    const r = await exportAnimation(
      {
        ...base,
        duration: loop,
        loop: true,
        render: (ctx, t) => {
          room.sheet(ctx, d, ctx.canvas.width / own.width, x, { slot: 'out', t, loop });
        },
      },
      {
        format: set.format as 'gif' | 'webp' | 'apng',
        fps: set.fps,
        plays: set.plays,
        scale: set.scale,
        quantize: set.quantize,
        webpQuality: 0.88,
        background: '#ffffff',
        fileName: name,
        signal,
        onProgress,
      },
    );
    return {
      blob: r.blob,
      fileName: r.fileName,
      width: r.width,
      height: r.height,
      frames: r.frames,
      duration: r.duration,
    };
  } finally {
    room.forget('out');
    lease.busy = false;
  }
}

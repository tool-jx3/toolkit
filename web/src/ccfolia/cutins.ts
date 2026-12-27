/**
 * CCFOLIA 的切入（一組會動的圖）：壓到容量上限以下、打包成 ZIP、做成「只追加切入」的房間 ZIP。
 * 2026-12-24 從 collage-set、char-cutin 搬出來，和 verdict-cutin 共用。
 */
import { safeFileName, zipFiles } from '@/core/files';
import { type AnimationSource, exportAnimation } from '@/core/timeline';
import { createAppendRoomData, createEffect, newRoomEntityId } from './room';
import { buildRoomZip, checkRoomZip, packRoomImage } from './roomZip';
import { EXPORT_TARGETS } from './targets';

export type CutinFormat = 'webp' | 'apng' | 'gif';
export const CUTIN_MAX_BYTES = EXPORT_TARGETS['ccfolia-cutin'].maxBytes;

/**
 * 一種試法：倍率、影格率、WebP 品質（預設 0.82）、APNG 色數（預設 256）、WebP 透明度分成幾階（不給＝不動）。
 * WebP 的透明度是無損的，光暈、半透明多的畫面有一大半的容量花在這裡；分成 16 階左右看不太出來，但小很多。
 */
export interface CutinTry {
  scale: number;
  fps: number;
  quality?: number;
  colors?: number;
  alpha?: number;
}
/** 畫完把透明度收成 levels 階 */
const thinAlpha = (source: AnimationSource, levels: number): AnimationSource => {
  const to = Uint8ClampedArray.from({ length: 256 }, (_, a) =>
    Math.round((Math.round((a / 255) * levels) * 255) / levels),
  );
  return {
    ...source,
    render: async (ctx, t) => {
      await source.render(ctx, t);
      const { width, height } = ctx.canvas;
      const image = ctx.getImageData(0, 0, width, height);
      for (let i = 3; i < image.data.length; i += 4) image.data[i] = to[image.data[i]!]!;
      ctx.putImageData(image, 0, 0);
    },
  };
};
export interface CutinFile {
  title: string;
  blob: Blob;
  ext: string;
  width: number;
  height: number;
  /** 在上限以內 */
  fits: boolean;
  /** 最後用的是哪一種試法 */
  by: CutinTry;
}
/**
 * 照順序試到放得進 CCFOLIA 為止；都放不進去就給最小的那一個（`fits: false`）。
 * 上限預設是切入的 1 MB，當螢幕面板用時給 `CCFOLIA_IMAGE_MAX_BYTES`；plays 預設播一次，0 是一直重播。
 */
export async function fitCutin(
  source: AnimationSource,
  o: {
    title: string;
    format: CutinFormat;
    tries: readonly CutinTry[];
    maxBytes?: number;
    plays?: number;
    signal?: AbortSignal;
    onProgress?: (ratio: number, label: string) => void;
  },
): Promise<CutinFile> {
  const { maxBytes = CUTIN_MAX_BYTES, plays = 1 } = o;
  let best: CutinFile | null = null;
  let before: { work: number; bytes: number } | null = null;
  for (const [i, t] of o.tries.entries()) {
    /* 差太多的試法不必真的做：照像素與格數算，就算再打六折也還是太大 */
    const work = t.scale ** 2 * t.fps;
    const guess = before ? (before.bytes * work * 0.6) / before.work : 0;
    if (guess > maxBytes && i < o.tries.length - 1) continue;
    const thin = o.format === 'webp' && t.alpha ? thinAlpha(source, t.alpha) : source;
    const r = await exportAnimation(thin, {
      format: o.format,
      fps: t.fps,
      scale: t.scale,
      plays,
      ...(o.format === 'apng' ? { colors: t.colors ?? 256 } : {}),
      webpQuality: t.quality ?? 0.82,
      fileName: safeFileName(o.title),
      signal: o.signal,
      onProgress: o.onProgress,
    });
    const file = {
      title: o.title,
      blob: r.blob,
      ext: o.format === 'apng' ? 'png' : o.format,
      width: r.width,
      height: r.height,
      fits: r.blob.size <= maxBytes,
      by: t,
    };
    before = { work, bytes: r.blob.size };
    if (!best || file.blob.size < best.blob.size) best = file;
    if (file.fits) break;
  }
  if (!best) throw new Error('沒有可以試的大小。');
  return best;
}

/** 一組切入的 ZIP：檔名是「1-成功.webp」 */
export async function cutinZip(
  files: readonly CutinFile[],
  extra: readonly { name: string; data: Uint8Array }[] = [],
): Promise<Uint8Array> {
  const entries: { name: string; data: Uint8Array; level?: 0 }[] = [...extra];
  for (const [i, f] of files.entries())
    entries.push({
      name: `${i + 1}-${safeFileName(f.title)}.${f.ext}`,
      data: new Uint8Array(await f.blob.arrayBuffer()),
      level: 0,
    });
  return zipFiles(entries);
}

export interface RoomCut {
  /** 切入的名稱（觸發用） */
  name: string;
  blob: Blob;
}
/**
 * CCFOLIA 房間 ZIP：只追加切入（entities.effects，每張一筆；room 是 {}，讀入不會改到房間的其他設定）。
 * 順序值以秒為基準（之後讀入的排在後面）。寫完用 checkRoomZip 自我檢查，沒過就丟錯。
 */
export async function buildCutinRoom(
  cuts: readonly RoomCut[],
  now = Date.now(),
): Promise<Uint8Array<ArrayBuffer>> {
  const images = [];
  const effects: Record<string, ReturnType<typeof createEffect>> = {};
  const base = Math.floor(now / 1000);
  for (const [i, cut] of cuts.entries()) {
    const img = await packRoomImage(cut.blob);
    images.push(img);
    effects[newRoomEntityId()] = createEffect({
      name: cut.name,
      order: base + i,
      imageUrl: img.name,
      playTime: now,
    });
  }
  const built = buildRoomZip(createAppendRoomData({ effects }), images);
  const check = await checkRoomZip(built.bytes);
  if (!check.ok) throw new Error('房間 ZIP 的自我檢查沒有通過，沒有下載。');
  return built.bytes;
}

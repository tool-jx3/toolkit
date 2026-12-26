/** 匯出：每一張各一個檔案（壓到容量上限以下）、附同長度的無聲 MP3、CCFOLIA 房間 ZIP */
import {
  buildCutinRoom,
  CUTIN_MAX_BYTES,
  type CutinFile,
  type CutinFormat,
  type CutinTry,
  cutinZip,
  fitCutin,
} from '@/ccfolia/cutins';
import {
  type CcfoliaItem,
  createAppendRoomData,
  createItem,
  newRoomEntityId,
} from '@/ccfolia/room';
import { buildRoomZip, checkRoomZip, packRoomImage, type RoomImageFile } from '@/ccfolia/roomZip';
import { CCFOLIA_IMAGE_MAX_BYTES } from '@/ccfolia/targets';
import { createSilence } from '@/core/audio';
import { encodeMp3 } from '@/core/audio/mp3';
import { clipSource } from '@/ui/PictureMotion';
import { polishClip } from '@/ui/Polish';
import type { ZipProgress, ZipResult } from '@/ui/useZipJob';
import { type PopupClip, popupClip } from './clip';
import { type PopupDoc, pageName } from './model';
import type { Bitmaps } from './panel';
import { S } from './strings';

/** 當螢幕面板（一張圖 5 MB）或切入（1 MB） */
export type UseId = 'panel' | 'cutin';
export type PopupFormat = Exclude<CutinFormat, 'gif'>;
export const MAX_BYTES: Record<UseId, number> = {
  panel: CCFOLIA_IMAGE_MAX_BYTES,
  cutin: CUTIN_MAX_BYTES,
};
/** 先降畫質與色數，再降影格率，最後才縮小 */
export const triesFor = (format: PopupFormat): CutinTry[] =>
  format === 'webp'
    ? [
        { scale: 1, fps: 20, quality: 0.85 },
        { scale: 1, fps: 20, quality: 0.7, alpha: 24 },
        { scale: 1, fps: 15, quality: 0.6, alpha: 16 },
        { scale: 0.85, fps: 15, quality: 0.5, alpha: 16 },
        { scale: 0.75, fps: 12, quality: 0.45, alpha: 12 },
        { scale: 0.6, fps: 12, quality: 0.4, alpha: 10 },
        { scale: 0.45, fps: 10, quality: 0.4, alpha: 8 },
        { scale: 0.3, fps: 10, quality: 0.35, alpha: 8 },
      ]
    : [
        { scale: 1, fps: 20, colors: 256 },
        { scale: 1, fps: 15, colors: 128 },
        { scale: 1, fps: 12, colors: 64 },
        { scale: 0.8, fps: 12, colors: 64 },
        { scale: 0.6, fps: 12, colors: 48 },
        { scale: 0.45, fps: 10, colors: 32 },
        { scale: 0.3, fps: 10, colors: 32 },
      ];
type Out = CutinFile & { clip: PopupClip };
export async function buildFiles(
  d: PopupDoc,
  bitmaps: Bitmaps,
  use: UseId,
  format: PopupFormat,
  p: ZipProgress,
): Promise<Out[]> {
  const n = d.pages.length;
  const out: Out[] = [];
  const part = d.pages.map(() => 0);
  let next = 0;
  const tell = () =>
    p.onProgress(
      part.reduce((a, b) => a + b, 0) / n,
      `做好 ${part.filter((v) => v === 1).length}／${n} 張`,
    );
  const line = async () => {
    while (next < n) {
      const i = next++;
      const page = d.pages[i]!;
      const clip = popupClip(d, page, bitmaps);
      const file = await fitCutin(clipSource(polishClip(clip, d.polish)), {
        title: pageName(page, i),
        format,
        tries: triesFor(format),
        maxBytes: MAX_BYTES[use],
        plays: d.repeat ? 0 : 1,
        signal: p.signal,
        onProgress: (r) => {
          part[i] = Math.min(0.99, r);
          tell();
        },
      });
      out[i] = { ...file, clip };
      part[i] = 1;
      tell();
    }
  };
  /* 壓縮在 worker 裡做，同時做兩張；有一張失敗就不要再開始下一張 */
  try {
    await Promise.all(Array.from({ length: Math.min(2, n) }, line));
  } finally {
    next = n;
  }
  return out;
}
/** 自動結束用的無聲 MP3：每一種長度各一個 */
export async function silentFiles(
  clips: readonly { duration: number }[],
  signal?: AbortSignal,
): Promise<{ name: string; data: Uint8Array }[]> {
  const seconds = [...new Set(clips.map((c) => Math.round(c.duration * 100) / 100))];
  const out = [];
  for (const s of seconds)
    out.push({
      name: `無聲-${s} 秒.mp3`,
      data: await encodeMp3(
        createSilence(s, { sampleRate: 44100, channels: 1 }),
        { kbps: 64 },
        { signal },
      ),
    });
  return out;
}
const nameOf = (d: PopupDoc) =>
  d.pages.length === 1 ? pageName(d.pages[0]!, 0) : `${S.name}-${d.pages.length} 張`;
const tooBig = (files: readonly CutinFile[], use: UseId) => {
  const big = files.filter((f) => !f.fits).map((f) => f.title);
  return big.length
    ? `${big.join('、')}超過 ${MAX_BYTES[use] / 1_000_000} MB，CCFOLIA 可能放不進去。`
    : undefined;
};
export type Job = (
  d: PopupDoc,
  bitmaps: Bitmaps,
  use: UseId,
  format: PopupFormat,
  p: ZipProgress,
) => Promise<ZipResult>;
export const allZip: Job = async (d, bitmaps, use, format, p) => {
  const files = await buildFiles(d, bitmaps, use, format, p);
  const extra =
    use === 'cutin' || d.repeat
      ? await silentFiles(
          files.map((f) => f.clip),
          p.signal,
        )
      : [];
  return { bytes: await cutinZip(files, extra), name: nameOf(d), note: tooBig(files, use) };
};

/** 盤面一格 24 px */
const CELL = 24;
/** 面板要是整數格：在接近原本的大小裡找長寬比最準的 */
export function cellsOf(width: number, height: number): [number, number] {
  let best: [number, number] = [1, 1];
  let miss = Number.POSITIVE_INFINITY;
  const near = Math.round(width / CELL);
  for (let w = Math.max(1, near - 2); w <= near + 2; w++) {
    const h = Math.max(1, Math.round((w * height) / width));
    const off = Math.abs(w / h / (width / height) - 1) + Math.abs(w - near) * 0.002;
    if (off < miss) {
      miss = off;
      best = [w, h];
    }
  }
  return best;
}
/** 一排一排放在盤面中間（盤面中心是 0，x、y 是左上角的格數） */
export function placeCells(
  sizes: readonly (readonly [number, number])[],
  wide = 72,
): [number, number][] {
  const rows: { at: number[]; w: number; h: number }[] = [];
  sizes.forEach(([w, h], i) => {
    const row = rows.at(-1);
    if (row && row.w + 1 + w <= wide) {
      row.at.push(i);
      row.w += 1 + w;
      row.h = Math.max(row.h, h);
    } else rows.push({ at: [i], w, h });
  });
  const out: [number, number][] = [];
  let y = -Math.round((rows.reduce((a, r) => a + r.h, 0) + rows.length - 1) / 2);
  for (const r of rows) {
    let x = -Math.round(r.w / 2);
    for (const i of r.at) {
      out[i] = [x, y];
      x += sizes[i]![0] + 1;
    }
    y += r.h + 1;
  }
  return out;
}
export const roomZip: Job = async (d, bitmaps, use, format, p) => {
  const files = await buildFiles(d, bitmaps, use, format, p);
  const name = `${nameOf(d)}-CCFOLIA房間`;
  const note = tooBig(files, use);
  if (use === 'cutin')
    return {
      bytes: await buildCutinRoom(files.map((f) => ({ name: `@${f.title}`, blob: f.blob }))),
      name,
      note,
    };
  const images: RoomImageFile[] = [];
  const items: Record<string, CcfoliaItem> = {};
  /* 大小照原本的寬度，縮小存的也放成一樣大 */
  const sizes = files.map((f) => cellsOf(f.clip.width, f.clip.height));
  const spots = placeCells(sizes);
  const order = Math.floor(Date.now() / 1000);
  for (const [i, f] of files.entries()) {
    const img = await packRoomImage(f.blob);
    if (!images.some((x) => x.name === img.name)) images.push(img);
    const [x, y] = spots[i]!;
    const [width, height] = sizes[i]!;
    items[newRoomEntityId()] = createItem({
      x,
      y,
      z: 20 + i,
      width,
      height,
      locked: false,
      memo: f.title,
      imageUrl: img.name,
      order: order + i,
    });
  }
  const built = buildRoomZip(createAppendRoomData({ items }), images);
  const check = await checkRoomZip(built.bytes);
  if (!check.ok) throw new Error('房間 ZIP 的自我檢查沒有通過，沒有下載。');
  return { bytes: built.bytes, name, note };
};

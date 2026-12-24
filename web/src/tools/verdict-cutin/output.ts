/** 整套匯出：每種判定一張（壓到 CCFOLIA 的上限以下）、只追加切入的房間 ZIP */
import {
  buildCutinRoom,
  type CutinFile,
  type CutinFormat,
  type CutinTry,
  cutinZip,
  fitCutin,
} from '@/ccfolia/cutins';
import { clipSource } from '@/ui/PictureMotion';
import { polishClip } from '@/ui/Polish';
import type { ZipProgress, ZipResult } from '@/ui/useZipJob';
import type { Bitmaps } from './draw/base';
import { cutinClip } from './draw/clip';
import { type CutinDoc, cueOf, SIZES } from './model';
import { S } from './strings';

/**
 * 先降色數與畫質，再降影格率，最後才縮小。
 * APNG 只存和前一格不同的地方，同樣 1 MB 放得下的格數比 WebP 多，動起來比較順，所以介面上排第一個。
 */
export const triesFor = (d: CutinDoc, format: CutinFormat): CutinTry[] => {
  const k = d.canvas === 'large' ? 480 / 720 : 1;
  if (format === 'webp')
    return [
      { scale: 1, fps: 20, quality: 0.8, alpha: 24 },
      { scale: k, fps: 15, quality: 0.6, alpha: 16 },
      { scale: k, fps: 12, quality: 0.45, alpha: 12 },
      { scale: k * 0.85, fps: 12, quality: 0.45, alpha: 12 },
      { scale: k * 0.75, fps: 12, quality: 0.4, alpha: 10 },
      { scale: k * 0.6, fps: 10, quality: 0.4, alpha: 10 },
      { scale: k * 0.45, fps: 10, quality: 0.4, alpha: 8 },
    ];
  return [
    { scale: 1, fps: 20, colors: 256 },
    { scale: 1, fps: 20, colors: 128 },
    { scale: 1, fps: 15, colors: 128 },
    { scale: 1, fps: 15, colors: 64 },
    { scale: 1, fps: 12, colors: 64 },
    ...(k < 1 ? [{ scale: k, fps: 15, colors: 64 }] : []),
    { scale: k * 0.85, fps: 12, colors: 48 },
    { scale: k * 0.7, fps: 12, colors: 48 },
    { scale: k * 0.55, fps: 10, colors: 32 },
  ];
};
export async function buildSet(
  d: CutinDoc,
  bitmaps: Bitmaps,
  format: CutinFormat,
  p: ZipProgress,
): Promise<CutinFile[]> {
  const out: CutinFile[] = [];
  const all = triesFor(d, format);
  /** 做其中幾種；tries 是這一輪可以用的試法 */
  const round = async (jobs: readonly number[], tries: readonly CutinTry[], say: string) => {
    const part = jobs.map(() => 0);
    let next = 0;
    let done = 0;
    const tell = () =>
      p.onProgress(
        part.reduce((a, b) => a + b, 0) / jobs.length,
        `${say} ${done}／${jobs.length} 種`,
      );
    const line = async () => {
      while (next < jobs.length) {
        const at = next++;
        const i = jobs[at]!;
        const v = d.verdicts[i]!;
        out[i] = await fitCutin(clipSource(polishClip(cutinClip(d, v, bitmaps), d.polish)), {
          title: v.title.trim() || `判定 ${i + 1}`,
          format,
          tries,
          signal: p.signal,
          onProgress: (r) => {
            part[at] = Math.min(0.99, r);
            tell();
          },
        });
        part[at] = 1;
        done++;
        tell();
      }
    };
    /* 壓縮在 worker 裡做，同時做三種快很多；圖層都在同一次畫完就用掉，不會互相蓋到 */
    try {
      await Promise.all(Array.from({ length: Math.min(3, jobs.length) }, line));
    } finally {
      /* 有一種失敗就不要再開始下一種 */
      next = jobs.length;
    }
  };
  await round([...d.verdicts.keys()], all, '做好');
  /* 有的縮小了、有的沒有，切入會忽大忽小：大的照最小的那一種再做一次 */
  const least = Math.min(...out.map((f) => f.width));
  const wide = SIZES[d.canvas][0];
  const big = [...out.keys()].filter((i) => out[i]!.width > least);
  if (big.length)
    await round(
      big,
      all.filter((t) => Math.round(wide * t.scale) <= least),
      '改成一樣大',
    );
  return out;
}
const titleOf = (d: CutinDoc) => d.title.replace(/\s+/g, '') || S.name;
const tooBig = (files: readonly CutinFile[]) => {
  const big = files.filter((f) => !f.fits).map((f) => f.title);
  return big.length ? `${big.join('、')}超過 1 MB，CCFOLIA 可能放不進去。` : undefined;
};
export async function setZip(
  d: CutinDoc,
  bitmaps: Bitmaps,
  format: CutinFormat,
  p: ZipProgress,
): Promise<ZipResult> {
  const files = await buildSet(d, bitmaps, format, p);
  return { bytes: await cutinZip(files), name: `${titleOf(d)}-判定`, note: tooBig(files) };
}
export async function roomZip(
  d: CutinDoc,
  bitmaps: Bitmaps,
  format: CutinFormat,
  p: ZipProgress,
): Promise<ZipResult> {
  const files = await buildSet(d, bitmaps, format, p);
  return {
    bytes: await buildCutinRoom(
      files.map((f, i) => ({ name: cueOf(d.verdicts[i]!, d.trigger), blob: f.blob })),
    ),
    name: `${titleOf(d)}-CCFOLIA房間`,
    note: tooBig(files),
  };
}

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
import { type CutinDoc, cueOf } from './model';
import { S } from './strings';

/** 先降畫質，再降影格率，最後才縮小 */
export const triesFor = (d: CutinDoc): CutinTry[] => {
  const k = d.canvas === 'large' ? 480 / 720 : 1;
  return [
    ...(k < 1 ? [{ scale: 1, fps: 20, quality: 0.8, colors: 128 }] : []),
    { scale: k, fps: 20, quality: 0.8, colors: 256 },
    { scale: k, fps: 15, quality: 0.7, colors: 128 },
    { scale: k * 0.8, fps: 15, quality: 0.65, colors: 96 },
    { scale: k * 0.7, fps: 12, quality: 0.55, colors: 64 },
    { scale: k * 0.55, fps: 10, quality: 0.5, colors: 48 },
  ];
};
export async function buildSet(
  d: CutinDoc,
  bitmaps: Bitmaps,
  format: CutinFormat,
  p: ZipProgress,
): Promise<CutinFile[]> {
  const out: CutinFile[] = [];
  const n = d.verdicts.length;
  for (const [i, v] of d.verdicts.entries()) {
    const title = v.title.trim() || `判定 ${i + 1}`;
    out.push(
      await fitCutin(clipSource(polishClip(cutinClip(d, v, bitmaps), d.polish)), {
        title,
        format,
        tries: triesFor(d),
        signal: p.signal,
        onProgress: (r) => p.onProgress((i + Math.min(1, r)) / n, `第 ${i + 1}／${n} 種：${title}`),
      }),
    );
  }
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

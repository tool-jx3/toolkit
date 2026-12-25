/** 匯出：實際大小的紙型（分頁 PDF、一整張 PDF、SVG）、紙型總圖、立體預覽的圖。 */
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { pictureBlob } from '@/core/vector';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { boardOf, boardPicture, guidePages } from './drawing';
import { draftOfDoc, looseSize, type SewDoc } from './model';
import { PAPER_SIZE, patternPdf, patternSvg, tilesOf } from './printing';
import { getStage, lease } from './session';
import { cm, sheetsOf } from './sheet';
import { S, TITLE, WHO_NAMES } from './strings';

export const nameOf = (d: SewDoc): string =>
  safeFileName(d.name.trim() || TITLE, { fallback: TITLE, maxLength: 40 });
export const aboutOf = (d: SewDoc): string => {
  const v = draftOfDoc(d);
  const own = Object.keys(d.own).length ? '（改過尺寸）' : '';
  return `${WHO_NAMES[d.who]} ${looseSize(d)}${own}・胸圍 ${cm(v.m.bust)}、腰圍 ${cm(v.m.waist)}、臀圍 ${cm(v.m.hip)} 公分・縫份 ${cm(d.allow.seam)} 公分`;
};
/** 分頁 PDF 會有幾張紙型頁 */
export const tileCount = (d: SewDoc): number =>
  tilesOf(sheetsOf(draftOfDoc(d), d.allow), d.paper).pages.length;

export async function exportPattern(
  d: SewDoc,
  format: string,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const v = draftOfDoc(d);
  const sheets = sheetsOf(v, d.allow);
  const title = d.name.trim() || TITLE;
  const file = nameOf(d);
  if (format === 'svg')
    return {
      blob: new Blob([patternSvg(sheets, title)], { type: 'image/svg+xml' }),
      fileName: `${file}_紙型.svg`,
    };
  await document.fonts?.load("700 20px 'Noto Sans TC'", '紙型').catch(() => undefined);
  const paper = format === 'tiles' ? d.paper : null;
  const blob = await patternPdf({
    title,
    about: aboutOf(d),
    sheets,
    paper,
    guide: paper && d.guide ? guidePages(v, d.allow, title, PAPER_SIZE[paper]) : undefined,
    check: () => throwIfAborted(signal),
    progress: onProgress,
  });
  return {
    blob,
    fileName: `${file}_${paper ?? '整張'}.pdf`,
    details: paper
      ? [{ label: '紙型頁', value: `${tilesOf(sheets, paper).pages.length} 張 ${paper}` }]
      : undefined,
  };
}
export const BOARD_LONG = 1800;
export async function exportPicture(
  d: SewDoc,
  set: ExportSettings,
  { signal }: ExportContext,
): Promise<ExportOutput> {
  const file = nameOf(d);
  if (set.format === 'board') {
    const v = draftOfDoc(d);
    const pic = boardPicture(boardOf(sheetsOf(v, d.allow), v.s), BOARD_LONG, {
      background: '#ffffff',
    });
    const r = await pictureBlob(pic, 'png', set.scale);
    return {
      blob: r.blob,
      fileName: `${file}_紙型總圖.png`,
      width: Math.round(pic.width * set.scale),
      height: Math.round(pic.height * set.scale),
    };
  }
  const stage = getStage();
  if (!stage) throw new Error(S.noWebgl);
  const { width, height } = viewSize(set.scale);
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  lease.busy = true;
  try {
    const { yaw, pitch, zoom } = stage.getView();
    stage.shoot(ctx, 0, 0, width, height, { yaw, pitch, zoom });
    stage.shoot(ctx, width, 0, width, height, { yaw: yaw + 180, pitch, zoom });
  } finally {
    lease.busy = false;
  }
  throwIfAborted(signal);
  return {
    blob: await canvasToBlob(canvas, 'image/png'),
    fileName: `${file}_正面背面.png`,
    width: width * 2,
    height,
  };
}
export const viewSize = (scale: number) => ({
  width: Math.round(900 * scale),
  height: Math.round(1200 * scale),
});

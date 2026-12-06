/**
 * 專案檔（共用專案檔格式：沒有附件時 JSON；有卡片的圖或 PDF 時 ZIP：project.json＋files/<id>.<副檔名>，規格 3.9）。
 * 讀入時先整理內容（normalizeDoc），圖片與 PDF 要在 ZIP 裡（或這個瀏覽器已經有）才換掉目前的內容。
 */
import { importAssetFiles } from '@/core/assets';
import { docImageIds, normalizeDoc, type PrintDoc } from './model';
import { assets, pdfAssets } from './store';
import { S } from './strings';

export class ProjectDataError extends Error {}

/** 專案檔附上的檔案：卡片的圖＋PDF */
export async function projectFiles(d: PrintDoc): Promise<{ name: string; data: Uint8Array }[]> {
  const out = await assets.exportFiles(new Set(docImageIds(d)));
  const src = d.booklet.source;
  if (src) {
    const blob = await pdfAssets.get(src.id);
    if (blob) out.push({ name: `${src.id}.pdf`, data: new Uint8Array(await blob.arrayBuffer()) });
  }
  return out;
}

export const hasAttachments = (d: PrintDoc): boolean =>
  docImageIds(d).length > 0 || !!d.booklet.source;

export interface ImportedProject {
  doc: PrintDoc;
  /** 有圖或 PDF 存不進瀏覽器 */
  notSaved: boolean;
}

export async function importProject(
  data: unknown,
  files: Map<string, Uint8Array>,
): Promise<ImportedProject> {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new ProjectDataError(S.projectBad);
  const next = normalizeDoc(data);
  const pdfs: [string, Uint8Array][] = [];
  const images: [string, Uint8Array][] = [];
  for (const [name, bytes] of files) (/\.pdf$/i.test(name) ? pdfs : images).push([name, bytes]);
  const img = await importAssetFiles(assets, images);
  let notSaved = img.notPersisted > 0;
  for (const [name, bytes] of pdfs) {
    const id = (name.split('/').pop() ?? name).replace(/\.pdf$/i, '');
    const r = await pdfAssets.put(
      id,
      new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }),
    );
    if (!r.persisted) notSaved = true;
  }
  for (const id of new Set(docImageIds(next))) {
    if (!(await assets.get(id))) throw new ProjectDataError(S.projectMissingImage);
  }
  if (next.booklet.source && !(await pdfAssets.get(next.booklet.source.id)))
    throw new ProjectDataError(S.projectMissingImage);
  return { doc: next, notSaved };
}

/**
 * 專案檔（共用專案檔格式：有圖時是 ZIP＝project.json＋files/<資產 id>.<副檔名>；規格 3.6）。
 * - 附上的圖：自己上傳的（立繪、技能圖、圖示：`asset:`）；「我的圖示」（`mine:`）只在使用者打開選項時附上；
 *   素材包的圖（`pack:`）一律不附上——專案檔裡只留參照，對方自己載入素材包才會顯示。
 * - 讀入時先整理內容（normalizeDoc），自己上傳的圖要在 ZIP 裡（或這個瀏覽器已經有）而且能解碼，才換掉目前的內容。
 */
import { type AssetStore, importAssetFiles } from '@/core/assets';
import { docRefs, normalizeDoc, refIds, type SkillCardDoc } from './model';
import { S } from './strings';

export class ProjectDataError extends Error {}

/** 存進專案檔的圖（id） */
export function projectImageIds(d: SkillCardDoc, withMine: boolean): string[] {
  const refs = docRefs(d);
  return [...new Set([...refIds(refs, 'asset'), ...(withMine ? refIds(refs, 'mine') : [])])];
}

/** 資料裡有沒有素材包的參照 */
export const hasPackRefs = (d: SkillCardDoc): boolean =>
  docRefs(d).some((r) => r.startsWith('pack:'));

/** 讀進來的 JSON 整理成資料（不是物件時丟錯） */
export function readProjectData(data: unknown): SkillCardDoc {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new ProjectDataError(S.project.bad);
  const o = data as Record<string, unknown>;
  if (!Array.isArray(o.cards)) throw new ProjectDataError(S.project.bad);
  return normalizeDoc(data);
}

export interface ImportedProject {
  doc: SkillCardDoc;
  /** 有圖存不進瀏覽器 */
  notSaved: boolean;
  /** 用到素材包的圖 */
  packRefs: boolean;
  /** 用到「我的圖示」但讀不到 */
  missingMine: boolean;
}

export async function importProject(
  data: unknown,
  files: Map<string, Uint8Array>,
  assets: AssetStore,
): Promise<ImportedProject> {
  const doc = readProjectData(data);
  const imported = await importAssetFiles(assets, files.entries());
  const refs = docRefs(doc);
  for (const id of refIds(refs, 'asset')) {
    const bmp = await assets.bitmap(id).catch(() => undefined);
    if (!bmp) throw new ProjectDataError(S.project.missing);
  }
  let missingMine = false;
  for (const id of refIds(refs, 'mine')) {
    const bmp = await assets.bitmap(id).catch(() => undefined);
    if (!bmp) missingMine = true;
  }
  return { doc, notSaved: imported.notPersisted > 0, packRefs: hasPackRefs(doc), missingMine };
}

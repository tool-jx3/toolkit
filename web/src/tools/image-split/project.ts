/**
 * 專案檔（共用專案檔格式的 ZIP：project.json＋files/<圖片的資產 id>.<副檔名>，規格 3.9）。
 * 讀入時先整理內容（normalizeState），圖片要在 ZIP 裡（或這個瀏覽器已經有）而且讀得了，才換掉目前的內容。
 */
import { importAssetFiles } from '@/core/assets';
import { INPUT_MAX_BYTES, normalizeState, type SplitState } from './model';
import { readSourceOffThread } from './pool';
import { assets, useSource } from './store';
import { S } from './strings';

export class ProjectDataError extends Error {}

/** 存進專案檔的圖片 */
export const projectAssetIds = (d: SplitState): string[] => (d.image ? [d.image.id] : []);

export interface ImportedProject {
  state: SplitState;
  /** 圖片存不進瀏覽器（這次可以用，重新整理之後就沒了） */
  notSaved: boolean;
}

export async function importProject(
  data: unknown,
  files: Map<string, Uint8Array>,
): Promise<ImportedProject> {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new ProjectDataError(S.projectBad);
  const next = normalizeState(data);
  const imported = await importAssetFiles(assets, files.entries());
  if (next.image) {
    const blob = await assets.get(next.image.id).catch(() => undefined);
    const src = blob ? await readSourceOffThread(blob, INPUT_MAX_BYTES).catch(() => null) : null;
    if (!src) throw new ProjectDataError(S.projectMissingImage);
    useSource.setState({ id: next.image.id, status: 'ready', source: src });
  }
  return { state: next, notSaved: imported.notPersisted > 0 };
}

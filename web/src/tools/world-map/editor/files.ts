/**
 * 專案檔：存（Ctrl＋S 與「專案」選單相同的格式）、開（本站的專案檔；原作的作業檔 `.world.json`）。
 * 開啟後是一步復原（可以回到原本的地圖）。
 */
import { importAssetFiles } from '@/core/assets';
import { downloadBytes, downloadText } from '@/core/files';
import {
  isZipBytes,
  ProjectFileError,
  parseProjectBytes,
  serializeProject,
  serializeProjectZip,
} from '@/core/storage';
import { safeTitle } from '../draw/export';
import { assets } from '../draw/images';
import { fromOriginal, isOriginalFile, normalizeDoc, OriginalFileError } from '../model/normalize';
import type { WorldDoc } from '../model/types';
import { S } from '../strings';
import { notify } from './actions';
import { editor } from './controller';
import { DATA_VERSION, docNow, setEditor, TOOL_ID, useDoc, usePrefs } from './store';

export const PROJECT_ACCEPT = '.json,.zip,application/json,application/zip';

/** 有自己的圖時是 ZIP（圖一起放進去），沒有時和以前一樣是 JSON */
export const projectFileName = (): string =>
  `${safeTitle(docNow().title)}.world-map.${docNow().images.length ? 'zip' : 'json'}`;

/** 專案檔夾帶的圖 */
export const projectImages = () => assets.exportFiles(docNow().images.map((v) => v.id));

export async function saveProjectFile(): Promise<void> {
  editor.cancelDraft();
  const doc = docNow();
  const name = projectFileName();
  if (doc.images.length)
    downloadBytes(
      serializeProjectZip(TOOL_ID, DATA_VERSION, doc, await projectImages()),
      name,
      'application/zip',
    );
  else downloadText(serializeProject(TOOL_ID, DATA_VERSION, doc), name, 'application/json');
  notify(S.msg.saved(name), 'success');
}

function load(doc: WorldDoc): void {
  editor.cancelDraft();
  useDoc.getState().update(() => doc);
  setEditor({ sel: null, audience: 'gm', tool: 'select' });
  editor.fitView();
}

/** 本站的專案檔（ProjectMenu 讀好 JSON 之後） */
export async function openProject(
  data: unknown,
  files: ReadonlyMap<string, Uint8Array> = new Map(),
): Promise<boolean> {
  const doc = normalizeDoc(data);
  if (!doc) return false;
  await importAssetFiles(assets, files.entries());
  for (const v of doc.images)
    if (!(await assets.get(v.id))) throw new ProjectFileError(S.own.missing);
  load(doc);
  return true;
}

/** 不是本站的專案檔時：原作的作業檔 */
export function openForeign(bytes: Uint8Array): boolean {
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return false;
  }
  if (!isOriginalFile(raw)) return false;
  try {
    const r = fromOriginal(raw);
    load(r.doc);
    if (r.exportWidth || r.exportAudience)
      usePrefs.getState().update((p) => {
        if (r.exportWidth && [1536, 2400, 3200, 4096].includes(r.exportWidth))
          p.exportWidth = r.exportWidth;
        if (r.exportAudience) p.exportAudience = r.exportAudience;
      });
    notify(S.project.importOriginal, 'success');
  } catch (e) {
    notify(S.project.openFailed, 'danger', {
      description: e instanceof OriginalFileError ? e.message : undefined,
    });
  }
  return true;
}

/** 拖到視窗裡的檔案：本站的專案檔或原作的作業檔 */
export async function openDroppedFile(file: File): Promise<void> {
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    notify(S.project.openFailed, 'danger');
    return;
  }
  if (!isZipBytes(bytes) && openForeign(bytes)) return;
  try {
    /* 較新版本的網站存的專案檔不開（共用的說明，同「專案」選單） */
    const p = parseProjectBytes(bytes, TOOL_ID, { maxVersion: DATA_VERSION });
    if (!(await openProject(p.data, p.files))) throw new ProjectFileError(S.project.badData);
    notify(S.project.opened, 'success');
  } catch (e) {
    notify(S.project.openFailed, 'danger', {
      description: e instanceof ProjectFileError ? e.message : undefined,
    });
  }
}

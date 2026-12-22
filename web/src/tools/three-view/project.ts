/** 專案檔（共用的 ProjectMenu）：`project.json` 的 data 是整份作業，放進來的圖片在 ZIP 的 files/。 */
import { importAssetFiles } from '@/core/assets';
import { downloadBytes, downloadText } from '@/core/files';
import {
  imageSavesToWait,
  PENDING_STALLED_NOTICE,
  ProjectFileError,
  resetToolStore,
  serializeProject,
  serializeProjectZip,
} from '@/core/storage';
import { DATA_VERSION, type Doc, docImages, normalizeDoc, TOOL_ID } from './model';
import { images } from './raster';
import { notify } from './session';
import { docNow, imagesInUse, openDoc, startScreen, useDoc, useSession } from './store';
import { S } from './strings';
import { FACE_IDS } from './views';

const two = (n: number) => String(n).padStart(2, '0');

export const projectName = (now: Date): string =>
  `${S.project.name}_${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}`;

export const projectImages = () => images.exportFiles(docImages(docNow()));

/** 開啟專案檔；回傳要提醒的事 */
export async function openProject(
  data: unknown,
  files: Map<string, Uint8Array>,
): Promise<string[]> {
  if (!data || typeof data !== 'object' || !('faces' in data))
    throw new ProjectFileError(S.project.invalid);
  const next: Doc = normalizeDoc(data);
  const got = await importAssetFiles(images, files);
  let gone = 0;
  for (const f of FACE_IDS) {
    const { image } = next.faces[f];
    if (!image || (await images.get(image))) continue;
    next.faces[f].image = '';
    next.faces[f].imageName = '';
    gone++;
  }
  openDoc(next);
  startScreen.start();
  const warn: string[] = [];
  if (gone) warn.push(S.project.missing(gone));
  if (got.notPersisted > 0) warn.push(S.project.notSaved);
  return warn;
}

/** Ctrl／⌘＋S：先等還在存的圖，再存成專案檔（有圖片時是 ZIP） */
export async function saveNow(): Promise<void> {
  try {
    const wait = imageSavesToWait();
    if (wait && !(await wait)) notify({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
    const d = docNow();
    const now = new Date();
    const files = await projectImages();
    const name = `${projectName(now)}.${files.length ? 'zip' : 'json'}`;
    if (files.length)
      downloadBytes(
        serializeProjectZip(TOOL_ID, DATA_VERSION, d, files, now),
        name,
        'application/zip',
      );
    else downloadText(serializeProject(TOOL_ID, DATA_VERSION, d, now), name, 'application/json');
    notify({ title: S.project.saved, description: name, tone: 'success' });
  } catch (e) {
    notify({
      title: S.project.failed,
      description: e instanceof Error ? e.message : String(e),
      tone: 'danger',
    });
  }
}

/** 全部重來：回到一開始的內容，開頭的畫面可以回到上次的作業 */
export function startOver(): void {
  useSession.setState({ playing: false, solid: null, solidKey: '' });
  startScreen.newWork(() => resetToolStore(useDoc, { clearHistory: false }));
}

/** 開頁時清掉以前留下、沒有人用的圖片 */
export async function tidyImages(): Promise<void> {
  await images.gcStale(imagesInUse()).catch(() => undefined);
}

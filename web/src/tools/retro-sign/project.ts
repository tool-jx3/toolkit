/** 專案檔（共用的 ProjectMenu）：整份作業是一個 JSON。 */
import { downloadText } from '@/core/files';
import { ProjectFileError, resetToolStore, serializeProject } from '@/core/storage';
import { DATA_VERSION, normalizeDoc, TOOL_ID } from './model';
import { notify } from './session';
import { docNow, openDoc, startScreen, useDoc, useSession } from './store';
import { S } from './strings';

const two = (n: number) => String(n).padStart(2, '0');

export const projectName = (now: Date): string =>
  `${S.project.name}_${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}`;

export function openProject(data: unknown): void {
  if (!data || typeof data !== 'object' || !('looks' in data))
    throw new ProjectFileError(S.project.invalid);
  openDoc(normalizeDoc(data));
  startScreen.start();
}

/** Ctrl／⌘＋S */
export function saveNow(): void {
  try {
    const now = new Date();
    const name = `${projectName(now)}.json`;
    downloadText(serializeProject(TOOL_ID, DATA_VERSION, docNow(), now), name, 'application/json');
    notify({ title: S.project.saved, description: name, tone: 'success' });
  } catch (e) {
    notify({
      title: S.project.failed,
      description: e instanceof Error ? e.message : String(e),
      tone: 'danger',
    });
  }
}

/** 全部重來：回到選範本的畫面，可以從那裡回到上次的作業 */
export function startOver(): void {
  useSession.setState({ playing: false, ready: false, size: null });
  startScreen.newWork(() => resetToolStore(useDoc, { clearHistory: false }));
}

/** 使用者自己載入的人體模型檔：檢查、只留用得到的部分、存在這個瀏覽器裡。不進專案檔、備份與分享的連結。 */
import { create } from 'zustand';
import { hasIndexedDb, idbDel, idbGet, idbKeys, idbSet, toolDb } from '@/core/storage/idb';
import { TOOL_ID } from '../model';
import { setLook } from './skin';
import { ModelFileError, Tables, trimBody } from './table';

/** none＝沒有、saved＝存著還沒打開、busy＝處理中、ready＝可以用、failed＝打不開 */
export type ModelState = 'none' | 'saved' | 'busy' | 'ready' | 'failed';
interface Model {
  state: ModelState;
  note: string;
}
/** 只管這一次開頁：檔案有沒有打開不可以跟著畫面的設定存起來 */
export const useModel = create<Model>(() => ({ state: 'none', note: '' }));
export const modelNow = (): Model => useModel.getState();
const KEY = 'anime-body';
let bytes: Uint8Array | null = null;
/** 已經打開的模型檔（給做衣服的背景程式） */
export const modelBytes = (): Uint8Array | null => bytes;

const put = (state: ModelState, note = '') => useModel.setState({ state, note });
/** 先畫一次「處理中」再開始算 */
const breathe = () => new Promise((r) => setTimeout(r, 30));

/** 開頁時看看以前有沒有存 */
export async function findSaved(): Promise<void> {
  if (!hasIndexedDb() || modelNow().state !== 'none') return;
  const keys = await idbKeys(toolDb(TOOL_ID)).catch((): IDBValidKey[] => []);
  if (keys.includes(KEY) && modelNow().state === 'none') put('saved');
}
export async function openSaved(): Promise<void> {
  if (modelNow().state !== 'saved') return;
  put('busy');
  try {
    const data = await idbGet<Uint8Array>(KEY, toolDb(TOOL_ID));
    if (!data) return put('none');
    await setLook(data);
    bytes = data;
    put('ready');
  } catch {
    put('failed', '存在瀏覽器裡的模型檔打不開，請再載入一次。');
  }
}
/** 使用者選了檔案；可以用就回傳 true */
export async function takeFile(file: Blob): Promise<boolean> {
  put('busy');
  await breathe();
  try {
    const all = new Uint8Array(await file.arrayBuffer());
    const small = trimBody(new Tables(all));
    await setLook(small);
    bytes = small;
    /* 存不下（空間不夠、無痕模式）還是可以用，只是下次要再載入 */
    const kept =
      hasIndexedDb() &&
      (await idbSet(KEY, small, toolDb(TOOL_ID)).then(
        () => true,
        () => false,
      ));
    put('ready', kept ? '' : '這個瀏覽器存不下模型檔，下次開頁要再載入一次。');
    return true;
  } catch (e) {
    bytes = null;
    put('failed', e instanceof ModelFileError ? e.message : '這個檔案打不開。');
    return false;
  }
}
/** 背景讀不了 */
export const modelFailed = (): void => put('failed', '模型檔讀不了，請重新整理頁面再試一次。');
export async function dropFile(): Promise<void> {
  bytes = null;
  put('none');
  await setLook(null);
  if (hasIndexedDb()) await idbDel(KEY, toolDb(TOOL_ID)).catch(() => undefined);
}

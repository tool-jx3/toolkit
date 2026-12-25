/**
 * 「我的聲音」「剛才的日誌」「我的動作」「我的 3D 模型」的內容（2026-12-25；入口在 `./shelf`，這裡用到才載入）。
 *
 * 做法同 `./pics`：清單和檔案分兩個資料庫，鍵是內容的 SHA-256，同一個檔只留一份；每一種各自算個數與大小，舊的先丟。
 */
import { sha256Hex } from '@/core/files/hash';
import { hasIndexedDb, idbEntries, idbGet, idbStore, idbWriteNow } from '@/core/storage/idb';
import { roomFor, toolOfPath } from './pics';
import {
  FILE_KINDS,
  type FileKind,
  filesState,
  type PicInput,
  SHARED_ID,
  setFilesState,
} from './shelf';

const MB = 1024 * 1024;
/** 每一種自動留幾個、合計多大 */
export const FILES_KEEP: Readonly<Record<FileKind, { max: number; bytes: number }>> = {
  sound: { max: 40, bytes: 120 * MB },
  log: { max: 12, bytes: 60 * MB },
  motion: { max: 40, bytes: 40 * MB },
  model: { max: 10, bytes: 120 * MB },
  puzzle: { max: 30, bytes: 60 * MB },
};

export interface MyFile {
  id: string;
  kind: FileKind;
  name: string;
  type: string;
  bytes: number;
  /** 從哪個工具來的（沒有就空字串） */
  tool: string;
  /** 工具做出來的 */
  made: boolean;
  /** 使用者按了「留著」 */
  kept: boolean;
  /** 最後一次用到的時間（ms） */
  at: number;
  /** 一起放進來的（一場團分好幾個檔的日誌）：同一個值的當成一份 */
  group: string;
}

const metaDb = () => idbStore(`tool:${SHARED_ID}:files`);
const fileDb = () => idbStore(`tool:${SHARED_ID}:file-blobs`);

const isFile = (v: unknown): v is MyFile => {
  const f = v as MyFile | null;
  return (
    !!f &&
    typeof f === 'object' &&
    typeof f.id === 'string' &&
    typeof f.name === 'string' &&
    typeof f.at === 'number' &&
    typeof f.bytes === 'number' &&
    typeof f.group === 'string' &&
    FILE_KINDS.includes(f.kind)
  );
};

async function allFiles(): Promise<MyFile[]> {
  if (!hasIndexedDb()) return [];
  return (await idbEntries<unknown>(metaDb())).map(([, v]) => v).filter(isFile);
}
/** 某一種的全部，一份一組；最近用的在前面，組裡照名字排 */
export async function listFiles(kind: FileKind): Promise<MyFile[][]> {
  return groupFiles((await allFiles()).filter((f) => f.kind === kind));
}
export function groupFiles(all: readonly MyFile[]): MyFile[][] {
  const sets = new Map<string, MyFile[]>();
  for (const f of all) {
    const key = f.group || f.id;
    const set = sets.get(key);
    if (set) set.push(f);
    else sets.set(key, [f]);
  }
  const at = (g: readonly MyFile[]) => Math.max(...g.map((f) => f.at));
  return [...sets.values()]
    .map((g) => g.sort((a, b) => a.name.localeCompare(b.name, 'zh-TW', { numeric: true })))
    .sort((a, b) => at(b) - at(a));
}

/** 要拿掉哪些：每一種沒有留著的裡面，超過個數或合計大小的舊檔 */
export function filesToDrop(
  all: readonly Pick<MyFile, 'id' | 'kind' | 'at' | 'kept' | 'bytes'>[],
  keep = FILES_KEEP,
): string[] {
  return FILE_KINDS.flatMap((kind) => {
    let n = 0;
    let bytes = 0;
    return all
      .filter((f) => f.kind === kind && !f.kept)
      .sort((a, b) => b.at - a.at)
      .filter((f) => {
        n++;
        bytes += f.bytes;
        return n > keep[kind].max || bytes > keep[kind].bytes;
      })
      .map((f) => f.id);
  });
}

async function refreshCount(): Promise<void> {
  const n = { sound: 0, log: 0, motion: 0, model: 0, puzzle: 0 };
  for (const f of await allFiles()) n[f.kind]++;
  setFilesState({ n });
}
async function drop(ids: readonly string[]): Promise<void> {
  if (!ids.length) return;
  await idbWriteNow({ del: ids }, metaDb());
  await idbWriteNow({ del: ids }, fileDb());
}

let queue: Promise<void> = Promise.resolve();
/** 一個一個收，收完清掉太舊的。同一次放進來的日誌算一份 */
export function addFiles(
  items: readonly (PicInput & { kind: FileKind })[],
  made: boolean,
): Promise<void> {
  const tool = toolOfPath(location.pathname);
  queue = queue
    .then(async () => {
      if (!hasIndexedDb()) return;
      const at = Date.now();
      const together = items.length > 1 ? `${at}` : '';
      for (const { blob, name, kind } of items) {
        const id = (await sha256Hex(blob)).slice(0, 32);
        const group = kind === 'log' ? together : '';
        const old = await idbGet<unknown>(id, metaDb());
        if (isFile(old)) {
          await idbWriteNow({ set: [[id, { ...old, at, group }]] }, metaDb());
          continue;
        }
        if (filesState().off.includes(kind) || !(await roomFor(blob.size))) continue;
        const file: MyFile = {
          id,
          kind,
          name: name.slice(0, 200) || '檔案',
          type: blob.type,
          bytes: blob.size,
          tool,
          made,
          kept: false,
          at,
          group,
        };
        /* 先寫檔案再寫清單（同 ./pics） */
        await idbWriteNow({ set: [[id, new Blob([blob], { type: blob.type })]] }, fileDb());
        await idbWriteNow({ set: [[id, file]] }, metaDb());
      }
      await drop(filesToDrop(await allFiles()));
      await refreshCount();
    })
    /* 資料庫這次出錯就算了；接在後面的照樣收 */
    .catch(() => {});
  return queue;
}

/** 拿出一個檔案（不記成剛用過：試聽用） */
export async function readFile(file: MyFile): Promise<File> {
  const blob = await idbGet<Blob>(file.id, fileDb());
  if (!(blob instanceof Blob)) throw new Error('這個檔案已經不在了。');
  return new File([blob], file.name, { type: file.type });
}
/** 拿出一份，順便記成剛用過 */
export async function takeFiles(set: readonly MyFile[]): Promise<File[]> {
  const out = await Promise.all(set.map(readFile));
  const at = Date.now();
  await idbWriteNow({ set: set.map((f) => [f.id, { ...f, at }]) }, metaDb()).catch(() => {});
  return out;
}
export async function keepFileSet(set: readonly MyFile[], kept: boolean): Promise<void> {
  await idbWriteNow({ set: set.map((f) => [f.id, { ...f, kept }]) }, metaDb());
}
export async function removeFiles(ids: readonly string[]): Promise<void> {
  await drop(ids);
  await refreshCount();
}

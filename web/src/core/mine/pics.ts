/**
 * 「我的圖」的內容（2026-12-24；入口在 `./shelf`，這裡用到才載入）：在任何工具放過的圖、匯出或下載的成品。
 *
 * - 清單（含小圖）與圖檔分兩個資料庫，列清單時不用讀圖檔。鍵是內容的 SHA-256，同一張圖只留一份。
 * - 沒有按「留著」的只留最近 `PICS_MAX` 張、合計 `PICS_MAX_BYTES`；瀏覽器快沒空間時不收。
 */
import { sha256Hex } from '@/core/files/hash';
import { hasIndexedDb, idbEntries, idbGet, idbStore, idbWriteNow } from '@/core/storage/idb';
import { type PicInput, picsState, SHARED_ID, setPicsState } from './shelf';

export const PICS_MAX = 60;
export const PICS_MAX_BYTES = 200 * 1024 * 1024;
/** 瀏覽器剩下不到這麼多時不收（空間先給工具存作品） */
const SPARE_BYTES = 150 * 1024 * 1024;
const THUMB = 240;

export interface MyPic {
  id: string;
  name: string;
  type: string;
  bytes: number;
  width: number;
  height: number;
  /** 從哪個工具來的（沒有就空字串） */
  tool: string;
  /** 工具做出來的成品 */
  made: boolean;
  /** 使用者按了「留著」：不會自動清掉 */
  kept: boolean;
  /** 最後一次用到的時間（ms） */
  at: number;
  thumb: Blob;
}

const metaDb = () => idbStore(`tool:${SHARED_ID}:pics`);
const fileDb = () => idbStore(`tool:${SHARED_ID}:pic-files`);

const isPic = (v: unknown): v is MyPic => {
  const p = v as MyPic | null;
  return (
    !!p &&
    typeof p === 'object' &&
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.at === 'number' &&
    typeof p.bytes === 'number' &&
    p.thumb instanceof Blob
  );
};

/** 全部，最近用的在前面 */
export async function listPics(): Promise<MyPic[]> {
  if (!hasIndexedDb()) return [];
  const all = (await idbEntries<unknown>(metaDb())).map(([, v]) => v).filter(isPic);
  return all.sort((a, b) => b.at - a.at);
}

/** 這一頁是哪個工具（網址 `…/tools/<id>/`、`…/next/<id>/`） */
export const toolOfPath = (path: string): string =>
  /\/(?:tools|next)\/([\w-]+)\//.exec(path)?.[1] ?? '';

/** 要拿掉哪些：沒有留著的裡面，超過張數或合計大小的舊圖 */
export function picsToDrop(
  all: readonly Pick<MyPic, 'id' | 'at' | 'kept' | 'bytes'>[],
  max = PICS_MAX,
  maxBytes = PICS_MAX_BYTES,
): string[] {
  let n = 0;
  let bytes = 0;
  return [...all]
    .filter((p) => !p.kept)
    .sort((a, b) => b.at - a.at)
    .filter((p) => {
      n++;
      bytes += p.bytes;
      return n > max || bytes > maxBytes;
    })
    .map((p) => p.id);
}

async function thumbOf(blob: Blob): Promise<{ width: number; height: number; thumb: Blob }> {
  const bmp = await createImageBitmap(blob);
  try {
    const { width, height } = bmp;
    const k = Math.min(1, THUMB / Math.max(width, height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(width * k));
    c.height = Math.max(1, Math.round(height * k));
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const thumb = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.82));
    if (!thumb) throw new Error('no thumb');
    return { width, height, thumb };
  } finally {
    bmp.close();
  }
}

export async function roomFor(bytes: number): Promise<boolean> {
  try {
    const { quota = 0, usage = 0 } = (await navigator.storage?.estimate?.()) ?? {};
    return !quota || quota - usage - bytes > SPARE_BYTES;
  } catch {
    return true;
  }
}

const refreshCount = async () => setPicsState({ n: (await listPics()).length });

async function drop(ids: readonly string[]): Promise<void> {
  if (!ids.length) return;
  await idbWriteNow({ del: ids }, metaDb());
  await idbWriteNow({ del: ids }, fileDb());
}

async function add({ blob, name }: PicInput, made: boolean, tool: string): Promise<void> {
  const id = (await sha256Hex(blob)).slice(0, 32);
  const at = Date.now();
  const old = await idbGet<unknown>(id, metaDb());
  if (isPic(old)) {
    await idbWriteNow({ set: [[id, { ...old, at }]] }, metaDb());
    return;
  }
  if (!(await roomFor(blob.size))) return;
  const pic: MyPic = {
    id,
    name: name.slice(0, 200) || '圖片',
    type: blob.type,
    bytes: blob.size,
    ...(await thumbOf(blob)),
    tool,
    made,
    kept: false,
    at,
  };
  /* 先寫圖檔再寫清單：中途離開時頂多多一個沒人用的檔，不會有打不開的小圖 */
  await idbWriteNow({ set: [[id, new Blob([blob], { type: blob.type })]] }, fileDb());
  await idbWriteNow({ set: [[id, pic]] }, metaDb());
}

let queue: Promise<void> = Promise.resolve();
/** 一張一張收，收完清掉太舊的 */
export function addPics(items: readonly PicInput[], made: boolean): Promise<void> {
  const tool = toolOfPath(location.pathname);
  queue = queue
    .then(async () => {
      if (!hasIndexedDb() || picsState().off) return;
      for (const item of items) await add(item, made, tool).catch(() => {});
      await drop(picsToDrop(await listPics())).catch(() => {});
      await refreshCount();
    })
    /* 資料庫這次出錯就算了；接在後面的照樣收 */
    .catch(() => {});
  return queue;
}

/** 拿出一張（變成一個圖檔），順便記成剛用過 */
export async function takePic(pic: MyPic): Promise<File> {
  const blob = await idbGet<Blob>(pic.id, fileDb());
  if (!(blob instanceof Blob)) throw new Error('這張圖已經不在了。');
  await idbWriteNow({ set: [[pic.id, { ...pic, at: Date.now() }]] }, metaDb()).catch(() => {});
  return new File([blob], pic.name, { type: pic.type });
}

export async function keepPic(pic: MyPic, kept: boolean): Promise<void> {
  await idbWriteNow({ set: [[pic.id, { ...pic, kept }]] }, metaDb());
}

export async function removePics(ids: readonly string[]): Promise<void> {
  await drop(ids);
  await refreshCount();
}

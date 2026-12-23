/**
 * 「我的作品」（2026-12-24）：同一個工具在這個瀏覽器裡存好幾份，取名字、隨時換回來。`ProjectMenu` 的選單用。
 *
 * 內容就是專案檔的位元組（JSON 或 ZIP，同「存成專案檔」），讀回時走同一條路，工具不用另外寫。
 * 存在 IndexedDB 的 `tool:<id>:works`，「存檔與備份」頁會一起備份、清掉。
 */
import { hasIndexedDb, idbDel, idbEntries, idbGet, idbSetNow, idbStore } from './idb';

export interface Work {
  id: string;
  name: string;
  /** 存的時間（ms） */
  at: number;
  /** 專案檔（檔名帶副檔名，讀回時照它分辨） */
  file: Blob;
  fileName: string;
  /** 預覽的小圖；抓不到時沒有 */
  thumb: Blob | null;
}

const db = (toolId: string) => idbStore(`tool:${toolId}:works`);
const isWork = (v: unknown): v is Work => {
  const w = v as Work | null;
  return (
    !!w &&
    typeof w === 'object' &&
    typeof w.id === 'string' &&
    typeof w.name === 'string' &&
    typeof w.at === 'number' &&
    w.file instanceof Blob
  );
};

export const worksAvailable = hasIndexedDb;

/** 全部，新的在前面 */
export async function listWorks(toolId: string): Promise<Work[]> {
  const all = (await idbEntries<unknown>(db(toolId))).map(([, v]) => v).filter(isWork);
  return all.sort((a, b) => b.at - a.at);
}

/** 存一份；給 id 時蓋掉那一份 */
export async function saveWork(
  toolId: string,
  work: Omit<Work, 'id' | 'at'> & { id?: string },
): Promise<Work> {
  const next: Work = { ...work, id: work.id ?? crypto.randomUUID(), at: Date.now() };
  await idbSetNow(next.id, next, db(toolId));
  return next;
}

export async function renameWork(toolId: string, id: string, name: string): Promise<void> {
  const old = await idbGet<unknown>(id, db(toolId));
  if (isWork(old)) await idbSetNow(id, { ...old, name }, db(toolId));
}

export const removeWork = (toolId: string, id: string): Promise<void> => idbDel(id, db(toolId));

/** 內容裡的標題（title、name…），當成預設的名字 */
export function titleOf(data: unknown): string {
  if (!data || typeof data !== 'object') return '';
  const d = data as Record<string, unknown>;
  for (const k of ['title', 'name', 'heading', 'scenario']) {
    const v = d[k];
    if (typeof v === 'string' && v.trim()) return v.trim().split('\n')[0]!.slice(0, 40);
  }
  return '';
}

/** 不和已經有的重複：「名字」「名字 2」「名字 3」… */
export function freeName(base: string, used: readonly string[]): string {
  if (!used.includes(base)) return base;
  let n = 2;
  while (used.includes(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

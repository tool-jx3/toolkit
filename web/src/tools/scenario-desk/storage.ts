/**
 * 存在這個瀏覽器（IndexedDB `trpg-toolkit:tool:scenario-desk`）：
 * - `meta:<id>` 清單上的一列、`doc:<id>` 整份劇本；同一個交易寫。
 * - `ver:<id>:<時間>` 過去的版本：開啟時、書寫中每 10 分鐘留一份，最多 8 份。
 * 圖片在資產庫（同一個工具的另一個資料庫）。刪掉的劇本先放垃圾桶 30 天。
 */
import type { UseStore } from 'idb-keyval';
import { createAssetStore } from '@/core/assets';
import { hasIndexedDb, idbEntries, idbGet, idbWriteNow, toolDb } from '@/core/storage';
import { normalizeScenario, type Scenario, TOOL_ID } from './model';
import { kids, totalChars, walk } from './text';

export const VERSIONS_MAX = 8;
export const VERSION_EVERY = 10 * 60 * 1000;
const TRASH_MS = 30 * 864e5;

export interface Meta {
  id: string;
  title: string;
  system: string;
  folder: string;
  pages: number;
  chars: number;
  updated: number;
  /** 用到的圖片（開頁清理時不用讀整份） */
  images: string[];
  versions: number[];
  /** 移到垃圾桶的時間 */
  deleted?: number;
}

export const assets = createAssetStore(TOOL_ID);

let db: UseStore | null = null;
const store = (): UseStore => {
  db ??= toolDb(TOOL_ID);
  return db;
};
const metaKey = (id: string) => `meta:${id}`;
const docKey = (id: string) => `doc:${id}`;
const verKey = (id: string, t: number) => `ver:${id}:${t}`;

/** 劇本裡用到的圖片（內文與說話者的立繪） */
export function imagesOf(s: Pick<Scenario, 'work' | 'docs'>): string[] {
  const out = new Set<string>();
  for (const k of s.work.speakers) if (k.image) out.add(k.image);
  for (const p of s.work.pages) {
    const doc = s.docs[p.id];
    if (!doc || !kids(doc).length) continue;
    walk(doc, (n) => {
      const id = n.type === 'picture' ? n.attrs?.asset : null;
      if (typeof id === 'string' && id) out.add(id);
    });
  }
  return [...out];
}

export async function listAll(): Promise<Meta[]> {
  if (!hasIndexedDb()) return [];
  const all = await idbEntries<Meta>(store());
  return all
    .filter(([k]) => String(k).startsWith('meta:'))
    .map(([, m]) => m)
    .sort((a, b) => b.updated - a.updated);
}

export async function readScenario(id: string): Promise<Scenario | null> {
  const raw = await idbGet(docKey(id), store());
  return raw ? { ...normalizeScenario(raw), id } : null;
}

const metaOf = (s: Scenario, versions: readonly number[], updated: number): Meta => ({
  id: s.id,
  title: s.work.title,
  system: s.work.system,
  folder: s.work.folder,
  pages: s.work.pages.length,
  chars: totalChars(s.work.pages, s.docs),
  updated,
  images: imagesOf(s),
  versions: [...versions],
});

export async function writeScenario(
  s: Scenario,
  versions: readonly number[],
  now = Date.now(),
): Promise<void> {
  await idbWriteNow(
    {
      set: [
        [docKey(s.id), s],
        [metaKey(s.id), metaOf(s, versions, now)],
      ],
    },
    store(),
  );
}

/** 只改清單上的一列（垃圾桶）；以存著的為準，不會蓋掉剛留的版本 */
export async function patchMeta(id: string, patch: Partial<Meta>): Promise<void> {
  const m = await idbGet<Meta>(metaKey(id), store());
  if (m) await idbWriteNow({ set: [[metaKey(id), { ...m, ...patch }]] }, store());
}

/** 留一份版本，`at` 是這份內容最後改動的時間；傳回新的版本清單 */
export async function keepVersion(
  s: Scenario,
  versions: readonly number[],
  at: number,
): Promise<number[]> {
  const next = [...versions, at];
  const drop = next.splice(0, Math.max(0, next.length - VERSIONS_MAX));
  await idbWriteNow(
    {
      set: [
        [verKey(s.id, at), s],
        [metaKey(s.id), metaOf(s, next, at)],
      ],
      del: drop.map((t) => verKey(s.id, t)),
    },
    store(),
  );
  return next;
}

export async function readVersion(id: string, t: number): Promise<Scenario | null> {
  const raw = await idbGet(verKey(id, t), store());
  return raw ? normalizeScenario(raw) : null;
}

export async function erase(m: Meta): Promise<void> {
  await idbWriteNow(
    { del: [metaKey(m.id), docKey(m.id), ...m.versions.map((t) => verKey(m.id, t))] },
    store(),
  );
}

/** 開頁的整理：放滿 30 天的垃圾、沒有人用的圖片 */
export async function tidy(now = Date.now()): Promise<void> {
  const all = await listAll();
  const old = all.filter((m) => m.deleted && now - m.deleted > TRASH_MS);
  for (const m of old) await erase(m);
  const keep = new Set<string>();
  for (const m of all) {
    if (old.includes(m)) continue;
    for (const id of m.images) keep.add(id);
    /* 過去的版本可能用到已經拿掉的圖 */
    for (const t of m.versions) {
      const v = await readVersion(m.id, t);
      if (v) for (const id of imagesOf(v)) keep.add(id);
    }
  }
  await assets.gcStale(keep);
}

const LAST = `trpg-toolkit:${TOOL_ID}:last`;
export function lastOpened(): string | null {
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
}
export function rememberOpened(id: string): void {
  try {
    localStorage.setItem(LAST, id);
  } catch {
    /* 記不住就開最近改過的那一份 */
  }
}

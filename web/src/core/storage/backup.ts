/**
 * 一個工具在這個瀏覽器裡存了哪些東西，以及整份的備份、讀回、清除（「存檔與備份」頁與 ToolShell 的提醒用，2026-12-23）。
 *
 * 只有要備份時才用到，所以不從 `@/core/storage` 匯出：用的地方 `import('@/core/storage/backup')`。
 *
 * 和專案檔（project.ts）不同：備份照原樣搬 localStorage 與 IndexedDB 的內容，不經過工具的程式，所以工具打不開時也能用。
 *
 * 檔案格式（`.trpgbackup`）：`TKBACKUP1\n`、4 位元組的標頭長度（小端序）、標頭（JSON）、後面接著所有二進位內容。
 * IndexedDB 的值用 JSON 表示；JSON 放不下的（Blob、ArrayBuffer、Date、Map…）寫成 `{ $t: 種類, … }`，
 * 二進位的寫成在後面那一段裡的位置。
 */
import { SHARED_ID } from '../mine/shelf';
import { hasIndexedDb, idbEntries, idbKeys, idbStore, idbWriteNow } from './idb';
import { liveValues } from './live';

const PREFIX = 'trpg-toolkit:';
const DB_PREFIX = 'trpg-toolkit:tool:';
/** 自己上傳的字型（`@/core/fonts`）：所有工具共用，和「我的圖」一起算 */
const FONTS_DB = 'fonts';
const MAGIC = 'TKBACKUP1\n';
export const BACKUP_EXT = 'trpgbackup';
/** 備份檔的檔名（不含副檔名），例：`trpg-toolkit_coc-sheet_20261223` */
export const backupFileName = (what: string, now = new Date()): string =>
  `trpg-toolkit_${what}_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
/** 瀏覽器給每個網站的 localStorage 大約這麼多字（主要瀏覽器都是 5 MB 上下） */
export const LOCAL_LIMIT = 5 * 1024 * 1024;

/**
 * 不放進備份的欄位（等於密碼的東西：拿到備份檔的人就能用）：localStorage 的鍵 → 工具設定裡的欄位。
 * 讀回備份時，這些欄位維持這個瀏覽器原本的，備份檔裡就算有也不採用。
 * 工具的設定裡多了這種東西就加在這裡；不能存進瀏覽器的（例如 OBS 的密碼）不要放進設定。
 */
const PRIVATE_FIELDS: Record<string, readonly string[]> = {
  /* 劇本主持台：Discord 的 Webhook 網址＝那個頻道的發言權 */
  'trpg-toolkit:scenario-desk:prefs': ['hooks'],
};

/** 自動儲存的一筆（`{ state: { data }, version }`）；讀不懂時 null */
function parseSaved(raw: string | undefined): {
  whole: Record<string, unknown>;
  data: Record<string, unknown>;
} | null {
  if (!raw) return null;
  try {
    const whole: unknown = JSON.parse(raw);
    if (!isRecord(whole) || !isRecord(whole.state) || !isRecord(whole.state.data)) return null;
    return { whole, data: whole.state.data };
  } catch {
    return null;
  }
}

/** 要寫進備份檔（或從備份檔讀回）的內容：拿掉不放進備份的欄位，換成 `mine`（這個瀏覽器原本的那一筆）裡的 */
function swapPrivate(
  key: string,
  raw: string | undefined,
  mine: string | undefined,
): string | undefined {
  const fields = PRIVATE_FIELDS[key];
  if (!fields) return raw;
  const own = parseSaved(mine);
  const next = parseSaved(raw);
  const kept = fields.flatMap((f) => (own && f in own.data ? [[f, own.data[f]] as const] : []));
  /* 讀不懂的內容不知道裡面有沒有，不放進備份 */
  if (!next)
    return kept.length
      ? JSON.stringify({ ...own?.whole, state: { data: Object.fromEntries(kept) } })
      : undefined;
  const data = { ...next.data };
  for (const f of fields) delete data[f];
  Object.assign(data, Object.fromEntries(kept));
  return JSON.stringify({ ...next.whole, state: { ...(next.whole.state as object), data } });
}

/* ---------- 列出 ---------- */

/** localStorage 的鍵屬於哪個工具（`<id>`、`<id>:…`、`section:<id>:…`、`layout:<id>:…`、`start:<id>…`）；共用的設定是 null */
export function toolOfKey(key: string, toolIds: readonly string[]): string | null {
  if (!key.startsWith(PREFIX)) return null;
  const rest = key.slice(PREFIX.length).replace(/^(?:section|layout|start|advanced):/, '');
  const id = rest.split(':', 1)[0] ?? '';
  return toolIds.includes(id) ? id : null;
}

/** IndexedDB 資料庫屬於哪個工具（`trpg-toolkit:tool:<id>`、`trpg-toolkit:tool:<id>:<名稱>`；上傳的字型算共用的） */
export function toolOfDb(name: string, toolIds: readonly string[]): string | null {
  if (name === PREFIX + FONTS_DB) return toolIds.includes(SHARED_ID) ? SHARED_ID : null;
  if (!name.startsWith(DB_PREFIX)) return null;
  const id = name.slice(DB_PREFIX.length).split(':', 1)[0] ?? '';
  return toolIds.includes(id) ? id : null;
}

export interface SavedTool {
  id: string;
  keys: string[];
  /** localStorage 用掉的字數（鍵＋內容） */
  chars: number;
  /** 有內容的 IndexedDB 資料庫（圖片、作品…） */
  dbs: string[];
}

function localKeys(): string[] {
  try {
    return Object.keys(localStorage);
  } catch {
    return [];
  }
}

const readLocal = (key: string): string => {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
};

/** 整個網站的 localStorage 用掉的字數 */
export const localUsage = (): number =>
  localKeys().reduce((n, k) => n + k.length + readLocal(k).length, 0);

/** 資料庫的名稱（idbStore 的參數，不含 `trpg-toolkit:`）；瀏覽器不能列出時是空的 */
async function toolDbs(toolIds: readonly string[]): Promise<string[]> {
  if (!hasIndexedDb() || !('databases' in indexedDB)) return [];
  try {
    const all = await indexedDB.databases();
    return all.flatMap(({ name }) =>
      name && toolOfDb(name, toolIds) ? [name.slice(PREFIX.length)] : [],
    );
  } catch {
    return [];
  }
}

/** 每個工具存了什麼（沒有存東西的不列），用掉的空間大的在前面 */
export async function listSaved(toolIds: readonly string[]): Promise<SavedTool[]> {
  const out = new Map<string, SavedTool>();
  const of = (id: string): SavedTool => {
    let t = out.get(id);
    if (!t) {
      t = { id, keys: [], chars: 0, dbs: [] };
      out.set(id, t);
    }
    return t;
  };
  for (const key of localKeys()) {
    const id = toolOfKey(key, toolIds);
    if (!id) continue;
    const t = of(id);
    t.keys.push(key);
    t.chars += key.length + readLocal(key).length;
  }
  for (const db of await toolDbs(toolIds)) {
    const id = toolOfDb(PREFIX + db, toolIds);
    if (id && (await idbKeys(idbStore(db)).catch(() => [])).length) of(id).dbs.push(db);
  }
  return [...out.values()].sort((a, b) => b.chars - a.chars || a.id.localeCompare(b.id));
}

/* ---------- 值的轉換 ---------- */

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Tagged = { $t: string; [k: string]: Json };

/** 二進位內容依序放在一起；記住位置 */
class Bin {
  parts: Blob[] = [];
  size = 0;
  add(part: Blob): { at: number; size: number } {
    const at = this.size;
    this.parts.push(part);
    this.size += part.size;
    return { at, size: part.size };
  }
}

const TYPED = {
  Uint8Array,
  Uint8ClampedArray,
  Int8Array,
  Uint16Array,
  Int16Array,
  Uint32Array,
  Int32Array,
  Float32Array,
  Float64Array,
} as const;

function encode(v: unknown, bin: Bin): Json {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : { $t: 'num', v: String(v) };
  if (v === undefined) return { $t: 'undef' };
  if (typeof v === 'bigint') return { $t: 'big', v: String(v) };
  if (v instanceof Blob) {
    const file: { [k: string]: Json } =
      v instanceof File ? { name: v.name, time: v.lastModified } : {};
    return { $t: 'blob', type: v.type, ...file, ...bin.add(v) };
  }
  if (v instanceof ArrayBuffer) return { $t: 'buf', ...bin.add(new Blob([v])) };
  if (ArrayBuffer.isView(v)) {
    const bytes = new Uint8Array(v.buffer as ArrayBuffer, v.byteOffset, v.byteLength);
    return { $t: 'view', kind: v.constructor.name, ...bin.add(new Blob([bytes])) };
  }
  if (v instanceof Date) return { $t: 'date', v: v.getTime() };
  if (v instanceof Map)
    return { $t: 'map', v: [...v].map(([k, x]) => [encode(k, bin), encode(x, bin)]) };
  if (v instanceof Set) return { $t: 'set', v: [...v].map((x) => encode(x, bin)) };
  if (Array.isArray(v)) return Array.from(v, (x) => encode(x, bin));
  if (typeof v === 'object') {
    const pairs = Object.entries(v).map(([k, x]) => [k, encode(x, bin)] as const);
    /* 本來就有 $t 欄位的物件包一層，讀回時才不會認錯 */
    if (Object.hasOwn(v, '$t')) return { $t: 'obj', v: pairs.map(([k, x]) => [k, x]) };
    return Object.fromEntries(pairs);
  }
  throw new BackupError('有一筆內容沒辦法備份。');
}

async function decode(v: Json, body: Blob): Promise<unknown> {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return Promise.all(v.map((x) => decode(x, body)));
  const t = v as Tagged;
  const slice = (type = '') => body.slice(Number(t.at), Number(t.at) + Number(t.size), type);
  const list = () => (Array.isArray(t.v) ? t.v : []);
  switch (t.$t) {
    case undefined: {
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) {
        Object.defineProperty(out, k, {
          value: await decode(x, body),
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
      return out;
    }
    case 'num':
      return Number(t.v);
    case 'undef':
      return undefined;
    case 'big':
      return BigInt(String(t.v));
    case 'date':
      return new Date(Number(t.v));
    case 'blob': {
      /* 讀進記憶體：備份檔之後被移走，存進去的圖也還在 */
      const bytes = await slice().arrayBuffer();
      const type = String(t.type ?? '');
      return typeof t.name === 'string'
        ? new File([bytes], t.name, { type, lastModified: Number(t.time) || 0 })
        : new Blob([bytes], { type });
    }
    case 'buf':
      return slice().arrayBuffer();
    case 'view': {
      const buf = await slice().arrayBuffer();
      const View = TYPED[t.kind as keyof typeof TYPED];
      return View ? new View(buf) : new DataView(buf);
    }
    case 'map':
      return new Map(
        (await Promise.all(list().map((x) => decode(x, body)))) as [unknown, unknown][],
      );
    case 'set':
      return new Set(await Promise.all(list().map((x) => decode(x, body))));
    case 'obj':
      return Object.fromEntries(
        (await Promise.all(list().map((x) => decode(x, body)))) as [string, unknown][],
      );
    default:
      throw new BackupError('備份檔裡有這個版本讀不懂的內容，請重新整理頁面再試。');
  }
}

/* ---------- 備份檔 ---------- */

export class BackupError extends Error {
  override name = 'BackupError';
}

interface ToolBackup {
  id: string;
  local: Record<string, string>;
  dbs: { name: string; entries: [Json, Json][] }[];
}

interface Header {
  savedAt: string;
  tools: ToolBackup[];
}

export interface Backup {
  savedAt: string;
  toolIds: string[];
  /** 寫回這個瀏覽器：每個工具原本的內容先清掉，換成備份裡的；失敗時全部維持原本的（做不到時丟 RestoreHalfDoneError） */
  restore: () => Promise<void>;
}

/** 做一份備份（只有這些工具） */
export async function createBackup(toolIds: readonly string[], now = new Date()): Promise<Blob> {
  const bin = new Bin();
  const saved = new Map((await listSaved(toolIds)).map((t) => [t.id, t]));
  const tools: ToolBackup[] = [];
  for (const id of toolIds) {
    const t = saved.get(id);
    const local: Record<string, string> = {};
    for (const key of t?.keys ?? []) local[key] = readLocal(key);
    for (const [key, read] of liveValues()) if (toolOfKey(key, toolIds) === id) local[key] = read();
    for (const key of Object.keys(local)) {
      const value = swapPrivate(key, local[key], undefined);
      if (value === undefined) delete local[key];
      else local[key] = value;
    }
    const dbs: ToolBackup['dbs'] = [];
    for (const name of t?.dbs ?? []) {
      const entries = await idbEntries<unknown>(idbStore(name));
      dbs.push({ name, entries: entries.map(([k, v]) => [encode(k, bin), encode(v, bin)]) });
    }
    if (Object.keys(local).length || dbs.length) tools.push({ id, local, dbs });
  }
  if (!tools.length) throw new BackupError('沒有可以備份的內容。');
  const header = new TextEncoder().encode(
    JSON.stringify({ savedAt: now.toISOString(), tools } satisfies Header),
  );
  const length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0, header.length, true);
  return new Blob([MAGIC, length, header, ...bin.parts], { type: 'application/octet-stream' });
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** 讀備份檔；還沒寫回（`restore()` 才寫）。不是備份檔、內容不完整時丟 BackupError */
export async function readBackup(file: Blob, toolIds: readonly string[]): Promise<Backup> {
  const bad = () => new BackupError('這不是 TRPG Toolkit 的備份檔，或檔案不完整。');
  const start = MAGIC.length + 4;
  if (file.size < start || (await file.slice(0, MAGIC.length).text()) !== MAGIC) throw bad();
  const length = new DataView(await file.slice(MAGIC.length, start).arrayBuffer()).getUint32(
    0,
    true,
  );
  let header: Header;
  try {
    header = JSON.parse(await file.slice(start, start + length).text()) as Header;
  } catch {
    throw bad();
  }
  if (!Array.isArray(header?.tools)) throw bad();
  /* 只收這個網站的工具自己的鍵與資料庫：備份檔可能被改過 */
  const tools = header.tools.filter(
    (t) =>
      toolIds.includes(t?.id) &&
      isRecord(t.local) &&
      Array.isArray(t.dbs) &&
      Object.entries(t.local).every(
        ([k, v]) => toolOfKey(k, toolIds) === t.id && typeof v === 'string',
      ) &&
      t.dbs.every(
        (d) =>
          typeof d?.name === 'string' &&
          toolOfDb(PREFIX + d.name, toolIds) === t.id &&
          Array.isArray(d.entries),
      ),
  );
  if (!tools.length) throw bad();
  const body = file.slice(start + length);
  return {
    savedAt: String(header.savedAt ?? ''),
    toolIds: tools.map((t) => t.id),
    restore: async () => {
      /* 全部讀出來、確定讀得懂，才動原本的內容 */
      const ready = await Promise.all(
        tools.map(async (t) => ({
          ...t,
          dbs: await Promise.all(
            t.dbs.map(async (d) => ({
              name: d.name,
              entries: (await decode(d.entries as Json, body)) as [IDBValidKey, unknown][],
            })),
          ),
        })),
      );
      await restoreAll(ready);
    },
  };
}

interface ReadyTool {
  id: string;
  local: Record<string, string>;
  dbs: { name: string; entries: [IDBValidKey, unknown][] }[];
}

/** 讀回到一半失敗，而且沒辦法全部還原：`toolIds` 是內容已經被換掉（或換到一半）的工具 */
export class RestoreHalfDoneError extends BackupError {
  override name = 'RestoreHalfDoneError';
  constructor(
    readonly toolIds: readonly string[],
    options?: ErrorOptions,
  ) {
    super('讀回到一半失敗，有些工具已經換成備份裡的內容。', options);
  }
}

/**
 * 把備份裡的工具換進這個瀏覽器：全部換成功，或全部維持原本的。
 * 設定（localStorage）先換，最容易因為空間不夠失敗，也最好還原；再一個一個換資料庫，換之前記住原本的內容，
 * 中途失敗就把換過的都換回去。連換回去都失敗時丟 `RestoreHalfDoneError`，說得出哪些工具變了。
 */
async function restoreAll(tools: readonly ReadyTool[]): Promise<void> {
  const ids = tools.map((t) => t.id);
  const old = new Map(
    localKeys()
      .filter((k) => toolOfKey(k, ids))
      .map((k) => [k, readLocal(k)]),
  );
  const next = new Map<string, string>();
  for (const t of tools) for (const [k, v] of Object.entries(t.local)) next.set(k, v);
  for (const k of Object.keys(PRIVATE_FIELDS)) {
    if (!toolOfKey(k, ids)) continue;
    const v = swapPrivate(k, next.get(k), old.get(k));
    if (v === undefined) next.delete(k);
    else next.set(k, v);
  }
  /* 先都拿掉再寫：空間剛好夠時，不會因為新舊同時存在而失敗 */
  const writeLocal = (values: ReadonlyMap<string, string>) => {
    for (const k of [...old.keys(), ...next.keys()]) localStorage.removeItem(k);
    for (const [k, v] of values) localStorage.setItem(k, v);
  };

  /** 換過的資料庫：原本的內容 */
  const swapped: { id: string; name: string; entries: [IDBValidKey, unknown][] }[] = [];
  const swap = async (id: string, name: string, entries: [IDBValidKey, unknown][]) => {
    swapped.push({ id, name, entries: await idbEntries<unknown>(idbStore(name)) });
    await replaceDb(name, entries);
  };
  try {
    writeLocal(next);
    for (const t of tools) {
      /* 2026-12-24 以前的備份檔沒有上傳的字型：備份裡沒有時留著現在的 */
      for (const name of await toolDbs([t.id]))
        if (name !== FONTS_DB && !t.dbs.some((d) => d.name === name)) await swap(t.id, name, []);
      for (const d of t.dbs) await swap(t.id, d.name, d.entries);
    }
  } catch (error) {
    const changed = new Set<string>();
    for (const d of swapped.reverse())
      await replaceDb(d.name, d.entries).catch(() => changed.add(d.id));
    try {
      writeLocal(old);
    } catch {
      for (const [k, v] of old) {
        const id = toolOfKey(k, ids);
        if (id && readLocal(k) !== v) changed.add(id);
      }
    }
    if (changed.size) throw new RestoreHalfDoneError([...changed], { cause: error });
    throw error;
  }
}

/** 資料庫的內容整批換掉（同一個交易：失敗時一筆也不換） */
async function replaceDb(
  name: string,
  entries: readonly (readonly [IDBValidKey, unknown])[],
): Promise<void> {
  const store = idbStore(name);
  const next = new Set(entries.map(([k]) => JSON.stringify(k)));
  const old = (await idbEntries(store)).map(([k]) => k);
  await idbWriteNow({ set: entries, del: old.filter((k) => !next.has(JSON.stringify(k))) }, store);
}

/** 清掉一個工具的內容：只清設定（localStorage），或連圖片與作品（IndexedDB）一起 */
export async function clearSaved(tool: SavedTool, what: 'settings' | 'all'): Promise<void> {
  for (const k of tool.keys) localStorage.removeItem(k);
  if (what === 'all') for (const name of tool.dbs) await replaceDb(name, []);
}

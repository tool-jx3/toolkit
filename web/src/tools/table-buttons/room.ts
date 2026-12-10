/**
 * CCFOLIA 房間 ZIP（規格 F62～F66、3.8、3.9）。不依賴 React 與 DOM（按鈕圖由呼叫端先畫好、算好檔名）。
 *
 * - **只有面板的房間 ZIP**：`entities.room` 是 `{}`、`items` 是這些面板（`createAppendRoomData`），讀進任何房間都只多出面板。
 * - **加進既有的房間 ZIP**：原本的每個檔（`__data.json` 以外）原封不動；`__data.json` 只在 `entities.items` 與
 *   `resources` 的物件最後**插入**新的項目，其他每一個位元組照舊（3.9）。插入後再解析一次，確認原本的資料逐欄相同。
 *
 * 螢幕面板的欄位照 room-zip（`createItem`）；點擊動作 `clickAction` 是 `{ type: 'message', text }`
 * （原作 scenebutton-maker 與 KumachanSteps 的 jukebox-maker 都寫這個形狀，兩者都在 CCFOLIA 實測點擊送出；規格 D4）。
 */
import {
  buildRoomZip,
  type CcfoliaItem,
  checkRoomZip,
  createAppendRoomData,
  createItem,
  newRoomEntityId,
  newRoomToken,
  ROOM_DATA_FILE,
  ROOM_TOKEN_FILE,
  type RoomImageFile,
  type RoomZipProblem,
} from '@/ccfolia';
import { sha256Hex, unzipFiles, zipFiles, zipUncompressedSize } from '@/core/files';
import type { Panel, RollTable } from './model';
import { commandName } from './table';

/** 面板的點擊動作：送出聊天文字 */
export interface MessageClickAction {
  type: 'message';
  text: string;
}

export const clickActionOf = (text: string): MessageClickAction => ({ type: 'message', text });

export interface PanelExport {
  panel: Panel;
  table: RollTable;
  /** `/roll-table` 指令 */
  command: string;
  /** 這張表的按鈕圖（同一張表的面板共用） */
  image: RoomImageFile;
}

export interface PanelOptions {
  /** 鎖定（CCFOLIA 上不能拖動） */
  locked: boolean;
  /** 備註寫表名 */
  memo: boolean;
}

/** 一個面板 → CCFOLIA 的螢幕面板 */
export function panelItem(e: PanelExport, order: number, opts: PanelOptions): CcfoliaItem {
  return createItem({
    x: e.panel.x,
    y: e.panel.y,
    width: e.table.style.w,
    height: e.table.style.h,
    locked: opts.locked,
    memo: opts.memo ? commandName(e.table.name) : '',
    imageUrl: e.image.name,
    clickAction: clickActionOf(e.command),
    order,
  });
}

/** 不和 used 重複的 entities id（加進 used） */
function freshId(used: Set<string>): string {
  let id = newRoomEntityId();
  while (used.has(id)) id = newRoomEntityId();
  used.add(id);
  return id;
}

/* ---------- 只有面板的房間 ZIP ---------- */

export interface PanelRoomZip {
  bytes: Uint8Array<ArrayBuffer>;
  items: Record<string, CcfoliaItem>;
  problems: RoomZipProblem[];
}

export async function buildPanelRoomZip(
  list: readonly PanelExport[],
  opts: PanelOptions,
  mtime?: Date,
): Promise<PanelRoomZip> {
  const used = new Set<string>();
  const items: Record<string, CcfoliaItem> = {};
  list.forEach((e, i) => {
    items[freshId(used)] = panelItem(e, i + 1, opts);
  });
  const built = buildRoomZip(
    createAppendRoomData({ items }),
    list.map((e) => e.image),
    { level: 0, mtime },
  );
  const check = await checkRoomZip(built.bytes);
  return { bytes: built.bytes, items, problems: check.problems };
}

/* ---------- 加進既有的房間 ZIP ---------- */

export type AppendErrorCode =
  | 'too-large'
  | 'not-zip'
  | 'no-data'
  | 'bad-json'
  | 'not-room'
  | 'version'
  | 'image-conflict'
  | 'verify';

export class AppendError extends Error {
  override name = 'AppendError';
  constructor(
    readonly code: AppendErrorCode,
    readonly detail = '',
  ) {
    super(detail ? `${code}: ${detail}` : code);
  }
}

/** 讀得進來的大小上限（同 room-zip：400 MB；解開後 1 GB） */
/** 房間 ZIP 最多 400 MB、解開後 1 GB（1 MB＝10⁶；2026-12-10 和全站的大小統一，以前 400 × 1024²、1024³） */
export const APPEND_MAX_BYTES = 400_000_000;
export const APPEND_MAX_UNZIPPED = 1_000_000_000;

/* JSON 文字裡找位置（原檔已經確定是合法的 JSON） */

const WS = new Set([' ', '\t', '\n', '\r']);

function skipWs(s: string, i: number): number {
  let j = i;
  while (j < s.length && WS.has(s[j])) j++;
  return j;
}

function stringEnd(s: string, i: number): number {
  let j = i + 1;
  while (j < s.length) {
    const c = s[j];
    if (c === '\\') j += 2;
    else if (c === '"') return j + 1;
    else j++;
  }
  throw new AppendError('bad-json');
}

/** 一個值的結尾（不含） */
function valueEnd(s: string, i: number): number {
  const c = s[i];
  if (c === '"') return stringEnd(s, i);
  if (c === '{' || c === '[') {
    let depth = 0;
    let j = i;
    while (j < s.length) {
      const d = s[j];
      if (d === '"') {
        j = stringEnd(s, j);
        continue;
      }
      if (d === '{' || d === '[') depth++;
      else if (d === '}' || d === ']') {
        depth--;
        if (depth === 0) return j + 1;
      }
      j++;
    }
    throw new AppendError('bad-json');
  }
  let j = i;
  while (j < s.length && !WS.has(s[j]) && s[j] !== ',' && s[j] !== '}' && s[j] !== ']') j++;
  return j;
}

interface Member {
  key: string;
  start: number;
  end: number;
}

/** 物件（s[start] 是「{」）的成員與結尾的「}」位置 */
function objectMembers(s: string, start: number): { members: Member[]; close: number } {
  const members: Member[] = [];
  let i = skipWs(s, start + 1);
  if (s[i] === '}') return { members, close: i };
  for (;;) {
    const kEnd = stringEnd(s, i);
    const key = JSON.parse(s.slice(i, kEnd)) as string;
    i = skipWs(s, kEnd);
    if (s[i] !== ':') throw new AppendError('bad-json');
    const vStart = skipWs(s, i + 1);
    const vEnd = valueEnd(s, vStart);
    members.push({ key, start: vStart, end: vEnd });
    i = skipWs(s, vEnd);
    if (s[i] === ',') {
      i = skipWs(s, i + 1);
      continue;
    }
    if (s[i] === '}') return { members, close: i };
    throw new AppendError('bad-json');
  }
}

/** 同名的鍵取最後一個（同 JSON.parse） */
const lastMember = (list: Member[], key: string) => [...list].reverse().find((m) => m.key === key);

export interface Insertion {
  /** 插在原本文字的第幾個字元（UTF-16 位置）之前 */
  at: number;
  text: string;
}

/**
 * 在 JSON 文字插入新的螢幕面板與 resources（3.9）。只插入、不改任何原本的字元。
 * `entities.items` 不存在時在 entities 的最後加 `"items":{…}`；`resources` 不存在時在最外層的最後加。
 */
export function spliceRoomJson(
  text: string,
  items: Readonly<Record<string, CcfoliaItem>>,
  resources: Readonly<Record<string, { type: string }>>,
): { text: string; insertions: Insertion[] } {
  const rootStart = skipWs(text, 0);
  if (text[rootStart] !== '{') throw new AppendError('not-room');
  const root = objectMembers(text, rootStart);
  const ent = lastMember(root.members, 'entities');
  if (!ent || text[ent.start] !== '{') throw new AppendError('not-room');
  const entObj = objectMembers(text, ent.start);
  const insertions: Insertion[] = [];
  const pairs = (o: Readonly<Record<string, unknown>>) =>
    Object.entries(o)
      .map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`)
      .join(',');
  const itemPairs = pairs(items);
  if (itemPairs) {
    const it = lastMember(entObj.members, 'items');
    if (it) {
      if (text[it.start] !== '{') throw new AppendError('not-room');
      const o = objectMembers(text, it.start);
      insertions.push({ at: o.close, text: (o.members.length ? ',' : '') + itemPairs });
    } else {
      insertions.push({
        at: entObj.close,
        text: `${entObj.members.length ? ',' : ''}"items":{${itemPairs}}`,
      });
    }
  }
  const resPairs = pairs(resources);
  if (resPairs) {
    const res = lastMember(root.members, 'resources');
    if (res) {
      if (text[res.start] !== '{') throw new AppendError('not-room');
      const o = objectMembers(text, res.start);
      insertions.push({ at: o.close, text: (o.members.length ? ',' : '') + resPairs });
    } else {
      insertions.push({
        at: root.close,
        text: `${root.members.length ? ',' : ''}"resources":{${resPairs}}`,
      });
    }
  }
  let out = text;
  for (const ins of [...insertions].sort((a, b) => b.at - a.at))
    out = out.slice(0, ins.at) + ins.text + out.slice(ins.at);
  return { text: out, insertions };
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((x, i) => sameJson(x, b[i]));
  }
  if (isObj(a) && isObj(b)) {
    const ka = Object.keys(a);
    if (ka.length !== Object.keys(b).length) return false;
    return ka.every((k) => Object.hasOwn(b, k) && sameJson(a[k], b[k]));
  }
  return Number.isNaN(a) && Number.isNaN(b);
}

/** 原本的資料逐欄相同：新的只多了 added 的面板與圖 */
function preserved(before: Obj, after: Obj, itemIds: string[], resNames: string[]): boolean {
  const strip = (o: Obj): Obj => {
    const c = structuredClone(o) as Obj;
    const ent = c.entities as Obj;
    const items = ent.items as Obj | undefined;
    if (items) for (const id of itemIds) delete items[id];
    if (items && !Object.keys(items).length && !('items' in (before.entities as Obj)))
      delete ent.items;
    const res = c.resources as Obj | undefined;
    if (res) for (const n of resNames) delete res[n];
    if (res && !Object.keys(res).length && !('resources' in before)) delete c.resources;
    return c;
  };
  return sameJson(before, strip(after));
}

const IMAGE_OR_MEDIA = /\.(png|apng|jpe?g|gif|webp|avif|mp3|ogg|wav|m4a|aac|webm|mp4)$/i;
const BOM = [0xef, 0xbb, 0xbf];

export interface AppendResult {
  bytes: Uint8Array<ArrayBuffer>;
  /** 加進去的面板（id → 內容） */
  items: Record<string, CcfoliaItem>;
  /** 新加的圖（原本 ZIP 裡已經有同一張時不重複加） */
  addedImages: string[];
  /** 原本的螢幕面板數、檔案數 */
  originalItems: number;
  originalFiles: number;
  /** 原本的 `.token` 沒有、新加的 */
  addedToken: boolean;
  /** `__data.json` 插入的位置（驗證用：拿掉這些就是原文） */
  insertions: Insertion[];
  /** 自我檢查：新的 ZIP 的問題（原本就有的另外列） */
  problems: RoomZipProblem[];
  preexisting: RoomZipProblem[];
}

const problemKey = (p: RoomZipProblem) => JSON.stringify(p);

/**
 * 把面板加進使用者的房間 ZIP（3.9）。失敗時丟 AppendError（訊息由工具依 code 顯示）。
 */
export async function appendPanelsToRoomZip(
  source: Uint8Array,
  list: readonly PanelExport[],
  opts: PanelOptions,
  mtime?: Date,
): Promise<AppendResult> {
  if (source.length > APPEND_MAX_BYTES) throw new AppendError('too-large');
  let entries: { name: string; data: Uint8Array }[];
  try {
    if (zipUncompressedSize(source) > APPEND_MAX_UNZIPPED) throw new AppendError('too-large');
    entries = unzipFiles(source, { directories: true });
  } catch (e) {
    if (e instanceof AppendError) throw e;
    throw new AppendError('not-zip');
  }
  const dataEntry = entries.find((e) => e.name === ROOM_DATA_FILE);
  if (!dataEntry) throw new AppendError('no-data');
  const raw = dataEntry.data;
  const hasBom = BOM.every((b, i) => raw[i] === b);
  let text: string;
  let before: Obj;
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      hasBom ? raw.subarray(3) : raw,
    );
    const parsed: unknown = JSON.parse(text);
    if (!isObj(parsed)) throw new AppendError('not-room');
    before = parsed;
  } catch (e) {
    if (e instanceof AppendError) throw e;
    throw new AppendError('bad-json');
  }
  if (!isObj(before.entities)) throw new AppendError('not-room');
  const ent = before.entities;
  if (ent.items !== undefined && !isObj(ent.items)) throw new AppendError('not-room');
  if (before.resources !== undefined && !isObj(before.resources)) throw new AppendError('not-room');
  const meta = before.meta;
  if (isObj(meta) && meta.version != null && !/^1(\.|$)/.test(String(meta.version)))
    throw new AppendError('version', String(meta.version));

  /* 新的 id 不和任何一類的 id 重複；順序接在原本最大的後面 */
  const used = new Set<string>();
  for (const v of Object.values(ent)) if (isObj(v)) for (const k of Object.keys(v)) used.add(k);
  const oldItems = (ent.items ?? {}) as Obj;
  const orders = Object.values(oldItems)
    .map((it) => (isObj(it) ? it.order : undefined))
    .filter((o): o is number => typeof o === 'number' && Number.isFinite(o));
  const base = Math.max(0, ...orders.map((o) => Math.floor(o)));
  const items: Record<string, CcfoliaItem> = {};
  list.forEach((e, i) => {
    items[freshId(used)] = panelItem(e, base + i + 1, opts);
  });

  /* 圖：原本已經有同名的檔就沿用（內容必須相同），沒有的才加 */
  const files = new Map(entries.map((e) => [e.name, e.data]));
  const oldRes = (before.resources ?? {}) as Obj;
  const newRes: Record<string, { type: string }> = {};
  const addImages: { name: string; data: Uint8Array }[] = [];
  const seen = new Set<string>();
  for (const e of list) {
    const img = e.image;
    if (seen.has(img.name)) continue;
    seen.add(img.name);
    const existing = files.get(img.name);
    if (existing) {
      if ((await sha256Hex(existing)) !== (await sha256Hex(img.data)))
        throw new AppendError('image-conflict', img.name);
    } else addImages.push({ name: img.name, data: img.data });
    if (!Object.hasOwn(oldRes, img.name)) newRes[img.name] = { type: img.type };
  }

  const spliced = spliceRoomJson(text, items, newRes);
  let after: unknown;
  try {
    after = JSON.parse(spliced.text);
  } catch {
    throw new AppendError('verify');
  }
  if (!isObj(after) || !preserved(before, after, Object.keys(items), Object.keys(newRes)))
    throw new AppendError('verify');
  const json = new TextEncoder().encode(spliced.text);
  const dataBytes = hasBom ? new Uint8Array([...BOM, ...json]) : json;

  const out = entries.map((e) => ({
    name: e.name,
    data: e.name === ROOM_DATA_FILE ? dataBytes : e.data,
    level: (IMAGE_OR_MEDIA.test(e.name) ? 0 : 6) as 0 | 6,
  }));
  for (const img of addImages) out.push({ name: img.name, data: img.data, level: 0 });
  const addedToken = !files.has(ROOM_TOKEN_FILE);
  if (addedToken)
    out.push({ name: ROOM_TOKEN_FILE, data: new TextEncoder().encode(newRoomToken()), level: 6 });
  const bytes = zipFiles(out, { mtime });

  const [checkAfter, checkBefore] = await Promise.all([checkRoomZip(bytes), checkRoomZip(source)]);
  const old = new Set(checkBefore.problems.map(problemKey));
  return {
    bytes,
    items,
    addedImages: addImages.map((i) => i.name),
    originalItems: Object.keys(oldItems).length,
    originalFiles: entries.filter((e) => !e.name.endsWith('/')).length,
    addedToken,
    insertions: spliced.insertions,
    problems: checkAfter.problems.filter((p) => !old.has(problemKey(p))),
    preexisting: checkAfter.problems.filter((p) => old.has(problemKey(p))),
  };
}

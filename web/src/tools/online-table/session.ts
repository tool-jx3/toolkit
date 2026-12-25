/** 這一頁的狀態：在大廳、在門口、在房間裡。開房與加入的人用同一組動作（`act`、`talk`、`request`） */
import { create } from 'zustand';
import { askDice } from '@/core/bcdice';
import { unzipFiles, type ZipEntry, zipFiles, zipUncompressedSize } from '@/core/files';
import { newRoomBase, roomBase, type TurnServer } from '@/core/peer';
import { idbDel, idbEntries, idbGet, idbSetNow, toolDb } from '@/core/storage';
import { arrived, askAgain, assets, setAsker } from './files';
import { type Door, Guest, type Hello, type NoReason } from './guest';
import { Host } from './host';
import type { Ask, Fx } from './live';
import {
  DATA_VERSION,
  emptyTables,
  type Member,
  readTables,
  type SavedRoom,
  type Tables,
  TOOL_ID,
  usedAssets,
} from './model';
import type { Op } from './ops';
import type { Speech } from './say';

export type Phase = 'lobby' | 'door' | 'in';
interface Session {
  phase: Phase;
  host: boolean;
  tables: Tables;
  me: string;
  /** 邀請用的房號；網路那一邊準備好才有 */
  roomId: string;
  /** 開房的人：網路上的邀請能不能用 */
  net: 'wait' | 'ready' | 'off';
  /** 加入的人：門口的資訊、被擋下的原因、斷線 */
  door: Door | null;
  no: NoReason | null;
  lost: boolean;
  blocked: boolean;
  canUndo: boolean;
}
const idle = (): Session => ({
  phase: 'lobby',
  host: false,
  tables: emptyTables('', ''),
  me: '',
  roomId: '',
  net: 'wait',
  door: null,
  no: null,
  lost: false,
  blocked: false,
  canUndo: false,
});
export const useSession = create<Session>(idle);

let host: Host | null = null;
let guest: Guest | null = null;
let freeSeat: (() => void) | null = null;

/** 一閃而過的事件與錯誤訊息：畫面自己訂閱 */
type Listener<T> = (v: T) => void;
function channel<T>() {
  const all = new Set<Listener<T>>();
  return {
    emit: (v: T) => {
      for (const f of all) f(v);
    },
    on: (f: Listener<T>) => {
      all.add(f);
      return () => {
        all.delete(f);
      };
    },
  };
}
export const fxBus = channel<Fx>();
export const errorBus = channel<string>();

const db = () => toolDb(TOOL_ID);
const keyOf = (base: string) => `room:${base}`;

const dice = {
  roll: (system: string, command: string) => askDice((api) => api.roll(system, command)),
  table: (text: string) => askDice((api) => api.table(text)).then((r) => r?.text ?? null),
};

/* ---------- 我的房間（存在這個瀏覽器） ---------- */

export interface RoomCard {
  base: string;
  name: string;
  at: number;
  pieces: number;
  messages: number;
  size: number;
}
export async function listRooms(): Promise<RoomCard[]> {
  const rows = await idbEntries<SavedRoom>(db()).catch(() => []);
  return rows
    .filter(([k, r]) => String(k).startsWith('room:') && r?.tables?.meta)
    .map(([, r]) => ({
      base: r.base,
      name: r.tables.meta.room.name,
      at: r.at,
      pieces: Object.keys(r.tables.pieces ?? {}).length,
      messages: Object.keys(r.tables.messages ?? {}).length,
      size: Object.keys(r.tables.scenes ?? {}).length,
    }))
    .sort((a, b) => b.at - a.at);
}
export async function removeRoom(base: string): Promise<void> {
  await idbDel(keyOf(base), db());
  await sweep();
}
/** 清掉沒有房間在用的圖（以前加入別人的房間時收到的也在這裡） */
async function sweep(): Promise<void> {
  const rows = await idbEntries<SavedRoom>(db()).catch(() => []);
  const keep = rows.flatMap(([k, r]) =>
    String(k).startsWith('room:') && r?.tables ? usedAssets(r.tables) : [],
  );
  await assets.gcStale(keep).catch(() => []);
}
export const tidy = sweep;

const ROOM_JSON = 'room.json';
export async function packRoom(base: string): Promise<{ bytes: Uint8Array; name: string } | null> {
  if (host && roomBase(useSession.getState().roomId || base) === base) host.saveNow();
  const saved = await idbGet<SavedRoom>(keyOf(base), db());
  if (!saved) return null;
  const files = await assets.exportFiles(usedAssets(saved.tables));
  const entries: ZipEntry[] = [
    {
      name: ROOM_JSON,
      data: new TextEncoder().encode(
        JSON.stringify({
          format: 'trpg-toolkit:online-table',
          version: DATA_VERSION,
          tables: saved.tables,
        }),
      ),
    },
    ...files.map((f) => ({ name: `files/${f.name}`, data: f.data })),
  ];
  return { bytes: zipFiles(entries), name: saved.tables.meta.room.name };
}
/** 讀回房間檔：變成一間新的房間（邀請連結會不一樣） */
export async function unpackRoom(bytes: Uint8Array): Promise<string> {
  let files: ReturnType<typeof unzipFiles> = [];
  try {
    if (zipUncompressedSize(bytes) < 400 * 1024 * 1024) files = unzipFiles(bytes);
  } catch {
    /* 不是 ZIP：下面一起說 */
  }
  const raw = files.find((f) => f.name === ROOM_JSON)?.data;
  let tables: Tables | null = null;
  try {
    const v = JSON.parse(new TextDecoder().decode(raw)) as { format?: string; tables?: unknown };
    if (v.format === 'trpg-toolkit:online-table') tables = readTables(v.tables);
  } catch {
    /* 下面一起說 */
  }
  if (!tables) throw new Error('這不是線上跑團桌的房間檔');
  for (const { name, data } of files) {
    const m = /^files\/([0-9a-f]{8,64})\.(\w+)$/.exec(name);
    if (m) await assets.put(m[1]!, new Blob([new Uint8Array(data)], { type: typeOf(m[2]!) }));
  }
  const base = newRoomBase();
  await store({ v: DATA_VERSION, base, seats: {}, lock: '', tables, at: Date.now() });
  return base;
}
const typeOf = (ext: string): string =>
  ({
    png: 'image/png',
    jpg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    avif: 'image/avif',
    mp3: 'audio/mpeg',
    ogg: 'audio/ogg',
    wav: 'audio/wav',
    m4a: 'audio/mp4',
  })[ext] ?? 'image/png';

export const useSave = create<{ at: number; error: string }>(() => ({ at: 0, error: '' }));
let writing: Promise<void> = Promise.resolve();
function store(room: SavedRoom): Promise<void> {
  writing = writing
    .catch(() => {})
    .then(() => idbSetNow(keyOf(room.base), room, db()))
    .then(
      () => useSave.setState({ at: room.at, error: '' }),
      () => useSave.setState({ error: '這個瀏覽器存不下房間，請先存成房間檔' }),
    );
  return writing;
}

/* ---------- 開房 ---------- */

export interface OpenOptions {
  me: { name: string; color: string };
  turn?: TurnServer[];
}
export async function createRoom(
  tables: Tables,
  options: OpenOptions & { pass: string },
): Promise<void> {
  const base = newRoomBase();
  await store({ v: DATA_VERSION, base, seats: {}, lock: '', tables, at: Date.now() });
  await openSaved(base, options);
  if (options.pass) await host?.setLock(options.pass);
}
/** 打開存著的房間 */
export async function openSaved(base: string, { me, turn }: OpenOptions): Promise<void> {
  const raw = await idbGet<SavedRoom>(keyOf(base), db());
  const tables = raw && readTables(raw.tables);
  if (!raw || !tables) throw new Error('這間房間讀不出來');
  leave(false);
  if (!(await holdLock(`${TOOL_ID}:host:${base}`)))
    throw new Error('這間房間已經在另一個分頁打開了');
  useSession.setState({ ...idle(), phase: 'in', host: true, tables, roomId: base });
  host = new Host(
    {
      ...raw,
      tables,
      seats: { ...raw.seats },
      lock: String(raw.lock ?? ''),
      banned: [...(raw.banned ?? [])],
    },
    me,
    { files: assets, dice, turn },
    {
      onTables: (t) => useSession.setState({ tables: t, canUndo: host?.canUndo ?? false }),
      onFx: fxBus.emit,
      onSave: (r) => void store(r),
      onAsset: arrived,
      onRefused: errorBus.emit,
    },
  );
  const mine = host;
  useSession.setState({ me: mine.me });
  mine.roomId.then(
    (roomId) => {
      if (host === mine) useSession.setState({ roomId, net: 'ready' });
    },
    () => {
      if (host === mine) useSession.setState({ roomId: base, net: 'off' });
    },
  );
}

/** 搶一個位子（同一間房間、同一個瀏覽器）；放開之前別的分頁拿不到 */
async function holdLock(name: string): Promise<boolean> {
  if (!navigator.locks) return true;
  return new Promise((resolve) => {
    void navigator.locks
      .request(name, { ifAvailable: true }, (lock) => {
        if (!lock) {
          resolve(false);
          return undefined;
        }
        resolve(true);
        return new Promise<void>((done) => {
          const before = freeSeat;
          freeSeat = () => {
            before?.();
            done();
          };
        });
      })
      .catch(() => resolve(true));
  });
}

/* ---------- 加入 ---------- */

/** 走到門口：找到開房的人之後 `door` 才有值 */
export async function knock(roomId: string): Promise<void> {
  leave(false);
  useSession.setState({ ...idle(), phase: 'door', roomId });
  let seat = 0;
  while (seat < 9 && !(await holdLock(`${TOOL_ID}:seat:${roomBase(roomId)}:${seat}`))) seat += 1;
  if (useSession.getState().phase !== 'door' || useSession.getState().roomId !== roomId) return;
  const mine: Guest = new Guest(roomId, seat, assets, {
    onDoor: (door) => useSession.setState({ door, blocked: false }),
    onIn: (me, tables) => {
      useSession.setState({ phase: 'in', me, tables, no: null, lost: false, blocked: false });
      askAgain();
    },
    onTables: (tables) => useSession.setState({ tables }),
    onNo: (no) => {
      useSession.setState({ no, ...(no === 'kicked' ? { phase: 'door' } : {}) });
    },
    onFx: fxBus.emit,
    onError: errorBus.emit,
    onAsset: arrived,
    onLost: () => useSession.setState({ lost: true }),
    onBlocked: () => useSession.setState({ blocked: true }),
  });
  guest = mine;
  setAsker((ids) => mine.want(ids));
}
export function enter(hello: Hello): void {
  useSession.setState({ no: null });
  guest?.enter(hello);
}

/** 離開：開房的人離開等於關房（內容都存著） */
export function leave(reset = true): void {
  host?.close();
  guest?.close();
  host = null;
  guest = null;
  setAsker(() => {});
  freeSeat?.();
  freeSeat = null;
  if (reset) useSession.setState(idle());
}

/* ---------- 在房間裡做的事 ---------- */

export const act = (op: Op): void => (host ? host.send(op) : guest?.send(op));
export const talk = (s: Speech): void => (host ? host.speak(s) : guest?.speak(s));
export const request = (a: Partial<Ask> & Pick<Ask, 't'>): void => {
  const full: Ask = { x: 0, y: 0, to: '', id: '', text: '', seconds: 0, ...a };
  if (host) host.request(full);
  else guest?.request(full);
};
export const undo = (): void => {
  host?.undo();
  useSession.setState({ canUndo: host?.canUndo ?? false });
};
export const setPassword = (pass: string): Promise<void> | undefined => host?.setLock(pass);
export const hasPassword = (): boolean => host?.locked ?? false;
/** 請出去、不能再進來的有幾個人 */
export const outsideCount = (): number => host?.outside ?? 0;
export const forgive = (): void => host?.forgive();
export const saveNow = (): void => host?.saveNow();
/** 新放進來的圖：開房的人直接給在等的人，加入的人送給開房的人 */
export async function share(ref: string): Promise<void> {
  if (!ref.startsWith('a:')) return;
  if (host) host.fileReady(ref.slice(2));
  else await guest?.upload(ref.slice(2));
}

const NOBODY: Member = { id: '', name: '', color: '#8896a5', role: 'watch', online: false };
export const useMe = (): Member => useSession((s) => s.tables.members[s.me] ?? NOBODY);
export const useIsGm = (): boolean => useSession((s) => s.tables.members[s.me]?.role === 'gm');

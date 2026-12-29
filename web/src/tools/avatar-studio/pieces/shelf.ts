/** 使用者自己載入的髮型與服裝檔：存在這個瀏覽器裡，用到才打開。不進專案檔、備份與分享的連結。 */
import { create } from 'zustand';
import { asArray, asNumber, asRecord, asText } from '@/core/storage';
import { hasIndexedDb, idbDel, idbGet, idbSet, toolDb } from '@/core/storage/idb';
import type { Avatar } from '../avatar';
import { TOOL_ID } from '../model';
import { LOOKS, lookBytes, lookOf } from './builtin';
import { setLooks, setRaw } from './now';
import type { Raw } from './raw';
import type { Opened, Terms } from './read';

export interface Piece {
  id: string;
  name: string;
  faces: number;
  terms: Terms | null;
  /** 裡面有什麼（還沒打開也知道） */
  hair: boolean;
  wear: boolean;
}
/** saved＝存著還沒打開 */
export type PieceState = 'saved' | 'busy' | 'ready' | 'failed';
interface Shelf {
  list: Piece[];
  state: Record<string, PieceState>;
  /** 讀過瀏覽器裡的清單了：之後還找不到的檔案就是不在了 */
  known: boolean;
  /** 正在讀的檔名；'' ＝沒有 */
  reading: string;
  note: string;
}
export const useShelf = create<Shelf>(() => ({
  list: [],
  /* 內建的一直都在，不列在 list 裡 */
  state: Object.fromEntries(LOOKS.map((l) => [l.id, 'saved'])),
  known: false,
  reading: '',
  note: '',
}));
export const shelfNow = (): Shelf => useShelf.getState();
/** 這個角色身上正在用的、使用者自己載入的檔案（打開了的才算） */
export const wornPieces = (a: Pick<Avatar, 'own'>): Piece[] => {
  const ids = new Set([a.own.hair?.file, ...a.own.wear.map((w) => w.file)]);
  const { list, state } = shelfNow();
  return list.filter((p) => ids.has(p.id) && state[p.id] === 'ready');
};
export const isReady = (id: string): boolean => shelfNow().state[id] === 'ready';
const LIST = 'piece-list';
const key = (id: string) => `piece:${id}`;
const db = () => toolDb(TOOL_ID);
const mark = (id: string, s: PieceState) =>
  useShelf.setState((v) => ({ state: { ...v.state, [id]: s } }));

function pieceOf(raw: unknown): Piece[] {
  const r = asRecord(raw);
  const id = asText(r.id, '', 40);
  if (!/^[\w-]+$/.test(id)) return [];
  const t = r.terms ? asRecord(r.terms) : null;
  const words = (v: unknown) => asArray(v).flatMap((s) => (typeof s === 'string' ? [s] : []));
  return [
    {
      id,
      name: asText(r.name, '模型檔', 80),
      faces: asNumber(r.faces, 0, 0, 1e8),
      terms: t && {
        title: asText(t.title, '', 200),
        authors: words(t.authors),
        notes: words(t.notes),
        url: /^https?:\/\//.test(String(t.url)) ? String(t.url) : '',
      },
      hair: r.hair === true,
      wear: r.wear === true,
    },
  ];
}
const saveList = () => (hasIndexedDb() ? idbSet(LIST, shelfNow().list, db()) : Promise.reject());

let finding: Promise<void> | null = null;
/** 開頁時看看以前存了哪些 */
export function findPieces(): Promise<void> {
  finding ??= (async () => {
    const saved = hasIndexedDb() ? await idbGet<unknown>(LIST, db()).catch(() => null) : null;
    const list = asArray(saved).flatMap(pieceOf);
    useShelf.setState((v) => ({
      known: true,
      list: [...list, ...v.list],
      state: { ...Object.fromEntries(list.map((p) => [p.id, 'saved' as const])), ...v.state },
    }));
  })();
  return finding;
}
function open(id: string, o: Opened): void {
  setRaw(id, o.raw);
  setLooks(id, o.looks);
  mark(id, 'ready');
}
/** 用到了才打開；again＝上次失敗的再試一次 */
export async function openPiece(id: string, again = false): Promise<void> {
  const now = shelfNow().state[id];
  if (now !== 'saved' && !(again && now === 'failed')) return;
  mark(id, 'busy');
  try {
    const bytes = lookOf(id) ? await lookBytes(id) : await idbGet<Uint8Array>(key(id), db());
    if (!bytes) throw new Error('missing');
    const { openPieces } = await import('./read');
    open(id, await openPieces(bytes, id));
  } catch {
    mark(id, 'failed');
  }
}
const bare = (raw: Raw) => !raw.joints.length;
/** 使用者選了檔案；讀不了回傳 null（原因在 note） */
export async function takePiece(file: File): Promise<{ piece: Piece; raw: Raw } | null> {
  await findPieces();
  useShelf.setState({ reading: file.name, note: '' });
  /* 先畫一次「正在讀」再開始算 */
  await new Promise((r) => setTimeout(r, 30));
  const { readPieces, MOST_FACES, ModelFileError } = await import('./read');
  try {
    const id = `m${crypto.randomUUID().slice(0, 12)}`;
    const o = await readPieces(file, id);
    const use = o.raw.parts.filter((p) => p.kind !== 'body');
    const faces = use.reduce((s, p) => s + p.faces, 0);
    if (!faces) throw new ModelFileError('這個檔案裡只有身體，沒有頭髮或衣服。');
    if (faces > MOST_FACES)
      throw new ModelFileError(
        `這個檔案有 ${Math.round(faces / 10_000)} 萬面，太多了，最多 ${MOST_FACES / 10_000} 萬面。請選面數少一點的版本。`,
      );
    const piece: Piece = {
      id,
      name: (o.terms?.title || file.name.replace(/\.[^.]+$/, '')).slice(0, 80),
      faces,
      terms: o.terms,
      hair: bare(o.raw) || use.some((p) => p.kind === 'hair'),
      wear: bare(o.raw) || use.some((p) => p.kind === 'wear'),
    };
    open(id, o);
    useShelf.setState((v) => ({ list: [...v.list, piece], reading: '' }));
    /* 存不下（空間不夠、無痕模式）還是可以用，只是下次要再載入 */
    const kept = await (hasIndexedDb() ? idbSet(key(id), o.bytes, db()) : Promise.reject())
      .then(saveList)
      .then(
        () => true,
        () => false,
      );
    if (!kept) useShelf.setState({ note: '這個瀏覽器存不下這個檔案，下次開頁要再載入一次。' });
    return { piece, raw: o.raw };
  } catch (e) {
    useShelf.setState({
      reading: '',
      note: e instanceof ModelFileError ? e.message : '這個檔案打不開。',
    });
    return null;
  }
}
export async function dropPiece(id: string): Promise<void> {
  useShelf.setState((v) => {
    const { [id]: _, ...state } = v.state;
    return { list: v.list.filter((p) => p.id !== id), state };
  });
  setRaw(id, null);
  setLooks(id, null);
  await idbDel(key(id), db()).catch(() => undefined);
  await saveList().catch(() => undefined);
}

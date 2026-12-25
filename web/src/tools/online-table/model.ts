/**
 * 線上跑團桌的資料。
 *
 * 一間房間是好幾張「表」（`Tables`），每張表是「代號 → 一筆」。開房的人的瀏覽器有完整的一份，
 * 每次有改動就把改到的那幾筆、照每個人看得到的樣子（view.ts）送出去。
 *
 * 收到的東西都是別人送來的，一律經過這裡的 schema：缺的補預設、數字夾在範圍裡、文字截到上限。
 */
import { contrastRatio } from '@/core/color';
import { type Schema, sh } from '@/core/share';

export const TOOL_ID = 'online-table';
export const DATA_VERSION = 1;
/** 對話的格式版本：兩邊的網頁版本差太多時請對方重新整理 */
export const WIRE_VERSION = 1;

export const MAX_COLS = 60;
export const MAX_ROWS = 60;
export const MAX_PIECES = 200;
export const MAX_ITEMS = 300;
export const MAX_MESSAGES = 3000;
export const MAX_TEXT = 4000;
export const MAX_MEMBERS = 20;

export type Role = 'gm' | 'player' | 'watch';

/* ---------- 每張表的一筆 ---------- */

const text = (maxLength: number, fallback = '') => sh.string({ default: fallback, maxLength });
const int = (min: number, max: number, fallback: number) =>
  sh.number({ min, max, default: fallback, int: true });
const dec = (min: number, max: number, fallback: number) =>
  sh.number({ min, max, default: fallback });
/** 圖：空字串＝沒有、`a:<資產代號>`、`map:<內建地圖>`。不收外部網址（開圖的人的 IP 會被別人的網站看到） */
export const imageRef: Schema<string> = {
  fallback: '',
  parse: (v) => (typeof v === 'string' && /^(a:[0-9a-f]{8,64}|map:[a-z]{1,20})$/.test(v) ? v : ''),
};
const position = { x: dec(-100, 160, 0), y: dec(-100, 160, 0) };

export interface Stat {
  name: string;
  now: number;
  /** 沒有上限時 null */
  max: number | null;
}
const statSchema: Schema<Stat> = sh.object({
  name: text(20),
  now: dec(-999999, 999999, 0),
  max: sh.nullable(dec(-999999, 999999, 0)),
});
const pairSchema = sh.object({ name: text(40), value: text(400) });
const faceSchema = sh.object({ label: text(20), image: imageRef });

export const PLACES = ['board', 'wait', 'grave'] as const;
export type Place = (typeof PLACES)[number];

/** 一筆 schema：`w`＝寫入時檢查的欄位（代號另外管） */
const pieceShape = {
  name: text(40, '棋子'),
  image: imageRef,
  /** 立繪：空的時候用棋子的圖 */
  stand: imageRef,
  /** 立繪站在哪裡：1 最左～12 最右；0＝不顯示 */
  spot: int(0, 12, 2),
  faces: sh.array(faceSchema, { default: [], maxItems: 30 }),
  /** 目前的差分（空＝原本的圖） */
  face: text(20),
  color: sh.color('#3b82c4'),
  ...position,
  size: dec(0.25, 12, 1),
  rot: dec(-360, 360, 0),
  /** 重疊時誰在上面 */
  z: int(0, 1_000_000, 0),
  /** null＝不列入先攻表 */
  init: sh.nullable(dec(-9999, 9999, 0)),
  /** 同分時比這個；「幫大家擲先攻」時加上去 */
  mod: dec(-9999, 9999, 0),
  stats: sh.array(statSchema, { default: [], maxItems: 20 }),
  params: sh.array(pairSchema, { default: [], maxItems: 200 }),
  marks: sh.array(text(16), { default: [], maxItems: 12 }),
  note: text(4000),
  /** 聊天面板（一行一個指令） */
  palette: text(20000),
  /** 誰的棋子；空＝大家的 */
  owner: text(40),
  hidden: sh.boolean(false),
  /** 數值只有 GM 與擁有者看得到 */
  shy: sh.boolean(false),
  locked: sh.boolean(false),
  place: sh.oneOf(PLACES),
};
export const AREA_SHAPES = ['circle', 'square', 'cone', 'line', 'diamond'] as const;
export type AreaShape = (typeof AREA_SHAPES)[number];
const areaShape = {
  name: text(40),
  shape: sh.oneOf(AREA_SHAPES),
  color: sh.color('#d9534f'),
  ...position,
  /** 半徑、邊長的一半、錐形與直線的長度（格） */
  size: dec(0.5, 40, 3),
  /** 直線的寬（格） */
  wide: dec(0.25, 20, 1),
  rot: dec(-360, 360, 0),
  /** 還剩幾輪；0＝一直都在 */
  rounds: int(0, 999, 0),
  owner: text(40),
};
const coverShape = {
  name: text(40),
  color: sh.color('#30343c'),
  ...position,
  w: dec(0.25, 60, 4),
  h: dec(0.25, 60, 3),
  /** 立體時的高度（格）；0＝平的 */
  tall: dec(0, 12, 0),
  /** 遮罩蓋在棋子上面（玩家看不到底下）；不是遮罩就是箱子、牆，畫在棋子下面 */
  mask: sh.boolean(true),
  open: sh.boolean(false),
};
const noteShape = {
  text: text(1000),
  back: text(1000),
  image: imageRef,
  color: sh.color('#fff1b8'),
  ...position,
  w: dec(0.5, 30, 3),
  h: dec(0.5, 30, 2),
  z: int(0, 1_000_000, 0),
  /** 翻開；沒翻開時玩家只看得到「有一張牌子」 */
  open: sh.boolean(true),
  /** 只有 GM 看得到 */
  hidden: sh.boolean(false),
  owner: text(40),
};
const lineShape = {
  color: sh.color('#d9534f'),
  width: dec(0.02, 2, 0.12),
  /** x,y,x,y…（格） */
  pts: sh.array(dec(-100, 160, 0), { default: [], maxItems: 1200 }),
  owner: text(40),
};
const memoShape = {
  title: text(60, '筆記'),
  text: text(20000),
  /** 'all'＝大家、'gm'＝只有 GM，其他是能看的人的代號 */
  share: sh.array(text(40), { default: ['all'], maxItems: 30 }),
  /** 大家都可以改 */
  free: sh.boolean(false),
  owner: text(40),
  at: dec(0, 1e15, 0),
};
export const CUTIN_SPOTS = ['full', 'center', 'left', 'right', 'bottom'] as const;
const cutinShape = {
  name: text(40, '切入'),
  image: imageRef,
  text: text(200),
  /** 音檔（資產代號） */
  sound: imageRef,
  volume: int(0, 100, 60),
  seconds: dec(0.5, 60, 4),
  spot: sh.oneOf(CUTIN_SPOTS),
  /** 發言的結尾是這幾個字時自動播 */
  cue: text(60),
};
const tabShape = {
  name: text(20, '分頁'),
  order: int(0, 999, 0),
  /** 觀眾可以在這裡說話 */
  open: sh.boolean(false),
};
const deckShape = {
  name: text(40, '牌組'),
  color: sh.color('#2f5d8a'),
  /** 還沒抽的牌（最後一張在最上面）；只有開房的瀏覽器有 */
  pile: sh.array(text(300), { default: [], maxItems: 600 }),
  /** 還剩幾張 */
  left: int(0, 600, 0),
  /** 用過的 */
  used: sh.array(text(300), { default: [], maxItems: 600 }),
};
const cardShape = {
  deck: text(40),
  text: text(300),
  color: sh.color('#2f5d8a'),
  /** 在誰手上；空＝在桌上 */
  hand: text(40),
  open: sh.boolean(false),
  ...position,
  rot: dec(-360, 360, 0),
  z: int(0, 1_000_000, 0),
};
const tableShape = {
  name: text(40, '自訂表'),
  /** 指令，例如「天氣」：打「天氣」就會擲 */
  cmd: text(20),
  text: text(20000),
};
const sceneShape = {
  name: text(40, '場景'),
  /** 地圖、遮罩、範圍、牌子、畫的線（JSON） */
  data: text(2_000_000),
  /** 連同棋子的位置 */
  pieces: sh.boolean(false),
};
const mapShape = {
  image: imageRef,
  cols: int(3, MAX_COLS, 24),
  rows: int(3, MAX_ROWS, 16),
  grid: sh.boolean(true),
  coords: sh.boolean(true),
  gridColor: sh.color('#ffffff'),
  /** 桌子（地圖外面）的顏色 */
  back: sh.color('#6d7a8a'),
};
const roomShape = {
  name: text(40, '跑團房間'),
  system: text(80, 'DiceBot'),
  /** 玩家可以動所有的棋子（關掉時只能動自己的） */
  freePieces: sh.boolean(true),
  /** 玩家可以加棋子、範圍、牌子、畫線 */
  freeAdd: sh.boolean(true),
  /** 觀眾可以進來 */
  watch: sh.boolean(true),
  /** 一格幾公尺（量距離用） */
  unit: dec(0.1, 1000, 1.5),
  unitName: text(8, 'm'),
};
const turnShape = {
  round: int(0, 9999, 0),
  /** 輪到哪個棋子 */
  who: text(40),
};
const bgmShape = {
  sound: imageRef,
  name: text(80),
  volume: int(0, 100, 40),
  playing: sh.boolean(false),
};

type Shape = Record<string, Schema<unknown>>;
type Of<S extends Shape> = { [K in keyof S]: S[K] extends Schema<infer T> ? T : never };
type Row<S extends Shape> = { id: string } & Of<S>;

export type Piece = Row<typeof pieceShape>;
export type Area = Row<typeof areaShape>;
export type Cover = Row<typeof coverShape>;
export type Note = Row<typeof noteShape>;
export type Line = Row<typeof lineShape>;
export type Memo = Row<typeof memoShape>;
export type Cutin = Row<typeof cutinShape>;
export type Tab = Row<typeof tabShape>;
export type Deck = Row<typeof deckShape>;
export type Card = Row<typeof cardShape>;
export type DiceTable = Row<typeof tableShape>;
export type SceneRow = Row<typeof sceneShape>;
export type MapInfo = Of<typeof mapShape>;
export type RoomInfo = Of<typeof roomShape>;
export type TurnInfo = Of<typeof turnShape>;
export type BgmInfo = Of<typeof bgmShape>;

export interface Member {
  id: string;
  name: string;
  color: string;
  role: Role;
  online: boolean;
}
export interface DiceFace {
  sides: number;
  value: number;
}
export type Outcome = 'critical' | 'success' | 'failure' | 'fumble' | 'plain';
export interface Message {
  id: string;
  n: number;
  at: number;
  tab: string;
  /** 誰說的（代號）；系統訊息是空的 */
  by: string;
  name: string;
  color: string;
  image: string;
  /** 立繪站在哪裡（0＝不顯示） */
  spot: number;
  text: string;
  /** 密語的對象；空＝大家 */
  to: string[];
  dice: { text: string; outcome: Outcome; faces: DiceFace[] } | null;
  /** 祕密擲骰：GM 與擲的人以外看不到結果 */
  secret: boolean;
  /** 這一份是遮起來的樣子（不是本人） */
  masked: boolean;
}
export interface Vote {
  id: string;
  by: string;
  /** 空＝點名 */
  question: string;
  options: string[];
  /** 誰選了第幾個 */
  answers: Record<string, number>;
  at: number;
}
export interface Meta {
  room: { id: 'room' } & RoomInfo;
  map: { id: 'map' } & MapInfo;
  turn: { id: 'turn' } & TurnInfo;
  bgm: { id: 'bgm' } & BgmInfo;
  vote: { id: 'vote'; now: Vote | null };
}

export interface Tables {
  meta: Meta;
  members: Record<string, Member>;
  tabs: Record<string, Tab>;
  messages: Record<string, Message>;
  pieces: Record<string, Piece>;
  areas: Record<string, Area>;
  covers: Record<string, Cover>;
  notes: Record<string, Note>;
  lines: Record<string, Line>;
  memos: Record<string, Memo>;
  cutins: Record<string, Cutin>;
  decks: Record<string, Deck>;
  cards: Record<string, Card>;
  dice: Record<string, DiceTable>;
  scenes: Record<string, SceneRow>;
}
export type TableName = keyof Tables;
export const TABLE_NAMES: readonly TableName[] = [
  'meta',
  'members',
  'tabs',
  'messages',
  'pieces',
  'areas',
  'covers',
  'notes',
  'lines',
  'memos',
  'cutins',
  'decks',
  'cards',
  'dice',
  'scenes',
];

/** 可以直接新增、修改、刪除一筆的表 */
export const EDITABLE = {
  tabs: tabShape,
  pieces: pieceShape,
  areas: areaShape,
  covers: coverShape,
  notes: noteShape,
  lines: lineShape,
  memos: memoShape,
  cutins: cutinShape,
  dice: tableShape,
} as const satisfies Partial<Record<TableName, Shape>>;
export type EditableName = keyof typeof EDITABLE;
export const isEditable = (v: unknown): v is EditableName =>
  typeof v === 'string' && Object.hasOwn(EDITABLE, v);
const META_SHAPES = { room: roomShape, map: mapShape, turn: turnShape, bgm: bgmShape } as const;
export type MetaName = keyof typeof META_SHAPES;
export const isMetaName = (v: unknown): v is MetaName =>
  typeof v === 'string' && Object.hasOwn(META_SHAPES, v);

const record = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** 一筆的代號：英數字、底線、連字號 */
export const isId = (v: unknown): v is string =>
  typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && v !== '__proto__' && v !== 'constructor';

const parseShape = <S extends Shape>(shape: S, v: unknown): Of<S> =>
  sh.object(shape).parse(v) as Of<S>;

/** 整筆整理（缺的補預設） */
export function readRow<K extends EditableName>(
  table: K,
  id: string,
  v: unknown,
): Tables[K][string] {
  return { id, ...parseShape(EDITABLE[table], v) } as Tables[K][string];
}
/** 只整理有給的欄位（修改時用；不認得的欄位丟掉） */
export function readPatch(table: EditableName, v: unknown): Record<string, unknown> {
  return patchOf(EDITABLE[table], v);
}
export function readMetaPatch(name: MetaName, v: unknown): Record<string, unknown> {
  return patchOf(META_SHAPES[name], v);
}
function patchOf(shape: Shape, v: unknown): Record<string, unknown> {
  const src = record(v);
  const out: Record<string, unknown> = {};
  for (const [k, s] of Object.entries(shape)) if (Object.hasOwn(src, k)) out[k] = s.parse(src[k]);
  return out;
}

export const emptyPiece = (): Omit<Piece, 'id'> => parseShape(pieceShape, {});
export const blank = <K extends EditableName>(table: K): Omit<Tables[K][string], 'id'> =>
  parseShape(EDITABLE[table] as Shape, {}) as unknown as Omit<Tables[K][string], 'id'>;

export const MAIN_TAB = 'main';

export function emptyTables(name: string, system: string): Tables {
  return {
    meta: {
      room: { id: 'room', ...parseShape(roomShape, { name, system }) },
      map: { id: 'map', ...parseShape(mapShape, { image: 'map:meadow' }) },
      turn: { id: 'turn', ...parseShape(turnShape, {}) },
      bgm: { id: 'bgm', ...parseShape(bgmShape, {}) },
      vote: { id: 'vote', now: null },
    },
    members: {},
    tabs: {
      [MAIN_TAB]: { id: MAIN_TAB, name: '主要', order: 0, open: false },
      chat: { id: 'chat', name: '閒聊', order: 1, open: true },
    },
    messages: {},
    pieces: {},
    areas: {},
    covers: {},
    notes: {},
    lines: {},
    memos: {},
    cutins: {},
    decks: {},
    cards: {},
    dice: {},
    scenes: {},
  };
}

/* ---------- 存檔 ---------- */

/** 一間存著的房間（只在開房的人的瀏覽器） */
export interface SavedRoom {
  v: number;
  /** 房名（邀請連結 `~` 前面那一段） */
  base: string;
  /** 誰坐哪個位子：身分代號 → 成員代號 */
  seats: Record<string, string>;
  /** 密碼的雜湊；空＝沒有密碼 */
  lock: string;
  /** 請出去、不能再進來的人：身分代號（以前存的房間沒有） */
  banned?: string[];
  tables: Tables;
  at: number;
}

const messageSchema = sh.object({
  n: int(0, 1e9, 0),
  at: dec(0, 1e15, 0),
  tab: text(40, MAIN_TAB),
  by: text(40),
  name: text(40),
  color: sh.color('#8896a5'),
  image: imageRef,
  spot: int(0, 12, 0),
  text: text(MAX_TEXT),
  to: sh.array(text(40), { default: [], maxItems: 30 }),
  secret: sh.boolean(false),
  masked: sh.boolean(false),
});
const diceSchema = sh.object({
  text: text(4000),
  outcome: sh.oneOf<Outcome>(['plain', 'critical', 'success', 'failure', 'fumble']),
  faces: sh.array(sh.object({ sides: int(1, 10000, 6), value: int(-10000, 10000, 1) }), {
    default: [],
    maxItems: 200,
  }),
});
export function readMessage(id: string, v: unknown): Message {
  const r = record(v);
  return {
    id,
    ...messageSchema.parse(v),
    dice: r.dice ? diceSchema.parse(r.dice) : null,
  };
}
const memberSchema = sh.object({
  name: text(20, '玩家'),
  color: sh.color('#3b82c4'),
  role: sh.oneOf<Role>(['player', 'gm', 'watch']),
});
export const readMember = (id: string, v: unknown): Member => ({
  id,
  ...memberSchema.parse(v),
  online: false,
});

/** 讀回一間房間（自己的存檔、別人給的房間檔都經過這裡）；看不懂時 null */
export function readTables(v: unknown): Tables | null {
  const src = record(v);
  if (!src.meta) return null;
  const meta = record(src.meta);
  const out = emptyTables('', '');
  for (const name of ['room', 'map', 'turn', 'bgm'] as const)
    Object.assign(out.meta[name], parseShape(META_SHAPES[name], meta[name]));
  const rows = <T>(name: TableName, max: number, read: (id: string, row: unknown) => T) =>
    Object.fromEntries(
      Object.entries(record(src[name]))
        .filter(([id]) => isId(id))
        .slice(-max)
        .map(([id, row]) => [id, read(id, row)]),
    );
  for (const name of Object.keys(EDITABLE) as EditableName[])
    Object.assign(out, { [name]: rows(name, MAX_ITEMS, (id, row) => readRow(name, id, row)) });
  if (!out.tabs[MAIN_TAB])
    out.tabs[MAIN_TAB] = { id: MAIN_TAB, name: '主要', order: 0, open: false };
  out.members = rows('members', 200, readMember);
  out.messages = rows('messages', MAX_MESSAGES, readMessage);
  out.decks = rows('decks', 30, (id, row) => ({ id, ...parseShape(deckShape, row) }));
  out.cards = rows('cards', 600, (id, row) => ({ id, ...parseShape(cardShape, row) }));
  out.scenes = rows('scenes', 60, (id, row) => ({ id, ...parseShape(sceneShape, row) }));
  return out;
}

/* ---------- 共用的小計算 ---------- */

/** 放在代表色上的大字：白色看得清楚（3:1）就用白色 */
export const inkOn = (color: string): string =>
  contrastRatio('#ffffff', color) >= 3 ? '#ffffff' : '#000000';

/** 棋子現在的圖（照差分） */
export const pieceImage = (p: Pick<Piece, 'image' | 'face' | 'faces'>): string =>
  (p.face ? p.faces.find((f) => f.label === p.face)?.image : '') || p.image;
/** 說話時的立繪 */
export const standImage = (p: Piece, face = p.face): string =>
  (face ? p.faces.find((f) => f.label === face)?.image : '') || p.stand || p.image;

/** 先攻順序：先攻大的先，同分比修正，再同分照名字 */
export function initOrder(pieces: Record<string, Piece>): Piece[] {
  return Object.values(pieces)
    .filter((p) => p.init !== null && p.place === 'board')
    .sort(
      (a, b) =>
        (b.init ?? 0) - (a.init ?? 0) ||
        b.mod - a.mod ||
        a.name.localeCompare(b.name, 'zh-Hant') ||
        (a.id < b.id ? -1 : 1),
    );
}

/** 房間裡用到的圖與音檔（資產代號） */
export function usedAssets(t: Tables): string[] {
  const out = new Set<string>();
  const walk = (v: unknown) => {
    if (typeof v === 'string') {
      if (v.startsWith('a:')) out.add(v.slice(2));
      else if (v.length > 40 && v.includes('"a:'))
        for (const m of v.matchAll(/"a:([0-9a-f]{8,64})"/g)) out.add(m[1]!);
    } else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  for (const name of TABLE_NAMES) if (name !== 'members') walk(t[name]);
  return [...out];
}

/** 指令裡的 {名稱} 換成棋子的數值與參數（換出來的值裡還有 {名稱} 時最多換 5 層） */
export function fillValues(source: string, p: Piece | null): string {
  if (!p || !source.includes('{')) return source;
  const values = new Map<string, string>();
  for (const v of p.params) values.set(v.name, v.value);
  for (const s of p.stats) {
    values.set(s.name, String(s.now));
    if (s.max !== null) values.set(`${s.name}上限`, String(s.max));
  }
  let out = source;
  for (let i = 0; i < 5; i++) {
    const next = out.replace(
      /\{([^{}\n]{1,40})\}/g,
      (all, k: string) => values.get(k.trim()) ?? all,
    );
    if (next === out || next.length > MAX_TEXT) break;
    out = next;
  }
  return out;
}

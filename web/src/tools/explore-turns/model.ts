/**
 * 探索回合與隨機遭遇的資料（規格 3.8）：回合與遊戲時間、紀錄、目前的遭遇、遭遇表、計時器、隊伍、設定。
 * 讀存檔與專案檔時一律經過 `sanitizeData`（看不懂的丟掉、數值夾在範圍裡、重複的 id 換新的）。
 */
import { type CompareOp, readDice } from './dice';
import { EXAMPLE_TABLES, SCENES } from './examples';
import { S } from './strings';

export const TOOL_ID = 'explore-turns';
export const DATA_VERSION = 1;

export const LIMITS = {
  tables: 30,
  rows: 100,
  log: 500,
  timers: 12,
  party: 8,
  tableName: 40,
  tableDice: 30,
  rowName: 60,
  roll: 20,
  count: 20,
  note: 200,
  detail: 2000,
  cr: 10,
  hp: [1, 99999] as const,
  ac: [0, 99] as const,
  every: [1, 99] as const,
  track: [2, 24] as const,
  day: [1, 9999] as const,
  checkDice: 40,
  timerName: 20,
  /** 真實時間的計時器：1 秒～24 小時（毫秒） */
  realMs: [1000, 24 * 3600 * 1000] as const,
  /** 遊戲時間的計時器：1 分～30 天（分） */
  gameMin: [1, 30 * 1440] as const,
  playerName: 20,
  /** 讀入遭遇表的檔案大小上限（照原作 1 MB） */
  fileBytes: 1_000_000,
} as const;

export type TurnUnit = 'min' | 'hour' | 'day';
export const UNIT_MINUTES: Readonly<Record<TurnUnit, number>> = { min: 1, hour: 60, day: 1440 };
/** 回合長度的範圍（依單位） */
export const TURN_RANGE: Readonly<Record<TurnUnit, readonly [number, number]>> = {
  min: [1, 1440],
  hour: [1, 168],
  day: [1, 7],
};

export interface Settings {
  /** 一回合幾分鐘（遊戲時間） */
  turnMinutes: number;
  /** 回合長度用什麼單位輸入 */
  turnUnit: TurnUnit;
  /** 時間軌一段幾回合 */
  track: number;
  /** 開始的時刻：第幾天、當天第幾分鐘（0～1439） */
  startDay: number;
  startMinute: number;
  /** 每幾回合做一次遭遇檢定 */
  every: number;
  /** 檢定的骰子（整理後的算式） */
  checkDice: string;
  op: CompareOp;
  target: number;
  /** 遭遇處理完之前不能推進 */
  lock: boolean;
  /** 擲骰的演出（跳動的數字） */
  anim: boolean;
  /** 5e 的 XP 分配 */
  xp: boolean;
}

export interface Row {
  id: string;
  /** 骰值（`5`、`2-3`；平均抽一列的表不看） */
  roll: string;
  name: string;
  /** 數量（空白＝1；可以寫算式） */
  count: string;
  /** 描述（一行） */
  note: string;
  /** 細節（可以換行） */
  detail: string;
  /** 挑戰等級（5e 的 XP 用；空白＝沒有） */
  cr: string;
  hp: number | null;
  ac: number | null;
}

export interface Table {
  id: string;
  name: string;
  /** 骰子：空白＝每列機率相同；`D66`；算式 */
  dice: string;
  rows: Row[];
}

export type EncState = 'open' | 'done' | 'defeated' | 'skipped';

/** 擊敗時分配的 XP；`players` 是分配前的經驗值與等級（撤回時照這個還原） */
export interface XpAward {
  total: number;
  each: number;
  players: { id: string; xp: number; level: number }[];
}

/** 抽到的遭遇（抽到當時的內容；之後改表不影響紀錄） */
export interface Encounter {
  tableId: string;
  /** 抽到的列（表是空的時空字串） */
  rowId: string;
  tableName: string;
  /** 表的骰子（平均抽一列時空字串） */
  tableDice: string;
  /** 表的骰值（平均抽一列時 null） */
  roll: number | null;
  rollDetail: string;
  /** 表裡沒有這個骰值，改成隨機一列 */
  missed: boolean;
  /** 表是空的（沒有任何一列） */
  noRow: boolean;
  name: string;
  note: string;
  detail: string;
  cr: string;
  hp: number | null;
  ac: number | null;
  count: number;
  /** 數量的算式（只有常數時 null） */
  countExpr: string | null;
  countDetail: string;
  state: EncState;
  xp: XpAward | null;
}

export interface CheckRoll {
  dice: string;
  value: number;
  detail: string;
  op: CompareOp;
  target: number;
  hit: boolean;
}

export interface Entry {
  id: string;
  /** turn＝推進一回合；check＝只檢定（不推進時間） */
  kind: 'turn' | 'check';
  /** 這一筆之後是第幾回合 */
  turn: number;
  /** 這一筆之後經過幾分鐘（遊戲時間） */
  minute: number;
  /** 推進了幾分鐘（只檢定時 0） */
  len: number;
  /** 這一回合的檢定（不是檢定的回合時 null） */
  check: CheckRoll | null;
  enc: Encounter | null;
  /** 這一回合結束的計時器（名稱） */
  ended: string[];
  /** 推進時一起結束的、還沒處理完的遭遇（紀錄的 id；撤回時重新打開） */
  closed: string | null;
}

export type TimerMode = 'real' | 'game';

/**
 * 計時器。real：`total`、`left` 是毫秒，跑的時候 `endsAt` 是結束的時刻（Date.now()）；
 * game：`total`、`left` 是遊戲時間的分鐘，跑的時候 `endsAt` 是結束時的「經過分鐘」。
 */
export interface Timer {
  id: string;
  name: string;
  mode: TimerMode;
  total: number;
  left: number;
  endsAt: number | null;
}

export interface Player {
  id: string;
  name: string;
  level: number;
  xp: number;
}

export interface ExploreData {
  turn: number;
  /** 經過幾分鐘（遊戲時間） */
  minute: number;
  /** 紀錄（舊的在前） */
  log: Entry[];
  /** 還沒處理完的遭遇（紀錄的 id） */
  pending: string | null;
  tables: Table[];
  /** 目前用的遭遇表 */
  active: string;
  timers: Timer[];
  party: Player[];
  settings: Settings;
}

/* ---------- 小工具 ---------- */

let seq = 0;
/** 新的 id（`r-1a2b3c4d`） */
export function newId(prefix: string): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) {
    const b = new Uint32Array(1);
    c.getRandomValues(b);
    return `${prefix}-${b[0].toString(16).padStart(8, '0')}`;
  }
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}${seq}`;
}

export const cut = (s: unknown, n: number): string =>
  typeof s === 'string' ? Array.from(s).slice(0, n).join('') : '';

const clampInt = (v: unknown, lo: number, hi: number, d: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d;

const intOrNull = (v: unknown, [lo, hi]: readonly [number, number]): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : null;

const boolOr = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);

const obj = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/* ---------- 預設值 ---------- */

export const DEFAULT_SETTINGS: Settings = {
  turnMinutes: 10,
  turnUnit: 'min',
  track: 6,
  startDay: 1,
  startMinute: 8 * 60,
  every: 1,
  checkDice: '1D100',
  op: 'le',
  target: 35,
  lock: true,
  anim: true,
  xp: false,
};

export function blankRow(roll = ''): Row {
  return {
    id: newId('r'),
    roll,
    name: '',
    count: '',
    note: '',
    detail: '',
    cr: '',
    hp: null,
    ac: null,
  };
}

/** 範例的遭遇表（id 固定，「加回範例的表」用 id 判斷有沒有） */
export function exampleTables(): Table[] {
  return EXAMPLE_TABLES.map((t) => ({
    id: t.id,
    name: t.name,
    dice: t.dice,
    rows: t.rows.map((r, i) => ({
      id: `${t.id}-${i + 1}`,
      roll: r.roll,
      name: r.name,
      count: r.count ?? '',
      note: r.note,
      detail: r.detail ?? '',
      cr: r.cr ?? '',
      hp: r.hp ?? null,
      ac: r.ac ?? null,
    })),
  }));
}

export const newPlayer = (i: number): Player => ({
  id: newId('p'),
  name: S.xp.defaultName(i + 1),
  level: 1,
  xp: 0,
});

/** 開頁時的火把（照原作：真實時間 1 小時） */
export const torchTimer = (): Timer => ({
  id: newId('t'),
  name: S.timers.torch,
  mode: 'real',
  total: 3600_000,
  left: 3600_000,
  endsAt: null,
});

export function initialData(): ExploreData {
  const scene = SCENES[0];
  return {
    turn: 0,
    minute: 0,
    log: [],
    pending: null,
    tables: exampleTables(),
    active: scene.table,
    timers: [torchTimer()],
    party: [0, 1, 2, 3].map(newPlayer),
    settings: { ...DEFAULT_SETTINGS, ...scene.settings },
  };
}

/* ---------- 整理（存檔、專案檔） ---------- */

function cleanSettings(v: unknown): Settings {
  const o = obj(v) ?? {};
  const d = DEFAULT_SETTINGS;
  const unit: TurnUnit =
    o.turnUnit === 'min' || o.turnUnit === 'hour' || o.turnUnit === 'day' ? o.turnUnit : d.turnUnit;
  const shape = readDice(cut(o.checkDice, LIMITS.checkDice)) ?? readDice(d.checkDice);
  const checkDice = shape?.code ?? d.checkDice;
  const op: CompareOp = o.op === 'ge' ? 'ge' : o.op === 'le' ? 'le' : d.op;
  const target = shape
    ? clampInt(o.target, shape.min, shape.max, Math.min(shape.max, d.target))
    : d.target;
  return {
    turnMinutes: clampInt(o.turnMinutes, 1, 7 * 1440, d.turnMinutes),
    turnUnit: unit,
    track: clampInt(o.track, ...LIMITS.track, d.track),
    startDay: clampInt(o.startDay, ...LIMITS.day, d.startDay),
    startMinute: clampInt(o.startMinute, 0, 1439, d.startMinute),
    every: clampInt(o.every, ...LIMITS.every, d.every),
    checkDice,
    op,
    target,
    lock: boolOr(o.lock, d.lock),
    anim: boolOr(o.anim, d.anim),
    xp: boolOr(o.xp, d.xp),
  };
}

export function cleanRow(v: unknown, used: Set<string>): Row | null {
  const o = obj(v);
  if (!o) return null;
  let id = typeof o.id === 'string' && o.id ? cut(o.id, 40) : newId('r');
  if (used.has(id)) id = newId('r');
  used.add(id);
  return {
    id,
    roll: cut(o.roll, LIMITS.roll),
    name: cut(o.name, LIMITS.rowName),
    count: cut(o.count, LIMITS.count),
    note: cut(o.note, LIMITS.note),
    detail: cut(o.detail, LIMITS.detail),
    cr: cut(o.cr, LIMITS.cr),
    hp: intOrNull(o.hp, LIMITS.hp),
    ac: intOrNull(o.ac, LIMITS.ac),
  };
}

function cleanTable(v: unknown, used: Set<string>): Table | null {
  const o = obj(v);
  if (!o) return null;
  let id = typeof o.id === 'string' && o.id ? cut(o.id, 40) : newId('tb');
  if (used.has(id)) id = newId('tb');
  used.add(id);
  const rowIds = new Set<string>();
  const rows = listOf(o.rows)
    .slice(0, LIMITS.rows)
    .map((r) => cleanRow(r, rowIds))
    .filter((r): r is Row => !!r);
  return { id, name: cut(o.name, LIMITS.tableName), dice: cut(o.dice, LIMITS.tableDice), rows };
}

function cleanXp(v: unknown): XpAward | null {
  const o = obj(v);
  if (!o) return null;
  const players = listOf(o.players)
    .map((p) => {
      const q = obj(p);
      if (!q || typeof q.id !== 'string') return null;
      return { id: q.id, xp: clampInt(q.xp, 0, 1e9, 0), level: clampInt(q.level, 1, 20, 1) };
    })
    .filter((p): p is XpAward['players'][number] => !!p);
  return { total: clampInt(o.total, 0, 1e9, 0), each: clampInt(o.each, 0, 1e9, 0), players };
}

const ENC_STATES: readonly EncState[] = ['open', 'done', 'defeated', 'skipped'];

function cleanEncounter(v: unknown): Encounter | null {
  const o = obj(v);
  if (!o) return null;
  return {
    tableId: cut(o.tableId, 40),
    rowId: cut(o.rowId, 40),
    tableName: cut(o.tableName, LIMITS.tableName),
    tableDice: cut(o.tableDice, LIMITS.tableDice),
    roll: typeof o.roll === 'number' && Number.isFinite(o.roll) ? Math.round(o.roll) : null,
    rollDetail: cut(o.rollDetail, 200),
    missed: boolOr(o.missed, false),
    noRow: boolOr(o.noRow, false),
    name: cut(o.name, LIMITS.rowName),
    note: cut(o.note, LIMITS.note),
    detail: cut(o.detail, LIMITS.detail),
    cr: cut(o.cr, LIMITS.cr),
    hp: intOrNull(o.hp, LIMITS.hp),
    ac: intOrNull(o.ac, LIMITS.ac),
    count: clampInt(o.count, 1, 999, 1),
    countExpr: typeof o.countExpr === 'string' && o.countExpr ? cut(o.countExpr, 40) : null,
    countDetail: cut(o.countDetail, 200),
    state: ENC_STATES.includes(o.state as EncState) ? (o.state as EncState) : 'done',
    xp: cleanXp(o.xp),
  };
}

function cleanCheck(v: unknown): CheckRoll | null {
  const o = obj(v);
  if (!o || typeof o.value !== 'number' || !Number.isFinite(o.value)) return null;
  return {
    dice: cut(o.dice, LIMITS.checkDice),
    value: Math.round(o.value),
    detail: cut(o.detail, 200),
    op: o.op === 'ge' ? 'ge' : 'le',
    target: clampInt(o.target, -1e6, 1e6, 0),
    hit: boolOr(o.hit, false),
  };
}

function cleanEntry(v: unknown, used: Set<string>): Entry | null {
  const o = obj(v);
  if (!o) return null;
  let id = typeof o.id === 'string' && o.id ? cut(o.id, 40) : newId('e');
  if (used.has(id)) id = newId('e');
  used.add(id);
  return {
    id,
    kind: o.kind === 'check' ? 'check' : 'turn',
    turn: clampInt(o.turn, 0, 1e6, 0),
    minute: clampInt(o.minute, 0, 1e9, 0),
    len: clampInt(o.len, 0, 7 * 1440, 0),
    check: cleanCheck(o.check),
    enc: cleanEncounter(o.enc),
    ended: listOf(o.ended)
      .filter((s): s is string => typeof s === 'string')
      .slice(0, LIMITS.timers)
      .map((s) => cut(s, LIMITS.timerName)),
    closed: typeof o.closed === 'string' && o.closed ? cut(o.closed, 40) : null,
  };
}

function cleanTimer(v: unknown, used: Set<string>): Timer | null {
  const o = obj(v);
  if (!o) return null;
  const mode: TimerMode = o.mode === 'game' ? 'game' : 'real';
  const range = mode === 'real' ? LIMITS.realMs : LIMITS.gameMin;
  const total = clampInt(o.total, range[0], range[1], mode === 'real' ? 3600_000 : 60);
  let id = typeof o.id === 'string' && o.id ? cut(o.id, 40) : newId('t');
  if (used.has(id)) id = newId('t');
  used.add(id);
  return {
    id,
    name: cut(o.name, LIMITS.timerName),
    mode,
    total,
    left: clampInt(o.left, 0, total, total),
    endsAt: typeof o.endsAt === 'number' && Number.isFinite(o.endsAt) ? o.endsAt : null,
  };
}

function cleanPlayer(v: unknown, used: Set<string>, i: number): Player | null {
  const o = obj(v);
  if (!o) return null;
  let id = typeof o.id === 'string' && o.id ? cut(o.id, 40) : newId('p');
  if (used.has(id)) id = newId('p');
  used.add(id);
  return {
    id,
    name: cut(o.name, LIMITS.playerName) || S.xp.defaultName(i + 1),
    level: clampInt(o.level, 1, 20, 1),
    xp: clampInt(o.xp, 0, 1e9, 0),
  };
}

/** 整理讀進來的資料；不是物件時 null */
export function sanitizeData(raw: unknown): ExploreData | null {
  const o = obj(raw);
  if (!o) return null;
  const tableIds = new Set<string>();
  /* 沒有 tables 或型別不對（不是陣列）：當作沒有這個欄位，用範例的表（和整份壞掉時一樣）；空的陣列照舊是沒有表 */
  const tables = Array.isArray(o.tables)
    ? o.tables
        .slice(0, LIMITS.tables)
        .map((t) => cleanTable(t, tableIds))
        .filter((t): t is Table => !!t)
    : exampleTables();
  const entryIds = new Set<string>();
  const log = listOf(o.log)
    .slice(-LIMITS.log)
    .map((e) => cleanEntry(e, entryIds))
    .filter((e): e is Entry => !!e);
  const timerIds = new Set<string>();
  const timers = listOf(o.timers)
    .slice(0, LIMITS.timers)
    .map((t) => cleanTimer(t, timerIds))
    .filter((t): t is Timer => !!t);
  const playerIds = new Set<string>();
  let party = listOf(o.party)
    .slice(0, LIMITS.party)
    .map((p, i) => cleanPlayer(p, playerIds, i))
    .filter((p): p is Player => !!p);
  if (!party.length) party = [newPlayer(0)];
  const active =
    typeof o.active === 'string' && tables.some((t) => t.id === o.active)
      ? o.active
      : (tables[0]?.id ?? '');
  const pendingEntry =
    typeof o.pending === 'string' ? log.find((e) => e.id === o.pending && e.enc) : undefined;
  if (pendingEntry?.enc) pendingEntry.enc.state = 'open';
  /* 其他「處理中」的遭遇（例如存檔壞掉）當作處理完畢 */
  for (const e of log) if (e.enc?.state === 'open' && e !== pendingEntry) e.enc.state = 'done';
  return {
    turn: clampInt(o.turn, 0, 1e6, 0),
    minute: clampInt(o.minute, 0, 1e9, 0),
    log,
    pending: pendingEntry?.id ?? null,
    tables,
    active,
    timers,
    party,
    settings: cleanSettings(o.settings),
  };
}

/** 目前用的遭遇表 */
export const currentTable = (d: ExploreData): Table | undefined =>
  d.tables.find((t) => t.id === d.active) ?? d.tables[0];

/** 還沒處理完的遭遇 */
export function pendingEntry(d: ExploreData): Entry | null {
  if (!d.pending) return null;
  const e = d.log.find((x) => x.id === d.pending);
  return e?.enc ? e : null;
}

/**
 * 推進回合、遭遇檢定、處理遭遇、撤回（規格 F10～F37、3.1～3.4）。都是改 Immer 的 draft（store 的 `step` 裡呼叫），
 * 擲骰的亂數可以傳進來（測試用）。回傳的東西都是複製出來的普通值（draft 不能拿到 produce 外面用）。
 */
import { cocRandom, type RandomSource } from '@/core/coc';
import { isHit, readDice, rollCount, rollShape } from './dice';
import {
  type CheckRoll,
  type Encounter,
  type Entry,
  type ExploreData,
  LIMITS,
  newId,
  pendingEntry,
  type Table,
} from './model';
import { drawRow } from './tables';
import { gameTimersEnded, rebaseGameTimers } from './timers';
import { distributeXp, type LevelUp, restoreXp, xpForEncounter } from './xp';

/** 這一回合要不要檢定（每 N 回合一次：第 N、2N… 回合） */
export const isCheckTurn = (turn: number, every: number): boolean =>
  turn > 0 && turn % Math.max(1, every) === 0;

/** 下一次檢定是第幾回合 */
export function nextCheckTurn(turn: number, every: number): number {
  const n = Math.max(1, every);
  return (Math.floor(turn / n) + 1) * n;
}

/** 有沒有被還沒處理完的遭遇擋住 */
export const isLocked = (d: ExploreData): boolean => d.settings.lock && !!pendingEntry(d);

/** 擲一次遭遇檢定（設定的骰子看不懂時 null；整理過的存檔不會發生） */
export function rollCheck(d: ExploreData, random: RandomSource = cocRandom): CheckRoll | null {
  const s = d.settings;
  const shape = readDice(s.checkDice);
  if (!shape) return null;
  const r = rollShape(shape, random);
  return {
    dice: shape.code,
    value: r.value,
    detail: r.detail,
    op: s.op,
    target: s.target,
    hit: isHit(r.value, s.op, s.target),
  };
}

/** 從表抽一個遭遇（表是空的時 noRow） */
export function drawEncounter(
  table: Table | undefined,
  random: RandomSource = cocRandom,
): Encounter {
  const base: Encounter = {
    tableId: table?.id ?? '',
    rowId: '',
    tableName: table?.name ?? '',
    tableDice: '',
    roll: null,
    rollDetail: '',
    missed: false,
    noRow: true,
    name: '',
    note: '',
    detail: '',
    cr: '',
    hp: null,
    ac: null,
    count: 1,
    countExpr: null,
    countDetail: '',
    state: 'open',
    xp: null,
  };
  if (!table) return base;
  const draw = drawRow(table, random);
  base.tableDice = draw.dice;
  base.roll = draw.roll?.value ?? null;
  base.rollDetail = draw.roll?.detail ?? '';
  base.missed = draw.missed;
  if (!draw.row) return base;
  const c = rollCount(draw.row.count, random);
  return {
    ...base,
    noRow: false,
    rowId: draw.row.id,
    name: draw.row.name,
    note: draw.row.note,
    detail: draw.row.detail,
    cr: draw.row.cr,
    hp: draw.row.hp,
    ac: draw.row.ac,
    count: c.count,
    countExpr: c.expr,
    countDetail: c.detail,
  };
}

const activeTableOf = (d: ExploreData): Table | undefined =>
  d.tables.find((t) => t.id === d.active) ?? d.tables[0];

function pushEntry(d: ExploreData, e: Entry): void {
  d.log.push(e);
  if (d.log.length > LIMITS.log) d.log.splice(0, d.log.length - LIMITS.log);
}

export interface StepResult {
  /** 新的紀錄的 id */
  id: string;
  check: CheckRoll | null;
  /** 抽到遭遇了 */
  encounter: boolean;
  /** 這一回合結束的遊戲時間計時器 */
  ended: string[];
  /** 沒處理完就推進、一起結束的遭遇的名稱 */
  skipped: string | null;
}

/** 推進一回合；被還沒處理完的遭遇擋住時 null */
export function advance(d: ExploreData, random: RandomSource = cocRandom): StepResult | null {
  if (isLocked(d)) return null;
  /* 沒鎖住時，推進就當作那個遭遇結束了（撤回這一回合時重新打開） */
  const prev = pendingEntry(d);
  let skipped: string | null = null;
  if (prev?.enc) {
    prev.enc.state = 'skipped';
    skipped = prev.enc.name;
    d.pending = null;
  }
  const len = d.settings.turnMinutes;
  const before = d.minute;
  d.turn += 1;
  d.minute += len;
  const check = isCheckTurn(d.turn, d.settings.every) ? rollCheck(d, random) : null;
  const enc = check?.hit ? drawEncounter(activeTableOf(d), random) : null;
  const ended = gameTimersEnded(d.timers, before, d.minute).map((t) => t.name);
  const entry: Entry = {
    id: newId('e'),
    kind: 'turn',
    turn: d.turn,
    minute: d.minute,
    len,
    check,
    enc,
    ended,
    closed: prev?.id ?? null,
  };
  pushEntry(d, entry);
  if (enc) d.pending = entry.id;
  return {
    id: entry.id,
    check: check ? { ...check } : null,
    encounter: !!enc,
    ended: [...ended],
    skipped,
  };
}

/** 只做遭遇檢定（不推進時間）；被擋住時 null */
export function checkNow(d: ExploreData, random: RandomSource = cocRandom): StepResult | null {
  if (isLocked(d)) return null;
  const prev = pendingEntry(d);
  let skipped: string | null = null;
  if (prev?.enc) {
    prev.enc.state = 'skipped';
    skipped = prev.enc.name;
    d.pending = null;
  }
  const check = rollCheck(d, random);
  const enc = check?.hit ? drawEncounter(activeTableOf(d), random) : null;
  const entry: Entry = {
    id: newId('e'),
    kind: 'check',
    turn: d.turn,
    minute: d.minute,
    len: 0,
    check,
    enc,
    ended: [],
    closed: prev?.id ?? null,
  };
  pushEntry(d, entry);
  if (enc) d.pending = entry.id;
  return { id: entry.id, check: check ? { ...check } : null, encounter: !!enc, ended: [], skipped };
}

export interface ResolveResult {
  name: string;
  /** 分配的 XP（沒有分配時 null；CR 看不懂時 total 是 null） */
  xp: { total: number | null; each: number } | null;
  promoted: LevelUp[];
}

/**
 * 處理完畢（done）或擊敗並分配 XP（defeated，5e 的 XP 開著時）。沒有處理中的遭遇時 null。
 * CR 看不懂時照樣標成擊敗，但不分配。
 */
export function resolve(d: ExploreData, how: 'done' | 'defeated'): ResolveResult | null {
  const e = pendingEntry(d);
  if (!e?.enc) return null;
  const enc = e.enc;
  let xp: ResolveResult['xp'] = null;
  let promoted: LevelUp[] = [];
  if (how === 'defeated' && d.settings.xp) {
    const total = xpForEncounter(enc.cr, enc.count);
    if (total !== null && total > 0 && d.party.length) {
      const r = distributeXp(d.party, total);
      enc.xp = r.award;
      promoted = r.promoted;
      xp = { total, each: r.award.each };
    } else xp = { total: null, each: 0 };
  }
  enc.state = how === 'defeated' && d.settings.xp ? 'defeated' : 'done';
  d.pending = null;
  return { name: enc.name, xp, promoted };
}

/** 重擲遭遇表（處理中的遭遇換成同一張表的另一列，數量也重擲）；回傳新的名稱 */
export function reroll(d: ExploreData, random: RandomSource = cocRandom): string | null {
  const e = pendingEntry(d);
  if (!e?.enc) return null;
  const table = d.tables.find((t) => t.id === e.enc?.tableId) ?? activeTableOf(d);
  e.enc = drawEncounter(table, random);
  return e.enc.name;
}

/**
 * 撤回最後一筆紀錄：回合、遊戲時間、這一筆分配的 XP 都退回；推進時一起結束的遭遇重新打開。
 * 沒有紀錄時 false。
 */
export function undoLast(d: ExploreData): boolean {
  const e = d.log.pop();
  if (!e) return false;
  if (e.kind === 'turn') {
    d.turn = Math.max(0, d.turn - 1);
    d.minute = Math.max(0, d.minute - e.len);
  }
  if (e.enc?.xp) restoreXp(d.party, e.enc.xp);
  if (d.pending === e.id) d.pending = null;
  if (e.closed) {
    const prev = d.log.find((x) => x.id === e.closed);
    if (prev?.enc && prev.enc.state === 'skipped') {
      prev.enc.state = 'open';
      d.pending = prev.id;
    }
  }
  return true;
}

/** 新的探索：回合、遊戲時間、紀錄歸零（遭遇表、計時器、隊伍與 XP 留著；跑著的遊戲時間計時器保留剩下的時間） */
export function newExploration(d: ExploreData): void {
  rebaseGameTimers(d.timers, d.minute, 0);
  d.turn = 0;
  d.minute = 0;
  d.log = [];
  d.pending = null;
}

/** 這一段時間軌：第幾段、這段走過幾格、哪幾格有遭遇 */
export function trackState(d: ExploreData): {
  index: number;
  filled: number;
  marks: boolean[];
} {
  const n = d.settings.track;
  const filled = d.turn ? ((d.turn - 1) % n) + 1 : 0;
  const index = d.turn ? Math.floor((d.turn - 1) / n) + 1 : 1;
  const first = d.turn - filled + 1;
  const marks = Array.from({ length: n }, (_, i) =>
    i < filled ? d.log.some((e) => e.kind === 'turn' && e.turn === first + i && !!e.enc) : false,
  );
  return { index, filled, marks };
}

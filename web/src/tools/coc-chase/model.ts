/**
 * CoC 追逐面板的資料（規格第 3 節）：參與者、地點（地點之後的險境或障礙、簡易規則的挑戰）、兩種規則各自的進行狀態、
 * 日誌、卡庫。讀存檔與專案檔時一律經過 `sanitizeData`（看不懂的丟掉、數值夾在範圍裡、重複的 id 換新的）。
 *
 * 參與者用 id 互相參照（乘客搭的載具、行動順序、延後、DEX 同值的裁定），改名不影響。
 * 地點用陣列的位置（0 起算）表示；名字空白時顯示「地點 N」（N＝位置＋1），插入與刪除地點後自動重新編號。
 */
import { S } from './strings';

export const TOOL_ID = 'coc-chase';
export const DATA_VERSION = 1;

export const LIMITS = {
  members: 40,
  spots: 80,
  library: 200,
  skills: 24,
  log: 1500,
  title: 60,
  name: 40,
  text: 600,
  notes: 300,
  skillName: 24,
  check: 30,
  obstacleName: 40,
  stat: [0, 999] as const,
  mov: [0, 99] as const,
  hp: [0, 9999] as const,
  build: [0, 999] as const,
  luck: [0, 999] as const,
  age: [0, 999] as const,
  /** 地點 1～999（顯示的號碼） */
  spotNo: [1, 999] as const,
  /** 讀入的檔案（準備檔、隊伍名單）的大小上限：1 MB（＝1,000,000 位元組） */
  fileBytes: 1_000_000,
} as const;

export type Mode = 'standard' | 'simple';
export type Side = 'pursuer' | 'fleeing';
export type SpeedResult = 'extreme' | 'success' | 'fail';
export type Difficulty = 'regular' | 'hard' | 'extreme';
export type ObstacleKind = 'hazard' | 'barrier';
export type Caller = 'keeper' | 'players';
/** 簡易規則：追逐中、被抓、退出、逃脫 */
export type MvpStatus = 'active' | 'caught' | 'escaped' | 'out';
/** 沒有這項技能的 NPC 用 DEX 代替：全部、一半、五分之一 */
export type Tier = 'full' | 'half' | 'fifth';

export const SIDES: readonly Side[] = ['pursuer', 'fleeing'];
export const SPEED_RESULTS: readonly SpeedResult[] = ['extreme', 'success', 'fail'];
export const DIFFICULTY_LIST: readonly Difficulty[] = ['regular', 'hard', 'extreme'];
export const TIERS: readonly Tier[] = ['full', 'half', 'fifth'];

/** 屬性（DEX 另外存在 `dex`） */
export const CHAR_KEYS = ['STR', 'CON', 'SIZ', 'APP', 'INT', 'POW', 'EDU'] as const;
export type CharKey = (typeof CHAR_KEYS)[number];

export interface SkillEntry {
  name: string;
  value: number;
}

/** 參與者與卡庫共用的「角色的資料」（沒有追逐進行中的狀態） */
export interface Profile {
  name: string;
  /** 調查員（玩家的角色）；false＝NPC（怪物、載具也算） */
  pc: boolean;
  dex: number;
  mov: number;
  /** MOV 由 STR、DEX、SIZ 與年齡自動算 */
  movAuto: boolean;
  /** 速度檢定用的值（通常是 CON；載具是駕駛技能） */
  speed: number;
  chars: Partial<Record<CharKey, number>>;
  age: number | null;
  hp: number | null;
  hpMax: number | null;
  /** 有體格＝載具 */
  build: number | null;
  buildMax: number | null;
  luck: number | null;
  skills: SkillEntry[];
  /** 簡易規則：沒有這項技能時用 DEX 的幾分之幾（NPC） */
  tier: Tier;
  notes: string;
}

export interface Member extends Profile {
  id: string;
  side: Side;
  /** 乘客：搭的載具（參與者的 id） */
  rider: string | null;
  /** 所在的地點（陣列的位置） */
  at: number;
  /* ---- 標準規則 ---- */
  speedResult: SpeedResult | null;
  /** 這一輪剩下的移動行動 */
  actions: number;
  /** 欠下的移動行動（下一輪先還） */
  debt: number;
  /** 全速前進停在險境前：還要再走幾個地點 */
  pedal: number;
  /** 這次全速前進的懲罰骰 */
  pedalPenalty: number;
  /** 乘客導航成功：下一次全速前進少 1 顆懲罰骰 */
  navigated: boolean;
  /** 乘客這一輪的一個行動還沒用 */
  riderAction: boolean;
  /* ---- 簡易規則 ---- */
  mvp: number;
  status: MvpStatus;
  /** 下一個挑戰的懲罰骰（先跑了一段、幫忙同伴） */
  nextPenalty: number;
  /** 開始時就有重傷（移動點數減半） */
  wounded: boolean;
}

export interface Card extends Profile {
  id: string;
}

export interface Obstacle {
  kind: ObstacleKind;
  name: string;
  /** 建議的技能（自由輸入） */
  skill: string;
  level: Difficulty;
  notes: string;
  /** 障礙才有 */
  hp: number | null;
  hpMax: number | null;
}

export interface Spot {
  id: string;
  /** 空白＝「地點 N」 */
  name: string;
  /** 朗讀文字 */
  text: string;
  /** 標準規則：這個地點與下一個地點之間的險境或障礙 */
  obstacle: Obstacle | null;
  /** 簡易規則：這個地點的挑戰（技能、屬性或幸運） */
  check: string;
  /** 簡易規則：另一個可以選的挑戰 */
  alt: string;
  level: Difficulty;
}

export interface StdState {
  /** 開始前就逃掉了（一對一、逃的一方比較快） */
  escaped: string[];
  /** 可能逃掉（比追的一方最快的人還快） */
  maybe: string[];
  /** 太慢、加入不了（名字） */
  tooSlow: string[];
  /** 開始時被甩開的追的一方（準備檔照樣存） */
  benched: Member[];
  /** KP 排的行動順序（空＝依 DEX） */
  order: string[];
  /** 開始時最慢的 MOV（離開的人不重算） */
  slowest: number;
  /** 這一輪延後行動的人 */
  delayed: string[];
  /** 下一個突發險境由誰提出（null＝誰都可以） */
  caller: Caller | null;
  /** 已經裁定的 DEX 同值（照成員判斷） */
  settled: string[][];
  /** 開始的距離 */
  range: 1 | 2;
  /** 最後面的追的人從哪個地點出發（陣列的位置） */
  startAt: number;
}

/** 簡易規則：失敗後等著選（失去 1D6、花幸運、孤注一擲） */
export interface Failed {
  id: string;
  check: string;
  level: Difficulty;
  bonus: number;
  /** 擲出的值（只按了「失敗」時 null） */
  total: number | null;
  /** 要多少以下才算過 */
  target: number | null;
  /** 花多少幸運可以通過（不能花時 null） */
  luck: number | null;
  canPush: boolean;
}

export interface MvpState {
  /** 這一輪的行動順序（id） */
  queue: string[];
  /** 輪到 queue 的第幾個 */
  cursor: number;
  failed: Failed | null;
  /** 孤注一擲：下一次擲骰用的挑戰（失敗就退出） */
  pushed: { id: string; check: string; level: Difficulty; bonus: number } | null;
  /** 結果（空白＝還在進行） */
  outcome: string;
  /** 逃的一方先跑了一段：追的一方第一個挑戰 1 顆懲罰骰 */
  headStart: boolean;
  /** 從第幾個地點起，新的地點預設困難（null＝不用） */
  hardFrom: number | null;
}

export interface LogLine {
  id: string;
  /** 寫下時是第幾輪（0＝準備中） */
  round: number;
  text: string;
}

export interface ChaseData {
  mode: Mode;
  title: string;
  members: Member[];
  spots: Spot[];
  /** 0＝準備中 */
  round: number;
  /** 標準規則：KP 結束了追逐 */
  over: boolean;
  std: StdState;
  mvp: MvpState;
  log: LogLine[];
  library: Card[];
}

/* ---------- 小工具 ---------- */

let seq = 0;
/** 新的 id（`m-1a2b3c4d`） */
export function makeId(prefix: string): string {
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

export const clampInt = (v: unknown, lo: number, hi: number, d: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d;

export const intOrNull = (v: unknown, [lo, hi]: readonly [number, number]): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : null;

const boolOr = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);

export const obj = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

export const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T =>
  list.includes(v as T) ? (v as T) : d;

/** 地點顯示的名字（空白時「地點 N」） */
export function spotLabel(spots: readonly Spot[], index: number): string {
  const s = spots[index];
  return s?.name.trim() || S.spot.defaultName(index + 1);
}

/* ---------- 預設值 ---------- */

export function blankProfile(): Profile {
  return {
    name: '',
    pc: false,
    dex: 50,
    mov: 8,
    movAuto: false,
    speed: 50,
    chars: {},
    age: null,
    hp: null,
    hpMax: null,
    build: null,
    buildMax: null,
    luck: null,
    skills: [],
    tier: 'half',
    notes: '',
  };
}

/** 從角色的資料做出新的參與者（進行狀態歸零） */
export function memberFrom(p: Profile, side: Side, id = makeId('m')): Member {
  return {
    ...p,
    chars: { ...p.chars },
    skills: p.skills.map((s) => ({ ...s })),
    hpMax: p.hpMax ?? p.hp,
    buildMax: p.buildMax ?? p.build,
    id,
    side,
    rider: null,
    at: 0,
    speedResult: null,
    actions: 0,
    debt: 0,
    pedal: 0,
    pedalPenalty: 0,
    navigated: false,
    riderAction: false,
    mvp: 0,
    status: 'active',
    nextPenalty: 0,
    wounded: false,
  };
}

/** 參與者的「角色的資料」（存進卡庫、準備檔用；HP 與體格回到最大值） */
export function profileOf(m: Profile): Profile {
  return {
    name: m.name,
    pc: m.pc,
    dex: m.dex,
    mov: m.mov,
    movAuto: m.movAuto,
    speed: m.speed,
    chars: { ...m.chars },
    age: m.age,
    hp: m.hpMax ?? m.hp,
    hpMax: m.hpMax ?? m.hp,
    build: m.buildMax ?? m.build,
    buildMax: m.buildMax ?? m.build,
    luck: m.luck,
    skills: m.skills.map((s) => ({ ...s })),
    tier: m.tier,
    notes: m.notes,
  };
}

export function blankSpot(): Spot {
  return {
    id: makeId('s'),
    name: '',
    text: '',
    obstacle: null,
    check: '',
    alt: '',
    level: 'regular',
  };
}

export function blankObstacle(kind: ObstacleKind = 'hazard'): Obstacle {
  return {
    kind,
    name: '',
    skill: '',
    level: 'regular',
    notes: '',
    hp: kind === 'barrier' ? 10 : null,
    hpMax: kind === 'barrier' ? 10 : null,
  };
}

export function initialStd(): StdState {
  return {
    escaped: [],
    maybe: [],
    tooSlow: [],
    benched: [],
    order: [],
    slowest: 0,
    delayed: [],
    caller: null,
    settled: [],
    range: 2,
    startAt: 0,
  };
}

export function initialMvp(): MvpState {
  return {
    queue: [],
    cursor: 0,
    failed: null,
    pushed: null,
    outcome: '',
    headStart: false,
    hardFrom: null,
  };
}

/** 空白的追逐（卡庫另外帶進來） */
export function blankChase(library: Card[] = []): ChaseData {
  return {
    mode: 'standard',
    title: '',
    members: [],
    spots: [],
    round: 0,
    over: false,
    std: initialStd(),
    mvp: initialMvp(),
    log: [],
    library,
  };
}

/* ---------- 整理（存檔、專案檔） ---------- */

function cleanSkills(v: unknown): SkillEntry[] {
  return listOf(v)
    .map((x) => {
      const o = obj(x);
      if (!o) return null;
      const name = cut(o.name, LIMITS.skillName).trim();
      if (!name) return null;
      return { name, value: clampInt(o.value, ...LIMITS.stat, 0) };
    })
    .filter((x): x is SkillEntry => !!x)
    .slice(0, LIMITS.skills);
}

function cleanChars(v: unknown): Partial<Record<CharKey, number>> {
  const o = obj(v) ?? {};
  const out: Partial<Record<CharKey, number>> = {};
  for (const k of CHAR_KEYS) {
    const n = intOrNull(o[k], LIMITS.stat);
    if (n !== null) out[k] = n;
  }
  return out;
}

/** 角色的資料（卡庫、參與者、準備檔共用） */
export function cleanProfile(o: Record<string, unknown>): Profile {
  const hp = intOrNull(o.hp, LIMITS.hp);
  const build = intOrNull(o.build, LIMITS.build);
  return {
    name: cut(o.name, LIMITS.name).trim() || S.member.unnamed,
    pc: boolOr(o.pc, false),
    dex: clampInt(o.dex, ...LIMITS.stat, 50),
    mov: clampInt(o.mov, ...LIMITS.mov, 8),
    movAuto: boolOr(o.movAuto, false),
    speed: clampInt(o.speed, ...LIMITS.stat, 50),
    chars: cleanChars(o.chars),
    age: intOrNull(o.age, LIMITS.age),
    hp,
    hpMax: intOrNull(o.hpMax, LIMITS.hp) ?? hp,
    build,
    buildMax: build === null ? null : (intOrNull(o.buildMax, LIMITS.build) ?? build),
    luck: intOrNull(o.luck, LIMITS.luck),
    skills: cleanSkills(o.skills),
    tier: oneOf(o.tier, TIERS, 'half'),
    notes: cut(o.notes, LIMITS.notes),
  };
}

function takeId(v: unknown, prefix: string, used: Set<string>): string {
  let id = typeof v === 'string' && v ? cut(v, 40) : makeId(prefix);
  if (used.has(id)) id = makeId(prefix);
  used.add(id);
  return id;
}

function cleanMember(v: unknown, used: Set<string>, spotCount: number): Member | null {
  const o = obj(v);
  if (!o) return null;
  const base = memberFrom(
    cleanProfile(o),
    oneOf(o.side, SIDES, 'pursuer'),
    takeId(o.id, 'm', used),
  );
  const maxAt = Math.max(0, spotCount - 1);
  return {
    ...base,
    hpMax: intOrNull(o.hpMax, LIMITS.hp) ?? base.hp,
    rider: typeof o.rider === 'string' && o.rider ? cut(o.rider, 40) : null,
    at: clampInt(o.at, 0, maxAt, 0),
    speedResult: SPEED_RESULTS.includes(o.speedResult as SpeedResult)
      ? (o.speedResult as SpeedResult)
      : null,
    actions: clampInt(o.actions, 0, 999, 0),
    debt: clampInt(o.debt, 0, 999, 0),
    pedal: clampInt(o.pedal, 0, 5, 0),
    pedalPenalty: clampInt(o.pedalPenalty, 0, 2, 0),
    navigated: boolOr(o.navigated, false),
    riderAction: boolOr(o.riderAction, false),
    mvp: clampInt(o.mvp, 0, 999, 0),
    status: oneOf(o.status, ['active', 'caught', 'out', 'escaped'] as const, 'active'),
    nextPenalty: clampInt(o.nextPenalty, 0, 2, 0),
    wounded: boolOr(o.wounded, false),
  };
}

export function cleanObstacle(v: unknown): Obstacle | null {
  const o = obj(v);
  if (!o) return null;
  const kind = oneOf(o.kind, ['hazard', 'barrier'] as const, 'hazard');
  const hp = kind === 'barrier' ? (intOrNull(o.hp, LIMITS.hp) ?? 0) : null;
  return {
    kind,
    name: cut(o.name, LIMITS.obstacleName),
    skill: cut(o.skill, LIMITS.check),
    level: oneOf(o.level, DIFFICULTY_LIST, 'regular'),
    notes: cut(o.notes, LIMITS.notes),
    hp,
    hpMax: kind === 'barrier' ? (intOrNull(o.hpMax, LIMITS.hp) ?? hp) : null,
  };
}

function cleanSpot(v: unknown, used: Set<string>): Spot | null {
  const o = obj(v);
  if (!o) return null;
  return {
    id: takeId(o.id, 's', used),
    name: cut(o.name, LIMITS.name),
    text: cut(o.text, LIMITS.text),
    obstacle: cleanObstacle(o.obstacle),
    check: cut(o.check, LIMITS.check),
    alt: cut(o.alt, LIMITS.check),
    level: oneOf(o.level, DIFFICULTY_LIST, 'regular'),
  };
}

const idList = (v: unknown, n = 200): string[] =>
  listOf(v)
    .filter((x): x is string => typeof x === 'string' && !!x)
    .slice(0, n)
    .map((x) => cut(x, 40));

function cleanStd(v: unknown, ids: Set<string>, spotCount: number): StdState {
  const o = obj(v) ?? {};
  const d = initialStd();
  const usedBench = new Set(ids);
  const benched = listOf(o.benched)
    .slice(0, LIMITS.members)
    .map((m) => cleanMember(m, usedBench, spotCount))
    .filter((m): m is Member => !!m);
  const known = (list: string[]) => list.filter((x) => ids.has(x));
  return {
    escaped: known(idList(o.escaped)),
    maybe: known(idList(o.maybe)),
    tooSlow: listOf(o.tooSlow)
      .filter((x): x is string => typeof x === 'string')
      .slice(0, LIMITS.members)
      .map((x) => cut(x, LIMITS.name)),
    benched,
    order: known(idList(o.order)),
    slowest: clampInt(o.slowest, 0, 999, d.slowest),
    delayed: known(idList(o.delayed)),
    caller: o.caller === 'keeper' || o.caller === 'players' ? o.caller : null,
    settled: listOf(o.settled)
      .map((t) => known(idList(t)))
      .filter((t) => t.length > 1)
      .slice(0, LIMITS.members),
    range: o.range === 1 ? 1 : 2,
    startAt: clampInt(o.startAt, 0, LIMITS.spotNo[1] - 1, 0),
  };
}

function cleanFailed(v: unknown, ids: Set<string>): Failed | null {
  const o = obj(v);
  if (!o || typeof o.id !== 'string' || !ids.has(o.id)) return null;
  const numOf = (x: unknown) =>
    typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : null;
  return {
    id: o.id,
    check: cut(o.check, LIMITS.check),
    level: oneOf(o.level, DIFFICULTY_LIST, 'regular'),
    bonus: clampInt(o.bonus, -2, 2, 0),
    total: numOf(o.total),
    target: numOf(o.target),
    luck: numOf(o.luck),
    canPush: boolOr(o.canPush, false),
  };
}

function cleanMvp(v: unknown, ids: Set<string>): MvpState {
  const o = obj(v) ?? {};
  const queue = idList(o.queue, 400).filter((x) => ids.has(x));
  const p = obj(o.pushed);
  return {
    queue,
    cursor: clampInt(o.cursor, 0, queue.length, 0),
    failed: cleanFailed(o.failed, ids),
    pushed:
      p && typeof p.id === 'string' && ids.has(p.id)
        ? {
            id: p.id,
            check: cut(p.check, LIMITS.check),
            level: oneOf(p.level, DIFFICULTY_LIST, 'regular'),
            bonus: clampInt(p.bonus, -2, 2, 0),
          }
        : null,
    outcome: cut(o.outcome, 400),
    headStart: boolOr(o.headStart, false),
    hardFrom: intOrNull(o.hardFrom, LIMITS.spotNo),
  };
}

function cleanLog(v: unknown): LogLine[] {
  const used = new Set<string>();
  return listOf(v)
    .slice(-LIMITS.log)
    .map((x) => {
      const o = obj(x);
      if (!o || typeof o.text !== 'string') return null;
      return {
        id: takeId(o.id, 'l', used),
        round: clampInt(o.round, 0, 1e6, 0),
        text: cut(o.text, 1000),
      };
    })
    .filter((x): x is LogLine => !!x);
}

export function cleanCard(v: unknown, used: Set<string>): Card | null {
  const o = obj(v);
  if (!o) return null;
  return { ...cleanProfile(o), id: takeId(o.id, 'c', used) };
}

/** 整理讀進來的資料；不是物件時 null */
export function sanitizeData(raw: unknown): ChaseData | null {
  const o = obj(raw);
  if (!o) return null;
  /* 參與者與地點都不是清單、或清單裡有東西卻一個都讀不出來：當成壞檔（不讀；自動存檔回到範例） */
  if (!Array.isArray(o.members) || !Array.isArray(o.spots)) return null;
  const spotIds = new Set<string>();
  const spots = listOf(o.spots)
    .slice(0, LIMITS.spots)
    .map((s) => cleanSpot(s, spotIds))
    .filter((s): s is Spot => !!s);
  const memberIds = new Set<string>();
  const members = listOf(o.members)
    .slice(0, LIMITS.members)
    .map((m) => cleanMember(m, memberIds, spots.length))
    .filter((m): m is Member => !!m);
  if (!members.length && !spots.length && (o.members.length || o.spots.length)) return null;
  /* 乘客搭的載具要在、而且是載具 */
  for (const m of members) {
    const car = m.rider ? members.find((x) => x.id === m.rider) : undefined;
    if (!car || car.build === null || car.id === m.id || car.rider) m.rider = null;
  }
  const cardIds = new Set<string>();
  const library = listOf(o.library)
    .slice(0, LIMITS.library)
    .map((c) => cleanCard(c, cardIds))
    .filter((c): c is Card => !!c);
  return {
    mode: o.mode === 'simple' ? 'simple' : 'standard',
    title: cut(o.title, LIMITS.title),
    members,
    spots,
    round: clampInt(o.round, 0, 1e6, 0),
    over: boolOr(o.over, false),
    std: cleanStd(o.std, memberIds, spots.length),
    mvp: cleanMvp(o.mvp, memberIds),
    log: cleanLog(o.log),
    library,
  };
}

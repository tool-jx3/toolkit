/**
 * 夕色染空角色卡的資料（規格 docs/refactor/specs/yuyake-sheet.md 第 3 節）：
 * 一桌（專案檔）裡有好幾個角色；每個角色有基本資料、能力值、特技、緣分、奇妙／思念／夢／回憶與增減紀錄。
 *
 * 規則的數字照 fvtt-gss（MIT）：緣分的深度 0～5、加強緣分所需的夢（深度 1～5：5、5、5、8、12）、
 * 奇妙＝自己向外的緣分深度合計、思念＝別人向自己的緣分深度合計；緊密的緣分（雙方都是 5）的加成 10 照
 * Card-Worker 的功能（只參考功能）。規則書的特技、弱點清單與說明文不內建。
 *
 * 同一桌的角色可以互相「連結」緣分：A 對 B 的緣分與 B 對 A 的緣分是同一組資料的兩面，
 * 改一邊另一邊跟著改（3.4）。
 */
import { S } from './strings';

export const TOOL_ID = 'yuyake-sheet';
/** 自動存檔、專案檔的資料版本 */
export const DATA_VERSION = 1;

export const STAT_KEYS = ['henge', 'kemono', 'otona', 'kodomo'] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export const RESOURCE_KEYS = ['wonder', 'feelings', 'dreams', 'memories'] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];

/** 緣分的深度 */
export const DEPTH_MIN = 0;
export const DEPTH_MAX = 5;
/** 能力值 */
export const STAT_MIN = 0;
export const STAT_MAX = 99;
/** 奇妙、思念、夢、回憶 */
export const RESOURCE_MAX = 9999;
/** 加強緣分所需的夢（每一階） */
export const COST_MAX = 99;
/** 緊密的緣分的加成 */
export const BONUS_MAX = 99;
/** 每個角色留下的紀錄筆數（超過時刪最舊的） */
export const LOG_LIMIT = 300;
/** 一桌最多幾個角色 */
export const CHARACTER_LIMIT = 30;
/** 一個角色最多幾項（緣分、基本特技、追加特技） */
export const ROW_LIMIT = 60;

/** 加強緣分所需的夢：到深度 1、2、3、4、5（fvtt-gss 的說明） */
export const DEFAULT_COSTS: readonly number[] = Object.freeze([5, 5, 5, 8, 12]);
/** 緊密的緣分（雙方的深度都是 5）在幕間額外得到的奇妙與思念 */
export const DEFAULT_TIGHT_BONUS = 10;
/** 開桌時小鎮的緣分：你→小鎮、小鎮→你的深度 */
export const TOWN_DEPTH = 2;

export interface Bond {
  /** 內容（好感、愛情…；可以自己寫） */
  content: string;
  /** 深度 0～5 */
  depth: number;
}

export interface Connection {
  id: string;
  /** 對小鎮的緣分（固定在第一列；不能刪、不能連結） */
  town: boolean;
  /** 對象的名字（連結同桌的角色時用那個角色的名字） */
  name: string;
  /** 連結的同桌角色 */
  targetId: string | null;
  /** 你→對方 */
  mine: Bond;
  /** 對方→你 */
  theirs: Bond;
  memo: string;
}

export interface Power {
  id: string;
  name: string;
  /** 花費（文字：數字、「變身花費」這類都可以） */
  cost: string;
  effect: string;
}

/** 追加特技與對應的弱點（成對） */
export interface Extra {
  id: string;
  name: string;
  cost: string;
  effect: string;
  weakness: string;
  weaknessEffect: string;
}

export interface LogEntry {
  id: string;
  /** ISO 時間 */
  at: string;
  resource: ResourceKey;
  /** 實際的增減（夾在 0～上限之後） */
  delta: number;
  /** 之後的值 */
  after: number;
  reason: string;
}

export interface Character {
  id: string;
  name: string;
  trueForm: string;
  age: string;
  gender: string;
  player: string;
  stats: Record<StatKey, number>;
  powers: Power[];
  extras: Extra[];
  connections: Connection[];
  resources: Record<ResourceKey, number>;
  log: LogEntry[];
  /** 出現在「夢的分配」 */
  dreamShare: boolean;
  intro: string;
  memo: string;
}

/**
 * 緊密的緣分算哪些（3.3；使用者 2026-12-01 決定做成規則設定）：
 * - noTown：小鎮不算（預設），和 NPC（沒有連結的緣分）雙方都是 5 的照樣算；
 * - all：都算（含小鎮）；
 * - linked：只算同桌的角色之間（連結的緣分），小鎮與 NPC 都不算。
 */
export const TIGHT_SCOPES = ['noTown', 'all', 'linked'] as const;
export type TightScope = (typeof TIGHT_SCOPES)[number];
export const DEFAULT_TIGHT_SCOPE: TightScope = 'noTown';

export interface Rules {
  /** 加強到深度 1～5 各需要的夢 */
  costs: number[];
  tightBonus: number;
  tightScope: TightScope;
}

export interface TableData {
  characters: Character[];
  rules: Rules;
}

/** 專案檔的內容 */
export interface TableProject extends TableData {
  currentId: string | null;
}

/* ---------- 小工具 ---------- */

let seq = 0;
export function uid(prefix = 'y'): string {
  seq = (seq + 1) % 1679616;
  return `${prefix}${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

const clampInt = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(v)));
export const clampDepth = (v: number) => clampInt(v, DEPTH_MIN, DEPTH_MAX);
export const clampStat = (v: number) => clampInt(v, STAT_MIN, STAT_MAX);
export const clampResource = (v: number) => clampInt(v, 0, RESOURCE_MAX);

/** 花費的文字是不是一個正整數（全形也可以）：是的話回傳數字 */
export function numericCost(cost: string): number | null {
  const t = cost.normalize('NFKC').trim();
  if (!/^\d{1,4}$/.test(t)) return null;
  const n = Number(t);
  return n > 0 ? n : null;
}

/* ---------- 新資料 ---------- */

export const newBond = (depth = 1, content = ''): Bond => ({ content, depth });

export function newTownConnection(): Connection {
  return {
    id: uid('t'),
    town: true,
    name: S.model.town,
    targetId: null,
    mine: newBond(TOWN_DEPTH),
    theirs: newBond(TOWN_DEPTH, S.model.accept),
    memo: '',
  };
}

export function newConnection(name = ''): Connection {
  return {
    id: uid('c'),
    town: false,
    name,
    targetId: null,
    mine: newBond(),
    theirs: newBond(),
    memo: '',
  };
}

export const newPower = (): Power => ({ id: uid('p'), name: '', cost: '', effect: '' });
export const newExtra = (): Extra => ({
  id: uid('e'),
  name: '',
  cost: '',
  effect: '',
  weakness: '',
  weaknessEffect: '',
});

export function newCharacter(name = ''): Character {
  return {
    id: uid('ch'),
    name,
    trueForm: '',
    age: '',
    gender: '',
    player: '',
    stats: { henge: 0, kemono: 0, otona: 0, kodomo: 0 },
    powers: [],
    extras: [],
    connections: [newTownConnection()],
    resources: { wonder: 0, feelings: 0, dreams: 0, memories: 0 },
    log: [],
    dreamShare: true,
    intro: '',
    memo: '',
  };
}

export const defaultRules = (): Rules => ({
  costs: [...DEFAULT_COSTS],
  tightBonus: DEFAULT_TIGHT_BONUS,
  tightScope: DEFAULT_TIGHT_SCOPE,
});

export function initialData(): TableData {
  return { characters: [newCharacter()], rules: defaultRules() };
}

/* ---------- 讀取 ---------- */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const id = (v: unknown, prefix: string): string =>
  typeof v === 'string' && v.trim() ? v : uid(prefix);

function sanitizeBond(raw: unknown, fallbackDepth: number): Bond {
  const r = isRecord(raw) ? raw : {};
  return { content: str(r.content), depth: clampDepth(num(r.depth, fallbackDepth)) };
}

function sanitizeConnection(raw: unknown): Connection | null {
  if (!isRecord(raw)) return null;
  const town = raw.town === true;
  return {
    id: id(raw.id, 'c'),
    town,
    name: str(raw.name),
    targetId: !town && typeof raw.targetId === 'string' ? raw.targetId : null,
    mine: sanitizeBond(raw.mine, town ? TOWN_DEPTH : 1),
    theirs: sanitizeBond(raw.theirs, town ? TOWN_DEPTH : 1),
    memo: str(raw.memo),
  };
}

function sanitizePower(raw: unknown): Power | null {
  if (!isRecord(raw)) return null;
  return { id: id(raw.id, 'p'), name: str(raw.name), cost: str(raw.cost), effect: str(raw.effect) };
}

function sanitizeExtra(raw: unknown): Extra | null {
  if (!isRecord(raw)) return null;
  return {
    id: id(raw.id, 'e'),
    name: str(raw.name),
    cost: str(raw.cost),
    effect: str(raw.effect),
    weakness: str(raw.weakness),
    weaknessEffect: str(raw.weaknessEffect),
  };
}

const isResourceKey = (v: unknown): v is ResourceKey =>
  typeof v === 'string' && (RESOURCE_KEYS as readonly string[]).includes(v);

function sanitizeLog(raw: unknown): LogEntry | null {
  if (!isRecord(raw) || !isResourceKey(raw.resource)) return null;
  const delta = num(raw.delta, Number.NaN);
  const after = num(raw.after, Number.NaN);
  if (!Number.isFinite(delta) || !Number.isFinite(after)) return null;
  return {
    id: id(raw.id, 'l'),
    at: str(raw.at),
    resource: raw.resource,
    delta: Math.round(delta),
    after: clampResource(after),
    reason: str(raw.reason),
  };
}

const list = <T>(v: unknown, fix: (x: unknown) => T | null, limit: number): T[] =>
  Array.isArray(v)
    ? v
        .map(fix)
        .filter((x): x is T => x !== null)
        .slice(0, limit)
    : [];

/** 讀一個角色（壞掉的欄位用預設值）；不是物件時 null */
export function sanitizeCharacter(raw: unknown): Character | null {
  if (!isRecord(raw)) return null;
  const base = newCharacter();
  const stats = isRecord(raw.stats) ? raw.stats : {};
  const res = isRecord(raw.resources) ? raw.resources : {};
  const conns = list(raw.connections, sanitizeConnection, ROW_LIMIT + 1);
  /* 小鎮固定一個、放第一列 */
  const town = conns.find((c) => c.town) ?? newTownConnection();
  const others = conns.filter((c) => !c.town).slice(0, ROW_LIMIT);
  return {
    ...base,
    id: id(raw.id, 'ch'),
    name: str(raw.name),
    trueForm: str(raw.trueForm),
    age: str(raw.age),
    gender: str(raw.gender),
    player: str(raw.player),
    stats: {
      henge: clampStat(num(stats.henge, 0)),
      kemono: clampStat(num(stats.kemono, 0)),
      otona: clampStat(num(stats.otona, 0)),
      kodomo: clampStat(num(stats.kodomo, 0)),
    },
    powers: list(raw.powers, sanitizePower, ROW_LIMIT),
    extras: list(raw.extras, sanitizeExtra, ROW_LIMIT),
    connections: [town, ...others],
    resources: {
      wonder: clampResource(num(res.wonder, 0)),
      feelings: clampResource(num(res.feelings, 0)),
      dreams: clampResource(num(res.dreams, 0)),
      memories: clampResource(num(res.memories, 0)),
    },
    log: list(raw.log, sanitizeLog, Number.POSITIVE_INFINITY).slice(-LOG_LIMIT),
    dreamShare: raw.dreamShare !== false,
    intro: str(raw.intro),
    memo: str(raw.memo),
  };
}

export function sanitizeRules(raw: unknown): Rules {
  const r = isRecord(raw) ? raw : {};
  const costs = Array.isArray(r.costs) ? r.costs : [];
  return {
    costs: DEFAULT_COSTS.map((d, i) => clampInt(num(costs[i], d), 0, COST_MAX)),
    tightBonus: clampInt(num(r.tightBonus, DEFAULT_TIGHT_BONUS), 0, BONUS_MAX),
    tightScope: (TIGHT_SCOPES as readonly unknown[]).includes(r.tightScope)
      ? (r.tightScope as TightScope)
      : DEFAULT_TIGHT_SCOPE,
  };
}

/**
 * 讀整桌（自動存檔、專案檔）：`characters` 不是陣列時 null；重複的 id 重新編號；
 * 連結整理成雙方一致（normalizeLinks）。
 */
export function sanitizeData(raw: unknown): TableData | null {
  if (!isRecord(raw) || !Array.isArray(raw.characters)) return null;
  const seen = new Set<string>();
  const characters = raw.characters
    .map(sanitizeCharacter)
    .filter((c): c is Character => c !== null)
    .slice(0, CHARACTER_LIMIT);
  for (const c of characters) {
    if (seen.has(c.id)) c.id = uid('ch');
    seen.add(c.id);
    const ids = new Set<string>();
    for (const conn of c.connections) {
      if (ids.has(conn.id)) conn.id = uid('c');
      ids.add(conn.id);
    }
  }
  const data: TableData = {
    characters: characters.length ? characters : [newCharacter()],
    rules: sanitizeRules(raw.rules),
  };
  normalizeLinks(data);
  return data;
}

export function readProject(raw: unknown): TableProject | null {
  const data = sanitizeData(raw);
  if (!data) return null;
  const cur = isRecord(raw) && typeof raw.currentId === 'string' ? raw.currentId : null;
  return {
    ...data,
    currentId: data.characters.some((c) => c.id === cur) ? cur : data.characters[0].id,
  };
}

/* ---------- 查詢 ---------- */

export function currentCharacter(data: TableData, currentId: string | null): Character {
  return data.characters.find((c) => c.id === currentId) ?? data.characters[0];
}

/** 清單、輸出用的名字：空白時「無名的角色」 */
export const characterLabel = (c: Character): string => c.name.trim() || S.model.unnamed;

/** 緣分的對象的名字（連結時用對方現在的名字） */
export function connectionName(conn: Connection, characters: readonly Character[]): string {
  if (conn.targetId) {
    const t = characters.find((c) => c.id === conn.targetId);
    if (t) return characterLabel(t);
  }
  return conn.name.trim();
}

export interface Settlement {
  /** 自己向外的深度合計 */
  wonder: number;
  /** 別人向自己的深度合計 */
  feelings: number;
  /** 雙方都是 5 的緣分數 */
  tight: number;
  /** 加成（tight × tightBonus） */
  bonus: number;
}

/** 這條緣分算不算緊密的緣分（雙方的深度都是 5，且在規則設定的範圍裡） */
export function isTight(conn: Connection, rules: Pick<Rules, 'tightScope'>): boolean {
  if (conn.mine.depth !== DEPTH_MAX || conn.theirs.depth !== DEPTH_MAX) return false;
  switch (rules.tightScope) {
    case 'all':
      return true;
    case 'linked':
      return !conn.town && conn.targetId !== null;
    default:
      return !conn.town;
  }
}

/** 幕間結算會得到的奇妙與思念（3.3） */
export function settlement(c: Character, rules: Rules): Settlement {
  let wonder = 0;
  let feelings = 0;
  let tight = 0;
  for (const conn of c.connections) {
    wonder += conn.mine.depth;
    feelings += conn.theirs.depth;
    if (isTight(conn, rules)) tight++;
  }
  return { wonder, feelings, tight, bonus: tight * rules.tightBonus };
}

/** 從深度 from 加強到 to 需要的夢（每一階的合計；to ≤ from 時 0） */
export function upgradeCost(from: number, to: number, costs: readonly number[]): number {
  let total = 0;
  for (let d = Math.max(from, DEPTH_MIN) + 1; d <= Math.min(to, DEPTH_MAX); d++)
    total += costs[d - 1] ?? 0;
  return total;
}

export type BondIssue = 'likeMax' | 'loveMin' | 'acceptOnly';

/** 內容與深度不合的地方（3.5；只提醒、不擋） */
export function bondIssues(bond: Bond, side: 'mine' | 'theirs'): BondIssue[] {
  const t = bond.content.trim();
  const out: BondIssue[] = [];
  if (t === S.emotions.like && bond.depth > 2) out.push('likeMax');
  if (t === S.emotions.love && bond.depth < 2) out.push('loveMin');
  if (side === 'mine' && t === S.emotions.accept) out.push('acceptOnly');
  return out;
}

/* ---------- 修改（傳入的資料直接改：給 Immer 的 draft 用） ---------- */

/**
 * 加一筆紀錄並改值（夾在 0～上限）；回傳實際的增減。實際沒有變化時不記
 * （logZero：照樣記一筆 0，例如第一次邂逅時不花夢的加強）。
 */
export function changeResource(
  c: Character,
  key: ResourceKey,
  delta: number,
  reason: string,
  at: string,
  logZero = false,
): number {
  const before = c.resources[key];
  const after = clampResource(before + delta);
  const real = after - before;
  if (real === 0 && !logZero) return 0;
  c.resources[key] = after;
  c.log.push({ id: uid('l'), at, resource: key, delta: real, after, reason });
  if (c.log.length > LOG_LIMIT) c.log.splice(0, c.log.length - LOG_LIMIT);
  return real;
}

/** 把值設成 value（記一筆「直接修改」，前後一樣時不記） */
export function setResource(
  c: Character,
  key: ResourceKey,
  value: number,
  reason: string,
  at: string,
): void {
  changeResource(c, key, clampResource(value) - c.resources[key], reason, at);
}

/** 幕間結算：奇妙 += 向外的合計＋加成、思念 += 向內的合計＋加成 */
export function settle(c: Character, rules: Rules, at: string): Settlement {
  const s = settlement(c, rules);
  const reason = s.tight ? S.log.settleTight(s.tight, s.bonus) : S.log.settle;
  changeResource(c, 'wonder', s.wonder + s.bonus, reason, at);
  changeResource(c, 'feelings', s.feelings + s.bonus, reason, at);
  return s;
}

const findChar = (data: TableData, charId: string) => data.characters.find((c) => c.id === charId);

/** 連結對象那邊回頭指著自己的緣分 */
export function backConnection(
  data: TableData,
  charId: string,
  conn: Connection,
): Connection | undefined {
  if (!conn.targetId) return undefined;
  return findChar(data, conn.targetId)?.connections.find((x) => x.targetId === charId);
}

/** 改了 mine／theirs 之後，把對方那一面改成一樣 */
export function mirrorConnection(data: TableData, charId: string, conn: Connection): void {
  const back = backConnection(data, charId, conn);
  if (!back) return;
  back.theirs = { ...conn.mine };
  back.mine = { ...conn.theirs };
}

/**
 * 連結（或取消連結）同桌的角色：
 * - 對方已經有指著自己的緣分：雙方各自的「你→對方」為準，另一面照抄。
 * - 對方還沒有：在對方那裡新增一條（對方的「你→對方」＝這裡記的「對方→你」）。
 * - 取消：兩邊都變成沒有連結（名字留著）。
 * 連到自己、不存在的角色、已經連過的對象時不做事並回傳 false。
 */
export function linkConnection(
  data: TableData,
  charId: string,
  connId: string,
  targetId: string | null,
): boolean {
  const me = findChar(data, charId);
  const conn = me?.connections.find((x) => x.id === connId);
  if (!me || !conn || conn.town) return false;
  if (targetId === conn.targetId) return false;
  /* 先拆掉原本的連結 */
  if (conn.targetId) {
    const back = backConnection(data, charId, conn);
    const old = findChar(data, conn.targetId);
    if (old) conn.name = old.name;
    if (back) {
      back.targetId = null;
      back.name = me.name;
    }
    conn.targetId = null;
  }
  if (!targetId) return true;
  const target = findChar(data, targetId);
  if (!target || target.id === charId) return false;
  if (me.connections.some((x) => x.targetId === targetId)) return false;
  conn.targetId = targetId;
  conn.name = target.name;
  const back = target.connections.find((x) => !x.town && x.targetId === charId);
  if (back) {
    conn.theirs = { ...back.mine };
    back.theirs = { ...conn.mine };
    back.name = me.name;
  } else {
    if (target.connections.length > ROW_LIMIT) return true;
    target.connections.push({
      ...newConnection(me.name),
      targetId: charId,
      mine: { ...conn.theirs },
      theirs: { ...conn.mine },
    });
  }
  return true;
}

/** 刪一條緣分（小鎮不能刪）：有連結時對方那條變成沒有連結 */
export function removeConnection(data: TableData, charId: string, connId: string): void {
  const me = findChar(data, charId);
  const conn = me?.connections.find((x) => x.id === connId);
  if (!me || !conn || conn.town) return;
  const back = backConnection(data, charId, conn);
  if (back) {
    back.targetId = null;
    back.name = me.name;
  }
  me.connections = me.connections.filter((x) => x.id !== connId);
}

/** 刪一個角色：別人指著它的緣分變成沒有連結（名字留著） */
export function removeCharacter(data: TableData, charId: string): void {
  const gone = findChar(data, charId);
  if (!gone) return;
  data.characters = data.characters.filter((c) => c.id !== charId);
  for (const c of data.characters)
    for (const conn of c.connections)
      if (conn.targetId === charId) {
        conn.targetId = null;
        conn.name = gone.name;
      }
}

/** 複製一個角色（新 id；複本的緣分都不連結，名字留著；紀錄不帶） */
export function copyCharacter(c: Character, characters: readonly Character[]): Character {
  return {
    ...structuredClone(c),
    id: uid('ch'),
    name: c.name.trim() ? S.model.copyName(c.name.trim()) : '',
    connections: c.connections.map((conn) => ({
      ...structuredClone(conn),
      id: uid(conn.town ? 't' : 'c'),
      name: conn.targetId
        ? (characters.find((x) => x.id === conn.targetId)?.name ?? conn.name)
        : conn.name,
      targetId: null,
    })),
    powers: c.powers.map((p) => ({ ...p, id: uid('p') })),
    extras: c.extras.map((e) => ({ ...e, id: uid('e') })),
    log: [],
  };
}

/** 改角色的名字：連結著它的緣分的名字也跟著改（取消連結時留下的名字才會是新的） */
export function renameCharacter(data: TableData, charId: string, name: string): void {
  const me = findChar(data, charId);
  if (!me) return;
  me.name = name;
  for (const c of data.characters)
    for (const conn of c.connections) if (conn.targetId === charId) conn.name = name;
}

/**
 * 同伴之間的緣分（3.6）：還沒有互相連結的每一對角色，各自新增一條連結的緣分；
 * 深度：這一桌兩個角色時 2、三個以上時 1。回傳新增了幾對。
 */
export function addCompanionBonds(data: TableData): number {
  const cs = data.characters;
  const depth = cs.length === 2 ? 2 : 1;
  let pairs = 0;
  for (let i = 0; i < cs.length; i++)
    for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i];
      const b = cs[j];
      if (a.connections.some((x) => x.targetId === b.id)) continue;
      if (b.connections.some((x) => x.targetId === a.id)) continue;
      if (a.connections.length > ROW_LIMIT || b.connections.length > ROW_LIMIT) continue;
      a.connections.push({
        ...newConnection(b.name),
        targetId: b.id,
        mine: newBond(depth),
        theirs: newBond(depth),
      });
      b.connections.push({
        ...newConnection(a.name),
        targetId: a.id,
        mine: newBond(depth),
        theirs: newBond(depth),
      });
      pairs++;
    }
  return pairs;
}

/**
 * 連結整理成雙方一致（讀檔時）：連到不存在的角色、自己、同一個對象第二次的取消連結；
 * 對方沒有回頭的緣分時取消連結；有的話雙方各自的「你→對方」為準，另一面照抄。
 */
export function normalizeLinks(data: TableData): void {
  const ids = new Set(data.characters.map((c) => c.id));
  for (const c of data.characters) {
    const used = new Set<string>();
    for (const conn of c.connections) {
      if (!conn.targetId) continue;
      if (conn.town || !ids.has(conn.targetId) || conn.targetId === c.id || used.has(conn.targetId))
        conn.targetId = null;
      else used.add(conn.targetId);
    }
  }
  for (const c of data.characters)
    for (const conn of c.connections) {
      if (!conn.targetId) continue;
      const back = backConnection(data, c.id, conn);
      if (!back) conn.targetId = null;
    }
  for (const c of data.characters)
    for (const conn of c.connections) {
      const back = backConnection(data, c.id, conn);
      if (back) conn.theirs = { ...back.mine };
    }
}

/** 給予夢（夢的分配）：amounts 是角色 id → 幾個；回傳實際給了幾個角色 */
export function shareDreams(
  data: TableData,
  amounts: Readonly<Record<string, number>>,
  at: string,
): number {
  let n = 0;
  for (const c of data.characters) {
    const a = Math.round(amounts[c.id] ?? 0);
    if (a > 0 && changeResource(c, 'dreams', a, S.log.share, at) !== 0) n++;
  }
  return n;
}

/** 新的場次：奇妙、思念、夢歸零（回憶留著） */
export function newSession(data: TableData, at: string): void {
  for (const c of data.characters)
    for (const key of ['wonder', 'feelings', 'dreams'] as const)
      setResource(c, key, 0, S.log.newSession, at);
}

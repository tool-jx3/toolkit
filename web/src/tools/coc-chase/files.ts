/**
 * 準備檔與隊伍名單（規格 2、3.8）：
 * - 本站的格式：`{ app: 'trpg-toolkit/coc-chase', kind: 'prep' | 'party', version: 1, … }`。
 *   準備檔＝標題、規則、地點（朗讀文字、之後的險境或障礙、簡易規則的挑戰）與 NPC；不存位置、輪數與日誌，可以一直重用。
 *   隊伍名單＝調查員（不存陣營，讀入時選）。
 * - 讀得懂 mkapornaky/coc-chase-manager（MIT）的檔案（`version` 1～3）：準備的追逐（`locations`、`npcs`；第 1 版的
 *   `hazards` 另外放）、隊伍名單（`investigators`）、自動存檔（`participants`、`left_behind`；進行中的狀態不讀）。
 * - CCFOLIA 的角色資料（剪貼簿 JSON）：狀態、參數、聊天面板的檢定 → 卡庫的一張卡。
 */
import { type JsonFix, parseCharacterClipboard } from '@/ccfolia';
import { movementRate7 } from '@/core/coc';
import {
  blankProfile,
  CHAR_KEYS,
  type CharKey,
  type ChaseData,
  cleanObstacle,
  cleanProfile,
  cut,
  type Difficulty,
  LIMITS,
  listOf,
  type Member,
  makeId,
  memberFrom,
  type Obstacle,
  obj,
  type Profile,
  profileOf,
  type Side,
  type SkillEntry,
  type Spot,
} from './model';
import { S } from './strings';

export const FILE_APP = 'trpg-toolkit/coc-chase';
export const FILE_VERSION = 1;
/** coc-chase-manager 讀得懂的版本 */
const MANAGER_VERSIONS = [1, 2, 3];

export interface PrepNpc {
  profile: Profile;
  side: Side;
  /** 搭乘的載具：同一個檔裡的第幾個 NPC（沒有時 null） */
  rider: number | null;
}

export type ReadResult =
  | {
      ok: true;
      kind: 'prep';
      source: 'toolkit' | 'manager';
      title: string;
      mode: ChaseData['mode'] | null;
      spots: Spot[];
      npcs: PrepNpc[];
      /** 自動存檔裡的調查員（coc-chase-manager 的 autosave） */
      pcs: PrepNpc[];
    }
  | { ok: true; kind: 'party'; source: 'toolkit' | 'manager'; members: Profile[] }
  | { ok: false; error: ReadError; detail?: string };

export type ReadError =
  | 'json'
  | 'shape'
  | 'newer'
  | 'version'
  | 'bad-member'
  | 'bad-spot'
  | 'too-many';

/* ---------- 寫 ---------- */

const spotOut = (s: Spot) => ({
  name: s.name,
  text: s.text,
  obstacle: s.obstacle,
  check: s.check,
  alt: s.alt,
  level: s.level,
});

const profileOut = (p: Profile) => {
  const q = profileOf(p);
  return {
    name: q.name,
    pc: q.pc,
    dex: q.dex,
    mov: q.mov,
    movAuto: q.movAuto,
    speed: q.speed,
    chars: q.chars,
    age: q.age,
    hp: q.hp,
    build: q.build,
    luck: q.luck,
    skills: q.skills,
    tier: q.tier,
    notes: q.notes,
  };
};

/** 準備檔：地點、險境與障礙、挑戰與 NPC（開始時被甩開的也存）；調查員不存 */
export function prepFile(d: ChaseData): string {
  const npcs = [...d.members, ...d.std.benched].filter((m) => !m.pc);
  const index = new Map(npcs.map((m, i) => [m.id, i]));
  return JSON.stringify(
    {
      app: FILE_APP,
      kind: 'prep',
      version: FILE_VERSION,
      title: d.title,
      mode: d.mode,
      spots: d.spots.map(spotOut),
      npcs: npcs.map((m) => ({
        ...profileOut(m),
        side: m.side,
        rider: m.rider !== null ? (index.get(m.rider) ?? null) : null,
      })),
    },
    null,
    2,
  );
}

/** 隊伍名單：調查員（不存陣營） */
export function partyFile(d: ChaseData): string {
  const pcs = [...d.members, ...d.std.benched].filter((m) => m.pc);
  return JSON.stringify(
    { app: FILE_APP, kind: 'party', version: FILE_VERSION, members: pcs.map(profileOut) },
    null,
    2,
  );
}

/* ---------- 讀：本站的格式 ---------- */

class Bad extends Error {
  constructor(
    public code: ReadError,
    detail = '',
  ) {
    super(detail);
  }
}

function toolkitSpot(v: unknown): Spot {
  const o = obj(v);
  if (!o) throw new Bad('bad-spot');
  const lv = (x: unknown): Difficulty => (x === 'hard' || x === 'extreme' ? x : 'regular');
  return {
    id: makeId('s'),
    name: cut(o.name, LIMITS.name),
    text: cut(o.text, LIMITS.text),
    obstacle: cleanObstacle(o.obstacle),
    check: cut(o.check, LIMITS.check),
    alt: cut(o.alt, LIMITS.check),
    level: lv(o.level),
  };
}

function readToolkit(o: Record<string, unknown>): ReadResult {
  const version = o.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1)
    throw new Bad('version', String(version));
  if (version > FILE_VERSION) throw new Bad('newer', String(version));
  if (o.kind === 'party') {
    const raw = listOf(o.members);
    if (raw.length > LIMITS.members) throw new Bad('too-many', String(raw.length));
    return {
      ok: true,
      kind: 'party',
      source: 'toolkit',
      members: raw.map((m) => {
        const x = obj(m);
        if (!x) throw new Bad('bad-member');
        return { ...cleanProfile(x), pc: true };
      }),
    };
  }
  if (o.kind !== 'prep') throw new Bad('shape');
  const spots = listOf(o.spots);
  const npcs = listOf(o.npcs);
  if (spots.length > LIMITS.spots) throw new Bad('too-many', String(spots.length));
  if (npcs.length > LIMITS.members) throw new Bad('too-many', String(npcs.length));
  return {
    ok: true,
    kind: 'prep',
    source: 'toolkit',
    title: cut(o.title, LIMITS.title),
    mode: o.mode === 'simple' ? 'simple' : o.mode === 'standard' ? 'standard' : null,
    spots: spots.map(toolkitSpot),
    npcs: npcs.map((m) => {
      const x = obj(m);
      if (!x) throw new Bad('bad-member');
      const rider = typeof x.rider === 'number' && Number.isInteger(x.rider) ? x.rider : null;
      return {
        profile: { ...cleanProfile(x), pc: false },
        side: x.side === 'fleeing' ? 'fleeing' : 'pursuer',
        rider: rider !== null && rider >= 0 && rider < npcs.length ? rider : null,
      };
    }),
    pcs: [],
  };
}

/* ---------- 讀：coc-chase-manager 的格式 ---------- */

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const optInt = (v: unknown, field: string): number | null => {
  if (v === null || v === undefined) return null;
  if (!isInt(v)) throw new Bad('bad-member', field);
  return v;
};

/** 他們的參與者：name、dex、mov、speed_value 必填（整數），side 只能是 pursuer／fleeing */
function managerMember(
  v: unknown,
  needSide: boolean,
): { p: Profile; side: Side; car: string | null } {
  const o = obj(v);
  if (!o || typeof o.name !== 'string' || !o.name.trim()) throw new Bad('bad-member');
  const name = o.name;
  for (const k of ['dex', 'mov', 'speed_value'])
    if (!isInt(o[k])) throw new Bad('bad-member', `${name}: ${k}`);
  let side: Side = 'pursuer';
  if (needSide || o.side !== undefined) {
    if (o.side !== 'pursuer' && o.side !== 'fleeing') {
      if (needSide) throw new Bad('bad-member', `${name}: side`);
    } else side = o.side;
  }
  const hp = optInt(o.hp, 'hp');
  const build = optInt(o.build, 'build');
  const p: Profile = {
    ...blankProfile(),
    name: cut(name, LIMITS.name).trim(),
    pc: o.investigator === true,
    dex: clampTo(o.dex as number, LIMITS.stat),
    mov: clampTo(o.mov as number, LIMITS.mov),
    speed: clampTo(o.speed_value as number, LIMITS.stat),
    hp: hp === null ? null : clampTo(hp, LIMITS.hp),
    hpMax: optInt(o.max_hp, 'max_hp') ?? hp,
    build: build === null ? null : clampTo(build, LIMITS.build),
    buildMax: optInt(o.max_build, 'max_build') ?? build,
    notes: cut(typeof o.notes === 'string' ? o.notes : '', LIMITS.notes),
  };
  return { p, side, car: typeof o.vehicle === 'string' && o.vehicle ? o.vehicle : null };
}

const clampTo = (n: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, n));

function managerHazard(v: unknown): Obstacle | null {
  if (v === null || v === undefined) return null;
  const o = obj(v);
  if (!o) throw new Bad('bad-spot');
  /* 第 2 版允許空的 {}（＝沒有險境） */
  if (!Object.keys(o).length) return null;
  if (typeof o.name !== 'string') throw new Bad('bad-spot', 'hazard name');
  const kind = o.kind ?? 'hazard';
  if (kind !== 'hazard' && kind !== 'barrier') throw new Bad('bad-spot', `kind ${String(kind)}`);
  const level = o.difficulty ?? 'regular';
  if (level !== 'regular' && level !== 'hard' && level !== 'extreme')
    throw new Bad('bad-spot', `difficulty ${String(level)}`);
  const hp = optInt(o.hp, 'hp');
  return {
    kind,
    name: cut(o.name, LIMITS.obstacleName),
    skill: cut(typeof o.skill === 'string' ? o.skill : '', LIMITS.check),
    level,
    notes: cut(typeof o.notes === 'string' ? o.notes : '', LIMITS.notes),
    hp: kind === 'barrier' ? (hp ?? 0) : null,
    hpMax: kind === 'barrier' ? (optInt(o.max_hp, 'max_hp') ?? hp ?? 0) : null,
  };
}

function managerSpot(name: unknown, text: unknown, hazard: unknown): Spot {
  if (typeof name !== 'string') throw new Bad('bad-spot', 'name');
  return {
    id: makeId('s'),
    name: cut(name, LIMITS.name),
    text: cut(typeof text === 'string' ? text : '', LIMITS.text),
    obstacle: managerHazard(hazard),
    check: '',
    alt: '',
    level: 'regular',
  };
}

/** 第 1 版：險境另外放（`hazards` 的鍵是「在第幾個地點之後」） */
function v1Hazards(v: unknown): Map<number, unknown> {
  const o = v === undefined ? {} : obj(v);
  if (!o) throw new Bad('bad-spot', 'hazards');
  const out = new Map<number, unknown>();
  for (const [k, h] of Object.entries(o)) {
    if (!/^\d+$/.test(k)) throw new Bad('bad-spot', `hazards ${k}`);
    out.set(Number(k), h);
  }
  return out;
}

function managerSpots(o: Record<string, unknown>, version: number): Spot[] {
  if (!Array.isArray(o.locations)) throw new Bad('shape', 'locations');
  const locs = o.locations;
  if (locs.length > LIMITS.spots) throw new Bad('too-many', String(locs.length));
  if (version === 1) {
    const hazards = v1Hazards(o.hazards);
    const desc = obj(o.descriptions) ?? {};
    return locs.map((l, i) => {
      if (typeof l === 'string') return managerSpot(l, desc[String(i)], hazards.get(i));
      const x = obj(l);
      if (!x) throw new Bad('bad-spot');
      return managerSpot(x.name, x.description, hazards.get(i));
    });
  }
  return locs.map((l) => {
    const x = obj(l);
    if (!x) throw new Bad('bad-spot');
    return managerSpot(x.name, x.description, x.hazard_after);
  });
}

function linkRiders(list: { p: Profile; side: Side; car: string | null }[]): PrepNpc[] {
  return list.map((x) => {
    const i = x.car ? list.findIndex((y) => y.p.name === x.car && y.p.build !== null) : -1;
    return { profile: x.p, side: x.side, rider: i >= 0 ? i : null };
  });
}

function readManager(o: Record<string, unknown>): ReadResult {
  const version = o.version;
  if (!isInt(version)) throw new Bad('version', String(version));
  if (!MANAGER_VERSIONS.includes(version))
    throw new Bad(version > 3 ? 'newer' : 'version', String(version));
  /* 隊伍名單：陣營不存（舊檔的 side 不理），讀入時選 */
  if (Array.isArray(o.investigators) && !Array.isArray(o.locations)) {
    if (o.investigators.length > LIMITS.members)
      throw new Bad('too-many', String(o.investigators.length));
    return {
      ok: true,
      kind: 'party',
      source: 'manager',
      members: o.investigators.map((m) => ({ ...managerMember(m, false).p, pc: true })),
    };
  }
  const spots = managerSpots(o, version);
  /* 自動存檔：participants（＋left_behind）；第 1～2 版的調查員是名字的清單 */
  if (Array.isArray(o.participants)) {
    const pcNames = new Set(
      listOf(o.investigators).filter((x): x is string => typeof x === 'string'),
    );
    const all = [...o.participants, ...listOf(o.left_behind)];
    if (all.length > LIMITS.members) throw new Bad('too-many', String(all.length));
    const people = all.map((m) => managerMember(m, true));
    for (const x of people) if (pcNames.has(x.p.name)) x.p.pc = true;
    const linked = linkRiders(people);
    return {
      ok: true,
      kind: 'prep',
      source: 'manager',
      title: '',
      mode: 'standard',
      spots,
      npcs: linked.filter((x) => !x.profile.pc),
      pcs: linked.filter((x) => x.profile.pc),
    };
  }
  const npcs = listOf(o.npcs);
  if (npcs.length > LIMITS.members) throw new Bad('too-many', String(npcs.length));
  return {
    ok: true,
    kind: 'prep',
    source: 'manager',
    title: '',
    mode: 'standard',
    spots,
    npcs: linkRiders(npcs.map((m) => managerMember(m, true))).map((x) => ({
      ...x,
      profile: { ...x.profile, pc: false },
    })),
    pcs: [],
  };
}

/** 讀準備檔或隊伍名單（本站的格式或 coc-chase-manager 的第 1～3 版） */
export function readChaseFile(text: string): ReadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^﻿/, ''));
  } catch {
    return { ok: false, error: 'json' };
  }
  const o = obj(raw);
  if (!o) return { ok: false, error: 'shape' };
  try {
    if (o.app === FILE_APP) return readToolkit(o);
    if ('version' in o && ('locations' in o || 'investigators' in o || 'participants' in o))
      return readManager(o);
    return { ok: false, error: 'shape' };
  } catch (e) {
    if (e instanceof Bad) return { ok: false, error: e.code, detail: e.message };
    return { ok: false, error: 'shape' };
  }
}

/** 準備檔的 NPC 變成參與者（搭乘的載具接回去） */
export function prepMembers(list: readonly PrepNpc[]): Member[] {
  const out = list.map((x) => memberFrom(x.profile, x.side));
  list.forEach((x, i) => {
    if (x.rider !== null && x.rider !== i && out[x.rider]?.build !== null && out[x.rider])
      out[i].rider = out[x.rider].id;
  });
  return out;
}

/* ---------- CCFOLIA 的角色資料 ---------- */

export type CcfoliaError = 'syntax' | 'root' | 'kind' | 'data' | 'empty';

const NFKC = (s: string) => s.normalize('NFKC').trim();
const numberOf = (s: unknown): number | null => {
  const m = /-?\d+/.exec(NFKC(String(s ?? '')));
  return m ? Number(m[0]) : null;
};
const CHAR_ALIASES: Readonly<Record<string, CharKey | 'DEX'>> = {
  STR: 'STR',
  CON: 'CON',
  SIZ: 'SIZ',
  DEX: 'DEX',
  APP: 'APP',
  INT: 'INT',
  POW: 'POW',
  EDU: 'EDU',
};
/** 由屬性算的檢定，不當成技能：整個名稱比對（理智、幸運、靈感、知識…） */
const DERIVED_CHECKS = new Set([
  '理智檢定',
  '理智',
  '幸運',
  '靈感',
  '知識',
  'アイデア',
  '幸運値',
  '正気度ロール',
  '正気度',
  'SANチェック',
  'SAN値',
  'SAN',
  'SANITY',
  'SANITY ROLL',
  'LUCK',
  'IDEA',
  'KNOW',
  'KNOWLEDGE',
]);
/** 屬性的檢定：屬性名後面不接英文字母（STR、DEX×5、POW（意志）；Intimidate、Appraise、Conceal 不算） */
const CHAR_CHECK = /^(STR|CON|SIZ|DEX|APP|INT|POW|EDU)(?![A-Z])/i;

/**
 * 追逐常用的技能（讀 CCFOLIA 的角色資料時優先，規格 3.10）：一組一組依重要的順序，每組是繁中、日文、英文的常見名稱；
 * 名稱相同或以它開頭（「駕駛（飛機）」「格鬥（鬥毆）」）都算。
 */
export const CHASE_SKILL_GROUPS: readonly (readonly string[])[] = [
  ['閃避', '回避', 'Dodge'],
  ['攀爬', '登攀', 'Climb'],
  ['跳躍', 'Jump'],
  ['游泳', '水泳', 'Swim'],
  ['投擲', 'Throw'],
  ['汽車駕駛', '運転', 'Drive'],
  ['駕駛', '操縦', 'Pilot'],
  ['騎術', '乗馬', 'Ride'],
  ['導航', 'ナビゲート', 'Navigate'],
  ['偵查', '目星', 'Spot Hidden'],
  ['聆聽', '聞き耳', 'Listen'],
  ['潛行', '隠密', 'Stealth'],
  ['追蹤', '追跡', 'Track'],
  ['格鬥', '近接戦闘', 'Fighting'],
  ['射擊', '射撃', 'Firearms'],
  ['鎖匠', '鍵開け', 'Locksmith'],
  ['急救', '応急手当', 'First Aid'],
  ['機械維修', '機械修理', 'Mechanical Repair'],
  ['操作重型機械', '重機械操作', 'Operate Heavy Machinery'],
  ['心理學', '心理学', 'Psychology'],
  ['說服', '説得', 'Persuade'],
  ['恐嚇', '威圧', 'Intimidate'],
  ['話術', '言いくるめ', 'Fast Talk'],
  ['魅惑', 'Charm'],
];

/** 追逐常用的第幾組（不是時 -1） */
export function chaseSkillRank(name: string): number {
  const n = NFKC(name).toLowerCase();
  return CHASE_SKILL_GROUPS.findIndex((g) =>
    g.some((alias) => {
      const a = alias.toLowerCase();
      return n === a || n.startsWith(a);
    }),
  );
}

/** 技能超過上限時：追逐常用的優先（依組的順序，同組依技能值），其餘依技能值高到低 */
export function pickChaseSkills(all: readonly SkillEntry[], limit = LIMITS.skills): SkillEntry[] {
  const ranked = all.map((s, i) => ({ s, i, r: chaseSkillRank(s.name) }));
  const key = (x: (typeof ranked)[number]) => (x.r < 0 ? CHASE_SKILL_GROUPS.length : x.r);
  return ranked
    .sort((a, b) => key(a) - key(b) || b.s.value - a.s.value || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.s);
}

/**
 * CCFOLIA 的角色資料（剪貼簿 JSON：coc-sheet、coc-npc 的「複製 CCFOLIA 角色」）→ 一張卡：
 * 名字、狀態的 HP 與幸運、參數的屬性與 MOV（沒有時由 STR、DEX、SIZ 算）、體格以外不讀；
 * 聊天面板的 `CC<=值 名稱`（值可以是 `{名稱}`，從參數找）→ 技能（屬性、理智、幸運、靈感、知識除外）。
 * 技能超過上限時追逐常用的優先（`pickChaseSkills`）；`total` 是讀到的技能數；JSON 有錯、修補過才讀到時帶 `repairs`。名字與內容都是空的時不讀（`empty`）。
 */
export function readCcfolia(
  text: string,
):
  | { ok: true; profile: Profile; total: number; repairs?: readonly JsonFix[] }
  | { ok: false; error: CcfoliaError } {
  const r = parseCharacterClipboard(text.trim());
  if (!r.ok) return r;
  const c = r.character;
  if (!c.name.trim() && !c.status.length && !c.params.length && !c.commands.trim())
    return { ok: false, error: 'empty' };
  const params = new Map<string, string>();
  for (const p of c.params) params.set(NFKC(p.label).toUpperCase(), String(p.value));
  const status = new Map<string, { value: number; max: number }>();
  for (const s of c.status) status.set(NFKC(s.label).toUpperCase(), { value: s.value, max: s.max });
  const p = blankProfile();
  p.name = cut(c.name, LIMITS.name).trim() || S.member.unnamed;
  const chars: Partial<Record<CharKey, number>> = {};
  for (const [label, key] of Object.entries(CHAR_ALIASES)) {
    const v = numberOf(params.get(label));
    if (v === null) continue;
    if (key === 'DEX') p.dex = Math.max(0, Math.min(999, v));
    else chars[key] = Math.max(0, Math.min(999, v));
  }
  p.chars = chars;
  p.speed = chars.CON ?? p.speed;
  const hp = status.get('HP') ?? status.get('耐久力');
  if (hp) {
    p.hp = Math.max(0, Math.round(hp.value));
    p.hpMax = Math.max(0, Math.round(hp.max || hp.value));
  }
  const luck = status.get('幸運') ?? status.get('LUCK');
  if (luck) p.luck = Math.max(0, Math.round(luck.value));
  const mov = numberOf(params.get('MOV') ?? params.get('移動力'));
  const auto = movementRate7({
    STR: chars.STR,
    DEX: params.has('DEX') ? p.dex : null,
    SIZ: chars.SIZ,
  });
  if (mov !== null) p.mov = Math.max(0, Math.min(99, mov));
  else if (auto !== null) {
    p.mov = auto;
    p.movAuto = true;
  }
  p.pc = true;
  const skills: SkillEntry[] = [];
  for (const line of c.commands.split(/\r?\n/)) {
    const m = /^S?CC(?:\(-?\d+\))?\s*<=\s*(\S+)\s+(.+)$/i.exec(NFKC(line));
    if (!m) continue;
    const name = cut(m[2].replace(/^【(.+)】$/, '$1').trim(), LIMITS.skillName);
    if (!name || DERIVED_CHECKS.has(name.toUpperCase()) || CHAR_CHECK.test(name)) continue;
    if (/^.+[×*]\s*\d/.test(name)) continue;
    let value = numberOf(
      /^\{(.+)\}$/.test(m[1]) ? params.get(NFKC(m[1].slice(1, -1)).toUpperCase()) : m[1],
    );
    if (value === null) continue;
    value = Math.max(0, Math.min(999, value));
    if (skills.some((s) => s.name === name)) continue;
    skills.push({ name, value });
  }
  p.skills = pickChaseSkills(skills);
  return {
    ok: true,
    profile: p,
    total: skills.length,
    ...(r.repairs ? { repairs: r.repairs } : {}),
  };
}

/** 屬性的鍵（給介面列欄位用） */
export const CHAR_FIELDS: readonly CharKey[] = CHAR_KEYS;

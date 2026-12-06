/**
 * 角色卡的資料（結構化，不再存 HTML）：型別、預設技能表、新角色卡、讀存檔時的整理（壞掉的欄位用預設值）。
 * 規格：docs/refactor/specs/coc-sheet.md 第 3 節。
 */
import type { Rect } from '@/core/image';
import { DEFAULTS, S, SKILL_NAMES, SKILL_NAMES_6 } from './strings';

export const TOOL_ID = 'coc-sheet';
/**
 * 自動存檔、專案檔的資料版本（2026-11-20 起 2：角色卡多了 paletteRefs、paletteRefsPointsOnly；版本 1 照讀，
 * 沒有這兩個欄位就是關。2026-12-05 起 3：6 版的角色卡〔edition、stats6、rollCommand〕、武器的其他傷害式〔damageMore〕、
 * 成長紀錄〔growthLog〕；都只在用到時寫，7 版沒用到時角色卡和以前逐字相同，版本 1、2 照讀）
 */
export const DATA_VERSION = 3;

/** 角色卡上印得下的列數（7 版；6 版見 SKILL_SLOTS_6） */
export const SKILL_SLOTS = 60;
export const SKILL_ROWS_PER_COLUMN = 15;
/** 6 版的技能表：4 欄 × 18 列（沒有困難／極限，一格比較矮；2026-12-05） */
export const SKILL_SLOTS_6 = 72;
export const SKILL_ROWS_PER_COLUMN_6 = 18;
export const WEAPON_SLOTS = 7;
export const GEAR_LINES = 20;
export const ASSET_LINES = 7;
export const MEMO_LINES = 20;
export const CUSTOM_LINES = 8;

/** 頭像框的比例（寬 13：高 16，舊版的裁切框 520×640） */
export const PORTRAIT_ASPECT = 13 / 16;

/** 角色卡上屬性的排列（3×3，最後一格是移動力） */
export const STAT_KEYS = ['STR', 'DEX', 'INT', 'CON', 'APP', 'POW', 'SIZ', 'EDU'] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export const INFO_KEYS = [
  'name',
  'player',
  'occupation',
  'age',
  'sex',
  'residence',
  'birthplace',
] as const;
export type InfoKey = (typeof INFO_KEYS)[number];

/** 背景故事：左欄 5 項、右欄 5 項，每項印的行數 */
export const STORY_KEYS = [
  'description',
  'ideology',
  'people',
  'locations',
  'possessions',
  'traits',
  'injuries',
  'phobias',
  'tomes',
  'encounters',
] as const;
export type StoryKey = (typeof STORY_KEYS)[number];
export const STORY_LINES: Readonly<Record<StoryKey, number>> = Object.freeze({
  description: 4,
  ideology: 4,
  people: 4,
  locations: 4,
  possessions: 5,
  traits: 4,
  injuries: 4,
  phobias: 4,
  tomes: 4,
  encounters: 5,
});

export const FLAG_KEYS = ['majorWound', 'dying', 'unconscious', 'temporary', 'indefinite'] as const;
export type FlagKey = (typeof FLAG_KEYS)[number];

/**
 * 技能列的種類：
 * - skill：一般技能（印成「名稱（初始值）」）
 * - specialty：有專長的技能（印成小字的「名稱（初始值）」＋底線上的專長）
 * - custom：空白列／自訂技能（印成底線上的名稱）
 */
export type SkillKind = 'skill' | 'specialty' | 'custom';
/**
 * 初始值：數字、DEX 的一半（7 版的閃避）、EDU（7 版的母語）、DEX×2（6 版的閃避）、EDU×5（6 版的母語）、沒有（自訂列）
 */
export type SkillBase = number | 'DEX/2' | 'EDU' | 'DEX*2' | 'EDU*5' | null;

/** 版本：7 版（預設，角色卡上沒有 edition）或 6 版 */
export type SheetEdition = 7 | 6;

/** 6 版的檢定指令（BCDice 的克蘇魯：CC 或 CCB） */
export type RollCommand = 'CC' | 'CCB';

export interface Skill {
  id: string;
  /** 預設技能的鍵（SKILL_CATALOG）；自訂列是 null */
  key: string | null;
  kind: SkillKind;
  name: string;
  /** 專長（specialty 才印） */
  specialty: string;
  base: SkillBase;
  occupation: number | null;
  interest: number | null;
  growth: number | null;
  /** 直接填的技能值（null＝自動：初始＋職業＋興趣＋成長） */
  value: number | null;
  /** 成長勾選 */
  checked: boolean;
  /** 有沒有成長勾選框（克蘇魯神話、信用評級沒有） */
  checkable: boolean;
}

export interface Weapon {
  id: string;
  name: string;
  /** 使用的技能（技能列的 id）；null＝直接填技能值 */
  skillId: string | null;
  value: number | null;
  damage: string;
  range: string;
  attacks: string;
  ammo: string;
  malfunction: string;
  /**
   * 其他的傷害式（2026-12-05，例：霰彈槍的中距離、遠距離）：聊天面板多一行「<傷害> <名稱>（<label>）（傷害）」。
   * 只在有的時候有這個欄位（沒有時武器和以前逐字相同）。
   */
  damageMore?: ExtraDamage[];
}

/** 武器的其他傷害式：名稱（可以空白）＋算式 */
export interface ExtraDamage {
  label: string;
  value: string;
}

/** 成長紀錄的一項：技能（技能列的 id）、屬性（`stat:STR`）或理智（`san`）的增減 */
export interface GrowthItem {
  id: string;
  target: string;
  delta: number | null;
  /** 套用時記下的值（取消套用時：欄位的值還是 after 就回到 before，否則手動改過、照留） */
  before?: number | null;
  after?: number | null;
  /** 技能套用到哪一欄（技能值是直接填的：value；否則 growth） */
  field?: 'value' | 'growth';
}

/** 成長紀錄（2026-12-05）：一次劇本的成長，可以套用到角色卡、再取消套用 */
export interface GrowthEntry {
  id: string;
  scenario: string;
  /** 日期（自由文字，預設今天的 YYYY-MM-DD） */
  date: string;
  items: GrowthItem[];
  memo: string;
  applied: boolean;
}

/** 6 版的能力值表：增加分、其他（合計＝基本＋增加分＋其他；基本是 stats） */
export interface Stats6 {
  add: Record<StatKey, number | null>;
  other: Record<StatKey, number | null>;
}

export interface Portrait {
  /** 圖片資產庫（core/assets）的 id */
  assetId: string;
  /** 裁切範圍（原圖座標） */
  crop: Rect;
}

export interface Sheet {
  id: string;
  /** 角色卡名稱（清單上的名稱） */
  title: string;
  info: Record<InfoKey, string>;
  stats: Record<StatKey, number | null>;
  luck: number | null;
  /** 移動力（null＝自動） */
  mov: number | null;
  hp: { max: number | null; current: number | null };
  mp: { max: number | null; current: number | null };
  san: { start: number | null; max: number | null; current: number | null };
  luckNow: number | null;
  flags: Record<FlagKey, boolean>;
  /** 傷害加值（空白＝自動） */
  db: string;
  /** 體格（null＝自動） */
  build: number | null;
  custom: { title: string; text: string };
  portrait: Portrait | null;
  /** 技能點數的總數（null＝自動：EDU×4、INT×2） */
  budget: { occupation: number | null; interest: number | null };
  skills: Skill[];
  weapons: Weapon[];
  story: Record<StoryKey, string>;
  gear: string;
  assets: { spending: string; cash: string; assets: string; other: string };
  memo: string;
  /**
   * CCFOLIA 的參照式聊天面板（2026-11-20）：技能寫進參數，聊天面板用 {技能名} 參照。
   * 只在開的時候有這個欄位（沒開時存檔、專案檔的角色卡和以前逐字相同）。
   */
  paletteRefs?: true;
  /** 參照式時只把有點數的技能寫進參數 */
  paletteRefsPointsOnly?: true;
  /**
   * 6 版（2026-12-05）：只在 6 版的角色卡有（7 版的角色卡沒有這個欄位，和以前逐字相同）。
   * 6 版的 stats 是能力值表的「基本」（3～18 這種原始值），增加分與其他在 stats6。
   */
  edition?: 6;
  stats6?: Stats6;
  /** 6 版的檢定指令；只在 CCB 時有（預設 CC） */
  rollCommand?: 'CCB';
  /** 成長紀錄（2026-12-05）；只在有紀錄時有 */
  growthLog?: GrowthEntry[];
}

/** 匯出 PNG 的頁面：第 1 頁、第 2 頁、兩頁接成一張 */
export type PngPages = '1' | '2' | 'both';

export interface SheetData {
  sheets: Sheet[];
}

/* ---------- 預設技能表（舊版角色卡的 60 格，依序由上而下、由左而右） ---------- */

interface CatalogRow {
  key: string | null;
  kind: SkillKind;
  base: SkillBase;
  checkable?: boolean;
}

const sk = (key: string, base: SkillBase): CatalogRow => ({ key, kind: 'skill', base });
const sp = (key: string, base: SkillBase): CatalogRow => ({ key, kind: 'specialty', base });
const blank: CatalogRow = { key: null, kind: 'custom', base: null };

export const SKILL_CATALOG: readonly CatalogRow[] = Object.freeze([
  sk('intimidate', 15),
  sk('fastTalk', 5),
  sk('medicine', 1),
  sk('driveAuto', 20),
  sk('firstAid', 30),
  sk('occult', 5),
  sk('stealth', 20),
  sk('dodge', 'DEX/2'),
  sp('science', 1),
  blank,
  blank,
  sk('locksmith', 1),
  sk('appraise', 5),
  sk('mechRepair', 10),
  sk('listen', 20),
  sk('fightingBrawl', 25),
  blank,
  blank,
  { key: 'cthulhuMythos', kind: 'skill', base: 0, checkable: false },
  sp('artCraft', 5),
  blank,
  blank,
  sk('accounting', 5),
  sk('archaeology', 1),
  sk('computerUse', 5),
  sp('survival', 10),
  sk('naturalWorld', 10),
  sk('firearmsHandgun', 20),
  sk('firearmsRifle', 25),
  blank,
  sk('heavyMachinery', 1),
  { key: 'creditRating', kind: 'skill', base: 0, checkable: false },
  sk('psychology', 10),
  sk('anthropology', 1),
  sk('swim', 20),
  sk('psychoanalysis', 1),
  sk('persuade', 10),
  sp('pilot', 1),
  sk('jump', 20),
  sk('track', 10),
  sk('sleightOfHand', 10),
  sk('elecRepair', 10),
  sk('electronics', 1),
  sk('throw', 20),
  sk('climb', 20),
  sk('libraryUse', 20),
  sk('navigate', 10),
  sk('disguise', 5),
  sk('law', 5),
  sp('otherLanguage', 1),
  blank,
  sp('ownLanguage', 'EDU'),
  sk('charm', 15),
  sk('spotHidden', 25),
  sk('history', 5),
  blank,
  blank,
  blank,
  blank,
  blank,
]);

/** 預設技能的資料（鍵 → 種類、初始值、成長勾選） */
export const CATALOG_BY_KEY: ReadonlyMap<string, CatalogRow> = new Map(
  SKILL_CATALOG.filter((r) => r.key).map((r) => [r.key as string, r]),
);

/**
 * 6 版的預設技能表（2026-12-05）：技能與初始值照 65256619ko-sudo/TRPG_Char_Maker（MIT）的基本技能清單
 * （戰鬥〔近戰〕、射擊與投擲、探索、行動、交涉與語言、知識與專門的順序），名稱用本站的繁中譯名；最後 7 列空白，共 72 格。
 * 克蘇魯神話沒有成長勾選。
 */
export const SKILL_CATALOG_6: readonly CatalogRow[] = Object.freeze([
  sk('fist', 50),
  sk('kick', 25),
  sk('headButt', 10),
  sk('grapple', 25),
  sk('martialArts', 1),
  sk('dodge', 'DEX*2'),
  sk('throw', 25),
  sk('handgun', 20),
  sk('smg', 15),
  sk('shotgun', 30),
  sk('machineGun', 15),
  sk('rifle', 25),
  sk('bow', 10),
  sk('flamethrower', 1),
  sk('spotHidden', 25),
  sk('listen', 25),
  sk('libraryUse', 25),
  sk('conceal', 15),
  sk('hide', 10),
  sk('sneak', 10),
  sk('jump', 25),
  sk('climb', 40),
  sk('swim', 25),
  sk('driveAuto', 20),
  sp('pilot', 1),
  sk('navigate', 10),
  sk('ride', 5),
  sp('survival', 10),
  sk('heavyMachinery', 1),
  sk('mechRepair', 20),
  sk('elecRepair', 10),
  sk('locksmith', 1),
  sk('track', 10),
  sk('persuade', 15),
  sk('fastTalk', 5),
  sk('creditRating', 15),
  sk('bargain', 5),
  sp('ownLanguage', 'EDU*5'),
  sp('otherLanguage', 1),
  sk('firstAid', 30),
  sk('medicine', 5),
  sk('psychoanalysis', 1),
  sk('pharmacy', 1),
  sk('psychology', 5),
  sk('occult', 5),
  sk('history', 20),
  { key: 'cthulhuMythos', kind: 'skill', base: 0, checkable: false },
  sk('biology', 1),
  sk('geology', 1),
  sk('chemistry', 1),
  sk('physics', 1),
  sk('astronomy', 1),
  sk('naturalHistory', 10),
  sk('archaeology', 1),
  sk('anthropology', 1),
  sk('law', 5),
  sk('accounting', 10),
  sk('computerUse', 1),
  sk('electronics', 1),
  sk('appraise', 5),
  sk('photography', 10),
  sp('craft', 5),
  sp('art', 5),
  sk('disguise', 1),
  sk('linguistics', 1),
  blank,
  blank,
  blank,
  blank,
  blank,
  blank,
  blank,
]);

/** 版本（沒有 edition 的是 7 版） */
export const sheetEdition = (s: Pick<Sheet, 'edition'>): SheetEdition => (s.edition === 6 ? 6 : 7);

/** 這個版本的技能表印得下幾列、每欄幾列 */
export function skillSlots(s: Pick<Sheet, 'edition'>): { slots: number; rows: number } {
  return sheetEdition(s) === 6
    ? { slots: SKILL_SLOTS_6, rows: SKILL_ROWS_PER_COLUMN_6 }
    : { slots: SKILL_SLOTS, rows: SKILL_ROWS_PER_COLUMN };
}

/** 徒手連到的技能：7 版「格鬥（鬥毆）」、6 版「拳擊」 */
export const UNARMED_SKILL_KEY: Readonly<Record<SheetEdition, string>> = Object.freeze({
  7: 'fightingBrawl',
  6: 'fist',
});

/* ---------- 建立 ---------- */

let seq = 0;
/** 新的 id（時間＋計數＋亂數；不用 crypto，舊瀏覽器也可以） */
export function nid(prefix = 'x'): string {
  seq = (seq + 1) % 1_000_000;
  return `${prefix}${Date.now().toString(36)}${seq.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function newSkill(row: Partial<Skill> = {}): Skill {
  return {
    id: nid('s'),
    key: null,
    kind: 'custom',
    name: '',
    specialty: '',
    base: null,
    occupation: null,
    interest: null,
    growth: null,
    value: null,
    checked: false,
    checkable: true,
    ...row,
  };
}

export function defaultSkills(edition: SheetEdition = 7): Skill[] {
  const catalog = edition === 6 ? SKILL_CATALOG_6 : SKILL_CATALOG;
  const names = edition === 6 ? SKILL_NAMES_6 : SKILL_NAMES;
  return catalog.map((r) =>
    newSkill({
      key: r.key,
      kind: r.kind,
      name: r.key ? (names[r.key] ?? '') : '',
      base: r.base,
      checkable: r.checkable ?? true,
    }),
  );
}

export function newWeapon(row: Partial<Weapon> = {}): Weapon {
  return {
    id: nid('w'),
    name: '',
    skillId: null,
    value: null,
    damage: '',
    range: '',
    attacks: '',
    ammo: '',
    malfunction: '',
    ...row,
  };
}

export const SHEET_CUSTOM_TITLE: string = DEFAULTS.customTitle;

const emptyRecord = <K extends string, V>(keys: readonly K[], v: V) =>
  Object.fromEntries(keys.map((k) => [k, v])) as Record<K, V>;

/** 6 版的增加分、其他都空白 */
export const emptyStats6 = (): Stats6 => ({
  add: emptyRecord(STAT_KEYS, null),
  other: emptyRecord(STAT_KEYS, null),
});

/**
 * 新角色卡：預設技能表、第一把武器「徒手」（7 版使用技能「格鬥（鬥毆）」、6 版「拳擊」）。
 * 6 版的角色卡最後多了 edition、stats6（7 版的角色卡和以前逐字相同）。
 */
export function newSheet(title: string = S.list.newTitle, edition: SheetEdition = 7): Sheet {
  const skills = defaultSkills(edition);
  const brawl = skills.find((s) => s.key === UNARMED_SKILL_KEY[edition]);
  return {
    id: nid('c'),
    title,
    info: emptyRecord(INFO_KEYS, ''),
    stats: emptyRecord(STAT_KEYS, null),
    luck: null,
    mov: null,
    hp: { max: null, current: null },
    mp: { max: null, current: null },
    san: { start: null, max: null, current: null },
    luckNow: null,
    flags: emptyRecord(FLAG_KEYS, false),
    db: '',
    build: null,
    custom: { title: SHEET_CUSTOM_TITLE, text: '' },
    portrait: null,
    budget: { occupation: null, interest: null },
    skills,
    weapons: [newWeapon(UNARMED(brawl?.id ?? null))],
    story: emptyRecord(STORY_KEYS, ''),
    gear: '',
    assets: { spending: '', cash: '', assets: '', other: '' },
    memo: '',
    ...(edition === 6 ? { edition: 6 as const, stats6: emptyStats6() } : {}),
  };
}

/** 第一把武器的預設值（徒手） */
export const UNARMED = (skillId: string | null): Partial<Weapon> => ({
  name: DEFAULTS.unarmed,
  skillId,
  damage: DEFAULTS.unarmedDamage,
  range: DEFAULTS.dash,
  attacks: DEFAULTS.unarmedAttacks,
  ammo: DEFAULTS.dash,
  malfunction: DEFAULTS.dash,
});

export function initialData(): SheetData {
  return { sheets: [newSheet()] };
}

/** 複製一張角色卡（新的 id；技能、武器的 id 照舊，武器的技能連結不變） */
export function duplicateSheet(sheet: Sheet): Sheet {
  const copy = JSON.parse(JSON.stringify(sheet)) as Sheet;
  copy.id = nid('c');
  copy.title = `${sheet.title || S.list.unnamed}${S.list.copySuffix}`;
  return copy;
}

/**
 * 換掉角色卡裡技能、武器、成長紀錄的 id（武器的「使用的技能」、成長紀錄的對象跟著換）。
 * make 給新的 id（預設 nid；分享連結用短的「s0」「w0」…）。角色卡本身的 id 不動。
 */
export function reidSheet(
  sheet: Sheet,
  make: (prefix: string, index: number) => string = (prefix) => nid(prefix),
): Sheet {
  const ids = new Map<string, string>();
  const skills = sheet.skills.map((k, i) => {
    const id = make('s', i);
    ids.set(k.id, id);
    return { ...k, id };
  });
  const weapons = sheet.weapons.map((w, i) => ({
    ...w,
    id: make('w', i),
    skillId: w.skillId ? (ids.get(w.skillId) ?? null) : null,
  }));
  let n = 0;
  const growth = sheet.growthLog?.map((e, i) => ({
    ...e,
    id: make('g', i),
    items: e.items.map((it) => ({
      ...it,
      id: make('i', n++),
      target: ids.get(it.target) ?? it.target,
    })),
  }));
  return { ...sheet, skills, weapons, ...(growth ? { growthLog: growth } : {}) };
}

/* ---------- 讀入時的檢查（PNG、分享連結、CCFOLIA；2026-12-05 修正輪） ---------- */

/** 讀入時文字欄的上限（字數，以碼位算）與列數的上限（規格 3.17） */
export const IMPORT_LIMITS = Object.freeze({
  /** 一行的欄位（名稱、基本資料、技能名、武器的每一格、傷害加值…） */
  line: 200,
  /** 多行的欄位（背景故事、裝備、資產的其他、備註、自訂欄、成長紀錄的備註） */
  text: 20000,
  skills: 300,
  weapons: 100,
  damages: 20,
  growth: 200,
  growthItems: 100,
});

/**
 * 讀進來的角色卡（不是本站的存檔）有沒有角色卡的結構：基本資料、屬性是物件，技能、武器是陣列。
 * 型別不對的整理成預設值會變成一張空白的新角色卡，所以讀入時先擋下來。
 */
export function isSheetShaped(raw: unknown): boolean {
  return (
    isRecord(raw) &&
    isRecord(raw.info) &&
    isRecord(raw.stats) &&
    Array.isArray(raw.skills) &&
    Array.isArray(raw.weapons)
  );
}

const cut = (t: string, max: number): string => {
  const chars = Array.from(t);
  return chars.length > max ? chars.slice(0, max).join('') : t;
};
const clampN = (v: number | null, min: number, max: number): number | null =>
  v === null ? null : Math.min(max, Math.max(min, Math.round(v)));

/**
 * 讀入的角色卡夾在表單的範圍內（規格第 2 節：屬性 0～999〔6 版的基本 0～99、增加分／其他 −99～99〕、幸運 0～99〔6 版 0～999〕、
 * 移動力、HP／MP、理智、目前值 0～99、技能的各欄 0～999、體格 −9～99、技能點數 0～9999、武器的技能值 0～999），
 * 文字欄與列數照 IMPORT_LIMITS 截掉。存檔、專案檔、舊版搬移不用（搬來的大數字照留，7.1 F14）。
 */
export function limitSheet(sheet: Sheet): Sheet {
  const six = sheet.edition === 6;
  const L = IMPORT_LIMITS;
  const line = (t: string) => cut(t, L.line);
  const text = (t: string) => cut(t, L.text);
  const pct = (v: number | null) => clampN(v, 0, 99);
  const rec = <K extends string>(r: Record<K, string>, f: (t: string) => string) =>
    Object.fromEntries(Object.entries(r).map(([k, v]) => [k, f(v as string)])) as Record<K, string>;
  const statsMax = six ? 99 : 999;
  return {
    ...sheet,
    title: line(sheet.title),
    info: rec(sheet.info, line),
    stats: Object.fromEntries(
      STAT_KEYS.map((k) => [k, clampN(sheet.stats[k], 0, statsMax)]),
    ) as Sheet['stats'],
    luck: clampN(sheet.luck, 0, six ? 999 : 99),
    mov: pct(sheet.mov),
    hp: { max: pct(sheet.hp.max), current: pct(sheet.hp.current) },
    mp: { max: pct(sheet.mp.max), current: pct(sheet.mp.current) },
    san: { start: pct(sheet.san.start), max: pct(sheet.san.max), current: pct(sheet.san.current) },
    luckNow: pct(sheet.luckNow),
    db: line(sheet.db),
    build: clampN(sheet.build, -9, 99),
    custom: { title: line(sheet.custom.title), text: text(sheet.custom.text) },
    budget: {
      occupation: clampN(sheet.budget.occupation, 0, 9999),
      interest: clampN(sheet.budget.interest, 0, 9999),
    },
    skills: sheet.skills.slice(0, L.skills).map((k) => ({
      ...k,
      name: line(k.name),
      specialty: line(k.specialty),
      base: typeof k.base === 'number' ? clampN(k.base, 0, 999) : k.base,
      occupation: clampN(k.occupation, 0, 999),
      interest: clampN(k.interest, 0, 999),
      growth: clampN(k.growth, 0, 999),
      value: clampN(k.value, 0, 999),
    })),
    weapons: sheet.weapons.slice(0, L.weapons).map((w) => ({
      ...w,
      name: line(w.name),
      value: clampN(w.value, 0, 999),
      damage: line(w.damage),
      range: line(w.range),
      attacks: line(w.attacks),
      ammo: line(w.ammo),
      malfunction: line(w.malfunction),
      ...(w.damageMore
        ? {
            damageMore: w.damageMore
              .slice(0, L.damages)
              .map((x) => ({ label: line(x.label), value: line(x.value) })),
          }
        : {}),
    })),
    story: rec(sheet.story, text),
    gear: text(sheet.gear),
    assets: {
      spending: line(sheet.assets.spending),
      cash: line(sheet.assets.cash),
      assets: line(sheet.assets.assets),
      other: text(sheet.assets.other),
    },
    memo: text(sheet.memo),
    ...(sheet.stats6
      ? {
          stats6: {
            add: Object.fromEntries(
              STAT_KEYS.map((k) => [k, clampN(sheet.stats6?.add[k] ?? null, -99, 99)]),
            ) as Stats6['add'],
            other: Object.fromEntries(
              STAT_KEYS.map((k) => [k, clampN(sheet.stats6?.other[k] ?? null, -99, 99)]),
            ) as Stats6['other'],
          },
        }
      : {}),
    ...(sheet.growthLog
      ? {
          growthLog: sheet.growthLog.slice(0, L.growth).map((e) => ({
            ...e,
            scenario: line(e.scenario),
            date: line(e.date),
            memo: text(e.memo),
            items: e.items
              .slice(0, L.growthItems)
              .map((it) => ({ ...it, delta: clampN(it.delta, -999, 999) })),
          })),
        }
      : {}),
  };
}

/* ---------- 讀存檔時的整理 ---------- */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const optNum = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;
const bool = (v: unknown, d = false): boolean => (typeof v === 'boolean' ? v : d);

function sanitizeBase(v: unknown): SkillBase {
  if (v === 'DEX/2' || v === 'EDU' || v === 'DEX*2' || v === 'EDU*5') return v;
  return optNum(v);
}

function sanitizeExtraDamage(raw: unknown): ExtraDamage | null {
  const r = isRecord(raw) ? raw : null;
  if (!r) return null;
  return { label: str(r.label), value: str(r.value) };
}

export function sanitizeSkill(raw: unknown): Skill {
  const r = isRecord(raw) ? raw : {};
  const kind: SkillKind =
    r.kind === 'skill' || r.kind === 'specialty' || r.kind === 'custom' ? r.kind : 'custom';
  return {
    id: str(r.id) || nid('s'),
    key: typeof r.key === 'string' && r.key ? r.key : null,
    kind,
    name: str(r.name),
    specialty: str(r.specialty),
    base: sanitizeBase(r.base),
    occupation: optNum(r.occupation),
    interest: optNum(r.interest),
    growth: optNum(r.growth),
    value: optNum(r.value),
    checked: bool(r.checked),
    checkable: bool(r.checkable, true),
  };
}

export function sanitizeWeapon(raw: unknown): Weapon {
  const r = isRecord(raw) ? raw : {};
  return {
    id: str(r.id) || nid('w'),
    name: str(r.name),
    skillId: typeof r.skillId === 'string' && r.skillId ? r.skillId : null,
    value: optNum(r.value),
    damage: str(r.damage),
    range: str(r.range),
    attacks: str(r.attacks),
    ammo: str(r.ammo),
    malfunction: str(r.malfunction),
    ...damageMoreField(r.damageMore),
  };
}

/** 其他的傷害式：有的時候才有欄位（空陣列＝沒有） */
function damageMoreField(v: unknown): { damageMore?: ExtraDamage[] } {
  if (!Array.isArray(v)) return {};
  const list = v.map(sanitizeExtraDamage).filter((x): x is ExtraDamage => x !== null);
  return list.length ? { damageMore: list } : {};
}

const optNumRecord = (v: unknown): Record<StatKey, number | null> => {
  const r = isRecord(v) ? v : {};
  return Object.fromEntries(STAT_KEYS.map((k) => [k, optNum(r[k])])) as Record<
    StatKey,
    number | null
  >;
};

function sanitizeGrowthItem(raw: unknown): GrowthItem {
  const r = isRecord(raw) ? raw : {};
  return {
    id: str(r.id) || nid('i'),
    target: str(r.target),
    delta: optNum(r.delta),
    ...('before' in r ? { before: optNum(r.before) } : {}),
    ...('after' in r ? { after: optNum(r.after) } : {}),
    ...(r.field === 'value' || r.field === 'growth' ? { field: r.field } : {}),
  };
}

export function sanitizeGrowthEntry(raw: unknown): GrowthEntry {
  const r = isRecord(raw) ? raw : {};
  return {
    id: str(r.id) || nid('g'),
    scenario: str(r.scenario),
    date: str(r.date),
    items: Array.isArray(r.items) ? r.items.map(sanitizeGrowthItem) : [],
    memo: str(r.memo),
    applied: bool(r.applied),
  };
}

function sanitizeRect(v: unknown): Rect | null {
  if (!isRecord(v)) return null;
  const n = [v.x, v.y, v.width, v.height].map(optNum);
  if (n.some((x) => x === null)) return null;
  const [x, y, width, height] = n as number[];
  if (width <= 0 || height <= 0) return null;
  return { x, y, width, height };
}

export function sanitizeSheet(raw: unknown): Sheet {
  const r = isRecord(raw) ? raw : {};
  const base = newSheet('', r.edition === 6 ? 6 : 7);
  const rec = (v: unknown) => (isRecord(v) ? v : {});
  const info = rec(r.info);
  const stats = rec(r.stats);
  const hp = rec(r.hp);
  const mp = rec(r.mp);
  const san = rec(r.san);
  const flags = rec(r.flags);
  const custom = rec(r.custom);
  const budget = rec(r.budget);
  const story = rec(r.story);
  const assets = rec(r.assets);
  const p = rec(r.portrait);
  const crop = sanitizeRect(p.crop);
  return {
    id: str(r.id) || base.id,
    title: str(r.title),
    info: Object.fromEntries(INFO_KEYS.map((k) => [k, str(info[k])])) as Sheet['info'],
    stats: Object.fromEntries(STAT_KEYS.map((k) => [k, optNum(stats[k])])) as Sheet['stats'],
    luck: optNum(r.luck),
    mov: optNum(r.mov),
    hp: { max: optNum(hp.max), current: optNum(hp.current) },
    mp: { max: optNum(mp.max), current: optNum(mp.current) },
    san: { start: optNum(san.start), max: optNum(san.max), current: optNum(san.current) },
    luckNow: optNum(r.luckNow),
    flags: Object.fromEntries(FLAG_KEYS.map((k) => [k, bool(flags[k])])) as Sheet['flags'],
    db: str(r.db),
    build: optNum(r.build),
    custom: {
      title: typeof custom.title === 'string' ? custom.title : SHEET_CUSTOM_TITLE,
      text: str(custom.text),
    },
    portrait:
      typeof p.assetId === 'string' && p.assetId && crop ? { assetId: p.assetId, crop } : null,
    budget: { occupation: optNum(budget.occupation), interest: optNum(budget.interest) },
    skills: Array.isArray(r.skills) ? r.skills.map(sanitizeSkill) : base.skills,
    weapons: Array.isArray(r.weapons) ? r.weapons.map(sanitizeWeapon) : base.weapons,
    story: Object.fromEntries(STORY_KEYS.map((k) => [k, str(story[k])])) as Sheet['story'],
    gear: str(r.gear),
    assets: {
      spending: str(assets.spending),
      cash: str(assets.cash),
      assets: str(assets.assets),
      other: str(assets.other),
    },
    memo: str(r.memo),
    ...(r.paletteRefs === true ? { paletteRefs: true as const } : {}),
    ...(r.paletteRefsPointsOnly === true ? { paletteRefsPointsOnly: true as const } : {}),
    ...(r.edition === 6
      ? {
          edition: 6 as const,
          stats6: {
            add: optNumRecord(rec(r.stats6).add),
            other: optNumRecord(rec(r.stats6).other),
          },
          ...(r.rollCommand === 'CCB' ? { rollCommand: 'CCB' as const } : {}),
        }
      : {}),
    ...(Array.isArray(r.growthLog) && r.growthLog.length
      ? { growthLog: r.growthLog.map(sanitizeGrowthEntry) }
      : {}),
  };
}

/** 整理整份資料；沒有角色卡、格式不對時 null */
export function sanitizeData(raw: unknown): SheetData | null {
  if (!isRecord(raw) || !Array.isArray(raw.sheets)) return null;
  const sheets = raw.sheets.map(sanitizeSheet);
  /* id 重複時換新的（之後選取、刪除才不會一次動到兩張） */
  const seen = new Set<string>();
  for (const s of sheets) {
    if (seen.has(s.id)) s.id = nid('c');
    seen.add(s.id);
  }
  return sheets.length ? { sheets } : null;
}

export interface SheetProject {
  sheets: Sheet[];
  currentId?: string | null;
}

/** 專案檔的 data → 角色卡（不能用時 null） */
export function readProject(raw: unknown): { sheets: Sheet[]; currentId: string | null } | null {
  const data = sanitizeData(raw);
  if (!data) return null;
  const cur = isRecord(raw) && typeof raw.currentId === 'string' ? raw.currentId : null;
  return {
    sheets: data.sheets,
    currentId: cur && data.sheets.some((s) => s.id === cur) ? cur : data.sheets[0].id,
  };
}

/** 目前的角色卡（找不到時第一張） */
export function currentSheet(data: SheetData, id: string | null): Sheet {
  return data.sheets.find((s) => s.id === id) ?? data.sheets[0];
}

/** 清單上的名稱：角色卡名稱 → 調查員姓名 →「未命名的角色卡」 */
export function sheetLabel(sheet: Sheet): string {
  return sheet.title.trim() || sheet.info.name.trim() || S.list.unnamed;
}

/** 通知裡的名稱：調查員姓名 → 清單上的名稱（讀入、分享連結；2026-12-05） */
export function sheetPersonName(sheet: Sheet): string {
  return sheet.info.name.trim() || sheetLabel(sheet);
}

/** 所有頭像的資產 id（gc 用） */
export function portraitIds(data: SheetData): string[] {
  return data.sheets.flatMap((s) => (s.portrait ? [s.portrait.assetId] : []));
}

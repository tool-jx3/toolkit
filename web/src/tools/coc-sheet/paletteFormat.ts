/**
 * 整形聊天面板（2026-12-10，規格 F89～F96、3.18）：CoC 6 版的全技能聊天面板（いあきゃら匯出的日文、本站 6 版角色卡的繁中）
 * → 依固定項目、變更過的技能、戰鬥、能力值、初始值的技能、通用傷害、其他分段的 CCFOLIA 聊天面板。純函式（介面在 PaletteFormatDialog）。
 * 參考 curryudondon/trpg-palette-format、Ndo-trpg/CoC6-（都未授權，只參考功能；程式、文字都是本站自己寫的）。
 *
 * - 讀：每一行分成檢定（`CCB<=75 【目星】`、`CC<=60 偵查`、`1d100<={SAN} …`；全形數字與符號先做 NFKC）、傷害（第一段有骰子）、
 *   `//名稱=值`（CCFOLIA 聊天面板的變數）、段落標題與分隔線（丟掉，整形時重新產生）、開關會產生的行（丟掉）、其他（照留）。
 * - 技能的初始值：本站 6 版的技能表（model.ts 的 SKILL_CATALOG_6；日文名稱對照 ccfoliaImport 的 UPSTREAM_NAMES_6、繁中名稱 SKILL_NAMES_6），
 *   閃避 DEX×2、母語 EDU×5 用輸入裡的能力值算；再加上いあきゃら會有、本站技能表沒有的（ほかの言語、武道、日本刀）。
 * - 技能值和初始值相同＝初始值的技能，不同（或看不出初始值）＝變更過的技能。
 */
import { CHARACTERISTICS } from '@/core/coc';
import { parseInput, UPSTREAM_NAMES_6 } from './ccfoliaImport';
import { SKILL_CATALOG_6, type SkillBase, type StatKey } from './model';
import { PALETTE_TEXT } from './paletteStrings';
import { baseValue } from './rules';
import { SKILL_NAMES_6 } from './strings';

export type PaletteLang = 'zh' | 'ja';
export type PaletteSectionId =
  | 'fixed'
  | 'changed'
  | 'combat'
  | 'stats'
  | 'initial'
  | 'damage'
  | 'other';
/** 段落的順序（規格 3.18） */
export const PALETTE_SECTIONS: readonly PaletteSectionId[] = [
  'fixed',
  'changed',
  'combat',
  'stats',
  'initial',
  'damage',
  'other',
];
export type SkillCategory = 'combat' | 'explore' | 'action' | 'social' | 'knowledge';
export const SKILL_CATEGORIES: readonly SkillCategory[] = [
  'combat',
  'explore',
  'action',
  'social',
  'knowledge',
];
/** MA／武道：不用、マーシャルアーツ、武道（立ち技：拳、踢、頭槌）、武道（組み技：擒抱） */
export type MartialMode = 'none' | 'ma' | 'budoStand' | 'budoGrapple';

export interface PaletteFormatOptions {
  /** 段落標題與工具產生的行用的語言：跟著輸入、繁中、日文 */
  lang: 'auto' | PaletteLang;
  /** 偵查、聆聽、圖書館使用（目星、聞き耳、図書館）放在固定項目 */
  pinCommon: boolean;
  /** 只列變更過的技能（不輸出初始值的技能） */
  changedOnly: boolean;
  /** 已讀（【既読】） */
  read: boolean;
  /** `:SAN-` */
  sanLoss: boolean;
  /** `:SAN+` */
  sanGain: boolean;
  /** 不定的狂氣：`:SAN.max={SAN}`（把 SAN 的上限設成目前的值，當作這一天的起點） */
  indefinite: boolean;
  /** `:HP-` */
  hpLoss: boolean;
  /** `:HP+` */
  hpGain: boolean;
  /** 對抗擲骰 `RESB(…)` */
  opposed: boolean;
  /** 技能值 100 以上寫成 99 */
  cap99: boolean;
  /** 改過的段落標題（沒有＝預設；空字串＝不輸出那一段的標題） */
  titles: Partial<Record<PaletteSectionId, string>>;
}

/** 預設（規格 D46） */
export const DEFAULT_FORMAT_OPTIONS: PaletteFormatOptions = Object.freeze({
  lang: 'auto',
  pinCommon: true,
  changedOnly: false,
  read: false,
  sanLoss: true,
  sanGain: false,
  indefinite: true,
  hpLoss: false,
  hpGain: false,
  opposed: false,
  cap99: true,
  titles: Object.freeze({}),
}) as PaletteFormatOptions;

const BOOL_KEYS = [
  'pinCommon',
  'changedOnly',
  'read',
  'sanLoss',
  'sanGain',
  'indefinite',
  'hpLoss',
  'hpGain',
  'opposed',
  'cap99',
] as const;

/** 存在瀏覽器裡的設定讀回來時整理（型別不對的用預設） */
export function sanitizeFormatOptions(raw: unknown): PaletteFormatOptions {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out: PaletteFormatOptions = { ...DEFAULT_FORMAT_OPTIONS, titles: {} };
  if (r.lang === 'zh' || r.lang === 'ja' || r.lang === 'auto') out.lang = r.lang;
  for (const k of BOOL_KEYS) if (typeof r[k] === 'boolean') out[k] = r[k] as boolean;
  const t = r.titles && typeof r.titles === 'object' ? (r.titles as Record<string, unknown>) : {};
  for (const id of PALETTE_SECTIONS)
    if (typeof t[id] === 'string') out.titles[id] = (t[id] as string).slice(0, 100);
  return out;
}

/* ---------- 技能的對照 ---------- */

interface SkillInfo {
  key: string;
  base: SkillBase;
  category: SkillCategory;
}

/** 6 版的技能 → 規則書角色卡上的分類（戰鬥、探索、行動、交涉、知識） */
const CATEGORY_KEYS: Readonly<Record<SkillCategory, readonly string[]>> = {
  combat: [
    'fist',
    'kick',
    'headButt',
    'grapple',
    'martialArts',
    'dodge',
    'throw',
    'handgun',
    'smg',
    'shotgun',
    'machineGun',
    'rifle',
    'bow',
    'flamethrower',
    'budo',
    'katana',
  ],
  explore: [
    'firstAid',
    'locksmith',
    'conceal',
    'hide',
    'listen',
    'sneak',
    'photography',
    'psychoanalysis',
    'track',
    'climb',
    'libraryUse',
    'spotHidden',
  ],
  action: [
    'driveAuto',
    'mechRepair',
    'heavyMachinery',
    'ride',
    'swim',
    'craft',
    'pilot',
    'jump',
    'elecRepair',
    'navigate',
    'disguise',
    'survival',
  ],
  social: ['fastTalk', 'creditRating', 'persuade', 'bargain', 'ownLanguage', 'otherLanguage'],
  knowledge: [
    'medicine',
    'occult',
    'chemistry',
    'cthulhuMythos',
    'art',
    'accounting',
    'archaeology',
    'computerUse',
    'psychology',
    'anthropology',
    'biology',
    'geology',
    'electronics',
    'astronomy',
    'naturalHistory',
    'physics',
    'law',
    'pharmacy',
    'history',
    'appraise',
    'linguistics',
  ],
};

/**
 * 本站 6 版的技能表沒有、いあきゃら會有的技能（初始值是 6 版規則與『クトゥルフ2010』的數值）：
 * ほかの言語（= 外語的另一種寫法）、武道、日本刀。
 */
const EXTRA_NAMES_JA: Readonly<Record<string, string>> = { ほかの言語: 'otherLanguage' };
const EXTRA_SKILLS: Readonly<Record<string, { name: string; base: number }>> = {
  budo: { name: '武道', base: 1 },
  katana: { name: '日本刀', base: 15 },
};

/** 查名稱用：全形轉半形（NFKC）、拿掉空白 */
const fold = (t: string) => t.normalize('NFKC').replace(/\s+/g, '');

/** lang：只在日文或只在繁中的名稱；兩邊同名（投擲、跳躍、精神分析…）時 null（判斷輸入的語言時不算） */
type NamedSkill = SkillInfo & { lang: PaletteLang | null };
interface Tables {
  byName: Map<string, NamedSkill>;
}
let tables: Tables | null = null;
/** 名稱 → 技能（第一次用到時才建） */
function skillTables(): Tables {
  if (tables) return tables;
  const catByKey = new Map<string, SkillCategory>();
  for (const c of SKILL_CATEGORIES) for (const k of CATEGORY_KEYS[c]) catByKey.set(k, c);
  const startByKey = new Map<string, SkillBase>();
  for (const r of SKILL_CATALOG_6) if (r.key) startByKey.set(r.key, r.base);
  for (const [k, x] of Object.entries(EXTRA_SKILLS)) startByKey.set(k, x.base);
  const byName = new Map<string, NamedSkill>();
  const add = (name: string, key: string, lang: PaletteLang) => {
    const c = catByKey.get(key);
    if (!c || !startByKey.has(key)) return;
    const n = fold(name);
    const had = byName.get(n);
    byName.set(n, {
      key,
      base: startByKey.get(key) as SkillBase,
      category: c,
      lang: had && had.lang !== lang ? null : lang,
    });
  };
  for (const [name, key] of Object.entries(SKILL_NAMES_6).map(([k, n]) => [n, k] as const))
    add(name, key, 'zh');
  for (const [name, key] of Object.entries({ ...UPSTREAM_NAMES_6, ...EXTRA_NAMES_JA }))
    add(name, key, 'ja');
  for (const [key, x] of Object.entries(EXTRA_SKILLS)) add(x.name, key, 'ja');
  tables = { byName };
  return tables;
}

/** 最後一組括號（專長，例：芸術（絵画）、母国語（日本語）、製作（）） */
const SPECIALTY = /[（(][^（）()]*[）)]$/;

/** 技能名稱 → 6 版的技能（先查整個名稱，再拿掉最後的專長查；查不到 null） */
export function lookupSkill(name: string): NamedSkill | null {
  const t = skillTables().byName;
  const n = fold(name);
  return t.get(n) ?? t.get(n.replace(SPECIALTY, '')) ?? null;
}

/** 這個鍵的分類（測試用：每個 6 版的技能都要有分類） */
export function categoryOf(key: string): SkillCategory | null {
  for (const c of SKILL_CATEGORIES) if (CATEGORY_KEYS[c].includes(key)) return c;
  return null;
}

/* ---------- 讀 ---------- */

type Target =
  | { t: 'num'; n: number }
  | { t: 'ref'; name: string }
  | { t: 'refMul'; name: string; mul: number }
  | { t: 'numMul'; n: number; mul: number };

interface CheckLine {
  index: number;
  /** S（秘密骰）或空字串 */
  secret: string;
  /** CCB、CC、1d100… */
  cmd: string;
  /** CC(故障)<= 的故障 */
  mal: string | null;
  target: Target;
  /** 原本的標籤（例：【目星】、偵查），整形後照留（結尾的 ★ 拿掉） */
  label: string;
  /** 名稱（拿掉【】） */
  name: string;
}

export interface PaletteSkill {
  id: string;
  name: string;
  value: number | null;
  initial: number | null;
  /** 6 版的技能（查不到時 null＝自己加的技能） */
  key: string | null;
  category: SkillCategory | null;
  changed: boolean;
  /** 參照（{名稱}）讀不到值 */
  unresolved: boolean;
  line: CheckLine;
}

interface InputWeapon {
  index: number;
  check: CheckLine | null;
  damage: string[];
}

export interface ParsedPalette {
  /** 輸入的語言（技能名稱是日文還是繁中） */
  lang: PaletteLang;
  /** 檢定指令（有 CCB 時 CCB） */
  command: 'CCB' | 'CC';
  /** 骰子的 d 大寫或小寫（照輸入的傷害行） */
  dice: 'd' | 'D';
  stats: Record<StatKey, number | null>;
  /** 傷害加值（接在算式後面）：'+1d4'、'-1d4'、''（沒有）、'+{DB}'（參照）；看不出來時 null */
  db: string | null;
  san: CheckLine[];
  basic: CheckLine[];
  statLines: CheckLine[];
  skills: PaletteSkill[];
  weapons: InputWeapon[];
  damage: string[];
  other: string[];
  vars: string[];
  /** 丟掉的行由哪個開關控制（一行一個；開關關著時提醒「由開關決定」） */
  toggled: ToggledBy[];
  /** 看起來是 7 版的聊天面板 */
  edition7: boolean;
}

const SAN_NAMES = new Set(
  ['正気度ロール', 'SAN値チェック', 'SANチェック', '正気度チェック', '理智檢定'].map(fold),
);
const BASIC_NAMES = new Set(['アイデア', 'アイディア', '幸運', '知識', '靈感'].map(fold));
const STAT_NAME = /^(STR|CON|POW|DEX|APP|SIZ|INT|EDU)(?:[×xX*](\d+))?$/i;
/** 段落標題、分隔線（整形時重新產生） */
const HEADING = /^(?:[-─━═―＿_◆◇■□┈~〜=]{2,}|[◆◇■□]\s)|^[-─━═―＿_◆◇■□┈~〜=・\s]+$/;
const CHECK_HEAD = /^(S?)(CCB|CC|1D100)(?:\((-?\d+)\))?<=(.+)$/i;
const DICE = /\d*[dD](?:\d+|\{[^{}]+\})/;
/** 工具產生的狀態指令（開關控制，讀的時候丟掉） */
const STATUS_CMD = /^:(?:SAN|HP)[-+]$|^:SAN\.max=\{SAN\}(?:[\s【〖]|$)/i;

/** 丟掉的行由哪個開關控制（'martial'＝MA／武道） */
export type ToggledBy =
  | 'read'
  | 'sanLoss'
  | 'sanGain'
  | 'indefinite'
  | 'hpLoss'
  | 'hpGain'
  | 'opposed'
  | 'martial';

function statusToggle(nf: string): ToggledBy | null {
  if (!STATUS_CMD.test(nf)) return null;
  const n = nf.trim().toUpperCase();
  if (n.startsWith(':SAN.MAX')) return 'indefinite';
  return ({ ':SAN-': 'sanLoss', ':SAN+': 'sanGain', ':HP-': 'hpLoss', ':HP+': 'hpGain' } as const)[
    n as ':SAN-'
  ];
}

function parseTarget(t: string): Target | null {
  let m = /^(\d+)$/.exec(t);
  if (m) return { t: 'num', n: Number(m[1]) };
  m = /^\{([^{}]+)\}$/.exec(t);
  if (m) return { t: 'ref', name: m[1] };
  m = /^\{([^{}]+)\}\*(\d+)$/.exec(t);
  if (m) return { t: 'refMul', name: m[1], mul: Number(m[2]) };
  m = /^(\d+)\*(\d+)$/.exec(t);
  if (m) return { t: 'numMul', n: Number(m[1]), mul: Number(m[2]) };
  return null;
}

/** 標籤 → 名稱（拿掉【】〖〗與結尾的 ★） */
function labelName(label: string): string {
  return label
    .replace(/[★☆]\s*$/, '')
    .trim()
    .replace(/^[【〖](.*)[】〗]$/, '$1')
    .trim();
}

/**
 * 一行拆成「指令」與「標籤」：有【〖 時從那裡切；否則一個一個空白分隔的片段往後試，到指令讀得懂為止
 * （`CCB <= 75 偵查` 這種指令裡有空白的也行）。
 */
function splitCheck(raw: string): { head: string; rawHead: string; label: string } | null {
  const b = raw.search(/[【〖]/);
  if (b > 0) {
    const head = fold(raw.slice(0, b));
    return CHECK_HEAD.test(head)
      ? { head, rawHead: raw.slice(0, b), label: raw.slice(b).trim() }
      : null;
  }
  const ends = [...raw.matchAll(/\S+/gu)].map((m) => (m.index ?? 0) + m[0].length);
  for (let k = 0; k < Math.min(ends.length - 1, 4); k++) {
    const head = fold(raw.slice(0, ends[k]));
    if (CHECK_HEAD.test(head))
      return { head, rawHead: raw.slice(0, ends[k]), label: raw.slice(ends[k]).trim() };
  }
  return null;
}

function parseCheck(raw: string, index: number): CheckLine | null {
  const s = splitCheck(raw);
  if (!s?.label) return null;
  const m = CHECK_HEAD.exec(s.head);
  if (!m) return null;
  const target = parseTarget(m[4]);
  if (!target) return null;
  /* 參照的名稱照原文（NFKC 會把「藝術（繪畫）」的全形括號換成半形，CCFOLIA 就對不到參數） */
  if (target.t === 'ref' || target.t === 'refMul') {
    const r = /[{｛]([^{}｛｝]+)[}｝]/.exec(s.rawHead);
    if (r) target.name = r[1];
  }
  const tag = s.label.replace(/[★☆]\s*$/, '').trim();
  const name = labelName(tag);
  if (!name) return null;
  return { index, secret: m[1], cmd: m[2], mal: m[3] ?? null, target, label: tag, name };
}

/** 傷害行的標籤 → 擁有者的名稱（本站的「名稱（傷害）」、日文的「名稱ダメージ」）；不是時 null */
function damageOwner(label: string): string | null {
  const n = labelName(label);
  const m = /^(.*?)(?:（傷害）|\(傷害\)|（ダメージ）|ダメージ)$/.exec(n);
  const owner = m?.[1].trim();
  return owner ? owner : null;
}

/** 工具產生的 MA／武道的組合（讀的時候丟掉） */
const MARTIAL_LABEL = /＋(?:MA|武術|武道)(?:ダメージ|（傷害）)?$/;

export interface PaletteSource {
  commands: string;
  params?: readonly { label: string; value: string }[];
  status?: readonly { label: string; value: number }[];
}

/** 讀入的文字（聊天面板、CCFOLIA 的角色 JSON）→ 來源；JSON 讀不懂時 null */
export function sourceFromText(text: string): (PaletteSource & { json: unknown }) | null {
  const t = text.trim();
  if (!t.startsWith('{')) return { commands: text, json: null };
  const p = parseInput(t);
  if (!p) return null;
  let json: unknown = null;
  try {
    const raw = JSON.parse(t) as Record<string, unknown>;
    if (raw && raw.kind === 'character' && raw.data && typeof raw.data === 'object') json = raw;
  } catch {
    json = null;
  }
  return { commands: p.commands, params: p.params, status: p.status, json };
}

const KANA = /[぀-ヿ]/;

export function readPalette(src: PaletteSource): ParsedPalette {
  const rows = src.commands
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const vars = new Map<string, string>();
  for (const l of rows) {
    const m = /^\/\/([^=]+)=(.*)$/.exec(l);
    if (m) vars.set(fold(m[1]).toUpperCase(), m[2].trim());
  }
  const lookup = (name: string): string | null => {
    const key = fold(name).toUpperCase();
    const p = src.params?.find((x) => fold(x.label).toUpperCase() === key);
    if (p) return p.value;
    if (vars.has(key)) return vars.get(key) as string;
    const s = src.status?.find((x) => fold(x.label).toUpperCase() === key);
    return s ? String(s.value) : null;
  };
  const refNum = (name: string): number | null => {
    const v = lookup(name);
    return v !== null && /^-?\d+$/.test(v.trim()) ? Number(v.trim()) : null;
  };

  const out: ParsedPalette = {
    lang: 'zh',
    command: 'CC',
    dice: 'D',
    stats: Object.fromEntries(CHARACTERISTICS.map((k) => [k, null])) as Record<
      StatKey,
      number | null
    >,
    db: null,
    san: [],
    basic: [],
    statLines: [],
    skills: [],
    weapons: [],
    damage: [],
    other: [],
    vars: [],
    edition7: false,
    toggled: [],
  };

  /* 第一輪：分類 */
  const checks: CheckLine[] = [];
  const damages: { index: number; raw: string; owner: string | null }[] = [];
  const statFromLine = new Map<StatKey, number>();
  let diceSeen: 'd' | 'D' | null = null;
  let dbRef = false;
  rows.forEach((raw, index) => {
    if (raw.startsWith('//')) {
      out.vars.push(raw);
      return;
    }
    if (/\{DB\}/i.test(raw)) dbRef = true;
    const nf = raw.normalize('NFKC');
    if (HEADING.test(nf)) return;
    const st = statusToggle(nf);
    if (st) {
      out.toggled.push(st);
      return;
    }
    const c = parseCheck(raw, index);
    if (c) {
      if (/^CCB$/i.test(c.cmd)) out.command = 'CCB';
      checks.push(c);
      return;
    }
    const sp = raw.search(/[\s【〖]/);
    const head = sp > 0 ? fold(raw.slice(0, sp)) : '';
    const tail = sp > 0 ? raw.slice(sp).trim() : '';
    if (head && tail && DICE.test(head) && !/<=|[<>]/.test(head)) {
      if (MARTIAL_LABEL.test(damageOwner(tail) ?? labelName(tail))) {
        out.toggled.push('martial');
        return;
      }
      diceSeen ??= /d/.test(head) ? 'd' : 'D';
      damages.push({ index, raw, owner: damageOwner(tail) });
      return;
    }
    /* 工具自己產生的行（已讀、對抗擲骰、MA 的組合）：開關控制，丟掉 */
    const g = generatedBy(raw);
    if (g) {
      out.toggled.push(g);
      return;
    }
    out.other.push(raw);
  });
  if (diceSeen) out.dice = diceSeen;

  /* 傷害行的擁有者：名稱相同的檢定（或「名稱（傷害式的名稱）」）；最後一個同名的檢定是武器 */
  const checkNames = [...new Set(checks.map((c) => c.name))].sort((a, b) => b.length - a.length);
  const ownerOf = (owner: string | null): string | null => {
    if (!owner) return null;
    return (
      checkNames.find(
        (nm) => owner === nm || owner.startsWith(`${nm}（`) || owner.startsWith(`${nm}(`),
      ) ?? owner
    );
  };
  const weaponByName = new Map<string, InputWeapon>();
  for (const d of damages) {
    const w = ownerOf(d.owner);
    if (w === null) {
      out.damage.push(d.raw);
      continue;
    }
    let iw = weaponByName.get(w);
    if (!iw) {
      iw = { index: d.index, check: null, damage: [] };
      weaponByName.set(w, iw);
    }
    iw.damage.push(d.raw);
  }
  for (const [name, iw] of weaponByName) {
    const last = [...checks].reverse().find((c) => c.name === name) ?? null;
    if (last) {
      iw.check = last;
      iw.index = last.index;
    }
  }
  const weaponChecks = new Set([...weaponByName.values()].map((w) => w.check).filter(Boolean));
  out.weapons = [...weaponByName.values()].sort((a, b) => a.index - b.index);

  /* 第二輪：檢定 */
  const numOf = (t: Target): number | null => {
    if (t.t === 'num') return t.n;
    if (t.t === 'numMul') return t.n * t.mul;
    const v = refNum(t.name);
    if (v === null) return null;
    return t.t === 'refMul' ? v * t.mul : v;
  };
  const skillLines: CheckLine[] = [];
  for (const c of checks) {
    if (weaponChecks.has(c)) continue;
    const nm = fold(c.name);
    if (
      (c.target.t === 'ref' && fold(c.target.name).toUpperCase() === 'SAN') ||
      SAN_NAMES.has(nm)
    ) {
      out.san.push(c);
      continue;
    }
    if (BASIC_NAMES.has(nm)) {
      out.basic.push(c);
      continue;
    }
    const st = STAT_NAME.exec(nm);
    if (st) {
      const k = st[1].toUpperCase() as StatKey;
      out.statLines.push(c);
      const t = c.target;
      const raw =
        t.t === 'numMul'
          ? t.n
          : t.t === 'refMul' || t.t === 'ref'
            ? refNum(t.name)
            : !st[2] && t.n % 5 === 0
              ? t.n / 5
              : null;
      if (raw !== null && !statFromLine.has(k)) statFromLine.set(k, raw);
      continue;
    }
    skillLines.push(c);
  }
  for (const k of CHARACTERISTICS as readonly StatKey[]) {
    const v = refNum(k);
    out.stats[k] = v ?? statFromLine.get(k) ?? null;
  }

  /* 技能 */
  let ja = 0;
  let zh = 0;
  for (const c of skillLines) {
    const info = lookupSkill(c.name);
    if (info?.lang === 'ja' || (!info && KANA.test(c.name))) ja++;
    else if (info?.lang === 'zh') zh++;
    const v = numOf(c.target);
    const startValue = info ? baseValue(info.base, out.stats) : null;
    out.skills.push({
      id: `s${c.index}`,
      name: c.name,
      value: v,
      initial: startValue,
      key: info?.key ?? null,
      category: info?.category ?? null,
      changed: v === null || startValue === null || v !== startValue,
      unresolved: v === null,
      line: c,
    });
  }
  for (const c of [...out.san, ...out.basic]) if (KANA.test(c.name)) ja++;
  out.lang = ja > zh ? 'ja' : 'zh';

  /* 傷害加值：參照（{DB}、//DB=、參數 DB）→ 輸入的徒手傷害（1d3+1d4 【ダメージ判定】 的 +1d4）→ 看不出來 */
  if (dbRef || lookup('DB') !== null) out.db = '+{DB}';
  else
    for (const d of out.damage) {
      const m = /^1d[346]([+-].+)?$/i.exec(fold(d.split(/[\s【〖]/)[0]));
      if (m) {
        out.db = m[1] ?? '';
        break;
      }
    }

  out.edition7 =
    vars.has('體格') ||
    vars.has('MOV') ||
    /\{幸運\}/.test(src.commands) ||
    !!src.params?.some((p) => p.label === '體格' || p.label === 'MOV');
  return out;
}

/** 工具自己產生的行（兩種語言）：已讀、對抗擲骰、MA／武道的組合 */
/**
 * 工具自己產生的行（兩種語言）：已讀、本站寫法的對抗擲骰（`RES(B)(自分-相手)`、`RES(B)(自己-對方)`；使用者自己寫了數字的照留）、
 * MA／武道的組合；回傳控制它的開關，不是時 null。
 */
function generatedBy(raw: string): ToggledBy | null {
  const n = fold(raw);
  for (const lang of ['zh', 'ja'] as const) {
    const T = PALETTE_TEXT[lang];
    if (n === fold(T.label(T.read))) return 'read';
    for (const b of ['', 'B'])
      if (n === fold(`RES${b}(${T.opposedArgs}) ${T.label(T.opposed)}`)) return 'opposed';
  }
  if (/^CBRB?\(/i.test(n) && MARTIAL_LABEL.test(labelName(raw.replace(/^\S+\s*/, ''))))
    return 'martial';
  return null;
}

/* ---------- 整形 ---------- */

export interface PaletteWeapon {
  id: string;
  /** 名稱（空白時用技能的名稱） */
  name: string;
  /** 使用的技能（PaletteSkill 的 id） */
  skillId: string | null;
  /** 傷害（例：1D10） */
  damage: string;
  /** 傷害加上 DB */
  db: boolean;
  /** 故障（CCB(98)<=… 的 98；空白＝沒有） */
  malfunction: number | null;
}

export interface MartialSetting {
  /** 'auto'＝有マーシャルアーツ（技能值 2 以上）時 MA、否則不用 */
  mode: 'auto' | MartialMode;
  /** 技能值（空白＝用輸入裡的マーシャルアーツ或武道） */
  value: number | null;
}

export type PaletteWarning =
  | { kind: 'noChecks' }
  | { kind: 'edition7' }
  | { kind: 'noBase'; names: string[] }
  | { kind: 'unresolved'; names: string[] }
  | { kind: 'duplicate'; names: string[] }
  | { kind: 'dbUnknown' }
  | { kind: 'martialLow' }
  | { kind: 'martialNoTarget' }
  | { kind: 'other'; count: number }
  | { kind: 'capped'; count: number }
  | { kind: 'toggled'; count: number };

export interface FormatResult {
  text: string;
  warnings: PaletteWarning[];
  lang: PaletteLang;
  martial: MartialMode;
}

const PINNED = ['spotHidden', 'listen', 'libraryUse'];
const ALWAYS_COMBAT = ['dodge', 'fist'];
const MARTIAL_TARGETS: Readonly<Record<MartialMode, readonly string[]>> = {
  none: [],
  ma: ['fist', 'kick', 'headButt', 'grapple'],
  budoStand: ['fist', 'kick', 'headButt'],
  budoGrapple: ['grapple'],
};
/** 徒手的傷害（6 版：拳 1D3、踢 1D6、頭槌 1D4；MA／武道成功時骰子加倍，DB 不加倍） */
const BARE_FACES: Readonly<Record<string, number>> = { fist: 3, kick: 6, headButt: 4 };

/** 實際用的 MA／武道（'auto' 依輸入） */
export function resolveMartial(parsed: ParsedPalette, m: MartialSetting): MartialMode {
  if (m.mode !== 'auto') return m.mode;
  const ma = parsed.skills.find((s) => s.key === 'martialArts');
  return ma && ma.value !== null && ma.value > 1 ? 'ma' : 'none';
}

/** MA／武道的技能值（空白時用輸入裡的） */
export function martialValue(
  parsed: ParsedPalette,
  mode: MartialMode,
  m: MartialSetting,
): number | null {
  if (m.value !== null) return m.value;
  if (mode === 'none') return null;
  const key = mode === 'ma' ? 'martialArts' : 'budo';
  return parsed.skills.find((s) => s.key === key)?.value ?? null;
}

export function arrangePalette(
  parsed: ParsedPalette,
  options: PaletteFormatOptions,
  martialSetting: MartialSetting = { mode: 'auto', value: null },
  weapons: readonly PaletteWeapon[] = [],
): FormatResult {
  const lang = options.lang === 'auto' ? parsed.lang : options.lang;
  const T = PALETTE_TEXT[lang];
  const alerts: PaletteWarning[] = [];
  const cap = (n: number) => (options.cap99 && n >= 100 ? 99 : n);
  const targetText = (t: Target): string => {
    if (t.t === 'num') return String(cap(t.n));
    if (t.t === 'ref') return `{${t.name}}`;
    if (t.t === 'refMul') return `{${t.name}}*${t.mul}`;
    return `${t.n}*${t.mul}`;
  };
  /* 「100 以上寫成 99」改到的檢定（每一行算一次） */
  const capped = new Set<CheckLine>();
  const tgt = (c: CheckLine): string => {
    if (options.cap99 && c.target.t === 'num' && c.target.n >= 100) capped.add(c);
    return targetText(c.target);
  };
  const lineOf = (c: CheckLine) =>
    `${c.secret}${c.cmd}${c.mal === null ? '' : `(${c.mal})`}<=${tgt(c)} ${c.label}`;
  const B = parsed.command === 'CCB' ? 'B' : '';

  const martial = resolveMartial(parsed, martialSetting);
  const mValue = martialValue(parsed, martial, martialSetting);
  const martialOn = martial !== 'none' && mValue !== null && mValue > 1;
  if (martial !== 'none' && !martialOn) alerts.push({ kind: 'martialLow' });
  const targets = new Set(martialOn ? MARTIAL_TARGETS[martial] : []);
  if (martialOn && !parsed.skills.some((s) => s.key && targets.has(s.key)))
    alerts.push({ kind: 'martialNoTarget' });

  /* 技能放在哪一段 */
  const usedByWeapon = new Set(weapons.map((w) => w.skillId).filter(Boolean));
  type Place = 'fixed' | 'combat' | 'changed' | 'initial' | 'none' | 'weapon';
  const place = (s: PaletteSkill): Place => {
    if (usedByWeapon.has(s.id)) return 'weapon';
    if (options.pinCommon && s.key && PINNED.includes(s.key)) return 'fixed';
    if (s.key && ALWAYS_COMBAT.includes(s.key)) return 'combat';
    if (s.key && targets.has(s.key)) return 'combat';
    if (!s.changed) return options.changedOnly ? 'none' : 'initial';
    return s.category === 'combat' ? 'combat' : 'changed';
  };

  const martialName = martial === 'ma' ? T.martial.ma : T.martial.budo;
  const martialLines = (s: PaletteSkill): string[] => {
    if (!martialOn || !s.key || !targets.has(s.key)) return [];
    const combo = `${s.name}＋${martialName}`;
    const extra = [`CBR${B}(${tgt(s.line)},${cap(mValue as number)}) ${T.label(combo)}`];
    const faces = BARE_FACES[s.key];
    if (faces) {
      if (parsed.db === null) alerts.push({ kind: 'dbUnknown' });
      extra.push(`2${parsed.dice}${faces}${parsed.db ?? ''} ${T.damage(combo)}`);
    }
    return extra;
  };

  const blocks: Record<PaletteSectionId, string[]> = {
    fixed: [],
    changed: [],
    combat: [],
    stats: [],
    initial: [],
    damage: [],
    other: [],
  };

  /* 固定項目 */
  const F = blocks.fixed;
  if (options.read) F.push(T.label(T.read));
  F.push(...parsed.san.map(lineOf));
  if (options.sanLoss) F.push(':SAN-');
  if (options.sanGain) F.push(':SAN+');
  if (options.indefinite) F.push(`:SAN.max={SAN} ${T.label(T.indefinite)}`);
  F.push(...parsed.basic.map(lineOf));

  const placed = parsed.skills.map((s) => ({ s, p: place(s) }));
  /* 目星、聞き耳、図書館的順序（同一個技能照輸入的順序） */
  const pinRank = (s: PaletteSkill) => PINNED.indexOf(s.key as string);
  F.push(
    ...placed
      .filter((x) => x.p === 'fixed')
      .map((x) => x.s)
      .sort((a, b) => pinRank(a) - pinRank(b) || a.line.index - b.line.index)
      .map((s) => lineOf(s.line)),
  );
  if (options.opposed) F.push(`RES${B}(${T.opposedArgs}) ${T.label(T.opposed)}`);

  /* 變更過的技能 */
  blocks.changed.push(...placed.filter((x) => x.p === 'changed').map((x) => lineOf(x.s.line)));

  /* 戰鬥：HP 的指令、閃避、拳、其他戰鬥技能（各自接 MA／武道的組合）、輸入裡的武器、加的武器 */
  const C = blocks.combat;
  if (options.hpLoss) C.push(':HP-');
  if (options.hpGain) C.push(':HP+');
  const fighting = placed.filter((x) => x.p === 'combat').map((x) => x.s);
  const rank = (s: PaletteSkill) => (s.key === 'dodge' ? 0 : s.key === 'fist' ? 1 : 2);
  for (const s of [...fighting].sort((a, b) => rank(a) - rank(b) || a.line.index - b.line.index))
    C.push(lineOf(s.line), ...martialLines(s));
  for (const w of parsed.weapons) C.push(...(w.check ? [lineOf(w.check)] : []), ...w.damage);
  for (const w of weapons) {
    const skill = parsed.skills.find((s) => s.id === w.skillId);
    const name = w.name.trim() || skill?.name || '';
    if (!name) continue;
    if (skill) {
      const mal = w.malfunction === null ? '' : `(${w.malfunction})`;
      C.push(`${skill.line.secret}${skill.line.cmd}${mal}<=${tgt(skill.line)} ${T.label(name)}`);
    }
    /* 傷害先轉半形、拿掉空白（和讀聊天面板同一個 fold；１ｄ４＋１、1D4＋2 都行） */
    let dmg = fold(w.damage);
    if (/\d/.test(dmg)) {
      if (w.db) {
        if (parsed.db === null) alerts.push({ kind: 'dbUnknown' });
        else dmg += parsed.db;
      }
      C.push(`${dmg} ${T.damage(name)}`);
    }
  }

  /* 能力值 */
  blocks.stats.push(...parsed.statLines.map(lineOf));

  /* 初始值的技能（依分類） */
  const atStart = placed.filter((x) => x.p === 'initial').map((x) => x.s);
  for (const cat of SKILL_CATEGORIES) {
    const list = atStart.filter((s) => s.category === cat);
    if (list.length)
      blocks.initial.push(`── ${T.categories[cat]}`, ...list.map((s) => lineOf(s.line)));
  }

  blocks.damage.push(...parsed.damage);
  blocks.other.push(...parsed.other);

  const any =
    parsed.san.length +
    parsed.basic.length +
    parsed.statLines.length +
    parsed.skills.length +
    parsed.weapons.length;
  const text: string[] = [];
  /* 讀不到檢定時不輸出（開關產生的行也不加） */
  for (const id of any ? PALETTE_SECTIONS : []) {
    if (!blocks[id].length) continue;
    const title = options.titles[id] ?? T.titles[id];
    if (title.trim()) text.push(`──── ${title.trim()} ────`);
    text.push(...blocks[id]);
  }
  if (any) text.push(...parsed.vars);

  /* 提醒 */
  if (!any) alerts.unshift({ kind: 'noChecks' });
  if (parsed.edition7) alerts.unshift({ kind: 'edition7' });
  const noBase = parsed.skills
    .filter((s) => s.key && s.initial === null && !s.unresolved)
    .map((s) => s.name);
  if (noBase.length) alerts.push({ kind: 'noBase', names: noBase });
  const unresolved = parsed.skills.filter((s) => s.unresolved).map((s) => s.name);
  if (unresolved.length) alerts.push({ kind: 'unresolved', names: unresolved });
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const s of parsed.skills) {
    const k = fold(s.name);
    if (seen.has(k)) dup.add(s.name);
    seen.add(k);
  }
  if (dup.size) alerts.push({ kind: 'duplicate', names: [...dup] });
  if (parsed.other.length) alerts.push({ kind: 'other', count: parsed.other.length });
  if (any && capped.size) alerts.push({ kind: 'capped', count: capped.size });
  const off = parsed.toggled.filter((k) => (k === 'martial' ? !martialOn : !options[k])).length;
  if (any && off) alerts.push({ kind: 'toggled', count: off });
  return {
    text: text.join('\n'),
    warnings: dedupeWarnings(alerts),
    lang,
    martial: martialOn ? martial : 'none',
  };
}

function dedupeWarnings(list: PaletteWarning[]): PaletteWarning[] {
  const seen = new Set<string>();
  return list.filter((w) => {
    const k = w.kind;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * 讀回 CCFOLIA 的角色資料（2026-12-05，規格 F86、3.14；參考 65256619ko-sudo/TRPG_Char_Maker 的讀入改寫）：
 * 剪貼簿 JSON（`{ kind: 'character', data }`）、只有 data 的 JSON，或聊天面板的文字 → 一張新的角色卡。
 *
 * - 版本：參數有「體格」「MOV」或聊天面板有 `//體格=`、`//MOV=` → 7 版；有「移動力」、`}*5`、`CCB<=` → 6 版；
 *   都沒有時看屬性的大小（都在 30 以下＝6 版的原始值）。
 * - 屬性：參數 STR…EDU（沒有時用 `//STR=` 的行）；6 版放進能力值表的「基本」。
 * - 狀態與 DB／體格／移動力：和這張角色卡自動算的值不同時才當成手動值（本站輸出的角色卡讀回來和原本一樣）。
 * - 聊天面板：`CC<=…`、`CCB<=…`、`1d100<=…`（可以有 S 開頭、名稱可以有【】）是檢定；值可以是數字、`{名稱}`、`{名稱}*5`
 *   （從參數、狀態找）。第一段有骰子的行是傷害：「名稱（傷害）」「名稱（另一個傷害式的名稱）（傷害）」或「【名稱】」。
 *   有傷害行的名稱是武器，其餘的檢定是技能：和預設技能同名時填那一列，「名稱（專長）」填有專長的技能，其他放進空白列（沒有空白列時加在最後）。
 *   理智檢定、幸運、靈感、知識、屬性的檢定與 `//名稱=值` 的行由屬性等算出來，不另外讀；看不懂的行列在 unparsed。
 * - 備註：「職業：」「年齡：」「性別：」「玩家：」的行填基本資料，其他的行放進角色卡的備註。
 */
import {
  type CcfoliaParam,
  type CcfoliaStatus,
  type JsonFix,
  normalizeCharacter,
  parseJsonRepaired,
} from '@/ccfolia';
import { CHARACTERISTICS } from '@/core/coc';
import {
  limitSheet,
  newSheet,
  newSkill,
  newWeapon,
  type Sheet,
  type SheetEdition,
  type Skill,
  type StatKey,
  UNARMED,
  UNARMED_SKILL_KEY,
  type Weapon,
} from './model';
import { chatPalette } from './output';
import {
  autoDerived,
  autoLuck,
  baseValue,
  effectiveStats,
  skillDisplayName,
  skillValue,
} from './rules';
import { DEFAULTS, S, SHEET } from './strings';

export interface CcfoliaImport {
  sheet: Sheet;
  edition: SheetEdition;
  /** 沒有讀進來的聊天面板的行 */
  unparsed: string[];
  /** JSON 有錯、修補過才讀到時：修了什麼 */
  repairs?: readonly JsonFix[];
}

const C = S.ccfolia;
const CHECK = /^S?(CCB|CC(?:\(-?\d+\))?|1[dD]100)\s*<=\s*(\S+)\s+(.+)$/;
const DICE = /\d*[dD](?:\d+|\{[^{}]+\})/;
/** 由屬性算出來、不另外讀的檢定 */
const DERIVED_CHECKS = new Set<string>([
  C.sanRoll,
  C.luckRoll,
  C.idea,
  C.know,
  ...CHARACTERISTICS,
  '正気度ロール',
  'SANチェック',
  'アイデア',
  ...CHARACTERISTICS.map((k) => `${k} × 5`),
  ...CHARACTERISTICS.map((k) => `${k}×5`),
]);

/**
 * 6 版：原作（TRPG_Char_Maker，MIT）的基本技能名稱（日文）→ 本站 6 版的預設技能（鍵）。原作輸出的角色資料讀進來時填進同一列。
 */
export const UPSTREAM_NAMES_6: Readonly<Record<string, string>> = {
  こぶし: 'fist',
  キック: 'kick',
  頭突き: 'headButt',
  組み付き: 'grapple',
  マーシャルアーツ: 'martialArts',
  回避: 'dodge',
  投擲: 'throw',
  拳銃: 'handgun',
  サブマシンガン: 'smg',
  ショットガン: 'shotgun',
  マシンガン: 'machineGun',
  ライフル: 'rifle',
  弓: 'bow',
  火炎放射器: 'flamethrower',
  目星: 'spotHidden',
  聞き耳: 'listen',
  図書館: 'libraryUse',
  隠す: 'conceal',
  隠れる: 'hide',
  忍び歩き: 'sneak',
  跳躍: 'jump',
  登攀: 'climb',
  水泳: 'swim',
  運転: 'driveAuto',
  操縦: 'pilot',
  ナビゲート: 'navigate',
  乗馬: 'ride',
  サバイバル: 'survival',
  重機械操作: 'heavyMachinery',
  機械修理: 'mechRepair',
  電気修理: 'elecRepair',
  鍵開け: 'locksmith',
  追跡: 'track',
  説得: 'persuade',
  言いくるめ: 'fastTalk',
  信用: 'creditRating',
  値切り: 'bargain',
  母国語: 'ownLanguage',
  他の言語: 'otherLanguage',
  応急手当: 'firstAid',
  医学: 'medicine',
  精神分析: 'psychoanalysis',
  薬学: 'pharmacy',
  心理学: 'psychology',
  オカルト: 'occult',
  歴史: 'history',
  クトゥルフ神話: 'cthulhuMythos',
  生物学: 'biology',
  地質学: 'geology',
  化学: 'chemistry',
  物理学: 'physics',
  天文学: 'astronomy',
  博物学: 'naturalHistory',
  考古学: 'archaeology',
  人類学: 'anthropology',
  法律: 'law',
  経理: 'accounting',
  コンピューター: 'computerUse',
  電子工学: 'electronics',
  鑑定: 'appraise',
  写真術: 'photography',
  製作: 'craft',
  芸術: 'art',
  変装: 'disguise',
  言語学: 'linguistics',
};

/** 原作的名稱空白的技能（傷害行的標籤） */
const UPSTREAM_UNNAMED = 'ダメージ判定';

const trimLabel = (t: string) =>
  t
    .trim()
    .replace(/^【(.*)】$/, '$1')
    .trim();
const toNum = (v: unknown): number | null => {
  const t = String(v ?? '').trim();
  return /^-?\d+$/.test(t) ? Number(t) : null;
};
const noSpace = (t: string | null) => (t ?? '').replace(/\s+/g, '');

const DB_PARTS = String.raw`\{DB個数\}[dD]\{DB面\}`;

/**
 * 傷害算式寫回角色卡的寫法：{DB}、{DB個数}D{DB面} → DB；屬性與狀態的參照拿掉大括號。
 * 原作的 DB 是「個數」「面數」「符號」三個狀態：DB 是負的（DB符号 −1）時原作把前面的 + 寫成 -（`1D3-{DB個数}D{DB面}`），
 * negDb 時照原作的規則反過來寫回「+DB」（開頭的 `-{DB個数}D{DB面}` 是「DB」）。
 */
export function damageFromCommand(expr: string, negDb = false): string {
  let t = expr;
  if (negDb)
    t = t
      .replace(new RegExp(`^-?${DB_PARTS}`), 'DB')
      .replace(new RegExp(`([+-])\\s*${DB_PARTS}`, 'g'), (_, op: string) =>
        op === '+' ? '-DB' : '+DB',
      );
  return t
    .replace(new RegExp(DB_PARTS, 'g'), 'DB')
    .replace(/\{(DB|STR|CON|POW|DEX|APP|SIZ|INT|EDU|HP|MP|SAN)\}/gi, '$1');
}

export interface Parsed {
  name: string;
  params: CcfoliaParam[];
  status: CcfoliaStatus[];
  commands: string;
  memo: string;
  /** 剪貼簿 JSON 時：整份（整形聊天面板寫回去用） */
  clip?: Record<string, unknown>;
  /** JSON 有錯、修補過才讀到時：修了什麼 */
  repairs?: readonly JsonFix[];
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** 剪貼簿 JSON 或只有 data 的 JSON（壞掉的先修補）；不是角色資料時 null */
function parseJsonInput(t: string): Parsed | null {
  const read = parseJsonRepaired(t);
  if (!read || !isRecord(read.value)) return null;
  const top = read.value;
  const clip = top.kind === 'character';
  const d = clip ? top.data : top;
  if (!isRecord(d)) return null;
  if (!clip && !('params' in d || 'commands' in d || 'status' in d)) return null;
  /* 型別不對（params、status 不是陣列、commands 不是文字）的不是 CCFOLIA 的角色資料：不讀成空白的角色卡。
     修補時補上的 null 是空的格子，不算 */
  const wrong = (key: string, ok: (v: unknown) => boolean): boolean =>
    key in d && !ok(d[key]) && !(read.fixes.length > 0 && d[key] === null);
  const isText = (v: unknown) => typeof v === 'string';
  if (
    wrong('params', Array.isArray) ||
    wrong('status', Array.isArray) ||
    wrong('commands', isText) ||
    wrong('name', isText) ||
    wrong('memo', isText)
  )
    return null;
  const c = normalizeCharacter(d);
  return {
    name: c.name,
    params: c.params,
    status: c.status,
    commands: c.commands,
    memo: c.memo,
    ...(clip ? { clip: top } : {}),
    ...(read.fixes.length ? { repairs: read.fixes } : {}),
  };
}

/** 文字裡有剪貼簿 JSON（前面有 BOM、試算表的引號或別的文字也算） */
const HAS_CLIP = /"kind"{1,2}\s*:\s*"{1,2}character"/;

/** 讀入的文字：剪貼簿 JSON、只有 data 的 JSON 或聊天面板的文字（整形聊天面板也用；讀不懂時 null） */
export function parseInput(text: string): Parsed | null {
  const t = text.trim();
  if (!t) return null;
  if (t.startsWith('{')) return parseJsonInput(t);
  if (HAS_CLIP.test(t)) {
    const p = parseJsonInput(t);
    if (p) return p;
  }
  /* 聊天面板的文字：至少要有一行檢定或傷害 */
  const lines = t.split(/\r?\n/);
  if (!lines.some((l) => CHECK.test(l.trim()) || /^\/\/\S+=/.test(l.trim()))) return null;
  return { name: '', params: [], status: [], commands: t, memo: '' };
}

/** CCFOLIA 的角色資料或聊天面板 → 新的角色卡（讀不懂時 null） */
export function sheetFromCcfolia(text: string): CcfoliaImport | null {
  const p = parseInput(text);
  if (!p) return null;
  const repairs = p.repairs ? { repairs: p.repairs } : {};
  const lines = p.commands
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const slash = new Map<string, string>();
  for (const l of lines) {
    const m = /^\/\/([^=]+)=(.*)$/.exec(l);
    if (m) slash.set(m[1].trim().toUpperCase(), m[2].trim());
  }
  const paramOf = (label: string): string | null => {
    const key = label.toUpperCase();
    const hit = p.params.find((x) => x.label.trim().toUpperCase() === key);
    return hit ? hit.value : (slash.get(key) ?? null);
  };
  const statusOf = (label: string) =>
    p.status.find((x) => x.label.trim().toUpperCase() === label.toUpperCase()) ?? null;

  /* 版本 */
  const has = (label: string) => paramOf(label) !== null;
  let edition: SheetEdition;
  if (has(C.build) || has(C.mov)) edition = 7;
  else if (has(C.mov6) || /\}\*5\s/.test(p.commands) || /^S?CCB<=/m.test(p.commands)) edition = 6;
  else {
    const vals = CHARACTERISTICS.map((k) => toNum(paramOf(k))).filter(
      (v): v is number => v !== null,
    );
    edition = vals.length && Math.max(...vals) <= 30 ? 6 : 7;
  }

  const sheet = newSheet(S.list.newTitle, edition);
  const name = p.name.trim();
  sheet.title = name || S.list.newTitle;
  sheet.info.name = name;
  for (const k of CHARACTERISTICS) sheet.stats[k as StatKey] = toNum(paramOf(k));
  if (edition === 6 && /^S?CCB<=/m.test(p.commands)) sheet.rollCommand = 'CCB';

  /* 備註 */
  const memo: string[] = [];
  const infoKeys = [
    ['occupation', SHEET.info.occupation],
    ['age', SHEET.info.age],
    ['sex', SHEET.info.sex],
    ['player', SHEET.info.player],
  ] as const;
  for (const line of p.memo.split(/\r?\n/)) {
    const hit = infoKeys.find(([, label]) => line.startsWith(`${label}：`));
    if (hit && !sheet.info[hit[0]]) sheet.info[hit[0]] = line.slice(hit[1].length + 1).trim();
    else memo.push(line);
  }
  sheet.memo = memo.join('\n').replace(/^\n+|\n+$/g, '');

  /* 參照的值：參數 → 狀態 */
  const refValue = (label: string): number | null => {
    const v = toNum(paramOf(label));
    if (v !== null) return v;
    const st = statusOf(label);
    return st ? toNum(st.value) : null;
  };
  const evalTarget = (t: string): { value: number | null; ref: string | null } => {
    if (/^\d+$/.test(t)) return { value: Number(t), ref: null };
    const m = /^\{([^{}]+)\}(?:\*(\d+))?$/.exec(t);
    if (!m) return { value: null, ref: null };
    const v = refValue(m[1].trim());
    return {
      value: v === null ? null : v * (m[2] ? Number(m[2]) : 1),
      ref: m[2] ? null : m[1].trim(),
    };
  };

  /* 原作的 DB 是負的（狀態「DB符号」−1）：傷害式裡的 DB 前面的正負號反過來寫的 */
  const negDb = (toNum(statusOf('DB符号')?.value) ?? 1) < 0;

  /* 聊天面板：先分出傷害行（有傷害行的名稱是武器） */
  type Check = { name: string; value: number | null; ref: string | null; line: string };
  type Damage = { label: string; expr: string };
  const checks: Check[] = [];
  const damages: Damage[] = [];
  const unparsed: string[] = [];
  for (const line of lines) {
    if (line.startsWith('//')) continue;
    const c = CHECK.exec(line);
    if (c) {
      const label = trimLabel(c[3]);
      const t = evalTarget(c[2]);
      if (DERIVED_CHECKS.has(label)) continue;
      if (t.value === null) unparsed.push(line);
      else checks.push({ name: label, value: t.value, ref: t.ref, line });
      continue;
    }
    const sp = line.indexOf(' ');
    const head = sp > 0 ? line.slice(0, sp) : '';
    if (head && DICE.test(head)) {
      damages.push({ label: line.slice(sp + 1).trim(), expr: damageFromCommand(head, negDb) });
      continue;
    }
    unparsed.push(line);
  }

  /* 武器：傷害行的名稱 */
  const weapons: (Weapon & { order: number })[] = [];
  const weaponByName = new Map<string, Weapon & { order: number }>();
  const suffix = C.damage('');
  for (const d of damages) {
    let label = d.label;
    const ours = label.endsWith(suffix);
    if (ours) label = label.slice(0, -suffix.length);
    label = trimLabel(label);
    /* 原作：名稱空白的技能的傷害是「ダメージ判定」 */
    if (label === UPSTREAM_UNNAMED) label = '';
    const extra = /^(.*)（([^（）]*)）$/.exec(label);
    const base = extra ? (extra[1] === UPSTREAM_UNNAMED ? '' : extra[1]) : null;
    if (!weaponByName.has(label) && extra && base !== null && weaponByName.has(base)) {
      const w = weaponByName.get(base) as Weapon;
      /* 名稱空白的傷害式：本站寫第幾個（2、3…），原作寫「ダメージ2」 */
      const tag = /^(?:\d+|ダメージ\d+)$/.test(extra[2]) ? '' : extra[2];
      w.damageMore = [...(w.damageMore ?? []), { label: tag, value: d.expr }];
      continue;
    }
    const existing = weaponByName.get(label);
    if (existing) {
      if (!existing.damage) existing.damage = d.expr;
      else existing.damageMore = [...(existing.damageMore ?? []), { label: '', value: d.expr }];
      continue;
    }
    const unarmed = label === DEFAULTS.unarmed;
    const w = {
      ...newWeapon(unarmed ? UNARMED(null) : {}),
      name: label,
      damage:
        unarmed && noSpace(d.expr) === noSpace(DEFAULTS.unarmedDamage)
          ? DEFAULTS.unarmedDamage
          : d.expr,
      order: weapons.length,
    };
    weapons.push(w);
    weaponByName.set(label, w);
  }

  /* 技能 */
  const used = new Set<string>();
  const statsNow = () => effectiveStats(sheet);
  const setValue = (row: Skill, v: number) => {
    const auto = baseValue(row.base, statsNow());
    row.value = auto === v ? null : v;
  };
  const byLabel = new Map<string, Skill>();
  /* 空白列的技能、檢定寫數字的（只放有點數時：沒有點數的技能） */
  const numericCustom = new Set<string>();
  /* 預設技能的名稱（6 版另外認原作的日文名稱） */
  const isNamed = (k: Skill, name: string) =>
    !!k.key && (k.name === name || (edition === 6 && UPSTREAM_NAMES_6[name] === k.key));
  /*
   * 檢定的行是技能還是武器：沒有傷害行的名稱是技能。有傷害行（武器）的名稱和預設技能同名時（例：6 版的「霰彈槍」），
   * 本站的輸出是技能的行在前、武器的行在後：只有一行時是技能的行（武器沒有填技能值），兩行時第二行是武器的。
   */
  const isWeaponCheck = new Set<Check>();
  for (const name of weaponByName.keys()) {
    const same = checks.filter((c) => c.name === name);
    const skillNamed = sheet.skills.some((k) => k.key && skillDisplayName(k) === name);
    const w = skillNamed ? same[1] : same[0];
    if (w) isWeaponCheck.add(w);
  }
  for (const c of checks) {
    if (isWeaponCheck.has(c)) continue;
    let row = sheet.skills.find(
      (k) =>
        !used.has(k.id) &&
        k.key &&
        (skillDisplayName(k) === c.name || (!k.specialty && isNamed(k, c.name))),
    );
    if (!row) {
      const m = /^(.+)[（(](.+)[）)]$/.exec(c.name);
      if (m)
        row = sheet.skills.find(
          (k) => !used.has(k.id) && k.kind === 'specialty' && isNamed(k, m[1]) && !k.specialty,
        );
      if (row && m) row.specialty = m[2];
    }
    if (!row) {
      row = sheet.skills.find(
        (k) => !used.has(k.id) && k.kind === 'custom' && !k.name && k.value === null,
      );
      if (row) row.name = c.name;
    }
    if (!row) {
      row = newSkill({ name: c.name });
      sheet.skills.push(row);
    }
    used.add(row.id);
    setValue(row, c.value as number);
    if (!row.key && !c.ref && row.value !== null) numericCustom.add(row.id);
    if (c.ref && !byLabel.has(c.ref)) byLabel.set(c.ref, row);
    if (!byLabel.has(c.name)) byLabel.set(c.name, row);
  }

  /* 武器的技能值：參照到技能時連過去；徒手的值和徒手技能相同時連過去；其他直接填 */
  const stats = statsNow();
  const unarmedSkill = sheet.skills.find((k) => k.key === UNARMED_SKILL_KEY[edition]);
  for (const c of checks) {
    const w = isWeaponCheck.has(c) ? weaponByName.get(c.name) : undefined;
    if (!w) continue;
    /* 參照到的技能（原作的日文名稱也認，值要相同） */
    let linked = c.ref ? byLabel.get(c.ref) : undefined;
    if (!linked && c.ref && edition === 6 && UPSTREAM_NAMES_6[c.ref]) {
      const k = sheet.skills.find((x) => x.key === UPSTREAM_NAMES_6[c.ref as string]);
      if (k && skillValue(k, stats) === c.value) linked = k;
    }
    if (linked) w.skillId = linked.id;
    else if (
      w.name === DEFAULTS.unarmed &&
      unarmedSkill &&
      skillValue(unarmedSkill, stats) === c.value
    )
      w.skillId = unarmedSkill.id;
    else {
      w.skillId = null;
      w.value = c.value;
    }
  }
  if (weapons.length) sheet.weapons = weapons.map(({ order: _o, ...w }) => w);

  /* 狀態、DB／體格／移動力、幸運：和自動算的值不同時才是手動值 */
  const a = autoDerived(sheet);
  const hp = statusOf('HP');
  if (hp) {
    if (toNum(hp.max) !== a.hpMax && !(a.hpMax === null && hp.max === 0))
      sheet.hp.max = toNum(hp.max);
    if (hp.value !== (sheet.hp.max ?? a.hpMax ?? 0)) sheet.hp.current = toNum(hp.value);
  }
  const mp = statusOf('MP');
  if (mp) {
    if (toNum(mp.max) !== a.mpMax && !(a.mpMax === null && mp.max === 0))
      sheet.mp.max = toNum(mp.max);
    if (mp.value !== (sheet.mp.max ?? a.mpMax ?? 0)) sheet.mp.current = toNum(mp.value);
  }
  const san = statusOf('SAN');
  if (san) {
    /* 有的工具（例：原作）把 SAN 的上限寫成初始理智：那時不當成理智上限 */
    if (san.max !== a.sanMax && san.max !== a.sanStart) sheet.san.max = toNum(san.max);
    if (san.value !== (a.sanStart ?? 0)) sheet.san.current = toNum(san.value);
  }
  const db = paramOf('DB');
  if (db !== null && noSpace(db) !== noSpace(a.db ?? '0')) sheet.db = db.trim();
  if (edition === 7) {
    const build = toNum(paramOf(C.build));
    if (paramOf(C.build) !== null && build !== a.build) sheet.build = build;
    const mov = toNum(paramOf(C.mov));
    if (paramOf(C.mov) !== null && mov !== a.mov) sheet.mov = mov;
    const luck = statusOf(C.luck);
    if (luck) {
      sheet.luck = luck.max || luck.value ? toNum(luck.max) : null;
      if (luck.value !== luck.max) sheet.luckNow = toNum(luck.value);
    }
  } else {
    sheet.mov = toNum(paramOf(C.mov6));
    /* 幸運：聊天面板寫的值和 POW×5 不同時是直接填的 */
    const line = lines.map((l) => CHECK.exec(l)).find((m) => m && trimLabel(m[3]) === C.luckRoll);
    const v = line ? evalTarget(line[2]).value : null;
    if (v !== null && v !== autoLuck(sheet)) sheet.luck = v;
  }

  /* 什麼都讀不到（屬性、狀態、檢定、傷害都沒有）：不讀成空白的角色卡 */
  if (
    CHARACTERISTICS.every((k) => sheet.stats[k as StatKey] === null) &&
    !checks.length &&
    !damages.length &&
    !['HP', 'MP', 'SAN'].some((l) => statusOf(l))
  )
    return null;

  /*
   * 參照式（參數裡有技能）：打開「技能寫進參數」；「只放有點數的技能」選聊天面板和讀進來的一樣的那一個
   * （讀回再輸出逐字相同）。
   */
  const reserved = new Set(
    [...CHARACTERISTICS, 'DB', C.build, C.mov, C.mov6].map((l) => l.toUpperCase()),
  );
  if (p.params.some((x) => x.label.trim() && !reserved.has(x.label.trim().toUpperCase()))) {
    const want = lines.join('\n');
    const tries = [false, true].map((pointsOnly) => {
      const t: Sheet = {
        ...sheet,
        /* 只放有點數時，檢定寫數字的空白列是沒有點數的技能：值當成初始值（不算點數） */
        skills: pointsOnly
          ? sheet.skills.map((k) =>
              numericCustom.has(k.id) ? { ...k, base: k.value, value: null } : k,
            )
          : sheet.skills,
        paletteRefs: true,
        ...(pointsOnly ? { paletteRefsPointsOnly: true as const } : {}),
      };
      const got = chatPalette(t).split('\n');
      const missing = lines.filter((l) => !got.includes(l)).length;
      return { t, score: chatPalette(t) === want ? -1 : missing };
    });
    const best = tries[1].score < tries[0].score ? tries[1] : tries[0];
    return { sheet: limitSheet(best.t), edition, unparsed, ...repairs };
  }
  return { sheet: limitSheet(sheet), edition, unparsed, ...repairs };
}

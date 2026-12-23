/**
 * 角色 → Roll20 的屬性清單（要寫哪個屬性、寫什麼），再轉成三種貼法：
 * 繁中卡的匯入 JSON、本站 Mod 指令碼的一行指令、ChatSetAttr 的 !setattr。
 */
import { CHINESE_BLANKS, CHINESE_DEFAULTS } from './chineseSheet';
import {
  CHINESE_NAMED,
  FIELDS,
  findSkill,
  type Layout,
  nameKey,
  type SkillDef,
  STATS,
} from './fields';
import type { Character, Method, RollDoc, Weapon } from './model';
import { parseSkills } from './read';

export interface Entry {
  attr: string;
  value: string;
  /** 畫面上寫的來源（「偵查」「武器 1 傷害」） */
  label: string;
}
export type Note =
  | { code: 'bad-skill'; text: string }
  | { code: 'skill-twice'; text: string }
  | { code: 'skill-full'; text: string }
  | { code: 'skill-other'; text: string }
  | { code: 'weapon-full'; text: string }
  | { code: 'weapon-skill'; text: string }
  | { code: 'not-number'; text: string }
  | { code: 'json-skips'; text: string }
  | { code: 'bad-extra'; text: string }
  | { code: 'no-memo'; text: string };

export interface Plan {
  name: string;
  /** 先寫：能力值等 */
  main: Entry[];
  /** 等角色卡自己算完才寫：移動力、體格、傷害加值 */
  late: Entry[];
  /** 可以一直加的格子（技能、武器），一組一列；屬性名稱裡的列號是 ROW */
  rows: Entry[][];
  /** GM 筆記（只有本站的指令碼寫得進去） */
  gmnotes: string;
  notes: Note[];
}
/** 屬性名稱裡代表「這一列」的字 */
export const ROW = '-ROW-';

type PlanDoc = Pick<RollDoc, 'sheet' | 'era' | 'pulp'>;
export const layoutOf = (d: PlanDoc): Layout | null =>
  d.sheet === 'other' ? null : d.sheet === 'chinese' ? 'chinese' : d.era;

const asInt = (text: string | undefined): number | null => {
  const hit = /^\s*([-+]?\d+)(?:\s*[/／].*)?\s*%?\s*$/.exec((text ?? '').normalize('NFKC'));
  return hit ? Number(hit[1]) : null;
};
const LATE = new Set(['mov', 'build', 'damage_bonus']);
const NUMERIC = new Set<string>([...STATS, 'hp', 'mp', 'san', 'san_start', 'luck', 'mov', 'build']);

/** 沒填的 HP、MP、SAN 照能力值算（NPC 一放上去就是滿的） */
export function derived(c: Character, pulp: boolean): Record<'hp' | 'mp' | 'san', number | null> {
  const [con, siz, pow] = [asInt(c.fields.con), asInt(c.fields.siz), asInt(c.fields.pow)];
  return {
    hp: con !== null && siz !== null ? Math.floor((con + siz) / (pulp ? 5 : 10)) : null,
    mp: pow === null ? null : Math.floor(pow / 5),
    san: pow === null ? null : Math.min(99, pow),
  };
}

/* ---------- 武器 ---------- */

interface WeaponShape {
  damage: string;
  db: string;
}
const DB_NONE = '+0';
const DB_HALF = '+round((@{damage_bonus})/2)';
const DB_FULL = '+@{damage_bonus}';
/** 傷害裡的 DB 拿出來，改成角色卡的「加傷害加值」選單 */
export function splitDamage(text: string): WeaponShape {
  const flat = text.normalize('NFKC');
  const half = /\+\s*(?:1\/2\s*\*?\s*DB|½\s*DB|DB\s*\/\s*2|半\s*DB)/i;
  const full = /\+\s*DB(?![A-Za-z])/i;
  if (half.test(flat)) return { damage: flat.replace(half, '').trim(), db: DB_HALF };
  if (full.test(flat)) return { damage: flat.replace(full, '').trim(), db: DB_FULL };
  return { damage: flat.trim(), db: DB_NONE };
}

type Kind = 'hth' | 'hgun' | 'rifle' | 'shotgun' | 'automatic' | 'misc';
/** 英文卡 1920 年代：武器分頁放，每一頁的格數 */
const ROOM: Readonly<Record<Kind, number>> = {
  hth: 6,
  hgun: 6,
  rifle: 6,
  shotgun: 6,
  automatic: 6,
  misc: 8,
};
function kindOf(w: Weapon, skill: string | null, def: SkillDef | undefined): Kind {
  const gun = !!(w.range || w.ammo || w.malf);
  if (def?.key === 'smg' || def?.key === 'machine_gun') return skill ? 'automatic' : 'misc';
  if (skill === 'fighting_brawl' || skill === 'dodge') return gun ? 'misc' : 'hth';
  if (skill === 'firearms_handgun') return 'hgun';
  if (skill === 'firearms_rifle') return /[/／]/.test(w.damage) ? 'shotgun' : 'rifle';
  if (!skill && !gun) return 'hth';
  return 'misc';
}

/* ---------- 整個角色 ---------- */

export function planOf(c: Character, d: PlanDoc, method: Method): Plan {
  const layout = layoutOf(d);
  const main: Entry[] = [];
  const late: Entry[] = [];
  const rows: Entry[][] = [];
  const notes: Note[] = [];
  const json = method === 'json';
  const put = (attr: string, value: string, label: string): void => {
    (LATE.has(attr) ? late : main).push({ attr, value, label });
  };

  if (layout === 'classic' || layout === 'modern') {
    put('showskills', layout === 'classic' ? '2' : '3', '年代');
    if (d.pulp) {
      put('showpulp', '1', '低俗克蘇魯');
      put('pulp_hp_mod', '5', '低俗克蘇魯的 HP');
    }
  } else if (layout === 'chinese' && d.pulp && !json) put('pulp_hp', 'on', '低俗克蘇魯的 HP');

  /* 基本欄位 */
  const auto = derived(c, d.pulp);
  let memo = '';
  for (const def of FIELDS) {
    let value = (c.fields[def.key] ?? '').trim();
    if (def.key === 'memo') {
      memo = value;
      continue;
    }
    if (layout && !value) {
      if (def.key === 'hp' || def.key === 'mp' || def.key === 'san')
        value = String(auto[def.key] ?? '');
      else if (def.key === 'san_start') value = c.fields.san?.trim() || String(auto.san ?? '');
    }
    if (!value) continue;
    if (layout && NUMERIC.has(def.key)) {
      const n = asInt(value);
      if (n === null) {
        notes.push({ code: 'not-number', text: `${def.label}「${value}」` });
        continue;
      }
      value = def.key === 'build' && n > 0 ? `+${n}` : String(n);
    }
    if (json && LATE.has(def.key)) {
      notes.push({ code: 'json-skips', text: def.label });
      continue;
    }
    put(def.key, value, def.label);
  }
  let gmnotes = '';
  if (memo) {
    if (method === 'mod') gmnotes = memo;
    else if (layout === 'chinese') put('investigators_notes', memo, '備註');
    else notes.push({ code: 'no-memo', text: '備註' });
  }

  /* 技能 */
  const { skills, bad } = parseSkills(c.skills);
  for (const text of bad) notes.push({ code: 'bad-skill', text });
  /** 技能名稱 → 屬性（武器的「使用技能」用） */
  const placed = new Map<string, string>();
  const taken = new Set<string>();
  let others = 0;
  let extraRows = 0;
  const suffix = layout === 'modern' ? '_mdr' : '';
  const section = layout === 'modern' ? 'repeating_skillsmdr' : 'repeating_skills';
  for (const s of layout ? skills : []) {
    const def = findSkill(s.name);
    const value = String(s.value);
    const attr = def?.attrs[layout!];
    if (attr) {
      if (taken.has(attr)) {
        notes.push({ code: 'skill-twice', text: s.name });
        continue;
      }
      taken.add(attr);
      placed.set(nameKey(s.name), attr);
      put(attr, value, def.label);
      continue;
    }
    const named =
      layout === 'chinese'
        ? CHINESE_NAMED.find(
            (n) =>
              !taken.has(n.attr) && n.starts.some((x) => nameKey(s.name).startsWith(nameKey(x))),
          )
        : undefined;
    if (named) {
      taken.add(named.attr);
      placed.set(nameKey(s.name), named.attr);
      put(named.name, s.name, `${s.name}（名稱）`);
      put(named.attr, value, s.name);
      continue;
    }
    if (others < 6) {
      others += 1;
      const key = `otherskill${others}${suffix}`;
      placed.set(nameKey(s.name), key);
      put(`${key}_name`, s.name, `${s.name}（名稱）`);
      put(key, value, s.name);
    } else if (json) notes.push({ code: 'skill-full', text: s.name });
    else {
      /* 武器的選單只認得前四列；現代的選單沒有這些 */
      if (extraRows < 4 && layout !== 'modern')
        placed.set(nameKey(s.name), `repeating_skills_$${extraRows}_skill`);
      extraRows += 1;
      rows.push([
        { attr: `${section}_${ROW}_skillname${suffix}`, value: s.name, label: `${s.name}（名稱）` },
        { attr: `${section}_${ROW}_skill${suffix}`, value, label: s.name },
      ]);
    }
  }
  if (!layout && skills.length)
    notes.push({ code: 'skill-other', text: skills.map((s) => s.name).join('、') });

  /* 武器 */
  const used: Record<Kind, number> = {
    hth: 0,
    hgun: 0,
    rifle: 0,
    shotgun: 0,
    automatic: 0,
    misc: 0,
  };
  let fixed = 0;
  let firstKind: Kind | null = null;
  const weapons = layout ? c.weapons.filter((w) => w.name.trim() || w.damage.trim()) : [];
  weapons.forEach((w, i) => {
    const title = w.name.trim() || `武器 ${i + 1}`;
    const def = findSkill(w.skill);
    const skill = w.skill.trim()
      ? (placed.get(nameKey(w.skill)) ?? def?.attrs[layout!] ?? null)
      : null;
    const usable =
      skill &&
      (/^(?:fighting_brawl|firearms_|submachine_gun|machine_gun|throw|otherskill|repeating_)/.test(
        skill,
      ) ||
        (skill.startsWith('dodge') && layout !== 'chinese'));
    if (w.skill.trim() && !usable)
      notes.push({ code: 'weapon-skill', text: `${title}：${w.skill}` });
    const { damage, db } = splitDamage(w.damage);
    const link = usable ? `@{${skill}}` : '';
    const parts: [string, string, string][] = [
      ['name', title, '名稱'],
      ['skill', link, '使用技能'],
      ['damage', damage, '傷害'],
      ['db', db, '加傷害加值'],
      ['range', w.range.trim(), '射程'],
      ['attacks', w.attacks.trim(), '攻擊次數'],
      ['ammo', w.ammo.trim(), '裝彈數'],
      ['malf', w.malf.trim(), '故障'],
    ];
    const write = (nameOf: (part: string) => string | null): Entry[] =>
      parts.flatMap(([part, value, label]) => {
        const attr = value ? nameOf(part) : null;
        return attr ? [{ attr, value, label: `${title} ${label}` }] : [];
      });

    if (layout === 'classic') {
      let kind = kindOf(w, usable ? skill : null, def);
      if (used[kind] >= ROOM[kind]) kind = 'misc';
      if (used[kind] >= ROOM[kind]) {
        notes.push({ code: 'weapon-full', text: title });
        return;
      }
      used[kind] += 1;
      firstKind ??= kind;
      const head = `${kind}_weapon${used[kind]}`;
      const split = (text: string): string[] => text.split(/\s*[/／]\s*/).slice(0, 3);
      if (kind === 'shotgun') {
        const near = split(damage);
        const far = split(w.range);
        main.push(
          ...write((p) => (['damage', 'db', 'range'].includes(p) ? null : `${head}_${p}`)),
          ...['Max', 'mid', 'min'].flatMap((p, n) =>
            near[n]
              ? [{ attr: `${head}_damage_${p}`, value: near[n]!, label: `${title} 傷害` }]
              : [],
          ),
          ...['min', 'mid', 'Max'].flatMap((p, n) => {
            const v = /\d+/.exec(far[n] ?? '')?.[0];
            return v ? [{ attr: `${head}_ra_${p}`, value: v, label: `${title} 射程` }] : [];
          }),
        );
      } else {
        const only =
          kind === 'hth'
            ? ['name', 'skill', 'damage', 'db']
            : kind === 'misc'
              ? null
              : ['name', 'skill', 'damage', 'range', 'attacks', 'ammo', 'malf'];
        main.push(...write((p) => (only && !only.includes(p) ? null : `${head}_${p}`)));
      }
      if (kind !== 'hth' && /^\d+$/.test(w.ammo.trim()))
        put(`${head}_ammo_max`, w.ammo.trim(), `${title} 裝彈數上限`);
      return;
    }
    const slots = layout === 'chinese' ? 5 : 1;
    if (fixed < slots) {
      fixed += 1;
      main.push(...write((p) => `weapon${fixed}${suffix}_${p}`));
    } else if (json) notes.push({ code: 'weapon-full', text: title });
    else {
      const group = layout === 'modern' ? 'repeating_weaponsmdr' : 'repeating_weapons';
      rows.push(write((p) => `${group}_${ROW}_weapon${p}${suffix}`));
    }
  });
  /* 開啟角色卡時停在有武器的那一頁 */
  if (firstKind && firstKind !== 'hth') put('type_wp', firstKind, '武器的分頁');

  /* 照原樣寫的屬性 */
  for (const line of c.extra.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const hit = /^\s*([^\s=|#]{1,80})\s*=\s*(.*)$/.exec(line);
    if (!hit) {
      notes.push({ code: 'bad-extra', text: line.trim() });
      continue;
    }
    const value = hit[2]!.trim().replace(/\\n/g, '\n');
    if (json && !(hit[1]! in CHINESE_DEFAULTS) && !CHINESE_BLANKS.includes(hit[1]!))
      notes.push({ code: 'json-skips', text: hit[1]! });
    else put(hit[1]!, value, '其他屬性');
  }
  return { name: (c.fields.name ?? '').trim(), main, late, rows, gmnotes, notes };
}

/* ---------- 繁中卡的 JSON 匯入 ---------- */

export function jsonText(p: Plan): string {
  const out: Record<string, string> = Object.fromEntries(CHINESE_BLANKS.map((k) => [k, '']));
  Object.assign(out, CHINESE_DEFAULTS);
  for (const e of p.main) if (e.attr in out) out[e.attr] = e.value;
  /* 日誌裡的名字跟著改 */
  out.character_name = p.name;
  return JSON.stringify([out]);
}

/* ---------- 本站的指令碼 ---------- */

export const COMMAND = '!coc-import';
/** 只有英數字、- 和 _：聊天欄不會把 [[ ]]、@{ } 先換掉，也不怕引號 */
export function encodePayload(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** 每一列的編號固定，重貼同一個角色時蓋掉上次的、不會越貼越多（格式同 Roll20：- 開頭、20 個字） */
export const rowId = (n: number): string => `-TRPGTOOLKIT${String(n).padStart(8, '0')}`;

export function modLine(p: Plan, target: RollDoc['target']): string {
  const pair = (e: Entry): [string, string] => [e.attr, e.value];
  const payload = {
    v: 1,
    t: target,
    n: p.name,
    a: [
      ...p.main.map(pair),
      ...p.rows.flatMap((row, i) =>
        row.map((e): [string, string] => [e.attr.replace(ROW, rowId(i + 1)), e.value]),
      ),
    ],
    l: p.late.map(pair),
    g: p.gmnotes,
  };
  return `${COMMAND} ${encodePayload(payload)}`;
}

/* ---------- ChatSetAttr ---------- */

/** 聊天欄或 ChatSetAttr 會先處理掉的字換成它認得的寫法（要加 --replace） */
export function setattrValue(text: string): string {
  return text
    .replace(/\r?\n/g, '\\n')
    .replace(/%/g, '％')
    .replace(/;/g, '；')
    .replace(/~/g, '～')
    .replace(/`/g, '’')
    .replace(/</g, '＜')
    .replace(/>/g, '＞')
    .replace(/(^|\s)--/g, '$1—')
    .replace(/\[/g, '\\lbrak')
    .replace(/\]/g, '\\rbrak')
    .replace(/@/g, '\\at')
    .replace(/\?/g, '\\ques')
    .replace(/([|#])/g, '\\$1');
}

export function setattrLines(p: Plan, target: RollDoc['target']): string[] {
  /* --name 用逗號分開好幾個名字：名字裡有逗號時只能用選取的棋子 */
  const who = target === 'name' && p.name && !p.name.includes(',') ? `--name ${p.name}` : '--sel';
  const part = (e: Entry): string => {
    const max = /^(.+)_max$/.exec(e.attr);
    const value = setattrValue(e.value);
    return max ? `--${max[1]}||${value}` : `--${e.attr}|${value}`;
  };
  const line = (list: readonly Entry[]): string =>
    `!setattr ${who} --silent --replace ${list.map(part).join(' ')}`;
  return [
    ...(p.main.length ? [line(p.main)] : []),
    ...p.rows.map((row) => line(row.map((e) => ({ ...e, attr: e.attr.replace(ROW, '-CREATE') })))),
    ...(p.late.length ? [line(p.late)] : []),
  ];
}

/** 一個角色要貼的東西 */
export function textFor(p: Plan, method: Method, target: RollDoc['target']): string {
  if (method === 'json') return jsonText(p);
  return method === 'mod' ? modLine(p, target) : setattrLines(p, target).join('\n');
}

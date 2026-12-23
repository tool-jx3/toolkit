/**
 * 讀入：試算表（一列一個角色，或一欄一個角色）、CCFOLIA 的角色 JSON、本站「CoC NPC 產生器」的存檔。
 */
import { type CcfoliaCharacter, normalizeCharacter, parseJsonRepaired } from '@/ccfolia';
import { parseDelimited } from '@/core/csv';
import {
  FIELDS,
  findField,
  findSkill,
  nameKey,
  STATS,
  WEAPON_PARTS,
  type WeaponPart,
} from './fields';
import { type Character, MAX_CHARACTERS, MAX_WEAPONS, newCharacter, newWeapon } from './model';

export interface ReadResult {
  characters: Character[];
  /** 看不懂、沒有讀的標題 */
  ignored: string[];
  /** 超過上限沒有讀的人數 */
  dropped: number;
}

/* ---------- 技能的文字 ---------- */

export interface SkillLine {
  name: string;
  value: number;
}
const SKILL = /([^\d\n]*?)[\s:：=]*(\d{1,3})\s*[%％]?(?=$|[\s、,，;；/／|])/g;
const TRIM = /^[\s、,，;；/／|・]+|[\s、,，;；/／|:：=]+$/g;

/** 「偵查 60、聆聽 50」或一行一個；讀不出來的那一段放進 bad */
export function parseSkills(text: string): { skills: SkillLine[]; bad: string[] } {
  const skills: SkillLine[] = [];
  const bad: string[] = [];
  for (const line of text.normalize('NFC').split(/\r?\n/)) {
    let end = 0;
    let rest = '';
    const flat = line.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
    for (const hit of flat.matchAll(SKILL)) {
      rest += flat.slice(end, hit.index);
      end = hit.index + hit[0].length;
      const name = hit[1]!.replace(TRIM, '');
      if (name) skills.push({ name, value: Number(hit[2]) });
      else rest += hit[0];
    }
    rest += flat.slice(end);
    if (rest.replace(TRIM, '')) bad.push(rest.trim());
  }
  return { skills, bad };
}
const skillText = (list: readonly SkillLine[]): string =>
  list.map((s) => `${s.name} ${s.value}`).join('\n');

/* ---------- 試算表 ---------- */

const EXTRA_NAME = /^[A-Za-z][\w-]*$/;
const WEAPON_HEAD = /^武器\s*(\d+)\s*[:：.]?\s*(.*)$/;
const PART_BY_HEAD = new Map<string, WeaponPart>(
  WEAPON_PARTS.flatMap((p) => p.heads.map((h): [string, WeaponPart] => [nameKey(h), p.key])),
);

type Column =
  | { kind: 'field'; key: string }
  | { kind: 'skill'; name: string }
  | { kind: 'skills' }
  | { kind: 'weapon'; index: number; part: WeaponPart }
  | { kind: 'extra'; name: string };

/** 標題決定這一欄放哪裡；verbatim＝英文標題一律當成屬性名稱（其他角色卡用） */
export function columnOf(head: string, verbatim: boolean): Column | null {
  const text = head.normalize('NFKC').trim();
  if (!text) return null;
  const field = findField(text);
  if (verbatim && EXTRA_NAME.test(text) && field?.key !== 'name')
    return { kind: 'extra', name: text };
  if (field) return { kind: 'field', key: field.key };
  if (text === '技能') return { kind: 'skills' };
  const weapon = WEAPON_HEAD.exec(text);
  if (weapon) {
    const index = Number(weapon[1]) - 1;
    const part = weapon[2] ? PART_BY_HEAD.get(nameKey(weapon[2])) : 'name';
    return part && index >= 0 && index < MAX_WEAPONS ? { kind: 'weapon', index, part } : null;
  }
  const skill = findSkill(text);
  if (skill) return { kind: 'skill', name: text };
  if (EXTRA_NAME.test(text) && /[_\d]/.test(text)) return { kind: 'extra', name: text };
  return null;
}

/** 沒有對到的標題：每一格都是數字的當成自訂技能 */
const asCustomSkill = (head: string, cells: readonly string[]): Column | null => {
  const filled = cells.filter((c) => c.trim());
  return filled.length > 0 && filled.every((c) => /^\d{1,3}\s*%?$/.test(c.normalize('NFKC').trim()))
    ? { kind: 'skill', name: head.trim() }
    : null;
};

const known = (cells: readonly string[]): number => cells.filter((c) => columnOf(c, false)).length;

export function readTable(text: string, verbatim = false): ReadResult | null {
  let rows = parseDelimited(text.replace(/^\ufeff/, ''), { quotes: true }).filter((r) =>
    r.some((c) => c.trim()),
  );
  if (!rows.length) return null;
  /* 一欄一個角色的表：第一欄才是標題 */
  const first = rows.map((r) => r[0] ?? '');
  if (known(first) > known(rows[0]!)) {
    const width = Math.max(...rows.map((r) => r.length));
    rows = Array.from({ length: width }, (_, x) => rows.map((r) => r[x] ?? ''));
  }
  const heads = rows[0]!;
  const body = rows.slice(1).filter((r) => r.some((c) => c.trim()));
  const ignored: string[] = [];
  const columns = heads.map((h, x) => {
    if (!h.trim()) return null;
    const col =
      columnOf(h, verbatim) ??
      asCustomSkill(
        h,
        body.map((r) => r[x] ?? ''),
      );
    if (!col) ignored.push(h.trim());
    return col;
  });
  if (!columns.some(Boolean) || !body.length) return null;
  const characters = body.slice(0, MAX_CHARACTERS).map((row) => {
    const c = newCharacter();
    const skills: string[] = [];
    const extra: string[] = [];
    columns.forEach((col, x) => {
      const cell = (row[x] ?? '').trim();
      if (!col || !cell) return;
      if (col.kind === 'field') c.fields[col.key] = cell;
      else if (col.kind === 'skills') skills.push(cell);
      else if (col.kind === 'skill') skills.push(`${col.name} ${cell}`);
      else if (col.kind === 'extra') extra.push(`${col.name}=${cell.replace(/\r?\n/g, '\\n')}`);
      else {
        while (c.weapons.length <= col.index) c.weapons.push(newWeapon());
        c.weapons[col.index]![col.part] = cell;
      }
    });
    c.weapons = c.weapons.filter((w) => WEAPON_PARTS.some((p) => w[p.key]));
    return { ...c, skills: skills.join('\n'), extra: extra.join('\n') };
  });
  return { characters, ignored, dropped: Math.max(0, body.length - MAX_CHARACTERS) };
}

/** 一列一個角色的表（標題、每個人）；沒有人時是空白的範本 */
export function toTable(characters: readonly Character[]): string[][] {
  const skills = new Map<string, string>();
  const parsed = characters.map((c) => parseSkills(c.skills));
  const label = (name: string): string => findSkill(name)?.label ?? name;
  for (const p of parsed)
    for (const s of p.skills) skills.set(nameKey(label(s.name)), label(s.name));
  if (!characters.length)
    for (const n of ['偵查', '聆聽', '鬥毆', '閃避']) skills.set(nameKey(n), n);
  const weapons = characters.length ? Math.max(...characters.map((c) => c.weapons.length)) : 1;
  const used = FIELDS.filter(
    (d) =>
      d.key === 'name' ||
      (characters.length
        ? characters.some((c) => c.fields[d.key])
        : d.group === 'stat' ||
          ['occupation', 'age', 'sex', 'hp', 'san', 'luck', 'memo'].includes(d.key)),
  );
  const head = [
    ...used.map((d) => d.label),
    ...skills.values(),
    ...Array.from({ length: weapons }, (_, i) =>
      WEAPON_PARTS.map((p) => `武器${i + 1} ${p.label}`),
    ).flat(),
  ];
  return [
    head,
    ...characters.map((c, i) => [
      ...used.map((d) => c.fields[d.key] ?? ''),
      ...[...skills.keys()].map((k) =>
        String(parsed[i]!.skills.find((s) => nameKey(label(s.name)) === k)?.value ?? ''),
      ),
      ...Array.from({ length: weapons }, (_, w) =>
        WEAPON_PARTS.map((p) => c.weapons[w]?.[p.key] ?? ''),
      ).flat(),
    ]),
  ];
}
const tsvCell = (s: string): string => (/["\t\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
export const toTsv = (rows: readonly string[][]): string =>
  rows.map((r) => r.map(tsvCell).join('\t')).join('\n');

/* ---------- CCFOLIA 的角色 ---------- */

const CHECK = /^s?(?:ccb|cc|1d100)(?:\([-+]?\d+\))?\s*<=\s*(\S+)\s+(.+)$/i;
const DAMAGE = /^((?:\d*d\d+|\d+)(?:[-+*/()\dd]|\{[^{}]+\})*)\s+(.+)$/i;
/** 能力值算出來的檢定，不是技能 */
const NOT_SKILL =
  /^(?:理智檢定|理智|正気度ロール|正気度|san値?チェック|san|幸運|luck|靈感|アイデア|知識|知覺|(?:str|con|siz|dex|app|int|pow|edu)(?:[^a-z].*)?)$/i;
const MEMO_LINE = /^\s*[【[]?([^：:】\]]{1,12})[】\]]?\s*[：:]\s*(.+)$/;
const cleanName = (s: string): string =>
  s
    .trim()
    .replace(/^[【〈《「[]\s*(.*?)\s*[】〉》」\]]$/, '$1')
    .trim();

export function fromCcfolia(data: CcfoliaCharacter): Character {
  const c = newCharacter();
  const set = (key: string, value: unknown): void => {
    const text = String(value ?? '').trim();
    if (text && !c.fields[key]) c.fields[key] = text;
  };
  const lookup = new Map<string, string>();
  set('name', data.name);
  for (const p of [
    ...data.status.map((s) => ({ label: s.label, value: s.value })),
    ...data.params,
  ]) {
    lookup.set(nameKey(p.label), String(p.value));
    const field = findField(p.label);
    if (field && field.group !== 'info' && field.group !== 'story' && field.group !== 'memo')
      set(field.key, p.value);
  }
  const memo: string[] = [];
  for (const line of data.memo.split(/\r?\n/)) {
    const hit = MEMO_LINE.exec(line);
    const field = hit ? findField(hit[1]!) : undefined;
    if (hit && field?.group === 'info' && field.key !== 'name') set(field.key, hit[2]);
    else memo.push(line);
  }
  set('memo', memo.join('\n').trim());

  const checks: SkillLine[] = [];
  for (const line of data.commands.split(/\r?\n/)) {
    const text = line.trim();
    const check = CHECK.exec(text);
    if (check) {
      const name = cleanName(check[2]!.replace(/\s*[（(]?(?:技能值|成功率).*$/, ''));
      const ref = /^\{([^{}]+)\}$/.exec(check[1]!);
      const value = Number(ref ? lookup.get(nameKey(ref[1]!)) : check[1]);
      if (name && !NOT_SKILL.test(name) && Number.isFinite(value))
        if (!checks.some((s) => nameKey(s.name) === nameKey(name)))
          checks.push({ name, value: Math.min(999, Math.max(0, Math.round(value))) });
      continue;
    }
    const damage = DAMAGE.exec(text);
    if (damage && /d/i.test(damage[1]!) && c.weapons.length < MAX_WEAPONS) {
      const name = cleanName(damage[2]!.replace(/\s*[（(](?:傷害|ダメージ)[)）]\s*$/, ''));
      const skill = checks.find((s) => nameKey(s.name) === nameKey(name));
      c.weapons.push(
        newWeapon({
          name,
          skill: skill?.name ?? findSkill(name)?.label ?? '',
          damage: damage[1]!.replace(/\{db\}/gi, 'DB').replace(/\{([^{}]+)\}/g, '$1'),
        }),
      );
    }
  }
  c.skills = skillText(checks);
  return c;
}

/** 一個或好幾個 CCFOLIA 角色（一個接一個貼上也可以） */
export function readCcfolia(text: string): Character[] | null {
  const parts = text
    .trim()
    .split(/(?<=\})\s*,?\s*(?=\{\s*"kind"\s*:)/)
    .map((p) => p.trim().replace(/^\[|\]$/g, ''));
  const whole = /^\[/.test(text.trim()) ? parseJsonRepaired(text)?.value : undefined;
  const values = Array.isArray(whole) ? whole : parts.map((p) => parseJsonRepaired(p)?.value);
  const out: Character[] = [];
  for (const v of values) {
    if (!v || typeof v !== 'object') continue;
    const o = v as Record<string, unknown>;
    const data = o.kind === 'character' ? o.data : o;
    if (!data || typeof data !== 'object' || !('name' in data)) continue;
    out.push(fromCcfolia(normalizeCharacter(data)));
  }
  return out.length ? out : null;
}

/** 貼上的東西：像 JSON 就當 CCFOLIA 角色，不然當試算表 */
export function readAny(text: string, verbatim = false): ReadResult | null {
  if (/^\s*[[{]/.test(text)) {
    const all = readCcfolia(text);
    return all
      ? {
          characters: all.slice(0, MAX_CHARACTERS),
          ignored: [],
          dropped: Math.max(0, all.length - MAX_CHARACTERS),
        }
      : null;
  }
  return readTable(text, verbatim);
}

/* ---------- 本站的 CoC NPC 產生器 ---------- */

export const NPC_STORE = 'trpg-toolkit:coc-npc';

/** 存檔裡的 NPC（7 版的直接用；6 版的能力值 ×5） */
export function fromNpcStore(raw: string | null): Character[] {
  let root: unknown;
  try {
    root = JSON.parse(raw ?? '');
  } catch {
    return [];
  }
  const rec = (v: unknown): Record<string, unknown> =>
    v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  const holder = [
    rec(root),
    rec(rec(root).state),
    rec(rec(root).data),
    rec(rec(rec(root).state).data),
  ];
  const list = holder.map((h) => h.npcs).find(Array.isArray) as unknown[] | undefined;
  return (list ?? []).slice(0, MAX_CHARACTERS).map((v) => {
    const n = rec(v);
    const c = newCharacter();
    const old = n.edition === 6;
    const set = (key: string, value: unknown): void => {
      const text = String(value ?? '').trim();
      if (text) c.fields[key] = text;
    };
    set('name', n.name);
    let any = false;
    for (const key of STATS) {
      const value = Number(rec(rec(n.abilities)[key.toUpperCase()]).value);
      if (!value) continue;
      any = true;
      set(key, old ? value * 5 : value);
    }
    /* 還沒擲能力值的 NPC，HP 那些 0 不帶過來 */
    if (!old && (any || n.hp)) for (const key of ['hp', 'mp']) set(key, n[key]);
    if (n.sanEnabled !== false && (any || n.san)) set('san', n.san);
    set('mov', n.mov);
    set('memo', n.memo);
    const text = (list: unknown): Record<string, unknown>[] =>
      Array.isArray(list) ? list.map(rec) : [];
    c.skills = skillText(
      text(n.skills)
        .filter((s) => String(s.name ?? '').trim())
        .map((s) => ({ name: String(s.name).trim(), value: Number(s.value) || 0 })),
    );
    c.weapons = text(n.commands)
      .filter((w) => /\d*d\d+/i.test(String(w.expr ?? '')) && !/<=/.test(String(w.expr)))
      .slice(0, MAX_WEAPONS)
      .map((w) => {
        const name = String(w.name ?? '').trim();
        return newWeapon({
          name,
          skill: findSkill(name)?.label ?? '',
          damage: String(w.expr)
            .trim()
            .replace(/\{db\}/gi, 'DB'),
        });
      });
    return c;
  });
}

/* ---------- 6 版的能力值 ---------- */

const statsOf = (c: Character): number[] =>
  STATS.map((k) => Number(c.fields[k])).filter((v) => Number.isFinite(v) && v > 0);
/** 能力值都在 30 以下（至少三項）：看起來是 6 版的寫法 */
export const looksOld = (c: Character): boolean => {
  const v = statsOf(c);
  return v.length >= 3 && v.every((n) => n <= 30);
};
/** ×5；HP、MP、體格這些改成照 7 版重新算 */
export function toSeventh(c: Character): void {
  for (const k of STATS) {
    const v = Number(c.fields[k]);
    if (Number.isFinite(v) && v > 0) c.fields[k] = String(Math.min(999, v * 5));
  }
  for (const k of ['hp', 'mp', 'damage_bonus', 'build', 'mov']) delete c.fields[k];
}

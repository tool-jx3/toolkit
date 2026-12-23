/** 讀 CCFOLIA 的角色（一次可以貼好幾個）與自己匯出的表格 */
import { parseCharacterClipboard } from '@/ccfolia';
import { parseDelimited } from '@/core/csv';
import { type Edition, KEYS, type Key, type Person, STATS, type Values } from './stats';

const COLORS = [
  '#c9573f',
  '#3f7fb5',
  '#5d9150',
  '#b98a2c',
  '#8a62a8',
  '#2f8f8a',
  '#c0628a',
  '#6b7280',
];
export const colorAt = (i: number): string => COLORS[i % COLORS.length]!;

/** 從一段文字裡切出每一個 {…}（字串裡的括號不算） */
export function splitJson(text: string): string[] {
  const out: string[] = [];
  let [depth, from, quoted] = [0, 0, false];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '\\') i++;
      else if (c === '"') quoted = false;
    } else if (c === '"' && depth) quoted = true;
    else if (c === '{') {
      if (!depth++) from = i;
    } else if (c === '}' && depth && !--depth) out.push(text.slice(from, i + 1));
  }
  return out;
}
const ALIAS: Record<string, Key> = {
  力量: 'STR',
  體質: 'CON',
  意志: 'POW',
  敏捷: 'DEX',
  外貌: 'APP',
  體型: 'SIZ',
  智力: 'INT',
  教育: 'EDU',
  幸運: 'LUK',
  LUCK: 'LUK',
  耐久力: 'HP',
  生命: 'HP',
  魔法: 'MP',
  理智: 'SAN',
  正気度: 'SAN',
};
const keyOf = (label: string): Key | null => {
  const t = label.normalize('NFKC').trim().toUpperCase();
  return (KEYS as readonly string[]).includes(t) ? (t as Key) : (ALIAS[t] ?? null);
};
const num = (v: unknown): number | null => {
  const m = /-?\d+(?:\.\d+)?/.exec(String(v ?? '').normalize('NFKC'));
  return m ? Number(m[0]) : null;
};
/** 六版的能力值是 3～21，七版是 15～100 */
export const guessEdition = (v: Values): Edition => {
  const all = STATS.map((k) => v[k]).filter((x) => x !== undefined);
  return all.length && Math.max(...all) <= 25 ? '6' : '7';
};
const find = (memo: string, re: RegExp): string =>
  re.exec(memo.normalize('NFKC'))?.[1]?.trim() ?? '';

let count = 0;
const newId = () => `p${Date.now().toString(36)}${(count++).toString(36)}`;
export interface ReadResult {
  people: Person[];
  /** 有幾段看不懂 */
  bad: number;
}
export function readCcfolia(text: string, from = 0): ReadResult {
  const people: Person[] = [];
  let bad = 0;
  for (const part of splitJson(text)) {
    const r = parseCharacterClipboard(part);
    if (!r.ok) {
      bad++;
      continue;
    }
    const c = r.character;
    const values: Values = {};
    for (const s of c.params) {
      const [k, v] = [keyOf(s.label), num(s.value)];
      if (k && v !== null) values[k] ??= v;
    }
    for (const s of c.status) {
      const k = keyOf(s.label);
      if (!k) continue;
      /* HP、MP 看上限，SAN 看現在的值 */
      const v = num(k === 'SAN' ? s.value : (s.max ?? s.value)) ?? num(s.value);
      if (v !== null) values[k] ??= v;
    }
    const age = num(find(c.memo, /(?:年齢|年齡|年紀|AGE)\s*[:/|]?\s*(\d{1,4})/i));
    const height = num(find(c.memo, /(?:身長|身高|HEIGHT)\s*[:/|]?\s*(\d{2,3}(?:\.\d+)?)/i));
    people.push({
      id: newId(),
      name: c.name.trim().slice(0, 40) || '沒有名字',
      job: find(c.memo, /(?:職業|OCCUPATION)\s*[:/|]?\s*([^\n/|、,]{1,20})/i),
      age,
      height,
      edition: guessEdition(values),
      color:
        /^#[0-9a-f]{6}$/i.test(c.color) && c.color !== '#888888'
          ? c.color
          : colorAt(from + people.length),
      values,
    });
  }
  return { people, bad };
}
export const HEAD = ['名字', '職業', '年齡', '身高', '版本', ...KEYS] as const;
export const rowsOf = (list: readonly Person[]): string[][] => [
  [...HEAD],
  ...list.map((p) => [
    p.name,
    p.job,
    String(p.age ?? ''),
    String(p.height ?? ''),
    p.edition,
    ...KEYS.map((k) => String(p.values[k] ?? '')),
  ]),
];
/** 表格（CSV 或從試算表貼上）：第一列是欄位名稱，要有「名字」 */
export function readTable(text: string, from = 0): ReadResult {
  const rows = parseDelimited(text.replace(/^\uFEFF/, ''), { quotes: true });
  const head = (rows[0] ?? []).map((h) => h.normalize('NFKC').trim());
  const at = (names: readonly string[]) => head.findIndex((h) => names.includes(h.toLowerCase()));
  const name = at(['名字', '姓名', '名前', '名稱', 'name']);
  if (name < 0) return { people: [], bad: rows.length ? 1 : 0 };
  const [job, age, height, edition] = [
    at(['職業', 'job']),
    at(['年齡', '年齢', 'age']),
    at(['身高', '身長', 'height']),
    at(['版本']),
  ];
  const people = rows.slice(1).flatMap((r, i): Person[] => {
    if (!r[name]?.trim()) return [];
    const values: Values = {};
    head.forEach((h, j) => {
      const [k, v] = [keyOf(h), num(r[j])];
      if (k && v !== null) values[k] = v;
    });
    const e = r[edition]?.trim() ?? '';
    return [
      {
        id: newId(),
        name: r[name]!.trim().slice(0, 40),
        job: (r[job] ?? '').trim().slice(0, 20),
        age: num(r[age]),
        height: num(r[height]),
        edition: e.startsWith('6') ? '6' : e.startsWith('7') ? '7' : guessEdition(values),
        color: colorAt(from + i),
        values,
      },
    ];
  });
  return { people, bad: 0 };
}
export const readAny = (text: string, from = 0): ReadResult =>
  /"kind"\s*:/.test(text) || /^\s*[{[]/.test(text)
    ? readCcfolia(text, from)
    : readTable(text, from);

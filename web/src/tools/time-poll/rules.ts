/** 約團時段：填寫連結、回覆碼、合併回覆、算出哪個時段人最齊（純計算） */
import { addDays, weekdayOf } from '@/core/holidays';
import { encodeShareHash, readShareHash } from '@/core/share';

/** 2 可以、1 也許、0 不行 */
export type Mark = 0 | 1 | 2;
export interface Slot {
  id: string;
  name: string;
}
/** 「日期|時段 id」→ 回答；沒填的不在裡面 */
export type Marks = Record<string, Mark>;
export interface Person {
  id: string;
  name: string;
  marks: Marks;
  note: string;
  /** 少了這個人就不開團（GM） */
  must: boolean;
}
export interface Form {
  formId: string;
  title: string;
  note: string;
  dates: string[];
  slots: Slot[];
}
export const MAX_DATES = 60;
export const MAX_SLOTS = 6;
export const MAX_PEOPLE = 20;
export const LEN = { title: 40, note: 200, slot: 16, name: 20, message: 100 } as const;
export const FORM_ID = /^[a-z0-9]{4,16}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const newId = (): string => {
  const b = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(b, (v) => (v % 36).toString(36)).join('');
};
export const keyOf = (date: string, slot: string): string => `${date}|${slot}`;
const str = (v: unknown, max: number): string =>
  typeof v === 'string' ? Array.from(v).slice(0, max).join('') : '';
const rec = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** 真的存在的日期、不重複、由早到晚 */
export function cleanDates(v: unknown): string[] {
  const list = (Array.isArray(v) ? v : []).filter(
    (d): d is string => typeof d === 'string' && DATE.test(d) && addDays(d, 0) === d,
  );
  return [...new Set(list)].sort().slice(0, MAX_DATES);
}
export function cleanSlots(v: unknown): Slot[] {
  const used = new Set<string>();
  const out: Slot[] = [];
  for (const raw of Array.isArray(v) ? v.slice(0, MAX_SLOTS) : []) {
    const s = rec(raw);
    const id = str(s.id, 4);
    if (!/^[a-z0-9]{1,4}$/.test(id) || used.has(id)) continue;
    used.add(id);
    out.push({ id, name: str(s.name, LEN.slot) });
  }
  return out;
}
export function cleanMarks(v: unknown): Marks {
  const out: Marks = {};
  for (const [k, m] of Object.entries(rec(v)).slice(0, MAX_DATES * MAX_SLOTS))
    if (/^\d{4}-\d{2}-\d{2}\|[a-z0-9]{1,4}$/.test(k) && (m === 0 || m === 1 || m === 2)) out[k] = m;
  return out;
}

/* ---------- 填寫連結 ---------- */
export const FORM_MAX = 6000;
const FORM_OPTS = { version: 1, key: 'q' } as const;
/** 日期寫成「第一天＋間隔」，連結短一點 */
export function encodeForm(f: Form): string {
  const [first = ''] = f.dates;
  const days = f.dates.map((d) => (Date.parse(d) - Date.parse(first)) / 86_400_000);
  return encodeShareHash(
    {
      i: f.formId,
      t: f.title,
      m: f.note,
      d: first,
      n: days,
      s: f.slots.map((s) => [s.id, s.name]),
    },
    FORM_OPTS,
  );
}
export function readForm(hash: string): 'none' | 'broken' | Form {
  if (!new URLSearchParams(hash.replace(/^#/, '')).has(FORM_OPTS.key)) return 'none';
  const d = rec(readShareHash(hash, { ...FORM_OPTS, maxLength: FORM_MAX, maxBytes: 32 * 1024 }));
  const formId = str(d.i, 16);
  const first = cleanDates([d.d])[0];
  if (!FORM_ID.test(formId) || !first) return 'broken';
  const dates = cleanDates(
    (Array.isArray(d.n) ? d.n.slice(0, MAX_DATES) : [])
      .filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 1000)
      .map((n) => addDays(first, n)),
  );
  const slots = cleanSlots(
    (Array.isArray(d.s) ? d.s : []).map((s) =>
      Array.isArray(s) ? { id: s[0], name: s[1] } : null,
    ),
  );
  if (!dates.length || !slots.length) return 'broken';
  return { formId, title: str(d.t, LEN.title), note: str(d.m, LEN.note), dates, slots };
}

/* ---------- 回覆碼 ---------- */
export const REPLY_PREFIX = 'TIME1-';
const REPLY_OPTS = { version: 1, key: 'r' } as const;
export interface Reply {
  formId: string;
  replyId: string;
  name: string;
  note: string;
  marks: Marks;
}
export function encodeReply(r: Reply): string {
  /* 日期 → 「時段 id＋回答」連在一起，例如 { "2026-12-24": "a2b0" } */
  const a: Record<string, string> = {};
  for (const [k, m] of Object.entries(r.marks)) {
    const [date = '', slot = ''] = k.split('|');
    a[date] = `${a[date] ? `${a[date]},` : ''}${slot}${m}`;
  }
  const hash = encodeShareHash({ f: r.formId, p: r.replyId, n: r.name, m: r.note, a }, REPLY_OPTS);
  /* 「_」成對時會被聊天軟體當成斜體，換成「.」 */
  return `${REPLY_PREFIX}${hash.slice(REPLY_OPTS.key.length + 2).replace(/_/g, '.')}`;
}
export function decodeReply(body: string): Reply | null {
  const d = rec(
    readShareHash(`#${REPLY_OPTS.key}=${body.replace(/\./g, '_')}`, {
      ...REPLY_OPTS,
      maxLength: 6000,
      maxBytes: 32 * 1024,
    }),
  );
  const formId = str(d.f, 16);
  if (!FORM_ID.test(formId)) return null;
  const marks: Record<string, number> = {};
  for (const [date, v] of Object.entries(rec(d.a)))
    for (const part of str(v, 200).split(','))
      if (part) marks[keyOf(date, part.slice(0, -1))] = Number(part.slice(-1));
  const replyId = str(d.p, 16);
  return {
    formId,
    replyId: FORM_ID.test(replyId) ? replyId : '',
    name: str(d.n, LEN.name).trim(),
    note: str(d.m, LEN.message).trim(),
    marks: cleanMarks(marks),
  };
}
/** 一段文字裡所有的回覆碼（可以一次貼好幾則） */
export function findReplies(text: string): { replies: Reply[]; broken: number } {
  const replies: Reply[] = [];
  let broken = 0;
  for (const m of [...text.slice(0, 200_000).matchAll(/TIME1-([A-Za-z0-9.-]+)/g)].slice(0, 60)) {
    const r = decodeReply(m[1] ?? '');
    if (r) replies.push(r);
    else broken++;
  }
  return { replies, broken };
}
export interface Merged {
  people: Person[];
  added: string[];
  updated: string[];
  /** 別份調查的 */
  other: number;
  /** 滿了加不進去 */
  full: string[];
}
/** 同一個人（同一個填寫者，或同名）再回一次就換掉，不會多一個人 */
export function merge(
  people: readonly Person[],
  replies: readonly Reply[],
  formId: string,
): Merged {
  const out: Merged = {
    people: people.map((p) => ({ ...p })),
    added: [],
    updated: [],
    other: 0,
    full: [],
  };
  for (const r of replies) {
    if (r.formId !== formId) {
      out.other++;
      continue;
    }
    const same = (a: string) => a.trim().toLowerCase() === r.name.toLowerCase();
    const old =
      (r.replyId && out.people.find((p) => p.id === r.replyId)) ||
      (r.name && out.people.find((p) => same(p.name)));
    if (old) {
      Object.assign(old, { name: r.name || old.name, marks: r.marks, note: r.note });
      out.updated.push(old.name);
    } else if (out.people.length >= MAX_PEOPLE) out.full.push(r.name);
    else {
      out.people.push({
        id: r.replyId || newId(),
        name: r.name,
        marks: r.marks,
        note: r.note,
        must: false,
      });
      out.added.push(r.name);
    }
  }
  return out;
}

/* ---------- 哪一段人最齊 ---------- */
export interface Score {
  key: string;
  date: string;
  slot: Slot;
  can: Person[];
  maybe: Person[];
  /** 不行、還沒填 */
  no: Person[];
  /** 一定要到的人都沒有說不行 */
  ok: boolean;
}
export function scores(
  dates: readonly string[],
  slots: readonly Slot[],
  people: readonly Person[],
): Score[] {
  return dates.flatMap((date) =>
    slots.map((slot): Score => {
      const key = keyOf(date, slot.id);
      const by = (m: Mark) => people.filter((p) => (p.marks[key] ?? 0) === m);
      const no = by(0);
      return { key, date, slot, can: by(2), maybe: by(1), no, ok: !no.some((p) => p.must) };
    }),
  );
}
/** 由好到壞：一定要到的人能來 → 不行的人少 → 「可以」多 → 日期早 */
export const ranked = (list: readonly Score[]): Score[] =>
  list
    .map((s, i) => [s, i] as const)
    .filter(([s]) => s.can.length + s.maybe.length > 0)
    .sort(
      ([a, i], [b, j]) =>
        Number(b.ok) - Number(a.ok) ||
        a.no.length - b.no.length ||
        b.can.length - a.can.length ||
        i - j,
    )
    .map(([s]) => s);

const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
/** 「12/25（五）」 */
export function dateLabel(date: string): string {
  const [, m = '', d = ''] = date.split('-');
  return `${Number(m)}/${Number(d)}（${WEEK[weekdayOf(date)]}）`;
}
export const isWeekend = (date: string): boolean => [0, 6].includes(weekdayOf(date));

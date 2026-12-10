/**
 * 遭遇表（規格 F40～F45、3.3、3.7）：抽一列、表的檢查、讀入 CSV／JSON、匯出。
 *
 * 讀入照原作的欄位（`roll,name,cr,count,desc`，JSON 另有 `lore`、`tactics`、`habitat`、`stats`），本站另加 `detail`、`hp`、`ac`；
 * 也認中文的標題。檔案 1 MB、100 列以內（照原作）。原作缺名稱時補「Monster N」，本站補「未命名 N」並在通知裡說有幾列。
 */
import { cocRandom, type RandomSource, rollDie } from '@/core/coc';
import { parseDelimited, toCsv, unguardFormula } from '@/core/csv';
import { parseCr } from '@/core/srd5/cr';
import {
  parseRange,
  type Range,
  type Rolled,
  readCount,
  readTableDice,
  rollTableDice,
  type TableDice,
  tableDiceValues,
} from './dice';
import { LIMITS, newId, type Row, type Table } from './model';
import { S } from './strings';

/* ---------- 抽一列 ---------- */

/** 每一列的骰值範圍（空白、看不懂時 null） */
export function rowRanges(table: Table): (Range | null)[] {
  return table.rows.map((r) => {
    const p = parseRange(r.roll);
    return p === 'empty' ? null : p;
  });
}

/** 骰值落在哪一列（第一個符合的；沒有時 null） */
export function findRow(table: Table, value: number): Row | null {
  const ranges = rowRanges(table);
  const i = ranges.findIndex((r) => !!r && value >= r.lo && value <= r.hi);
  return i >= 0 ? table.rows[i] : null;
}

export interface Draw {
  row: Row | null;
  /** 表的骰子（平均抽一列時空字串） */
  dice: string;
  roll: Rolled | null;
  /** 表裡沒有這個骰值，改成隨機一列（照原作） */
  missed: boolean;
}

/** 從表抽一列：照表的骰子擲，對不到時隨機一列；平均抽一列的表每列機率相同 */
export function drawRow(table: Table, random: RandomSource = cocRandom): Draw {
  const td: TableDice = readTableDice(table.dice) ?? { kind: 'uniform', code: '' };
  if (!table.rows.length) return { row: null, dice: td.code, roll: null, missed: false };
  const pickAny = () => table.rows[rollDie(table.rows.length, random) - 1];
  const roll = rollTableDice(td, random);
  if (!roll) return { row: pickAny(), dice: '', roll: null, missed: false };
  const row = findRow(table, roll.value);
  return row
    ? { row, dice: td.code, roll, missed: false }
    : { row: pickAny(), dice: td.code, roll, missed: true };
}

/* ---------- 表的檢查 ---------- */

export type TableIssueKind =
  | 'dice'
  | 'empty'
  | 'noName'
  | 'noRoll'
  | 'badRoll'
  | 'outside'
  | 'overlap'
  | 'missing'
  | 'badCount'
  | 'badCr';

export interface TableIssue {
  level: 'error' | 'warning';
  kind: TableIssueKind;
  /** 有問題的列（從 1 數） */
  rows?: number[];
  /** 有問題的骰值 */
  values?: number[];
}

/** 檢查一張表（骰子、骰值的範圍與重疊、缺的骰值、數量、CR） */
export function tableIssues(table: Table): TableIssue[] {
  const out: TableIssue[] = [];
  const td = readTableDice(table.dice);
  if (!td) out.push({ level: 'error', kind: 'dice' });
  if (!table.rows.length) {
    out.push({ level: 'warning', kind: 'empty' });
    return out;
  }
  const rowsWhere = (f: (r: Row, i: number) => boolean) =>
    table.rows.flatMap((r, i) => (f(r, i) ? [i + 1] : []));
  const noName = rowsWhere((r) => !r.name.trim());
  if (noName.length) out.push({ level: 'warning', kind: 'noName', rows: noName });
  const badCount = rowsWhere((r) => !readCount(r.count).ok);
  if (badCount.length) out.push({ level: 'error', kind: 'badCount', rows: badCount });
  const badCr = rowsWhere((r) => !!r.cr.trim() && !parseCr(r.cr));
  if (badCr.length) out.push({ level: 'warning', kind: 'badCr', rows: badCr });
  if (!td || td.kind === 'uniform') return out;

  const parsed = table.rows.map((r) => parseRange(r.roll));
  const noRoll = parsed.flatMap((p, i) => (p === 'empty' ? [i + 1] : []));
  if (noRoll.length) out.push({ level: 'error', kind: 'noRoll', rows: noRoll });
  const badRoll = parsed.flatMap((p, i) => (p === null ? [i + 1] : []));
  if (badRoll.length) out.push({ level: 'error', kind: 'badRoll', rows: badRoll });

  const values = tableDiceValues(td);
  if (!values) return out;
  const possible = new Set(values);
  const hits = new Map<number, number>();
  const outside: number[] = [];
  parsed.forEach((p, i) => {
    if (!p || p === 'empty') return;
    let any = false;
    for (const v of values) {
      if (v < p.lo || v > p.hi) continue;
      any = true;
      hits.set(v, (hits.get(v) ?? 0) + 1);
    }
    /* 範圍整個落在擲不出來的值（例：1D6 的表寫了 7） */
    if (!any || p.lo < values[0] || p.hi > values[values.length - 1]) outside.push(i + 1);
  });
  if (outside.length) out.push({ level: 'warning', kind: 'outside', rows: outside });
  const overlap = [...hits].filter(([, n]) => n > 1).map(([v]) => v);
  if (overlap.length) out.push({ level: 'warning', kind: 'overlap', values: overlap });
  const missing = values.filter((v) => possible.has(v) && !hits.has(v));
  if (missing.length) out.push({ level: 'warning', kind: 'missing', values: missing });
  return out;
}

/** 連續的數字寫成範圍：[1,2,3,5] → 「1-3、5」 */
export function compactValues(values: readonly number[], max = 12): string {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  const parts: string[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(i === j ? String(sorted[i]) : `${sorted[i]}-${sorted[j]}`);
    i = j + 1;
  }
  return parts.length > max ? `${parts.slice(0, max).join('、')}…` : parts.join('、');
}

/* ---------- 讀入 ---------- */

export type ImportError =
  | 'empty'
  | 'header-only'
  | 'bad-json'
  | 'json-shape'
  | 'bad-row'
  | 'too-many'
  | 'no-name-column';

export type ImportResult =
  | {
      ok: true;
      /** 檔案裡的表名（本站匯出的 JSON 才有；沒有時空字串） */
      name: string;
      /** 表的骰子（本站匯出的 JSON 才有；沒有時 null，由 inferDice 推測） */
      dice: string | null;
      rows: Row[];
      /** 補了「未命名」的列數 */
      unnamed: number;
    }
  | { ok: false; error: ImportError; row?: number; count?: number };

export const TABLE_FORMAT = 'trpg-toolkit:encounter-table';

type Field = 'roll' | 'name' | 'cr' | 'count' | 'desc' | 'detail' | 'hp' | 'ac';
/** 原作 CSV 的欄位順序（沒有標題時照這個），本站加的接在後面 */
export const CSV_FIELDS: readonly Field[] = [
  'roll',
  'name',
  'cr',
  'count',
  'desc',
  'detail',
  'hp',
  'ac',
];

const HEADER_ALIASES: Readonly<Record<Field, readonly string[]>> = {
  roll: ['roll', 'd20', '骰值', '擲骰', '出目'],
  name: ['name', 'monster', '名稱', '名字', '遭遇', '結果', '怪物'],
  cr: ['cr', '挑戰等級'],
  count: ['count', '數量', '人數', '隻數'],
  desc: ['desc', 'description', '描述', '說明'],
  detail: ['detail', 'details', '細節', '備註'],
  hp: ['hp', '生命值'],
  ac: ['ac', '防禦等級'],
};

const headerKey = (cell: string): Field | null => {
  const c = cell.normalize('NFKC').trim().toLowerCase();
  for (const f of CSV_FIELDS) if (HEADER_ALIASES[f].includes(c)) return f;
  return null;
};

/** 開頭的整數（「84 (8d10+40)」→ 84）；沒有時 null */
function leadingInt(v: unknown, [lo, hi]: readonly [number, number]): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.min(hi, Math.max(lo, Math.round(v)));
  if (typeof v !== 'string') return null;
  const m = /^\s*(\d+)/.exec(v.normalize('NFKC'));
  return m ? Math.min(hi, Math.max(lo, Number(m[1]))) : null;
}

const text = (v: unknown): string =>
  typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';

interface RawRow {
  roll: string;
  name: string;
  cr: string;
  count: string;
  desc: string;
  detail: string;
  hp: number | null;
  ac: number | null;
}

function toRows(raw: RawRow[]): { rows: Row[]; unnamed: number } {
  let unnamed = 0;
  const rows = raw.map((r, i) => {
    const roll = r.roll || String(i + 1);
    let name = r.name;
    if (!name) {
      unnamed += 1;
      name = S.tables.unnamedRow(roll);
    }
    const cut = (s: string, n: number) => Array.from(s).slice(0, n).join('');
    return {
      id: newId('r'),
      roll: cut(roll, LIMITS.roll),
      name: cut(name, LIMITS.rowName),
      count: cut(r.count, LIMITS.count),
      note: cut(r.desc, LIMITS.note),
      detail: cut(r.detail, LIMITS.detail),
      cr: cut(r.cr.replace(/^\s*cr\s*/i, ''), LIMITS.cr),
      hp: r.hp,
      ac: r.ac,
    };
  });
  return { rows, unnamed };
}

function parseCsvTable(source: string): ImportResult {
  const lines = parseDelimited(source.replace(/^\uFEFF/, ''), { quotes: true }).filter((cells) =>
    cells.some((c) => c.trim()),
  );
  if (!lines.length) return { ok: false, error: 'empty' };
  const keys = lines[0].map(headerKey);
  const hasHeader = keys.some((k) => k !== null);
  const map: (Field | null)[] = hasHeader ? keys : CSV_FIELDS.slice();
  if (hasHeader && !map.includes('name')) return { ok: false, error: 'no-name-column' };
  const data = hasHeader ? lines.slice(1) : lines;
  if (!data.length) return { ok: false, error: 'header-only' };
  if (data.length > LIMITS.rows) return { ok: false, error: 'too-many', count: data.length };
  const raw = data.map((cells) => {
    const r: RawRow = {
      roll: '',
      name: '',
      cr: '',
      count: '',
      desc: '',
      detail: '',
      hp: null,
      ac: null,
    };
    cells.forEach((cell, c) => {
      const f = map[c];
      if (!f) return;
      const v = unguardFormula(cell).trim();
      if (f === 'hp') r.hp = leadingInt(v, LIMITS.hp);
      else if (f === 'ac') r.ac = leadingInt(v, LIMITS.ac);
      else r[f] = v;
    });
    return r;
  });
  return { ok: true, name: '', dice: null, ...toRows(raw) };
}

function jsonRow(v: unknown): RawRow | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const m = v as Record<string, unknown>;
  const stats =
    m.stats && typeof m.stats === 'object' ? (m.stats as Record<string, unknown>) : null;
  const detail = [
    text(m.detail),
    text(m.lore),
    text(m.tactics) && `${S.tables.tactics}${text(m.tactics)}`,
    text(m.habitat) && `${S.tables.habitat}${text(m.habitat)}`,
  ]
    .filter(Boolean)
    .join('\n');
  return {
    roll: text(m.roll),
    name: text(m.name),
    cr: text(m.cr),
    count: text(m.count),
    desc: text(m.desc ?? m.note ?? m.description),
    detail,
    hp: leadingInt(m.hp ?? stats?.hp, LIMITS.hp),
    ac: leadingInt(m.ac ?? stats?.ac, LIMITS.ac),
  };
}

function parseJsonTable(source: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(source.replace(/^﻿/, ''));
  } catch {
    return { ok: false, error: 'bad-json' };
  }
  let list: unknown[];
  let name = '';
  let dice: string | null = null;
  if (Array.isArray(data)) list = data;
  else if (data && typeof data === 'object' && Array.isArray((data as { rows?: unknown }).rows)) {
    const o = data as { name?: unknown; dice?: unknown; rows: unknown[] };
    list = o.rows;
    name = text(o.name);
    if (typeof o.dice === 'string') dice = o.dice.trim();
  } else return { ok: false, error: 'json-shape' };
  if (!list.length) return { ok: false, error: 'empty' };
  if (list.length > LIMITS.rows) return { ok: false, error: 'too-many', count: list.length };
  const raw: RawRow[] = [];
  for (let i = 0; i < list.length; i++) {
    const r = jsonRow(list[i]);
    if (!r) return { ok: false, error: 'bad-row', row: i + 1 };
    raw.push(r);
  }
  return {
    ok: true,
    name: Array.from(name).slice(0, LIMITS.tableName).join(''),
    dice,
    ...toRows(raw),
  };
}

/** 讀入遭遇表的檔案內容（副檔名 .json 照 JSON 讀，其他照 CSV／TSV 讀；同原作） */
export function parseTableFile(fileName: string, source: string): ImportResult {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  return ext === 'json' ? parseJsonTable(source) : parseCsvTable(source);
}

/**
 * 沒有寫骰子的檔案：照骰值推測（2～12＝2D6；11～66 且每位都是 1～6＝D66；
 * 否則最小的常見骰 1D4／6／8／10／12／20／100，再大就是 1D最大值）；骰值都看不懂時平均抽一列。
 */
export function inferDice(rows: readonly Row[]): string {
  const ranges = rows
    .map((r) => parseRange(r.roll))
    .filter((r): r is Range => !!r && r !== 'empty');
  if (!ranges.length) return '';
  const lo = Math.min(...ranges.map((r) => r.lo));
  const hi = Math.max(...ranges.map((r) => r.hi));
  if (lo === 2 && hi === 12) return '2D6';
  const d66digit = (n: number) => n >= 11 && n <= 66 && n % 10 >= 1 && n % 10 <= 6;
  if (lo >= 11 && hi <= 66 && ranges.every((r) => d66digit(r.lo) && d66digit(r.hi)) && hi > 20)
    return 'D66';
  if (lo < 1) return '';
  for (const x of [4, 6, 8, 10, 12, 20, 100]) if (hi <= x) return `1D${x}`;
  return hi <= 1000 ? `1D${hi}` : '';
}

/* ---------- 匯出 ---------- */

/** CSV（原作讀得進去：前五欄是原作的順序；英文標題；UTF-8 BOM）。文字欄防公式注入 */
export function tableToCsv(table: Table): string {
  const rows: (string | number)[][] = [CSV_FIELDS.slice()];
  for (const r of table.rows)
    rows.push([r.roll, r.name, r.cr, r.count, r.note, r.detail, r.hp ?? '', r.ac ?? '']);
  return toCsv(rows, { bom: true, guard: (c, row) => row > 0 && c >= 1 && c <= 5 });
}

/** 本站的 JSON：表名、骰子與每一列（讀回來逐欄相同） */
export function tableToJson(table: Table): string {
  return `${JSON.stringify(
    {
      format: TABLE_FORMAT,
      version: 1,
      name: table.name,
      dice: table.dice,
      rows: table.rows.map((r) => ({
        roll: r.roll,
        name: r.name,
        count: r.count,
        desc: r.note,
        detail: r.detail,
        cr: r.cr,
        hp: r.hp,
        ac: r.ac,
      })),
    },
    null,
    2,
  )}\n`;
}

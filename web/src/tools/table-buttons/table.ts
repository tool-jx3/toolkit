/**
 * 隨機表的檢查與 `/roll-table` 指令（規格 3.1～3.3）。不依賴 React 與 DOM。
 *
 * 指令（3.2）：
 * ```
 * /roll-table
 * 表名（空白時「表」）
 * 骰子算式（整理後的寫法）
 * 骰值:結果      ← 每個骰值一行、由小到大；範圍展開成每個骰值各一行；結果裡的換行寫成 \n
 * ```
 * 結構照本站 scenario-editor 的 roll-table 輸出（規格 3.6.4）；範圍展開是刻意的差異（規格 D2）。
 */
import { type DiceSpec, isOutcome, outcomeProbabilities, parseDice } from './dice';
import { LINE_BREAK, normalizeLineBreaks, oneLine } from './lines';
import type { RollRow, RollTable } from './model';

/* ---------- 骰值的範圍 ---------- */

/** 範圍的連接號：半形與全形的 -、~，以及 – — − ‐ 〜（NFKC 之後） */
const RANGE_RE = /^(\d+)(?:\s*[-‐‑–—−~〜]\s*(\d+))?$/;
/** 一個範圍最多跨幾個數字 */
export const RANGE_SPAN_MAX = 1000;

export type RangeParse =
  | { ok: true; from: number; to: number }
  | { ok: false; reason: 'empty' | 'syntax' | 'reversed' | 'too-wide' };

/** 「3」「1-3」「1〜3」「１～３」→ 起點與終點（不看骰子算式） */
export function parseRange(text: string): RangeParse {
  const t = String(text ?? '')
    .normalize('NFKC')
    .trim();
  if (!t) return { ok: false, reason: 'empty' };
  const m = RANGE_RE.exec(t);
  if (!m) return { ok: false, reason: 'syntax' };
  const from = Number(m[1]);
  const to = m[2] === undefined ? from : Number(m[2]);
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to))
    return { ok: false, reason: 'syntax' };
  if (to < from) return { ok: false, reason: 'reversed' };
  if (to - from > RANGE_SPAN_MAX) return { ok: false, reason: 'too-wide' };
  return { ok: true, from, to };
}

/** 範圍裡擲得出來的骰值，與不在骰子範圍裡的端點（D66 的 17 這類範圍中間的數字略過） */
export function rangeValues(
  spec: DiceSpec,
  from: number,
  to: number,
): { values: number[]; outside: number[] } {
  const values: number[] = [];
  const outside: number[] = [];
  for (let v = from; v <= to; v++) {
    if (isOutcome(spec, v)) values.push(v);
    else if (spec.kind === 'sum' || v === from || v === to) outside.push(v);
  }
  return { values, outside };
}

/** 骰值清單寫成「1、3～5、9」（連續的合成範圍；D66 依擲得出來的順序算連續） */
export function formatValues(values: readonly number[], spec?: DiceSpec | null): string {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  const order = spec ? new Map(spec.outcomes.map((v, i) => [v, i])) : null;
  const next = (v: number, w: number) =>
    order?.has(v) && order.has(w) ? order.get(w) === (order.get(v) ?? 0) + 1 : w === v + 1;
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i];
    while (i + 1 < sorted.length && next(sorted[i], sorted[i + 1])) i++;
    parts.push(start === sorted[i] ? String(start) : `${start}～${sorted[i]}`);
  }
  return parts.join('、');
}

/* ---------- 檢查 ---------- */

export type IssueCode =
  | 'dice'
  | 'no-rows'
  | 'range-empty'
  | 'range-syntax'
  | 'range-reversed'
  | 'range-wide'
  | 'outside'
  | 'duplicate'
  | 'missing'
  | 'empty-text'
  | 'empty-name';

export interface TableIssue {
  level: 'error' | 'warning';
  code: IssueCode;
  /** 列的 id（整張表的問題沒有） */
  rowId?: string;
  /** 第幾列（1 起算） */
  row?: number;
  /** 相關的骰值 */
  values?: number[];
  /** 重複時：和第幾列 */
  other?: number;
}

export interface RowCheck {
  id: string;
  /** 這一列涵蓋的骰值（擲得出來的） */
  values: number[];
  /** 這一列被擲中的機率（骰子算式看不懂時 null） */
  prob: number | null;
  /** 這一列有錯誤 */
  error: boolean;
}

export interface TableCheck {
  spec: DiceSpec | null;
  rows: RowCheck[];
  issues: TableIssue[];
  /** 骰值 → 第幾列（0 起算；重複時是第一個） */
  owner: Map<number, number>;
  /** 每個骰值的機率 */
  probs: Map<number, number>;
  /** 沒有錯誤（可以產生指令） */
  ok: boolean;
}

export function checkTable(t: Pick<RollTable, 'name' | 'dice' | 'rows'>): TableCheck {
  const spec = parseDice(t.dice);
  const probs = spec ? outcomeProbabilities(spec) : new Map<number, number>();
  const issues: TableIssue[] = [];
  const owner = new Map<number, number>();
  const rows: RowCheck[] = [];
  if (!spec) issues.push({ level: 'error', code: 'dice' });
  if (!t.name.trim()) issues.push({ level: 'warning', code: 'empty-name' });
  if (!t.rows.length) issues.push({ level: 'error', code: 'no-rows' });
  t.rows.forEach((r, i) => {
    const row = i + 1;
    const check: RowCheck = { id: r.id, values: [], prob: spec ? 0 : null, error: false };
    rows.push(check);
    const parsed = parseRange(r.range);
    if (!parsed.ok) {
      const code =
        parsed.reason === 'empty'
          ? 'range-empty'
          : parsed.reason === 'reversed'
            ? 'range-reversed'
            : parsed.reason === 'too-wide'
              ? 'range-wide'
              : 'range-syntax';
      issues.push({ level: 'error', code, rowId: r.id, row });
      check.error = true;
    } else if (spec) {
      const { values, outside } = rangeValues(spec, parsed.from, parsed.to);
      if (outside.length) {
        issues.push({ level: 'error', code: 'outside', rowId: r.id, row, values: outside });
        check.error = true;
      }
      const dup = new Map<number, number[]>();
      for (const v of values) {
        const prev = owner.get(v);
        if (prev !== undefined && prev !== i) {
          const list = dup.get(prev) ?? [];
          list.push(v);
          dup.set(prev, list);
        } else owner.set(v, i);
      }
      for (const [prev, vs] of dup) {
        issues.push({
          level: 'error',
          code: 'duplicate',
          rowId: r.id,
          row,
          values: vs,
          other: prev + 1,
        });
        check.error = true;
      }
      check.values = values;
      check.prob = values.reduce((s, v) => s + (owner.get(v) === i ? (probs.get(v) ?? 0) : 0), 0);
    }
    if (!r.text.trim()) issues.push({ level: 'warning', code: 'empty-text', rowId: r.id, row });
  });
  if (spec && t.rows.length) {
    const missing = spec.outcomes.filter((v) => !owner.has(v));
    if (missing.length) issues.push({ level: 'error', code: 'missing', values: missing });
  }
  const order = (x: TableIssue) => (x.level === 'error' ? 0 : 1);
  issues.sort((a, b) => order(a) - order(b));
  return { spec, rows, issues, owner, probs, ok: !issues.some((x) => x.level === 'error') };
}

/* ---------- 指令 ---------- */

export const COMMAND_HEAD = '/roll-table';
/** 表名空白時指令裡寫的名稱（同 scenario-editor） */
export const FALLBACK_NAME = '表';

/**
 * 結果寫進指令：各種換行（CR、VT、FF、U+0085、U+2028、U+2029…，lines.ts）統一成 LF、去頭尾空白、
 * 換行寫成「\n」兩個字（BCDice 會在這些字元切行，留著的話整張表無效）
 */
export function escapeResult(text: string): string {
  return normalizeLineBreaks(text).trim().replace(/\n/g, '\\n');
}

/** 指令裡的表名：一行（各種換行換成空白）、去頭尾空白；空白時「表」 */
export function commandName(name: string): string {
  return oneLine(name).trim() || FALLBACK_NAME;
}

/** `/roll-table` 指令（有錯誤時 null） */
export function commandText(
  t: Pick<RollTable, 'name' | 'dice' | 'rows'>,
  check: TableCheck = checkTable(t),
): string | null {
  if (!check.ok || !check.spec) return null;
  const lines = [COMMAND_HEAD, commandName(t.name), check.spec.code];
  for (const v of check.spec.outcomes) {
    const i = check.owner.get(v);
    if (i === undefined) return null;
    lines.push(`${v}:${escapeResult(t.rows[i].text)}`);
  }
  return lines.join('\n');
}

/** 試擲的結果文字：「表名(骰值) ＞ 結果」（CCFOLIA 聊天欄的樣子；結果的 \n 換成換行） */
export function rollResultText(name: string, value: number, text: string): string {
  return `${commandName(name)}(${value}) ＞ ${escapeResult(text).replace(/\\n/g, '\n')}`;
}

/* ---------- 讀入（貼上指令或文字） ---------- */

export interface ParsedTable {
  name: string;
  dice: string;
  rows: { range: string; text: string }[];
  /** 這張表從第幾行開始（1 起算） */
  line: number;
}

export interface ImportResult {
  tables: ParsedTable[];
  /** 讀不懂的地方（第幾行與原因代碼） */
  errors: { line: number; code: 'too-short' | 'row-syntax' | 'no-items' | 'too-many' }[];
}

const ROW_LINE_RE = /^\s*([0-9０-９]+(?:\s*[-‐‑–—−~〜～－]\s*[0-9０-９]+)?)\s*[:：]\s?(.*)$/;
const CHOICE_RE = /^choice\s*(?:\[(.*)\]|\((.*)\)|\s+(.+))$/i;

/** 指令裡的「\n」換回換行 */
const unescapeNewlines = (s: string) => s.replace(/\\n/g, '\n');

/**
 * 連續、結果相同的單一骰值合成一個範圍（CCFOLIA 的指令把範圍展開成每個骰值一行，讀回來時合回去；規格 3.3）。
 * 骰子算式看不懂時不合。
 */
export function mergeRows(
  dice: string,
  rows: readonly { range: string; text: string }[],
): { range: string; text: string }[] {
  const spec = parseDice(dice);
  if (!spec) return rows.map((r) => ({ ...r }));
  const index = new Map(spec.outcomes.map((v, i) => [v, i]));
  const out: { range: string; text: string; from: number; to: number }[] = [];
  for (const r of rows) {
    const p = parseRange(r.range);
    const last = out[out.length - 1];
    if (
      p.ok &&
      last &&
      last.text === r.text &&
      index.has(last.to) &&
      index.has(p.from) &&
      index.get(p.from) === (index.get(last.to) ?? -2) + 1
    ) {
      last.to = p.to;
      last.range = `${last.from}-${last.to}`;
      continue;
    }
    if (p.ok)
      out.push({
        range: p.from === p.to ? String(p.from) : `${p.from}-${p.to}`,
        text: r.text,
        from: p.from,
        to: p.to,
      });
    else out.push({ range: r.range, text: r.text, from: Number.NaN, to: Number.NaN });
  }
  return out.map(({ range, text }) => ({ range, text }));
}

function parseBlock(
  lines: { text: string; no: number }[],
  errors: ImportResult['errors'],
  fallbackName: string,
): ParsedTable | null {
  const body = lines.filter((l) => l.text.trim() !== '');
  if (!body.length) return null;
  const first = body[0];
  /* choice[A,B,C]：一個項目一個骰值（1D 項目數） */
  if (body.length === 1) {
    const c = CHOICE_RE.exec(first.text.trim());
    if (c) {
      const raw = c[1] ?? c[2] ?? c[3] ?? '';
      const items = (c[3] !== undefined ? raw.split(/\s+/) : raw.split(/[,，、]/))
        .map((s) => s.trim())
        .filter(Boolean);
      if (!items.length) {
        errors.push({ line: first.no, code: 'no-items' });
        return null;
      }
      return {
        name: fallbackName,
        dice: `1D${items.length}`,
        rows: items.map((text, i) => ({ range: String(i + 1), text })),
        line: first.no,
      };
    }
  }
  const second = body[1];
  const rowLines = body.slice(2);
  const looksLikeTable =
    body.length >= 2 &&
    parseDice(second.text) !== null &&
    rowLines.every((l) => ROW_LINE_RE.test(l.text));
  if (looksLikeTable) {
    if (!rowLines.length) {
      errors.push({ line: first.no, code: 'too-short' });
      return null;
    }
    const rows = rowLines.map((l) => {
      const m = ROW_LINE_RE.exec(l.text) as RegExpExecArray;
      return {
        range: m[1].normalize('NFKC').replace(/\s+/g, ''),
        text: unescapeNewlines(m[2].trimEnd()),
      };
    });
    const dice = parseDice(second.text)?.code ?? second.text.trim();
    return { name: first.text.trim(), dice, rows: mergeRows(dice, rows), line: first.no };
  }
  /* 第二行是骰子算式、但有的列不是「骰值:結果」：指出那一行 */
  if (body.length >= 2 && parseDice(second.text) !== null) {
    const bad = rowLines.find((l) => !ROW_LINE_RE.test(l.text));
    errors.push({ line: bad?.no ?? second.no, code: 'row-syntax' });
    return null;
  }
  /* 其他：一行一個項目（1D 項目數） */
  const items = body.map((l) => l.text.trim());
  return {
    name: fallbackName,
    dice: `1D${items.length}`,
    rows: items.map((text, i) => ({ range: String(i + 1), text })),
    line: first.no,
  };
}

/**
 * 讀入貼上的文字或 TXT（規格 3.3）：
 * - 有 `/roll-table` 行時，每個 `/roll-table` 到下一個之間是一張表（表名、骰子算式、「骰值:結果」…）；
 * - 沒有時，整段是一張表：「表名、骰子算式、骰值:結果…」，或 `choice[A,B,C]`，或一行一個項目（1D 項目數）。
 * 項目數超過列數上限的表不收（列在 errors）。
 */
export function parseImport(text: string, fallbackName: string, rowMax = 1000): ImportResult {
  const all = String(text ?? '')
    .replace(/^﻿/, '')
    .replace(LINE_BREAK, '\n')
    .split('\n')
    .map((t, i) => ({ text: t.replace(/\s+$/, ''), no: i + 1 }));
  const errors: ImportResult['errors'] = [];
  const tables: ParsedTable[] = [];
  const isHead = (t: string) => t.trim().toLowerCase() === COMMAND_HEAD;
  const blocks: { text: string; no: number }[][] = [];
  if (all.some((l) => isHead(l.text))) {
    let cur: { text: string; no: number }[] | null = null;
    for (const l of all) {
      if (isHead(l.text)) {
        cur = [];
        blocks.push(cur);
      } else if (cur) cur.push(l);
    }
  } else blocks.push(all);
  for (const b of blocks) {
    const t = parseBlock(b, errors, fallbackName);
    if (!t) continue;
    if (t.rows.length > rowMax) {
      errors.push({ line: t.line, code: 'too-many' });
      continue;
    }
    tables.push(t);
  }
  return { tables, errors };
}

/** 全部的表的指令（TXT）：一張一段、段與段之間空一行；有錯誤的表略過 */
export function allCommandsText(tables: readonly RollTable[]): {
  text: string;
  skipped: RollTable[];
} {
  const parts: string[] = [];
  const skipped: RollTable[] = [];
  for (const t of tables) {
    const c = commandText(t);
    if (c) parts.push(c);
    else skipped.push(t);
  }
  return { text: parts.length ? `${parts.join('\n\n')}\n` : '', skipped };
}

/** 補上缺的骰值（規格 F14）：缺的骰值 ≤ 36 個時每個一列，否則每段連續的缺口一列 */
export function missingRows(
  t: Pick<RollTable, 'name' | 'dice' | 'rows'>,
): Pick<RollRow, 'range' | 'text'>[] {
  const check = checkTable(t);
  const spec = check.spec;
  if (!spec) return [];
  const missing = spec.outcomes.filter((v) => !check.owner.has(v));
  if (missing.length <= 36) return missing.map((v) => ({ range: String(v), text: '' }));
  const index = new Map(spec.outcomes.map((v, i) => [v, i]));
  const out: Pick<RollRow, 'range' | 'text'>[] = [];
  for (let i = 0; i < missing.length; i++) {
    const start = missing[i];
    while (
      i + 1 < missing.length &&
      index.get(missing[i + 1]) === (index.get(missing[i]) ?? -2) + 1
    )
      i++;
    out.push({ range: start === missing[i] ? String(start) : `${start}-${missing[i]}`, text: '' });
  }
  return out;
}

/** 依骰值排序（範圍看起點；看不懂的放最後，原本的順序不變） */
export function sortRows<R extends Pick<RollRow, 'range'>>(rows: readonly R[]): R[] {
  const key = (r: R) => {
    const p = parseRange(r.range);
    return p.ok ? p.from : Number.POSITIVE_INFINITY;
  };
  return rows
    .map((r, i) => ({ r, i, k: key(r) }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((x) => x.r);
}

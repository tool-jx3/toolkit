/**
 * 6 版 → 7 版的數值換算（規格 1.10、3.14）：照 CoC 7 版規則書的換算方式——
 * 8 項屬性 ×5；DB 的 −1D6、−1D4 換成 −2、−1（其他的 DB 不變）；HP、MP、理智、幸運、技能值、傷害照舊。
 * 「POW×3」這類屬性 ×N 的檢定、對抗表不自動換，列出來給使用者自己判斷。
 * 7 版才有的體格、移動力（與 DB）照 7 版的表算出來當參考（core/coc），不寫進內文。
 * 純函式（不依賴 DOM），方便單元測試。
 */
import { type Characteristic, damageBonus7, movementRate7 } from '@/core/coc';
import { isFence } from './syntax';

/** 屬性的寫法：英文縮寫（只認大寫）與繁中的名稱（6 版、7 版的常見譯名） */
const STAT_NAMES: Record<Characteristic, readonly string[]> = {
  STR: ['力量'],
  CON: ['體質'],
  SIZ: ['體型'],
  DEX: ['敏捷'],
  APP: ['外貌', '外表'],
  INT: ['智力'],
  POW: ['意志', '精神'],
  EDU: ['教育'],
};
const STAT_KEYS = Object.keys(STAT_NAMES) as Characteristic[];
const ZH_TO_STAT = new Map<string, Characteristic>(
  STAT_KEYS.flatMap((k) => STAT_NAMES[k].map((n) => [n, k] as const)),
);
const ASCII_ALT = STAT_KEYS.join('|');
const ZH_ALT = [...ZH_TO_STAT.keys()].join('|');
const DB_ALT = 'DB|傷害加成|傷害加值';

/** 一個數值：骰子算式（3D6、2D6+6）或 0～999 的整數 */
const DICE_SRC = '\\d{1,2}[dD]\\d{1,3}(?:\\s*[+＋\\-－]\\s*\\d{1,3})?';
const VALUE_SRC = `(?:${DICE_SRC}|\\d{1,3})(?![\\d.．%％dD])`;
/** DB 會變的兩個值：−1D6、−1D4 */
const LOW_DB_SRC = '[-－−]\\s*1\\s*[dD]\\s*[46](?![\\d])';

export interface ConvChange {
  /** 第幾行（0 起算） */
  line: number;
  /** STR…EDU 或 DB */
  key: Characteristic | 'DB';
  from: string;
  to: string;
}

export interface ConvNote {
  line: number;
  kind: 'roll' | 'resist' | 'unknown';
  /** 原文的那一段 */
  text: string;
}

export interface ConvRef {
  line: number;
  /** 7 版的 DB、體格（STR、SIZ 都有時） */
  db: string;
  build: number;
  /** 移動力（DEX 也有時；不算年齡） */
  mov: number | null;
}

export interface ConvResult {
  /** 換算後的整份文字（範圍以外的行不變） */
  text: string;
  /** 換算的範圍（整行；行號 0 起算，含頭尾） */
  lines: [number, number];
  changes: ConvChange[];
  notes: ConvNote[];
  refs: ConvRef[];
}

/** 一個屬性值 ×5：整數乘 5，骰子算式加「×5」（有加減時加括號）；認不得時 null */
export function timesFive(value: string): string | null {
  const v = value.trim();
  if (/^\d{1,3}$/.test(v)) return String(Number(v) * 5);
  const dice = /^(\d{1,2})[dD](\d{1,3})$/.exec(v);
  if (dice) return `${dice[1]}D${dice[2]}×5`;
  const plus = /^(\d{1,2})[dD](\d{1,3})\s*([+＋\-－])\s*(\d{1,3})$/.exec(v);
  if (plus) return `(${plus[1]}D${plus[2]}${/[+＋]/.test(plus[3]) ? '+' : '-'}${plus[4]})×5`;
  return null;
}

/** DB：−1D6 → −2、−1D4 → −1（減號照原文的字）；其他的值不變（null） */
export function lowDamageBonus(value: string): string | null {
  const m = /^([-－−])\s*1\s*[dD]\s*([46])$/.exec(value.trim());
  if (!m) return null;
  return `${m[1]}${m[2] === '6' ? 2 : 1}`;
}

/** 表格的一列切成格（頭尾的 | 不算一格）；回傳每格的起點與內容 */
function splitRow(line: string): { start: number; text: string }[] | null {
  const lead = line.indexOf('|');
  if (lead < 0 || line.slice(0, lead).trim()) return null;
  const cells: { start: number; text: string }[] = [];
  let start = lead + 1;
  for (let i = start; i <= line.length; i++) {
    if (i === line.length || (line[i] === '|' && line[i - 1] !== '\\')) {
      cells.push({ start, text: line.slice(start, i) });
      start = i + 1;
    }
  }
  /* 最後的 | 後面沒有內容時不算一格 */
  if (cells.length && !cells[cells.length - 1].text.trim()) cells.pop();
  return cells;
}

const isSeparatorRow = (cells: { text: string }[]) =>
  cells.length > 0 && cells.every((c) => /^\s*:?-{1,}:?\s*$/.test(c.text));

/** 表頭的一格 → 屬性或 DB（只認短的、只有一個名稱的格） */
function headerKey(cell: string): Characteristic | 'DB' | null {
  const t = cell.trim();
  if (!t || [...t].length > 12) return null;
  const found = new Set<Characteristic | 'DB'>();
  for (const m of t.matchAll(new RegExp(`(?<![A-Za-z])(${ASCII_ALT}|DB)(?![A-Za-z])`, 'g')))
    found.add(m[1] as Characteristic | 'DB');
  for (const m of t.matchAll(new RegExp(`${ZH_ALT}|傷害加成|傷害加值`, 'g')))
    found.add(ZH_TO_STAT.get(m[0]) ?? 'DB');
  return found.size === 1 ? [...found][0] : null;
}

interface Edit {
  start: number;
  end: number;
  text: string;
}

/** 行內的換算：「STR 12」「力量：12」「DB -1D4」；另外找出屬性 ×N 的檢定與對抗表 */
function inlineEdits(
  text: string,
  offset: number,
  line: number,
  out: {
    edits: Edit[];
    changes: ConvChange[];
    notes: ConvNote[];
    values: Map<Characteristic, number>;
  },
) {
  const stat = new RegExp(
    `(?<![A-Za-z])(${ASCII_ALT})(?![A-Za-z])(\\s*[:：=＝]?\\s*)(${VALUE_SRC})|(${ZH_ALT})(\\s*[:：]\\s*)(${VALUE_SRC})`,
    'g',
  );
  for (const m of text.matchAll(stat)) {
    const key = (m[1] as Characteristic | undefined) ?? (ZH_TO_STAT.get(m[4]) as Characteristic);
    const value = m[3] ?? m[6];
    const to = timesFive(value);
    if (to == null || to === value) continue;
    const start = offset + (m.index ?? 0) + m[0].length - value.length;
    out.edits.push({ start, end: start + value.length, text: to });
    out.changes.push({ line, key, from: value, to });
    if (/^\d+$/.test(to)) out.values.set(key, Number(to));
  }
  const db = new RegExp(
    `(?<![A-Za-z])(${DB_ALT})(?![A-Za-z])(\\s*[:：=＝]?\\s*)(${LOW_DB_SRC})`,
    'g',
  );
  for (const m of text.matchAll(db)) {
    const to = lowDamageBonus(m[3]);
    if (to == null) continue;
    const start = offset + (m.index ?? 0) + m[0].length - m[3].length;
    out.edits.push({ start, end: start + m[3].length, text: to });
    out.changes.push({ line, key: 'DB', from: m[3], to });
  }
  const roll = new RegExp(
    `(?:(?<![A-Za-z])(?:${ASCII_ALT})(?![A-Za-z])|${ZH_ALT})\\s*[×xX*＊]\\s*\\d{1,2}(?!\\d)`,
    'g',
  );
  for (const m of text.matchAll(roll)) out.notes.push({ line, kind: 'roll', text: m[0] });
  for (const m of text.matchAll(/對抗表|抵抗表|抵抗力表/g))
    out.notes.push({ line, kind: 'resist', text: m[0] });
}

/** 行首的位置 */
function lineStarts(text: string): number[] {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return starts;
}

/**
 * 換算 from～to（選取範圍；擴大到整行：選取以換行結尾時不含下一行）；from＝to 時整份內文。
 * 表格的欄依表頭判斷（表頭在範圍外也算）；程式碼區塊裡的不換。
 */
export function convert6to7(text: string, from = 0, to = from): ConvResult {
  const starts = lineStarts(text);
  const lineOf = (pos: number) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= pos) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  const whole = from === to;
  const a = whole ? 0 : lineOf(Math.min(from, to));
  let b = whole ? starts.length - 1 : lineOf(Math.max(from, to));
  if (!whole && b > a && starts[b] === Math.max(from, to)) b--;

  const rows = text.split('\n');
  const edits: Edit[] = [];
  const changes: ConvChange[] = [];
  const notes: ConvNote[] = [];
  const refs: ConvRef[] = [];
  let fence = false;
  /** 目前的表格：每一欄的屬性（null＝不是屬性欄）；body＝分隔列之後（內容） */
  let table: { cols: (Characteristic | 'DB' | null)[]; body: boolean } | null = null;

  for (let i = 0; i < rows.length && i <= b; i++) {
    const row = rows[i];
    if (isFence(row)) {
      fence = !fence;
      table = null;
      continue;
    }
    if (fence) continue;
    const cells = splitRow(row);
    if (!cells) table = null;
    else if (!table) {
      /* 表頭：下一列是分隔列時才是 Markdown 的表格（不是時當成一般的行） */
      const sep = i + 1 < rows.length ? splitRow(rows[i + 1]) : null;
      if (sep && isSeparatorRow(sep)) {
        table = { cols: cells.map((c) => headerKey(c.text)), body: false };
        continue;
      }
    } else if (!table.body) {
      table.body = true;
      continue;
    }
    if (i < a) continue;
    const offset = starts[i];
    const out = { edits, changes, notes, values: new Map<Characteristic, number>() };
    if (cells && table?.body) {
      cells.forEach((cell, c) => {
        const key = table?.cols[c] ?? null;
        const v = cell.text.trim();
        if (!key) {
          inlineEdits(cell.text, offset + cell.start, i, out);
          return;
        }
        if (!v || /^[—–\-－ー─]+$/.test(v)) return;
        const lead = cell.text.length - cell.text.trimStart().length;
        const start = offset + cell.start + lead;
        if (key === 'DB') {
          const db = lowDamageBonus(v);
          if (db != null) {
            edits.push({ start, end: start + v.length, text: db });
            changes.push({ line: i, key, from: v, to: db });
          }
          return;
        }
        const to5 = timesFive(v);
        if (to5 == null) {
          notes.push({ line: i, kind: 'unknown', text: `${key} ${v}` });
          return;
        }
        if (/^\d+$/.test(to5)) out.values.set(key, Number(to5));
        if (to5 === v) return;
        edits.push({ start, end: start + v.length, text: to5 });
        changes.push({ line: i, key, from: v, to: to5 });
      });
    } else inlineEdits(row, offset, i, out);
    const { values } = out;
    const str = values.get('STR');
    const siz = values.get('SIZ');
    if (str != null && siz != null) {
      const { db, build } = damageBonus7(str + siz);
      refs.push({
        line: i,
        db,
        build,
        mov: movementRate7({ STR: str, SIZ: siz, DEX: values.get('DEX') ?? null }),
      });
    }
  }

  edits.sort((x, y) => x.start - y.start);
  let next = '';
  let last = 0;
  for (const e of edits) {
    next += text.slice(last, e.start) + e.text;
    last = e.end;
  }
  next += text.slice(last);
  return { text: next, lines: [a, b], changes, notes, refs };
}

/** 換算後要寫回的那一段：第一個到最後一個有改的行（沒有改時 null） */
export function changedSpan(
  before: string,
  result: ConvResult,
): { start: number; end: number; text: string } | null {
  if (!result.changes.length) return null;
  const lines = result.changes.map((c) => c.line);
  const first = Math.min(...lines);
  const lastLine = Math.max(...lines);
  const a = lineStarts(before);
  const b = lineStarts(result.text);
  const endOf = (starts: number[], text: string, n: number) =>
    n + 1 < starts.length ? starts[n + 1] - 1 : text.length;
  return {
    start: a[first],
    end: endOf(a, before, lastLine),
    text: result.text.slice(b[first], endOf(b, result.text, lastLine)),
  };
}

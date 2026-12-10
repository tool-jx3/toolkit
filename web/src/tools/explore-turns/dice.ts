/**
 * 骰子（規格 3.2～3.4）：遭遇檢定的骰子與門檻、遭遇表的骰子、骰值的範圍、數量欄。
 *
 * - 算式照共用的 `@/core/coc` 骰子算式（`NdM±常數`，多組相加減，全形照樣讀），這裡另外限制大小（機率要能逐值算出來）。
 * - 擲骰的亂數用 `cocRandom`（頁面上設了 `window.__cocRandom` 時用它：E2E 用）。
 * - 機率是逐值算的分布（每加一顆骰子做一次滑動視窗的卷積），不是模擬。
 */
import {
  cocRandom,
  type DiceTerm,
  formatDiceTerms,
  parseDiceExpression,
  type RandomSource,
  rollDiceTerms,
  rollDie,
} from '@/core/coc';

/** 算式的上限：骰子總數、面數、常數、可能的值的範圍 */
export const DICE_LIMITS = { dice: 20, sides: 1000, constant: 9999, span: 20000 } as const;

export interface DiceShape {
  terms: DiceTerm[];
  /** 整理後的寫法（`1D100`、`2D6+1`） */
  code: string;
  min: number;
  max: number;
}

/** 讀算式（`NdM±常數`）：看不懂、超過上限時 null */
export function readDice(text: string): DiceShape | null {
  const parsed = parseDiceExpression(String(text ?? ''));
  if (!parsed.ok) return null;
  let dice = 0;
  let min = 0;
  let max = 0;
  for (const t of parsed.terms) {
    if (t.kind === 'dice') {
      dice += t.count;
      if (t.sides > DICE_LIMITS.sides) return null;
      if (t.sign > 0) {
        min += t.count;
        max += t.count * t.sides;
      } else {
        min -= t.count * t.sides;
        max -= t.count;
      }
    } else {
      if (t.value > DICE_LIMITS.constant) return null;
      min += t.sign * t.value;
      max += t.sign * t.value;
    }
  }
  if (dice > DICE_LIMITS.dice || max - min + 1 > DICE_LIMITS.span) return null;
  return { terms: parsed.terms, code: formatDiceTerms(parsed.terms), min, max };
}

/** 是不是只有常數（沒有骰子） */
export const isConstant = (shape: DiceShape): boolean =>
  shape.terms.every((t) => t.kind === 'constant');

/**
 * 每個值的機率：`probs[i]` 是擲出 `min + i` 的機率（和是 1）。
 * 一顆 s 面骰的卷積用滑動視窗（每格是前 s 格的和 ÷ s），骰子多、面數大也很快。
 */
export function distribution(shape: DiceShape): { min: number; probs: number[] } {
  let probs = [1];
  let offset = 0;
  for (const t of shape.terms) {
    if (t.kind === 'constant') {
      offset += t.sign * t.value;
      continue;
    }
    for (let n = 0; n < t.count; n++) {
      const s = t.sides;
      const next = new Array<number>(probs.length + s - 1).fill(0);
      let window = 0;
      for (let i = 0; i < next.length; i++) {
        if (i < probs.length) window += probs[i];
        if (i - s >= 0) window -= probs[i - s];
        next[i] = window / s;
      }
      probs = next;
      /* 加一顆骰子：最小值多 1。減一顆骰子：−X ＝（1～s 的均勻分布）− (s+1)，同一個卷積再往下移 */
      offset += t.sign > 0 ? 1 : -s;
    }
  }
  return { min: offset, probs };
}

export type CompareOp = 'le' | 'ge';

/** 門檻夾在可能的值裡 */
export function clampTarget(shape: DiceShape, target: number): number {
  const t = Number.isFinite(target) ? Math.round(target) : shape.min;
  return Math.min(shape.max, Math.max(shape.min, t));
}

/** 檢定命中的機率（≤ 門檻或 ≥ 門檻） */
export function hitChance(shape: DiceShape, op: CompareOp, target: number): number {
  const { min, probs } = distribution(shape);
  let p = 0;
  probs.forEach((q, i) => {
    const v = min + i;
    if (op === 'le' ? v <= target : v >= target) p += q;
  });
  return Math.min(1, p);
}

/** 換骰子時：找機率最接近 p 的門檻（同樣接近時取命中機率小的那一邊） */
export function targetForChance(shape: DiceShape, op: CompareOp, p: number): number {
  const { min, probs } = distribution(shape);
  /* 累積機率：le 從小往大加、ge 從大往小加 */
  let best = op === 'le' ? shape.min : shape.max;
  let bestDiff = Number.POSITIVE_INFINITY;
  let acc = 0;
  const order = probs.map((_, i) => (op === 'le' ? i : probs.length - 1 - i));
  for (const i of order) {
    acc += probs[i];
    const d = Math.abs(acc - p);
    if (d < bestDiff - 1e-12) {
      bestDiff = d;
      best = min + i;
    }
  }
  return best;
}

export function isHit(value: number, op: CompareOp, target: number): boolean {
  return op === 'le' ? value <= target : value >= target;
}

/** BCDice 的寫法：`1D100<=35`、`1D6>=6` */
export const bcdiceText = (code: string, op: CompareOp, target: number): string =>
  `${code}${op === 'le' ? '<=' : '>='}${target}`;

export type CheckTextResult =
  | { ok: true; shape: DiceShape; op?: CompareOp; target?: number }
  | { ok: false };

/**
 * 讀檢定的骰子欄：算式，或 BCDice 風的「算式＋比較＋門檻」（`1D6<=2`、`1D20>=15`、`1D6<3`＝`1D6<=2`）。
 * 全形的「＜」「＞」「＝」「≦」「≧」照樣讀。BCDice 的 `=`（等於）與 `<>` 不收。
 */
export function parseCheckText(text: string): CheckTextResult {
  const t = String(text ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .replace(/≦/g, '<=')
    .replace(/≧/g, '>=');
  const m = /^(.+?)(<=|>=|<|>)([+-]?\d+)$/.exec(t);
  if (!m) {
    const shape = readDice(t);
    return shape ? { ok: true, shape } : { ok: false };
  }
  const shape = readDice(m[1]);
  if (!shape) return { ok: false };
  const n = Number(m[3]);
  const op: CompareOp = m[2].startsWith('<') ? 'le' : 'ge';
  const target = m[2] === '<' ? n - 1 : m[2] === '>' ? n + 1 : n;
  return { ok: true, shape, op, target: clampTarget(shape, target) };
}

export interface Rolled {
  value: number;
  /** 擲骰明細（`2D6[3,4]+1`）；只有一顆骰子、沒有常數時空字串 */
  detail: string;
}

/** 擲一次算式 */
export function rollShape(shape: DiceShape, random: RandomSource = cocRandom): Rolled {
  const r = rollDiceTerms(shape.terms, random);
  const single =
    shape.terms.length === 1 && shape.terms[0].kind === 'dice' && shape.terms[0].count === 1;
  const detail = single
    ? ''
    : r.terms
        .map((t, i) => {
          const sign = t.sign < 0 ? '-' : i === 0 ? '' : '+';
          return t.kind === 'dice'
            ? `${sign}${t.count}D${t.sides}[${t.rolls.join(',')}]`
            : `${sign}${t.value}`;
        })
        .join('');
  return { value: r.total, detail };
}

/* ---------- 遭遇表的骰子 ---------- */

export type TableDice =
  | { kind: 'uniform'; code: '' }
  | { kind: 'd66'; code: 'D66' }
  | { kind: 'sum'; code: string; shape: DiceShape };

/** 遭遇表的骰子：空白＝每列機率相同；`D66`；或算式。看不懂時 null */
export function readTableDice(text: string): TableDice | null {
  const t = String(text ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .toUpperCase();
  if (!t) return { kind: 'uniform', code: '' };
  if (t === 'D66' || t === '1D66') return { kind: 'd66', code: 'D66' };
  const shape = readDice(t);
  return shape ? { kind: 'sum', code: shape.code, shape } : null;
}

/** 可能擲出的值（由小到大）；平均抽一列、或超過 1000 種時 null */
export function tableDiceValues(td: TableDice): number[] | null {
  if (td.kind === 'uniform') return null;
  if (td.kind === 'd66') {
    const out: number[] = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) out.push(a * 10 + b);
    return out;
  }
  const { min, probs } = distribution(td.shape);
  if (probs.length > 1000) return null;
  return probs.flatMap((p, i) => (p > 0 ? [min + i] : []));
}

/** 擲遭遇表的骰子（平均抽一列時 null） */
export function rollTableDice(td: TableDice, random: RandomSource = cocRandom): Rolled | null {
  if (td.kind === 'uniform') return null;
  if (td.kind === 'd66') {
    const a = rollDie(6, random);
    const b = rollDie(6, random);
    return { value: a * 10 + b, detail: `D66[${a},${b}]` };
  }
  return rollShape(td.shape, random);
}

/* ---------- 骰值的範圍 ---------- */

export interface Range {
  lo: number;
  hi: number;
}

/** 範圍裡的一個數字：`00` 當成 100（百面骰的表常寫「96-00」） */
function rangeNumber(s: string): number | null {
  if (!/^[+-]?\d+$/.test(s)) return null;
  if (s === '00') return 100;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : null;
}

/**
 * 讀骰值欄：`5`、`2-3`（也可以寫「2～3」「2~3」「2–3」）。前後的數字順序相反時對調。
 * 空白時 'empty'，看不懂時 null。
 */
export function parseRange(text: string): Range | 'empty' | null {
  const t = String(text ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .replace(/[～〜~–—]/g, '-');
  if (!t) return 'empty';
  const single = rangeNumber(t);
  if (single !== null) return { lo: single, hi: single };
  const m = /^([+-]?\d+)-([+-]?\d+)$/.exec(t);
  if (!m) return null;
  const a = rangeNumber(m[1]);
  const b = rangeNumber(m[2]);
  if (a === null || b === null) return null;
  return { lo: Math.min(a, b), hi: Math.max(a, b) };
}

/** 範圍寫回文字（`5`、`2-3`） */
export const rangeText = (r: Range): string => (r.lo === r.hi ? String(r.lo) : `${r.lo}-${r.hi}`);

/* ---------- 數量 ---------- */

/** 數量的上限 */
export const COUNT_MAX = 999;

export type CountSpec = { ok: true; shape: DiceShape } | { ok: false };

/** 讀數量欄：空白＝1；整數或算式（`2D4`、`1D4+2`） */
export function readCount(text: string): CountSpec {
  const t = String(text ?? '').trim();
  const shape = readDice(t === '' ? '1' : t);
  return shape ? { ok: true, shape } : { ok: false };
}

export interface RolledCount {
  count: number;
  /** 有骰子時是算式（`2D4`），只有常數時 null */
  expr: string | null;
  detail: string;
}

/** 擲數量（看不懂的寫法當成 1）；結果夾在 1～999 */
export function rollCount(text: string, random: RandomSource = cocRandom): RolledCount {
  const spec = readCount(text);
  if (!spec.ok) return { count: 1, expr: null, detail: '' };
  if (isConstant(spec.shape)) {
    const v = spec.shape.min;
    return { count: Math.min(COUNT_MAX, Math.max(1, v)), expr: null, detail: '' };
  }
  const r = rollShape(spec.shape, random);
  return {
    count: Math.min(COUNT_MAX, Math.max(1, r.value)),
    expr: spec.shape.code,
    detail: r.detail,
  };
}

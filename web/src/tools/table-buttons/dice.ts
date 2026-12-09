/**
 * 骰子算式（規格 3.1）：CCFOLIA 的 `/roll-table` 第二行。
 *
 * - `NDM`（N 顆 M 面骰的和）：N 1～100、M 1～1000，可能的骰值（N×M−N+1 個）最多 1000 個。
 * - `D66`（＝`D66N`，十位、個位照擲出的順序）、`D66A`／`D66S`（小的當十位）、`D66D`（大的當十位）。
 *
 * 輸入先做 NFKC（全形數字、全形 Ｄ 變半形）、去掉空白、轉大寫；`D6` 這種省略骰數的寫法當成 `1D6`。
 * 輸出（指令、按鈕上的字）一律用整理後的寫法（`code`）。這些規則照 CCFOLIA 用的 BCDice 的自訂表
 * （UserDefinedDiceTable：第二行轉大寫後必須是 `\d+D\d+` 或上面五種 D66）；CCFOLIA 的官方說明在這個環境連不到（規格 D3）。
 */

export type DiceSort = 'none' | 'asc' | 'desc';

export interface DiceSpec {
  /** 整理後的寫法（1D6、2D6、D66、D66A…） */
  code: string;
  kind: 'sum' | 'd66';
  /** sum：骰數與面數 */
  count: number;
  sides: number;
  /** d66：十位、個位怎麼排 */
  sort: DiceSort;
  /** 可能的骰值（由小到大） */
  outcomes: number[];
  min: number;
  max: number;
}

export const DICE_COUNT_MAX = 100;
export const DICE_SIDES_MAX = 1000;
/** 可能的骰值最多幾個（也是一張表的列數上限） */
export const OUTCOME_MAX = 1000;

/** 骰子算式的建議（選單） */
export const DICE_PRESETS = [
  '1D4',
  '1D6',
  '1D8',
  '1D10',
  '1D12',
  '1D20',
  '1D100',
  '2D6',
  '3D6',
  'D66',
] as const;

const D66_CODES: Record<string, DiceSort> = {
  D66: 'none',
  D66N: 'none',
  D66A: 'asc',
  D66S: 'asc',
  D66D: 'desc',
};

/** 整理輸入：NFKC、去掉所有空白、轉大寫 */
export function normalizeDiceText(text: string): string {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .toUpperCase();
}

function d66Outcomes(sort: DiceSort): number[] {
  const out: number[] = [];
  for (let tens = 1; tens <= 6; tens++) {
    for (let ones = 1; ones <= 6; ones++) {
      if (sort === 'asc' && ones < tens) continue;
      if (sort === 'desc' && ones > tens) continue;
      out.push(tens * 10 + ones);
    }
  }
  return out;
}

/** 看不懂（或超過上限）時 null */
export function parseDice(text: string): DiceSpec | null {
  const t = normalizeDiceText(text);
  if (t in D66_CODES) {
    const sort = D66_CODES[t];
    const outcomes = d66Outcomes(sort);
    return {
      code: t,
      kind: 'd66',
      count: 2,
      sides: 6,
      sort,
      outcomes,
      min: outcomes[0],
      max: outcomes[outcomes.length - 1],
    };
  }
  const m = /^(\d*)D(\d+)$/.exec(t);
  if (!m) return null;
  const count = m[1] === '' ? 1 : Number(m[1]);
  const sides = Number(m[2]);
  if (!Number.isSafeInteger(count) || !Number.isSafeInteger(sides)) return null;
  if (count < 1 || count > DICE_COUNT_MAX || sides < 1 || sides > DICE_SIDES_MAX) return null;
  const size = count * (sides - 1) + 1;
  if (size > OUTCOME_MAX) return null;
  const outcomes = Array.from({ length: size }, (_, i) => count + i);
  return {
    code: `${count}D${sides}`,
    kind: 'sum',
    count,
    sides,
    sort: 'none',
    outcomes,
    min: count,
    max: count * sides,
  };
}

/** 骰值能不能擲出來 */
export function isOutcome(spec: DiceSpec, v: number): boolean {
  if (!Number.isInteger(v) || v < spec.min || v > spec.max) return false;
  if (spec.kind === 'sum') return true;
  const tens = Math.floor(v / 10);
  const ones = v % 10;
  if (tens < 1 || tens > 6 || ones < 1 || ones > 6) return false;
  if (spec.sort === 'asc') return ones >= tens;
  if (spec.sort === 'desc') return ones <= tens;
  return true;
}

/**
 * 每個骰值的機率（和是 1）：NDM 是 N 顆骰的和的分布（逐顆卷積）；D66 每個 1/36，
 * D66A／D66D 的同點（11、22…）1/36、其他 2/36。
 */
export function outcomeProbabilities(spec: DiceSpec): Map<number, number> {
  const out = new Map<number, number>();
  if (spec.kind === 'd66') {
    for (const v of spec.outcomes) {
      const double = Math.floor(v / 10) === v % 10;
      out.set(v, spec.sort === 'none' || double ? 1 / 36 : 2 / 36);
    }
    return out;
  }
  /* dist[i]：目前的骰數擲出 count0 + i 的機率 */
  let dist = [1];
  for (let n = 0; n < spec.count; n++) {
    const next = new Array<number>(dist.length + spec.sides - 1).fill(0);
    for (let i = 0; i < dist.length; i++) {
      const p = dist[i] / spec.sides;
      if (p === 0) continue;
      for (let f = 0; f < spec.sides; f++) next[i + f] += p;
    }
    dist = next;
  }
  dist.forEach((p, i) => {
    out.set(spec.count + i, p);
  });
  return out;
}

/** 1～sides 的整數亂數（crypto，沒有偏差）；random 給了就用它（測試用，回傳 0 ≤ x < 1） */
export function rollDie(sides: number, random?: () => number): number {
  if (random) return Math.min(sides, Math.floor(random() * sides) + 1);
  const limit = Math.floor(0x100000000 / sides) * sides;
  const buf = new Uint32Array(1);
  do globalThis.crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return (buf[0] % sides) + 1;
}

export interface DiceRoll {
  /** 每顆骰子的點數（D66 是擲出的兩顆，照擲出的順序） */
  dice: number[];
  /** 骰值（NDM 的和；D66 排好的兩位數） */
  value: number;
}

export function rollDice(spec: DiceSpec, random?: () => number): DiceRoll {
  if (spec.kind === 'd66') {
    const a = rollDie(6, random);
    const b = rollDie(6, random);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const value =
      spec.sort === 'asc' ? lo * 10 + hi : spec.sort === 'desc' ? hi * 10 + lo : a * 10 + b;
    return { dice: [a, b], value };
  }
  const dice = Array.from({ length: spec.count }, () => rollDie(spec.sides, random));
  return { dice, value: dice.reduce((s, d) => s + d, 0) };
}

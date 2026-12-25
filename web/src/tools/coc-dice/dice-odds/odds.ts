/** 骰子算式的精確機率分布（一個一個結果做卷積，不是模擬） */

/** 結果 → 機率 */
export type Dist = Map<number, number>;
export class OddsError extends Error {}

const add = (d: Dist, k: number, p: number) => {
  if (p > 0) d.set(k, (d.get(k) ?? 0) + p);
};
export const constant = (n: number): Dist => new Map([[n, 1]]);
export function combine(a: Dist, b: Dist, f: (x: number, y: number) => number): Dist {
  if (a.size * b.size > 4_000_000) throw new OddsError('可能的結果太多，算不完。');
  const out: Dist = new Map();
  for (const [x, p] of a) for (const [y, q] of b) add(out, f(x, y), p * q);
  if (out.size > 20_000) throw new OddsError('可能的結果太多，算不完。');
  return out;
}
/** n 顆一樣的骰子加起來（一次加倍，比較快） */
function repeat(one: Dist, n: number): Dist {
  let out = constant(0);
  let base = one;
  for (let k = n; k > 0; k = Math.floor(k / 2)) {
    if (k % 2) out = combine(out, base, (x, y) => x + y);
    if (k > 1) base = combine(base, base, (x, y) => x + y);
  }
  return out;
}
const faces = (s: number): Dist => new Map(Array.from({ length: s }, (_, i) => [i + 1, 1 / s]));
/** 骰到最大就再骰一顆：直到剩下的機率小於 1e-12 */
function exploding(s: number): Dist {
  const out: Dist = new Map();
  let p = 1;
  for (let base = 0, i = 0; p > 1e-12 && i < 60; i++, base += s) {
    for (let f = 1; f < s; f++) add(out, base + f, p / s);
    p /= s;
    /* 最後剩下的一點點併進去，總和才是 1 */
    if (p <= 1e-12 || i === 59) add(out, base + s, p);
  }
  return out;
}
const choose = (n: number, k: number): number => {
  let v = 1;
  for (let i = 0; i < k; i++) v = (v * (n - i)) / (i + 1);
  return v;
};
/** 骰 n 顆、留最高（或最低）的 k 顆：一個面一個面決定有幾顆，記住留了幾顆與總和 */
export function keep(n: number, s: number, k: number, high: boolean): Dist {
  let state = new Map<string, [left: number, kept: number, sum: number, p: number]>([
    ['0', [n, 0, 0, 1]],
  ]);
  for (let i = 0; i < s; i++) {
    const face = high ? s - i : i + 1;
    /* 剩下的骰子都在還沒看過的面裡，是這一面的機率 */
    const q = 1 / (s - i);
    const next: typeof state = new Map();
    for (const [left, kept, sum, p] of state.values())
      for (let c = 0; c <= left; c++) {
        const pr = p * choose(left, c) * q ** c * (1 - q) ** (left - c);
        if (pr <= 0) continue;
        const take = Math.min(c, k - kept);
        const v: [number, number, number, number] = [left - c, kept + take, sum + take * face, pr];
        const key = `${v[0]},${v[1]},${v[2]}`;
        const old = next.get(key);
        if (old) old[3] += pr;
        else next.set(key, v);
      }
    state = next;
    if (state.size > 60_000) throw new OddsError('骰子太多，算不完。');
  }
  const out: Dist = new Map();
  for (const [left, , sum, p] of state.values()) if (!left) add(out, sum, p);
  return out;
}

/* ---------- 讀算式 ---------- */
const MAX_DICE = 100;
const MAX_SIDES = 1000;
export function parseOdds(src: string): Dist {
  const t = src
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[×x]/g, '*')
    .replace(/[−–—]/g, '-')
    .replace(/≧|≥/g, '>=')
    .replace(/≦|≤/g, '<=')
    .replace(/\s+/g, '');
  if (!t) throw new OddsError('還沒有寫算式。');
  let i = 0;
  const eat = (re: RegExp): RegExpExecArray | null => {
    const m = new RegExp(`^(?:${re.source})`).exec(t.slice(i));
    if (m) i += m[0].length;
    return m;
  };
  const fail = (): never => {
    throw new OddsError(i >= t.length ? '算式沒有寫完。' : `看不懂「${t.slice(i, i + 8)}」。`);
  };
  function sum(): Dist {
    let a = product();
    for (;;) {
      const m = eat(/[+-]/);
      if (!m) return a;
      const s = m[0] === '+' ? 1 : -1;
      a = combine(a, product(), (x, y) => x + s * y);
    }
  }
  function product(): Dist {
    let a = atom();
    while (eat(/\*/)) a = combine(a, atom(), (x, y) => x * y);
    return a;
  }
  function atom(): Dist {
    if (eat(/-/)) return combine(constant(0), atom(), (x, y) => x - y);
    if (eat(/\(/)) {
      const v = sum();
      if (!eat(/\)/)) throw new OddsError('少了右邊的括號。');
      return v;
    }
    const d = eat(/(\d*)d(\d+|%)/);
    if (d) return dice(d[1] ? Number(d[1]) : 1, d[2] === '%' ? 100 : Number(d[2]));
    const n = eat(/\d+/);
    if (n) {
      if (Number(n[0]) > 1_000_000) throw new OddsError('數字太大。');
      return constant(Number(n[0]));
    }
    return fail();
  }
  function dice(n: number, s: number): Dist {
    if (n < 1 || n > MAX_DICE) throw new OddsError(`骰子要 1～${MAX_DICE} 顆。`);
    if (s < 1 || s > MAX_SIDES) throw new OddsError(`骰子要 1～${MAX_SIDES} 面。`);
    const boom = !!eat(/!/);
    if (boom && s < 2) throw new OddsError('一面的骰子不能再骰。');
    const k = eat(/k([hl]?)(\d+)/);
    if (k) {
      const c = Number(k[2]);
      if (boom) throw new OddsError('再骰（!）和取高取低（k）不能一起用。');
      if (c < 1 || c > n) throw new OddsError(`要留 1～${n} 顆。`);
      return keep(n, s, c, k[1] !== 'l');
    }
    const one = boom ? exploding(s) : faces(s);
    const c = eat(/(>=|<=|>|<|=)(\d+)/);
    if (c) {
      const v = Number(c[2]);
      const ok = (x: number) =>
        ({ '>=': x >= v, '<=': x <= v, '>': x > v, '<': x < v, '=': x === v })[c[1]!] ?? false;
      let p = 0;
      for (const [x, q] of one) if (ok(x)) p += q;
      return repeat(
        new Map(
          [
            [0, 1 - p],
            [1, p],
          ].filter((v2) => v2[1]! > 0) as [number, number][],
        ),
        n,
      );
    }
    return repeat(one, n);
  }
  const out = sum();
  if (i < t.length) fail();
  return new Map([...out].sort((a, b) => a[0] - b[0]));
}

/* ---------- 讀分布 ---------- */
export interface Stats {
  mean: number;
  sd: number;
  min: number;
  max: number;
  /** 圖上要畫的範圍：兩邊機率加起來不到萬分之二的尾巴不畫（再骰的尾巴很長） */
  shown: [number, number];
  /** 最常見的結果 */
  mode: number;
  /** 25、50、75 百分位 */
  q: [number, number, number];
}
export function stats(d: Dist): Stats {
  let mean = 0;
  let sq = 0;
  let mode = 0;
  let top = -1;
  for (const [x, p] of d) {
    mean += x * p;
    sq += x * x * p;
    if (p > top + 1e-12) {
      top = p;
      mode = x;
    }
  }
  const all = [...d.keys()];
  const at = (k: number) => {
    let c = 0;
    for (const [x, p] of d) {
      c += p;
      if (c >= k - 1e-12) return x;
    }
    return all[all.length - 1]!;
  };
  return {
    mean,
    sd: Math.sqrt(Math.max(0, sq - mean * mean)),
    min: Math.min(...all),
    max: Math.max(...all),
    mode,
    shown: d.size > 40 ? [at(1e-4), at(1 - 1e-4)] : [Math.min(...all), Math.max(...all)],
    q: [at(0.25), at(0.5), at(0.75)],
  };
}
export const atLeast = (d: Dist, n: number): number => {
  let p = 0;
  for (const [x, q] of d) if (x >= n) p += q;
  return Math.min(1, p);
};
export const atMost = (d: Dist, n: number): number => {
  let p = 0;
  for (const [x, q] of d) if (x <= n) p += q;
  return Math.min(1, p);
};
export const percent = (p: number): string => {
  const v = p * 100;
  if (v > 0 && v < 0.01) return '<0.01%';
  if (v > 99.99 && v < 100 - 1e-9) return '>99.99%';
  return `${v.toFixed(v < 10 ? 2 : 1)}%`;
};

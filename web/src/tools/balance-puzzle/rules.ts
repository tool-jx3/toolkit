/**
 * 天平謎題的求解（純計算）：一堆裡有一枚假的，每次秤完把還有嫌疑的分成四種——不知道輕重、可能較重、可能較輕、確定是真的，
 * 只看各有幾枚，找出保證找得到的最少次數與秤法。
 */

/** heavy：假的比較重、light：比較輕、unknown：不知道輕還是重 */
export const FAKES = ['heavy', 'light', 'unknown'] as const;
export type Fake = (typeof FAKES)[number];
export const MIN_COINS = 3;
export const MAX_COINS = 13;

/** [不知道輕重, 可能較重, 可能較輕, 真的] 各幾枚 */
type State = readonly [number, number, number, number];
/** 左右各放幾枚：[u, h, l, g] */
type Weigh = readonly [State, State];
const pow3 = (k: number) => 3 ** k;
const outcomes = ([u, h, l, g]: State, [a, b]: Weigh): [State, State, State] => {
  const n = u + h + l + g;
  /* 左邊重：左邊的可能較重、右邊的可能較輕，其他都是真的 */
  const left: State = [0, a[0] + a[1], b[0] + b[2], n - (a[0] + a[1] + b[0] + b[2])];
  const right: State = [0, b[0] + b[1], a[0] + a[2], n - (b[0] + b[1] + a[0] + a[2])];
  const used = [0, 1, 2].map((i) => a[i]! + b[i]!);
  const even: State = [
    u - used[0]!,
    h - used[1]!,
    l - used[2]!,
    g + used[0]! + used[1]! + used[2]!,
  ];
  return [left, right, even];
};
const done = ([u, h, l]: State) => u + h + l <= 1;
const memo = new Map<string, Weigh | null>();
/** k 次以內保證找得到的話，第一次怎麼秤 */
function plan(s: State, k: number): Weigh | null {
  if (k < 1) return null;
  /* 不知道輕重的一枚算兩種可能（最後剩一枚沒秤過的，不用知道輕重） */
  if (2 * s[0] + s[1] + s[2] > pow3(k) + (s[0] ? 1 : 0)) return null;
  const key = `${s.join(',')}|${k}`;
  const old = memo.get(key);
  if (old !== undefined) return old;
  const ok = (t: State) => done(t) || plan(t, k - 1) !== null;
  let found: Weigh | null = null;
  const [u, h, l, g] = s;
  search: for (let au = Math.ceil(u / 2); au >= 0; au--)
    for (let bu = Math.min(au, u - au); bu >= 0; bu--)
      for (let ah = 0; ah <= h; ah++)
        for (let bh = 0; bh <= h - ah; bh++)
          for (let al = 0; al <= l; al++)
            for (let bl = 0; bl <= l - al; bl++) {
              const [a, b] = [au + ah + al, bu + bh + bl];
              if (!a && !b) continue;
              const gap = a - b;
              if (Math.abs(gap) > g) continue;
              const w: Weigh = [
                [au, ah, al, gap < 0 ? -gap : 0],
                [bu, bh, bl, gap > 0 ? gap : 0],
              ];
              if (outcomes(s, w).every(ok)) {
                found = w;
                break search;
              }
            }
  memo.set(key, found);
  return found;
}
export const startOf = (n: number, fake: Fake): State =>
  fake === 'heavy' ? [0, n, 0, 0] : fake === 'light' ? [0, 0, n, 0] : [n, 0, 0, 0];
/** 保證找得到的最少次數 */
export function leastWeighs(n: number, fake: Fake): number {
  const s = startOf(n, fake);
  for (let k = 1; k <= 5; k++) if (plan(s, k)) return k;
  return 5;
}
/** 秤法樹：編號 1～n */
export interface Tree {
  left: number[];
  right: number[];
  /** 左邊重、右邊重、一樣重；不可能發生的是 null */
  next: [Branch, Branch, Branch];
}
export type Branch = Tree | { coin: number; is: 'heavy' | 'light' | null } | null;
export function weighTree(n: number, fake: Fake): Tree {
  const build = (sets: [number[], number[], number[], number[]], k: number): Branch => {
    const s = sets.map((x) => x.length) as unknown as State;
    if (s[0] + s[1] + s[2] === 0) return null;
    if (done(s))
      return s[0]
        ? { coin: sets[0][0]!, is: null }
        : s[1]
          ? { coin: sets[1][0]!, is: 'heavy' }
          : { coin: sets[2][0]!, is: 'light' };
    /* 能少秤一次就少秤一次 */
    let w: Weigh | null = null;
    for (let i = 1; i <= k && !w; i++) w = plan(s, i);
    const [a, b] = w!;
    const take = (from: number[], i: number, second: boolean) =>
      second ? from.slice(a[i]!, a[i]! + b[i]!) : from.slice(0, a[i]!);
    const L = sets.map((x, i) => take(x, i, false));
    const R = sets.map((x, i) => take(x, i, true));
    const rest = (i: number) => sets[i]!.slice(a[i]! + b[i]!);
    const good = (keep: number[]) =>
      sets
        .flat()
        .filter((c) => !keep.includes(c))
        .sort((x, y) => x - y);
    const side = (heavy: number[][], light: number[][]): Branch => {
      const h = [...heavy[0]!, ...heavy[1]!];
      const l = [...light[0]!, ...light[2]!];
      return build([[], h, l, good([...h, ...l])], k - 1);
    };
    const keep: [number[], number[], number[]] = [rest(0), rest(1), rest(2)];
    const num = (x: number[][]) => x.flat().sort((p, q) => p - q);
    return {
      left: num(L),
      right: num(R),
      next: [side(L, R), side(R, L), build([...keep, good(keep.flat())], k - 1)],
    };
  };
  const all = Array.from({ length: n }, (_, i) => i + 1);
  const sets: [number[], number[], number[], number[]] = [[], [], [], []];
  sets[fake === 'heavy' ? 1 : fake === 'light' ? 2 : 0] = all;
  return build(sets, leastWeighs(n, fake)) as Tree;
}
/** 秤法寫成一行一行（depth：縮排幾層） */
export function treeLines(t: Tree, unit: string): { depth: number; text: string }[] {
  const out: { depth: number; text: string }[] = [];
  const names = ['左邊重', '右邊重', '一樣重'];
  const say = (b: Branch): string =>
    !b
      ? ''
      : 'coin' in b
        ? `假的是 ${b.coin} 號${b.is ? `（比較${b.is === 'heavy' ? '重' : '輕'}）` : ''}`
        : `秤 ${b.left.join('、')} 和 ${b.right.join('、')}`;
  const walk = (b: Tree, depth: number) => {
    for (const [i, n] of b.next.entries()) {
      if (!n) continue;
      out.push({ depth, text: `${names[i]}：${say(n)}` });
      if (!('coin' in n)) walk(n, depth + 1);
    }
  };
  out.push({ depth: 0, text: `先${say(t)}${unit}` });
  walk(t, 1);
  return out;
}

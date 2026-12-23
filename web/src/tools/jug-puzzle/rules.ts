/** 倒水謎題：找得到的量、最少幾步、出題（純計算） */
import { createRandom } from '@/core/vector/kit';

/** closed：只能互相倒；tap：可以從水源裝滿、也可以倒掉 */
export const KINDS = ['closed', 'tap'] as const;
export type Kind = (typeof KINDS)[number];
export const LEVELS = { easy: [3, 5], normal: [6, 9], hard: [10, 20] } as const;
export type LevelId = keyof typeof LEVELS;
export const LEVEL_IDS = ['easy', 'normal', 'hard'] as const;
export const MAX_SIZE = 24;

/** 從 a 倒到 b；a 是 -1 表示從水源裝滿 b、b 是 -1 表示倒掉 a */
export interface Pour {
  a: number;
  b: number;
}
/** 倒一次。自給自足：會用 `toString()` 放進玩家的 HTML */
export function pour(sizes: readonly number[], now: readonly number[], p: Pour): number[] {
  const next = [...now];
  if (p.a < 0) next[p.b] = sizes[p.b]!;
  else if (p.b < 0) next[p.a] = 0;
  else {
    const n = Math.min(next[p.a]!, sizes[p.b]! - next[p.b]!);
    next[p.a]! -= n;
    next[p.b]! += n;
  }
  return next;
}
export interface Step extends Pour {
  /** 倒完之後 */
  now: number[];
}
export interface Jugs {
  kind: Kind;
  sizes: number[];
  start: number[];
  target: number;
}
/** 最少步數的倒法；倒不出來是 null */
export function solve(j: Jugs): Step[] | null {
  const key = (s: readonly number[]) => s.join(',');
  const from = new Map<string, { prev: string; step: Step } | null>([[key(j.start), null]]);
  const queue = [j.start];
  const n = j.sizes.length;
  for (const s of queue) {
    if (s.includes(j.target)) {
      const out: Step[] = [];
      let at = from.get(key(s));
      while (at) {
        out.unshift(at.step);
        at = from.get(at.prev);
      }
      return out;
    }
    for (let a = j.kind === 'tap' ? -1 : 0; a < n; a++)
      for (let b = j.kind === 'tap' ? -1 : 0; b < n; b++) {
        if (a === b) continue;
        const now = pour(j.sizes, s, { a, b });
        const k = key(now);
        if (from.has(k)) continue;
        from.set(k, { prev: key(s), step: { a, b, now } });
        queue.push(now);
      }
  }
  return null;
}
export const startOf = (kind: Kind, sizes: readonly number[]): number[] =>
  sizes.map((s, i) => (kind === 'closed' && i === 0 ? s : 0));
/** 出一題：步數落在難度的範圍裡，容器由大到小 */
export function makeJugs(o: { kind: Kind; count: number; level: LevelId; seed: number }): Jugs & {
  steps: Step[];
} {
  const r = createRandom(`jugs-${o.kind}-${o.count}-${o.level}-${o.seed}`);
  const [low, high] = LEVELS[o.level];
  let best: { j: Jugs & { steps: Step[] }; off: number } | null = null;
  for (let round = 0; round < 600; round++) {
    const top = o.level === 'easy' ? 10 : o.level === 'normal' ? 14 : MAX_SIZE;
    const set = new Set<number>();
    while (set.size < o.count) set.add(r.int(2, top));
    const sizes = [...set].sort((a, b) => b - a);
    /* 只能互相倒的時候，最大的裝得下、其他加起來不要比它小太多 */
    if (o.kind === 'closed' && sizes.slice(1).reduce((a, b) => a + b, 0) < sizes[0]! - 1) continue;
    const start = startOf(o.kind, sizes);
    const list = Array.from({ length: sizes[0]! - 1 }, (_, i) => i + 1).filter(
      (t) => !sizes.includes(t),
    );
    if (!list.length) continue;
    const target = r.pick(list);
    const j: Jugs = { kind: o.kind, sizes, start, target };
    const steps = solve(j);
    if (!steps) continue;
    const off = steps.length < low ? low - steps.length : Math.max(0, steps.length - high);
    if (!best || off < best.off) best = { j: { ...j, steps }, off };
    if (!off) break;
  }
  if (best) return best.j;
  const j: Jugs = { kind: o.kind, sizes: [8, 5, 3], start: startOf(o.kind, [8, 5, 3]), target: 4 };
  return { ...j, steps: solve(j)! };
}
/** 自己寫的容器大小：「8, 5, 3」 */
export const parseSizes = (t: string): number[] =>
  t
    .normalize('NFKC')
    .split(/[^\d]+/)
    .map(Number)
    .filter((v) => v >= 1 && v <= MAX_SIZE)
    .slice(0, 4);

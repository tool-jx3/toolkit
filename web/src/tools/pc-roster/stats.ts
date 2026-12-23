/** 能力值的欄位、換算、統計（純計算） */
export const STATS = ['STR', 'CON', 'POW', 'DEX', 'APP', 'SIZ', 'INT', 'EDU', 'LUK'] as const;
export const POOLS = ['HP', 'MP', 'SAN'] as const;
export const KEYS = [...STATS, ...POOLS] as const;
export type Key = (typeof KEYS)[number];
/** 排序、排行也可以用的欄位 */
export const SORT_KEYS = [...KEYS, 'height', 'age', 'total'] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type Edition = '6' | '7';
export type Values = Partial<Record<Key, number>>;
export interface Person {
  id: string;
  name: string;
  job: string;
  age: number | null;
  /** 公分 */
  height: number | null;
  edition: Edition;
  color: string;
  values: Values;
}
const isStat = (k: Key): boolean => (STATS as readonly string[]).includes(k);
/** 統一成同一版的數字（六版 × 5 ＝七版；HP、MP、SAN 不用換） */
export function statOf(p: Person, k: SortKey, as: Edition | 'raw'): number | null {
  if (k === 'height') return p.height;
  if (k === 'age') return p.age;
  if (k === 'total') {
    const all = STATS.filter((s) => s !== 'LUK').map((s) => statOf(p, s, as));
    return all.every((v) => v !== null) ? all.reduce<number>((a, v) => a + v!, 0) : null;
  }
  const v = p.values[k];
  if (v === undefined) return null;
  if (as === 'raw' || as === p.edition || !isStat(k)) return v;
  return as === '7' ? v * 5 : Math.round(v / 5);
}
export function sorted<T extends Person>(
  list: readonly T[],
  key: SortKey | 'none',
  down: boolean,
  as: Edition | 'raw',
): T[] {
  if (key === 'none') return [...list];
  return list
    .map((p, i) => ({ p, i, v: statOf(p, key, as) }))
    .sort((a, b) => {
      /* 沒填的放最後 */
      if (a.v === null || b.v === null) return a.v === b.v ? a.i - b.i : a.v === null ? 1 : -1;
      return (down ? b.v - a.v : a.v - b.v) || a.i - b.i;
    })
    .map((x) => x.p);
}
export interface Summary {
  mean: number;
  max: number;
  min: number;
  /** 最高、最低是誰（可能好幾個） */
  top: Person[];
  low: Person[];
  count: number;
}
export function summary(list: readonly Person[], k: SortKey, as: Edition | 'raw'): Summary | null {
  const all = list
    .map((p) => ({ p, v: statOf(p, k, as) }))
    .filter((x): x is { p: Person; v: number } => x.v !== null);
  if (!all.length) return null;
  const [max, min] = [Math.max(...all.map((x) => x.v)), Math.min(...all.map((x) => x.v))];
  return {
    mean: all.reduce((s, x) => s + x.v, 0) / all.length,
    max,
    min,
    top: all.filter((x) => x.v === max).map((x) => x.p),
    low: all.filter((x) => x.v === min).map((x) => x.p),
    count: all.length,
  };
}

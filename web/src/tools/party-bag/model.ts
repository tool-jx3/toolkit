import { asArray, asBool, asInt, asNumber, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'party-bag';
export const MAX_PEOPLE = 10;
export const MAX_ITEMS = 200;
export const MAX_COINS = 6;
export interface Person {
  id: string;
  name: string;
  /** 背得動多重（0＝不限） */
  capacity: number;
}
export interface Coin {
  id: string;
  name: string;
  /** 值幾個最小單位 */
  value: number;
  /** 公費裡有幾個 */
  count: number;
}
export interface BagItem {
  id: string;
  name: string;
  qty: number;
  /** 一個多重 */
  weight: number;
  /** 一個值多少（最小單位） */
  value: number;
  /** null＝放在隊伍的公用袋 */
  holder: string | null;
  note: string;
}
export interface BagDoc {
  title: string;
  unit: string;
  people: Person[];
  coins: Coin[];
  items: BagItem[];
  /** 平分時可以換零錢 */
  change: boolean;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newPerson = (): Person => ({ id: uid(), name: '', capacity: 30 });
export const newCoin = (): Coin => ({ id: uid(), name: '', value: 1, count: 0 });
export const newItem = (holder: string | null = null): BagItem => ({
  id: uid(),
  name: '',
  qty: 1,
  weight: 1,
  value: 0,
  holder,
  note: '',
});
const it = (
  id: string,
  name: string,
  qty: number,
  weight: number,
  value: number,
  holder: string | null,
  note = '',
): BagItem => ({
  id,
  name,
  qty,
  weight,
  value,
  holder,
  note,
});
export const initialDoc = (): BagDoc => ({
  title: '灰鴉小隊的行囊',
  unit: '公斤',
  people: [
    { id: 'p1', name: '艾拉', capacity: 25 },
    { id: 'p2', name: '老葛', capacity: 40 },
    { id: 'p3', name: '小七', capacity: 20 },
  ],
  coins: [
    { id: 'c1', name: '金幣', value: 100, count: 47 },
    { id: 'c2', name: '銀幣', value: 10, count: 83 },
    { id: 'c3', name: '銅幣', value: 1, count: 25 },
  ],
  items: [
    it('i1', '長劍', 1, 1.5, 1500, 'p2'),
    it('i2', '鎖子甲', 1, 25, 7500, 'p2'),
    it('i3', '治療藥水', 3, 0.5, 5000, 'p1'),
    it('i4', '咒文書', 1, 1.5, 5000, 'p1', '第 9 頁被撕掉了'),
    it('i5', '開鎖工具', 1, 0.5, 2500, 'p3'),
    it('i6', '麻繩（15 公尺）', 2, 5, 100, 'p3'),
    it('i7', '乾糧', 12, 1, 50, null),
    it('i8', '火把', 8, 0.5, 1, null),
    it('i9', '黑曜石雕像', 1, 9, 25000, 'p3', '眼睛會動'),
  ],
  change: true,
});
export function normalize(raw: unknown): BagDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const list = <T extends { id: string }>(
    v: unknown,
    back: T[],
    max: number,
    read: (r: Record<string, unknown>) => T,
  ): T[] => {
    if (!Array.isArray(v)) return back;
    const seen = new Set<string>();
    return asArray(v)
      .slice(0, max)
      .map((x) => {
        const r = read(asRecord(x));
        if (!r.id || seen.has(r.id)) r.id = uid();
        seen.add(r.id);
        return r;
      });
  };
  const people = list(d.people, f.people, MAX_PEOPLE, (r) => ({
    id: asText(r.id, '', 40),
    name: asText(r.name, '', 16),
    capacity: asNumber(r.capacity, 30, 0, 99999),
  }));
  return {
    title: asText(d.title, f.title, 40),
    unit: asText(d.unit, f.unit, 6),
    people,
    coins: list(d.coins, f.coins, MAX_COINS, (r) => ({
      id: asText(r.id, '', 40),
      name: asText(r.name, '', 8),
      value: asInt(r.value, 1, 1, 1_000_000),
      count: asInt(r.count, 0, 0, 10_000_000),
    })),
    items: list(d.items, f.items, MAX_ITEMS, (r) => ({
      id: asText(r.id, '', 40),
      name: asText(r.name, '', 30),
      qty: asInt(r.qty, 1, 0, 99999),
      weight: asNumber(r.weight, 0, 0, 99999),
      value: asNumber(r.value, 0, 0, 1e9),
      holder: people.some((p) => p.id === r.holder) ? (r.holder as string) : null,
      note: asText(r.note, '', 60),
    })),
    change: asBool(d.change, true),
  };
}
export const tool = createDocTool<BagDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

const tidy = (n: number) => Math.round(n * 100) / 100;
export const heldBy = (d: Pick<BagDoc, 'items'>, who: string | null): BagItem[] =>
  d.items.filter((i) => i.holder === who);
export const weightOf = (list: readonly BagItem[]): number =>
  tidy(list.reduce((a, i) => a + i.qty * i.weight, 0));
export const worthOf = (list: readonly BagItem[]): number =>
  tidy(list.reduce((a, i) => a + i.qty * i.value, 0));
export const purseOf = (coins: readonly Coin[]): number =>
  coins.reduce((a, c) => a + c.count * c.value, 0);
export const bySize = (coins: readonly Coin[]): Coin[] =>
  [...coins].sort((a, b) => b.value - a.value);

/** 一筆錢寫成「3 金幣 2 銀幣」（從大到小；換不開的零頭寫成小數） */
export function money(total: number, coins: readonly Coin[]): string {
  let left = total;
  const parts: string[] = [];
  const list = bySize(coins);
  for (const c of list) {
    const n = Math.floor(left / c.value + 1e-9);
    if (n > 0) parts.push(`${n} ${c.name.trim() || '枚'}`);
    left = tidy(left - n * c.value);
  }
  if (left > 0) parts.push(`${left}`);
  return parts.join(' ') || `0 ${list.at(-1)?.name.trim() ?? ''}`.trim();
}
export interface Share {
  /** 每種錢幣幾個（照從大到小） */
  counts: number[];
  total: number;
}
export interface Split {
  coins: Coin[];
  shares: Share[];
  /** 分不完、留在公費的 */
  rest: Share;
}
const totalOf = (counts: readonly number[], coins: readonly Coin[]) =>
  counts.reduce((a, n, i) => a + n * coins[i]!.value, 0);
/**
 * 平分公費給 n 個人。
 * change：可以找錢，每個人拿一樣多，不夠分的零頭留在公費。
 * 不找錢：一枚一枚從大的開始，給目前最少的人；最後大家可能差一點，全部分完。
 */
export function split(source: readonly Coin[], n: number, change: boolean): Split {
  const coins = bySize(source);
  if (n < 1)
    return {
      coins,
      shares: [],
      rest: { counts: coins.map((c) => c.count), total: purseOf(coins) },
    };
  const greedy = (amount: number): Share => {
    let left = amount;
    const counts = coins.map((c) => {
      const k = Math.floor(left / c.value);
      left -= k * c.value;
      return k;
    });
    return { counts, total: totalOf(counts, coins) };
  };
  const total = purseOf(coins);
  if (change) {
    const each = greedy(Math.floor(total / n));
    /* 最小的錢幣不是 1 時，除得盡也可能換不開：換不開的留在公費 */
    return {
      coins,
      shares: Array.from({ length: n }, () => ({ counts: [...each.counts], total: each.total })),
      rest: greedy(total - each.total * n),
    };
  }
  const counts = Array.from({ length: n }, () => coins.map(() => 0));
  const sums = new Array<number>(n).fill(0);
  coins.forEach((c, k) => {
    /* 一大把同樣的先平均發，剩下的再一枚一枚給最少的人 */
    let left = c.count;
    const gap = Math.max(...sums);
    for (let i = 0; i < n; i++) {
      const fill = Math.min(left, Math.floor((gap - sums[i]!) / c.value));
      counts[i]![k]! += fill;
      sums[i]! += fill * c.value;
      left -= fill;
    }
    const each = Math.floor(left / n);
    for (let i = 0; i < n; i++) {
      counts[i]![k]! += each;
      sums[i]! += each * c.value;
    }
    for (left -= each * n; left > 0; left--) {
      const i = sums.indexOf(Math.min(...sums));
      counts[i]![k]! += 1;
      sums[i]! += c.value;
    }
  });
  return {
    coins,
    shares: counts.map((x, i) => ({ counts: x, total: sums[i]! })),
    rest: { counts: coins.map(() => 0), total: 0 },
  };
}
export const countsText = (s: Share, coins: readonly Coin[]): string =>
  s.counts
    .map((n, i) => (n ? `${n} ${coins[i]!.name.trim() || '枚'}` : ''))
    .filter(Boolean)
    .join(' ') || '沒有';
export const personName = (d: Pick<BagDoc, 'people'>, i: number): string =>
  d.people[i]?.name.trim() || `第 ${i + 1} 位`;

/** 整份清單的文字 */
export function bagText(d: BagDoc): string {
  const unit = d.unit.trim();
  const row = (i: BagItem) =>
    `・${i.name.trim() || '（沒有名字）'}${i.qty === 1 ? '' : ` ×${i.qty}`}${i.weight ? `（${tidy(i.qty * i.weight)} ${unit}）` : ''}${i.note.trim() ? `　${i.note.trim()}` : ''}`;
  const block = (name: string, list: BagItem[], cap: number) =>
    [
      `【${name}】${weightOf(list)}${cap ? ` / ${cap}` : ''} ${unit}`,
      ...(list.length ? list.map(row) : ['・沒有東西']),
    ].join('\n');
  return [
    d.title.trim(),
    `公費：${bySize(d.coins)
      .map((c) => `${c.count} ${c.name.trim()}`)
      .join('、')}`,
    ...d.people.map((p, i) => block(personName(d, i), heldBy(d, p.id), p.capacity)),
    block('公用袋', heldBy(d, null), 0),
  ]
    .filter(Boolean)
    .join('\n\n');
}

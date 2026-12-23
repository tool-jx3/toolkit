/**
 * 抽取的規則與機率（純計算；2026-12-23）。「幾抽之內抽到」用狀態推進算出精確值的做法參考
 * Jongmin-Lee-DEV/limbus-pity-calculator（MIT）；本站的狀態是「離保底還有幾抽」，可以有兩道保底。
 */

/** 保底：連續 every−1 抽都沒有 tier 以上，下一抽至少是 tier；every 是 0＝沒有 */
export interface Guard {
  every: number;
  tier: number;
}
export interface PullSpec {
  /** 每一級的機率（比例就好，不必加到 100） */
  rates: number[];
  items: { tier: number; weight: number }[];
  guards: Guard[];
}
/**
 * 抽一次，回傳抽到第幾個（沒有東西可以抽時 −1），並更新每一道保底已經空了幾抽。
 * 會用 `toString()` 放進玩家的 HTML，不可以用到函式外面的東西。
 */
export function pullOne(spec: PullSpec, misses: number[], random: () => number): number {
  const sums = spec.rates.map((_, t) =>
    spec.items.reduce((s, i) => s + (i.tier === t ? i.weight : 0), 0),
  );
  const rate = (from: number) =>
    spec.rates.map((r, t) => (t >= from && (sums[t] ?? 0) > 0 ? Math.max(0, r) : 0));
  const total = (l: number[]) => l.reduce((a, b) => a + b, 0);
  let floor = 0;
  spec.guards.forEach((g, i) => {
    if (g.every > 0 && (misses[i] ?? 0) >= g.every - 1 && total(rate(g.tier)) > 0)
      floor = Math.max(floor, g.tier);
  });
  const open = rate(floor);
  let at = random() * total(open);
  let tier = -1;
  open.forEach((r, t) => {
    if (r > 0 && at >= 0) tier = t;
    at -= r;
  });
  if (tier < 0) return -1;
  spec.guards.forEach((g, i) => {
    misses[i] = tier >= g.tier ? 0 : (misses[i] ?? 0) + 1;
  });
  let left = random() * (sums[tier] ?? 0);
  let got = -1;
  spec.items.forEach((item, i) => {
    if (item.tier !== tier || item.weight <= 0) return;
    if (left >= 0) got = i;
    left -= item.weight;
  });
  return got;
}

const itemSums = (s: PullSpec) =>
  s.rates.map((_, t) => s.items.reduce((a, i) => a + (i.tier === t ? i.weight : 0), 0));
/** 沒有保底時，每一級真正的機率（空的級分給其他級） */
export function tierOdds(s: PullSpec, floor = 0): number[] {
  const sums = itemSums(s);
  const open = s.rates.map((r, t) => (t >= floor && sums[t]! > 0 ? Math.max(0, r) : 0));
  const total = open.reduce((a, b) => a + b, 0);
  return open.map((r) => (total ? r / total : 0));
}
/** 每一個東西單抽的機率 */
export function itemOdds(s: PullSpec): number[] {
  const sums = itemSums(s);
  const odds = tierOdds(s);
  return s.items.map((i) => (sums[i.tier]! > 0 ? (odds[i.tier]! * i.weight) / sums[i.tier]! : 0));
}
export interface NeedOdds {
  /** curve[n]：n 抽之內抽到的機率 */
  curve: number[];
  mean: number;
  /** 一半、九成機會要幾抽；算不到那麼遠是 null */
  half: number | null;
  most: number | null;
}
const MAX_PULLS = 1500;
/** 第一次抽到 target 要幾抽（保底也算進去）；抽不到是 null */
export function needOdds(s: PullSpec, target: number): NeedOdds | null {
  const item = s.items[target];
  if (!item || !(itemOdds(s)[target]! > 0)) return null;
  const share = item.weight / itemSums(s)[item.tier]!;
  const [g1, g2] = [s.guards[0], s.guards[1]].map((g) =>
    g && g.every > 0 && tierOdds(s, g.tier).some((p) => p > 0) ? g : { every: 1, tier: 0 },
  ) as [Guard, Guard];
  const [n1, n2] = [g1.every, g2.every];
  const byFloor = s.rates.map((_, f) => tierOdds(s, f));
  let state = new Float64Array(n1 * n2);
  state[0] = 1;
  const curve = [0];
  let left = 1;
  let mean = 0;
  let ratio = 1;
  while (left > 1e-6 && curve.length <= MAX_PULLS) {
    const next = new Float64Array(n1 * n2);
    mean += left;
    for (let a = 0; a < n1; a++)
      for (let b = 0; b < n2; b++) {
        const p = state[a * n2 + b]!;
        if (!p) continue;
        const floor = Math.max(a >= n1 - 1 ? g1.tier : 0, b >= n2 - 1 ? g2.tier : 0);
        byFloor[floor]!.forEach((q, t) => {
          if (!q) return;
          const x = t >= g1.tier ? 0 : a + 1;
          const y = t >= g2.tier ? 0 : b + 1;
          next[x * n2 + y]! += p * q * (t === item.tier ? 1 - share : 1);
        });
      }
    const now = next.reduce((x, y) => x + y, 0);
    ratio = now / left;
    left = now;
    state = next;
    curve.push(1 - left);
  }
  /* 後面太長的尾巴當成等比 */
  if (left > 1e-6 && ratio < 1) mean += left / (1 - ratio);
  const reach = (p: number) => {
    const n = curve.findIndex((v) => v >= p - 1e-12);
    return n < 0 ? null : n;
  };
  return { curve, mean, half: reach(0.5), most: reach(0.9) };
}
/** 0.123% 這種小機率多留一位 */
export function percent(p: number): string {
  const v = p * 100;
  if (v > 0 && v < 0.005) return '<0.01%';
  return `${v < 10 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10}%`;
}

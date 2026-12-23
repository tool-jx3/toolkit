/**
 * 有權重的清單（2026-12-23，命運輪盤、單人神諭共用）：一行一個，後面可以寫「*3」（或「×3」）表示比別人容易抽中幾倍。
 * 沒寫是 1；寫 0 就抽不到。純計算。
 */
export interface Weighted {
  text: string;
  weight: number;
}

export function parseWeighted(source: string, max = 200): Weighted[] {
  return source
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, max)
    .map((l) => {
      const m = /^(.*\S)\s*[*＊×]\s*([\d０-９]+(?:[.．][\d０-９]+)?)$/.exec(l);
      return m
        ? { text: m[1]!, weight: Math.min(1000, Number(m[2]!.normalize('NFKC'))) }
        : { text: l, weight: 1 };
    });
}

export const totalWeight = (list: readonly Weighted[]): number =>
  list.reduce((a, w) => a + Math.max(0, w.weight), 0);

/** 抽一個的位置（at 是 0～1 的亂數）；全部都是 0 時回傳 -1 */
export function pickWeighted(list: readonly Weighted[], at: number): number {
  const total = totalWeight(list);
  if (total <= 0) return -1;
  let left = at * total;
  for (let i = 0; i < list.length; i++) {
    const w = Math.max(0, list[i]!.weight);
    if (w && left < w) return i;
    left -= w;
  }
  return list.findLastIndex((w) => w.weight > 0);
}

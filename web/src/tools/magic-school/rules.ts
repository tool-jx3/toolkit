/** 計分（自給自足：匯出 HTML 時用 toString() 放進去） */
export interface Choice {
  /** 主要加分的學院（加 2）與順便加分的學院（加 1，-1 是沒有） */
  main: number;
  side: number;
  /** 三項資質各加多少 */
  gain: readonly number[];
}
export interface Result {
  house: number;
  scores: number[];
  /** 0～100 */
  talents: number[];
}
/** picks[i]：第 i 題選了第幾個（-1 是沒選） */
export function judge(
  quiz: readonly (readonly Choice[])[],
  picks: readonly number[],
  houses: number,
): Result {
  const scores: number[] = Array.from({ length: houses }, () => 0);
  const first: number[] = Array.from({ length: houses }, () => 999);
  const got = [0, 0, 0];
  const most = [0, 0, 0];
  quiz.forEach((options, i) => {
    for (let t = 0; t < 3; t++) most[t]! += Math.max(0, ...options.map((o) => o.gain[t] ?? 0));
    const o = options[picks[i] ?? -1];
    if (!o) return;
    if (o.main >= 0 && o.main < houses) {
      scores[o.main]! += 2;
      first[o.main] = Math.min(first[o.main]!, i);
    }
    if (o.side >= 0 && o.side < houses) scores[o.side]! += 1;
    for (let t = 0; t < 3; t++) got[t]! += o.gain[t] ?? 0;
  });
  /* 同分時，先被選到的學院優先 */
  let house = 0;
  for (let h = 1; h < houses; h++)
    if (scores[h]! > scores[house]! || (scores[h] === scores[house] && first[h]! < first[house]!))
      house = h;
  return {
    house,
    scores,
    talents: got.map((v, t) => (most[t] ? Math.round((v / most[t]!) * 100) : 0)),
  };
}
/** 隨便作答時，每個學院被分到的機會（抽樣） */
export function shares(
  quiz: readonly (readonly Choice[])[],
  houses: number,
  next: () => number,
  times = 4000,
): number[] {
  const n = Array.from({ length: houses }, () => 0);
  for (let i = 0; i < times; i++)
    n[
      judge(
        quiz,
        quiz.map((q) => Math.min(q.length - 1, Math.floor(next() * q.length))),
        houses,
      ).house
    ]!++;
  return n.map((v) => v / times);
}

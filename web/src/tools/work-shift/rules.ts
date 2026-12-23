/** 收容作業：一格一格判定（純計算；2026-12-23，本站原創） */
export interface WorkSpec {
  /** 一次作業幾格 */
  boxes: number;
  /** 每一格成功的機率（0～100） */
  rate: number;
  /** 失敗一格受多少傷 */
  hurtMin: number;
  hurtMax: number;
  /** 受傷到這麼多就倒下、剩下的格子都失敗（0＝不會倒） */
  limit: number;
}
export interface Shift {
  boxes: boolean[];
  /** 每一格受的傷（成功是 0） */
  hurts: number[];
  got: number;
  hurt: number;
  /** 在第幾格倒下（0 起算）；沒倒是 −1 */
  down: number;
}
/** 跑一次。會用 `toString()` 放進玩家的 HTML，不可以用到函式外面的東西 */
export function runShift(s: WorkSpec, random: () => number): Shift {
  const out: Shift = { boxes: [], hurts: [], got: 0, hurt: 0, down: -1 };
  for (let i = 0; i < s.boxes; i++) {
    if (out.down >= 0) {
      out.boxes.push(false);
      out.hurts.push(0);
      continue;
    }
    const ok = random() * 100 < s.rate;
    const span = Math.max(0, s.hurtMax - s.hurtMin);
    const hurt = ok ? 0 : s.hurtMin + Math.floor(random() * (span + 1));
    out.boxes.push(ok);
    out.hurts.push(hurt);
    if (ok) out.got++;
    out.hurt += hurt;
    if (s.limit > 0 && out.hurt >= s.limit) out.down = i;
  }
  return out;
}
/** 結果：2 良好、1 普通、0 惡劣 */
export const gradeOf = (got: number, good: number, fair: number): 0 | 1 | 2 =>
  got >= good ? 2 : got >= fair ? 1 : 0;
export interface ShiftOdds {
  /** [惡劣, 普通, 良好] */
  grade: [number, number, number];
  /** 平均成功幾格、受多少傷 */
  got: number;
  hurt: number;
  /** 倒下的機率 */
  down: number;
}
/** 精確的機率：狀態是「成功幾格、受了多少傷」 */
export function shiftOdds(s: WorkSpec, good: number, fair: number): ShiftOdds {
  const p = Math.min(1, Math.max(0, s.rate / 100));
  const faces = Math.max(0, s.hurtMax - s.hurtMin) + 1;
  const out: ShiftOdds = { grade: [0, 0, 0], got: 0, hurt: 0, down: 0 };
  const end = (got: number, hurt: number, q: number) => {
    out.grade[gradeOf(got, good, fair)] += q;
    out.got += got * q;
    out.hurt += hurt * q;
  };
  if (!s.limit) {
    let row = [1];
    for (let i = 0; i < s.boxes; i++) {
      const next = Array.from({ length: row.length + 1 }, () => 0);
      row.forEach((q, g) => {
        next[g]! += q * (1 - p);
        next[g + 1]! += q * p;
      });
      row = next;
    }
    const each = s.hurtMin + (faces - 1) / 2;
    row.forEach((q, g) => {
      end(g, (s.boxes - g) * each, q);
    });
    return out;
  }
  /* 受傷不會超過上限：每一格最多留 limit 種 */
  let now = Array.from({ length: s.boxes + 1 }, () => new Float64Array(s.limit));
  now[0]![0] = 1;
  for (let i = 0; i < s.boxes; i++) {
    const next = Array.from({ length: s.boxes + 1 }, () => new Float64Array(s.limit));
    for (let g = 0; g <= i; g++)
      for (let h = 0; h < s.limit; h++) {
        const q = now[g]![h]!;
        if (!q) continue;
        next[g + 1]![h]! += q * p;
        for (let f = 0; f < faces; f++) {
          const sum = h + s.hurtMin + f;
          const w = (q * (1 - p)) / faces;
          if (sum >= s.limit) {
            out.down += w;
            end(g, sum, w);
          } else next[g]![sum]! += w;
        }
      }
    now = next;
  }
  now.forEach((l, g) => {
    l.forEach((q, h) => {
      if (q) end(g, h, q);
    });
  });
  return out;
}
/** 很高、高、普通、低、很低（索引） */
export const rateBand = (rate: number): number =>
  rate >= 80 ? 0 : rate >= 65 ? 1 : rate >= 45 ? 2 : rate >= 25 ? 3 : 4;
export const percent = (p: number): string => {
  const v = p * 100;
  if (v > 0 && v < 0.5) return '<1%';
  if (v < 100 && v >= 99.5) return '>99%';
  return `${Math.round(v)}%`;
};

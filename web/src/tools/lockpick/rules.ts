/**
 * 鎖的產生與解（純計算）。一把鎖有好幾圈，每一圈有一些缺口；每支鎖針有幾根齒，轉到對的角度，齒全部落在
 * 還空著的缺口才插得進去。先把答案做好再反過來拆，所以一定解得開（做法參考 pierretusseau/lockpick-minigame）。
 */
import { createRandom, type Random, shuffled } from '@/core/vector/kit';

/** 一圈幾格 */
export const SLOTS = 24;
const ALL = Array.from({ length: SLOTS }, (_, i) => i);

export interface Pick {
  /** 齒的位置（還沒轉的時候） */
  teeth: number[];
  /** 答案：第幾圈、往順時針轉幾格；沒用到的是 null */
  ring: number | null;
  turn: number;
}
export interface Lock {
  /** 每一圈的缺口；0 是最外圈，從外往內填 */
  rings: number[][];
  picks: Pick[];
}
interface Level {
  rings: number;
  picks: readonly [number, number];
  /** 插得進去、但會害你卡住的 */
  traps: number;
  /** 哪裡都插不進去的 */
  useless: number;
}
export const LEVELS: readonly Level[] = [
  { rings: 1, picks: [2, 2], traps: 0, useless: 1 },
  { rings: 2, picks: [2, 2], traps: 0, useless: 1 },
  { rings: 2, picks: [2, 3], traps: 0, useless: 2 },
  { rings: 3, picks: [2, 3], traps: 1, useless: 1 },
  { rings: 4, picks: [2, 3], traps: 1, useless: 1 },
];
export const turned = (teeth: readonly number[], by: number): number[] =>
  teeth.map((t) => (((t + by) % SLOTS) + SLOTS) % SLOTS);
export const fits = (teeth: readonly number[], by: number, free: ReadonlySet<number>): boolean =>
  turned(teeth, by).every((t) => free.has(t));

/** 有幾種解法（數到 limit 就停）；must：一定要用到這一支 */
export function countSolutions(
  rings: readonly (readonly number[])[],
  picks: readonly (readonly number[])[],
  { limit = 2, must = -1 } = {},
): number {
  let found = 0;
  const used = new Set<number>();
  const go = (ring: number, free: Set<number>): void => {
    if (found >= limit) return;
    if (!free.size) {
      if (ring + 1 >= rings.length) {
        if (must < 0 || used.has(must)) found++;
        return;
      }
      go(ring + 1, new Set(rings[ring + 1]));
      return;
    }
    /* 一定要有一支填到最小的那個缺口，才不會同一種解法算好幾次 */
    const first = Math.min(...free);
    for (const [i, teeth] of picks.entries()) {
      if (used.has(i)) continue;
      const seen = new Set<string>();
      for (const t of teeth) {
        const by = first - t;
        const key = turned(teeth, by)
          .sort((a, b) => a - b)
          .join();
        if (seen.has(key) || !fits(teeth, by, free)) continue;
        seen.add(key);
        used.add(i);
        const rest = new Set(free);
        for (const x of turned(teeth, by)) rest.delete(x);
        go(ring, rest);
        used.delete(i);
        if (found >= limit) return;
      }
    }
  };
  if (rings.length) go(0, new Set(rings[0]));
  return found;
}

const hidden = (r: Random, at: readonly number[], ring: number | null): Pick => {
  const turn = r.int(0, SLOTS - 1);
  return { teeth: turned(at, -turn).sort((a, b) => a - b), ring, turn: ring === null ? 0 : turn };
};

/** level：0（最簡單）～4 */
export function makeLock(seed: string, level: number): Lock {
  const r = createRandom(`lock-${seed}-${level}`);
  const L = LEVELS[Math.min(LEVELS.length - 1, Math.max(0, level))]!;
  const rings: number[][] = [];
  const picks: Pick[] = [];
  for (let ring = 0; ring < L.rings; ring++) {
    const slots = shuffled(ALL, r);
    const gaps: number[] = [];
    for (let k = r.int(...L.picks); k > 0; k--) {
      const at = slots.splice(0, r.int(3, 5));
      gaps.push(...at);
      picks.push(hidden(r, at, ring));
    }
    rings.push(gaps.sort((a, b) => a - b));
  }
  for (let k = 0; k < L.traps; k++)
    for (let tries = 0; tries < 60; tries++) {
      const gaps = shuffled(r.pick(rings), r);
      const p = hidden(r, gaps.slice(0, Math.min(gaps.length - 1, r.int(3, 4))), null);
      const all = [...picks, p].map((x) => x.teeth);
      if (countSolutions(rings, all, { limit: 1, must: all.length - 1 })) continue;
      picks.push(p);
      break;
    }
  for (let k = 0; k < L.useless; k++)
    for (let tries = 0; tries < 80; tries++) {
      const p = hidden(r, shuffled(ALL, r).slice(0, 5), null);
      if (rings.some((g) => ALL.some((by) => fits(p.teeth, by, new Set(g))))) continue;
      picks.push(p);
      break;
    }
  return { rings, picks: shuffled(picks, r) };
}

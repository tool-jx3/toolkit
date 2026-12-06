/**
 * 謀殺之謎配役的匈牙利法（hungarian.ts）：和暴力法（所有排列）比對小矩陣的最小總成本；
 * 同分很多的矩陣、大數字（配對用的三層權重）、空矩陣與非方陣。
 */
import { describe, expect, it } from 'vitest';
import { seededRandom } from '@/core/names';
import { solveAssignment } from '@/tools/mystery-cast/hungarian';

/** 所有排列裡的最小總成本 */
function bruteForce(cost: number[][]): number {
  const n = cost.length;
  if (!n) return 0;
  const perm = Array.from({ length: n }, (_, i) => i);
  let best = Number.POSITIVE_INFINITY;
  const visit = (k: number) => {
    if (k === n) {
      let t = 0;
      for (let i = 0; i < n; i++) t += cost[i][perm[i]];
      best = Math.min(best, t);
      return;
    }
    for (let i = k; i < n; i++) {
      [perm[k], perm[i]] = [perm[i], perm[k]];
      visit(k + 1);
      [perm[k], perm[i]] = [perm[i], perm[k]];
    }
  };
  visit(0);
  return best;
}

function isPermutation(a: number[], n: number) {
  return a.length === n && new Set(a).size === n && a.every((x) => x >= 0 && x < n);
}

function matrix(n: number, random: () => number, max: number): number[][] {
  return Array.from({ length: n }, () =>
    Array.from({ length: n }, () => Math.floor(random() * (max + 1))),
  );
}

describe('solveAssignment', () => {
  it('空矩陣', () => {
    expect(solveAssignment([])).toEqual({ rowToCol: [], total: 0 });
  });

  it('不是方陣時丟錯', () => {
    expect(() => solveAssignment([[1, 2]])).toThrow();
  });

  it('1×1 到 7×7 的隨機矩陣：總成本和暴力法相同、結果是排列、總成本照結果加起來', () => {
    const random = seededRandom('hungarian');
    let cases = 0;
    for (let n = 1; n <= 7; n++) {
      const count = n <= 5 ? 300 : 40;
      for (let k = 0; k < count; k++) {
        /* 小範圍（很多同分）與大範圍各一半 */
        const cost = matrix(n, random, k % 2 ? 3 : 1000);
        const r = solveAssignment(cost);
        expect(isPermutation(r.rowToCol, n)).toBe(true);
        expect(r.total).toBe(r.rowToCol.reduce((t, c, i) => t + cost[i][c], 0));
        expect(r.total).toBe(bruteForce(cost));
        cases++;
      }
    }
    expect(cases).toBeGreaterThan(1500);
  });

  it('全部同分、負數、很大的整數（三層權重）也精確', () => {
    expect(
      solveAssignment([
        [5, 5],
        [5, 5],
      ]).total,
    ).toBe(10);
    expect(
      solveAssignment([
        [-3, 2],
        [4, -1],
      ]).total,
    ).toBe(-4);
    const big = 107_000_000;
    const cost = [
      [big * 3 + 7, 2, 900_000],
      [1, big + 5, big * 2],
      [big, 3_000_000, 4],
    ];
    expect(solveAssignment(cost).total).toBe(bruteForce(cost));
  });
});

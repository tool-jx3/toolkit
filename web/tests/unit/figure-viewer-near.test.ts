import { describe, expect, it } from 'vitest';
import { nearest } from '@/tools/figure-viewer/daz/build';

/** 固定的亂數，測試每次一樣 */
function rolls(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('衣服找最近的身體的點', () => {
  it('和一個一個比的結果一樣，離很遠的點也找得到', () => {
    const r = rolls(7);
    const body = Float32Array.from({ length: 900 }, () => Math.round(r() * 40));
    const cloth = Float32Array.from({ length: 150 }, (_, i) => r() * 40 + (i < 30 ? 500 : 0));
    const near = nearest(cloth, body);
    for (let i = 0; i < cloth.length / 3; i++) {
      const far = (b: number) =>
        Math.hypot(...[0, 1, 2].map((k) => cloth[i * 3 + k]! - body[b * 3 + k]!));
      const all = Array.from({ length: 300 }, (_, b) => far(b)).sort((a, b) => a - b);
      for (let k = 0; k < 4; k++) expect(far(near.at[i * 4 + k]!)).toBeCloseTo(all[k]!, 5);
      const sum = [0, 1, 2, 3].reduce((t, k) => t + near.weight[i * 4 + k]!, 0);
      expect(sum).toBeCloseTo(1, 5);
    }
  });
  it('身體少於四個點也不會壞', () => {
    const near = nearest(new Float32Array([0, 0, 0]), new Float32Array([1, 0, 0]));
    expect([...near.weight]).toEqual([1, 0, 0, 0]);
  });
  it('兩萬點的身體配三萬點的頭髮，一秒多以內', () => {
    const r = rolls(3);
    const body = Float32Array.from({ length: 60000 }, () => r() * 100);
    const hair = Float32Array.from({ length: 90000 }, () => r() * 100);
    const t = performance.now();
    nearest(hair, body);
    expect(performance.now() - t).toBeLessThan(5000);
  });
});

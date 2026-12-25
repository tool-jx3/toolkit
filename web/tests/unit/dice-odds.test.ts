/** 骰子機率：算式、精確的分布、CoC 7 版的成功率 */
import { describe, expect, it } from 'vitest';
import { levelOdds, successOdds } from '@/core/coc';
import { opposed } from '@/tools/coc-dice/dice-odds/coc';
import { EXAMPLES } from '@/tools/coc-dice/dice-odds/model';
import { atLeast, atMost, parseOdds, percent, stats } from '@/tools/coc-dice/dice-odds/odds';

const total = (t: string) => [...parseOdds(t).values()].reduce((a, b) => a + b, 0);

/** 把每一種骰面都列出來算（對照用） */
function brute(n: number, s: number, f: (dice: number[]) => number): Map<number, number> {
  const out = new Map<number, number>();
  for (let i = 0; i < s ** n; i++) {
    const dice = Array.from({ length: n }, (_, k) => (Math.floor(i / s ** k) % s) + 1);
    const v = f(dice);
    out.set(v, (out.get(v) ?? 0) + 1 / s ** n);
  }
  return out;
}
const same = (a: Map<number, number>, b: Map<number, number>) => {
  expect([...a.keys()].sort((x, y) => x - y)).toEqual([...b.keys()].sort((x, y) => x - y));
  for (const [k, p] of a) expect(p).toBeCloseTo(b.get(k)!, 10);
};
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);

describe('分布', () => {
  it('和一個一個列出來的一樣', () => {
    same(parseOdds('3d6'), brute(3, 6, sum));
    same(
      parseOdds('4d6kh3'),
      brute(4, 6, (d) => sum(d) - Math.min(...d)),
    );
    same(
      parseOdds('4d6kl1'),
      brute(4, 6, (d) => Math.min(...d)),
    );
    same(
      parseOdds('2d20kh1'),
      brute(2, 20, (d) => Math.max(...d)),
    );
    same(
      parseOdds('4d10>=7'),
      brute(4, 10, (d) => d.filter((v) => v >= 7).length),
    );
    same(
      parseOdds('(1d4+1)*2-1'),
      brute(1, 4, (d) => (d[0]! + 1) * 2 - 1),
    );
    same(
      parseOdds('2d6-1d6'),
      brute(3, 6, ([a, b, c]) => a! + b! - c!),
    );
  });
  it('機率加起來是 1', () => {
    for (const t of [
      '100d6',
      '1d100',
      '10d10kh4',
      '3d8!',
      '12d6=6',
      '5d%+3',
      ...EXAMPLES.flatMap((e) => e[1].map((r) => r[0])),
    ])
      expect(total(t)).toBeCloseTo(1, 9);
  });
  it('爆骰：平均是 s(s+1) / 2(s−1)，最大那一面不會單獨出現', () => {
    const d = parseOdds('1d6!');
    expect(stats(d).mean).toBeCloseTo(4.2, 8);
    expect(d.get(6)).toBeUndefined();
    expect(d.get(7)).toBeCloseTo(1 / 36, 12);
  });
  it('平均、標準差、百分位、達標', () => {
    const s = stats(parseOdds('2d6'));
    expect(s).toMatchObject({ min: 2, max: 12, mode: 7, q: [5, 7, 9] });
    expect(s.mean).toBeCloseTo(7, 10);
    expect(s.sd ** 2).toBeCloseTo(35 / 6, 8);
    expect(atLeast(parseOdds('2d6'), 10)).toBeCloseTo(6 / 36, 10);
    expect(atMost(parseOdds('2d6'), 10)).toBeCloseTo(33 / 36, 10);
  });
});
describe('算式', () => {
  it('全形、大寫、× 與 ≧ 都讀', () => {
    same(parseOdds('２Ｄ６ ＋ ３'), parseOdds('2d6+3'));
    same(parseOdds('3d6×2'), parseOdds('3d6*2'));
    same(parseOdds('5d10≧7'), parseOdds('5d10>=7'));
    same(parseOdds('d20'), parseOdds('1d20'));
    same(parseOdds('4d6k3'), parseOdds('4d6kh3'));
  });
  it('看不懂的說明原因', () => {
    for (const [t, msg] of [
      ['', '還沒有'],
      ['2d6+', '沒有寫完'],
      ['(1d6', '括號'],
      ['101d6', '1～100 顆'],
      ['1d0', '1～1000 面'],
      ['4d6kh5', '1～4 顆'],
      ['2d6!kh1', '不能一起用'],
      ['1d1!', '一面'],
      ['貓', '看不懂'],
      ['1d6)', '看不懂'],
      ['99999999', '太大'],
    ] as const)
      expect(() => parseOdds(t), t).toThrow(msg);
  });
  it('太大的算式會停下來，不會卡住', () => {
    const t0 = performance.now();
    expect(() => parseOdds('(100d1000)*(100d1000)')).toThrow('太多');
    expect(performance.now() - t0).toBeLessThan(4000);
  });
  it('百分比的寫法', () => {
    expect([
      percent(0),
      percent(0.00001),
      percent(0.0271),
      percent(0.6),
      percent(0.999999),
      percent(1),
    ]).toEqual(['0.00%', '<0.01%', '2.71%', '60.0%', '>99.99%', '100.0%']);
  });
});
describe('CoC 7 版', () => {
  it('一般檢定：成功率就是技能值', () => {
    for (const s of [1, 30, 50, 60, 95])
      expect(successOdds(levelOdds(s, 0))).toBeCloseTo(s / 100, 10);
    const l = levelOdds(60, 0);
    expect(l.critical).toBeCloseTo(0.01, 10);
    expect(l.extreme).toBeCloseTo(0.11, 10);
    expect(l.fumble).toBeCloseTo(0.01, 10);
    expect(levelOdds(40, 0).fumble).toBeCloseTo(0.05, 10);
  });
  it('獎勵骰變高、懲罰骰變低，加起來都是 1', () => {
    const p = [-2, -1, 0, 1, 2].map((b) => {
      const l = levelOdds(60, b);
      expect(sum(Object.values(l))).toBeCloseTo(1, 8);
      return successOdds(l);
    });
    expect(p).toEqual([...p].sort((a, b) => a - b));
    /* 60：十位骰 0～5 都成功，或 6 配個位 0 */
    expect(p[3]).toBeCloseTo(0.84, 10);
  });
  it('對抗：兩邊一樣時對稱；勝、平、負加起來是 1', () => {
    const [a, b] = [levelOdds(50, 0), levelOdds(50, 0)];
    const [w, t, l] = opposed(a, b, 50, 50);
    expect(w).toBeCloseTo(l, 10);
    expect(w + t + l).toBeCloseTo(1, 10);
    expect(opposed(levelOdds(70, 0), b, 70, 50)[0]).toBeGreaterThan(w);
  });
});

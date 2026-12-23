/** 推理邏輯題：唯一解、每一條線索都少不了、文字 */
import { describe, expect, it } from 'vitest';
import { answerTable, clueText, logicPicture, puzzleText } from '@/tools/logic-grid/art';
import { initialDoc, LEVELS, normalize, PRESETS, problemOf } from '@/tools/logic-grid/model';
import { holds, makePuzzle, permutations, solve } from '@/tools/logic-grid/solve';

describe('出題', () => {
  it('排列的數目', () => {
    expect(permutations(4)).toHaveLength(24);
    expect(new Set(permutations(5).map(String)).size).toBe(120);
  });
  for (const level of LEVELS)
    for (const [cats, n] of [
      [2, 3],
      [3, 4],
      [4, 4],
      [4, 5],
      [5, 5],
    ] as const)
      it(`${level} ${cats} 類 × ${n}：只有一個答案，少一條就不是`, () => {
        for (let seed = 1; seed <= 3; seed++) {
          const p = makePuzzle(cats, n, level, seed);
          const all = solve(p.clues, cats, n);
          expect(all).toHaveLength(1);
          expect(all[0]).toEqual(p.solution);
          for (const c of p.clues) {
            expect(holds(c, (x) => p.solution[x[0]]![x[1]]!, n)).toBe(true);
            expect(
              solve(
                p.clues.filter((x) => x !== c),
                cats,
                n,
              ).length,
            ).toBe(2);
          }
        }
      });
  it('同一個題號出同一題，換題號會變', () => {
    const a = makePuzzle(4, 4, 'normal', 7);
    expect(makePuzzle(4, 4, 'normal', 7)).toEqual(a);
    expect(makePuzzle(4, 4, 'normal', 8)).not.toEqual(a);
  });
  it('困難題不直接講「就是」以外的位置太多次', () => {
    const at = (level: 'easy' | 'hard') =>
      [1, 2, 3, 4, 5, 6]
        .flatMap((s) => makePuzzle(4, 4, level, s).clues)
        .filter((c) => c.kind === 'at').length;
    expect(at('hard')).toBeLessThan(at('easy'));
  });
});

describe('文字與圖', () => {
  it('範例都能出題；線索沒有漏換的 {}', () => {
    for (const x of PRESETS) {
      const d = normalize({ ...initialDoc(), ...x.doc });
      expect(problemOf(d)).toBeNull();
      const p = makePuzzle(d.categories.length, d.size, d.level, 1);
      const t = puzzleText(d, p);
      expect(t).not.toContain('{}');
      expect(t).not.toContain('undefined');
      for (const c of p.clues) expect(t).toContain(clueText(d, c));
      const table = answerTable(d, p);
      expect(new Set(table.flat()).size).toBe(d.size * d.categories.length);
      const q = JSON.stringify(logicPicture(d, p, false));
      expect(q).not.toContain('解答');
      expect(JSON.stringify(logicPicture(d, p, true))).toContain('（解答）');
    }
  });
  it('空白、重複的名字會說明', () => {
    const d = initialDoc();
    d.categories[0]!.items[1] = d.categories[0]!.items[0]!;
    expect(problemOf(d)).toMatch(/一樣/);
    d.categories[0]!.items[1] = ' ';
    expect(problemOf(d)).toMatch(/空白/);
  });
  it('壞掉的存檔會整理', () => {
    const d = normalize({ size: 99, categories: [{}, {}], level: 'x' });
    expect(d.size).toBe(5);
    expect(d.categories).toHaveLength(2);
    expect(d.categories[0]!.items).toHaveLength(5);
    expect(normalize(null)).toEqual(initialDoc());
  });
});

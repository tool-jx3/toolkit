/** 光束機關：出的每一題都解得開、起始時沒亮、動得比下限少一定解不開、讀回壞資料 */
import { describe, expect, it } from 'vitest';
import {
  type Dir,
  lit,
  mirrorGrid,
  opposite,
  posOf,
  reflect,
  replay,
  trace,
} from '@/tools/beam-puzzle/core';
import { type GenOptions, generate, LEVELS, MODES, RULES } from '@/tools/beam-puzzle/generate';
import { checkPuzzle, initialDoc, tool } from '@/tools/beam-puzzle/model';
import { gmText, roomPicture, stepNotes } from '@/tools/beam-puzzle/picture';

const O: GenOptions = {
  seed: 1,
  cols: 16,
  rows: 12,
  level: 'normal',
  mode: 'mix',
  traps: 2,
  pits: 3,
  decoys: 2,
};

describe('反射', () => {
  it('兩面都反射，倒著走會回到原路', () => {
    for (const o of [0, 1] as const)
      for (const d of [0, 1, 2, 3] as Dir[])
        expect(reflect(opposite(reflect(d, o)), o)).toBe(opposite(d));
  });
});

describe('出題', () => {
  for (const mode of MODES)
    for (const level of LEVELS)
      it(`${mode}／${level}：解得開、起始時沒亮、東西不重疊`, () => {
        for (const seed of [1, 2]) {
          const p = generate({ ...O, mode, level, seed });
          expect(lit(p, trace(p, mirrorGrid(p, p.start)))).toBe(false);
          const steps = replay(p);
          const end = steps[steps.length - 1]!;
          expect(lit(p, end.beam)).toBe(true);
          expect(end.mirrors.map((m) => [m.x, m.y, m.o])).toEqual(
            p.solved.map((m) => [m.x, m.y, m.o]),
          );
          if (!p.unsafe) expect(steps.every((s) => s.trap < 0)).toBe(true);
          expect(p.least).toBeGreaterThanOrEqual(RULES[mode][level].moved);
          expect(new Set(p.start.map((m) => posOf(p, m))).size).toBe(p.start.length);
          for (const m of p.start) expect(p.cells[posOf(p, m)]).toBe('.');
          for (const s of [p.target, p.entry, p.exit, p.emitter, ...p.traps])
            expect(p.cells[posOf(p, s)]).toBe('#');
          const allowed = mode === 'mix' ? ['turn', 'push', 'free', 'fixed'] : [mode, 'fixed'];
          for (const m of p.start) expect(allowed).toContain(m.kind);
        }
      });

  it('只能轉的題目：少於下限的鏡子怎麼轉都不亮（全部試過）', () => {
    for (const seed of [3, 4, 5]) {
      const p = generate({ ...O, mode: 'turn', level: 'normal', seed });
      const n = p.start.length;
      for (let mask = 0; mask < 1 << n; mask++) {
        const bits = p.start.map((_, i) => (mask >> i) & 1);
        if (bits.reduce((a, b) => a + b, 0) >= p.least) continue;
        const now = p.start.map((m, i) => ({ ...m, o: (bits[i] ? 1 - m.o : m.o) as 0 | 1 }));
        if (p.start.some((m, i) => bits[i] && m.kind === 'fixed')) continue;
        expect(lit(p, trace(p, mirrorGrid(p, now)))).toBe(false);
      }
    }
  });

  it('同樣的設定與種子出同一題', () => {
    expect(generate(O)).toEqual(generate({ ...O }));
  });
});

describe('存檔與圖', () => {
  it('讀回存好的題目；解不開或缺東西的換回範例', () => {
    const d = initialDoc();
    expect(checkPuzzle(JSON.parse(JSON.stringify(d.puzzle)))).toEqual(d.puzzle);
    expect(checkPuzzle({ ...d.puzzle, moves: [] })).toBeNull();
    expect(checkPuzzle({ ...d.puzzle, cells: 'x' })).toBeNull();
    for (const bad of [null, 3, [], { puzzle: 'x', options: { cols: 1e9 }, beamColor: 'red' }]) {
      const n = tool.normalize(bad);
      expect(checkPuzzle(n.puzzle)).not.toBeNull();
      expect(n.beamColor).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
  it('起始圖不洩漏解答；筆記的步驟數一樣', () => {
    const d = initialDoc();
    const json = (v: 'start' | 'solution' | 'room') => JSON.stringify(roomPicture(d, v).picture);
    expect(json('start')).not.toBe(json('solution'));
    expect(json('room').length).toBeLessThan(json('start').length);
    expect(stepNotes(d)).toHaveLength(d.puzzle.moves.length);
    expect(gmText(d)).toContain('鏡子');
    for (const v of ['start', 'solution', 'room'] as const) expect(json(v)).not.toContain('null');
  });
});

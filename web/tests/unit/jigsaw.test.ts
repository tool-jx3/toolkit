import { describe, expect, it } from 'vitest';
import { type CutOptions, crosses, cutPuzzle, flatten, LAYOUTS, TABS } from '@/tools/jigsaw/cut';

const O: CutOptions = {
  width: 1200,
  height: 900,
  cols: 6,
  rows: 4,
  layout: 'grid',
  tab: 'round',
  jitter: 40,
  tabSize: 100,
  seed: 7,
};

/** 折線圍的面積（正負都取絕對值） */
const area = (p: readonly (readonly [number, number])[]) =>
  Math.abs(
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length]!;
      return s + a[0] * b[1] - b[0] * a[1];
    }, 0) / 2,
  );
/** 從 d 讀回折線 */
function outline(d: string) {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const curves: [[number, number], [number, number], [number, number]][] = [];
  for (let i = 2; i < n.length; i += 6)
    curves.push([
      [n[i]!, n[i + 1]!],
      [n[i + 2]!, n[i + 3]!],
      [n[i + 4]!, n[i + 5]!],
    ]);
  return flatten([n[0]!, n[1]!], curves, 12);
}

describe('拼圖的切割', () => {
  for (const layout of LAYOUTS)
    for (const tab of TABS)
      it(`${layout}／${tab}：片數、面積加起來等於整張、鄰居互相對應、線不相交`, () => {
        for (const seed of [1, 2, 3, 4])
          for (const [cols, rows, jitter] of [
            [6, 4, 40],
            [3, 2, 0],
            [10, 8, 100],
          ] as const) {
            const c = cutPuzzle({ ...O, layout, tab, seed, cols, rows, jitter });
            expect(c.pieces).toHaveLength(cols * rows);
            expect(new Set(c.pieces.map((p) => p.name)).size).toBe(cols * rows);
            const total = c.pieces.reduce((s, p) => s + area(outline(p.d)), 0);
            expect(Math.abs(total - O.width * O.height)).toBeLessThan(O.width * O.height * 0.002);
            c.pieces.forEach((p, i) => {
              for (const n of p.neighbors) expect(c.pieces[n]!.neighbors).toContain(i);
              expect(p.x).toBeGreaterThanOrEqual(-0.01);
              expect(p.y).toBeGreaterThanOrEqual(-0.01);
              expect(p.x + p.w).toBeLessThanOrEqual(O.width + 0.01);
              expect(p.y + p.h).toBeLessThanOrEqual(O.height + 0.01);
              expect(p.d).not.toContain('NaN');
            });
            const flat = c.edges.map((e) => flatten(e.a, e.curves));
            let hits = 0;
            for (let i = 0; i < flat.length; i++)
              for (let j = i + 1; j < flat.length; j++) if (crosses(flat[i]!, flat[j]!, 3)) hits++;
            expect(hits).toBe(0);
          }
      });
  it('同一個種子一樣；換種子不一樣；改接縫不影響片的位置', () => {
    expect(cutPuzzle(O)).toEqual(cutPuzzle(O));
    expect(cutPuzzle({ ...O, seed: 8 }).lines).not.toBe(cutPuzzle(O).lines);
    const at = (tab: CutOptions['tab']) => cutPuzzle({ ...O, tab }).pieces.map((p) => [p.cx, p.cy]);
    expect(at('point')).toEqual(at('round'));
  });
  it('大部分的接縫真的有凸榫', () => {
    for (const layout of LAYOUTS) {
      const c = cutPuzzle({ ...O, layout, cols: 10, rows: 8 });
      const inner = c.edges.filter((e) => e.right >= 0);
      expect(inner.filter((e) => e.curves.length === 5).length).toBeGreaterThan(inner.length * 0.7);
    }
  });
});

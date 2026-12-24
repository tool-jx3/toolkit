/**
 * 復古招牌字（core/lettering）：中心線 → 平頭粗線、挖空的細線。
 * 鎖住：直的拉直、口字的腳切齊接成一圈、細線不進別的筆畫、筆畫密的字比較細、短的點拉長。
 */
import { describe, expect, it } from 'vitest';
import { unitStrokes } from '@/core/lettering/glyph';
import { cutsOf, evenWeight, inlineGlyph, tidy } from '@/core/lettering/inline';
import { centreLines, type Pt, type Stroke } from '@/core/lettering/skeleton';

const line = (points: Pt[], free: [boolean, boolean] = [true, true]): Stroke => ({
  points,
  closed: false,
  free,
});
const xs = (s: Stroke) => s.points.map((p) => p[0]);
const ys = (s: Stroke) => s.points.map((p) => p[1]);

/** 填幾個長方形，削成中心線（字身 300 px、置中） */
function drawn(list: readonly (readonly [number, number, number, number])[]): Stroke[] {
  const n = 380;
  const data = new Uint8Array(n * n);
  for (const [x, y, w, h] of list)
    for (let j = y; j < y + h; j++) data.fill(1, j * n + x, j * n + x + w);
  const bmp = { data, w: n, h: n };
  return tidy(unitStrokes(centreLines(bmp), bmp, 300));
}

describe('整理中心線', () => {
  it('差不多水平的線拉成水平，斜的不動', () => {
    const [flat, slope] = tidy([
      line([
        [-0.4, 0],
        [0.4, 0.02],
      ]),
      line([
        [-0.4, 0],
        [0.4, 0.3],
      ]),
    ]);
    expect(new Set(ys(flat)).size).toBe(1);
    expect(ys(slope)).toEqual([0, 0.3]);
  });

  it('口：左右多出來的腳切齊，四邊接成一圈，角是方的', () => {
    const lines = drawn([
      [60, 60, 10, 260],
      [310, 60, 10, 260],
      [60, 60, 260, 10],
      [60, 295, 260, 10],
    ]);
    expect(lines).toHaveLength(1);
    expect(lines[0].closed).toBe(true);
    expect(lines[0].points).toHaveLength(4);
  });
});

describe('挖空的細線', () => {
  const across = line([
    [-0.4, 0],
    [0.4, 0],
  ]);

  it('十：交叉的地方兩筆都斷開，離兩頭也留一點', () => {
    const down = line([
      [0, -0.4],
      [0, 0.4],
    ]);
    const cuts = cutsOf([across, down], 0.14, 0.02);
    expect(cuts).toHaveLength(4);
    for (const s of cuts)
      for (const [x, y] of s.points) {
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeGreaterThan(0.07);
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(0.36);
      }
  });

  it('丁：被頂到的那一筆照走，頂上去的那一筆停在它的外面', () => {
    const stem = line(
      [
        [0, 0],
        [0, 0.4],
      ],
      [false, true],
    );
    const cuts = cutsOf([across, stem], 0.14, 0.02);
    expect(cuts).toHaveLength(2);
    const [top, down] = cuts;
    expect(Math.min(...xs(top))).toBeLessThan(-0.3);
    expect(Math.max(...xs(top))).toBeGreaterThan(0.3);
    expect(Math.min(...ys(down))).toBeGreaterThan(0.07);
  });

  it('一圈的筆畫沒有斷，細線也是一圈', () => {
    const ring: Stroke = {
      points: [
        [-0.3, -0.3],
        [0.3, -0.3],
        [0.3, 0.3],
        [-0.3, 0.3],
      ],
      closed: true,
    };
    const cuts = cutsOf([ring], 0.14, 0.02);
    expect(cuts).toHaveLength(1);
    expect(cuts[0].closed).toBe(true);
  });
});

describe('寫成平頭粗線', () => {
  const rows = (n: number): Stroke[] =>
    Array.from({ length: n }, (_, i) => {
      const y = -0.4 + (0.8 * i) / Math.max(1, n - 1);
      return line([
        [-0.4, y],
        [0.4, y],
      ]);
    });

  it('放在一起的字一樣粗：照筆畫最密的字變細，而且留得出空隙', () => {
    expect(evenWeight([rows(2), rows(3)], 0.145)).toBeCloseTo(0.145);
    const both = [rows(2), rows(9)];
    const weight = evenWeight(both, 0.145);
    /* 9 橫的間隔是 0.1 */
    expect(weight).toBeLessThan(0.09);
    expect(weight).toBeGreaterThan(0.03);
    for (const lines of both) expect(inlineGlyph(lines, weight).weight).toBeCloseTo(weight);
    expect(inlineGlyph(rows(9), weight).cut).toBeLessThan(weight * 0.3);
  });

  it('有一個字特別密時，別的字不會跟著細到看不清楚', () => {
    expect(evenWeight([rows(2), rows(40)], 0.145)).toBeCloseTo(0.145 * 0.45);
    expect(inlineGlyph(rows(40), 0.145 * 0.45).weight).toBeLessThan(0.03);
  });

  it('很短的點往兩頭拉長，不會變成歪的方塊', () => {
    const { strokes, weight } = inlineGlyph(
      [
        line([
          [0, 0],
          [0.03, 0.03],
        ]),
      ],
      0.145,
    );
    const [a, b] = strokes[0].points;
    expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeCloseTo(weight * 1.45, 3);
  });
});

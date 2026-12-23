/** 動畫風特效：動作的頭尾、極端值、圖案的外圍、存檔 */
import { describe, expect, it } from 'vitest';
import {
  defaultPopFx,
  LOOPS,
  type Mark,
  outline,
  POP_KINDS,
  POP_SECONDS,
  POP_SHAPES,
  type PopFx,
  popMarks,
  popShapePath,
} from '@/core/popfx';
import { flatten } from '@/core/popfx/shapes';
import * as M from '@/tools/anime-fx/model';

const round = (marks: Mark[]) =>
  JSON.stringify(marks, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 || 0 : v));
const numbers = (v: unknown): number[] =>
  typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(numbers) : [];
const VARIANTS: Partial<PopFx>[] = [
  {},
  { seed: 7, amount: 3, spread: 2, size: 2.5, shape: null },
  { seed: 99, amount: 0.2, spread: 0.4, size: 0.4, scale: 0.2, angle: -130, x: 0, y: 1 },
];

describe.each(POP_KINDS)('動作 %s', (kind) => {
  it.each(VARIANTS)('頭尾接得起來或是空的，中間有東西 %#', (v) => {
    const fx = { ...defaultPopFx(kind, 640, 360), ...v };
    const first = popMarks(fx, 0);
    const last = popMarks(fx, fx.seconds);
    if (LOOPS.has(kind)) {
      expect(round(last)).toBe(round(first));
      /* 接縫前後的一瞬間不會跳：東西的數量差不多 */
      const near = popMarks(fx, fx.seconds - 1e-4).length;
      expect(Math.abs(near - first.length)).toBeLessThanOrEqual(2);
    } else {
      expect(first).toEqual([]);
      expect(last).toEqual([]);
    }
    expect(popMarks(fx, fx.seconds * 0.4).length).toBeGreaterThan(0);
  });
  it('每一格都是正常的數字；同樣的時間畫出同樣的東西', () => {
    for (const v of VARIANTS) {
      const fx = { ...defaultPopFx(kind, 640, 360), ...v };
      for (let i = 0; i <= 60; i++) {
        const marks = popMarks(fx, (fx.seconds * i) / 60);
        expect(numbers(marks).every(Number.isFinite)).toBe(true);
        for (const m of marks)
          if (m.type === 'shape') {
            expect(m.size).toBeGreaterThan(0);
            expect(m.hole).toBeGreaterThanOrEqual(0);
            expect(m.hole).toBeLessThan(1);
          }
      }
      expect(popMarks(fx, 1)).toEqual(popMarks(fx, 1));
    }
  });
  it('換排法就不一樣', () => {
    const fx = defaultPopFx(kind, 640, 360);
    const at = fx.seconds * 0.4;
    expect(round(popMarks({ ...fx, seed: 2 }, at))).not.toBe(round(popMarks(fx, at)));
  });
});

describe('圖案', () => {
  it.each(POP_SHAPES)('%s：畫在框裡，外圍的點平均排開', (id) => {
    const pts = flatten(popShapePath(id)).flat();
    expect(pts.length).toBeGreaterThan(3);
    for (const [x, y] of pts) {
      expect(Math.abs(x)).toBeLessThanOrEqual(54);
      expect(Math.abs(y)).toBeLessThanOrEqual(54);
    }
    const around = outline(id, 24);
    expect(around).toHaveLength(24);
    for (const [x, y] of around) expect(Math.hypot(x, y)).toBeLessThan(75);
  });
  it('圓弧轉成點之後還在圓上', () => {
    for (const [x, y] of flatten(popShapePath('dot')).flat())
      expect(Math.hypot(x, y)).toBeCloseTo(44, 1);
  });
  it('文字的外圍用圓形', () => {
    for (const [x, y] of outline(null, 12)) expect(Math.hypot(x, y)).toBeCloseTo(44, 0);
  });
});

describe('設定', () => {
  it('存了再讀回來一模一樣；情境也是', () => {
    for (const s of [null, ...M.SCENES]) {
      const d = M.initialDoc();
      if (s) M.applyScene(d, s);
      expect(M.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    }
  });
  it.each([null, 'x', [], { colors: 'x' }, { colors: [], kind: 3, tenths: 'x', x: 1e9 }])(
    '壞資料整理成可以用的 %#',
    (bad) => {
      const d = M.normalize(bad);
      expect(d.colors.length).toBeGreaterThan(0);
      expect(M.normalize(d)).toEqual(d);
      expect(numbers(popMarks(M.fxOf(d), 0.5)).every(Number.isFinite)).toBe(true);
    },
  );
  it('顏色最多五個', () => {
    expect(M.normalize({ colors: Array(9).fill('#123456') }).colors).toHaveLength(M.MAX_COLORS);
  });
  it('情境不動尺寸與位置，之前調的份量會回到原本的', () => {
    const d = { ...M.initialDoc(), width: 400, height: 300, x: 20, amount: 300, angle: 90 };
    M.applyScene(d, M.SCENES[0]!);
    expect(d).toMatchObject({ width: 400, height: 300, x: 20, amount: 100, angle: 0 });
  });
  it('換動作：長度沒改過才換成建議的', () => {
    const d = M.initialDoc();
    M.setKind(d, 'rise');
    expect(d.tenths).toBe(POP_SECONDS.rise * 10);
    d.tenths = 33;
    M.setKind(d, 'crack');
    expect(d.tenths).toBe(33);
  });
  it('抽格：同一格停住，換格的時間對', () => {
    expect(M.stepped(0.33, '0')).toBe(0.33);
    expect(M.stepped(0.12, '8')).toBe(0);
    expect(M.stepped(0.125, '8')).toBe(0.125);
    expect(M.stepped(1 / 12, '12')).toBeCloseTo(1 / 12);
  });
});

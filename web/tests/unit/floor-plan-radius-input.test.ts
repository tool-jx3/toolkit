/**
 * floor-plan 的圓角半徑欄（2026-12 共用層小修的裁定 D4）：共用的 NumberInput 改成「先取整再夾回範圍」之後，
 * 半徑欄的上限給 radiusInputMax（radiusMax 取到一位小數），存下來的半徑和改版前逐值相同。
 */
import { describe, expect, it } from 'vitest';
import { radiusInputMax, radiusMax } from '../../src/tools/floor-plan/model/curve';
import { clampStep } from '../../src/ui/NumberInput';

/** setRoomRadius 的換算（editor/actions.ts）：四捨五入到 0.5 格、夾在 0～radiusMax */
const stored = (c: number, w: number, h: number) =>
  Math.min(radiusMax(w, h), Math.max(0, Math.round(c * 2) / 2));

/** 改版前的 NumberInput（max＝radiusMax）：先夾到範圍、再取到一位小數 */
const oldStored = (v: number, w: number, h: number) => {
  const x = Math.min(radiusMax(w, h), Math.max(0, v));
  return stored(Number(x.toFixed(1)), w, h);
};

/** 改版後（max＝radiusInputMax） */
const newStored = (v: number, w: number, h: number) =>
  stored(clampStep(v, { min: 0, max: radiusInputMax(w, h), step: 0.5 }), w, h);

describe('圓角半徑欄的上限', () => {
  it('短邊 2.6 格（上限 1.28）輸入 5：存成 1.28（不是 1.0）', () => {
    expect(radiusInputMax(2.6, 8)).toBe(1.3);
    expect(newStored(5, 2.6, 8)).toBe(oldStored(5, 2.6, 8));
    expect(newStored(5, 2.6, 8)).toBeCloseTo(1.28, 9);
    /* 上限直接給 radiusMax 時（12-06 的版本）會變成 1.0 */
    expect(stored(clampStep(5, { min: 0, max: radiusMax(2.6, 8), step: 0.5 }), 2.6, 8)).toBe(1);
  });

  it('短邊 0.5～12 格（每 0.01）、各種輸入：和改版前逐值相同', () => {
    let n = 0;
    for (let side = 50; side <= 1200; side++) {
      const w = side / 100;
      const h = w + 3;
      const m = radiusMax(w, h);
      for (const v of [
        -1,
        0,
        0.04,
        0.05,
        0.24,
        0.25,
        0.3,
        0.49,
        0.5,
        0.74,
        0.75,
        1,
        1.249,
        1.25,
        1.26,
        1.3,
        m - 0.06,
        m - 0.05,
        m - 0.01,
        m,
        m + 0.004,
        m + 0.01,
        m + 0.05,
        m + 0.06,
        2,
        5,
        100,
      ]) {
        expect(newStored(v, w, h), `短邊 ${w}、輸入 ${v}`).toBe(oldStored(v, w, h));
        n++;
      }
    }
    expect(n).toBeGreaterThan(30_000);
  });
});

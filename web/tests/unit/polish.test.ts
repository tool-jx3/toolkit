/** 後製（docs/refactor/specs/polish.md）：設定的整理、範本、包住文件工具 */
import { describe, expect, it } from 'vitest';
import {
  normalizePolish,
  POLISH_AMOUNTS,
  POLISH_COLORS,
  POLISH_PRESETS,
  plainPolish,
  polishFinish,
  polishPreset,
  polishShows,
  withPolish,
} from '@/core/polish';

describe('後製的設定', () => {
  it('看不懂的資料＝沒有後製', () => {
    for (const v of [undefined, null, 3, 'x', []]) expect(normalizePolish(v)).toBeUndefined();
  });
  it('缺欄位補預設、數值夾在範圍裡、顏色不對就用預設', () => {
    const p = normalizePolish({
      glow: 999,
      dark: -5,
      grain: Number.NaN,
      amount: 400,
      x: -90,
      contrast: 80,
      shade: 'red',
      light: '#ABCDEF',
    })!;
    expect(p).toMatchObject({
      glow: 100,
      dark: 0,
      grain: 0,
      amount: 150,
      x: -20,
      contrast: 50,
      shade: plainPolish().shade,
      light: '#abcdef',
    });
  });
  it('全部是 0、或強度 0 時不算有後製，finish 原樣傳回', () => {
    expect(polishShows(undefined)).toBe(false);
    expect(polishShows(plainPolish())).toBe(false);
    expect(polishShows({ ...plainPolish(), glowSize: 90, cutoff: 10 })).toBe(false);
    expect(polishShows({ ...plainPolish(), grain: 1 })).toBe(true);
    expect(polishShows({ ...plainPolish(), grain: 50, amount: 0 })).toBe(false);
    const before = () => {};
    expect(polishFinish(undefined, before)).toBe(before);
    expect(polishFinish(undefined)).toBeUndefined();
  });
});

describe('14 種後製', () => {
  it('id、名稱不重複，都看得到效果，數值都在範圍裡', () => {
    expect(POLISH_PRESETS).toHaveLength(14);
    for (const k of ['id', 'name'] as const)
      expect(new Set(POLISH_PRESETS.map((p) => p[k])).size).toBe(POLISH_PRESETS.length);
    for (const p of POLISH_PRESETS) {
      expect(polishShows(p.polish)).toBe(true);
      expect(normalizePolish(p.polish)).toEqual(p.polish);
      expect(p.polish.preset).toBe(p.id);
      expect(polishPreset(p.id)).toBe(p);
      /* 邊緣的字要看得清楚 */
      expect(p.polish.focus).toBeLessThanOrEqual(20);
    }
    expect(polishPreset('沒有這個')).toBeUndefined();
  });
  it('設定的每一項都是數字或顏色', () => {
    const p = plainPolish();
    for (const k of POLISH_AMOUNTS) expect(typeof p[k]).toBe('number');
    for (const k of POLISH_COLORS) expect(p[k]).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('withPolish', () => {
  const spec = withPolish<{ name: string }>({
    id: 'demo',
    initial: () => ({ name: '' }),
    normalize: (raw) => ({ name: String((raw as { name?: string })?.name ?? '') }),
  });
  it('舊的存檔讀回來沒有多東西', () => {
    expect(spec.initial()).toEqual({ name: '' });
    expect(spec.normalize({ name: '甲' })).toStrictEqual({ name: '甲' });
    expect(spec.normalize({ name: '甲', polish: null })).toStrictEqual({ name: '甲' });
    expect(spec.normalize(null)).toStrictEqual({ name: '' });
  });
  it('有後製時一起整理', () => {
    const polish = polishPreset('dream')!.polish;
    expect(spec.normalize({ name: '乙', polish: { ...polish, glow: 1e9 } })).toEqual({
      name: '乙',
      polish: { ...polish, glow: 100 },
    });
  });
});

/** 材質底紋：38 種都接得起四邊、同編號一樣、老舊與光影有作用、自己的圖接得起來 */
import { describe, expect, it } from 'vitest';
import { KIND_IDS } from '@/tools/texture-maker/kinds';
import { type Made, make, type Recipe, seamless } from '@/tools/texture-maker/make';
import {
  applyKind,
  applyPreset,
  initialDoc,
  normalize,
  recipeOf,
} from '@/tools/texture-maker/model';
import { PRESETS } from '@/tools/texture-maker/presets';

const recipe = (patch: Partial<Recipe> = {}): Recipe => ({ ...recipeOf(initialDoc()), ...patch });
/** 相鄰兩欄、兩列平均差多少；at＝0 是跨過接縫的那一條 */
const jump = (d: Uint8ClampedArray, n: number, at: number, down: boolean): number => {
  let s = 0;
  const b = (at + n - 1) % n;
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 3; c++) {
      const p = down ? at * n + i : i * n + at;
      const q = down ? b * n + i : i * n + b;
      s += Math.abs(d[p * 4 + c]! - d[q * 4 + c]!);
    }
  return s / n / 3;
};
/** 接縫不可以比圖裡最明顯的那一條線更明顯 */
const seams = (d: Uint8ClampedArray, n: number, label: string) => {
  for (const down of [false, true]) {
    const inner = Array.from({ length: n - 1 }, (_, i) => jump(d, n, i + 1, down));
    expect(jump(d, n, 0, down), `${label} ${down ? '上下' : '左右'}`).toBeLessThanOrEqual(
      Math.max(...inner) * 1.4 + 1,
    );
  }
};
const mean = (d: Uint8ClampedArray) => d.reduce((s, v, i) => (i % 4 === 3 ? s : s + v), 0);

describe('材質底紋', () => {
  it('每一種材質都畫得出來、四邊接得起來、存得回來', () => {
    expect(KIND_IDS.length).toBeGreaterThanOrEqual(38);
    const seen = new Set<string>();
    for (const id of KIND_IDS) {
      const d = initialDoc();
      applyKind(d, id);
      expect(normalize(structuredClone(d)), id).toEqual(d);
      const m = make(recipeOf(d), 128);
      seams(m.lit, 128, id);
      seams(m.normal, 128, `${id} 法線`);
      seen.add(m.lit.slice(0, 2000).join());
    }
    expect(seen.size).toBe(KIND_IDS.length);
  }, 60_000);
  it('現成的每一組都套得上、接得起來', () => {
    for (const p of PRESETS) {
      const d = initialDoc();
      applyPreset(d, p);
      expect(normalize(structuredClone(d)), p.label).toEqual(d);
      seams(make({ ...recipeOf(d), pixels: 0 }, 128).lit, 128, p.label);
    }
  }, 60_000);
  it('同一個編號一樣，換編號不同', () => {
    const a = make(recipe({ seed: 5 }), 64).lit;
    expect(make(recipe({ seed: 5 }), 64).lit).toEqual(a);
    expect(make(recipe({ seed: 6 }), 64).lit).not.toEqual(a);
  });
  it('老舊的每一項都會改變圖，全部疊起來還是接得起來', () => {
    const none = { wear: 0, crack: 0, dirt: 0, moss: 0, wet: 0 };
    const clean = make(recipe(none), 128).lit;
    for (const k of ['wear', 'crack', 'dirt', 'moss', 'wet'] as const)
      expect(make(recipe({ ...none, [k]: 80 }), 128).lit, k).not.toEqual(clean);
    const all = make(recipe({ wear: 70, crack: 70, dirt: 70, moss: 70, wet: 70 }), 128);
    seams(all.lit, 128, '全部');
  });
  it('減少顏色、像素畫、亮度', () => {
    const colors = (m: Made) => {
      const s = new Set<number>();
      for (let i = 0; i < m.lit.length; i += 4)
        s.add((m.lit[i]! << 16) | (m.lit[i + 1]! << 8) | m.lit[i + 2]!);
      return s.size;
    };
    expect(colors(make(recipe({ steps: 4 }), 128))).toBeLessThan(
      colors(make(recipe({ steps: 0 }), 128)) / 4,
    );
    const p = make(recipe({ pixels: 32 }), 128).lit;
    /* 一格 4 × 4 px 同一個顏色 */
    for (let i = 0; i < 128; i += 4)
      expect(p.slice(i * 4, i * 4 + 4)).toEqual(p.slice((i + 3) * 4, (i + 3) * 4 + 4));
    expect(mean(make(recipe({ bright: 60 }), 64).lit)).toBeGreaterThan(
      mean(make(recipe({ bright: 0 }), 64).lit),
    );
  });
  it('光換一邊，亮暗跟著換；法線的上下可以反過來', () => {
    const l = make(recipe({ light: 0, high: 30, shade: 100 }), 64).lit;
    const r = make(recipe({ light: 180, high: 30, shade: 100 }), 64).lit;
    expect(l).not.toEqual(r);
    const a = make(recipe({ flip: false }), 64).normal;
    const b = make(recipe({ flip: true }), 64).normal;
    for (let i = 0; i < a.length; i += 4) {
      expect(a[i]).toBe(b[i]);
      expect(Math.abs(a[i + 1]! + b[i + 1]! - 255)).toBeLessThanOrEqual(1);
      expect(a[i + 2]).toBeGreaterThanOrEqual(127);
    }
  });
  it('自己的圖：一邊亮一邊暗也接得起來', () => {
    const w = 120;
    const h = 100;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      const x = i % w;
      const v = 40 + x * 1.4 + ((x * 13 + Math.floor(i / w) * 7) % 11);
      data.set([v, v, v, 255], i * 4);
    }
    const p = seamless(data, w, h, 0.25, 1);
    expect(p.data.length).toBe(p.size * p.size * 4);
    seams(p.data, p.size, '照片');
    const m = make(recipe({ kind: 'photo' }), 128, p);
    seams(m.lit, 128, '照片做成的');
  });
});

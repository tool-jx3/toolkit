/** 像素星球：同一個編號永遠一樣、12 種都接得起來、透明的背景、資料卡 */
import { describe, expect, it } from 'vitest';
import { factsOf, factsText } from '@/tools/pixel-planet/facts';
import { KIND, KINDS, RECOLORS } from '@/tools/pixel-planet/kinds';
import { BACKS, FRAMES, initialDoc, normalize, setKind, specOf } from '@/tools/pixel-planet/model';
import { createPlanet, sceneSize } from '@/tools/pixel-planet/render';

const docOf = (kind: (typeof KINDS)[number], more = {}) => {
  const d = { ...initialDoc(), size: 40, ...more };
  setKind(d, kind);
  return d;
};
const shot = (d: ReturnType<typeof docOf>, t = 0) => createPlanet(specOf(d)).frame(t).slice();
const solid = (px: Uint32Array) => px.reduce((n, v) => n + (v >>> 24 ? 1 : 0), 0);

describe('畫法', () => {
  it.each(KINDS)('%s：畫得出來、同編號一樣、換編號不同、頭尾接得起來、會動', (kind) => {
    const d = docOf(kind);
    const planet = createPlanet(specOf(d));
    const first = planet.frame(0).slice();
    expect(solid(first)).toBeGreaterThan(120);
    expect(shot(d)).toEqual(first);
    expect(planet.frame(1).slice()).toEqual(first);
    expect(planet.frame(0.4).slice()).not.toEqual(first);
    expect(shot({ ...d, seed: d.seed + 1 })).not.toEqual(first);
  });
  it('透明的背景真的是透明，其他的塞滿', () => {
    for (const back of BACKS) {
      const px = shot(docOf('terran', { back, frame: 'square' }));
      if (back === 'clear') expect(px[0]! >>> 24).toBe(0);
      else expect(solid(px)).toBe(px.length);
    }
  });
  it('圖的大小和算出來的一樣', () => {
    for (const frame of FRAMES)
      for (const kind of KINDS) {
        const s = specOf(docOf(kind, { frame, moons: 3 }));
        const p = createPlanet(s);
        const { width, height } = sceneSize(s);
        expect([p.width, p.height]).toEqual([width, height]);
        expect(p.frame(0.2)).toHaveLength(width * height);
      }
  });
  it('配色的數量和要用的一樣多', () => {
    for (const k of KINDS)
      for (const [name, list] of RECOLORS[k])
        expect(list, `${k} ${name}`).toHaveLength(KIND[k].colors.length);
  });
});
describe('資料卡', () => {
  it('自動寫的固定不變，自己寫的蓋過去', () => {
    for (const k of KINDS) {
      const d = docOf(k);
      const f = factsOf(d);
      expect(factsOf(d)).toEqual(f);
      expect(factsText(f)).not.toMatch(/undefined|NaN/);
    }
    const f = factsOf({ ...docOf('ice'), name: '白鯨', facts: '人口：三\n沒有人回來過' });
    expect(f.name).toBe('白鯨');
    expect(f.rows).toEqual([
      ['人口', '三'],
      ['', '沒有人回來過'],
    ]);
  });
});
it('讀壞掉的檔', () => {
  const d = normalize({ kind: '月餅', size: 9999, moons: -3, colors: { terran: ['紅色'] } });
  expect(KINDS).toContain(d.kind);
  expect(d.size).toBeLessThanOrEqual(200);
  expect(d.moons).toBe(0);
  expect(() => createPlanet(specOf({ ...d, size: 24 })).frame(0)).not.toThrow();
  const own = initialDoc();
  expect(normalize(JSON.parse(JSON.stringify(own)))).toEqual(own);
});

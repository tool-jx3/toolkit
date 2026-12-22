/** 紋章產生器：分割的面積、圖案的位置、顏色規則、隨機、讀回壞資料 */
import { describe, expect, it } from 'vitest';
import { pictureSvg } from '@/core/vector';
import { crestPicture, partitionPath, spots } from '@/tools/crest-maker/art';
import {
  type CrestDoc,
  initialDoc,
  newCharge,
  normalize,
  ORDINARIES,
  PARTITIONS,
  PLACES,
  SHIELDS,
} from '@/tools/crest-maker/model';
import { randomCrest, ruleIssues, describe as say } from '@/tools/crest-maker/rules';

/** 路徑蓋住（10～390, 10～470）的比例：每 4 px 取一點，用多邊形的射線法 */
function covered(d: string): number {
  const polys = d
    .split('Z')
    .filter(Boolean)
    .map((p) =>
      p
        .slice(1)
        .split('L')
        .map((q) => q.split(' ').map(Number) as [number, number]),
    );
  let hit = 0;
  let all = 0;
  for (let x = 12; x < 390; x += 4)
    for (let y = 12; y < 470; y += 4) {
      all++;
      let on = false;
      for (const p of polys)
        for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
          const [xi, yi] = p[i]!;
          const [xj, yj] = p[j]!;
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) on = !on;
        }
      if (on) hit++;
    }
  return hit / all;
}

describe('盾', () => {
  it('每一種分割，第二個顏色都蓋住一部分但不是全部', () => {
    for (const p of PARTITIONS)
      for (const n of [4, 7, 12]) {
        const d = partitionPath(p, 210, n);
        if (p === 'plain') expect(d).toBe('');
        else {
          const k = covered(d);
          expect(k, `${p} ${n}`).toBeGreaterThan(0.25);
          expect(k, `${p} ${n}`).toBeLessThan(0.72);
        }
      }
    expect(covered(partitionPath('perPale', 210, 6))).toBeCloseTo(0.5, 1);
    expect(covered(partitionPath('chequy', 210, 8))).toBeCloseTo(0.5, 1);
  });
  it('圖案有幾個就有幾個位置，而且在盾的框裡', () => {
    for (const place of PLACES)
      for (let n = 1; n <= 8; n++) {
        const at = spots(place, n, 210);
        expect(at).toHaveLength(n);
        for (const s of at) {
          expect(s.x).toBeGreaterThan(10);
          expect(s.x).toBeLessThan(390);
          expect(s.y).toBeGreaterThan(10);
          expect(s.y).toBeLessThan(470);
        }
      }
  });
  it('每一種盾、分割、條帶都寫得成 SVG，沒有 NaN', () => {
    const base = initialDoc();
    const all: CrestDoc[] = [
      ...SHIELDS.map((shield) => ({ ...base, shield })),
      ...PARTITIONS.map((partition) => ({ ...base, partition, field: 'vair' as const })),
      ...ORDINARIES.map((ordinary) => ({ ...base, ordinary, ordinaryTincture: 'ermine' as const })),
      { ...base, crown: 'imperial', side: 'laurel', motto: 'Per aspera' },
      { ...base, crown: 'mural', side: 'swords', motto: '' },
      { ...base, crown: 'coronet', outline: 0, shine: false },
    ];
    for (const d of all) expect(pictureSvg(crestPicture(d))).not.toMatch(/NaN|undefined|Infinity/);
  });
});

describe('顏色規則', () => {
  const base: CrestDoc = {
    ...initialDoc(),
    partition: 'plain',
    ordinary: 'none',
    charges: [newCharge({ tincture: 'or' })],
  };
  it('金屬不疊金屬、深色不疊深色；毛皮都可以；一深一淺的底都可以', () => {
    expect(ruleIssues({ ...base, field: 'azure' })).toEqual([]);
    expect(ruleIssues({ ...base, field: 'argent' })).toHaveLength(1);
    expect(ruleIssues({ ...base, field: 'ermine' })).toEqual([]);
    expect(ruleIssues({ ...base, partition: 'perPale', field: 'argent', field2: 'gules' })).toEqual(
      [],
    );
    expect(
      ruleIssues({ ...base, field: 'azure', ordinary: 'fess', ordinaryTincture: 'gules' })[0],
    ).toContain('橫帶（紅）');
  });
  it('壓在條帶上的圖案和條帶比，不和底比', () => {
    const on: CrestDoc = { ...base, field: 'azure', ordinary: 'fess', ordinaryTincture: 'argent' };
    expect(ruleIssues(on)).toHaveLength(1);
    expect(ruleIssues({ ...on, charges: [newCharge({ tincture: 'gules' })] })).toEqual([]);
  });
});

describe('隨機一面', () => {
  it('同一個種子同一面；3000 面都符合顏色規則', () => {
    const base = initialDoc();
    expect(randomCrest(base, 42)).toEqual(randomCrest(base, 42));
    const seen = new Set<string>();
    for (let i = 1; i <= 3000; i++) {
      const d = randomCrest(base, i, true);
      expect(ruleIssues(d), `種子 ${i}`).toEqual([]);
      expect(normalize(d)).toEqual(d);
      seen.add(say(d));
    }
    expect(seen.size).toBeGreaterThan(2300);
  });
  it('盾外的東西沿用', () => {
    const base: CrestDoc = { ...initialDoc(), motto: '守望', crown: 'mural', shield: 'kite' };
    expect(randomCrest(base, 5)).toMatchObject({ motto: '守望', crown: 'mural', shield: 'kite' });
  });
});

it('文字說明', () => {
  expect(say(initialDoc())).toBe(
    '熨斗盾；左右對分，藍與黑；銀色人字帶；三個金色渡鴉；格言「長夜將盡」。',
  );
});

it('讀回壞資料', () => {
  expect(normalize(null)).toMatchObject({ shield: 'heater' });
  const d = normalize({
    shield: 'x',
    stripes: 999,
    charges: [{ id: 'a', count: 99, tincture: 'ermine', emblem: 'nope' }, { id: 'a' }, 3, 4, 5, 6],
  });
  expect(d.stripes).toBe(12);
  expect(d.charges).toHaveLength(4);
  expect(new Set(d.charges.map((c) => c.id)).size).toBe(4);
  expect(d.charges[0]).toMatchObject({ count: 8, tincture: 'or', emblem: 'star5' });
});

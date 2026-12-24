import { describe, expect, it } from 'vitest';
import * as D from '@/tools/sewing-pattern/design';
import { draftOf } from '@/tools/sewing-pattern/draft';
import { areaOf, crossesItself, lengthOf } from '@/tools/sewing-pattern/geom';
import { edgeOf, finishedChain, outlineOf } from '@/tools/sewing-pattern/pattern';
import { SIZES, WHOS, type Who } from '@/tools/sewing-pattern/sizes';

/** 每一種選項至少出現一次的一組衣服 */
function designs(): D.Design[] {
  const out: D.Design[] = [];
  const add = (p: Partial<D.Design>) => out.push(D.settle({ ...D.BASE, ...p }));
  for (const collar of D.COLLARS)
    for (const open of D.OPEN_FOR[collar])
      for (const neck of D.NECK_FOR[collar]) add({ collar, open, neck, sleeve: 'plain' });
  for (const chest of D.CHESTS)
    for (const open of D.OPENS)
      add({
        chest,
        open,
        collar: 'none',
        neckWide: 40,
        neckDeep: 30,
        fit: 'loose',
        ease: 40,
        long: 30,
        flare: 50,
      });
  for (const sleeve of D.SLEEVES)
    for (const cuff of D.CUFFS)
      for (const sleeveLong of [15, 60, 100])
        add({ sleeve, cuff, sleeveLong, capFull: 250, cuffFull: 260 });
  for (const skirt of D.SKIRTS)
    for (const fit of D.FITS) {
      add({ skirt, fit, ease: D.EASE[fit], open: 'back', collar: 'none', skirtFull: 0 });
      add({
        skirt,
        fit,
        ease: D.EASE[fit],
        open: 'front',
        collar: 'shirt',
        skirtFull: 999,
        skirtLong: 95,
      });
    }
  for (const fit of D.FITS)
    for (const long of [-15, 0, 60, 100]) add({ fit, ease: D.EASE[fit], long, flare: 100 });
  for (const waist of D.WAISTS) {
    for (const skirt of D.SKIRTS)
      for (const skirtLong of [15, 90])
        add({ kind: 'skirt', skirt, waist, skirtLong, skirtFull: 0 });
    for (const legs of D.LEGS)
      for (const legLong of [32, 60, 104]) add({ kind: 'pants', legs, waist, legLong });
  }
  for (const capeNeck of D.CAPE_NECKS)
    for (const capeFull of [40, 75, 100])
      for (const capeLong of [15, 60, 100]) add({ kind: 'cape', capeNeck, capeFull, capeLong });
  return out;
}
const all = designs();
const label = (d: D.Design) =>
  JSON.stringify(
    Object.fromEntries(Object.entries(d).filter(([k, v]) => D.BASE[k as keyof D.Design] !== v)),
  );

describe('服裝紙型：每一種身體、尺寸、樣式', () => {
  it.each(WHOS.map((w) => [w]))(
    '%s：縫在一起的邊一樣長、外框不交叉',
    (who: Who) => {
      const bad = new Set<string>();
      for (const size of SIZES[who])
        for (const d of all) {
          const at = `${who} ${size.id} ${label(d)}`;
          const v = draftOf(d, who, size.m);
          const find = (id: string) => v.cores.find((k) => k.id === id)!;
          for (const s of v.seams) {
            const [a, b] = [finishedChain(find, s.a), finishedChain(find, s.b)];
            if (!(Math.abs(a - b) < Math.max(0.05 * v.s, 0.02)))
              bad.add(`${at} ${s.id} ${a.toFixed(2)}≠${b.toFixed(2)}`);
          }
          for (const p of [...v.cores, ...v.pieces]) {
            const l = outlineOf(p.edges);
            if (l.some((q) => !Number.isFinite(q[0] + q[1]))) bad.add(`${at} ${p.id} 不是數字`);
            else if (areaOf(l) <= 0) bad.add(`${at} ${p.id} 面積 ${areaOf(l).toFixed(1)}`);
            else if (crossesItself(l)) bad.add(`${at} ${p.id} 交叉 ${'from' in p}`);
          }
          for (const p of v.pieces)
            for (const [name, from] of Object.entries(p.from)) {
              const [core, edge] = from.split('.') as [string, string];
              const [x, y] = [
                lengthOf(edgeOf(p, name).pts),
                lengthOf(edgeOf(find(core), edge).pts),
              ];
              if (Math.abs(x - y) > 0.01)
                bad.add(`${at} ${p.id}.${name} ${x.toFixed(2)}≠${y.toFixed(2)}`);
            }
        }
      expect([...bad].length ? [bad.size, ...[...bad].slice(0, 25)] : []).toEqual([]);
    },
    120000,
  );
});

/** 復古花紋桌布（docs/refactor/specs/toile-maker.md）：存檔、範本、題材、花紋排得滿又接得起來、星星不擋主角 */
import { describe, expect, it } from 'vitest';
import { findArt } from '@/core/artlib/arts';
import { findPrint, PRINTS } from '@/core/artlib/prints';
import { makePlan, type Plan, type Shape } from '@/tools/toile-maker/layout';
import * as m from '@/tools/toile-maker/model';
import { PART_SET_IDS, PART_SETS, partSet, partSetOf, rankOf } from '@/tools/toile-maker/parts';

const doc = (o: Partial<m.ToileDoc> = {}): m.ToileDoc => ({ ...m.initialDoc(), ...o });
/** 橢圓的外形：不用真的圖也能排 */
const shapeOf = (id: string): Shape | undefined => {
  const p = findPrint(id);
  const [w, h] = p ? [p.w, p.h] : id.startsWith('own:') ? [300, 500] : [0, 0];
  if (!w) return undefined;
  const n = 24;
  const data = Uint8Array.from({ length: n * n }, (_, i) => {
    const x = ((i % n) + 0.5) / n - 0.5;
    const y = (Math.floor(i / n) + 0.5) / n - 0.5;
    return x * x + y * y < 0.25 ? 1 : 0;
  });
  return { w, h, cols: n, rows: n, data };
};
const plan = (o: Partial<m.ToileDoc>): Plan => makePlan(doc(o), shapeOf)!;
const LAYOUTS = m.LAYOUT_IDS.filter((l) => l !== 'none');

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }])('壞資料 %j 也能用', (bad) => {
    const first = m.initialDoc();
    for (const raw of [bad, Object.fromEntries(Object.keys(first).map((k) => [k, bad]))]) {
      const d = m.normalize(raw);
      expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
      expect(() => makePlan(d, shapeOf)).not.toThrow();
    }
  });
  it('認不得的圖、沒有附上的自己的圖都拿掉；同樣代號的主角重新編號', () => {
    const own = { id: 'a'.repeat(16), name: '莉可', width: 300, height: 500 };
    const d = m.normalize({
      own: [own],
      parts: ['print:stag', 'print:nope', 'violin', `own:${own.id}`, 'own:gone', 'print:stag'],
      items: [
        { id: 'i1', art: 'print:dragon' },
        { id: 'i1', art: 'violin' },
        { id: 'i9', art: 'nope' },
      ],
    });
    expect(d.parts).toEqual(['print:stag', `own:${own.id}`]);
    expect(d.items.map((i) => [i.id, i.art])).toEqual([
      ['i1', 'print:dragon'],
      ['i2', 'violin'],
    ]);
    expect(m.imageIds(d)).toEqual([own.id]);
  });
});

describe('範本與題材', () => {
  it('20 個範本套用後認得出來，也都有小圖；尺寸、文字、自己的圖不動', () => {
    expect(m.PRESETS).toHaveLength(20);
    expect(new Set(m.PRESETS.map((p) => p.name)).size).toBe(20);
    const thumbs = Object.keys(import.meta.glob('../../src/tools/toile-maker/thumbs/*.webp'));
    expect(thumbs).toHaveLength(20);
    const image = { id: 'b'.repeat(16), name: '自己', width: 200, height: 400 };
    for (const p of m.PRESETS) {
      expect(thumbs).toContain(`../../src/tools/toile-maker/thumbs/${p.id}.webp`);
      const d = doc({ size: 'room', text: '別動我' });
      m.applyPreset(d, p.id);
      expect(m.presetOf(d), p.id).toBe(p.id);
      expect([d.size, d.text]).toEqual(['room', '別動我']);
      expect(m.normalize(d)).toEqual(d);
      expect(m.presetOf({ ...d, wear: d.wear + 1 })).toBe('custom');
      for (const i of d.items) expect(findArt(i.art), `${p.id} ${i.art}`).toBeTruthy();
      m.addItem(d, { image });
      const kept = structuredClone(d.items);
      m.applyPreset(d, m.PRESETS[1]!.id);
      expect(d.items).toEqual(kept);
    }
  });
  it('每種題材的圖都有，主圖、小圖、枝葉都有；挑得出是哪一種', () => {
    for (const id of PART_SET_IDS) {
      const list = partSet(id);
      expect(list.length, id).toBe(new Set(PART_SETS[id][1]).size);
      for (const v of PART_SETS[id][1]) expect(findPrint(v), v).toBeTruthy();
      expect(list.filter((v) => rankOf(v) === 'filler').length, id).toBeGreaterThanOrEqual(5);
      expect(list.filter((v) => rankOf(v) !== 'filler').length, id).toBeGreaterThanOrEqual(6);
      expect(partSetOf(list)).toBe(id);
      expect(partSetOf([...list, 'own:x'])).toBe(id);
      expect(partSetOf(list.slice(1))).toBe('custom');
    }
  });
  it('隨機配一套：同一份結果一樣，尺寸、文字、主角的位置不動', () => {
    const d = doc({ size: 'square', text: '別動我' });
    const at = d.items.map((i) => [i.art, i.x, i.y, i.size]);
    for (let i = 0; i < 40; i++) {
      const same = structuredClone(d);
      m.shuffle(d);
      m.shuffle(same);
      expect(same).toEqual(d);
      expect(m.normalize(d)).toEqual(d);
      expect([d.size, d.text]).toEqual(['square', '別動我']);
      expect(d.items.map((q) => [q.art, q.x, q.y, q.size])).toEqual(at);
      expect(d.layout).not.toBe('none');
    }
  });
  it('現成的配色認得出來', () => {
    for (const [name] of m.INKS) {
      const d = doc();
      m.applyInks(d, name);
      expect(m.inksOf(d)).toBe(name);
    }
    expect(m.inksOf({ ...doc(), ink: '#010203' })).toBe('custom');
  });
});

describe('花紋', () => {
  it('每種排法配每種題材都排得出來；同一份設定結果一樣，換種子就不同', () => {
    for (const layout of LAYOUTS)
      for (const id of PART_SET_IDS) {
        const o = { layout, parts: partSet(id) };
        const p = plan(o);
        expect(p.pieces.length, `${layout} ${id}`).toBeGreaterThan(8);
        for (const q of p.pieces) {
          expect([q.x, q.y, q.w, q.h].every(Number.isFinite)).toBe(true);
          expect(q.w * q.h).toBeGreaterThan(100);
        }
      }
    for (const layout of LAYOUTS) {
      expect(plan({ layout })).toEqual(plan({ layout }));
      expect(plan({ layout, seed: 2 })).not.toEqual(plan({ layout, seed: 1 }));
    }
  });
  it('藤蔓的頭尾接得起來：走完一塊剛好回到同樣的左右位置', () => {
    for (const layout of LAYOUTS)
      for (const vine of m.VINE_IDS) {
        const p = plan({ layout, vine });
        if (vine === 'none') expect(p.strands).toEqual([]);
        for (const s of p.strands) {
          const a = s.points[0]!;
          const b = s.points.at(-1)!;
          expect(b[0] - a[0], layout).toBeCloseTo(0);
          expect(b[1] - a[1], layout).toBeCloseTo(p.h);
        }
      }
  });
  it('密度越高塞得越滿；0 只留主圖', () => {
    const count = (density: number) => plan({ density }).pieces.length;
    expect(count(0)).toBeLessThan(count(40));
    expect(count(40)).toBeLessThan(count(100));
    expect(plan({ density: 0 }).pieces.every((p) => p.kind === 'major')).toBe(true);
  });
  it('畫框中間一定放一張圖，而且不是畫框', () => {
    for (const seed of [1, 2, 3, 4]) {
      const p = plan({ layout: 'medallion', parts: partSet('rococo'), seed });
      const frames = p.pieces.filter((q) => findPrint(q.art)?.window);
      expect(frames.length).toBeGreaterThan(0);
      for (const f of frames) {
        expect(f.inside).toBeTruthy();
        expect(findPrint(f.inside!)?.window).toBeUndefined();
      }
    }
  });
  it('只挑一張、只挑枝葉、一張都沒挑、圖還沒下載好都不會壞；自己的圖一定用到', () => {
    for (const layout of LAYOUTS) {
      for (const parts of [['print:stag'], ['print:leaf-ivy'], ['print:droprose'], ['own:me']])
        expect(plan({ layout, parts })?.pieces.length, `${layout} ${parts}`).toBeGreaterThan(0);
      if (layout !== 'stripe') expect(makePlan(doc({ layout, parts: [] }), shapeOf)).toBeNull();
      expect(makePlan(doc({ layout }), () => undefined)).toBeNull();
      const mine = plan({ layout, parts: [...partSet('rose').slice(0, 6), 'own:me'] });
      expect(
        mine.pieces.some((p) => p.art === 'own:me' || p.inside === 'own:me'),
        layout,
      ).toBe(true);
    }
    expect(makePlan(doc({ layout: 'none' }), shapeOf)).toBeNull();
  });
  it('只下載到一部分的圖也排得出來', () => {
    for (const layout of LAYOUTS)
      for (const id of PART_SET_IDS)
        for (let n = 1; n < 6; n++) {
          const have = m
            .usedParts(doc({ layout, parts: partSet(id) }))
            .filter((_, i) => i % 6 === n);
          const p = makePlan(doc({ layout, parts: partSet(id) }), (v) =>
            have.includes(v) ? shapeOf(v) : undefined,
          );
          if (have.length) expect(p?.pieces.length, `${layout} ${id}`).toBeGreaterThan(0);
        }
  });
  it('直條一定有花綵', () => {
    expect(m.usedParts(doc({ layout: 'stripe' })).some((v) => rankOf(v) === 'drop')).toBe(true);
    expect(m.artIds(doc({ layout: 'none', items: [] }))).toEqual([]);
  });
});

describe('星星', () => {
  it('每種放法都是要的顆數、都在畫面裡；散落的不壓在主角中間', () => {
    for (const starMode of Object.keys(m.STAR_MODES) as m.StarMode[])
      for (const size of m.SIZE_IDS) {
        const d = doc({ starMode, size, starCount: 20 });
        const stars = m.scatterStars(d);
        expect(stars, `${starMode} ${size}`).toHaveLength(20);
        for (const s of stars) {
          expect(s.x).toBeGreaterThanOrEqual(0);
          expect(s.x).toBeLessThanOrEqual(1000);
          expect(s.y).toBeLessThanOrEqual(1000);
          expect(s.size).toBeGreaterThan(1);
          expect(d.starShapes).toContain(s.shape);
        }
        expect(m.scatterStars(d)).toEqual(stars);
        if (starMode !== 'scatter') continue;
        const [w, h] = m.sizeOf(d);
        const hero = d.items[0]!;
        const near = (hero.size / 100) * Math.min(w, h) * 0.3;
        for (const s of stars)
          expect(
            Math.hypot(((s.x - hero.x) * w) / 1000, ((s.y - hero.y) * h) / 1000),
          ).toBeGreaterThan(near * 0.97);
      }
  });
  it('主角最多 12 個，代號不重複', () => {
    const d = doc({ items: [] });
    for (let i = 0; i < 20; i++) m.addItem(d, { art: PRINTS[i]!.id });
    expect(d.items).toHaveLength(m.MAX_ITEMS);
    expect(new Set(d.items.map((i) => i.id)).size).toBe(m.MAX_ITEMS);
    expect(m.normalize(d)).toEqual(d);
  });
});

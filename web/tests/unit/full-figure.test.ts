import { describe, expect, it } from 'vitest';
import type { Shape } from '@/core/vector';
import { figureLayers, figurePicture, placer, type Wear } from '@/tools/full-figure/art';
import { BODIES, BODY } from '@/tools/full-figure/body';
import { BOTTOMS } from '@/tools/full-figure/bottoms';
import { contentBox, faceSet, psdLayers, withFace } from '@/tools/full-figure/exporting';
import { BELTS, GLOVES, HAIR_LENGTHS, PACKS } from '@/tools/full-figure/extras';
import { fits } from '@/tools/full-figure/fits';
import { ITEMS } from '@/tools/full-figure/items';
import {
  initialDoc,
  LOCKS,
  makeStyle,
  makeWear,
  normalize,
  rollCharacter,
  sampleCharacter,
} from '@/tools/full-figure/model';
import { OUTERS } from '@/tools/full-figure/outers';
import { ARMS, LEGS, PALMS } from '@/tools/full-figure/pose';
import {
  EXPRESSIONS,
  HEAD_COLORS,
  HEADS,
  OUTFITS,
  SAMPLES,
  WARDROBES,
  WEAR_COLORS,
} from '@/tools/full-figure/presets';
import { SHOES, SOCKS } from '@/tools/full-figure/shoes';
import { TOPS } from '@/tools/full-figure/tops';

const base = sampleCharacter(0);
/** 找出座標壞掉的形狀（NaN、undefined、算錯的大數字） */
function broken(items: readonly Shape[]): string[] {
  return items.flatMap((s) => {
    const own = JSON.stringify(s, (k, v) => (k === 'items' ? undefined : v));
    const bad =
      /NaN|undefined|Infinity|null/.test(own) ||
      ('d' in s && !/^M/.test(s.d)) ||
      ('fill' in s && s.fill === '#NaNNaNNaN');
    return [...(bad ? [own.slice(0, 200)] : []), ...(s.type === 'group' ? broken(s.items) : [])];
  });
}
const check = (over: Partial<Wear>): string[] =>
  broken(figureLayers({ ...base, wear: makeWear(over) }).flatMap((l) => l.items));

describe('全身立繪的零件', () => {
  const lists: { [K in keyof Wear]?: readonly Wear[K][] } = {
    top: TOPS,
    bottom: BOTTOMS,
    outer: OUTERS,
    shoes: SHOES,
    socks: SOCKS,
    belt: BELTS,
    gloves: GLOVES,
    pack: PACKS,
    hairLength: HAIR_LENGTHS,
    itemR: ITEMS,
    armL: ARMS,
    armR: ARMS,
    palmL: PALMS,
    legs: LEGS,
  };
  it.each(BODIES)('每一種零件在「%s」都畫得出來', (body) => {
    for (const [k, list] of Object.entries(lists))
      for (const v of list as readonly string[])
        expect(check({ body, armR: 'hold', [k]: v }), `${k} ${v}`).toEqual([]);
  });
  it('清單沒有重複', () => {
    for (const list of [
      ...Object.values(lists),
      OUTFITS.map((o) => o.id),
      SAMPLES.map((s) => s.name),
    ])
      expect(new Set(list as string[]).size).toBe(list.length);
  });
  it('配色都是完整的色碼', () => {
    for (const p of HEADS)
      for (const k of HEAD_COLORS) expect(p.colors[k], `${p.id} ${k}`).toMatch(/^#[0-9a-f]{6}$/);
    for (const p of WARDROBES)
      for (const k of WEAR_COLORS) expect(p.colors[k], `${p.id} ${k}`).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('整套衣服的配色與範例用到的都找得到', () => {
    const wardrobes = WARDROBES.map((p) => p.id);
    for (const o of OUTFITS) for (const p of o.palettes) expect(wardrobes).toContain(p);
    for (const s of SAMPLES) {
      expect(wardrobes).toContain(s.clothes);
      expect(HEADS.map((p) => p.id)).toContain(s.head);
      expect(OUTFITS.map((o) => o.id)).toContain(s.outfit);
    }
  });
});

describe('哪一種體型能穿什麼', () => {
  it('少年少女與小孩換成日常的衣服，不管怎麼給', () => {
    for (const body of ['teen', 'child'] as const) {
      for (const top of [
        'bare',
        'crop',
        'halter',
        'corset',
        'wraps',
        'bodysuit',
        'offshoulder',
      ] as const) {
        expect(fits(makeWear({ body, top })).top).not.toBe(top);
        /* 直接畫也一樣 */
        expect(figureLayers({ ...base, wear: makeWear({ body, top }) })).toEqual(
          figureLayers({ ...base, wear: fits(makeWear({ body, top })) }),
        );
      }
      const w = fits(makeWear({ body, bottom: 'hotpants', socks: 'fishnet', itemL: 'glass' }));
      expect([w.bottom, w.socks, w.itemL]).toEqual(['shorts', 'tights', 'cup']);
    }
  });
  it('打赤膊只有男性、魁梧', () => {
    const can = BODIES.filter((body) => fits(makeWear({ body, top: 'bare' })).top === 'bare');
    expect(can).toEqual(['man', 'big']);
  });
  it('讀專案檔時也會換掉', () => {
    const d = initialDoc();
    d.now.wear = makeWear({ body: 'child', top: 'bare', bottom: 'tight' });
    expect(normalize(d).now.wear).toMatchObject({ top: 'tank', bottom: 'pleated' });
  });
});

describe('構圖與匯出', () => {
  it('全身放大時腳底不動', () => {
    const sole = BODY.woman.sole;
    const at = (zoom: number) => {
      const s = placer('full', 'woman', { zoom, x: 0, y: 0, mirror: false }).put([]);
      return s.type === 'group' ? s.y! + sole * s.scale! : 0;
    };
    expect(at(150)).toBeCloseTo(at(100));
    expect(at(60)).toBeCloseTo(at(100));
  });
  it('矮的體型圖比較矮，三種構圖都有東西', () => {
    const h = (body: 'child' | 'tall') =>
      figurePicture({ ...base, wear: makeWear({ body }) }, 'full', makeStyle()).height;
    expect(h('child')).toBeLessThan(h('tall'));
    for (const v of ['full', 'half', 'bust'] as const)
      expect(figurePicture(base, v, makeStyle()).items.length).toBeGreaterThan(0);
  });
  it('白邊、影子、底色', () => {
    const plain = figurePicture(base, 'full', makeStyle());
    expect(plain.background).toBeUndefined();
    const s = makeStyle({ clear: false, back: '#123456', edge: 20, shadow: true });
    expect(figurePicture(base, 'full', s).background).toBe('#123456');
    expect(
      psdLayers(base, s)
        .map((l) => l.name)
        .slice(0, 2),
    ).toEqual(['影子', '白邊']);
  });
  it('差分只換表情，疤留著；檔名是「名字_表情」', () => {
    const c = { ...base, name: '阿吉', look: { ...base.look, marks: ['scar' as const] } };
    const angry = withFace(c, 'cry');
    expect(angry.look.marks).toEqual(expect.arrayContaining(['scar', 'tears']));
    expect({ ...angry.look, eyeL: 0, eyeR: 0, brow: 0, mouth: 0, marks: 0 }).toEqual({
      ...c.look,
      eyeL: 0,
      eyeR: 0,
      brow: 0,
      mouth: 0,
      marks: 0,
    });
    expect(withFace(c, 'own')).toEqual(c);
    const set = faceSet({ now: c, style: makeStyle(), faces: ['angry', 'own'] }, 'bust');
    expect(set.map((p) => p.name)).toEqual(['阿吉_平常', '阿吉_生氣']);
    expect(EXPRESSIONS).toHaveLength(16);
  });
  it('PSD 的圖層都有名字、沒有重複', () => {
    for (const [i] of SAMPLES.entries()) {
      const names = psdLayers(sampleCharacter(i), makeStyle()).map((l) => l.name);
      expect(new Set(names).size).toBe(names.length);
      expect(names).toContain('上衣');
    }
  });
  it('找出一層裡有東西的範圍', () => {
    const data = new Uint8ClampedArray(10 * 8 * 4);
    expect(contentBox(data, 10, 8)).toBeNull();
    data[(3 * 10 + 2) * 4 + 3] = 255;
    data[(5 * 10 + 7) * 4 + 3] = 1;
    expect(contentBox(data, 10, 8)).toEqual({ x: 2, y: 3, w: 6, h: 3 });
  });
});

describe('隨機與讀回', () => {
  it('同一個種子一樣，不同的不一樣，都畫得出來', () => {
    expect(rollCharacter('a')).toEqual(rollCharacter('a'));
    expect(rollCharacter('a')).not.toEqual(rollCharacter('b'));
    for (let i = 0; i < 60; i++) {
      const c = rollCharacter(i);
      expect(broken(figureLayers(c).flatMap((l) => l.items)), `種子 ${i}`).toEqual([]);
      expect(c.wear).toEqual(fits(c.wear));
      expect(c.wear.armL === 'cross').toBe(c.wear.armR === 'cross');
    }
  });
  it('全部鎖住就不變；鎖一種只留那一種', () => {
    const now = { ...sampleCharacter(2), name: '自己取的' };
    expect(rollCharacter(7, { now, locks: LOCKS })).toEqual(now);
    const r = rollCharacter(7, { now, locks: ['clothes'] });
    expect(r.wear.top).toBe(now.wear.top);
    expect(r.wear.outer).toBe(now.wear.outer);
    expect(r.look).not.toEqual(now.look);
    /* 範例的名字不跟著 */
    expect(rollCharacter(7, { now: sampleCharacter(2), locks: [] }).name).toBe('');
  });
  it('存了讀回來一樣；壞的資料整理成可以用的', () => {
    const d = initialDoc();
    d.now = rollCharacter('存');
    d.kept = SAMPLES.map((_, i) => sampleCharacter(i));
    d.faces = ['own', 'dizzy'];
    d.style = makeStyle({ clear: false, edge: 12, zoom: 140, x: -30, mirror: true });
    d.locks = ['body', 'pose'];
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    const bad = normalize({
      now: {
        look: { bangs: 'x', marks: 'y' },
        wear: { top: 5, body: null },
        colors: { skin: 'red' },
      },
      style: { zoom: 9999 },
      kept: 3,
      locks: ['x'],
      faces: ['x', 'own'],
    });
    expect(bad.now.wear.top).toBe('tee');
    expect(bad.now.colors.skin).toBe(base.colors.skin);
    expect(bad.style.zoom).toBe(200);
    expect([bad.kept, bad.locks, bad.faces]).toEqual([[], [], ['own']]);
    expect(broken(figureLayers(bad.now).flatMap((l) => l.items))).toEqual([]);
  });
});

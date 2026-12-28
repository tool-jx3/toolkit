/** 角色閃卡的閃膜：舊存檔、範圍、每一層的設定 */
import { describe, expect, it } from 'vitest';
import { CARD_H, CARD_W, imageBox } from '@/tools/holo-card/art';
import { glazeLayer, stopsOf } from '@/tools/holo-card/foil';
import { foilGlaze } from '@/tools/holo-card/glaze';
import {
  FOILS,
  type FoilLayer,
  HUES,
  imageIds,
  initialDoc,
  MATERIALS,
  MAX_LAYERS,
  newLayer,
  normalize,
  ROOMS,
  SCOPES,
} from '@/tools/holo-card/model';
import { PRESETS } from '@/tools/holo-card/presets';
import { hexRgb, markShapes, pickOf, toneOf, wordSize } from '@/tools/holo-card/region';

const without = (d: object, ...keys: string[]) =>
  Object.fromEntries(Object.entries(d).filter(([k]) => !keys.includes(k)));

describe('舊存檔（整張卡一種閃膜）', () => {
  const old = { ...without(initialDoc(), 'layers'), foil: 'ice', hue: 'gold', area: 'art' };
  it('換成一層，設定照舊', () => {
    const d = normalize({ ...old, power: 40, size: 150, seed: 9 });
    expect(d.layers).toHaveLength(1);
    expect(d.layers[0]).toMatchObject({
      material: 'holo',
      foil: 'ice',
      hue: 'gold',
      scope: 'art',
      power: 40,
      size: 150,
      seed: 9,
      strokes: [],
    });
    expect(d.seed).toBe(9);
  });
  it('不閃的還是不閃；三種位置都認得', () => {
    expect(normalize({ ...old, foil: 'none' }).layers).toEqual([]);
    for (const area of ['all', 'art', 'frame'])
      expect(normalize({ ...old, area }).layers[0]!.scope).toBe(area);
  });
  it('換過之後再存、再讀不會變', () => {
    const d = normalize(old);
    expect(normalize(structuredClone(d))).toEqual(d);
  });
});

describe('每一層', () => {
  it('存了讀回來一樣；太多層只留前面的，同樣的編號會換掉', () => {
    const layers = Array.from({ length: 9 }, () =>
      newLayer({ id: 'same', strokes: [{ erase: true, size: 30, points: [1, 2, 3, 4] }] }),
    );
    const d = normalize({ ...initialDoc(), layers });
    expect(d.layers).toHaveLength(MAX_LAYERS);
    expect(new Set(d.layers.map((l) => l.id)).size).toBe(MAX_LAYERS);
    expect(normalize(structuredClone(d))).toEqual(d);
  });
  it('壞掉的筆畫、顏色不會留下來', () => {
    const [l] = normalize({
      layers: [
        { strokes: [{ points: [] }, null, { points: [5] }, { points: [1, 2, 3] }], picks: ['x'] },
      ],
    }).layers;
    expect(l!.strokes.map((s) => s.points)).toEqual([[1, 2]]);
    expect(l!.picks).toHaveLength(1);
  });
  it('存檔會帶著人物範圍與每一層的圖', () => {
    const ref = (id: string) => ({ id, name: id, width: 10, height: 14 });
    const d = {
      ...initialDoc(),
      image: ref('a'),
      cut: ref('b'),
      layers: [newLayer({ map: ref('c') }), newLayer()],
    };
    expect(imageIds(normalize(d) as never).filter(Boolean)).toEqual(['a', 'b', 'c']);
  });
  it('一鍵搭配每一組都是合規則的設定', () => {
    for (const p of PRESETS) {
      const layers = p.layers.map((l, i) => newLayer({ ...l, id: `p${i}` }));
      expect(normalize({ ...initialDoc(), layers }).layers, p.id).toEqual(layers);
    }
    expect(new Set(PRESETS.map((p) => p.name)).size).toBe(PRESETS.length);
  });
  it('上光的設定：每種材質、每種顏色都有五個色碼', () => {
    for (const material of MATERIALS)
      for (const hue of HUES) {
        const l = newLayer({ material, hue });
        const g = glazeLayer(l, 'x');
        expect(g.kind).toBe(MATERIALS.indexOf(material));
        expect(g.tiles).toBe(material === 'holo' ? 3 : 1);
        expect(stopsOf(l)).toHaveLength(5);
        for (const c of [...g.stops, g.tint]) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
      }
    expect(FOILS).not.toContain('none');
    expect(SCOPES.length).toBe(12);
    expect(ROOMS.length).toBe(4);
  });
});

describe('挑範圍', () => {
  const pick = (l: Partial<FoilLayer>, c: string) => {
    const v = newLayer(l);
    return pickOf(
      v,
      v.picks.map((p) => toneOf(...hexRgb(p))),
      ...hexRgb(c),
    );
  };
  it('亮的、暗的剛好相反；挑多少越大越多', () => {
    expect(pick({ scope: 'light', level: 50 }, '#ffffff')).toBe(1);
    expect(pick({ scope: 'light', level: 50 }, '#101010')).toBe(0);
    expect(pick({ scope: 'dark', level: 50 }, '#ffffff')).toBe(0);
    expect(pick({ scope: 'dark', level: 50 }, '#101010')).toBe(1);
    expect(pick({ scope: 'light', level: 80 }, '#606060')).toBeGreaterThan(
      pick({ scope: 'light', level: 40 }, '#606060'),
    );
  });
  it('挑顏色：同色的亮處和暗處都算，別的顏色不算', () => {
    const blue = { scope: 'color' as const, level: 35, picks: ['#5fa0e0'] };
    expect(pick(blue, '#5fa0e0')).toBe(1);
    expect(pick(blue, '#4a86c4')).toBeGreaterThan(0.6);
    for (const c of ['#f2c84b', '#f6d3c0', '#ffffff', '#c03030']) expect(pick(blue, c), c).toBe(0);
    expect(pick({ ...blue, picks: ['#5fa0e0', '#f2c84b'] }, '#f2c84b')).toBe(1);
  });
  it('圖案、字放在指定的地方；字再長也不會超過指定的寬', () => {
    expect(markShapes(newLayer({ scope: 'mark', x: 10, y: 20 }))[0]).toMatchObject({
      x: 10,
      y: 20,
    });
    expect(markShapes(newLayer({ scope: 'word', word: '  ' }))).toEqual([]);
    expect(markShapes(newLayer({ scope: 'art' }))).toEqual([]);
    expect(wordSize({ word: '一二三四', span: 200 })).toBe(50);
    expect(wordSize({ word: '', span: 200 })).toBeLessThanOrEqual(200);
  });
  it('去背的圖和原圖一樣比例時，放在同一個地方', () => {
    const d = { ...initialDoc(), zoom: 130, px: 20, py: -10 };
    const [a, b] = [
      imageBox(d, { width: 500, height: 700 }),
      imageBox(d, { width: 1000, height: 1400 }),
    ];
    for (const k of ['x', 'y', 'w', 'h'] as const) expect(a[k]).toBeCloseTo(b[k], 6);
    expect(a.w).toBeLessThan(CARD_W * 1.5);
    expect(a.h).toBeLessThan(CARD_H * 1.5);
  });
});

it('上光的程式可以單獨放進網頁：沒有 WebGL 時回傳 null，不會用到外面的東西', () => {
  const alone = new Function(`return (${foilGlaze.toString()})`)() as typeof foilGlaze;
  expect(alone({ getContext: () => null } as unknown as HTMLCanvasElement)).toBeNull();
});

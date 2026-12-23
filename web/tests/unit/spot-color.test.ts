/** 限定色立繪（docs/refactor/specs/spot-color.md）：存檔、分色、花紋、裝飾、範本、換尺寸 */
import { describe, expect, it } from 'vitest';
import { type Picture, pictureSvg } from '@/core/vector';
import { FIGURE_IDS, figurePicture } from '@/tools/spot-color/figure';
import { itemShapes, KIND_IDS, STYLES, stylesOf } from '@/tools/spot-color/items';
import * as m from '@/tools/spot-color/model';
import {
  INK_KEYS,
  isNight,
  PALETTES,
  paletteOf,
  rgbOf,
  toneInks,
} from '@/tools/spot-color/palettes';
import { PATTERN_IDS, tileShapes } from '@/tools/spot-color/patterns';
import { applyPreset, initialDoc, PRESETS, shuffle } from '@/tools/spot-color/presets';
import { FADES, splits, type ToneParams, tonePixels } from '@/tools/spot-color/tone';

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const svg = (p: Picture) => pictureSvg(p);
const BAD = /NaN|undefined|Infinity/;
const IMAGE = { id: 'a1', name: '我的立繪.png', width: 800, height: 2000 };

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = copy(initialDoc());
    expect(m.normalize(d)).toEqual(d);
    expect(d.items.length).toBeGreaterThan(3);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }])('壞資料 %j 也能用', (bad) => {
    const first = initialDoc();
    for (const raw of [bad, Object.fromEntries(Object.keys(first).map((k) => [k, bad]))]) {
      const d = m.normalize(raw);
      expect(m.normalize(copy(d))).toEqual(d);
      expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
    }
  });
  it('代號重複的裝飾重新編號、看不懂的丟掉、最多 60 個', () => {
    const i = m.makeItem('slab', { id: 'same' });
    const d = m.normalize({ ...initialDoc(), items: [i, i, { kind: '不存在' }, null] });
    expect(d.items).toHaveLength(2);
    expect(new Set(d.items.map((v) => v.id)).size).toBe(2);
    expect(m.normalize({ items: Array(99).fill(i) }).items).toHaveLength(m.MAX_ITEMS);
  });
});

/** 左到右由黑到白的長條，中間一塊鮮豔的橘色 */
function ramp(params: Partial<ToneParams> = {}, w = 240, h = 160) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = Math.floor((x / w) * 6) * 48;
      const hot = x > 100 && x < 124 && y > 60 && y < 90;
      data.set(hot ? [250, 150, 10, 255] : [v, v, v, 255], (y * w + x) * 4);
    }
  const inks = PALETTES[0]![1];
  tonePixels({
    data,
    width: w,
    height: h,
    unit: 1,
    inks: toneInks(inks),
    params: { ...m.BASE_TONE, fade: 'none', grain: 0, stroke: 0, pattern: 0, ...params },
    tile: null,
  });
  /** 這個顏色（差一點也算）佔多少 */
  const share = (key: (typeof INK_KEYS)[number], from = 0, to = w) => {
    const c = rgbOf(inks[key]);
    let n = 0;
    for (let y = 0; y < h; y++)
      for (let x = from; x < to; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3]! > 200 && c.every((v, k) => Math.abs(v - data[i + k]!) < 14)) n++;
      }
    return n / ((to - from) * h);
  };
  const clear = ([x0, y0, x1, y1]: readonly [number, number, number, number]) => {
    let n = 0;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) if (data[(y * w + x) * 4 + 3]! < 40) n++;
    return n / ((x1 - x0) * (y1 - y0));
  };
  return { data, share, clear };
}

describe('分色', () => {
  it('暗的一邊是深色、亮的一邊是留白，大部分的點都是配色裡的顏色', () => {
    const r = ramp({ line: 0, hot: 0 });
    expect(r.share('deep', 0, 40)).toBeGreaterThan(0.6);
    expect(r.share('paper', 200)).toBeGreaterThan(0.6);
    const all = INK_KEYS.reduce((n, k) => n + r.share(k), 0);
    expect(all).toBeGreaterThan(0.8);
  });
  it('留白越多，紙的顏色越多', () => {
    const [a, b, c] = [10, 45, 90].map((white) => ramp({ white, line: 0 }).share('paper'));
    expect(b).toBeGreaterThanOrEqual(a!);
    expect(c).toBeGreaterThan(b!);
  });
  it('鮮豔的暖色變成點綴一，關掉就沒有', () => {
    expect(ramp({ warm: 100, line: 0 }).share('gold', 104, 120)).toBeGreaterThan(0.1);
    expect(ramp({ warm: 0, line: 0 }).share('gold')).toBe(0);
  });
  it('同一個設定算兩次一樣，換種子不一樣', () => {
    const p = { stroke: 60, grain: 40, fade: 'bottom', fadeAmount: 40 } as const;
    expect(ramp(p).data).toEqual(ramp(p).data);
    expect(ramp(p).data).not.toEqual(ramp({ ...p, seed: 9 }).data);
  });
  it.each([
    ['bottom', [0, 140, 240, 160]],
    ['top', [0, 0, 240, 20]],
    ['left', [0, 0, 30, 160]],
    ['right', [210, 0, 240, 160]],
  ] as const)('%s 那一邊消失', (fade, box) => {
    const p = { fadeStyle: 'brush', fadeAmount: 60, line: 0 } as const;
    expect(ramp({ ...p, fade }).clear(box)).toBeGreaterThan(0.6);
    expect(ramp({ ...p, fade: 'none' }).clear(box)).toBe(0);
  });
  it('每一種消失的方向都算得出來', () => {
    for (const fade of Object.keys(FADES) as (keyof typeof FADES)[])
      expect(ramp({ fade, fadeAmount: 50 }).data).toHaveLength(240 * 160 * 4);
  });
  it('全透明、全白、全黑、1 × 1 的圖不會壞', () => {
    for (const [v, a, w, h] of [
      [0, 0, 40, 40],
      [255, 255, 40, 40],
      [0, 255, 40, 40],
      [90, 255, 1, 1],
    ] as const) {
      const data = new Uint8ClampedArray(w * h * 4).fill(v);
      for (let i = 3; i < data.length; i += 4) data[i] = a;
      const inks = toneInks(PALETTES[0]![1]);
      tonePixels({ data, width: w, height: h, unit: 1, inks, params: m.BASE_TONE, tile: null });
      if (!a) expect(data.every((x, i) => i % 4 !== 3 || x === 0)).toBe(true);
    }
  });
  it('門檻由小到大', () => {
    const lum = Float32Array.from({ length: 5000 }, (_, i) => ((i * 37) % 1000) / 1000);
    const s = splits(lum, new Uint8ClampedArray(20000).fill(255), 42, 45);
    expect([...s]).toEqual([...s].sort((a, b) => a - b));
  });
});

describe('配色、花紋、裝飾、人物', () => {
  it('每組配色七個色碼，留白是最亮或最暗的一端', () => {
    expect(new Set(PALETTES.map(([n]) => n)).size).toBe(PALETTES.length);
    for (const [name, inks] of PALETTES) {
      for (const k of INK_KEYS) expect(inks[k], name).toMatch(/^#[0-9a-f]{6}$/);
      expect(paletteOf(inks)).toBe(name);
      const lum = (k: (typeof INK_KEYS)[number]) => {
        const [r, g, b] = rgbOf(inks[k]);
        return r * 0.3 + g * 0.59 + b * 0.11;
      };
      if (!isNight(inks)) expect(lum('paper'), name).toBeGreaterThan(lum('main') + 40);
    }
  });
  it('每種花紋都不一樣、畫得出來', () => {
    const all = PATTERN_IDS.filter((id) => id !== 'none').map((id) =>
      svg({ width: 200, height: 200, items: tileShapes(id as Exclude<typeof id, 'none'>) }),
    );
    expect(all).toHaveLength(20);
    expect(new Set(all).size).toBe(20);
    for (const s of all) expect(s).not.toMatch(BAD);
  });
  it.each(KIND_IDS.filter((k) => k !== 'art'))('%s：每個樣子都不一樣', (kind) => {
    const inks = PALETTES[3]![1];
    const seen = new Set<string>();
    for (const style of Object.keys(stylesOf(kind))) {
      const i = m.makeItem(kind, { style, id: 'x', amount: 50 });
      const s = svg({ width: 9, height: 9, items: itemShapes(i, '#123456', inks) });
      expect(s, style).not.toMatch(BAD);
      expect(s, style).toMatch(/<(path|rect|circle|ellipse|text|line|polygon)/);
      seen.add(s);
    }
    expect(seen.size).toBe(Object.keys(STYLES[kind]).length);
  });
  it('多少、粗細拉到兩端也畫得出來', () => {
    for (const kind of KIND_IDS)
      for (const [amount, thick, w, h] of [
        [0, 20, 8, 8],
        [100, 300, 1800, 60],
      ] as const)
        for (const style of Object.keys(stylesOf(kind)).slice(0, 12)) {
          const i = m.makeItem(kind, { style, amount, thick, w, h, text: '' });
          const items = itemShapes(i, '#123456', PALETTES[0]![1]);
          expect(svg({ width: 9, height: 9, items }), `${kind} ${style}`).not.toMatch(BAD);
        }
  });
  it('六位人物都畫得出來而且不同', () => {
    const all = FIGURE_IDS.map((id) => svg(figurePicture(id)));
    expect(new Set(all).size).toBe(6);
    for (const s of all) expect(s).not.toMatch(BAD);
  });
});

describe('範本與隨機', () => {
  it('範本都不同；放上的圖、位置、尺寸、檔名不動', () => {
    const seen = new Set<string>();
    for (const p of PRESETS) {
      const d = { ...initialDoc(), image: IMAGE, name: '自己取的', size: 'wide' as const };
      const place = copy(d.place);
      applyPreset(d, p.id);
      expect(m.normalize(copy(d))).toEqual(copy(d));
      expect([d.image, d.name, d.size, d.place]).toEqual([IMAGE, '自己取的', 'wide', place]);
      seen.add(JSON.stringify([d.inks, d.pattern, d.items.map(({ id: _, ...i }) => i)]));
      expect(PALETTES.some(([n]) => n === p.palette)).toBe(true);
      expect(m.SAMPLES.some((s) => s.id === p.sample)).toBe(true);
    }
    expect(seen.size).toBe(PRESETS.length);
  });
  it('範本裡的樣子都存在（打錯會悄悄變成第一種）', () => {
    for (const p of PRESETS)
      for (const [kind, style] of p.items) expect(Object.keys(stylesOf(kind))).toContain(style);
  });
  it('隨機一百次都存得回來，圖和位置不動', () => {
    const d = { ...initialDoc(), image: IMAGE };
    const place = copy(d.place);
    const seen = new Set<string>();
    for (let n = 0; n < 100; n++) {
      shuffle(d);
      expect(m.normalize(copy(d))).toEqual(copy(d));
      seen.add(JSON.stringify(d.items.map((i) => [i.kind, i.style])));
    }
    expect(d.place).toEqual(place);
    expect(seen.size).toBeGreaterThan(80);
  });
});

describe('尺寸與位置', () => {
  it('換尺寸：裝飾的長寬比不變、還在同一個相對位置', () => {
    for (const size of m.SIZE_IDS) {
      const d = initialDoc();
      const was = copy(d.items);
      const [w0, h0] = m.sizeOf(d);
      m.resize(d, (q) => {
        q.size = size;
      });
      const [w, h] = m.sizeOf(d);
      d.items.forEach((i, n) => {
        const a = was[n]!;
        expect(i.w / i.h).toBeCloseTo(a.w / a.h, 5);
        expect(i.x / w).toBeCloseTo(a.x / w0, 5);
        expect(i.y / h).toBeCloseTo(a.y / h0, 5);
      });
    }
  });
  it('整個人放得下、靠底；裁近的時候頭頂留在畫面上面', () => {
    const d = initialDoc();
    const [w, h] = m.sizeOf(d);
    /* 圖的下半有東西，右邊三分之一是空的 */
    const box = { x: 0.1, y: 0.2, w: 0.5, h: 0.8 };
    const edges = () => {
      const k = d.place.w / IMAGE.width;
      const left = d.place.x - d.place.w / 2 + box.x * IMAGE.width * k;
      const top = d.place.y - (IMAGE.height * k) / 2 + box.y * IMAGE.height * k;
      return {
        left,
        top,
        right: left + box.w * IMAGE.width * k,
        bottom: top + box.h * IMAGE.height * k,
      };
    };
    m.fitPlace(d, IMAGE, box);
    const all = edges();
    expect((all.left + all.right) / 2).toBeCloseTo(w / 2, 3);
    expect(all.top).toBeGreaterThan(0);
    expect(all.bottom).toBeGreaterThanOrEqual(h);
    for (const shot of ['half', 'bust'] as const) {
      m.fitPlace(d, IMAGE, box, shot);
      expect(edges().top).toBeCloseTo(h * 0.07, 3);
      expect(edges().bottom).toBeGreaterThan(h * 1.2);
    }
  });
});

/** 角色圖騰徽記（docs/refactor/specs/chara-totem.md）：每種零件、存檔、隨機、範例、四種尺寸與底、提示詞 */
import { describe, expect, it } from 'vitest';
import type { GlyphOutline } from '@/core/fonts/outline';
import { frameOf, type Loops, shared } from '@/core/path/clip';
import { type Picture, pictureSvg } from '@/core/vector';
import { dropped, fitOf, handleSpots, stack } from '@/tools/chara-totem/compose';
import { areaOf, ink, TONES } from '@/tools/chara-totem/ink';
import * as m from '@/tools/chara-totem/model';
import * as N from '@/tools/chara-totem/names';
import { PALETTE_IDS, PALETTES } from '@/tools/chara-totem/palettes';
import { letterOf, placeOf, quickPicture, totemPicture } from '@/tools/chara-totem/picture';
import { promptOf } from '@/tools/chara-totem/prompt';

const style = (o: Partial<m.Style> = {}): m.Style => ({ ...m.initialDoc().style, ...o });
const area = (s: Loops) => s.reduce((n, r) => n + areaOf(r), 0);
const stackKey = (t: m.Totem, letter: Loops = []) => JSON.stringify(stack(t, letter));
const plain = (o: Parameters<typeof m.makeTotem>[0] = {}) => m.makeTotem(o);
const fills = (p: Picture) => p.items.map((s) => (s as { fill?: string }).fill);
/** 每個字都是一個直的方塊 */
const box: GlyphOutline = {
  advance: 1,
  rings: [
    [
      [0.2, -0.7],
      [0.8, -0.7],
      [0.8, 0.1],
      [0.2, 0.1],
    ],
  ],
};
const glyphs = new Map([...'灰燼魔女月'].map((c) => [c, box]));

/** 每個欄位的每個選項都換過一次 */
const FIELDS: [m.Part, string, Record<string, string>, Parameters<typeof m.makeTotem>[0]?][] = [
  ['face', 'view', N.VIEW],
  ['face', 'eye', N.EYE],
  ['face', 'brow', N.BROW],
  ['face', 'mouth', N.MOUTH],
  ['hair', 'bangs', N.BANGS],
  ['hair', 'mane', N.MANE],
  ['hair', 'streak', N.STREAK],
  ['head', 'id', N.HEAD],
  ['extra', 'id', N.EXTRA],
  ['cloth', 'id', N.CLOTH],
  ['cloth', 'hem', N.HEM],
  ['gear', 'id', N.GEAR],
  ['gear', 'place', N.PLACE, { gear: { id: 'sword' } }],
  ['back', 'id', N.BACK],
  ['back', 'mark', N.MARK],
  ['power', 'id', N.POWER],
  ['bits', 'id', N.BIT, { base: { id: 'medal' } }],
  ['base', 'id', N.BASE],
  ['base', 'motif', N.MOTIF, { base: { id: 'medal' } }],
];

describe('零件', () => {
  for (const [part, field, names, more] of FIELDS)
    it(`${part}.${field}：每一種都畫得出來、都不一樣、沒有壞掉的座標`, () => {
      for (const view of ['side', 'front'] as const) {
        const seen = new Set<string>();
        for (const id of Object.keys(names)) {
          const t = plain(more);
          t.face.view = view;
          (t[part] as Record<string, unknown>)[field] = id;
          const letter = letterOf('月', glyphs);
          for (const p of stack(t, letter))
            for (const [x, y] of p.s.flat()) {
              expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
              expect(Math.abs(x) + Math.abs(y)).toBeLessThan(3000);
            }
          seen.add(stackKey(t, letter));
        }
        expect(seen.size).toBe(Object.keys(names).length);
      }
    });

  it('零件夠多，名字不重複', () => {
    const count = (o: object) => Object.keys(o).length;
    expect(count(N.GEAR)).toBeGreaterThanOrEqual(33);
    expect(count(N.HEAD) + count(N.EXTRA)).toBeGreaterThanOrEqual(30);
    expect(count(N.CLOTH)).toBeGreaterThanOrEqual(16);
    for (const [, , names] of FIELDS)
      expect(new Set(Object.values(names)).size).toBe(Object.keys(names).length);
  });
});

describe('上墨', () => {
  it('四種顏色的色塊互不重疊，中間留了縫', () => {
    const { tones } = ink(stack(m.SAMPLE_TOTEMS[0]!), { line: 8, gap: 8 });
    for (const a of TONES)
      for (const b of TONES) if (a < b) expect(area(shared(tones[a], tones[b]))).toBeLessThan(6);
    for (const t of TONES) expect(area(tones[t])).toBeGreaterThan(100);
  });
  it('沒有被擋到的細筆畫留著，被切剩的碎片拿掉', () => {
    const bar = (y: number, h: number): Loops => [
      [
        [0, y],
        [60, y],
        [60, y + h],
        [0, y + h],
      ],
    ];
    const pen = { line: 8, gap: 8 };
    expect(area(ink([{ s: bar(0, 1.5), t: 'ink' }], pen).tones.ink)).toBeCloseTo(90, 0);
    const cutOff = ink(
      [
        { s: bar(0, 30), t: 'ink' },
        { s: bar(9.5, 60), t: 'a' },
      ],
      pen,
    );
    expect(area(cutOff.tones.ink)).toBe(0);
  });
  it('線與縫越寬，深色的面積不一樣', () => {
    const list = stack(m.SAMPLE_TOTEMS[1]!);
    const thin = ink(list, { line: 4, gap: 4 }).tones.ink;
    const fat = ink(list, { line: 16, gap: 16 }).tones.ink;
    expect(Math.abs(area(thin) - area(fat))).toBeGreaterThan(1000);
  });
});

describe('隨機與範例', () => {
  it('同樣的種子一樣，不同的種子不一樣', () => {
    expect(m.rollTotem(7)).toEqual(m.rollTotem(7));
    const many = Array.from({ length: 40 }, (_, i) => m.rollTotem(i));
    expect(new Set(many.map((t) => JSON.stringify(t))).size).toBe(40);
    for (const t of many) expect(m.normalize({ now: t }).now).toEqual(t);
  });
  it('鎖住的部分不換', () => {
    const now = m.SAMPLE_TOTEMS[3]!;
    for (const lock of m.LOCKS) {
      const got = m.rollTotem(99, { now, locks: [lock] });
      for (const k of m.LOCK_PARTS[lock]) expect(got[k]).toEqual(now[k]);
      const other = m.LOCKS.filter((l) => l !== lock).flatMap((l) => m.LOCK_PARTS[l]);
      expect(other.some((k) => JSON.stringify(got[k]) !== JSON.stringify(now[k]))).toBe(true);
    }
  });
  it('20 個範例：名字不重複、讀回一樣、整個都在直式海報裡', () => {
    expect(m.SAMPLE_TOTEMS.length).toBe(20);
    expect(new Set(m.SAMPLE_TOTEMS.map((t) => t.name)).size).toBe(20);
    for (const t of m.SAMPLE_TOTEMS) {
      expect(m.normalize({ now: t }).now).toEqual(t);
      const f = frameOf(stack(t).flatMap((p) => p.s));
      const fit = fitOf(t, 900, 1600);
      const top = 800 + (f.y - 275) * fit.k;
      const low = 800 + (f.y + f.h - 275) * fit.k;
      expect(top).toBeGreaterThan(0);
      expect(low).toBeLessThan(1600);
    }
  });
});

describe('存檔', () => {
  it('讀回一樣；壞資料換成預設', () => {
    const d = m.initialDoc();
    expect(m.normalize(structuredClone(d))).toEqual(d);
    expect(m.normalize(null)).toEqual(d);
    const bad = m.normalize({
      now: {
        gear: { id: '__proto__', size: 'x', x: Number.NaN },
        colors: { ink: 'red;' },
        name: 3,
      },
      style: { size: 'huge', line: 9999 },
      locks: ['face', 'nope'],
      kept: [3, m.SAMPLE_TOTEMS[0]],
    });
    expect(Object.keys(N.GEAR)).toContain(bad.now.gear.id);
    expect(Number.isFinite(bad.now.gear.x) && Number.isFinite(bad.now.gear.size)).toBe(true);
    expect(bad.now.colors.ink).toMatch(/^#[0-9a-f]{6}$/i);
    expect(Object.keys(m.SIZES)).toContain(bad.style.size);
    expect(bad.style.line).toBeLessThan(40);
    expect(bad.locks).toEqual(['face']);
    expect(bad.kept).toContainEqual(m.SAMPLE_TOTEMS[0]);
    expect(
      m.normalize({ kept: Array.from({ length: 99 }, () => m.SAMPLE_TOTEMS[0]) }).kept.length,
    ).toBe(m.MAX_KEPT);
  });
});

describe('圖', () => {
  const t = m.SAMPLE_TOTEMS[0]!;
  it('四種尺寸、三種底：快版和最後的圖一樣大', () => {
    for (const size of Object.keys(m.SIZES) as m.SizeId[])
      for (const paper of ['solid', 'sticker', 'clear'] as const) {
        const s = style({ size, paper });
        const p = totemPicture(t, s);
        const q = quickPicture(t, s);
        expect([p.width, p.height]).toEqual([m.SIZES[size].w, m.SIZES[size].h]);
        expect([q.width, q.height]).toEqual([p.width, p.height]);
        const solid = paper === 'solid' && size !== 'badge';
        expect(p.background).toBe(solid ? t.colors.paper : undefined);
        expect(pictureSvg(p)).not.toMatch(/NaN|<image|<text/);
      }
  });
  it('單色底只畫三種顏色；貼紙的邊與圓徽的底是底色、墊在最下面', () => {
    expect(fills(totemPicture(t, style()))).toEqual([t.colors.a, t.colors.b, t.colors.ink]);
    expect(fills(totemPicture(t, style({ paper: 'clear' })))).toContain(t.colors.paper);
    for (const s of [style({ paper: 'sticker' }), style({ size: 'badge' })])
      expect(fills(totemPicture(t, s))[0]).toBe(t.colors.paper);
  });
  it('名字寫在三個位置；字型沒有的字不寫、不會壞', () => {
    const base = pictureSvg(totemPicture(t, style(), glyphs));
    const seen = new Set([base]);
    for (const text of ['corner', 'bottom', 'side'] as const) {
      seen.add(pictureSvg(totemPicture(t, style({ text }), glyphs)));
      /* 放下面時圖騰會先讓位，字型載好之前就不會跳一下 */
      const bare = pictureSvg(totemPicture(t, style({ text })));
      if (text === 'bottom') expect(seen.has(bare)).toBe(false);
      else expect(bare).toBe(base);
    }
    expect(seen.size).toBe(4);
  });
  it('名字放下面時圖騰往上讓，長的底座也不會疊到名字', () => {
    for (const size of Object.keys(m.SIZES) as m.SizeId[])
      for (const x of m.SAMPLE_TOTEMS) {
        const { h, w } = m.SIZES[size];
        const f = placeOf(x, style({ size, text: 'bottom' }));
        const all = frameOf(stack(x).flatMap((p) => p.s));
        const low = f.y + (all.y + all.h - 275) * f.k;
        expect(low).toBeLessThan(h - (170 * Math.min(w, h)) / 1080);
        expect(placeOf({ ...x, name: '' }, style({ size, text: 'bottom' }))).toEqual(
          fitOf(x, w, h),
        );
      }
  });
  it('左右翻、放大', () => {
    const with2 = (o: Partial<m.Totem['frame']>) =>
      pictureSvg(totemPicture({ ...t, frame: { ...t.frame, ...o } }, style()));
    expect(new Set([with2({}), with2({ mirror: true }), with2({ zoom: 200 })]).size).toBe(3);
  });
  it('拖曳：把手放在原地，位置不變；左右翻也對', () => {
    for (const mirror of [false, true]) {
      const x = { ...m.SAMPLE_TOTEMS[5]!, frame: { zoom: 120, x: 30, y: -40, mirror } };
      x.gear = { ...x.gear, x: 24, y: -36 };
      x.base = { ...x.base, x: -18, y: 12 };
      const f = fitOf(x, 1080, 1920);
      const s = handleSpots(x, f);
      expect(dropped(x, f, 'gear', s.gear.x, s.gear.y)).toEqual({ x: 24, y: -36 });
      expect(dropped(x, f, 'base', s.base.x, s.base.y)).toEqual({ x: -18, y: 12 });
    }
  });
});

describe('配色與提示詞', () => {
  it('24 組配色不重複，主色和底色分得開', () => {
    expect(PALETTE_IDS.length).toBe(24);
    const light = (c: string) =>
      [1, 3, 5].reduce((n, i, k) => {
        const v = Number.parseInt(c.slice(i, i + 2), 16) / 255;
        const l = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        return n + l * [0.2126, 0.7152, 0.0722][k]!;
      }, 0);
    for (const id of PALETTE_IDS) {
      const { ink: a, paper: b } = PALETTES[id];
      const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number];
      expect((x + 0.05) / (y + 0.05)).toBeGreaterThan(5);
    }
    expect(new Set(PALETTE_IDS.map((p) => JSON.stringify(PALETTES[p]))).size).toBe(24);
  });
  it('提示詞寫了現在的零件；沒有選的不寫', () => {
    for (const t of m.SAMPLE_TOTEMS) {
      const text = promptOf(t, 'poster');
      expect(text).toContain(t.name);
      expect(text).toContain(N.CLOTH[t.cloth.id]);
      expect(text).toContain(t.colors.ink);
      expect(text).not.toMatch(/undefined|沒有。|、。|\n\n\n/);
      if (t.gear.id !== 'none') expect(text).toContain(N.GEAR[t.gear.id]);
      else expect(text).not.toContain('手上的東西');
    }
    expect(promptOf(plain(), 'badge')).toContain('圓形徽章');
  });
});

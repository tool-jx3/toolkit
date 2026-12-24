/** 立體冒險者棋子：底座與磁鐵洞、名字、抽角色、存檔 */
import { describe, expect, it } from 'vitest';
import { openEdges, stlOf } from '@/core/sdf';
import { BASES, GROUNDS, type Plate } from '@/tools/hero-mini/base';
import { canHold, type Hero, type MiniSpec, meshOf } from '@/tools/hero-mini/figure';
import { EMBLEMS, ITEMS, SHIELDS } from '@/tools/hero-mini/gear';
import { BEARDS, HAIRS } from '@/tools/hero-mini/head';
import { TONES } from '@/tools/hero-mini/kit';
import { initialDoc, normalize, samplePiece } from '@/tools/hero-mini/model';
import { distances } from '@/tools/hero-mini/plate';
import { POSES } from '@/tools/hero-mini/poses';
import { type Look, PALETTES, rollLook } from '@/tools/hero-mini/presets';
import { BUILDS, RACES } from '@/tools/hero-mini/races';
import { toneColors } from '@/tools/hero-mini/stage';
import * as L from '@/tools/hero-mini/strings';
import {
  BACKS,
  BELTS,
  BOTTOMS,
  GLOVES,
  HATS,
  SHOES,
  SHOULDERS,
  TOPS,
} from '@/tools/hero-mini/wear';

const plain: Hero = {
  race: 'human',
  form: 'm',
  build: 'normal',
  pose: 'stand',
  hair: 'short',
  beard: 'none',
  hat: 'none',
  top: 'tunic',
  bottom: 'pants',
  shoes: 'boots',
  gloves: 'none',
  shoulders: 'none',
  belt: 'none',
  back: 'none',
  right: 'none',
  left: 'none',
  emblem: 'none',
};
const spec = (hero: Partial<Hero>, more: Partial<MiniSpec> = {}): MiniSpec => ({
  hero: { ...plain, ...hero },
  base: { shape: 'round', ground: 'plain', size: 28, magnet: 0, depth: 2, seed: 5 },
  human: 32,
  ...more,
});
/** 粗的格子就夠看有沒有斷掉、有沒有洞 */
const check = (s: MiniSpec, cell = 0.32) => {
  const m = meshOf(s, cell);
  return { ...m.stats, open: openEdges(m.mesh), mesh: m.mesh };
};
describe('底座', () => {
  it('每一種形狀與地面；底是平的', () => {
    for (const shape of BASES)
      for (const ground of shape === 'round' ? GROUNDS : (['grass'] as const)) {
        const r = check(spec({}, { base: { ...spec({}).base, shape, ground } }));
        expect([shape, ground, r.pieces, r.open]).toEqual([shape, ground, 1, 0]);
        expect(Math.abs(r.low[1])).toBeLessThan(0.05);
      }
  });
  it('直徑照設定；身高照比例放大', () => {
    const a = check(spec({ hat: 'cap' }));
    expect(a.high[0] - a.low[0]).toBeCloseTo(28, 0);
    const b = check(spec({ hat: 'cap' }, { human: 64 }), 0.5);
    const base = 2.6;
    expect((b.high[1] - base) / (a.high[1] - base)).toBeCloseTo(2, 0);
  });
  it('磁鐵洞：挖掉的體積差不多就是磁鐵的體積', () => {
    const a = check(spec({}), 0.18);
    const b = check(spec({}, { base: { ...spec({}).base, magnet: 5, depth: 1.5 } }), 0.18);
    const hole = Math.PI * 2.5 ** 2 * 1.5;
    expect(a.volume - b.volume).toBeGreaterThan(hole * 0.85);
    expect(a.volume - b.volume).toBeLessThan(hole * 1.15);
    expect(b.pieces).toBe(1);
  });
  it('刻名字：底座會少一點點，還是一整塊', () => {
    const [cols, rows] = [60, 36];
    const on = Array.from({ length: cols * rows }, (_, i) => {
      const [x, y] = [i % cols, Math.floor(i / cols)];
      return x > 8 && x < 52 && y > 14 && y < 22 ? 255 : 0;
    });
    const d = distances(on, cols, rows);
    expect(d[18 * cols + 30]).toBeLessThan(0);
    expect(d[2 * cols + 2]).toBeGreaterThan(0);
    const plate: Plate = {
      width: 6,
      height: 3.6,
      step: 0.1,
      cols,
      rows,
      data: d.map((v) => v * 0.1),
    };
    const a = meshOf(spec({}), 0.18);
    const b = meshOf(spec({}), 0.18, plate);
    expect(b.stats.volume).not.toBeCloseTo(a.stats.volume, 0);
    expect(b.stats.pieces).toBe(1);
  });
});

describe('選項與文字', () => {
  it('每一個選項都有中文名字', () => {
    const table: [readonly string[], Record<string, string>][] = [
      [RACES, L.RACE_LABEL],
      [BUILDS, L.BUILD_LABEL],
      [HAIRS, L.HAIR_LABEL],
      [BEARDS, L.BEARD_LABEL],
      [HATS, L.HAT_LABEL],
      [TOPS, L.TOP_LABEL],
      [BOTTOMS, L.BOTTOM_LABEL],
      [SHOES, L.SHOES_LABEL],
      [GLOVES, L.GLOVES_LABEL],
      [SHOULDERS, L.SHOULDERS_LABEL],
      [BELTS, L.BELT_LABEL],
      [BACKS, L.BACK_LABEL],
      [ITEMS, L.ITEM_LABEL],
      [EMBLEMS, L.EMBLEM_LABEL],
      [BASES, L.BASE_LABEL],
      [GROUNDS, L.GROUND_LABEL],
    ];
    for (const [ids, names] of table) {
      expect(ids.filter((id) => !names[id])).toEqual([]);
      expect(new Set(ids.map((id) => names[id])).size).toBe(ids.length);
    }
    expect(new Set(POSES.map((p) => p.name)).size).toBe(POSES.length);
    expect(ITEMS).toEqual(expect.arrayContaining([...SHIELDS]));
  });
  it('兩手握的姿勢左手不能再拿', () => {
    for (const p of POSES.filter((v) => v.two)) expect(canHold(p.id, 'L')).toBe(false);
    expect(canHold('stand', 'L')).toBe(true);
  });
  it('配色只影響顏色；樹脂與銅像只有一種顏色', () => {
    const c = samplePiece(0).colors;
    const paint = toneColors(c, 'paint');
    expect(Object.keys(paint)).toHaveLength(TONES.length);
    expect(new Set(Object.values(toneColors(c, 'resin')).map((v) => v.getHex())).size).toBe(1);
    expect(PALETTES.length).toBeGreaterThanOrEqual(10);
  });
});

describe('抽角色與存檔', () => {
  const from: Look = { hero: { ...plain }, colors: samplePiece(0).colors, ground: 'plain' };
  it('同一個號碼抽到一樣的；只換其中一樣', () => {
    expect(rollLook(42, from)).toEqual(rollLook(42, from));
    const color = rollLook(9, from, 'color');
    expect(color.hero).toEqual(from.hero);
    expect(color.colors).not.toEqual(from.colors);
    const gear = rollLook(9, from, 'gear');
    expect([gear.hero.race, gear.hero.hair]).toEqual([from.hero.race, from.hero.hair]);
    expect(gear.colors).toEqual(from.colors);
  });
  it('女生一定有穿上衣', () => {
    for (let i = 0; i < 400; i++) {
      const { hero } = rollLook(i * 31 + 1, from);
      if (hero.form === 'f') expect(hero.top).not.toBe('bare');
    }
    const bad = normalize({ now: { hero: { form: 'f', top: 'bare' } } });
    expect(bad.now.hero.top).not.toBe('bare');
  });
  it('存了讀回來一樣；壞資料整理成可以用的', () => {
    const d = initialDoc();
    d.kept.push(samplePiece(3));
    d.base.magnet = 5.2;
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(normalize(null)).toEqual(initialDoc());
    const odd = normalize({
      now: { hero: { race: 'robot', pose: 'fly' } },
      base: { size: 9999 },
      human: -3,
      kept: 'x',
    });
    expect(odd.now.hero.race).toBe('human');
    expect(odd.now.hero.pose).toBe(initialDoc().now.hero.pose);
    expect([odd.base.size, odd.human, odd.kept]).toEqual([120, 20, []]);
  });
  it('STL：三角形數對得上、z 朝上', () => {
    const { mesh, high } = check(spec({}), 0.4);
    const stl = stlOf(mesh, 'hero');
    const v = new DataView(stl.buffer);
    const n = v.getUint32(80, true);
    expect(n).toBe(mesh.index.length / 3);
    expect(stl.length).toBe(84 + n * 50);
    let top = 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++)
        top = Math.max(top, v.getFloat32(84 + i * 50 + 12 + j * 12 + 8, true));
    expect(top).toBeCloseTo(high[1], 1);
  });
});

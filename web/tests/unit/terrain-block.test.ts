/** 立體地形沙盤：產生地形、雕刻、切成一層一層（表面封閉）。規格：docs/refactor/specs/terrain-block.md */
import { describe, expect, it } from 'vitest';
import { linear, paintGround, strataColors } from '@/tools/terrain-block/ground';
import {
  applyStroke,
  brushState,
  CELLS,
  dab,
  dabsBetween,
  FORMS,
  freshLand,
  generateHeight,
  type LandSettings,
  outlineMask,
  SIDE,
  type Stroke,
  sampleGrid,
} from '@/tools/terrain-block/land';
import {
  baseLayers,
  initialDoc,
  MAX_THINGS,
  normalizeDoc,
  seaHeight,
  seaLayer,
} from '@/tools/terrain-block/model';
import { PALETTES, SAMPLES, sampleDoc } from '@/tools/terrain-block/samples';
import { scatter } from '@/tools/terrain-block/scatter';
import { buildChunk, CHUNKS, type SlabInput } from '@/tools/terrain-block/slab';

const LAND: LandSettings = { form: 'valley', seed: 3, relief: 100, rough: 40, erosion: 40 };
const COLORS = {
  grass: '#6f9a45',
  sand: '#d9c08c',
  rock: '#a8906c',
  base: '#2f3640',
  snow: '#f4f7fa',
  road: '#c9a878',
};
const stroke = (s: Partial<Stroke>): Stroke => ({
  brush: 'up',
  size: 120,
  power: 60,
  soft: 60,
  path: [500, 500],
  ...s,
});

function slabInput(over: Partial<SlabInput> & { land?: LandSettings } = {}): SlabInput {
  const land = freshLand(generateHeight(over.land ?? LAND));
  return {
    height: land.height,
    ground: paintGround(land, { colors: COLORS, sea: 0.2, cover: 60, snow: 0, seed: 3 }),
    mask: null,
    layers: 24,
    strata: strataColors(COLORS, 24, 3),
    baseColor: linear(COLORS.base),
    base: 4,
    sea: 4,
    under: null,
    ...over,
  };
}

/** 每一條有方向的邊都剛好有一條反方向的（沒有破洞、沒有翻面） */
function openEdges(input: SlabInput): number {
  const ids = new Map<string, number>();
  const edges = new Map<number, number>();
  const id = (p: Float32Array, i: number) => {
    const key = `${Math.round(p[i] * 2e5)},${Math.round(p[i + 1] * 1e3)},${Math.round(p[i + 2] * 2e5)}`;
    const v = ids.get(key) ?? ids.size;
    ids.set(key, v);
    return v;
  };
  for (let cz = 0; cz < CHUNKS; cz++)
    for (let cx = 0; cx < CHUNKS; cx++) {
      const { position } = buildChunk(input, cx, cz).land;
      for (let t = 0; t < position.length; t += 9) {
        const v = [id(position, t), id(position, t + 3), id(position, t + 6)];
        if (new Set(v).size < 3) continue;
        for (let k = 0; k < 3; k++) {
          const a = v[k];
          const b = v[(k + 1) % 3];
          const key = Math.min(a, b) * 4194304 + Math.max(a, b);
          edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
        }
      }
    }
  return [...edges.values()].filter((n) => n !== 0).length;
}

describe('地形', () => {
  it('每一種地形的高度都在 0～1，同一個編號一定一樣，換編號就不一樣', () => {
    for (const form of FORMS) {
      const a = generateHeight({ ...LAND, form });
      expect(Math.min(...a), form).toBeGreaterThanOrEqual(0);
      expect(Math.max(...a), form).toBeLessThanOrEqual(1);
      expect(generateHeight({ ...LAND, form })).toEqual(a);
      const range = Math.max(...a) - Math.min(...a);
      if (form === 'flat') expect(range).toBeLessThan(1e-6);
      else {
        expect(range, form).toBeGreaterThan(0.12);
        expect(generateHeight({ ...LAND, form, seed: 4 }), form).not.toEqual(a);
      }
    }
  });
  it('起伏 0 是平的，越大高低差越大', () => {
    const range = (relief: number) => {
      const h = generateHeight({ ...LAND, relief, rough: 0, erosion: 0 });
      return Math.max(...h) - Math.min(...h);
    };
    expect(range(0)).toBeLessThan(1e-6);
    expect(range(120)).toBeGreaterThan(range(60));
  });
});

describe('雕刻', () => {
  const flat = () => freshLand(generateHeight({ ...LAND, form: 'flat' }));
  it('堆高、挖低、整平、柔化', () => {
    const land = flat();
    const at = () => sampleGrid(land.height, 0.5, 0.5);
    const start = at();
    applyStroke(land, stroke({ size: 40, soft: 100, power: 100 }));
    const high = at();
    expect(high).toBeGreaterThan(start);
    expect(sampleGrid(land.height, 0.9, 0.9)).toBeCloseTo(start, 6);
    applyStroke(land, stroke({ brush: 'soft', power: 100 }));
    expect(at()).toBeLessThan(high);
    applyStroke(land, stroke({ brush: 'down', path: [500, 500, 500, 500, 500, 500] }));
    expect(at()).toBeLessThan(start);
    /* 整平：以下筆那一點的高度為準 */
    const target = sampleGrid(land.height, 0.8, 0.5);
    applyStroke(
      land,
      stroke({ brush: 'flat', power: 100, path: [800, 500, ...Array(24).fill(500)] }),
    );
    expect(at()).toBeCloseTo(target, 3);
  });
  it('路與樹林不改高度；清空拿掉樹林', () => {
    const land = flat();
    const before = land.height.slice();
    applyStroke(land, stroke({ brush: 'forest', power: 100 }));
    expect(sampleGrid(land.grove, 0.5, 0.5)).toBeGreaterThan(0.3);
    applyStroke(land, stroke({ brush: 'clear' }));
    expect(sampleGrid(land.grove, 0.5, 0.5)).toBeLessThan(0);
    applyStroke(land, stroke({ brush: 'road', path: [200, 200] }));
    expect(sampleGrid(land.road, 0.2, 0.2)).toBeGreaterThan(0.5);
    expect(land.height).toEqual(before);
  });
  it('一邊畫一邊蓋，和整筆重做的結果相同', () => {
    for (const brush of ['up', 'soft', 'flat', 'rugged'] as const) {
      const base = generateHeight(LAND);
      const live = freshLand(base);
      const s = stroke({ brush, path: [300, 300] });
      const state = brushState(live, 0.3, 0.3);
      dab(live, s, 0.3, 0.3, state);
      for (const [x, z] of dabsBetween([300, 300], [620, 480], s.size)) {
        s.path.push(x, z);
        dab(live, s, x / 1000, z / 1000, state);
      }
      const again = freshLand(base);
      applyStroke(again, s);
      expect(again.height).toEqual(live.height);
    }
  });
});

describe('地面的顏色', () => {
  it('只重算動過的那一塊，和整張重算一樣', () => {
    const look = { colors: COLORS, sea: 0.2, cover: 60, snow: 30, seed: 3 };
    const land = freshLand(generateHeight(LAND));
    const part = paintGround(land, look);
    const dirty = applyStroke(land, stroke({ size: 60, power: 100 }))!;
    const edge = (v: number) => Math.min(CELLS, Math.max(0, v));
    paintGround(land, look, part, {
      x0: edge(dirty.x0 - 12),
      z0: edge(dirty.z0 - 12),
      x1: edge(dirty.x1 + 12),
      z1: edge(dirty.z1 + 12),
    });
    const whole = paintGround(land, look);
    let worst = 0;
    for (let i = 0; i < whole.length; i++) worst = Math.max(worst, Math.abs(whole[i] - part[i]));
    expect(worst).toBeLessThan(1e-4);
  });
});

describe('切成一層一層', () => {
  it('平面都在整數的高度、法線朝上；直立面剛好一層高', () => {
    const { land } = buildChunk(slabInput(), 3, 3);
    expect(land.position.length).toBeGreaterThan(CELLS);
    for (let i = 0; i < land.position.length; i += 3) {
      const y = land.position[i + 1];
      expect(Number.isInteger(y)).toBe(true);
      if (land.info[i] === 0) expect(land.normal[i + 1]).toBe(1);
      else expect(land.normal[i + 1]).toBe(0);
    }
  });
  it('方塊、圓形、六角、浮空島的列印用表面都是封閉的', { timeout: 60_000 }, () => {
    expect(openEdges(slabInput({ solid: true }))).toBe(0);
    for (const outline of ['circle', 'hexagon', 'floating'] as const) {
      const mask = outlineMask(outline, 3)!;
      const under = outline === 'floating' ? mask.map((v) => Math.max(0, v) * 20) : null;
      expect(openEdges(slabInput({ mask, under, solid: true })), outline).toBe(0);
    }
  });
  it('整平過（很多格點一樣高）也是封閉的', { timeout: 30_000 }, () => {
    const land = freshLand(generateHeight({ ...LAND, form: 'flat' }));
    land.height.fill(0.25);
    applyStroke(land, stroke({ power: 100, soft: 0 }));
    expect(openEdges(slabInput({ height: land.height, solid: true }))).toBe(0);
  });
  it('水面只鋪在有水的地方；沒有水時沒有', () => {
    const area = (sea: number) => {
      const input = slabInput({ sea });
      let n = 0;
      for (let c = 0; c < CHUNKS * CHUNKS; c++)
        n += buildChunk(input, c % CHUNKS, Math.floor(c / CHUNKS)).water.position.length;
      return n;
    };
    expect(area(-1)).toBe(0);
    expect(area(4)).toBeGreaterThan(0);
    expect(area(12)).toBeGreaterThan(area(4));
    expect(SIDE).toBe(CELLS + 1);
  });
});

describe('樹、石頭、房子', () => {
  const doc = initialDoc();
  const land = freshLand(generateHeight(doc));
  it('都在水面上、站在地面那一層；同一份設定結果一樣', () => {
    const a = scatter(land, null, doc);
    expect(scatter(land, null, doc)).toEqual(a);
    const sea = seaLayer(doc);
    for (const s of [...a.trees, ...a.rocks, ...a.houses]) expect(s.level).toBeGreaterThan(sea);
    for (const t of a.trees)
      expect(t.level).toBe(Math.floor(sampleGrid(land.height, t.x, t.z) * doc.layers));
  });
  it('調多：原本的樹都還在原地', () => {
    const at = (plants: number) =>
      new Set(
        scatter(land, null, { ...doc, plants, rocks: 0, town: 'none' }).trees.map(
          (t) => `${t.x},${t.z}`,
        ),
      );
    const few = at(30);
    const many = at(60);
    expect(few.size).toBeGreaterThan(20);
    expect(many.size).toBeGreaterThan(few.size);
    for (const v of few) expect(many.has(v)).toBe(true);
  });
  it('地標旁邊不長樹、不蓋房子；房子不會疊在一起', () => {
    const { houses } = scatter(land, null, { ...doc, people: 100 });
    expect(houses.length).toBeGreaterThan(20);
    for (const [i, a] of houses.entries())
      for (const b of houses.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.03);
    const spot = { x: houses[0].x, z: houses[0].z, r: 0.12 };
    const kept = scatter(land, null, { ...doc, people: 100 }, [spot]);
    for (const s of [...kept.houses, ...kept.trees])
      expect(Math.hypot(s.x - spot.x, s.z - spot.z)).toBeGreaterThanOrEqual(spot.r);
  });
});

describe('存檔', () => {
  it('讀回來一模一樣；範本也是', () => {
    expect(normalizeDoc(JSON.parse(JSON.stringify(initialDoc())))).toEqual(initialDoc());
    for (const s of SAMPLES) {
      const d = sampleDoc(s);
      expect(normalizeDoc(JSON.parse(JSON.stringify(d))), s.id).toEqual(d);
    }
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
    for (const p of PALETTES)
      for (const c of Object.values(p.colors)) expect(c, p.id).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('壞資料整理成可以用的', () => {
    const d = normalizeDoc({
      form: 'x',
      seed: -5,
      layers: 9999,
      tall: Number.NaN,
      strokes: [
        null,
        { brush: 'up', path: [1] },
        { brush: '?', size: 9999, path: [-5, 2000, 'a', 7] },
      ],
      things: Array.from({ length: 200 }, () => ({ kind: 'castle', x: 9, z: -9, id: 'same' })),
      labels: 'no',
      colors: { grass: 'red' },
    });
    expect(d.form).toBe(initialDoc().form);
    expect(d.seed).toBe(1);
    expect(d.layers).toBe(60);
    expect(d.tall).toBe(initialDoc().tall);
    expect(d.strokes).toEqual([{ brush: 'up', size: 400, power: 50, soft: 60, path: [0, 1000] }]);
    expect(d.things).toHaveLength(MAX_THINGS);
    expect(new Set(d.things.map((t) => t.id)).size).toBe(MAX_THINGS);
    expect(d.things[0]).toMatchObject({ x: 1, z: 0 });
    expect(d.labels).toEqual([]);
    expect(d.colors.grass).toBe(initialDoc().colors.grass);
  });
  it('水面在層的線上；沒有水時是 −1；底座至少一層', () => {
    const d = initialDoc();
    expect(seaHeight(d) * d.layers).toBeCloseTo(seaLayer(d) + 1, 9);
    expect(seaLayer({ ...d, liquid: 'none' })).toBe(-1);
    expect(seaHeight({ ...d, sea: 0 })).toBe(-1);
    expect(baseLayers({ ...d, base: 0 })).toBe(1);
  });
});

/** 範例長地圖與 core/wfc：長出來的每一小塊都在範例裡、固定的格子不動、挖路、從小圖認顏色、畫法 */
import { describe, expect, it } from 'vitest';
import { type Grown, grow, learn } from '@/core/wfc';
import {
  usePreset as applyPreset,
  dropTerrain,
  fixedOf,
  flood,
  type GrowDoc,
  initialDoc,
  normalize,
  requestOf,
  resizeOut,
  resizeSample,
  sampleFromPixels,
} from '@/tools/map-grow/model';
import { PRESETS } from '@/tools/map-grow/presets';
import { fillLost, joinLost, reach } from '@/tools/map-grow/reach';
import { render, STYLES } from '@/tools/map-grow/render';

const run = (d: GrowDoc): Grown => {
  const job = requestOf(d);
  const k = learn(job.sample, job.learn);
  if (typeof k === 'string') throw new Error(k);
  return grow(k, job.grow);
};
const pieces = (cells: ArrayLike<number>, w: number, h: number, n: number, wrap: boolean) => {
  const out = new Set<string>();
  for (let y = 0; y < (wrap ? h : h - n + 1); y++)
    for (let x = 0; x < (wrap ? w : w - n + 1); x++) {
      const p: number[] = [];
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) p.push(cells[((x + i) % w) + ((y + j) % h) * w]!);
      out.add(p.join());
    }
  return out;
};

describe('core/wfc', () => {
  const road = {
    width: 6,
    height: 6,
    cells: [
      ...[0, 0, 1, 0, 0, 0],
      ...[0, 0, 1, 0, 0, 0],
      ...[1, 1, 1, 1, 1, 1],
      ...[0, 0, 1, 0, 0, 0],
      ...[0, 0, 1, 0, 0, 0],
      ...[0, 0, 1, 0, 0, 0],
    ],
  };
  for (const size of [2, 3] as const)
    it(`一次看 ${size} 格：每一小塊都在範例裡`, () => {
      const k = learn(road, { size, symmetry: 1, wrap: true });
      if (typeof k === 'string') throw new Error(k);
      for (const wrap of [false, true]) {
        const g = grow(k, { width: 18, height: 12, seed: 3, wrap });
        expect(g.complete).toBe(true);
        const known = pieces(road.cells, 6, 6, size, true);
        for (const p of pieces(g.cells, 18, 12, size, wrap)) expect(known.has(p)).toBe(true);
      }
    });
  it('固定的格子不動；放不進去的不會卡住', () => {
    const k = learn(road, { size: 3, symmetry: 1, wrap: true });
    if (typeof k === 'string') throw new Error(k);
    const fixed = new Int32Array(144).fill(-1);
    fixed[40] = 1;
    fixed[77] = 0;
    const g = grow(k, { width: 12, height: 12, seed: 9, fixed });
    expect([g.cells[40], g.cells[77]]).toEqual([1, 0]);
    /* 2 × 2 的路從來沒出現過 */
    const bad = new Int32Array(144).fill(-1);
    for (const i of [26, 27, 38, 39]) bad[i] = 1;
    expect(grow(k, { width: 12, height: 12, seed: 9, fixed: bad }).complete).toBe(false);
  });
  it('學不了的範例說得出原因', () => {
    const o = { size: 3, symmetry: 8, wrap: false } as const;
    expect(learn({ width: 2, height: 2, cells: [0, 0, 0, 0] }, o)).toBe('small');
    expect(learn({ width: 4, height: 4, cells: new Array(16).fill(-1) }, o)).toBe('empty');
    const wild = Array.from(
      { length: 1600 },
      (_, i) => Math.floor(((i * 2654435761) >>> 0) / 2 ** 28) % 12,
    );
    expect(learn({ width: 40, height: 40, cells: wild }, o)).toBe('many');
  });
});

describe('範例長地圖', () => {
  it('每一種內建的範例都長得滿，走得到的地方照設定', () => {
    for (const p of PRESETS) {
      const d = initialDoc();
      applyPreset(d, p);
      expect(normalize(structuredClone(d)), p.label).toEqual(d);
      const g = run(d);
      expect(g.complete, p.label).toBe(true);
      if (d.reach === 'join') {
        const joined = joinLost(g.cells, d.width, d.height, d.palette, fixedOf(d));
        const r = reach(joined, d.width, d.height, d.palette);
        expect(r.main, p.label).toBe(r.open);
      }
      const filled = fillLost(g.cells, d.width, d.height, d.palette);
      const f = reach(filled, d.width, d.height, d.palette);
      /* 沒有牆、水、空地可以填的範例（藤蔓、街道的側面）不動 */
      if (filled.some((c, i) => c !== g.cells[i])) expect(f.main, p.label).toBe(f.open);
    }
  }, 60_000);
  it('同一個編號一樣，換編號不同；外圍封起來是同一種', () => {
    const d = initialDoc();
    const a = run(d);
    expect(run(d).cells).toEqual(a.cells);
    d.seed = 8;
    expect(run(d).cells).not.toEqual(a.cells);
    d.fence = true;
    const g = run(d);
    for (let x = 0; x < d.width; x++) expect(g.cells[x]).toBe(d.cells[0]);
  });
  it('倒滿、改大小、拿掉一種地形', () => {
    expect(flood([0, 0, 1, 0], 2, 2, 0, 3)).toEqual([3, 3, 1, 3]);
    const d = initialDoc();
    d.pins = { 0: 1, [d.width * 2 - 1]: 1 };
    resizeSample(d, 5, 4);
    expect([d.cells.length, d.w, d.h]).toEqual([20, 5, 4]);
    resizeOut(d, d.width - 4, d.height);
    expect(Object.keys(d.pins)).toEqual(['0']);
    const kinds = d.palette.length;
    dropTerrain(d, 0);
    expect(d.palette.length).toBe(kinds - 1);
    expect(Math.max(...d.cells)).toBeLessThan(kinds - 1);
    expect(Math.min(...d.cells)).toBeGreaterThanOrEqual(0);
  });
  it('小圖認得出顏色', () => {
    const px = [
      [200, 30, 30, 255],
      [30, 30, 200, 255],
      [30, 30, 200, 255],
      [200, 32, 30, 255],
    ].flat();
    const s = sampleFromPixels(new Uint8ClampedArray(px), 2, 2);
    expect(s.palette).toHaveLength(2);
    expect(s.cells[0]).toBe(s.cells[3]);
    expect(s.cells[0]).not.toBe(s.cells[1]);
  });
  it('壞掉的存檔補回能用的', () => {
    expect(normalize({ w: 999, cells: 'x', pins: { a: 1, 3: 99 }, style: '?' })).toMatchObject({
      w: initialDoc().w,
      pins: {},
      style: 'map',
    });
  });
  it('四種畫法的大小對、彼此不同；沒長的格子可以透明', () => {
    const d = initialDoc();
    const base = { width: 8, height: 6, palette: d.palette, cell: 16, seed: 1, blank: '' };
    const cells = Array.from({ length: 48 }, (_, i) => (i === 47 ? -1 : i % d.palette.length));
    const seen = new Set<string>();
    for (const style of STYLES) {
      const p = render({ ...base, cells, style });
      expect([p.width, p.height]).toEqual([128, 96]);
      expect(p.data[p.data.length - 1]).toBe(0);
      expect(p.data[3]).toBe(255);
      seen.add(p.data.slice(0, 4000).join());
    }
    expect(seen.size).toBe(STYLES.length);
  });
});

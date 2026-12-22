/** 三視錯視立體的 3D 檔（修正輪）：STL 封閉、朝外、一個殼，尺寸與位置照實際的立體（規格 3.5、3.6、3.12）。 */
import { describe, expect, it } from 'vitest';
import { solidBox, solidSize, thinSpot } from '../../src/tools/three-view/box';
import { inkToMask } from '../../src/tools/three-view/mask';
import {
  type BaseShape,
  buildSolid,
  labelPieces,
  type SolidOptions,
} from '../../src/tools/three-view/solid';
import { solidStl } from '../../src/tools/three-view/stl';
import { buildSurface } from '../../src/tools/three-view/surface';
import type { Masks } from '../../src/tools/three-view/views';
import { LETTER_NAMES, letterInk, letterMask } from '../helpers/threeViewLetters';
import { inspectStl } from '../helpers/threeViewStl';

const options = (part: Partial<SolidOptions>): SolidOptions => ({
  size: 32,
  repair: true,
  join: true,
  favour: 'even',
  base: 'none',
  ...part,
});

function print(masks: Masks, o: SolidOptions, smooth: boolean, mm = 60) {
  const r = buildSolid(masks, o);
  const { nx, ny, nz, cells } = r.volume;
  const surface = buildSurface(cells, nx, ny, nz, smooth);
  return { ...r, surface, stl: inspectStl(solidStl(surface, mm)) };
}

/** 固定的亂數：失敗時重跑是同一組 */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1_103_515_245) + 12_345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

const square = (n: number, from: number, to: number) => {
  const m = new Uint8Array(n * n);
  for (let y = from; y < to; y++) m.fill(1, y * n + from, y * n + to);
  return m;
};

/** 亂畫的圖案：字、雜點、斜線、方框、一格；kinds 是 7 時再加棋盤格與直條（最容易有孔） */
function scribble(n: number, roll: () => number, kinds: number): Uint8Array {
  const m = new Uint8Array(n * n);
  const kind = Math.floor(roll() * kinds);
  if (kind === 0) return letterMask(LETTER_NAMES[Math.floor(roll() * LETTER_NAMES.length)], n);
  if (kind === 1) for (let i = 0; i < m.length; i++) m[i] = roll() < 0.4 ? 1 : 0;
  if (kind === 2) for (let i = 0; i < n; i++) m[i * n + i] = 1;
  if (kind === 3)
    for (let r = 0; r < 4; r++) {
      const [x, y] = [Math.floor(roll() * n * 0.7), Math.floor(roll() * n * 0.7)];
      const [w, h] = [2 + Math.floor(roll() * n * 0.3), 2 + Math.floor(roll() * n * 0.3)];
      for (let v = y; v < y + h; v++) m.fill(1, v * n + x, v * n + x + w);
    }
  if (kind === 5) return m.map((_, p) => ((p % n) + Math.floor(p / n)) % 2);
  if (kind === 6) return m.map((_, p) => (p % 4 < 3 || p < n ? 1 : 0));
  if (kind === 4 || !m.includes(1)) m[Math.floor(roll() * m.length)] = 1;
  return m;
}

const BASES: BaseShape[] = ['none', 'square', 'round'];

describe('STL 封閉：每條邊剛好兩個面、朝外', () => {
  const sets: [string, string, string | null][] = [
    ['F', 'R', 'G'],
    ['4', '7', '2'],
    ['G', '4', null],
  ];
  const cases = sets.flatMap(([a, b, c]) =>
    BASES.flatMap((base) =>
      [false, true].flatMap((smooth) =>
        [true, false].map((join) => ({ a, b, c, base, smooth, join })),
      ),
    ),
  );
  it.each(cases)(
    '$a／$b／$c 底座 $base 圓滑 $smooth 接起 $join',
    ({ a, b, c, base, smooth, join }) => {
      const n = 32;
      const masks = {
        front: letterMask(a, n),
        side: letterMask(b, n),
        top: c ? letterMask(c, n) : null,
      };
      const { stl, stats, volume } = print(masks, options({ size: n, base, join }), smooth);
      expect(stl).toMatchObject({ badEdges: 0, badNormals: 0, flat: 0 });
      expect(stl.volume).toBeGreaterThan(0);
      expect(stats.pieces).toBe(labelPieces(volume).sizes.length);
      if (join) {
        expect(stats.pieces).toBe(1);
        expect(stl.shells).toBe(1);
      } else expect(stl.shells).toBeLessThanOrEqual(stats.pieces);
    },
  );

  it('亂數的圖案（雜點、線、方框、只有一格）也封閉', () => {
    const roll = dice(20261222);
    for (let i = 0; i < 60; i++) {
      const n = [16, 20, 24][i % 3];
      const make = () => scribble(n, roll, 5);
      const masks: Masks = { front: make(), side: make(), top: i % 5 ? make() : null };
      const o = options({
        size: n,
        base: BASES[i % 3],
        join: i % 4 !== 0,
        repair: i % 7 !== 0,
      });
      const { stats, stl } = print(masks, o, i % 2 === 0);
      if (!stats.blocks) continue;
      expect(stl, `第 ${i} 組`).toMatchObject({ badEdges: 0, badNormals: 0, flat: 0 });
      expect(stl.volume, `第 ${i} 組`).toBeGreaterThan(0);
      if (o.join) expect([stats.pieces, stl.shells], `第 ${i} 組`).toEqual([1, 1]);
    }
  });

  it.each(BASES)('棋盤格（一格一格的孔）、底座 %s：底座蓋住的孔不會變成另一個殼', (base) => {
    const n = 32;
    for (const from of [0, 1])
      for (const smooth of [false, true]) {
        const checker = new Uint8Array(n * n).map(
          (_, p) => ((p % n) + Math.floor(p / n) + from) % 2,
        );
        const masks = { front: checker, side: checker, top: new Uint8Array(n * n).fill(1) };
        const { stats, stl } = print(masks, options({ size: n, base }), smooth);
        /* 底座下面的孔補滿之後，三個剪影還是一樣 */
        const bare = buildSolid(masks, options({ size: n }));
        expect([stats.scores, stats.stray]).toEqual([bare.stats.scores, bare.stats.stray]);
        expect(stl).toMatchObject({ badEdges: 0, badNormals: 0, flat: 0, shells: 1 });
        expect(stats.pieces).toBe(1);
      }
  });

  /* 320 組分兩半跑，機器忙的時候才不會逾時 */
  const halves = BASES.flatMap((base) => [1, 2].map((half) => [base, half] as const));
  it.each(halves)('亂數 320 組、底座 %s（第 %i 半）、接起開著：都是一個殼', (base, half) => {
    const roll = dice(320 * half);
    const many: string[] = [];
    for (let i = 0; i < 160; i++) {
      const n = [10, 12, 14, 16][i % 4];
      const make = () => scribble(n, roll, 7);
      const masks: Masks = { front: make(), side: make(), top: i % 5 ? make() : null };
      const { stats, stl } = print(masks, options({ size: n, base }), i % 6 === 0);
      if (!stats.blocks) continue;
      if (stl.shells !== 1 || stl.badEdges || stats.pieces !== 1)
        many.push(`第 ${i} 組：${stl.shells} 個殼、${stl.badEdges} 條壞邊、${stats.pieces} 塊`);
    }
    expect(many).toEqual([]);
  });
});

describe('成品的尺寸與位置照實際的立體', () => {
  const n = 32;
  const small = square(n, 10, 22);
  const tall = new Uint8Array(n * n);
  for (let y = 6; y < 26; y++) tall.fill(1, y * n + 12, y * n + 18);
  const shapes: [string, Masks][] = [
    ['四周留白的方塊', { front: small, side: small, top: small }],
    ['高瘦的', { front: tall, side: tall, top: null }],
    [
      '保持比例的字',
      {
        front: inkToMask(letterInk('F'), n, 'contain'),
        side: inkToMask(letterInk('R'), n, 'contain'),
        top: null,
      },
    ],
  ];
  for (const [name, masks] of shapes)
    for (const base of BASES)
      for (const smooth of [false, true])
        it(`${name}、底座 ${base}、${smooth ? '圓滑' : '方塊'}`, () => {
          const { stl, surface } = print(masks, options({ size: n, base }), smooth, 80);
          const size = stl.max.map((v, k) => v - stl.min[k]);
          expect(Math.max(...size)).toBeCloseTo(80, 3);
          expect(stl.min[2]).toBeCloseTo(0, 4);
          expect(stl.max[0] + stl.min[0]).toBeCloseTo(0, 3);
          expect(stl.max[1] + stl.min[1]).toBeCloseTo(0, 3);
          /* 介面寫的成品尺寸和檔案是同一份 */
          solidSize(surface, 80).forEach((v, k) => {
            expect(v).toBeCloseTo(size[k], 3);
          });
        });

  it('方塊：外框就是有方塊的範圍', () => {
    const { surface } = print({ front: small, side: small, top: small }, options({}), false);
    expect(solidBox(surface).size).toEqual([12, 12, 12]);
  });
});

describe('太薄的提醒', () => {
  const cube = (n: number) => {
    const full = new Uint8Array(n * n).fill(1);
    const { surface } = print({ front: full, side: full, top: full }, options({ size: n }), false);
    return surface;
  };
  it('一格不到 0.8 mm 時說多薄、要多大；照實際的格數算', () => {
    const big = cube(64);
    /* 64 格：60 mm 時一格 0.94 mm；50 mm 時 0.78 mm，要 52 mm（51.2 進位） */
    expect(thinSpot(big, 60)).toBeNull();
    expect(thinSpot(big, 50)).toEqual({ mm: 50 / 64, longest: 52 });
    expect(thinSpot(big, 52)).toBeNull();
    /* 剛好 0.8 mm 不提醒 */
    expect(thinSpot(cube(20), 16)).toBeNull();
  });
  it('有底座、圖案沒有佔滿時，用成品的格數', () => {
    const n = 40;
    const small = square(n, 10, 30);
    const masks = { front: small, side: small, top: small };
    const bare = print(masks, options({ size: n }), false);
    expect(thinSpot(bare.surface, 10)).toEqual({ mm: 0.5, longest: 16 });
    const { surface, volume } = print(masks, options({ size: n, base: 'square' }), false);
    expect(thinSpot(surface, 10)?.mm).toBeCloseTo(10 / Math.max(volume.nx, volume.nz), 9);
  });
});

describe('底座', () => {
  /** 上面是整片、下面只有四個角有腳：腳在格子的四角 */
  const gate = (n: number) => {
    const m = new Uint8Array(n * n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) if (y < n * 0.3 || x < 2 || x >= n - 2) m[y * n + x] = 1;
    return m;
  };
  it.each([24, 32, 48, 64])('四角有腳時也接得上（%i 格）', (n) => {
    const masks = { front: gate(n), side: gate(n), top: new Uint8Array(n * n).fill(1) };
    for (const base of ['square', 'round'] as const) {
      const { stats, stl, volume } = print(masks, options({ size: n, base }), false);
      expect(stl).toMatchObject({ badEdges: 0, shells: 1 });
      expect(stats.pieces).toBe(1);
      /* 立體最低那一層的每一顆，下面都有底座 */
      const { nx, ny, cells } = volume;
      const slab = nx * ny;
      const floor = Math.floor(cells.indexOf(1) / slab);
      for (let i = floor * slab; i < (floor + 1) * slab; i++)
        if (cells[i] === 1) expect(cells[i - slab]).toBe(2);
    }
  });

  it('底座照立體的範圍，不照整個格子', () => {
    const n = 64;
    const small = square(n, 24, 40);
    const { volume } = print(
      { front: small, side: small, top: small },
      options({ size: n, base: 'square' }),
      false,
    );
    expect(volume.nx).toBeLessThan(32);
  });

  it('圓形底座的格子剛好裝得下，沒有空的一排', () => {
    for (const n of [16, 20, 21, 32, 47])
      for (const from of [0, 3]) {
        const { volume } = buildSolid(
          { front: square(n, from, n - from), side: square(n, from, n - from), top: null },
          options({ size: n, base: 'round' }),
        );
        const { nx, ny, nz, cells } = volume;
        const rows = [0, 0, 0, 0];
        for (let z = 0; z < nz; z++)
          for (let k = 0; k < nx; k++) {
            rows[0] += cells[k * nx + nx * ny * z] ?? 0;
            rows[1] += cells[k * nx + nx - 1 + nx * ny * z] ?? 0;
            rows[2] += cells[k + nx * ny * z];
            rows[3] += cells[k + nx * (ny - 1) + nx * ny * z];
          }
        expect(nx).toBe(ny);
        expect(rows.every((v) => v > 0)).toBe(true);
      }
  });

  it('接起關掉、有懸空的零件時，塊數算進底座', () => {
    const n = 24;
    const four = new Uint8Array(n * n);
    for (const [cx, cy] of [
      [2, 2],
      [17, 2],
      [2, 17],
      [17, 17],
    ])
      for (let y = 0; y < 5; y++) four.fill(1, (cy + y) * n + cx, (cy + y) * n + cx + 5);
    const { stats, stl } = print(
      { front: four, side: four, top: four },
      options({ size: n, join: false, base: 'square' }),
      false,
    );
    /* 下面四塊坐在底座上（1 塊），上面四塊懸空 */
    expect(stats.pieces).toBe(5);
    expect(stl.shells).toBe(5);
  });
});

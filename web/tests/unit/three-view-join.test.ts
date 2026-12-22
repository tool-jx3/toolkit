/** 三視錯視立體的接起來（規格 3.5，修正輪）：夠粗、不為了接起來犧牲太多、看得到的地方說得出來。 */
import { describe, expect, it } from 'vitest';
import { thickness } from '../../src/tools/three-view/join';
import { inkToMask } from '../../src/tools/three-view/mask';
import { buildSolid, type SolidOptions, type Volume } from '../../src/tools/three-view/solid';
import { FACE_IDS, type Masks } from '../../src/tools/three-view/views';
import { LETTER_NAMES, letterInk, THIN_NAMES } from '../helpers/threeViewLetters';

const options = (size: number, part: Partial<SolidOptions> = {}): SolidOptions => ({
  size,
  repair: true,
  join: true,
  favour: 'even',
  base: 'none',
  ...part,
});

/** 三個方向輪流配的字：每種解析度一樣多 */
function letterSets(sizes: readonly number[], each: number): { n: number; masks: Masks }[] {
  const names = [...LETTER_NAMES, ...THIN_NAMES];
  let seed = 11;
  const pick = () => {
    seed = (Math.imul(seed, 1_103_515_245) + 12_345) & 0x7fffffff;
    return names[Math.floor((seed / 0x80000000) * names.length)];
  };
  return sizes.flatMap((n) =>
    Array.from({ length: each }, (_, i) => {
      const face = () => inkToMask(letterInk(pick()), n, i % 3 ? 'fill' : 'contain', i % 4 ? 0 : 4);
      return { n, masks: { front: face(), side: face(), top: face() } };
    }),
  );
}

/** 細絲：兩個方向都只有一格粗，而且一路這樣連了 3 格以上（只凸出一兩格的小疙瘩不算）。回傳有幾格 */
function threads({ nx, ny, nz, cells }: Volume): number {
  const stride = [1, nx, nx * ny];
  const span = [nx, ny, nz];
  const lone = (i: number, axis: number) => {
    const at = Math.floor(i / stride[axis]) % span[axis];
    return (
      !(at > 0 && cells[i - stride[axis]]) && !(at < span[axis] - 1 && cells[i + stride[axis]])
    );
  };
  const thin = (i: number, along: number) =>
    !!cells[i] && [0, 1, 2].every((axis) => axis === along || lone(i, axis));
  let found = 0;
  for (let along = 0; along < 3; along++)
    for (let i = 0; i < cells.length; i++) {
      const at = Math.floor(i / stride[along]) % span[along];
      if (!thin(i, along) || (at > 0 && thin(i - stride[along], along))) continue;
      let long = 1;
      while (at + long < span[along] && thin(i + long * stride[along], along)) long++;
      if (long >= 3) found += long;
    }
  return found;
}

const worst = (scores: Record<string, number | null>) =>
  Math.min(...FACE_IDS.map((f) => scores[f] ?? 1));

describe('接起離開的零件', () => {
  it('粗細照解析度：至少 2 格', () => {
    expect([16, 32, 48, 64, 96, 128].map(thickness)).toEqual([2, 2, 2, 2, 3, 4]);
  });

  it('接起來、補出來的地方沒有一格粗的細絲', () => {
    /* 四個角各一塊：八塊零件全部要搭橋 */
    for (const n of [24, 48]) {
      const four = new Uint8Array(n * n);
      const part = Math.round(n * 0.2);
      for (const cx of [2, n - 2 - part])
        for (const cy of [2, n - 2 - part])
          for (let y = 0; y < part; y++) four.fill(1, (cy + y) * n + cx, (cy + y) * n + cx + part);
      const r = buildSolid({ front: four, side: four, top: four }, options(n));
      expect(r.stats.pieces).toBe(1);
      expect(threads(r.volume)).toBe(0);
    }
    for (const { n, masks } of letterSets([24, 32], 8)) {
      expect(threads(buildSolid(masks, options(n)).volume)).toBe(0);
    }
  });

  it.each([
    [32, 10],
    [48, 8],
  ])('字的組合（每邊 %i 格）：接起來不讓最差的一面多掉', (n, each) => {
    const drops = letterSets([n], each).map(({ masks }) => {
      const apart = worst(buildSolid(masks, options(n, { join: false })).stats.scores);
      return (apart - worst(buildSolid(masks, options(n)).stats.scores)) * 100;
    });
    /* 百分點。第一輪的做法：32 格平均 1.8、最多 6.2；48 格平均 1.5、最多 5.3 */
    expect(drops.reduce((s, v) => s + v, 0) / drops.length).toBeLessThan(0.8);
    expect(Math.max(...drops)).toBeLessThan(4);
  });

  it('三面沒有共同的方塊時，開著補正照樣做得出一塊', () => {
    const n = 24;
    /* 正面只有左上、側面只有右下、上面是一條斜線：交集是空的 */
    const corner = (x0: number, y0: number) =>
      new Uint8Array(n * n).map((_, p) => {
        const [x, y] = [p % n, Math.floor(p / n)];
        return x >= x0 && x < x0 + 9 && y >= y0 && y < y0 + 9 ? 1 : 0;
      });
    const slash = new Uint8Array(n * n).map((_, p) =>
      Math.abs((p % n) - Math.floor(p / n)) < 3 ? 1 : 0,
    );
    const masks = { front: corner(0, 0), side: corner(15, 15), top: slash };
    expect(buildSolid(masks, options(n, { repair: false, join: false })).stats.blocks).toBe(0);
    expect(buildSolid(masks, options(n, { repair: false })).stats.blocks).toBe(0);
    const { stats } = buildSolid(masks, options(n));
    expect(stats.pieces).toBe(1);
    /* 正面、側面的高度完全錯開，只能各讓一點 */
    expect(worst(stats.scores)).toBeGreaterThan(0.3);
  });

  it('露在空的地方的格數記得下來；湊得起來的組合是 0', () => {
    const n = 48;
    const bar = (from: number, to: number) =>
      new Uint8Array(n * n).map((_, p) => {
        const row = Math.floor(p / n);
        return row >= from && row < to ? 1 : 0;
      });
    const whole = new Uint8Array(n * n).fill(1);
    expect(buildSolid({ front: whole, side: whole, top: whole }, options(n)).stats.stray).toEqual({
      front: 0,
      side: 0,
      top: 0,
    });
    /* 正面只有下半、側面要到頂：側面上半那一條一定要有東西撐著，正面看得到 */
    const r = buildSolid({ front: bar(30, n), side: bar(0, n), top: whole }, options(n));
    expect(r.stats.stray.front).toBeGreaterThan(20);
    expect(r.stats.stray.side).toBe(0);
  });
});

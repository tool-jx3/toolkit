/**
 * 幾何花紋產生器：摩斯橋打亂長點順序的排序（`bridgeOrder`，規格 3.12、D26）。
 * - 手算的小例子（長度 1～6、給定比較函式依序回傳的正負）：比較函式被呼叫的次數、每次的兩個參數、排出來的順序。
 *   這些例子和 Chromium（153、158）不最佳化時 `Array.prototype.sort` 記下的呼叫逐一相同（2026-12-06）。
 * - 不改動傳進來的陣列；回傳值不是數字時當成 0。
 * - 產生花紋時不用瀏覽器的排序（`Array.prototype.sort` 換成會丟錯的也照樣產生），同一個種子每次都同一個結果。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { generateBloom } from '@/tools/geo-bloom/generate';
import { DEFAULT_SETTINGS, resolveConfig } from '@/tools/geo-bloom/settings';
import { bridgeOrder } from '@/tools/geo-bloom/shuffle';
import { canon, GOLDEN, settingsWith } from '../helpers/geoBloomCases';

/** 依序回傳 signs 的比較函式（用完從頭再來），記下每次的兩個參數 */
function scripted(signs: string) {
  const calls: string[] = [];
  let k = 0;
  const compare = (current: number, placed: number) => {
    const s = signs[k++ % signs.length];
    calls.push(`${current}${placed}${s}`);
    return s === '-' ? -0.25 : 0.25;
  };
  return { compare, calls };
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('bridgeOrder：手算的例子', () => {
  const cases: { n: number; signs: string; calls: string; result: string }[] = [
    { n: 0, signs: '+', calls: '', result: '' },
    { n: 1, signs: '+', calls: '', result: '0' },
    { n: 2, signs: '+', calls: '10+', result: '01' },
    { n: 2, signs: '-', calls: '10-', result: '10' },
    /* 插 2：先和 [0,2) 的中間（位置 1）比 */
    { n: 3, signs: '+', calls: '10+ 21+', result: '012' },
    { n: 3, signs: '-', calls: '10- 20- 21-', result: '210' },
    { n: 3, signs: '+-', calls: '10+ 21- 20+', result: '021' },
    { n: 3, signs: '-+', calls: '10- 20+', result: '102' },
    { n: 3, signs: '--++', calls: '10- 20- 21+', result: '120' },
    /* 插 3：先和 [0,3) 的中間（位置 1）比，再往左或往右 */
    { n: 4, signs: '+', calls: '10+ 21+ 31+ 32+', result: '0123' },
    { n: 4, signs: '-', calls: '10- 20- 21- 31- 32-', result: '3210' },
    { n: 4, signs: '++--', calls: '10+ 21+ 31- 30-', result: '3012' },
    { n: 4, signs: '+-', calls: '10+ 21- 20+ 32- 30+', result: '0321' },
    { n: 4, signs: '-+', calls: '10- 20+ 30- 31+', result: '1302' },
    { n: 5, signs: '+-', calls: '10+ 21- 20+ 32- 30+ 42- 43+', result: '03421' },
    { n: 5, signs: '-', calls: '10- 20- 21- 31- 32- 41- 42- 43-', result: '43210' },
    { n: 5, signs: '++--', calls: '10+ 21+ 31- 30- 41+ 42+', result: '30124' },
    { n: 6, signs: '+', calls: '10+ 21+ 31+ 32+ 42+ 43+ 52+ 54+', result: '012345' },
    { n: 6, signs: '++--', calls: '10+ 21+ 31- 30- 41+ 42+ 51- 50- 53+', result: '350124' },
    {
      n: 6,
      signs: '--++-++--',
      calls: '10- 20- 21+ 32+ 30- 43+ 40+ 53- 52- 51-',
      result: '512304',
    },
  ];
  for (const c of cases)
    it(`${c.n} 個，比較結果依序 ${c.signs}`, () => {
      const { compare, calls } = scripted(c.signs);
      const out = bridgeOrder(range(c.n), compare);
      expect(calls.join(' ')).toBe(c.calls);
      expect(out.join('')).toBe(c.result);
    });

  it('不改動傳進來的陣列', () => {
    const input = range(5);
    const out = bridgeOrder(input, () => -1);
    expect(input).toEqual([0, 1, 2, 3, 4]);
    expect(out).toEqual([4, 3, 2, 1, 0]);
  });

  it('回傳值不是數字時當成 0（排在已經排好的後面）', () => {
    let n = 0;
    const out = bridgeOrder(range(4), () => {
      n++;
      return Number.NaN;
    });
    expect(out).toEqual([0, 1, 2, 3]);
    expect(n).toBe(4);
  });

  it('隨機的比較結果：同一串亂數每次排出同一個順序、呼叫同樣的次數', () => {
    for (let len = 1; len <= 12; len++) {
      const run = () => {
        let s = len * 7919;
        let n = 0;
        const out = bridgeOrder(range(len), () => {
          n++;
          s = (s * 1103515245 + 12345) % 2147483648;
          return s / 2147483648 - 0.5;
        });
        return `${out.join(',')}/${n}`;
      };
      expect(run()).toBe(run());
    }
  });
});

describe('產生花紋時摩斯橋的順序不用瀏覽器的排序', () => {
  const original = Array.prototype.sort;
  afterEach(() => {
    Array.prototype.sort = original;
  });

  const bridgeCases = GOLDEN.filter((g) => g.o.bridges);
  it(`開著摩斯橋的 ${bridgeCases.length} 組：Array.prototype.sort 會丟錯時照樣產生，結果和平常相同；連算兩次相同`, () => {
    expect(bridgeCases.length).toBeGreaterThanOrEqual(2);
    for (const g of bridgeCases) {
      const gen = () =>
        canon(generateBloom(resolveConfig(settingsWith(g.o)), g.o.seed ?? DEFAULT_SETTINGS.seed));
      const normal = gen();
      expect(gen()).toBe(normal);
      Array.prototype.sort = () => {
        throw new Error('不該用到瀏覽器的排序');
      };
      try {
        expect(gen(), g.name).toBe(normal);
      } finally {
        Array.prototype.sort = original;
      }
      const scene = generateBloom(
        resolveConfig(settingsWith(g.o)),
        g.o.seed ?? DEFAULT_SETTINGS.seed,
      );
      expect(
        scene.shapes.some((s) => s.bridges?.length),
        `${g.name} 要有橋`,
      ).toBe(true);
    }
  });
});

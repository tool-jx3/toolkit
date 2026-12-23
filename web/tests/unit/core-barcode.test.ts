import { describe, expect, it } from 'vitest';
import { decodeEan13, ean13Modules, ean13Valid } from '@/core/barcode';
import { createRandom } from '@/core/timeline/random';

/** 畫一張條碼照片：旋轉、模糊、雜訊、光線不均 */
function photo(
  code: string,
  { mod = 4, turn = 0, blur = 0, noise = 0, slope = 0, size = 640, seed = 1 } = {},
) {
  const bits = ean13Modules(code);
  const r = createRandom(seed);
  const data = new Uint8ClampedArray(size * size * 4);
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  const W = 95 * mod;
  const H = 40 * mod;
  const at = (x: number, y: number) => {
    const u = ((x - size / 2) * c + (y - size / 2) * s + W / 2) / mod;
    const v = -(x - size / 2) * s + (y - size / 2) * c;
    return Math.abs(v) < H / 2 && u >= 0 && u < 95 && bits[Math.floor(u)] === '1' ? 30 : 225;
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let v = 0;
      let n = 0;
      for (let k = -blur; k <= blur; k += 0.5) {
        v += at(x + 0.5 + k * c, y + 0.5 + k * s);
        n++;
      }
      v = (v / n) * (1 - slope * (x / size)) + (r.next() - 0.5) * noise;
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
  return { data, width: size, height: size };
}

describe('core/barcode', () => {
  it('檢查碼、95 個單位', () => {
    expect(ean13Valid('9789571086132')).toBe(true);
    expect(ean13Valid('9789571086133')).toBe(false);
    expect(ean13Valid('978957108613')).toBe(false);
    const m = ean13Modules('4006381333931');
    expect(m).toHaveLength(95);
    /* 維基百科 EAN-13 條目的例子：4 003994 155486 */
    expect(ean13Modules('4003994155486').slice(0, 24)).toBe('101000110101001110111101');
    expect(() => ean13Modules('123')).toThrow();
  });
  it('第一個數字 0～9 都讀得到', () => {
    for (let d = 0; d < 10; d++) {
      const body = `${d}12345678901`;
      const sum = [...body].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
      const code = `${body}${(10 - (sum % 10)) % 10}`;
      expect(decodeEan13(photo(code, { mod: 3, size: 400 }))).toBe(code);
    }
  });
  it('歪的、直的、倒的、斜的', () => {
    for (const turn of [0, 8, -14, 30, 45, 90, 135, 180, 200, 270])
      expect(decodeEan13(photo('9781568824307', { turn })), `轉 ${turn} 度`).toBe('9781568824307');
  });
  it('模糊、有雜訊、光線不均', () => {
    expect(decodeEan13(photo('9789862356210', { blur: 2.5, noise: 50, slope: 0.5 }))).toBe(
      '9789862356210',
    );
    expect(decodeEan13(photo('9789862356210', { mod: 2, blur: 1, noise: 30 }))).toBe(
      '9789862356210',
    );
  });
  it('一百組隨機的書號，鏡頭用的快速模式', () => {
    const r = createRandom(7);
    let hit = 0;
    for (let i = 0; i < 100; i++) {
      const body = `978${Array.from({ length: 9 }, () => r.int(0, 9)).join('')}`;
      const sum = [...body].reduce((a, c, k) => a + Number(c) * (k % 2 ? 3 : 1), 0);
      const code = `${body}${(10 - (sum % 10)) % 10}`;
      const got = decodeEan13(
        photo(code, { mod: 4, size: 440, blur: 1.5, noise: 40, seed: i, turn: r.int(-8, 8) }),
        { quick: true },
      );
      /* 讀不到可以下一格再讀，讀錯不行 */
      if (got) expect(got).toBe(code);
      if (got) hit++;
    }
    expect(hit).toBeGreaterThan(95);
  });
  it('不要的條碼跳過；沒有條碼是 null', () => {
    const img = photo('4006381333931');
    expect(decodeEan13(img)).toBe('4006381333931');
    expect(decodeEan13(img, { accept: (c) => c.startsWith('978') })).toBeNull();
    const r = createRandom(3);
    const data = new Uint8ClampedArray(400 * 400 * 4).map(() => r.int(0, 255));
    expect(decodeEan13({ data, width: 400, height: 400 })).toBeNull();
    expect(
      decodeEan13({ data: new Uint8ClampedArray(400).fill(255), width: 10, height: 10 }),
    ).toBeNull();
  });
});

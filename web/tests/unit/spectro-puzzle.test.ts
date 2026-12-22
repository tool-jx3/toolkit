/** 聲音頻譜謎題：畫進去的圖在頻譜圖上看得到、位置對、被蓋住時會提醒、讀回壞資料 */
import { describe, expect, it } from 'vitest';
import {
  type Band,
  clarity,
  FFT,
  heat,
  type Mask,
  RATE,
  type RenderInput,
  renderPuzzle,
  rowHz,
  spectrogram,
} from '@/tools/spectro-puzzle/dsp';
import { buildHtml } from '@/tools/spectro-puzzle/exportHtml';
import { bandOf, initialDoc, MIN_SPAN, normalize } from '@/tools/spectro-puzzle/model';

/** 左上角一塊亮、右下角一塊亮 */
const cols = 40;
const rows = 32;
const mask: Mask = { cols, rows, data: new Float32Array(cols * rows) };
for (let r = 0; r < rows; r++)
  for (let c = 0; c < cols; c++)
    if ((c < 15 && r < 12) || (c > 24 && r > 19)) mask.data[r * cols + c] = 1;
const band: Band = { low: 3000, high: 9000, scale: 'linear' };
const input = (part: Partial<RenderInput> = {}): RenderInput => ({
  mask,
  band,
  seconds: 3,
  lead: 1,
  tail: 0.5,
  level: 60,
  cover: null,
  coverLevel: 0,
  loop: true,
  ...part,
});

describe('把圖變成聲音', () => {
  it('長度對、不會破音、頭尾是安靜的', () => {
    const x = renderPuzzle(input());
    expect(x.length).toBe(Math.round(4.5 * RATE));
    expect(
      Math.max(...Array.from({ length: x.length / 50 }, (_, i) => Math.abs(x[i * 50]!))),
    ).toBeLessThanOrEqual(0.9);
    expect(x[0]).toBe(0);
    expect(x[x.length - 1]).toBe(0);
  });
  it('頻譜圖上亮的地方就是圖亮的地方（線性與對數）', () => {
    for (const scale of ['linear', 'log'] as const) {
      const b = { ...band, scale };
      const x = renderPuzzle(input({ band: b }));
      const s = spectrogram(x, 90);
      const at = (t: number, row: number) => {
        const c = Math.floor((t / 4.5) * 90);
        const bin = Math.round((rowHz(row, rows, b) / RATE) * FFT);
        return Math.max(...[-1, 0, 1].map((d) => s.db[c * s.bins + bin + d]!));
      };
      /* 圖從第 1 秒開始、長 3 秒 */
      expect(at(1.5, 5) - at(1.5, 26)).toBeGreaterThan(25);
      expect(at(3.5, 26) - at(3.5, 5)).toBeGreaterThan(25);
      expect(at(0.4, 5)).toBeLessThan(-50);
      expect(clarity(s, { mask, band: b, lead: 1, seconds: 3 }, 4.5)).toBeGreaterThan(20);
    }
  });
  it('被很吵的聲音蓋住時，清楚的程度會掉下來', () => {
    let seed = 1;
    const noise = Float32Array.from({ length: RATE }, () => {
      seed = (seed * 48271) % 2147483647;
      return (seed / 2147483647) * 2 - 1;
    });
    const loud = renderPuzzle(input({ level: 8, cover: noise, coverLevel: 100 }));
    const s = spectrogram(loud, 90);
    expect(clarity(s, { mask, band, lead: 1, seconds: 3 }, 4.5)).toBeLessThan(10);
  });
  it('自己的音檔比圖長時，成品跟音檔一樣長', () => {
    const cover = new Float32Array(RATE * 8).fill(0.1);
    expect(renderPuzzle(input({ cover, coverLevel: 50, loop: false })).length).toBe(RATE * 8);
    expect(renderPuzzle(input({ cover, coverLevel: 50, loop: true })).length).toBe(RATE * 4.5);
  });
});

it('色階：越大聲越亮', () => {
  const sum = (v: number) => heat(v).reduce((a, b) => a + b, 0);
  for (let i = 0; i < 10; i++) expect(sum((i + 1) / 10)).toBeGreaterThan(sum(i / 10));
});

it('玩家的 HTML：不寫出藏的字', () => {
  const d = { ...initialDoc(), text: '不可以寫出來的字' };
  const { standalone } = buildHtml(d, 'data:audio/mpeg;base64,AAAA');
  expect(standalone).toContain('data:audio/mpeg;base64,AAAA');
  expect(standalone).not.toContain('不可以寫出來的字');
});

it('頻率範圍一定夠寬；讀回壞資料', () => {
  for (const [low, high] of [
    [8000, 1000],
    [3000, 3100],
    [200, 16000],
  ] as const) {
    const b = bandOf({ low, high, scale: 'linear' });
    expect(b.high - b.low).toBeGreaterThanOrEqual(MIN_SPAN);
  }
  expect(normalize(null)).toEqual(initialDoc());
  const d = normalize({ seconds: 1e9, source: 'image', image: { id: '../x' }, emblem: 'nope' });
  expect(d.image).toBeNull();
  expect(d.source).not.toBe('image');
  expect(d.seconds).toBeLessThan(100);
});

/** 明暗與顏色的調整：不動的時候一模一樣、每個滑桿的方向、暗處不冒雜色、自動補正 */
import { describe, expect, it } from 'vitest';
import {
  AUTO_KINDS,
  autoLook,
  developImage,
  isPlainLook,
  LOOK_KEYS,
  lightStats,
  lookOf,
  PLAIN_LOOK,
  scaleLook,
} from '@/core/image/develop';

const W = 48;
const H = 32;
type Rgb = [number, number, number];
const image = (at: (x: number, y: number) => Rgb, alpha = 255) => {
  const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) out.set([...at(x, y), alpha], (y * W + x) * 4);
  return out;
};
const flat = (c: Rgb) => image(() => c);
const mid = (p: Uint8ClampedArray): Rgb => {
  const i = ((H >> 1) * W + (W >> 1)) * 4;
  return [p[i]!, p[i + 1]!, p[i + 2]!];
};
const run = (c: Rgb, look: Partial<typeof PLAIN_LOOK>) =>
  mid(developImage(flat(c), W, H, lookOf(look)));
const light = ([r, g, b]: Rgb) => 0.299 * r + 0.587 * g + 0.114 * b;
const spread = (c: Rgb) => Math.max(...c) - Math.min(...c);
const GRAY: Rgb = [128, 128, 128];

describe('core/image/develop', () => {
  it('全部是 0：回傳一模一樣的複本，原本的不動', () => {
    const src = image((x, y) => [x * 5, y * 7, (x * y) % 256]);
    const keep = src.slice();
    const out = developImage(src, W, H, PLAIN_LOOK);
    expect(out).toEqual(src);
    expect(out).not.toBe(src);
    developImage(src, W, H, lookOf({ brightness: 50, clarity: 50, glow: 50 }));
    expect(src).toEqual(keep);
  });

  it('亮度、對比、亮部、陰影、白色、黑色往對的方向', () => {
    const dark: Rgb = [60, 60, 60];
    const bright: Rgb = [200, 200, 200];
    expect(light(run(GRAY, { brightness: 60 }))).toBeGreaterThan(145);
    expect(light(run(GRAY, { brightness: -60 }))).toBeLessThan(110);
    expect(light(run(bright, { contrast: 60 }))).toBeGreaterThan(205);
    expect(light(run(dark, { contrast: 60 }))).toBeLessThan(55);
    expect(light(run(bright, { contrast: -60 }))).toBeLessThan(195);
    expect(light(run(bright, { highlights: -60 }))).toBeLessThan(190);
    expect(Math.abs(light(run(dark, { highlights: -60 })) - 60)).toBeLessThan(2);
    expect(light(run(dark, { shadows: 60 }))).toBeGreaterThan(75);
    expect(Math.abs(light(run([235, 235, 235], { shadows: 60 })) - 235)).toBeLessThan(3);
    expect(light(run(bright, { whites: 60 }))).toBeGreaterThan(215);
    expect(light(run(dark, { blacks: -60 }))).toBeLessThan(50);
  });

  it('純白、純黑不會被亮部、陰影弄灰', () => {
    expect(run([0, 0, 0], { shadows: 100 })).toEqual([0, 0, 0]);
    for (const look of [
      { clarity: 100 },
      { sharpness: 100 },
      { vibrance: 100 },
      { contrast: 100 },
    ]) {
      expect(run([255, 255, 255], look)).toEqual([255, 255, 255]);
      expect(run([0, 0, 0], look)).toEqual([0, 0, 0]);
    }
  });

  it('顏色：飽和度 −100 變灰；自然飽和度只加淡的顏色；灰不會被染色', () => {
    const skin: Rgb = [220, 190, 175];
    const red: Rgb = [230, 20, 30];
    expect(spread(run(skin, { saturation: -100 }))).toBeLessThanOrEqual(1);
    const more = spread(run(skin, { vibrance: 80 })) / spread(skin);
    expect(more).toBeGreaterThan(1.3);
    expect(spread(run(red, { vibrance: 80 })) / spread(red)).toBeLessThan(1.08);
    expect(run(GRAY, { vibrance: 100, saturation: 100 })).toEqual(GRAY);
    const warm = run(GRAY, { warmth: 60 });
    expect(warm[0]).toBeGreaterThan(warm[2]);
    expect(Math.abs(light(warm) - 128)).toBeLessThan(2);
    const cold = run(GRAY, { warmth: -60 });
    expect(cold[2]).toBeGreaterThan(cold[0]);
    const pink = run(GRAY, { tint: 60 });
    expect(pink[1]).toBeLessThan(pink[0]);
  });

  it('很暗的地方有一點點雜色，提亮之後不會變成一塊一塊的藍', () => {
    const out = run([8, 6, 14], { brightness: 40, shadows: 80, blacks: 40, vibrance: 40 });
    expect(light(out)).toBeGreaterThan(20);
    expect(spread(out)).toBeLessThan(22);
  });

  it('清晰度、銳利讓邊界更分明，負的變柔；柔光往旁邊暈開', () => {
    const edge = image((x) => (x < W / 2 ? [90, 90, 90] : [170, 170, 170]));
    const gap = (look: Partial<typeof PLAIN_LOOK>) => {
      const p = developImage(edge, W, H, lookOf(look));
      const row = (H >> 1) * W;
      return p[(row + W / 2) * 4]! - p[(row + W / 2 - 1) * 4]!;
    };
    expect(gap({ sharpness: 80 })).toBeGreaterThan(90);
    expect(gap({ clarity: 80 })).toBeGreaterThan(85);
    expect(gap({ clarity: -80 })).toBeLessThan(75);
    /* 暈多遠照圖的大小算：用一張長一點的圖 */
    const row = new Uint8ClampedArray(400 * 8 * 4).fill(255);
    for (let i = 0; i < 400 * 8; i++)
      if (Math.abs((i % 400) - 200) >= 20) row.set([40, 40, 40], i * 4);
    const soft = developImage(row, 400, 8, lookOf({ glow: 100 }));
    expect(soft[(4 * 400 + 178) * 4]).toBeGreaterThan(55);
    expect(soft[(4 * 400 + 100) * 4]).toBe(40);
  });

  it('四周變暗只暗四周；不透明度不動、全透明的不碰', () => {
    const p = developImage(flat(GRAY), W, H, lookOf({ vignette: 80 }));
    expect(p[0]).toBeLessThan(80);
    expect(mid(p)).toEqual(GRAY);
    const half = image(() => [90, 120, 150], 120);
    half[3] = 0;
    const q = developImage(half, W, H, lookOf({ brightness: 50, clarity: 40 }));
    expect([...q.slice(0, 4)]).toEqual([90, 120, 150, 0]);
    expect(q[7]).toBe(120);
  });

  it('整組變淡、變濃：夾在範圍裡，柔光不會是負的', () => {
    const look = lookOf({ contrast: 80, warmth: -80, glow: 40 });
    expect(scaleLook(look, 0.5)).toMatchObject({ contrast: 40, warmth: -40, glow: 20 });
    expect(scaleLook(look, 1.5)).toMatchObject({ contrast: 100, warmth: -100, glow: 60 });
    expect(isPlainLook(scaleLook(look, 0))).toBe(true);
  });

  it('自動補正：暗的圖提亮、灰的圖加對比；強度 0 不變、越強改越多', () => {
    const dark = lightStats(image((x) => [20 + x, 20 + x, 24 + x]));
    const pale = lightStats(image((x) => [120 + x, 118 + x, 122 + x]));
    expect(dark.mid).toBeLessThan(0.25);
    for (const kind of AUTO_KINDS) {
      expect(isPlainLook(autoLook(kind, 0, dark))).toBe(true);
      expect(autoLook(kind, 60, dark).brightness).toBeGreaterThan(10);
      const [a, b] = [autoLook(kind, 30, pale), autoLook(kind, 90, pale)];
      const sum = (l: typeof a) => LOOK_KEYS.reduce((s, k) => s + Math.abs(l[k]), 0);
      expect(sum(b)).toBeGreaterThan(sum(a));
    }
    expect(autoLook('crisp', 60, pale).contrast).toBeGreaterThan(40);
    expect(autoLook('soft', 60, pale).glow).toBeGreaterThan(0);
  });
});

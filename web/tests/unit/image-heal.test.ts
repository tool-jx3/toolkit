/** 消除：洞怎麼分塊、不用模型的補圖、接回去的顏色 */
import { describe, expect, it } from 'vitest';
import { blendHole, growHole, maskBoxes, patchFill, planHoles } from '@/core/image/heal';

type Rgb = readonly [number, number, number];
const paint = (w: number, h: number, at: (x: number, y: number) => Rgb) => {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) out.set([...at(x, y), 255], (y * w + x) * 4);
  return out;
};
const box = (w: number, h: number, x0: number, y0: number, x1: number, y1: number) => {
  const m = new Uint8Array(w * h);
  for (let y = y0; y < y1; y++) m.fill(1, y * w + x0, y * w + x1);
  return m;
};

describe('core/image/heal：分塊', () => {
  it('分開的各一塊、斜角相連算同一塊', () => {
    const m = box(40, 20, 2, 3, 6, 8);
    m[8 * 40 + 6] = 1;
    m[15 * 40 + 30] = 1;
    expect(maskBoxes(m, 40, 20)).toEqual([
      { x: 2, y: 3, width: 5, height: 6 },
      { x: 30, y: 15, width: 1, height: 1 },
    ]);
  });

  it('範圍夾在圖裡、至少一個窗、洞在裡面；很近的併成一塊、很遠的分開', () => {
    const image = { width: 2000, height: 1000 };
    const m = box(200, 100, 2, 2, 8, 8);
    m[5 * 200 + 12] = 1;
    m[90 * 200 + 190] = 1;
    const plans = planHoles(m, 200, 100, image);
    expect(plans).toHaveLength(2);
    for (const { hole, area } of plans) {
      expect(area.x).toBeGreaterThanOrEqual(0);
      expect(area.x + area.width).toBeLessThanOrEqual(2000);
      expect(area.y + area.height).toBeLessThanOrEqual(1000);
      expect(area.width).toBeGreaterThanOrEqual(512);
      expect(hole.x).toBeGreaterThanOrEqual(area.x);
      expect(hole.x + hole.width).toBeLessThanOrEqual(area.x + area.width);
    }
    expect(plans[0]!.hole).toEqual({ x: 20, y: 20, width: 110, height: 60 });
    expect(planHoles(new Uint8Array(200 * 100), 200, 100, image)).toEqual([]);
  });

  it('洞很大時範圍跟著放大；圖比窗小就整張拿去算', () => {
    const big = planHoles(box(200, 100, 50, 20, 110, 80), 200, 100, { width: 2000, height: 1000 });
    expect(big[0]!.area.width).toBe(1320);
    expect(big[0]!.area.height).toBe(1000);
    const small = planHoles(box(100, 80, 40, 40, 50, 50), 100, 80, { width: 100, height: 80 });
    expect(small[0]!.area).toEqual({ x: 0, y: 0, width: 100, height: 80 });
  });

  it('往外長一圈', () => {
    const m = growHole(box(21, 21, 10, 10, 11, 11), 21, 21, 3);
    expect(m[10 * 21 + 13]).toBe(1);
    expect(m[10 * 21 + 14]).toBe(0);
    expect(m[13 * 21 + 13]).toBe(0);
  });
});

describe('core/image/heal：不用模型的補圖', () => {
  const [w, h] = [96, 80];
  const off = (a: Float32Array, want: Uint8ClampedArray, mask: Uint8Array) => {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < mask.length; i++)
      if (mask[i])
        for (let c = 0; c < 3; c++, n++) sum += Math.abs(a[i * 3 + c]! - want[i * 4 + c]!);
    return sum / n;
  };
  const mask = box(w, h, 36, 30, 58, 50);
  const spoiled = (clean: Uint8ClampedArray) => {
    const out = clean.slice();
    for (let i = 0; i < mask.length; i++) if (mask[i]) out.set([255, 0, 0, 255], i * 4);
    return out;
  };

  it('漸層、橫的條紋補得和原本差不多；洞以外不動、每次結果一樣', () => {
    for (const at of [
      (x: number, y: number): Rgb => [80 + x, 100 + y, 160],
      (_: number, y: number): Rgb => (Math.floor(y / 8) % 2 ? [40, 60, 90] : [200, 190, 170]),
    ]) {
      const clean = paint(w, h, at);
      const src = spoiled(clean);
      const a = patchFill(src, mask, w, h);
      expect(off(a, clean, mask)).toBeLessThan(9);
      expect(a[0]).toBe(src[0]);
      expect(a).toEqual(patchFill(src, mask, w, h));
    }
  });
  it('整張都是洞、圖很小也不會壞', () => {
    expect(
      patchFill(
        paint(8, 8, () => [1, 2, 3]),
        new Uint8Array(64).fill(1),
        8,
        8,
      )[5],
    ).toBe(128);
    const tiny = patchFill(
      paint(5, 5, () => [90, 90, 90]),
      box(5, 5, 2, 2, 3, 3),
      5,
      5,
    );
    expect(Math.round(tiny[12 * 3]!)).toBe(90);
  });
});

describe('core/image/heal：接回原圖', () => {
  const [w, h] = [80, 60];
  const mask = box(w, h, 30, 20, 50, 40);
  const src = paint(w, h, (x) => [100 + x, 120, 140]);
  /** 補好的整塊偏亮偏紅 */
  const tinted = Float32Array.from({ length: w * h * 3 }, (_, i) => {
    const p = Math.floor(i / 3) * 4 + (i % 3);
    return src[p]! + [18, 9, -6][i % 3]!;
  });
  const at = (p: Uint8ClampedArray, x: number, y: number) => [
    ...p.slice((y * w + x) * 4, (y * w + x) * 4 + 4),
  ];

  it('融色：外圈差多少就把裡面拉回來；關掉就照補的樣子', () => {
    const on = at(blendHole(src, tinted, mask, w, h, { edge: 6 }), 40, 30);
    const want = [140, 120, 140, 255];
    on.forEach((v, i) => {
      expect(Math.abs(v - want[i]!)).toBeLessThanOrEqual(2);
    });
    const raw = at(blendHole(src, tinted, mask, w, h, { edge: 6, match: false }), 40, 30);
    expect(raw).toEqual([158, 129, 134, 255]);
  });
  it('塗的地方外面超過邊緣寬度的像素完全不變；漸漸淡入', () => {
    const p = blendHole(src, tinted, mask, w, h, { edge: 6, match: false });
    expect(at(p, 23, 30)).toEqual(at(src, 23, 30));
    const near = at(p, 29, 30)[0]! - at(src, 29, 30)[0]!;
    const far = at(p, 26, 30)[0]! - at(src, 26, 30)[0]!;
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
  });
  it('透明背景上的東西消掉之後也是透明的', () => {
    const clear = new Uint8ClampedArray(w * h * 4);
    for (let y = 24; y < 36; y++)
      for (let x = 34; x < 46; x++) clear.set([200, 30, 30, 255], (y * w + x) * 4);
    const p = blendHole(clear, new Float32Array(w * h * 3).fill(255), mask, w, h, { edge: 6 });
    expect(at(p, 40, 30)[3]).toBe(0);
  });
});

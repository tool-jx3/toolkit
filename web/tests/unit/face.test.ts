/** 對準臉（core/image/face）：頭在哪、放進框裡、裁一塊 */
import { describe, expect, it } from 'vitest';
import { type AlphaSource, faceFrame, faceRect, guessFace, headOf } from '@/core/image/face';
import { placedTransform } from '@/core/image/placement';

/** 頭是圓的、有脖子與身體；頭的中心在 (cx, 65) */
function person(w: number, h: number, cx: number): AlphaSource {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const head = Math.hypot(x - cx, y - 65) < 35;
      const neck = Math.abs(x - cx) < 8 && y >= 95 && y < 115;
      const body = Math.abs(x - cx) < 50 && y >= 115 && y < h - 10;
      if (head || neck || body) data[(y * w + x) * 4 + 3] = 255;
    }
  return { width: w, height: h, data };
}
const src = person(200, 400, 130);
const face = guessFace(src);

describe('對準臉', () => {
  it('頭的中心與大小', () => {
    const h = headOf(face);
    expect(h.x * 200).toBeCloseTo(130, -0.7);
    expect(Math.abs(h.y * 400 - 65)).toBeLessThan(15);
    expect(h.size * 400).toBeGreaterThan(60);
    expect(h.size * 400).toBeLessThan(90);
  });
  it('方框：頭在正中間，圖蓋滿框', () => {
    const box = { x: 0, y: 0, width: 100, height: 100 };
    const t = placedTransform(src, box, faceFrame(face, src, box));
    const h = headOf(face);
    /* 頭的中心落在框的哪裡 */
    expect(Math.abs(t.cx + (h.x - 0.5) * 200 * t.scale - 50)).toBeLessThan(8);
    expect(Math.abs(t.cy + (h.y - 0.5) * 400 * t.scale - 50)).toBeLessThan(8);
    expect(t.cx - 100 * t.scale).toBeLessThanOrEqual(1e-6);
    expect(t.cy - 200 * t.scale).toBeLessThanOrEqual(1e-6);
    expect(t.cx + 100 * t.scale).toBeGreaterThanOrEqual(100 - 1e-6);
  });
  it('裁一塊：在圖裡、比例對、含整顆頭', () => {
    for (const ratio of [1, 3 / 4, 16 / 9]) {
      const r = faceRect(face, src, ratio);
      expect(r.width / r.height).toBeCloseTo(ratio, 5);
      expect(r.x).toBeGreaterThanOrEqual(-1e-6);
      expect(r.y).toBeGreaterThanOrEqual(-1e-6);
      expect(r.x + r.width).toBeLessThanOrEqual(200 + 1e-6);
      expect(r.y).toBeLessThan(34);
      expect(r.y + r.height).toBeGreaterThan(98);
    }
  });
  it('整張透明：不會算出壞的數字', () => {
    const none = guessFace({ width: 10, height: 20, data: new Uint8ClampedArray(800) });
    const p = faceFrame(none, { width: 10, height: 20 }, { width: 5, height: 5 });
    expect(Object.values(p).every(Number.isFinite)).toBe(true);
  });
});

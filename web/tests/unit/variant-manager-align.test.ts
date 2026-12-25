/** 角色差分管理器的「同一個位置裁切」：在別的差分裡找出裁好的那張的位置（純計算）。 */
import { describe, expect, it } from 'vitest';
import { createRandom } from '@/core/timeline/random';
import {
  halve,
  locate,
  type Plane,
  planeOf,
  resized,
  verdictOf,
} from '@/tools/portrait-size/variant-manager/align';

type Rgba = [number, number, number, number];
interface Pic {
  w: number;
  h: number;
  data: Uint8ClampedArray;
}
/** 去背的立繪：身體、頭、頭髮、眼睛、嘴；mood 換嘴巴和眼睛 */
function person(w: number, h: number, dx: number, dy: number, mood: 0 | 1 | 2, k = 1): Pic {
  const data = new Uint8ClampedArray(w * h * 4);
  const blob = (cx: number, cy: number, rx: number, ry: number, c: Rgba) => {
    const [x0, y0, a, b] = [cx * k + dx, cy * k + dy, rx * k, ry * k];
    for (let y = Math.max(0, Math.floor(y0 - b)); y < Math.min(h, y0 + b); y++)
      for (let x = Math.max(0, Math.floor(x0 - a)); x < Math.min(w, x0 + a); x++)
        if (((x - x0) / a) ** 2 + ((y - y0) / b) ** 2 <= 1) data.set(c, (y * w + x) * 4);
  };
  blob(150, 420, 110, 220, [60, 80, 150, 255]);
  blob(150, 300, 60, 40, [230, 230, 240, 255]);
  blob(150, 130, 90, 100, [50, 40, 70, 255]);
  blob(150, 145, 66, 76, [250, 222, 205, 255]);
  blob(118, 90, 40, 26, [50, 40, 70, 255]);
  for (const x of [124, 178]) blob(x, 145, 11, mood === 1 ? 3 : 15, [70, 60, 140, 255]);
  blob(150, 190, mood === 2 ? 16 : 9, mood === 2 ? 14 : 3, [180, 60, 70, 255]);
  const r = createRandom('cloth');
  for (let i = 0; i < 26; i++)
    blob(60 + r.next() * 180, 330 + r.next() * 220, 6, 6, [200, 180, 90, 255]);
  return { w, h, data };
}
const plane = (p: Pic): Plane => planeOf(p.data, p.w, p.h);
function crop(p: Pic, x0: number, y0: number, w: number, h: number): Pic {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [sx, sy] = [x + x0, y + y0];
      if (sx < 0 || sy < 0 || sx >= p.w || sy >= p.h) continue;
      const at = (sy * p.w + sx) * 4;
      data.set(p.data.subarray(at, at + 4), (y * w + x) * 4);
    }
  return { w, h, data };
}

describe('同一個位置裁切', () => {
  const base = person(420, 640, 40, 20, 0);
  const cut = plane(crop(base, 90, 30, 220, 240));
  it('同一張圖：找回原本的位置、完全一致', () => {
    const p = locate(cut, plane(base));
    expect([p.x, p.y, p.scale]).toEqual([90, 30, 1]);
    expect(p.score).toBeGreaterThan(0.999);
  });
  it('表情不同、畫布大小不同、人物的位置不同：差 1 px 以內', () => {
    for (const mood of [1, 2] as const)
      for (const [w, h, dx, dy] of [
        [420, 640, 40, 20],
        [600, 800, 170, 95],
        [380, 600, 12, 0],
      ] as const) {
        const p = locate(cut, plane(person(w, h, dx, dy, mood)));
        expect(Math.abs(p.x - (dx + 50))).toBeLessThanOrEqual(1);
        expect(Math.abs(p.y - (dy + 10))).toBeLessThanOrEqual(1);
        expect(verdictOf(p.score)).toBe('good');
      }
  });
  it('裁切範圍超出圖的邊也找得到（外面當透明）', () => {
    const wide = plane(crop(base, 20, -30, 320, 320));
    const p = locate(wide, plane(person(420, 640, 40, 20, 2)));
    expect(Math.abs(p.x - 20)).toBeLessThanOrEqual(1);
    expect(Math.abs(p.y + 30)).toBeLessThanOrEqual(1);
  });
  it('大小不一樣：開了才找得到', () => {
    const big = plane(person(700, 1000, 60, 40, 1, 1.4));
    const p = locate(cut, big, { anyScale: true });
    expect(p.scale).toBeGreaterThan(1.36);
    expect(p.scale).toBeLessThan(1.44);
    expect(Math.abs(p.x - (60 + 50 * 1.4))).toBeLessThanOrEqual(5);
    expect(Math.abs(p.y - (40 + 10 * 1.4))).toBeLessThanOrEqual(5);
    expect(p.score).toBeGreaterThan(locate(cut, big).score);
  });
  it('大小一樣時開著也不會縮放（整張圖比、表情不同）', () => {
    const whole = plane(person(420, 640, 60, 30, 0));
    const p = locate(whole, plane(person(420, 640, 40, 50, 2)), { anyScale: true });
    expect(p.scale).toBeCloseTo(1, 2);
    expect(Math.abs(p.x + 20)).toBeLessThanOrEqual(3);
    expect(Math.abs(p.y - 20)).toBeLessThanOrEqual(3);
  });
  it('不相干的圖要請人檢查；空白的圖是 0 分', () => {
    const r = createRandom('noise');
    const data = new Uint8ClampedArray(300 * 400 * 4).map(() => r.next() * 255);
    expect(verdictOf(locate(cut, planeOf(data, 300, 400)).score)).toBe('check');
    expect(locate(cut, planeOf(new Uint8ClampedArray(300 * 400 * 4), 300, 400)).score).toBe(0);
  });
  it('縮小與縮放不會跑出範圍外的值', () => {
    const p = plane(base);
    for (const q of [halve(p), resized(p, 0.37), resized(p, 1.6), halve(halve(resized(p, 0.01)))]) {
      expect(q.w).toBeGreaterThan(0);
      for (const v of [...q.l.slice(0, 900), ...q.a.slice(0, 900)]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1.0001);
      }
    }
  });
});

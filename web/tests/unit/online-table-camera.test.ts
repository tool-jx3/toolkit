import { describe, expect, it } from 'vitest';
import {
  type Camera,
  fitCamera,
  pin,
  snapTo,
  toBoard,
  toScreen,
} from '@/tools/online-table/board/camera';

const v = { w: 900, h: 600 };
const cams: Camera[] = [
  { cx: 12, cy: 8, zoom: 40, tilt: 0, yaw: 0 },
  { cx: 3, cy: 9, zoom: 55, tilt: 55, yaw: 30 },
  { cx: 20, cy: 2, zoom: 22, tilt: 68, yaw: 215 },
];

describe('線上跑團桌的鏡頭', () => {
  it('盤面 → 畫面 → 盤面回到同一點', () => {
    for (const c of cams)
      for (const p of [
        { x: 12, y: 8 },
        { x: 5, y: 10 },
        { x: 18.5, y: 3.25 },
      ]) {
        const s = toScreen(c, v, p);
        if (s.y < -200 || s.y > 900) continue;
        const back = toBoard(c, v, s);
        expect(back.x).toBeCloseTo(p.x, 6);
        expect(back.y).toBeCloseTo(p.y, 6);
      }
  });
  it('縮放、旋轉時游標底下的點不動', () => {
    for (const c of cams) {
      const s = { x: 610, y: 420 };
      const at = toBoard(c, v, s);
      const next = pin({ ...c, zoom: c.zoom * 1.3, yaw: c.yaw + 20, tilt: 40 }, v, s, at);
      const back = toBoard(next, v, s);
      expect(back.x).toBeCloseTo(at.x, 6);
      expect(back.y).toBeCloseTo(at.y, 6);
    }
  });
  it('平面時整張地圖都在畫面裡', () => {
    const c = fitCamera(v, 24, 16);
    const a = toScreen(c, v, { x: 0, y: 0 });
    const b = toScreen(c, v, { x: 24, y: 16 });
    expect(a.x).toBeGreaterThanOrEqual(0);
    expect(a.y).toBeGreaterThanOrEqual(0);
    expect(b.x).toBeLessThanOrEqual(v.w);
    expect(b.y).toBeLessThanOrEqual(v.h);
  });
  it('整數大小對齊格子，其他對齊半格', () => {
    expect(snapTo({ x: 3.4, y: 2.6 }, 1)).toEqual({ x: 3, y: 3 });
    expect(snapTo({ x: 3.3, y: 2.6 }, 0.5)).toEqual({ x: 3.5, y: 2.5 });
  });
});

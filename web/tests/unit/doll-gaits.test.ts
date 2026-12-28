import { describe, expect, it } from 'vitest';
import { plainFigure } from '@/core/doll/doc';
import { standing } from '@/core/doll/figures';
import { GAITS, gaitAt, gaitName, SPEED } from '@/core/doll/gaits';
import { moving } from '@/core/doll/motions';
import { FOOT_H } from '@/core/doll/skeleton';

const ALL = [...GAITS.map((g) => g.speed), 1.1, 2.2, 3.7, 6.3];
/** 這一刻每個關節在地面座標的位置（公分） */
const at = (speed: number, p: number) => {
  const { cycle, spec } = gaitAt(speed);
  const f = plainFigure('me');
  const make = { kind: 'whole', spec } as const;
  const m = moving(f, { id: 'gait', name: '', en: '', seconds: cycle, make }, p);
  const s = standing({ ...f, ...m });
  const world = (j: 'footL' | 'footR' | 'toeL' | 'shinL' | 'hips' | 'handL') =>
    s.place[j].p.clone().applyMatrix4(s.matrix);
  return { world, joints: m.joints, scale: s.matrix.getMaxScaleOnAxis() };
};

describe('散步到衝刺的步伐', () => {
  it('頭尾接得起來，轉一圈沒有哪個關節突然跳一下', () => {
    for (const speed of ALL) {
      const n = 60;
      const frames = Array.from({ length: n + 1 }, (_, i) => at(speed, i / n));
      for (let i = 1; i <= n; i++)
        for (const j of ['thighL', 'shinL', 'footL', 'armL', 'foreL', 'hips', 'chest'] as const) {
          const [a, b] = [frames[i - 1]!.joints[j], frames[i]!.joints[j]];
          const jump = Math.max(...a.map((v, k) => Math.abs(v - b[k]!)));
          expect(jump, `${speed} ${j} ${i}`).toBeLessThan(26);
        }
      expect(frames[0]!.joints).toEqual(frames[n]!.joints);
    }
  });
  it('平踩的那段時間，腳照地面的速度往後退，不打滑', () => {
    for (const speed of ALL) {
      const { cycle } = gaitAt(speed);
      /* 走得越快，整個腳掌貼地的時候越早 */
      const from = speed < 2 ? 0.14 : speed < 3 ? 0.09 : speed < 5 ? 0.045 : 0.035;
      const [a, b] = [from, from + 0.03].map((p) => at(speed, p));
      const moved = (a!.world('footL').z - b!.world('footL').z) / a!.scale;
      expect(Math.abs(moved / 100 / (0.03 * cycle) / speed - 1), `${speed}`).toBeLessThan(0.1);
    }
  });
  it('腳不會踩進地裡；跑的時候有兩隻腳都離地的一刻，走路沒有', () => {
    for (const speed of ALL) {
      const low = Array.from({ length: 40 }, (_, i) => {
        const v = at(speed, i / 40);
        return Math.min(v.world('footL').y, v.world('footR').y) / v.scale;
      });
      expect(Math.min(...low), `${speed}`).toBeGreaterThan(FOOT_H - 2);
      if (speed <= 1.5) expect(Math.max(...low), `${speed}`).toBeLessThan(FOOT_H + 6);
      if (speed >= 3) expect(Math.max(...low), `${speed}`).toBeGreaterThan(FOOT_H + 5);
    }
  });
  it('左右差半圈：左腳在前時左手在後', () => {
    const v = at(1.45, 0);
    expect(v.world('footL').z).toBeGreaterThan(v.world('footR').z + 40);
    expect(v.world('handL').z).toBeLessThan(v.world('hips').z);
    expect(gaitName(1.45)).toBe('走路');
    expect(gaitName(6.9)).toBe('衝刺');
    expect(gaitAt(99).speed).toBe(SPEED.max);
  });
});

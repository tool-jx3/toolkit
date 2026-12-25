/** 一段動作的檔案（core/doll/track）：取樣、播放、寫出再讀回來、看不懂的檔案。 */
import { describe, expect, it } from 'vitest';
import { plainFigure } from '@/core/doll/doc';
import { bakeTrack, encodeTrack, parseTrack, TRACK_FRAMES, trackAt } from '@/core/doll/track';
import { type Moment, momentOf } from '@/core/doll/tween';

const at = (more: Partial<Moment> = {}): Moment => ({ ...momentOf(plainFigure('a')), ...more });
describe('pose track', () => {
  it('每秒 15 格，太長的會放寬間隔', () => {
    expect(bakeTrack('短', 2, () => at()).frames).toHaveLength(30);
    expect(bakeTrack('很短', 0.01, () => at()).frames).toHaveLength(2);
    const seen: number[] = [];
    const long = bakeTrack('長', 100, (t) => {
      seen.push(t);
      return at();
    });
    expect(long.frames).toHaveLength(TRACK_FRAMES);
    expect(Math.max(...seen)).toBeLessThan(100);
  });
  it('播的時候格與格之間補滿，最後一格接回第一格；轉過 180 度走近的那一邊', () => {
    const t = {
      name: '',
      seconds: 1,
      frames: [at({ x: 0, turn: 170 }), at({ x: 10, turn: -170 })],
    };
    expect(trackAt(t, 0).x).toBe(0);
    expect(trackAt(t, 0.25).x).toBeCloseTo(5);
    expect(trackAt(t, 0.25).turn).toBeCloseTo(180);
    expect(trackAt(t, 0.75).x).toBeCloseTo(5);
    expect(trackAt(t, 1).x).toBe(0);
  });
  it('寫出再讀回來一樣', () => {
    const plain = plainFigure('a');
    const t = bakeTrack('深蹲', 1, (s) =>
      at({
        x: 12.5,
        turn: 200,
        lift: s * 40,
        hip: [3, -4],
        joints: { ...plain.joints, armL: [10, s * 20, -30] },
        hands: { ...plain.hands, R: { ...plain.hands.R, index: 60 } },
      }),
    );
    const back = parseTrack(encodeTrack(t))!;
    expect(back.name).toBe('深蹲');
    expect(back.frames).toHaveLength(15);
    for (const i of [0, 7, 14]) {
      const [a, b] = [t.frames[i]!, back.frames[i]!];
      expect(b.x).toBe(12.5);
      expect(b.turn).toBe(200);
      expect(b.hip).toEqual([3, -4]);
      expect(b.lift).toBeCloseTo(a.lift, 0);
      for (const k of [0, 1, 2]) expect(b.joints.armL[k]).toBeCloseTo(a.joints.armL[k]!, 0);
    }
  });
  it('別的檔案、壞掉的檔案是 null', () => {
    expect(parseTrack('不是 JSON')).toBeNull();
    expect(parseTrack('{"format":"別的"}')).toBeNull();
    const good = JSON.parse(encodeTrack(bakeTrack('x', 1, () => at())));
    expect(parseTrack(JSON.stringify({ ...good, frames: [[1, 2]] }))).toBeNull();
    expect(parseTrack(JSON.stringify({ ...good, frames: [] }))).toBeNull();
  });
});

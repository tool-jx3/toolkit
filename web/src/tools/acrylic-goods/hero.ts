/** 示範的人物（2026-12-25 換成本站的 Q 版角色） */
import { sampleCharacter } from '@/core/chibi/character';
import { figure } from '@/core/chibi/figure';
import type { Mood } from '@/core/chibi/parts';
import { pictureSvg } from '@/core/vector';

const [W, H] = [360, 520];
const K = 0.405;
/** 範例角色裡的「魔法學徒」 */
const WHO = 2;
const FRONT: Mood = {
  eyeL: 'open',
  eyeR: 'open',
  brow: 'soft',
  mouth: 'cat',
  blush: 'soft',
  marks: [],
};
const LAUGH: Mood = { ...FRONT, eyeL: 'happy', eyeR: 'happy', mouth: 'laugh' };

/** 背面：同一個姿勢左右相反、換一個表情，外框才對得起來 */
export function heroSvg(back: boolean, scale = 1): string {
  return pictureSvg({
    width: W * scale,
    height: H * scale,
    items: [
      {
        type: 'group',
        x: (W / 2) * scale,
        y: (H - 12 - 592 * K) * scale,
        scale: K * scale,
        mirror: back,
        items: figure(
          sampleCharacter(WHO),
          { mood: back ? LAUGH : FRONT, pose: 'wave', flip: false, turn: 0, eyeSize: 100 },
          10,
        ),
      },
    ],
  });
}

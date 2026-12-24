/** 給畫圖 AI 的提示詞（規格 3.9）。純計算。 */
import type { MapKind } from '@/core/doll/stage';
import { facing, type Turn } from './angles';
import { clipNow, frameAt, type HandDoc } from './model';
import { FAMILY, type FamilyId, isProp, propName } from './props';
import { FAMILY_LABEL } from './strings';

const KIND: Record<MapKind, readonly [string, string]> = {
  doll: ['手的立體參考圖', 'a 3D reference render of the hand'],
  line: ['手的線稿', 'a line drawing of the hand'],
  depth: ['手的深度圖，越白越近', 'a depth map of the hand, white is near'],
  bones: ['手的骨架圖', 'an OpenPose hand skeleton'],
};
const FACE = {
  back: ['看得到手背', 'the back of the hand faces the viewer'],
  palm: ['看得到掌心', 'the palm faces the viewer'],
  thumb: ['從拇指那一側看', 'seen from the thumb side'],
  little: ['從小指那一側看', 'seen from the little finger side'],
  tips: ['指尖朝著鏡頭', 'the fingertips point at the viewer'],
} as const;
const clean = (s: string) => s.trim().replace(/[。．.，,；;\s]+$/u, '');

export function promptOf(
  d: HandDoc,
  at: number,
  kind: MapKind,
  look: Turn,
  english: boolean,
  who: string,
): string {
  const c = clipNow(d);
  const [zh, en] = KIND[kind];
  const name = clean(who);
  const f = frameAt(d, at);
  const hand = f.hands[0]!;
  const both = f.hands.length > 1;
  const [faceZh, faceEn] = FACE[facing(look, hand)];
  const tall =
    look.pitch > 40
      ? ['從上往下看', 'high angle']
      : look.pitch < -25
        ? ['從下往上看', 'low angle']
        : null;
  /* 換過的東西才寫：沒換的動作名稱裡已經有了 */
  const swapped = d.props
    ? c.families.flatMap((k: FamilyId) => {
        const to = d.swap[k];
        return to && to !== FAMILY[k].list[0] && isProp(to)
          ? [`${FAMILY_LABEL[k]}是${propName(to)}`]
          : [];
      })
    : [];
  const robot = d.type === 'robot';
  if (english)
    return [
      `Draw ${name ? `${name}: ` : ''}a close-up of ${both ? 'two hands' : `a ${d.lead === 'l' ? 'left' : 'right'} hand`}, ${c.en}.`,
      robot ? 'The hand is a mechanical robot hand.' : '',
      d.props ? '' : 'Nothing is held in the hand.',
      swapped.length ? 'Follow the held object in the attached image.' : '',
      `Camera: ${[faceEn, ...(tall ? [tall[1]] : [])].join(', ')}.`,
      `The attached image is ${en}. Follow the bend and direction of every finger exactly. Each hand has exactly five fingers, with the thumb on the correct side.`,
    ]
      .filter(Boolean)
      .join('\n');
  return [
    `請畫${name ? `${name}的` : ''}${both ? '兩隻手' : d.lead === 'l' ? '左手' : '右手'}特寫：${c.name}（${c.en}）。`,
    robot ? '手是機械手。' : '',
    d.props ? '' : '手上沒有東西。',
    swapped.length ? `${swapped.join('，')}。` : '',
    `鏡頭：${[faceZh, ...(tall ? [tall[0]] : [])].join('，')}。`,
    `附上的圖是${zh}，每一根手指彎的程度和方向都照著它。每隻手剛好五根手指，拇指在正確的那一側。`,
  ]
    .filter(Boolean)
    .join('\n');
}

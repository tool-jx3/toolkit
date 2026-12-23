/** 給畫圖 AI 的提示詞（規格 3.9）。純計算。 */

import type { Crop, Look, MapKind } from '@/core/doll/stage';
import {
  CROP_WORDS,
  heightWords,
  holdWords,
  KIND_WORDS,
  poseWords,
  sideWords,
  thingWords,
} from '@/core/doll/words';
import type { DollDoc } from './model';

export const PROMPTS = ['swap', 'draw', 'tags'] as const;
/** swap＝照這個姿勢重畫我的角色；draw＝從頭畫一張；tags＝標籤 */
export type PromptKind = (typeof PROMPTS)[number];

export interface PromptInput {
  doc: Pick<DollDoc, 'figures' | 'things' | 'props'>;
  kind: MapKind;
  look: Pick<Look, 'yaw' | 'pitch'>;
  crop: Crop;
  prompt: PromptKind;
  english: boolean;
  /** 角色的說明（自己寫） */
  who: string;
  /** 還要保留或加上什麼（自己寫） */
  keep: string;
  /** 寫不寫姿勢的名稱 */
  pose: boolean;
}

const clean = (s: string) => s.trim().replace(/[。．.，,；;\s]+$/u, '');

export function promptOf(i: PromptInput): string {
  const { doc } = i;
  const n = doc.figures.length;
  const turn = n === 1 ? doc.figures[0]!.turn : 0;
  const side = sideWords(i.look.yaw - turn);
  const height = heightWords(i.look.pitch);
  /* 從正上方看時，前後左右沒有意義 */
  const angle = i.look.pitch > 65 ? [height] : [side, height];
  const crop = CROP_WORDS[i.crop];
  const pose = i.pose ? poseWords(doc, i.look.yaw) : null;
  const hold = holdWords(doc);
  const things = thingWords(doc);
  const who = clean(i.who);
  const keep = clean(i.keep);
  const [kindZh, kindEn] = KIND_WORDS[i.kind];

  if (i.prompt === 'tags') {
    const count = n === 1 ? 'solo' : `${n}people, multiple people`;
    return [
      who,
      count,
      pose?.[1],
      hold?.[1],
      things?.[1],
      ...angle.map((a) => a.tag),
      crop.tag,
      keep,
      'simple background',
    ]
      .filter(Boolean)
      .join(', ');
  }
  if (i.prompt === 'draw') {
    if (i.english) {
      const subject = who || (n === 1 ? 'a character' : `${n} characters`);
      return [
        `Draw ${subject}${pose ? `, ${pose[1]}` : ''}.`,
        hold ? `Props: ${hold[1]}.` : '',
        things ? `Set pieces: ${things[1]}.` : '',
        `Camera: ${angle.map((a) => a.en).join(', ')}, ${crop.en}.`,
        `Use the attached image (${kindEn}) only as the pose, proportion and camera reference. Do not draw the mannequin itself.`,
        keep ? `${keep}.` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    return [
      `請畫${who || (n === 1 ? '一個角色' : `${n} 個角色`)}。`,
      pose ? `姿勢：${pose[0]}（${pose[1]}）。` : '姿勢：照附上的圖。',
      hold ? `手上的東西：${hold[0]}。` : '',
      things ? `場景裡有：${things[0]}。` : '',
      `鏡頭：${angle.map((a) => a.zh).join('，')}，${crop.zh}。`,
      `附上的圖是${kindZh}，只用來看姿勢、比例和鏡頭，不要把它本身畫出來。`,
      keep ? `${keep}。` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
  if (i.english)
    return [
      `Redraw the character${n > 1 ? 's' : ''} from the first image in the pose shown in the second image.`,
      `The second image is ${kindEn}. Use it only for the pose, the limb positions, the direction of the head and the camera; do not copy its surface, seams or colors.`,
      `Keep the character's face, hairstyle, outfit, colors and art style exactly as in the first image.${who ? ` The character: ${who}.` : ''}`,
      pose ? `Pose: ${pose[1]}.` : '',
      hold ? `Props: ${hold[1]}.` : '',
      things ? `Set pieces: ${things[1]}.` : '',
      `Camera: ${angle.map((a) => a.en).join(', ')}, ${crop.en}.`,
      'Left and right hands and the finger poses must match the second image. No extra limbs.',
      keep ? `${keep}.` : '',
    ]
      .filter(Boolean)
      .join('\n');
  return [
    `請把第一張圖的角色，照第二張圖的姿勢重新畫一張。`,
    `第二張圖是${kindZh}，只用來看姿勢、手腳的位置、頭的方向和鏡頭；不要把它的表面、接縫或顏色畫出來。`,
    `角色的臉、髮型、服裝、配色和畫風都要和第一張圖一樣。${who ? `角色是${who}。` : ''}`,
    pose ? `姿勢：${pose[0]}。` : '',
    hold ? `手上的東西：${hold[0]}。` : '',
    things ? `場景裡有：${things[0]}。` : '',
    `鏡頭：${angle.map((a) => a.zh).join('，')}，${crop.zh}。`,
    '左手右手、手指的樣子要和第二張圖一樣，不要多出手腳。',
    keep ? `${keep}。` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** 給畫圖 AI 的提示詞（規格 3.9）。純計算。 */
import { wrap } from './angles';
import { poseOf } from './library';
import type { DollDoc } from './model';
import { SIDES } from './skeleton';
import type { Crop, Look, MapKind } from './stage';
import { HELD_EN, HELD_LABEL, SCENERY_EN, SCENERY_LABEL } from './strings';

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

interface Words {
  zh: string;
  en: string;
  tag: string;
}
const w = (zh: string, en: string, tag: string): Words => ({ zh, en, tag });

/** 從哪邊看（yaw 是相對於人的正面） */
export function sideWords(yaw: number): Words {
  const v = wrap(yaw);
  const a = Math.abs(v);
  /* 鏡頭在人的左邊（+）時，看到的是身體的左側、臉朝畫面的左邊 */
  const to = v > 0 ? ['左', 'left'] : ['右', 'right'];
  if (a < 14) return w('正面', 'front view', 'from front');
  if (a < 66)
    return w(
      `斜前方，臉朝畫面的${to[0]}邊`,
      `three-quarter front view, facing the ${to[1]} side of the image`,
      'three-quarter view',
    );
  if (a < 114)
    return w(
      `側面，臉朝畫面的${to[0]}邊`,
      `side profile view, facing ${to[1]}`,
      'from side, profile',
    );
  if (a < 166) return w('斜後方', 'three-quarter back view', 'from behind, three-quarter view');
  return w('背面', 'back view, seen from behind', 'from behind');
}
export function heightWords(pitch: number): Words {
  if (pitch > 65) return w('從正上方往下看', "bird's-eye view from directly above", 'from above');
  if (pitch > 18) return w('從高處往下看', 'high angle shot looking down', 'from above');
  if (pitch < -8) return w('從低處往上看', 'low angle shot looking up', 'from below');
  return w('平視', 'eye-level camera', '');
}
const CROP_WORDS: Record<Crop, Words> = {
  full: w('全身都要入鏡', 'full body in frame, head to toe', 'full body'),
  knee: w('膝蓋以上', 'framed from the knees up', 'cowboy shot'),
  half: w('上半身', 'framed from the waist up', 'upper body'),
  bust: w('胸口以上', 'head and shoulders portrait', 'portrait'),
  face: w('臉部特寫', 'close-up of the face', 'close-up'),
};
const KIND_WORDS: Record<MapKind, [string, string]> = {
  doll: ['素面的人偶', 'a plain mannequin'],
  depth: ['深度圖（越白越近）', 'a depth map (brighter means closer)'],
  bones: ['OpenPose 骨架圖', 'an OpenPose skeleton'],
  line: ['人偶的線稿', 'a line drawing of a mannequin'],
};

/** 畫面上由左到右的人 */
function inOrder(d: PromptInput['doc'], yaw: number) {
  const a = (yaw * Math.PI) / 180;
  const at = (f: { x: number; z: number }) => f.x * Math.cos(a) - f.z * Math.sin(a);
  return [...d.figures].sort((p, q) => at(p) - at(q));
}

/** 姿勢的說明：[中文, 英文]；自己從頭調的沒有 */
export function poseWords(d: PromptInput['doc'], yaw: number): [string, string] | null {
  const list = inOrder(d, yaw);
  const poses = list.map((f) => poseOf(f.pose));
  const first = poses[0];
  if (first && poses.every((p) => p === first)) return [first.name, first.en];
  if (!poses.some(Boolean)) return null;
  if (list.length === 1) return first ? [first.name, first.en] : null;
  return [
    poses.map((p, i) => `左邊數來第 ${i + 1} 個人${p ? p.name : '照圖上的姿勢'}`).join('，'),
    poses
      .map((p, i) => `person ${i + 1} from the left: ${p ? p.en : 'as shown in the pose image'}`)
      .join('; '),
  ];
}
/** 手上的東西 */
function holdWords(d: PromptInput['doc']): [string, string] | null {
  if (!d.props) return null;
  const zh: string[] = [];
  const en: string[] = [];
  for (const f of d.figures) {
    const both = f.held.L.kind === f.held.R.kind;
    for (const s of SIDES) {
      const k = f.held[s].kind;
      if (k === 'none' || (both && s === 'R')) continue;
      const two = both || !!f.bond;
      zh.push(`${two ? '雙手' : s === 'L' ? '左手' : '右手'}拿著${HELD_LABEL[k]}`);
      en.push(
        two
          ? `${HELD_EN[k]} held with both hands`
          : `${HELD_EN[k]} in the ${s === 'L' ? 'left' : 'right'} hand`,
      );
    }
  }
  return zh.length ? [[...new Set(zh)].join('、'), [...new Set(en)].join(', ')] : null;
}
function thingWords(d: PromptInput['doc']): [string, string] | null {
  if (!d.props || !d.things.length) return null;
  const kinds = [...new Set(d.things.map((t) => t.kind))];
  return [
    kinds.map((k) => SCENERY_LABEL[k]).join('、'),
    kinds.map((k) => SCENERY_EN[k]).join(', '),
  ];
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

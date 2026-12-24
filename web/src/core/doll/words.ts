/** 把姿勢、手上的東西、鏡頭寫成中英文（人物姿勢參考、角色提示詞共用）。純計算。 */
import { wrap } from './angles';
import type { DollDoc } from './doc';
import { HELD_EN, HELD_LABEL, SCENERY_EN, SCENERY_LABEL } from './labels';
import { poseOf } from './library';
import { SIDES } from './skeleton';
import type { Crop, MapKind } from './stage';

type Scene = Pick<DollDoc, 'figures' | 'things' | 'props'>;
export interface Words {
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
export const CROP_WORDS: Record<Crop, Words> = {
  full: w('全身都要入鏡', 'full body in frame, head to toe', 'full body'),
  knee: w('膝蓋以上', 'framed from the knees up', 'cowboy shot'),
  half: w('上半身', 'framed from the waist up', 'upper body'),
  bust: w('胸口以上', 'head and shoulders portrait', 'portrait'),
  face: w('臉部特寫', 'close-up of the face', 'close-up'),
};
export const KIND_WORDS: Record<MapKind, [string, string]> = {
  doll: ['素面的人偶', 'a plain mannequin'],
  depth: ['深度圖（越白越近）', 'a depth map (brighter means closer)'],
  bones: ['OpenPose 骨架圖', 'an OpenPose skeleton'],
  line: ['人偶的線稿', 'a line drawing of a mannequin'],
};

/** 畫面上由左到右的人 */
function inOrder(d: Scene, yaw: number) {
  const a = (yaw * Math.PI) / 180;
  const at = (f: { x: number; z: number }) => f.x * Math.cos(a) - f.z * Math.sin(a);
  return [...d.figures].sort((p, q) => at(p) - at(q));
}

/** 姿勢的說明：[中文, 英文]；自己從頭調的沒有 */
export function poseWords(d: Scene, yaw: number): [string, string] | null {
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
export function holdWords(d: Scene): [string, string] | null {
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
export function thingWords(d: Scene): [string, string] | null {
  if (!d.props || !d.things.length) return null;
  const kinds = [...new Set(d.things.map((t) => t.kind))];
  return [
    kinds.map((k) => SCENERY_LABEL[k]).join('、'),
    kinds.map((k) => SCENERY_EN[k]).join(', '),
  ];
}

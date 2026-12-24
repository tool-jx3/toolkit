/** 給畫圖 AI 的提示詞（規格 3.9）。純計算。 */
import { wrap } from '@/core/doll/angles';
import type { Look, MapKind } from '@/core/doll/stage';
import { TOOLS } from './catalog';
import { LIST } from './library';
import { clipNow, type GymDoc, mistakeNow } from './model';

const KIND: Record<MapKind, readonly [string, string]> = {
  doll: ['立體參考圖', 'a 3D reference render of the pose'],
  line: ['線稿', 'a line drawing of the pose'],
  depth: ['深度圖，越白越近', 'a depth map, white is near'],
  bones: ['骨架圖', 'an OpenPose skeleton'],
};
const TOOL_EN: Record<string, string> = {
  barbell: 'a barbell',
  dumbbell: 'dumbbells',
  kettlebell: 'a kettlebell',
  cable: 'a cable machine',
  machine: 'a gym machine',
  band: 'a resistance band',
  strap: 'suspension straps',
};
const clean = (s: string) => s.trim().replace(/[。．.，,；;\s]+$/u, '');
/** 看到人的哪一面：人大致面向前面（+z） */
function side(yaw: number): readonly [string, string] {
  const a = Math.abs(wrap(yaw));
  if (a < 22) return ['正面', 'front view'];
  if (a < 68) return ['斜前方', 'three-quarter front view'];
  if (a < 112) return ['側面', 'side view'];
  if (a < 158) return ['斜後方', 'three-quarter back view'];
  return ['背面', 'back view'];
}

export function promptOf(
  d: GymDoc,
  kind: MapKind,
  look: Pick<Look, 'yaw' | 'pitch'>,
  english: boolean,
  who: string,
): string {
  const c = clipNow(d);
  const m = mistakeNow(d);
  const name = clean(who);
  const [zh, en] = KIND[kind];
  const [sideZh, sideEn] = side(look.yaw);
  const tall =
    look.pitch > 30
      ? ['從上往下看', 'high angle']
      : look.pitch < -12
        ? ['從下往上看', 'low angle']
        : null;
  const gear = d.gear === 'none' ? [] : c.tools.filter((i) => TOOL_EN[LIST.tools[i]!]);
  const pretty = kind === 'doll' || kind === 'line';
  if (english)
    return [
      `Draw ${name || `a ${d.sex === 'female' ? 'woman' : 'man'}`} doing this exercise: ${c.en}.`,
      m && d.wrong ? 'The form is intentionally wrong. Keep it exactly as shown.' : '',
      gear.length ? `Equipment: ${gear.map((i) => TOOL_EN[LIST.tools[i]!]).join(', ')}.` : '',
      `Camera: ${[sideEn, ...(tall ? [tall[1]] : [])].join(', ')}.`,
      `The attached image is ${en}. Follow the angle of every joint, the grip and where the feet touch the ground exactly.`,
      pretty
        ? 'The figure in the image is an anatomical model: draw normal skin and clothing, do not copy the muscle texture or the red areas.'
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  return [
    `請畫${name || (d.sex === 'female' ? '一位女性' : '一位男性')}正在做「${c.name}」（${c.en}）。`,
    m && d.wrong ? `姿勢故意做錯（${m.name}），照著圖畫，不要改成正確的。` : '',
    gear.length ? `器材：${gear.map((i) => TOOLS[i]).join('、')}。` : '',
    `鏡頭：${[sideZh, ...(tall ? [tall[0]] : [])].join('，')}。`,
    `附上的圖是${zh}，每個關節的角度、手怎麼握、腳踩在哪裡都照著它。`,
    pretty ? '圖裡的人是看肌肉用的模型：請畫一般的皮膚和衣服，不要畫出肌肉的紋路和紅色。' : '',
  ]
    .filter(Boolean)
    .join('\n');
}

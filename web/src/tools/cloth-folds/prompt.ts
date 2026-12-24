/** 給畫圖 AI 的提示詞（規格 3.8）。純計算。 */
import type { Look } from '@/core/doll/stage';
import { heightWords, holdWords, poseWords, sideWords, thingWords } from '@/core/doll/words';
import { type ClothDoc, figureOfDoc } from './model';
import { sceneOf } from './scenes';
import type { ClothKind } from './stage';
import { FABRIC_LABEL } from './strings';
import { garmentOf, SLOT_IDS } from './wardrobe';

const KIND: Record<ClothKind, readonly [string, string]> = {
  doll: ['立體的示意圖', 'a 3D mannequin render'],
  steps: ['明暗分階圖', 'a simplified light and shadow study'],
  line: ['皺褶的線稿', 'a line drawing of the folds'],
  normal: ['法線圖', 'a normal map'],
  depth: ['深度圖，越白越近', 'a depth map, white is near'],
  strain: ['布料拉扯圖', 'a cloth tension map'],
};
const FABRIC_EN: Record<keyof typeof FABRIC_LABEL, string> = {
  silk: 'silk',
  chiffon: 'sheer chiffon',
  cotton: 'cotton',
  linen: 'linen',
  knit: 'knitted',
  wool: 'thick wool',
  denim: 'denim',
  velvet: 'velvet',
  leather: 'leather',
};
const clean = (s: string) => s.trim().replace(/[。．.，,；;\s]+$/u, '');

export function promptOf(
  d: ClothDoc,
  kind: ClothKind,
  look: Pick<Look, 'yaw' | 'pitch'>,
  english: boolean,
  who: string,
): string {
  const [zh, en] = KIND[kind];
  const name = clean(who);
  const windy = d.wind.power > 0;
  if (d.mode === 'scene') {
    const s = sceneOf(d.scene.id)!;
    return english
      ? [
          `Draw ${name || `${FABRIC_EN[d.scene.fabric]} cloth`} with ${s.en}.`,
          `The attached image is ${en}. Follow the position, direction and thickness of every fold in it.`,
        ].join('\n')
      : [
          `請畫${name || `一塊${FABRIC_LABEL[d.scene.fabric]}`}：${s.name}。`,
          `附上的圖是${zh}，每一條皺褶的位置、方向、粗細都照著它。`,
        ].join('\n');
  }
  const f = figureOfDoc(d);
  const side = sideWords(look.yaw - f.turn);
  const height = heightWords(look.pitch);
  const angle = look.pitch > 65 ? [height] : [side, height];
  const wear = SLOT_IDS.flatMap((slot) => {
    const w = d.wear[slot];
    const g = garmentOf(w.garment);
    return g ? [[`${g.name}（${FABRIC_LABEL[w.fabric]}）`, `${FABRIC_EN[w.fabric]} ${g.en}`]] : [];
  }) as [string, string][];
  const pose = poseWords(d, look.yaw);
  const hold = holdWords(d);
  const things = thingWords(d);
  if (english)
    return [
      `Draw ${name || 'a character'}${pose ? `, ${pose[1]}` : ''}.`,
      wear.length ? `Clothes: ${wear.map((w) => w[1]).join(', ')}.` : '',
      hold ? `Props: ${hold[1]}.` : '',
      things ? `Set pieces: ${things[1]}.` : '',
      `Camera: ${angle.map((a) => a.en).join(', ')}.`,
      windy ? 'The wind is blowing the clothes.' : '',
      `The attached image is ${en}. Follow the shape of the clothes and the position, direction and thickness of every fold in it. Do not draw the mannequin itself.`,
    ]
      .filter(Boolean)
      .join('\n');
  return [
    `請畫${name || '一個角色'}。`,
    pose ? `姿勢：${pose[0]}（${pose[1]}）。` : '姿勢：照附上的圖。',
    wear.length ? `衣服：${wear.map((w) => w[0]).join('、')}。` : '',
    hold ? `手上的東西：${hold[0]}。` : '',
    things ? `場景裡有：${things[0]}。` : '',
    `鏡頭：${angle.map((a) => a.zh).join('，')}。`,
    windy ? '風正吹著衣服。' : '',
    `附上的圖是${zh}，衣服的形狀和每一條皺褶的位置、方向、粗細都照著它；不要把人偶本身畫出來。`,
  ]
    .filter(Boolean)
    .join('\n');
}

import type { PoseId, SleeveId } from './hand';
import type { PropGroup } from './props';

export const POSE_LABEL: Record<PoseId, string> = {
  grip: '握著',
  pinch: '捏著',
  show: '拿給人看',
  palm: '手心托著',
  hang: '提著',
  edge: '扒著邊緣',
  open: '張開手',
  peace: '比 YA',
  point: '指上面',
  thumb: '比讚',
  ok: 'OK',
  fist: '拳頭',
  heart: '手指愛心',
  reach: '伸出手',
  gun: '手槍手勢',
  call: '打電話',
};
export const SLEEVE_LABEL: Record<SleeveId, string> = {
  none: '沒有',
  shirt: '襯衫',
  hoodie: '縮口長袖',
  suit: '西裝',
  lace: '蕾絲袖口',
  kimono: '和服',
  glove: '長手套',
  half: '露指手套',
  bandage: '繃帶',
  bangle: '手環',
};
export const GROUP_LABEL: Record<PropGroup, string> = {
  drink: '飲料',
  food: '食物',
  thing: '小東西',
  fight: '武器與法器',
  plush: '抱著的',
  head: '頭上',
  face: '臉上',
};
export const S = {
  name: '立繪加手與道具',
  usage: [
    '放一張去背的立繪，再從「加東西」點一個道具，手會一起出現。',
    '在圖上拖曳移動；大小、角度、左右相反在「選到的」裡調。',
    '超出去的部分用橡皮擦擦掉，或讓它躲到立繪後面。',
    '膚色可以從立繪上點一下取得。',
  ],
} as const;

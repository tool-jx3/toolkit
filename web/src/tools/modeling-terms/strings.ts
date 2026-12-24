import type { AppId, Move, Naming, Origin, Unit, Up } from './model';
import type { Part } from './prompt';
import type { Kind } from './quiz';

export const APP_LABEL: Record<AppId, string> = {
  any: '都可以',
  blender: 'Blender',
  maya: 'Maya',
  three: 'three.js',
};
export const UNIT_LABEL: Record<Unit, string> = { m: '公尺', cm: '公分', mm: '公釐' };
export const UP_LABEL: Record<Up, string> = { auto: '照軟體', z: 'Z 朝上', y: 'Y 朝上' };
export const ORIGIN_LABEL: Record<Origin, string> = {
  floor: '底部中心',
  center: '正中心',
  free: '不規定',
};
export const NAMING_LABEL: Record<Naming, string> = { en: '英文', zh: '中文', free: '不規定' };
export const MOVE_LABEL: Record<Move, string> = { still: '不動', sway: '左右晃', turn: '轉一圈' };
export const PART_LABEL: Record<Part, string> = {
  on: '對象',
  how: '手法',
  num: '數值',
  done: '完成的樣子',
};
/** 沒寫到的時候怎麼補 */
export const PART_TIP: Record<Part, string> = {
  on: '沒看到要改哪個東西、哪個部位。',
  how: '沒看到用語的名字，AI 要自己猜用哪一種做法。',
  num: '沒有數字。寬多少、幾段、幾度，給一個就好很多。',
  done: '沒有說做完要長什麼樣子，AI 不知道什麼時候算完成。',
};
export const KIND_LABEL: Record<Kind, string> = {
  name: '看示範認名字',
  want: '從白話找用語',
  write: '自己寫指令',
};
export const S = {
  file: '3D建模用語',
  canvas: '用語的 3D 示範',
  noWebgl:
    '這個瀏覽器不能顯示 3D 畫面（WebGL），請換一個瀏覽器或打開硬體加速。文字和指令照樣可以用。',
  usage: [
    '在「用語」找一個詞：可以打中文、英文，或你想做的事。',
    '右邊看示範：拖曳轉動、滾輪縮放，時間軸可以停在任何一步。',
    '拉數值的滑桿，示範和指令裡的數字會一起變。',
    '按「複製指令」貼給 AI。對象可以換成自己的東西。',
    '要做一整個東西時，把用語加進「步驟」，一次複製整份。',
    '「測驗」練習認名字和寫指令，全部在這台裝置上計分，不會送出去。',
  ],
};

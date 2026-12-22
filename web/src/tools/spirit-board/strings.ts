import type { SpiritDoc } from './model';

export const LETTERS_LABEL: Record<SpiritDoc['letters'], string> = {
  latin: '英文',
  zhuyin: '注音',
  custom: '自己排',
};
export const BOARD_LABEL: Record<SpiritDoc['board'], string> = {
  wood: '木板',
  black: '黑漆金字',
  paper: '手寫的紙',
};
export const POINTER_LABEL: Record<SpiritDoc['pointer'], string> = {
  heart: '心形木片',
  coin: '硬幣',
  glass: '倒扣的杯子',
};
export const S = {
  name: '通靈板',
  usage: [
    '打一段訊息，指針就會一個字一個字滑過去；按播放看效果。',
    '板子上的「是」「否」這種整個詞，用按鈕加進訊息，寫法是 [是]。',
    '訊息裡的空白是停一下。板子上沒有的字會跳過，並告訴你是哪些。',
    '想用中文或假名，選「自己排」，把會用到的字排在板子上。',
    '「板子的圖」可以印出來，讓玩家真的用手指。',
  ],
} as const;

import type { AnimeFxDoc } from './model';

export const GLOSS_LABEL: Record<AnimeFxDoc['gloss'], string> = {
  cut: '挖空',
  white: '白色',
  none: '不要',
};
export const STEP_LABEL: Record<AnimeFxDoc['steps'], string> = {
  '0': '平滑',
  '12': '每秒 12 格',
  '8': '每秒 8 格',
};
export const S = {
  name: '動畫風特效',
  usage: [
    '在「特效」選一種動作和圖案，或直接點一個情境；滑鼠移到小圖上會先播給你看。',
    '圖案選「自己打字」，可以放名字、狀聲詞或表情符號。',
    '在預覽上拖曳可以移動特效的中心，例如對準立繪的頭頂；「往上飄」和「落下」會鋪滿整個畫面。',
    '「抽格」讓同一格停久一點，看起來更像手繪動畫。',
    '背景是透明的。放進 CCFOLIA 用 WebP 或 APNG；要進影片剪輯軟體就選「連番 PNG」，每一格一張。',
    '「往上飄、心跳、一個個冒出、繞圈、落下」可以一直循環；其他的播完會全部消失，適合只播一次。',
  ],
} as const;

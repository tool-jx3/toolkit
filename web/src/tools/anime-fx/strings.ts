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
    '在「特效」先選種類，再選動作（和圖案），或直接點一個情境；滑鼠移到小圖上會先播給你看。',
    '「種類」換成普普、軟煙、液體，就是整塊色塊爆開、冒煙、噴濺的手繪特效；打開「混入圖案」可以再撒一些愛心、星星。',
    '圖案選「自己打字」，可以放名字、狀聲詞或表情符號。',
    '在預覽上拖曳可以移動特效的中心，例如對準立繪的頭頂；「往上飄、落下、蓋滿畫面、往下流、咕嘟冒泡」會用到整個畫面，不用對準。',
    '「抽格」讓同一格停久一點，看起來更像手繪動畫。',
    '背景是透明的。放進 CCFOLIA 用 WebP 或 APNG；要進影片剪輯軟體就選「連番 PNG」，每一格一張。',
    '「往上飄、心跳、一個個冒出、繞圈、落下、往上冒煙、往下流、咕嘟冒泡」可以一直循環；其他的播完會全部消失，適合只播一次。',
  ],
} as const;

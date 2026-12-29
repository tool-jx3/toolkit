/** 介面文字 */
import type { Goal, KitId } from './program';
import type { Level } from './weights';

export const KIT_LABEL: Record<KitId, string> = {
  none: '徒手',
  dumbbell: '有啞鈴',
  gym: '健身房',
};
export const GOAL_LABEL: Record<Goal, string> = {
  muscle: '練肌肉',
  strength: '練力量',
  fit: '練體能',
};
export const LEVEL_LABEL: Record<Level, string> = {
  new: '剛開始',
  months: '練了幾個月',
  year: '一年以上',
};
export const S = {
  name: '訓練表與紀錄',
  care: '一般人的參考，不是教練或醫師的建議。身體受過傷、有不舒服、懷孕或很久沒動，先請教專業的人。',
  usage: [
    '在「訓練表」選一週練幾天、有什麼器材、想練什麼，馬上排好一週。按「換一個」換同一種的動作，按圖看它怎麼做。',
    '在「動作」找到喜歡的，按「加到訓練表」；之後換天數或器材重排，自己加的也會留著。',
    '「啞鈴重量」照體重和經驗，估第一次拿多重、先買哪幾對。',
    '做完一組就到「紀錄」記下重量和次數；會算出大約最多能舉多重，還有進步的圖。',
    '在「匯出」把一週的表存成 A4 的 PDF 印出來，格子做完一組打一個勾；也可以複製成文字貼到手機的筆記。',
    '資料只存在這台電腦的瀏覽器。換電腦前，從右上角「專案」存成專案檔。',
  ],
} as const;

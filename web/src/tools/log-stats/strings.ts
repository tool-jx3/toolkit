import type { Outcome, SortBy } from './model';

export const OUTCOME_LABEL: Record<Outcome, string> = {
  critical: '大成功',
  extreme: '極限／特殊成功',
  hard: '困難成功',
  success: '成功',
  failure: '失敗',
  fumble: '大失敗',
};
export const SORT_LABEL: Record<SortBy, string> = {
  count: '擲骰次數',
  rate: '成功率',
  luck: '骰運',
  fumble: '大失敗',
};
export const S = {
  name: '日誌擲骰統計',
  usage: [
    '在 CCFOLIA 的聊天視窗匯出日誌（HTML），把檔案拖進來。可以一次放好幾個分頁的檔案。',
    '也可以貼上文字，一行一則，像「小芋：CC<=50 【偵查】 (1D100<=50) ＞ 23 ＞ 成功」。',
    '在「人物」把同一個人的不同名字改成一樣的，就會算在一起；主持人可以關掉。',
    '骰運是實際成功的次數減掉依技能值應該成功的次數，正的就是比較幸運。',
    '日誌只在這個瀏覽器裡讀，不會上傳。',
  ],
} as const;

import type { Kind, Odds } from './model';

export const ODDS_LABEL: Record<Odds, string> = {
  sure: '幾乎一定',
  likely: '很可能',
  even: '一半一半',
  unlikely: '不太可能',
  slim: '很難',
};
export const KIND_LABEL: Record<Kind, string> = {
  ask: '問答',
  scene: '場景',
  twist: '轉折',
  words: '靈感詞',
  table: '隨機表',
  note: '筆記',
};
export const S = {
  name: '單人神諭',
  usage: [
    '想到一個「是不是」的問題，選你覺得多有可能，按下去就有答案。「但是」是打了折扣，「而且」是更進一步，細節由你想。',
    '緊張程度越高，答案越容易附帶轉折，場景也越容易不照計畫走。事情順利就降一格，不順就升一格。',
    '開新的一幕時，先寫你預期會發生什麼，再看它是照常開始、變了樣，還是被打斷。',
    '把人物和還沒解決的事寫在「名單」裡，轉折會從裡面挑。',
    '每一次的結果都記在日誌裡，中間可以自己寫幾句，最後整份複製出去就是一篇故事。',
  ],
} as const;

import type { BingoDoc, PoolId } from './model';

export const POOL_LABEL: Record<PoolId, string> = {
  coc: '恐怖調查（CoC）',
  fantasy: '奇幻冒險',
  gm: '主持人的一天',
  year: '跑團年末回顧',
  own: '自己寫',
};
export const STYLE_LABEL: Record<BingoDoc['style'], string> = {
  fresh: '清爽',
  horror: '恐怖',
  parchment: '羊皮紙',
  mono: '黑白（省墨）',
};
export const S = {
  name: '賓果卡產生器',
  usage: [
    '選內建的題庫，或改成「自己寫」，一行一題。',
    '每張卡的題目和位置都不一樣，按「換一批」全部重抽。',
    '要在桌上玩：存成 PDF 印出來，一頁一張或兩張。',
    '要在線上玩：給玩家一個 HTML，每個人打開會拿到不同的卡，點一下就蓋章，連成線會提醒。',
  ],
  player: {
    line: '條連線',
    bingo: 'BINGO！',
    fresh: '換一張卡',
    sure: '確定要換？蓋的章會不見',
    clear: '清掉蓋章',
    hint: '點一下蓋章，再點一次拿掉。',
  },
} as const;

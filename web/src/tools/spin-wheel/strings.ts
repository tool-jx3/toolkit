import type { Theme } from './model';

export const THEME_LABEL: Record<Theme, string> = {
  carnival: '遊樂園',
  occult: '神秘',
  plain: '素色',
};
export const S = {
  name: '命運輪盤',
  usage: [
    '一行寫一個選項。後面加「*3」就有三倍的機會，格子也會變大；寫「*0」是看得到、轉不到。',
    '不想讓人從格子大小看出機率，就打開「每一格一樣大」。',
    '打開「抽中就拿掉」可以用來排順序、抽籤；「全部放回去」會重新開始。',
    '「做成 GIF」是停在你指定那一格的動畫，結果已經決定好了，給遠端跑團演出用。',
    '「玩家的 HTML」讓玩家自己轉，結果是真的隨機。',
  ],
  player: {
    spin: '轉！',
    result: '結果：{x}',
    history: '之前轉到的',
    empty: '輪盤上已經沒有東西了。',
    reset: '全部放回去',
    wheel: '輪盤，共 {n} 格',
  },
} as const;

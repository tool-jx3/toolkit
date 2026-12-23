import type { Paper, Way } from './model';

export const WAY_LABEL: Record<Way, string> = { pick: '挑自己的信', code: '只輸入密碼' };
export const PAPER_LABEL: Record<Paper, string> = {
  cream: '米色',
  white: '白色',
  black: '黑色',
  kraft: '牛皮紙',
};
export const S = {
  name: '秘匿信封',
  usage: [
    '每位玩家一封信，寫上名字、密碼與內容；密碼可以自己取，也可以按「全部重新產生」。',
    '把同一個 HTML 傳給所有人，再私下告訴每個人自己的密碼。輸入的密碼對了，才拆得開那一封。',
    '「挑自己的信」會讓大家看到有誰的信；不想透露有幾個人、有誰，就選「只輸入密碼」。',
    '每一封都用它的密碼加密，別人的內容不會直接寫在網頁裡。不過短密碼一個一個試還是試得出來，別放真的祕密。',
    '「密碼表」是主持人自己看的；「信封」可以當成拿到祕匿時的圖貼在聊天室。',
  ],
  noName: '沒寫名字',
  same: '和另一封的密碼一樣，會打開前面的那一封。',
  empty: '還沒有密碼，這一封打不開。',
  player: {
    start: '走近桌子',
    letter: '{name}的信',
    noName: '沒寫名字的信',
    code: '密碼',
    open: '拆開',
    wrong: '封蠟紋絲不動。密碼不對。',
    wait: '封蠟正在融化…',
    back: '收起來',
    how: '挑寫著你名字的那一封。',
    ask: '輸入你的密碼。',
  },
} as const;
export const tableText = (title: string, list: readonly { name: string; code: string }[]): string =>
  [
    `【${title.trim() || S.name}】密碼表（主持人用）`,
    ...list.map((l) => `${l.name.trim() || S.noName}：${l.code.trim() || '（沒有）'}`),
  ].join('\n');

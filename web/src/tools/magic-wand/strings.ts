import type { WandDoc } from './model';

export const S = {
  name: '魔杖與變身道具',
  usage: [
    '在「道具」選種類、外框、翅膀與顏色；不知道怎麼配就按「隨機配一個」。',
    '「發動」打開時會發光，關掉是平常的樣子，兩種都存起來就能當差分用。',
    '「設定卡」寫名字、變身的口令和用法，做成一張給玩家看的卡片。',
    '「一整套」是同樣的配色做成五種道具，給一整隊一人一個。',
    '匯出的道具圖是透明的，可以直接當 CCFOLIA 的棋子或標記。',
  ],
} as const;
/** 設定卡的文字版 */
export const wandText = (d: WandDoc): string =>
  [
    `【${d.name.trim() || S.name}】${d.owner.trim() ? `持有者：${d.owner.trim()}` : ''}`,
    d.phrase.trim() && `「${d.phrase.trim()}」`,
    ...d.notes
      .filter((n) => n.text.trim())
      .map((n) => (n.label.trim() ? `${n.label.trim()}：${n.text.trim()}` : n.text.trim())),
  ]
    .filter(Boolean)
    .join('\n');

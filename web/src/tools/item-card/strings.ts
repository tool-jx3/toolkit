import type { Card, Frame, Kind } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  item: '道具',
  weapon: '武器與防具',
  spell: '法術',
  monster: '怪物',
  clue: '線索',
  skill: '能力',
};
export const FRAME_LABEL: Record<Frame, string> = {
  plain: '簡單',
  ornate: '花邊',
  dark: '深色',
};
export const S = {
  name: '道具與怪物卡',
  usage: [
    '左邊是整疊卡片，點一張來改；拖曳可以換順序。',
    '數值一行一個，寫成「名稱｜數值」；說明太長時字會自動縮小。',
    '「可以打勾的格子」適合藥水的瓶數、法術位、怪物的 HP，印出來用鉛筆畫。',
    '整疊印成 A4，一頁九張（6.3 × 8.8 公分，可以放進一般的卡套）；卡背在後面幾頁，雙面列印時選「長邊翻轉」。',
    '「貼上一整批」可以從試算表貼過來：一行一張，欄位依序是名字、類型、數值、說明、小字。',
  ],
} as const;
export const statRows = (t: string): [string, string][] =>
  t
    .split('\n')
    .filter((l) => l.trim())
    .slice(0, 8)
    .map((l) => {
      const [a = '', ...b] = l.split(/[｜|]/).map((v) => v.trim());
      return [a, b.join(' ')];
    });
/** 從試算表貼上：一行一張，用 Tab 分開；數值裡用「；」換行 */
export const parseBatch = (
  t: string,
  max: number,
): Pick<Card, 'name' | 'type' | 'stats' | 'body' | 'flavor'>[] =>
  t
    .split('\n')
    .filter((l) => l.trim())
    .slice(0, max)
    .map((l) => {
      const [name = '', type = '', stats = '', body = '', flavor = ''] = l
        .split('\t')
        .map((v) => v.trim());
      return {
        name: name.slice(0, 30),
        type: type.slice(0, 40),
        stats: stats.replace(/[；;]\s*/g, '\n').slice(0, 300),
        body: body.slice(0, 800),
        flavor: flavor.slice(0, 120),
      };
    });

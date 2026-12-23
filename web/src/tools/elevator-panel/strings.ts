import type { Look } from './model';

export const LOOK_LABEL: Record<Look, string> = { steel: '不鏽鋼', brass: '黃銅', old: '老公寓' };
export const S = {
  name: '電梯面板',
  usage: [
    '一行寫一層，由上到下：樓層、樓層的名字、門打開會看到什麼，中間用「｜」分開。少寫一層，那一層就是不存在的樓層。',
    '「按的順序」是玩家要找出來的答案。照順序按完，電梯就會到隱藏的樓層；按錯也沒關係，最後幾次對了就算。',
    '順序的線索要另外給：寫在日記裡、藏在樓層介紹牌，或用別的謎題工具做。',
    '匯出玩家的 HTML 可以真的按，門會開、看得到每一層的樣子；原始碼裡找不到順序和隱藏樓層的內容。',
    '「面板」和「樓層介紹」可以各自存成圖當道具。',
  ],
  noFloors: '至少要寫兩層。',
  unknown: (list: readonly string[]) => `樓層裡沒有：${list.join('、')}`,
  shortOrder: '至少要按兩次。',
  player: {
    start: '走進電梯',
    panel: '樓層按鈕',
    press: '{name} 樓',
    now: '現在在 {name} 樓。',
    up: '上樓中…',
    down: '下樓中…',
    empty: '門打開了，外面什麼也沒有。',
    leave: '走出電梯',
    again: '再搭一次',
    blank: '沒有字的按鈕',
    dead: '按了沒有反應。',
  },
} as const;

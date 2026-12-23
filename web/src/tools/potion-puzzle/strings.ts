import type { Theme } from './model';

export const THEME_LABEL: Record<Theme, string> = { potion: '煉金', lab: '實驗室', bar: '調酒' };
/** 一次紀錄後面寫的話 */
export const resultText = (hit: number, near: number): string =>
  hit || near
    ? [hit ? `${hit} 樣完全對` : '', near ? `${near} 樣順序不對` : ''].filter(Boolean).join('、')
    : '沒有一樣對';
export const S = {
  name: '調藥推理',
  usage: [
    '工具會想一個配方，再留下幾次失敗的紀錄。每次都寫出「幾樣完全對」（材料和順序都對）與「幾樣順序不對」（有這樣材料，但要放在別的順序）。',
    '紀錄合起來只剩一種配方，所以光看「紀錄」那張圖就推得出來；給玩家看紀錄、自己看「解答」。',
    '匯出玩家的 HTML 可以真的動手調：按順序放材料，每次都會說對了幾樣，次數用完就失敗。',
    '覺得太簡單就把材料或格數加多，或打開「同一樣可以放好幾次」；想讓玩家自己試，把前人的紀錄關掉。',
  ],
  noName: (i: number) => `材料 ${i + 1}`,
  player: {
    start: '捲起袖子',
    add: '放進{name}',
    back: '拿出最後一樣',
    mix: '攪拌',
    order: '第 {n} 樣',
    empty: '還沒放',
    left: '還能試 {n} 次',
    count: '試了 {n} 次',
    notes: '前人的紀錄',
    mine: '試過的',
    hint: '照順序放 {n} 樣材料。',
    twice: '同一樣材料不會用到兩次。',
    exact: '{n} 樣完全對',
    near: '{n} 樣順序不對',
    none: '沒有一樣對',
    again: '再試一次',
  },
} as const;

import type { Cover, End, Show, Spark } from './model';

export const S = {
  name: '翻開的魔法書',
  usage: [
    '書會打開、翻過幾頁，光點飛起來，最後咒文出現在頁面上。用在施放咒文、找到禁書、開場都可以。',
    '「出現的圖」可以選魔法陣、圖案或自己的圖；去背的圖效果最好。',
    '「浮在書的上方」時，圖案會發光飄在書上，頁面上也會印一份。',
    '背景透明的動畫可以直接疊在直播或 CCFOLIA 的畫面上；光在深色的背景上比較明顯。',
    '「最後闔上」的動畫頭尾接得起來，可以一直重複播。',
    '「攤平的兩頁」是從正上方看的書頁，可以當給玩家的線索。',
  ],
} as const;
export const COVER_LABEL: Record<Cover, string> = {
  leather: '素皮革',
  royal: '金屬角',
  night: '星空',
  vine: '藤蔓',
  chain: '上鎖',
  ribbon: '緞帶',
};
export const SPARK_LABEL: Record<Spark, string> = { star: '星光', dust: '光粒', charm: '符號' };
export const SHOW_LABEL: Record<Show, string> = {
  circle: '魔法陣',
  emblem: '圖案',
  image: '自己的圖',
  none: '不要',
};
export const END_LABEL: Record<End, string> = { stay: '停在打開', close: '最後闔上' };

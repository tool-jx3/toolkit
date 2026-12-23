import type { HoleShape, Mask, Mode, Paper } from './model';

export const MODE_LABEL: Record<Mode, string> = { letter: '自己寫的信', scatter: '一整片亂字' };
export const PAPER_LABEL: Record<Paper, string> = { old: '舊紙', white: '白紙', blue: '藍格紙' };
export const MASK_LABEL: Record<Mask, string> = { black: '黑卡紙', wood: '薄木板', card: '牛皮紙' };
export const SHAPE_LABEL: Record<HoleShape, string> = { square: '方的', round: '圓的' };
export const S = {
  name: '挖洞密信',
  usage: [
    '寫下要藏的話和一封看起來很普通的信。工具會在信裡照順序找出那幾個字，算出紙板上該挖哪些洞。',
    '信裡少了哪個字會告訴你，把它寫進信裡就好；字都有但順序不對時，洞的旁邊會標上號碼。',
    '不想寫信就選「一整片亂字」，工具會排出一片沒有意思的字，把話藏在裡面。',
    '「信」和「紙板」一樣大，印成 PDF 就能真的剪下來疊；線上跑團可以給玩家的 HTML，讓他們拖著紙板去對。',
    '「字的位置」也能當成另一種密碼：第幾列、第幾個字。',
  ],
  missing: (list: readonly string[]) => `信裡沒有這幾個字：${[...new Set(list)].join('、')}`,
  order: '字都找得到，但順序不對，所以洞旁邊會標號碼。',
  player: {
    start: '攤開信紙',
    hint: '把紙板拖到信上，也可以用方向鍵移動。',
    mask: '紙板',
    turn: '轉半圈',
    away: '把紙板拿開',
    again: '重來',
  },
} as const;

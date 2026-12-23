import type { Theme } from './model';

export const THEME_LABEL: Record<Theme, string> = {
  water: '水管',
  circuit: '電路',
  mana: '魔力',
};
/** 源頭、終點叫什麼 */
export const ENDS: Record<Theme, readonly [string, string]> = {
  water: ['進水口', '水槽'],
  circuit: ['電源', '燈'],
  mana: ['水晶', '符文'],
};
export const S = {
  name: '管線機關',
  usage: [
    '點一下格子就順時針轉 90 度，把源頭一路接到每一個終點就解開了。不用把所有格子都接起來。',
    '灰底有螺絲的格子是固定的，不能轉。',
    '每一題都是先畫好答案再轉亂的，一定解得開。',
    '想難一點：格子變多、終點變多、固定的格子變少，或關掉「流過的地方變色」。',
    '沒有要用 HTML 時，把題目的圖給玩家看，請他們說出要轉哪一格也可以。',
  ],
  player: {
    start: '開始',
    cell: '第 {y} 排第 {x} 格：{what}，通往{ways}',
    pipe: '管線',
    fixed: '（固定）',
    wet: '，已經接通',
    up: '上',
    right: '右',
    down: '下',
    left: '左',
    done: '接通 {n} / {all}',
    time: '剩下 {t}',
    again: '再試一次',
    check: '打開閥門試試',
    no: '還有地方沒接通。',
    board: '管線機關',
  },
} as const;

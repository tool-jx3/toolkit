import type { Fog, Look } from './model';

export const LOOK_LABEL: Record<Look, string> = {
  mirror: '碎鏡',
  steel: '工廠',
  parchment: '羊皮紙',
};
export const FOG_LABEL: Record<Fog, string> = {
  all: '種類都看得到',
  next: '只看得到下一步',
  none: '走到才知道',
};
export const S = {
  name: '分岔路線圖',
  usage: [
    '從起點到頭目，一層一層分岔的節點圖：玩家每一步選一條路，走過的不能回頭。按「換一張」就是另一張圖。',
    '每一種格子（戰鬥、事件、商店…）多常出現自己調；「內容」分頁一行寫一個，會打散配到格子上。',
    '點主持人圖上的格子，就能改那一格是什麼、寫什麼。',
    '帶團時用「走到哪裡」記錄玩家選的路，玩家的圖會跟著打開；也能匯出「玩家的 HTML」讓玩家自己點。',
    '「看得到多少」決定還沒走到的格子：全部看得到種類、只看得到下一步、或走到才知道。',
    '內容寫在 HTML 的原始碼裡，請玩家不要偷看。',
  ],
  player: {
    start: '出發',
    choose: '選下一步。',
    go: '前往：{x}',
    here: '現在在：{x}',
    been: '走過：{x}',
    far: '還去不了：{x}',
    hidden: '不知道是什麼',
    node: '第 {n} 層　{x}',
    back: '退一步',
    end: '這裡就是終點。',
    map: '路線圖',
  },
} as const;

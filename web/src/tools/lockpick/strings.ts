import type { LockDoc, Outcome } from './model';

export const OUTCOME_LABEL: Record<Outcome, string> = {
  critical: '大成功',
  extreme: '極限成功',
  hard: '困難成功',
  regular: '一般成功',
  fail: '失敗',
  fumble: '大失敗',
};
export const LEVEL_LABEL = ['很簡單', '簡單', '普通', '困難', '很難'] as const;
export const METAL_LABEL: Record<LockDoc['metal'], string> = {
  brass: '黃銅',
  iron: '黑鐵',
  rust: '生鏽',
};
export const S = {
  name: '開鎖',
  usage: [
    '玩家從最外圈開始，挑一支鎖針、轉到對的角度插進缺口；一圈填滿了才輪到裡面那一圈，全部填滿就打開。',
    '有些鎖針是用不到的，插錯了可以收回來重想。',
    '打開「先問擲骰結果」，玩家會先選擲骰的成功等級：越成功鎖越簡單，大成功直接打開，失敗會變難。',
    '「換一把鎖」換的是同樣難度的另一把。每把鎖都檢查過一定解得開。',
    '匯出「玩家的 HTML」給玩家；解答圖留給主持人。答案寫在 HTML 的原始碼裡，請玩家不要偷看。',
  ],
  player: {
    start: '開始開鎖',
    askTitle: '你的開鎖檢定結果是？',
    ring: '第 {n} 圈，共 {all} 圈',
    pick: '第 {n} 支鎖針（{t} 根齒）',
    used: '已經插進去',
    left: '往左轉',
    right: '往右轉',
    insert: '插進去',
    undo: '收回上一支',
    wrong: '卡住了，齒對不上缺口。',
    wrongLeft: '卡住了，還能再錯 {n} 次。',
    good: '插進去了。',
    next: '這一圈填滿了，換裡面那一圈。',
    choose: '挑一支鎖針。',
    dead: '剩下的鎖針好像不夠，也許要收回幾支。',
    time: '剩下 {t}',
    again: '再試一次',
    board: '鎖：{ring}。目前選的是{pick}，轉了 {turn} 格。',
    none: '沒有選鎖針',
  },
} as const;

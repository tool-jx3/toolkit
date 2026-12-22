import type { ModuleKind } from './rules';

export const KIND_LABEL: Record<ModuleKind, string> = {
  wires: '電線',
  symbols: '符號鍵',
  letters: '字母轉輪',
  switches: '開關',
};
export const S = {
  name: '拆彈謎題',
  usage: [
    '一位玩家打開「玩家的 HTML」看炸彈，其他人只看「手冊」的圖，用說的一起拆。看炸彈的人不能看手冊。',
    '到「機關」決定要拆哪幾個；同一種可以放好幾個。',
    '「炸彈編號」換的是炸彈上的東西，「手冊編號」換的是規則。手冊編號不變，同一本手冊就能拆很多顆。',
    '匯出 ZIP 有每一頁手冊，和主持人的解答。',
    '解答寫在玩家的 HTML 的原始碼裡，請玩家不要偷看。',
  ],
  player: {
    start: '開始拆彈',
    serial: '序號',
    battery: '電池',
    strikes: '失誤',
    wires: '電線：剪對一條',
    symbols: '符號鍵：照順序按四個',
    letters: '字母轉輪：拼出手冊上的單字',
    switches: '開關：撥好再按確認',
    submit: '確認',
    up: '上',
    down: '下',
    lamps: '亮著的燈',
    switch: '第 {n} 個開關',
    wire: '剪掉第 {n} 條（{color}）',
    cut: '剪斷了',
    next: '第 {n} 個轉輪：下一個字母',
    prev: '第 {n} 個轉輪：上一個字母',
    done: '解除',
    wrong: '錯了！失誤一次。',
    good: '這個機關解除了。',
    again: '再試一次',
    left: '剩下 {t}',
    sound: '聲音',
  },
} as const;

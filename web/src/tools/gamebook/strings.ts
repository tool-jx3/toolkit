import type { Ending, Look, Need, Roll } from './model';

export const LOOK_LABEL: Record<Look, string> = {
  parchment: '羊皮紙',
  night: '夜車',
  paper: '文庫本',
  terminal: '終端機',
  crimson: '緋紅',
};
export const NEED_LABEL: Record<Need, string> = {
  none: '隨時可以選',
  has: '身上有某樣東西',
  lacks: '身上沒有某樣東西',
  stat: '數值夠高',
};
export const ROLL_LABEL: Record<Roll, string> = {
  none: '不用擲骰',
  sum: '擲出多少以上',
  under: '1D100 擲出多少以下',
};
export const ENDING_LABEL: Record<Exclude<Ending, ''>, string> = {
  good: '好結局',
  normal: '結局',
  bad: '壞結局',
};
export const S = {
  name: '遊戲書製作',
  usage: [
    '一段一段寫：每一段有內文和幾個選項，選項決定下一段去哪裡。讀的人從第一段開始，一路選到結局。',
    '選項可以有條件（身上有鑰匙才出現），也可以要擲骰，成功和失敗各走到不同的段落。',
    '走到某一段可以拿到、失去東西，或加減「體力」這類數值；數值變成 0 時可以直接前往指定的段落。',
    '「檢查」會列出還沒接好的選項、死路、走不到的段落，按一下就跳到那一段。「地圖」上的格子也可以直接點。',
    '寫慣文字的人可以在「純文字」分頁整本一起寫，寫完按「換成這一份」。',
    '匯出有兩種：一個網頁檔，傳給別人用瀏覽器就能玩，會記得看過哪些結局；或印成有段落號碼的書（A5 的 PDF），用真的骰子玩。',
  ],
  player: {
    start: '開始',
    resume: '從上次的地方繼續',
    back: '退回上一段',
    again: '從頭開始',
    bag: '身上的東西',
    nothing: '沒有東西',
    gain: '拿到：{x}',
    lose: '失去：{x}',
    up: '{x} +{n}',
    down: '{x} −{n}',
    locked: '不能選',
    needHas: '要有「{x}」',
    needLacks: '身上有「{x}」時不能選',
    needStat: '{x}要有 {n} 以上',
    roll: '擲骰',
    sum: '{d}：{r}{b} ＝ {t}，要 {n} 以上',
    under: '1D100：{t}，要 {n} 以下',
    win: '成功',
    lose2: '失敗',
    next: '繼續',
    loose: '這條路還沒寫好。',
    unsolved: '解開上面的謎題，才能往下走。',
    solved: '解開了。',
    zero: '{x}變成 0 了。',
    found: '看過的結局：{n} / {all}',
    good: '好結局',
    normal: '結局',
    bad: '壞結局',
    steps: '走了 {n} 段',
  },
} as const;

import type { FamilyId, IconId, NumberFxDoc, StyleId, TallyId } from './model';
import type { Mode } from './timeline';

export const FAMILY_LABEL: Record<FamilyId, string> = {
  type: '只有字',
  board: '看板',
  meter: '儀表',
  tally: '數東西',
};
export const STYLE_LABEL: Record<StyleId, string> = {
  roll: '滾動',
  count: '跳數字',
  drop: '掉下來',
  push: '往上推',
  blur: '殘影',
  pop: '彈出來',
  scramble: '亂碼',
  retype: '重打一次',
  strike: '劃掉換新',
  slash: '斬斷',
  glitch: '故障',
  particle: '碎成粒子',
  flip: '翻牌',
  odometer: '里程表',
  slot: '拉霸',
  segment: '七段顯示器',
  dots: '點陣燈',
  score: '比分板',
  elevator: '電梯樓層',
  calendar: '日曆',
  stepper: '加減鈕',
  countdown: '倒數圓環',
  progress: '進度條',
  ring: '圓環',
  gauge: '指針儀表',
  watch: '碼表',
  ruler: '刻度尺',
  dial: '旋鈕',
  bars: '長條圖',
  spark: '折線圖',
  dice: '骰子',
  pips: '一排圖示',
  candle: '蠟燭',
  tally: '劃記',
  abacus: '算盤',
  like: '圖示加數字',
  badge: '通知鈴',
};
/** 選到這一種時的一句提醒 */
export const STYLE_NOTE: Partial<Record<StyleId, string>> = {
  score: '數字寫成「2:1」；標題寫「玩家／主持人」就是兩邊的名字。',
  elevator: '地下樓寫 B1、B2；中間的樓層會一層一層經過。',
  calendar: '標題寫在紅色的頁首，例如「12 月」「第幾天」。',
  dice: '數字都在 1～6 是六面骰，不然是二十面骰；面數看「滿格」。',
  pips: '最多畫 20 個；「滿格」比 20 大時，一個代表好幾點。',
  candle: '最多畫 12 根；「滿格」是一開始有幾根。',
  tally: '最多畫到 50。',
  countdown: '適合搭配「一格一格數」，每一個數字圓環跑一圈。',
  bars: '適合搭配「自己列」，每一個數字一條。',
  spark: '適合搭配「自己列」，每一個數字一個點。',
  watch: '數字寫成「00:41」時一圈是 60 秒。',
};
export const ICON_LABEL: Record<IconId, string> = {
  heart: '愛心',
  star: '星星',
  diamond: '菱形',
  drop: '水滴',
  bolt: '閃電',
  shield: '盾牌',
  skull: '骷髏',
  person: '人',
};
export const TALLY_LABEL: Record<TallyId, string> = { zheng: '正字', bars: '五條一束' };
export const MODE_LABEL: Record<Mode, string> = {
  once: '變一次',
  count: '一格一格數',
  list: '自己列',
};
export const TREND_LABEL: Record<NumberFxDoc['trend'], string> = {
  auto: '看變大變小',
  up: '往上',
  down: '往下',
};
export const TINT_LABEL: Record<NumberFxDoc['tint'], string> = {
  none: '不變色',
  during: '變的時候',
  after: '變完之後',
};
export const BACKDROP_LABEL: Record<NumberFxDoc['backdrop'], string> = {
  none: '透明',
  card: '底板',
  fill: '整張塗滿',
};
export const S = {
  name: '數字動畫',
  usage: [
    '選一種變化，或直接點一個情境，再把數字改成你要的；滑鼠移到小圖上會先播給你看。',
    '數字前後可以帶符號：「$3,150」「72%」「-7」「23:59」都看得懂，千分位、小數與補零會照著寫。',
    '「一格一格數」從開始數到結束，例如 10 秒倒數；「自己列」一行寫一個數字，照順序變過去。',
    '「結果」會等數字停下來才出現，例如「大成功！」。',
    '背景是透明的，放進 CCFOLIA 用 WebP 或 APNG。播放次數選 1 次，就會停在最後的數字。',
  ],
} as const;

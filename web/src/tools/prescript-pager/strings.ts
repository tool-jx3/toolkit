import type { Body, Turn } from './model';
import type { GlyphSet } from './rules';
import type { Mood } from './tables';

export const BODY_LABEL: Record<Body, string> = {
  black: '黑色塑膠',
  ivory: '泛黃的白',
  wine: '酒紅',
  brass: '黃銅',
};
export const GLYPH_LABEL: Record<GlyphSet, string> = {
  ruin: '破碎的漢字',
  kana: '片假名',
  block: '方塊雜訊',
  code: '十六進位',
};
export const TURN_LABEL: Record<Turn, string> = { order: '照順序', random: '隨機' };
export const MOOD_LABEL: Record<Mood, string> = {
  errand: '日常的怪事',
  uncanny: '讓人發毛',
  battle: '戰鬥中的限制',
};
export const S = {
  name: '指令呼叫器',
  usage: [
    '一台會收到指令的呼叫器：嗶一聲，螢幕上的亂碼一個字一個字變成指令，玩家照做，再按「完成」或「違背」。',
    '「玩家的 HTML」是真的能按的呼叫器，會記下完成和違背各幾次；「動畫」是同樣的效果，可以存成 GIF 放進 CCFOLIA。',
    '想不到要寫什麼，就按「抽一則」；抽到的可以再改。',
    '「照順序」發完最後一則就沒有了；「隨機」會一直發，全部發過一輪才重複。',
    '有時限的指令，時間到就自動算違背；0 是不限時。',
    '指令寫在 HTML 的原始碼裡，請玩家不要偷看。',
  ],
  player: {
    start: '收下呼叫器',
    read: '查看指令',
    next: '等下一則',
    waiting: '有新的指令。',
    idle: '螢幕是暗的。',
    decoding: '解讀中…',
    act: '照著做，做完再按。',
    time: '剩 {t}',
    late: '時間到了。',
    screen: '呼叫器的螢幕',
    order: '指令：{x}',
    count: '第 {n} 則',
    done: '{x} {n}',
    sum: '{a}：{n} 次　{b}：{m} 次',
    again: '從頭再來',
    sound: '聲音',
  },
} as const;

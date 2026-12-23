import type { GlyphDoc } from './model';

export const STYLE_LABEL: Record<GlyphDoc['style'], string> = {
  rune: '刻痕',
  arc: '圓弧',
  wedge: '楔形',
  brush: '筆墨',
  star: '點與線',
  witch: '魔女古體',
  witchModern: '魔女現代體',
  witchMusical: '魔女樂譜體',
  witchLatin: '魔女拉丁體',
};
export const SET_LABEL: Record<GlyphDoc['set'], string> = { latin: '英文字母', zhuyin: '注音' };
export const FLOW_LABEL: Record<GlyphDoc['flow'], string> = {
  ltr: '橫寫',
  rtl: '由右往左',
  ttb: '直寫',
};
export const PAPER_LABEL: Record<GlyphDoc['paper'], string> = {
  stone: '石板',
  parchment: '羊皮紙',
  night: '黑底',
  none: '透明',
};
export const S = {
  name: '架空文字',
  witch: '《魔法少女小圓》的魔女文字。只有英文字母、數字與德文的 Ä、Ö、Ü、ß，字形是固定的。',
  witchNote: {
    witch: '',
    witchModern: '現代體在作品裡沒有出現過 V 和 X，這兩個字用古體的；數字也和古體相同。',
    witchMusical: '樂譜體在作品裡沒有出現過 J、Q、W、X 和數字，這些字用古體的。',
    witchLatin: '拉丁體接近一般的字母，玩家看得出來；ß 用古體的。',
  } as Partial<Record<GlyphDoc['style'], string>>,
  usage: [
    '選筆觸、按「換一套文字」，直到找到喜歡的樣子。同一個文字編號永遠是同一套。',
    '名字有「魔女」的四種是《魔法少女小圓》的魔女文字：每個字母的字形固定，和作品裡的一樣讀得出來。',
    '打一句話就會變成銘文；空白變成間隔，字母表裡沒有的字會跳過。',
    '中文請先寫成注音（ㄅㄆㄇ），或用英文寫。',
    '「對照表」是每個字母對應的字形，主持人自己留著。',
    '「殘缺的對照表」只給一部分，剩下的讓玩家用推理補起來。',
  ],
} as const;

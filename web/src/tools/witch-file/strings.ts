import type { ArmsId, BodyId, DecoId, FieldId, HeadId, StyleId, WitchDoc } from './model';
import { FIELDS } from './model';

export const S = {
  name: '魔女檔案',
  /** 稱號沒公開時寫的 */
  unknown: '？？？的魔女',
  usage: [
    '按「整張重抽」會換一整組：稱號、習性、弱點、手下和造型彼此兜得起來。',
    '每一格右邊的眼睛決定玩家版看不看得到；沒公開的會蓋成魔女文字。蓋住的字是亂碼，解不出答案。',
    '名字那一行的魔女文字是真的，玩家可以拿「架空文字」的對照表解出來。',
    '跑團時查到一項就打開一項，再存一次玩家版。',
    '造型可以自己搭，也可以換成自己的圖；只要魔女本人時存「造型」，背景是透明的。',
  ],
} as const;
export const FIELD_LABEL: Record<FieldId, string> = {
  title: '稱號',
  name: '名字',
  nature: '性質',
  wish: '從前的願望',
  habit: '習性',
  weak: '弱點',
  minion: '手下',
  lair: '結界',
};
export const HEAD_LABEL: Record<HeadId, string> = {
  tulip: '鬱金香',
  candles: '燭臺',
  eye: '大眼睛',
  cage: '鳥籠',
  teacup: '茶杯',
  moon: '月亮',
  mask: '面具',
  clock: '時鐘',
  book: '書',
  skull: '骷髏',
  rose: '玫瑰',
  mirror: '鏡子',
};
export const BODY_LABEL: Record<BodyId, string> = {
  gown: '長裙',
  crinoline: '裙撐',
  roots: '樹根',
  cake: '蛋糕',
  cabinet: '座鐘',
  jelly: '水母',
  spool: '線軸',
};
export const ARMS_LABEL: Record<ArmsId, string> = {
  branches: '樹枝',
  ribbons: '緞帶',
  scissors: '剪刀',
  gloves: '長手套',
  needles: '長針',
  wings: '蛾翅膀',
};
export const DECO_LABEL: Record<DecoId, string> = {
  butterfly: '蝴蝶',
  eye: '眼睛',
  key: '鑰匙',
  rose: '玫瑰',
  moth: '蛾',
  button: '鈕扣',
  card: '紙牌',
  star: '星星',
  none: '不要光環',
};
export const STYLE_LABEL: Record<StyleId, string> = { atlas: '圖鑑', black: '黑頁', scrap: '剪貼' };
export const COLOR_LABEL = ['主色', '配色', '點綴', '線條'] as const;
/** 貼在聊天室的文字；沒公開的寫「？？？」 */
export const witchText = (d: WitchDoc, all: boolean): string =>
  FIELDS.map((f) => {
    const v = all || d.open[f] ? d.text[f].trim() || '——' : '？？？';
    return f === 'title' ? `【${v === '？？？' ? S.unknown : v}】` : `${FIELD_LABEL[f]}：${v}`;
  }).join('\n');

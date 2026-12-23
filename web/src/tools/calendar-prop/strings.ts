import { createRandom, shuffled } from '@/core/vector/kit';
import type { Look, Mark, Mode, Top } from './model';

export const MODE_LABEL: Record<Mode, string> = { month: '月曆', day: '日曆紙' };
export const LOOK_LABEL: Record<Look, string> = { plain: '素面', shop: '店家贈送', dark: '深色' };
export const MARK_LABEL: Record<Mark, string> = {
  ring: '圈起來',
  cross: '打叉',
  star: '星號',
  line: '底線',
};
export const TOP_LABEL: Record<Top, string> = { photo: '風景照', emblem: '圖案', none: '沒有' };
/** 宜、忌（自己編的） */
const GOOD = [
  '祭祀',
  '點燈',
  '封門',
  '沐浴',
  '會友',
  '裁衣',
  '掃除',
  '埋藏',
  '還債',
  '立誓',
  '修井',
  '寫信',
  '曬書',
  '納畜',
  '安床',
  '守夜',
];
const BAD = [
  '出遠門',
  '照鏡子',
  '應聲',
  '開窗',
  '動土',
  '數樓梯',
  '獨行',
  '借火',
  '涉水',
  '拆信',
  '夜歸',
  '撿錢',
  '回頭',
  '吹口哨',
  '問姓名',
  '開棺',
];
export function luck(seed: number): { good: string; bad: string } {
  const r = createRandom(`luck-${seed}`);
  return {
    good: shuffled(GOOD, r).slice(0, 3).join('、'),
    bad: shuffled(BAD, r).slice(0, 3).join('、'),
  };
}
export const S = {
  name: '日曆道具',
  usage: [
    '選好年月，星期和農曆會自動排好；年份可以寫西元、民國或日本的年號。',
    '要在某一天做記號：點圖上的那一天，再到「記號」選圈、叉、星號或底線，也可以寫幾個字。',
    '「劃掉到幾號」會把前面的日子一天一天劃掉，玩家一眼就知道今天是哪天。',
    '「日曆紙」是一天撕一張的那種，宜忌是自己編的，可以改也可以隨機換。',
    '農曆由瀏覽器內建的曆法換算；1900 年以前的日期可能和當年的曆書差一天。',
  ],
} as const;

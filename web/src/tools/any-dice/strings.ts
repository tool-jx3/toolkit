import { type Outcome, systemOf, toChinese } from '@/core/bcdice';
import type { Entry } from './model';

export const OUTCOME_LABEL: Record<Outcome, string> = {
  critical: '大成功',
  success: '成功',
  failure: '失敗',
  fumble: '大失敗',
  plain: '結果',
};
export const S = {
  name: '萬用擲骰',
  usage: [
    '先選規則系統：左邊可以用中文名字、日文名字或代號找，常用的釘在上面。',
    '在中間打指令，按 Enter 就擲。不知道有哪些指令時，按下面的按鈕，或看「說明」分頁。',
    '「先蓋住」會把結果蓋起來，自己按一下才看得到；指令前面加 S（例如 S1D100）也一樣。',
    '「擲很多次」會連擲一萬次，看成功率、大成功率和數字的分布。',
    '「自己的表」一行寫一個結果就能擲，也能複製成 CCFOLIA 的自訂表。',
    '說明是 BCDice 原本的文字，大部分是日文；擲骰結果裡常見的詞會換成中文，可以關掉。',
  ],
} as const;
export const shownText = (e: Pick<Entry, 'text' | 'system'>, chinese: boolean): string =>
  chinese && e.system && systemOf(e.system).locale === 'ja_jp' ? toChinese(e.text) : e.text;
/** 貼到聊天室的一行 */
export const lineOf = (e: Entry, chinese: boolean): string =>
  `${e.command}\n${shownText(e, chinese)}`;
const two = (n: number) => String(n).padStart(2, '0');
export const clock = (at: number): string => {
  const d = new Date(at);
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
};
export const logText = (log: readonly Entry[], chinese: boolean): string =>
  [...log]
    .reverse()
    .map(
      (e) =>
        `[${clock(e.at)}] ${e.system ? systemOf(e.system).name : '自己的表'}　${e.command}\n${shownText(e, chinese)}`,
    )
    .join('\n\n');

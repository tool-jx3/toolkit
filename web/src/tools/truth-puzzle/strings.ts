import type { Look } from './model';
import type { Claim, LevelId, Mode, Truth } from './rules';

export const MODE_LABEL: Record<Mode, string> = {
  culprit: '找出是誰做的',
  kinds: '分出老實人和騙子',
};
export const LEVEL_LABEL: Record<LevelId, string> = { easy: '簡單', hard: '困難' };
export const LOOK_LABEL: Record<Look, string> = { file: '口供', tavern: '酒館', dark: '深色' };
export const nameAt = (names: readonly string[], i: number): string =>
  names[i]?.trim() || `第 ${i + 1} 個人`;
/** 這個人說的話 */
export function claimText(c: Claim, me: number, names: readonly string[], mode: Mode): string {
  const n = (i: number) => (i === me ? '我' : nameAt(names, i));
  switch (c.kind) {
    case 'liar':
      if (mode === 'kinds') return `${n(c.a)}是${c.yes ? '騙子' : '老實人'}。`;
      return c.yes ? `${n(c.a)}在說謊。` : `${n(c.a)}說的是真話。`;
    case 'same': {
      const [a, b] = c.b === me ? [c.b, c.a] : [c.a, c.b];
      return c.yes ? `${n(a)}和${n(b)}是同一種人。` : `${n(a)}和${n(b)}不是同一種人。`;
    }
    case 'count':
      return `我們之中剛好有 ${c.n} 個騙子。`;
    case 'some':
      return `${n(c.a)}和${n(c.b)}，至少有一個是${c.yes ? '騙子' : '老實人'}。`;
    case 'did':
      return c.yes ? `是${n(c.a)}做的。` : `不是${n(c.a)}做的。`;
    case 'either':
      return `不是${n(c.a)}，就是${n(c.b)}做的。`;
  }
}
export const ruleText = (t: Pick<Truth, 'mode' | 'lies'>, people: number): string =>
  t.mode === 'kinds'
    ? '老實人說的都是真的，騙子說的都是假的。'
    : `其中一個人做的。這 ${people} 個人裡，剛好有 ${t.lies} 個在說謊。`;
export const S = {
  name: '誰在說謊',
  usage: [
    '填上名字，工具會替每個人配一句話，保證只推得出一個答案；不喜歡就按「換一題」。',
    '「找出是誰做的」會告訴玩家有幾個人說謊；「分出老實人和騙子」是每個人不是只說真話、就是只說假話。',
    '「題目」是給玩家的證詞圖，「解答」寫出誰說謊、是誰做的，主持人自己看。',
    '匯出玩家的 HTML 就能在網頁上作答，答對才看得到你寫的那段話；原始碼裡找不到答案。',
  ],
  player: {
    start: '聽他們說',
    who: '是誰做的？',
    kinds: '點每個人，決定他是老實人還是騙子。',
    pick: '選{name}',
    unknown: '還不知道',
    honest: '老實人',
    liar: '騙子',
    answer: '就是這樣',
    wait: '所有人都看著你…',
    wrong: '說不通。再想想。',
    left: '還能答錯 {n} 次。',
    again: '再試一次',
    says: '「{text}」',
  },
} as const;

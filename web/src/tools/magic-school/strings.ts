import type { Paper, SchoolDoc } from './model';
import { houseName } from './model';

export const S = {
  name: '魔法學院入學測驗',
  usage: [
    '玩家寫下名字、回答幾題，就會分到一個學院，拿到寫著自己名字的錄取通知書，可以存成圖片。',
    '每個答案選「主要給誰」（加 2 分）和「順便給誰」（加 1 分），另外可以加三項資質；分數最高的學院錄取，同分時看誰先被選到。',
    '「題目」分頁最下面會算出隨便作答時每個學院的機會，差太多就調一下答案。',
    '沒有網路或想用紙筆時，印「題目卷」給玩家，主持人用「計分表」加總。',
    '學院最多六個、題目最多十二題；不一定要是魔法學校，改成兵團、教派、偵探社的入社測驗也可以。',
    '玩家的 HTML 裡看得到計分方式，懂電腦的人找得到。',
  ],
  player: {
    start: '開始測驗',
    name: '你的名字',
    nth: '第 {n} 題，共 {all} 題',
    back: '上一題',
    wait: '羽毛筆正在寫字……',
    got: '{name}，你被分到「{house}」。',
    save: '存下通知書',
    again: '再測一次',
    nobody: '新生',
  },
} as const;
export const PAPER_LABEL: Record<Paper, string> = {
  parchment: '羊皮紙',
  night: '夜空',
  plain: '白紙',
};
export const percent = (v: number): string => `${Math.round(v * 100)}%`;
export function quizText(d: SchoolDoc): string {
  return [
    `${d.school}　入學測驗`,
    d.intro.trim(),
    ...d.questions.map((q, i) =>
      [`${i + 1}. ${q.text}`, ...q.options.map((o, j) => `   ${'ABCDE'[j]}. ${o.text}`)].join('\n'),
    ),
    `學院：${d.houses.map((h, i) => `${houseName(d, i)}${h.trait.trim() ? `（${h.trait.trim()}）` : ''}`).join('、')}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

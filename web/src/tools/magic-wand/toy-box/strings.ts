import { type Form, type Hero, linesOf, type Source, type ToyDoc } from './model';

export const FORM_LABEL: Record<Form, string> = { box: '開窗的盒子', card: '吊卡' };
export const SOURCE_LABEL: Record<Source, string> = { item: '內建的道具', image: '自己的圖' };
export const HERO_LABEL: Record<Hero, string> = {
  none: '不放',
  builtin: '內建的小人',
  image: '自己的立繪',
};
export const S = {
  name: '變身玩具包裝',
  usage: [
    '在「道具」選盒子或吊卡，再配盒子裡的變身道具；也可以換成自己去背的圖。',
    '「文字」寫品名、廠商、宣傳字與年齡標示。廠商請用虛構的名字。',
    '「背面」寫玩法與注意事項，很適合藏線索，例如「簽了登記卡就不能退貨」。',
    '「盒子裡是空的」打開時只剩下底座的凹痕，可以當成「道具已經被拿走」的線索。',
    '壓縮檔裡有正面、空的正面與背面，三張都是透明背景。',
  ],
} as const;
export const toyText = (d: ToyDoc): string => {
  const steps = linesOf(d.steps, 4);
  const warns = linesOf(d.warns, 5);
  return [
    `【${[d.series.trim(), d.name.trim()].filter(Boolean).join('　') || S.name}】`,
    [d.brand, d.age, d.note, d.price && `售價：${d.price}`]
      .map((v) => v.trim())
      .filter(Boolean)
      .join('｜'),
    d.slogan.trim(),
    ...linesOf(d.points, 3).map((v) => `・${v}`),
    d.contents.trim() && `內容物：${d.contents.trim()}`,
    ...(steps.length ? ['', '玩法', ...steps.map((v, i) => `${i + 1}. ${v}`)] : []),
    ...(warns.length ? ['', '注意事項', ...warns.map((v) => `・${v}`)] : []),
  ]
    .filter((v, i, all) => v || (i > 0 && all[i - 1]))
    .join('\n');
};

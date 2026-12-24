import type { LetteringStyle, Look } from './model';

export const LOOK_LABEL: Record<Look, string> = {
  tavern: '酒館的羊皮紙',
  bistro: '餐廳的菜單',
  cafe: '咖啡廳的黑板',
  kissa: '昭和喫茶店',
  strips: '居酒屋的短冊',
  shop: '商店的價目表',
};
export const LETTERING_LABEL: Record<LetteringStyle, string> = {
  font: '照樣子',
  bold: '平頭粗線',
  inline: '中間挖線',
};
export const S = {
  name: '菜單與價目表',
  usage: [
    '選一種樣子就會換上整份範例，再把內容改成你的；換樣子之前想留著，先用右上角的「專案」存起來。',
    '一行一樣，寫成「名字｜價錢｜說明」，說明可以不寫；「# 分類」自己一行。',
    '行首加「*」是推薦，加「-」是賣完了（會劃掉）。',
    '「價錢的寫法」裡的 @ 會換成數字：「@ 銀」、「$ @」、「@元」。價錢不是數字（時價）時照原樣寫。',
    '「店名的寫法」可以換成昭和招牌的平頭粗線，或在粗線中間再挖一條細線；每一種樣子都能用。',
    '黑板與短冊的字是手寫的；品項多的時候紙會自動變長，也可以改成兩欄、三欄。',
  ],
} as const;

export interface Item {
  name: string;
  price: string;
  about: string;
  star: boolean;
  gone: boolean;
}
export interface Group {
  title: string;
  items: Item[];
}
export function parseMenu(t: string, money: string, max: number): Group[] {
  const out: Group[] = [];
  let n = 0;
  for (const raw of t.split('\n')) {
    const l = raw.trim();
    if (!l || n >= max) continue;
    if (/^[#＃]/.test(l)) {
      out.push({ title: l.slice(1).trim(), items: [] });
      continue;
    }
    if (!out.length) out.push({ title: '', items: [] });
    const star = /^[*＊]/.test(l);
    const gone = /^[-－]/.test(l);
    const [name = '', price = '', ...about] = (star || gone ? l.slice(1) : l)
      .split(/[｜|]/)
      .map((v) => v.trim());
    n++;
    out.at(-1)!.items.push({
      name,
      star,
      gone,
      about: about.join(' '),
      price:
        price && /^[\d.,０-９]+$/.test(price)
          ? money.includes('@')
            ? money.replace('@', price)
            : `${price}${money}`
          : price,
    });
  }
  return out;
}

import type { Look } from './model';

export const LOOK_LABEL: Record<Look, string> = {
  modern: '現代公司',
  classic: '老式事務所',
  japanese: '直式（組織、老店）',
  dark: '黑卡、會員卡',
  victorian: '古典訪客卡',
};
export const S = {
  name: '名片',
  usage: [
    '選一種樣子就會換上整份範例，再把字改成你的；換樣子之前想留著，先用右上角的「專案」存起來。',
    '一行一個人，寫成「姓名｜職稱｜電話｜信箱」，沒有的空著。同一間公司的人可以一次全部做好。',
    '背面可以印口號，也可以有人用筆寫字，很適合放線索。',
    '「印成 A4」一頁十張（9 × 5.4 公分），有裁切線；第二頁是背面，雙面列印時選「長邊翻轉」。',
  ],
} as const;
export interface Person {
  name: string;
  role: string;
  phone: string;
  mail: string;
}
export const parsePeople = (t: string, max: number): Person[] => {
  const list = t
    .split('\n')
    .filter((l) => l.replace(/[｜|\s]/g, ''))
    .slice(0, max)
    .map((l) => {
      const [name = '', role = '', phone = '', mail = ''] = l.split(/[｜|]/).map((v) => v.trim());
      return { name, role, phone, mail };
    });
  return list.length ? list : [{ name: '', role: '', phone: '', mail: '' }];
};

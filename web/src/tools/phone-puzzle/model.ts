import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { createRandom } from '@/core/vector/kit';

export const TOOL_ID = 'phone-puzzle';
export const PHONES = ['rotary', 'push', 'booth'] as const;
export type Phone = (typeof PHONES)[number];
export const KINDS = ['voice', 'busy', 'ring', 'fax'] as const;
export type LineKind = (typeof KINDS)[number];
export const MAX_LINES = 30;
export interface Line {
  id: string;
  name: string;
  /** 只留數字、＊、＃，比對時不看橫線 */
  number: string;
  kind: LineKind;
  /** 接通之後說的話，一行一句 */
  text: string;
  /** 語音選單：一行一個，「1=…」 */
  menu: string;
  /** 印在玩家的電話簿上 */
  listed: boolean;
}
export interface PhoneDoc {
  title: string;
  intro: string;
  phone: Phone;
  lines: Line[];
  /** 打錯時說的話 */
  wrong: string;
  /** 用瀏覽器的語音唸出來 */
  speak: boolean;
  /** 電話簿 */
  book: string;
  filler: number;
  seed: number;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newLine = (): Line => ({
  id: uid(),
  name: '',
  number: '',
  kind: 'voice',
  text: '喂？',
  menu: '',
  listed: true,
});
export const initialDoc = (): PhoneDoc => ({
  title: '旅館大廳的電話',
  intro: '老闆說這支電話三天前就斷線了，可是話筒裡有聲音。',
  phone: 'rotary',
  lines: [
    {
      ...newLine(),
      id: 'n1',
      name: '北谷旅館',
      number: '27-3315',
      kind: 'busy',
      text: '',
    },
    {
      ...newLine(),
      id: 'n2',
      name: '林氏診所',
      number: '27-0482',
      text: '這裡是林氏診所。\n今天的門診已經結束。\n查詢病歷請按 1，找林醫師請按 2。',
      menu: '1=三號病床，住院日期是十月九日。沒有出院紀錄。\n2=林醫師……林醫師已經不在了。',
    },
    {
      ...newLine(),
      id: 'n3',
      name: '（照片背面的號碼）',
      number: '27-0909',
      text: '……\n你終於打來了。\n我在井邊等你。',
      listed: false,
    },
    {
      ...newLine(),
      id: 'n4',
      name: '北谷鎮公所',
      number: '27-1000',
      kind: 'ring',
      text: '',
    },
  ],
  wrong: '您撥的號碼是空號，請查明後再撥。',
  speak: false,
  book: '北谷鎮電話簿',
  filler: 14,
  seed: 1,
});
export const digitsOf = (n: string): string =>
  n
    .normalize('NFKC')
    .replace(/＊/g, '*')
    .replace(/＃/g, '#')
    .replace(/[^0-9*#]/g, '');
export function normalize(raw: unknown): PhoneDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    phone: asOneOf(d.phone, PHONES, f.phone),
    lines: Array.isArray(d.lines)
      ? asArray(d.lines)
          .slice(0, MAX_LINES)
          .map((v): Line => {
            const l = asRecord(v);
            let id = asText(l.id, '', 40) || uid();
            if (seen.has(id)) id = uid();
            seen.add(id);
            return {
              id,
              name: asText(l.name, '', 30),
              number: asText(l.number, '', 24),
              kind: asOneOf(l.kind, KINDS, 'voice'),
              text: asText(l.text, '', 600),
              menu: asText(l.menu, '', 600),
              listed: asBool(l.listed, true),
            };
          })
      : f.lines,
    wrong: asText(d.wrong, f.wrong, 200),
    speak: asBool(d.speak, f.speak),
    book: asText(d.book, f.book, 30),
    filler: asInt(d.filler, f.filler, 0, 40),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<PhoneDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export const menuOf = (menu: string): { key: string; text: string }[] =>
  menu.split('\n').flatMap((l) => {
    const m = /^\s*([0-9*#])\s*[=＝:：]\s*(.+)$/.exec(l.normalize('NFKC'));
    return m ? [{ key: m[1]!, text: m[2]!.trim() }] : [];
  });
/** 這個號碼有什麼問題 */
export function lineProblem(d: PhoneDoc, i: number): string | null {
  const n = digitsOf(d.lines[i]?.number ?? '');
  if (!n) return '還沒有號碼，玩家打不到。';
  if (d.phone === 'rotary' && /[*#]/.test(n)) return '轉盤電話沒有＊和＃。';
  if (d.lines.some((l, k) => k !== i && digitsOf(l.number) === n)) return '和另一支號碼一樣。';
  return null;
}
const FAMILY = '陳林黃張李王吳劉蔡楊許鄭謝郭洪曾邱廖賴周葉蘇莊江呂何羅高蕭潘'.split('');
const GIVEN =
  '文雄 金水 秀英 明德 阿滿 春生 玉蘭 國華 添財 美惠 福來 淑貞 永吉 月娥 清泉 寶珠 正男 素梅 火旺 錦雲'.split(
    ' ',
  );
const TRADE = '米店 布行 照相館 雜貨店 木器行 茶莊 鐘錶行 理髮廳 冰果室 藥房'.split(' ');
export interface BookRow {
  name: string;
  number: string;
  /** 不是湊數的 */
  real: boolean;
}
/** 玩家的電話簿：有打勾的號碼混進湊數的人家，照筆畫（姓）排在一起 */
export function bookRows(d: PhoneDoc): BookRow[] {
  const r = createRandom(`book-${d.seed}`);
  const rows: BookRow[] = d.lines
    .filter((l) => l.listed && digitsOf(l.number))
    .map((l) => ({ name: l.name.trim() || '（沒寫名字）', number: l.number.trim(), real: true }));
  const used = new Set(d.lines.map((l) => digitsOf(l.number)));
  const names = new Set(rows.map((x) => x.name));
  /* 湊數的號碼長得和真的一樣：同樣的格式，只換後面四碼 */
  const like = rows.find((x) => /\d{4}$/.test(x.number))?.number ?? '27-0000';
  for (let i = 0, tries = 0; i < d.filler && tries < 400; tries++) {
    const name = r.pick(FAMILY) + (r.next() < 0.3 ? `記${r.pick(TRADE)}` : r.pick(GIVEN));
    const number = like.replace(/\d{4}$/, String(r.int(1000, 9899)));
    if (used.has(digitsOf(number)) || names.has(name)) continue;
    used.add(digitsOf(number));
    names.add(name);
    rows.push({ name, number, real: false });
    i++;
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name, 'zh-TW-u-co-stroke'));
}

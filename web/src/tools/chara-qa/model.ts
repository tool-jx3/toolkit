import type { AssetImageRef } from '@/core/assets';
import { decodeShareHash, sh, shareUrl } from '@/core/share';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
  type DocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { SETS } from './sets';

export const TOOL_ID = 'chara-qa';
export const LOOK_IDS = [
  'note',
  'file',
  'magazine',
  'chat',
  'sticker',
  'night',
  'cards',
  'typed',
  'game',
  'gothic',
] as const;
export type LookId = (typeof LOOK_IDS)[number];
export const PAGES = ['auto', 'square', 'post', 'a4'] as const;
export type PageSize = (typeof PAGES)[number];
export interface Item {
  id: string;
  q: string;
  /** 第一位、第二位的回答 */
  a: [string, string];
}
export interface Person {
  name: string;
  sub: string;
  color: string;
  photo: 'none' | 'sample' | 'own';
  image: AssetImageRef | null;
}
export interface QaDoc {
  title: string;
  two: boolean;
  people: [Person, Person];
  items: Item[];
  look: LookId;
  /** 顏色照樣子的，或自己改 */
  tinted: boolean;
  accent: string;
  page: PageSize;
  /** 字的大小（百分比） */
  size: number;
  number: boolean;
  footer: string;
}
export const MAX_ITEMS = 50;
export const MAX_Q = 80;
export const MAX_A = 300;
export const freshId = (): string => `q${Math.random().toString(36).slice(2, 10)}`;
export const newItem = (q = ''): Item => ({ id: freshId(), q, a: ['', ''] });
const SAMPLE = [
  '奶奶取的。以前不喜歡，現在覺得還可以。',
  '很多人說我看起來很兇。其實我只是在想晚餐吃什麼。',
  '會跟路邊的貓報告今天發生的事。',
  '變安靜。所以大家反而會怕。',
  '一顆二十面骰，還有不知道哪一家的收據。',
  '跟房東說水管沒有壞。水管壞了。',
  '在黑的地方走路不會撞到東西。',
  '大家坐在一起吃飯的那張桌子。',
  '那天晚上應該要回頭看一眼的。',
  '還在，還能走，還有話要說。',
];
const SAMPLE_TWO = [
  '自己取的。原本的名字已經沒有人會念了。',
  '「你剛剛有在這裡嗎？」',
  '數樓梯。每次數出來都不一樣。',
  '會笑。所以最好不要讓我生氣。',
  '別人的鑰匙。',
  '說我沒有見過那個人。',
  '等。等多久都可以。',
  '燈里記得我的這件事。',
  '一天都不改。改了就遇不到了。',
  '你可以當作今天沒有遇見我。',
];
export const initialDoc = (): QaDoc => ({
  title: '認識這個人',
  two: false,
  people: [
    {
      name: '折原 燈里',
      sub: '私立文學院三年級／夜間圖書館員',
      color: '#d3566f',
      photo: 'sample',
      image: null,
    },
    {
      name: '白石 透',
      sub: '從來不說自己從哪裡來',
      color: '#3f7ac4',
      photo: 'sample',
      image: null,
    },
  ],
  items: SETS.deep.list.map((q, i) => ({ id: `s${i}`, q, a: [SAMPLE[i]!, SAMPLE_TWO[i]!] })),
  look: 'note',
  tinted: false,
  accent: '#d3566f',
  page: 'auto',
  size: 100,
  number: true,
  footer: '',
});
export function normalize(raw: unknown): QaDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const people = asArray(d.people);
  const person = (i: 0 | 1): Person => {
    const p = asRecord(people[i]);
    const base = b.people[i];
    return {
      name: asText(p.name, people.length ? '' : base.name, 30),
      sub: asText(p.sub, people.length ? '' : base.sub, 60),
      color: asHex(p.color, base.color),
      photo: asOneOf(p.photo, ['none', 'sample', 'own'] as const, base.photo),
      image: asImageRef(p.image),
    };
  };
  const seen = new Set<string>();
  return {
    title: asText(d.title, b.title, 40),
    two: asBool(d.two, b.two),
    people: [person(0), person(1)],
    items: Array.isArray(d.items)
      ? asArray(d.items)
          .slice(0, MAX_ITEMS)
          .map((x, i) => {
            const it = asRecord(x);
            const a = asArray(it.a);
            let id = asText(it.id, `q${i}`, 40) || `q${i}`;
            while (seen.has(id)) id += '-';
            seen.add(id);
            return {
              id,
              q: asText(it.q, '', MAX_Q),
              a: [asText(a[0], '', MAX_A), asText(a[1], '', MAX_A)] as [string, string],
            };
          })
      : b.items,
    look: asOneOf(d.look, LOOK_IDS, b.look),
    tinted: asBool(d.tinted, b.tinted),
    accent: asHex(d.accent, b.accent),
    page: asOneOf(d.page, PAGES, b.page),
    size: asInt(d.size, b.size, 70, 150),
    number: asBool(d.number, b.number),
    footer: asText(d.footer, '', 60),
  };
}
export const tool: DocTool<QaDoc> = createDocTool<QaDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize,
});
export const imageIds = (d: QaDoc): string[] =>
  d.people.flatMap((p) => (p.image ? [p.image.id] : []));
/** 換題目：同樣的題目留著答案 */
export function setQuestions(
  d: QaDoc,
  title: string,
  list: readonly string[],
  two?: boolean,
): void {
  const old = new Map(d.items.map((x) => [x.q, [...x.a] as [string, string]]));
  d.title = title.slice(0, 40);
  if (two !== undefined) d.two = two;
  d.items = list
    .slice(0, MAX_ITEMS)
    .map((q) => ({ ...newItem([...q].slice(0, MAX_Q).join('')), a: old.get(q) ?? ['', ''] }));
}
/** 一行一題；開頭的編號、Q 拿掉 */
export const parseQuestions = (text: string): string[] =>
  text
    .split('\n')
    .map((x) =>
      x
        .replace(/^\s*(?:[QqＱ]\s*[.．:：、)]?\s*)?(?:\d{1,3}\s*[.．:：、)）]\s*)?/, '')
        .replace(/^\s*[QqＱ]\s*\d{1,3}\s*[.．:：、)）]?\s*/, '')
        .replace(/^\s*[・●○◆◇■□*-]\s*/, '')
        .trim(),
    )
    .filter(Boolean)
    .slice(0, MAX_ITEMS);
export const questionsText = (d: QaDoc): string =>
  [d.title, ...d.items.map((x, i) => `${i + 1}. ${x.q}`)].filter(Boolean).join('\n');
export const answersText = (d: QaDoc): string => {
  const names = d.people.map((p, i) => p.name.trim() || `第 ${i + 1} 位`);
  return [
    d.title,
    d.two ? names.join('、') : names[0],
    '',
    ...d.items.flatMap((x, i) => [
      `Q${i + 1}. ${x.q}`,
      ...(d.two
        ? [0, 1].map((k) => `${names[k]}：${x.a[k as 0 | 1].trim() || '（還沒回答）'}`)
        : [`A. ${x.a[0].trim() || '（還沒回答）'}`]),
      '',
    ]),
  ]
    .join('\n')
    .trim();
};

/* ---------- 分享題目 ---------- */
const schema = sh.object({
  title: sh.string({ maxLength: 40, default: '' }),
  two: sh.boolean(false),
  list: sh.array(sh.string({ maxLength: MAX_Q, default: '' }), {
    default: [],
    maxItems: MAX_ITEMS,
  }),
});
export interface Shared {
  title: string;
  two: boolean;
  list: string[];
}
export const SHARE_MAX = 6000;
export function shareOf(d: QaDoc, href: string): { url: string; tooLong: boolean } {
  const list = d.items.map((x) => x.q).filter((q) => q.trim());
  const url = shareUrl({ title: d.title, two: d.two, list }, { version: 1 }, href);
  return { url, tooLong: url.length - url.indexOf('#') > SHARE_MAX };
}
export function readShared(hash: string): 'none' | 'broken' | Shared {
  if (!/^#s=/.test(hash)) return 'none';
  const s = decodeShareHash(hash, schema, { version: 1 });
  const list = s?.list.filter((q) => q.trim()) ?? [];
  return s && list.length ? { title: s.title, two: s.two, list } : 'broken';
}

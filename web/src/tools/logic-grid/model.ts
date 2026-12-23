import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'logic-grid';
export const LEVELS = ['easy', 'normal', 'hard'] as const;
export type Level = (typeof LEVELS)[number];
export const THEMES = ['paper', 'plain', 'dark'] as const;
export const MAX_SIZE = 5;

export interface Category {
  id: string;
  name: string;
  /** 線索裡的說法，{} 換成項目 */
  phrase: string;
  /** 一定有 MAX_SIZE 個，用前面 size 個 */
  items: string[];
}
export interface LogicDoc {
  title: string;
  intro: string;
  /** 最後要回答的問題 */
  question: string;
  /** 位置的說法，{} 換成第幾個 */
  place: string;
  size: number;
  categories: Category[];
  level: Level;
  grid: boolean;
  theme: (typeof THEMES)[number];
  seed: number;
}

const cat = (id: string, name: string, phrase: string, items: string): Category => ({
  id,
  name,
  phrase,
  items: items.split('、'),
});

export interface Preset {
  id: string;
  label: string;
  doc: Pick<LogicDoc, 'title' | 'intro' | 'question' | 'place' | 'size' | 'categories'>;
}
export const PRESETS: readonly Preset[] = [
  {
    id: 'train',
    label: '夜行列車',
    doc: {
      title: '第 13 號車廂的乘客',
      intro:
        '列車停在隧道裡，車長說兇器是在其中一個包廂找到的。乘客的證詞東一句西一句，但沒有人說謊。',
      question: '帶著空鳥籠的人是誰？住在第幾號包廂？',
      place: '{} 號包廂',
      size: 4,
      categories: [
        cat('a', '乘客', '{}', '林醫師、哈波太太、柯神父、沈記者、白管家'),
        cat('b', '行李', '帶{}的人', '空鳥籠、獵槍盒、藥箱、油畫、大提琴'),
        cat('c', '目的地', '要去{}的人', '印斯茅斯、阿卡漢、波士頓、敦威治、金斯波特'),
        cat('d', '飲料', '喝{}的人', '紅茶、咖啡、威士忌、熱牛奶、清水'),
      ],
    },
  },
  {
    id: 'inn',
    label: '冒險者旅店',
    doc: {
      title: '誰偷走了王冠',
      intro: '旅店二樓的房間排成一列。昨晚有人把王冠藏進自己的行囊，老闆只記得幾件小事。',
      question: '拿走王冠的人是誰？',
      place: '第 {} 間房',
      size: 4,
      categories: [
        cat('a', '客人', '{}', '蓋兒、索恩、米菈、老杜、伊凡'),
        cat('b', '職業', '{}', '吟遊詩人、盜賊、牧師、傭兵、鍊金術師'),
        cat('c', '行囊', '行囊裡有{}的人', '王冠、龍鱗、銀匕首、地圖、毒草'),
      ],
    },
  },
  {
    id: 'club',
    label: '社團教室',
    doc: {
      title: '放學後的五個人',
      intro: '停電的那十分鐘，五個人坐成一排。只有一個人碰過那本筆記。',
      question: '拿著筆記的是誰？停電時在做什麼？',
      place: '左邊數來第 {} 個座位',
      size: 5,
      categories: [
        cat('a', '學生', '{}', '小葵、阿哲、若琳、志明、千夏'),
        cat('b', '社團', '{}的人', '美術社、弓道社、圖書委員、天文社、攝影社'),
        cat('c', '手上的東西', '拿著{}的人', '筆記、手電筒、相機、便當、雨傘'),
        cat('d', '當時在做的事', '在{}的人', '打瞌睡、講電話、數錢、哼歌、寫信'),
      ],
    },
  },
];

export const initialDoc = (): LogicDoc => ({
  ...structuredClone(PRESETS[0]!.doc),
  level: 'normal',
  grid: true,
  theme: 'paper',
  seed: 1,
});

export const newCategory = (n: number): Category => ({
  id: `c${Date.now().toString(36)}${n}`,
  name: `第 ${n} 類`,
  phrase: '有{}的人',
  items: ['甲', '乙', '丙', '丁', '戊'],
});

export function normalize(raw: unknown): LogicDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const list = asArray(d.categories)
    .slice(0, 5)
    .map((v, i): Category => {
      const c = asRecord(v);
      const items = asArray(c.items);
      let id = asText(c.id, '', 40) || `c${i}`;
      while (seen.has(id)) id += '_';
      seen.add(id);
      return {
        id,
        name: asText(c.name, `第 ${i + 1} 類`, 12),
        phrase: asText(c.phrase, '{}', 30),
        items: Array.from({ length: MAX_SIZE }, (_, k) => asText(items[k], '甲乙丙丁戊'[k]!, 12)),
      };
    });
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    question: asText(d.question, f.question, 100),
    place: asText(d.place, f.place, 20),
    size: asInt(d.size, f.size, 3, MAX_SIZE),
    categories: list.length >= 2 ? list : f.categories,
    level: asOneOf(d.level, LEVELS, f.level),
    grid: asBool(d.grid, f.grid),
    theme: asOneOf(d.theme, THEMES, f.theme),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}

/** 不能出題的原因：空白或同一類裡重複的名字 */
export function problemOf(d: LogicDoc): string | null {
  for (const c of d.categories) {
    const items = c.items.slice(0, d.size).map((x) => x.trim());
    if (items.some((x) => !x)) return `「${c.name}」有空白的名字。`;
    if (new Set(items).size !== items.length) return `「${c.name}」裡有兩個一樣的名字。`;
  }
  const said = d.categories.flatMap((c) => c.items.slice(0, d.size).map((x) => sayItem(c, x)));
  if (new Set(said).size !== said.length) return '不同類的東西說法一樣，線索會分不出來。';
  return null;
}
export const sayItem = (c: Category, item: string): string =>
  c.phrase.includes('{}') ? c.phrase.replace('{}', item.trim()) : `${c.phrase}${item.trim()}`;
export const sayPlace = (d: Pick<LogicDoc, 'place'>, i: number): string =>
  d.place.includes('{}') ? d.place.replace('{}', String(i + 1)) : `${d.place}${i + 1}`;

export const tool = createDocTool<LogicDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

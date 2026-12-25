/** 查詢：某樣東西在某個舞台、某一年是什麼樣子；在文章裡找東西；從文章裡找年份。純計算，不碰畫面 */
import { ITEMS, type Item, type Phase, type PlaceId, type State } from './data';

export const MIN_YEAR = 1000;
/** 今年（資料整理到 2026 年） */
export const MAX_YEAR = Math.max(2026, new Date().getFullYear());

export interface Look {
  state: State;
  /** 現在在哪一段（還沒有、沒查到時沒有） */
  phase?: Phase;
  /** 下一個會變的時候 */
  next?: Phase;
  /** 這個舞台沒查到，但發明的地方那時也還沒有 */
  viaFirst?: PlaceId;
  /** 全世界都還沒有 */
  viaWorld?: true;
}

const has = (p: Phase | undefined): p is Phase => !!p && p[1] !== 'unknown';

/** 發明的地方，第一年是哪一段 */
export function firstPhase(item: Item): Phase | undefined {
  const p = item.first && item.at[item.first]?.[0];
  return has(p) ? p : undefined;
}

export function lookAt(item: Item, place: PlaceId, year: number): Look {
  const phases = item.at[place] ?? [];
  let i = -1;
  while (i + 1 < phases.length && phases[i + 1]![0] <= year) i++;
  const next = phases[i + 1];
  const phase = phases[i];
  if (has(phase)) return { state: phase[1], phase, next };
  if (phases.length && !phase) return { state: 'none', next };
  /* 沒有這個舞台的資料，或只知道「更早就有」：看發明的地方 */
  const origin = firstPhase(item);
  if (origin && year < origin[0]) return { state: 'none', next, viaFirst: item.first };
  if (item.since && year < item.since[0]) return { state: 'none', next, viaWorld: true };
  return { state: 'unknown', next };
}

export interface Hit {
  start: number;
  end: number;
  item: Item;
}

const PLAIN_NAME = /^[^（）、和]+$/;
/** 一樣東西在文章裡的所有寫法 */
export const wordsOf = (item: Item): string[] => [
  ...new Set([...(PLAIN_NAME.test(item.name) ? [item.name] : []), ...item.words]),
];

const ALNUM = /[0-9a-z]/i;
const quote = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const BY_WORD = new Map<string, Item>();
for (const item of ITEMS) for (const w of wordsOf(item)) BY_WORD.set(w.toLowerCase(), item);
/* 長的先找：「懷中電燈」不會被當成「電燈」 */
const FINDER = new RegExp(
  [...BY_WORD.keys()]
    .sort((a, b) => b.length - a.length)
    .map(quote)
    .join('|'),
  'gi',
);

/** 文章裡提到的東西，照出現的順序 */
export function findItems(text: string): Hit[] {
  const out: Hit[] = [];
  for (const m of text.matchAll(FINDER)) {
    const word = m[0];
    const start = m.index;
    const end = start + word.length;
    /* 英文、數字要是完整的一個詞：1190 不是 119 */
    if (ALNUM.test(word[0]!) && start > 0 && ALNUM.test(text[start - 1]!)) continue;
    if (ALNUM.test(word.at(-1)!) && end < text.length && ALNUM.test(text[end]!)) continue;
    out.push({ start, end, item: BY_WORD.get(word.toLowerCase())! });
  }
  return out;
}

/** 搜尋：名稱、別的寫法、說明裡有這幾個字 */
export function matches(item: Item, query: string): boolean {
  const q = query.trim().toLowerCase();
  return !q || [item.name, ...item.words].some((w) => w.toLowerCase().includes(q));
}

const ERA_START: Record<string, number> = {
  明治: 1868,
  大正: 1912,
  昭和: 1926,
  平成: 1989,
  民國: 1912,
};
const DIGITS = '〇一二三四五六七八九';
/** 一～九十九的中文數字、「元」、阿拉伯數字；看不懂回傳 NaN */
function parseNumber(s: string): number {
  if (/^\d+$/.test(s)) return Number(s);
  if (s === '元') return 1;
  const m = /^([一二三四五六七八九])?(十)?([一二三四五六七八九])?$/.exec(s);
  if (!m?.[0]) return Number.NaN;
  const [tens, ten, ones] = [m[1], m[2], m[3]];
  const d = (c?: string) => (c ? DIGITS.indexOf(c) : 0);
  if (!ten) return ones ? Number.NaN : d(tens);
  return (tens ? d(tens) : 1) * 10 + d(ones);
}

/** 文章裡最先寫到的年份（西元、明治～平成、民國） */
export function yearInText(text: string): { year: number; as: string } | null {
  const m =
    /(明治|大正|昭和|平成|民國)\s*([元一二三四五六七八九十]{1,3}|\d{1,3})\s*年|(?<!\d)(1\d{3}|20[0-2]\d)\s*年/.exec(
      text,
    );
  if (!m) return null;
  const year = m[3] ? Number(m[3]) : ERA_START[m[1]!]! + parseNumber(m[2]!) - 1;
  return Number.isFinite(year) ? { year, as: m[0].replace(/\s+/g, '') } : null;
}

/** 每日十題：「某年的某地，有沒有某樣東西」。同一組字串一定出同樣的題目 */
import { createRandom } from '@/core/timeline/random';
import { ITEMS, type Item, type Phase, PLACES, type PlaceId } from './data';
import { lookAt } from './lookup';
import { MAX_YEAR, QUIZ_LENGTH } from './model';

export interface Question {
  item: Item;
  place: PlaceId;
  year: number;
  /** 那一年已經有了 */
  answer: boolean;
  /** 出現的那一段 */
  born: Phase;
}

/** 可以出題的：知道哪一年出現、不是只查得到年代 */
const POOL = ITEMS.flatMap((item) =>
  PLACES.flatMap((place) => {
    const born = item.at[place]?.[0];
    return born && born[1] !== 'unknown' && !born[4] ? [{ item, place, born }] : [];
  }),
);

export function makeQuiz(set: string): Question[] {
  const r = createRandom(`era-check:${set}`);
  const pool = [...POOL];
  const used = new Set<string>();
  const out: Question[] = [];
  while (out.length < QUIZ_LENGTH && pool.length) {
    const [q] = pool.splice(Math.floor(r.next() * pool.length), 1);
    if (!q || used.has(q.item.id)) continue;
    used.add(q.item.id);
    const after = r.next() < 0.5;
    /* 離出現的那一年 8～45 年：太近的爭年份沒有意思，太遠的一看就知道 */
    const gap = 8 + Math.floor(r.next() * 38);
    const year = Math.min(MAX_YEAR, q.born[0] + (after ? gap : -gap));
    out.push({ ...q, year, answer: lookAt(q.item, q.place, year).state !== 'none' });
  }
  return out;
}
export const score = (quiz: readonly Question[], answers: readonly boolean[]): number =>
  answers.filter((a, i) => a === quiz[i]?.answer).length;

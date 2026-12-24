/** 角色一問一答：題組、貼上題目、換題目留著答案、分享連結、排版不超出、讀檔 */
import { describe, expect, it } from 'vitest';
import { qaPages, W } from '@/tools/chara-qa/art';
import {
  answersText,
  initialDoc,
  LOOK_IDS,
  MAX_ITEMS,
  MAX_Q,
  newItem,
  normalize,
  PAGES,
  parseQuestions,
  questionsText,
  readShared,
  setQuestions,
  shareOf,
} from '@/tools/chara-qa/model';
import { drawQuestions, SET_IDS, SETS } from '@/tools/chara-qa/sets';

const hashOf = (url: string) => url.slice(url.indexOf('#'));
const long = (n: number) => {
  const d = initialDoc();
  d.items = Array.from({ length: n }, (_, i) => ({
    ...newItem(`第 ${i + 1} 題：${'很長的題目'.repeat(8)}`),
    a: ['很長很長的回答，'.repeat(20), '另一位的回答'.repeat(20)] as [string, string],
  }));
  return d;
};

describe('題目', () => {
  it('每套十題，全部不重複、不超過長度', () => {
    const all = SET_IDS.flatMap((id) => SETS[id].list as readonly string[]);
    for (const id of SET_IDS) expect(SETS[id].list).toHaveLength(10);
    expect(new Set(all).size).toBe(all.length);
    for (const q of all) expect([...q].length).toBeLessThanOrEqual(MAX_Q);
  });
  it('隨機抽不會重複', () => {
    let n = 0;
    const list = drawQuestions(20, () => {
      n += 0.37;
      return n % 1;
    });
    expect(list).toHaveLength(20);
    expect(new Set(list).size).toBe(20);
  });
  it('貼上的題目拿掉各種編號，數字開頭的題目不會被吃掉', () => {
    expect(
      parseQuestions(
        '1. 名字？\nQ2：生日？\n３、\n・喜歡什麼\n(空)\n\nQ. 害怕什麼？\n10年後在做什麼？',
      ),
    ).toEqual(
      expect.arrayContaining(['名字？', '生日？', '喜歡什麼', '害怕什麼？', '10年後在做什麼？']),
    );
  });
  it('換題目：同樣的題目留著答案', () => {
    const d = initialDoc();
    const [keep] = d.items;
    setQuestions(d, '新的', [keep!.q, '新的題目']);
    expect(d.items[0]!.a).toEqual(keep!.a);
    expect(d.items[1]!.a).toEqual(['', '']);
    expect(d.title).toBe('新的');
  });
  it('文字：題目可以貼回來變成一樣的', () => {
    const d = initialDoc();
    const [, ...lines] = questionsText(d).split('\n');
    expect(parseQuestions(lines.join('\n'))).toEqual(d.items.map((x) => x.q));
    d.items[0]!.a = ['', ''];
    expect(answersText(d)).toContain('（還沒回答）');
  });
});
describe('分享', () => {
  it('只帶題目，不帶回答與名字', () => {
    const d = initialDoc();
    d.people[0]!.name = '秘密的名字';
    const { url, tooLong } = shareOf(d, 'https://example.com/tools/chara-qa/');
    expect(tooLong).toBe(false);
    const s = readShared(hashOf(url));
    expect(s).toEqual({ title: d.title, two: d.two, list: d.items.map((x) => x.q) });
    expect(JSON.stringify(s)).not.toContain('秘密');
  });
  it('壞掉的、不相關的連結', () => {
    expect(readShared('')).toBe('none');
    expect(readShared('#top')).toBe('none');
    expect(readShared('#s=亂寫的')).toBe('broken');
  });
});
describe('畫面', () => {
  it.each(LOOK_IDS)('%s：每種大小、一人與兩人、空白的都排得下', (look) => {
    for (const page of PAGES)
      for (const two of [false, true]) {
        const d = { ...long(14), look, page, two };
        for (const blank of [false, true]) {
          const pages = qaPages(d, { photos: [null, null] } as never, blank);
          expect(pages.length).toBeGreaterThan(0);
          if (page === 'auto') expect(pages.length).toBeLessThan(3);
          for (const p of pages) {
            expect(p.width).toBe(W);
            expect(Number.isFinite(p.height) && p.height > 200).toBe(true);
            expect(JSON.stringify(p.items)).not.toMatch(/NaN|undefined/);
          }
        }
      }
  });
});
it('讀壞掉的檔；自己存的讀回來一樣', () => {
  const d = normalize({
    items: Array.from({ length: 80 }, () => ({ q: 'x'.repeat(200) })),
    look: 1,
  });
  expect(d.items).toHaveLength(MAX_ITEMS);
  expect(d.items[0]!.q.length).toBeLessThanOrEqual(MAX_Q);
  const own = initialDoc();
  expect(normalize(JSON.parse(JSON.stringify(own)))).toEqual(own);
});

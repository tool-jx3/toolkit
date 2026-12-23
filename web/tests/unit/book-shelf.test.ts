import { describe, expect, it } from 'vitest';
import { shelfPicture } from '@/tools/book-shelf/art';
import { booksCsv, newOnes, readBooks } from '@/tools/book-shelf/csv';
import { libraryUrl, readOpenLibrary } from '@/tools/book-shelf/lookup';
import {
  type Book,
  boughtTwice,
  duplicatesOf,
  exampleDoc,
  filterBooks,
  looksLikeIsbn,
  matches,
  NO_FILTER,
  newBook,
  newCopy,
  normalize,
  ranges,
  readIsbn,
  seriesBooks,
  seriesGroups,
  sortBooks,
  splitVolume,
} from '@/tools/book-shelf/model';
import { encodeList, readList } from '@/tools/book-shelf/share';

const book = (p: Partial<Book>) => newBook(p);
const bare = (list: readonly Book[]) =>
  list.map(({ id: _, copies, ...b }) => ({
    ...b,
    copies: copies.map(({ place, form }) => ({ place, form })),
  }));

describe('ISBN', () => {
  it('13 碼、10 碼、有連字號、全形、打錯', () => {
    expect(readIsbn('978-957-10-8613-2')).toBe('9789571086132');
    expect(readIsbn('ISBN：９７８９５７１０８６１３２')).toBe('9789571086132');
    expect(readIsbn('ISBN-13: 978-1-56882-430-7')).toBe('9781568824307');
    expect(readIsbn('0-7869-6560-6')).toBe('9780786965601');
    expect(readIsbn('080442957X')).toBe('9780804429573');
    expect(readIsbn('9789571086133')).toBeNull();
    expect(readIsbn('4006381333931')).toBeNull();
    expect(readIsbn('霧港')).toBeNull();
    expect(looksLikeIsbn('9789571086133')).toBe(true);
    expect(looksLikeIsbn('2077')).toBe(false);
    expect(looksLikeIsbn('克蘇魯 1920')).toBe(false);
  });
});

describe('比對', () => {
  const a = book({ title: '霧港 怪談：守密人參考書', isbn: '9789571086132' });
  it('同一本：ISBN，或書名（不管空白、標點、大小寫、全形）', () => {
    expect(duplicatesOf([a], book({ isbn: '9789571086132' }))).toHaveLength(1);
    expect(duplicatesOf([a], book({ title: '霧港怪談 守密人參考書' }))).toHaveLength(1);
    expect(duplicatesOf([a], book({ title: '霧港怪談' }))).toHaveLength(0);
    expect(duplicatesOf([a], a)).toHaveLength(0);
    expect(duplicatesOf([a], book({}))).toHaveLength(0);
  });
  it('同名不同集不是同一本；系列與集數一樣就是', () => {
    const v3 = book({ title: '渡鴉旅團', series: '渡鴉旅團', volume: 3 });
    expect(duplicatesOf([v3], { ...v3, id: 'x', volume: 4 })).toHaveLength(0);
    expect(
      duplicatesOf([v3], book({ title: '渡鴉旅團 第3集', series: '渡鴉旅團', volume: 3 })),
    ).toHaveLength(1);
  });
  it('搜尋：每個詞都要有，買的地方、備註也找得到', () => {
    const b = book({
      title: '鹽之燈塔',
      author: '周以晴',
      copies: [newCopy('BOOTH')],
      note: '給新手',
    });
    expect(matches(b, '燈塔 booth')).toBe(true);
    expect(matches(b, '新手')).toBe(true);
    expect(matches(b, '燈塔 博客來')).toBe(false);
    expect(matches(b, ' ')).toBe(true);
    expect(matches(a, '978-957-10-8613-2')).toBe(true);
  });
  it('買兩次：一筆兩個地方、兩筆同一本；想買的不算', () => {
    const list = [
      book({ id: '1', title: '甲', copies: [newCopy('a'), newCopy('b')] }),
      book({ id: '2', title: '乙' }),
      book({ id: '3', title: ' 乙 ' }),
      book({ id: '4', title: '丙' }),
      book({ id: '5', title: '丙', wish: true }),
    ];
    expect([...boughtTwice(list)].sort()).toEqual(['1', '2', '3']);
  });
});

describe('系列', () => {
  it('從書名拆集數，只有數字不猜', () => {
    expect(splitVolume('渡鴉旅團 第 3 集')).toEqual({ series: '渡鴉旅團', volume: 3 });
    expect(splitVolume('渡鴉旅團 第十二卷')).toEqual({ series: '渡鴉旅團', volume: 12 });
    expect(splitVolume('渡鴉旅團 第二十集')).toEqual({ series: '渡鴉旅團', volume: 20 });
    expect(splitVolume('Raven Company Vol. 4')).toEqual({ series: 'Raven Company', volume: 4 });
    expect(splitVolume('渡鴉旅團（5）')).toEqual({ series: '渡鴉旅團', volume: 5 });
    expect(splitVolume('龍脊大陸 5')).toBeNull();
    expect(splitVolume('第七版守密人規則書')).toBeNull();
  });
  it('集數寫成範圍', () => {
    expect(ranges([5, 1, 2, 3, 3])).toBe('1–3、5');
    expect(ranges([1, 2, 7])).toBe('1、2、7');
    expect(ranges([])).toBe('');
  });
  it('缺集：到最後一集或自己填的總集數，想買的另外列', () => {
    const [g] = seriesGroups(exampleDoc());
    expect(g).toMatchObject({ owned: [1, 2, 3, 5], wished: [6], missing: [4, 6, 7], total: 7 });
    const [one] = seriesGroups({ books: [book({ series: '甲', volume: 3 })], series: [] });
    expect(one!.missing).toEqual([]);
    const [two] = seriesGroups({
      books: [book({ series: '甲', volume: 3 }), book({ series: ' 甲', volume: 1 })],
      series: [],
    });
    expect(two!.missing).toEqual([2]);
  });
  it('加一整套：記過的跳過，頭尾反過來也可以', () => {
    const have = [book({ series: '甲', volume: 2 })];
    expect(seriesBooks(have, '甲', 4, 1, {}).map((b) => b.volume)).toEqual([1, 3, 4]);
  });
});

describe('篩選與排序', () => {
  const { books } = exampleDoc();
  it('有的、想買、借出、買兩次', () => {
    const n = (p: Partial<typeof NO_FILTER>) => filterBooks(books, { ...NO_FILTER, ...p }).length;
    expect(n({})).toBe(11);
    expect(n({ scope: 'wish' })).toBe(2);
    expect(n({ scope: 'all' })).toBe(13);
    expect(n({ scope: 'lent' })).toBe(1);
    expect(n({ scope: 'twice' })).toBe(1);
    expect(n({ system: '霧港怪談', kind: 'scenario' })).toBe(2);
    expect(n({ form: 'digital' })).toBe(4);
    expect(n({ place: 'BOOTH', status: 'unread' })).toBe(1);
  });
  it('書名照集數排，沒寫系統的放最後', () => {
    const t = sortBooks(books, 'title').filter((b) => b.series);
    expect(t.map((b) => b.volume)).toEqual([1, 2, 3, 5, 6]);
    expect(sortBooks(books, 'system').at(-1)!.system).toBe('');
    expect(sortBooks(books, 'priority')[0]!.title).toBe('北境諸城');
    expect(sortBooks(books, 'added')).toEqual(books);
  });
});

describe('CSV 與貼上', () => {
  it('匯出再讀回一樣；公式開頭的字不會變成公式', () => {
    const list = [
      ...exampleDoc().books,
      book({ title: '=1+1', note: '第一行\n"第二行", 逗號', isbn: '9789571086132', price: 450 }),
    ];
    const csv = booksCsv(list);
    expect(csv).toContain("'=1+1");
    const back = readBooks(csv);
    expect(back.table).toBe(true);
    /* 不是想買的書不寫「多想要」；例子裡都是預設值 */
    expect(bare(back.books)).toEqual(bare(list));
  });
  it('一行一本：書名或 ISBN', () => {
    const r = readBooks('霧港調查員手冊\n\n978-957-10-8613-2\n渡鴉旅團 第 3 集, 特裝版');
    expect(r.table).toBe(false);
    expect(r.books.map((b) => [b.title, b.isbn, b.volume])).toEqual([
      ['霧港調查員手冊', '', null],
      ['', '9789571086132', null],
      ['渡鴉旅團 第 3 集, 特裝版', '', 3],
    ]);
  });
  it('從試算表貼上、別的欄名、沒有書名的行', () => {
    const r = readBooks(
      'Title\tStore\tISBN\tVol\n甲\tKobo 電子書；博客來\t0786965606\t第3集\n\tx\t\t\n',
    );
    expect(r.skipped).toBe(1);
    expect(r.books).toHaveLength(1);
    expect(bare(r.books)[0]).toMatchObject({
      title: '甲',
      isbn: '9780786965601',
      volume: 3,
      copies: [
        { place: 'Kobo 電子書', form: 'digital' },
        { place: '博客來', form: 'paper' },
      ],
    });
  });
  it('合併：已經有的和重複的跳過；兩千本也很快', () => {
    const have = Array.from({ length: 2000 }, (_, i) => book({ title: `書 ${i}` }));
    const add = [...have.slice(0, 1999), book({ title: '新的' }), book({ title: '新 的' })];
    const t = performance.now();
    expect(newOnes(have, add).map((b) => b.title)).toEqual(['新的']);
    expect(performance.now() - t).toBeLessThan(2000);
  });
});

describe('分享', () => {
  it('只有書名等公開的欄位', () => {
    const { books } = exampleDoc();
    const got = readList(encodeList('我的書', books));
    if (typeof got === 'string') throw new Error(got);
    expect(got.title).toBe('我的書');
    expect(got.books.map((b) => [b.title, b.system, b.series, b.volume, b.kind, b.wish])).toEqual(
      books.map((b) => [b.title, b.system, b.series, b.volume, b.kind, b.wish]),
    );
    for (const b of got.books)
      expect([b.price, b.note, b.lentTo, b.lentOn, b.copies.map((c) => c.place).join('')]).toEqual([
        0,
        '',
        '',
        '',
        '',
      ]);
  });
  it('沒有、壞掉、亂改的', () => {
    expect(readList('')).toBe('none');
    expect(readList('#s=abc')).toBe('none');
    expect(readList('#b=abc')).toBe('broken');
    expect(readList(encodeList('空的', []))).toBe('broken');
  });
});

describe('存檔、查書名、圖', () => {
  it('存了讀回一樣，壞資料整理成能用的', () => {
    const d = exampleDoc();
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    const bad = normalize({
      books: [
        { id: 'a', title: 5, volume: 1e9, isbn: '9789571086133', kind: '?', copies: 'x' },
        { id: 'a', lentOn: '2026-99-99', price: -3 },
        null,
      ],
      series: [
        { name: '', total: 3 },
        { name: '甲', total: 0 },
      ],
    });
    expect(bad.books).toHaveLength(3);
    expect(new Set(bad.books.map((b) => b.id)).size).toBe(3);
    expect(bad.books[0]).toMatchObject({
      title: '',
      volume: 999,
      isbn: '',
      kind: 'other',
      copies: [],
    });
    expect(bad.books[1]).toMatchObject({ lentOn: '', price: 0 });
    expect(bad.series).toEqual([]);
    expect(normalize(null).books).toEqual([]);
  });
  it('Open Library 的回應', () => {
    const raw = {
      'ISBN:9781568824307': {
        title: 'Call of Cthulhu Rpg Keeper Rulebook',
        subtitle: 'Horror Roleplaying',
        authors: [{ name: 'Sandy Petersen' }, { name: 'Lynn Willis' }],
        publishers: [{ name: 'Chaosium Inc.' }],
      },
    };
    expect(readOpenLibrary(raw, '9781568824307')).toEqual({
      title: 'Call of Cthulhu Rpg Keeper Rulebook: Horror Roleplaying',
      author: 'Sandy Petersen、Lynn Willis',
      publisher: 'Chaosium Inc.',
    });
    expect(readOpenLibrary({}, '9781568824307')).toBeNull();
    expect(readOpenLibrary({ 'ISBN:1': { title: 3 } }, '1')).toBeNull();
    expect(new URL(libraryUrl('9789571086132')).searchParams.get('query')).toBe('9789571086132');
  });
  it('書架圖：每一本都在紙裡，太多時只畫前 400 本', () => {
    const p = shelfPicture('書架', exampleDoc().books);
    expect(p.width).toBe(1200);
    for (const s of p.items)
      if (s.type === 'rect') {
        expect(s.x).toBeGreaterThanOrEqual(0);
        expect(s.x + s.w).toBeLessThanOrEqual(1200);
        expect(s.y + s.h).toBeLessThanOrEqual(p.height);
      }
    const many = shelfPicture(
      '',
      Array.from({ length: 500 }, (_, i) => book({ title: `很長很長的英文 Title ${i}` })),
    );
    expect(JSON.stringify(many.items)).toContain('只畫前 400 本，共 500 本');
    expect(shelfPicture('空的', []).height).toBeGreaterThan(300);
  });
});

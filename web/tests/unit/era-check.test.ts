/** 年代考證查詢：資料寫法、查詢、在文章裡找東西、每日十題 */
import { describe, expect, it } from 'vitest';
import { EARLIER, ITEMS, type Item, PLACES, STATES, TOPICS } from '@/tools/era-check/data';
import { SOURCES } from '@/tools/era-check/data/sources';
import { findItems, lookAt, matches, wordsOf, yearInText } from '@/tools/era-check/lookup';
import {
  activeQuiz,
  FILTERS,
  initialDoc,
  MAX_YEAR,
  normalize,
  todaySet,
} from '@/tools/era-check/model';
import { makeQuiz, score } from '@/tools/era-check/quiz';
import { SCENES } from '@/tools/era-check/scenes';
import {
  filterLabel,
  listText,
  localYear,
  lookLine,
  quizText,
  STATE_LABEL,
} from '@/tools/era-check/strings';

const get = (id: string): Item => {
  const item = ITEMS.find((i) => i.id === id);
  if (!item) throw new Error(`沒有 ${id}`);
  return item;
};
const phases = ITEMS.flatMap((item) =>
  PLACES.flatMap((place) => (item.at[place] ?? []).map((phase) => ({ item, place, phase }))),
);

describe('考證資料', () => {
  it('每一段都有出處，出處都有名稱，也沒有多餘的', () => {
    const used = new Set<string>();
    for (const { item, place, phase } of phases) {
      if (phase === EARLIER) continue;
      const keys = phase[3].split(' ').filter(Boolean);
      expect(keys.length, `${item.id} ${place} ${phase[0]} 沒有出處`).toBeGreaterThan(0);
      for (const k of keys) {
        expect(SOURCES[k], `${item.id} ${place}：${k}`).toBeTruthy();
        used.add(k);
      }
    }
    for (const item of ITEMS)
      for (const k of item.since?.[2].split(' ') ?? []) {
        expect(SOURCES[k], `${item.id}：${k}`).toBeTruthy();
        used.add(k);
      }
    expect(Object.keys(SOURCES).filter((k) => !used.has(k))).toEqual([]);
  });

  it('出處只有名稱，沒有網址', () => {
    expect(Object.values(SOURCES).filter((s) => /https?:|www\./.test(s))).toEqual([]);
  });

  it('年份由早到晚，狀態與舞台都認得，更早的寫法只能放第一段', () => {
    for (const item of ITEMS) {
      expect(TOPICS).toContain(item.topic);
      expect(
        Object.keys(item.at).filter((p) => !(PLACES as readonly string[]).includes(p)),
      ).toEqual([]);
      for (const place of PLACES) {
        const list = item.at[place] ?? [];
        list.forEach((p, i) => {
          const where = `${item.id} ${place} ${p[0]}`;
          expect(STATES, where).toContain(p[1]);
          expect(p[0], where).toBeLessThanOrEqual(MAX_YEAR);
          expect(p[0], where).toBeGreaterThan(i ? list[i - 1]![0] : -1);
          expect(p[2].trim(), where).toBe(p[2]);
          expect(p[2].length, where).toBeGreaterThan(3);
          if (p[1] === 'unknown') expect(i, where).toBe(0);
          expect(p[1], `${where} 不要寫 none，還沒有的不用寫`).not.toBe('none');
        });
      }
    }
  });

  it('編號與名稱不重複，都有說明與改寫的建議', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    expect(new Set(ITEMS.map((i) => i.name)).size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      expect(i.what.length, i.id).toBeGreaterThan(5);
      expect(i.instead.length, i.id).toBeGreaterThan(1);
    }
  });

  it('寫了最早出現在哪裡的，那裡要有年份，而且別的地方沒有更早', () => {
    for (const item of ITEMS) {
      if (!item.first) continue;
      const origin = item.at[item.first]?.[0];
      expect(origin && origin[1] !== 'unknown', item.id).toBe(true);
      for (const p of PLACES) {
        const other = item.at[p]?.[0];
        if (other && other[1] !== 'unknown')
          expect(other[0], `${item.id} ${p}`).toBeGreaterThanOrEqual(origin![0]);
      }
    }
  });

  it('全世界最早的年份：沒有哪個地方更早；和「最早出現在哪裡」只寫一種', () => {
    for (const item of ITEMS) {
      if (!item.since) continue;
      expect(item.first, item.id).toBeUndefined();
      for (const p of PLACES) {
        const other = item.at[p]?.find((x) => x[1] !== 'unknown');
        if (other) expect(other[0], `${item.id} ${p}`).toBeGreaterThanOrEqual(item.since[0]);
      }
    }
  });

  it('同一個寫法只屬於一樣東西', () => {
    const owner = new Map<string, string>();
    for (const item of ITEMS)
      for (const w of wordsOf(item)) {
        const key = w.toLowerCase();
        expect(owner.get(key) ?? item.id, `「${w}」`).toBe(item.id);
        owner.set(key, item.id);
      }
  });

  it('場面裡的東西都存在、不重複；篩選都有名字', () => {
    for (const s of SCENES) {
      expect(new Set<string>(s.items).size, s.id).toBe(s.items.length);
      for (const id of s.items) expect(() => get(id)).not.toThrow();
    }
    expect(FILTERS.filter((f) => !filterLabel(f))).toEqual([]);
  });

  it('日本、英國、美國是查得最多的三個，其他地方也都有', () => {
    const known = (p: (typeof PLACES)[number]) => ITEMS.filter((i) => i.at[p]?.length).length;
    for (const p of PLACES) expect(known(p), p).toBeGreaterThan(20);
    for (const p of ['jp', 'uk', 'us'] as const) expect(known(p), p).toBeGreaterThan(60);
  });
});

describe('查詢', () => {
  const fake: Item = {
    id: 'x',
    name: '試驗品',
    topic: 'light',
    words: [],
    what: '',
    instead: '蠟燭',
    first: 'us',
    at: {
      us: [
        [1900, 'rare', '剛發明', 's'],
        [1930, 'common', '到處都是', 's', 'guess'],
      ],
      jp: [EARLIER, [1950, 'common', '很普遍', 's']],
      uk: [[1910, 'seen', '有賣', 's', 'about']],
    },
  };
  it('第一段以前是還沒有，之後照年份換段', () => {
    expect(lookAt(fake, 'us', 1899).state).toBe('none');
    expect(lookAt(fake, 'us', 1900).state).toBe('rare');
    expect(lookAt(fake, 'us', 1929).next?.[0]).toBe(1930);
    expect(lookAt(fake, 'us', 2000).state).toBe('common');
  });
  it('沒查到就是沒查到；發明的地方也還沒有時，才能說還沒有', () => {
    expect(lookAt(fake, 'tw', 1920).state).toBe('unknown');
    expect(lookAt(fake, 'tw', 1890)).toMatchObject({ state: 'none', viaFirst: 'us' });
    expect(lookAt(fake, 'jp', 1920)).toMatchObject({ state: 'unknown', next: { 0: 1950 } });
    expect(lookAt(fake, 'jp', 1890).state).toBe('none');
  });
  it('沒有資料的地方，在全世界最早的那一年以前是還沒有', () => {
    const oven = get('microwave');
    expect(lookAt(oven, 'jp', 1925)).toMatchObject({ state: 'none', viaWorld: true });
    expect(lookLine(oven, 'jp', lookAt(oven, 'jp', 1925))).toMatch(/^全世界最早也要到 1947 年：/);
    expect(lookAt(oven, 'jp', 1950).state).toBe('unknown');
    expect(lookLine(oven, 'tw', lookAt(oven, 'tw', 1950))).toBe(
      '這裡沒查到。全世界最早是 1947 年。',
    );
  });
  it('一句話的說明', () => {
    const line = (p: 'us' | 'tw' | 'uk' | 'jp', y: number) => lookLine(fake, p, lookAt(fake, p, y));
    expect(line('us', 1890)).toBe('1900 年才有：剛發明');
    expect(line('us', 1940)).toBe('推估 1930 年起：到處都是');
    expect(line('uk', 1905)).toBe('大約 1910 年才有：有賣');
    expect(line('tw', 1890)).toBe('最早的美國，也要到 1900 年才有。');
    expect(line('tw', 1950)).toBe('這裡沒查到。美國是 1900 年。');
    expect(line('jp', 1920)).toBe('1950 年已經有，更早的沒查到。');
  });
  it('清單：還沒有的附改寫的建議，沒查到的不列', () => {
    expect(listText([fake], 'us', 1890)).toContain('・試驗品（1900 年才有）→ 蠟燭');
    expect(listText([fake], 'tw', 1950)).not.toContain('試驗品');
  });
  it('搜尋名稱與別的寫法', () => {
    expect(matches(get('flashlight'), '手電')).toBe(true);
    expect(matches(get('flashlight'), '電話')).toBe(false);
    expect(matches(get('flashlight'), ' ')).toBe(true);
  });
  it('當地的年號', () => {
    expect(localYear('jp', 1925)).toBe('大正十四年');
    expect(localYear('tw', 1925)).toBe('大正十四年');
    expect(localYear('tw', 1960)).toContain('四十九');
    expect(localYear('us', 1925)).toBe('');
    expect(localYear('cn', 1880)).toBe('');
  });
});

describe('檢查文字', () => {
  const names = (t: string) => findItems(t).map((h) => h.item.id);
  it('找得到東西，長的寫法優先', () => {
    expect(names('刑警打開手電筒，再打電話給法醫驗指紋')).toEqual(
      expect.arrayContaining(['flashlight', 'telephone', 'fingerprint']),
    );
    expect(names('懷中電燈')).toEqual(['flashlight']);
  });
  it('英文與數字要是完整的一個詞', () => {
    expect(names('DNA')).toEqual(['dna']);
    expect(names('dna 鑑定')).toContain('dna');
    expect(names('XDNAX')).toEqual([]);
  });
  it('位置對得回原文', () => {
    const t = '第一行\n他點了一根火柴。';
    const [h] = findItems(t);
    expect(t.slice(h!.start, h!.end)).toBe('火柴');
  });
  it('長文章不會很慢', () => {
    const long = '他打開手電筒，走進沒有電燈的房間，拿起電話。'.repeat(1700);
    const t0 = performance.now();
    expect(findItems(long).length).toBeGreaterThan(5000);
    expect(performance.now() - t0).toBeLessThan(1500);
  });
  it('讀出文章裡的年份', () => {
    expect(yearInText('時間是1925年的東京')?.year).toBe(1925);
    expect(yearInText('大正十二年九月')?.year).toBe(1923);
    expect(yearInText('昭和元年')?.year).toBe(1926);
    expect(yearInText('民國 38 年')?.year).toBe(1949);
    expect(yearInText('明治三十八年')?.year).toBe(1905);
    expect(yearInText('平成二十年')?.year).toBe(2008);
    expect(yearInText('他今年十八歲')).toBeNull();
    expect(yearInText('編號 31925 年')).toBeNull();
  });
});

describe('每日十題', () => {
  it('同一組一定一樣，不同天不一樣；十題都不同東西、答案和查詢一致', () => {
    const a = makeQuiz('2026-12-24');
    expect(a).toEqual(makeQuiz('2026-12-24'));
    expect(a.map((q) => q.item.id)).not.toEqual(makeQuiz('2026-12-25').map((q) => q.item.id));
    for (let d = 0; d < 60; d++) {
      const quiz = makeQuiz(`t${d}`);
      expect(quiz).toHaveLength(10);
      expect(new Set(quiz.map((q) => q.item.id)).size).toBe(10);
      for (const q of quiz) expect(q.answer).toBe(q.year >= q.born[0]);
    }
  });
  it('有和還沒有大約各半', () => {
    const all = Array.from({ length: 60 }, (_, i) => makeQuiz(`h${i}`)).flat();
    const yes = all.filter((q) => q.answer).length / all.length;
    expect(yes).toBeGreaterThan(0.4);
    expect(yes).toBeLessThan(0.6);
  });
  it('算分與成績文字', () => {
    const quiz = makeQuiz('s');
    const right = quiz.map((q) => q.answer);
    expect(score(quiz, right)).toBe(10);
    expect(quizText(quiz, [!right[0], ...right.slice(1)])).toContain('十題答對 9 題\n×○○');
  });
  it('換了一天就換今天的；自己加練的那一組留著', () => {
    expect(activeQuiz({ set: '', answers: [] }, '2026-12-24').set).toBe('2026-12-24');
    expect(activeQuiz({ set: '2026-12-23', answers: [true] }, '2026-12-24')).toEqual({
      set: '2026-12-24',
      answers: [],
    });
    expect(activeQuiz({ set: 'abc234', answers: [true] }, '2026-12-24').answers).toEqual([true]);
    expect(todaySet(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('存檔', () => {
  it('壞掉的資料換成預設，超出的年份收回來', () => {
    expect(normalize(null)).toEqual(initialDoc());
    expect(normalize({ place: 'mars', year: 9999, filter: 'zz', mode: 1 })).toMatchObject({
      place: 'jp',
      year: MAX_YEAR,
      filter: 'all',
      mode: 'look',
    });
    const doc = { ...initialDoc(), place: 'uk' as const, filter: 'cafe' as const, text: '電話' };
    expect(normalize(doc)).toEqual(doc);
  });
  it('每種狀態都有名字', () => {
    for (const s of STATES) expect(STATE_LABEL[s]).toBeTruthy();
  });
});

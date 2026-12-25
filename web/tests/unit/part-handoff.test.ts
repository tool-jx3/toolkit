/** 合併的工具：把一個部分做好的東西交給另一個部分（抉擇事件 → 遊戲書、資訊卡片 → 劇本主持台） */
import { describe, expect, it } from 'vitest';
import { checkBook } from '@/tools/gamebook/check';
import { growBook } from '@/tools/gamebook/event-choice/grow';
import {
  type EventDoc,
  initialDoc,
  MAX_CHOICES,
  MAX_SCENES,
  newChoice,
  newScene,
} from '@/tools/gamebook/event-choice/model';
import { checkOdds } from '@/tools/gamebook/event-choice/rules';
import { normalize as normalizeBook } from '@/tools/gamebook/model';
import { cardsDoc, pagesOf } from '@/tools/scenario-desk/handoff';
import { CARD_TYPES, type Card, cardText } from '@/tools/scenario-desk/scenario-cards/logic';
import { schema } from '@/tools/scenario-desk/schema';
import { copyTextOf } from '@/tools/scenario-desk/send';
import { digest, docText } from '@/tools/scenario-desk/text';

const one = (choice: Partial<ReturnType<typeof newChoice>>, people = ''): EventDoc => ({
  ...initialDoc(),
  people,
  scenes: [
    {
      ...newScene(),
      id: 's1',
      name: '門前',
      text: '門鎖著。',
      choices: [{ ...newChoice(), text: '撬開', okText: '開了。', badText: '斷了。', ...choice }],
    },
  ],
});

describe('抉擇事件長成遊戲書', () => {
  it('範例：每個場面與結果都接好，走得到結局，讀回來不變', () => {
    const book = growBook(initialDoc());
    expect(book.parts[0]!.name).toBe('井邊');
    expect(book.title).toBe('會借東西的井');
    expect(checkBook(book).problems).toEqual([]);
    expect(normalizeBook(structuredClone(book))).toEqual(book);
  });
  it('擲骰照原本的骰子，能力變成數值；加的數字算進目標', () => {
    const e = one({ skill: '力氣' }, '阿光：力氣 3');
    e.scenes[0]!.choices[0]!.check = {
      ...newChoice().check,
      kind: 'dice',
      n: 2,
      sides: 6,
      mod: 2,
      target: 12,
    };
    const book = growBook(e);
    const c = book.parts[0]!.choices[0]!;
    expect(book.stats).toMatchObject([{ name: '力氣', start: 3 }]);
    expect(c).toMatchObject({
      roll: 'sum',
      dice: 2,
      sides: 6,
      target: 10,
      bonus: book.stats[0]!.id,
    });
    const name = (id: string) => book.parts.find((p) => p.id === id)?.text;
    expect([name(c.to), name(c.fail)]).toEqual(['開了。', '斷了。']);
  });
  it('丟硬幣換成 1D100 的成功率；一定成功、一定失敗時不用擲', () => {
    const coin = { ...newChoice().check, kind: 'coin' as const, target: 12 };
    const e = one({ check: coin });
    expect(growBook(e).parts[0]!.choices[0]).toMatchObject({
      roll: 'under',
      target: Math.round(checkOdds(coin) * 100),
    });
    for (const [target, text] of [
      [0, '開了。'],
      [999, '斷了。'],
    ] as const) {
      e.scenes[0]!.choices[0]!.check = { ...coin, target };
      const book = growBook(e);
      const c = book.parts[0]!.choices[0]!;
      expect(c.roll).toBe('none');
      expect(book.parts.find((p) => p.id === c.to)?.text).toBe(text);
    }
  });
  it('換一個人讀：成功率照那個人的', () => {
    const e = one(
      { skill: '觀察', check: { ...newChoice().check, kind: 'percent', target: 40 } },
      '阿光：力氣 3\n小夜：觀察 20',
    );
    expect(growBook(e, 0).parts[0]!.choices[0]!.target).toBe(40);
    expect(growBook(e, 1).parts[0]!.choices[0]!.target).toBe(60);
  });
  it('寫滿的事件也放得下', () => {
    const e = one({});
    const check = { ...newChoice().check, kind: 'percent' as const, target: 50 };
    e.scenes = Array.from({ length: MAX_SCENES }, () => ({
      ...newScene(),
      choices: Array.from({ length: MAX_CHOICES }, () => ({ ...newChoice(), check })),
    }));
    const book = growBook(e);
    expect(book.parts).toHaveLength(MAX_SCENES * (1 + 2 * MAX_CHOICES));
    expect(normalizeBook(structuredClone(book)).parts).toHaveLength(book.parts.length);
  });
});

describe('資訊卡片放進劇本主持台', () => {
  const cards = CARD_TYPES.map(
    (type, i): Card => ({
      id: `c${i}`,
      type,
      title: `標題 ${i}`,
      extra: type === 'skill' ? '看見腳印' : '',
      body: `第一行\n第二行\n\n隔一行 ${i}`,
    }),
  );
  it('12 種卡片都做得成，主持台複製到的文字和這裡複製的一樣', () => {
    const doc = cardsDoc(cards);
    expect(() => schema.nodeFromJSON(doc).check()).not.toThrow();
    const made = digest(doc).cards;
    expect(made).toHaveLength(cards.length);
    expect(new Set(made.map((c) => c.id)).size).toBe(cards.length);
    made.forEach((c, i) => {
      expect(copyTextOf(c, '', { nameInCopy: false, rubyInCopy: true })).toBe(cardText(cards[i]!));
    });
  });
  it('內文與卡片：卡片是內文底下的一頁；沒有內文時只有卡片', () => {
    const text = '# 第一章\n霧很濃。\n\n\n門開了。';
    const both = pagesOf({ name: '霧港的燈塔', text, cards });
    expect(both.map((p) => [p.page.title, p.page.depth])).toEqual([
      ['霧港的燈塔', 0],
      ['資訊卡片', 1],
    ]);
    expect(docText(both[0]!.doc)).toBe('# 第一章\n霧很濃。\n\n門開了。');
    expect(() => schema.nodeFromJSON(both[0]!.doc).check()).not.toThrow();
    expect(pagesOf({ name: '霧港的燈塔', text: ' ', cards }).map((p) => p.page.title)).toEqual([
      '霧港的燈塔：資訊卡片',
    ]);
    expect(pagesOf({ name: '', text: '', cards: [] })).toEqual([]);
  });
});

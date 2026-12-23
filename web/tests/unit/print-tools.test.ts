/** 賓果卡、紙立牌、招團貼、進度鐘：抽卡、排頁、文字與換行、格數 */
import { describe, expect, it } from 'vitest';
import { xPostLength } from '@/core/social';
import { estimateTextWidth } from '@/core/vector';
import { cardPicture, fitText } from '@/tools/bingo-card/art';
import { initialDoc as bingoDoc, itemsOf, makeCards, POOL_IDS } from '@/tools/bingo-card/model';
import { linesOf, POOLS } from '@/tools/bingo-card/pools';
import { ratioOf } from '@/tools/paper-mini/art';
import { FOOT, layoutPages } from '@/tools/paper-mini/layout';
import { initialDoc as miniDoc, newMini, paperOf } from '@/tools/paper-mini/model';
import { boardPicture, cellAt } from '@/tools/progress-clock/art';
import { initialDoc as clockDoc, forPlayers, newClock, step } from '@/tools/progress-clock/model';
import { recruitPicture } from '@/tools/recruit-post/art';
import { discordText, initialDoc as recruitDoc, xText } from '@/tools/recruit-post/model';

describe('賓果卡', () => {
  it('內建題庫夠排 5 × 5，沒有重複', () => {
    for (const k of POOL_IDS.filter((v) => v !== 'own')) {
      const l = linesOf(POOLS[k as 'coc']);
      expect(l.length, k).toBeGreaterThanOrEqual(30);
      expect(l.length).toBe(POOLS[k as 'coc'].split('\n').length);
    }
  });
  it('60 張都不一樣，同一張裡不重複，中間是免費格', () => {
    const { cards } = makeCards({ ...bingoDoc(), count: 60 });
    expect(new Set(cards.map((c) => c.join())).size).toBe(60);
    for (const c of cards) {
      expect(c).toHaveLength(25);
      expect(c[12]).toBeNull();
      expect(new Set(c).size).toBe(25);
    }
  });
  it('同一個種子抽到一樣的；張數加多，前面的不變', () => {
    const a = makeCards({ ...bingoDoc(), count: 5 }).cards;
    expect(makeCards({ ...bingoDoc(), count: 20 }).cards.slice(0, 5)).toEqual(a);
    expect(makeCards({ ...bingoDoc(), seed: 2 }).cards[0]).not.toEqual(a[0]);
  });
  it('題目不夠會說差多少；4 × 4 沒有免費格', () => {
    const own = { ...bingoDoc(), pool: 'own' as const, own: '一\n二\n二\n\n三' };
    expect(itemsOf(own)).toEqual(['一', '二', '三']);
    expect(makeCards(own).problem).toContain('要 24 題，現在有 3 題');
    const four = makeCards({ ...bingoDoc(), size: 4 });
    expect(four.cards[0]).toHaveLength(16);
    expect(four.cards[0]).not.toContain(null);
    /* 剛好夠：每張題目一樣，但位置不同 */
    const tight = makeCards({ ...own, own: '1\n2\n3\n4\n5\n6\n7\n8', size: 3, count: 10 });
    expect(tight.cards).toHaveLength(10);
  });
  it('字排進格子裡，不會超出去', () => {
    for (const t of [...linesOf(POOLS.coc), '很長的題目'.repeat(8), 'Supercalifragilistic']) {
      const { size, rows } = fitText(t, 150, 150, 30);
      expect(rows.length * size * 1.3).toBeLessThanOrEqual(151);
      for (const r of rows) expect(estimateTextWidth(r, size)).toBeLessThanOrEqual(167);
      expect(rows.join('').replaceAll(' ', '')).toBe(t.replaceAll(' ', ''));
    }
    expect(
      cardPicture(bingoDoc(), makeCards(bingoDoc()).cards[0]!, 1).items.length,
    ).toBeGreaterThan(40);
  });
});

describe('紙立牌排頁', () => {
  const ratio = ratioOf({ get: () => undefined, shadow: () => undefined });
  it('不重疊、不超出紙邊、份數都在', () => {
    for (const base of ['fold', 'slot', 'tent'] as const) {
      const d = {
        ...miniDoc(),
        base,
        minis: [30, 45, 70, 100].map((height) => ({ ...newMini(), height, copies: 7 })),
      };
      const { pages, tooBig } = layoutPages(d, ratio);
      expect(tooBig).toEqual([]);
      expect(pages.flat()).toHaveLength(28);
      const paper = paperOf(d);
      for (const page of pages) {
        const boxes = page.map((p) => ({
          x: p.x,
          y: p.y,
          w: p.turned ? p.h : p.w,
          h: p.turned ? p.w : p.h,
        }));
        for (const [i, a] of boxes.entries()) {
          expect(a.x).toBeGreaterThanOrEqual(d.margin);
          expect(a.x + a.w).toBeLessThanOrEqual(paper.width - d.margin + 1e-6);
          expect(a.y + a.h).toBeLessThanOrEqual(paper.height - d.margin - FOOT + 1e-6);
          for (const b of boxes.slice(i + 1))
            expect(
              a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
            ).toBe(true);
        }
      }
    }
  });
  it('太高的轉過來放，再不行就說放不下', () => {
    const d = { ...miniDoc(), landscape: true };
    const tall = layoutPages({ ...d, minis: [{ ...newMini(), height: 100 }] }, ratio);
    expect(tall.pages[0]![0]!.turned).toBe(true);
    expect(layoutPages({ ...d, minis: [{ ...newMini(), height: 180, copies: 9 }] }, ratio)).toEqual(
      { pages: [], tooBig: [0] },
    );
  });
});

describe('招團貼', () => {
  it('Discord 與 X 的文字；空的欄位整行拿掉', () => {
    const d = recruitDoc();
    d.values.length = '';
    const t = discordText(d);
    expect(t).toContain('# 第三天的潮汐');
    expect(t).toContain('**系統**：CoC 7 版');
    expect(t).not.toContain('時數');
    expect(t).not.toMatch(/\n{3}/);
    expect(xPostLength(xText(d))).toBeLessThanOrEqual(280);
  });
  it('內容很多也不會超出畫面', () => {
    const d = recruitDoc();
    d.intro = '很長的簡介。'.repeat(33);
    d.notes = Array(8).fill('這一條注意事項寫得很長很長很長很長').join('\n');
    for (const size of ['portrait', 'square', 'wide'] as const) {
      const p = recruitPicture({ ...d, size }, new Map());
      for (const s of p.items)
        if (s.type === 'text') expect(s.y, `${size} ${s.text}`).toBeLessThan(p.height - 30);
    }
  });
});

describe('進度鐘', () => {
  it('填到滿、退到零就停', () => {
    const c = { ...newClock(0), size: 4 };
    for (let i = 0; i < 9; i++) step(c, 1);
    expect(c.value).toBe(4);
    for (let i = 0; i < 9; i++) step(c, -1);
    expect(c.value).toBe(0);
  });
  it('玩家看不到主持人專用的；格子都在畫面裡', () => {
    const d = clockDoc();
    expect(forPlayers(d).clocks.map((c) => c.name)).not.toContain('警察起疑');
    expect(JSON.stringify(boardPicture(forPlayers(d), false))).not.toContain('警察起疑');
    const p = boardPicture(d, true);
    d.clocks.forEach((_, i) => {
      const { x, y, h } = cellAt(d, i);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + 400).toBeLessThanOrEqual(p.width);
      expect(y + h).toBeLessThanOrEqual(p.height);
    });
  });
});

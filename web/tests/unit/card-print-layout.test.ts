/**
 * 卡牌與小冊子列印（card-print）的卡牌版面：每頁張數、格子位置、背面的對應（長邊翻、短邊翻、偏移）、
 * 裁切線與角落標記、圖放進卡片（轉向、填滿、出血的延伸邊緣）。
 */
import { describe, expect, it } from 'vitest';
import { apply, chain, invert, type Mat, round } from '../../src/tools/card-print/geometry';
import {
  backMatrix,
  backPageMatrix,
  cardGrid,
  cornerSegments,
  cutLineSegments,
  facePlan,
  fitCount,
  frontMatrix,
  imagePlacement,
  perPage,
  sheetPlans,
  slotRect,
  transformSegments,
  trimLines,
} from '../../src/tools/card-print/layout';
import {
  CARD_SIZES,
  type CardsSettings,
  initialCardsSettings,
  normalizeCardsSettings,
  normalizeDoc,
  paperSize,
} from '../../src/tools/card-print/model';

const settings = (patch: Partial<CardsSettings> = {}): CardsSettings => ({
  ...initialCardsSettings(),
  ...patch,
});
const A4 = { w: 210, h: 297 };
const pt = (m: Mat, x: number, y: number) => apply(m, x, y).map((v) => round(v, 6));

describe('卡片尺寸與紙張', () => {
  it('rpg-cards 的尺寸（英寸換成 mm）與本站加的兩種', () => {
    const byId = Object.fromEntries(CARD_SIZES.map((c) => [c.id, [c.w, c.h]]));
    expect(byId['poker-mm']).toEqual([63, 88]);
    expect(byId['poker-in']).toEqual([63.5, 88.9]);
    expect(byId['tarot-mm']).toEqual([70, 120]);
    expect(byId['business-mm']).toEqual([85, 55]);
    expect(byId['square-l']).toEqual([120.65, 120.65]);
    expect(byId['id-card']).toEqual([54, 86]);
    expect(CARD_SIZES).toHaveLength(27);
  });

  it('紙張的方向', () => {
    expect(paperSize({ preset: 'A4', w: 0, h: 0, orientation: 'portrait' })).toEqual(A4);
    expect(paperSize({ preset: 'A4', w: 0, h: 0, orientation: 'landscape' })).toEqual({
      w: 297,
      h: 210,
    });
    expect(paperSize({ preset: 'Letter', w: 0, h: 0, orientation: 'portrait' })).toEqual({
      w: 215.9,
      h: 279.4,
    });
    expect(paperSize({ preset: 'custom', w: 300, h: 200, orientation: 'portrait' })).toEqual({
      w: 200,
      h: 300,
    });
  });

  it('壞掉的存檔整理回範圍', () => {
    const s = normalizeCardsSettings({
      bleed: 99,
      gap: -3,
      duplex: 'x',
      sizePreset: 'tarot-mm',
      w: 1,
      cols: 0,
    });
    expect(s.bleed).toBe(10);
    expect(s.gap).toBe(0);
    expect(s.duplex).toBe('long');
    expect([s.w, s.h]).toEqual([70, 120]);
    expect(s.cols).toBe(1);
    const d = normalizeDoc({
      cards: { cards: [{ front: { id: 'a', width: 10, height: 10 } }, { front: null }] },
    });
    expect(d.cards.cards).toHaveLength(1);
    expect(d.cards.cards[0].count).toBe(1);
  });
});

describe('每頁張數', () => {
  it('放得下幾格：(可用 + 間距) ÷ (一格 + 間距)', () => {
    expect(fitCount(200, 63, 0)).toBe(3);
    expect(fitCount(200, 63, 5)).toBe(3);
    expect(fitCount(200, 63, 10)).toBe(2);
    expect(fitCount(60, 63, 0)).toBe(0);
    expect(fitCount(189, 63, 0)).toBe(3);
  });

  it('A4 直式、撲克 63 × 88、留白 5：3 × 3，置中', () => {
    const g = cardGrid(settings(), A4)!;
    expect([g.cols, g.rows, g.turned]).toEqual([3, 3, false]);
    expect(round(g.ox)).toBe(10.5);
    expect(round(g.oy)).toBe(16.5);
    expect(slotRect(g, 4)).toEqual({ x: 73.5, y: 104.5, w: 63, h: 88 });
  });

  it('自動：橫放比較多時橫放（名片 85 × 55 在 A4 橫式）', () => {
    /* 直放 85 × 55：橫式 A4 可用 287 × 200 → 3 × 3 = 9；橫放 55 × 85：5 × 2 = 10 */
    const g = cardGrid(
      settings({ w: 85, h: 55, paper: { preset: 'A4', w: 210, h: 297, orientation: 'landscape' } }),
      {
        w: 297,
        h: 210,
      },
    )!;
    expect([g.cols, g.rows, g.turned]).toEqual([5, 2, true]);
    expect([g.cellW, g.cellH]).toEqual([55, 85]);
    expect(cardGrid(settings({ w: 85, h: 55, turn: 'upright' }), { w: 297, h: 210 })!.cols).toBe(3);
  });

  it('自訂欄列不超過放得下的數量；放不下時 null', () => {
    const g = cardGrid(settings({ autoGrid: false, cols: 2, rows: 9 }), A4)!;
    expect([g.cols, g.rows]).toEqual([2, 3]);
    expect(cardGrid(settings({ w: 250, h: 300 }), A4)).toBeNull();
  });

  it('出血與間距算進格子', () => {
    const g = cardGrid(settings({ bleed: 2, gap: 4, turn: 'upright' }), A4)!;
    expect([g.cellW, g.cellH]).toEqual([67, 92]);
    /* (200 + 4) / (67 + 4) = 2.87 → 2；(287 + 4) / 96 = 3.03 → 3 */
    expect([g.cols, g.rows]).toEqual([2, 3]);
    expect(g.gw).toBe(67 * 2 + 4);
    /* 自動：橫放（92 × 67）放得下 2 × 4 = 8 張，比直放的 6 張多 */
    const auto = cardGrid(settings({ bleed: 2, gap: 4 }), A4)!;
    expect([auto.cols, auto.rows, auto.turned]).toEqual([2, 4, true]);
  });

  it('依張數展開、每頁 perPage 張，最後一頁補空格', () => {
    const plans = sheetPlans([{ count: 2 }, { count: 8 }], 9);
    expect(plans).toHaveLength(2);
    expect(plans[0].slots).toEqual([0, 0, 1, 1, 1, 1, 1, 1, 1]);
    expect(plans[1].slots).toEqual([1, null, null, null, null, null, null, null, null]);
  });
});

describe('正面與背面的位置', () => {
  const g = cardGrid(settings(), A4)!;

  it('正面：卡面 → 紙面（直放是平移）', () => {
    expect(pt(frontMatrix(g, 0, 63, 88), 0, 0)).toEqual([10.5, 16.5]);
    expect(pt(frontMatrix(g, 2, 63, 88), 63, 88)).toEqual([199.5, 104.5]);
  });

  it('橫放：卡片順時針轉 90 度，卡片的上緣在格子的右邊', () => {
    const t = cardGrid(settings({ w: 85, h: 55, turn: 'sideways', bleed: 1 }), { w: 297, h: 210 })!;
    const r = slotRect(t, 0);
    const m = frontMatrix(t, 0, 85, 55);
    /* 卡面左上 → 格子右上（扣出血） */
    expect(pt(m, 0, 0)).toEqual([round(r.x + r.w - 1, 6), round(r.y + 1, 6)]);
    /* 卡面右下 → 格子左下 */
    expect(pt(m, 85, 55)).toEqual([round(r.x + 1, 6), round(r.y + r.h - 1, 6)]);
  });

  it('長邊翻（直的紙）：左右鏡射，背面是正的', () => {
    const page = backPageMatrix(210, 297, 'long');
    const m = backMatrix(g, 0, 63, 88, page);
    /* 第 1 格（左上）的背面在右上那一格；背面的卡面左上 → 那一格的左上 */
    expect(pt(m, 0, 0)).toEqual([136.5, 16.5]);
    expect(pt(m, 63, 88)).toEqual([199.5, 104.5]);
  });

  it('短邊翻（直的紙）：上下鏡射、背面轉 180 度', () => {
    const page = backPageMatrix(210, 297, 'short');
    const m = backMatrix(g, 0, 63, 88, page);
    /* 第 1 格（左上）的背面在左下那一格；背面的卡面左上 → 那一格的右下 */
    expect(pt(m, 0, 0)).toEqual([73.5, 280.5]);
    expect(pt(m, 63, 88)).toEqual([10.5, 192.5]);
  });

  it('橫的紙：長邊翻＝上下鏡射、短邊翻＝左右鏡射', () => {
    expect(pt(backPageMatrix(297, 210, 'long'), 10, 20)).toEqual([10, 190]);
    expect(pt(backPageMatrix(297, 210, 'short'), 10, 20)).toEqual([287, 20]);
  });

  it('雙面偏移：從正面看背面往右 1.5、往下 -0.5 → 背面頁反方向補回去', () => {
    const page = backPageMatrix(210, 297, 'long', 1.5, -0.5);
    /* 從正面看的紙面 (10, 20) 印在背面頁的 (210 − 10 + 1.5, 20 + 0.5) */
    expect(pt(page, 10, 20)).toEqual([201.5, 20.5]);
    /* 印表機把背面往右 1.5、往下 −0.5（從正面看）推回去之後，剛好在正面 (10, 20) 的背後 */
    const printed = (x: number, y: number) => {
      const [px, py] = apply(invert(backPageMatrix(210, 297, 'long')), x, y);
      return [round(px + 1.5), round(py - 0.5)];
    };
    expect(printed(...(pt(page, 10, 20) as [number, number]))).toEqual([10, 20]);
  });

  it('每一格的背面都在正面的正後方（四種翻法 × 直放、橫放）', () => {
    for (const paper of [A4, { w: 297, h: 210 }]) {
      for (const duplex of ['long', 'short'] as const) {
        for (const turn of ['upright', 'sideways'] as const) {
          const s = settings({ turn, bleed: 1.5, gap: 2 });
          const gg = cardGrid(s, paper)!;
          const page = backPageMatrix(paper.w, paper.h, duplex);
          const toPhysical = invert(page);
          for (let i = 0; i < perPage(gg); i++) {
            const f = frontMatrix(gg, i, 63, 88);
            const b = chain(toPhysical, backMatrix(gg, i, 63, 88, page));
            /* 背面卡面的 (x, y) 在紙上和正面卡面的 (63 − x, y) 同一點（卡片左右翻） */
            for (const [x, y] of [
              [0, 0],
              [63, 0],
              [10, 70],
            ]) {
              expect(pt(b, x, y)).toEqual(pt(f, 63 - x, y));
            }
          }
        }
      }
    }
  });
});

describe('裁切線與標記', () => {
  it('裁切線的位置（沒有出血、間距 0 時相鄰的卡共用一條）', () => {
    const g = cardGrid(settings(), A4)!;
    const { xs, ys } = trimLines(g);
    expect(xs.map((v) => round(v))).toEqual([10.5, 73.5, 136.5, 199.5]);
    expect(ys.map((v) => round(v))).toEqual([16.5, 104.5, 192.5, 280.5]);
  });

  it('有出血時每張卡的兩條邊分開', () => {
    const g = cardGrid(settings({ bleed: 2 }), A4)!;
    expect(trimLines(g).xs).toHaveLength(4);
    /* 2 欄：(200) / 67 → 2 */
    expect(g.cols).toBe(2);
  });

  it('頁邊短線：離格子 1 mm、長 5 mm，到紙邊為止', () => {
    const g = cardGrid(settings(), A4)!;
    const segs = cutLineSegments(g, 'edge');
    /* 4 條直線 × 上下 + 4 條橫線 × 左右 */
    expect(segs).toHaveLength(16);
    expect(segs[0]).toEqual({ x1: 10.5, y1: 10.5, x2: 10.5, y2: 15.5, kind: 'mark' });
    const left = segs.find((s) => s.y1 === 16.5 && s.x2 < 20)!;
    expect(left).toEqual({ x1: 4.5, y1: 16.5, x2: 9.5, y2: 16.5, kind: 'mark' });
    /* 格子貼著紙邊時線變短 */
    const tight = cardGrid(settings({ margin: 0, w: 70, h: 99 }), A4)!;
    const top = cutLineSegments(tight, 'edge').find((s) => s.x1 === s.x2 && s.y1 === 0);
    expect(top).toBeUndefined();
  });

  it('整條裁切線穿過整張紙', () => {
    const g = cardGrid(settings(), A4)!;
    const segs = cutLineSegments(g, 'full');
    expect(segs).toHaveLength(8);
    expect(segs[0]).toMatchObject({ x1: 10.5, y1: 0, x2: 10.5, y2: 297, kind: 'line' });
  });

  it('角落標記不超出這張卡自己的範圍', () => {
    const g = cardGrid(settings({ bleed: 1, gap: 2 }), A4)!;
    const segs = cornerSegments(g, [4]);
    expect(segs).toHaveLength(8);
    /* 中間那格：往外最多 出血 1 + 間距的一半 1 = 2 mm */
    for (const s of segs) expect(round(Math.hypot(s.x2 - s.x1, s.y2 - s.y1))).toBe(2);
    /* 沒有出血也沒有間距時，裡面的角不畫，外側的角照畫 */
    const g0 = cardGrid(settings(), A4)!;
    expect(cornerSegments(g0, [4])).toHaveLength(0);
    expect(cornerSegments(g0, [0])).toHaveLength(4);
  });

  it('背面的標記照背面頁的對應移過去', () => {
    const g = cardGrid(settings(), A4)!;
    const segs = transformSegments(cutLineSegments(g, 'edge'), backPageMatrix(210, 297, 'long'));
    expect(segs[0]).toMatchObject({ x1: 199.5, x2: 199.5 });
  });
});

describe('圖放進卡片', () => {
  const o = {
    w: 63,
    h: 88,
    bleed: 0,
    fit: 'cover' as const,
    bleedFill: 'extend' as const,
    autoRotate: true,
  };

  it('直的圖填滿：等比放大、置中裁掉多的', () => {
    const p = imagePlacement(630, 1000, o);
    expect(p.rotated).toBe(false);
    expect(round(p.box.w)).toBe(63);
    expect(round(p.box.h)).toBe(100);
    expect(round(p.box.y)).toBe(-6);
  });

  it('橫的圖放進直的卡片時轉 90 度（順時針）', () => {
    const p = imagePlacement(880, 630, o);
    expect(p.rotated).toBe(true);
    /* 圖的左上角 → 卡面的右上角 */
    expect(pt(p.matrix, 0, 0)).toEqual([63, 0]);
    expect(pt(p.matrix, 880, 630)).toEqual([0, 88]);
    expect(imagePlacement(880, 630, { ...o, autoRotate: false }).rotated).toBe(false);
  });

  it('完整放進、拉伸', () => {
    const c = imagePlacement(630, 630, { ...o, fit: 'contain' });
    expect([round(c.box.x), round(c.box.y), round(c.box.w), round(c.box.h)]).toEqual([
      0, 12.5, 63, 63,
    ]);
    const s = imagePlacement(100, 100, { ...o, fit: 'stretch' });
    expect([round(s.box.w), round(s.box.h)]).toEqual([63, 88]);
  });

  it('沒有出血：一個畫法，裁在成品範圍', () => {
    const ops = facePlan(630, 880, o);
    expect(ops).toHaveLength(1);
    expect(ops[0].clip).toEqual({ x: 0, y: 0, w: 63, h: 88 });
    expect(ops[0].src).toEqual({ x: 0, y: 0, w: 630, h: 880 });
  });

  it('圖片已含出血：整張放進含出血的範圍', () => {
    const ops = facePlan(670, 920, { ...o, bleed: 2, bleedFill: 'included' });
    expect(ops).toHaveLength(1);
    expect(ops[0].clip).toEqual({ x: -2, y: -2, w: 67, h: 92 });
    expect(pt(ops[0].matrix, 0, 0)).toEqual([-2, -2]);
    expect(pt(ops[0].matrix, 1, 1)).toEqual([65, 90]);
  });

  it('延伸邊緣：四邊各拉一排像素、四角各一個像素', () => {
    const ops = facePlan(630, 880, { ...o, bleed: 2 });
    expect(ops).toHaveLength(9);
    const [main, left, right, top, bottom] = ops;
    expect(main.clip).toEqual({ x: 0, y: 0, w: 63, h: 88 });
    expect(left.src).toEqual({ x: 0, y: 0, w: 1, h: 880 });
    expect(left.clip).toEqual({ x: -2, y: 0, w: 2, h: 88 });
    /* 單位正方形的厚度方向往外 2 mm、沿邊方向蓋滿整條邊 */
    expect(pt(left.matrix, 0, 0)).toEqual([0, 0]);
    expect(pt(left.matrix, 1, 0)).toEqual([-2, 0]);
    expect(pt(left.matrix, 0, 1)).toEqual([0, 88]);
    expect(right.src).toEqual({ x: 629, y: 0, w: 1, h: 880 });
    expect(top.src).toEqual({ x: 0, y: 0, w: 630, h: 1 });
    expect(bottom.src).toEqual({ x: 0, y: 879, w: 630, h: 1 });
    expect(pt(bottom.matrix, 0, 1)).toEqual([0, 90]);
    const corners = ops.slice(5);
    expect(corners.map((c) => c.src)).toEqual([
      { x: 0, y: 0, w: 1, h: 1 },
      { x: 629, y: 0, w: 1, h: 1 },
      { x: 0, y: 879, w: 1, h: 1 },
      { x: 629, y: 879, w: 1, h: 1 },
    ]);
  });

  it('延伸邊緣：填滿裁掉的部分用看得到的那一排；轉向的圖取對的那一邊', () => {
    /* 1000 × 630 的圖轉 90 度放進 63 × 88：看得到的是圖的上下中間 */
    const ops = facePlan(1000, 630, { ...o, bleed: 1 });
    const left = ops[1];
    /* 卡面的左邊＝圖的下緣（順時針轉 90 度） */
    expect(left.src.h).toBe(1);
    expect(left.src.y).toBe(629);
    const top = ops[3];
    /* 卡面的上緣＝圖的左邊那一行，只取看得到的那一段 */
    expect(top.src.w).toBe(1);
    expect(top.src.x).toBe(Math.floor((1000 - 880 * (630 / 630)) / 2 + 1e-9));
  });

  it('完整放進：只有碰到成品邊的那兩邊延伸', () => {
    const ops = facePlan(630, 630, { ...o, bleed: 2, fit: 'contain' });
    /* 主圖＋左右兩邊，沒有角 */
    expect(ops).toHaveLength(3);
  });
});

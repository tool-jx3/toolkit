/**
 * 卡牌與小冊子列印（card-print）的小冊子拼版：頁序（騎馬釘、分台）、空白頁、和原作 imposition-imp 的對照、
 * 摺起來之後的閱讀順序（模擬把印好的紙疊起來對摺）、每頁的位置（縮放、中縫、爬移、偏移、翻頁方式）。
 */
import { describe, expect, it } from 'vitest';
import { apply, round } from '../../src/tools/card-print/geometry';
import {
  blankCount,
  type ImposePlan,
  imposeOrder,
  innerSideMatrix,
  logicalPage,
  type PageBox,
  type Sheet,
  sidePlacements,
} from '../../src/tools/card-print/impose';
import { initialBookletSettings } from '../../src/tools/card-print/model';

const saddle = { binding: 'saddle' as const, sheetsPerSection: 4, blanks: 'end' as const };
const sections = (n: number) => ({ ...saddle, binding: 'sections' as const, sheetsPerSection: n });
const sides = (p: ImposePlan) =>
  p.sheets.map((s) => [
    [s.outer.left.page, s.outer.right.page],
    [s.inner.left.page, s.inner.right.page],
  ]);

/**
 * 摺紙的模擬：每台的紙由外往內疊好、對摺（外面朝外），一台一台疊起來，照翻書的順序讀出每一頁。
 * 照「短邊翻」雙面印時，裡面的左半在外面的右半背後。
 * 一台裡由外往內：第 s 張的外面右半、裡面左半依序是前半本；到中間跨頁後，由內往外是第 s 張的裡面右半、外面左半。
 */
function readFolded(plan: ImposePlan): (number | null)[] {
  const out: (number | null)[] = [];
  const bySection = new Map<number, Sheet[]>();
  for (const s of plan.sheets) bySection.set(s.section, [...(bySection.get(s.section) ?? []), s]);
  for (const list of bySection.values()) {
    const nested = [...list].sort((a, b) => a.inSection - b.inSection);
    for (const s of nested) out.push(s.outer.right.page, s.inner.left.page);
    for (const s of [...nested].reverse()) out.push(s.inner.right.page, s.outer.left.page);
  }
  return out;
}

/** 原作 imposition-imp（`src/services/imposition/saddleStitch.ts`）的式子，只當對照用 */
function upstreamSaddle(P: number) {
  const out: number[][][] = [];
  for (let s = 0; s < P / 4; s++) {
    out.push([
      [P - 1 - s * 2, s * 2],
      [P / 2 - 1 - s * 2, P / 2 + s * 2],
    ]);
  }
  return out;
}

describe('頁序', () => {
  it('4 頁：一張紙，外面 [4, 1]、裡面 [2, 3]（和原作相同）', () => {
    const p = imposeOrder(4, saddle);
    expect(sides(p)).toEqual([
      [
        [3, 0],
        [1, 2],
      ],
    ]);
    expect(sides(p)).toEqual(upstreamSaddle(4));
  });

  it('8 頁：外面和原作相同；裡面照摺紙的順序（原作的裡面前後顛倒）', () => {
    const p = imposeOrder(8, saddle);
    expect(sides(p)).toEqual([
      [
        [7, 0],
        [1, 6],
      ],
      [
        [5, 2],
        [3, 4],
      ],
    ]);
    const up = upstreamSaddle(8);
    expect(p.sheets.map((s) => [s.outer.left.page, s.outer.right.page])).toEqual(
      up.map((x) => x[0]),
    );
    /* 原作把第 s 張的外面和第 (n − 1 − s) 張的裡面印在同一張紙上 */
    expect(up.map((x) => x[1])).toEqual([
      [3, 4],
      [1, 6],
    ]);
  });

  it('摺起來照順序讀：本站 0, 1, 2, …；原作 8 頁以上會亂掉', () => {
    for (const n of [4, 8, 12, 16, 20, 24, 32, 64]) {
      const p = imposeOrder(n, saddle);
      expect(readFolded(p)).toEqual([...Array(n).keys()]);
      const up = upstreamSaddle(n);
      const upPlan: ImposePlan = {
        ...p,
        sheets: p.sheets.map((s, i) => ({
          ...s,
          outer: { left: { page: up[i][0][0] }, right: { page: up[i][0][1] } },
          inner: { left: { page: up[i][1][0] }, right: { page: up[i][1][1] } },
        })),
      };
      if (n === 4) expect(readFolded(upPlan)).toEqual([0, 1, 2, 3]);
      else expect(readFolded(upPlan)).not.toEqual([...Array(n).keys()]);
    }
  });

  it('每一頁剛好出現一次', () => {
    for (const n of [1, 2, 3, 5, 9, 17, 50]) {
      const p = imposeOrder(n, saddle);
      const all = p.sheets.flatMap((s) => [
        s.outer.left,
        s.outer.right,
        s.inner.left,
        s.inner.right,
      ]);
      expect(all).toHaveLength(p.total);
      expect(
        all
          .map((x) => x.page)
          .filter((x) => x !== null)
          .sort((a, b) => (a as number) - (b as number)),
      ).toEqual([...Array(n).keys()]);
    }
  });

  it('分台：每台 N 張，最後一台可以少；每一台各自摺好照順序讀', () => {
    const p = imposeOrder(40, sections(4));
    expect(p.sections).toBe(3);
    expect(p.sheets.map((s) => [s.section, s.inSection, s.sectionSheets])).toEqual([
      [0, 0, 4],
      [0, 1, 4],
      [0, 2, 4],
      [0, 3, 4],
      [1, 0, 4],
      [1, 1, 4],
      [1, 2, 4],
      [1, 3, 4],
      [2, 0, 2],
      [2, 1, 2],
    ]);
    expect(readFolded(p)).toEqual([...Array(40).keys()]);
    /* 第二台的最外面那張：[31, 16] / [17, 30] */
    expect(sides(p)[4]).toEqual([
      [31, 16],
      [17, 30],
    ]);
  });

  it('分台的頁數分法和原作相同（multiSignature：每台 4N 頁，最後一台是剩下的）', () => {
    const p = imposeOrder(28, sections(3));
    expect(p.sheets.map((s) => s.sectionSheets)).toEqual([3, 3, 3, 3, 3, 3, 1]);
    /* 外面的頁和原作相同（原作：第 k 台從 12k 頁開始，每張 [起點 + P − 1 − 2s, 起點 + 2s]） */
    const starts = [0, 0, 0, 12, 12, 12, 24];
    const sizes = [12, 12, 12, 12, 12, 12, 4];
    expect(p.sheets.map((sh) => [sh.outer.left.page, sh.outer.right.page])).toEqual(
      p.sheets.map((sh, i) => [
        starts[i] + sizes[i] - 1 - 2 * sh.inSection,
        starts[i] + 2 * sh.inSection,
      ]),
    );
  });
});

describe('空白頁', () => {
  it('補成 4 的倍數', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(blankCount)).toEqual([3, 2, 1, 0, 3, 2, 1, 0]);
    const p = imposeOrder(10, saddle);
    expect([p.blanks, p.total, p.sheets.length]).toEqual([2, 12, 3]);
  });

  it('放在最後（原作的做法）或封底之前', () => {
    expect([...Array(12).keys()].map((i) => logicalPage(i, 10, 12, 'end'))).toEqual([
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      null,
      null,
    ]);
    expect([...Array(12).keys()].map((i) => logicalPage(i, 10, 12, 'before-back'))).toEqual([
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      null,
      null,
      9,
    ]);
    const p = imposeOrder(10, { ...saddle, blanks: 'before-back' });
    /* 封底（第 10 頁）在最外面那張的左半 */
    expect(p.sheets[0].outer.left.page).toBe(9);
    expect(logicalPage(3, 1, 4, 'before-back')).toBeNull();
    expect(logicalPage(0, 1, 4, 'before-back')).toBe(0);
  });
});

describe('每頁的位置', () => {
  const A5: PageBox = {
    box: { x: 0, y: 0, w: (148 * 72) / 25.4, h: (210 * 72) / 25.4 },
    rotate: 0,
  };
  const A4L = { w: 297, h: 210 };
  const s = { ...initialBookletSettings() };

  it('A5 放在 A4 橫式：不縮放、靠中縫、上下置中', () => {
    const plan = imposeOrder(4, saddle);
    const [l, r] = sidePlacements(plan.sheets[0].outer, plan.sheets[0], [A5, A5, A5, A5], A4L, s);
    expect(round(l.scale, 6)).toBe(1);
    expect(l.page).toBe(3);
    expect([round(l.rect.x), round(l.rect.y), round(l.rect.w), round(l.rect.h)]).toEqual([
      0.5, 0, 148, 210,
    ]);
    expect(round(r.rect.x)).toBe(148.5);
  });

  it('中縫留白：兩頁之間留 gutter，放不下時等比縮小', () => {
    const plan = imposeOrder(4, saddle);
    const [l, r] = sidePlacements(plan.sheets[0].outer, plan.sheets[0], [A5, A5, A5, A5], A4L, {
      ...s,
      gutter: 6,
    });
    expect(round(r.rect.x - (l.rect.x + l.rect.w))).toBe(6);
    expect(round(l.scale, 4)).toBe(round((148.5 - 3) / 148, 4));
  });

  it('實際大小：不縮放（大於半張時超出）', () => {
    const A4P: PageBox = { box: { x: 0, y: 0, w: 595.28, h: 841.89 }, rotate: 0 };
    const plan = imposeOrder(4, saddle);
    const [l] = sidePlacements(plan.sheets[0].outer, plan.sheets[0], [A4P, A4P, A4P, A4P], A4L, {
      ...s,
      scale: 'actual',
    });
    expect(l.scale).toBe(1);
    expect(round(l.rect.w, 1)).toBe(210);
  });

  it('爬移：最外面不移、最內側移 creep，中間照比例；左頁往右、右頁往左', () => {
    const plan = imposeOrder(16, saddle);
    const boxes = Array(16).fill(A5);
    const xs = plan.sheets.map((sh) =>
      sidePlacements(sh.outer, sh, boxes, A4L, { ...s, creep: 1.5 }),
    );
    expect(xs.map(([l]) => round(l.rect.x))).toEqual([0.5, 1, 1.5, 2]);
    expect(xs.map(([, r]) => round(r.rect.x))).toEqual([148.5, 148, 147.5, 147]);
  });

  it('裡面：短邊翻照原樣、長邊翻轉 180 度；偏移反方向補', () => {
    expect(apply(innerSideMatrix(A4L, { flip: 'short', offsetX: 0, offsetY: 0 }), 10, 20)).toEqual([
      10, 20,
    ]);
    expect(apply(innerSideMatrix(A4L, { flip: 'long', offsetX: 0, offsetY: 0 }), 10, 20)).toEqual([
      287, 190,
    ]);
    /* 短邊翻＝左右鏡射：從正面看裡面往右 1 → 裡面這一頁往右 1；往下 2 → 往上 2 */
    expect(apply(innerSideMatrix(A4L, { flip: 'short', offsetX: 1, offsetY: 2 }), 10, 20)).toEqual([
      11, 18,
    ]);
    expect(apply(innerSideMatrix(A4L, { flip: 'long', offsetX: 1, offsetY: 2 }), 10, 20)).toEqual([
      286, 192,
    ]);
  });
});

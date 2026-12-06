/**
 * 小冊子的拼版（規格 3.5～3.7）：頁序（騎馬釘、分台）、空白頁、每一頁在紙上的位置（縮放、中縫、爬移、雙面偏移）。
 * 純計算，預覽與 PDF 共用。
 *
 * 一張紙對摺成 4 頁：先印的那一面是「外面」（左＝後面那一頁、右＝前面那一頁），另一面是「裡面」。
 * 照「短邊翻」印：把紙沿直的中線左右翻過來，裡面的左半邊在外面的右半邊背後。
 * 第 s 張（從最外面數，0 起算）、這一台共 P 頁（P＝4 × 張數）：
 *   外面 ＝ [P − 1 − 2s, 2s]、裡面 ＝ [2s + 1, P − 2 − 2s]（左、右；這一台的第幾頁，0 起算）。
 */
import { chain, type Mat, type Rect, translate } from './geometry';
import type { BlankPlace, BookletSettings } from './model';

/** 一頁在紙上的一個位置：原稿的第幾頁（0 起算；空白頁 null） */
export interface Slot {
  page: number | null;
}

export interface SheetSide {
  left: Slot;
  right: Slot;
}

export interface Sheet {
  /** 全部的第幾張（0 起算） */
  index: number;
  /** 第幾台（0 起算；騎馬釘只有一台） */
  section: number;
  /** 這一台的第幾張（0＝最外面） */
  inSection: number;
  /** 這一台共幾張 */
  sectionSheets: number;
  outer: SheetSide;
  inner: SheetSide;
}

export interface ImposePlan {
  /** 原稿的頁數 */
  pages: number;
  /** 補了幾頁空白 */
  blanks: number;
  /** 補到 4 的倍數之後的頁數 */
  total: number;
  sections: number;
  sheets: Sheet[];
}

/** 補成 4 的倍數要幾頁空白 */
export const blankCount = (pages: number): number => (4 - (pages % 4)) % 4;

/**
 * 補了空白頁之後，第 i 頁（0 起算）是原稿的第幾頁：空白頁放在最後，或放在封底（最後一頁）之前。
 * 只有 1 頁時一律放在最後。
 */
export function logicalPage(
  i: number,
  pages: number,
  total: number,
  place: BlankPlace,
): number | null {
  if (place === 'before-back' && pages >= 2 && total > pages) {
    if (i < pages - 1) return i;
    if (i === total - 1) return pages - 1;
    return null;
  }
  return i < pages ? i : null;
}

/** 頁序：騎馬釘是一整台；分台是每台 sheetsPerSection 張，最後一台可以少一點 */
export function imposeOrder(
  pages: number,
  s: Pick<BookletSettings, 'binding' | 'sheetsPerSection' | 'blanks'>,
): ImposePlan {
  const n = Math.max(0, Math.floor(pages));
  const blanks = n > 0 ? blankCount(n) : 0;
  const total = n + blanks;
  /* 一台幾頁：騎馬釘是全部；分台是每台張數 × 4 */
  const perSection =
    s.binding === 'saddle' ? Math.max(4, total) : Math.max(1, s.sheetsPerSection) * 4;
  const sheets: Sheet[] = [];
  let section = 0;
  for (let start = 0; start < total; start += perSection, section++) {
    const P = Math.min(perSection, total - start);
    const count = P / 4;
    for (let k = 0; k < count; k++) {
      const at = (i: number): Slot => ({ page: logicalPage(start + i, n, total, s.blanks) });
      sheets.push({
        index: sheets.length,
        section,
        inSection: k,
        sectionSheets: count,
        outer: { left: at(P - 1 - 2 * k), right: at(2 * k) },
        inner: { left: at(2 * k + 1), right: at(P - 2 - 2 * k) },
      });
    }
  }
  return { pages: n, blanks, total, sections: section, sheets };
}

/* ---------- 每一頁在紙上的位置 ---------- */

/** 原稿一頁看得到的大小（pt；已套用 /Rotate）與旋轉 */
export interface PageBox {
  /** 裁切框（CropBox）在原稿座標裡的範圍（pt） */
  box: { x: number; y: number; w: number; h: number };
  /** /Rotate（0、90、180、270；順時針） */
  rotate: number;
}

/** 看得到的寬高（pt） */
export function visibleSize(p: PageBox): { w: number; h: number } {
  const turned = p.rotate % 180 !== 0;
  return turned ? { w: p.box.h, h: p.box.w } : { w: p.box.w, h: p.box.h };
}

export interface Placement {
  /** 原稿的第幾頁 */
  page: number;
  /** 原稿這一頁看得到的範圍 → 紙面（mm，左上原點、y 向下）：單位正方形 (0～1，左上原點) 的變換 */
  matrix: Mat;
  /** 在紙面上的範圍（mm） */
  rect: Rect;
  /** 縮放比例 */
  scale: number;
}

export const PT_MM = 25.4 / 72;

/**
 * 一面（外面或裡面）上兩頁的位置。紙是橫的：寬 W、高 H（mm）。
 * - 放進半張：每頁等比縮放到「半張寬 − 中縫的一半」× 紙高放得下；實際大小：不縮放。
 * - 左右靠中縫（兩頁之間留中縫的寬度）、上下置中。
 * - 爬移：這一台第 k 張（0＝最外面）往中縫移 creep × k ÷ (張數 − 1)。
 */
export function sidePlacements(
  side: SheetSide,
  sheet: Sheet,
  boxes: readonly PageBox[],
  paper: { w: number; h: number },
  s: Pick<BookletSettings, 'gutter' | 'creep' | 'scale'>,
): Placement[] {
  const half = paper.w / 2;
  const creep =
    sheet.sectionSheets > 1 ? (s.creep * sheet.inSection) / (sheet.sectionSheets - 1) : 0;
  const out: Placement[] = [];
  for (const pos of ['left', 'right'] as const) {
    const n = side[pos].page;
    if (n === null || !boxes[n]) continue;
    const vis = visibleSize(boxes[n]);
    const wmm = vis.w * PT_MM;
    const hmm = vis.h * PT_MM;
    const k = s.scale === 'fit' ? Math.min((half - s.gutter / 2) / wmm, paper.h / hmm) : 1;
    const w = wmm * k;
    const h = hmm * k;
    const x = pos === 'left' ? half - s.gutter / 2 - w + creep : half + s.gutter / 2 - creep;
    const y = (paper.h - h) / 2;
    out.push({ page: n, matrix: [w, 0, 0, h, x, y], rect: { x, y, w, h }, scale: k });
  }
  return out;
}

/**
 * 裡面那一頁的對應（mm）：短邊翻時照原樣；長邊翻時整面轉 180 度。
 * 偏移校正：從正面（外面）對著光看，裡面往右 dx、往下 dy → 反方向移回去（短邊翻＝左右鏡射，所以 x 反號）。
 */
export function innerSideMatrix(
  paper: { w: number; h: number },
  s: Pick<BookletSettings, 'flip' | 'offsetX' | 'offsetY'>,
): Mat {
  /* 從外面看的紙面 → 裡面這一頁：短邊翻＝左右鏡射；長邊翻＝上下鏡射 */
  const shift =
    s.flip === 'short' ? translate(s.offsetX, -s.offsetY) : translate(-s.offsetX, s.offsetY);
  const turn: Mat = s.flip === 'long' ? [-1, 0, 0, -1, paper.w, paper.h] : [1, 0, 0, 1, 0, 0];
  return chain(shift, turn);
}

/** 頁碼（1 起算）；空白頁是 null */
export const pageLabel = (slot: Slot): number | null => (slot.page === null ? null : slot.page + 1);

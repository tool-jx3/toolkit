/** 紙棋子的尺寸與排頁（全部用公釐） */
import { type Mini, type MiniDoc, paperOf } from './model';

export interface Piece {
  mini: Mini;
  index: number;
  /** 第幾份（1 起） */
  copy: number;
  /** 攤平的寬高 */
  w: number;
  h: number;
  /** 立繪那一面的寬高 */
  face: { w: number; h: number };
}
export interface Placed extends Piece {
  x: number;
  y: number;
  /** 轉 90 度放（太高放不下時） */
  turned: boolean;
}
export const GAP = 4;
/** 頁尾放尺與說明的高度 */
export const FOOT = 14;
/** 圖和邊的距離、頭頂上面的空間 */
export const PAD = 2;
/** 名字那一條的高度 */
export const NAME = 5;
export const MIN_W = 15;

export function pieceOf(d: MiniDoc, mini: Mini, index: number, copy: number, ratio: number): Piece {
  const face = {
    w: Math.max(MIN_W, mini.height * ratio + PAD * 2),
    h: mini.height + PAD * 2 + (d.names || d.numbers ? NAME : 0),
  };
  /* 正面、背面，加上兩邊的腳；帳篷的一邊是整個底、另一邊是黏貼處 */
  const feet = d.base === 'tent' ? baseDepth(d) + 6 : d.baseSize * 2;
  return { mini, index, copy, face, w: face.w, h: face.h * 2 + feet };
}
/** 帳篷的底要夠寬才站得住 */
export const baseDepth = (d: MiniDoc): number => Math.max(12, d.baseSize * 1.6);

export interface Layout {
  pages: Placed[][];
  /** 這張紙放不下的（名稱或第幾個） */
  tooBig: number[];
}
/** 由高到矮一排一排放 */
export function layoutPages(d: MiniDoc, ratioOf: (m: Mini) => number): Layout {
  const paper = paperOf(d);
  const W = paper.width - d.margin * 2;
  const H = paper.height - d.margin * 2 - FOOT;
  const tooBig = new Set<number>();
  const todo: (Piece & { turned: boolean; bw: number; bh: number })[] = [];
  d.minis.forEach((m, i) => {
    for (let c = 1; c <= m.copies; c++) {
      const p = pieceOf(d, m, i, c, ratioOf(m));
      const up = p.w <= W && p.h <= H;
      const turned = !up && p.h <= W && p.w <= H;
      if (!up && !turned) {
        tooBig.add(i);
        break;
      }
      todo.push({ ...p, turned, bw: turned ? p.h : p.w, bh: turned ? p.w : p.h });
    }
  });
  todo.sort((a, b) => b.bh - a.bh || a.index - b.index || a.copy - b.copy);
  /** 每一排：在哪一頁、多高、用到哪裡 */
  const shelves: { page: number; y: number; h: number; x: number }[] = [];
  const used: number[] = [];
  const pages: Placed[][] = [];
  for (const p of todo) {
    let s = shelves.find((v) => v.h >= p.bh && v.x + p.bw <= W + 1e-6);
    if (!s) {
      let page = used.findIndex((y) => y + p.bh <= H + 1e-6);
      if (page < 0) {
        page = used.length;
        used.push(0);
        pages.push([]);
      }
      s = { page, y: used[page]!, h: p.bh, x: 0 };
      used[page]! += p.bh + GAP;
      shelves.push(s);
    }
    const { bw, bh: _, ...rest } = p;
    pages[s.page]!.push({ ...rest, x: d.margin + s.x, y: d.margin + s.y });
    s.x += bw + GAP;
  }
  return { pages, tooBig: [...tooBig] };
}

/**
 * 暗房：一個 WebGL 攝影棚給全部的畫面共用。
 * 每一格拍好之後留著，設定沒變就不用重拍；相紙、預覽、匯出都從這裡拿圖。
 */
import type { Picture } from './backdrop';
import { PartStore } from './client';
import { keysOf } from './figure';
import { drawMarks } from './marks';
import type { BoothDoc } from './model';
import { cellsOf, develop, drawSheet, type FilterId, layoutOf } from './sheet';
import { Studio } from './stage';
import type { CutDoc, DollDoc } from './types';

export interface Extras {
  /** 自己的圖 */
  image: (id: string) => Picture | null;
  /** 相紙、貼紙的字 */
  font: (px: number) => string;
  /** 字型載好、換了會變的字串 */
  sign: string;
}
interface Print {
  key: string;
  canvas: HTMLCanvasElement;
}
export class Darkroom {
  readonly parts = new PartStore();
  readonly studio: Studio;
  private prints = new Map<string, Print>();

  constructor() {
    this.studio = new Studio(document.createElement('canvas'), this.parts.get);
  }
  /** 這幾格要用到的零件 */
  static needs(dolls: readonly DollDoc[], cuts: readonly CutDoc[]): Set<string> {
    const out = new Set<string>();
    for (const c of cuts)
      for (const [i, d] of dolls.entries()) {
        const a = c.acts[i];
        if (a) for (const k of keysOf(d, a).values()) out.add(k);
      }
    return out;
  }
  /** 拍一格到 ctx 的左上角 */
  shoot(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    w: number,
    h: number,
    cut: CutDoc,
    dolls: readonly DollDoc[],
    x: Extras,
    o: { t?: number; loop?: number; bare?: boolean; sharp?: number } = {},
  ): boolean {
    this.studio.signFont = x.font;
    const image = cut.back.id === 'image' && cut.back.image ? x.image(cut.back.image) : null;
    return this.studio.shoot(ctx, w, h, cut, dolls, { ...o, image }).ready;
  }
  /** 沖一格：拍好、加濾鏡。一樣的設定直接給上次的；slot 是放哪一格的 */
  print(
    slot: string,
    w: number,
    h: number,
    cut: CutDoc,
    dolls: readonly DollDoc[],
    filter: FilterId,
    x: Extras,
    more = '',
    t?: number,
    loop?: number,
  ): { canvas: HTMLCanvasElement; ready: boolean } {
    const key = JSON.stringify([
      w,
      h,
      { ...cut, acts: cut.acts.slice(0, dolls.length) },
      dolls.map((d) => ({ ...d, name: '' })),
      filter,
      x.sign,
      more,
      t,
    ]);
    const old = this.prints.get(slot);
    if (old?.key === key) return { canvas: old.canvas, ready: true };
    const canvas = old?.canvas ?? document.createElement('canvas');
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d', { willReadFrequently: filter !== 'none' });
    if (!ctx) return { canvas, ready: true };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const ready = this.shoot(ctx, w, h, cut, dolls, x, { t, loop });
    develop(ctx, w, h, filter);
    this.prints.set(slot, { key: ready ? key : '', canvas });
    return { canvas, ready };
  }
  /** 整張相紙。k＝一個單位幾個像素 */
  sheet(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    d: BoothDoc,
    k: number,
    x: Extras,
    o: {
      t?: number;
      loop?: number;
      slot?: string;
      more?: string;
      /** 不畫貼紙與塗鴉 */
      plain?: boolean;
      /** 每一格要不要顯示；開拍時還沒拍到的是空的 */
      shown?: (i: number) => boolean;
    } = {},
  ): boolean {
    let ready = true;
    const cells = cellsOf(d.paper);
    ctx.save();
    ctx.scale(k, k);
    drawSheet(ctx, d.paper, {
      font: x.font,
      image: d.paper.back.image ? x.image(d.paper.back.image) : null,
      cut: (i) => {
        const cut = d.cuts[i];
        const box = cells[i];
        if (!cut || !box || (o.shown && !o.shown(i))) return null;
        const r = this.print(
          `${o.slot ?? 'page'}-${i}`,
          Math.max(2, Math.round(box[2] * k)),
          Math.max(2, Math.round(box[3] * k)),
          cut,
          d.dolls,
          d.paper.filter,
          x,
          o.more,
          o.t,
          o.loop,
        );
        if (!r.ready) ready = false;
        return r.canvas;
      },
      over: o.plain
        ? undefined
        : () =>
            drawMarks(
              ctx,
              d.paper,
              o.shown ? d.marks.filter((m) => m.on < 0 || o.shown?.(m.on)) : d.marks,
              x,
              k,
            ),
    });
    ctx.restore();
    return ready;
  }
  /** 匯出用過的大圖不要留著 */
  forget(slot: string): void {
    for (const k of [...this.prints.keys()]) if (k.startsWith(`${slot}-`)) this.prints.delete(k);
  }
  dispose(): void {
    this.studio.dispose();
    this.parts.dispose();
    this.prints.clear();
  }
}
export const sheetSize = (d: Pick<BoothDoc, 'paper'>): { width: number; height: number } => {
  const l = layoutOf(d.paper.layout);
  return { width: l.w, height: l.h };
};
/** 這個版面用到的格子 */
export const usedCuts = (d: Pick<BoothDoc, 'paper' | 'cuts'>): CutDoc[] =>
  d.cuts.slice(0, layoutOf(d.paper.layout).cells.length);

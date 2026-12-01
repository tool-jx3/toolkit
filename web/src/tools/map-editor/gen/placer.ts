/**
 * 戶外擺設的佔用格：放一個擺設前檢查它蓋到的格子是不是空的（或強制放），放了就標成佔用。
 * 參考 eugea-map-maker 的 generators/outdoor.ts 的 Placer（MIT）。
 */
import { PROP_DEFS } from './props';
import type { PlanProp, PropKind } from './types';

export interface PutOptions {
  w?: number;
  h?: number;
  /** 不檢查佔用 */
  force?: boolean;
  /** 標成佔用（預設 true） */
  mark?: boolean;
}

/** 擺設旋轉後的外接框 */
export function propBounds(p: PlanProp): { x0: number; y0: number; x1: number; y1: number } {
  const a = (p.rot * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const ex = (p.w / 2) * c + (p.h / 2) * s;
  const ey = (p.w / 2) * s + (p.h / 2) * c;
  return { x0: p.x - ex, y0: p.y - ey, x1: p.x + ex, y1: p.y + ey };
}

export class Placer {
  readonly occ: Uint8Array;
  constructor(
    readonly cols: number,
    readonly rows: number,
  ) {
    this.occ = new Uint8Array(cols * rows);
  }
  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
  }
  block(x: number, y: number): void {
    if (this.inBounds(x, y)) this.occ[y * this.cols + x] = 1;
  }
  isFree(x: number, y: number): boolean {
    return this.inBounds(x, y) && !this.occ[y * this.cols + x];
  }
  /** 放進 out；蓋到的格子有佔用（而且不是強制）時不放、回傳 null */
  put(
    out: PlanProp[],
    kind: PropKind,
    x: number,
    y: number,
    rot = 0,
    opt: PutOptions = {},
  ): PlanProp | null {
    const def = PROP_DEFS[kind];
    const p: PlanProp = { kind, x, y, w: opt.w ?? def.w, h: opt.h ?? def.h, rot };
    const b = propBounds(p);
    const x0 = Math.floor(b.x0 + 0.05);
    const y0 = Math.floor(b.y0 + 0.05);
    const x1 = Math.ceil(b.x1 - 0.05);
    const y1 = Math.ceil(b.y1 - 0.05);
    if (!opt.force)
      for (let yy = y0; yy < y1; yy++)
        for (let xx = x0; xx < x1; xx++) if (!this.isFree(xx, yy)) return null;
    if (opt.mark !== false)
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) this.block(xx, yy);
    out.push(p);
    return p;
  }
}

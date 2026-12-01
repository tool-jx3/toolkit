/**
 * 戶外擺設的佔用：放一個擺設之前看它蓋到的格子空不空（強制的不看），放了以後把那些格子標成佔用。
 */
import { Mask } from './field';
import { STAMPS } from './props';
import type { Pt } from './shapes';
import type { PlanProp, PropKind } from './types';

export interface DropOptions {
  /** 寬、深（格；不給時用圖章的預設大小） */
  size?: readonly [number, number];
  /** 不看佔用，照放 */
  force?: boolean;
  /** 放了以後不標佔用 */
  keepFree?: boolean;
}

/** 旋轉後四個角的外接範圍 */
export function footprint(p: PlanProp): { minX: number; minY: number; maxX: number; maxY: number } {
  const rad = (p.rot * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sy]) => {
    const lx = ((sx as number) * p.w) / 2;
    const ly = ((sy as number) * p.h) / 2;
    return { x: p.x + lx * ux - ly * uy, y: p.y + lx * uy + ly * ux };
  });
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

export class Occupancy {
  readonly taken: Mask;

  constructor(width: number, height: number) {
    this.taken = new Mask(width, height);
  }

  /** 擺設蓋到的格子（邊緣留 0.05 格的寬容） */
  private coveredCells(p: PlanProp): Pt[] {
    const box = footprint(p);
    const out: Pt[] = [];
    for (let gy = Math.floor(box.minY + 0.05); gy < Math.ceil(box.maxY - 0.05); gy++)
      for (let gx = Math.floor(box.minX + 0.05); gx < Math.ceil(box.maxX - 0.05); gx++)
        out.push({ x: gx, y: gy });
    return out;
  }

  /** 放進 into；蓋到佔用的格子（不是強制）時不放、回傳 null */
  drop(into: PlanProp[], kind: PropKind, at: Pt, rot = 0, opt: DropOptions = {}): PlanProp | null {
    const spec = STAMPS[kind];
    const [w, h] = opt.size ?? [spec.w, spec.h];
    const item: PlanProp = { kind, x: at.x, y: at.y, w, h, rot };
    const cells = this.coveredCells(item);
    if (!opt.force && cells.some((c) => this.taken.test(c.x, c.y))) return null;
    if (!opt.keepFree) for (const c of cells) this.taken.flag(c.x, c.y);
    into.push(item);
    return item;
  }
}

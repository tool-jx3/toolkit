/**
 * 產生器的幾何（單位：格）：點與折線、平滑、蜿蜒的線（道路、河）、到折線的距離、多邊形、線段交點。
 * 演算法參考 eugea-map-maker（MIT）的做法：平滑用 Chaikin 切角、蜿蜒用雜訊沿法線偏移、距離取每格中心。
 */
import { fbm2 } from '@/core/timeline/noise';
import type { Dice } from './dice';
import { eachCell, type Layer, withinGrid } from './field';

export interface Pt {
  x: number;
  y: number;
}

export const xy = (x: number, y: number): Pt => ({ x, y });

const lerpPt = (a: Pt, b: Pt, k: number): Pt => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
});

/** Chaikin 切角：每一段換成 1/4、3/4 兩點；第一點與最後一點不動 */
export function cornerCut(line: readonly Pt[], passes = 2): Pt[] {
  let cur = [...line];
  for (let round = 0; round < passes && cur.length >= 3; round++) {
    const next: Pt[] = [cur[0] as Pt];
    cur.forEach((a, k) => {
      const b = cur[k + 1];
      if (!b) return;
      if (k > 0) next.push(lerpPt(a, b, 0.25));
      if (k < cur.length - 2) next.push(lerpPt(a, b, 0.75));
    });
    next.push(cur[cur.length - 1] as Pt);
    cur = next;
  }
  return cur;
}

/**
 * 從 from 到 to 的蜿蜒線：每 spacing 格一點，沿法線以雜訊偏移（兩端只偏 35%、中間全部），最後切角兩次。
 */
export function meander(dice: Dice, from: Pt, to: Pt, amplitude: number, spacing = 2.5): Pt[] {
  const len = Math.max(1e-9, Math.hypot(to.x - from.x, to.y - from.y));
  const normal = xy(-(to.y - from.y) / len, (to.x - from.x) / len);
  const steps = Math.max(2, Math.round(len / spacing));
  const key = dice.roll(0, 9999);
  const line: Pt[] = [];
  for (let s = 0; s <= steps; s++) {
    const f = s / steps;
    const taper = 0.35 + 0.65 * Math.sin(Math.PI * f);
    const sway =
      (fbm2(key, f * len * 0.06, key * 0.13, { octaves: 3 }) * 2 - 1) * amplitude * taper;
    const base = lerpPt(from, to, f);
    line.push(xy(base.x + normal.x * sway, base.y + normal.y * sway));
  }
  return cornerCut(line, 2);
}

/** 點到線段的距離 */
export function gapToSegment(p: Pt, a: Pt, b: Pt): number {
  const ab = xy(b.x - a.x, b.y - a.y);
  const lenSq = ab.x * ab.x + ab.y * ab.y;
  const along = lenSq > 0 ? ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / lenSq : 0;
  const k = Math.min(1, Math.max(0, along));
  return Math.hypot(p.x - (a.x + ab.x * k), p.y - (a.y + ab.y * k));
}

/**
 * 每一格的中心到折線的距離寫進 layer（取較小值）；只算折線 reach 格以內的格子。
 */
export function stampDistance(layer: Layer, line: readonly Pt[], reach: number): void {
  for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k] as Pt;
    const b = line[k + 1] as Pt;
    const left = Math.floor(Math.min(a.x, b.x) - reach);
    const right = Math.ceil(Math.max(a.x, b.x) + reach);
    const top = Math.floor(Math.min(a.y, b.y) - reach);
    const bottom = Math.ceil(Math.max(a.y, b.y) + reach);
    for (let gy = Math.max(0, top); gy <= Math.min(layer.height - 1, bottom); gy++)
      for (let gx = Math.max(0, left); gx <= Math.min(layer.width - 1, right); gx++)
        layer.lower(gx, gy, gapToSegment(xy(gx + 0.5, gy + 0.5), a, b));
  }
}

/** 點在封閉的多邊形裡（射線法） */
export function pointInRing(ring: readonly Pt[], p: Pt): boolean {
  let inside = false;
  ring.forEach((a, k) => {
    const b = ring[(k + ring.length - 1) % ring.length] as Pt;
    const crosses = a.y > p.y !== b.y > p.y;
    if (crosses && p.x < a.x + ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y)) inside = !inside;
  });
  return inside;
}

/** 兩條線段 ab、cd 的交點；不相交時 null */
export function segmentCross(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const r = xy(b.x - a.x, b.y - a.y);
  const s = xy(d.x - c.x, d.y - c.y);
  const denom = r.x * s.y - r.y * s.x;
  if (Math.abs(denom) < 1e-9) return null;
  const ac = xy(c.x - a.x, c.y - a.y);
  const t = (ac.x * s.y - ac.y * s.x) / denom;
  const u = (ac.x * r.y - ac.y * r.x) / denom;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? lerpPt(a, b, t) : null;
}

/** 折線的每一段（loop 時加上回到起點的那一段） */
export function ringSegments(line: readonly Pt[], loop: boolean): [Pt, Pt][] {
  const out: [Pt, Pt][] = [];
  line.forEach((a, k) => {
    const b = line[k + 1] ?? (loop && line.length > 2 ? line[0] : undefined);
    if (b) out.push([a, b]);
  });
  return out;
}

/** 一層裡數值 ≤ limit 的格子 */
export function cellsWithin(layer: Layer, limit: number): Pt[] {
  const out: Pt[] = [];
  eachCell(layer, (x, y) => {
    if (layer.read(x, y) <= limit) out.push(xy(x, y));
  });
  return out;
}

export { withinGrid };

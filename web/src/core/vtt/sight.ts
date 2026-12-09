/**
 * 視線：從一點（光源）看出去，被牆擋住之前看得到的範圍（多邊形）。
 *
 * 做法：半徑內每一段擋視線的線，往它的兩個端點（各偏一點點角度）射一條線，另外每隔 360° ÷ ring 射一條
 * （圓形的邊緣）；每條射線取最近的交點（最遠到半徑），依角度排好就是看得到的範圍。
 * 牆與關著的門擋視線；窗與開著的門不擋。
 */
import type { Barrier, Box, Vec } from './types';

export function blocksSight(b: Barrier): boolean {
  if (b.kind === 'window') return false;
  if (b.kind === 'door') return !b.open;
  return true;
}

export interface SightOptions {
  /** 最遠看到多遠（與座標同單位） */
  range: number;
  /** 圓周上每隔幾度射一條（360 ÷ ring；預設 72） */
  ring?: number;
  /** 地圖的範圍（範圍外看不到） */
  bounds?: Box | null;
}

const NUDGE = 1e-4;

export function sightPolygon(origin: Vec, list: readonly Barrier[], opts: SightOptions): Vec[] {
  const R = Math.max(1, opts.range);
  const ox = origin.x;
  const oy = origin.y;
  /* 半徑內會擋視線的線（x1, y1, x2, y2 連續存放） */
  const segs: number[] = [];
  for (const b of list) {
    if (!blocksSight(b)) continue;
    if (
      Math.max(b.x1, b.x2) < ox - R ||
      Math.min(b.x1, b.x2) > ox + R ||
      Math.max(b.y1, b.y2) < oy - R ||
      Math.min(b.y1, b.y2) > oy + R
    )
      continue;
    segs.push(b.x1, b.y1, b.x2, b.y2);
  }
  const bx = opts.bounds;
  if (bx && bx.w > 0 && bx.h > 0) {
    const x0 = bx.x;
    const y0 = bx.y;
    const x1 = bx.x + bx.w;
    const y1 = bx.y + bx.h;
    segs.push(x0, y0, x1, y0, x1, y0, x1, y1, x1, y1, x0, y1, x0, y1, x0, y0);
  }
  const angles: number[] = [];
  const ring = Math.max(8, Math.round(opts.ring ?? 72));
  for (let k = 0; k < ring; k++) angles.push((k / ring) * Math.PI * 2 - Math.PI);
  for (let i = 0; i < segs.length; i += 2) {
    const dx = segs[i] - ox;
    const dy = segs[i + 1] - oy;
    if (dx * dx + dy * dy > R * R * 1.0001) continue;
    const a = Math.atan2(dy, dx);
    angles.push(a - NUDGE, a, a + NUDGE);
  }
  angles.sort((p, q) => p - q);
  const out: Vec[] = [];
  let lastA = Number.NaN;
  for (const a of angles) {
    if (a === lastA) continue;
    lastA = a;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let t = R;
    for (let i = 0; i < segs.length; i += 4) {
      const ax = segs[i];
      const ay = segs[i + 1];
      const ex = segs[i + 2] - ax;
      const ey = segs[i + 3] - ay;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) continue;
      const qx = ax - ox;
      const qy = ay - oy;
      const tt = (qx * ey - qy * ex) / den;
      if (tt < 0 || tt >= t) continue;
      const u = (qx * dy - qy * dx) / den;
      if (u < -1e-9 || u > 1 + 1e-9) continue;
      t = tt;
    }
    out.push({ x: ox + dx * t, y: oy + dy * t });
  }
  return out;
}

/** 從 a 到 b 的直線有沒有被擋住（端點上的牆不算） */
export function lineOfSight(a: Vec, b: Vec, list: readonly Barrier[]): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  for (const s of list) {
    if (!blocksSight(s)) continue;
    const ex = s.x2 - s.x1;
    const ey = s.y2 - s.y1;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const qx = s.x1 - a.x;
    const qy = s.y1 - a.y;
    const t = (qx * ey - qy * ex) / den;
    const u = (qx * dy - qy * dx) / den;
    if (t > 1e-6 && t < 1 - 1e-6 && u >= 0 && u <= 1) return false;
  }
  return true;
}

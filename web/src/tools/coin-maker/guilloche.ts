/**
 * 防偽花紋（扭索紋）：內旋輪線（小圓在大圓裡滾，筆尖離小圓心一段距離）畫出來的團花，和上下兩條波之間的線帶。
 */
import { num } from '@/core/vector';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** 內旋輪線：R、r 是整數，畫到接起來為止；縮放到半徑 size */
export function rosette(
  cx: number,
  cy: number,
  size: number,
  R: number,
  r: number,
  d: number,
  turn = 0,
): string {
  const laps = r / gcd(R, r);
  const k = size / (R - r + d);
  const n = Math.min(2600, Math.max(240, laps * 160));
  let out = '';
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * laps * Math.PI * 2 + turn;
    const u = ((R - r) / r) * t;
    out += `${i ? 'L' : 'M'}${num(cx + k * ((R - r) * Math.cos(t) + d * Math.cos(u)))} ${num(
      cy + k * ((R - r) * Math.sin(t) - d * Math.sin(u)),
    )}`;
  }
  return `${out}Z`;
}

/** 一圈一圈起伏的環：每條線的相位差一點，疊出網狀 */
export function ringNet(
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  petals: number,
  lines: number,
): string {
  let out = '';
  for (let k = 0; k < lines; k++) {
    const shift = (k / lines) * Math.PI * 2;
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * Math.PI * 2;
      const r = r0 + (r1 - r0) * (0.5 + 0.5 * Math.sin(petals * a + shift));
      out += `${i ? 'L' : 'M'}${num(cx + Math.cos(a) * r)} ${num(cy + Math.sin(a) * r)}`;
    }
  }
  return out;
}

/** 橫的線帶：在上下兩條波之間來回 */
export function band(
  x: number,
  y: number,
  w: number,
  h: number,
  waves: number,
  lines: number,
  turn = 0,
): string {
  let out = '';
  const n = Math.max(60, Math.round(waves * 28));
  for (let k = 0; k < lines; k++) {
    const p = (k / lines) * Math.PI * 2;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const a = u * waves * Math.PI * 2;
      const env = 0.62 + 0.38 * Math.sin(a * 0.25 + turn);
      const v = Math.sin(a + p) * env;
      out += `${i ? 'L' : 'M'}${num(x + u * w)} ${num(y + h / 2 + (v * h) / 2)}`;
    }
  }
  return out;
}

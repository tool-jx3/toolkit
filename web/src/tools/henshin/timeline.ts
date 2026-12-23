/** 變身的流程（純計算）：每一段從整段的幾分之幾開始、現在走到哪裡 */
import type { Pt } from '@/core/vector/kit';

export const PHASE = { gather: 0, spin: 0.14, reveal: 0.48, pose: 0.76, end: 1 } as const;
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** u 在 a～b 之間走了多少（0～1） */
export const span = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
export const easeOut = (v: number): number => 1 - (1 - clamp01(v)) ** 3;
export const easeInOut = (v: number): number => {
  const x = clamp01(v);
  return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
};
/** 由下往上現身：分三次，每次停一下。回傳已經現身的比例（0 腳底～1 頭頂） */
export const STEPS = [0, 0.4, 0.72, 1.02] as const;
export function revealed(u: number): number {
  const p = span(u, PHASE.reveal, PHASE.pose) * 3;
  if (p >= 3) return STEPS[3];
  const i = Math.floor(p);
  return STEPS[i]! + (STEPS[i + 1]! - STEPS[i]!) * easeOut((p - i) * 1.9);
}
/** 每次現身的光圈：第幾次、走到哪裡（沒有就是 null） */
export function burst(u: number): { step: number; at: number } | null {
  const p = span(u, PHASE.reveal, PHASE.pose) * 3;
  if (p <= 0 || p >= 3) return null;
  return { step: Math.floor(p), at: p - Math.floor(p) };
}
/** 閃白的強度 */
export function flashAt(u: number): number {
  const x = u - PHASE.pose;
  return x < 0 ? clamp01(1 + x / 0.03) ** 2 : Math.exp(-x * 26);
}
/** 剪影轉圈：左右壓扁的倍率（負的是背面），轉到現身前剛好是正面 */
export function turnAt(u: number, spin: boolean): number {
  if (!spin) return 1;
  const p = 1 - (1 - span(u, PHASE.spin, PHASE.reveal)) ** 1.7;
  const c = Math.cos(p * Math.PI * 4);
  return Math.sign(c || 1) * Math.max(0.12, Math.abs(c));
}
/** 繞著人的緞帶：第 i 條、走到 head（0～1）時的中線，z 是前後（正的在前面） */
export function helix(
  i: number,
  n: number,
  u: number,
  box: { x: number; top: number; bottom: number; radius: number },
): { pts: Pt[]; depth: number[] } {
  const head = easeInOut(span(u, PHASE.spin, PHASE.reveal - 0.06));
  const tail = easeInOut(span(u, PHASE.reveal + 0.02, PHASE.pose));
  const pts: Pt[] = [];
  const depth: number[] = [];
  if (head <= tail) return { pts, depth };
  const N = 90;
  for (let k = 0; k <= N; k++) {
    const s = tail + (head - tail) * (k / N);
    const a = Math.PI * 2 * (s * 2.4 + i / n + u * 2.2) * (i % 2 ? -1 : 1);
    const r = box.radius * (0.72 + 0.38 * Math.sin(s * Math.PI)) * (1 + 0.1 * i);
    const y = box.bottom + (box.top - box.bottom) * s;
    pts.push([box.x + Math.cos(a) * r, y + Math.sin(a) * r * 0.2]);
    depth.push(Math.sin(a));
  }
  return { pts, depth };
}

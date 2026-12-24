/** 漫畫的集中線：每一種都是一堆填滿的多邊形（純計算，同樣的種子一定一樣） */
import { createRandom } from '@/core/timeline/random';
import type { LineKind } from './model';

export interface LineSpec {
  kind: LineKind;
  /** 畫面 */
  w: number;
  h: number;
  /** 集中的中心 */
  x: number;
  y: number;
  /** 1＝平常 */
  amount: number;
  width: number;
  hole: number;
  seed: number | string;
}
/** 一個多邊形：x、y 輪流排 */
export type Poly = number[];
const TAU = Math.PI * 2;

export function linePolys(s: LineSpec): Poly[] {
  if (s.kind === 'none' || s.amount <= 0) return [];
  const r = createRandom(s.seed);
  const { w, h, x: cx, y: cy } = s;
  const small = Math.min(w, h);
  /* 中間留空的橢圓：跟著畫面的形狀，但不要太扁 */
  const [a, b] = [w, h].map((v) => ((v * 0.55 + small * 0.45) / 2) * s.hole) as [number, number];
  const rim = (t: number) => 1 / Math.hypot(Math.cos(t) / a, Math.sin(t) / b);
  /* 從哪裡集中都蓋得到最遠的角 */
  const far = Math.hypot(w, h) * 1.05;
  const at = (t: number, d: number): [number, number] => [
    cx + Math.cos(t) * d,
    cy + Math.sin(t) * d,
  ];
  const count = (n: number) => Math.max(3, Math.round(n * s.amount));
  const spike = (t: number, half: number, from: number): Poly => [
    ...at(t, from),
    ...at(t - half * s.width, Math.max(far, from + 1)),
    ...at(t + half * s.width, Math.max(far, from + 1)),
  ];
  const out: Poly[] = [];
  switch (s.kind) {
    case 'sharp': {
      const n = count(190);
      for (let i = 0; i < n; i++) {
        const t = ((i + r.next()) / n) * TAU;
        const fat = r.next() ** 3;
        out.push(spike(t, 0.003 + fat * 0.026, rim(t) * (0.86 + r.next() ** 1.8 * 0.95)));
      }
      break;
    }
    case 'bundle': {
      const n = count(26);
      for (let i = 0; i < n; i++) {
        const mid = ((i + r.range(0.1, 0.9)) / n) * TAU;
        const many = r.int(4, 9);
        const step = r.range(0.015, 0.026);
        const base = r.range(0.84, 1.15);
        for (let k = 0; k < many; k++) {
          /* 一束的中間最長、最粗 */
          const off = (k - (many - 1) / 2) / (many / 2);
          const t = mid + (k - (many - 1) / 2) * step + r.signed() * 0.002;
          const from = rim(t) * (base + off * off * 0.5 + r.next() * 0.16);
          out.push(spike(t, 0.004 + (1 - Math.abs(off)) * 0.008, from));
        }
      }
      break;
    }
    case 'bold': {
      const n = count(48);
      for (let i = 0; i < n; i++) {
        const t = ((i + r.range(0.1, 0.9)) / n) * TAU;
        out.push(spike(t, r.range(0.012, 0.052), rim(t) * (0.9 + r.next() ** 1.5 * 0.75)));
      }
      break;
    }
    case 'teeth': {
      /* 外面塗滿，裡面一圈尖牙；粗細管尖牙有幾根 */
      const n = count(110 / s.width);
      const ring: Poly = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU;
        const u = ((i + 0.5 + r.signed() * 0.3) / n) * TAU;
        ring.push(...at(t, rim(t) * (1.32 + r.next() * 0.32)));
        ring.push(...at(u, rim(u) * (0.84 + r.next() ** 1.6 * 0.42)));
      }
      /* 從第一點接到外圈繞一圈回來 */
      const outer: Poly = [];
      for (let i = 0; i <= 24; i++) outer.push(...at(-(i / 24) * TAU, far * 1.3));
      out.push([...ring, ring[0]!, ring[1]!, ...outer]);
      break;
    }
    case 'needle': {
      const n = count(300);
      for (let i = 0; i < n; i++) {
        const t = ((i + r.next()) / n) * TAU;
        const from = rim(t) * (0.92 + r.next() * 0.2);
        const to = from + small * (0.12 + r.next() ** 1.6 * 0.42);
        const mid = from + (to - from) * 0.4;
        const half = (small * (0.0012 + r.next() * 0.0022) * s.width) / mid;
        out.push([...at(t, from), ...at(t - half, mid), ...at(t, to), ...at(t + half, mid)]);
      }
      break;
    }
    case 'beam': {
      const n = count(18);
      const turn = r.next() * 0.05;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU + turn;
        out.push(spike(t, Math.min(0.49 / s.width, 0.25) * (TAU / n), rim(t) * 0.35));
      }
      break;
    }
    case 'side': {
      const n = count(120);
      for (let i = 0; i < n; i++) {
        const y = ((i + r.next()) / n) * h * 1.04 - h * 0.02;
        const dy = Math.min(1, Math.abs(y - cy) / (b * 1.35));
        const gap = a * Math.sqrt(1 - dy * dy) * r.range(0.72, 1.3) + r.next() * w * 0.1;
        const half = small * (0.0012 + r.next() ** 3 * 0.011) * s.width;
        const way = r.next() < 0.5 ? -1 : 1;
        const edge = way < 0 ? -2 : w + 2;
        const tip = cx + way * gap;
        if (way < 0 ? tip > edge : tip < edge) out.push([tip, y, edge, y - half, edge, y + half]);
      }
      break;
    }
  }
  return out;
}

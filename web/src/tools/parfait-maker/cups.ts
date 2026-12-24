/** 杯子：裡面與外面的輪廓（公分，桌面是 y = 0）。都是旋轉體，花邊杯的杯口另外起伏。 */
import { step } from './mold';

export const CUPS = [
  'tall',
  'cone',
  'tulip',
  'goblet',
  'coupe',
  'ruffle',
  'soda',
  'mug',
  'jar',
  'teacup',
  'bowl',
  'chalice',
  'flask',
  'beaker',
] as const;
export type CupId = (typeof CUPS)[number];

type P = readonly [r: number, y: number];
export interface Cup {
  /** 裡面：由底到杯口 */
  inside: readonly P[];
  /** 外面在杯身以下的部分：由桌面中心往外、往上接到杯身 */
  foot: readonly P[];
  wall: number;
  /** 腳是金屬的 */
  metal?: boolean;
  handle?: { top: number; bottom: number; out: number };
  /** 直的溝紋（幾道、多深） */
  flute?: readonly [number, number];
  /** 杯口起伏（幾道、多深、從多高開始） */
  wavy?: readonly [number, number, number];
  /** 刻度 */
  marks?: boolean;
}
const FOOT: readonly P[] = [
  [0, 0],
  [2.7, 0],
  [2.95, 0.08],
  [2.9, 0.2],
  [1.6, 0.42],
  [0.7, 0.72],
];
const stem = (to: number, r = 0.36): P[] => [
  [r + 0.08, 1.15],
  [r, 1.5 + (to - 1.5) * 0.3],
  [r, 1.5 + (to - 1.5) * 0.7],
  [r + 0.14, to],
];
export const CUP: Record<CupId, Cup> = {
  tall: {
    inside: [
      [0, 0.95],
      [2.4, 1],
      [2.75, 1.35],
      [2.95, 5],
      [3.3, 13.6],
    ],
    foot: [
      [0, 0],
      [2.55, 0],
      [2.85, 0.15],
      [2.95, 0.7],
    ],
    wall: 0.17,
  },
  cone: {
    inside: [
      [0, 3],
      [0.42, 3.15],
      [1.1, 4.8],
      [2.6, 8.8],
      [4.35, 13.4],
    ],
    foot: [...FOOT, [0.5, 1.05], [0.42, 1.6], [0.62, 2.1], [0.45, 2.6]],
    wall: 0.16,
  },
  tulip: {
    inside: [
      [0, 4],
      [0.4, 4.1],
      [1.5, 5.4],
      [3.1, 7.8],
      [3.85, 10.2],
      [3.75, 12],
      [3.3, 14],
    ],
    foot: [...FOOT, ...stem(3.7)],
    wall: 0.15,
  },
  goblet: {
    inside: [
      [0, 5],
      [1.2, 5.1],
      [2.7, 5.9],
      [3.6, 7.5],
      [3.8, 9.4],
      [3.4, 12.4],
    ],
    foot: [...FOOT, ...stem(4.7, 0.3)],
    wall: 0.14,
  },
  coupe: {
    inside: [
      [0, 6.3],
      [1.6, 6.42],
      [3.4, 7.1],
      [4.7, 8.5],
      [5.1, 10],
    ],
    foot: [...FOOT, ...stem(6, 0.27)],
    wall: 0.14,
  },
  ruffle: {
    inside: [
      [0, 3],
      [0.6, 3.05],
      [1.9, 3.9],
      [2.7, 6],
      [2.95, 8.5],
      [3.2, 10.4],
      [3.9, 11.7],
      [5, 12.5],
    ],
    foot: [...FOOT, [0.5, 1.05], [0.42, 1.6], [0.66, 2.1], [0.5, 2.6]],
    wall: 0.17,
    wavy: [8, 0.55, 10.6],
  },
  soda: {
    inside: [
      [0, 2.3],
      [0.8, 2.4],
      [1.45, 3.4],
      [1.75, 5.2],
      [2.5, 8.6],
      [3.3, 11.6],
      [3.7, 14.2],
    ],
    foot: [...FOOT.slice(0, 5), [0.95, 0.75], [0.7, 1.1], [0.85, 1.6], [1.05, 2.1]],
    wall: 0.2,
    flute: [12, 0.07],
  },
  mug: {
    inside: [
      [0, 0.9],
      [3, 0.95],
      [3.4, 1.4],
      [3.45, 5],
      [3.5, 9.6],
    ],
    foot: [
      [0, 0],
      [3.1, 0],
      [3.5, 0.18],
      [3.62, 0.7],
    ],
    wall: 0.2,
    handle: { top: 8.2, bottom: 2.4, out: 2.3 },
  },
  jar: {
    inside: [
      [0, 0.6],
      [3, 0.65],
      [3.5, 1.2],
      [3.55, 4],
      [3.55, 8],
      [3.35, 9.1],
      [3.02, 9.7],
      [3, 11.2],
    ],
    foot: [
      [0, 0],
      [3, 0],
      [3.5, 0.2],
      [3.7, 0.7],
    ],
    wall: 0.18,
  },
  teacup: {
    inside: [
      [0, 1],
      [1.6, 1.05],
      [3, 1.9],
      [3.9, 3.6],
      [4.3, 5.6],
      [4.75, 7.2],
    ],
    foot: [
      [0, 0],
      [1.9, 0],
      [2, 0.1],
      [1.75, 0.5],
    ],
    wall: 0.15,
    handle: { top: 5.9, bottom: 2.6, out: 2 },
  },
  bowl: {
    inside: [
      [0, 1.7],
      [1.3, 1.75],
      [3.1, 2.7],
      [4.5, 4.7],
      [5, 6.6],
    ],
    foot: [
      [0, 0],
      [2.1, 0],
      [2.3, 0.12],
      [1.9, 0.4],
      [1, 0.8],
      [1.05, 1.2],
    ],
    wall: 0.18,
    flute: [16, 0.05],
  },
  chalice: {
    inside: [
      [0, 6],
      [1.5, 6.1],
      [3.2, 7.1],
      [3.9, 9],
      [4.1, 11],
      [4.35, 12.6],
    ],
    foot: [
      [0, 0],
      [3, 0],
      [3.2, 0.15],
      [3.05, 0.45],
      [2.1, 0.75],
      [1, 1.2],
      [0.55, 1.9],
      [0.5, 2.6],
      [1.15, 3.2],
      [1.15, 3.6],
      [0.5, 4.2],
      [0.48, 4.9],
      [1.1, 5.6],
    ],
    wall: 0.15,
    metal: true,
  },
  flask: {
    inside: [
      [0, 0.7],
      [1.5, 0.75],
      [3.6, 2],
      [4.35, 4],
      [4, 6.1],
      [3, 7.8],
      [2.65, 9],
      [2.65, 10.8],
      [3.15, 11.7],
    ],
    foot: [
      [0, 0],
      [1.4, 0],
      [1.6, 0.1],
      [2.3, 0.45],
    ],
    wall: 0.16,
  },
  beaker: {
    inside: [
      [0, 0.4],
      [3.1, 0.42],
      [3.4, 0.75],
      [3.42, 5],
      [3.42, 9.6],
      [3.66, 10.2],
    ],
    foot: [
      [0, 0],
      [3.1, 0],
      [3.5, 0.2],
      [3.56, 0.7],
    ],
    wall: 0.13,
    marks: true,
  },
};

/** 單調的三次曲線：y → 半徑，不會繞過頭 */
export function insideRadius(id: CupId): (y: number) => number {
  const pts = CUP[id].inside;
  const n = pts.length;
  const slope = (i: number): number => {
    const d = (k: number) => {
      const [a, b] = [pts[k] as P, pts[k + 1] as P];
      return (b[0] - a[0]) / (b[1] - a[1]);
    };
    if (i === 0) return d(0);
    if (i === n - 1) return d(n - 2);
    const [p, q] = [d(i - 1), d(i)];
    return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
  };
  const m = pts.map((_, i) => slope(i));
  return (y) => {
    if (y <= (pts[0] as P)[1]) return (pts[0] as P)[0];
    const last = pts[n - 1] as P;
    if (y >= last[1]) return last[0];
    let i = 0;
    while (i < n - 2 && y > (pts[i + 1] as P)[1]) i++;
    const [a, b] = [pts[i] as P, pts[i + 1] as P];
    const h = b[1] - a[1];
    const t = (y - a[1]) / h;
    const [t2, t3] = [t * t, t * t * t];
    return (
      a[0] * (2 * t3 - 3 * t2 + 1) +
      (m[i] as number) * h * (t3 - 2 * t2 + t) +
      b[0] * (-2 * t3 + 3 * t2) +
      (m[i + 1] as number) * h * (t3 - t2)
    );
  };
}
export interface CupShape {
  id: CupId;
  cup: Cup;
  /** 杯底、杯口 */
  low: number;
  rim: number;
  /** 某個高度裡面的半徑 */
  radius: (y: number) => number;
  /** 杯口起伏：這個角度的半徑與高度多多少 */
  wave: (y: number, a: number) => readonly [number, number];
}
export function cupShape(id: CupId): CupShape {
  const cup = CUP[id];
  const low = (cup.inside[0] as P)[1];
  const rim = (cup.inside.at(-1) as P)[1];
  const { wavy, flute } = cup;
  return {
    id,
    cup,
    low,
    rim,
    radius: insideRadius(id),
    wave: (y, a) => {
      let r = 0;
      let h = 0;
      if (wavy) {
        const k = step(wavy[2], rim, y) * wavy[1];
        const c = Math.cos(a * wavy[0]);
        r += c * k * 0.7;
        h -= c * k * 0.8;
      }
      if (flute)
        r +=
          Math.abs(Math.cos((a * flute[0]) / 2)) *
          flute[1] *
          step(low + 0.3, low + 1.5, y) *
          step(rim - 0.2, rim - 1.4, y);
      return [r, h];
    },
  };
}

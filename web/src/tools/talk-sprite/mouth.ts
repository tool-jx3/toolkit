/** 畫上去的嘴巴（規格 1.3）：只有一張圖的人用。寬是 100、中心在 (0, 0)；都是自己畫的簡單形狀 */
import { num, type Shape } from '@/core/vector';
import { mix, path } from '@/core/vector/kit';

export const MOUTH_IDS = [
  'round',
  'anime',
  'cat',
  'grin',
  'fang',
  'line',
  'square',
  'beak',
] as const;
export type MouthId = (typeof MOUTH_IDS)[number];
/** 0 閉、1 半開、2 張開 */
export type Gape = 0 | 1 | 2;
export interface MouthInk {
  line: string;
  inside: string;
}

const oval = (rx: number, ry: number, y = 0): string =>
  `M${num(-rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 1 ${num(rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 1 ${num(-rx)} ${num(y)}Z`;
/** 上緣是一條弧線、下面鼓起來的嘴；w 半寬、h 高、dip 上緣往下彎多少 */
const bowl = (w: number, h: number, dip: number, top = -h / 2): string =>
  `M${num(-w)} ${num(top)}Q0 ${num(top + dip)} ${num(w)} ${num(top)}C${num(w * 0.96)} ${num(top + h * 1.15)} ${num(-w * 0.96)} ${num(top + h * 1.15)} ${num(-w)} ${num(top)}Z`;

export function mouthShapes(kind: MouthId, gape: Gape, ink: MouthInk): Shape[] {
  const w = 7;
  const edge = { stroke: ink.line, width: w, cap: 'round', join: 'round' } as const;
  const line = (d: string): Shape => path(d, edge);
  /** 嘴巴裡面：底色、舌頭、可以有上排牙齒 */
  const hole = (d: string, bottom: number, wide: number, teeth = 0): Shape[] => [
    path(d, { fill: mix(ink.inside, '#000000', 0.28) }),
    {
      type: 'group',
      clip: d,
      items: [
        path(oval(wide * 0.66, wide * 0.42, bottom), { fill: mix(ink.inside, '#ffffff', 0.32) }),
        ...(teeth
          ? [
              path(`M-60 -80H60V${num(teeth)}Q0 ${num(teeth + 7)} -60 ${num(teeth)}Z`, {
                fill: '#ffffff',
              }),
            ]
          : []),
      ],
    },
    line(d),
  ];
  switch (kind) {
    case 'round': {
      if (!gape) return [line('M-30 -2Q0 12 30 -2')];
      const [rx, ry] = gape === 1 ? [22, 15] : [32, 38];
      return hole(oval(rx, ry), ry, rx);
    }
    case 'anime': {
      if (!gape) return [line('M-34 -4Q0 14 34 -4')];
      const h = gape === 1 ? 26 : 62;
      return hole(bowl(gape === 1 ? 34 : 44, h, 6), h * 0.42, 40);
    }
    case 'cat': {
      const top = 'M-46 -8Q-40 12 -22 12Q-4 12 0 -6Q4 12 22 12Q40 12 46 -8';
      if (!gape) return [line(top)];
      const h = gape === 1 ? 20 : 48;
      const d = `M-24 11Q-4 12 0 -4Q4 12 24 11C22 ${h + 14} -22 ${h + 14} -24 11Z`;
      return [...hole(d, h + 6, 22), line(top)];
    }
    case 'grin': {
      if (!gape) return [line('M-46 -8Q0 26 46 -8')];
      const h = gape === 1 ? 32 : 64;
      return hole(bowl(48, h, 12, -h * 0.4), h * 0.55, 44, -h * 0.4 + (gape === 1 ? 15 : 20));
    }
    case 'fang': {
      if (!gape)
        return [
          line('M-38 0Q0 12 38 -4'),
          path('M14 5L22 22L30 2Z', { fill: '#ffffff', ...edge, width: 4 }),
        ];
      const h = gape === 1 ? 28 : 60;
      const top = -h / 2;
      return [
        ...hole(bowl(42, h, 6), h * 0.42, 38),
        path(`M14 ${num(top + 3)}L22 ${num(top + 21)}L31 ${num(top + 1)}Z`, { fill: '#ffffff' }),
      ];
    }
    case 'line': {
      if (!gape) return [line('M-34 0H34')];
      const h = gape === 1 ? 9 : 24;
      return hole(
        `M-30 ${-h}H30Q38 ${-h} 38 0Q38 ${h} 30 ${h}H-30Q-38 ${h} -38 0Q-38 ${-h} -30 ${-h}Z`,
        h,
        34,
      );
    }
    case 'square': {
      if (!gape) return [line('M-26 0L-10 4L8 -4L26 1')];
      const h = gape === 1 ? 14 : 36;
      return hole(`M-28 ${-h}H28L38 ${h}H-38Z`, h, 34, gape === 2 ? -h + 13 : 0);
    }
    case 'beak': {
      if (!gape) return [line('M-24 8L0 -10L24 8')];
      const h = gape === 1 ? 16 : 40;
      return hole(`M0 -18L30 ${h - 18}Q0 ${h - 6} -30 ${h - 18}Z`, h - 12, 26);
    }
  }
}

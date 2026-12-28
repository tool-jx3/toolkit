/** 小圖示：全站共用的 54 種紋樣，加上推理、日常題材的 30 種。單色，中心 (0, 0)、約 100 × 100。 */
import type { Gradient, Shape } from '@/core/vector';
import {
  EMBLEM_GROUPS,
  EMBLEM_IDS,
  type EmblemId,
  emblemName,
  emblemShapes,
} from '@/core/vector/emblems';
import { num, type Pt, polygon, smooth, star } from '@/core/vector/kit';
import { box, boxHole, disc, hole, polar } from './pen';

/** 右半邊（由上到下）加上左右相反的左半邊 */
const both = (right: readonly Pt[]): Pt[] => [
  ...right,
  ...right.map(([x, y]): Pt => [-x, y]).reverse(),
];
const turned = (d: (a: number) => string, n: number, from = 0): string =>
  Array.from({ length: n }, (_, i) => d(from + (360 * i) / n)).join('');
/** 由 (x, y) 朝 a 度伸出去、頭尾寬 w 的桿子 */
const bar = (x: number, y: number, len: number, a: number, w: number): string => {
  const e = polar(x, y, len, a);
  const [p, q] = [polar(0, 0, w / 2, a + 90), polar(0, 0, w / 2, a - 90)];
  return polygon([
    [x + p[0], y + p[1]],
    [x + q[0], y + q[1]],
    [e[0] + q[0], e[1] + q[1]],
    [e[0] + p[0], e[1] + p[1]],
  ]);
};
const petals = (n: number, notch: boolean): string =>
  turned(
    (a) => {
      const p = (r: number, t: number): string =>
        polar(0, 0, r, a + t)
          .map(num)
          .join(' ');
      return `M${p(8, 0)}C${p(26, -44)} ${p(48, -30)} ${p(49, -10)}${notch ? `L${p(40, 0)}L${p(49, 10)}` : `L${p(49, 10)}`}C${p(48, 30)} ${p(26, 44)} ${p(8, 0)}Z`;
    },
    n,
    -90,
  );

const OWN = {
  cat: [
    '貓',
    `M-34 -44L-12 -26C-4 -29 4 -29 12 -26L34 -44C42 -26 46 -8 44 8C42 32 22 44 0 44C-22 44 -42 32 -44 8C-46 -8 -42 -26 -34 -44Z${hole(-18, 4, 6)}${hole(18, 4, 6)}M0 22L-7 14H7Z`,
  ],
  paw: [
    '腳印',
    `${disc(-30, -8, 11)}${disc(-12, -30, 12)}${disc(12, -30, 12)}${disc(30, -8, 11)}M0 -8C18 -8 34 16 30 32C26 46 12 38 0 38C-12 38 -26 46 -30 32C-34 16 -18 -8 0 -8Z`,
  ],
  clip: [
    '迴紋針',
    'M-20 -18V28A20 20 0 0 0 20 28V-26A14 14 0 0 0 -8 -26V22A8 8 0 0 0 8 22V-14H1V22A1 1 0 0 1 -1 22V-26A7 7 0 0 1 13 -26V28A13 13 0 0 1 -13 28V-18Z',
  ],
  house: [
    '房子',
    `M0 -44L48 -2H36V42H-36V-2H-48Z${boxHole(-10, 12, 20, 30)}${boxHole(-26, -2, 12, 12)}${boxHole(14, -2, 12, 12)}`,
  ],
  spade: [
    '黑桃',
    'M0 -46C10 -26 42 -8 42 14C42 32 20 36 8 22C8 34 12 42 18 46H-18C-12 42 -8 34 -8 22C-20 36 -42 32 -42 14C-42 -8 -10 -26 0 -46Z',
  ],
  club: [
    '梅花',
    `${disc(0, -22, 20)}${disc(-22, 10, 20)}${disc(22, 10, 20)}M-6 -10H6L8 22C8 34 12 42 18 46H-18C-12 42 -8 34 -8 22Z`,
  ],
  suit: [
    '方塊',
    'M0 -48C8 -28 20 -12 36 0C20 12 8 28 0 48C-8 28 -20 12 -36 0C-20 -12 -8 -28 0 -48Z',
  ],
  train: [
    '列車',
    `M-24 -46H24Q36 -46 36 -34V20Q36 32 24 32H-24Q-36 32 -36 20V-34Q-36 -46 -24 -46Z${boxHole(-27, -30, 24, 24)}${boxHole(3, -30, 24, 24)}${hole(-20, 16, 6)}${hole(20, 16, 6)}M-26 36H-14L-26 50H-40ZM14 36H26L40 50H26Z`,
  ],
  lens: ['放大鏡', `${disc(-10, -10, 34)}${hole(-10, -10, 24)}${bar(12, 12, 42, 45, 14)}`],
  sakura: ['櫻花', `${petals(5, true)}${hole(0, 0, 7)}`],
  flower: ['小花', `${petals(6, false)}${hole(0, 0, 9)}`],
  camera: ['相機', `M-44 -24H-22L-14 -36H14L22 -24H44V34H-44Z${hole(0, 4, 21)}${disc(0, 4, 13)}`],
  letter: [
    '信封',
    'M-46 -30H46L0 8ZM-46 -20L-16 6L-46 30ZM46 -20V30L16 6ZM-42 34L-11 10L0 18L11 10L42 34Z',
  ],
  pin: [
    '圖釘',
    'M-18 -46H18L12 -34V-10C24 -6 28 2 28 10H4L0 48L-4 10H-28C-28 2 -24 -6 -12 -10V-34Z',
  ],
  clock: [
    '時鐘',
    `${disc(0, 0, 46)}${hole(0, 0, 38)}${bar(0, 4, 32, -90, 6)}${bar(-3, 0, 25, 0, 6)}${turned(
      (a) => {
        const p = polar(0, 0, 31, a);
        return disc(p[0], p[1], 2.6);
      },
      12,
    )}`,
  ],
  mask: [
    '面具',
    'M-48 -20C-28 -30 -12 -22 0 -16C12 -22 28 -30 48 -20C50 6 34 26 18 24C8 22 4 12 0 12C-4 12 -8 22 -18 24C-34 26 -50 6 -48 -20ZM-34 -6C-28 6 -16 6 -10 0C-16 -10 -28 -12 -34 -6ZM34 -6C28 -12 16 -10 10 0C16 6 28 6 34 -6Z',
  ],
  ticket: [
    '車票',
    `M-46 -26H46V-8A8 8 0 0 0 46 8V26H-46V8A8 8 0 0 0 -46 -8Z${boxHole(18, -18, 4, 8)}${boxHole(18, -4, 4, 8)}${boxHole(18, 10, 4, 8)}${boxHole(-34, -12, 40, 6)}${boxHole(-34, 4, 28, 6)}`,
  ],
  music: ['音符', `M-14 -40L34 -48V22A15 12 -20 1 1 24 12V-26L-4 -21V32A15 12 -20 1 1 -14 22Z`],
  snow: [
    '雪花',
    turned(
      (a) => {
        const p = polar(0, 0, 26, a);
        const q = polar(0, 0, 14, a);
        return (
          bar(0, 0, 48, a, 6) +
          bar(p[0], p[1], 16, a + 50, 5) +
          bar(p[0], p[1], 16, a - 50, 5) +
          bar(q[0], q[1], 10, a + 55, 4) +
          bar(q[0], q[1], 10, a - 55, 4)
        );
      },
      6,
      -90,
    ),
  ],
  leafy: [
    '葉子',
    'M-36 42C-46 -8 -8 -46 42 -44C46 6 14 44 -24 34L-34 46L-40 42ZM-26 28C-8 8 8 -8 30 -32C2 -18 -14 0 -26 28Z',
  ],
  butterfly: [
    '蝴蝶',
    `M-3 -4C-10 -34 -38 -48 -46 -32C-52 -16 -34 2 -14 4C-34 6 -40 26 -28 36C-16 44 -6 24 -3 8ZM3 -4C10 -34 38 -48 46 -32C52 -16 34 2 14 4C34 6 40 26 28 36C16 44 6 24 3 8ZM-3 -18H3V34L0 40L-3 34Z`,
  ],
  lock: [
    '鎖',
    `M-24 -6V-22A24 24 0 0 1 24 -22V-6H34V44H-34V-6ZM-14 -6H14V-22A14 14 0 0 0 -14 -22Z${hole(0, 16, 7)}`,
  ],
  phone: [
    '電話',
    'M-46 -14C-40 -36 40 -36 46 -14V2H24L20 -14H-20L-24 2H-46ZM-18 -8H18L22 6C36 16 40 28 40 42H-40C-40 28 -36 16 -22 6ZM0 10A12 12 0 1 0 0.1 10Z',
  ],
  vial: [
    '藥瓶',
    'M-14 -46H14V-36H8V-14L32 32C36 42 30 46 22 46H-22C-30 46 -36 42 -32 32L-8 -14V-36H-14ZM-14 14L-24 34C-26 38 -24 39 -20 39H20C24 39 26 38 24 34L14 14Z',
  ],
  step: [
    '鞋印',
    'M-6 -48C14 -50 20 -28 16 -10C14 0 14 6 12 14L-14 12C-18 -4 -26 -14 -24 -28C-22 -40 -16 -47 -6 -48ZM-14 18L11 20C14 34 8 48 -3 47C-14 46 -16 32 -14 18Z',
  ],
  ghost: [
    '幽靈',
    `M0 -46C26 -46 34 -24 34 -4V46L22 36L11 46L0 36L-11 46L-22 36L-34 46V-4C-34 -24 -26 -46 0 -46Z${hole(-12, -10, 6)}${hole(12, -10, 6)}${hole(0, 10, 5)}`,
  ],
  fan: [
    '扇子',
    `${polygon([[0, 40], ...Array.from({ length: 15 }, (_, i): Pt => polar(0, 40, i % 2 ? 78 : 84, -155 + (130 * i) / 14))])}${hole(0, 34, 5)}`,
  ],
  cup: [
    '茶杯',
    `M-38 -16H28C28 14 16 34 -5 34C-26 34 -38 14 -38 -16ZM30 -10H36A14 14 0 0 1 36 18H25L27 10H35A6 6 0 0 0 35 -2H30ZM-42 38H32V44H-42ZM-20 -24Q-28 -34 -20 -44H-14Q-22 -34 -14 -24ZM2 -24Q-6 -34 2 -44H8Q0 -34 8 -24Z`,
  ],
  bat: [
    '蝙蝠',
    polygon(
      both([
        [0, -10],
        [5, -18],
        [8, -8],
        [14, -12],
        [28, -26],
        [50, -14],
        [40, -6],
        [36, 8],
        [26, 4],
        [18, 16],
        [10, 10],
        [0, 26],
      ]),
    ),
  ],
  web: [
    '蛛網',
    `${turned((a) => bar(0, 0, 48, a, 2.6), 8)}${[16, 30, 44]
      .map((r) =>
        turned((a) => {
          const p = polar(0, 0, r, a);
          const q = polar(0, 0, r, a + 45);
          const m = polar(0, 0, r * 0.76, a + 22.5);
          const m2 = polar(0, 0, r * 0.76 - 3, a + 22.5);
          const p2 = polar(0, 0, r - 3, a);
          const q2 = polar(0, 0, r - 3, a + 45);
          const s = (v: Pt) => v.map(num).join(' ');
          return `M${s(p)}Q${s(m)} ${s(q)}L${s(q2)}Q${s(m2)} ${s(p2)}Z`;
        }, 8),
      )
      .join('')}`,
  ],
  spray: ['星芒', polygon(star(0, 0, 48, 4, 0.16)) + polygon(star(0, 0, 26, 4, 0.2, -45))],
  stain: [
    '血滴',
    smooth(
      both([
        [0, -48],
        [8, -28],
        [22, -4],
        [28, 16],
        [20, 36],
        [0, 44],
      ]),
      true,
    ),
  ],
  tile: [
    '方格',
    box(-40, -40, 36, 36) +
      box(4, 4, 36, 36) +
      boxHole(-30, -30, 16, 16) +
      boxHole(14, 14, 16, 16) +
      box(4, -40, 36, 36) +
      boxHole(9, -35, 26, 26) +
      box(-40, 4, 36, 36) +
      boxHole(-35, 9, 26, 26),
  ],
} satisfies Record<string, readonly [string, string]>;

export type OwnIcon = keyof typeof OWN;
export type IconId = OwnIcon | EmblemId;
export const OWN_ICONS = Object.keys(OWN) as OwnIcon[];
export const ICON_IDS: readonly IconId[] = [...OWN_ICONS, ...EMBLEM_IDS];
export const iconName = (id: IconId): string =>
  id in OWN ? OWN[id as OwnIcon][0] : emblemName(id as EmblemId);
export const ICON_GROUPS: readonly { label: string; ids: readonly IconId[] }[] = [
  { label: '推理與日常', ids: OWN_ICONS },
  ...EMBLEM_GROUPS,
];
export function iconShapes(id: IconId, fill: string | Gradient, line?: string): Shape[] {
  if (id in OWN) return [{ type: 'path', d: OWN[id as OwnIcon][1], fill }];
  return emblemShapes(id as EmblemId, { fill, ...(line ? { line } : {}) });
}

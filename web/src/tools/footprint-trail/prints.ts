/** 腳印的形狀：左腳，朝上，中心在 (0, 0)，長 100。純資料 */
import type { Shape } from '@/core/vector';
import { circle, num, type Pt, path, polygon, rect, smooth } from '@/core/vector/kit';

export const PRINT_IDS = [
  'shoe',
  'boot',
  'heel',
  'barefoot',
  'child',
  'cat',
  'dog',
  'wolf',
  'bear',
  'horse',
  'deer',
  'bird',
  'rabbit',
  'claw',
  'demon',
  'tentacle',
  'snake',
] as const;
export type Print = (typeof PRINT_IDS)[number];
interface Info {
  label: string;
  group: '人' | '動物' | '怪物';
  /** 兩腳離中線多遠（長度的倍數） */
  width: number;
  /** 腳尖朝外幾度 */
  toeOut?: number;
  quad?: boolean;
  /** 不是一步一步，是一整條痕跡 */
  trail?: boolean;
  /** 換成這一種時的一步多遠（%） */
  stride: number;
  size: number;
}
export const PRINTS: Record<Print, Info> = {
  shoe: { label: '皮鞋', group: '人', width: 0.26, toeOut: 7, stride: 150, size: 64 },
  boot: { label: '靴子', group: '人', width: 0.28, toeOut: 9, stride: 150, size: 70 },
  heel: { label: '高跟鞋', group: '人', width: 0.18, toeOut: 3, stride: 135, size: 54 },
  barefoot: { label: '赤腳', group: '人', width: 0.26, toeOut: 8, stride: 145, size: 62 },
  child: { label: '小孩的赤腳', group: '人', width: 0.3, toeOut: 6, stride: 140, size: 40 },
  cat: { label: '貓', group: '動物', width: 0.32, quad: true, stride: 210, size: 26 },
  dog: { label: '狗', group: '動物', width: 0.42, quad: true, stride: 230, size: 34 },
  wolf: { label: '狼', group: '動物', width: 0.4, quad: true, stride: 250, size: 44 },
  bear: { label: '熊', group: '動物', width: 0.5, toeOut: -8, quad: true, stride: 220, size: 70 },
  horse: { label: '馬', group: '動物', width: 0.5, quad: true, stride: 280, size: 44 },
  deer: { label: '鹿', group: '動物', width: 0.36, quad: true, stride: 300, size: 34 },
  bird: { label: '鳥', group: '動物', width: 0.32, stride: 150, size: 40 },
  rabbit: { label: '兔子', group: '動物', width: 0.32, quad: true, stride: 320, size: 32 },
  claw: { label: '三趾的爪子', group: '怪物', width: 0.5, toeOut: 6, stride: 190, size: 110 },
  demon: { label: '分蹄的腳', group: '怪物', width: 0.32, toeOut: 5, stride: 170, size: 76 },
  tentacle: { label: '觸手爬過', group: '怪物', width: 0, trail: true, stride: 100, size: 70 },
  snake: { label: '蛇爬過', group: '怪物', width: 0, trail: true, stride: 100, size: 46 },
};
const oval = (x: number, y: number, rx: number, ry: number, turn = 0): Shape => {
  const pts: Pt[] = [];
  const a = (turn * Math.PI) / 180;
  for (let i = 0; i < 10; i++) {
    const b = (i / 10) * Math.PI * 2;
    const [u, v] = [Math.cos(b) * rx, Math.sin(b) * ry];
    pts.push([x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]);
  }
  return path(smooth(pts, true), {});
};
/** 爪尖：由 (x, y) 往外的三角形 */
const nail = (x: number, y: number, len: number, w: number, turn: number): Shape => {
  const a = (turn * Math.PI) / 180;
  const at = (u: number, v: number): Pt => [
    x + u * Math.cos(a) - v * Math.sin(a),
    y + u * Math.sin(a) + v * Math.cos(a),
  ];
  return path(polygon([at(-w, 0), at(0, -len), at(w, 0)]), {});
};
const sole =
  'M-6 -50C10 -50 19 -36 18 -19C17 -6 11 2 9 12L-13 12C-15 2 -21 -8 -21 -24C-21 -39 -17 -50 -6 -50Z';
const barefoot = (): Shape[] => [
  path(
    'M-9 -26C6 -31 17 -24 18 -12C19 0 10 6 11 20C12 34 12 48 0 50C-12 51 -14 38 -12 24C-11 12 -21 4 -21 -9C-21 -19 -17 -24 -9 -26Z',
    {},
  ),
  oval(12, -39, 7.4, 9.5, 8),
  oval(-1, -42, 4.9, 6.4, 0),
  oval(-10, -38, 4.4, 5.8, -10),
  oval(-17, -31, 4, 5.2, -18),
  oval(-22, -23, 3.6, 4.6, -26),
];
const paw = (o: {
  pad: string;
  toes: readonly (readonly [number, number, number, number, number])[];
  nails?: number;
}): Shape[] => [
  path(o.pad, {}),
  ...o.toes.map(([x, y, rx, ry, a]) => oval(x, y, rx, ry, a)),
  ...(o.nails
    ? o.toes.map(([x, y, , ry, a]) => {
        const t = (a * Math.PI) / 180;
        return nail(x + Math.sin(t) * (ry + 3), y - Math.cos(t) * (ry + 3), o.nails!, 2.6, a);
      })
    : []),
];
/** 一個腳印的零件（還沒上色） */
export function printShapes(p: Print, hind: boolean): Shape[] {
  switch (p) {
    case 'shoe':
      return [path(sole, {}), path('M-13 22H10C12 36 10 50 -2 50C-14 50 -15 36 -13 22Z', {})];
    case 'boot': {
      /* 有溝的鞋底：一條一條 */
      const bars = Array.from({ length: 7 }, (_, i) =>
        path(
          polygon([
            [-26, -50 + i * 9.4],
            [0, -46 + i * 9.4],
            [26, -50 + i * 9.4],
            [26, -44.4 + i * 9.4],
            [0, -40.4 + i * 9.4],
            [-26, -44.4 + i * 9.4],
          ]),
          {},
        ),
      );
      return [
        {
          type: 'group',
          clip: 'M-3 -50C15 -50 23 -36 22 -18C21 -4 15 4 13 14L-15 14C-18 4 -24 -6 -24 -22C-24 -38 -18 -50 -3 -50Z',
          items: bars,
        },
        ...[22, 31, 40].map((y) => rect(-15, y, 27, 6.2, { radius: 2 })),
      ];
    }
    case 'heel':
      return [
        path(
          'M-3 -50C8 -46 15 -30 14 -16C13 -4 7 4 1 10C-7 4 -15 -4 -16 -18C-17 -34 -10 -48 -3 -50Z',
          {},
        ),
        oval(0, 43, 5.4, 6.4),
      ];
    case 'barefoot':
    case 'child':
      return barefoot();
    case 'cat':
      return paw({
        pad: 'M0 -6C14 -6 26 8 28 22C29 32 21 36 13 33C6 30 -6 30 -13 33C-21 36 -29 32 -28 22C-26 8 -14 -6 0 -6Z',
        toes: [
          [-30, -8, 9, 12, -24],
          [-12, -28, 9.4, 13, -8],
          [12, -28, 9.4, 13, 8],
          [30, -8, 9, 12, 24],
        ],
      });
    case 'dog':
      return paw({
        pad: 'M0 0C12 0 22 12 25 24C27 34 19 38 11 34C5 31 -5 31 -11 34C-19 38 -27 34 -25 24C-22 12 -12 0 0 0Z',
        toes: [
          [-26, -6, 8, 13, -16],
          [-11, -27, 8, 14, -5],
          [11, -27, 8, 14, 5],
          [26, -6, 8, 13, 16],
        ],
        nails: 7,
      });
    case 'wolf':
      return paw({
        pad: 'M0 4C10 4 20 14 24 26C27 36 18 42 10 37C4 34 -4 34 -10 37C-18 42 -27 36 -24 26C-20 14 -10 4 0 4Z',
        toes: [
          [-24, -5, 8, 14, -12],
          [-10, -26, 8, 15, -4],
          [10, -26, 8, 15, 4],
          [24, -5, 8, 14, 12],
        ],
        nails: 12,
      });
    case 'bear':
      return [
        path(
          hind
            ? 'M-22 -16C-8 -24 14 -22 24 -12C30 0 20 16 17 30C14 44 8 50 0 50C-10 50 -15 42 -17 28C-20 14 -30 -2 -22 -16Z'
            : 'M-24 -8C-10 -18 12 -18 25 -8C32 4 26 16 12 18C2 19 -6 19 -14 18C-28 14 -32 2 -24 -8Z',
          {},
        ),
        ...[
          [-26, -24],
          [-14, -32],
          [0, -35],
          [14, -32],
          [26, -24],
        ].flatMap(([x, y]) => [
          oval(x!, y!, 6.4, 7.6),
          nail(x! * 1.06, y! - 11, 13, 2.8, x! * 0.45),
        ]),
      ];
    case 'horse':
      return [
        path(
          'M-13 42C-40 26 -44 -14 -26 -36C-12 -52 12 -52 26 -36C44 -14 40 26 13 42L9 30C27 16 30 -12 18 -27C9 -38 -9 -38 -18 -27C-30 -12 -27 16 -9 30Z',
          {},
        ),
        path('M-9 40L0 4L9 40Q0 30 -9 40Z', {}),
      ];
    case 'deer':
      return [
        path('M-3 -48C-20 -36 -26 0 -20 34C-16 44 -5 42 -4 30C-2 8 -1 -20 -3 -48Z', {}),
        path('M3 -48C20 -36 26 0 20 34C16 44 5 42 4 30C2 8 1 -20 3 -48Z', {}),
      ];
    case 'bird':
      return [
        path(`M0 20L0 -48M0 14L-30 -26M0 14L30 -26M0 16L2 48`, {
          stroke: 'INK',
          width: 6.4,
          cap: 'round',
        }),
        ...[
          [0, -20],
          [-15, -6],
          [15, -6],
        ].map(([x, y]) => circle(x!, y!, 5.2, {})),
      ];
    case 'rabbit':
      return hind ? [oval(0, 0, 14, 48, 0)] : [oval(0, 0, 13, 20)];
    case 'claw':
      return [
        path('M0 6C10 6 18 14 16 26C14 40 6 44 0 50C-6 44 -14 40 -16 26C-18 14 -10 6 0 6Z', {}),
        ...[
          [-34, -8, -34],
          [0, -14, 0],
          [34, -8, 34],
        ].flatMap(([x, y, a]) => [
          path(
            `M${num(x! * 0.16 - 5)} 12Q${num(x! * 0.7 - 9)} ${num(y! + 4)} ${num(x!)} ${num(y! - 10)}Q${num(x! * 0.7 + 9)} ${num(y! + 4)} ${num(x! * 0.16 + 5)} 12Z`,
            {},
          ),
          nail(x! * 1.04, y! - 6, 26, 5, a!),
        ]),
        nail(0, 48, 14, 4, 180),
      ];
    case 'demon':
      return [
        path('M-4 -50C-24 -30 -30 0 -26 24C-23 42 -6 44 -4 28C-2 6 -2 -22 -4 -50Z', {}),
        path('M4 -50C24 -30 30 0 26 24C23 42 6 44 4 28C2 6 2 -22 4 -50Z', {}),
        circle(-13, 47, 4, {}),
        circle(13, 47, 4, {}),
      ];
    default:
      return [];
  }
}

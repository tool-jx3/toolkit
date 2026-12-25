/** 五種變身服裝：背後的、腿上的、裙子、上身、袖子、領子。座標和 body.ts 相同 */
import { type CharmId, charm } from '../charms';
import type { Shape } from '../index';
import { circle, mix, type Pt, path } from '../kit';
import { FLESH, handAt, knee, type LimbPose, limbCel, type Pose, part } from './body';
import {
  both,
  cel,
  cell,
  GOLD,
  group,
  jointed,
  lace,
  limbShape,
  ribbon,
  type Skirt,
  skirt,
  skirtLine,
  streamer,
  strip,
  stroke,
  type Tone,
  tone,
  WHITE,
  widths,
} from './kit';

export const DRESSES = ['frill', 'knight', 'sailor', 'gothic', 'mage'] as const;
export type DressId = (typeof DRESSES)[number];

export interface Fabric {
  main: Tone;
  sub: Tone;
  white: Tone;
  gold: Tone;
  /** 比主色深的（皮靴、束腰） */
  deep: Tone;
  charm: CharmId;
}
export const fabric = (main: string, sub: string, id: CharmId): Fabric => ({
  main: tone(main),
  sub: tone(sub),
  white: tone(WHITE),
  gold: tone(GOLD),
  deep: tone(mix(main, '#2a1244', 0.5)),
  charm: id,
});
export interface DressShapes {
  back: Shape[];
  leg: (l: LimbPose, side: 1 | -1) => Shape[];
  skirt: Shape[];
  torso: Shape[];
  arm: (l: LimbPose, side: 1 | -1, hand: Parameters<typeof handAt>[1]) => Shape[];
  collar: Shape[];
  /** 手放在胸前時，手臂蓋在領子上面的範圍 */
  over: string;
  /** 手掌的顏色（手套或皮膚） */
  hand: Tone;
}

/*
 * 上身：肩膀微微往下、胸廓最寬、腰收一點、到裙子再放開。
 * 都是右半邊由上往下的一條線，左邊相反（`mold`）。
 */
const SIDE = 'C27 -138 32 -135 34 -129C34 -119 32 -110 31.5 -101C30.5 -89 25 -81 25 -70';
const SIDE_UP =
  'C-25 -81 -30.5 -89 -31.5 -101C-32 -110 -34 -119 -34 -129C-32 -135 -27 -138 -19 -140';
const mold = (neck: number, hem: string): string =>
  `M-19 -140Q0 ${neck} 19 -140${SIDE}${hem}${SIDE_UP}Z`;
const TO_WAIST = 'C25 -64 26 -60 27.5 -56Q0 -46 -27.5 -56C-26 -60 -25 -64 -25 -70';
/** 圓領（露出脖子）、高領 */
const BODICE = mold(-120, TO_WAIST);
const BODICE_HIGH = mold(-146, TO_WAIST);
/** 長到腰下面的外套，下襬放開 */
const JACKET = mold(
  -146,
  'C25 -60 31 -48 37 -34C26 -25 11 -27 0 -39C-11 -27 -26 -25 -37 -34C-31 -48 -25 -60 -25 -70',
);
/** 脖子到肩膀的皮膚（圓領的衣服下面） */
export const NECKLINE: Shape[] = [
  ...cel(
    'M-10 -168C-9.5 -152 -10 -146 -20 -141L-18 -112H18L20 -141C10 -146 9.5 -152 10 -168Z',
    FLESH,
    [
      path('M-20 -172H20V-153Q4 -141 -20 -152Z', { fill: FLESH.shade, opacity: 0.8 }),
      stroke('M-16 -137Q-9 -134 -4 -132M16 -137Q9 -134 4 -132', FLESH.ink, 1.3, 0.45),
    ],
    1.8,
  ),
];
/** 上身的接縫：順著胸廓收到腰 */
const seams = (t: Tone, x = 17): Shape =>
  stroke(
    `M${-x - 3} -128C${-x} -112 ${-x + 1} -92 ${-x + 4} -54M${x + 3} -128C${x} -112 ${x - 1} -92 ${x - 4} -54`,
    t.ink,
    1.5,
    0.5,
  );
const sideShade = (t: Tone): Shape =>
  path('M22 -150C25 -112 13 -84 15 -20H60V-150ZM-60 -150H-31C-29 -110 -20 -84 -23 -20H-60Z', {
    fill: t.shade,
    opacity: 0.75,
  });

/** 一層裙子：陰影、皺褶的線、蕾絲邊、滾邊 */
export function layer(
  s: Skirt,
  t: Tone,
  o: {
    lace?: readonly [Tone, number, number];
    trims?: readonly (readonly [number, string, number])[];
    extra?: Shape[];
  } = {},
): Shape[] {
  const k = skirt(s);
  return [
    ...(o.lace
      ? [
          cell(
            lace(
              k.hem.map(([x, y]) => [x, y + s.wave * 0.7]),
              o.lace[1],
              o.lace[2],
            ),
            o.lace[0],
            o.lace[0].base,
            1.8,
          ),
        ]
      : []),
    path(k.d, { fill: t.base }),
    group(
      [
        ...(o.extra ?? []),
        ...(o.trims ?? []).map(([at, c, w]) => stroke(skirtLine(s, at), c, w)),
        path(k.shade, { fill: mix(t.ink, '#4b3aa0', 0.4), opacity: 0.25 }),
        /* 上層的影子 */
        path(
          `M-200 ${s.waist[1] - 10}H200V${s.waist[1] - 6}H60Q34 ${s.waist[1] + 13} 0 ${s.waist[1] + 14}Q-34 ${s.waist[1] + 13} -60 ${s.waist[1] - 6}H-200Z`,
          {
            fill: t.shade,
            opacity: 0.5,
          },
        ),
      ],
      { clip: k.d },
    ),
    stroke(k.lines, t.ink, 1.7, 0.6),
    path(k.d, { stroke: t.ink, width: 2.2, join: 'round' }),
  ];
}
const jewel = (f: Fabric, x: number, y: number, r: number): Shape[] => [
  circle(x, y, r * 1.42, { fill: f.gold.base, stroke: f.gold.ink, width: 1.8 }),
  circle(x, y, r, { fill: f.main.base, stroke: f.gold.ink, width: 1.2 }),
  path(`M${x - r} ${y}A${r} ${r} 0 0 0 ${x + r} ${y}Q${x} ${y + r * 0.5} ${x - r} ${y}Z`, {
    fill: f.main.shade,
  }),
  circle(x - r * 0.32, y - r * 0.36, r * 0.3, { fill: '#ffffff' }),
];
const badge = (f: Fabric, x: number, y: number, size: number): Shape[] => [
  charm(f.charm, x, y, size * 1.3, { fill: f.gold.base, stroke: f.gold.ink, width: 260 / size }),
  charm(f.charm, x, y, size * 0.72, { fill: f.main.base, stroke: '#ffffff', width: 150 / size }),
];
const belt = (t: Tone, y = -64, h = 9): Shape[] =>
  cel(
    `M-26 ${y - h / 2}Q0 ${y - h / 2 + 7} 26 ${y - h / 2}L27.5 ${y + h / 2}Q0 ${y + h / 2 + 8} -27.5 ${y + h / 2}Z`,
    t,
    [path(`M4 ${y - 20}H40V${y + 20}H4Z`, { fill: t.shade, opacity: 0.6 })],
    1.9,
  );

/* ---------- 腿 ---------- */

/** 鞋子：腳踝在 (0, 0)、鞋底 y＝42；圓頭、有厚底。從前面看，腳尖略往外 */
export function shoe(t: Tone, trim: Tone, strap: boolean, boot = false): Shape[] {
  return [
    ...cel(
      'M-12 -2C-6 2 6 2 12 -2C12.4 6 13.4 12 16.6 18C21 25 21.6 33 17.6 37.5H-14C-17.4 33 -16.8 25 -14 18C-12.4 12 -12.2 6 -12 -2Z',
      t,
      [
        path('M-20 -6H-6C-9 8 -10 24 -5 42H-20Z', { fill: t.shade, opacity: 0.75 }),
        path('M-20 22C-8 16 10 16 22 23V26C10 20 -8 20 -20 26Z', { fill: t.shade, opacity: 0.45 }),
        path('M5 23C10 23 15 26 16 31C11 31 6 28 5 23Z', { fill: t.light, opacity: 0.85 }),
      ],
      2,
    ),
    cell(
      'M-16 32.5C-6 36.5 10 36.5 19.8 32.5C20.8 38.5 18.6 42.5 14 42.5H-11C-15.6 42.5 -17 38.5 -16 32.5Z',
      trim,
      trim.base,
      2,
    ),
    /* 靴子：蓋掉鞋口的線，換成腳踝的皺褶 */
    ...(boot
      ? [
          path('M-10.8 -6H10.8V2H-10.8Z', { fill: t.base }),
          path('M-10.8 -6H-6L-7.4 2H-10.8Z', { fill: t.shade, opacity: 0.75 }),
          stroke('M-10 5Q-4 9 2 7M11 2Q7 6 3 6', t.ink, 1.4, 0.6),
        ]
      : []),
    ...(strap
      ? [
          stroke('M-12.6 8C-5 13 6 13 13.4 8', trim.ink, 6),
          stroke('M-12.6 8C-5 13 6 13 13.4 8', trim.base, 3.8),
          circle(0.6, 11.8, 3.2, { fill: trim.light, stroke: trim.ink, width: 1.2 }),
        ]
      : []),
  ];
}
const shoeAt = (l: LimbPose, side: 1 | -1, items: Shape[]): Shape =>
  group(items, { x: l.pts[2][0], y: l.pts[2][1], rotate: l.turn, scale: 1.1, mirror: side < 0 });
/** 繞著手腳的一圈（襪口、臂環） */
const ring = (
  l: LimbPose,
  kind: 'arm' | 'leg',
  at: number,
  items: (w: number) => Shape[],
): Shape => {
  const { p, w, turn } = part(l, kind).at(at);
  return group(items(w), { x: p[0], y: p[1], rotate: turn });
};
export const frillRing =
  (t: Tone, trim: Tone, more = 3) =>
  (w: number): Shape[] => {
    const r = w + more;
    return [
      cell(
        lace(
          [
            [-r, -1],
            [0, 3],
            [r, -1],
          ],
          5,
          -6,
        ),
        t,
        t.base,
        1.7,
      ),
      cell(
        lace(
          [
            [-r, 1],
            [0, 5],
            [r, 1],
          ],
          5,
          6,
        ),
        t,
        t.base,
        1.7,
      ),
      stroke(`M${-r} 0Q0 5 ${r} 0`, trim.ink, 5.4),
      stroke(`M${-r} 0Q0 5 ${r} 0`, trim.base, 3.2),
    ];
  };
export const cuff =
  (t: Tone, trim: Tone, h = 11, more = 3) =>
  (w: number): Shape[] => {
    const r = w + more;
    return [
      ...cel(
        `M${-r} ${-h / 2}Q0 ${-h / 2 + 5} ${r} ${-h / 2}L${r - 1} ${h / 2}Q0 ${h / 2 + 5} ${-r + 1} ${h / 2}Z`,
        t,
        [path(`M${r * 0.2} -30H60V30H${r * 0.2}Z`, { fill: t.shade, opacity: 0.6 })],
        1.9,
      ),
      stroke(`M${-r + 1} ${h / 2 - 3}Q0 ${h / 2 + 2} ${r - 1} ${h / 2 - 3}`, trim.base, 2.4),
    ];
  };

/* ---------- 袖子 ---------- */

/** 泡泡袖：肩膀在 (0, 0)、往下 */
export function puff(t: Tone, trim: Tone, k = 1): Shape[] {
  return [
    group(
      [
        ...cel(
          'M-13 -13C-27 -8 -30 14 -16 25C-6 29 6 29 16 25C30 14 27 -8 13 -13C5 -17 -5 -17 -13 -13Z',
          t,
          [
            path('M4 -18C16 -4 16 12 8 30H36V-18Z', { fill: t.shade, opacity: 0.8 }),
            path('M-18 -4C-20 6 -16 14 -12 18C-14 8 -14 0 -10 -8Z', {
              fill: t.light,
              opacity: 0.8,
            }),
          ],
          2.1,
        ),
        stroke('M-7 24C-9 16 -9 9 -6 2M1 25C2 17 3 10 1 3M9 24C12 17 13 11 11 5', t.ink, 1.6, 0.6),
        ...cel(
          'M-15 22Q0 29 15 22L14 30Q0 36 -14 30Z',
          trim,
          [path('M3 10H30V40H3Z', { fill: trim.shade, opacity: 0.7 })],
          1.9,
        ),
      ],
      { scale: k },
    ),
  ];
}
const shoulderAt = (l: LimbPose, items: Shape[], side: 1 | -1): Shape => {
  const [[x0, y0], [x1, y1]] = l.pts;
  /* 袖子蓋住肩膀，只跟著手臂轉八成 */
  return group(items, {
    x: x0 - side * 1.5,
    y: y0 - 2,
    rotate: ((Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI - 90) * 0.8,
    mirror: side < 0,
  });
};

/** 背後的大蝴蝶結與飄帶 */
function bigBow(t: Tone, sway: number, scale = 1.4): Shape[] {
  const s = sway;
  return [
    ...streamer(
      [
        [-10, -55],
        [-46, -11],
        [-66, 38],
        [-104 + s, 77],
        [-112 + s, 115],
      ],
      9,
      17,
      t,
      true,
    ),
    ...streamer(
      [
        [10, -55],
        [54, -12],
        [84, 29],
        [126 + s, 58],
        [146 + s * 1.4, 94],
      ],
      9,
      17,
      t,
      true,
    ),
    ...streamer(
      [
        [6, -55],
        [40, 0],
        [60, 53],
        [94 + s, 96],
      ],
      8,
      14,
      t,
    ),
    group(ribbon(t), { y: -58, scale: scale * 1.05 }),
  ];
}

/** 領子只到胸口：胸口以下的手臂都在領子前面 */
const BELOW_COLLAR = 'M-120 -99H140V0H-120Z';
/** 披肩蓋住上臂，前臂從披肩下面伸出來 */
const BELOW_CAPE = 'M-60 -106H20L34 -96H90V0H-60Z';

/** 裙子要接上多寬的腰、裙長與裙寬是原本的幾倍 */
export interface SkirtFit {
  waist: number;
  long: number;
  wide: number;
}
export function dressShapes(id: DressId, f: Fabric, pose: Pose, fit: SkirtFit): DressShapes {
  const { main, sub, white, gold, deep } = f;
  const s = pose.sway;
  const waist = [0, -64, fit.waist] as const;
  const tier = (k: Skirt, ...rest: [Tone, Parameters<typeof layer>[2]?]): Shape[] => {
    const [x, y, half, drop] = k.hem;
    return layer({ ...k, hem: [x, -64 + (y + 64) * fit.long, half * fit.wide, drop] }, ...rest);
  };
  const skinLeg = (l: LimbPose): Shape[] => [...limbCel(l, 'leg', FLESH), knee(l)];
  const skinArm = (l: LimbPose): Shape[] => limbCel(l, 'arm', FLESH);
  /* 手套的手比皮膚後畫 */
  const glove = (
    l: LimbPose,
    side: 1 | -1,
    hand: Parameters<typeof handAt>[1],
    from: number,
    t: Tone,
    top: (w: number) => Shape[],
  ): Shape[] => [
    ...limbCel(l, 'arm', t, from, 1, 1.4),
    ring(l, 'arm', from, top),
    handAt(l, hand, t, side < 0),
  ];
  const buttons = (x: number, ys: readonly number[]): Shape[] =>
    ys.flatMap((y) => [circle(x, y, 3, { fill: gold.base, stroke: gold.ink, width: 1.3 })]);
  const chestBow = (y: number, k: number, t = sub): Shape[] => [
    ...streamer(
      [
        [-3, y + 4],
        [-9, y + 15],
        [-8, y + 27],
        [-15, y + 38],
      ],
      3,
      6,
      t,
      true,
    ),
    ...streamer(
      [
        [3, y + 4],
        [10, y + 14],
        [10, y + 25],
        [18, y + 34],
      ],
      3,
      6,
      t,
    ),
    group(ribbon(t), { y, scale: k }),
    ...jewel(f, 0, y, 5.4),
  ];
  switch (id) {
    /* 甜美蓬裙：三層、泡泡袖、背後大蝴蝶結 */
    case 'frill':
      return {
        hand: white,
        over: BELOW_COLLAR,
        back: bigBow(sub, s),
        leg: (l, side) => [
          ...skinLeg(l),
          ...limbCel(l, 'leg', white, 0.55, 1, 1),
          ring(l, 'leg', 0.55, frillRing(white, sub)),
          shoeAt(l, side, shoe(main, sub, true)),
        ],
        skirt: [
          ...tier({ waist, hem: [s * 0.9, 40, 98, 18], folds: 9, wave: 7, puff: 0.45 }, white, {
            lace: [white, 26, 7],
          }),
          ...tier({ waist, hem: [s * 0.7, 20, 93, 17], folds: 8, wave: 7, puff: 0.45 }, sub, {
            lace: [white, 24, 6],
          }),
          ...tier({ waist, hem: [s * 0.5, -4, 84, 17], folds: 7, wave: 8, puff: 0.42 }, main, {
            lace: [white, 22, 6],
            trims: [[0.12, gold.base, 3]],
          }),
        ],
        torso: [
          ...cel(BODICE, main, [
            sideShade(main),
            path('M-15 -150H15C15 -110 9 -90 8 -44H-8C-9 -90 -15 -110 -15 -150Z', {
              fill: white.base,
              stroke: main.ink,
              width: 1.8,
            }),
            path('M4 -150H15C15 -110 9 -90 8 -44H3Z', { fill: white.shade, opacity: 0.7 }),
          ]),
          ...buttons(0, [-92, -82, -72]),
          ...belt(sub),
          ...badge(f, 0, -59, 14),
        ],
        arm: (l, side, hand) => [
          ...skinArm(l),
          ...glove(l, side, hand, 0.72, white, frillRing(white, sub, 2)),
          shoulderAt(l, puff({ ...main, base: mix(main.base, '#ffffff', 0.12) }, sub, 0.84), side),
        ],
        collar: [
          cell(
            lace(
              [
                [-21, -141],
                [-12, -133],
                [0, -130],
                [12, -133],
                [21, -141],
              ],
              7,
              8,
            ),
            white,
            white.base,
            1.8,
          ),
          ...chestBow(-119, 0.42),
        ],
      };
    /* 騎士：立領、肩甲、前面開的長外裙、長靴 */
    case 'knight': {
      const flap = (side: 1 | -1): Shape[] => {
        const o = side > 0 ? s * 1.6 : s * 0.5;
        const m = side;
        const d = `M${m * 6} -61C${m * 30} -45.8 ${m * 62 + o * 0.92} 1.4 ${m * 70 + o} 30.2C${m * 76 + o} 53 ${m * 74 + o * 1.3} 72.8 ${m * 66 + o * 1.5} 92.6C${m * 92 + o * 1.5} 88 ${m * 116 + o * 1.4} 74.3 ${m * 128 + o * 1.3} 54.6C${m * 116 + o} 15 ${m * 72 + o * 0.5} -30.6 ${m * 24} -66Z`;
        return cel(d, main, [
          path(
            `M${m * 24} -66C${m * 60} -23 ${m * 86 + o} 22.6 ${m * 92 + o * 1.4} 91L${m * 150 + o} 83.4V-70Z`,
            { fill: main.shade, opacity: 0.75 },
          ),
          stroke(d, gold.ink, 11),
          stroke(d, gold.base, 8.5),
        ]);
      };
      return {
        hand: main,
        over: BELOW_COLLAR,
        back: [
          ...cel(
            `M-30 -128C-60 -61 -76 15 ${-92 + s} 98.6C${-72 + s} 116.9 ${-54 + s} 92.6 ${-34 + s} 104.7C${-14 + s} 118.4 ${10 + s} 95.6 ${34 + s} 106.2C${60 + s} 116.9 ${88 + s * 2} 100.2 ${116 + s * 2} 91C92 15 66 -61 30 -128Z`,
            { ...sub, base: mix(sub.shade, main.base, 0.42) },
            [
              path(
                `M-20 -128C-34 -30.6 -40 45.4 -34 121.4M20 -128C40 -30.6 60 45.4 ${66 + s} 121.4`,
                {
                  stroke: sub.ink,
                  width: 2,
                  opacity: 0.4,
                },
              ),
            ],
          ),
        ],
        leg: (l, side) => [
          ...skinLeg(l),
          ...limbCel(l, 'leg', main, 0.44, 1, 2.2),
          ring(l, 'leg', 0.47, cuff(white, gold, 14, 4)),
          ring(l, 'leg', 0.55, () => badge(f, 0, 0, 13)),
          shoeAt(l, side, shoe(main, gold, true, true)),
        ],
        skirt: [
          ...tier({ waist, hem: [s * 0.6, 20, 74, 13], folds: 9, wave: 5, puff: 0.5 }, white, {
            trims: [
              [0.1, sub.base, 4],
              [0.2, main.base, 2],
            ],
          }),
          ...flap(-1),
          ...flap(1),
          ...cel(`M-13 -62H13L${17 + s * 0.3} 0L${s * 0.4} 18L${-15 + s * 0.3} 0Z`, sub, [
            path('M3 -70H40V40H3Z', { fill: sub.shade, opacity: 0.6 }),
            stroke(
              `M-10 -62L${-12 + s * 0.3} -1L${s * 0.4} 13L${14 + s * 0.3} -1L10 -62`,
              gold.base,
              2.4,
            ),
          ]),
          charm(f.charm, s * 0.25, -9, 19, { fill: main.base }),
        ],
        torso: [
          ...cel(JACKET, main, [
            sideShade(main),
            path('M-20 -142C-17 -116 -12 -90 -10 -62L0 -46L10 -62C12 -90 17 -116 20 -142Z', {
              fill: white.base,
              stroke: gold.base,
              width: 4,
            }),
            path('M3 -142H20C17 -116 12 -90 10 -62L0 -46Z', { fill: white.shade, opacity: 0.6 }),
            stroke('M0 -54V-39', main.ink, 1.6, 0.6),
            stroke('M-38 -38C-26 -29 -11 -31 0 -43C11 -31 26 -29 38 -38', gold.base, 3),
          ]),
          stroke('M-10 -101H10M-9 -90H9M-8 -79H8', gold.base, 2.4),
          ...both([...buttons(13, [-101]), ...buttons(11.5, [-90]), ...buttons(10.4, [-79])]),
          ...belt(deep, -64, 11),
          ...cel(
            'M-6.5 -67H6.5V-53H-6.5Z',
            gold,
            [path('M1 -80H20V-40H1Z', { fill: gold.shade })],
            1.6,
          ),
        ],
        arm: (l, side, hand) => [
          ...limbCel(l, 'arm', white, 0, 1, 2),
          ...glove(l, side, hand, 0.62, main, cuff(main, gold, 12, 4)),
          shoulderAt(
            l,
            [
              ...cel(
                'M-17 -10C-24 0 -23 14 -17 22C-6 17 8 17 18 22C24 12 23 0 15 -10C6 -17 -8 -17 -17 -10Z',
                main,
                [path('M4 -20C14 -4 14 10 10 30H40V-20Z', { fill: main.shade, opacity: 0.8 })],
              ),
              stroke('M-16.5 19C-6 14 8 14 17.5 19', gold.ink, 5.6),
              stroke('M-16.5 19C-6 14 8 14 17.5 19', gold.base, 3.4),
              circle(-1, 0, 4.4, { fill: gold.base, stroke: gold.ink, width: 1.4 }),
            ],
            side,
          ),
        ],
        collar: [
          ...both(
            cel(
              'M2 -150L17 -157C21 -148 23 -140 23 -133L6 -128Z',
              main,
              [
                path('M12 -160H40V-120H16Z', { fill: main.shade, opacity: 0.7 }),
                stroke('M17 -157C21 -148 23 -140 23 -133', gold.base, 4),
              ],
              2,
            ),
          ),
          cell(
            'M-8 -130C-15 -118 -14 -110 -17 -100C-10 -103 -6 -101 0 -95C6 -101 10 -103 17 -100C14 -110 15 -118 8 -130Z',
            white,
            white.base,
            1.9,
          ),
          stroke(
            'M-4 -126C-6 -118 -7 -112 -7 -105M4 -126C6 -118 7 -112 7 -105M0 -126V-101',
            white.ink,
            1.4,
            0.5,
          ),
          ...jewel(f, 0, -132, 6.6),
        ],
      };
    }
    /* 水手：大水手領、百褶裙、短靴有翅膀 */
    case 'sailor':
      return {
        hand: white,
        over: BELOW_COLLAR,
        back: [
          ...streamer(
            [
              [-16, -61],
              [-52, -23],
              [-62, 18],
              [-92 + s, 52],
            ],
            7,
            13,
            sub,
            true,
          ),
          ...streamer(
            [
              [16, -61],
              [60, -26],
              [86, 7],
              [122 + s, 30],
            ],
            7,
            13,
            sub,
            true,
          ),
          group(ribbon(sub), { y: -60, scale: 1.35 }),
        ],
        leg: (l, side) => {
          const wing =
            'M4 -8C14 -26 32 -32 46 -30C42 -24 36 -20 30 -18C36 -17 40 -18 43 -20C38 -10 28 -6 20 -6C24 -4 28 -4 32 -5C26 2 14 4 4 2Z';
          return [
            ...skinLeg(l),
            ...(side > 0 ? [ring(l, 'leg', 0.36, frillRing(white, main, 1))] : []),
            ...limbCel(l, 'leg', white, 0.7, 1, 1.4),
            ...limbCel(l, 'leg', main, 0.8, 1, 2.4),
            ring(l, 'leg', 0.8, cuff(main, gold, 9, 4)),
            shoeAt(l, side, [
              ...shoe(main, white, false, true),
              group(
                cel(
                  wing,
                  white,
                  [path('M4 -4C20 -6 34 -14 46 -26V10H4Z', { fill: white.shade, opacity: 0.6 })],
                  1.8,
                ),
                { x: 4, y: -4 },
              ),
            ]),
          ];
        },
        skirt: [
          ...tier({ waist, hem: [s * 0.8, 24, 88, 15], folds: 11, wave: 4.5, puff: 0.35 }, main, {
            trims: [
              [0.09, white.base, 4],
              [0.2, white.base, 2.2],
            ],
          }),
        ],
        torso: [
          ...cel(BODICE, white, [
            sideShade(white),
            stroke('M-22 -128Q0 -110 22 -128', main.base, 3),
            stroke('M0 -112V-50', white.ink, 1.4, 0.4),
          ]),
          ...cel('M-26 -69Q0 -58 26 -69L28 -55Q0 -44 -28 -55Z', main, [
            path('M4 -80H40V-30H4Z', { fill: main.shade, opacity: 0.7 }),
            stroke('M-28 -57.5Q0 -46.5 28 -57.5', gold.base, 2.6),
          ]),
        ],
        arm: (l, side, hand) => [
          ...skinArm(l),
          ...glove(l, side, hand, 0.8, white, cuff(main, white, 9, 2.4)),
          shoulderAt(l, puff(white, main, 0.82), side),
        ],
        collar: [
          ...both(
            cel(
              'M11 -147C24 -145 35 -139 40 -130C41 -119 36 -111 27 -107C17 -103 8 -101 0 -95C4 -110 9 -128 11 -147Z',
              main,
              [
                path('M27 -150H60V-88H10C24 -104 31 -122 27 -150Z', {
                  fill: main.shade,
                  opacity: 0.7,
                }),
                stroke(
                  'M36 -129C36.5 -119 32 -114 25 -111C17 -108 11 -106 5 -102',
                  white.base,
                  2.6,
                ),
              ],
            ),
          ),
          ...chestBow(-95, 0.46),
        ],
      };
    /* 洋裝：束腰、喇叭袖、三層長裙、蕾絲 */
    case 'gothic':
      return {
        hand: FLESH,
        over: BELOW_COLLAR,
        back: bigBow(sub, s, 1.15),
        leg: (l, side) => {
          const lace2 = 'M-6 -26L6 -20M6 -26L-6 -20M-6 -16L6 -10M6 -16L-6 -10M-6 -6L6 0M6 -6L-6 0';
          return [
            ...limbCel(l, 'leg', deep),
            ...limbCel(l, 'leg', main, 0.68, 1, 2),
            ring(l, 'leg', 0.68, frillRing(white, main, 3)),
            shoeAt(l, side, [...shoe(main, gold, false, true), stroke(lace2, gold.base, 1.8)]),
          ];
        },
        skirt: [
          ...tier({ waist, hem: [s, 58, 108, 19], folds: 9, wave: 7, puff: 0.35 }, deep, {
            lace: [white, 28, 8],
          }),
          ...tier({ waist, hem: [s * 0.8, 29, 100, 18], folds: 8, wave: 7, puff: 0.38 }, sub, {
            lace: [white, 26, 6],
            trims: [[0.12, main.base, 3]],
          }),
          ...tier({ waist, hem: [s * 0.5, -4, 86, 16], folds: 7, wave: 8, puff: 0.4 }, main, {
            lace: [white, 22, 6],
            trims: [[0.12, gold.base, 2.6]],
          }),
          ...both([group(ribbon(sub, gold), { x: 53, y: -2, scale: 0.36, rotate: 16 })]),
        ],
        torso: [
          ...cel(BODICE_HIGH, main, [sideShade(main)]),
          ...cel(
            'M-31.5 -100C-22 -108 -9 -107 0 -98C9 -107 22 -108 31.5 -100C30.5 -89 25.5 -81 25.5 -70L28 -56C16 -50 8 -49 0 -42C-8 -49 -16 -50 -28 -56L-25.5 -70C-25.5 -81 -30.5 -89 -31.5 -100Z',
            deep,
            [
              path('M8 -120C16 -96 8 -70 12 -30H60V-120Z', { fill: deep.shade, opacity: 0.8 }),
              stroke(
                'M-18 -110C-16 -90 -11 -72 -13 -40M18 -110C16 -90 11 -72 13 -40',
                deep.ink,
                1.8,
                0.8,
              ),
            ],
          ),
          stroke(
            'M-6 -92L6 -85M6 -92L-6 -85M-6 -81L6 -74M6 -81L-6 -74M-6 -70L6 -63M6 -70L-6 -63',
            gold.base,
            2,
          ),
        ],
        arm: (l, side, hand) => {
          const bell = widths([11, 11.5, 11, 12, 16, 24]);
          const p = l.pts;
          const end: Pt = [
            p[2][0] + (p[1][0] - p[2][0]) * 0.08,
            p[2][1] + (p[1][1] - p[2][1]) * 0.08,
          ];
          const line = jointed([p[0], p[1], end], 10, 0.2);
          const d = limbShape(line, bell, (t) => -bell(t));
          const [ax, ay] = [end[0] - p[1][0], end[1] - p[1][1]];
          const turn = (Math.atan2(ay, ax) * 180) / Math.PI - 90;
          return [
            ...limbCel(l, 'arm', white, 0.6, 1, 0),
            handAt(l, hand, FLESH, side < 0),
            group(
              [
                cell(
                  lace(
                    [
                      [-27, 0],
                      [0, 5],
                      [27, 0],
                    ],
                    7,
                    9,
                  ),
                  white,
                  white.base,
                  1.8,
                ),
                path('M-26 0Q0 -8 26 0Q0 9 -26 0Z', {
                  fill: deep.shade,
                  stroke: main.ink,
                  width: 1.8,
                }),
              ],
              { x: end[0], y: end[1], rotate: turn },
            ),
            ...cel(d, main, [
              path(
                strip(
                  line,
                  (t) => -bell(t) * 0.35,
                  (t) => -bell(t) * 1.1,
                ),
                { fill: main.shade, opacity: 0.8 },
              ),
            ]),
            shoulderAt(l, puff(main, gold, 0.78), side),
          ];
        },
        collar: [
          cell('M-13 -160Q0 -153 13 -160L16 -138Q0 -130 -16 -138Z', main),
          stroke('M-13 -157Q0 -150 13 -157', gold.base, 2.6),
          cell(
            lace(
              [
                [-20, -138],
                [-8, -130],
                [0, -128],
                [8, -130],
                [20, -138],
              ],
              5,
              9,
            ),
            white,
            white.base,
            1.8,
          ),
          ...chestBow(-127, 0.4),
        ],
      };
    /* 披肩：短披肩、白色前片的長裙、裙擺有象徵 */
    case 'mage':
      return {
        hand: FLESH,
        over: BELOW_CAPE,
        back: [
          ...streamer(
            [
              [-14, -61],
              [-50, 0],
              [-74, 53],
              [-112 + s, 99],
            ],
            8,
            15,
            sub,
            true,
          ),
          ...streamer(
            [
              [14, -61],
              [64, -8],
              [96, 38],
              [140 + s, 74],
            ],
            8,
            15,
            sub,
            true,
          ),
        ],
        leg: (l, side) => [
          ...limbCel(l, 'leg', white, 0, 1, 0.6),
          ...limbCel(l, 'leg', deep, 0.72, 1, 2),
          ring(l, 'leg', 0.72, cuff(sub, gold, 9, 4)),
          shoeAt(l, side, shoe(deep, gold, true, true)),
        ],
        skirt: [
          ...tier({ waist, hem: [s, 62, 100, 18], folds: 8, wave: 7, puff: 0.3 }, main, {
            lace: [white, 24, 7],
            trims: [
              [0.07, gold.base, 4],
              [0.14, gold.base, 1.8],
            ],
            extra: [
              path(
                `M-8 -70C-14 -10 ${-30 + s} 50 ${-40 + s} 130H${40 + s}C${30 + s} 50 14 -10 8 -70Z`,
                { fill: white.base, stroke: gold.base, width: 4 },
              ),
              ...[
                [-56, 32, 19],
                [56, 32, 19],
              ].map(([x, y, k]) => charm(f.charm, x! + s, y!, k!, { fill: sub.base })),
            ],
          }),
          ...badge(f, s * 0.6, 20, 24),
        ],
        torso: [
          ...cel(BODICE_HIGH, main, [
            sideShade(main),
            seams(main, 20),
            path('M-10 -150H10L8 -40H-8Z', { fill: white.base, stroke: gold.base, width: 3 }),
          ]),
          ...belt(gold, -64, 8),
        ],
        arm: (l, side, hand) => [
          ...limbCel(l, 'arm', white, 0, 1, widths([4, 4, 4, 5, 6, 8])),
          ring(l, 'arm', 0.93, cuff(main, gold, 11, 6)),
          handAt(l, hand, FLESH, side < 0),
        ],
        collar: [
          ...cel(
            'M-17 -147C-38 -141 -53 -124 -58 -103C-48 -96 -39 -99 -30 -94C-21 -89 -11 -93 0 -87C11 -93 21 -89 30 -94C39 -99 48 -96 58 -103C53 -124 38 -141 17 -147C8 -139 -8 -139 -17 -147Z',
            main,
            [
              path(
                'M16 -150C32 -124 27 -106 21 -80H80V-150ZM-80 -150H-36C-46 -124 -47 -108 -49 -80H-80Z',
                { fill: main.shade, opacity: 0.75 },
              ),
              stroke(
                'M-58 -107C-48 -100 -39 -103 -30 -98C-21 -93 -11 -97 0 -91C11 -97 21 -93 30 -98C39 -103 48 -100 58 -107',
                gold.base,
                3.4,
              ),
            ],
          ),
          stroke(
            'M-31 -138C-39 -124 -40 -112 -39 -101M31 -138C39 -124 40 -112 39 -101',
            main.ink,
            1.7,
            0.55,
          ),
          cell('M-17 -149Q0 -139 17 -149L21 -138Q0 -126 -21 -138Z', white, white.base, 1.9),
          ...chestBow(-127, 0.42),
        ],
      };
  }
}

import { PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  fitSize,
  linear,
  mix,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  text,
} from '@/core/vector/kit';
import type { CardsDoc } from './model';
import { type Card, type Deal, parseCards, RANKS, rankOf, type Suit, suitOf } from './rules';
import { handNote, nameOf, winners } from './strings';

/** 6.3 × 8.8 公分，1 公釐 = 10 */
export const [CW, CH] = [630, 880];
const mid = { anchor: 'middle' } as const;
const MARK: Record<Suit, string> = {
  H: 'M0 44C-16 24 -46 6 -46 -17C-46 -35 -33 -44 -21 -44C-11 -44 -3 -38 0 -29C3 -38 11 -44 21 -44C33 -44 46 -35 46 -17C46 6 16 24 0 44Z',
  D: 'M0 -50Q14 -22 36 0Q14 22 0 50Q-14 22 -36 0Q-14 -22 0 -50Z',
  S: 'M0 -48C14 -26 45 -8 45 15C45 30 34 38 23 38C15 38 8 34 4 28C5 38 9 44 16 48H-16C-9 44 -5 38 -4 28C-8 34 -15 38 -23 38C-34 38 -45 30 -45 15C-45 -8 -14 -26 0 -48Z',
  C: 'M0 -48C13 -48 23 -38 23 -26C23 -18 19 -11 13 -7C17 -10 22 -11 26 -11C38 -11 47 -2 47 11C47 24 38 33 26 33C16 33 8 28 4 20C5 34 9 43 17 48H-17C-9 43 -5 34 -4 20C-8 28 -16 33 -26 33C-38 33 -47 24 -47 11C-47 -2 -38 -11 -26 -11C-22 -11 -17 -10 -13 -7C-19 -11 -23 -18 -23 -26C-23 -38 -13 -48 0 -48Z',
};
const suitMark = (
  s: Suit,
  x: number,
  y: number,
  size: number,
  fill: string,
  flip = false,
): Shape => ({
  type: 'group',
  x,
  y,
  scale: size / 100,
  rotate: flip ? 180 : 0,
  items: [path(MARK[s], { fill })],
});
const colorOf = (d: CardsDoc, s: Suit) => (s === 'H' || s === 'D' ? d.red : d.black);
/** 點數的位置：欄（-1、0、1）與列（0～1） */
const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  2: [
    [0, 0],
    [0, 1],
  ],
  3: [
    [0, 0],
    [0, 0.5],
    [0, 1],
  ],
  4: [
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, 0],
    [1, 0],
    [0, 0.5],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, 0],
    [1, 0],
    [-1, 0.5],
    [1, 0.5],
    [-1, 1],
    [1, 1],
  ],
  7: [
    [-1, 0],
    [1, 0],
    [0, 0.25],
    [-1, 0.5],
    [1, 0.5],
    [-1, 1],
    [1, 1],
  ],
  8: [
    [-1, 0],
    [1, 0],
    [0, 0.25],
    [-1, 0.5],
    [1, 0.5],
    [0, 0.75],
    [-1, 1],
    [1, 1],
  ],
  9: [
    [-1, 0],
    [1, 0],
    [-1, 0.333],
    [1, 0.333],
    [0, 0.5],
    [-1, 0.667],
    [1, 0.667],
    [-1, 1],
    [1, 1],
  ],
  10: [
    [-1, 0],
    [1, 0],
    [0, 0.167],
    [-1, 0.333],
    [1, 0.333],
    [-1, 0.667],
    [1, 0.667],
    [0, 0.833],
    [-1, 1],
    [1, 1],
  ],
};
const outline = (w: number, h: number, r: number) =>
  `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
const index = (d: CardsDoc, rank: string, s: Suit): Shape[] => {
  const c = colorOf(d, s);
  const one: Shape[] = [
    text(rank, 60, 74, rank === '10' ? 78 : 88, {
      ...mid,
      weight: 700,
      fill: c,
      family: PICTURE_SERIF,
    }),
    suitMark(s, 60, 152, 62, c),
  ];
  return [...one, { type: 'group', x: CW, y: CH, rotate: 180, items: one }];
};
/** 人頭牌的上半身（中心在 (0, 0)，往上長到 -300） */
function court(d: CardsDoc, s: Suit, rank: number): Shape[] {
  const main = colorOf(d, s);
  const gold = '#e0ad3a';
  const other = s === 'H' || s === 'D' ? '#2c4a86' : '#b8322c';
  const skin = '#f3d9ba';
  const ink = '#1c1a1e';
  const p = { stroke: ink, width: 4, join: 'round', cap: 'round' } as const;
  const hair = rank === 13 ? '#c9c4bb' : rank === 12 ? '#7a4a22' : '#d9a441';
  const robe = polygon([
    [-176, 4],
    [-160, -74],
    [-96, -112],
    [0, -92],
    [96, -112],
    [160, -74],
    [176, 4],
  ]);
  const items: Shape[] = [
    /* 後面的頭髮 */
    ...(rank === 12
      ? [
          path(
            'M-66 -196C-84 -150 -92 -112 -104 -88C-60 -76 60 -76 104 -88C92 -112 84 -150 66 -196Z',
            { fill: hair, ...p },
          ),
        ]
      : [
          path(`M-60 -200C-76 -168 -78 -140 -66 -120H66C78 -140 76 -168 60 -200Z`, {
            fill: hair,
            ...p,
          }),
        ]),
    path(robe, { fill: main, ...p }),
    /* 袍子的花紋 */
    {
      type: 'group',
      clip: robe,
      items: [
        ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) =>
          path(
            polygon([
              [i * 44 - 11, 10],
              [i * 44, -8],
              [i * 44 + 11, 10],
              [i * 44, 28],
            ]),
            { fill: gold },
          ),
        ),
        ...[-3.5, -2.5, -1.5, 1.5, 2.5, 3.5].map((i) => circle(i * 44, -34, 7, { fill: gold })),
        path(
          polygon([
            [-58, -110],
            [0, 12],
            [58, -110],
          ]),
          { fill: other, ...p },
        ),
        path('M-34 -84L0 -16L34 -84', { stroke: gold, width: 7 }),
      ],
    },
    path('M-96 -112Q0 -60 96 -112L84 -128Q0 -84 -84 -128Z', {
      fill: rank === 11 ? other : '#fdf8ea',
      ...p,
    }),
    ...(rank === 11
      ? []
      : [-60, -30, 0, 30, 60].map((x) => circle(x, -93 + Math.abs(x) * -0.18, 4, { fill: ink }))),
    /* 臉 */
    path('M-46 -196Q-50 -128 0 -104Q50 -128 46 -196Q0 -222 -46 -196Z', { fill: skin, ...p }),
    path('M-28 -174q10 -7 20 0M8 -174q10 -7 20 0', { stroke: ink, width: 4, cap: 'round' }),
    circle(-18, -163, 4.6, { fill: ink }),
    circle(18, -163, 4.6, { fill: ink }),
    path('M0 -162l-5 20h9', { stroke: ink, width: 3.4, join: 'round', cap: 'round' }),
    path('M-9 -126q9 5 18 0', { stroke: '#a8322a', width: 5, cap: 'round' }),
    ...(rank === 13
      ? [
          path(
            'M-46 -160Q-44 -104 -30 -88Q-14 -98 0 -82Q14 -98 30 -88Q44 -104 46 -160Q38 -138 20 -140Q0 -130 -20 -140Q-38 -138 -46 -160Z',
            { fill: hair, ...p },
          ),
          path('M-10 -122q10 6 20 0', { stroke: '#a8322a', width: 5, cap: 'round' }),
        ]
      : []),
    ...(rank === 12
      ? [
          path(
            'M-48 -198Q-44 -178 -52 -156Q-58 -180 -48 -198ZM48 -198Q44 -178 52 -156Q58 -180 48 -198Z',
            { fill: hair, ...p },
          ),
          circle(-26, -140, 6, { fill: '#e79a86', opacity: 0.8 }),
          circle(26, -140, 6, { fill: '#e79a86', opacity: 0.8 }),
        ]
      : []),
    /* 頭上 */
    ...(rank === 13
      ? [
          path('M-58 -194L-74 -262L-38 -232L0 -278L38 -232L74 -262L58 -194Q0 -214 -58 -194Z', {
            fill: gold,
            ...p,
          }),
          ...[
            [-74, -266],
            [0, -284],
            [74, -266],
          ].map(([x, y]) => circle(x!, y!, 9, { fill: other, ...p })),
          path('M-56 -204Q0 -224 56 -204', { stroke: other, width: 8 }),
        ]
      : rank === 12
        ? [
            path(
              'M-54 -194Q-64 -230 -46 -248Q-34 -228 -22 -254Q-10 -234 0 -262Q10 -234 22 -254Q34 -228 46 -248Q64 -230 54 -194Q0 -216 -54 -194Z',
              { fill: gold, ...p },
            ),
            ...[-34, 0, 34].map((x) =>
              circle(x, -216 - (x ? 0 : 5), 7, { fill: main, ...p, width: 3 }),
            ),
          ]
        : [
            path('M-66 -192Q-70 -246 0 -248Q70 -246 66 -192Q0 -214 -66 -192Z', {
              fill: main,
              ...p,
            }),
            path('M-68 -188Q0 -216 68 -188L66 -206Q0 -232 -66 -206Z', { fill: gold, ...p }),
            path('M44 -226Q92 -260 104 -296Q70 -288 48 -262Q38 -246 44 -226Z', {
              fill: '#fdf8ea',
              ...p,
            }),
            path('M46 -230Q74 -258 98 -290', { stroke: ink, width: 3 }),
          ]),
    /* 手上拿的 */
    ...(rank === 13
      ? [
          path('M-138 -270L-128 -292L-118 -270V-70H-138Z', { fill: '#dfe3e8', ...p }),
          path('M-168 -74H-88V-60H-168Z', { fill: gold, ...p }),
          rect(-136, -60, 16, 44, { fill: other, ...p }),
        ]
      : rank === 12
        ? [
            path('M130 -30Q134 -90 124 -134', { stroke: '#2f6b3f', width: 7, cap: 'round' }),
            path('M129 -84q26 -10 30 -30q-26 4 -30 30Z', { fill: '#2f6b3f', ...p, width: 3 }),
            ...[0, 72, 144, 216, 288].map((a) => {
              const [x, y] = [
                124 + Math.cos((a * Math.PI) / 180) * 17,
                -156 + Math.sin((a * Math.PI) / 180) * 17,
              ];
              return circle(x, y, 14, {
                fill: main === d.red ? '#f2b7b0' : '#fdf8ea',
                ...p,
                width: 3,
              });
            }),
            circle(124, -156, 9, { fill: gold, ...p, width: 3 }),
          ]
        : [
            rect(-136, -262, 11, 250, { fill: '#8a5a30', ...p }),
            path('M-130 -300L-116 -258H-144ZM-125 -250Q-84 -262 -80 -226Q-84 -192 -125 -204Z', {
              fill: '#dfe3e8',
              ...p,
            }),
          ]),
    circle(rank === 12 ? 128 : -129, -46, 15, { fill: skin, ...p }),
  ];
  return items;
}
function jokerArt(d: CardsDoc, big: boolean): Shape[] {
  const main = big ? d.red : d.black;
  const gold = '#e0ad3a';
  const ink = '#1c1a1e';
  const p = { stroke: ink, width: 5, join: 'round' } as const;
  return [
    {
      type: 'group',
      x: CW / 2,
      y: CH / 2 + 30,
      scale: 1.12,
      items: [
        path(
          'M-96 -46C-190 -100 -196 -196 -150 -232C-124 -176 -70 -190 -40 -150C-34 -206 -14 -240 0 -262C14 -240 34 -206 40 -150C70 -190 124 -176 150 -232C196 -196 190 -100 96 -46Z',
          { fill: main, ...p },
        ),
        path('M-40 -150C-34 -206 -14 -240 0 -262C14 -240 34 -206 40 -150L30 -52H-30Z', {
          fill: gold,
          ...p,
        }),
        ...[
          [-150, -236],
          [0, -268],
          [150, -236],
        ].map(([x, y]) => circle(x!, y!, 19, { fill: gold, ...p })),
        path('M-92 -52Q-98 86 0 134Q98 86 92 -52Q0 -84 -92 -52Z', { fill: '#fdf6e6', ...p }),
        path('M-98 -58Q0 -96 98 -58L94 -30Q0 -64 -94 -30Z', { fill: gold, ...p }),
        path('M-56 -2q18 -16 36 0M20 -2q18 -16 36 0', { stroke: ink, width: 7, cap: 'round' }),
        path('M-38 -8L-38 44M38 -8L38 44', { stroke: main, width: 9, cap: 'round' }),
        circle(0, 38, 15, { fill: '#c02a2a' }),
        path('M-54 62Q0 122 54 62Q0 84 -54 62Z', { fill: '#7a1a1a', ...p }),
        path('M-120 170L-60 116Q0 160 60 116L120 170L78 190L40 172L0 212L-40 172L-78 190Z', {
          fill: main,
          ...p,
        }),
        ...[
          [-120, 174],
          [0, 216],
          [120, 174],
        ].map(([x, y]) => circle(x!, y!, 13, { fill: gold, ...p })),
      ],
    },
    ...[false, true].map(
      (flip): Shape => ({
        type: 'group',
        x: flip ? CW : 0,
        y: flip ? CH : 0,
        rotate: flip ? 180 : 0,
        items: [...'JOKER'].map((c, i) =>
          text(c, 56, 68 + i * 52, 52, { ...mid, weight: 700, fill: main, family: PICTURE_SERIF }),
        ),
      }),
    ),
  ];
}
/** 一張牌，左上角在 (0, 0) */
export function cardShapes(d: CardsDoc, c: Card): Shape[] {
  if (c === '?') return backShapes(d);
  const k = d.wear / 100;
  const paper = mix(d.paper, '#c9a56a', k * 0.4);
  const s = suitOf(c);
  const r = rankOf(c);
  let face: Shape[];
  if (!s) face = jokerArt(d, c === 'X1');
  else {
    const ink = colorOf(d, s);
    face = index(d, RANKS[r]!, s);
    if (r === 1)
      face.push(
        ...(s === 'S'
          ? [
              circle(CW / 2, CH / 2, 214, { stroke: ink, width: 4 }),
              circle(CW / 2, CH / 2, 200, { stroke: ink, width: 9, dash: [2, 15] }),
              suitMark(s, CW / 2, CH / 2, 300, ink),
              emblem(d.backEmblem, CW / 2, CH / 2 + 22, 116, { fill: paper }),
            ]
          : [suitMark(s, CW / 2, CH / 2, 224, ink)]),
      );
    else if (r <= 10)
      face.push(
        ...PIPS[r]!.map(([x, y]) =>
          suitMark(s, CW / 2 + x * 128, 158 + y * (CH - 316), r > 8 ? 112 : 124, ink, y > 0.5),
        ),
      );
    else {
      const [bx, by, bw, bh] = [118, 92, CW - 236, CH - 184];
      const half: Shape[] = [
        { type: 'group', x: bw / 2, y: bh / 2, scale: 1.09, items: court(d, s, r) },
        /* 拿東西的手在左邊的（國王、侍衛），花色放右邊 */
        suitMark(s, r === 12 ? 50 : bw - 50, 54, 74, ink),
      ];
      face.push(
        {
          type: 'group',
          x: bx,
          y: by,
          clip: `M0 0H${bw}V${bh}H0Z`,
          items: [
            rect(0, 0, bw, bh, { fill: mix(paper, '#f0d9a0', 0.35) }),
            { type: 'group', clip: `M0 0H${bw}V${bh / 2}H0Z`, items: half },
            {
              type: 'group',
              x: bw,
              y: bh,
              rotate: 180,
              clip: `M0 0H${bw}V${bh / 2}H0Z`,
              items: half,
            },
            rect(0, bh / 2 - 3, bw, 6, { fill: '#1c1a1e' }),
          ],
        },
        rect(bx, by, bw, bh, { stroke: colorOf(d, s), width: 5 }),
      );
    }
  }
  return sheet(d, paper, face, c);
}
/** 牌的紙：圓角、邊線、舊的時候有斑點與折角 */
function sheet(d: CardsDoc, paper: string, items: Shape[], seed: string): Shape[] {
  const k = d.wear / 100;
  const r = createRandom(`card-${seed}`);
  return [
    {
      type: 'group',
      clip: outline(CW, CH, 34),
      items: [
        rect(0, 0, CW, CH, { fill: paper }),
        ...(k ? paperGrain(CW, CH, seed, { amount: k * 2 }) : []),
        ...items,
        ...Array.from({ length: Math.round(k * 5) }, (): Shape => {
          const [x, y, a] = [r.range(0, CW), r.range(0, CH), r.range(30, 120)];
          return circle(x, y, a, {
            fill: radial(x, y, a, [0, '#7a542633'], [0.85, '#7a542618'], [1, '#7a542600']),
          });
        }),
        ...(k > 0.35
          ? [
              path(`M0 ${CH * r.range(0.1, 0.3)}L${CW * r.range(0.2, 0.45)} 0`, {
                stroke: '#00000040',
                width: 3,
              }),
            ]
          : []),
      ],
    },
    path(outline(CW, CH, 34), { stroke: mix(paper, '#000000', 0.24), width: 3 }),
  ];
}
export function backShapes(d: CardsDoc): Shape[] {
  const pale = mix(d.back, '#ffffff', 0.86);
  const m = 34;
  const [w, h] = [CW - m * 2, CH - m * 2];
  let net = '';
  for (let i = -h; i < w + h; i += 34) net += `M${i} 0L${i + h} ${h}M${i} ${h}L${i + h} 0`;
  return sheet(
    d,
    mix(d.paper, '#c9a56a', (d.wear / 100) * 0.4),
    [
      {
        type: 'group',
        x: m,
        y: m,
        clip: outline(w, h, 20),
        items: [
          rect(0, 0, w, h, { fill: d.back }),
          path(net, { stroke: pale, width: 2.6, opacity: 0.55 }),
          rect(13, 13, w - 26, h - 26, { stroke: pale, width: 5, radius: 12 }),
          circle(w / 2, h / 2, 158, { fill: d.back, stroke: pale, width: 6 }),
          circle(w / 2, h / 2, 142, { stroke: pale, width: 2.6 }),
          emblem(d.backEmblem, w / 2, h / 2, 186, { fill: pale }),
          ...[
            [62, 62],
            [w - 62, 62],
            [62, h - 62],
            [w - 62, h - 62],
          ].flatMap(([x, y]) => [
            circle(x!, y!, 40, { fill: d.back, stroke: pale, width: 4 }),
            path(
              polygon([
                [x!, y! - 24],
                [x! + 17, y!],
                [x!, y! + 24],
                [x! - 17, y!],
              ]),
              { fill: pale },
            ),
          ]),
        ],
      },
    ],
    'back',
  );
}
const place = (items: Shape[], x: number, y: number, scale: number, rotate = 0): Shape[] => [
  {
    type: 'group',
    x,
    y,
    scale,
    rotate,
    items: [path(outline(CW + 16, CH + 16, 40), { fill: '#000000', opacity: 0.18 })].map(
      (s): Shape => ({ type: 'group', x: -8, y: 2, items: [s] }),
    ),
  },
  { type: 'group', x, y, scale, rotate, items },
];
/** 以牌的中心擺 */
const centered = (items: Shape[], cx: number, cy: number, scale: number, turn: number): Shape[] => {
  const a = (turn * Math.PI) / 180;
  const [dx, dy] = [(-CW / 2) * scale, (-CH / 2) * scale];
  return place(
    items,
    cx + dx * Math.cos(a) - dy * Math.sin(a),
    cy + dx * Math.sin(a) + dy * Math.cos(a),
    scale,
    turn,
  );
};
export const singlePicture = (d: CardsDoc, c: Card): Picture => ({
  width: CW,
  height: CH,
  items: cardShapes(d, c),
});
export const backPicture = (d: CardsDoc): Picture => singlePicture(d, '?');

export function handPicture(d: CardsDoc): Picture {
  const { cards } = parseCards(d.hand);
  const n = cards.length;
  if (!n)
    return {
      width: 900,
      height: 500,
      items: [text('寫幾張牌，像「♠A 紅心10 鬼牌」', 450, 250, 34, { ...mid, fill: '#8a8a8a' })],
    };
  if (d.layout === 'row') {
    const k = 0.62;
    const step = n > 7 ? CW * k * 0.56 : CW * k + 26;
    return {
      width: Math.round(step * (n - 1) + CW * k + 60),
      height: Math.round(CH * k + 60),
      items: cards.flatMap((c, i) => place(cardShapes(d, c), 30 + i * step, 26, k)),
    };
  }
  if (d.layout === 'loose') {
    const r = createRandom(`loose-${d.hand}`);
    const k = 0.56;
    const per = Math.min(n, 5);
    const rows = Math.ceil(n / per);
    return {
      width: Math.round(per * 330 + 240),
      height: rows * 430 + 200,
      items: cards.flatMap((c, i) =>
        centered(
          cardShapes(d, c),
          285 + (i % per) * 330 + r.signed() * 34,
          315 + Math.floor(i / per) * 430 + r.signed() * 34,
          k,
          r.signed() * 24,
        ),
      ),
    };
  }
  /* 扇形：繞著下面一點轉 */
  const k = 0.66;
  const each = Math.min(13, 78 / Math.max(1, n - 1));
  const R = 1180;
  const half = (each * (n - 1)) / 2;
  const at = (i: number) => -half + i * each;
  const pts = cards.map((_, i) => {
    const a = (at(i) * Math.PI) / 180;
    return [Math.sin(a) * R, -Math.cos(a) * R] as const;
  });
  const pad = Math.hypot(CW, CH) * k * 0.5 + 12;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
  return {
    width: Math.round(Math.max(...xs) + pad - x0),
    height: Math.round(Math.max(...ys) + pad - y0),
    items: cards.flatMap((c, i) =>
      centered(cardShapes(d, c), pts[i]![0] - x0, pts[i]![1] - y0, k, at(i)),
    ),
  };
}
/** 牌桌：每個人一格，中間上面是共用的牌 */
export function tablePicture(d: CardsDoc, deal: Deal): Picture {
  const n = deal.hands.length;
  const cols = n > 1 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const cw = 860;
  const k = 0.33;
  const rowH = 420;
  const top = deal.table.length ? 470 : 100;
  const W = cols * cw + 200;
  const H = top + rows * rowH + 90;
  const best = d.hide ? [] : winners(deal);
  const spread = (
    list: readonly Card[],
    cx: number,
    y: number,
    max: number,
    scale: number,
    down: boolean,
  ): Shape[] => {
    const w = CW * scale;
    const step = list.length > 1 ? Math.min(w + 14, (max - w) / (list.length - 1)) : 0;
    const x = cx - (step * (list.length - 1) + w) / 2;
    return list.flatMap((c, i) => place(cardShapes(d, down ? '?' : c), x + i * step, y, scale));
  };
  return {
    width: W,
    height: H,
    items: [
      rect(0, 0, W, H, { fill: linear(0, 0, 0, H, [0, '#6b4226'], [1, '#3f2413']), radius: 90 }),
      rect(36, 36, W - 72, H - 72, { fill: d.felt, radius: 64 }),
      rect(36, 36, W - 72, H - 72, {
        fill: radial(
          W / 2,
          H * 0.42,
          W * 0.7,
          [0, '#ffffff22'],
          [0.6, '#00000000'],
          [1, '#00000055'],
        ),
        radius: 64,
      }),
      rect(66, 66, W - 132, H - 132, { stroke: '#ffffff', width: 3, radius: 44, opacity: 0.25 }),
      ...(deal.table.length ? spread(deal.table, W / 2, 104, W - 240, 0.36, false) : []),
      ...deal.hands.flatMap((h, i): Shape[] => {
        const lone = i === n - 1 && n % 2 === 1;
        const cx = lone ? W / 2 : 100 + cw * ((i % cols) + 0.5);
        const y = top + Math.floor(i / cols) * rowH;
        const down = d.hide && i > 0;
        const note = down
          ? ''
          : handNote(h, deal.table)
              .split('，')[0]!
              .replace(/^二十一點.*/, '');
        const name = nameOf(d.names, i);
        const win = best.includes(i) && n > 1;
        const label = note ? `${name}　${note}` : name;
        return [
          text(label, cx, y + 30, fitSize(label, 40, cw - 80), {
            ...mid,
            weight: 700,
            fill: win ? '#ffd97a' : '#f6f1e0',
          }),
          ...spread(h, cx, y + 64, cw - 90, k, down),
        ];
      }),
    ],
  };
}
/** 整副牌一覽 */
export function deckPicture(d: CardsDoc, deck: readonly Card[]): Picture {
  const k = 0.24;
  const [w, h] = [CW * k + 12, CH * k + 12];
  const rows = Math.ceil(deck.length / 13);
  return {
    width: Math.round(13 * w + 36),
    height: Math.round(rows * h + 36),
    items: deck.flatMap((c, i) =>
      place(cardShapes(d, c), 24 + (i % 13) * w, 22 + Math.floor(i / 13) * h, k),
    ),
  };
}
/** A4 一頁九張（1 公釐 = 10） */
export function printPages(d: CardsDoc, deck: readonly Card[]): Picture[] {
  const [pw, ph] = [2100, 2970];
  const [x0, y0] = [(pw - CW * 3) / 2, (ph - CH * 3) / 2];
  const pages: Picture[] = [];
  const page = (list: readonly Card[]): Picture => ({
    width: pw,
    height: ph,
    background: '#ffffff',
    items: list.map(
      (c, i): Shape => ({
        type: 'group',
        x: x0 + (i % 3) * CW,
        y: y0 + Math.floor(i / 3) * CH,
        items: cardShapes(d, c),
      }),
    ),
  });
  for (let i = 0; i < deck.length; i += 9) pages.push(page(deck.slice(i, i + 9)));
  return [...pages, page(Array.from({ length: 9 }, () => '?'))];
}

/**
 * 內建的範例人物（本站自己畫的半身像，1000 × 1300）：只用灰階與少量金色，配色交給「分色」。
 * 頭髮是一整團：外圍一起描邊，裡面只有大的髮束之間的暗面、少數髮絲線和一圈光澤，換掉零件就是另一個人。
 */
import type { Picture, Shape } from '@/core/vector';
import { circle, createRandom, mix, num, type Pt, path, smooth } from '@/core/vector/kit';

export const FIGURE_W = 1000;
export const FIGURE_H = 1300;

interface Tone {
  base: string;
  dark: string;
  light: string;
}
interface Look {
  name: string;
  hair: Tone;
  back: 'long' | 'short' | 'bob' | 'twin' | 'braid';
  bangs: 'hime' | 'side' | 'messy' | 'middle';
  eyes: 'open' | 'half' | 'closed' | 'sharp';
  iris: string;
  mouth: 'flat' | 'smile' | 'grin' | 'open';
  outfit: 'ribbon' | 'coat' | 'fur' | 'nun' | 'sailor' | 'hood';
  extra?: 'glasses' | 'horns' | 'halo' | 'ears' | 'flower';
  tilt: number;
  seed: string;
}
const BLACK: Tone = { base: '#2b2d3b', dark: '#12131b', light: '#676b8c' };
const ASH: Tone = { base: '#8e90a6', dark: '#4c4e66', light: '#c9cbdb' };
const WHITE: Tone = { base: '#e9e9f2', dark: '#a5a7c0', light: '#ffffff' };
const DUSK: Tone = { base: '#55587a', dark: '#23253a', light: '#9a9dc0' };

export const FIGURES = {
  ribbon: {
    name: '長髮的少女',
    hair: BLACK,
    back: 'long',
    bangs: 'hime',
    eyes: 'open',
    iris: '#e9b62a',
    mouth: 'flat',
    outfit: 'ribbon',
    tilt: -7,
    seed: 'a',
  },
  coat: {
    name: '戴眼鏡的偵探',
    hair: DUSK,
    back: 'short',
    bangs: 'side',
    eyes: 'half',
    iris: '#6f7499',
    mouth: 'smile',
    outfit: 'coat',
    extra: 'glasses',
    tilt: 6,
    seed: 'b',
  },
  fur: {
    name: '長角的客人',
    hair: WHITE,
    back: 'bob',
    bangs: 'messy',
    eyes: 'sharp',
    iris: '#e9b62a',
    mouth: 'grin',
    outfit: 'fur',
    extra: 'horns',
    tilt: -9,
    seed: 'c',
  },
  nun: {
    name: '祈禱的修女',
    hair: ASH,
    back: 'long',
    bangs: 'middle',
    eyes: 'closed',
    iris: '#6f7499',
    mouth: 'flat',
    outfit: 'nun',
    extra: 'halo',
    tilt: 8,
    seed: 'd',
  },
  sailor: {
    name: '雙馬尾的學生',
    hair: BLACK,
    back: 'twin',
    bangs: 'messy',
    eyes: 'open',
    iris: '#8a90c4',
    mouth: 'open',
    outfit: 'sailor',
    extra: 'flower',
    tilt: 7,
    seed: 'e',
  },
  hood: {
    name: '兜帽的旅人',
    hair: DUSK,
    back: 'braid',
    bangs: 'side',
    eyes: 'sharp',
    iris: '#e9b62a',
    mouth: 'flat',
    outfit: 'hood',
    tilt: -5,
    seed: 'f',
  },
} as const satisfies Record<string, Look>;
export type FigureId = keyof typeof FIGURES;
export const FIGURE_IDS = Object.keys(FIGURES) as FigureId[];

const INK = '#15161f';
const SKIN = '#efe1da';
const SKIN_SHADE = '#c0a8b2';

/** 一束頭髮：沿著三次貝茲，頭粗尾尖 */
function lock(a: Pt, b: Pt, c: Pt, d: Pt, w: number, grow = 0.42): string {
  const n = 16;
  const l: Pt[] = [];
  const r: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const at = (k: 0 | 1) =>
      u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
    const to = (k: 0 | 1) =>
      3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]);
    const [dx, dy] = [to(0), to(1)];
    const len = Math.hypot(dx, dy) || 1;
    const k =
      (w / 2) *
      (t < grow
        ? 0.36 + 0.64 * Math.sin(((t / grow) * Math.PI) / 2)
        : ((1 - t) / (1 - grow)) ** 0.8);
    l.push([at(0) - (dy / len) * k, at(1) + (dx / len) * k]);
    r.push([at(0) + (dy / len) * k, at(1) - (dx / len) * k]);
  }
  return `${smooth(l)}L${smooth(r.reverse()).slice(1)}Z`;
}
type Lock = readonly [Pt, Pt, Pt, Pt, number];
const shift = ([a, b, c, d, w]: Lock, by: number, k: number): string =>
  lock(
    [a[0] + by * w, a[1]],
    [b[0] + by * w, b[1]],
    [c[0] + by * w * 0.7, c[1]],
    [d[0] + by * w * 0.12, d[1] - w * 0.2],
    w * k,
    0.5,
  );
/** side：暗邊在左（-1）還是右（1） */
function hairLock(l: Lock, t: Tone, side: number, lit = true): Shape[] {
  return [
    path(lock(...l), { fill: t.base, stroke: t.dark, width: 3.2, join: 'round' }),
    path(shift(l, side * 0.24, 0.42), { fill: t.dark, opacity: 0.85 }),
    ...(lit
      ? [
          path(shift(l, side * -0.2, 0.12), { fill: t.light }),
          path(shift(l, side * -0.04, 0.05), { fill: t.light }),
        ]
      : []),
  ];
}
/**
 * 一整團頭髮：全部的髮束先一起描邊再一起填色，中間就不會有一條條平行的線。
 * lines 是哪幾束要畫暗面與髮絲（不給＝隔一束畫一次）。
 */
function mass(
  list: readonly (readonly [Lock, number])[],
  t: Tone,
  lines = (i: number): boolean => i % 2 === 0,
): Shape[] {
  const d = list.map(([l]) => lock(...l)).join('');
  return [
    path(d, { fill: t.dark, stroke: t.dark, width: 7, join: 'round' }),
    path(d, { fill: t.base }),
    ...list.flatMap(([l, side], i): Shape[] =>
      lines(i)
        ? [
            path(shift(l, side * 0.3, 0.34), { fill: t.dark, opacity: 0.55 }),
            path(shift(l, side * -0.16, 0.045), { fill: t.dark, opacity: 0.8 }),
          ]
        : [path(shift(l, side * 0.32, 0.1), { fill: t.dark, opacity: 0.7 })],
    ),
  ];
}
const flip = (items: Shape[]): Shape => ({ type: 'group', x: 1000, mirror: true, items });

function eye(l: Look): Shape[] {
  /* 左眼（畫面的左邊），中心 (412, 528)；右眼翻過去 */
  if (l.eyes === 'closed')
    return [
      path('M352 530C372 562 434 570 470 540C440 556 384 552 352 530Z', {
        fill: INK,
        stroke: INK,
        width: 5,
        join: 'round',
      }),
      path('M366 552l-12 14M386 562l-8 17M410 567l-2 17', { stroke: INK, width: 4, cap: 'round' }),
    ];
  const half = l.eyes === 'half';
  const sharp = l.eyes === 'sharp';
  const top = half ? 520 : sharp ? 512 : 500;
  const lid = sharp
    ? 'M340 500C368 494 430 500 474 540C440 520 392 508 352 518Z'
    : half
      ? 'M344 528C364 504 440 500 474 530C440 516 388 516 356 534Z'
      : 'M340 520C356 482 436 470 474 520C438 494 384 494 356 530Z';
  const white = `M354 ${top + 14}C376 ${top - 4} 446 ${top - 4} 470 ${top + 24}C462 566 440 574 414 574C386 574 362 562 354 ${top + 14}Z`;
  const pupil = l.iris;
  return [
    path(white, { fill: '#ffffff' }),
    {
      type: 'group',
      clip: white,
      items: [
        {
          type: 'group',
          x: 414,
          y: 532,
          stretch: 1.16,
          items: [
            circle(0, 0, 37, { fill: pupil }),
            circle(0, 0, 37, { stroke: INK, width: 5 }),
            circle(0, 0, 23, { stroke: INK, width: 4 }),
            circle(0, 0, 11, { fill: INK }),
          ],
        },
        path(`M340 ${top}h140v24q-70 -14 -140 4Z`, { fill: INK, opacity: 0.55 }),
        circle(400, 516, 9, { fill: '#ffffff' }),
        circle(430, 550, 5, { fill: '#ffffff' }),
      ],
    },
    path(lid, { fill: INK, stroke: INK, width: 4, join: 'round' }),
    path(
      sharp ? 'M352 512l-24 -16M346 506l-20 -2' : 'M352 518l-22 -12M348 526l-22 0M352 534l-16 8',
      { stroke: INK, width: 4.6, cap: 'round' },
    ),
    path('M372 572C392 582 436 582 458 562', { stroke: INK, width: 3, cap: 'round' }),
    path(sharp ? 'M362 486C392 482 432 486 462 508' : 'M362 486C386 468 436 464 466 490', {
      stroke: '#6b5a66',
      width: 2.6,
      cap: 'round',
    }),
  ];
}
function face(l: Look): Shape[] {
  const mouth: Record<Look['mouth'], Shape[]> = {
    flat: [
      path('M470 654Q500 646 530 654Q516 672 500 672Q484 672 470 654Z', { fill: '#7f7896' }),
      path('M462 655Q482 648 500 654Q518 648 538 655', { stroke: INK, width: 3.6, cap: 'round' }),
    ],
    smile: [
      path('M456 646Q500 672 548 640', { stroke: INK, width: 4.4, cap: 'round' }),
      path('M486 670Q504 676 520 668', { stroke: '#8d7f90', width: 3, cap: 'round' }),
    ],
    grin: [
      path('M438 634Q500 668 562 630Q548 690 498 690Q456 688 438 634Z', {
        fill: '#ffffff',
        stroke: INK,
        width: 4.4,
        join: 'round',
      }),
      path('M442 642Q500 672 558 638Q556 650 552 656Q500 686 448 658Z', { fill: '#ffffff' }),
      path('M448 660Q500 688 552 658Q540 690 498 690Q462 688 448 660Z', { fill: '#4a4a72' }),
      path('M462 650l8 22l10 -16M526 658l10 14l8 -22', {
        fill: '#ffffff',
        stroke: INK,
        width: 2.6,
        join: 'round',
      }),
      path('M436 632l-8 -8M564 628l8 -8', { stroke: INK, width: 4, cap: 'round' }),
    ],
    open: [
      path('M472 642Q500 634 530 642Q528 684 501 684Q474 684 472 642Z', {
        fill: '#4a4a72',
        stroke: INK,
        width: 4,
        join: 'round',
      }),
      path('M482 670Q500 660 520 670Q514 682 501 682Q488 682 482 670Z', { fill: '#a9a3c0' }),
    ],
  };
  const chin =
    'M346 420C342 500 350 566 382 618C410 662 456 704 500 716C544 704 590 662 618 618C650 566 658 500 654 420C640 330 360 330 346 420Z';
  return [
    path(chin, { fill: SKIN, stroke: '#3a3344', width: 3.4 }),
    {
      type: 'group',
      clip: chin,
      items: [
        /* 瀏海的影子、臉側的影子 */
        path(
          'M340 340H660V486C620 470 610 520 580 474C556 506 520 452 500 482C474 450 440 508 418 470C392 520 370 472 340 500Z',
          { fill: SKIN_SHADE },
        ),
        path('M660 430C652 560 616 650 512 720H680Z', { fill: SKIN_SHADE, opacity: 0.8 }),
      ],
    },
    path('M505 572Q520 604 506 618Q498 620 492 614Q506 604 505 572Z', { fill: '#77708e' }),
    ...eye(l),
    flip(eye(l)),
    path('M352 470C380 446 430 446 462 458C430 452 384 456 352 470Z', {
      fill: INK,
      stroke: INK,
      width: 3,
    }),
    flip([
      path('M352 470C380 446 430 446 462 458C430 452 384 456 352 470Z', {
        fill: INK,
        stroke: INK,
        width: 3,
      }),
    ]),
    ...mouth[l.mouth],
  ];
}
const neck = (): Shape[] => [
  path('M438 660C444 740 440 800 392 838L500 1010L608 838C560 800 556 740 562 660Z', {
    fill: SKIN,
    stroke: '#3a3344',
    width: 3.4,
  }),
  path('M438 664C470 706 500 724 562 672C558 750 566 790 590 824C540 800 470 770 440 740Z', {
    fill: '#5e5a7c',
  }),
];

function backHair(l: Look): Shape[] {
  const r = createRandom(`spot-back-${l.seed}`);
  const t = l.hair;
  const out: Shape[] = [];
  let pile: [Lock, number][] = [];
  const add = (k: Lock, side: number) => pile.push([k, side]);
  /** 把目前的髮束畫成一團 */
  const close = () => {
    out.push(...mass(pile, t));
    pile = [];
  };
  const cap =
    'M300 520C262 330 330 190 500 184C670 190 738 330 700 520C690 640 660 700 500 700C340 700 310 640 300 520Z';
  if (l.back === 'long') {
    out.push(
      path(
        'M300 480C250 700 232 900 190 1130C260 1240 420 1200 500 1180C580 1200 740 1240 810 1130C768 900 750 700 700 480Z',
        { fill: t.dark },
      ),
    );
    for (const m of [1, -1])
      for (let i = 0; i < 5; i++) {
        const u = i / 4;
        const x = 500 - m * (70 + 112 * u);
        add(
          [
            [x + m * 62 * u, 300],
            [x - m * 18 * u, 500],
            [x - m * (20 + 56 * u + r.signed() * 14), 860],
            [x - m * (10 + 92 * u + r.signed() * 20), 1150 + r.signed() * 50 - 60 * u],
            r.range(108, 126),
          ],
          m,
        );
      }
    /* 外側翹起來的一小撮 */
    for (const m of [1, -1])
      add(
        [
          [500 - m * 170, 460],
          [500 - m * 214, 640],
          [500 - m * 226, 800],
          [500 - m * 330, 950],
          46,
        ],
        m,
      );
    close();
  } else if (l.back === 'twin') {
    out.push(path(cap, { fill: t.dark }));
    for (const m of [1, -1]) {
      for (let i = 0; i < 4; i++) {
        const u = i / 3;
        add(
          [
            [500 - m * 196, 336],
            [500 - m * (320 + 70 * u), 300 + 70 * u],
            [500 - m * (250 + 170 * u + r.signed() * 20), 700],
            [
              500 - m * (230 + 190 * u + r.signed() * 40),
              1080 - 170 * Math.abs(u - 0.4) + r.signed() * 50,
            ],
            r.range(96, 118),
          ],
          m,
        );
      }
      close();
      out.push(
        path(
          `M${500 - m * 232} 300c${-m * 20} 14 ${-m * 24} 54 ${-m * 4} 76c${m * 22} -10 ${m * 30} -60 ${m * 4} -76Z`,
          { fill: '#e9b62a', stroke: INK, width: 4 },
        ),
      );
    }
  } else if (l.back === 'braid') {
    out.push(path(cap, { fill: t.dark }));
    for (let i = 0; i < 8; i++) {
      const y = 740 + i * 58;
      const x = 342 - Math.sin(i * 0.5) * 18 - i * 3;
      const w = 62 - i * 3;
      for (const s of i % 2 ? [1, -1] : [-1, 1])
        out.push(
          ...hairLock(
            [
              [x + s * w * 0.62, y - 40],
              [x + s * w * 0.7, y - 4],
              [x + s * w * 0.1, y + 18],
              [x - s * w * 0.35, y + 42],
              w * 0.92,
            ],
            t,
            s,
          ),
        );
    }
    out.push(
      path('M296 1192c14 -10 46 -10 60 0v20c-18 -8 -42 -8 -60 0Z', {
        fill: '#e9b62a',
        stroke: INK,
        width: 4,
      }),
    );
    for (const s of [-1, 0, 1])
      add(
        [[326, 1204], [326 + s * 14, 1230], [320 + s * 30, 1262], [310 + s * 34, 1296], 26],
        s || 1,
      );
    close();
  } else {
    const long = l.back === 'bob' ? 740 : 690;
    out.push(path(cap, { fill: t.dark }));
    for (const m of [1, -1])
      for (let i = 0; i < 4; i++) {
        const u = i / 3;
        const x = 500 - m * (90 + 76 * u);
        const tip = l.back === 'bob' ? 34 - 40 * u : 26 + r.range(10, 34) * u;
        add(
          [
            [x + m * 54 * u, 280 + 30 * u],
            [x - m * (26 + 8 * u), 410],
            [x - m * (44 + 10 * u), 560],
            [x - m * tip, long - 60 * u + r.signed() * 24],
            r.range(88, 104),
          ],
          m,
        );
      }
    close();
  }
  return out;
}
function bangs(l: Look): Shape[] {
  const r = createRandom(`spot-bangs-${l.seed}`);
  const t = l.hair;
  const out: Shape[] = [];
  const crown: Pt = [500, 212];
  /** 頭頂到額頭的一整片，髮束從下緣長出來 */
  const top =
    'M314 470C284 330 338 194 500 188C662 194 716 330 686 470C664 424 640 404 604 404C540 380 460 380 396 404C360 404 336 424 314 470Z';
  const pile: [Lock, number][] = [];
  const add = (tip: Pt, w: number, bow: number) => {
    const m = tip[0] < 500 ? 1 : -1;
    pile.push([
      [
        [crown[0] + (tip[0] - 500) * 0.4, crown[1] + 40],
        [500 + (tip[0] - 500) * (0.94 + bow), 300],
        [tip[0] + (tip[0] - 500) * bow, 400],
        tip,
        w,
      ],
      m,
    ]);
  };
  /** 臉旁邊垂下來的兩束 */
  const sides = (tip: Pt, w: number) => {
    for (const m of [1, -1])
      pile.push([
        [
          [500 - m * 128, 300],
          [500 - m * 196, 420],
          [500 - m * (tip[0] + 14), tip[1] - 190],
          [500 - m * tip[0], tip[1] + (m > 0 ? 0 : -26)],
          w,
        ],
        m,
      ]);
  };
  if (l.bangs === 'hime') {
    sides([160, 830], 86);
    for (const [x, y, w] of [
      [366, 500, 96],
      [634, 496, 98],
      [430, 512, 104],
      [566, 506, 100],
      [498, 518, 92],
    ] as const)
      add([x, y + r.signed() * 5], w, 0.08);
  } else if (l.bangs === 'side') {
    for (const [x, y, w] of [
      [344, 590, 84],
      [394, 508, 88],
      [660, 620, 86],
      [610, 560, 108],
      [532, 540, 112],
      [456, 500, 96],
    ] as const) {
      const m = x < 420 ? 1 : -1;
      pile.push([
        [
          [440, 236],
          [x < 420 ? 366 : 480 + (x - 480) * 0.5, 286],
          [x + (x < 420 ? -12 : 38), 400],
          [x + r.signed() * 6, y],
          w,
        ],
        m,
      ]);
    }
  } else if (l.bangs === 'middle') {
    for (const m of [1, -1])
      for (const [x, y, w] of [
        [176, 700, 92],
        [140, 574, 100],
        [84, 474, 84],
      ] as const)
        pile.push([
          [
            [500 - m * 10, 224],
            [500 - m * (x * 0.62), 268],
            [500 - m * (x + 16), 400],
            [500 - m * x, y],
            w,
          ],
          m,
        ]);
  } else {
    sides([172, 640], 66);
    for (const [x, y, w] of [
      [366, 536, 88],
      [632, 540, 92],
      [430, 506, 96],
      [568, 498, 92],
      [502, 532, 90],
    ] as const)
      add([x + r.signed() * 6, y + r.signed() * 8], w, 0.1);
    /* 翹起來的一撮 */
    pile.push([[[494, 222], [520, 150], [574, 130], [612, 172], 30], 1]);
  }
  const shapes = pile.map(([k]) => lock(...k)).join('');
  const ends = l.bangs === 'middle' ? [] : [`${top}`];
  out.push(
    path([...ends, shapes].join(''), { fill: t.dark, stroke: t.dark, width: 7, join: 'round' }),
    ...(ends.length ? [path(top, { fill: t.base })] : []),
    path(shapes, { fill: t.base }),
    /* 髮絲線從光澤下面開始，頭頂留乾淨 */
    {
      type: 'group',
      clip: 'M0 306H1000V1300H0Z',
      items: mass(pile, t, () => false).slice(2),
    },
    ...gloss(t, l.bangs === 'middle'),
  );
  return out;
}
/** 頭頂的一圈光澤：上緣順著頭形，下緣一尖一尖 */
function gloss(t: Tone, parted: boolean): Shape[] {
  const n = 9;
  const at = (u: number, y: number): Pt => [500 + u * 152, y + u * u * 62];
  const up: Pt[] = [];
  let low = '';
  for (let i = 0; i <= n; i++) up.push(at((i / n) * 2 - 1, 282));
  for (let i = n; i > 0; i--) {
    const u = (i / n) * 2 - 1;
    const v = ((i - 1) / n) * 2 - 1;
    const tip = at((u + v) / 2, 300 + (i % 3) * 9 + (1 - Math.abs(u + v) / 2) * 12);
    const next = at(v, 288);
    low += `Q${num(at(u, 296)[0] - 3)} ${num(at(u, 296)[1])} ${num(tip[0])} ${num(tip[1])}Q${num(next[0] + 3)} ${num(next[1] + 8)} ${num(next[0])} ${num(next[1])}`;
  }
  return [
    path(`${smooth(up)}${low}Z`, { fill: t.light, opacity: 0.75 }),
    ...(parted
      ? [path('M500 200Q494 240 500 296', { stroke: t.dark, width: 5, cap: 'round' })]
      : []),
  ];
}

const fold = (d: string, width = 3): Shape =>
  path(d, { stroke: INK, width, cap: 'round', join: 'round' });
/** 毛：一圈一圈往外長的尖毛 */
function furry(
  pts: readonly Pt[],
  size: number,
  seed: string,
  fill: string,
  shade: string,
): Shape[] {
  const r = createRandom(seed);
  return pts.flatMap(([x, y]) => {
    const tuft = (k: number, dx: number, dy: number): string => {
      let d = '';
      const n = 26;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r.signed() * 0.08;
        const b = a + (Math.PI / n) * 1.1;
        const out = size * k * r.range(0.94, 1.16);
        const low = size * k * 0.84;
        const at = (q: number, t: number) =>
          `${num(x + dx + Math.cos(t) * q)} ${num(y + dy + Math.sin(t) * q)}`;
        d += i ? `L${at(low, a)}` : `M${at(low, a)}`;
        d += `Q${at(out, a + 0.02)} ${at(out * 1.05, b + 0.1)}`;
      }
      return `${d}Z`;
    };
    return [
      path(tuft(1, 0, 0), { fill: shade }),
      path(tuft(0.84, -size * 0.08, -size * 0.1), { fill: mix(shade, fill, 0.6) }),
      path(tuft(0.62, -size * 0.14, -size * 0.2), { fill }),
    ];
  });
}
function outfit(l: Look): Shape[] {
  switch (l.outfit) {
    case 'ribbon':
      return [
        path(
          'M392 826C300 862 196 892 150 990C120 1090 108 1200 100 1300H900C892 1200 880 1090 850 990C804 892 700 862 608 826L500 900Z',
          { fill: '#2f3148', stroke: INK, width: 4 },
        ),
        path(
          'M392 820C420 800 440 790 446 770C470 800 530 800 554 770C560 790 580 800 608 820L586 892Q500 930 414 892Z',
          { fill: '#ffffff', stroke: INK, width: 4 },
        ),
        path('M560 780Q590 806 606 820L586 892Q560 906 530 912Q556 860 560 780Z', {
          fill: '#a9abc4',
        }),
        path(
          'M150 990C260 930 330 940 380 1000C330 1090 330 1200 340 1300H100C108 1200 120 1090 150 990Z',
          { fill: '#ffffff', stroke: INK, width: 4 },
        ),
        path(
          'M850 990C740 930 670 940 620 1000C670 1090 670 1200 660 1300H900C892 1200 880 1090 850 990Z',
          { fill: '#ffffff', stroke: INK, width: 4 },
        ),
        path(
          'M340 1300C330 1200 330 1090 380 1000C350 990 330 985 310 980C250 1080 250 1200 262 1300Z',
          { fill: '#a9abc4' },
        ),
        path(
          'M900 1300C892 1200 880 1090 850 990C830 980 812 972 796 966C840 1080 846 1200 846 1300Z',
          { fill: '#a9abc4' },
        ),
        /* 大蝴蝶結 */
        path(
          'M500 930C430 860 330 850 290 890C270 950 300 1040 340 1060C400 1050 460 1000 500 956Z',
          { fill: '#4a4d78', stroke: INK, width: 4 },
        ),
        path(
          'M500 930C570 860 670 850 710 890C730 950 700 1040 660 1060C600 1050 540 1000 500 956Z',
          { fill: '#4a4d78', stroke: INK, width: 4 },
        ),
        path(
          'M500 940C440 930 370 920 300 940C330 980 330 1010 340 1060C400 1050 460 1000 500 956Z',
          { fill: '#23243a' },
        ),
        path(
          'M500 940C560 930 630 920 700 940C670 980 670 1010 660 1060C600 1050 540 1000 500 956Z',
          { fill: '#23243a' },
        ),
        path('M484 950C450 1050 420 1160 380 1250L440 1230L456 1280C490 1180 500 1060 504 960Z', {
          fill: '#4a4d78',
          stroke: INK,
          width: 4,
        }),
        path('M516 950C550 1050 580 1160 620 1250L560 1230L544 1280C510 1180 500 1060 496 960Z', {
          fill: '#4a4d78',
          stroke: INK,
          width: 4,
        }),
        path('M466 918Q500 900 534 918Q546 948 530 978Q500 990 470 978Q454 948 466 918Z', {
          fill: '#5d6192',
          stroke: INK,
          width: 4,
        }),
        circle(500, 948, 19, { fill: '#e9b62a', stroke: INK, width: 4 }),
        fold(
          'M310 890Q400 900 466 936M690 890Q600 900 534 936M330 1040Q410 1000 468 962M670 1040Q590 1000 532 962',
        ),
      ];
    case 'coat':
      return [
        path(
          'M392 826C280 866 170 890 120 1010C90 1110 80 1200 70 1300H930C920 1200 910 1110 880 1010C830 890 720 866 608 826Z',
          { fill: '#6e7290', stroke: INK, width: 4 },
        ),
        path('M430 716C470 744 530 744 570 716L584 850Q500 890 416 850Z', {
          fill: '#23243a',
          stroke: INK,
          width: 4,
        }),
        path('M416 850Q500 890 584 850L640 1300H360Z', { fill: '#23243a' }),
        fold('M430 760Q500 790 572 758M424 800Q500 832 578 798'),
        /* 大翻領 */
        path(
          'M396 800C350 830 300 850 280 900L330 1010L300 1040L452 1300C470 1160 440 960 416 850Z',
          { fill: '#ffffff', stroke: INK, width: 4 },
        ),
        path(
          'M604 800C650 830 700 850 720 900L670 1010L700 1040L548 1300C530 1160 560 960 584 850Z',
          { fill: '#ffffff', stroke: INK, width: 4 },
        ),
        path('M416 850C440 960 470 1160 452 1300L420 1244C430 1100 410 960 396 850Z', {
          fill: '#9fa2bd',
        }),
        path(
          'M720 900L670 1010L700 1040L660 1108C650 1040 640 1000 636 960C660 940 690 930 720 900Z',
          { fill: '#9fa2bd' },
        ),
        path(
          'M120 1010C90 1110 80 1200 70 1300H190C180 1200 200 1080 236 980C190 980 150 990 120 1010Z',
          { fill: '#3b3e58' },
        ),
        path(
          'M880 1010C910 1110 920 1200 930 1300H810C820 1200 800 1080 764 980C810 980 850 990 880 1010Z',
          { fill: '#3b3e58' },
        ),
        path('M486 880L514 880L530 1120L500 1160L470 1120Z', {
          fill: '#e9b62a',
          stroke: INK,
          width: 4,
        }),
        fold('M240 1300C250 1200 262 1130 290 1060M760 1300C750 1200 738 1130 710 1060'),
      ];
    case 'fur':
      return [
        path(
          'M392 826C280 880 200 940 170 1060C150 1150 150 1230 150 1300H850C850 1230 850 1150 830 1060C800 940 720 880 608 826L500 900Z',
          { fill: SKIN, stroke: '#3a3344', width: 3.4 },
        ),
        fold('M420 906Q460 930 486 934M580 906Q540 930 514 934', 3),
        path('M424 690C460 730 540 730 576 690L580 752Q500 800 420 752Z', {
          fill: '#1b1c28',
          stroke: INK,
          width: 4,
        }),
        path('M494 770L506 770L512 806L500 826L488 806Z', {
          fill: '#e9b62a',
          stroke: INK,
          width: 3,
        }),
        path('M250 1080C340 1010 430 1040 500 1070C570 1040 660 1010 750 1080L770 1300H230Z', {
          fill: '#2f3148',
          stroke: INK,
          width: 4,
        }),
        fold(
          'M500 1070V1300M340 1050C360 1130 370 1210 372 1300M660 1050C640 1130 630 1210 628 1300',
        ),
        ...furry(
          [
            [180, 900],
            [120, 980],
            [230, 940],
            [150, 1060],
            [90, 1100],
            [230, 1030],
            [180, 1140],
            [110, 1200],
            [240, 1120],
            [200, 1230],
            [280, 1010],
            [130, 1280],
            [250, 1270],
          ],
          84,
          'spot-fur-a',
          '#f3f3fa',
          '#8e92b4',
        ),
        ...furry(
          [
            [820, 900],
            [880, 980],
            [770, 940],
            [850, 1060],
            [910, 1100],
            [770, 1030],
            [820, 1140],
            [890, 1200],
            [760, 1120],
            [800, 1230],
            [720, 1010],
            [870, 1280],
            [750, 1270],
          ],
          84,
          'spot-fur-b',
          '#f3f3fa',
          '#8e92b4',
        ),
      ];
    case 'nun':
      return [
        path(
          'M392 826C300 862 200 900 160 1010C130 1110 120 1200 116 1300H884C880 1200 870 1110 840 1010C800 900 700 862 608 826Z',
          { fill: '#1f2030', stroke: INK, width: 4 },
        ),
        path(
          'M380 800C430 850 570 850 620 800C680 850 730 900 740 960C660 1040 560 1060 500 1060C440 1060 340 1040 260 960C270 900 320 850 380 800Z',
          { fill: '#ffffff', stroke: INK, width: 4 },
        ),
        path(
          'M620 800C680 850 730 900 740 960C690 1008 634 1034 580 1048C620 980 640 890 620 800Z',
          { fill: '#b1b3ca' },
        ),
        fold(
          'M330 860C350 920 380 980 420 1030M670 860C650 920 620 980 580 1030M500 850V1050',
          2.4,
        ),
        path('M488 1086h24v44h44v24h-44v96h-24v-96h-44v-24h44Z', {
          fill: '#e9b62a',
          stroke: INK,
          width: 4,
        }),
        fold('M260 1040C240 1130 236 1220 238 1300M740 1040C760 1130 764 1220 762 1300'),
      ];
    case 'sailor':
      return [
        path(
          'M392 826C310 860 210 880 176 980C150 1080 146 1200 140 1300H860C854 1200 850 1080 824 980C790 880 690 860 608 826L500 960Z',
          { fill: '#ffffff', stroke: INK, width: 4 },
        ),
        path(
          'M824 980C790 900 730 874 690 856C740 960 760 1140 750 1300H860C854 1200 850 1080 824 980Z',
          { fill: '#a9abc4' },
        ),
        path(
          'M392 820C320 846 250 870 236 940C300 1010 420 1060 500 1090C580 1060 700 1010 764 940C750 870 680 846 608 820L500 1010Z',
          { fill: '#34365a', stroke: INK, width: 4 },
        ),
        fold('M262 938C330 992 430 1034 500 1062C570 1034 670 992 738 938', 0),
        path('M262 930C330 986 430 1030 500 1058C570 1030 670 986 738 930', {
          stroke: '#ffffff',
          width: 6,
        }),
        path('M282 914C340 962 430 1006 500 1032C570 1006 660 962 718 914', {
          stroke: '#ffffff',
          width: 5,
        }),
        path('M500 1070C450 1080 400 1130 380 1200L440 1190L470 1240L506 1100Z', {
          fill: '#e9b62a',
          stroke: INK,
          width: 4,
        }),
        path('M500 1070C550 1080 600 1130 620 1200L560 1190L530 1240L494 1100Z', {
          fill: '#e9b62a',
          stroke: INK,
          width: 4,
        }),
        path('M474 1052Q500 1040 526 1052L530 1096Q500 1108 470 1096Z', {
          fill: '#e9b62a',
          stroke: INK,
          width: 4,
        }),
        fold('M260 1300C250 1200 256 1120 280 1050M360 1300C364 1250 366 1230 372 1206'),
      ];
    default:
      return [
        path(
          'M392 826C260 850 150 930 110 1060C90 1150 84 1230 80 1300H920C916 1230 910 1150 890 1060C850 930 740 850 608 826Z',
          { fill: '#2f3148', stroke: INK, width: 4 },
        ),
        path(
          'M330 770C290 850 250 900 200 940C300 1040 420 1060 500 1060C580 1060 700 1040 800 940C750 900 710 850 670 770C640 860 560 900 500 900C440 900 360 860 330 770Z',
          { fill: '#ffffff', stroke: INK, width: 4 },
        ),
        path(
          'M670 770C710 850 750 900 800 940C760 980 700 1012 650 1030C690 960 690 860 650 810Z',
          { fill: '#a9abc4' },
        ),
        fold(
          'M340 850C360 930 330 960 290 990M660 850C640 930 670 960 710 990M420 900C420 960 410 1000 390 1040',
        ),
        circle(500, 1010, 24, { fill: '#e9b62a', stroke: INK, width: 4 }),
        fold(
          'M500 1040C480 1130 470 1220 468 1300M300 1060C260 1140 250 1220 248 1300M720 1050C750 1140 756 1220 756 1300',
        ),
      ];
  }
}
/** 頭後面的東西 */
function behindHead(l: Look): Shape[] {
  if (l.outfit === 'hood')
    return [
      path(
        'M500 96C350 96 236 220 224 430C216 600 250 760 330 850C420 900 580 900 670 850C750 760 784 600 776 430C764 220 650 96 500 96Z',
        { fill: '#ffffff', stroke: INK, width: 5 },
      ),
      path(
        'M500 150C380 150 290 260 284 440C280 600 320 740 380 820H620C680 740 720 600 716 440C710 260 620 150 500 150Z',
        { fill: '#1b1c28' },
      ),
    ];
  if (l.outfit === 'nun')
    return [
      path(
        'M500 130C350 126 268 240 262 420C250 640 210 860 176 1010C260 1050 360 1000 500 990C640 1000 740 1050 824 1010C790 860 750 640 738 420C732 240 650 126 500 130Z',
        { fill: '#1f2030', stroke: INK, width: 5 },
      ),
    ];
  if (l.extra === 'halo') return [];
  if (l.extra === 'horns') {
    const horn: Shape[] = [
      path(
        'M392 262C330 240 262 210 236 120C226 80 236 50 252 34C250 110 300 150 352 164C400 178 430 210 440 240Z',
        { fill: '#34365a', stroke: INK, width: 5, join: 'round' },
      ),
      fold(
        'M250 96q18 4 26 -10M262 140q22 0 30 -18M290 180q22 -6 26 -28M326 214q18 -14 18 -42M366 238q14 -20 6 -52',
        4,
      ),
    ];
    return [...horn, flip(horn)];
  }
  return [];
}
/** 頭前面的東西 */
function frontHead(l: Look): Shape[] {
  const out: Shape[] = [];
  if (l.outfit === 'hood')
    out.push(
      path(
        'M500 96C350 96 236 220 224 430C218 580 240 700 290 790C306 700 282 560 300 440C320 280 400 206 500 206C600 206 680 280 700 440C718 560 694 700 710 790C760 700 782 580 776 430C764 220 650 96 500 96Z',
        { fill: '#ffffff', stroke: INK, width: 5 },
      ),
      path(
        'M640 142C720 200 768 300 776 430C782 580 760 700 710 790C700 740 704 660 708 580C716 400 712 240 640 142Z',
        { fill: '#a9abc4' },
      ),
      fold('M500 98C496 140 498 170 500 204M330 220C340 260 344 290 340 320', 3),
    );
  if (l.outfit === 'nun')
    out.push(
      path(
        'M304 420C304 260 380 168 500 166C620 168 696 260 696 420C660 300 600 256 500 254C400 256 340 300 304 420Z',
        { fill: '#ffffff', stroke: INK, width: 4 },
      ),
      path(
        'M500 130C350 126 268 240 262 420C258 500 250 580 240 660C290 600 296 500 304 420C304 260 380 180 500 178C620 180 696 260 696 420C704 500 710 600 760 660C750 580 742 500 738 420C732 240 650 126 500 130Z',
        { fill: '#1f2030', stroke: INK, width: 5 },
      ),
    );
  if (l.extra === 'glasses') {
    const g: Shape[] = [
      path(
        'M336 526C336 480 372 466 414 466C462 466 482 490 480 532C478 582 450 602 412 602C364 602 336 576 336 526Z',
        { stroke: '#e9b62a', width: 9 },
      ),
      path('M356 500l30 -22M352 528l64 -50', {
        stroke: '#ffffff',
        width: 5,
        cap: 'round',
        opacity: 0.9,
      }),
      path('M336 516L300 504', { stroke: '#e9b62a', width: 8 }),
    ];
    out.push(...g, flip(g), path('M480 520Q500 506 520 520', { stroke: '#e9b62a', width: 8 }));
  }
  if (l.extra === 'halo')
    out.push({
      type: 'group',
      x: 500,
      y: 96,
      stretch: 0.3,
      items: [
        circle(0, 0, 190, { stroke: '#e9b62a', width: 15 }),
        circle(0, 0, 158, { stroke: '#e9b62a', width: 6 }),
      ],
    });
  if (l.extra === 'flower') {
    const petal = (a: number) => {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const at = (u: number, v: number) =>
        `${num(664 + c * u - s * v)} ${num(296 + s * u + c * v)}`;
      return `M${at(0, 0)}C${at(20, -44)} ${at(70, -44)} ${at(66, -8)}C${at(76, 34)} ${at(24, 44)} ${at(0, 0)}Z`;
    };
    out.push(
      ...[0, 1, 2, 3, 4].map((i) =>
        path(petal((i * Math.PI * 2) / 5 - 0.6), { fill: '#ffffff', stroke: INK, width: 4 }),
      ),
      circle(664, 296, 15, { fill: '#e9b62a', stroke: INK, width: 4 }),
    );
  }
  if (l.outfit === 'ribbon' || l.outfit === 'fur') {
    const ring: Shape[] = [
      path('M332 640v34', { stroke: '#e9b62a', width: 5 }),
      path('M332 672l20 36l-20 36l-20 -36Z', { fill: '#e9b62a', stroke: INK, width: 4 }),
    ];
    out.push(...ring, flip(ring));
  }
  return out;
}

/** 透明底的半身像 */
export function figurePicture(id: FigureId): Picture {
  const l: Look = FIGURES[id];
  const head = (items: Shape[]): Shape => ({
    type: 'group',
    x: 500,
    y: 760,
    items: [{ type: 'group', rotate: l.tilt, items: [{ type: 'group', x: -500, y: -760, items }] }],
  });
  const loose = l.back === 'long' || l.back === 'twin' || l.back === 'braid';
  return {
    width: FIGURE_W,
    height: FIGURE_H,
    items: [
      head(behindHead(l)),
      ...(l.back === 'braid' ? [] : [head(backHair(l))]),
      ...neck(),
      ...outfit(l),
      ...(l.back === 'braid' && loose ? [head(backHair(l).slice(1))] : []),
      head([...face(l), ...bangs(l), ...frontHead(l)]),
    ],
  };
}

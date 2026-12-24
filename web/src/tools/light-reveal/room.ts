/** 舊房間（2026-12-25 重畫）：花紋壁紙、牆裙、往裡面收的木地板、抽屜櫃、鏡子、扶手椅。1280 × 800，亮著燈的樣子 */
import type { Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  line,
  linear,
  mix,
  num,
  type Pt,
  path,
  polygon,
  radial,
  rect,
  smooth,
} from '@/core/vector/kit';
import { H, W } from './model';

const INK = '#2a1d14';
const GOLD = '#b8934f';
/** 牆和地板的交界 */
const FLOOR = 566;
/** 牆裙的上緣 */
const DADO = 438;

const soft = (x: number, y: number, r: number, color: string, a: number, flat = 1): Shape => ({
  type: 'group',
  x,
  y,
  stretch: flat,
  items: [
    circle(0, 0, r, {
      fill: radial(
        0,
        0,
        r,
        [0, alpha(color, a)],
        [0.5, alpha(color, a * 0.45)],
        [1, alpha(color, 0)],
      ),
    }),
  ],
});
/** 有倒角的木板：上緣亮、下緣暗 */
const plank = (x: number, y: number, w: number, h: number, color: string, r = 2): Shape[] => [
  rect(x, y, w, h, {
    fill: linear(
      0,
      y,
      0,
      y + h,
      [0, mix(color, '#ffe2b0', 0.16)],
      [1, mix(color, '#120a06', 0.22)],
    ),
    radius: r,
  }),
  line(x + r, y + 1.5, x + w - r, y + 1.5, {
    stroke: mix(color, '#ffe8c4', 0.42),
    width: 2,
    opacity: 0.8,
  }),
  rect(x, y, w, h, { stroke: INK, width: 2, radius: r, opacity: 0.7 }),
];
/** 凹進去的方框 */
const panel = (x: number, y: number, w: number, h: number, color: string): Shape[] => [
  rect(x, y, w, h, { fill: mix(color, '#0d0705', 0.34), radius: 3 }),
  rect(x + 5, y + 6, w - 10, h - 10, {
    fill: linear(
      x,
      y,
      x + w,
      y + h,
      [0, mix(color, '#120a06', 0.1)],
      [1, mix(color, '#ffe2b0', 0.1)],
    ),
    radius: 2,
  }),
  line(x + 3, y + h - 1, x + w - 3, y + h - 1, {
    stroke: mix(color, '#ffe8c4', 0.4),
    width: 2,
    opacity: 0.6,
  }),
];
/** 壁紙的一朵花：中心 (0, 0)，高約 96 */
const DAMASK =
  'M0 -46C8 -34 18 -30 16 -16C28 -24 38 -12 30 0C24 10 10 8 6 2C8 14 20 18 16 30C12 40 4 38 0 48C-4 38 -12 40 -16 30C-20 18 -8 14 -6 2C-10 8 -24 10 -30 0C-38 -12 -28 -24 -16 -16C-18 -30 -8 -34 0 -46Z';

function wall(seed: number): Shape[] {
  const r = createRandom(`room-${seed}`);
  const out: Shape[] = [
    rect(0, 0, W, FLOOR, {
      fill: linear(0, 0, 0, DADO, [0, '#5f6d5b'], [0.5, '#75846c'], [1, '#6a7862']),
    }),
  ];
  let flowers = '';
  let dots = '';
  for (let x = 0, i = 0; x <= W; x += 58, i++)
    for (let y = i % 2 ? 100 : 46; y < DADO + 40; y += 108) {
      flowers += DAMASK.replace(
        /(-?\d+) (-?\d+)/g,
        (_, a: string, b: string) => `${num(x + Number(a) * 0.78)} ${num(y + Number(b) * 0.86)}`,
      );
      dots += `M${x} ${y + 50}l4 5l-4 5l-4 -5Z`;
    }
  out.push(
    path(flowers, { fill: '#8b9a7e', opacity: 0.5 }),
    path(dots, { fill: '#a89a62', opacity: 0.55 }),
  );
  /* 壁紙的接縫、水漬 */
  for (let x = 174; x < W; x += 232)
    out.push(line(x, 40, x, DADO, { stroke: '#4a5646', width: 1.4, opacity: 0.6 }));
  for (let i = 0; i < 6; i++) {
    const [x, y, s] = [r.range(0, W), r.range(30, 380), r.range(60, 170)];
    out.push(soft(x, y, s, '#3c3218', 0.28, r.range(0.7, 1.3)));
  }
  /* 翹起來的一角：露出下面的灰泥 */
  out.push(
    path('M924 38L1012 38C1006 74 996 92 972 118C964 104 950 100 944 82C940 66 930 56 924 38Z', {
      fill: '#a99c82',
    }),
    path('M972 118C964 104 950 100 944 82C962 86 984 82 1000 90C994 102 984 108 972 118Z', {
      fill: '#c9c0a4',
      stroke: '#4a5646',
      width: 1.6,
      join: 'round',
    }),
    path('M936 50l22 14l-6 18M984 46l-8 24', { stroke: '#7c7058', width: 1.6, opacity: 0.8 }),
  );
  /* 牆裙 */
  out.push(rect(0, DADO, W, FLOOR - DADO, { fill: '#5d4631' }));
  for (let x = -40; x < W; x += 124) out.push(...panel(x + 12, DADO + 24, 100, 74, '#5d4631'));
  out.push(
    ...plank(-4, DADO - 6, W + 8, 18, '#73573c', 3),
    ...plank(-4, FLOOR - 26, W + 8, 28, '#684e36', 2),
    ...plank(-4, -8, W + 8, 38, '#6d543b', 2),
    line(0, 38, W, 38, { stroke: '#1d140d', width: 6, opacity: 0.32 }),
  );
  return out;
}
/** 往裡面收的木地板 */
function floor(seed: number): Shape[] {
  const r = createRandom(`floor-${seed}`);
  const out: Shape[] = [rect(0, FLOOR, W, H - FLOOR, { fill: '#6a4e36' })];
  const [vx, vy] = [640, 180];
  const at = (u: number, y: number): number => vx + ((u - vx) * (y - vy)) / (H - vy);
  const step = 92;
  for (let u = -1100; u < W + 1100; u += step) {
    const tone = mix(
      r.pick(['#6f5238', '#644a32', '#785a3e', '#5f452e']),
      '#8a6a48',
      r.next() * 0.25,
    );
    const quad = (a: number, b: number): string =>
      polygon([
        [at(u, a), a],
        [at(u + step, a), a],
        [at(u + step, b), b],
        [at(u, b), b],
      ]);
    out.push(path(quad(FLOOR, H), { fill: tone }));
    /* 木紋與接頭 */
    for (let k = 0; k < 2; k++) {
      const v = u + r.range(18, step - 18);
      out.push(
        line(at(v, FLOOR), FLOOR, at(v, H), H, { stroke: '#4a3423', width: 1.3, opacity: 0.4 }),
      );
    }
    const y = r.range(FLOOR + 14, H - 20);
    out.push(
      line(at(u, y), y, at(u + step, y), y, { stroke: '#2f2015', width: 2.4, opacity: 0.8 }),
      line(at(u, FLOOR), FLOOR, at(u, H), H, { stroke: '#2f2015', width: 2.2, opacity: 0.85 }),
    );
  }
  out.push(
    rect(0, FLOOR, W, 70, {
      fill: linear(0, FLOOR, 0, FLOOR + 70, [0, alpha('#120a06', 0.55)], [1, alpha('#120a06', 0)]),
    }),
    soft(660, 730, 460, '#e8c088', 0.2, 0.3),
  );
  return out;
}
/** 牆上的鏡子：木雕的框、照出暗暗的房間 */
function mirror(): Shape[] {
  const glass = 'M578 172C578 118 612 96 653 96C694 96 728 118 728 172V338H578Z';
  const frame =
    'M556 172C556 104 600 74 632 70C638 52 668 52 674 70C706 74 750 104 750 172V346C756 352 756 362 746 364H560C550 362 550 352 556 346Z';
  return [
    soft(664, 368, 130, '#120a06', 0.34, 0.16),
    path(frame, { fill: '#120a06', opacity: 0.34 }),
    path(frame, {
      fill: linear(556, 70, 750, 364, [0, '#d0ab62'], [0.45, '#96733a'], [1, '#6b4f27']),
      stroke: INK,
      width: 3,
      join: 'round',
    }),
    /* 框上的雕花 */
    path(
      'M653 60C661 68 661 78 653 84C645 78 645 68 653 60ZM640 80C626 80 614 88 604 100M666 80C680 80 692 88 702 100M566 182V330M740 182V330M588 354H718',
      { stroke: '#e6c988', width: 3, cap: 'round', opacity: 0.85 },
    ),
    ...[
      [567, 172],
      [739, 172],
      [567, 340],
      [739, 340],
    ].map(([x, y]) => circle(x!, y!, 7, { fill: '#e0bd78', stroke: '#5a411e', width: 2 })),
    path(glass, {
      fill: linear(578, 96, 728, 338, [0, '#93a4a4'], [0.4, '#5a6b6d'], [1, '#2c3638']),
      stroke: '#3a2a15',
      width: 4,
    }),
    {
      type: 'group',
      clip: glass,
      items: [
        /* 對面的門開了一條縫 */
        rect(640, 176, 62, 170, { fill: '#26302f' }),
        rect(688, 180, 14, 170, { fill: '#0a0d0e' }),
        circle(682, 270, 3, { fill: '#c9b078' }),
        path('M578 300C620 292 690 292 728 300V340H578Z', { fill: '#1c2425', opacity: 0.8 }),
        path('M566 250L676 84H712L578 292Z', { fill: '#ffffff', opacity: 0.13 }),
        path('M578 330L720 118V146L602 338Z', { fill: '#ffffff', opacity: 0.09 }),
        /* 水銀剝落 */
        ...[
          [586, 330, 20],
          [724, 326, 24],
          [600, 116, 16],
          [722, 150, 12],
        ].map(([x, y, s]) => soft(x!, y!, s!, '#15100a', 0.7)),
      ],
    },
  ];
}
/** 抽屜櫃與上面的東西 */
function dresser(): Shape[] {
  const wood = '#6d4a2d';
  const pull = (x: number, y: number): Shape[] => [
    path(`M${x - 17} ${y}C${x - 15} ${y + 15} ${x + 15} ${y + 15} ${x + 17} ${y}`, {
      stroke: '#2f2010',
      width: 7,
      cap: 'round',
    }),
    path(`M${x - 17} ${y}C${x - 15} ${y + 14} ${x + 15} ${y + 14} ${x + 17} ${y}`, {
      stroke: GOLD,
      width: 4,
      cap: 'round',
    }),
    circle(x - 17, y, 4.6, { fill: '#d9b872' }),
    circle(x + 17, y, 4.6, { fill: '#d9b872' }),
  ];
  const out: Shape[] = [
    soft(240, 652, 210, '#0d0705', 0.75, 0.16),
    path('M112 622L104 652H124L134 622ZM346 622L356 652H376L368 622Z', {
      fill: '#3f2a18',
      stroke: INK,
      width: 2,
    }),
    ...plank(104, 384, 272, 246, wood, 5),
  ];
  for (const y of [400, 476, 552]) {
    out.push(...panel(118, y, 244, 66, wood));
    out.push(...pull(182, y + 30), ...pull(298, y + 30));
    out.push(
      circle(240, y + 32, 4, { fill: '#d9b872' }),
      rect(239, y + 33, 2, 8, { fill: '#1a100a' }),
    );
  }
  out.push(
    path('M126 628C170 616 200 640 240 626C280 640 310 616 354 628V640H126Z', {
      fill: '#5a3b22',
      stroke: INK,
      width: 2,
    }),
    ...plank(92, 366, 296, 22, '#7d5636', 4),
    /* 蕾絲桌巾 */
    path(`M168 366H318V384${Array.from({ length: 10 }, () => 'q-7.5 13 -15 0').join('')}Z`, {
      fill: '#cfc4a8',
      stroke: '#8d8263',
      width: 1.6,
    }),
  );
  /* 燭臺 */
  out.push(
    path('M122 366C122 356 136 356 140 350V326H136V320H156V326H152V350C156 356 170 356 170 366Z', {
      fill: GOLD,
      stroke: '#5a411e',
      width: 2,
      join: 'round',
    }),
    path('M139 320V280C141 276 151 276 153 280V320Z', {
      fill: '#e6dcc2',
      stroke: '#8d8263',
      width: 1.6,
    }),
    path('M153 284C157 292 156 300 153 304', { stroke: '#f4ecd6', width: 4, cap: 'round' }),
    line(146, 278, 146, 269, { stroke: INK, width: 2.4 }),
  );
  /* 照片：臉的地方被刮掉 */
  out.push(
    {
      type: 'group',
      x: 232,
      y: 330,
      rotate: -4,
      items: [
        rect(-27, -37, 54, 72, { fill: '#5a3d22', stroke: INK, width: 2, radius: 3 }),
        rect(-20, -30, 40, 58, { fill: '#b9a988' }),
        path('M-16 28C-16 8 -8 2 0 2C8 2 16 8 16 28Z', { fill: '#4d4436' }),
        circle(0, -9, 9, { fill: '#6b604c' }),
        path('M-9 -16L9 -2M-8 -4L9 -14M-10 -10L8 -7', { stroke: '#efe6cf', width: 2.4 }),
      ],
    },
    /* 座鐘 */
    path('M268 366V322C268 300 286 288 304 288C322 288 340 300 340 322V366Z', {
      fill: '#51341d',
      stroke: INK,
      width: 2.4,
    }),
    path('M262 366H346V358H262Z', { fill: '#6d4a2d', stroke: INK, width: 2 }),
    circle(304, 322, 22, { fill: '#e4dabd', stroke: GOLD, width: 4 }),
    path('M304 322L304 307M304 322L294 328', { stroke: INK, width: 2.6, cap: 'round' }),
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return circle(304 + Math.sin(a) * 17, 322 - Math.cos(a) * 17, i % 3 ? 1 : 1.8, { fill: INK });
    }),
  );
  return out;
}
/** 兩幅小畫 */
function pictures(): Shape[] {
  const frame = (
    x: number,
    y: number,
    w: number,
    h: number,
    turn: number,
    art: Shape[],
  ): Shape => ({
    type: 'group',
    x,
    y,
    rotate: turn,
    items: [
      line(0, -h / 2 - 26, -w * 0.3, -h / 2, { stroke: INK, width: 1.6 }),
      line(0, -h / 2 - 26, w * 0.3, -h / 2, { stroke: INK, width: 1.6 }),
      circle(0, -h / 2 - 27, 3.4, { fill: '#c9b078' }),
      rect(-w / 2 + 4, -h / 2 + 6, w, h, { fill: '#120a06', opacity: 0.35 }),
      ...plank(-w / 2, -h / 2, w, h, '#7a5a34', 2),
      rect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, { fill: '#c9bd9c', stroke: INK, width: 1.6 }),
      {
        type: 'group',
        clip: `M${-w / 2 + 14} ${-h / 2 + 14}H${w / 2 - 14}V${h / 2 - 14}H${-w / 2 + 14}Z`,
        items: art,
      },
    ],
  });
  return [
    frame(858, 178, 112, 88, -2, [
      rect(-60, -50, 120, 100, { fill: '#8c9a97' }),
      circle(20, -14, 9, { fill: '#e8dcb4' }),
      path('M-60 8C-30 -10 -10 14 14 2C32 -6 50 4 60 0V50H-60Z', { fill: '#5b6a58' }),
      path('M-60 22C-20 12 20 26 60 16V50H-60Z', { fill: '#3e4a3c' }),
      path('M-28 16V-4L-20 -14L-12 -4V16Z', { fill: '#2c2a26' }),
    ]),
    frame(868, 324, 74, 92, 5, [
      rect(-40, -50, 80, 100, { fill: '#5d4a3a' }),
      path('M-24 50C-24 18 -12 10 0 10C12 10 24 18 24 50Z', { fill: '#231b17' }),
      path('M-11 12C-15 -18 -8 -26 0 -26C8 -26 15 -18 11 12Z', { fill: '#cbb394' }),
      path(
        'M-13 -4C-16 -28 -8 -32 0 -32C10 -32 16 -26 13 -4C10 -16 4 -20 -4 -19C-9 -18 -12 -12 -13 -4Z',
        { fill: '#2f221a' },
      ),
      path('M-5 -7h3M3 -7h3', { stroke: '#2f221a', width: 2 }),
    ]),
  ];
}
/** 扶手椅：破掉的坐墊 */
function chair(): Shape[] {
  const cloth = '#7a3f3a';
  const dark = mix(cloth, '#14080a', 0.42);
  const back =
    'M1012 640C1000 560 1002 480 1020 452C1044 428 1156 428 1180 452C1198 480 1200 560 1188 640Z';
  return [
    soft(1100, 742, 190, '#0d0705', 0.78, 0.2),
    path('M1000 716L992 748H1008L1020 716ZM1180 716L1192 748H1208L1200 716Z', {
      fill: '#3a2616',
      stroke: INK,
      width: 2,
    }),
    path(back, {
      fill: linear(1000, 440, 1200, 640, [0, mix(cloth, '#ffd9b8', 0.14)], [1, dark]),
      stroke: INK,
      width: 3,
      join: 'round',
    }),
    path('M1026 466C1050 444 1150 444 1174 466', {
      stroke: GOLD,
      width: 3,
      dash: [2, 7],
      cap: 'round',
    }),
    /* 拉釦 */
    ...[
      [1064, 498],
      [1100, 498],
      [1136, 498],
      [1082, 540],
      [1118, 540],
      [1064, 582],
      [1100, 582],
      [1136, 582],
    ].flatMap(([x, y]) => [
      path(`M${x! - 13} ${y! - 15}L${x} ${y}L${x! + 13} ${y! - 15}M${x} ${y}V${y! + 15}`, {
        stroke: dark,
        width: 2,
        opacity: 0.75,
        cap: 'round',
      }),
      circle(x!, y!, 4.4, { fill: '#a8645a', stroke: dark, width: 1.6 }),
    ]),
    path('M1010 640C1040 612 1160 612 1190 640V690H1010Z', {
      fill: linear(0, 616, 0, 690, [0, mix(cloth, '#ffd9b8', 0.24)], [1, cloth]),
      stroke: INK,
      width: 3,
      join: 'round',
    }),
    /* 裂開的坐墊 */
    path('M1078 640C1096 632 1112 646 1134 636C1126 650 1104 656 1078 640Z', {
      fill: '#d8cba6',
      stroke: dark,
      width: 2,
    }),
    path('M1006 688H1194V718H1006Z', {
      fill: linear(0, 688, 0, 718, [0, cloth], [1, dark]),
      stroke: INK,
      width: 3,
      join: 'round',
    }),
    ...[-1, 1].map(
      (s): Shape => ({
        type: 'group',
        x: 1100,
        y: 0,
        mirror: s < 0,
        items: [
          path(
            'M84 584C84 562 128 560 130 586C130 612 122 626 122 650V720H86V640C84 622 84 604 84 584Z',
            {
              fill: linear(84, 0, 130, 0, [0, mix(cloth, '#ffd9b8', 0.18)], [1, dark]),
              stroke: INK,
              width: 3,
              join: 'round',
            },
          ),
          path('M93 588C94 574 120 574 121 588C121 602 94 602 93 588Z', {
            fill: mix(cloth, '#ffd9b8', 0.1),
            stroke: dark,
            width: 2,
          }),
        ],
      }),
    ),
  ];
}
/** 牆角的蜘蛛網 */
const web = (x: number, s: 1 | -1): Shape => {
  const ray = (a: number, k: number): Pt => [x + s * Math.cos(a) * k, 30 + Math.sin(a) * k];
  const angles = [0.02, 0.4, 0.8, 1.2, 1.55];
  let d = angles.map((a) => polygon([[x, 30], ray(a, 120)], false)).join('');
  for (const k of [36, 66, 98])
    d += smooth(
      angles.flatMap((a, i): Pt[] =>
        i ? [ray((a + angles[i - 1]!) / 2, k * 0.86), ray(a, k)] : [ray(a, k)],
      ),
    );
  return path(d, { stroke: '#d9d6c6', width: 1.3, opacity: 0.42 });
};

export function room(seed: number): Shape[] {
  return [
    ...wall(seed),
    ...floor(seed),
    web(0, 1),
    web(W, -1),
    ...mirror(),
    ...pictures(),
    ...dresser(),
    ...chair(),
    /* 房間四周比較暗 */
    rect(0, 0, W, H, {
      fill: radial(
        W / 2,
        360,
        860,
        [0, alpha('#0d0705', 0)],
        [0.55, alpha('#0d0705', 0.06)],
        [1, alpha('#0d0705', 0.5)],
      ),
    }),
  ];
}

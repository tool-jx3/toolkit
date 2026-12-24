/** 開場圖：室內 */
import type { Shape } from '../index';
import {
  beam,
  blocks,
  books,
  bottle,
  candle,
  circle,
  createRandom,
  dust,
  flame,
  glow,
  H,
  linear,
  mix,
  num,
  type Pt,
  path,
  persp,
  polygon,
  pool,
  radial,
  rect,
  smoke,
  vignette,
  W,
} from './kit';

const group = (
  items: Shape[],
  at: Omit<Extract<Shape, { type: 'group' }>, 'type' | 'items'> = {},
): Shape => ({
  type: 'group',
  items,
  ...at,
});
/** 桌面：上緣受光 */
const table = (y: number, color: string): Shape[] => [
  rect(0, y, W, H - y, {
    fill: linear(
      0,
      y,
      0,
      H,
      [0, mix(color, '#ffffff', 0.16)],
      [0.05, color],
      [1, mix(color, '#000000', 0.7)],
    ),
  }),
  ...[0.18, 0.42, 0.7].map((k) =>
    rect(0, y + (H - y) * k, W, 2, { fill: '#000000', opacity: 0.28 }),
  ),
];

/** 檔案室：兩排架子、吊燈、桌上一份蓋了章的檔案 */
export function archive(): Shape[] {
  const r = createRandom('opening-archive');
  const p = persp(600, 210);
  const out: Shape[] = [rect(0, 0, W, H, { fill: '#0e1113' })];
  const steel = '#4d575c';
  const lamp = '#ffe2a0';
  out.push(
    path(polygon([p(-700, 900, 6), p(1900, 900, 6), [W, H], [0, H]]), {
      fill: linear(0, 320, 0, H, [0, '#3a3a36'], [1, '#121314']),
    }),
    rect(p(60, 0, 6)[0], p(0, -300, 6)[1], p(1140, 0, 6)[0] - p(60, 0, 6)[0], 220, {
      fill: '#1b1f21',
    }),
    glow(600, 190, 230, lamp, 0.42),
  );
  /* 由遠到近的架子 */
  const zs = [1, 1.34, 1.82, 2.5, 3.5, 5];
  for (let i = zs.length - 2; i >= 0; i--) {
    const [z0, z1] = [zs[i]!, zs[i + 1]! * 0.97];
    const dim = Math.min(0.8, Math.abs(i - 1.6) * 0.24 + 0.08);
    for (const s of [-1, 1]) {
      const X = 600 + s * 400;
      const q = (y: number, z: number): Pt => p(X, y, z);
      const c = mix(steel, '#07090a', dim);
      out.push(
        path(polygon([q(-240, z0), q(-240, z1), q(700, z1), q(700, z0)]), {
          fill: mix(c, '#000000', 0.55),
        }),
      );
      for (let row = 0; row < 5; row++) {
        const [y0, y1] = [-230 + row * 186, -230 + (row + 1) * 186];
        const n = 5;
        for (let b = 0; b < n; b++) {
          if (r.next() < 0.14) continue;
          const [za, zb] = [z0 + ((z1 - z0) * (b + 0.08)) / n, z0 + ((z1 - z0) * (b + 0.92)) / n];
          const top = y0 + r.range(34, 66);
          const box = mix(
            r.pick(['#a98a5c', '#8c7350', '#6f7d76', '#99805a', '#7a6a52']),
            '#07090a',
            dim + r.range(0, 0.18),
          );
          out.push(
            path(polygon([q(top, za), q(top, zb), q(y1 - 12, zb), q(y1 - 12, za)]), { fill: box }),
          );
          const [la, lb] = [za + (zb - za) * 0.25, za + (zb - za) * 0.75];
          out.push(
            path(polygon([q(top + 40, la), q(top + 40, lb), q(top + 78, lb), q(top + 78, la)]), {
              fill: mix(box, '#ffffff', 0.5),
            }),
          );
        }
        out.push(
          path(polygon([q(y1 - 12, z0), q(y1 - 12, z1), q(y1, z1), q(y1, z0)]), {
            fill: mix(c, '#ffffff', 0.18),
          }),
        );
      }
      out.push(
        path(
          polygon([
            q(-240, z0),
            p(X - s * 0 + s * 16, -240, z0),
            p(X + s * 16, 700, z0),
            q(700, z0),
          ]),
          { fill: mix(c, '#ffffff', 0.12) },
        ),
      );
    }
  }
  return [
    ...out,
    rect(598, -10, 4, 74, { fill: '#050606' }),
    glow(600, 104, 330, lamp, 0.7),
    beam(
      [
        [540, 96],
        [660, 96],
        [980, 560],
        [220, 560],
      ],
      [600, 90],
      [600, 560],
      lamp,
      0.4,
    ),
    path('M600 52C566 58 540 78 532 104H668C660 78 634 58 600 52Z', {
      fill: linear(532, 0, 668, 0, [0, '#1e2a28'], [0.4, '#5d7f76'], [1, '#16201e']),
    }),
    path('M540 104H660Q600 120 540 104Z', { fill: '#fff6d8' }),
    /* 桌子與檔案夾 */
    pool(600, 420, 420, lamp, 0.4),
    path(
      polygon([
        [330, 392],
        [870, 392],
        [980, 520],
        [220, 520],
      ]),
      { fill: linear(0, 392, 0, 520, [0, '#6b5238'], [1, '#33261a']) },
    ),
    rect(220, 520, 760, 18, { fill: '#1d150e' }),
    path(
      polygon([
        [470, 398],
        [560, 398],
        [568, 390],
        [640, 390],
        [646, 398],
        [734, 398],
        [770, 494],
        [434, 494],
      ]),
      { fill: '#caa768', stroke: '#6f5426', width: 2 },
    ),
    path(
      polygon([
        [486, 408],
        [722, 408],
        [750, 482],
        [456, 482],
      ]),
      { fill: '#e9dcbc' },
    ),
    ...[0, 1, 2, 3].map((i) =>
      rect(492 - i * 5, 420 + i * 14, i === 3 ? 90 : 150, 5, {
        fill: i === 1 ? '#201c18' : '#8f8468',
      }),
    ),
    group(
      [
        rect(-52, -18, 104, 36, { stroke: '#c2281e', width: 5, radius: 5 }),
        rect(-36, -5, 72, 10, { fill: '#c2281e' }),
      ],
      { x: 680, y: 446, rotate: -11, stretch: 0.74, opacity: 0.9 },
    ),
    ...dust(r, 60, [380, 110, 820, 480], '#ffefc4'),
    ...vignette(),
  ];
}

/** 天平與九枚金幣 */
export function scales(): Shape[] {
  const r = createRandom('opening-scales');
  const gold = linear(0, -10, 0, 10, [0, '#ffe7a4'], [0.5, '#c9983f'], [1, '#6b4817']);
  const coin = (x: number, y: number, s = 1): Shape =>
    group(
      [
        circle(0, 7, 24, { fill: '#5d3d10' }),
        circle(0, 0, 24, {
          fill: linear(-20, -20, 20, 20, [0, '#ffeeb0'], [0.5, '#dba63f'], [1, '#8a5d1b']),
        }),
        circle(0, 0, 17, { stroke: '#8a5d1b', width: 2 }),
        path('M0 -9L9 0L0 9L-9 0Z', { fill: '#8a5d1b', opacity: 0.8 }),
      ],
      { x, y, scale: s, stretch: 0.42 },
    );
  const tilt = 7;
  const [cx, cy, arm] = [600, 122, 250];
  const end = (s: number): Pt => [
    cx + Math.cos((tilt * Math.PI) / 180) * arm * s,
    cy + Math.sin((tilt * Math.PI) / 180) * arm * s,
  ];
  const pan = (s: number, coins: number): Shape[] => {
    const [x, y] = end(s);
    const b = y + 190;
    return [
      path(
        `M${num(x)} ${num(y)}L${num(x - 92)} ${num(b)}M${num(x)} ${num(y)}L${num(x + 92)} ${num(b)}M${num(x)} ${num(y)}L${num(x + 14)} ${num(b - 12)}`,
        { stroke: '#d9ad55', width: 2.6 },
      ),
      circle(x, y, 9, { fill: '#e6bd62', stroke: '#5b3d13', width: 2 }),
      glow(x, b, 130, '#ffcf6b', 0.24),
      group([circle(0, 0, 104, { fill: '#5a3d13' })], { x, y: b, stretch: 0.2 }),
      ...Array.from({ length: coins }, (_, i) =>
        coin(x + (i - (coins - 1) / 2) * 44, b - 10 - (i % 2) * 5, 0.95),
      ),
      path(
        `M${num(x - 104)} ${num(b)}C${num(x - 84)} ${num(b + 52)} ${num(x + 84)} ${num(b + 52)} ${num(x + 104)} ${num(b)}C${num(x + 60)} ${num(b + 22)} ${num(x - 60)} ${num(b + 22)} ${num(x - 104)} ${num(b)}Z`,
        {
          fill: linear(
            x - 104,
            0,
            x + 104,
            0,
            [0, '#7a5520'],
            [0.35, '#ffe2a0'],
            [0.6, '#c08f3a'],
            [1, '#5a3d13'],
          ),
        },
      ),
    ];
  };
  return [
    ...blocks(r, [0, 0, W, H], '#4a3f31', [120, 54], (x, y) =>
      Math.min(0.78, Math.hypot(x - 600, y - 190) / 640),
    ),
    path('M400 500V176Q400 20 600 16Q800 20 800 176V500Z', { fill: '#0e0b08' }),
    path('M424 500V178Q424 44 600 40Q776 44 776 178V500Z', {
      fill: linear(424, 0, 776, 0, [0, '#23190f'], [0.5, '#493522'], [1, '#1d140c']),
    }),
    rect(598, 40, 4, 460, { fill: '#0e0b08' }),
    glow(600, 210, 430, '#ffb757', 0.45),
    ...candle(196, 452, 150, 26),
    ...candle(150, 456, 96, 24),
    ...candle(1004, 452, 128, 26),
    ...candle(1052, 456, 182, 24),
    ...table(448, '#4a3322'),
    pool(600, 470, 460, '#ffbf66', 0.42),
    /* 柱子與底座 */
    path('M500 470C500 440 560 446 574 424L590 150H610L626 424C640 446 700 440 700 470Z', {
      fill: linear(
        500,
        0,
        700,
        0,
        [0, '#6b4817'],
        [0.42, '#ffe2a0'],
        [0.6, '#b98636'],
        [1, '#4a310f'],
      ),
    }),
    rect(478, 466, 244, 18, {
      fill: linear(478, 0, 722, 0, [0, '#5a3d13'], [0.4, '#e6bd62'], [1, '#4a310f']),
      radius: 6,
    }),
    ...pan(-1, 4),
    ...pan(1, 4),
    group(
      [
        rect(-arm - 6, -8, arm * 2 + 12, 16, { fill: gold, radius: 8 }),
        path('M-60 -8Q0 -40 60 -8Z', { fill: '#c9983f' }),
      ],
      { x: cx, y: cy, rotate: tilt },
    ),
    circle(cx, cy, 24, {
      fill: radial(cx - 7, cy - 8, 30, [0, '#fff3c8'], [0.5, '#d3a048'], [1, '#5a3d13']),
    }),
    path(`M${cx} ${cy - 22}L${cx + 10} ${cy - 66}L${cx} ${cy - 84}L${cx - 10} ${cy - 66}Z`, {
      fill: '#e6bd62',
      stroke: '#5a3d13',
      width: 2,
    }),
    coin(600, 510, 1.5),
    glow(600, 508, 90, '#ffd98a', 0.5),
    ...dust(r, 40, [220, 40, 980, 470], '#ffe3ae'),
    ...vignette(),
  ];
}

/** 夜裡的走廊，只剩一部電梯亮著 */
export function elevator(): Shape[] {
  const r = createRandom('opening-elevator');
  const light = '#ffe0a0';
  const panel = (x: number, w: number): Shape[] => [
    rect(x, 70, w, 400, { fill: linear(0, 70, 0, 470, [0, '#26302f'], [1, '#151b1b']) }),
    rect(x + 14, 86, w - 28, 260, { stroke: '#3c4a48', width: 3 }),
    rect(x + 14, 362, w - 28, 94, { stroke: '#3c4a48', width: 3 }),
  ];
  const doorHalf = (x: number, w: number, s: 1 | -1): Shape[] => [
    rect(x, 118, w, 352, {
      fill: linear(
        x,
        0,
        x + w,
        0,
        [0, s > 0 ? '#caa766' : '#4e3c20'],
        [0.5, '#8f7340'],
        [1, s > 0 ? '#4e3c20' : '#caa766'],
      ),
    }),
    ...[0, 1, 2, 3, 4].map((i) =>
      path(
        `M${x + w / 2} ${140 + i * 64}L${x + w - 14} ${172 + i * 64}L${x + w / 2} ${204 + i * 64}L${x + 14} ${172 + i * 64}Z`,
        { stroke: '#3a2c15', width: 3, opacity: 0.75 },
      ),
    ),
  ];
  const floor = persp(600, 330);
  return [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, 470, [0, '#101616'], [1, '#1c2423']) }),
    ...[0, 116, 232, 852, 968, 1084].flatMap((x) => panel(x, 104)),
    rect(0, 0, W, 60, { fill: '#0b1010' }),
    rect(0, 58, W, 5, { fill: '#5c4c2c' }),
    /* 地毯 */
    path(
      polygon([
        [0, 470],
        [W, 470],
        [W, H],
        [0, H],
      ]),
      { fill: linear(0, 470, 0, H, [0, '#2a1114'], [1, '#0c0506']) },
    ),
    ...[-5, -4, -3, -2, 2, 3, 4, 5].map((i) =>
      path(
        polygon([
          floor(600 + i * 120, 470, 1),
          floor(600 + i * 120 + 14, 470, 1),
          [600 + i * 330 + 30, H],
          [600 + i * 330, H],
        ]),
        { fill: '#5a2a24', opacity: 0.5 },
      ),
    ),
    /* 門框 */
    rect(366, 70, 468, 400, {
      fill: linear(366, 0, 834, 0, [0, '#3b2d16'], [0.5, '#a58548'], [1, '#33270f']),
    }),
    rect(384, 88, 432, 382, { fill: '#130e07' }),
    /* 裡面 */
    rect(520, 118, 160, 352, {
      fill: linear(0, 118, 0, 470, [0, '#fffbe9'], [0.5, light], [1, '#b98a45']),
    }),
    rect(520, 330, 160, 7, { fill: '#8a6a38' }),
    ...[546, 600, 654].map((x) => rect(x - 1, 118, 2, 352, { fill: '#c79c55', opacity: 0.6 })),
    ...doorHalf(396, 130, 1),
    ...doorHalf(674, 130, -1),
    glow(600, 290, 360, light, 0.55),
    beam(
      [
        [526, 470],
        [674, 470],
        [900, H],
        [300, H],
      ],
      [600, 460],
      [600, H],
      light,
      0.75,
    ),
    /* 樓層指針 */
    path('M524 88A76 76 0 0 1 676 88Z', { fill: '#1a1309', stroke: '#d8b469', width: 5 }),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI + (Math.PI * (i + 0.5)) / 9;
      return circle(600 + Math.cos(a) * 58, 86 + Math.sin(a) * 58, i === 6 ? 6 : 4, {
        fill: i === 6 ? '#ff6a4a' : '#d8b469',
      });
    }),
    path('M596 86L642 46L604 88Z', { fill: '#ff6a4a' }),
    circle(600, 86, 7, { fill: '#d8b469' }),
    /* 按鈕 */
    rect(844, 256, 34, 78, { fill: '#8f7340', radius: 5, stroke: '#30240f', width: 2 }),
    circle(861, 278, 8, { fill: '#30240f' }),
    glow(861, 312, 60, '#ff7a4a', 0.8),
    circle(861, 312, 8, { fill: '#ffd0a8' }),
    /* 壁燈：都熄了 */
    ...[168, 1020].flatMap((x) => [
      rect(x - 3, 190, 6, 34, { fill: '#5c4c2c' }),
      path(`M${x - 22} 190L${x - 13} 152H${x + 13}L${x + 22} 190Z`, { fill: '#39403c' }),
    ]),
    /* 盆栽的影子 */
    ...[300, 904].map((x) =>
      group(
        [
          path(
            'M0 0C-30 -60 -70 -80 -84 -76C-50 -50 -24 -20 -6 0ZM0 0C30 -70 66 -96 88 -88C56 -60 26 -26 8 0ZM0 0C-14 -70 -20 -120 -8 -148C10 -116 14 -60 6 0ZM-28 0H34L26 66H-20Z',
            { fill: '#070b0a' },
          ),
        ],
        { x, y: 430 },
      ),
    ),
    ...dust(r, 34, [440, 120, 760, 620], '#fff0cc'),
    ...vignette(),
  ];
}

/** 煉金術師的工作室 */
export function lab(): Shape[] {
  const r = createRandom('opening-lab');
  const brew = '#7dff9a';
  const tones = ['#ff6f91', '#6fc6ff', '#ffc75f', '#b98cff', '#7dff9a', '#ff9d5c'];
  const shelf = (x: number, y: number, w: number, k: number): Shape[] => {
    const out: Shape[] = [];
    let at = x + 26;
    let i = k;
    while (at < x + w - 20) {
      const bw = r.range(34, 52);
      const c = r.pick(tones);
      out.push(glow(at, y - 26, 58, c, 0.42), ...bottle(at, y, bw, r.range(54, 92), c, i++));
      at += bw + r.range(8, 22);
    }
    return [
      ...out,
      rect(x, y, w, 14, { fill: linear(0, y, 0, y + 14, [0, '#8a6038'], [1, '#2c1c10']) }),
      path(
        `M${x + 24} ${y + 14}V${y + 44}L${x + 54} ${y + 14}ZM${x + w - 24} ${y + 14}V${y + 44}L${x + w - 54} ${y + 14}Z`,
        { fill: '#2c1c10' },
      ),
    ];
  };
  return [
    ...blocks(r, [0, 0, W, H], '#463a52', [110, 50], (x, y) =>
      Math.min(0.72, Math.hypot(x - 600, y - 300) / 680),
    ),
    glow(600, 300, 520, brew, 0.26),
    /* 窗 */
    path('M530 206V88Q530 26 600 22Q670 26 670 88V206Z', { fill: '#120e18' }),
    path('M542 196V90Q542 38 600 34Q658 38 658 90V196Z', {
      fill: linear(0, 34, 0, 196, [0, '#8fa4e8'], [1, '#3b3f78']),
    }),
    circle(624, 78, 17, { fill: '#fdf6d8' }),
    glow(624, 78, 70, '#e8ecff', 0.6),
    rect(597, 34, 6, 164, { fill: '#120e18' }),
    rect(542, 112, 116, 6, { fill: '#120e18' }),
    ...shelf(96, 146, 340, 0),
    ...shelf(764, 146, 340, 1),
    ...shelf(60, 288, 320, 2),
    ...shelf(820, 288, 320, 0),
    /* 乾燥的草藥 */
    ...[456, 486, 716, 746].map((x, i) =>
      group(
        [
          path(
            'M0 0V26M0 22C-16 40 -20 64 -8 84M0 22C16 40 20 64 8 84M0 22V92M0 40C-10 50 -14 60 -16 72M0 40C10 50 14 60 16 72',
            { stroke: ['#8aa05c', '#a07f5c', '#7d9468', '#a5746a'][i]!, width: 5, cap: 'round' },
          ),
          rect(-6, 18, 12, 7, { fill: '#c9a86a' }),
        ],
        { x, y: 0 },
      ),
    ),
    ...table(476, '#3d2718'),
    /* 火與大鍋 */
    glow(600, 500, 230, '#ff8a3c', 0.6),
    path('M470 520L500 470H700L730 520Z', { fill: '#1b1310' }),
    ...[520, 560, 602, 644, 684].map((x, i) => flame(x, 512, 32 + (i % 2) * 14)),
    path('M452 334C416 388 440 494 600 498C760 494 784 388 748 334Z', {
      fill: linear(
        440,
        0,
        760,
        0,
        [0, '#15171f'],
        [0.32, '#4b5263'],
        [0.55, '#262a35'],
        [1, '#0a0b10'],
      ),
    }),
    path('M470 400C476 440 500 466 536 478', {
      stroke: '#8a95ad',
      width: 7,
      cap: 'round',
      opacity: 0.55,
    }),
    group(
      [
        circle(0, 0, 162, { fill: '#363c4a' }),
        circle(0, 0, 146, { fill: '#0d1512' }),
        circle(0, 10, 138, {
          fill: radial(0, 0, 138, [0, '#eaffdf'], [0.45, brew], [1, '#1f7a48']),
        }),
      ],
      { x: 600, y: 334, stretch: 0.21 },
    ),
    ...[
      [548, 330, 17],
      [592, 322, 25],
      [640, 332, 15],
      [668, 326, 10],
      [520, 326, 9],
      [612, 290, 9],
      [566, 272, 7],
      [640, 262, 6],
    ].map(([x, y, s]) =>
      circle(x!, y!, s!, {
        fill: radial(
          x! - s! * 0.3,
          y! - s! * 0.4,
          s! * 1.2,
          [0, '#ffffff'],
          [0.4, '#b8ffc4'],
          [1, '#35b56c'],
        ),
        stroke: '#dfffe2',
        width: 1.4,
      }),
    ),
    glow(600, 318, 260, brew, 0.6),
    smoke(560, 312, 250, 60, brew, 0.5),
    smoke(630, 314, 290, -54, brew, 0.42),
    smoke(600, 310, 200, 30, '#ffffff', 0.25),
    /* 攤開的紀錄與蠟燭 */
    ...candle(884, 492, 78, 24),
    ...candle(936, 498, 50, 24),
    path('M196 500L300 480L392 498L404 540L298 522L188 544Z', {
      fill: '#e6d6ae',
      stroke: '#6f5830',
      width: 2,
    }),
    path('M300 482L298 520M214 508L288 494M212 518L286 504M314 496L382 508M314 506L384 518', {
      stroke: '#7d6338',
      width: 3,
      cap: 'round',
    }),
    ...dust(r, 44, [360, 60, 840, 330], '#d6ffdc'),
    ...vignette('#07050a'),
  ];
}

/** 月光下的鋼琴與音樂盒 */
export function piano(): Shape[] {
  const r = createRandom('opening-piano');
  const moon = '#cfdcff';
  const win = 'M430 330V104Q430 22 600 16Q770 22 770 104V330Z';
  const keys: Shape[] = [];
  for (let i = 0; i < 24; i++)
    keys.push(
      rect(338 + i * 22, 440, 20.4, 34, {
        fill: linear(0, 440, 0, 474, [0, '#d8d2c4'], [1, '#fffaf0']),
        radius: 2,
      }),
    );
  for (let i = 0; i < 23; i++)
    if (![2, 6].includes(i % 7))
      keys.push(rect(353 + i * 22, 440, 12, 20, { fill: '#0c0a0d', radius: 1.5 }));
  return [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, 520, [0, '#1c1520'], [1, '#2c1e24']) }),
    ...[40, 150, 260, 880, 990, 1100].map((x) =>
      rect(x, 40, 70, 400, { stroke: '#3d2c36', width: 3 }),
    ),
    path(win, { fill: linear(0, 16, 0, 330, [0, '#1d2a55'], [1, '#5a6fb0']) }),
    group(
      [
        circle(672, 96, 34, { fill: '#fffbe6' }),
        glow(672, 96, 150, moon, 0.7),
        ...Array.from({ length: 26 }, () =>
          circle(r.range(440, 760), r.range(30, 200), r.range(0.8, 2.2), {
            fill: '#ffffff',
            opacity: r.range(0.3, 0.9),
          }),
        ),
        path('M430 330V280Q480 240 530 270Q590 220 650 262Q710 236 770 276V330Z', {
          fill: '#131a33',
        }),
      ],
      { clip: win },
    ),
    path(win, { stroke: '#0f0b10', width: 14 }),
    path('M600 16V330M430 128H770M430 230H770', { stroke: '#0f0b10', width: 8 }),
    /* 窗簾 */
    ...[1, -1].map((s) =>
      group(
        [
          path('M-262 0C-240 90 -250 190 -214 300C-200 360 -230 420 -220 500H-330V0Z', {
            fill: linear(-330, 0, -200, 0, [0, '#2a0f1a'], [0.5, '#7a2b40'], [1, '#3a1522']),
          }),
          path('M-300 0C-292 160 -300 320 -290 500M-272 0C-262 150 -266 320 -250 500', {
            stroke: '#1f0a12',
            width: 4,
            opacity: 0.7,
          }),
        ],
        { x: 600, y: 0, mirror: s < 0 },
      ),
    ),
    beam(
      [
        [440, 60],
        [760, 60],
        [1010, 640],
        [500, 640],
      ],
      [600, 60],
      [740, 640],
      moon,
      0.3,
      true,
    ),
    rect(0, 506, W, H - 506, { fill: linear(0, 506, 0, H, [0, '#3a2620'], [1, '#0f0907']) }),
    pool(700, 560, 420, moon, 0.35),
    /* 平台鋼琴 */
    path('M300 262C420 210 560 214 640 150C720 92 880 70 900 200L896 262Z', { fill: '#0b090c' }),
    path('M318 256C430 214 566 216 646 156C722 104 866 88 886 200L884 254Z', {
      fill: linear(318, 100, 884, 260, [0, '#30242c'], [0.5, '#6a5262'], [1, '#1c141a']),
    }),
    path('M640 366L676 180', { stroke: '#0b090c', width: 7 }),
    path('M296 366H904V420H296Z', {
      fill: linear(0, 366, 0, 420, [0, '#4c3a45'], [0.2, '#1f171d'], [1, '#0d0a0d']),
    }),
    path('M296 366C380 352 820 352 904 366Z', { fill: '#120d11' }),
    rect(300, 418, 600, 24, { fill: '#0d0a0d' }),
    rect(300, 438, 36, 42, { fill: '#1a1318' }),
    rect(866, 438, 34, 42, { fill: '#1a1318' }),
    ...keys,
    rect(296, 474, 608, 14, { fill: linear(0, 474, 0, 488, [0, '#5c4754'], [1, '#110d10']) }),
    ...[330, 856].map((x) =>
      path(`M${x} 488H${x + 28}L${x + 20} 600H${x + 8}Z`, { fill: '#0b090c' }),
    ),
    /* 樂譜與音樂盒 */
    path('M486 352L494 262L596 270L598 354Z', { fill: '#efe5cf' }),
    path('M598 354L596 270L640 266L668 282L660 352Z', { fill: '#d9ccb0' }),
    ...[0, 1, 2, 3].flatMap((i) => [
      path(`M502 ${282 + i * 18}L588 ${287 + i * 18}`, { stroke: '#8f8062', width: 2 }),
      circle(516 + i * 18, 283 + i * 17, 4, { fill: '#30241c' }),
      circle(560 - i * 9, 286 + i * 18, 4, { fill: '#30241c' }),
    ]),
    glow(790, 326, 150, '#ffcf7a', 0.6),
    path('M736 306L752 262H838L846 306Z', { fill: '#7d4d2a', stroke: '#2b170b', width: 3 }),
    path('M746 302L758 270H830L838 302Z', { fill: '#c43e55' }),
    rect(730, 306, 122, 50, {
      fill: linear(0, 306, 0, 356, [0, '#c98a4a'], [1, '#5a331a']),
      stroke: '#2b170b',
      width: 3,
      radius: 4,
    }),
    path('M791 318L797 330L791 342L785 330Z', { fill: '#ffe2a0' }),
    path('M790 304V282M790 282C780 276 780 262 790 258C800 262 800 276 790 282ZM778 304H802', {
      stroke: '#ffeec4',
      width: 4,
      cap: 'round',
      join: 'round',
    }),
    ...dust(r, 46, [430, 60, 960, 560], '#e8efff'),
    ...vignette(),
  ];
}

/** 燭光下排好的信 */
export function letters(): Shape[] {
  const r = createRandom('opening-letters');
  const envelope = (x: number, y: number, a: number, wax: string, s = 1): Shape =>
    group(
      [
        rect(-124, -74, 256, 164, { fill: '#000000', opacity: 0.4, radius: 6 }),
        rect(-128, -82, 256, 164, {
          fill: linear(-128, -82, 128, 82, [0, '#fbefd2'], [0.6, '#e2cda0'], [1, '#b0935f']),
          radius: 4,
        }),
        path('M-128 82L-14 -4M128 82L14 -4', { stroke: '#a98c58', width: 2.4 }),
        path('M-128 -80L0 24L128 -80Z', {
          fill: linear(0, -82, 0, 24, [0, '#fff6df'], [1, '#d6bd8a']),
          stroke: '#a98c58',
          width: 2.4,
          join: 'round',
        }),
        circle(0, 20, 28, { fill: mix(wax, '#000000', 0.5) }),
        path(
          'M-27 14C-30 -8 -8 -12 2 -9C22 -12 32 4 26 20C28 38 8 46 -4 42C-24 46 -32 28 -27 14Z',
          {
            fill: radial(
              -8,
              6,
              40,
              [0, mix(wax, '#ffffff', 0.45)],
              [0.5, wax],
              [1, mix(wax, '#000000', 0.4)],
            ),
          },
        ),
        path('M0 4L5 15L17 16L8 24L11 36L0 29L-11 36L-8 24L-17 16L-5 15Z', {
          fill: mix(wax, '#000000', 0.45),
        }),
      ],
      { x, y, rotate: a, scale: s },
    );
  const wood = '#54311f';
  return [
    rect(0, 0, W, H, { fill: wood }),
    ...Array.from({ length: 6 }, (_, i) =>
      rect(0, i * 114, W, 111, {
        fill: mix(wood, i % 2 ? '#000000' : '#d08a4c', r.range(0.05, 0.16)),
      }),
    ),
    ...Array.from({ length: 40 }, () => {
      const [x, y, w] = [r.range(-80, W), r.range(0, H), r.range(120, 420)];
      return path(`M${num(x)} ${num(y)}q${num(w / 2)} ${num(r.range(-10, 10))} ${num(w)} 0`, {
        stroke: '#2a150b',
        width: r.range(1, 2.6),
        opacity: r.range(0.2, 0.5),
      });
    }),
    glow(600, 170, 640, '#ffb558', 0.5),
    envelope(322, 250, -13, '#b3202c'),
    envelope(878, 252, 12, '#2f6f4c'),
    envelope(600, 262, 1.5, '#24508f', 1.1),
    /* 燭台 */
    group(
      [
        circle(0, 0, 78, { fill: '#5a3d13' }),
        circle(0, -8, 74, {
          fill: linear(-74, 0, 74, 0, [0, '#8a5d1b'], [0.35, '#ffe2a0'], [1, '#5a3d13']),
        }),
        circle(0, -6, 50, { fill: '#8a5d1b' }),
      ],
      { x: 600, y: 150, stretch: 0.36 },
    ),
    ...candle(600, 146, 46, 34),
    glow(600, 70, 300, '#ffcf7a', 0.55),
    /* 羽毛筆與墨水 */
    path('M1010 96C1044 40 1106 8 1160 10C1150 62 1104 112 1040 122L972 210Z', {
      fill: linear(980, 200, 1160, 10, [0, '#cfd6e6'], [1, '#6f7f9f']),
    }),
    path('M1156 14C1100 50 1050 92 966 218', { stroke: '#3a4358', width: 3 }),
    rect(918, 92, 66, 60, {
      fill: linear(918, 0, 984, 0, [0, '#1a2233'], [0.4, '#5c6d92'], [1, '#0e1320']),
      radius: 10,
    }),
    rect(934, 76, 34, 20, { fill: '#2c3853', radius: 4 }),
    /* 封蠟條與印章 */
    group(
      [
        rect(-60, -9, 120, 18, { fill: '#b3202c', radius: 3 }),
        rect(-60, -9, 120, 6, { fill: '#ec6a70', radius: 3 }),
      ],
      { x: 214, y: 90, rotate: -24 },
    ),
    group(
      [
        rect(-9, -44, 18, 50, { fill: '#7d4d2a', radius: 8 }),
        rect(-17, 4, 34, 18, { fill: '#d9ad55', radius: 3 }),
      ],
      { x: 116, y: 176, rotate: 58 },
    ),
    ...dust(r, 34, [260, 20, 940, 380], '#ffe9bd'),
    ...vignette('#0a0503', 0.88),
  ];
}

/** 閃電照亮的書房 */
export function study(): Shape[] {
  const r = createRandom('opening-study');
  const cover = ['#6b2f2a', '#2f4d5c', '#5d5a2e', '#4a2f52', '#7a5a34', '#2d4a3a'];
  const bolt = '#cfe4ff';
  const caseAt = (x: number, w: number): Shape[] => [
    rect(x, 30, w, 456, { fill: '#1d130d' }),
    ...[0, 1, 2, 3, 4].flatMap((i) => [
      rect(x + 12, 44 + i * 88, w - 24, 76, { fill: '#0d0806' }),
      ...books(r, x + 16, 118 + i * 88, w - 32, 68, cover),
      rect(x + 8, 118 + i * 88, w - 16, 9, { fill: '#4b3222' }),
    ]),
    rect(x - 6, 18, w + 12, 16, { fill: '#5a3d2a', radius: 3 }),
  ];
  const win = 'M456 330V96Q456 24 600 20Q744 24 744 96V330Z';
  return [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, 486, [0, '#241a18'], [1, '#33231e']) }),
    ...caseAt(40, 330),
    ...caseAt(830, 330),
    path(win, { fill: linear(0, 20, 0, 330, [0, '#223057'], [1, '#8fa9d8']) }),
    group(
      [
        glow(664, 60, 220, bolt, 0.9),
        path('M690 14L646 104L674 100L628 196L652 190L616 268', {
          stroke: '#ffffff',
          width: 7,
          join: 'miter',
        }),
        path('M674 100L706 138M652 190L686 226', { stroke: '#eaf3ff', width: 3 }),
        path('M456 330V250Q500 210 548 246Q600 200 660 244Q706 218 744 254V330Z', {
          fill: '#10162a',
        }),
        ...Array.from({ length: 40 }, () => {
          const [x, y] = [r.range(456, 760), r.range(20, 320)];
          return path(`M${num(x)} ${num(y)}l-7 24`, {
            stroke: '#dfeaff',
            width: 1.6,
            opacity: 0.5,
          });
        }),
      ],
      { clip: win },
    ),
    path(win, { stroke: '#0e0a09', width: 14 }),
    path('M600 20V330M456 132H744M456 232H744', { stroke: '#0e0a09', width: 8 }),
    rect(440, 330, 320, 16, { fill: '#4b3222', radius: 3 }),
    ...[1, -1].map((s) =>
      group(
        [
          path('M-176 0C-150 100 -166 200 -140 280C-128 350 -152 420 -146 486H-232V0Z', {
            fill: linear(-232, 0, -140, 0, [0, '#1f2f2a'], [0.5, '#3f6457'], [1, '#20332d']),
          }),
          path('M-206 0C-198 160 -208 320 -196 486M-184 0C-172 160 -180 300 -166 486', {
            stroke: '#122019',
            width: 4,
            opacity: 0.8,
          }),
        ],
        { x: 600, mirror: s < 0 },
      ),
    ),
    beam(
      [
        [470, 60],
        [730, 60],
        [860, 640],
        [340, 640],
      ],
      [600, 40],
      [600, 640],
      bolt,
      0.32,
      true,
    ),
    /* 地板與地毯 */
    rect(0, 486, W, H - 486, { fill: linear(0, 486, 0, H, [0, '#3a251b'], [1, '#0d0806']) }),
    group(
      [
        circle(0, 0, 380, { fill: '#5c1f26' }),
        circle(0, 0, 344, { stroke: '#c79a58', width: 8 }),
        circle(0, 0, 250, { fill: '#6f2830', stroke: '#c79a58', width: 4 }),
      ],
      { x: 600, y: 566, stretch: 0.2 },
    ),
    /* 空的扶手椅 */
    path('M498 520V330Q498 244 600 240Q702 244 702 330V520Z', { fill: '#120806' }),
    path('M510 500V334Q510 256 600 252Q690 256 690 334V500Z', {
      fill: linear(510, 0, 690, 0, [0, '#4a1a1e'], [0.4, '#a0434a'], [1, '#3a1216']),
    }),
    ...[
      [560, 306],
      [600, 298],
      [640, 306],
      [580, 346],
      [620, 346],
      [560, 384],
      [600, 384],
      [640, 384],
    ].map(([x, y]) => circle(x!, y!, 4.6, { fill: '#2b0d10' })),
    path(
      'M474 404Q474 380 498 380Q524 380 524 404V536H474ZM726 404Q726 380 702 380Q676 380 676 404V536H726Z',
      {
        fill: linear(474, 0, 726, 0, [0, '#6b2a30'], [0.5, '#8f3a42'], [1, '#54191f']),
        stroke: '#120806',
        width: 3,
      },
    ),
    path('M520 440Q600 420 680 440V494H520Z', { fill: '#b8535a', stroke: '#120806', width: 3 }),
    path('M520 494H680V536H520Z', { fill: '#5c2027' }),
    /* 茶几：倒下的杯子 */
    group([circle(0, 0, 74, { fill: '#6b4a30' }), circle(0, -6, 74, { fill: '#8a6242' })], {
      x: 830,
      y: 442,
      stretch: 0.28,
    }),
    path('M822 460H838L846 560H814Z', { fill: '#3a2618' }),
    group(
      [
        path('M0 -14C20 -16 32 -8 32 0C32 8 20 16 0 14C-4 6 -4 -6 0 -14Z', {
          fill: '#dfeaff',
          opacity: 0.8,
        }),
        rect(32, -2, 26, 4, { fill: '#dfeaff', opacity: 0.8 }),
        rect(57, -12, 4, 24, { fill: '#dfeaff', opacity: 0.8 }),
      ],
      { x: 806, y: 430, rotate: 8 },
    ),
    group([circle(0, 0, 30, { fill: '#8f1f2c' })], { x: 790, y: 442, stretch: 0.24 }),
    ...candle(866, 434, 46, 14),
    ...dust(r, 26, [430, 60, 780, 560], '#e4efff'),
    ...vignette(),
  ];
}

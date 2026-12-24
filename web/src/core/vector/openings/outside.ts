/** 開場圖：夜裡的外面 */
import type { Shape } from '../index';
import {
  beam,
  circle,
  createRandom,
  dust,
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

/** 月光下的泉水與陶壺 */
export function fountain(): Shape[] {
  const r = createRandom('opening-fountain');
  const water = '#8fe6ff';
  const arch = (x: number, w: number): string =>
    `M${x} 420V150A${w / 2} ${w / 2} 0 0 1 ${x + w} 150V420Z`;
  const stone = linear(0, 0, 0, 420, [0, '#3d4862'], [1, '#262d42']);
  const jug = (x: number, y: number, s: number, c: string, pour = 0): Shape =>
    group(
      [
        path(
          'M-14 -88H14V-74C40 -62 50 -36 42 -10C36 8 22 12 0 12C-22 12 -36 8 -42 -10C-50 -36 -40 -62 -14 -74Z',
          {
            fill: linear(
              -46,
              0,
              46,
              0,
              [0, mix(c, '#000000', 0.5)],
              [0.35, mix(c, '#ffffff', 0.3)],
              [1, mix(c, '#000000', 0.6)],
            ),
          },
        ),
        rect(-20, -96, 40, 11, { fill: mix(c, '#ffffff', 0.12), radius: 4 }),
        path('M18 -80C46 -84 56 -56 40 -40', {
          stroke: mix(c, '#000000', 0.3),
          width: 8,
          cap: 'round',
        }),
        path('M-40 -34Q0 -20 41 -34M-42 -22Q0 -8 43 -22', {
          stroke: '#f2dcb0',
          width: 3.4,
          opacity: 0.75,
        }),
      ],
      { x, y, scale: s, rotate: pour },
    );
  return [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, 420, [0, '#0b1230'], [1, '#3b5288']) }),
    ...Array.from({ length: 70 }, () =>
      circle(r.range(0, W), r.range(0, 260), r.range(0.7, 2.2), {
        fill: '#ffffff',
        opacity: r.range(0.3, 1),
      }),
    ),
    glow(600, 118, 330, '#dfe9ff', 0.6),
    circle(600, 118, 62, { fill: radial(582, 100, 90, [0, '#ffffff'], [1, '#dfe6f5']) }),
    path(
      'M0 330C120 280 210 300 320 316C440 268 560 300 640 290C760 262 860 304 980 288C1080 270 1150 296 1200 300V430H0Z',
      { fill: '#141c36' },
    ),
    /* 迴廊 */
    path(
      `M0 0V440H1200V0Z${[-226, 10, 246, 482, 718, 954].map((x) => arch(x + 14, 208)).join('')}`,
      { fill: stone },
    ),
    ...[-226, 10, 246, 482, 718, 954].flatMap((x) => [
      path(`M${x + 14} 420V150A104 104 0 0 1 ${x + 222} 150V420`, {
        stroke: '#6f7fa6',
        width: 5,
        opacity: 0.8,
      }),
      path(`M${x + 4} 420V150A114 114 0 0 1 ${x + 232} 150V420`, { stroke: '#171d2e', width: 4 }),
    ]),
    ...[1, 237, 473, 709, 945, 1181].flatMap((x) => [
      rect(x - 25, 146, 52, 12, { fill: '#7f8fb5', radius: 2 }),
      rect(x - 25, 408, 52, 16, { fill: '#5a6789', radius: 2 }),
    ]),
    path(
      polygon([
        [0, 420],
        [W, 420],
        [W, H],
        [0, H],
      ]),
      { fill: linear(0, 420, 0, H, [0, '#4a587c'], [1, '#121728']) },
    ),
    ...[452, 492, 546].map((y) => rect(0, y, W, 2, { fill: '#1b2238', opacity: 0.7 })),
    beam(
      [
        [470, 160],
        [730, 160],
        [930, 600],
        [270, 600],
      ],
      [600, 120],
      [600, 600],
      '#dfe9ff',
      0.26,
      true,
    ),
    pool(600, 470, 400, water, 0.42),
    /* 噴泉 */
    path('M560 440L574 262H626L640 440Z', {
      fill: linear(560, 0, 640, 0, [0, '#39445f'], [0.4, '#aebbd8'], [1, '#2b344c']),
    }),
    path('M480 246C490 300 550 312 600 312C650 312 710 300 720 246Z', {
      fill: linear(480, 0, 720, 0, [0, '#39445f'], [0.35, '#b9c6e2'], [1, '#2b344c']),
    }),
    group([circle(0, 0, 124, { fill: '#c9d5ee' }), circle(0, 4, 110, { fill: '#4fb4d8' })], {
      x: 600,
      y: 246,
      stretch: 0.16,
    }),
    path(
      'M600 176C596 200 596 226 600 246M600 176C570 158 534 176 520 240M600 176C630 158 666 176 680 240M600 176C580 172 560 192 554 242M600 176C620 172 640 192 646 242',
      { stroke: '#dff8ff', width: 5, cap: 'round', opacity: 0.85 },
    ),
    circle(600, 174, 9, { fill: '#ffffff' }),
    glow(600, 200, 160, water, 0.5),
    ...[490, 516, 684, 710].map((x, i) =>
      path(
        `M${x} 262C${x + (i < 2 ? -18 : 18)} 300 ${x + (i < 2 ? -22 : 22)} 350 ${x + (i < 2 ? -22 : 22)} 414`,
        { stroke: '#c9f3ff', width: 6, cap: 'round', opacity: 0.6 },
      ),
    ),
    path('M356 424C360 486 430 506 600 506C770 506 840 486 844 424Z', {
      fill: linear(356, 0, 844, 0, [0, '#2f3954'], [0.35, '#a3b1d0'], [1, '#232b42']),
    }),
    group(
      [
        circle(0, 0, 246, { fill: '#c4d1ec' }),
        circle(0, 6, 224, {
          fill: radial(0, 0, 224, [0, '#d6fbff'], [0.4, '#58c3e6'], [1, '#1c5f8c']),
        }),
        circle(0, 6, 150, { stroke: '#eaffff', width: 3, opacity: 0.7 }),
        circle(0, 6, 90, { stroke: '#eaffff', width: 3, opacity: 0.8 }),
      ],
      { x: 600, y: 424, stretch: 0.13 },
    ),
    jug(250, 516, 1.5, '#b5673c'),
    jug(958, 512, 1.2, '#a2794a'),
    jug(1058, 526, 0.92, '#8c4f3a'),
    ...dust(r, 40, [360, 160, 840, 500], '#e6fbff'),
    ...vignette('#04060f'),
  ];
}

/** 末班車開走之後的月台 */
export function platform(): Shape[] {
  const r = createRandom('opening-platform');
  const p = persp(690, 236);
  const warm = '#ffe3a6';
  const out: Shape[] = [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, 420, [0, '#0a1024'], [1, '#25365f']) }),
    ...Array.from({ length: 50 }, () =>
      circle(r.range(0, 640), r.range(0, 190), r.range(0.6, 1.8), {
        fill: '#ffffff',
        opacity: r.range(0.3, 0.9),
      }),
    ),
    path('M0 300C60 260 120 280 170 262C230 240 300 268 360 250C430 236 520 262 690 236V420H0Z', {
      fill: '#10172e',
    }),
    ...Array.from({ length: 22 }, () =>
      rect(r.range(0, 460), r.range(272, 330), 5, 6, { fill: warm, opacity: r.range(0.3, 0.9) }),
    ),
    /* 軌道 */
    path(polygon([p(-900, 520, 9), p(300, 520, 9), p(300, 520, 1), p(-1200, 700, 1)]), {
      fill: '#11151f',
    }),
    /* 月台 */
    path(polygon([p(310, 470, 12), p(1700, 470, 12), p(1700, 470, 0.36), p(310, 470, 0.36)]), {
      fill: linear(0, 250, 0, H, [0, '#5b6070'], [1, '#2a2d38']),
    }),
    path(polygon([p(310, 470, 12), p(310, 470, 0.36), p(310, 560, 0.36), p(310, 560, 12)]), {
      fill: '#1b1e29',
    }),
    path(polygon([p(350, 470, 12), p(400, 470, 12), p(400, 470, 0.36), p(350, 470, 0.36)]), {
      fill: '#e8b93c',
    }),
    /* 右邊的牆與屋頂 */
    path(polygon([p(1360, -140, 12), p(1360, -140, 0.36), p(1360, 470, 0.36), p(1360, 470, 12)]), {
      fill: linear(700, 0, W, 0, [0, '#4a5268'], [1, '#232838']),
    }),
    path(polygon([p(250, -130, 12), p(1400, -130, 12), p(1400, -130, 0.36), p(250, -130, 0.36)]), {
      fill: linear(0, 0, 0, 236, [0, '#141824'], [1, '#30374b']),
    }),
  ];
  for (const x of [120, 250])
    out.push(
      path(
        polygon([p(x - 700, 640, 10), p(x - 696, 640, 10), p(x - 690, 640, 1), p(x - 704, 640, 1)]),
        { fill: '#9aa6bd' },
      ),
    );
  /* 遠去的車尾燈 */
  const [tx, ty] = p(60, 330, 7);
  out.push(
    rect(tx - 42, ty - 40, 62, 62, { fill: '#1a2238', radius: 5 }),
    rect(tx - 34, ty - 32, 46, 24, { fill: warm }),
    glow(tx - 30, ty + 12, 70, '#ff4a35', 0.95),
    glow(tx + 10, ty + 12, 70, '#ff4a35', 0.95),
    circle(tx - 30, ty + 12, 4, { fill: '#ffd2c6' }),
    circle(tx + 10, ty + 12, 4, { fill: '#ffd2c6' }),
  );
  /* 柱子與燈，由遠到近 */
  const zs = [7.4, 5.2, 3.7, 2.65, 1.9, 1.32];
  zs.forEach((z, i) => {
    const [a, t] = p(560, -130, z);
    const b = p(560, 470, z)[1];
    const w = 34 / z;
    const [lx, ly] = p(860, -118, z);
    const on = i !== 2 && i !== 4;
    const lw = 190 / z;
    out.push(
      rect(lx - lw / 2, ly, lw, 12 / z, { fill: on ? '#fffbe6' : '#565c6b', radius: 4 / z }),
    );
    if (on)
      out.push(
        glow(lx, ly + 10 / z, 340 / z, warm, 0.7),
        beam(
          [
            [lx - lw / 2, ly],
            [lx + lw / 2, ly],
            [lx + lw * 1.3, b],
            [lx - lw * 1.3, b],
          ],
          [0, ly],
          [0, b],
          warm,
          0.3,
        ),
        pool(lx, b, 300 / z, warm, 0.5, 0.16),
      );
    out.push(
      rect(a - w / 2, t, w, b - t, {
        fill: linear(a - w / 2, 0, a + w / 2, 0, [0, '#222838'], [0.6, '#8a94ac'], [1, '#39415a']),
      }),
      rect(a - w * 0.8, b - 16 / z, w * 1.6, 18 / z, { fill: '#2a3042' }),
    );
  });
  /* 看不懂的站名牌 */
  const sign: Shape[] = [
    rect(-150, -46, 300, 92, { fill: '#0b0e16', radius: 6 }),
    rect(-143, -39, 286, 78, { fill: '#e9edf2', radius: 4 }),
    rect(-143, 14, 286, 12, { fill: '#3c7a5a' }),
    path(
      'M-60 -24V2M-72 -14H-46M-70 2L-48 -24M-20 -26L-32 2H-6M-14 -14L-24 -10M22 -26V2M10 -20H36M12 -8H34M36 2L22 -8M64 -26L52 -12H78L62 4M64 -12V4',
      { stroke: '#1d222c', width: 5, cap: 'round', join: 'round' },
    ),
  ];
  out.push(
    rect(916, 100, 5, 46, { fill: '#11141c' }),
    rect(1096, 100, 5, 46, { fill: '#11141c' }),
    group(sign, { x: 1008, y: 190, scale: 0.86 }),
    glow(1008, 190, 200, '#dfe9ff', 0.28),
  );
  /* 長椅與忘在上面的包 */
  out.push(
    path(
      'M880 452H1140V466H880ZM880 408H1140V420H880ZM880 428H1140V438H880ZM900 466V512H912V466ZM1108 466V512H1120V466ZM886 400H896V466H886ZM1124 400H1134V466H1124Z',
      { fill: '#141824' },
    ),
    path('M880 452H1140V456H880ZM880 408H1140V411H880Z', { fill: '#8a94ac' }),
    path('M944 452V418Q944 404 960 404H1004Q1020 404 1020 418V452Z', {
      fill: linear(944, 404, 1020, 452, [0, '#b5673c'], [1, '#5a2e1a']),
    }),
    path('M968 404Q968 388 982 388Q996 388 996 404', { stroke: '#5a2e1a', width: 5 }),
  );
  return [...out, ...dust(r, 26, [560, 120, 1000, 440], '#fff2cc'), ...vignette()];
}

/** 下雨的霓虹巷子 */
export function alley(): Shape[] {
  const r = createRandom('opening-alley');
  const p = persp(600, 262);
  const [cyan, pink, amber] = ['#5fe0ff', '#ff5fb0', '#ffb84a'];
  const out: Shape[] = [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, 340, [0, '#0a0c1c'], [1, '#2a2350']) }),
    glow(600, 262, 330, '#7a6cff', 0.6),
    ...[
      [470, 90, 66],
      [530, 40, 54],
      [580, 110, 60],
      [636, 60, 70],
      [700, 120, 60],
    ].map(([x, y, w]) => rect(x!, y!, w!, 260, { fill: '#141532' })),
    ...Array.from({ length: 60 }, () =>
      rect(r.range(470, 750), r.range(70, 250), 4, 5, {
        fill: r.pick([cyan, amber, '#ffffff']),
        opacity: r.range(0.25, 0.9),
      }),
    ),
    path(polygon([p(200, 640, 9), p(1000, 640, 9), [W + 100, H], [-100, H]]), {
      fill: linear(0, 300, 0, H, [0, '#2a2848'], [1, '#0b0c18']),
    }),
  ];
  const zs = [6.2, 4.2, 2.9, 2.02, 1.42, 1];
  for (let i = 0; i < zs.length - 1; i++) {
    const [zb, za] = [zs[i]!, zs[i + 1]!];
    for (const s of [-1, 1]) {
      const X = 600 + s * 500;
      const top = -r.range(150, 420);
      const q = (y: number, z: number): Pt => p(X, y, z);
      const c = mix(s < 0 ? '#2b2a4a' : '#33264a', '#07070f', 0.12 + i * 0.1);
      out.push(path(polygon([q(top, za), q(top, zb), q(640, zb), q(640, za)]), { fill: c }));
      /* 窗 */
      const at = (u: number): number => 1 / (1 / za + (1 / zb - 1 / za) * u);
      for (let row = 0; row < 6; row++)
        for (let k = 0; k < 3; k++) {
          const [u0, u1] = [0.12 + k * 0.29, 0.3 + k * 0.29];
          const y = -120 + row * 92;
          const lit = r.next() < 0.36;
          out.push(
            path(polygon([q(y, at(u0)), q(y, at(u1)), q(y + 54, at(u1)), q(y + 54, at(u0))]), {
              fill: lit ? r.pick([amber, cyan, '#ffe6b0']) : mix(c, '#000000', 0.45),
              opacity: lit ? 0.78 : 1,
            }),
          );
        }
      /* 直式招牌 */
      const z = at(0.05);
      const color = [cyan, pink, amber][(i + (s > 0 ? 1 : 0)) % 3]!;
      const [x0, y0] = p(X - s * 8, 20 + (i % 2) * 90, z);
      const [w, h] = [70 / z, 220 / z];
      const x = s < 0 ? x0 : x0 - w;
      out.push(
        glow(x + w / 2, y0 + h / 2, 300 / z, color, 0.6),
        rect(x, y0, w, h, { fill: '#0a0a16', stroke: color, width: 5 / z, radius: 8 / z }),
        ...[0, 1, 2, 3].map((n) =>
          group(
            [
              path(
                r.pick([
                  'M-12 -12H12M0 -12V12M-12 2H12',
                  'M-12 -12V12H12V-12ZM-12 0H12',
                  'M-12 -8L0 -14L12 -8M-10 0H10M0 0V13M-12 13H12',
                  'M-12 -12H12L-10 12H12M0 -2L10 6',
                ]),
                { stroke: mix(color, '#ffffff', 0.45), width: 4.5, cap: 'round', join: 'round' },
              ),
            ],
            { x: x + w / 2, y: y0 + (h * (n + 0.5)) / 4, scale: 1.45 / z },
          ),
        ),
        /* 地上的倒影 */
        group(
          [
            rect(-w / 2, 0, w, 190 / z, {
              fill: linear(0, 0, 0, 190 / z, [0, color], [1, '#0b0c18']),
            }),
          ],
          { x: x + w / 2, y: p(0, 650, z)[1], opacity: 0.3 },
        ),
      );
    }
  }
  /* 電線 */
  out.push(
    path('M0 60Q600 190 1200 40M0 120Q600 210 1200 130M140 0Q600 150 1120 0', {
      stroke: '#05050c',
      width: 3.4,
    }),
  );
  /* 掌心裡的呼叫器 */
  out.push(
    glow(600, 392, 250, cyan, 0.5),
    group(
      [
        rect(-112, -66, 224, 142, { fill: '#000000', opacity: 0.5, radius: 20 }),
        rect(-116, -74, 232, 144, {
          fill: linear(0, -74, 0, 70, [0, '#4a4f63'], [0.12, '#282c3a'], [1, '#12141c']),
          radius: 20,
          stroke: '#6d758f',
          width: 2.4,
        }),
        rect(-96, -56, 192, 72, { fill: '#9ff0ff', radius: 8 }),
        rect(-96, -56, 192, 72, {
          fill: linear(0, -56, 0, 16, [0, '#e6fdff'], [1, '#58cfe8']),
          radius: 8,
        }),
        path('M-78 -34H20M-78 -18H60M-78 -2H-10', { stroke: '#0d3a48', width: 7, dash: [12, 5] }),
        ...[-66, -22, 22].map((x) => rect(x - 17, 32, 34, 20, { fill: '#5b6178', radius: 6 })),
        circle(72, 42, 13, { fill: '#ff5f6a' }),
        glow(72, 42, 40, '#ff5f6a', 0.7),
      ],
      { x: 600, y: 390, rotate: -7 },
    ),
  );
  /* 雨 */
  out.push(
    ...Array.from({ length: 90 }, () => {
      const [x, y, l] = [r.range(0, W), r.range(-20, H), r.range(16, 44)];
      return path(`M${num(x)} ${num(y)}l${num(-l * 0.16)} ${num(l)}`, {
        stroke: '#cfe6ff',
        width: 1.5,
        opacity: r.range(0.12, 0.42),
      });
    }),
  );
  return [...out, ...vignette()];
}

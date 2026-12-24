/** 開場圖：地下與石造的地方 */
import type { Shape } from '../index';
import {
  beam,
  blocks,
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

/** 鐵門：鑰匙孔後面有光 */
export function door(): Shape[] {
  const r = createRandom('opening-door');
  const iron = '#4b5564';
  const [x0, x1, top] = [390, 810, 34];
  const plate = (y: number): Shape[] => [
    rect(x0, y, x1 - x0, 46, {
      fill: linear(0, y, 0, y + 46, [0, '#77839a'], [0.18, '#525d70'], [1, '#2a303c']),
    }),
    ...Array.from({ length: 9 }, (_, i) => {
      const x = x0 + 26 + i * 46;
      return [
        circle(x, y + 25, 9, { fill: '#1d222b' }),
        circle(x, y + 22, 8, { fill: radial(x - 3, y + 18, 11, [0, '#c3cddd'], [1, '#4d586a']) }),
      ];
    }).flat(),
  ];
  return [
    ...blocks(r, [0, 0, W, H], '#39414f', [118, 56], (x) =>
      Math.min(0.75, Math.abs(x - 600) / 700),
    ),
    path(
      `M${x0 - 34} ${H}V96Q${x0 - 34} ${top - 40} 600 ${top - 44}Q${x1 + 34} ${top - 40} ${x1 + 34} 96V${H}Z`,
      {
        fill: '#12151b',
      },
    ),
    rect(x0, top, x1 - x0, H, {
      fill: linear(x0, 0, x1, 0, [0, '#262c37'], [0.45, iron], [0.55, iron], [1, '#1f242d']),
    }),
    ...[474, 558, 642, 726].map((x) => rect(x - 1.5, top, 3, H, { fill: '#171b22' })),
    ...[474, 558, 642, 726].map((x) =>
      rect(x + 1.5, top, 1.6, H, { fill: '#7d8aa0', opacity: 0.45 }),
    ),
    ...plate(74),
    ...plate(452),
    /* 門環 */
    circle(600, 178, 26, { fill: '#1b1f27' }),
    circle(600, 174, 24, { fill: radial(592, 166, 34, [0, '#aab6ca'], [1, '#3b4454']) }),
    circle(600, 212, 40, { stroke: '#14171d', width: 15 }),
    circle(600, 210, 40, { stroke: '#8f9bb0', width: 9 }),
    circle(598, 208, 40, { stroke: '#d8e0ec', width: 2, opacity: 0.6 }),
    /* 鎖板 */
    path('M548 288Q600 268 652 288V398Q600 440 548 398Z', { fill: '#12151a' }),
    path('M552 288Q600 271 648 288V394Q600 433 552 394Z', {
      fill: linear(552, 280, 648, 410, [0, '#f0cf86'], [0.4, '#b98a3c'], [1, '#5f421a']),
    }),
    ...[
      [566, 300],
      [634, 300],
      [566, 384],
      [634, 384],
    ].map(([x, y]) => circle(x!, y!, 5, { fill: '#5b3f18', stroke: '#f6dca0', width: 1.4 })),
    path('M600 316A17 17 0 0 1 610 347L616 384H584L590 347A17 17 0 0 1 600 316Z', {
      fill: '#fff6d8',
      stroke: '#4a3110',
      width: 3,
    }),
    glow(600, 350, 210, '#ffcf6b', 0.75),
    beam(
      [
        [590, 330],
        [610, 330],
        [900, 675],
        [430, 675],
      ],
      [600, 340],
      [650, 675],
      '#ffd98a',
      0.42,
    ),
    pool(650, 640, 330, '#ffcf6b', 0.35),
    ...dust(r, 46, [470, 350, 800, 660], '#ffe7b0'),
    ...vignette(),
  ];
}

/** 往下的石階與火把 */
export function stairs(): Shape[] {
  const r = createRandom('opening-stairs');
  const p = persp(600, 262);
  const out: Shape[] = [rect(0, 0, W, H, { fill: '#0a0b0f' })];
  const zs = [1, 1.35, 1.85, 2.6, 3.8, 5.8, 9];
  const warm = '#ff9d3c';
  /* 由遠到近：一段一段的拱廊 */
  for (let i = zs.length - 1; i >= 0; i--) {
    const z = zs[i]!;
    const k = 1 / z;
    const [l, t] = p(90, -190, z);
    const [rr, b] = p(1110, 900, z);
    const base = mix('#6d5a48', '#0b0b10', Math.min(0.82, 0.1 + i * 0.13));
    const mid = (l + rr) / 2;
    const hw = (rr - l) / 2;
    const spring = p(0, 90, z)[1];
    const arch = `M${num(l)} ${num(b)}V${num(spring)}A${num(hw)} ${num((spring - t) * 0.94)} 0 0 1 ${num(rr)} ${num(spring)}V${num(b)}Z`;
    /* 拱的正面：從外框挖掉拱洞 */
    if (i < zs.length - 1) {
      const n = 13;
      out.push(
        path(`M-20 -20V${H + 20}H${W + 20}V-20Z${arch}`, { fill: mix(base, '#000000', 0.3) }),
      );
      for (let s = 0; s < n; s++) {
        const [a0, a1] = [
          Math.PI + (Math.PI * s) / n + 0.02,
          Math.PI + (Math.PI * (s + 1)) / n - 0.02,
        ];
        const q = (a: number, m: number): Pt => [
          mid + Math.cos(a) * (hw + m * 62 * k),
          spring + Math.sin(a) * ((spring - t) * 0.94 + m * 62 * k),
        ];
        const c = mix(base, r.next() < 0.5 ? '#000000' : warm, r.range(0.02, 0.16));
        out.push(
          path(
            polygon([
              q(a0, 0),
              q((a0 + a1) / 2, 0),
              q(a1, 0),
              q(a1, 1),
              q((a0 + a1) / 2, 1),
              q(a0, 1),
            ]),
            { fill: c },
          ),
        );
      }
      for (const s of [-1, 1])
        for (let y = 0; y < 9; y++) {
          const y0 = spring + y * 74 * k + 2;
          const w = (y % 2 ? 84 : 62) * k;
          out.push(
            rect(s < 0 ? l - w : rr, y0, w, 70 * k, {
              fill: mix(base, r.next() < 0.5 ? '#000000' : warm, r.range(0, 0.14)),
              radius: 4 * k,
            }),
          );
        }
    }
    /* 這一段的階梯 */
    const next = zs[i + 1];
    if (next && i > 0) {
      for (let s = 3; s >= 0; s--) {
        const za = z + ((next - z) * s) / 4;
        const [xa, ya] = p(90, 560 + i * 52 + s * 14, za);
        const xb = p(1110, 0, za)[0];
        out.push(
          rect(xa, ya, xb - xa, 60 / za, {
            fill: linear(
              0,
              ya,
              0,
              ya + 40 / za,
              [0, mix(base, warm, 0.34)],
              [0.24, base],
              [1, mix(base, '#000000', 0.6)],
            ),
          }),
        );
      }
    }
    if (i === zs.length - 1) out.push(glow(600, 268, 120, '#ffb65c', 0.85));
    /* 火把 */
    if (i >= 1 && i <= 4)
      for (const s of [-1, 1]) {
        const [x, y] = p(600 + s * 430, 190, z);
        out.push(
          glow(x, y - 16 * k, 420 * k, warm, 0.62),
          path(
            polygon([
              [x - 8 * k, y],
              [x + 8 * k, y],
              [x + 4 * k, y + 92 * k],
              [x - 4 * k, y + 92 * k],
            ]),
            { fill: '#2c1c10' },
          ),
          rect(x - 14 * k, y - 4 * k, 28 * k, 13 * k, { fill: '#4a4038', radius: 3 * k }),
          flame(x, y, 38 * k),
        );
      }
  }
  out.push(
    rect(222, 562, 756, 113, {
      fill: linear(0, 562, 0, H, [0, '#4a3a2c'], [0.06, '#2a2019'], [1, '#0b0908']),
    }),
  );
  return [...out, ...dust(r, 40, [250, 60, 950, 420], '#ffd9a0'), ...vignette()];
}

/** 牆上的管線、閥門與壓力錶 */
export function pipes(): Shape[] {
  const r = createRandom('opening-pipes');
  const tube = (d: string, w: number, c: string): Shape[] => [
    path(d, { stroke: '#06090b', width: w + 10, join: 'round', opacity: 0.55 }),
    path(d, { stroke: mix(c, '#000000', 0.62), width: w, join: 'round' }),
    path(d, { stroke: c, width: w * 0.66, join: 'round' }),
    path(d, { stroke: mix(c, '#ffffff', 0.45), width: w * 0.16, join: 'round', opacity: 0.8 }),
  ];
  const joint = (x: number, y: number, w: number, c: string, up = false): Shape[] => {
    const [a, b] = up ? [w * 0.36, w * 1.24] : [w * 1.24, w * 0.36];
    return [
      rect(x - a / 2, y - b / 2, a, b, { fill: mix(c, '#000000', 0.55), radius: 4 }),
      rect(x - a / 2 + 3, y - b / 2 + 3, a - 6, b * (up ? 0.3 : 0.5), {
        fill: mix(c, '#ffffff', 0.28),
        radius: 3,
      }),
    ];
  };
  const [teal, rust, brass] = ['#4f7f80', '#8a5238', '#b08a45'];
  const [vx, vy] = [600, 236];
  const wheel: Shape[] = [
    glow(vx, vy, 300, '#8fe3df', 0.2),
    circle(vx, vy + 6, 118, { stroke: '#05080a', width: 34, opacity: 0.6 }),
    ...[0, 60, 120].map(
      (a): Shape => ({
        type: 'group',
        x: vx,
        y: vy,
        rotate: a + 14,
        items: [
          rect(-112, -9, 224, 18, { fill: '#7d1f1c' }),
          rect(-112, -8, 224, 6, { fill: '#e2584c' }),
        ],
      }),
    ),
    circle(vx, vy, 116, { stroke: '#6f1a18', width: 28 }),
    circle(vx, vy, 117, { stroke: '#c43a31', width: 18 }),
    path(`M${vx - 84} ${vy - 86}A120 120 0 0 1 ${vx + 84} ${vy - 86}`, {
      stroke: '#ff9c8c',
      width: 6,
      cap: 'round',
    }),
    circle(vx, vy, 30, { fill: '#5b1513' }),
    circle(vx, vy - 2, 25, {
      fill: radial(vx - 8, vy - 10, 34, [0, '#ffb3a4'], [0.5, '#c43a31'], [1, '#7d1f1c']),
    }),
    circle(vx, vy, 9, { fill: '#2c0a09' }),
  ];
  const gauge = (x: number, y: number, s: number, a: number): Shape => ({
    type: 'group',
    x,
    y,
    scale: s,
    items: [
      circle(0, 4, 56, { fill: '#05080a', opacity: 0.6 }),
      circle(0, 0, 54, { fill: linear(-40, -40, 40, 40, [0, '#f2d58f'], [1, '#6b4d1f']) }),
      circle(0, 0, 44, { fill: '#f3ecd9' }),
      ...Array.from(
        { length: 11 },
        (_, i): Shape => ({
          type: 'group',
          rotate: -130 + i * 26,
          items: [rect(-1.5, -40, 3, i % 5 ? 7 : 12, { fill: i > 7 ? '#c43a31' : '#30302e' })],
        }),
      ),
      { type: 'group', rotate: a, items: [path('M-3 8L0 -34L3 8Z', { fill: '#b02a22' })] },
      circle(0, 0, 5, { fill: '#30302e' }),
      path('M-34 -20A40 40 0 0 1 10 -40L4 -30A34 34 0 0 0 -28 -14Z', {
        fill: '#ffffff',
        opacity: 0.6,
      }),
    ],
  });
  return [
    ...blocks(r, [0, 0, W, H], '#33474a', [84, 38], (x, y) =>
      Math.min(0.72, Math.hypot(x - 600, y - 230) / 760),
    ),
    ...tube('M-20 90H250V430H-20', 58, rust),
    ...joint(250, 240, 58, rust),
    ...tube('M1220 60H990V360H1220', 66, teal),
    ...joint(990, 200, 66, teal),
    ...tube('M330 -20V160H540V236', 40, brass),
    ...tube('M870 -20V120H760V-20', 34, rust),
    ...tube(`M-20 ${vy}H1220`, 74, teal),
    ...joint(400, vy, 74, teal, true),
    ...joint(800, vy, 74, teal, true),
    ...joint(140, vy, 74, teal, true),
    ...joint(1090, vy, 74, teal, true),
    ...tube(`M380 700V${vy}`, 46, brass),
    ...joint(380, 420, 46, brass),
    ...tube(`M830 700V${vy}`, 54, rust),
    ...joint(830, 400, 54, rust),
    ...wheel,
    gauge(250, 108, 1.05, -30),
    gauge(948, 96, 0.92, 78),
    smoke(812, 218, 210, 46, '#dff5f2', 0.42),
    smoke(790, 224, 160, -34, '#dff5f2', 0.3),
    ...[0, 1, 2].map((i) =>
      path(`M${402 + i * 3} ${290 + i * 46}q-6 10 0 14q6 -4 0 -14Z`, {
        fill: '#a8ecf0',
        opacity: 0.9 - i * 0.2,
      }),
    ),
    beam(
      [
        [560, -10],
        [700, -10],
        [900, 560],
        [330, 560],
      ],
      [630, 0],
      [630, 560],
      '#c5f3ee',
      0.14,
    ),
    ...vignette('#030608'),
  ];
}

/** 隧道：軌道、紅燈、還在倒數的箱子 */
export function tunnel(): Shape[] {
  const r = createRandom('opening-tunnel');
  const p = persp(600, 220);
  const red = '#ff4a35';
  const zs = [1, 1.3, 1.75, 2.4, 3.4, 5, 8];
  const out: Shape[] = [rect(0, 0, W, H, { fill: '#17191f' })];
  const hole = (z: number): string => {
    const [x0, y0] = p(-60, -270, z);
    const [x1, y1] = p(1260, 640, z);
    return `M${num(x0)} ${num(y1)}V${num((y0 + y1) / 2)}A${num((x1 - x0) / 2)} ${num((y1 - y0) / 2)} 0 0 1 ${num(x1)} ${num((y0 + y1) / 2)}V${num(y1)}Z`;
  };
  zs.forEach((z, i) => {
    const c = mix('#3a3e49', '#07070a', Math.min(0.92, 0.1 + i * 0.14));
    out.push(
      path(hole(z), { fill: c }),
      path(hole(z), { stroke: mix(c, i % 2 ? red : '#ffffff', 0.22), width: 9 / z }),
    );
  });
  /* 牆上的電纜 */
  for (const s of [-1, 1])
    for (const y of [120, 160, 196])
      out.push(
        path(
          `M${p(600 + s * 640, y, 1)
            .map(num)
            .join(' ')}L${p(600 + s * 640, y, 9)
            .map(num)
            .join(' ')}`,
          { stroke: '#0c0d11', width: 5 },
        ),
      );
  /* 枕木與鐵軌 */
  for (let z = 7; z > 1; z *= 0.86) {
    const [x0, y0] = p(180, 640, z);
    const x1 = p(1020, 0, z)[0];
    out.push(
      rect(x0, y0, x1 - x0, 26 / z, { fill: mix('#4b3a30', '#08080a', Math.min(0.86, z / 7)) }),
    );
  }
  for (const x of [330, 870]) {
    const [a, b] = [p(x - 13, 640, 1), p(x + 13, 640, 1)];
    out.push(
      path(polygon([a, b, p(x + 13, 640, 9), p(x - 13, 640, 9)]), {
        fill: linear(0, 640, 0, 270, [0, '#c9ced8'], [1, '#5b3230']),
      }),
    );
  }
  /* 警示燈 */
  [1.3, 1.9, 2.9, 4.6].forEach((z) => {
    for (const s of [-1, 1]) {
      const [x, y] = p(600 + s * 560, -40, z);
      out.push(
        glow(x, y, 330 / z, red, 0.75),
        rect(x - 20 / z, y - 12 / z, 40 / z, 24 / z, { fill: '#ffd2c6', radius: 8 / z }),
      );
    }
  });
  out.push(
    pool(600, 420, 380, red, 0.4),
    /* 箱子 */
    path('M452 424L748 424L772 300H428Z', { fill: '#000000', opacity: 0.4 }),
    rect(446, 284, 308, 136, {
      fill: linear(0, 284, 0, 420, [0, '#5a6170'], [0.12, '#363b47'], [1, '#1b1e25']),
      radius: 10,
    }),
    rect(446, 330, 308, 5, { fill: '#0c0d11' }),
    path('M548 284V262Q548 250 560 250H640Q652 250 652 262V284', { stroke: '#8c94a4', width: 10 }),
    ...[476, 724].map((x) => rect(x - 13, 318, 26, 30, { fill: '#a9b0bd', radius: 4 })),
    rect(520, 346, 160, 56, { fill: '#0a0405', radius: 6, stroke: '#6d7482', width: 3 }),
    glow(600, 374, 150, red, 0.55),
    /* 七段數字 5:00 */
    ...['5', '0', '0'].flatMap((n, i) => {
      const x = [546, 606, 642][i]!;
      const seg: Record<string, string> = {
        a: 'M0 0H20',
        b: 'M20 2V17',
        c: 'M20 19V34',
        d: 'M0 36H20',
        e: 'M0 19V34',
        f: 'M0 2V17',
        g: 'M0 18H20',
      };
      return [...(n === '5' ? 'afgcd' : 'abcdef')].map(
        (k): Shape => ({
          type: 'group',
          x,
          y: 356,
          items: [path(seg[k]!, { stroke: '#ff6a52', width: 5, cap: 'round' })],
        }),
      );
    }),
    circle(587, 367, 3.4, { fill: '#ff6a52' }),
    circle(587, 382, 3.4, { fill: '#ff6a52' }),
    path('M480 336C470 380 500 400 520 384M720 336C738 372 706 404 680 390', {
      stroke: '#e0b13a',
      width: 5,
      cap: 'round',
    }),
    path('M492 336C492 366 506 372 520 366M706 336C708 360 694 372 680 366', {
      stroke: '#4aa3d8',
      width: 5,
      cap: 'round',
    }),
    ...dust(r, 26, [250, 60, 950, 420], '#ffb9a8'),
    ...vignette(),
  );
  return out;
}

/** 崩塌的石廊：石塊堵住走道，後面有光 */
export function rubble(): Shape[] {
  const r = createRandom('opening-rubble');
  const stone = '#7d745f';
  const rock = (x: number, y: number, s: number, dim: number): Shape[] => {
    const n = 7;
    const pts: Pt[] = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + r.range(-0.22, 0.22);
      return [x + Math.cos(a) * s * r.range(0.85, 1.12), y + Math.sin(a) * s * r.range(0.62, 0.84)];
    });
    const c = mix(stone, '#0d0c0a', dim);
    const mid: Pt = [x + s * 0.1, y - s * 0.12];
    return [
      path(polygon(pts), { fill: c }),
      ...pts.map((a, i): Shape => {
        const b = pts[(i + 1) % n]!;
        const up = (a[1] + b[1]) / 2 < y - s * 0.2;
        const right = (a[0] + b[0]) / 2 > x + s * 0.3;
        return path(polygon([a, b, mid]), {
          fill: up
            ? mix(c, '#ffe2a0', 0.3)
            : right
              ? mix(c, '#000000', 0.42)
              : mix(c, '#000000', 0.12),
        });
      }),
    ];
  };
  const pillar = (x: number, w: number, top: number): Shape[] => [
    rect(x, top, w, H, {
      fill: linear(x, 0, x + w, 0, [0, '#221f18'], [0.5, '#5f5746'], [1, '#1a1712']),
    }),
    ...Array.from({ length: 5 }, (_, i) =>
      rect(x + (w * (i + 0.5)) / 5 - 2, top + 40, 4, H, { fill: '#15130f', opacity: 0.6 }),
    ),
    rect(x - 16, top, w + 32, 34, {
      fill: linear(0, top, 0, top + 34, [0, '#8d8268'], [1, '#2d291f']),
      radius: 4,
    }),
  ];
  return [
    ...blocks(r, [0, 0, W, H], '#3d3829', [130, 58], (x) =>
      Math.min(0.75, Math.abs(x - 600) / 620),
    ),
    path('M330 675V230Q330 20 600 14Q870 20 870 230V675Z', { fill: '#0b0a08' }),
    path('M352 675V232Q352 40 600 34Q848 40 848 232V675Z', {
      fill: linear(0, 40, 0, 420, [0, '#fff0c0'], [0.5, '#d9a95a'], [1, '#6b4a22']),
    }),
    glow(620, 130, 420, '#ffe9b0', 0.8),
    rect(0, 520, W, H, { fill: linear(0, 520, 0, H, [0, '#1d1a13'], [1, '#0b0a07']) }),
    ...pillar(150, 96, 40),
    ...pillar(954, 96, 40),
    ...[
      [420, 226, 70, 0.4],
      [540, 250, 66, 0.46],
      [664, 262, 78, 0.42],
      [786, 214, 74, 0.44],
      [470, 160, 44, 0.42],
      [742, 130, 40, 0.38],
      [380, 330, 92, 0.3],
      [520, 352, 88, 0.34],
      [660, 356, 100, 0.26],
      [800, 330, 94, 0.32],
      [300, 440, 110, 0.18],
      [460, 456, 104, 0.22],
      [620, 462, 112, 0.14],
      [780, 454, 108, 0.2],
      [920, 446, 100, 0.24],
      [170, 560, 108, 0.4],
      [350, 566, 112, 0.36],
      [540, 580, 120, 0.34],
      [720, 578, 116, 0.36],
      [890, 566, 114, 0.38],
      [1050, 560, 104, 0.44],
    ].flatMap(([x, y, s, d]) => rock(x!, y!, s!, d!)),
    /* 嵌著琥珀的那一塊 */
    glow(622, 404, 130, '#ffae2e', 0.7),
    path('M622 366L650 392L642 432L604 434L592 394Z', {
      fill: '#ffb638',
      stroke: '#6b3d08',
      width: 5,
      join: 'round',
    }),
    path('M622 366L650 392L622 400L592 394ZM622 400L642 432L604 434Z', {
      fill: '#ffe08a',
      opacity: 0.75,
    }),
    beam(
      [
        [590, 60],
        [700, 50],
        [1010, 675],
        [560, 675],
      ],
      [640, 60],
      [760, 640],
      '#ffe6a8',
      0.42,
    ),
    beam(
      [
        [470, 80],
        [530, 60],
        [420, 675],
        [170, 675],
      ],
      [500, 70],
      [320, 640],
      '#ffe6a8',
      0.3,
    ),
    ...dust(r, 70, [260, 60, 980, 500], '#fff0c8'),
    ...vignette('#080704'),
  ];
}

/** 會發光的石板 */
export function runes(): Shape[] {
  const r = createRandom('opening-runes');
  const p = persp(600, 176);
  const cyan = '#5fe6ea';
  const column = (x: number, w: number, top: number, bottom: number, dim: number): Shape[] => {
    const c = mix('#44595c', '#05080a', dim);
    return [
      rect(x - w / 2, top, w, bottom - top, {
        fill: linear(
          x - w / 2,
          0,
          x + w / 2,
          0,
          [0, mix(c, '#000000', 0.6)],
          [0.5, c],
          [1, mix(c, '#000000', 0.7)],
        ),
      }),
      rect(x - w * 0.68, bottom - w * 0.26, w * 1.36, w * 0.3, {
        fill: mix(c, '#000000', 0.25),
        radius: 3,
      }),
      rect(x - w * 0.68, top, w * 1.36, w * 0.24, { fill: mix(c, '#ffffff', 0.08), radius: 3 }),
    ];
  };
  const glyphs = [
    'M-8 -10V10M-8 -10L8 0M-8 2L6 10',
    'M0 -12V12M-9 -4L0 -12L9 -4',
    'M-8 -10L8 10M8 -10L-8 10M-8 0H8',
    'M-8 10V-10L8 10V-10',
    'M0 -12L9 0L0 12L-9 0Z',
    'M-8 -10H8M0 -10V10M-6 2H6',
    'M-7 12V-12L7 -4L-7 2',
  ];
  const cells: Shape[] = [];
  const zs = [1.05, 1.34, 1.72, 2.24, 2.98, 4.1];
  for (let j = zs.length - 2; j >= 0; j--)
    for (let i = 0; i < 5; i++) {
      const [xa, xb] = [600 + (i - 2.5) * 250, 600 + (i - 1.5) * 250];
      const [za, zb] = [zs[j]! * 1.015, zs[j + 1]! * 0.985];
      const pts: Pt[] = [
        p(xa + 9, 640, za),
        p(xb - 9, 640, za),
        p(xb - 9, 640, zb),
        p(xa + 9, 640, zb),
      ];
      const on = [
        [1, 1],
        [2, 2],
        [3, 1],
        [2, 0],
        [2, 3],
        [1, 3],
        [3, 3],
        [0, 2],
        [4, 2],
      ].some(([a, b]) => a === i && b === j);
      const base = mix('#3a4d50', '#05090a', j * 0.13);
      const cx = pts.reduce((s, q) => s + q[0], 0) / 4;
      const cy = pts.reduce((s, q) => s + q[1], 0) / 4;
      cells.push(
        path(polygon(pts), {
          fill: on ? linear(0, pts[2]![1], 0, pts[0]![1], [0, '#d9ffff'], [1, cyan]) : base,
          stroke: on ? '#eaffff' : mix(base, '#ffffff', 0.16),
          width: 2.4,
          join: 'round',
        }),
        {
          type: 'group',
          x: cx,
          y: cy,
          scale: 3.4 / ((za + zb) / 2),
          stretch: 0.5,
          items: [
            path(r.pick(glyphs), {
              stroke: on ? '#0e4a50' : '#1a2629',
              width: 2.6,
              cap: 'round',
              join: 'round',
            }),
          ],
        },
      );
      if (on) {
        const h = 230 / za;
        cells.push(
          beam(
            [pts[3]!, pts[2]!, [pts[2]![0], pts[2]![1] - h], [pts[3]![0], pts[3]![1] - h]],
            [0, pts[2]![1]],
            [0, pts[2]![1] - h],
            cyan,
            0.42,
          ),
          glow(cx, cy, 170 / za, cyan, 0.35),
        );
      }
    }
  return [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, 400, [0, '#070c0f'], [1, '#14262a']) }),
    glow(600, 176, 460, '#3fb9c4', 0.5),
    path('M520 268V120Q520 64 600 60Q680 64 680 120V268Z', { fill: '#081014' }),
    path('M536 268V122Q536 80 600 76Q664 80 664 122V268Z', {
      fill: linear(0, 76, 0, 268, [0, '#bdfbff'], [1, '#2a8d98']),
      opacity: 0.85,
    }),
    path('M600 96V250M560 130L600 96L640 130M572 190L600 164L628 190', {
      stroke: '#0d4148',
      width: 5,
      cap: 'round',
      join: 'round',
    }),
    ...[
      [440, 44, 0.4],
      [760, 44, 0.4],
      [330, 64, 0.25],
      [870, 64, 0.25],
    ].flatMap(([x, w, d]) => column(x!, w!, 20, 262 + (w! - 44) * 2.2, d!)),
    path(polygon([p(-900, 640, 4.2), p(2100, 640, 4.2), [W + 200, H], [-200, H]]), {
      fill: linear(0, 270, 0, H, [0, '#0c1719'], [1, '#101b1e']),
    }),
    ...cells,
    ...column(150, 112, -20, 470, 0.35),
    ...column(1050, 112, -20, 470, 0.35),
    ...dust(r, 60, [280, 60, 920, 460], '#c8ffff'),
    ...vignette('#030607'),
  ];
}

/** 發光的：閃電、電漿、閃光、光束、集氣、煙火、閃亮、集中線。動作的安排參考 koukaniFX（852wa，Apache-2.0） */
import {
  abs,
  atan2,
  clamp,
  cos,
  each,
  floor,
  hypot,
  lerp,
  line,
  max,
  PI,
  type Point,
  polar,
  pow,
  ramp,
  round,
  rush,
  sin,
  swell,
  TAU,
  taper,
} from '../math';
import { GLOWING, InkBrush, type Nest } from '../scene';
import { type Act, CORE, DARK, LIGHT, MID } from '../types';

const BOLT: Nest = [
  [2.6, DARK],
  [1.6, MID],
  [1, LIGHT],
  [0.48, CORE],
];
const WHITE_HOT = GLOWING.slice(1);

/** 0 落雷、1 放射、2 橫著走、3 球狀 */
export const bolt: Act = ({ t, frame, look, rand, scene }, v) => {
  const [RADIAL, SIDEWAYS, BALL] = [v === 1, v === 2, v === 3];
  /* 每兩格換一次形狀 */
  const key = frame >> 1;
  const grown = ramp(-0.05, 0.06, t);
  const dying = ramp(0.45, 1, t);
  const jag = 0.1 + look.rough * 0.3;
  const strike = 0.6 + look.power;
  const strokes: { pts: Point[]; k: number }[] = [];
  const main = (i: number, use: number) => {
    const turn = (i / count) * TAU + rand(i, 5) * 0.8 + rand(key, 9) * 0.5;
    const shift = (rand(i, 3) - 0.5) * 0.5 * i;
    const far = scene.reach;
    const [a, b]: [Point, Point] = RADIAL
      ? [[0, 0], polar(turn, (0.75 + 0.45 * rand(i, 6)) * (0.6 + look.power * 0.7))]
      : SIDEWAYS
        ? [
            [-far, (rand(i, 4) - 0.5) * 0.4],
            [1, (rand(i, 5) - 0.5) * 0.7],
          ]
        : BALL
          ? [polar(turn, 0.3), polar(turn + 1.9, 0.62)]
          : [
              [shift * 1.6 + (rand(i, 4) - 0.5) * 0.3, 1.15 / scene.scale],
              [(rand(i, 5) - 0.5) * 0.25 + shift * 0.8, -0.68],
            ];
    const whole = InkBrush.fork(rand, a, b, use, jag * (BALL ? 1.5 : 1));
    const k = RADIAL || BALL ? 0.7 : i ? 0.55 : 1;
    const shown = max(2, Math.ceil(whole.length * grown));
    strokes.push({ pts: whole.slice(0, shown), k });
    /* 分枝 */
    const aim = v ? atan2(b[1] - a[1], b[0] - a[0]) : -PI / 2;
    each(3 + look.density * 6, (j) => {
      const at = 3 + floor(rand(j, use + 7) * (whole.length - 8));
      if (at >= shown) return;
      const from = whole[at]!;
      const lean = (rand(j, use + 8) > 0.5 ? 1 : -1) * (0.45 + 0.75 * rand(j, use + 9));
      const len = (0.16 + 0.42 * rand(j, use + 10)) * (0.7 + look.power * 0.5);
      strokes.push({
        pts: InkBrush.fork(
          rand,
          from,
          polar(aim + lean, len, ...from),
          use + 20 + j * 3,
          jag * 1.1,
        ),
        k: k * 0.45,
      });
    });
  };
  const count = floor((RADIAL ? 5 : BALL ? 4 : 1) + look.density * (RADIAL || BALL ? 5 : 2.4));
  /* 後半段一閃一閃 */
  if (t < 0.5 || key % 3 !== 1) each(count, (i) => main(i, 100 + i * 77 + key * 13));
  const width = (0.022 + look.power * 0.03) * (1 - dying * 0.8);
  const cut = dying * (0.35 + look.breakup * 0.6);
  const L = scene.ink();
  for (const [m, tone] of BOLT)
    for (const { pts, k } of strokes)
      L.stroke(
        pts,
        (u) =>
          width *
          m *
          (0.5 + 0.5 * k) *
          k *
          (1.15 - 0.75 * u * (k < 1 ? 1.25 : 0.5)) *
          (0.75 + 0.5 * rand(round(u * 32), 500 + key)),
        tone,
        { cut: tone > LIGHT ? cut : cut * 0.8, seed: tone + key },
      );
  if (RADIAL || BALL) {
    const z = (1 - dying) * (0.75 + 0.25 * rand(key, 11)) * (0.7 + look.power * 0.5);
    for (const [r, tone] of [
      [0.34, MID],
      [0.26, LIGHT],
      [0.18, CORE],
    ] as const)
      L.burst(rand, 0, 0, r * z, 10, 300 + key * 4, tone, 0.72);
  }
  if (SIDEWAYS && t > 0.04 && t < 0.6)
    for (const [r, tone, valley] of [
      [0.42, LIGHT, 0.3],
      [0.26, CORE, 0.4],
    ] as const)
      L.burst(rand, 1, 0, r * (1 - t / 0.6), 9, 300 + key * 4, tone, valley);
  /* 打到地上 */
  if (!v && t > 0.05) {
    const q = clamp((t - 0.05) / 0.6);
    const r = 0.1 + rush(q, 3) * 0.75;
    L.ring(0, -0.68, r, r * 0.2, 0.07 * (1 - q), MID, { cut: ramp(0.3, 1, q) * 0.95, seed: key });
    if (q < 0.55)
      for (const [k, tone, valley] of [
        [0.36, LIGHT, 0.3],
        [0.23, CORE, 0.4],
      ] as const)
        L.burst(rand, 0, -0.66, k * (1 - q) * strike, 8, 300 + key * 4, tone, valley);
    each(8 + look.density * 14, (i) => {
      const a = PI * (0.06 + 0.88 * rand(i, 40));
      const far = 0.35 + 0.6 * rand(i, 41);
      L.stroke(
        line(3, (u) => {
          const p = clamp(q - 0.09 * (1 - u));
          const [x, y] = polar(a, far * rush(p, 2.5), 0, -0.66);
          return [x, y - p * p * 0.5];
        }),
        (u) => 0.011 * (1 - q) * taper(u),
        i % 2 ? LIGHT : CORE,
      );
    });
  }
};

/** 0 球、1 包住身體、2 環、3 左右相連。循環 */
export const plasma: Act = ({ frame, look, rand, scene }, v) => {
  const [BODY, HOOP, BRIDGE] = [v === 1, v === 2, v === 3];
  const L = scene.ink();
  const key = frame >> 1;
  const power = 0.5 + look.power * 0.5;
  const rx = (BODY ? 0.38 : 0.62) * power * 1.2;
  const ry = (BODY ? 0.95 : 0.62) * power * 1.2;
  const width = 0.012 + look.grain * 0.02;
  const jag = (0.05 + look.rough * 0.13) * (BRIDGE ? 1 : 0.8);
  const strokes: { pts: Point[]; k: number }[] = [];
  each(4 + look.density * 9, (i) => {
    const use = key * 41 + i * 7;
    if (rand(i, use) < 0.22) return;
    const from = rand(i, use + 1) * TAU;
    const to = from + (0.6 + 1.3 * rand(i, use + 2)) * (HOOP ? 0.7 : 1);
    const mid = (from + to) / 2;
    const bulge = HOOP ? 0.3 : (rand(i, use + 5) - 0.3) * 0.5;
    const a: Point = BRIDGE
      ? [-0.85, (rand(i, use + 3) - 0.5) * 0.25]
      : [cos(from) * rx, sin(from) * ry];
    const b: Point = BRIDGE
      ? [0.85, (rand(i, use + 4) - 0.5) * 0.25]
      : [cos(to) * rx, sin(to) * ry];
    const bend: Point = BRIDGE
      ? [0, (rand(i, use + 5) - 0.5) * 0.9]
      : [cos(mid) * bulge * rx, sin(mid) * bulge * ry];
    const n = BRIDGE ? 22 : 13;
    const pts = line(n, (u, j) => {
      const arc = 4 * u * (1 - u);
      const loose = j && j < n ? jag : 0;
      return [
        lerp(a[0], b[0], u) + bend[0] * arc + (rand(j, use + 6) - 0.5) * loose,
        lerp(a[1], b[1], u) + bend[1] * arc + (rand(j, use + 9) - 0.5) * loose,
      ];
    });
    strokes.push({ pts, k: 0.55 + 0.7 * rand(i, use + 3) });
    if (rand(i, use + 8) > 0.45) {
      const [ox, oy] = pts[n >> 1]!;
      const aim = rand(i, use + 10) * TAU;
      strokes.push({
        pts: line(5, (u, j) => [
          ox + cos(aim) * 0.26 * u + (j ? (rand(j, use + 11) - 0.5) * 0.07 : 0),
          oy + sin(aim) * 0.26 * u + (j ? (rand(j, use + 12) - 0.5) * 0.07 : 0),
        ]),
        k: 0.4,
      });
    }
  });
  for (const [m, tone] of BOLT)
    for (const { pts, k } of strokes)
      L.stroke(pts, (u) => width * m * k * (0.35 + swell(u * 0.9 + 0.05) * 0.8), tone);
  if (!v)
    for (const [m, tone] of GLOWING)
      L.burst(
        rand,
        0,
        0,
        0.16 * power * m * (0.85 + 0.3 * rand(key, 60)),
        11,
        70 + key * 4,
        tone,
        0.68,
      );
  if (BRIDGE)
    for (const s of [-1, 1])
      for (const [m, tone] of WHITE_HOT)
        L.burst(
          rand,
          s * 0.87,
          0,
          0.13 * power * m * (0.8 + 0.4 * rand(key + s, 61)),
          8,
          70 + key * 4 + s,
          tone,
          0.5,
        );
  each(6 + look.density * 10, (i) => {
    const a = rand(i, key * 3 + 200) * TAU;
    const out = 1.02 + 0.3 * rand(i, key * 3 + 201);
    L.needle(cos(a) * rx * out, sin(a) * ry * out, a, 0, 0.07, 0.011, i % 2 ? LIGHT : CORE, 0.4);
  });
};

/** 0 放射、1 十字、2 扇形、3 環 */
export const flash: Act = ({ t, frame, look, rand, scene }, v) => {
  const [CROSS, FAN, HOOP] = [v === 1, v === 2, v === 3];
  const L = scene.ink();
  const power = 0.5 + look.power * 0.75;
  const thick = 0.5 + look.grain;
  const out = rush(t * 1.8 + 0.12, 2.5 + look.snap * 6);
  const gone = ramp(0.1, 0.95, t);
  if (t > 0.05) {
    const r = rush(t * 1.1, 3) * 0.82 * power + 0.05;
    const left = 1 - ramp(0.05, 0.75, t);
    L.ring(0, 0, r, r, 0.13 * left * r + 0.002, DARK, { cut: ramp(0.2, 0.8, t), seed: 3 });
    L.ring(0, 0, r * 0.98, r * 0.98, 0.06 * left * r, MID, { cut: ramp(0.15, 0.75, t), seed: 4 });
  }
  const n = floor(12 + look.density * 30);
  for (const [m, tone] of [
    [1.75, DARK],
    [1.2, MID],
    [0.75, LIGHT],
    [0.36, CORE],
  ] as const)
    each(n, (i) => {
      const a = FAN
        ? ((i + rand(i, 1)) / n - 0.5) * 1.5
        : CROSS
          ? (round(rand(i, 1) * 4) * PI) / 2 + (rand(i, 5) - 0.5) * 0.5 * (1 - rand(i, 2))
          : ((i + (rand(i, 1) - 0.5) * 0.9) / n) * TAU;
      const big = rand(i, 2) > 0.78;
      const tip = (big ? 1.02 + 0.3 * rand(i, 3) : 0.4 + 0.42 * rand(i, 3)) * power * out;
      const root =
        tip * pow(gone, 0.75) * (0.75 + 0.25 * rand(i, 4)) +
        (HOOP ? 0.42 * power * out * (1 - gone) : 0);
      L.needle(
        0,
        0,
        a,
        root,
        tip * (0.88 + 0.12 * m),
        (big ? 0.05 : 0.034) * thick * m * (1 - gone * 0.92) * power,
        tone,
        0.22 + gone * 0.3,
      );
    });
  const beam = 1 - ramp(0.08, 0.5, t);
  if (beam > 0 && v < 2) {
    const turn = CROSS ? 0 : rand(0, 9) * 0.7;
    for (const [m, tone] of [
      [1.8, MID],
      [1.1, LIGHT],
      [0.55, CORE],
    ] as const)
      each(4, (i) =>
        L.needle(
          0,
          0,
          turn + (i * PI) / 2,
          0,
          (i % 2 ? 1 : 1.45) * power * rush(t * 3 + 0.3, 3) * (0.8 + m * 0.12),
          0.075 * thick * m * beam,
          tone,
          0,
        ),
      );
  }
  if (t < 0.42 && !HOOP) {
    const r = power * (1 - ramp(0.1, 0.42, t)) * (0.55 + 0.45 * rush(t * 5 + 0.2, 2));
    for (const [k, tone] of [
      [0.52, MID],
      [0.41, LIGHT],
      [0.3, CORE],
    ] as const)
      L.burst(rand, 0, 0, k * r, 9, 20 + (frame >> 1), tone, 0.6);
  }
  if (t > 0.03)
    each(8 + look.density * 22, (i) => {
      const a = FAN ? (rand(i, 30) - 0.5) * 1.9 : rand(i, 30) * TAU;
      const tip = rush(t * 1.15, 3.2) * (0.55 + 0.75 * rand(i, 31)) * power;
      L.needle(0, -0.28 * t * t, a, tip - 0.13 * (1 - t), tip, 0.015 * (1 - gone), i % 3, 0.7);
    });
};

/** 0 直射、1 螺旋纏繞、2 擴散、3 橫掃 */
export const beam: Act = ({ t, frame, look, rand, scene }, v) => {
  const [SPIRAL, SPREAD, SWEEP] = [v === 1, v === 2, v === 3];
  const L = scene.ink();
  const key = frame >> 1;
  const x0 = -0.8;
  const CHARGE = 0.28;
  const thick = 0.09 + look.power * 0.15;
  if (t < CHARGE) {
    const q = t / CHARGE;
    const r = (0.05 + 0.2 * q * q) * (0.6 + look.grain * 0.8) * (key % 2 ? 1 : 1.15);
    each(10 + look.density * 22, (i) => {
      const p = (q * 1.6 + rand(i, 1)) % 1;
      const from = (1 - p) * (0.4 + 0.5 * rand(i, 3)) + r;
      L.needle(
        x0,
        0,
        rand(i, 2) * TAU,
        from,
        from + 0.16 * (1 - p),
        0.013,
        i % 3 ? LIGHT : MID,
        0.2,
      );
    });
    for (const [m, tone] of GLOWING) L.burst(rand, x0, 0, r * m, 12, 30 + key * 4, tone, 0.82);
    return;
  }
  const q = (t - CHARGE) / (1 - CHARGE);
  const open = rush(q * 5 + 0.1, 3);
  const closing = ramp(0.6, 1, q);
  const width = thick * (open * 1.25 - 0.25 * ramp(0.1, 0.3, q)) * (1 - closing * 0.96);
  const length = scene.reach * 2 * rush(q * 6 + 0.15, 2.2);
  const cut = ramp(0.72, 1, q) * (0.5 + look.breakup * 0.4);
  const rays = SPREAD ? 5 : 1;
  each(rays, (j) => {
    const a = SPREAD ? (j - 2) * 0.19 : SWEEP ? lerp(0.45, -0.35, ramp(0.05, 0.75, q)) : 0;
    const at = (x: number, y: number): Point => [
      x0 + x * cos(a) - y * sin(a),
      x * sin(a) + y * cos(a),
    ];
    const k = width * (SPREAD ? 0.5 : 1);
    if (SPIRAL)
      for (const phase of [0, PI])
        L.stroke(
          line(60, (u) => at(u * length, sin(u * 16 - frame * 0.8 + phase) * width * 2.3)),
          (u) => width * 0.24 * Math.min(1, u * 20),
          MID,
          { cut: cut * 0.6, seed: phase },
        );
    /* 上下兩邊各自抖動 */
    const edge = (u: number, use: number, m: number) =>
      k * m * (0.86 + 0.3 * rand(round(u * 40), use + key * 3)) * Math.min(1, 0.35 + u * 14) +
      k * 0.12 * sin(u * 40 - frame * 1.7 + use);
    for (const [m, tone] of GLOWING)
      L.band(
        line(40, (u) => at(u * length, edge(u, 50, m))),
        line(40, (u) => at(u * length, -edge(u, 51, m))),
        tone,
        { cut: tone > LIGHT ? cut : cut * 0.8, seed: tone + key },
      );
    each(4, (i) => {
      const x = ((i / 4 + q * 1.7) % 1) * 2.4;
      if (x >= length) return;
      const r = k * (2 + 1.6 * x) * (1 - closing);
      L.stroke(
        line(28, (u) => at(x + cos(u * TAU) * r * 0.28, sin(u * TAU) * r)),
        0.014 * (1 - x / 2.6),
        LIGHT,
        { cut: 0.25 + x * 0.2, seed: i },
      );
    });
  });
  const front = scene.ink();
  for (const [m, tone] of GLOWING)
    front.burst(
      rand,
      x0,
      0,
      (thick * 1.5 + 0.05) * m * (1 - closing) * (1 + 0.25 * (1 - open)),
      11,
      200 + key * 4,
      tone,
      0.6,
    );
  if (v < 2)
    each(10 + look.density * 26, (i) => {
      const u = (rand(i, 60) + q * (1 + rand(i, 61))) % 1;
      front.needle(
        x0 + u * 2.6,
        (rand(i, 62) - 0.5) * width * 6 * (0.4 + u),
        0,
        0,
        0.16,
        0.011 * (1 - closing),
        i % 3 ? LIGHT : CORE,
        0.7,
      );
    });
};

/** 集氣後放出來。0 吸進來、1 螺旋、2 變成光柱 */
export const CHARGE_AT = 0.56;
export const charge: Act = ({ t, frame, look, rand, scene }, v) => {
  const power = 0.55 + look.power * 0.75;
  const size = 0.7 + look.grain * 0.6;
  const back = scene.ink();
  if (t < CHARGE_AT) {
    const q = t / CHARGE_AT;
    each(14 + look.density * 30, (i) => {
      const run = q * 2.4 + rand(i, 1);
      const p = run % 1;
      const a = rand(i, 2) * TAU + floor(run) * 2.4;
      const r = pow(1 - p, 1.6) * (0.75 + 0.6 * rand(i, 3)) + 0.12;
      const len = 0.05 + 0.48 * (1 - p) * p;
      const tone = i % 3 ? LIGHT : MID;
      if (v === 1)
        back.stroke(
          line(5, (u) => {
            const z = r + len * u * 2.75;
            return polar(a + z * 3.2, z);
          }),
          (u) => 0.016 * taper(u, 0.05),
          tone,
        );
      else back.needle(0, 0, a, r, r + len, 0.011 + 0.009 * rand(i, 4), tone, 0.2);
    });
    each(3, (i) => {
      const p = (q * 1.8 + i / 3) % 1;
      const r = lerp(0.95, 0.15, pow(p, 0.6));
      const from = i * 2 + q * 5;
      back.ring(0, 0, r, r * (0.35 + 0.3 * i), (u) => 0.03 * swell(u) * swell(p), MID, {
        from,
        to: from + PI * 1.2,
        seed: i,
      });
    });
    const ball = scene.liquid('energy', { breakup: 0.3, time: t * 3 });
    const r =
      (0.08 + 0.22 * pow(q, 1.4)) *
      size *
      (frame % 4 < 2 ? 1 : 1.1) *
      (1 - 0.72 * ramp(0.88, 1, q));
    ball(0, 0, r, r, 0, 1.7, 0.1);
    each(12, (i) => {
      const a = (i / 12) * TAU - q * 9;
      const s = r * (0.3 + 0.3 * rand(i, 7));
      const [x, y] = polar(a, r * (0.75 + 0.5 * rand(i + (frame >> 1) * 20, 6)));
      ball(x, y, s * 1.5, s * 0.7, a + 1.9, 0.7, 0.5);
    });
    if (q > 0.88) back.glint(0, 0, 1.3, CORE, 0.4, 0.023);
    return;
  }
  const q = (t - CHARGE_AT) / (1 - CHARGE_AT);
  const out = rush(q + 0.06, 2 + look.snap * 6);
  const z = ramp(0.12, 1, q);
  const rays = floor(14 + look.density * 22);
  each(rays, (i) => {
    const tip = (0.7 + 0.75 * rand(i, 12)) * power * out;
    back.needle(
      0,
      0,
      ((i + rand(i, 11) - 0.5) / rays) * TAU,
      tip * pow(z, 0.7),
      tip,
      0.042 * (1 - z),
      i % 2 ? LIGHT : MID,
      0.4,
    );
  });
  const burst = scene.liquid('energy', {
    breakup: ramp(0.1, 0.95, q) * (0.6 + look.breakup * 0.9),
    time: t * 2,
  });
  const n = floor(34 + look.density * 34);
  each(n, (i) => {
    const a = (i / n) * TAU + (rand(i, 14) - 0.5) * 0.4;
    const s = (0.12 + 0.08 * rand(i, 16)) * size * (1 - 0.55 * q);
    const [x, y] = polar(a, (0.52 + 0.34 * rand(i, 15)) * power * out);
    burst(x, y, s * 2.5, s * 0.42, a, 0.95 * (1 - z * 0.4), 0.4 + q * 0.5);
  });
  if (q < 0.35) burst(0, 0, 0.8 * power * out, 0.8 * power * out, 0, 2.4 * (1 - q / 0.35), 0.1);
  if (v === 2) {
    const column = scene.ink();
    const w = 0.3 * power * (1 - ramp(0.35, 1, q)) * rush(q * 4 + 0.3, 3);
    const far = 2.4 / scene.scale;
    const edge = (y: number, use: number, m: number) =>
      w * m * (0.8 + 0.35 * rand(round(y * 12) + 20, 70 + use + (frame >> 1)));
    for (const [m, tone] of [
      [1.5, DARK],
      [1.15, MID],
      [0.8, LIGHT],
      [0.45, CORE],
    ] as const)
      column.band(
        line(24, (u) => [-edge(u * 2 - 1, 0, m), (u * 2 - 1) * far]),
        line(24, (u) => [edge(u * 2 - 1, 1, m), (u * 2 - 1) * far]),
        tone,
        { cut: ramp(0.4, 1, q) * 0.85, seed: tone },
      );
  }
  const front = scene.ink();
  const r = rush(q * 1.1 + 0.05, 3.4) * 1.2 * power;
  front.ring(0, 0, r, r, 0.12 * (1 - z), LIGHT, { cut: z * 0.9, seed: 2 });
  front.ring(0, 0, r * 0.92, r * 0.92, 0.04 * (1 - z), CORE, { cut: z * 0.9, seed: 3 });
  if (q < 0.1) front.burst(rand, 0, 0, power, 12, 90, CORE, 0.5);
  each(10 + look.density * 18, (i) => {
    const [x, y] = polar(rand(i, 30) * TAU, (0.5 + 0.8 * rand(i, 31)) * power * rush(q, 2.8));
    front.glint(x, y, 0.056 * (1 - q) * (0.5 + rand(i, 32)), CORE, 0.6, 0.2);
  });
};

/** 0 菊花、1 垂柳、2 開兩段、3 愛心、4 圓環 */
export const firework: Act = ({ t, frame, look, rand, scene }, v) => {
  const [WILLOW, DOUBLE, HEART, HOOP] = [v === 1, v === 2, v === 3, v === 4];
  const L = scene.ink();
  const power = 0.5 + look.power * 0.5;
  const cy = 0.18;
  const LAUNCH = 0.22;
  if (t < LAUNCH) {
    const y = (u: number) => lerp(-1.05, cy, rush(t / LAUNCH, 1.8) - u * 0.22);
    L.stroke(
      line(8, (u) => [sin(y(u) * 9) * 0.012, y(u)]),
      (u) => 0.016 * (1 - u),
      LIGHT,
    );
    L.burst(rand, 0, y(0), 0.045, 6, frame, CORE, 0.4);
    return;
  }
  const bloom = (
    x: number,
    y: number,
    r: number,
    n: number,
    q: number,
    use: number,
    first: boolean,
  ) => {
    const speed = 2.2 + look.snap * 3.5;
    const pull = WILLOW ? 0.75 : 0.2;
    const tail = (WILLOW ? 0.5 : 0.26) * (0.5 + look.grain);
    const fade = 1 - ramp(0.45, 1, q);
    each(n, (i) => {
      const a = (i / n) * TAU + (rand(i, use) - 0.5) * 0.12;
      const far =
        first && HOOP
          ? 0.92 + 0.08 * rand(i, use + 1)
          : first && HEART
            ? 1
            : [1, 0.68, 0.36][i % 3]! * (0.9 + 0.15 * rand(i, use + 1));
      const h = (i / n) * TAU;
      const [dx, dy]: Point =
        first && HEART
          ? [
              sin(h) ** 3 * 0.95,
              (13 * cos(h) - 5 * cos(2 * h) - 2 * cos(3 * h) - cos(4 * h)) / 17 + 0.05,
            ]
          : [cos(a), sin(a)];
      const at = (p: number): Point => {
        const c = clamp(p);
        const o = rush(c, speed) * r * far;
        return [x + dx * o, y + dy * o - pull * c * c * (0.7 + 0.3 * far)];
      };
      const pts = line(7, (u) => at(q - tail * (1 - u) * (0.25 + q)));
      L.stroke(pts, (u) => 0.013 * u * fade + 0.001, i % 3 === 2 ? MID : LIGHT, {
        cut: ramp(0.35, 1, q) * (0.5 + look.breakup * 0.4),
        seed: i,
      });
      const [hx, hy] = pts[7]!;
      if (q < 0.82 && (q < 0.45 || (frame + i) % 3))
        L.burst(rand, hx, hy, 0.026 * (0.4 + 0.8 * fade), 4, i, CORE, 0.35);
    });
    if (q < 0.16)
      for (const [m, tone] of WHITE_HOT)
        L.burst(rand, x, y, 0.36 * r * (1 - q / 0.16) * m, 12, 80 + frame, tone, 0.5);
  };
  const q = (t - LAUNCH) / (1 - LAUNCH);
  bloom(0, cy, 0.85 * power, floor(24 + look.density * 42), q, 1, true);
  if (DOUBLE)
    each(7, (j) => {
      const delay = 0.3 + 0.06 * rand(j, 70);
      if (q <= delay) return;
      const [x, y] = polar((j / 7) * TAU + 0.3, 0.62 * power, 0, cy - 0.05);
      bloom(x, y, 0.3 * power, 14, (q - delay) / (1 - delay), 60 + j * 3, false);
    });
};

/** 0 集中線、1 流線、2 往外衝、3 稀疏的流線、4 鋸齒的框。循環 */
export const lines: Act = ({ t, frame, look, rand, scene }, v) => {
  const L = scene.ink();
  const key = frame >> 1;
  const unit = 1 / scene.scale;
  const far = scene.reach;
  const thick = 0.4 + look.grain * 1.2;
  const n = floor(50 + look.density * 130);
  const toneOf = (i: number) => (i % 6 === 0 ? MID : i % 4 === 0 ? LIGHT : CORE);
  if (v === 1 || v === 3) {
    each(v === 3 ? n * 0.35 : n, (i) => {
      const y = (rand(i, 1) * 2 - 1) * 1.1 * unit;
      const edge = v === 1 ? pow(abs(y / unit), 0.7) : 1;
      const x = (((rand(i, 3) + t * (rand(i, 2) > 0.5 ? 2 : 1)) % 1) * 2 - 1) * far * 1.4;
      const len = (0.5 + 1.5 * rand(i, 4)) * (0.5 + look.power) * (0.3 + edge);
      L.needle(x, y, 0, -len, len, (0.006 + 0.022 * rand(i, 5)) * thick * edge, toneOf(i), 0.75);
    });
    return;
  }
  if (v === 4) {
    const N = 46;
    for (const [m, tone] of [
      [1, MID],
      [0.86, LIGHT],
      [0.7, CORE],
    ] as const)
      L.band(
        line(N, (u) => polar(u * TAU, far * 1.1)),
        line(N, (u, i) => {
          const j = i % N;
          const r =
            ((j % 2 ? 0.62 + 0.3 * rand(j, key + 5) * (0.4 + look.power) : 1.25) * unit * 0.72) / m;
          return [cos(u * TAU) * r * Math.max(0.8, scene.aspect * 0.76), sin(u * TAU) * r];
        }),
        tone,
      );
    return;
  }
  each(n, (i) => {
    if (v === 2) {
      const p = (t + rand(i, 7)) % 1;
      const r = 0.15 + pow(p, 1.8) * far;
      L.needle(
        0,
        0,
        ((i + 0.5 * rand(i, 8)) / n) * TAU,
        r,
        r + 0.15 + r * 0.7 * (0.4 + look.power),
        (0.012 + 0.05 * rand(i, 60)) * thick * 0.55 * (0.15 + r * 0.6),
        toneOf(i),
        0.6,
      );
      return;
    }
    const a = ((i + rand(i, key + 1) * 0.95) / n) * TAU;
    const inner = (0.42 + 0.4 * rand(i, key + 30) + (1 - look.power) * 0.35) * unit * 0.75;
    const ex = cos(a) * far * 1.1;
    const ey = sin(a) * far;
    L.needle(
      ex,
      ey,
      atan2(-ey, -ex),
      0,
      hypot(ex, ey) - inner,
      (0.012 + 0.05 * rand(i, key + 60)) * thick * 1.5,
      toneOf(i),
      0,
    );
  });
};

/** 0 閃爍、1 往上飛、2 打轉、3 落下。循環 */
export const sparkle: Act = ({ t, frame, look, rand, scene }, v) => {
  const [UP, WHIRL, DOWN] = [v === 1, v === 2, v === 3];
  const L = scene.ink();
  const power = 0.6 + look.power * 0.8;
  each(14 + look.density * 44, (i) => {
    const q = (t * (rand(i, 1) > 0.6 ? 2 : 1) + rand(i, 2)) % 1;
    const big = rand(i, 3) ** 3;
    const home: Point = [(rand(i, 4) - 0.5) * 2 * power, (rand(i, 5) - 0.5) * 1.3 * power];
    const at = (p: number): Point => {
      if (UP) return [home[0] * 0.55 + sin(p * 6 + i) * 0.06, -0.75 + p * 1.5 * power];
      if (DOWN) return [home[0] + (p - 0.5) * 0.25, 0.85 - p * 1.6];
      if (!WHIRL) return home;
      const a = p * TAU + rand(i, 6) * TAU;
      const r = (0.15 + 0.75 * rand(i, 7)) * power;
      return [cos(a) * r, sin(a) * r * 0.45 + (rand(i, 5) - 0.5) * 0.5];
    };
    const [x, y] = at(q);
    const r =
      (0.035 + 0.17 * big) *
      (0.4 + look.grain * 1.2) *
      pow(swell(q), 1.5) *
      (frame % 4 < 2 ? 1 : 0.82);
    twinkle(L, i, x, y, r, big > 0.4);
    if ((UP || WHIRL) && big > 0.15)
      L.stroke(
        line(5, (u) => at(clamp(q - (1 - u) * 0.07))),
        (u) => 0.012 * u * swell(q),
        MID,
      );
  });
};
/** 一顆閃光；每五顆有一顆是圓點 */
export function twinkle(
  L: InkBrush,
  i: number,
  x: number,
  y: number,
  r: number,
  eight = false,
): void {
  if (i % 5 === 4) {
    L.dot(x, y, r * 0.4, MID);
    L.dot(x, y, r * 0.24, CORE);
    return;
  }
  for (const [m, tone] of [
    [1.25, i % 5 === 3 ? DARK : MID],
    [0.8, LIGHT],
    [0.42, CORE],
  ] as const) {
    L.glint(x, y, r * (0.55 + m * 0.45), tone, 1.65, (0.17 * m) / (0.55 + m * 0.45));
    if (eight) L.glint(x, y, r * 0.5 * m, tone, 1, 0.2, PI / 4);
  }
}

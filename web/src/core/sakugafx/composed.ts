/** 把動作的組合畫成每一種特效：煙是團塊、水是流體、閃電是折線…。參考 koukaniFX（852wa，Apache-2.0） */

import { twinkle } from './acts/light';
import { crystal } from './acts/shape';
import {
  abs,
  atan2,
  cos,
  each,
  floor,
  hypot,
  lerp,
  line,
  max,
  PI,
  type Point,
  pow,
  ramp,
  round,
  rush,
  sin,
  sqrt,
  swell,
  TAU,
  taper,
} from './math';
import { type Choreo, direction, lifeWidth, type Strand, trail } from './motion';
import type { InkBrush, Nest } from './scene';
import { CORE, DARK, LIGHT, LINE, MID, type Shot } from './types';

export type Draw = (shot: Shot, moves: Choreo, style: number) => void;
const NEST: Nest = [
  [2.1, DARK],
  [1.45, MID],
  [0.9, LIGHT],
  [0.42, CORE],
];
const grainOf = (g: number) => 0.6 + g * 0.8;
const linger = (b: number) => (0.5 - b) * 0.3;

/** 點火、落地的光；style 決定是哪一種樣子 */
function flares(L: InkBrush, { t, frame, rand }: Shot, moves: Choreo, style: number, k = 1): void {
  moves.flares.forEach(({ x, y, at, power }, j) => {
    const d = t - at;
    if (d < 0 || d > 0.3) return;
    const grounded = y < -0.45;
    const left = 1 - d / 0.3;
    const spark = 1 - d / 0.1;
    const e = rush(d / 0.3, 3);
    const w = power * k;
    const r = (0.15 + 0.95 * e) * w;
    const flat = grounded ? 0.22 : 1;
    const shape = 70 + frame + j * 9;
    const kind = floor(rand(j, 690) * 4 + style) % 4;
    if (kind === 0) {
      if (spark > 0) {
        L.burst(rand, x, y, 0.78 * w * (0.45 + 0.55 * spark), 10, shape, LIGHT, 0.48);
        L.burst(rand, x, y, 0.52 * w * (0.45 + 0.55 * spark), 10, shape, CORE, 0.48);
      }
      L.ring(x, y, r, r * flat, 0.1 * left * r, MID, { cut: ramp(0.08, 0.3, d) * 0.9, seed: j });
    } else if (kind === 1) {
      const s = 1 - ramp(0.02, 0.2, d);
      const len = 1.15 * w * (0.5 + 0.5 * rush(d * 14, 2));
      for (const [m, tone] of [
        [1.7, MID],
        [1, LIGHT],
        [0.5, CORE],
      ] as const)
        if (s > 0) L.glint(x, y, len, tone, 0.48, (0.055 * m * s * power) / len, 0.12);
    } else if (kind === 2) {
      each(16, (i) => {
        const len = (0.45 + 0.6 * rand(i, 691 + j)) * w * e;
        L.needle(
          x,
          y,
          grounded ? (PI * (i + 0.5)) / 16 : (i / 16) * TAU,
          len * (0.95 - 0.6 * left),
          len,
          0.03 * left * power,
          i % 3,
          0.55,
        );
      });
      if (spark > 0) L.burst(rand, x, y, 0.4 * w * spark, 8, shape, CORE, 0.55);
    } else {
      if (spark > 0) L.burst(rand, x, y, 0.5 * w * (0.4 + 0.6 * spark), 14, shape, CORE, 0.75);
      each(3, (i) => {
        const from = rand(i, 692 + j) * TAU + d * 6;
        const s = r * (0.55 + 0.25 * i);
        L.ring(x, y, s, s * flat, (u) => 0.06 * swell(u) * left * power, i, {
          from,
          to: from + 1.7,
          seed: i,
        });
      });
    }
  });
}
/** 走在軌跡上的閃電：每兩格換一次形狀 */
const jagged = (s: Strand, len: number, points: number, jag: number, key: number): Point[] =>
  trail(s, len, points).map(([x, y], j) => {
    const loose = j && j < points ? jag : jag * 0.3;
    return [
      x + (s.r(200 + j * 3 + key * 41) - 0.5) * loose,
      y + (s.r(201 + j * 3 + key * 41) - 0.5) * loose,
    ];
  });
/** 頭粗尾細的帶子；太短時縮細，不會變成一截管子 */
function ribbon(
  L: InkBrush,
  s: Strand,
  len: number,
  width: number,
  cut: number,
  o: { wave?: number; nest?: Nest } = {},
): void {
  const { wave = 0, nest = NEST } = o;
  let pts = trail(s, len, 26);
  let total = 0;
  for (let i = 1; i < pts.length; i++)
    total += hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  const w = width * Math.min(1, total / (width * 13 + 0.001));
  if (wave)
    pts = pts.map(([x, y], j) => {
      const u = j / 26;
      const a = u * 9 - s.q * 14 + s.id;
      return [x + cos(a) * wave * (1 - u * 0.5), y + sin(a) * wave * 0.5];
    });
  L.nested(
    pts,
    (u) => w * pow(u, 0.9) * pow(1.001 - u, 0.55) * 1.95,
    nest,
    (tone) => ({ cut: tone > LIGHT ? cut : cut * 0.7, seed: s.id + tone * 0.1 }),
  );
}

const boom: Draw = (shot, moves, style) => {
  const { t, look, rand, scene } = shot;
  const size = grainOf(look.grain);
  const back = scene.ink();
  const smoke = scene.lumps({ burning: true, light: [0, -0.2] });
  const front = scene.ink();
  flares(back, shot, moves, style, 0.9);
  moves.each(24 + look.density * 26, (s) => {
    const { q } = s;
    const [x, y] = s.at(q);
    const start = 0.42 + 0.24 * s.r(41) + linger(look.breakup) * 0.8;
    const gone = ramp(start, start + 0.34, q);
    smoke.puff(
      rand,
      s.id,
      x,
      y,
      size * s.size * (0.1 + 0.07 * s.r(42)) * rush(q * 5 + 0.1, 3) * (1 + 0.45 * q),
      {
        depth: s.r(43) * 0.3 - 0.1,
        heat: 1.4 - q * (2 + 1.6 * s.r(44)),
        gone,
        roll: q * 1.8,
      },
    );
    /* 有些拖著一條煙 */
    if (s.id % 3 === 0)
      for (let j = 1; j < 8 && q > j * 0.045; j++) {
        const r = size * s.size * 0.075 * (1 - j / 10);
        smoke.ball(...s.at(q - j * 0.045), r, r, {
          depth: -0.1,
          heat: 1.1 - q * 2.8 - j * 0.06,
          gone: gone + (ramp(0.25, 0.6, q) * 0.3 * j) / 8,
          seed: s.r(45 + j),
        });
      }
  });
  moves.each(
    12 + look.density * 22,
    (s) => {
      if (s.q > 0.75) return;
      front.stroke(
        trail(s, 0.07, 4).map(([x, y]) => [x * 1.18, y * 1.12] as const),
        (u) => 0.012 * taper(u) * (1 - ramp(0.35, 0.75, s.q)),
        s.id % 2 ? LIGHT : CORE,
      );
    },
    0.08,
  );
  if (t < 0.95) flares(front, shot, moves, style + 1, 0.55);
};
const smoky =
  (big: boolean): Draw =>
  ({ look, rand, scene }, moves) => {
    const cloud = scene.lumps();
    const wind = scene.ink();
    const size = grainOf(look.grain);
    moves.each((big ? 22 : 34) + look.density * 24, (s) => {
      const start = 0.45 + 0.28 * s.r(41) + linger(look.breakup);
      cloud.puff(
        rand,
        s.id,
        ...s.at(s.q),
        size *
          s.size *
          ((big ? 0.11 : 0.062) + 0.06 * s.r(42)) *
          rush(s.q * 5 + 0.05, 2.4) *
          (1 + (big ? 0.7 : 0.35) * s.q),
        {
          depth: s.r(43) * 0.3,
          gone: ramp(start, start + 0.38, s.q),
          roll: s.q * 2.2,
          bumps: big ? 6 : 5,
        },
      );
    });
    if (big)
      moves.each(
        8 + look.density * 10,
        (s) => {
          const [x, y] = s.at(s.q * 1.3);
          const r = 0.024 * size * (1 - ramp(0.4, 0.8, s.q));
          cloud.ball(x * 1.12, y * 1.1, r, r, { depth: 0.4, seed: s.r(46) });
        },
        0.1,
      );
    else
      moves.each(
        12 + look.density * 14,
        (s) => {
          if (s.q < 0.55)
            wind.stroke(
              trail(s, 0.16, 8).map(([x, y]) => [x, y + 0.07] as const),
              (u) => 0.012 * u * (1 - ramp(0.2, 0.55, s.q)),
              CORE,
            );
        },
        0.1,
      );
  };
const quake: Draw = (shot, moves, style) => {
  const { t, look, rand, scene } = shot;
  const ground = scene.ink();
  const rocks = scene.lumps();
  const front = scene.ink();
  const size = grainOf(look.grain);
  const open = 1 - ramp(0.6, 1, t);
  const hits = moves.flares.length ? moves.flares : [{ x: 0, y: -0.62, at: 0, power: 1 }];
  hits.forEach(({ x, at, power }, h) => {
    if (t < at) return;
    each(8, (j) => {
      const a = ((j + rand(j, 60 + h) * 0.8) / 8) * TAU;
      const len = (0.35 + 0.5 * rand(j, 61)) * power * rush((t - at) / 0.3, 4);
      const pts = line(8, (u, i) => [
        x + cos(a) * len * u + (i ? (rand(j * 9 + i, 62) - 0.5) * 0.09 : 0),
        -0.65 + sin(a) * len * u * 0.24 + (i ? (rand(j * 9 + i, 63) - 0.5) * 0.03 : 0),
      ]);
      ground.stroke(pts, (u) => 0.026 * (1 - u) * open + 0.003, LINE);
      ground.stroke(pts, (u) => 0.012 * (1 - u) * open, LIGHT);
    });
  });
  moves.each(16 + look.density * 18, (s) => {
    const [x, y] = s.at(s.q);
    const r = size * s.size * (0.035 + 0.075 * s.r(42) ** 2) * (1 - ramp(0.82, 1, s.q));
    rocks.ball(x, y, r * 1.35, r, { rot: s.r(43) * 6 + s.q * 8, depth: 0.3, seed: s.r(44) });
    rocks.ball(x + r * 0.5, y + r * 0.4, r * 0.8, r * 0.7, {
      rot: s.q * 8,
      depth: 0.25,
      seed: s.r(45),
    });
  });
  moves.each(
    12 + look.density * 12,
    (s) => {
      const start = 0.35 + 0.3 * s.r(46);
      rocks.puff(
        rand,
        s.id + 80,
        ...s.at(s.q * 0.8),
        size * s.size * 0.085 * rush(s.q * 4, 2) * (1 + s.q),
        {
          depth: -0.1,
          gone: ramp(start, start + 0.35, s.q),
          roll: s.q * 2,
          bumps: 5,
        },
      );
    },
    0.05,
  );
  flares(front, shot, moves, style, 0.5);
};
const fire: Draw = ({ look, scene }, moves) => {
  const flame = scene.liquid('fire', {
    period: 3 + round(look.snap * 4),
    breakup: look.breakup * 0.7,
  });
  const size = grainOf(look.grain);
  const L = scene.ink();
  moves.each(110 + look.density * 90, (s) => {
    const [x, y] = s.at(s.q);
    const r =
      size * s.size * (0.135 + 0.06 * s.r(42)) * Math.min(1, s.q * 8 + 0.15) * pow(1 - s.q, 0.6);
    flame(
      x + (s.r(43) - 0.5) * 0.05,
      y + (s.r(44) - 0.5) * 0.05,
      r * 1.5,
      r * 0.85,
      direction(s),
      0.4,
      0.1 + s.q * 0.85,
    );
  });
  moves.each(8 + look.density * 14, (s) =>
    L.stroke(
      trail(s, 0.035, 3).map(([x, y]) => [x * 1.15, y * 1.1 + 0.05] as const),
      (u) => 0.01 * taper(u) * swell(s.q),
      LIGHT,
    ),
  );
};
const pillar: Draw = (shot, moves, style) => {
  const { t, look, scene } = shot;
  const back = scene.ink();
  const flame = scene.liquid('fire', {
    period: 6,
    breakup: 0.2 + ramp(0.5, 1, t) * (0.5 + look.breakup * 0.6),
  });
  const size = grainOf(look.grain);
  flares(back, shot, moves, style, 0.8);
  moves.each(
    26 + look.density * 24,
    (s) => {
      const r = size * s.size * 0.1 * lifeWidth(s.q) * (0.8 + 0.5 * s.r(42));
      for (let j = 0; j < 7 && s.q >= j * 0.035; j++) {
        const q = s.q - j * 0.035;
        const k = 1 - j * 0.09;
        flame(...s.at(q), r * 1.5 * k, r * k, direction(s, q), 0.42, 0.1 + j * 0.09 + s.q * 0.5);
      }
    },
    0.1,
  );
};
const liquid =
  (beads: number, thick: number, drops: number, ripples: boolean): Draw =>
  ({ t, look, scene }, moves) => {
    const back = scene.ink();
    const size = grainOf(look.grain);
    const drop = scene.liquid('water', {
      breakup: ramp(0.55 - look.breakup * 0.2, 1, t) * (0.25 + look.breakup * 0.55),
    });
    if (ripples)
      moves.flares.forEach(({ x, y, at, power }, j) => {
        const q = (t - at) / 0.5;
        if (q <= 0 || q >= 1 || y > -0.4) return;
        each(2, (i) => {
          const r = rush(q - i * 0.15, 2.5) * power * (0.95 - i * 0.25) + 0.02;
          back.ring(x, -0.62, r, r * 0.18, 0.03 * (1 - q) + 0.004, i ? LIGHT : CORE, {
            cut: ramp(0.35, 1, q) * 0.9,
            seed: i + j,
          });
        });
      });
    const put = ([x, y]: Point, r: number, rot: number, long: number, weight: number, life = 0) =>
      drop(x, y, r * long, r / sqrt(long), rot, weight, life);
    moves.each(13 + look.density * 13, (s) => {
      const r = size * s.size * thick * lifeWidth(s.q) * (0.75 + 0.6 * s.r(42));
      for (let j = 0; j < beads && s.q >= j * 0.026; j++) {
        const q = s.q - j * 0.026;
        put(s.at(q), r * (1.3 - (j / beads) * 0.95), direction(s, q), 1.35, 0.85, s.q * 0.5);
      }
    });
    moves.each(
      14 + look.density * drops,
      (s) => {
        const [x, y] = s.at(s.q * 1.12);
        put(
          [x * 1.14 + (s.r(43) - 0.5) * 0.12, y * 1.1 + (s.r(44) - 0.5) * 0.12],
          size * (0.021 + 0.045 * s.r(45) ** 2) * (1 - ramp(0.7, 1, s.q)),
          direction(s),
          1.3,
          1.2,
        );
      },
      0.08,
    );
  };
const charge: Draw = (shot, moves, style) => {
  const { t, frame, look, scene } = shot;
  const L = scene.ink();
  const ball = scene.liquid('energy', { breakup: 0.2 + ramp(0.6, 1, t) * 0.5, time: t * 3 });
  const size = grainOf(look.grain);
  flares(L, shot, moves, style, 0.8);
  moves.each(
    28 + look.density * 40,
    (s) =>
      L.stroke(
        trail(s, 0.15, 8),
        (u) => 0.02 * u * lifeWidth(s.q) * (0.5 + s.r(42)),
        s.id % 3 ? LIGHT : MID,
      ),
    0.1,
  );
  moves.each(9 + look.density * 9, (s) => {
    const r = size * s.size * 0.12 * lifeWidth(s.q) * (frame % 4 < 2 ? 1 : 1.12);
    each(5, (j) => {
      const k = 1 - j * 0.16;
      ball(...s.at(s.q - j * 0.03), r * k, r * k, 0, 0.9 - j * 0.12, 0.15 + j * 0.12);
    });
  });
  moves.each(
    12 + look.density * 12,
    (s) => L.glint(...s.at(s.q), 0.085 * lifeWidth(s.q) * (0.4 + s.r(43)), CORE, 0.6, 0.12),
    0.12,
  );
};
const bolt: Draw = (shot, moves, style) => {
  const { t, frame, look, scene } = shot;
  const L = scene.ink();
  const key = frame >> 1;
  const width = 0.016 + look.power * 0.02;
  const jag = 0.09 + look.rough * 0.2;
  const strokes: { pts: Point[]; k: number }[] = [];
  flares(L, shot, moves, style, 0.6);
  moves.each(8 + look.density * 12, (s) => {
    if (s.q > 0.6 && (key + s.id) % 3 === 1) return;
    const pts = jagged(s, 0.42, 13, jag, key);
    const k = lifeWidth(s.q) * (0.5 + 0.7 * s.r(42));
    strokes.push({ pts, k });
    if (s.id % 2 === 0) return;
    const [ox, oy] = pts[7]!;
    const a = direction(s) + (s.r(43 + key) > 0.5 ? 0.9 : -0.9);
    const wob = (j: number, use: number) => (j ? (s.r(use + j + key * 7) - 0.5) * jag * 0.6 : 0);
    strokes.push({
      pts: line(5, (u, j) => [
        ox + cos(a) * 0.28 * k * u + wob(j, 50),
        oy + sin(a) * 0.28 * k * u + wob(j, 60),
      ]),
      k: k * 0.5,
    });
  });
  const cut = ramp(0.7, 1, t);
  for (const [m, tone] of NEST)
    for (const { pts, k } of strokes)
      L.stroke(pts, (u) => width * m * k * (0.35 + 0.9 * swell(u * 0.85 + 0.1)), tone, {
        cut: cut * (tone > LIGHT ? 0.7 : 0.4),
        seed: key,
      });
};
const plasma: Draw = ({ frame, look, rand, scene }, moves) => {
  const L = scene.ink();
  const key = frame >> 1;
  const width = (0.011 + look.grain * 0.018) * 1.25;
  const jag = 0.07 + look.rough * 0.16;
  const strokes: { pts: Point[]; k: number }[] = [];
  moves.each(14 + look.density * 16, (s) => {
    if (s.r(90 + key) > 0.2)
      strokes.push({ pts: jagged(s, 0.24, 9, jag, key), k: swell(s.q) * (0.6 + 0.7 * s.r(42)) });
  });
  for (const [m, tone] of NEST)
    for (const { pts, k } of strokes)
      L.stroke(pts, (u) => width * m * k * (0.3 + swell(u * 0.9 + 0.05) * 0.8), tone);
  moves.each(10 + look.density * 12, (s) => {
    const [x, y] = s.at(s.q);
    L.burst(rand, x, y, 0.068 * swell(s.q), 7, key + s.id, LIGHT, 0.5);
    L.burst(rand, x, y, 0.036 * swell(s.q), 7, key + s.id, CORE, 0.5);
  });
};
const beam: Draw = (shot, moves, style) => {
  const { t, frame, look, rand, scene } = shot;
  const L = scene.ink();
  const key = frame >> 1;
  flares(L, shot, moves, style, 0.7);
  moves.each(6 + look.density * 7, (s) => {
    const w = (0.032 + look.power * 0.04) * s.size * lifeWidth(s.q);
    const cut = ramp(0.7, 1, s.q);
    L.nested(
      trail(s, 0.5, 34),
      (u) =>
        w *
        (0.55 + 0.45 * u) *
        (0.86 + 0.3 * rand(round(u * 34), 50 + key + s.id)) *
        Math.min(1, u * 9),
      NEST,
      (tone) => ({ cut: cut * (tone > LIGHT ? 0.7 : 0.4), seed: key }),
    );
    for (const [m, tone] of NEST)
      L.burst(rand, ...s.at(s.q), w * 1.7 * m, 10, 30 + key * 4 + s.id, tone, 0.6);
  });
  if (t < 1)
    moves.each(
      16 + look.density * 20,
      (s) => {
        const [x, y] = s.at(s.q);
        L.needle(
          x + (s.r(43) - 0.5) * 0.25,
          y + (s.r(44) - 0.5) * 0.25,
          direction(s),
          0,
          0.15,
          0.01 * lifeWidth(s.q),
          s.id % 2 ? LIGHT : CORE,
          0.7,
        );
      },
      0.15,
    );
};
const slash: Draw = (shot, moves, style) => {
  const { look, scene } = shot;
  const L = scene.ink();
  flares(L, shot, moves, style, 0.45);
  moves.each(5 + look.density * 6, (s) =>
    ribbon(
      L,
      s,
      0.4,
      (0.045 + look.grain * 0.065) * s.size * lifeWidth(s.q) * (0.7 + 0.5 * s.r(42)),
      ramp(0.45, 1, s.q) * (0.35 + look.breakup * 0.5),
    ),
  );
  moves.each(
    18 + look.density * 24,
    (s) =>
      L.needle(
        ...s.at(s.q),
        direction(s) + (s.r(43) - 0.5) * 0.8,
        0.02,
        0.02 + 0.13 * s.r(44),
        0.011 * lifeWidth(s.q),
        s.id % 3 ? LIGHT : CORE,
        0.7,
      ),
    0.1,
  );
};
const tornado: Draw = ({ look, rand, scene }, moves) => {
  const dust = scene.lumps();
  const L = scene.ink();
  const size = grainOf(look.grain);
  const nest: Nest = [
    [1.35, DARK],
    [1, MID],
    [0.6, LIGHT],
    [0.22, CORE],
  ];
  moves.each(20 + look.density * 18, (s) =>
    ribbon(
      L,
      s,
      0.26,
      0.055 * size * s.size * swell(s.q) * (0.6 + 0.7 * s.r(42)),
      look.breakup * 0.25,
      { wave: 0.1, nest },
    ),
  );
  moves.each(9 + look.density * 8, (s) =>
    dust.puff(rand, s.id, ...s.at(s.q * 0.7), 0.07 * size * s.size * swell(s.q), {
      roll: -s.q * 5,
      bumps: 4,
    }),
  );
  moves.each(8 + look.density * 14, (s) => {
    const [x, y] = s.at(s.q);
    L.needle(
      x * 1.1,
      y * 1.05,
      direction(s),
      0,
      0.08,
      0.013 * swell(s.q),
      s.id % 2 ? LIGHT : CORE,
      0.4,
    );
  });
};
const flash: Draw = (shot, moves, style) => {
  const { look, scene } = shot;
  const L = scene.ink();
  flares(L, shot, moves, style, 1.05);
  moves.each(
    24 + look.density * 34,
    (s) => {
      const w = 0.021 * (0.5 + look.grain) * lifeWidth(s.q) * (s.r(41) > 0.75 ? 1.7 : 1) * s.size;
      L.nested(
        trail(s, 0.17, 7),
        (u) => w * pow(sin(PI * lerp(0.03, 0.97, pow(u, 1.6))), 0.9),
        NEST,
      );
    },
    0.05,
  );
};
const firework: Draw = (shot, moves, style) => {
  const { frame, look, rand, scene } = shot;
  const L = scene.ink();
  flares(L, shot, moves, style, 0.5);
  moves.each(
    46 + look.density * 60,
    (s) => {
      const k = lifeWidth(s.q);
      L.stroke(
        trail(s, 0.2 * (0.5 + look.grain), 9),
        (u) => 0.014 * u * k + 0.0008,
        s.id % 3 === 1 ? MID : LIGHT,
        { cut: ramp(0.55, 1, s.q) * 0.6, seed: s.id },
      );
      if (s.q < 0.5 || (frame + s.id) % 3)
        L.burst(rand, ...s.at(s.q), 0.026 * (0.35 + k), 4, s.id, CORE, 0.35);
    },
    0.06,
  );
};
const ice: Draw = (shot, moves, style) => {
  const { frame, look, scene } = shot;
  const L = scene.ink();
  const size = 0.6 + look.grain * 0.9;
  flares(L, shot, moves, style, 0.55);
  moves.each(12 + look.density * 11, (s) => {
    const { q } = s;
    const late = ramp(0.52, 1, q);
    /* 沿路一根一根長出來，最後跟著軌跡掉下去 */
    for (let j = 0; j < 5; j++) {
      const at = 0.06 + j * 0.1;
      if (q <= at) break;
      const [x, y] = s.at(at);
      const next = s.at(at + 0.05);
      const now = s.at(max(q, 0.52));
      const then = s.at(0.52);
      const h =
        size *
        s.size *
        (0.17 + 0.16 * s.r(42 + j)) *
        rush((q - at) / 0.1, 4) *
        (1 - ramp(0.78, 1, q));
      if (h > 0.006)
        crystal(
          L,
          x + (now[0] - then[0]) * late,
          y + (now[1] - then[1]) * late,
          atan2(next[1] - y, next[0] - x) +
            (s.r(50 + j) - 0.5) * 1.1 +
            late * (s.r(60 + j) - 0.5) * 6,
          h,
          h * 0.2,
          false,
          0.1,
        );
    }
  });
  moves.each(
    10 + look.density * 16,
    (s) =>
      L.glint(
        ...s.at(s.q),
        0.096 * lifeWidth(s.q) * s.r(43) * (frame % 4 < 2 ? 1 : 0.7),
        CORE,
        0.62,
        0.125,
      ),
    0.1,
  );
};
const lines: Draw = ({ look, scene }, moves) => {
  const L = scene.ink();
  const zoom = 1.55 / max(0.5, scene.scale);
  const wide = max(1, scene.aspect * 0.76);
  moves.each(70 + look.density * 110, (s) =>
    L.stroke(
      trail(s, 0.2 + 0.16 * look.power, 9).map(([x, y]) => [x * zoom * wide, y * zoom] as const),
      (u) =>
        (0.007 + 0.03 * s.r(42)) *
        (0.4 + look.grain * 1.2) *
        pow(sin(PI * lerp(0.02, 0.98, u)), 0.8) *
        swell(s.q),
      s.id % 5 === 0 ? MID : s.id % 3 ? CORE : LIGHT,
    ),
  );
};
const sparkle: Draw = ({ frame, look, scene }, moves) => {
  const L = scene.ink();
  moves.each(34 + look.density * 60, (s) => {
    const r =
      (0.03 + 0.13 * s.r(41) ** 3) *
      (0.4 + look.grain * 1.2) *
      pow(swell(s.q), 1.2) *
      (frame % 4 < 2 ? 1 : 0.82);
    if (s.id % 2) L.stroke(trail(s, 0.09, 6), (u) => 0.011 * u * swell(s.q), MID);
    twinkle(L, s.id, ...s.at(s.q), r);
  });
};
const magic: Draw = (shot, moves, style) => {
  const { look, scene } = shot;
  const L = scene.ink();
  const width = 0.006 + look.grain * 0.009;
  const hubs: { at: Point; k: number }[] = [];
  flares(L, shot, moves, style, 0.5);
  moves.each(5 + look.density * 5, (s) => {
    const [x, y] = s.at(s.q);
    const r = (0.17 + 0.13 * s.r(41)) * s.size * rush(s.q * 4, 3) * (1 - ramp(0.85, 1, s.q));
    if (r < 0.01) return;
    const flat = 0.35 + 0.65 * abs(cos(s.q * 5 + s.id));
    const turn = s.q * (s.id % 2 ? 7 : -7);
    const drawn = rush(s.q * 3.5, 2);
    const at = (a: number, k: number): Point => [x + cos(a) * r * k, y + sin(a) * r * k * flat];
    const pen = (pts: Point[], m: number, bright: boolean) => {
      L.stroke(pts, width * m * 1.9, bright ? MID : DARK);
      L.stroke(pts, width * m, bright ? CORE : LIGHT);
    };
    hubs.push({ at: [x, y], k: lifeWidth(s.q) });
    pen(
      line(40, (u) => at(turn + u * TAU * drawn, 1)),
      1.5,
      true,
    );
    pen(
      line(34, (u) => at(-turn + u * TAU * drawn, 0.8)),
      0.8,
      false,
    );
    const n = 3 + (s.id % 4);
    const skip = n > 4 ? 2 : 1;
    pen(
      line(n * 6, (u) => {
        const p = Math.min(u * drawn * n, n - 1e-6);
        const i = floor(p);
        const corner = (k: number) => at(-turn + ((k * skip) / n) * TAU, 0.8);
        const a = corner(i);
        const b = corner(i + 1);
        return [lerp(a[0], b[0], p - i), lerp(a[1], b[1], p - i)];
      }),
      1,
      true,
    );
  });
  /* 陣和陣之間連一條細線 */
  for (let i = 1; i < hubs.length; i++)
    L.stroke([hubs[i - 1]!.at, hubs[i]!.at], 0.005 * Math.min(hubs[i]!.k, hubs[i - 1]!.k), LIGHT, {
      cut: 0.35,
      seed: i,
    });
  moves.each(
    22 + look.density * 26,
    (s) => L.stroke(trail(s, 0.1, 6), (u) => 0.012 * u * lifeWidth(s.q), s.id % 3 ? LIGHT : CORE),
    0.12,
  );
};
export const COMPOSED = {
  boom,
  fire,
  water: liquid(9, 0.062, 40, true),
  bolt,
  flash,
  slash,
  smoke: smoky(true),
  charge,
  pillar,
  beam,
  tornado,
  quake,
  firework,
  ice,
  plasma,
  splash: liquid(6, 0.085, 60, false),
  dash: smoky(false),
  lines,
  sparkle,
  magic,
} as const satisfies Record<string, Draw>;

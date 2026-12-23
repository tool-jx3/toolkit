/** 會流的：火焰、火柱、水花、飛濺。動作的安排參考 koukaniFX（852wa，Apache-2.0） */
import {
  abs,
  atan2,
  cos,
  each,
  floor,
  hypot,
  lerp,
  line,
  PI,
  type Point,
  polar,
  pow,
  ramp,
  rush,
  sin,
  sqrt,
  swell,
  TAU,
  taper,
} from '../math';
import { side } from '../scene';
import { type Act, CORE, LIGHT } from '../types';

const grainOf = (g: number) => 0.6 + g * 0.8;

/** 0 營火、1 強風、2 火球、3 火牆、4 打轉。循環 */
export const fire: Act = ({ t, look, rand, scene }, v) => {
  const [WIND, BALL, WALL, WHIRL] = [v === 1, v === 2, v === 3, v === 4];
  const flame = scene.liquid('fire', {
    period: 3 + Math.round(look.snap * 4),
    breakup: look.breakup * 0.75,
  });
  const width = (0.2 + look.density * 0.3) * (WALL ? 2.6 : BALL ? 0.5 : 1);
  const tall = 0.7 + look.power * 0.85;
  const size = grainOf(look.grain);
  const base = -0.72;
  each((50 + look.density * 60) * (WALL ? 2 : 1), (i) => {
    /* 每一滴從下往上走，走完一次或兩次剛好接回開頭 */
    const laps = rand(i, 5) > 0.6 ? 2 : 1;
    const q = (t * laps + rand(i, 1)) % 1;
    const from = (rand(i, 2) + rand(i, 6) - 1) * width * 2.1;
    const middle = 1 - abs(from) / (width * 2.1);
    const r = size * (0.17 + 0.08 * rand(i, 3)) * pow(1 - q, 0.62) * Math.min(1, q * 7 + 0.35);
    let x = from * (1 - q * 0.6) + sin(q * 5 + TAU * t + i) * 0.1 * q;
    let y = base + pow(q, 0.85) * tall * (0.45 + 0.75 * middle);
    let rot = 0;
    if (WIND) {
      x += q * q * tall * 1.05;
      y = lerp(y, -0.55, q * 0.45);
      rot = -0.9 * q;
    } else if (BALL) {
      const [bx, by] = polar(rand(i, 7) * TAU, rand(i, 8) * 0.17 * size);
      x = 0.45 + bx * (1 - q) - q * tall * 0.95;
      y = by * (1 - q * 0.6) * 1.2 + sin(q * 6 - TAU * t * 2) * 0.06 * q;
      rot = PI / 2;
    } else if (WHIRL) {
      x = cos(q * 9 - TAU * t * 2 + (i % 2) * PI) * width * (0.9 - q * 0.45);
      y = base + q * tall * 1.25;
    }
    flame(
      x,
      y,
      r * 0.72,
      r * (1.2 + q * 1.1),
      rot,
      WALL ? 0.27 : BALL ? 0.17 : 0.3,
      0.1 + q * 1.05,
    );
  });
  /* 底部連成一片 */
  if (!BALL) {
    const n = WALL ? 21 : 9;
    each(n, (i) => {
      const u = (i / (n - 1)) * 2 - 1;
      flame(
        u * width * 0.95,
        -0.7 + 0.03 * sin(TAU * t + i * 2),
        0.13 * size,
        0.15 * size * (1.2 - abs(u) * 0.5),
        0,
        0.34,
      );
    });
  }
  const sparks = scene.ink();
  each(4 + look.density * 12, (i) => {
    const q = (t + rand(i, 20)) % 1;
    const x = (rand(i, 21) - 0.5) * width * 2.6;
    const at = (p: number): Point =>
      BALL
        ? [0.4 - p * tall * 1.5, (rand(i, 21) - 0.5) * 0.5 * (0.4 + p)]
        : [
            x * (1 + p * 0.5) + sin(p * 6 + i) * 0.09 * p + (WIND ? p * p * tall * 1.5 : 0),
            -0.5 + p * tall * (WIND ? 0.7 : 1) * (1 + 0.35 * rand(i, 22)),
          ];
    sparks.stroke(
      line(3, (u) => at(q + u * 0.039)),
      (u) => 0.0095 * taper(u) * swell(q) * (0.6 + rand(i, 23)),
      LIGHT,
    );
  });
};

/** 0 一道、1 螺旋、2 連續三道、3 扇形五道 */
export const pillar: Act = ({ t, frame, look, rand, scene }, v) => {
  const [SPIRAL, THREE, FAN] = [v === 1, v === 2, v === 3];
  const columns = THREE ? 3 : FAN ? 5 : 1;
  const base = -0.72;
  const tall = 1.1 + look.power * 0.75;
  const width = 0.1 + look.grain * 0.16;
  const back = scene.ink();
  const flame = scene.liquid('fire', {
    period: 6,
    breakup: 0.25 + ramp(0.5, 1, t) * (0.6 + look.breakup * 0.6),
  });
  const smoke = scene.lumps({ burning: true, light: [0, base] });
  const drops = (70 + look.density * 70) * (columns > 1 ? 1.5 / columns : 1);
  each(columns, (c) => {
    const delay = THREE ? c * 0.16 : 0;
    if (t < delay) return;
    const q = (t - delay) / (1 - delay);
    const x0 = THREE ? (c - 1) * 0.62 : 0;
    const lean = FAN ? (c - 2) * 0.33 : 0;
    const rise = rush(q * 2.2, 2 + look.snap * 5);
    const alive = 1 - ramp(0.55, 1, q);
    each(drops, (i) => {
      const u = (rand(i, 1 + c * 9) + q * 2.4) % 1;
      const h = u * tall * rise;
      const x = SPIRAL
        ? cos(u * 11 - q * 16 + (i % 2) * PI) * width * (1.4 - u * 0.5)
        : (rand(i, 2 + c * 9) - 0.5) * width * 1.7 * (1 - u * 0.35);
      const r = width * (0.75 + 0.5 * rand(i, 3 + c * 9)) * (1 - u * 0.5) * (0.45 + 0.55 * alive);
      flame(
        x0 + x + lean * h,
        base + h,
        r * 0.8,
        r * 1.7,
        -lean * 0.8,
        0.19 * (0.4 + 0.6 * alive),
        0.1 + u * 0.75 + (1 - alive) * 0.5,
      );
    });
    each(6, (i) =>
      flame(
        x0 + (i / 5 - 0.5) * width * 3.4 * rise,
        base,
        width * 0.9,
        width * 0.5,
        0,
        0.36 * alive,
        0.1,
      ),
    );
    const r = rush(q * 1.5, 3) * 0.85;
    back.ring(x0, base, r, r * 0.2, 0.06 * (1 - ramp(0, 0.6, q)) * r, LIGHT, {
      cut: ramp(0.1, 0.7, q),
      seed: c,
    });
    each(8 / columns + 4, (i) => {
      const s = side(i);
      const start = 0.4 + 0.3 * rand(i, 23);
      smoke.puff(
        rand,
        i + c * 20 + 300,
        x0 + s * (0.1 + 0.5 * rand(i, 20)) * rush(q, 4),
        base - 0.02,
        (0.05 + 0.05 * rand(i, 22)) * rush(q * 4, 2) * (1 + q),
        {
          depth: 0.1,
          heat: 0.9 - q * 2.5,
          gone: ramp(start, start + 0.35, q),
          roll: -s * q * 2,
          bumps: 4,
        },
      );
    });
  });
  const front = scene.ink();
  each(8 + look.density * 20, (i) => {
    const u = (rand(i, 40) + t * 1.7) % 1;
    front.needle(
      (rand(i, 41) - 0.5) * width * 5 * (1 + u),
      base + u * tall * 1.25,
      PI / 2,
      0,
      0.1,
      0.009 * swell(u) * (1 - ramp(0.7, 1, t)),
      i % 2 ? LIGHT : CORE,
      0.6,
    );
  });
  if (t < 0.1)
    front.burst(
      rand,
      THREE ? -0.62 : 0,
      base,
      0.55 * rush(t * 14 + 0.3, 2),
      11,
      60 + frame,
      CORE,
      0.5,
    );
};

/** 0 皇冠、1 水柱、2 往一邊的浪、3 往四面八方。 */
export const water: Act = ({ t, look, rand, scene }, v) => {
  const [COLUMN, WAVE, AIR] = [v === 1, v === 2, v === 3];
  const surface = AIR ? 0 : -0.62;
  const cx = WAVE ? -0.55 : 0;
  const power = 0.6 + look.power * 0.75;
  const pull = (AIR ? 0.45 : 1.15) * 0.62;
  const time = 1.85 * pow(t, 0.95 - look.snap * 0.4);
  const size = grainOf(look.grain);
  /* 水面的漣漪 */
  const back = scene.ink();
  if (!AIR)
    each(3, (i) => {
      const q = t * 1.25 - i * 0.13;
      if (q <= 0 || q >= 1) return;
      const r = rush(q, 2.6) * (0.95 - i * 0.16) * power + 0.02;
      back.ring(cx, surface, r, r * 0.17, 0.035 * (1 - q) + 0.004, i ? LIGHT : CORE, {
        cut: ramp(0.35, 1, q) * 0.95,
        seed: i,
      });
    });
  const drop = scene.liquid('water', {
    breakup: ramp(0.45 - look.breakup * 0.2, 1, t) * (0.35 + look.breakup * 0.7),
  });
  /* 沿著飛的方向拉長 */
  const put = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    r: number,
    weight: number,
    life: number,
  ) => {
    if (!AIR && y < surface - 0.04) return;
    const long = 1 + hypot(vx, vy) * 0.3;
    drop(cx + x, y, r * long, r / sqrt(long), atan2(vy, vx), weight, life);
  };
  const jets = floor(5 + look.density * 9);
  each(jets, (j) => {
    const u = (j + 0.5) / jets;
    /* 離正上方幾度 */
    const lean = AIR
      ? ((j + rand(j, 1) * 0.6) / jets) * TAU
      : COLUMN
        ? (u - 0.5) * 0.34
        : WAVE
          ? 0.25 + u * 0.95
          : (u - 0.5) * 1.55 + (rand(j, 1) - 0.5) * 0.22;
    const speed =
      (1.15 + 0.95 * rand(j, 2)) *
      power *
      (AIR ? 0.62 : COLUMN ? 1.4 : WAVE ? 1.25 : 1.12 - 0.42 * abs(lean));
    const thick = size * (0.055 + 0.035 * rand(j, 3));
    const sx = sin(lean);
    const sy = cos(lean);
    each(19, (i) => {
      const along = i / 18;
      const go = speed * (0.06 + 0.94 * along) * time;
      const r = thick * (1.25 - 0.72 * along) * (1 - 0.45 * t) + (i === 18 ? thick * 0.42 : 0);
      put(
        sx * 0.1 + sx * go * 0.78,
        surface + sy * go - pull * time * time * (0.35 + 0.65 * along),
        sx * speed * 0.78,
        sy * speed - pull * 1.6 * time,
        r,
        0.78,
        t * 0.65 * along,
      );
    });
  });
  /* 水珠 */
  each(10 + look.density * 34, (i) => {
    const q = time - 0.05 - 0.1 * rand(i, 25);
    if (q < 0) return;
    const lean = AIR
      ? rand(i, 20) * TAU
      : COLUMN
        ? (rand(i, 20) - 0.5) * 0.8
        : WAVE
          ? 0.1 + rand(i, 20) * 1.25
          : (rand(i, 20) - 0.5) * 2;
    const speed = (AIR ? 0.6 : 1) * (1.2 + 1.35 * rand(i, 21)) * power;
    put(
      sin(lean) * speed * q * 0.85,
      surface + cos(lean) * speed * q - pull * q * q,
      sin(lean) * speed * 0.85,
      cos(lean) * speed - 1.3 * q,
      size * (0.014 + 0.03 * rand(i, 22) ** 2) * (1 - 0.5 * t) * 1.5,
      1.1,
      0,
    );
  });
  if (AIR) {
    const r = 0.3 * power * (1 - ramp(0.1, 0.6, t));
    drop(0, 0, r, r, 0, 1.2, t);
  } else {
    /* 隆起來的水面 */
    const wide = (0.2 + 0.5 * rush(t, 3)) * power;
    const thick = 0.05 * (1 - ramp(0.55, 1, t));
    each(15, (i) => {
      const u = (i / 14) * 2 - 1;
      drop(
        cx + u * wide,
        surface - 0.015 + 0.035 * (1 - u * u) * swell(t * 1.6),
        0.12,
        thick * (1.3 - abs(u) * 0.6),
        0,
        0.75,
        t * 0.4,
      );
    });
  }
  if (t < 0.1) scene.ink().burst(rand, cx, surface, 0.32 * power, 9, 40, CORE, 0.5);
};

/** 0 往一個方向、1 啪地黏上去再流下來、2 畫弧線、3 往上噴 */
export const splash: Act = ({ t, look, rand, scene }, v) => {
  const [STICK, ARC, SPURT] = [v === 1, v === 2, v === 3];
  const power = 0.55 + look.power * 0.65;
  const size = grainOf(look.grain);
  const e = rush(t, 2.5 + look.snap * 6);
  const late = ramp(0.4, 1, t);
  const drop = scene.liquid('water', { breakup: STICK ? 0 : late * (0.4 + look.breakup * 0.6) });
  const put = (p: Point, r: number, rot: number, long: number, weight: number, life = 0) =>
    drop(p[0], p[1], r * long, r / sqrt(long), rot, weight, life);
  const n = floor(7 + look.density * 9);
  if (STICK) {
    put([0, 0], 0.3 * size * e, 0, 1, 1.5);
    each(n * 2, (i) => {
      const a = (i / n / 2) * TAU + rand(i, 1) * 0.3;
      const len = (0.3 + 0.6 * rand(i, 2) ** 1.6) * power * e;
      const w = 0.06 * size;
      each(10, (j) => {
        const u = j / 9;
        put(polar(a, len * u), w * (1.2 - u * 0.85) + (j === 9 ? w * 0.5 : 0), a, 1.5, 0.8);
      });
      if (rand(i, 3) > 0.35)
        put(
          polar(a, len * (1.15 + 0.35 * rand(i, 4))),
          0.035 * size * rand(i, 5) + 0.012,
          a,
          1.6,
          1.4,
        );
    });
    /* 往下流 */
    each(5, (i) => {
      const x = (rand(i, 40) - 0.5) * 0.5 * power;
      const len = (0.25 + 0.5 * rand(i, 41)) * ramp(0.2, 1, t) * power;
      each(13, (j) =>
        put([x, -0.1 - (len * j) / 12], 0.032 * size * (j === 12 ? 1.5 : 1), PI / 2, 1.3, 0.8),
      );
    });
    return;
  }
  const from: Point = SPURT ? [0, -0.6] : [-0.75, -0.1];
  const aim = SPURT ? PI / 2 : ARC ? 0.95 : 0.12;
  const spread = SPURT ? 0.55 : ARC ? 0.3 : 0.75;
  const pull = ARC || SPURT ? 0.95 : 0.3;
  each(n, (i) => {
    const a = aim + ((i + 0.5) / n - 0.5) * spread + (rand(i, 1) - 0.5) * 0.12;
    const speed = (0.9 + 0.9 * rand(i, 2)) * power * (v ? 1.05 : 1.15);
    const w = size * (0.05 + 0.04 * rand(i, 3));
    /* 尾巴離開出發點，整條飛走 */
    const tail = SPURT ? 0 : ramp(0.15, 0.9, t) * 0.6;
    each(17, (j) => {
      const u = j / 16;
      const q = t * (0.4 + 0.6 * u);
      const [x, y] = polar(a, speed * lerp(tail, 1, u) * e, ...from);
      put(
        [x, y - pull * q * q * (v ? 1.2 : 1)],
        w * (0.45 + 0.85 * u ** 1.5) * (1 - late * 0.55),
        a - q * 0.6 * pull,
        1.5,
        0.8,
        t * 0.6,
      );
    });
  });
  each(16 + look.density * 40, (i) => {
    const a = aim + (rand(i, 20) - 0.5) * spread * 1.7;
    const [x, y] = polar(a, (0.6 + 1.5 * rand(i, 21)) * power * e, ...from);
    put(
      [x, y - pull * t * t * 1.2],
      size * (0.012 + 0.034 * rand(i, 22) ** 2) * (1 - late * 0.5) * 1.4,
      a - t * 0.5,
      1 + 1.6 * (1 - t),
      1.4,
    );
  });
};

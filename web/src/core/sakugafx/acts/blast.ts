/** 有體積的：爆炸、煙、奔跑的煙塵、地裂。動作的安排參考 koukaniFX（852wa，Apache-2.0） */
import {
  abs,
  cos,
  each,
  floor,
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
  TAU,
  taper,
} from '../math';
import { along, side } from '../scene';
import { type Act, CORE, DARK, LIGHT, LINE, MID } from '../types';

const grainOf = (g: number) => 0.6 + g * 0.8;

/** 0 半球、1 蕈狀雲、2 空中往四面八方、3 往一個方向噴、4 一路炸過去 */
export const boom: Act = ({ t, frame, look, rand, scene }, v) => {
  const [MUSHROOM, AIR, JET, RUN] = [v === 1, v === 2, v === 3, v === 4];
  const speed = 2 + look.snap * 7;
  const power = 0.45 + look.power * 0.75;
  const size = grainOf(look.grain);
  const linger = (0.5 - look.breakup) * 0.34;
  const cx = JET ? -0.55 : 0;
  const cy = AIR ? 0 : -0.36;
  const grounded = !AIR && !JET;
  const aim = (u: number) => (AIR ? u * TAU : JET ? (u - 0.5) * 0.75 : PI * (u * 1.12 - 0.06));
  const back = scene.ink();
  const smoke = scene.lumps({ burning: true, light: [cx, cy] });
  const front = scene.ink();

  /* 衝擊波 */
  if (t > 0.02 && t < 0.5) {
    const r = rush(t * 1.6, 4) * 1.25 * power + 0.1;
    const fade = ramp(0, 0.45, t);
    const x = JET ? cx + r * 0.5 : cx;
    const y = grounded ? cy - 0.12 : cy;
    const rx = JET ? r * 0.3 : r;
    const ry = AIR || JET ? r : r * 0.24;
    back.ring(x, y, rx, ry, 0.11 * (1 - fade) * rx, LIGHT, { cut: fade * 0.9, seed: 1 });
    back.ring(x, y, rx * 0.8, ry * 0.8, 0.04 * (1 - fade), MID, { cut: fade, seed: 2 });
  }
  /* 一開始射出去的光芒 */
  if (t < 0.3)
    each(10 + look.density * 12, (i) =>
      back.needle(
        cx,
        cy,
        aim(rand(i, 60)),
        ramp(0.03, 0.3, t) * 1.1 * power,
        (0.5 + rand(i, 61) * 0.9) * power * rush(t * 4, 3),
        0.025 + 0.03 * rand(i, 62),
        i % 3 ? LIGHT : CORE,
        0.5,
      ),
    );
  /* 拖著煙飛出去的碎片 */
  const jets = floor(MUSHROOM ? 2 : 3 + look.power * 5);
  each(jets, (j) => {
    const delay = RUN ? (j / jets) * 0.4 : 0;
    if (t < delay) return;
    const q = (t - delay) / (1 - delay);
    const spread = (j + 0.5) / jets - 0.5;
    const a = AIR
      ? ((j + rand(j, 50)) / jets) * TAU
      : JET
        ? spread * 1.05
        : PI * (0.5 + spread * 0.98 + (rand(j, 50) - 0.5) * 0.16);
    const reach = (0.95 + 0.6 * rand(j, 51)) * power * (JET ? 1.35 : 1);
    const x0 = RUN ? (j / Math.max(1, jets - 1) - 0.5) * 1.5 : cx;
    each(14, (i) => {
      const u = i / 13;
      const gone = ramp(0.16 + 0.34 * u + linger, 0.5 + 0.36 * u + linger, q);
      const r = size * (0.035 + 0.07 * u) * rush(q * 5, 2) * (1 + q * 0.7);
      const [x, y] = polar(a, reach * u * rush(q, speed), x0, cy);
      smoke.ball(x, y - 0.34 * (u * q) ** 2 * (1 + rand(j, 52)), r, r, {
        depth: -0.1 + u * 0.05,
        heat: 1.15 - q * 3.6 + u * 0.4,
        gone,
        seed: rand(j * 40 + i, 54),
      });
    });
  });
  /* 火球，冷了變成煙 */
  const balls = floor((MUSHROOM ? 14 : RUN ? 16 : 7) + look.density * 13);
  each(balls, (i) => {
    const out = sqrt((i + 0.5) / balls);
    const a = aim(rand(i, 1));
    const e = rush(t, speed);
    let q = t;
    let bulk = 1;
    let [x, y] = polar(a, out * 0.56 * power * e, cx, cy);
    y += (0.1 + 0.3 * rand(i, 7)) * t * power * 0.8;
    if (MUSHROOM) {
      const top = cy + 0.95 * power * rush(t * 0.85, speed * 0.55);
      if (i % 3 === 0) {
        x = (rand(i, 8) - 0.5) * 0.13;
        y = lerp(cy, top - 0.1, rand(i, 9));
        bulk = 0.62;
      } else {
        const b = rand(i, 1) * TAU + t * 2;
        x = cos(b) * (0.16 + 0.3 * rush(t, 2.5)) * power * 1.15;
        y = top + sin(b) * 0.15 * power;
      }
    } else if (JET) {
      const far = (i + 0.5) / balls;
      [x, y] = polar((rand(i, 8) - 0.5) * 0.62, far * 1.75 * power * e, cx, cy + t * t * 0.12);
      bulk = 0.45 + far * 0.75;
    } else if (RUN) {
      const u = i / (balls - 1);
      if (t < u * 0.42) return;
      q = (t - u * 0.42) / (1 - u * 0.42);
      x = (u - 0.5) * 1.75;
      y = cy + (rand(i, 8) - 0.2) * 0.34 * power * rush(q, speed) + q * 0.1;
      bulk = 0.8;
    }
    const start = 0.44 + 0.3 * rand(i, 4) + linger;
    smoke.puff(
      rand,
      i,
      x,
      y,
      bulk *
        size *
        (0.13 + 0.11 * rand(i, 3)) *
        rush(q * 5 + 0.12, 3) *
        (1 + 0.4 * q) *
        (0.8 + power * 0.35),
      {
        depth: (1 - out) * 0.25 + (rand(i, 5) - 0.5) * 0.16,
        heat: 1.38 - q * (1.7 + 1.5 * rand(i, 6)) + (1 - out) * 0.22,
        gone: ramp(start, start + 0.34, q),
        roll: q * 1.6 * (cos(a) > 0 ? -1 : 1),
      },
    );
  });
  /* 貼著地面滾開的煙 */
  if (grounded)
    each(8 + look.density * 12, (i) => {
      const s = side(i);
      const start = 0.36 + 0.35 * rand(i, 23) + linger;
      smoke.puff(
        rand,
        i + 200,
        s * (0.18 + 0.95 * rand(i, 20)) * power * rush(t * 1.1, speed),
        cy - 0.13 + 0.05 * rand(i, 21) + t * 0.05,
        size * (0.05 + 0.05 * rand(i, 22)) * rush(t * 4, 2) * (1 + t),
        {
          depth: 0.12,
          heat: 1.02 - t * 3.3,
          gone: ramp(start, start + 0.3, t),
          roll: -s * t * 2.5,
          bumps: 4,
        },
      );
    });
  /* 火星 */
  if (t > 0.04 && t < 0.7)
    each(6 + look.density * 16, (i) => {
      const a = aim(rand(i, 30));
      const far = (0.7 + 0.8 * rand(i, 31)) * power;
      const fade = 1 - ramp(0.25, 0.7, t);
      front.stroke(
        line(4, (u) => {
          const q = t - 0.055 * (1 - u);
          const [x, y] = polar(a, far * rush(q, 2.6), cx, cy);
          return [x, y - q * q * 0.7];
        }),
        (u) => 0.011 * fade * taper(u),
        rand(i, 32) > 0.5 ? LIGHT : CORE,
      );
    });
  /* 第一瞬間的白光 */
  if (t < 0.13) {
    const r = power * rush(t / 0.1 + 0.25, 3) * (1 - ramp(0.075, 0.13, t));
    const x = RUN ? -0.8 : cx;
    front.burst(rand, x, cy + 0.05, 0.95 * r, 11, 70 + frame, LIGHT, 0.5);
    front.burst(rand, x, cy + 0.05, 0.68 * r, 11, 74 + frame, CORE, 0.62);
  }
};

/** 0 往兩邊、1 往上升、2 啪地散開、3 煙圈 */
export const smoke: Act = ({ t, look, rand, scene }, v) => {
  const cloud = scene.lumps();
  const speed = 2 + look.snap * 6;
  const power = 0.5 + look.power * 0.8;
  const size = grainOf(look.grain);
  const linger = (0.5 - look.breakup) * 0.4;
  const floorY = -0.55;
  const n = floor(12 + look.density * 20);
  each(n, (i) => {
    const s = side(i);
    const far = pow(rand(i, 1), 0.8);
    const start = 0.3 + 0.32 * rand(i, 4) + 0.14 * (1 - far) + linger;
    const r =
      size *
      (0.1 + 0.12 * rand(i, 2)) *
      (1.25 - far * 0.55) *
      rush(t * 4 + 0.05, 2.5) *
      (1 + t * 0.55);
    let at: Point = [
      s * far * power * rush(t, speed),
      floorY + r * 0.55 + (1 - far) * 0.42 * rand(i, 5) * power * rush(t * 0.9, 2.2) + t * 0.1,
    ];
    if (v === 1) {
      const u = (i + rand(i, 7)) / n;
      at = [
        sin(u * 5 + t * 3) * 0.1 * u + (rand(i, 1) - 0.5) * (0.12 + 0.5 * u * t),
        -0.75 + u * 1.5 * power * rush(t * 1.1, 1.8),
      ];
    } else if (v === 2)
      at = polar(i * 2.4 + rand(i, 7) * 0.5, sqrt((i + 0.5) / n) * 0.8 * power * rush(t, speed));
    else if (v === 3) at = polar((i / n) * TAU + t * 0.4, (0.22 + 0.62 * rush(t, speed)) * power);
    cloud.puff(rand, i, at[0], at[1], r * (v ? 0.85 : 1), {
      depth: rand(i, 6) * 0.3 - (1 - far) * 0.1,
      gone: ramp(start, start + 0.38, t),
      roll: -s * t * 2.4,
    });
  });
  /* 飛散的小顆粒 */
  const allRound = v > 1;
  each(6 + look.density * 12, (i) => {
    const [x, y] = polar(
      (allRound ? TAU : PI) * rand(i, 30),
      (0.5 + 0.75 * rand(i, 31)) * power * rush(t, 2.6),
    );
    const r = 0.028 * size * (0.5 + rand(i, 32)) * (1 - ramp(0.3, 0.8, t));
    cloud.ball(x * 1.15, (allRound ? 0 : floorY) + y * 0.7 - t * t * 0.35, r, r, {
      depth: 0.4,
      seed: rand(i, 33),
    });
  });
  /* 往兩邊衝的風 */
  if (v === 0 && t < 0.4) {
    const wind = scene.ink();
    each(10, (i) => {
      const lean = 0.1 * rand(i, 42);
      const tip = rush(t * 2, 3) * (0.75 + 0.5 * rand(i, 41)) * power;
      wind.needle(
        0,
        floorY - 0.02 + rand(i, 40) * 0.3,
        i % 2 ? lean : PI - lean,
        tip * 0.55 + t * 0.5,
        tip + 0.1,
        0.008 * (1 - t / 0.4),
        CORE,
        0.6,
      );
    });
  }
};

/** 0 跑過去、1 往上跳、2 緊急煞車、3 繞一圈 */
export const dash: Act = ({ t, look, rand, scene }, v) => {
  const [JUMP, BRAKE, LAP] = [v === 1, v === 2, v === 3];
  const dust = scene.lumps();
  const wind = scene.ink();
  const size = grainOf(look.grain);
  const power = 0.6 + look.power * 0.55;
  const linger = (0.5 - look.breakup) * 0.3;
  const track = (u: number): Point =>
    JUMP
      ? [0, -0.75 + u * 1.5 * power]
      : BRAKE
        ? [-1.05 + 1.35 * rush(u, 2.4), -0.5]
        : LAP
          ? [
              cos(u * TAU * 0.95 - 2.4) * 0.72 * power,
              sin(u * TAU * 0.95 - 2.4) * 0.3 * power - 0.15,
            ]
          : [-1.05 + 2.1 * u, -0.5];
  /* 跑過的地方依序冒出煙 */
  const n = floor(14 + look.density * 20);
  each(n, (i) => {
    const u = i / (n - 1);
    const delay = u * 0.42;
    if (t < delay) return;
    const q = (t - delay) / (1 - delay);
    const [x, y] = track(u);
    const s = rand(i, 1) - 0.5;
    const bulk = BRAKE ? 0.7 + u * 0.8 : JUMP ? 1.25 - u * 0.75 : 0.75 + 0.5 * rand(i, 6);
    const start = 0.32 + 0.3 * rand(i, 3) + linger;
    const slide = JUMP
      ? s * 0.5 * rush(q, 3) * (1.3 - u)
      : BRAKE
        ? 0.35 * u * rush(q, 3) * power
        : -0.1 * rush(q, 2);
    dust.puff(
      rand,
      i,
      x + slide,
      y + (JUMP ? 0 : (0.05 + 0.32 * rand(i, 4) * bulk) * rush(q, 2.2)),
      size * (0.075 + 0.06 * rand(i, 5)) * bulk * rush(q * 5, 2.4) * (1 + q * 0.5),
      {
        depth: rand(i, 7) * 0.3,
        gone: ramp(start, start + 0.4, q),
        roll: (JUMP ? s : 1) * q * 2.5,
        bumps: 5,
      },
    );
  });
  /* 看不見的人留下的速度線 */
  const head = t / 0.42;
  if (head < 1) {
    const [x, y] = track(head);
    const [px, py] = track(Math.max(0, head - 0.12));
    const a = Math.atan2(py - y, px - x);
    each(8, (i) => {
      const off = (rand(i, 20) - 0.5) * 0.4;
      wind.needle(
        x - sin(a) * off,
        y + (JUMP ? 0 : 0.16) + cos(a) * off,
        a,
        0.04,
        0.3 + 0.5 * rand(i, 21),
        0.012,
        CORE,
        0.2,
      );
    });
  }
  each(10 + look.density * 12, (i) => {
    const u = rand(i, 30);
    const q = (t - u * 0.42) / 0.5;
    if (q < 0 || q >= 1) return;
    const [x, y] = polar(
      PI * (0.25 + 0.6 * rand(i, 32)),
      (0.25 + 0.5 * rand(i, 31)) * rush(q, 2),
      ...track(u),
    );
    const r = 0.022 * size * (1 - q * 0.6);
    dust.ball(x, y - q * q * 0.5, r, r * 0.8, { rot: i + q * 5, depth: 0.5, seed: rand(i, 33) });
  });
};

/** 0 往外裂開、1 沿著一條線裂過去、2 岩石刺出來、3 半圓的震波 */
export const quake: Act = ({ t, look, rand, scene }, v) => {
  const [ALONG, SPIKES, DOME] = [v === 1, v === 2, v === 3];
  const floorY = -0.5;
  const flat = 0.28;
  const speed = 2.5 + look.snap * 6;
  const power = 0.55 + look.power * 0.7;
  const size = grainOf(look.grain);
  const open = 1 - ramp(0.55, 1, t);
  const ground = scene.ink();
  const rocks = scene.lumps();
  const front = scene.ink();
  /* 裂縫 */
  const cracks = floor(ALONG ? 2 : 6 + look.density * 8);
  each(cracks, (j) => {
    const a = ALONG ? 0 : ((j + rand(j, 1) * 0.7) / cracks) * TAU;
    const len = (ALONG ? 2 : 0.6 + 0.6 * rand(j, 2)) * power * rush(t, speed);
    const pts = line(12, (u, i) => {
      const off = i ? (rand(j * 20 + i, 3) - 0.5) * 0.21 : 0;
      return [
        (ALONG ? -1 : 0) + cos(a) * len * u - sin(a) * off,
        floorY + (sin(a) * len * u + cos(a) * off) * flat,
      ];
    });
    ground.stroke(pts, (u) => 0.03 * (1 - u) * open + 0.004, LINE);
    ground.stroke(pts, (u) => 0.013 * (1 - u) * open, LIGHT);
  });
  /* 震波 */
  if (!ALONG)
    each(3, (i) => {
      const q = t * 1.5 - i * 0.14;
      if (q <= 0 || q >= 1) return;
      const r = rush(q, 3) * (1.3 - i * 0.25) * power;
      const cut = ramp(0.2, 1, q) * 0.95;
      ground.ring(0, floorY, r, r * flat, 0.1 * (1 - q) * r + 0.003, i ? MID : LIGHT, {
        cut,
        seed: i,
      });
      if (!DOME) return;
      const arc = { from: 0, to: PI, cut, seed: i + 5 };
      front.ring(0, floorY, r, r * 0.95, 0.09 * (1 - q) * r, MID, arc);
      front.ring(0, floorY, r, r * 0.95, 0.035 * (1 - q) * r, CORE, arc);
    });
  /* 刺出來的岩石：左亮右暗 */
  if (SPIKES) {
    const n = floor(7 + look.density * 9);
    each(n, (i) => {
      const u = ((i + 0.5) / n) * 2 - 1;
      const q = (t - abs(u) * 0.22) / 0.8;
      const h =
        (0.75 - abs(u) * 0.42) *
        (0.7 + 0.6 * rand(i, 5)) *
        power *
        rush(q * 3, 3) *
        (1 - ramp(0.75, 1, t));
      if (h < 0.02) return;
      const w = (0.07 + 0.07 * rand(i, 6)) * size;
      const x = u * 0.85;
      const tip: Point = [x + u * h * 0.55 + (rand(i, 7) - 0.5) * 0.06, floorY + h];
      const left: Point = [x - w, floorY - 0.02];
      const ridge: Point = [x + w * 0.15, floorY - 0.05];
      const right: Point = [x + w, floorY - 0.01];
      front.stroke([left, tip], 0.012, LINE);
      front.stroke([right, tip], 0.012, LINE);
      front.band([left, tip], [ridge, tip], LIGHT);
      front.band([ridge, tip], [right, tip], DARK);
      front.band([left, tip], [along([left, ridge], 0.35), tip], CORE);
    });
  }
  /* 彈起來的石頭 */
  each(10 + look.density * 18, (i) => {
    const x0 = ALONG ? -1 + rand(i, 10) * 2 * power : 0;
    const delay = ALONG ? (x0 + 1) / 2.6 : 0;
    const q = (t - delay) / (1 - delay);
    if (q < 0 || q >= 1) return;
    const a = PI * (ALONG ? 0.3 + 0.4 * rand(i, 11) : rand(i, 11));
    const go = (0.7 + 0.75 * rand(i, 12)) * power * q * 1.5;
    const y = floorY + sin(a) * go * 1.15 - (q * 1.5) ** 2 * 0.75;
    if (y < floorY - 0.1) return;
    const r = (0.018 + 0.05 * rand(i, 13) ** 2) * (0.6 + look.grain * 0.9);
    rocks.ball(x0 + cos(a) * go * 0.8, y, r * 1.2, r, {
      rot: rand(i, 14) * 6 + q * 7,
      depth: 0.5,
      seed: rand(i, 15),
    });
  });
  const n = floor(12 + look.density * 14);
  each(n, (i) => {
    const u = i / n;
    const delay = ALONG ? u * 0.45 : 0;
    if (t < delay) return;
    const q = (t - delay) / (1 - delay);
    const start = 0.35 + 0.3 * rand(i, 23);
    const s = side(i);
    rocks.puff(
      rand,
      i + 60,
      ALONG ? -1 + u * 2 * power : s * (0.2 + 0.85 * rand(i, 20)) * power * rush(q, speed),
      floorY + 0.03 + q * 0.12 + (ALONG ? rand(i, 21) * 0.2 * rush(q, 3) : 0),
      (0.06 + 0.06 * rand(i, 22)) * rush(q * 4, 2) * (1 + q * 0.8) * size,
      { depth: 0.1, gone: ramp(start, start + 0.35, q), roll: -s * q * 2, bumps: 5 },
    );
  });
};

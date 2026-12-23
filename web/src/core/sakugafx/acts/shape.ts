/** 有形狀的：斬擊、龍捲風、結冰、魔法陣。動作的安排參考 koukaniFX（852wa，Apache-2.0） */
import {
  abs,
  atan2,
  clamp,
  cos,
  each,
  floor,
  lerp,
  line,
  max,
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
} from '../math';
import { GLOWING, type InkBrush, type InkStyle, side } from '../scene';
import { type Act, CORE, DARK, LIGHT, LINE, MID, type Tone } from '../types';

/** 0 交叉、1 平行三連、2 繞一圈、3 突刺、4 亂舞 */
export const slash: Act = ({ t, look, rand, scene }, v) => {
  const speed = 2 + look.snap * 7;
  const L = scene.ink();
  if (v === 3) {
    each(1 + look.density * 4, (j) => {
      const q = (t - j * 0.1) / (1 - j * 0.1);
      if (q < 0) return;
      const y = j ? (rand(j, 1) - 0.5) * 0.8 : 0;
      const tip = -1 + 2.1 * rush(q * 2.2 + 0.1, speed);
      const root = -1 + 2.1 * pow(ramp(0.12, 0.9, q), 1.3);
      const width = (0.07 + look.grain * 0.13) * (j ? 0.6 : 1) * (1 - ramp(0.3, 1, q) * 0.7);
      const cut = ramp(0.25, 0.95, q) * (0.4 + look.breakup * 0.5);
      for (const [m, tone] of GLOWING)
        L.needle(0, y, 0, root, tip, width * m, tone, 0.82, { cut, seed: j });
      /* 穿過去時留下的圈 */
      if (q < 0.5)
        each(3, (i) => {
          const x = tip - 0.22 - i * 0.3;
          const r = (0.1 + i * 0.07) * (1 + q * 1.5) * (0.7 + look.power * 0.6);
          if (x > root) L.ring(x, y, r * 0.3, r, 0.025 * (1 - q * 2), LIGHT, { cut: q, seed: i });
        });
      if (q < 0.3)
        each(9, (i) =>
          L.needle(
            tip,
            y,
            (i / 8 - 0.5) * 2.6,
            0.04,
            (0.15 + 0.3 * rand(i + j * 9, 5)) * (1 - q * 2),
            0.018,
            i % 2 ? LIGHT : CORE,
          ),
        );
    });
    return;
  }
  const [TRIPLE, CIRCLE, WILD] = [v === 1, v === 2, v === 4];
  const sparks = scene.ink();
  const count = floor(
    TRIPLE ? 3 : CIRCLE ? 1 : WILD ? 4 + look.density * 6 : 1 + look.density * 2.99,
  );
  each(count, (j) => {
    const delay = j * (TRIPLE ? 0.07 : WILD ? 0.5 / count : 0.14);
    if (t < delay) return;
    const q = (t - delay) / (1 - delay);
    const flip = TRIPLE || j % 2 === 0 ? 1 : -1;
    const [cx, cy]: Point = WILD
      ? [(rand(j, 6) - 0.5) * 0.7, (rand(j, 7) - 0.5) * 0.6]
      : TRIPLE
        ? [(j - 1) * 0.12, (1 - j) * 0.3]
        : [0, 0];
    const rx =
      (0.78 + 0.24 * rand(j, 1)) * (0.8 + look.power * 0.35) * (WILD ? 0.75 : CIRCLE ? 0.9 : 1);
    const ry = rx * (TRIPLE ? 0.35 : CIRCLE ? 0.82 : 0.3 + 0.45 * rand(j, 2));
    const turn = TRIPLE
      ? 0.35
      : WILD
        ? rand(j, 3) * TAU
        : (rand(j, 3) - 0.5) * 0.9 + [0.2, 1.15, -0.75][j % 3]!;
    const from = PI * (1.12 + 0.1 * rand(j, 4));
    const span = -PI * (CIRCLE ? 2.05 : 1.15 + 0.25 * rand(j, 5));
    const head = rush(q * 2.6 + 0.16, speed);
    const tail = pow(ramp(0.1, 1, q), 1.2) * 0.9;
    const width =
      (0.16 + look.grain * 0.26) * (TRIPLE || WILD ? 0.7 : 1) * (1 - ramp(0.25, 1, q) * 0.72);
    const cut = ramp(0.2, 0.95, q) * (0.4 + look.breakup * 0.6);
    /* 刀光上的一點：u 從尾到頭，inset 往圓心縮多少 */
    const at = (u: number, inset: number): Point => {
      const a = from + span * lerp(tail, head, u);
      const x = cos(a) * rx * (1 - inset);
      const y = (sin(a) * (1 - inset) - (CIRCLE ? 0 : 0.25)) * ry * flip;
      return [cx + x * cos(turn) - y * sin(turn), cy + x * sin(turn) + y * cos(turn)];
    };
    const blade = (u: number) => pow(u, 0.75) * pow(1 - u, 0.32) * 2.2;
    for (const [m, tone, wear] of [
      [1.12, DARK, 1],
      [0.82, MID, 0.9],
      [0.52, LIGHT, 0.75],
      [0.25, CORE, 0.55],
    ] as const)
      L.band(
        line(56, (u) => at(u, -0.012 * m)),
        line(56, (u) => at(u, width * m * blade(u))),
        tone,
        { cut: cut * wear, seed: j * 5 + tone * 0.13 },
      );
    /* 旁邊的細線 */
    if (q < 0.75)
      each(4, (i) => {
        const k = i + j * 9;
        const start = 0.25 * rand(k, 11);
        const inset = (0.1 + 0.55 * rand(k, 10)) * width * 3.4 - 0.12;
        L.stroke(
          line(40, (u) => at(start + (0.1 + 0.9 * u) * (0.72 - start * 0.5), inset)),
          (u) => 0.006 * swell(u) * (1 - q),
          i % 2 ? LIGHT : CORE,
          { cut: q * 0.7, seed: i },
        );
      });
    if (q < 0.85)
      each(5 + look.power * 12, (i) => {
        const k = i + j * 60;
        const [x, y] = at(0.35 + 0.65 * rand(k, 20), 0);
        const d = rush(q, 3) * (0.12 + 0.45 * rand(k, 22));
        sparks.needle(
          x,
          y,
          atan2(y, x) + (rand(k, 21) - 0.5) * 1.1,
          d - 0.09 * (1 - q),
          d,
          0.012 * (1 - q),
          i % 3 ? LIGHT : CORE,
          0.7,
        );
      });
    /* 刀尖一閃 */
    if (q < 0.22) {
      const z = 1 - q / 0.22;
      const [x, y] = at(0.97, 0.02);
      sparks.glint(x, y, 0.42 * z, MID, 0.52, 0.106, 0.3);
      sparks.glint(x, y, 0.42 * z, CORE, 0.52, 0.053, 0.3);
    }
  });
};

/** 0 龍捲風、1 平的漩渦、2 兩道、3 球。循環 */
export const tornado: Act = ({ t, look, rand, scene }, v) => {
  const [FLAT, TWIN, BALL] = [v === 1, v === 2, v === 3];
  const behind = scene.ink();
  const dust = scene.lumps();
  const front = scene.ink();
  const power = 0.5 + look.power * 0.7;
  const columns = TWIN ? 2 : 1;
  if (FLAT) {
    const arms = floor(3 + look.density * 5) * 2;
    for (const [m, tone] of [
      [1.35, DARK],
      [1, MID],
      [0.6, LIGHT],
      [0.22, CORE],
    ] as const)
      each(arms, (j) => {
        const long = j % 2 ? 0.62 : 1;
        const half = (u: number) =>
          (0.055 + 0.13 * look.grain) * pow(u, 1.1) * pow(1 - u, 0.45) * 1.9 * m * long;
        const at = (u: number, s: number): Point => {
          const r = 0.05 + u * power * long + s * half(u);
          const a = (j / arms) * TAU - TAU * t + Math.log(0.12 + u) * 2.6;
          return [cos(a) * r, sin(a) * r * 0.5 - 0.05];
        };
        front.band(
          line(44, (u) => at(u, 1)),
          line(44, (u) => at(u, -1)),
          tone,
          { cut: tone < DARK ? look.breakup * 0.3 : 0, seed: j },
        );
      });
  } else {
    const rows = floor(7 + look.density * 8);
    each(columns, (c) => {
      const ox = TWIN ? (c - 0.5) * 0.95 : 0;
      each(rows, (i) => {
        const u = i / (rows - 1);
        const sway = sin(TAU * t + u * 3.2 + c) * 0.07 * (1 - u * 0.4);
        const r = BALL
          ? max(0.08, 0.62 * power * sqrt(1 - (u * 2 - 1) ** 2 * 0.96))
          : (0.07 + 0.6 * pow(u, 1.35) * power) / (TWIN ? 1.7 : 1);
        const y = BALL ? (u - 0.5) * 1.2 * power : -0.78 + u * 1.45;
        const ry = r * 0.24;
        /* 每圈轉的次數是整數，才接得起來 */
        const laps = (i * 7) % 3 === 0 ? 2 : 1;
        const start = -TAU * (t * laps + rand(i + c * 40, 1));
        const span = PI * (0.75 + 0.75 * rand(i, 2));
        const thick = 0.085 * (0.55 + 0.8 * look.grain) * (0.55 + u * 0.7);
        const at = (a: number, d: number, w: number): Point => [
          ox + sway + cos(a) * (r * (1 + 0.1 * w) + d * 0.7),
          y + (w - 0.6) * 0.13 * (0.5 + u) + sin(a) * ry * (1 + d / r) + d * 0.8,
        ];
        const belly = (w: number) => pow(swell(pow(w, 0.7)), 0.8);
        /* 一段弧分成繞到後面的和在前面的 */
        const arc = (brush: InkBrush, off: number, m: number, tone: Tone, style: InkStyle) => {
          let run: number[] = [];
          const flush = () => {
            if (run.length > 1) {
              const edge = (s: number) =>
                run.map((w) => at(start + off + span * w, s * thick * m * belly(w), w * 1.3));
              brush.band(edge(1), edge(-1), tone, style);
            }
            run = [];
          };
          for (let k = 0; k <= 30; k++) {
            const near = sin(start + off + (span * k) / 30) < 0.04;
            if (near === (brush === front)) run.push(k / 30);
            else flush();
          }
          flush();
        };
        for (const off of [0, PI * 1.05]) {
          arc(behind, off, 0.8, DARK, { cut: 0.3 + look.breakup * 0.25, seed: i });
          arc(front, off, 1.25, DARK, { seed: i });
          arc(front, off, 1, MID, { cut: look.breakup * 0.3, seed: i });
          arc(front, off, 0.62, LIGHT, { cut: 0.12 + look.breakup * 0.3, seed: i });
          if (i % 2) arc(front, off, 0.24, CORE, { cut: 0.2, seed: i });
        }
      });
      /* 腳下捲起來的塵土 */
      if (!BALL)
        each(12, (i) => {
          const a = (i / 12) * TAU - TAU * t;
          const r = (0.24 + 0.12 * rand(i, 8)) * (1.2 + power * 0.4);
          dust.puff(
            rand,
            i + c * 30,
            ox + cos(a) * r,
            -0.8 + sin(a) * 0.06,
            0.075 + 0.06 * rand(i, 9),
            { depth: -sin(a) * 0.2, roll: -TAU * t, bumps: 4 },
          );
        });
    });
  }
  each(6 + look.density * 18, (i) => {
    const u = (rand(i, 20) + t) % 1;
    const a = -TAU * (t * 2 + rand(i, 21));
    const r = (0.25 + 0.6 * u) * power * 1.15;
    const y = FLAT
      ? sin(a) * r * 0.42
      : (BALL ? (u - 0.5) * 1.3 : -0.7 + u * 1.4) + sin(a) * r * 0.24;
    front.needle(
      cos(a) * r,
      y,
      cos(a) > 0 ? -0.3 : 0.3,
      0,
      0.05 + 0.06 * rand(i, 22),
      0.013 * swell(u),
      i % 2 ? LIGHT : CORE,
      0.4,
    );
  });
};

/** 一根結晶：外框、暗面、亮面、反光 */
export function crystal(
  L: InkBrush,
  x: number,
  y: number,
  angle: number,
  height: number,
  width: number,
  notch = false,
  root = 0.55,
): void {
  const at = (u: number, w: number): Point => [
    x + cos(angle) * height * u - sin(angle) * width * w,
    y + sin(angle) * height * u + cos(angle) * width * w,
  ];
  const left = [at(0, -root), at(0.68, -1), at(1, 0)];
  const ridge = [at(0, -0.1), at(0.6, -0.12), at(1, 0)];
  const right = [at(0, root), at(0.68, 1), at(1, 0)];
  const rim = 0.006 + L.lineWidth * 0.02;
  L.stroke(left, rim, LINE);
  L.stroke(right, rim, LINE);
  const facing = sin(angle) + cos(angle) * 0.3 > 0;
  L.band(left, ridge, facing ? DARK : LIGHT);
  L.band(ridge, right, facing ? LIGHT : MID);
  L.band([at(0.1, 0.12), at(0.6, 0.2)], [at(0.1, 0.3), at(0.56, 0.42)], CORE);
  if (notch) L.band([at(0.35, -0.5), at(0.7, -0.7)], [at(0.35, -0.62), at(0.7, -0.82)], LIGHT);
}

/** 0 從地面長出來、1 放射、2 一排跑過去、3 開成一朵花 */
export const ice: Act = ({ t, frame, look, rand, scene }, v) => {
  const [RADIAL, ROW, FLOWER] = [v === 1, v === 2, v === 3];
  const center = RADIAL || FLOWER;
  const L = scene.ink();
  const power = 0.55 + look.power * 0.6;
  const floorY = center ? 0 : -0.6;
  const SHATTER = 0.68;
  const n = floor(8 + look.density * 12);
  if (!center) {
    const r = rush(t * 2, 3) * power * 1.05;
    L.ring(0, floorY, r, r * 0.2, r * (0.9 - 0.9 * ramp(0.1, 0.5, t)) + 0.012, LIGHT, {
      cut: ramp(0.3, 0.9, t),
      seed: 1,
    });
  }
  /* 外側的先畫，中間的在最前面 */
  const order = Array.from({ length: n }, (_, i) => i);
  if (!center) order.sort((a, b) => abs(b - (n - 1) / 2) - abs(a - (n - 1) / 2));
  for (const i of order) {
    const u = (i / (n - 1)) * 2 - 1;
    const delay = (ROW ? (u + 1) * 0.17 : center ? 0 : abs(u) * 0.1) + rand(i, 1) * 0.05;
    if (t < delay || t > SHATTER + 0.06 * rand(i, 9)) continue;
    const q = (t - delay) / 0.22;
    const pop = rush(q, 2.5 + look.snap * 5) * (1 + 0.12 * swell(q * 1.4)) * power;
    const w = (0.05 + 0.05 * rand(i, 4)) * (0.6 + look.grain * 0.9);
    const notch = i % 3 === 0;
    if (RADIAL)
      crystal(
        L,
        0,
        0,
        ((i + rand(i, 2) * 0.6) / n) * TAU,
        (0.5 + 0.5 * rand(i, 3)) * pop,
        w,
        notch,
      );
    else if (FLOWER)
      crystal(L, 0, 0, (i / n) * TAU + (i % 2) * 0.1, (i % 2 ? 0.55 : 0.9) * pop, w * 1.5, notch);
    else {
      const lean = ROW ? 0.25 : u * 0.75;
      const tall = ROW
        ? 0.35 + 0.35 * rand(i, 3)
        : (0.95 - abs(u) * 0.5) * (0.75 + 0.4 * rand(i, 3));
      crystal(
        L,
        u * (ROW ? 0.95 : 0.5),
        floorY,
        PI / 2 - lean + (rand(i, 2) - 0.5) * 0.3,
        tall * pop,
        w,
        notch,
      );
    }
  }
  if (t > SHATTER) {
    const q = (t - SHATTER) / (1 - SHATTER);
    each(18 + look.density * 30, (i) => {
      const from: Point = [
        (rand(i, 21) - 0.5) * (center ? 0.5 : 1.1),
        center ? (rand(i, 22) - 0.5) * 0.5 : floorY + rand(i, 22) * 0.6,
      ];
      const [x, y] = polar(rand(i, 20) * TAU, (0.2 + 0.55 * rand(i, 23)) * rush(q, 2.5), ...from);
      const r = (0.025 + 0.05 * rand(i, 24)) * (1 - q);
      const a = rand(i, 25) * 6 + q * 5;
      const drop = y - q * q * 0.5;
      const tip = polar(a + 2, r, x, drop);
      L.band([polar(a, r, x, drop), tip], [polar(a + 3.4, r * 0.8, x, drop), tip], i % 4);
    });
    if (q < 0.25)
      L.burst(
        rand,
        0,
        center ? 0 : floorY + 0.3,
        0.6 * power * (1 - q * 4),
        12,
        90 + frame,
        CORE,
        0.35,
      );
  } else if (t > 0.25)
    each(7, (i) => {
      const g = (frame * 0.13 + rand(i, 30)) % 1;
      if (g < 0.4)
        L.glint(
          (rand(i, 31) - 0.5) * 1.1,
          floorY + (rand(i, 32) - (center ? 0.5 : 0)) * 0.8,
          0.11 * swell(g / 0.4),
          CORE,
          0.62,
          0.1,
        );
    });
};

/** 0 正面、1 出現在腳下、2 疊三層、3 立體轉動 */
export const magic: Act = ({ t, frame, look, rand, scene }, v) => {
  const [GROUND, STACK, SOLID] = [v === 1, v === 2, v === 3];
  const L = scene.ink();
  const power = 0.55 + look.power * 0.4;
  const width = 0.008 + look.grain * 0.012;
  const leaving = ramp(0.72, 1, t);
  const disk = (
    cx: number,
    cy: number,
    radius: number,
    flat: number,
    dir: number,
    delay: number,
    layer: number,
  ) => {
    const q = clamp((t - delay) / 0.38);
    if (q <= 0) return;
    /* 一筆一筆畫出來 */
    const drawn = rush(q, 2 + look.snap * 3);
    const r = radius * (1 + leaving * 0.5);
    const turn = dir * rush(t, 1.6) * 3;
    const at = (a: number, k: number): Point => [cx + cos(a) * r * k, cy + sin(a) * r * k * flat];
    const pen = (pts: Point[], m: number, bright: boolean) => {
      const style = { cut: leaving * 0.95, seed: m };
      L.stroke(pts, width * m * 1.9, bright ? MID : DARK, style);
      L.stroke(pts, width * m, bright ? CORE : LIGHT, style);
    };
    const circle = (k: number, m: number, bright: boolean, way: number) =>
      pen(
        line(70, (u) => at(turn * way + u * TAU * drawn, k)),
        m,
        bright,
      );
    circle(1, 1.7, true, 1);
    circle(0.92, 0.8, false, -1);
    circle(0.62, 1.1, false, 1);
    if (look.density > 0.3) circle(0.3, 1, true, -1);
    /* 中間的星形 */
    const points = [3, 4, 5, 6, 8][(layer + floor(rand(layer, 1) * 5)) % 5]!;
    const corner = (i: number) => at(-turn + (i / points) * TAU + PI / 2, 0.92);
    const skip = points > 4 ? 2 : 1;
    const paired = points === 6 || points === 8;
    each(paired ? 2 : 1, (s) => {
      const edges = paired ? points / 2 : points;
      pen(
        line(points * 8, (u) => {
          const x = Math.min(u * drawn * edges, edges - 1e-6);
          const i = floor(x);
          const a = corner(i * skip + s);
          const b = corner((i + 1) * skip + s);
          return [lerp(a[0], b[0], x - i), lerp(a[1], b[1], x - i)];
        }),
        1,
        s === 0,
      );
    });
    /* 圈裡像文字的記號 */
    const marks = floor(12 + look.density * 20);
    each(marks, (i) => {
      if (i / marks > (q - 0.3) / 0.7) return;
      const a = turn + (i / marks) * TAU;
      const e = 1.56 / marks;
      const kind = floor(rand(i, 5) * 3);
      pen([at(a - e, 0.7), at(a, 0.85), at(a + e, kind ? 0.7 : 0.8)], 0.8, false);
      if (kind === 1) pen([at(a - e, 0.78), at(a + e, 0.78)], 0.7, false);
      if (kind === 2) pen([at(a, 0.7), at(a, 0.85)], 0.7, false);
    });
    each(points, (i) => {
      const [x, y] = corner(i);
      const s = 0.055 * r * rush(q * 2 - 1, 3) * (1 - leaving);
      L.dot(x, y, s * 1.3, MID);
      L.dot(x, y, s * 0.8, CORE);
    });
  };
  if (GROUND) disk(0, -0.5, power, 0.28, 1, 0, 0);
  else if (STACK)
    each(3, (i) =>
      disk(0, -0.55 + i * 0.5, (0.85 - i * 0.2) * power, 0.26, side(i + 1), i * 0.13, i),
    );
  else if (SOLID)
    each(2, (i) =>
      disk(
        0,
        0,
        (0.95 - i * 0.3) * power,
        i ? 0.9 : max(0.12, abs(cos(t * 5))),
        side(i + 1),
        i * 0.12,
        i,
      ),
    );
  else disk(0, 0, 0.95 * power, 1, 1, 0, 0);
  /* 從地上升起來的光 */
  if (GROUND || STACK) {
    const on = ramp(0.25, 0.5, t) * (1 - leaving);
    each(12 + look.density * 26, (i) => {
      const u = (rand(i, 40) + t * 1.8) % 1;
      const [x, y] = polar(rand(i, 41) * TAU, (0.3 + 0.65 * rand(i, 42)) * power);
      L.needle(
        x,
        -0.52 + y * 0.27 + u * 0.9,
        PI / 2,
        0,
        0.22 * (1 - u),
        0.011 * on * swell(u),
        i % 3 ? LIGHT : CORE,
        0.3,
      );
    });
  }
  /* 發動 */
  if (t > 0.7) {
    const q = (t - 0.7) / 0.3;
    const cy = GROUND ? -0.5 : 0;
    if (q < 0.5)
      for (const [m, tone] of GLOWING)
        L.burst(
          rand,
          0,
          cy,
          0.7 * power * m * (1 - q * 2) * rush(q * 8 + 0.3, 2),
          14,
          80 + frame,
          tone,
          0.35,
        );
    each(24, (i) => {
      const r = (0.5 + 0.7 * rand(i, 60)) * power * rush(q, 3);
      L.needle(0, cy, (i / 24) * TAU, r * 0.75, r, 0.02 * (1 - q), i % 2 ? LIGHT : CORE, 0.6);
    });
  }
};

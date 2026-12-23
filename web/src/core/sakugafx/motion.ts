/**
 * 動作的組合：從哪裡出來 × 怎麼動 × 怎麼結束。
 * 每一粒（或每一條）有自己的時間 q（0～1），位置只由 q 決定，所以尾巴就是「早一點的自己」。
 * 想法與數值參考 koukaniFX（852wa，Apache-2.0）的 fx-motion.js。
 */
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
  min,
  PI,
  type Point,
  polar,
  type Rand,
  ramp,
  round,
  rush,
  sin,
  swell,
  TAU,
} from './math';
import { along, side } from './scene';
import type { Look } from './types';

const GROUND = -0.62;
/** 光一下的地方：位置、時間、強度 */
export interface Flare {
  x: number;
  y: number;
  at: number;
  power: number;
}
interface Birth {
  x: number;
  y: number;
  angle: number;
  delay: number;
  speed: number;
  size: number;
}
type R = (use: number) => number;
interface Form {
  name: string;
  center: Point;
  flares: Flare[];
  /** u＝排第幾（0～1）、mix＝打散過的 0～1（分成「路上留下的」與「到了才爆開的」） */
  birth: (u: number, r: R, mix: number, i: number) => Birth;
}
const flare = (x: number, y: number, at: number, power: number): Flare => ({ x, y, at, power });
const born = (
  x: number,
  y: number,
  angle: number,
  delay: number,
  speed: number,
  size: number,
): Birth => ({ x, y, angle, delay, speed, size });
const ZIGZAG: Point[] = [
  [-1, 0.55],
  [-0.45, -0.35],
  [-0.15, 0.5],
  [0.3, -0.45],
  [0.55, 0.35],
  [1, -0.5],
];

export const FORMS = {
  point: {
    name: '從一點往四面八方',
    center: [0, 0],
    flares: [flare(0, 0, 0, 1)],
    birth: (u, r) => born(0, 0, u * TAU * 13.09, 0, 0.45 + 0.6 * r(1), 0.8 + 0.5 * r(2)),
  },
  geyser: {
    name: '從地面一直噴',
    center: [0, -0.2],
    flares: [flare(0, GROUND, 0, 0.7)],
    birth: (u, r) =>
      born(
        (r(1) - 0.5) * 0.16,
        GROUND,
        PI / 2 + (r(2) - 0.5) * 0.75,
        u * 0.5,
        0.9 + 0.55 * r(3),
        0.75 + 0.5 * r(4),
      ),
  },
  run: {
    name: '沿著地面跑過去',
    center: [0, -0.2],
    flares: [flare(-1, GROUND, 0, 0.5)],
    birth: (u, r) =>
      born(
        -1 + 2 * u,
        GROUND + 0.02,
        PI / 2 - 0.5 + (r(1) - 0.5) * 0.5,
        u * 0.5,
        0.35 + 0.45 * r(2),
        0.65 + 0.7 * u,
      ),
  },
  ring: {
    name: '繞著圓圈一周',
    center: [0, 0],
    flares: [flare(0, 0.62, 0, 0.5)],
    birth: (u, r) => {
      const a = PI / 2 - u * TAU;
      return born(cos(a) * 0.6, sin(a) * 0.6, a, u * 0.5, 0.25 + 0.35 * r(1), 0.7 + 0.4 * r(2));
    },
  },
  drop: {
    name: '從天上掉下來落地',
    center: [0, -0.3],
    flares: [flare(0, GROUND, 0.3, 1)],
    birth: (_, r, mix) => {
      const k = mix / 0.35;
      return k < 1
        ? born(
            lerp(0.75, 0, k),
            lerp(1.05, GROUND, k),
            1.15 + (r(1) - 0.5) * 0.5,
            k * 0.28,
            0.12,
            0.45 + 0.5 * k,
          )
        : born(0, GROUND, PI * (0.03 + 0.94 * r(1)), 0.3, 0.55 + 0.65 * r(2), 0.8 + 0.5 * r(3));
    },
  },
  clash: {
    name: '左右撞在一起',
    center: [0, 0],
    flares: [flare(0, 0, 0.32, 1)],
    birth: (_, r, mix, i) => {
      const s = side(i);
      const k = mix * 2;
      return k < 1
        ? born(s * lerp(1.15, 0.05, k), s * 0.05, s > 0 ? 0 : PI, k * 0.3, 0.1, 0.5 + 0.4 * k)
        : born(
            0,
            0,
            ((r(4) > 0.5 ? 1 : -1) * PI) / 2 + (r(1) - 0.5) * 1.1,
            0.32,
            0.5 + 0.6 * r(2),
            0.7 + 0.5 * r(3),
          );
    },
  },
  arms: {
    name: '伸出螺旋的手臂',
    center: [0, 0],
    flares: [flare(0, 0, 0, 0.7)],
    birth: (u, r, _, i) => {
      const a = ((i % 3) * TAU) / 3 + u * 3.6;
      const d = 0.06 + 0.85 * u;
      return born(cos(a) * d, sin(a) * d, a + 1.3, u * 0.5, 0.22 + 0.2 * r(1), 1.15 - u * 0.55);
    },
  },
  bounce: {
    name: '一跳一跳前進',
    center: [0, -0.2],
    flares: [
      flare(-0.62, GROUND, 0.1, 0.5),
      flare(0.12, GROUND, 0.3, 0.75),
      flare(0.72, GROUND, 0.46, 1),
    ],
    birth: (_, r, mix, i) => {
      const k = mix * 2;
      if (k < 1) {
        const x = -1.1 + k * 1.82;
        const hop = (from: number, to: number, height: number) => {
          const p = (k - from) / (to - from);
          return GROUND + height * 4 * p * (1 - p);
        };
        const y =
          k < 0.26
            ? GROUND + 0.9 * (1 - k / 0.26)
            : k < 0.67
              ? hop(0.26, 0.67, 1)
              : hop(0.67, 1, 0.62);
        return born(x, y, PI, k * 0.46, 0.08, 0.5);
      }
      const n = i % 3;
      return born(
        [-0.62, 0.12, 0.72][n]!,
        GROUND,
        PI * (0.08 + 0.84 * r(1)),
        [0.1, 0.3, 0.46][n]!,
        [0.3, 0.45, 0.7][n]! * (0.6 + 0.7 * r(2)),
        [0.6, 0.75, 1][n]!,
      );
    },
  },
  arch: {
    name: '劃一道弧線飛進來',
    center: [0, 0],
    flares: [flare(0.72, -0.4, 0.42, 0.9)],
    birth: (_, r, mix) => {
      const k = mix / 0.62;
      return k < 1
        ? born(-1 + 1.72 * k, -0.5 + 1.25 * sin(PI * k * 0.93), 2.2, k * 0.4, 0.1, 0.5 + 0.5 * k)
        : born(0.72, -0.4, r(1) * TAU, 0.42, 0.35 + 0.45 * r(2), 0.7 + 0.4 * r(3));
    },
  },
  wall: {
    name: '整排一起升起來',
    center: [0, -0.2],
    flares: [],
    birth: (u, r) =>
      born(
        -1 + 2 * u,
        GROUND,
        PI / 2 + (r(1) - 0.5) * 0.25,
        abs(sin(u * 9)) * 0.12,
        0.7 + 0.5 * r(2),
        0.8 + 0.3 * r(3),
      ),
  },
  inward: {
    name: '從四周往中間聚',
    center: [0, 0],
    flares: [flare(0, 0, 0.45, 0.8)],
    birth: (u, r) => {
      const a = u * TAU * 5.09;
      return born(
        cos(a) * 1.08,
        sin(a) * 1.08,
        a + PI,
        r(1) * 0.22,
        0.85 + 0.3 * r(2),
        0.55 + 0.5 * r(3),
      );
    },
  },
  zigzag: {
    name: '像閃電一樣轉折',
    center: [0, 0],
    flares: [flare(-0.45, -0.35, 0.1, 0.5), flare(0.3, -0.45, 0.3, 0.6), flare(1, -0.5, 0.5, 0.8)],
    birth: (u, r) =>
      born(...along(ZIGZAG, u), r(1) * TAU, u * 0.5, 0.16 + 0.2 * r(2), 0.65 + 0.4 * r(3)),
  },
  split: {
    name: '兵分兩路再會合',
    center: [0, 0],
    flares: [flare(0, GROUND, 0, 0.5), flare(0, 0.68, 0.4, 1)],
    birth: (_, r, mix, i) => {
      const k = mix / 0.65;
      if (k >= 1)
        return born(0, 0.66, -PI / 2 + (r(1) - 0.5) * 3.6, 0.4, 0.4 + 0.5 * r(2), 0.7 + 0.4 * r(3));
      const a = -PI / 2 + side(i) * k * PI;
      return born(cos(a) * 0.72, sin(a) * 0.65, a, k * 0.38, 0.1, 0.55 + 0.3 * k);
    },
  },
  snake: {
    name: '像蛇一樣游過去',
    center: [0, 0],
    flares: [],
    birth: (u, r) =>
      born(
        -1.1 + 2.2 * u,
        sin(u * 9.4) * 0.42,
        cos(u * 9.4) > 0 ? 2.4 : -2.4,
        u * 0.5,
        0.14 + 0.16 * r(1),
        0.7 + 0.3 * r(2),
      ),
  },
  tiers: {
    name: '一層一層往上疊',
    center: [0, 0],
    flares: [flare(0, -0.6, 0, 0.9), flare(0, -0.08, 0.18, 0.7), flare(0, 0.42, 0.36, 0.5)],
    birth: (_, r, __, i) => {
      const k = i % 3;
      const s = r(1) > 0.5 ? 1 : -1;
      return born(
        0,
        [-0.6, -0.08, 0.42][k]!,
        (s > 0 ? 0 : PI) + s * 0.35 * r(2),
        k * 0.18,
        [1, 0.72, 0.45][k]! * (0.35 + 0.75 * r(3)),
        [1, 0.85, 0.65][k]!,
      );
    },
  },
  cut: {
    name: '斜斜地裂開',
    center: [0, 0],
    flares: [flare(-0.8, -0.7, 0, 0.5)],
    birth: (u, r, _, i) =>
      born(
        lerp(-0.85, 0.85, u),
        lerp(-0.7, 0.7, u),
        0.69 + (side(i) * PI) / 2 + (r(1) - 0.5) * 0.4,
        u * 0.2,
        0.1 + 0.5 * r(2) * (1 - abs(u * 2 - 1)) + 0.2,
        0.7 + 0.4 * r(3),
      ),
  },
} as const satisfies Record<string, Form>;
export type FormId = keyof typeof FORMS;

interface Travel {
  /** 起點 */
  x: number;
  y: number;
  angle: number;
  speed: number;
  center: Point;
  /** 往左或往右 */
  dir: 1 | -1;
  snap: number;
  r: R;
}
interface Move {
  name: string;
  at: (o: Travel, q: number) => Point;
}
/** 從起點沿著 angle 走 d */
const ahead = (o: Travel, d: number): Point => polar(o.angle, d, o.x, o.y);
const mixed = (a: Point, b: Point, k: number): Point => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

export const MOVES = {
  fly: { name: '飛散後停住', at: (o, q) => ahead(o, o.speed * rush(q, o.snap)) },
  arcfall: {
    name: '畫拋物線落下',
    at: (o, q) => {
      const s = q * 1.35;
      const floorY = GROUND - 0.08;
      const y = o.y + (sin(o.angle) * o.speed + 0.75) * s - 1.35 * s * s;
      return [
        o.x + cos(o.angle) * o.speed * s * 0.9,
        y < floorY && o.y >= floorY - 0.05 ? floorY + (floorY - y) * 0.06 : y,
      ];
    },
  },
  swirl: {
    name: '打著轉散開',
    at: (o, q) => {
      const [x, y] = ahead(o, o.speed * rush(q, 2) * 0.8);
      const d = hypot(x - o.center[0], y - o.center[1]);
      return polar(
        atan2(y - o.center[1], x - o.center[0]) + (q * 3.4) / (0.35 + d),
        d,
        ...o.center,
      );
    },
  },
  umbrella: {
    name: '往上升再像傘一樣打開',
    at: (o, q) => {
      const open = ramp(0.3, 0.95, q);
      const wide = 0.25 + 0.85 * o.r(12);
      return [
        o.x * (1 - 0.7 * ramp(0, 0.45, q)) + o.dir * wide * sin(open * PI * 0.62),
        lerp(o.y, 0.42 + 0.22 * o.r(11), rush(q * 1.35, 2)) +
          0.16 * sin(open * PI) -
          open * open * wide * 0.62,
      ];
    },
  },
  stream: {
    name: '像波浪一樣流過去',
    at: (o, q) => {
      const e = rush(q, 2);
      return [
        o.x * 0.7 - 0.45 + cos(o.angle) * o.speed * 0.35 * e + q * 1.35,
        o.y * 0.75 +
          sin(o.angle) * o.speed * 0.4 * e +
          sin(q * 10 - o.x * 3) * 0.24 * ramp(0, 0.4, q),
      ];
    },
  },
  recoil: {
    name: '先縮起來再彈開',
    at: (o, q) => {
      const pull = ramp(0, 0.36, q);
      const wobble = ahead(o, o.speed * 0.4 * sin(q * 6) * (1 - pull));
      return polar(
        o.r(13) * TAU,
        (0.55 + 0.6 * o.r(14)) * rush((q - 0.38) / 0.62, o.snap),
        ...mixed(wobble, o.center, pull * 0.94),
      );
    },
  },
  petal: {
    name: '畫出花瓣再回來',
    at: (o, q) => {
      const e = ramp(0, 1, q);
      return polar(
        o.angle + o.dir * (e - 0.5) * 1.9,
        sin(PI * e) * (0.5 + o.speed * 0.75),
        o.x * (1 - 0.5 * e),
        o.y * (1 - 0.5 * e),
      );
    },
  },
  twin: {
    name: '被捲進兩個漩渦',
    at: (o, q) => {
      const eddy = polar(
        o.r(15) * TAU + o.dir * q * 8.5,
        (0.12 + 0.34 * o.r(16)) * (1.15 - q * 0.35),
        o.dir * 0.52,
        -0.1 + q * 0.35,
      );
      return mixed(ahead(o, o.speed * rush(q, 2) * 0.5), eddy, ramp(0, 0.45, q));
    },
  },
  pulse: {
    name: '像脈搏一段一段前進',
    at: (o, q) => {
      const x = q * 3.4;
      const step = min(3, floor(x));
      const e = (step + (step < 3 ? rush(x - step, 6) : 0)) / 3;
      return polar(o.angle + (step % 2 ? 0.22 : -0.12) * step, o.speed * e * 1.15, o.x, o.y);
    },
  },
  fork: {
    name: '像樹枝一樣分岔',
    at: (o, q) => {
      const long = o.speed * 1.15 + 0.15;
      const e = rush(q, 1.6);
      const trunk = round(o.angle / (TAU / 5)) * (TAU / 5);
      const branch = trunk + (o.r(17) > 0.5 ? 0.75 : -0.75);
      const twig = branch + (o.r(18) > 0.5 ? 0.95 : -0.95);
      const a = polar(trunk, min(e, 0.4) * long, o.x, o.y);
      const b = polar(branch, clamp(e - 0.4, 0, 0.3) * long, ...a);
      return polar(twig, max(0, e - 0.7) * long, ...b);
    },
  },
  helix: {
    name: '雙螺旋往上升',
    at: (o, q) => {
      const a = (o.dir > 0 ? 0 : PI) + q * 9.5;
      const d = (0.2 + 0.16 * o.speed) * (1 + 0.5 * q);
      const g = ramp(0, 0.3, q);
      return [
        lerp(o.x, o.x * 0.35 + cos(a) * d, g),
        lerp(o.y, -0.7 + q * 1.5, g) + sin(a) * d * 0.22,
      ];
    },
  },
  slam: {
    name: '砸到地上再往兩邊滾',
    at: (o, q) => {
      const fall = clamp(q / 0.3) ** 2.4;
      const z = rush((q - 0.3) / 0.7, 2.6);
      return [
        o.x * (1 - 0.35 * fall) + o.dir * z * (0.45 + 0.75 * o.r(19)),
        lerp(o.y + swell(q / 0.3) * 0.28, GROUND, fall) +
          z * (1 - z) * 0.55 * o.r(20) +
          z * 0.12 * o.r(21),
      ];
    },
  },
  spring: {
    name: '像彈簧一樣晃回來',
    at: (o, q) => {
      const [x, y] = ahead(o, o.speed * 0.72 * (1 - cos(q * 15) * Math.exp(-q * 3.4)));
      return [x, y + sin(q * 15) * 0.08 * (1 - q)];
    },
  },
  orbit: {
    name: '繞著橢圓軌道',
    at: (o, q) => {
      const n = floor(o.r(22) * 3);
      const a = o.r(23) * TAU + q * (5 + n * 1.6);
      const wide = 0.5 + 0.24 * n;
      const tilt = n * 1.05 - 0.5;
      const x = cos(a) * wide;
      const y = sin(a) * wide * 0.3;
      return mixed(
        ahead(o, o.speed * q),
        [x * cos(tilt) - y * sin(tilt), x * sin(tilt) + y * cos(tilt)],
        ramp(0, 0.35, q),
      );
    },
  },
} as const satisfies Record<string, Move>;
export type MoveId = keyof typeof MOVES;

interface End {
  name: string;
  /** z：後半段的 0～1 */
  bend: (p: Point, z: number, r: R) => Point;
  flare?: Flare;
}
export const ENDS = {
  fade: { name: '就地散開', bend: (p) => p },
  suck: {
    name: '被吸進一個點',
    bend: ([px, py], z) => {
      const left = 1 - z ** 3;
      const a = z * 2.2;
      const x = px * left;
      const y = (py - 0.1) * left;
      return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a) + 0.1];
    },
  },
  wind: {
    name: '被風吹走',
    bend: ([x, y], z, r) => [
      x + z * z * (0.7 + 0.7 * r(31)),
      y + sin(z * 5 + x * 3) * 0.12 * z + z * z * 0.15,
    ],
  },
  crumble: {
    name: '崩落',
    bend: ([x, y], z, r) => [
      x + (r(32) - 0.5) * 0.2 * z,
      max(min(y, GROUND - 0.06), y - z * z * (1 + 0.8 * r(33))),
    ],
  },
  again: {
    name: '再爆一次',
    bend: ([x, y], z, r) => {
      const e = rush(z * 1.2, 4) * (0.35 + 0.45 * r(35));
      return polar(r(34) * TAU, e, x * (1 - 0.25 * e), y * (1 - 0.25 * e));
    },
    flare: flare(0, 0, 0.66, 0.8),
  },
  ascend: {
    name: '細細地往上升',
    bend: ([x, y], z, r) => [
      x * (1 - 0.75 * z) + sin(z * 6 + r(36) * 2) * 0.06 * z,
      y + z * z * (0.75 + 0.6 * r(37)),
    ],
  },
  part: {
    name: '往左右分開離去',
    bend: ([x, y], z, r) => [
      x + (x + (r(38) - 0.5) * 0.1 > 0 ? 1 : -1) * z * z * 0.8,
      y - z * 0.06,
    ],
  },
} as const satisfies Record<string, End>;
export type EndId = keyof typeof ENDS;

export const FORM_IDS = Object.keys(FORMS) as FormId[];
export const MOVE_IDS = Object.keys(MOVES) as MoveId[];
export const END_IDS = Object.keys(ENDS) as EndId[];
export interface Motion {
  form: FormId;
  move: MoveId;
  end: EndId;
}

/** 靠近畫面邊緣時越走越慢，不會整個跑出去 */
const soften = (x: number, limit: number): number =>
  abs(x) < limit ? x : Math.sign(x) * (limit + (1 - Math.exp(-(abs(x) - limit) * 1.6)) * 0.22);

export interface Strand {
  id: number;
  q: number;
  size: number;
  at: (q: number) => Point;
  r: R;
}
export class Choreo {
  readonly flares: readonly Flare[];
  readonly #m: { form: Form; move: Move; end: End };
  readonly #o: { t: number; look: Look; rand: Rand; loop: boolean; minSpeed: number };
  constructor(
    motion: Motion,
    o: { t: number; look: Look; rand: Rand; loop: boolean; minSpeed?: number },
  ) {
    const m = {
      form: FORMS[motion.form] as Form,
      move: MOVES[motion.move] as Move,
      end: ENDS[motion.end] as End,
    };
    this.#m = m;
    this.#o = { ...o, minSpeed: o.minSpeed ?? 0 };
    this.flares = o.loop ? [] : [...m.form.flares, ...(m.end.flare ? [m.end.flare] : [])];
  }
  #strand(i: number, n: number, jitter: number): Strand | null {
    const { t, look, rand, loop, minSpeed } = this.#o;
    const { form, move, end } = this.#m;
    const r: R = (use) => rand(i, 700 + use);
    const b = form.birth((i + 0.5) / n, r, (i * 0.618034 + 0.31) % 1, i);
    const delay = b.delay + jitter * r(10);
    const wrapped = (t - b.delay * 0.8 + r(10) * 0.45) % 1;
    const q = loop ? (wrapped + 1) % 1 : (t - delay) / (1 - delay);
    if (q < 0) return null;
    const travel: Travel = {
      x: b.x,
      y: b.y,
      angle: b.angle,
      speed: max(b.speed, minSpeed * (0.7 + 0.6 * r(8))) * (0.62 + look.power * 0.72),
      center: form.center,
      dir: r(9) > 0.5 ? 1 : -1,
      snap: 1.8 + look.snap * 5,
      r,
    };
    const late = 0.42 + (0.5 - look.breakup) * 0.16;
    return {
      id: i,
      q: min(1, q),
      size: b.size,
      r,
      at: (at) => {
        const c = clamp(at);
        const [x, y] = end.bend(move.at(travel, c), ramp(late, 0.95, c), r);
        return [soften(x, 1.02), soften(y, 0.92)];
      },
    };
  }
  /** n 粒，每一粒已經出來的都叫一次 */
  each(n: number, draw: (s: Strand) => void, jitter = 0): void {
    const count = floor(n);
    each(count, (i) => {
      const s = this.#strand(i, count, jitter);
      if (s) draw(s);
    });
  }
}
/** 一粒走過的路，從尾到頭；剛出來時尾巴比較短 */
export const trail = (s: Strand, length: number, points = 10): Point[] => {
  const len = min(length, s.q);
  return line(points, (u) => s.at(s.q - len * (1 - u)));
};
export const direction = (s: Strand, q = s.q): number => {
  const a = s.at(q - 0.03);
  const b = s.at(q + 0.01);
  return atan2(b[1] - a[1], b[0] - a[0]);
};
/** 出來時變粗、結束前變細 */
export const lifeWidth = (q: number): number => rush(q * 6 + 0.05, 2) * (1 - ramp(0.74, 1, q));
export const brightest = (m: Motion): number =>
  (FORMS[m.form].flares as readonly Flare[]).reduce(
    (a, b) => (b.power > a.power ? b : a),
    flare(0, 0, 0, 0),
  ).at;

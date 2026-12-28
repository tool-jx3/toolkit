/**
 * 從散步到衝刺：給速度（公尺／秒）和一圈的進度，算出那一刻的姿勢。純計算。
 *
 * 六種步伐各是一小張表（踩地多久、膝蓋抬多高、身體前傾多少……），中間的速度由前後兩張混出來。
 * 踩地的那隻腳用地面的速度往後退，腿再彎去搆它，所以不會打滑；離地之後大腿和膝蓋各走各的曲線，
 * 起點、終點的角度和快慢都和踩地時接上，膝蓋才不會跳一下。
 *
 * 步伐的分法和表裡的數字參考 anime-pilot（MIT，授權在 `tools/avatar-studio/UPSTREAM_SOURCES.json`），
 * 換成這裡的身材與姿勢寫法重寫。
 */
import type { HandShape } from './hands';
import { FOOT_H, SHIN, THIGH } from './skeleton';
import type { ArmSpec, LegSpec, PoseSpec } from './solve';
import { mix, smooth } from './tween';

type Keys = readonly (readonly [at: number, value: number])[];
interface Pace {
  name: string;
  /** 公尺／秒；兩步幾秒 */
  speed: number;
  cycle: number;
  /** 一隻腳踩著的時間佔一圈多少；踩下去時在身體前面幾公分 */
  stay: number;
  ahead: number;
  /** 骨盆平均降低多少、上下起伏多少（公分）、踩地之後多久最低 */
  sit: number;
  bounce: number;
  low: number;
  /** 踩著的時候腳跟抬幾度（負的＝腳跟先著地）；表寫完之後就是蹬地 */
  roll: Keys;
  /** 蹬地那一刻腳掌比小腿多往下壓幾度 */
  push: number;
  /** 在空中：大腿、膝蓋什麼時候最高、幾度；腳掌跟小腿的角度 */
  thigh: readonly [number, number];
  knee: readonly [number, number];
  hang: Keys;
  /** 兩腳離中線幾公分 */
  wide: number;
  /** 骨盆、胸口、頭各往前傾幾度；每一步胸口點幾度 */
  lean: readonly [number, number, number];
  nod: number;
  /** 骨盆左右轉、胸口反方向轉；骨盆往踩著的那隻腳移幾公分、空著的那邊低幾度；肩膀反過來斜幾度 */
  twist: readonly [number, number];
  sway: number;
  tilt: number;
  slope: number;
  /** 上臂往後、往前擺；手肘在後面、前面彎幾度 */
  swing: readonly [number, number];
  bend: readonly [number, number];
  /** 上臂離身體幾度；前臂在後面、旁邊、前面時離身體幾度（負的＝往胸前收） */
  off: readonly [number, number, number, number];
  /** 手掌拖在後面幾度 */
  drag: number;
}

const PACES: readonly Pace[] = [
  {
    name: '散步',
    speed: 0.75,
    cycle: 1.24,
    stay: 0.57,
    ahead: 32,
    sit: 1.7,
    bounce: 1.2,
    low: 0.035,
    roll: [
      [0, -11],
      [0.12, -3.5],
      [0.23, 0],
      [0.38, 1.2],
      [0.5, 4],
      [0.6, 8],
    ],
    push: 18,
    thigh: [0.7, 24],
    knee: [0.38, 63],
    hang: [
      [0.15, 12],
      [0.32, 11],
      [0.6, -5],
    ],
    wide: 6.4,
    lean: [1, 0, 1],
    nod: 0.6,
    twist: [3.5, 5],
    sway: 2.3,
    tilt: 2.4,
    slope: 1.2,
    swing: [-13, 8],
    bend: [10, 20],
    off: [12, 14, 11, 2],
    drag: 7,
  },
  {
    name: '走路',
    speed: 1.45,
    cycle: 0.93,
    stay: 0.55,
    ahead: 41,
    sit: 2.3,
    bounce: 1.7,
    low: 0.025,
    roll: [
      [0, -16],
      [0.11, -5.5],
      [0.22, 0],
      [0.36, 1.2],
      [0.49, 4.5],
      [0.6, 10],
    ],
    push: 22,
    thigh: [0.7, 28],
    knee: [0.34, 62],
    hang: [
      [0.15, 16],
      [0.34, 16],
      [0.68, -5],
    ],
    wide: 6.2,
    lean: [2, 1.5, 1],
    nod: 1.2,
    twist: [6, 8.5],
    sway: 2.2,
    tilt: 3,
    slope: 1.8,
    swing: [-25, 17],
    bend: [11, 34],
    off: [12, 15, 11, -6],
    drag: 13,
  },
  {
    name: '小跑',
    speed: 3,
    cycle: 0.74,
    stay: 0.29,
    ahead: 35,
    sit: 4.8,
    bounce: 3.2,
    low: 0.15,
    roll: [
      [0, -7],
      [0.14, 0],
      [0.4, 2],
      [0.56, 10],
    ],
    push: 25,
    thigh: [0.74, 34],
    knee: [0.45, 86],
    hang: [
      [0.2, 22],
      [0.4, 22],
      [0.7, -5],
    ],
    wide: 5.8,
    lean: [5, 7, 2],
    nod: 1.8,
    twist: [6, 9],
    sway: 1.6,
    tilt: 4,
    slope: 4,
    swing: [-38, 16],
    bend: [46, 84],
    off: [15, 17, 9, -2],
    drag: 12,
  },
  {
    name: '慢跑',
    speed: 4.4,
    cycle: 0.68,
    stay: 0.23,
    ahead: 36.5,
    sit: 5.6,
    bounce: 3.7,
    low: 0.12,
    roll: [
      [0, -7],
      [0.15, 0],
      [0.36, 3],
      [0.52, 11],
    ],
    push: 26,
    thigh: [0.72, 42],
    knee: [0.46, 90],
    hang: [
      [0.2, 24],
      [0.46, 24],
      [0.8, -5],
    ],
    wide: 5.7,
    lean: [7, 11, 2],
    nod: 2.2,
    twist: [7, 11],
    sway: 1.3,
    tilt: 4,
    slope: 4,
    swing: [-52, 22],
    bend: [50, 106],
    off: [15, 17, 6, -8],
    drag: 13,
  },
  {
    name: '快跑',
    speed: 5.7,
    cycle: 0.63,
    stay: 0.19,
    ahead: 36.5,
    sit: 6.2,
    bounce: 3.5,
    low: 0.1,
    roll: [
      [0, -3],
      [0.15, 0],
      [0.35, 4],
      [0.52, 13],
    ],
    push: 27,
    thigh: [0.72, 54],
    knee: [0.45, 102],
    hang: [
      [0.2, 24],
      [0.46, 24],
      [0.8, -5],
    ],
    wide: 5.4,
    lean: [9, 15, 3],
    nod: 2.2,
    twist: [7.5, 12],
    sway: 1.1,
    tilt: 3.8,
    slope: 3.6,
    swing: [-56, 27],
    bend: [56, 108],
    off: [14, 15, 4, -10],
    drag: 12,
  },
  {
    name: '衝刺',
    speed: 7,
    cycle: 0.585,
    stay: 0.165,
    ahead: 37.5,
    sit: 6.8,
    bounce: 3.2,
    low: 0.09,
    roll: [
      [0, -2],
      [0.18, 1],
      [0.36, 6],
      [0.52, 16],
    ],
    push: 28,
    thigh: [0.72, 64],
    knee: [0.44, 104],
    hang: [
      [0.2, 24],
      [0.46, 24],
      [0.8, -5],
    ],
    wide: 5.2,
    lean: [12, 20, 4],
    nod: 2,
    twist: [8, 13],
    sway: 0.9,
    tilt: 3.6,
    slope: 3.2,
    swing: [-60, 36],
    bend: [62, 110],
    off: [13, 14, 3, -11],
    drag: 10,
  },
];
export const SPEED = { min: PACES[0]!.speed, max: PACES.at(-1)!.speed } as const;
/** 給按鈕用的六種步伐 */
export const GAITS = PACES.map(({ name, speed }) => ({ name, speed }));
/** 最接近的步伐叫什麼 */
export const gaitName = (speed: number): string =>
  GAITS.reduce((a, b) => (Math.abs(b.speed - speed) < Math.abs(a.speed - speed) ? b : a)).name;

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const turnOf = (p: number) => p - Math.floor(p);
/** at 的時候是 1，半圈之後是 −1 */
const once = (p: number, at: number) => Math.cos((p - at) * TAU);
/** 每一步各一次 */
const twice = (p: number, at: number) => Math.cos((p - at) * TAU * 2);

/** 兩端的值與快慢都給定的曲線 */
function bow(a: number, va: number, b: number, vb: number, h: number, t: number): number {
  const u = clamp(t / h, 0, 1);
  const [u2, u3] = [u * u, u * u * u];
  return (
    a * (2 * u3 - 3 * u2 + 1) +
    va * h * (u3 - 2 * u2 + u) +
    b * (3 * u2 - 2 * u3) +
    vb * h * (u3 - u2)
  );
}
/** 經過每一點、不會衝過頭的曲線；兩端的快慢可以指定 */
function curve(keys: Keys, t: number, from?: number, to?: number): number {
  const n = keys.length;
  const rise = (k: number) =>
    (keys[k + 1]![1] - keys[k]![1]) / (keys[k + 1]![0] - keys[k]![0] || 1);
  const slope = (k: number): number => {
    if (k === 0) return from ?? rise(0);
    if (k === n - 1) return to ?? rise(n - 2);
    const [a, b] = [rise(k - 1), rise(k)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  let i = 0;
  while (i < n - 2 && t > keys[i + 1]![0]) i++;
  const [a, b] = [keys[i]!, keys[i + 1]!];
  return bow(a[1], slope(i), b[1], slope(i + 1), b[0] - a[0], t - a[0]);
}

/* ---------- 腳 ---------- */

/** 腳掌前端在腳踝前面多遠、腳趾多長、腳跟在後面多遠（公分） */
const [BALL, TOE, HEEL] = [12.5, 7, 5];
/** 腳趾最多翹幾度，再上去就用腳尖站 */
const CREASE = 34;
/** 立正時大腿根離骨盆中心：往旁邊、往下 */
const [SIDE, DROP] = [9, 3];
/** 腳踝的高度、前後、整隻腳往下壓幾度、腳趾翹幾度 */
type Foot = readonly [y: number, z: number, heel: number, toe: number];

/** 平踩時腳踝在 z，腳跟抬 heel 度：腳踝現在在哪裡 */
function plant(z: number, heel: number): Foot {
  const [c, s] = [Math.cos(heel * RAD), Math.sin(heel * RAD)];
  if (heel <= 0) return [FOOT_H * c - HEEL * s, z - HEEL + FOOT_H * s + HEEL * c, heel, 0];
  const over = Math.max(0, heel - CREASE) * RAD;
  return [
    FOOT_H * c + BALL * s + TOE * Math.sin(over),
    z + BALL + FOOT_H * s - BALL * c + TOE * (1 - Math.cos(over)),
    heel,
    Math.min(heel, CREASE),
  ];
}
/** 鞋底最低的地方離地多高 */
function under([y, , heel, toe]: Foot): number {
  const at = (deg: number, up: number, ahead: number) =>
    -up * Math.cos(deg * RAD) - ahead * Math.sin(deg * RAD);
  const ball = y + at(heel, FOOT_H, BALL);
  return Math.min(ball, ball - TOE * Math.sin((heel - toe) * RAD), y + at(heel, FOOT_H, -HEEL));
}

const LONGEST = (THIGH + SHIN) * 0.995;
/** 從旁邊看的腿：大腿往前幾度、膝蓋彎幾度 */
function fold(down: number, ahead: number): readonly [number, number] {
  const far = Math.min(LONGEST, Math.hypot(down, ahead));
  const corner = (a: number, b: number, o: number) =>
    Math.acos(clamp((a * a + b * b - o * o) / (2 * a * b), -1, 1)) / RAD;
  return [Math.atan2(ahead, down) / RAD + corner(THIGH, far, SHIN), 180 - corner(THIGH, SHIN, far)];
}

/* ---------- 一種速度 ---------- */

export interface Gait {
  speed: number;
  /** 一圈（左右各一步）幾秒 */
  cycle: number;
  /** p＝0 是左腳剛踩到地；power 是上半身擺動的幅度 */
  spec: (p: number, power?: number) => PoseSpec & { ride: number; hands: HandShape };
}

/** 兩張表之間的速度：數字各混一點，曲線也混 */
function blend(speed: number): Omit<Pace, 'name' | 'roll'> & { roll: (u: number) => number } {
  let i = 0;
  while (i < PACES.length - 2 && speed > PACES[i + 1]!.speed) i++;
  const [a, b] = [PACES[i]!, PACES[i + 1]!];
  const k = clamp((speed - a.speed) / (b.speed - a.speed), 0, 1);
  const deep = (x: unknown, y: unknown): unknown =>
    Array.isArray(x) && Array.isArray(y)
      ? x.map((v, n) => deep(v, y[n]))
      : typeof x === 'number'
        ? mix(x, y as number, k)
        : x;
  const { name: _, roll: ra, ...one } = a;
  const { name: __, roll: rb, ...two } = b;
  const out = Object.fromEntries(
    Object.entries(one).map(([key, v]) => [key, deep(v, two[key as keyof typeof two])]),
  ) as Omit<Pace, 'name' | 'roll'>;
  return { ...out, roll: (u) => mix(curve(ra, u), curve(rb, u), k) };
}
/** 表寫到踩地時間的幾成；後面是蹬地 */
const PUSH_FROM = 0.55;

function build(speed: number): Gait {
  const g = blend(speed);
  const stride = g.speed * 100 * g.cycle;
  const hipsAt = (p: number) => FOOT_H + SHIN + THIGH + 3 - g.sit - g.bounce * twice(p, g.low);
  const pelvis = (p: number) =>
    [
      g.lean[0] + 0.45 * g.nod * twice(p, g.low + 0.02),
      -g.twist[0] * once(p, 0.01),
      g.tilt * (once(p, 0.15) + 0.12),
    ] as const;
  /** 大腿根的高度與前後：骨盆轉、斜都會動到 */
  const joint = (p: number, s: 1 | -1): readonly [number, number] => {
    const [x, y, z] = pelvis(p);
    return [
      hipsAt(p) - DROP * Math.cos(x * RAD) + s * SIDE * Math.sin(z * RAD),
      -DROP * Math.sin(x * RAD) - s * SIDE * Math.sin(y * RAD),
    ];
  };
  /** 左腳 p＝0 踩下去；左右只差半圈，用左邊算就好 */
  const legOf = (q: number, f: Foot): readonly [number, number, number] => {
    const [y, z] = joint(q, 1);
    const [thigh, knee] = fold(y - f[0], f[1] - z);
    return [thigh, knee, f[2] - knee + thigh];
  };
  const onGround = (q: number, heel: number): Foot => plant(g.ahead - stride * q, heel);

  /* 蹬地：腳掌慢慢往下壓到 push，腳跟抬多高要看小腿斜多少，來回算幾次就穩定 */
  const first = legOf(PUSH_FROM * g.stay, onGround(PUSH_FROM * g.stay, g.roll(PUSH_FROM)))[2];
  const near = (PUSH_FROM - 0.02) * g.stay;
  const gain = (first - legOf(near, onGround(near, g.roll(PUSH_FROM - 0.02)))[2]) / 0.02;
  const pushing: [number, number][] = [
    [PUSH_FROM - 0.05, g.roll(PUSH_FROM - 0.05)],
    [PUSH_FROM, g.roll(PUSH_FROM)],
  ];
  const parts = 8;
  for (let i = 1; i <= parts; i++) {
    const u = mix(PUSH_FROM, 1, i / parts);
    const want = bow(first, gain, g.push, 6, 1 - PUSH_FROM, u - PUSH_FROM);
    let heel = pushing.at(-1)![1];
    for (let n = 0; n < 16; n++) {
      const [thigh, knee] = legOf(u * g.stay, onGround(u * g.stay, heel));
      heel = mix(heel, knee - thigh + want, 0.7);
    }
    pushing.push([u, heel]);
  }
  const stand = (q: number): Foot => {
    const u = q / g.stay;
    return onGround(q, u < PUSH_FROM ? g.roll(u) : curve(pushing, u));
  };

  /* 離地：三個角度從踩地最後的樣子出發，回到踩地最初的樣子 */
  const E = 0.004;
  const [off, before] = [legOf(g.stay, stand(g.stay)), legOf(g.stay - E, stand(g.stay - E))];
  const [on, after] = [legOf(0, stand(0)), legOf(E, stand(E))];
  const air = 1 - g.stay;
  const flying = (i: 0 | 1 | 2, t: number): number => {
    const peaks = i === 0 ? [g.thigh] : i === 1 ? [g.knee] : g.hang;
    const keys: Keys = [
      [0, off[i]],
      ...peaks.map(([at, v]) => [at * air, v] as const),
      [air, on[i]],
    ];
    /* 蹬地和踩地那一刻很快：整段都用那麼快會甩過頭，只留一部分 */
    const [va, vb] = [(off[i] - before[i]) / E, (after[i] - on[i]) / E];
    const limit = (v: number, a: number, b: number, h: number) => {
      const most = (Math.abs(b - a) * 3) / h + 60;
      return clamp(v, -most, most);
    };
    return curve(
      keys,
      t,
      limit(va, keys[0]![1], keys[1]![1], keys[1]![0]),
      limit(vb, keys.at(-2)![1], keys.at(-1)![1], air - keys.at(-2)![0]),
    );
  };
  const swung = (q: number): Foot => {
    const t = q - g.stay;
    const [y, z] = joint(q, 1);
    const [thigh, knee, hang] = [flying(0, t), flying(1, t), flying(2, t)];
    const [a, b] = [thigh * RAD, (thigh - knee) * RAD];
    const heel = knee - thigh + hang;
    /* 離地之後鞋子很快就彈回直的 */
    const toe = stand(g.stay)[3] * (1 - smooth(clamp(t / (air * 0.3), 0, 1)));
    const f: Foot = [
      y - Math.cos(a) * THIGH - Math.cos(b) * SHIN,
      z + Math.sin(a) * THIGH + Math.sin(b) * SHIN,
      heel,
      toe,
    ];
    /* 不要擦到地 */
    const clear = 1.6 * Math.sin((Math.PI * t) / air) ** 0.7 - under(f);
    return clear > 0 ? [f[0] + clear, f[1], f[2], f[3]] : f;
  };
  const foot = (p: number, s: 1 | -1): LegSpec => {
    const q = turnOf(s > 0 ? p : p + 0.5);
    const [y, z, heel, toe] = q <= g.stay ? stand(q) : swung(q);
    const up = q <= g.stay ? 0 : Math.sin(((q - g.stay) / air) * Math.PI) ** 2;
    return {
      at: [s * (g.wide + 1.2 * up), y - FOOT_H, z],
      pitch: heel,
      toe,
      out: 5 - 2 * up,
    };
  };

  /* ---------- 上半身：都比骨盆晚一點點，才不會像機器人 ---------- */
  const chest = (p: number, k: number) =>
    [
      g.lean[1] + g.nod * twice(p, g.low + 0.07) * k,
      g.twist[1] * once(p, 0.045) * k,
      -g.slope * once(p, 0.2) * k,
    ] as const;
  const head = (p: number, k: number) =>
    [
      g.lean[2] - 0.55 * g.nod * twice(p, g.low + 0.03) * k,
      0.16 * g.twist[1] * once(p, 0.1) * k,
      0.3 * g.tilt * once(p, 0.27) * k,
    ] as const;
  const arm = (p: number, s: 1 | -1, k: number): ArmSpec => {
    /** 0＝在最後面、1＝在最前面 */
    const fore = (late: number) => 0.5 - 0.5 * s * once(p, late);
    const middle = (g.swing[0] + g.swing[1]) / 2;
    const flex = middle + (g.swing[1] - g.swing[0]) * (fore(0.015) - 0.5) * k;
    const elbow = mix(g.bend[0], g.bend[1], smooth(fore(0.075)));
    const c = fore(0.05);
    const open = g.off[0] + 2 - 4 * c;
    /* 前臂在前面時往胸口收：手肘彎著，轉上臂就會帶過去 */
    const out =
      g.off[1] * (1 - c) * (1 - 2 * c) + g.off[2] * 4 * c * (1 - c) + g.off[3] * c * (2 * c - 1);
    const turn =
      Math.asin(
        clamp(Math.sin((out - open) * RAD) / Math.max(0.35, Math.sin(elbow * RAD)), -1, 1),
      ) / RAD;
    return {
      fk: [flex, open, clamp(turn, -42, 20), elbow],
      wrist: [g.drag * s * Math.sin((p - 0.095) * TAU) * k, 0, 0],
    };
  };
  const shoulder = (p: number, s: 1 | -1, k: number): [number, number] => [
    1.6 * twice(p, g.low + 0.2) * Math.min(1, g.bounce / 3) * k + g.lean[1] * 0.12,
    -s * once(p, 0.03) * g.twist[1] * 0.35 * k,
  ];
  return {
    speed,
    cycle: g.cycle,
    spec: (p, k = 1) => {
      const [low, high, top] = [pelvis(p), chest(p, k), head(p, k)];
      const from = (a: readonly number[], b: readonly number[]) =>
        a.map((v, i) => v - b[i]!) as [number, number, number];
      const y = hipsAt(p);
      return {
        hips: [g.sway * once(p, 0.26), y, 0],
        tilt: [...low],
        bend: from(high, low),
        head: from(top, high),
        legL: foot(p, 1),
        legR: foot(p, -1),
        L: arm(p, 1, k),
        R: arm(p, -1, k),
        clavL: shoulder(p, 1, k),
        clavR: shoulder(p, -1, k),
        ride: y,
        hands: speed > 2.2 ? 'loose' : 'relax',
      };
    },
  };
}
const made = new Map<number, Gait>();
/** 這個速度的步伐（0.05 一格） */
export function gaitAt(speed: number): Gait {
  const v = Math.round(clamp(speed, SPEED.min, SPEED.max) * 20) / 20;
  const hit = made.get(v);
  if (hit) return hit;
  const g = build(v);
  if (made.size > 40) made.clear();
  made.set(v, g);
  return g;
}

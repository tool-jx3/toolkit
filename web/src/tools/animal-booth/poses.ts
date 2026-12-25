/**
 * 姿勢與舞蹈。手寫的是「手要到哪裡」：玩偶身體的座標，x 是往外側、y 往上（0 是屁股、4.35 是肩膀、
 * 臉的中間約 9）、z 往前；手臂會自己轉過去。t 是 0～1 的一圈，跳舞用；靜止的姿勢只有一點點呼吸。
 */
export type V3 = readonly [number, number, number];
export interface Frame {
  /** 整隻：離地、左右移、轉（上下、左右、歪） */
  lift?: number;
  x?: number;
  z?: number;
  spin?: V3;
  /** 身體（屁股的高度與轉） */
  drop?: number;
  body?: V3;
  /** 頭：低頭、轉頭、歪頭 */
  head?: V3;
  L?: V3;
  R?: V3;
  /** 腳：往前抬、往外張（度） */
  legL?: readonly [number, number];
  legR?: readonly [number, number];
  /** 壓扁拉長 */
  squash?: number;
  /** 坐著、躺著：裙子攤開 */
  sit?: boolean;
  /** 手的位置照地面算（整隻的座標），不跟著身體轉 */
  level?: boolean;
  /** 取景要留多大：半寬、高（沒寫就是站著的大小） */
  room?: readonly [number, number];
}
export interface Pose {
  label: string;
  /** 跳舞：一圈幾秒 */
  seconds?: number;
  at: (t: number) => Frame;
  /** 兩手都有事：拿東西時還是以拿東西為主 */
  busy?: boolean;
}
const TAU = Math.PI * 2;
const { sin, cos, abs, max } = Math;
const DOWN: V3 = [4.0, 1.5, 0.6];
/** 站著：一點點呼吸 */
const still =
  (f: Frame) =>
  (t: number): Frame => {
    const s = sin(t * TAU);
    const h = f.head ?? [0, 0, 0];
    return { ...f, squash: (f.squash ?? 0) + s * 0.012, head: [h[0], h[1], h[2] + s * 1.6] };
  };
const P = (label: string, f: Frame, busy = false): Pose => ({
  label,
  at: still(f),
  ...(busy ? { busy } : null),
});
const D = (label: string, seconds: number, at: Pose['at']): Pose => ({ label, seconds, at });
/** 0→1→0，落地時停一下 */
const hop = (t: number): number => max(0, sin(t * TAU));

export const POSE_LIST = {
  stand: P('站好', { L: DOWN, R: DOWN }),
  wave: P('揮手', { L: [6.6, 7.4, 2.6], R: DOWN, head: [0, 0, -7], body: [0, 0, -3] }),
  peace: P('比耶', { L: [4.9, 6.3, 4.6], R: [3.4, 2.0, 2.2], head: [0, 0, -9] }),
  peaces: P('雙手比耶', { L: [4.9, 6.3, 4.6], R: [4.9, 6.3, 4.6] }, true),
  banzai: P('萬歲', { L: [6.5, 8.2, 2.2], R: [6.5, 8.2, 2.2], head: [-8, 0, 0] }, true),
  heart: P('雙手比心', { L: [0.95, 3.7, 5.1], R: [0.95, 3.7, 5.1], head: [4, 0, 6] }, true),
  bighug: P('要抱抱', { L: [5.6, 4.6, 3.2], R: [5.6, 4.6, 3.2], head: [-5, 0, 5] }, true),
  cheeks: P('捧著臉', { L: [3.7, 5.7, 5.0], R: [3.7, 5.7, 5.0], head: [3, 0, 0] }, true),
  cheek: P('戳臉頰', { L: [3.9, 6.0, 5.2], R: [3.6, 2.0, 1.6], head: [0, 0, 10] }),
  shy: P(
    '害羞',
    { L: [1.2, 5.3, 6.0], R: [1.2, 5.3, 6.0], head: [8, 0, 7], legL: [0, -6], legR: [0, -6] },
    true,
  ),
  hips: P(
    '插腰',
    { L: [4.5, 2.4, 0.3], R: [4.5, 2.4, 0.3], head: [-6, 0, 0], body: [-4, 0, 0] },
    true,
  ),
  point: P('指向前面', { L: [2.6, 4.9, 6.4], R: [4.3, 2.4, 0.3], body: [0, -8, 0] }),
  salute: P('敬禮', { L: [5.4, 8.9, 4.4], R: DOWN, head: [-3, 0, 0] }),
  pray: P('許願', { L: [0.6, 3.9, 4.6], R: [0.6, 3.9, 4.6], head: [9, 0, 0] }, true),
  think: P('思考', { L: [1.9, 4.9, 5.6], R: [0.9, 2.6, 4.2], head: [4, 8, 10] }, true),
  arms: P('抱胸', { L: [-0.7, 3.0, 4.2], R: [-0.7, 2.6, 4.5], head: [-4, 0, 0] }, true),
  bow: P(
    '鞠躬',
    { L: [3.0, 1.6, 2.8], R: [3.0, 1.6, 2.8], body: [19, 0, 0], head: [3, 0, 0] },
    true,
  ),
  fight: P('加油', { L: [4.9, 6.4, 3.4], R: [3.8, 2.4, 2.8], head: [-6, 0, -4], body: [0, 0, 3] }),
  jump: P(
    '跳起來',
    {
      lift: 3.4,
      L: [6.4, 8.0, 2.0],
      R: [6.4, 8.0, 2.0],
      legL: [-35, 10],
      legR: [-35, 10],
      head: [-8, 0, 0],
      squash: 0.05,
    },
    true,
  ),
  star: P(
    '大字跳',
    {
      lift: 3.0,
      L: [6.4, 6.6, 1.4],
      R: [6.4, 6.6, 1.4],
      legL: [0, 38],
      legR: [0, 38],
      squash: 0.04,
    },
    true,
  ),
  kick: P('踢腳', {
    L: [5.6, 4.4, 1.0],
    R: [5.6, 4.4, 1.0],
    legL: [58, 8],
    body: [-8, 0, 5],
    head: [2, 0, -4],
  }),
  run: P('奔跑', {
    lift: 0.8,
    L: [3.9, 3.7, 3.4],
    R: [4.0, 3.2, -2.4],
    legL: [-52, 4],
    legR: [48, 4],
    body: [12, 0, 0],
    head: [-6, 0, 0],
    spin: [0, 26, 0],
  }),
  tiptoe: P('單腳站', {
    L: [6.2, 6.0, 1.4],
    R: [6.2, 6.0, 1.4],
    legR: [-62, 6],
    body: [4, 0, -7],
    head: [0, 0, 8],
  }),
  plane: P('飛機', {
    L: [6.3, 5.0, 0.4],
    R: [6.3, 5.0, 0.4],
    legL: [-60, 4],
    body: [18, 0, 8],
    head: [-12, 0, 4],
  }),
  sit: P('坐著', {
    drop: -1.05,
    L: [3.6, 1.0, 2.2],
    R: [3.6, 1.0, 2.2],
    legL: [82, 14],
    legR: [82, 14],
    sit: true,
  }),
  kneehug: P(
    '抱著膝蓋坐',
    {
      drop: -1.05,
      L: [1.4, 1.7, 4.8],
      R: [1.4, 1.7, 4.8],
      legL: [72, -2],
      legR: [72, -2],
      head: [7, 0, 8],
      sit: true,
    },
    true,
  ),
  lie: P(
    '趴著托腮',
    {
      drop: 0.2,
      z: -4,
      spin: [0, -34, 0],
      body: [74, 0, 0],
      head: [-72, 0, 5],
      L: [2.5, 4.5, 8.4],
      R: [2.5, 4.5, 8.4],
      legL: [-14, 5],
      legR: [-74, 5],
      level: true,
      sit: true,
      room: [9.5, 16],
    },
    true,
  ),
  roll: P(
    '側躺',
    {
      spin: [0, 0, -80],
      lift: 4.6,
      x: -7,
      L: [3.0, 3.0, 3.6],
      R: [3.4, 5.6, 4.8],
      legL: [24, 4],
      legR: [-6, 4],
      head: [0, 0, 10],
      room: [11.5, 13],
    },
    true,
  ),
  eyes: P('遮住眼睛', { L: [2.75, 8.9, 6.2], R: [2.75, 8.9, 6.2], head: [6, 0, 0] }, true),
  peek: P('偷看一眼', { L: [2.75, 8.9, 6.2], R: [3.9, 6.3, 5.4], head: [6, 0, -7] }, true),
  mouth: P('摀嘴偷笑', { L: [1.0, 6.2, 6.4], R: [3.7, 2.0, 1.8], head: [3, 0, -7] }),
  ears: P(
    '摀耳朵',
    { L: [6.6, 8.6, 1.8], R: [6.6, 8.6, 1.8], head: [8, 0, 0], body: [4, 0, 0] },
    true,
  ),
  lucky: P('招財貓', { L: [5.0, 7.0, 4.4], R: [2.4, 1.8, 3.2], head: [0, 0, -5] }),
  claws: P(
    '嚇人',
    { L: [4.9, 6.9, 5.0], R: [4.9, 6.9, 5.0], head: [-6, 0, 0], body: [8, 0, 0] },
    true,
  ),
  zombie: P(
    '殭屍',
    { L: [2.4, 4.7, 6.2], R: [2.4, 4.9, 6.4], head: [0, 0, 14], body: [3, 0, -4] },
    true,
  ),
  hero: P('超人飛', {
    lift: 4.4,
    spin: [0, -38, 0],
    L: [2.6, 8.4, 6.6],
    R: [4.2, 2.6, 0.2],
    body: [56, 0, 0],
    head: [-50, 8, 0],
    legL: [-10, 4],
    legR: [-26, 4],
    room: [10, 18],
  }),
  cast: P('施法', {
    L: [3.6, 5.3, 6.0],
    R: [5.0, 3.2, -0.8],
    body: [0, -10, -5],
    head: [-3, 0, 4],
  }),
  punch: P('出拳', {
    L: [1.6, 5.0, 6.8],
    R: [3.7, 4.6, 2.6],
    body: [6, -12, 0],
    legL: [16, 6],
    legR: [-16, 6],
  }),
  shrug: P('攤手', { L: [6.0, 5.2, 2.2], R: [6.0, 5.2, 2.2], head: [0, 0, 13] }, true),
  stretch: P(
    '伸懶腰',
    { L: [4.6, 9.4, 3.8], R: [4.6, 9.4, 3.8], body: [-6, 0, 7], head: [-10, 0, 6], squash: 0.05 },
    true,
  ),
  lean: P('往旁邊靠', {
    spin: [0, 0, -9],
    L: [4.4, 2.6, 2.0],
    R: DOWN,
    head: [0, 0, -9],
    legL: [0, 4],
  }),
  back: P('回頭看', { spin: [0, 140, 0], head: [0, -98, 0], L: DOWN, R: DOWN }),
  side: P('側身', { spin: [0, 48, 0], head: [0, -32, 0], L: [3.9, 2.2, 2.0], R: [3.9, 2.2, 2.0] }),
  fall: P(
    '跌坐',
    {
      drop: -1.05,
      body: [-14, 0, 5],
      L: [4.9, 0.7, -2.0],
      R: [4.9, 0.7, -2.0],
      legL: [96, 24],
      legR: [96, 24],
      head: [8, 0, -5],
      sit: true,
    },
    true,
  ),
  sneak: P(
    '躡手躡腳',
    {
      L: [3.8, 4.8, 4.4],
      R: [3.8, 4.4, 4.2],
      legL: [38, 4],
      legR: [-14, 4],
      body: [14, 0, 0],
      head: [-6, -10, 0],
      spin: [0, 32, 0],
    },
    true,
  ),
  handstand: P(
    '倒立',
    {
      spin: [0, 0, 180],
      lift: 17.3,
      L: [4.9, 10.2, 3.2],
      R: [4.9, 10.2, 3.2],
      legL: [-12, 16],
      legR: [24, 10],
      room: [7.5, 19.5],
    },
    true,
  ),
} as const satisfies Record<string, Pose>;

export const DANCE_LIST = {
  sway: D('左右搖', 1.6, (t) => {
    const s = sin(t * TAU);
    return {
      L: [4.8, 3.6 + s, 2.2],
      R: [4.8, 3.6 - s, 2.2],
      body: [0, 0, s * 9],
      head: [0, 0, -s * 13],
      squash: abs(s) * 0.03,
    };
  }),
  bounce: D('上下彈', 0.8, (t) => {
    const s = sin(t * TAU);
    return {
      L: [4.6, 3.9 - s * 0.5, 2.6],
      R: [4.6, 3.9 - s * 0.5, 2.6],
      lift: max(0, s) * 0.8,
      squash: s * 0.075,
      head: [s * 4, 0, 0],
    };
  }),
  twist: D('扭腰', 1.2, (t) => {
    const s = sin(t * TAU);
    return {
      L: [5.2, 4.0 + s * 0.8, 1.6 - s],
      R: [5.2, 4.0 - s * 0.8, 1.6 + s],
      body: [0, s * 26, 0],
      head: [0, -s * 24, s * 5],
      legL: [s * 14, 4],
      legR: [-s * 14, 4],
    };
  }),
  clap: D('拍手', 0.8, (t) => {
    const c = 0.5 + 0.5 * cos(t * TAU);
    const x = 0.75 + c * 2.8;
    return {
      L: [x, 3.9, 5.2 - c],
      R: [x, 3.9, 5.2 - c],
      squash: (1 - c) * -0.03,
      head: [(1 - c) * 5, 0, sin(t * TAU) * 4],
    };
  }),
  arms: D('揮舞雙手', 1.4, (t) => {
    const s = sin(t * TAU);
    return {
      L: [6.3, 6.9 + s * 1.7, 2.6],
      R: [6.3, 6.9 - s * 1.7, 2.6],
      body: [0, 0, s * 6],
      head: [-3, 0, -s * 9],
      lift: abs(s) * 0.5,
    };
  }),
  jump: D('一直跳', 1.0, (t) => {
    const h = hop(t);
    const g = max(0, -sin(t * TAU));
    return {
      lift: h * 3.4,
      squash: h * 0.05 - g * 0.1,
      L: [5.6 + h * 0.6, 4.2 + h * 3.6, 2.2],
      R: [5.6 + h * 0.6, 4.2 + h * 3.6, 2.2],
      legL: [-h * 34, h * 9],
      legR: [-h * 34, h * 9],
      head: [-h * 7 + g * 5, 0, 0],
    };
  }),
  spin: D('轉圈圈', 1.8, (t) => ({
    spin: [0, t * 360, 0],
    L: [6.2, 5.2, 1.0],
    R: [6.2, 5.2, 1.0],
    lift: abs(sin(t * TAU * 2)) * 0.5,
    head: [0, 0, 6],
  })),
  march: D('踏步', 1.0, (t) => {
    const s = sin(t * TAU);
    return {
      L: [4.0, 3.2, 2.4 * -s + 1],
      R: [4.0, 3.2, 2.4 * s + 1],
      legL: [max(0, s) * 46, 2],
      legR: [max(0, -s) * 46, 2],
      lift: abs(s) * 0.4,
      body: [0, 0, -s * 4],
      head: [0, 0, s * 4],
    };
  }),
  nod: D('點頭打拍子', 0.9, (t) => {
    const s = sin(t * TAU);
    return { L: [4.5, 2.4, 0.5], R: [4.5, 2.4, 0.5], head: [6 + s * 11, 0, 0], squash: s * 0.02 };
  }),
  hiphop: D('嘻哈', 1.6, (t) => {
    const s = sin(t * TAU);
    const q = cos(t * TAU * 2);
    return {
      L: [3.6 + s * 2.2, 5.0 + s * 1.4, 5.0],
      R: [3.6 - s * 2.2, 5.0 - s * 1.4, 5.0],
      body: [6 + q * 4, s * 14, s * 5],
      head: [q * 5, -s * 8, -s * 8],
      drop: -0.15 - q * 0.15,
      legL: [8, 10],
      legR: [8, 10],
    };
  }),
  step: D('左右踏', 1.6, (t) => {
    const s = sin(t * TAU);
    return {
      x: s * 2.2,
      L: [5.2, 4.4 + s * 1.6, 2.4],
      R: [5.2, 4.4 - s * 1.6, 2.4],
      legL: [0, max(0, s) * 26],
      legR: [0, max(0, -s) * 26],
      lift: abs(cos(t * TAU)) * 0.7,
      spin: [0, 0, -s * 6],
      head: [0, 0, s * 5],
    };
  }),
  beat: D('比心跳動', 0.9, (t) => {
    const s = max(0, sin(t * TAU));
    return {
      L: [0.95, 3.7 + s * 0.4, 5.0 + s * 1.1],
      R: [0.95, 3.7 + s * 0.4, 5.0 + s * 1.1],
      squash: s * 0.045,
      head: [2 - s * 6, 0, 6],
    };
  }),
  cheer: D('啦啦隊', 1.2, (t) => {
    const s = sin(t * TAU);
    const e = abs(s);
    /* 一手舉高、一手收在前面，左右輪流 */
    const [l, r] = [max(0, s), max(0, -s)];
    return {
      L: [5.2 + l * 1.2 - r * 0.6, 4.2 + l * 4.2 - r, 2.4 + r * 1.6],
      R: [5.2 + r * 1.2 - l * 0.6, 4.2 + r * 4.2 - l, 2.4 + l * 1.6],
      body: [0, 0, s * 5],
      head: [0, 0, -s * 7],
      lift: e * 0.7,
    };
  }),
  float: D('輕輕飄', 3.0, (t) => {
    const s = sin(t * TAU);
    return {
      lift: 3.2 + s * 0.8,
      L: [5.4, 3.8 - s * 0.6, 1.2],
      R: [5.4, 3.8 - s * 0.6, 1.2],
      legL: [-14 + s * 6, 6],
      legR: [-24 - s * 6, 6],
      spin: [0, 0, cos(t * TAU) * 5],
      head: [-4, 0, -cos(t * TAU) * 5],
    };
  }),
} as const satisfies Record<string, Pose>;

export type PoseId = keyof typeof POSE_LIST | keyof typeof DANCE_LIST;
/** 舞蹈的編號前面加 d- */
export const poseOf = (id: string): Pose =>
  id.startsWith('d-')
    ? ((DANCE_LIST as Record<string, Pose>)[id.slice(2)] ?? DANCE_LIST.sway)
    : ((POSE_LIST as Record<string, Pose>)[id] ?? POSE_LIST.stand);
export const isPose = (id: string): boolean =>
  id.startsWith('d-') ? Object.hasOwn(DANCE_LIST, id.slice(2)) : Object.hasOwn(POSE_LIST, id);
export const POSES = Object.keys(POSE_LIST);
export const DANCES = Object.keys(DANCE_LIST).map((k) => `d-${k}`);

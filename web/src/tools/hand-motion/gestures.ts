/**
 * 跑團常用的手勢（規格 3.7）：全部是本站自己擺的。寫法是「每根手指彎幾度、要不要碰到哪裡、手裡拿什麼」，
 * 握東西的手指自己合到碰到為止（reach.ts），所以換粗細也不會穿過去。
 */
import { Quaternion, Triangle, Vector3 } from 'three';
import type { Frame, HandPose, PropPose } from './moves';
import { propPieces } from './props';
import { closeOn, touch } from './reach';
import { type Bend, bendJoints, wristTurn } from './rig';

const RAD = Math.PI / 180;
const AX = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const rot = (x: number, y = 0, z = 0): Quaternion =>
  new Quaternion()
    .setFromAxisAngle(AX.z, z * RAD)
    .multiply(new Quaternion().setFromAxisAngle(AX.y, y * RAD))
    .multiply(new Quaternion().setFromAxisAngle(AX.x, x * RAD));
type V = readonly [number, number, number];
const vec = (v: V) => new Vector3(...v);

/** 手的方向：指尖朝哪、看到哪一面（從正面看） */
export const BASES = {
  /** 指尖朝右、大拇指朝上、看到手背 */
  side: rot(0),
  /** 指尖朝上、看到手背 */
  back: rot(0, 0, 90),
  /** 指尖朝上、看到掌心 */
  palm: rot(0, 180, 0).multiply(rot(0, 0, 90)),
  /** 掌心朝下 */
  down: rot(-90),
  /** 掌心朝上 */
  up: rot(90),
  /** 指尖朝上、掌心朝左（兩手對著時用） */
  pray: rot(0, 90, 0).multiply(rot(0, 0, 90)),
} as const;
type Base = keyof typeof BASES;

/** [根部, 中節, 末節, 左右張開] */
type Digit = readonly [root: number, mid?: number, tip?: number, spread?: number];
/** 食指、中指、無名指、小指、大拇指；大拇指多一個：轉向掌心 */
type Five = readonly [Digit, Digit, Digit, Digit, readonly [...Digit, roll?: number]];
const FIST: Digit = [84, 98, 58];
const TUCK: Digit = [80, 104, 62];

interface Hold {
  kind: string;
  /** 在主角那隻手的手掌座標 */
  p: V;
  turn?: V;
}
interface Pose {
  f: Five;
  /** 指腹要碰到的地方（手掌座標）：手指編號 → 位置 */
  to?: Partial<Record<0 | 1 | 2 | 3 | 4, V>>;
}
export interface Gesture extends Pose {
  id: string;
  name: string;
  en: string;
  group: GestureGroup;
  note: string;
  base: Base;
  /** 整個再轉多少 */
  lean?: V;
  /** 手腕：往掌心彎、往小指那邊歪、扭轉（度） */
  wrist?: V;
  props?: readonly Hold[];
  /** 哪幾根手指要合到碰到東西；true＝全部 */
  close?: true | readonly number[];
  /** 另一隻手：鏡子裡的自己（鏡面離原點多遠）、或自己擺 */
  mirror?: number;
  other?: Pose & {
    side?: 'r' | 'l';
    p: V;
    q: Quaternion;
    wrist?: V;
    close?: true | readonly number[];
  };
  /** 做到一半換成另一個樣子（彈響指） */
  after?: Pose;
  /** 動作：u＝擺好之後過了多少（0～1），回傳整組多轉、多移多少 */
  act?: (u: number) => { p?: V; turn?: V };
  view: readonly [yaw: number, pitch: number];
  seconds?: number;
  /** 取景時離手多遠的道具要入鏡（mm） */
  reach?: number;
  /** 骰子、硬幣：自己算 */
  play?: 'dice' | 'coin';
}
export const GESTURE_GROUPS = ['weapon', 'magic', 'item', 'sign', 'both'] as const;
export type GestureGroup = (typeof GESTURE_GROUPS)[number];

const RELAX: Five = [
  [22, 26, 14, 2],
  [28, 32, 18],
  [34, 36, 20],
  [38, 38, 22, -4],
  [8, 14, 14, -14, 18],
];
/** 握東西前：手指張開繞著它 */
const AROUND: Five = [
  [12, 26, 14, 4],
  [14, 28, 16],
  [16, 30, 16],
  [20, 30, 16, -4],
  [0, 4, 4, 2, 52],
];
/** 合到底 */
const SHUT: Five = [
  [92, 112, 80],
  [92, 112, 80],
  [92, 112, 80],
  [94, 112, 80],
  [56, 62, 70, -18, 70],
];
const bendOf = (d: Five[number]): Bend => ({
  root: d[0],
  mid: d[1] ?? 0,
  tip: d[2] ?? 0,
  spread: d[3] ?? 0,
  roll: (d as readonly number[])[4] ?? 0,
});

const swing = (deg: number) => (u: number) => ({
  turn: [0, 0, Math.sin(u * Math.PI * 2) * deg] as V,
});
const ROD = (r: number, y = 0): V => [96, y, -(r + 15)];
const w = (kind: string, r: number, y = 0, turn?: V): Hold => ({
  kind: `#${kind}:${r}`,
  p: ROD(r, y),
  ...(turn ? { turn } : {}),
});
const heldFist = AROUND;

export const GESTURES: readonly Gesture[] = [
  /* ---------- 武器 ---------- */
  {
    id: 'g-sword',
    name: '單手握劍',
    en: 'gripping a longsword in one hand',
    group: 'weapon',
    note: '四根手指包住劍柄，大拇指壓在食指與中指上；護手貼著食指。',
    base: 'side',
    f: heldFist,
    close: true,
    props: [w('sword', 13)],
    act: swing(10),
    view: [30, 8],
  },
  {
    id: 'g-two-sword',
    name: '雙手握大劍',
    en: 'gripping a greatsword with both hands',
    group: 'weapon',
    note: '慣用手在上、靠近護手，另一隻手握在下面，兩隻拳頭之間留一點空。',
    base: 'side',
    f: heldFist,
    close: true,
    props: [w('greatsword', 14, -4)],
    other: { p: [0, -104, 0], q: rot(0), f: heldFist, close: true },
    act: swing(8),
    view: [40, 10],
  },
  {
    id: 'g-katana',
    name: '雙手握刀',
    en: 'gripping a katana with both hands',
    group: 'weapon',
    note: '右手靠近刀鍔、左手在刀柄末端，小指與無名指握得最緊，兩手之間隔一個拳頭。',
    base: 'side',
    f: heldFist,
    close: true,
    props: [w('katana', 14, -6)],
    other: { p: [0, -122, 0], q: rot(0), f: heldFist, close: true },
    act: swing(8),
    view: [35, 6],
  },
  {
    id: 'g-dagger',
    name: '反手握匕首',
    en: 'holding a dagger in a reverse grip',
    group: 'weapon',
    note: '刀刃朝小指那一邊，大拇指可以壓在柄尾。',
    base: 'side',
    f: heldFist,
    close: true,
    props: [w('dagger', 13, 0, [180, 0, 0])],
    act: swing(14),
    view: [20, 6],
  },
  {
    id: 'g-dagger-point',
    name: '匕首往前刺',
    en: 'thrusting a dagger forward',
    group: 'weapon',
    note: '大拇指沿著柄往前推，手腕往小指那邊壓，刀尖對準前方。',
    base: 'side',
    wrist: [0, 26, 0],
    f: [AROUND[0], AROUND[1], AROUND[2], AROUND[3], [6, 4, 4, -8, 40]],
    close: [0, 1, 2, 3],
    to: { 4: [112, 44, -20] },
    props: [w('dagger', 12, 0, [0, 0, -24])],
    act: (u) => ({ p: [Math.sin(u * Math.PI * 2) * 26, 0, 0] }),
    view: [25, 10],
  },
  {
    id: 'g-axe',
    name: '握斧頭',
    en: 'gripping a battle axe',
    group: 'weapon',
    note: '握在柄的中下段，手腕打直，斧刃朝前。',
    base: 'side',
    f: heldFist,
    close: true,
    props: [w('axe', 14, 0)],
    act: swing(14),
    view: [30, 6],
  },
  {
    id: 'g-spear',
    name: '雙手持槍',
    en: 'holding a spear with both hands',
    group: 'weapon',
    note: '後手握緊往前推，前手鬆一點當作導軌。',
    base: 'side',
    lean: [0, 180, -78],
    f: heldFist,
    close: true,
    props: [w('spear', 13, 150)],
    other: { p: [0, 250, 0], q: rot(0), f: heldFist, close: true },
    act: (u) => ({ p: [Math.sin(u * Math.PI * 2) * 22, 0, 0] }),
    view: [18, 14],
  },
  {
    id: 'g-pistol',
    name: '單手持槍',
    en: 'aiming a pistol one-handed',
    group: 'weapon',
    note: '虎口頂住握把最高的地方，食指沿著扳機，其他三指包住握把。',
    base: 'side',
    f: [[34, 40, 16, 3], AROUND[1], AROUND[2], AROUND[3], [4, 4, 4, -20, 26]],
    close: [1, 2, 3],
    to: { 0: [130, 14, -24], 4: [104, 52, -8] },
    props: [{ kind: '#pistol', p: [96, 2, -28] }],
    act: (u) => ({ turn: [0, 0, Math.max(0, Math.sin(u * Math.PI * 4)) ** 6 * 9] }),
    view: [150, 10],
  },
  {
    id: 'g-pistol-two',
    name: '雙手持槍瞄準',
    en: 'aiming a pistol with a two-handed grip',
    group: 'weapon',
    note: '另一隻手從下面包住握槍的手，兩隻大拇指都往前。',
    base: 'side',
    f: [[34, 40, 16, 3], AROUND[1], AROUND[2], AROUND[3], [4, 4, 4, -20, 26]],
    close: [1, 2, 3],
    to: { 0: [130, 14, -24], 4: [104, 52, -8] },
    props: [{ kind: '#pistol', p: [96, 2, -28] }],
    other: {
      p: [4, -13, -60],
      q: rot(0, 14, 0),
      f: [
        [60, 66, 34],
        [62, 68, 36],
        [64, 70, 36],
        [66, 70, 36],
        [4, 4, 4, -14, 14],
      ],
    },
    view: [35, 14],
  },
  {
    id: 'g-flintlock',
    name: '舉起燧發槍',
    en: 'raising a flintlock pistol',
    group: 'weapon',
    note: '握把比較斜，手腕往小指那邊壓；食指先放在護圈外面。',
    base: 'side',
    wrist: [0, 10, 0],
    f: [[6, 14, 8, 4], AROUND[1], AROUND[2], AROUND[3], [4, 4, 4, -20, 26]],
    close: [1, 2, 3],
    to: { 4: [104, 50, -10] },
    props: [{ kind: '#flintlock', p: [104, 0, -28] }],
    view: [150, 8],
  },
  {
    id: 'g-bow',
    name: '握弓',
    en: 'holding a bow',
    group: 'weapon',
    note: '弓靠在虎口，手指放鬆、不要抓緊；箭搭在食指上面。',
    base: 'side',
    f: [
      [30, 44, 22, 4],
      [34, 50, 26],
      [38, 54, 28],
      [42, 56, 30, -4],
      [2, 10, 10, -6, 44],
    ],
    props: [w('bow', 13)],
    view: [40, 6],
  },
  {
    id: 'g-draw',
    name: '拉弓弦',
    en: 'drawing a bowstring with three fingers',
    group: 'weapon',
    note: '食指在箭的上面，中指、無名指在下面，用第一節勾住弦；大拇指收在掌心。',
    base: 'side',
    lean: [0, 180, 0],
    f: [
      [8, 74, 58, 5],
      [6, 76, 60, -4],
      [10, 78, 60, -2],
      [70, 90, 50],
      [40, 40, 30, -20, 60],
    ],
    props: [{ kind: '#arrow', p: [128, 14, -20], turn: [0, 0, 0] }],
    act: (u) => ({ p: [Math.sin(u * Math.PI) * 24, 0, 0] }),
    view: [20, 8],
  },
  {
    id: 'g-knife',
    name: '捏著飛刀',
    en: 'pinching a throwing knife',
    group: 'weapon',
    note: '用食指與中指的側面、大拇指夾住刀，手腕放鬆，準備甩出去。',
    base: 'back',
    wrist: [-24, 0, 0],
    f: [
      [42, 38, 16, 2],
      [46, 42, 18, 0],
      [62, 70, 30],
      [66, 74, 34],
      [10, 10, 10, -10, 50],
    ],
    to: { 0: [148, 20, -46], 1: [148, 2, -46], 4: [146, 14, -52] },
    props: [{ kind: '#knife:5', p: [160, 14, -49], turn: [0, 90, -90] }],
    act: (u) => ({ turn: [0, 0, Math.sin(u * Math.PI * 2) * -8] }),
    view: [-30, 6],
  },
  /* ---------- 魔法 ---------- */
  {
    id: 'g-orb',
    name: '托著火球',
    en: 'holding a fireball above the open palm',
    group: 'magic',
    note: '掌心朝上、手指像碗一樣微微彎，火球浮在掌心上面。',
    base: 'up',
    lean: [0, 0, 8],
    f: [
      [14, 24, 12, 8],
      [16, 26, 14, 1],
      [18, 28, 14, -6],
      [22, 28, 14, -13],
      [2, 6, 8, 6, 26],
    ],
    props: [{ kind: 'ball:fireball', p: [82, 0, -78], turn: [-90, 0, 0] }],
    act: (u) => ({ p: [0, Math.sin(u * Math.PI * 2) * 5, 0] }),
    view: [20, 18],
  },
  {
    id: 'g-cast',
    name: '伸手放出法術',
    en: 'casting a spell with an outstretched palm',
    group: 'magic',
    note: '掌心往前推、手腕往後折，手指張開，每一根彎的程度都不一樣。',
    base: 'palm',
    wrist: [-34, 0, 0],
    f: [
      [-4, 12, 8, 10],
      [2, 18, 12, 2],
      [6, 20, 12, -6],
      [2, 14, 10, -16],
      [-6, 8, 6, 14, 6],
    ],
    act: (u) => ({ p: [0, 0, Math.sin(u * Math.PI * 2) * 14] }),
    view: [-28, 6],
  },
  {
    id: 'g-claw',
    name: '虛空一抓',
    en: 'a clawing grasp at the air',
    group: 'magic',
    note: '根部往後張、中節與末節用力彎，手背的筋會浮起來。',
    base: 'palm',
    wrist: [-20, 0, 0],
    f: [
      [-10, 62, 38, 9],
      [-8, 66, 40, 1],
      [-6, 66, 40, -7],
      [-10, 60, 38, -16],
      [-6, 34, 34, 16, 30],
    ],
    act: (u) => ({ turn: [0, Math.sin(u * Math.PI * 2) * 12, 0] }),
    view: [-24, 8],
  },
  {
    id: 'g-wand',
    name: '揮魔杖',
    en: 'holding a wand with a light grip',
    group: 'magic',
    note: '像拿指揮棒：大拇指與食指捏住，其他手指輕輕扶著。',
    base: 'side',
    f: [
      [40, 52, 24, 3],
      [52, 62, 30],
      [60, 70, 32],
      [64, 74, 34],
      [10, 10, 8, -10, 44],
    ],
    close: [0, 1, 2, 3],
    to: { 4: [104, 36, -20] },
    props: [{ kind: '#wand:8', p: [100, 14, -27], turn: [180, 0, 38] }],
    act: swing(12),
    view: [25, 8],
  },
  {
    id: 'g-staff',
    name: '拄著法杖',
    en: 'gripping a wizard staff',
    group: 'magic',
    note: '手的高度大約在胸口，手腕打直，重量落在法杖上。',
    base: 'side',
    f: heldFist,
    close: true,
    props: [w('staff', 13)],
    view: [28, 8],
  },
  {
    id: 'g-charm',
    name: '兩指夾符',
    en: 'holding a paper talisman between two fingers',
    group: 'magic',
    note: '食指與中指伸直夾住符紙，無名指與小指收起來，大拇指壓住它們。',
    base: 'back',
    lean: [0, -20, 0],
    f: [[4, 4, 2, -3], [6, 6, 4, 3], TUCK, [82, 100, 60], [34, 40, 30, -20, 78]],
    to: { 4: [70, -8, -40] },
    props: [{ kind: '#charm:3', p: [206, 18, -8], turn: [90, 90, 0] }],
    view: [-58, 6],
  },
  {
    id: 'g-blade',
    name: '劍指',
    en: 'a two-finger sword seal',
    group: 'magic',
    note: '食指與中指併攏伸直，大拇指壓住彎起來的無名指與小指的指甲。',
    base: 'back',
    lean: [0, -30, 0],
    f: [[2, 2, 2, -3], [2, 2, 2, 2], TUCK, [82, 100, 60], [34, 40, 30, -20, 78]],
    to: { 4: [70, -8, -40] },
    act: (u) => ({ turn: [0, 0, Math.sin(u * Math.PI * 2) * 10] }),
    view: [30, 4],
  },
  {
    id: 'g-snap',
    name: '彈響指',
    en: 'snapping fingers',
    group: 'magic',
    note: '大拇指與中指先用力壓住，滑開後中指打在掌心上，才會有聲音。',
    base: 'back',
    lean: [0, 40, 0],
    f: [
      [16, 22, 12, 6],
      [54, 50, 22],
      [62, 74, 40],
      [66, 78, 42],
      [22, 14, 20, -8, 62],
    ],
    to: { 1: [104, 16, -62], 4: [98, 20, -66] },
    after: {
      f: [
        [10, 16, 10, 6],
        [86, 84, 40],
        [70, 84, 46],
        [74, 86, 48],
        [20, 6, 4, -12, 26],
      ],
    },
    view: [150, 6],
  },
  {
    id: 'g-crystal',
    name: '水晶球占卜',
    en: 'hands hovering over a crystal ball',
    group: 'magic',
    note: '兩隻手在球的兩側，指尖微微彎，和球留一點距離。',
    base: 'pray',
    lean: [0, 0, 0],
    f: [
      [14, 22, 12, 8],
      [16, 24, 12, 1],
      [18, 24, 12, -6],
      [20, 22, 12, -14],
      [2, 8, 8, 6, 26],
    ],
    mirror: -96,
    props: [{ kind: 'ball:crystal', p: [86, 0, -96] }],
    act: (u) => ({ p: [Math.sin(u * Math.PI * 2) * 5, Math.cos(u * Math.PI * 2) * 5, 0] }),
    view: [0, 10],
  },
  {
    id: 'g-seal-up',
    name: '結印：豎二指',
    en: 'a two-handed ninja seal with raised index and middle fingers',
    group: 'magic',
    note: '兩手的食指、中指伸直貼在一起，無名指與小指收進掌心，大拇指並排。',
    base: 'pray',
    f: [
      [-3, 1, 1, -4],
      [-3, 1, 1, 0],
      [74, 100, 60],
      [76, 100, 60],
      [4, 4, 6, -30, 22],
    ],
    mirror: -27,
    view: [16, 8],
  },
  {
    id: 'g-seal-tri',
    name: '結印：三角',
    en: 'a two-handed triangle seal',
    group: 'magic',
    note: '兩手掌心朝前，食指尖碰食指尖、大拇指尖碰大拇指尖，中間空出三角形。',
    base: 'palm',
    lean: [0, 0, 0],
    f: [
      [0, 4, 2, 0],
      [0, 6, 4, -2],
      [4, 10, 6, -6],
      [8, 14, 8, -10],
      [0, 0, 0, 0, 0],
    ],
    to: { 0: [152, 62, -8], 4: [62, 62, -10] },
    mirror: 66,
    view: [0, 4],
  },
  {
    id: 'g-seal-ring',
    name: '結印：雙圈',
    en: 'a two-handed seal with linked rings',
    group: 'magic',
    note: '兩手各自用大拇指與食指圈起來，指尖相對，其他三指往上張開。',
    base: 'pray',
    lean: [0, 0, 0],
    f: [
      [52, 56, 26],
      [4, 10, 6, 0],
      [2, 8, 6, -5],
      [0, 6, 6, -11],
      [14, 12, 16, -8, 56],
    ],
    to: { 0: [104, 22, -56], 4: [100, 24, -56] },
    mirror: -64,
    view: [28, 8],
  },
  {
    id: 'g-lotus',
    name: '蓮花印',
    en: 'a lotus mudra with both hands',
    group: 'magic',
    note: '掌根、大拇指、小指貼在一起，中間三指張開，像打開的花。',
    base: 'pray',
    wrist: [-14, 0, 0],
    lean: [0, 0, 0],
    f: [
      [-14, 12, 8, 6],
      [-16, 12, 8, 0],
      [-14, 12, 8, -5],
      [14, 8, 4, -8],
      [16, 4, 4, -16, 36],
    ],
    mirror: -22,
    view: [22, 12],
  },
  {
    id: 'g-summon',
    name: '五指按地召喚',
    en: 'pressing a hand on the ground to summon',
    group: 'magic',
    note: '指尖先著地，手掌拱起來，手臂打直往下壓。',
    base: 'down',
    wrist: [-38, 0, 0],
    lean: [0, 0, -6],
    f: [
      [34, 22, 8, 12],
      [36, 24, 8, 2],
      [36, 24, 8, -7],
      [34, 22, 8, -18],
      [18, 8, 4, 14, 40],
    ],
    props: [{ kind: 'pad:stone', p: [96, 0, -70] }],
    act: (u) => ({ p: [0, Math.max(0, Math.cos(u * Math.PI * 2)) * 16, 0] }),
    view: [30, 22],
  },
  /* ---------- 拿東西 ---------- */
  {
    id: 'g-dice',
    name: '擲骰子',
    en: 'shaking and rolling dice',
    group: 'item',
    note: '拳頭鬆鬆的包住骰子搖兩下，翻過來張開手，骰子落在桌上。',
    base: 'side',
    f: [
      [58, 70, 34],
      [60, 74, 36],
      [62, 76, 38],
      [64, 76, 38],
      [22, 24, 20, -14, 62],
    ],
    view: [14, 20],
    reach: 400,
    seconds: 3.2,
    play: 'dice',
  },
  {
    id: 'g-die',
    name: '捏起骰子看',
    en: 'holding up a single die between thumb and index finger',
    group: 'item',
    note: '大拇指與食指捏住兩個面，其他手指自然張開。',
    base: 'back',
    f: [
      [44, 40, 18],
      [28, 34, 18, 1],
      [22, 30, 16, -4],
      [16, 26, 14, -9],
      [16, 12, 14, -6, 56],
    ],
    to: { 0: [122, 24, -48], 4: [100, 24, -54] },
    props: [{ kind: '#die:11', p: [112, 22, -62], turn: [10, 30, 20] }],
    act: (u) => ({ turn: [0, Math.sin(u * Math.PI * 2) * 16, 0] }),
    view: [165, 6],
  },
  {
    id: 'g-coin',
    name: '拇指彈硬幣',
    en: 'flipping a coin with the thumb',
    group: 'item',
    note: '硬幣放在食指側面，大拇指壓在下面往上彈。',
    base: 'side',
    f: [
      [62, 84, 40],
      [66, 88, 44],
      [70, 90, 46],
      [74, 92, 48],
      [18, 34, 40, -16, 44],
    ],
    after: {
      f: [
        [62, 84, 40],
        [66, 88, 44],
        [70, 90, 46],
        [74, 92, 48],
        [-18, -4, -10, 10, 20],
      ],
    },
    view: [155, 10],
    reach: 260,
    seconds: 2.8,
    play: 'coin',
  },
  {
    id: 'g-tarot',
    name: '翻開塔羅牌',
    en: 'showing a tarot card',
    group: 'item',
    note: '大拇指在牌面、食指與中指在背面，用指腹夾住下緣，不要擋到圖。',
    base: 'palm',
    lean: [-42, 0, 0],
    f: [
      [30, 28, 10, 1],
      [32, 30, 12, 0],
      [46, 50, 24],
      [52, 54, 26, -4],
      [14, 10, 12, -8, 54],
    ],
    to: { 0: [141, 27, -40], 1: [142, 7, -41], 4: [122, 17, -44] },
    props: [{ kind: '#tarot:2.4', p: [163, 16, -84], turn: [-55, 0, -90] }],
    act: (u) => ({ turn: [0, Math.sin(u * Math.PI * 2) * 14, 0] }),
    view: [-14, 6],
  },
  {
    id: 'g-torch',
    name: '舉火把',
    en: 'holding up a torch',
    group: 'item',
    note: '握在柄的下段，手舉過頭時手腕往後折一點，火離臉遠一點。',
    base: 'side',
    f: heldFist,
    close: true,
    props: [w('torch', 14, 30)],
    view: [25, 4],
  },
  {
    id: 'g-lantern',
    name: '提燈照路',
    en: 'holding up a lantern by its handle',
    group: 'item',
    note: '四指勾住提把，大拇指扣在旁邊，燈自然垂在手的下面。',
    base: 'down',
    f: heldFist,
    close: true,
    props: [{ kind: 'case:lantern', p: [97, 0, -28] }],
    act: swing(5),
    view: [28, 8],
  },
  {
    id: 'g-potion',
    name: '搖藥水瓶',
    en: 'holding a potion bottle',
    group: 'item',
    note: '手指圍住瓶身，大拇指在另一邊，瓶口露在上面。',
    base: 'side',
    f: AROUND,
    close: true,
    props: [{ kind: '#potion:33', p: [94, 0, -49] }],
    act: swing(12),
    view: [160, 8],
  },
  {
    id: 'g-vial',
    name: '捏著試管',
    en: 'holding up a glass vial',
    group: 'item',
    note: '大拇指、食指、中指捏住上半段，對著光看裡面的顏色。',
    base: 'side',
    f: [
      [44, 40, 18, 2],
      [46, 42, 18],
      [56, 52, 24],
      [62, 56, 26],
      [14, 10, 12, -8, 54],
    ],
    close: [0, 1, 2, 3],
    to: { 4: [112, 20, -44] },
    props: [{ kind: '#vial:10', p: [128, 8, -42] }],
    act: swing(8),
    view: [150, 6],
  },
  {
    id: 'g-teacup',
    name: '端茶杯',
    en: 'holding a teacup by its handle',
    group: 'item',
    note: '食指穿過杯耳或捏住杯耳，大拇指壓在上面，中指托在下面。',
    base: 'side',
    lean: [0, 180, 0],
    f: [
      [50, 54, 26],
      [56, 60, 28],
      [54, 58, 28],
      [42, 46, 22, -8],
      [12, 10, 12, -8, 52],
    ],
    to: { 0: [122, 14, -46], 1: [118, -8, -46], 4: [118, 26, -52] },
    props: [{ kind: '#teacup', p: [124, 6, -52], turn: [0, 180, 0] }],
    view: [-15, 12],
  },
  {
    id: 'g-goblet',
    name: '舉酒杯',
    en: 'raising a goblet',
    group: 'item',
    note: '杯腳穿過中指與無名指之間，手掌托住杯身。',
    base: 'side',
    f: AROUND,
    close: true,
    props: [{ kind: '#goblet', p: [98, 6, -52] }],
    act: swing(6),
    view: [150, 8],
  },
  {
    id: 'g-book',
    name: '單手托書',
    en: 'supporting an open book with one hand',
    group: 'item',
    note: '大拇指與小指壓住書頁，中間三指撐在書背後面。',
    base: 'palm',
    lean: [-34, 0, 0],
    f: [
      [6, 8, 4, 8],
      [4, 8, 4, 1],
      [6, 8, 4, -6],
      [10, 10, 6, -14],
      [6, 4, 4, 4, 34],
    ],
    props: [{ kind: '#book', p: [120, 0, -30], turn: [0, 0, -90] }],
    reach: 190,
    view: [0, 24],
  },
  {
    id: 'g-scroll',
    name: '展開卷軸',
    en: 'unrolling a scroll with both hands',
    group: 'item',
    note: '兩手各握一邊的軸，大拇指壓在紙面上。',
    base: 'side',
    lean: [0, 90, 0],
    f: AROUND,
    close: true,
    props: [{ kind: '#scroll:10', p: [96, 0, -147] }],
    mirror: -147,
    reach: 260,
    view: [0, 16],
  },
  {
    id: 'g-key',
    name: '拿鑰匙開鎖',
    en: 'turning a key',
    group: 'item',
    note: '大拇指與食指側面夾住鑰匙頭，手腕扭轉。',
    base: 'side',
    f: [
      [54, 62, 28],
      [62, 70, 32],
      [66, 74, 34],
      [70, 76, 36],
      [16, 10, 12, -10, 48],
    ],
    to: { 0: [130, 22, -34], 4: [124, 30, -40] },
    props: [{ kind: '#key', p: [138, 26, -40] }],
    act: (u) => ({ turn: [Math.sin(u * Math.PI * 2) * 28, 0, 0] }),
    view: [160, 10],
  },
  {
    id: 'g-magnifier',
    name: '拿放大鏡',
    en: 'holding a magnifying glass',
    group: 'item',
    note: '握住柄，食指可以伸直頂著鏡框。',
    base: 'side',
    f: AROUND,
    close: true,
    props: [w('magnifier', 11, 6)],
    view: [20, 6],
  },
  {
    id: 'g-phone',
    name: '單手拿手機',
    en: 'holding a smartphone',
    group: 'item',
    note: '四指在背面與另一側，小指托住下緣，大拇指在螢幕上滑。',
    base: 'side',
    lean: [0, 180, -35],
    f: [
      [4, 10, 6, 4],
      [4, 10, 6, 1],
      [4, 10, 6, -3],
      [6, 12, 6, -8],
      [16, 12, 10, -8, 56],
    ],
    close: [0, 1, 2, 3],
    to: { 4: [96, 24, -37] },
    props: [{ kind: '#phone', p: [88, 14, -21], turn: [0, 0, -35] }],
    view: [0, 6],
  },
  {
    id: 'g-mic',
    name: '拿麥克風',
    en: 'holding a microphone',
    group: 'item',
    note: '握在中間，不要包住上面的網頭。',
    base: 'side',
    f: AROUND,
    close: true,
    props: [w('mic', 14, 0)],
    view: [25, 8],
  },
  {
    id: 'g-rose',
    name: '遞出玫瑰',
    en: 'offering a rose',
    group: 'item',
    note: '大拇指、食指、中指捏住花莖，避開刺，小指微微翹起。',
    base: 'side',
    f: [
      [46, 44, 18, 2],
      [50, 48, 20],
      [46, 44, 20],
      [34, 36, 18, -10],
      [14, 10, 12, -8, 54],
    ],
    to: { 0: [132, 18, -44], 1: [128, 0, -46], 4: [124, 12, -52] },
    props: [{ kind: '#rose', p: [130, 24, -50], turn: [0, 0, -14] }],
    act: swing(5),
    view: [150, 6],
  },
  {
    id: 'g-fan',
    name: '拿摺扇',
    en: 'holding an open folding fan',
    group: 'item',
    note: '大拇指壓住扇骨的一面，其他手指在另一面撐開。',
    base: 'side',
    f: [
      [50, 56, 26],
      [56, 62, 30],
      [62, 68, 32],
      [66, 72, 34],
      [14, 8, 8, -14, 42],
    ],
    to: { 0: [122, 28, -26], 4: [112, 40, -40] },
    props: [{ kind: '#fan', p: [106, 8, -34], turn: [0, 0, 6] }],
    act: swing(8),
    reach: 230,
    view: [190, 4],
  },
  {
    id: 'g-mask',
    name: '拿著面具',
    en: 'holding a mask',
    group: 'item',
    note: '大拇指在裡面、四指在外緣，露出面具的臉。',
    base: 'side',
    f: [
      [34, 30, 12, 3],
      [34, 32, 12],
      [36, 32, 12],
      [40, 34, 14],
      [12, 8, 8, -8, 46],
    ],
    props: [{ kind: '#mask', p: [196, 0, -52], turn: [0, 8, 0] }],
    reach: 260,
    view: [165, 6],
  },
  /* ---------- 手勢 ---------- */
  {
    id: 'g-fist',
    name: '握拳',
    en: 'a clenched fist',
    group: 'sign',
    note: '大拇指橫在食指與中指的中節外面，不要包在裡面。',
    base: 'side',
    f: [FIST, FIST, FIST, [86, 98, 58], [30, 46, 34, -16, 74]],
    to: { 4: [92, 8, -58] },
    view: [150, 8],
  },
  {
    id: 'g-rock',
    name: '搖滾手勢',
    en: 'the sign of the horns',
    group: 'sign',
    note: '食指與小指伸直，大拇指壓住中指與無名指。',
    base: 'back',
    f: [[2, 4, 2, 4], TUCK, TUCK, [2, 4, 2, -10], [34, 40, 30, -20, 78]],
    to: { 4: [76, -2, -44] },
    act: swing(6),
    view: [-150, 4],
  },
  {
    id: 'g-shaka',
    name: '打電話、六',
    en: 'a shaka sign',
    group: 'sign',
    note: '大拇指與小指伸直，中間三指收起來；也是中文數字的六。',
    base: 'palm',
    f: [FIST, FIST, FIST, [0, 4, 2, -20], [-14, 0, -6, 20, 0]],
    act: swing(10),
    view: [0, 4],
  },
  {
    id: 'g-finger-heart',
    name: '手指愛心',
    en: 'a finger heart',
    group: 'sign',
    note: '大拇指與食指交叉，露出的兩個指尖像愛心，其他三指收起來。',
    base: 'palm',
    lean: [0, -20, 0],
    f: [
      [56, 54, 24],
      [80, 98, 56],
      [82, 100, 58],
      [84, 100, 58],
      [18, 16, 6, -12, 50],
    ],
    to: { 0: [112, 24, -52], 4: [110, 30, -44] },
    view: [-20, 6],
  },
  {
    id: 'g-hush',
    name: '噓',
    en: 'an index finger raised for silence',
    group: 'sign',
    note: '食指豎在嘴唇前面，其他手指放鬆收起來。',
    base: 'back',
    lean: [0, -62, 0],
    f: [
      [2, 6, 4],
      [78, 92, 50],
      [80, 94, 52],
      [82, 94, 52],
      [30, 40, 30, -18, 72],
    ],
    to: { 4: [82, 4, -52] },
    view: [0, 4],
  },
  {
    id: 'g-oath',
    name: '三指立誓',
    en: 'a three-finger oath',
    group: 'sign',
    note: '中間三指併攏伸直，大拇指壓住小指。',
    base: 'palm',
    f: [
      [0, 2, 2, -3],
      [0, 2, 2, 0],
      [2, 4, 2, 3],
      [76, 82, 40, 6],
      [38, 40, 26, -18, 80],
    ],
    to: { 3: [66, -10, -46], 4: [66, -8, -56] },
    view: [0, 4],
  },
  {
    id: 'g-vulcan',
    name: '分開的四指',
    en: 'a split-finger salute',
    group: 'sign',
    note: '食指中指一組、無名指小指一組，中間分開。',
    base: 'palm',
    f: [
      [0, 3, 2, 4],
      [0, 3, 2, 10],
      [0, 3, 2, -8],
      [0, 3, 2, -2],
      [-8, 0, 0, 10, 0],
    ],
    view: [0, 4],
  },
  {
    id: 'g-cat',
    name: '貓掌',
    en: 'a playful cat paw',
    group: 'sign',
    note: '手腕往前垂，手指從中節開始彎，指尖不碰到掌心。',
    base: 'palm',
    wrist: [40, 0, 0],
    f: [
      [28, 84, 44],
      [28, 86, 46],
      [28, 86, 46],
      [30, 84, 44],
      [12, 30, 30, -20, 40],
    ],
    act: swing(7),
    view: [-24, 4],
  },
  {
    id: 'g-three',
    name: '比三',
    en: 'holding up three fingers',
    group: 'sign',
    note: '食指、中指、無名指伸直，大拇指壓住小指。',
    base: 'palm',
    f: [
      [0, 3, 2, 8],
      [0, 3, 2, 0],
      [0, 3, 2, -8],
      [78, 82, 40, 6],
      [38, 40, 26, -18, 80],
    ],
    to: { 3: [66, -10, -46], 4: [66, -8, -56] },
    view: [0, 4],
  },
  {
    id: 'g-four',
    name: '比四',
    en: 'holding up four fingers',
    group: 'sign',
    note: '四指張開，大拇指收進掌心。',
    base: 'palm',
    f: [
      [0, 3, 2, 8],
      [0, 3, 2, 1],
      [0, 3, 2, -6],
      [0, 3, 2, -13],
      [44, 34, 20, -14, 70],
    ],
    view: [0, 4],
  },
  {
    id: 'g-seven',
    name: '數字七',
    en: 'the Chinese hand sign for seven',
    group: 'sign',
    note: '大拇指、食指、中指的指尖捏在一起，另外兩指收起來。',
    base: 'side',
    f: [
      [52, 30, 8],
      [54, 30, 8],
      [80, 98, 56],
      [82, 98, 56],
      [18, 10, 12, -8, 58],
    ],
    to: { 0: [134, 16, -56], 1: [132, 2, -56], 4: [124, 10, -62] },
    view: [160, 8],
  },
  {
    id: 'g-eight',
    name: '數字八',
    en: 'an L-shaped hand sign',
    group: 'sign',
    note: '大拇指與食指張成直角；也可以當作比手槍。',
    base: 'side',
    f: [[0, 3, 2], FIST, FIST, FIST, [-22, 0, -8, 26, 0]],
    view: [150, 6],
  },
  {
    id: 'g-nine',
    name: '數字九',
    en: 'a hooked index finger',
    group: 'sign',
    note: '食指彎成鉤子，其他手指收起來。',
    base: 'palm',
    f: [[8, 92, 44], FIST, FIST, FIST, [30, 44, 32, -16, 74]],
    to: { 4: [88, 0, -56] },
    view: [-30, 4],
  },
  {
    id: 'g-reach',
    name: '伸手求救',
    en: 'reaching out for help',
    group: 'sign',
    note: '手臂伸直、指尖張開用力往前，中指最前面。',
    base: 'side',
    lean: [30, 0, 14],
    f: [
      [-4, 10, 6, 10],
      [4, 14, 8, 1],
      [8, 18, 10, -7],
      [10, 18, 10, -16],
      [-10, 4, 0, 14, 8],
    ],
    act: (u) => ({ p: [Math.sin(u * Math.PI * 2) * 12, 0, 0] }),
    view: [25, 6],
  },
  /* ---------- 兩隻手 ---------- */
  {
    id: 'g-pray',
    name: '合掌祈禱',
    en: 'hands pressed together in prayer',
    group: 'both',
    note: '手掌與手指都貼在一起，掌心中間留一點空。',
    base: 'pray',
    f: [
      [-2, 2, 2, -3],
      [-2, 2, 2],
      [-2, 2, 2, 3],
      [-2, 2, 2, 7],
      [6, 2, 2, -36, 18],
    ],
    mirror: -17,
    view: [24, 6],
  },
  {
    id: 'g-clasp',
    name: '按指節',
    en: 'cracking the knuckles',
    group: 'both',
    note: '一手握拳，另一手的掌心包住拳面，手指從上面扣下來用力壓。',
    base: 'side',
    f: [FIST, FIST, FIST, [86, 98, 58], [30, 46, 34, -16, 74]],
    to: { 4: [92, 8, -58] },
    other: {
      p: [122, -62, -30],
      q: rot(0, -90, 0).multiply(rot(0, 0, 90)),
      f: [
        [62, 44, 20, -2],
        [62, 46, 20],
        [62, 46, 20, 2],
        [60, 44, 20, 5],
        [26, 24, 16, -12, 40],
      ],
    },
    act: (u) => ({ p: [Math.sin(u * Math.PI * 4) * 4, 0, 0] }),
    view: [30, 14],
  },
  {
    id: 'g-salute',
    name: '抱拳',
    en: 'a fist-and-palm salute',
    group: 'both',
    note: '右手握拳，左手張開蓋在拳面上，兩隻大拇指都朝向自己。',
    base: 'side',
    f: [FIST, FIST, FIST, [86, 98, 58], [30, 46, 34, -16, 74]],
    to: { 4: [92, 8, -58] },
    other: {
      p: [126, -72, -30],
      q: rot(0, -90, 0).multiply(rot(0, 0, 90)),
      f: [
        [8, 14, 8, -2],
        [8, 14, 8],
        [8, 14, 8, 2],
        [8, 14, 8, 5],
        [10, 10, 8, -20, 20],
      ],
    },
    view: [40, 10],
  },
  {
    id: 'g-heart',
    name: '兩手比心',
    en: 'making a heart with both hands',
    group: 'both',
    note: '食指彎成上緣的兩個圓，指尖往下碰在一起；大拇指往下碰在一起，是愛心的尖端。',
    base: 'pray',
    f: [
      [20, 86, 60, -3],
      [36, 74, 40, -2],
      [40, 74, 40],
      [44, 72, 40],
      [10, 0, 0, 34, 34],
    ],
    to: { 0: [122, 24, -57], 4: [8, 34, -58] },
    mirror: -61,
    view: [0, 6],
  },
  {
    id: 'g-cup',
    name: '雙手捧著',
    en: 'cupped hands',
    group: 'both',
    note: '兩手的小指側靠在一起，手指微微彎，像一個碗。',
    base: 'up',
    lean: [0, 90, 0],
    f: [
      [24, 24, 14, 0],
      [28, 28, 16],
      [32, 30, 16],
      [36, 30, 16, 2],
      [4, 10, 10, -14, 26],
    ],
    mirror: -39,
    view: [0, 48],
  },
  {
    id: 'g-frame',
    name: '手指取景框',
    en: 'framing a shot with both hands',
    group: 'both',
    note: '兩手比八，一隻手背朝前、一隻掌心朝前，拼成長方形。',
    base: 'side',
    f: [[0, 2, 2], FIST, FIST, FIST, [-24, 0, -8, 24, 0]],
    other: {
      p: [215, 172, 0],
      q: rot(0, 0, 180),
      f: [[0, 2, 2], FIST, FIST, FIST, [-24, 0, -8, 24, 0]],
    },
    view: [0, 4],
  },
  {
    id: 'g-shake',
    name: '握手',
    en: 'a handshake',
    group: 'both',
    note: '兩個人都用右手：虎口對虎口，四指包住對方的手，大拇指蓋在手背上。',
    base: 'side',
    f: [
      [34, 40, 20, 2],
      [36, 42, 20],
      [38, 44, 22],
      [40, 44, 22],
      [6, 10, 12, -14, 40],
    ],
    other: {
      side: 'r',
      p: [152, 0, -36],
      q: rot(0, 180, 0),
      f: [
        [34, 40, 20, 2],
        [36, 42, 20],
        [38, 44, 22],
        [40, 44, 22],
        [6, 10, 12, -14, 40],
      ],
    },
    act: (u) => ({ p: [0, Math.sin(u * Math.PI * 4) * 9, 0] }),
    view: [18, 14],
  },
  {
    id: 'g-hold-hands',
    name: '牽手',
    en: 'two people holding hands',
    group: 'both',
    note: '兩個人掌心相對，四指繞過對方的手背邊緣，大拇指搭在上面。',
    base: 'back',
    lean: [0, 0, 180],
    f: [
      [52, 40, 18, 2],
      [54, 42, 18],
      [56, 44, 20],
      [58, 44, 20],
      [10, 14, 14, -8, 46],
    ],
    other: {
      p: [-6, 0, -38],
      q: rot(0, 0, 0),
      f: [
        [52, 40, 18, 2],
        [54, 42, 18],
        [56, 44, 20],
        [58, 44, 20],
        [10, 14, 14, -8, 46],
      ],
    },
    view: [40, 4],
  },
  {
    id: 'g-promise',
    name: '打勾勾',
    en: 'a pinky promise',
    group: 'both',
    note: '兩隻小指互相勾住，其他手指收起來。',
    base: 'side',
    lean: [180, 0, 0],
    f: [FIST, FIST, FIST, [30, 86, 40, -8], [30, 44, 32, -16, 74]],
    to: { 4: [92, 8, -56] },
    other: {
      side: 'r',
      p: [210, 0, -34],
      q: rot(0, 180, 0),
      f: [FIST, FIST, FIST, [30, 86, 40, -8], [30, 44, 32, -16, 74]],
      to: { 4: [92, 8, -56] },
    },
    view: [0, 10],
  },
];
export const gestureOf = (id: string): Gesture | undefined => GESTURES.find((g) => g.id === id);

/* ---------- 擺成一格 ---------- */

const CENTER = new Vector3(70, 0, 0);
/** 手附近的三角形；move：從主角的手掌座標換到這隻手自己的座標（右手的寫法） */
function trisOf(props: readonly Hold[], move: (p: Vector3) => Vector3 = (p) => p): Triangle[] {
  const out: Triangle[] = [];
  const palm = new Vector3(100, 0, -30);
  const near = new Vector3();
  for (const h of props) {
    const q = rot(...(h.turn ?? [0, 0, 0]));
    for (const { geometry } of propPieces(h.kind)) {
      const v = geometry.attributes.position!;
      const idx = geometry.index;
      const at = (i: number) =>
        move(
          new Vector3()
            .fromBufferAttribute(v, idx ? idx.getX(i) : i)
            .applyQuaternion(q)
            .add(vec(h.p)),
        );
      const n = idx ? idx.count : v.count;
      for (let i = 0; i < n; i += 3) {
        const t = new Triangle(at(i), at(i + 1), at(i + 2));
        if (t.closestPointToPoint(palm, near).distanceTo(palm) < 115) out.push(t);
      }
      geometry.dispose();
    }
  }
  return out;
}
type Joints = Quaternion[];
const bent = (b: readonly Bend[]): Joints => b.flatMap((v, i) => bendJoints(i, v));
function solved(p: Pose, close: true | readonly number[] | undefined, tris: Triangle[]): Bend[] {
  return p.f.map((d, i) => {
    let b = bendOf(d);
    if (close === true || close?.includes(i)) b = closeOn(i, b, bendOf(SHUT[i]!), tris, 0.4);
    const to = p.to?.[i as 0];
    return to ? touch(i, b, vec(to)) : b;
  });
}
interface Built {
  /** 每隻手：平常、擺好、換成的樣子 */
  sets: { from: Joints; at: Joints; after?: Joints }[];
}
const built = new Map<string, Built>();
function build(g: Gesture): Built {
  const had = built.get(g.id);
  if (had) return had;
  const tris = g.close ? trisOf(g.props ?? []) : [];
  const holds = !!g.close;
  const from = bent((holds ? AROUND : RELAX).map(bendOf));
  const at = bent(solved(g, g.close, tris));
  const sets: Built['sets'] = [
    {
      from: g.props?.length && !holds ? at.map((q, i) => q.clone().slerp(from[i]!, 0.25)) : from,
      at,
      ...(g.after ? { after: bent(solved(g.after, undefined, [])) } : {}),
    },
  ];
  const o = g.other;
  if (o) {
    const inv = o.q.clone().invert();
    const flip = o.side === 'r' ? 1 : -1;
    const own = o.close
      ? trisOf(g.props ?? [], (p) => {
          p.sub(vec(o.p)).applyQuaternion(inv);
          return p.setZ(p.z * flip);
        })
      : [];
    sets.push({
      from: bent((o.close ? AROUND : RELAX).map(bendOf)),
      at: bent(solved(o, o.close, own)),
    });
  }
  const out = { sets };
  built.set(g.id, out);
  return out;
}
const ease = (v: number) => {
  const u = Math.max(0, Math.min(1, v));
  return u * u * (3 - 2 * u);
};
export const secondsOf = (g: Gesture): number => g.seconds ?? 2.8;
/** 擺好的那一刻（秒） */
export const bestOf = (g: Gesture): number => secondsOf(g) * 0.42;

/** 手勢在第幾秒的樣子：放鬆 → 擺好 → 停一下（帶一點動作）→ 放鬆 */
export function gestureAt(g: Gesture, seconds: number): Frame {
  const t = Math.max(0, Math.min(1, seconds / secondsOf(g)));
  const k = ease(t / 0.32) * (1 - ease((t - 0.8) / 0.2));
  const act = ease((t - 0.3) / 0.1) * (1 - ease((t - 0.78) / 0.06));
  const go = g.act?.(Math.max(0, Math.min(1, (t - 0.42) / 0.36)));
  const { sets } = build(g);
  const mix = (s: Built['sets'][number]) => {
    const then = s.after ? ease((t - 0.485) / 0.03) : 0;
    return s.at.map((q, i) => {
      const goal = s.after ? q.clone().slerp(s.after[i]!, then) : q;
      return s.from[i]!.clone().slerp(goal, k);
    });
  };
  const base = rot(...(g.lean ?? [0, 0, 0])).multiply(BASES[g.base].clone());
  const root = go?.turn
    ? new Quaternion().slerp(rot(...go.turn), act).multiply(base)
    : base.clone();
  const p = CENTER.clone().applyQuaternion(root).negate();
  if (go?.p) p.addScaledVector(vec(go.p), act);
  const lead: HandPose = { side: 'r', p, q: root, fore: foreOf(g.wrist), joints: mix(sets[0]!) };
  const hands = [lead];
  if (g.mirror !== undefined) hands.push(mirrorHand(lead, g.mirror));
  else if (g.other)
    hands.push({
      side: g.other.side ?? 'l',
      p: vec(g.other.p).applyQuaternion(root).add(p),
      q: root.clone().multiply(g.other.q),
      fore: foreOf(g.other.wrist),
      joints: mix(sets[1]!),
    });
  const props: PropPose[] = (g.props ?? []).map((h) => ({
    kind: h.kind,
    p: vec(h.p).applyQuaternion(root).add(p),
    q: root.clone().multiply(rot(...(h.turn ?? [0, 0, 0]))),
  }));
  const f = { hands, props };
  if (g.play === 'dice') rollDice(f, t);
  if (g.play === 'coin') flipCoin(f, t);
  return f;
}
/** 骰子在哪裡離手（0～1）、桌面多低（mm） */
const LET_GO = 0.5;
const TABLE = -150;
/** 三顆骰子落在桌上的哪裡、哪一面朝上 */
const LAND: readonly { x: number; z: number; q: Quaternion }[] = [
  { x: 176, z: 6, q: rot(0, 24, 0) },
  { x: 132, z: 52, q: rot(90, -31, 0) },
  { x: 108, z: -34, q: rot(0, 58, 90) },
];
function rollDice(f: Frame, t: number): void {
  const [h] = f.hands as [HandPose];
  const shake = ease(t / 0.12) * (1 - ease((t - 0.36) / 0.06));
  const back = 1 - ease((t - 0.82) / 0.18);
  const toss = ease((t - 0.4) / 0.14) * back;
  const s = Math.sin(t * Math.PI * 2 * 11) * shake;
  const lift = new Vector3(26 * toss, 16 * s + 14 * Math.sin(toss * Math.PI), 0);
  const q = rot(-74 * toss, 0, 10 * s - 16 * toss);
  h.p.applyQuaternion(q).add(lift);
  h.q.premultiply(q);
  h.fore = rot(6 * s, 8 * s, 0);
  /* 放手：手指往外彈開 */
  const open = ease((t - LET_GO + 0.05) / 0.07) * back;
  const wide = bent(THROWN.map(bendOf));
  const fist = bent(gestureOf('g-dice')!.f.map(bendOf));
  h.joints = fist.map((v, i) => v.clone().slerp(wide[i]!, open));
  const spots: V[] = [
    [92, 12, -30],
    [84, -8, -32],
    [98, -22, -30],
  ];
  LAND.forEach((to, i) => {
    const from = vec(spots[i]!).applyQuaternion(h.q).add(h.p);
    const u = (t - LET_GO - i * 0.012) / 0.17;
    const p = from.clone();
    const turn = rot(i * 40 + s * 40, i * 70, 30 + s * 60);
    if (u > 0) {
      const v = Math.min(1, u);
      p.lerp(new Vector3(to.x, TABLE + 9, to.z), v);
      p.y +=
        Math.sin(Math.PI * v) * 22 * (1 - v) +
        Math.abs(Math.sin(Math.min(1, Math.max(0, u - 1) / 0.6) * Math.PI)) * 10;
      turn.premultiply(rot(-v * 240, 0, -v * 300)).slerp(to.q, ease((u - 0.5) / 0.9));
    }
    f.props.push({ kind: '#die:9.5', p, q: turn });
  });
  f.props.push({ kind: 'pad:table', p: new Vector3(120, TABLE - 7, 0), q: rot(-90) });
}
const THROWN: Five = [
  [4, 14, 8, 8],
  [4, 14, 8, 1],
  [6, 16, 8, -6],
  [8, 16, 8, -13],
  [-4, 6, 6, 8, 22],
];
function flipCoin(f: Frame, t: number): void {
  const [h] = f.hands as [HandPose];
  const rest = new Vector3(104, 45, -26).applyQuaternion(h.q).add(h.p);
  const u = (t - 0.5) / 0.26;
  if (u > 0 && u < 1) rest.y += 4 * 150 * u * (1 - u);
  const spin = u > 0 && u < 1 ? u * 360 * 5 : 0;
  f.props.push({ kind: 'token:coin', p: rest, q: rot(0, 20, spin) });
}
const foreOf = (v: V = [0, 0, 0]): Quaternion => wristTurn(v);

const turnX = new Quaternion(1, 0, 0, 0);
const turnZ = new Quaternion(0, 0, 1, 0);
const flipWorld = (q: Quaternion) => turnX.clone().multiply(q).multiply(turnZ);
/** 照鏡子（鏡面是 x＝c）的另一隻手 */
export const mirrorHand = (h: HandPose, c = 0): HandPose => ({
  side: h.side === 'r' ? 'l' : 'r',
  p: new Vector3(2 * c - h.p.x, h.p.y, h.p.z),
  q: flipWorld(h.q),
  fore: h.fore,
  joints: h.joints,
});
/** 整個畫面左右相反 */
export const mirrorFrame = (f: Frame): Frame => ({
  ...f,
  hands: f.hands.map((h) => mirrorHand(h)),
  props: f.props.map((v) => ({ ...v, p: new Vector3(-v.p.x, v.p.y, v.p.z), q: flipWorld(v.q) })),
});

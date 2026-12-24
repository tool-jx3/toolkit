/** 皺褶練習（規格 4.2）：沒有人的幾種布，看得清楚一種褶子是怎麼來的。世界座標，公分。純計算。 */
import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import {
  type Block,
  blockOf,
  type Cloth,
  cutFlat,
  type FabricId,
  latheOf,
  type Mover,
  type P2,
  type P3,
  type Pin,
  POSE_SIZE,
  Sewing,
  type Side,
} from '@/core/cloth';
import { sceneryParts } from '@/core/doll/props';
import { splitParts } from './split';

/** 會動或不動的一節：位置與方向 */
export interface Spot {
  p: P3;
  /** 角度（度），照 x、y、z 的順序 */
  turn: P3;
}
export interface Solid {
  geometry: BufferGeometry;
  /** 跟著第幾節 */
  bone: number;
  /** 圓的用橫切面、方的用平面 */
  shape: 'round' | 'block';
}
export interface Built {
  cloth: Cloth;
  pins: Pin[];
  solids: Solid[];
  floor: number | null;
}
export interface Scene {
  id: string;
  name: string;
  en: string;
  /** 這種褶子怎麼看 */
  about: string;
  group: 'fold' | 'thing';
  fabric: FabricId;
  yaw: number;
  pitch: number;
  /** 要有風才看得出來：從左邊吹、多強（0～100） */
  wind?: number;
  build: (step: number, size: number) => Built;
  /** 每一節在 t 秒時在哪裡；沒寫的是不動 */
  bones: (t: number) => Spot[];
}

const STILL: P3 = [0, 0, 0];
const fixed = (): Spot[] => [{ p: STILL, turn: STILL }];
const ease = (t: number, from: number, long: number): number => {
  const k = Math.min(1, Math.max(0, (t - from) / long));
  return k * k * (3 - 2 * k);
};

/** 一塊長方形的布 */
function sheet(w: number, h: number, step: number, place: (u: number, v: number) => P3): Cloth {
  const line = (...p: P2[]) => p;
  const sides: Side[] = [
    { name: 'low', points: line([-w / 2, -h / 2], [w / 2, -h / 2]) },
    { name: 'right', points: line([w / 2, -h / 2], [w / 2, h / 2]) },
    { name: 'top', points: line([w / 2, h / 2], [-w / 2, h / 2]) },
    { name: 'left', points: line([-w / 2, h / 2], [-w / 2, -h / 2]) },
  ];
  const sew = new Sewing();
  sew.add(cutFlat(sides, step), { place, face: 1 });
  return sew.finish();
}
/** 捲成一圈的布（袖子、褲管） */
function tube(round: number, h: number, step: number, place: (a: number, v: number) => P3): Cloth {
  const line = (...p: P2[]) => p;
  const sides: Side[] = [
    { name: 'low', points: line([0, 0], [round, 0]) },
    { name: 'right', points: line([round, 0], [round, h]) },
    { name: 'top', points: line([round, h], [0, h]) },
    { name: 'left', points: line([0, h], [0, 0]) },
  ];
  const sew = new Sewing();
  const id = sew.add(cutFlat(sides, step), {
    face: 1,
    place: (u, v) => place((u / round) * Math.PI * 2, v),
  });
  sew.sew(sew.side(id, 'left'), sew.side(id, 'right'), true);
  return sew.finish();
}
const at = (c: Cloth, i: number): P3 => [c.rest[i * 3]!, c.rest[i * 3 + 1]!, c.rest[i * 3 + 2]!];
/** 釘在某一節上（照現在的位置，扣掉那一節一開始在哪裡） */
const pin = (c: Cloth, i: number, bone: number, from: Spot, hold = 1): Pin => {
  const q = quat(from.turn).invert();
  const v = new Vector3(...at(c, i)).sub(new Vector3(...from.p)).applyQuaternion(q);
  return { i, bone, at: [v.x, v.y, v.z], hold };
};
const DEG = Math.PI / 180;
export const quat = (t: P3): Quaternion =>
  new Quaternion().setFromEuler(new Euler(t[0] * DEG, t[1] * DEG, t[2] * DEG));
/** 布上最靠近紙型某一點的點 */
const nearest = (c: Cloth, u: number, v: number): number => {
  let best = 0;
  let near = Infinity;
  for (let k = 0; k < c.tris.length; k++) {
    const d = Math.hypot(c.uv[k * 2]! - u, c.uv[k * 2 + 1]! - v);
    if (d < near) {
      near = d;
      best = c.tris[k]!;
    }
  }
  return best;
};
/** 縮到這麼寬時，多出來的布前後彎：回傳彎多深 */
const wave = (k: number, waves: number, deep: number): number =>
  Math.sin(k * Math.PI * 2 * waves) * deep;

const rod = (r: number, long: number): BufferGeometry => new CylinderGeometry(r, r, long, 28, 24);

/* ---------- 七種基本的褶子 ---------- */

const pipe: Scene = {
  id: 'pipe',
  name: '管狀褶',
  en: 'pipe folds hanging straight from a gathered edge',
  about: '上面縮起來、下面沒有拉住：布變成一根一根直直的管子，越往下越寬。窗簾、長裙、披風都是。',
  group: 'fold',
  fabric: 'cotton',
  yaw: 20,
  pitch: 4,
  bones: fixed,
  build: (step, size) => {
    const w = 130 * size;
    const cloth = sheet(w, 96, step, (u, v) => {
      const k = u / w;
      return [k * 62, 66 + v, wave(k + 0.5, 6, 5.5) * (1 + (48 - v) / 200)];
    });
    return {
      cloth,
      pins: [...new Set(cloth.sides[0]!.top!)].map((i) => pin(cloth, i, 0, fixed()[0]!)),
      solids: [],
      floor: 0,
    };
  },
};
const diaper: Scene = {
  id: 'diaper',
  name: '垂墜褶',
  en: 'diaper folds sagging between two points',
  about: '兩個點撐住、中間垂下來：一層一層的 U 形，越下面越開。領巾、斗篷的胸前、抱著的布都是。',
  group: 'fold',
  fabric: 'silk',
  yaw: 12,
  pitch: 4,
  bones: (t) => {
    const k = ease(t, 0.2, 1.4);
    return [
      { p: [-46 + 20 * k, 112, 0], turn: STILL },
      { p: [46 - 20 * k, 112, 0], turn: STILL },
    ];
  },
  build: (step, size) => {
    const w = 92;
    const cloth = sheet(w, 84 * size, step, (u, v) => [
      u,
      112 + v - 42 * size,
      0.4 * Math.sin(u * 0.2),
    ]);
    const spots = diaper.bones(0);
    const h = 42 * size;
    const pins = [-1, 1].flatMap((s, bone) =>
      [0, 3, 6].map((d) => pin(cloth, nearest(cloth, s * (w / 2 - d), h), bone, spots[bone]!)),
    );
    return { cloth, pins, solids: [], floor: null };
  },
};
const zigzag: Scene = {
  id: 'zigzag',
  name: '之字褶',
  en: 'zigzag folds stacking up on a tube',
  about: '布比裡面的東西長，往下擠在一起：左右交錯，像閃電。褲腳堆在鞋上、推上去的袖子都是。',
  group: 'fold',
  fabric: 'denim',
  yaw: 25,
  pitch: 4,
  bones: (t) => [
    { p: [0, 52, 0], turn: STILL },
    { p: [0, 118 - 44 * ease(t, 0.3, 1.6), 0], turn: STILL },
  ],
  build: (step, size) => {
    const long = 104 * (0.7 + 0.3 * size);
    const cloth = tube(62, long, step, (a, v) => [
      Math.sin(a) * 9.9,
      v + 119 - long,
      Math.cos(a) * 9.9,
    ]);
    const spots = zigzag.bones(0);
    return {
      cloth,
      pins: [...new Set(cloth.sides[0]!.top!)].map((i) => pin(cloth, i, 1, spots[1]!)),
      solids: [{ geometry: rod(7.2, 104), bone: 0, shape: 'round' }],
      floor: 0,
    };
  },
};
const spiral: Scene = {
  id: 'spiral',
  name: '螺旋褶',
  en: 'spiral folds wrapping around a tube',
  about: '圍著圓柱，兩頭轉的方向不一樣：褶子斜斜繞過去。扭腰時的上衣、手臂轉動時的袖子都是。',
  group: 'fold',
  fabric: 'cotton',
  yaw: 25,
  pitch: 4,
  bones: (t) => [
    { p: [0, 60, 0], turn: STILL },
    { p: [0, 106 - 9 * ease(t, 0.3, 1.4), 0], turn: [0, 125 * ease(t, 0.3, 1.8), 0] },
    { p: [0, 14, 0], turn: STILL },
  ],
  build: (step, size) => {
    const cloth = tube(74 * (0.6 + 0.4 * size), 92, step, (a, v) => {
      const r = (74 * (0.6 + 0.4 * size)) / (Math.PI * 2);
      return [Math.sin(a) * r, v + 14, Math.cos(a) * r];
    });
    const spots = spiral.bones(0);
    const ends = (name: string, bone: number) =>
      [...new Set(cloth.sides[0]![name]!)].map((i) => pin(cloth, i, bone, spots[bone]!));
    return {
      cloth,
      pins: [...ends('top', 1), ...ends('low', 2)],
      solids: [{ geometry: rod(9, 120), bone: 0, shape: 'round' }],
      floor: null,
    };
  },
};
const ELBOW: P3 = [0, 62, -4];
const halflock: Scene = {
  id: 'halflock',
  name: '半鎖褶',
  en: 'half-lock folds inside a bent joint',
  about: '管子突然轉彎：彎的內側布卡在一起，往外散開。手肘、膝蓋後面、坐下時的大腿根都是。',
  group: 'fold',
  fabric: 'cotton',
  yaw: 70,
  pitch: 4,
  bones: (t) => [
    { p: ELBOW, turn: STILL },
    { p: ELBOW, turn: [-112 * ease(t, 0.3, 1.8), 0, 0] },
  ],
  build: (step, size) => {
    const r = 8 + 2.4 * size;
    const cloth = tube(Math.PI * 2 * r, 88, step, (a, v) => [
      Math.sin(a) * r,
      v + 18,
      ELBOW[2] + Math.cos(a) * r,
    ]);
    const spots = halflock.bones(0);
    const upper = rod(6.6, 52).translate(0, 26, 0);
    const lower = rod(6, 56).translate(0, -28, 0);
    const ball = new SphereGeometry(6.7, 24, 18);
    return {
      cloth,
      pins: [
        ...[...new Set(cloth.sides[0]!.top!)].map((i) => pin(cloth, i, 0, spots[0]!)),
        ...[...new Set(cloth.sides[0]!.low!)].map((i) => pin(cloth, i, 1, spots[1]!, 0.05)),
      ],
      solids: [
        { geometry: upper, bone: 0, shape: 'round' },
        { geometry: ball, bone: 0, shape: 'round' },
        { geometry: lower, bone: 1, shape: 'round' },
      ],
      floor: null,
    };
  },
};
const drop: Scene = {
  id: 'drop',
  name: '落褶',
  en: 'drop folds falling from a single point',
  about: '只有一個點拉住：褶子從那一點往下散開，邊緣像波浪。掛在鉤子上的布、手抓起來的裙子都是。',
  group: 'fold',
  fabric: 'cotton',
  yaw: 20,
  pitch: 4,
  bones: (t) => [{ p: [0, 76 + 40 * ease(t, 0, 1.3), 0], turn: STILL }],
  build: (step, size) => {
    const w = 92 * size;
    const cloth = sheet(w, w, step, (u, v) => {
      const r = Math.hypot(u, v);
      const a = Math.atan2(u, v);
      return [
        Math.sin(a) * r * 0.72,
        77 - r * 0.66 + Math.sin(a * 6) * r * 0.04,
        Math.cos(a) * r * 0.72,
      ];
    });
    const spot = drop.bones(0)[0]!;
    const mid = nearest(cloth, 0, 0);
    const pins: Pin[] = [];
    for (let i = 0; i < cloth.rest.length / 3; i++) {
      const [x, y, z] = at(cloth, i);
      const [cx, cy, cz] = at(cloth, mid);
      if (Math.hypot(x - cx, y - cy, z - cz) < 2.6) pins.push(pin(cloth, i, 0, spot));
    }
    return { cloth, pins, solids: [], floor: 0 };
  },
};
const heap: Scene = {
  id: 'heap',
  name: '靜止褶',
  en: 'inert folds of cloth lying in a heap on the floor',
  about: '沒有人拉住，堆在地上：褶子沒有固定的方向，邊緣貼著地。脫下來的衣服、長裙的裙襬都是。',
  group: 'fold',
  fabric: 'cotton',
  yaw: 25,
  pitch: 28,
  bones: (t) => [{ p: [0, 80 - 79 * ease(t, 0.7, 1.1), 0], turn: STILL }],
  build: (step, size) => {
    const w = 96 * size;
    const cloth = sheet(w, w, step, (u, v) => {
      const r = Math.hypot(u, v);
      const a = Math.atan2(u, v);
      return [
        Math.sin(a) * r * 0.6,
        81 - r * 0.76 + Math.sin(a * 5) * r * 0.05,
        Math.cos(a) * r * 0.6,
      ];
    });
    const spot = heap.bones(0)[0]!;
    return { cloth, pins: [pin(cloth, nearest(cloth, 0, 0), 0, spot, 0.35)], solids: [], floor: 0 };
  },
};

/* ---------- 蓋著、掛著的東西 ---------- */

/** 從上面平平地蓋下來 */
const cover =
  (top: number, side: (size: number) => number, solids: () => Solid[]) =>
  (step: number, size: number): Built => ({
    cloth: sheet(side(size), side(size), step, (u, v) => [
      u,
      top + 1.2 + 0.3 * Math.sin(u * 0.13 + v * 0.07),
      -v,
    ]),
    pins: [],
    solids: solids(),
    floor: 0,
  });
const table: Scene = {
  id: 'table',
  name: '桌巾',
  en: 'tablecloth draped over a round table',
  about: '桌面平平的，過了桌邊才開始垂：圓桌會垂出一圈管狀褶。',
  group: 'thing',
  fabric: 'linen',
  yaw: 25,
  pitch: 16,
  bones: () => [{ p: [0, 58, 0], turn: STILL }],
  build: cover(
    60,
    (s) => 112 * s,
    () => [
      { geometry: new CylinderGeometry(34, 34, 4, 32, 1), bone: 0, shape: 'block' },
      { geometry: rod(4, 54).translate(0, -29, 0), bone: 0, shape: 'round' },
    ],
  ),
};
const ball: Scene = {
  id: 'ball',
  name: '蓋在球上',
  en: 'cloth draped over a sphere',
  about: '球面上布貼著，離開球以後才有褶子。頭巾、幽靈裝、膝蓋上的裙子都像這樣。',
  group: 'thing',
  fabric: 'silk',
  yaw: 25,
  pitch: 10,
  bones: () => [{ p: [0, 52, 0], turn: STILL }],
  build: cover(
    74,
    (s) => 118 * s,
    () => [{ geometry: new SphereGeometry(21, 40, 30), bone: 0, shape: 'round' }],
  ),
};
const box: Scene = {
  id: 'box',
  name: '蓋在箱子上',
  en: 'cloth draped over a box',
  about: '四個角會尖尖地往外撐，兩個角中間是平的。',
  group: 'thing',
  fabric: 'cotton',
  yaw: 32,
  pitch: 16,
  bones: () => [{ p: [0, 27, 0], turn: STILL }],
  build: cover(
    54,
    (s) => 122 * s,
    () => [{ geometry: new BoxGeometry(48, 54, 40), bone: 0, shape: 'block' }],
  ),
};
const chair: Scene = {
  id: 'chair',
  name: '蓋在椅子上',
  en: 'dust sheet draped over a chair',
  about: '椅背、椅面高度不同，布在中間拉出斜的褶子。',
  group: 'thing',
  fabric: 'linen',
  yaw: 35,
  pitch: 14,
  bones: fixed,
  build: (step, size) => ({
    ...cover(
      100,
      (s) => 150 * s,
      () =>
        sceneryParts('chair').flatMap((p) =>
          splitParts(p.geometry).map((geometry) => ({
            geometry,
            bone: 0,
            shape: 'block' as const,
          })),
        ),
    )(step * 1.15, size),
  }),
};
const bar: Scene = {
  id: 'bar',
  name: '掛在桿子上',
  en: 'cloth hung over a horizontal bar',
  about: '布跨過桿子，兩邊往下垂。毛巾、曬衣服、披在手臂上的外套都是。',
  group: 'thing',
  fabric: 'cotton',
  yaw: 32,
  pitch: 6,
  bones: () => [{ p: [0, 96, 0], turn: [0, 0, 90] }],
  build: (step, size) => ({
    cloth: sheet(78 * size, 112, step, (u, v) => [
      u * 0.74,
      100.5 + 1.6 * Math.sin(u * 0.42),
      -v + 9,
    ]),
    pins: [],
    solids: [{ geometry: rod(2.4, 110), bone: 0, shape: 'round' }],
    floor: 0,
  }),
};
const flag: Scene = {
  id: 'flag',
  name: '旗子',
  en: 'flag waving in the wind',
  about: '一邊固定、風從旁邊吹：波浪從桿子往外傳，離桿子越遠擺得越大。',
  group: 'thing',
  fabric: 'silk',
  yaw: 12,
  pitch: 2,
  wind: 50,
  bones: () => [{ p: [-46, 62, 0], turn: STILL }],
  build: (step, size) => {
    const w = 92 * (0.6 + 0.4 * size);
    const cloth = sheet(w, 60, step, (u, v) => [u + w / 2 - 44.5, 88 + v, Math.sin(u * 0.08) * 2]);
    const spot = flag.bones(0)[0]!;
    return {
      cloth,
      pins: [...new Set(cloth.sides[0]!.left!)].map((i) => pin(cloth, i, 0, spot)),
      solids: [{ geometry: rod(1.3, 124), bone: 0, shape: 'round' }],
      floor: 0,
    };
  },
};
const twist: Scene = {
  id: 'twist',
  name: '擰起來的布',
  en: 'twisted cloth pulled between two hands',
  about: '兩頭反方向轉：褶子繞成麻花，中間最細。擰毛巾、綁起來的頭巾、腰間打結的外套都是。',
  group: 'thing',
  fabric: 'cotton',
  yaw: 8,
  pitch: 6,
  bones: (t) => {
    const k = ease(t, 0.2, 3);
    return [
      { p: [-50 + 7 * k, 70, 0], turn: [-300 * k, 0, 0] },
      { p: [50 - 7 * k, 70, 0], turn: [300 * k, 0, 0] },
    ];
  },
  build: (step, size) => {
    const h = 46 * size;
    /* 一開始捲成一長條，兩頭才抓得住 */
    const cloth = sheet(100, h, step, (u, v) => {
      const a = (v / h) * Math.PI * 1.5;
      const r = 3.2 + (v / h + 0.5) * 3 + (1 - Math.abs(u) / 50) * 4;
      return [u, 70 + Math.cos(a) * r, Math.sin(a) * r];
    });
    const spots = twist.bones(0);
    const ends = (name: string, bone: number) =>
      [...new Set(cloth.sides[0]![name]!)].map((i) => pin(cloth, i, bone, spots[bone]!));
    return { cloth, pins: [...ends('left', 0), ...ends('right', 1)], solids: [], floor: null };
  },
};
const tied: Scene = {
  id: 'tied',
  name: '綁起來的簾子',
  en: 'curtain tied back in the middle',
  about: '中間勒緊，上下都散開：褶子全部往綁的地方集中。綁腰帶的衣服、束口的袖子都是。',
  group: 'thing',
  fabric: 'velvet',
  yaw: 16,
  pitch: 4,
  bones: (t) => {
    const k = ease(t, 0.3, 1.6);
    return [
      { p: [0, 118, 0], turn: STILL },
      { p: [16 * k, 58, 0], turn: STILL },
    ];
  },
  build: (step, size) => {
    const w = 110 * size;
    const cloth = sheet(w, 112, step, (u, v) => {
      const k = u / w;
      return [k * 58, 61 + v, wave(k + 0.5, 6, 4)];
    });
    const spots = tied.bones(0);
    const pins = [...new Set(cloth.sides[0]!.top!)].map((i) => pin(cloth, i, 0, spots[0]!));
    /* 腰上那一列往中間收：釘的目標直接寫成縮小以後的位置 */
    const seen = new Set<number>();
    cloth.tris.forEach((i, k) => {
      if (seen.has(i)) return;
      seen.add(i);
      const v = cloth.uv[k * 2 + 1]!;
      if (Math.abs(v + 3) > step * 0.55) return;
      const u = cloth.uv[k * 2]! / w;
      pins.push({ i, bone: 1, at: [u * 13, 0, wave(u + 0.5, 6, 3.4)], hold: 0.012 });
    });
    return { cloth, pins, solids: [], floor: 0 };
  },
};

export const SCENES: readonly Scene[] = [
  pipe,
  diaper,
  zigzag,
  spiral,
  halflock,
  drop,
  heap,
  table,
  ball,
  box,
  chair,
  bar,
  tied,
  twist,
  flag,
];
export const sceneOf = (id: string): Scene | undefined => SCENES.find((s) => s.id === id);

/** 布會碰到的東西 */
export function solidsOf(
  scene: Scene,
  list: readonly Solid[],
): { movers: Mover[]; blocks: Block[] } {
  const spots = scene.bones(0);
  const movers: Mover[] = [];
  const blocks: Block[] = [];
  for (const s of list) {
    if (s.shape === 'round') movers.push({ shape: latheOf(s.geometry), bone: s.bone });
    else {
      const b = spots[s.bone]!;
      blocks.push(
        blockOf(
          s.geometry,
          new Matrix4().compose(new Vector3(...b.p), quat(b.turn), new Vector3(1, 1, 1)),
        ),
      );
    }
  }
  return { movers, blocks };
}
export function writeSpots(list: readonly Spot[], out: Float32Array): Float32Array {
  list.forEach(({ p, turn }, i) => {
    const q = quat(turn);
    out.set([q.x, q.y, q.z, q.w, p[0], p[1], p[2], 1], i * POSE_SIZE);
  });
  return out;
}

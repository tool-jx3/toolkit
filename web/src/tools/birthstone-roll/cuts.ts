/**
 * 寶石的切工。每一種都是凸的立體：一組平面（朝外的法線與距離）切出來，蛋面與珍珠再加一個橢球。
 * 長的一邊沿 x，寬沿 y，桌面（最大的那一面）朝 +z；半長約為 1。重心移到原點，滾動和畫圖用同一份。
 */
import { add, cross, dot, norm, scale, type V3 } from './vec';

export type Plane = [number, number, number, number];
export interface CutDef {
  id: string;
  name: string;
  group: '常見切工' | '蛋面與圓珠' | '原石與水晶' | '骰子';
  planes: () => Plane[];
  /** 圓滑的表面：橢球的三個半徑 */
  egg?: V3;
}
/** 畫三角形用的一點：位置與法線 */
export interface Solid {
  planes: Plane[];
  egg: V3 | null;
  /** 橢球的中心（重心移到原點之後） */
  eggAt: V3;
  /** 每個三角形三個點，一點六個數字：位置、法線 */
  mesh: Float32Array;
  /** 碰得到紙的點 */
  tips: V3[];
  /** 每單位質量的轉動慣量（三個軸） */
  inertia: V3;
  /** 三個方向的半徑 */
  half: V3;
  /** 最遠的點離中心多遠 */
  reach: number;
}

const TAU = Math.PI * 2;
const rad = (d: number) => (d * Math.PI) / 180;
type Outline = (a: number) => number;

/* ---------- 腰圍的形狀：從中心往 a 方向，邊緣最遠到哪裡 ---------- */

const ellipse =
  (a: number, b: number): Outline =>
  (t) =>
    Math.hypot(a * Math.cos(t), b * Math.sin(t));
/** p 越大越方 */
const squircle =
  (a: number, b: number, p: number): Outline =>
  (t) => {
    const q = p / (p - 1);
    return (Math.abs(a * Math.cos(t)) ** q + Math.abs(b * Math.sin(t)) ** q) ** (1 / q);
  };
const hull =
  (points: readonly (readonly [number, number])[], round = 0): Outline =>
  (t) =>
    round + Math.max(...points.map(([x, y]) => x * Math.cos(t) + y * Math.sin(t)));
const pear: Outline = (t) =>
  Math.max(
    0.62 - 0.38 * Math.cos(t),
    Math.cos(t),
    0.4 * Math.cos(t) + 0.38 * Math.abs(Math.sin(t)),
  );
/** 兩段圓弧夾出兩個尖角 */
const marquise: Outline = (t) => {
  const b = 0.5;
  const R = (1 + b * b) / (2 * b);
  const k = R - b;
  const s = Math.abs(Math.sin(t));
  return s >= k / R ? R - k * s : Math.abs(Math.cos(t));
};

/* ---------- 切法 ---------- */

const at = (n: number, turn = 0) => Array.from({ length: n }, (_, i) => ((i + turn) / n) * TAU);
/** 通過腰圍、往上（下）收到高度 apex 的面 */
const lean = (o: Outline, a: number, apex: number, z: number, k = 1): Plane => {
  const h = o(a) * k;
  const s = Math.sign(apex);
  const t = Math.atan2(Math.abs(apex), h);
  return [
    Math.cos(a) * Math.sin(t),
    Math.sin(a) * Math.sin(t),
    s * Math.cos(t),
    h * Math.sin(t) + s * Math.cos(t) * z,
  ];
};
interface Fire {
  girdle?: number;
  main?: number;
  crown?: number;
  apex?: number;
  pavilion?: number;
  turn?: number;
}
/** 明亮式：桌面、星形面、主面、腰上的小面；下面收成一點 */
function brilliant(
  o: Outline,
  { girdle = 24, main = 8, crown = 0.3, apex = 0.68, pavilion = 0.86, turn = 0 }: Fire = {},
): Plane[] {
  const g = 0.03;
  const out: Plane[] = [[0, 0, 1, crown]];
  for (const a of at(girdle, 0.5)) out.push([Math.cos(a), Math.sin(a), 0, o(a)]);
  for (const a of at(main, turn)) {
    out.push(lean(o, a, apex, g), lean(o, a, -pavilion, -g));
  }
  for (const a of at(main, turn + 0.5)) {
    const k = Math.max(0.2, 1 - (crown - g) / apex);
    const t = rad(21);
    const h = o(a) * k * Math.cos(Math.PI / main);
    out.push([
      Math.cos(a) * Math.sin(t),
      Math.sin(a) * Math.sin(t),
      Math.cos(t),
      h * Math.sin(t) + Math.cos(t) * crown,
    ]);
  }
  for (const a of at(main * 2, turn * 2 + 0.5)) {
    out.push(lean(o, a, apex * 1.24, g), lean(o, a, -pavilion * 1.07, -g));
  }
  return out;
}
/** 階梯式：每一邊由腰圍往上、往下各折幾次 */
function steps(sides: readonly [number, number][], up: number[][], down: number[][]): Plane[] {
  const out: Plane[] = [];
  for (const [deg, far] of sides) {
    const a = rad(deg);
    out.push([Math.cos(a), Math.sin(a), 0, far]);
    for (const [list, s] of [
      [up, 1],
      [down, -1],
    ] as const) {
      let r = far;
      let z = 0.03;
      for (const [slope = 45, tall = 0.1] of list) {
        const t = rad(slope);
        /* slope：和桌面的夾角，越大越陡 */
        out.push([
          Math.cos(a) * Math.sin(t),
          Math.sin(a) * Math.sin(t),
          s * Math.cos(t),
          r * Math.sin(t) + z * Math.cos(t),
        ]);
        r -= tall / Math.tan(t);
        z += tall;
      }
    }
  }
  const top = 0.03 + up.reduce((n, v) => n + (v[1] ?? 0), 0);
  out.push([0, 0, 1, top]);
  return out;
}
/** 整顆都是小面：貼著橢球一圈一圈切 */
function faceted(half: V3, rings: readonly [number, number, number][], table = 0): Plane[] {
  const out: Plane[] = [];
  const cut = (n: V3, d: number) => {
    const m: V3 = [n[0] / half[0], n[1] / half[1], n[2] / half[2]];
    const k = Math.hypot(...m);
    out.push([m[0] / k, m[1] / k, m[2] / k, d / k]);
  };
  for (const [lat, n, turn] of rings) {
    const t = rad(lat);
    for (const a of at(n, turn))
      cut([Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t), Math.sin(t)], 1);
  }
  if (table) cut([0, 0, 1], table);
  return out;
}
const solidOf = (list: readonly V3[], d: number): Plane[] =>
  list.map((v) => {
    const n = norm(v);
    return [n[0], n[1], n[2], d];
  });
const signs = [1, -1];
const box = (cut: number): [number, number][] => [
  [0, 1],
  [180, 1],
  [90, 0.72],
  [270, 0.72],
  ...([45, 135, 225, 315] as const).map((a): [number, number] => [a, (1.72 - cut) * Math.SQRT1_2]),
];
const PHI = (1 + Math.sqrt(5)) / 2;

export const CUTS: readonly CutDef[] = [
  {
    id: 'oval-faceted',
    name: '橢圓碎面',
    group: '常見切工',
    planes: () =>
      faceted(
        [1.02, 0.74, 0.56],
        [
          [0, 14, 0],
          [24, 14, 0.5],
          [-24, 14, 0.5],
          [46, 11, 0],
          [-46, 11, 0],
          [68, 7, 0.5],
          [-68, 7, 0.5],
          [-90, 1, 0],
        ],
        0.965,
      ),
  },
  {
    id: 'oval',
    name: '橢圓明亮式',
    group: '常見切工',
    planes: () => brilliant(ellipse(1, 0.74), { pavilion: 0.72, apex: 0.6, crown: 0.27 }),
  },
  {
    id: 'round',
    name: '圓明亮式',
    group: '常見切工',
    planes: () => brilliant(ellipse(0.88, 0.88), { pavilion: 0.76, apex: 0.6, crown: 0.27 }),
  },
  {
    id: 'cushion',
    name: '枕形',
    group: '常見切工',
    planes: () =>
      brilliant(squircle(0.92, 0.8, 3.4), { pavilion: 0.74, apex: 0.62, crown: 0.28, turn: 0.5 }),
  },
  {
    id: 'pear',
    name: '梨形',
    group: '常見切工',
    planes: () => brilliant(pear, { pavilion: 0.68, apex: 0.56, crown: 0.25 }),
  },
  {
    id: 'marquise',
    name: '馬眼形',
    group: '常見切工',
    planes: () => brilliant(marquise, { pavilion: 0.6, apex: 0.5, crown: 0.22 }),
  },
  {
    id: 'trillion',
    name: '三角形',
    group: '常見切工',
    planes: () =>
      brilliant(
        hull(
          at(3).map((a) => [Math.cos(a) * 0.62, Math.sin(a) * 0.62] as const),
          0.34,
        ),
        { main: 6, girdle: 27, pavilion: 0.66, apex: 0.54, crown: 0.24 },
      ),
  },
  {
    id: 'princess',
    name: '公主方形',
    group: '常見切工',
    planes: () => {
      const o = squircle(0.78, 0.78, 14);
      const out: Plane[] = [[0, 0, 1, 0.2]];
      for (const a of at(8)) {
        out.push([Math.cos(a), Math.sin(a), 0, o(a)]);
        out.push(lean(o, a, 0.62, 0.04), lean(o, a, 0.4, 0.09));
      }
      for (const a of at(4))
        for (const [turn, deep] of [
          [0.12, 0.94],
          [0.32, 0.87],
          [0.55, 0.82],
        ] as const)
          for (const s of signs) out.push(lean(o, a + turn * s, -deep, -0.04));
      return out;
    },
  },
  {
    id: 'emerald',
    name: '祖母綠式',
    group: '常見切工',
    planes: () =>
      steps(
        box(0.27),
        [
          [52, 0.09],
          [40, 0.08],
          [28, 0.05],
        ],
        [
          [58, 0.2],
          [48, 0.18],
          [36, 0.2],
        ],
      ),
  },
  {
    id: 'asscher',
    name: '八角階梯',
    group: '常見切工',
    planes: () =>
      steps(
        at(8).map((a, i): [number, number] => [(a * 180) / Math.PI, i % 2 ? 0.86 : 0.8]),
        [
          [50, 0.1],
          [38, 0.09],
          [24, 0.05],
        ],
        [
          [60, 0.24],
          [48, 0.2],
          [38, 0.2],
        ],
      ),
  },
  {
    id: 'rose',
    name: '玫瑰式',
    group: '常見切工',
    planes: () => [
      ...faceted(
        [0.92, 0.82, 0.68],
        [
          [14, 12, 0.5],
          [38, 12, 0],
          [64, 6, 0.5],
        ],
      ),
      [0, 0, -1, 0.06],
    ],
  },
  {
    id: 'briolette',
    name: '水滴刻面',
    group: '常見切工',
    planes: () => {
      const out: Plane[] = [];
      /* 一圈一圈貼著水滴形：法線往長軸方向慢慢轉 */
      const rows: [number, number, number][] = [
        [-72, 5, 0],
        [-46, 9, 0.5],
        [-20, 10, 0],
        [4, 10, 0.5],
        [22, 10, 0],
        [33, 10, 0.5],
      ];
      for (const [lat, n, turn] of rows) {
        const s = Math.sin(rad(lat));
        const c = Math.cos(rad(lat));
        /* 圓球半徑 0.56，中心在 -0.42，尖端在 1.05 */
        const d = Math.max(0.56 - 0.42 * s, 1.05 * s);
        for (const a of at(n, turn)) out.push([s, c * Math.cos(a), c * Math.sin(a), d]);
      }
      return out;
    },
  },
  {
    id: 'cabochon',
    name: '蛋面',
    group: '蛋面與圓珠',
    planes: () => [[0, 0, -1, 0.1]],
    egg: [1, 0.76, 0.66],
  },
  {
    id: 'cabochon-round',
    name: '圓蛋面',
    group: '蛋面與圓珠',
    planes: () => [[0, 0, -1, 0.1]],
    egg: [0.86, 0.86, 0.72],
  },
  {
    id: 'pearl',
    name: '圓珠',
    group: '蛋面與圓珠',
    planes: () => [],
    egg: [0.78, 0.78, 0.78],
  },
  {
    id: 'bead',
    name: '刻面圓珠',
    group: '蛋面與圓珠',
    planes: () =>
      faceted(
        [0.8, 0.8, 0.8],
        [
          [0, 12, 0],
          [30, 12, 0.5],
          [-30, 12, 0.5],
          [58, 7, 0],
          [-58, 7, 0],
          [90, 1, 0],
          [-90, 1, 0],
        ],
      ),
  },
  {
    id: 'pebble',
    name: '滾磨石',
    group: '蛋面與圓珠',
    planes: () => [],
    egg: [1, 0.76, 0.52],
  },
  {
    id: 'point',
    name: '雙尖水晶',
    group: '原石與水晶',
    planes: () => {
      const out: Plane[] = [];
      for (const a of at(6, 0.5)) {
        const [c, s] = [Math.cos(a), Math.sin(a)];
        out.push([0, c, s, 0.4]);
        /* 兩頭的尖端，每一面高低差一點才像真的 */
        const far = 1.16 + 0.05 * Math.sin(a * 2 + 1);
        for (const e of signs) {
          const n = norm([0.62 * e, c, s]);
          out.push([n[0], n[1], n[2], n[0] * far * e]);
        }
      }
      return out;
    },
  },
  {
    id: 'octahedron',
    name: '八面體原石',
    group: '原石與水晶',
    planes: () => {
      const out: Plane[] = [];
      for (const x of signs)
        for (const y of signs)
          for (const z of signs) out.push(...solidOf([[x, y, z * 0.92]], 0.55));
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [0, 2],
      ] as const)
        for (const p of signs)
          for (const q of signs) {
            const n: V3 = [0, 0, 0];
            n[a] = p;
            n[b] = q;
            out.push(...solidOf([n], 0.655));
          }
      return out;
    },
  },
  {
    id: 'shard',
    name: '碎晶',
    group: '原石與水晶',
    planes: () => {
      /* 固定的一組亂切；每一刀的方向平均分散，深淺不同 */
      const n = 22;
      return Array.from({ length: n }, (_, i): Plane => {
        const z = 1 - (2 * (i + 0.5)) / n;
        const a = i * 2.39996 + Math.sin(i * 7.1) * 0.35;
        const r = Math.sqrt(1 - z * z);
        const v: V3 = [r * Math.cos(a), r * Math.sin(a), z];
        const d = 0.86 + 0.14 * Math.sin(i * 12.9898);
        const m: V3 = [v[0] / 1.05, v[1] / 0.68, v[2] / 0.62];
        const k = Math.hypot(...m);
        return [m[0] / k, m[1] / k, m[2] / k, d / k];
      });
    },
  },
  {
    id: 'd4',
    name: '四面骰',
    group: '骰子',
    planes: () => [
      ...solidOf(
        [
          [1, 1, 1],
          [1, -1, -1],
          [-1, 1, -1],
          [-1, -1, 1],
        ],
        0.4,
      ),
      ...solidOf(
        [
          [-1, -1, -1],
          [-1, 1, 1],
          [1, -1, 1],
          [1, 1, -1],
        ],
        1.02,
      ),
    ],
  },
  {
    id: 'd6',
    name: '六面骰',
    group: '骰子',
    planes: () => {
      const out: Plane[] = [];
      for (const s of signs)
        out.push(
          ...solidOf(
            [
              [s, 0, 0],
              [0, s, 0],
              [0, 0, s],
            ] as V3[],
            0.62,
          ),
        );
      for (const x of signs)
        for (const y of signs) {
          out.push(
            ...solidOf(
              [
                [x, y, 0],
                [x, 0, y],
                [0, x, y],
              ] as V3[],
              0.81,
            ),
          );
          for (const z of signs) out.push(...solidOf([[x, y, z]], 0.94));
        }
      return out;
    },
  },
  {
    id: 'd8',
    name: '八面骰',
    group: '骰子',
    planes: () => {
      const out: Plane[] = [];
      for (const s of signs)
        out.push(
          ...solidOf(
            [
              [s, 0, 0],
              [0, s, 0],
              [0, 0, s],
            ] as V3[],
            0.94,
          ),
        );
      for (const x of signs)
        for (const y of signs) for (const z of signs) out.push(...solidOf([[x, y, z]], 0.58));
      return out;
    },
  },
  {
    id: 'd10',
    name: '十面骰',
    group: '骰子',
    planes: () => {
      const t = rad(48);
      return [
        ...at(5).map(
          (a): Plane => [Math.cos(a) * Math.sin(t), Math.sin(a) * Math.sin(t), Math.cos(t), 0.6],
        ),
        ...at(5, 0.5).map(
          (a): Plane => [Math.cos(a) * Math.sin(t), Math.sin(a) * Math.sin(t), -Math.cos(t), 0.6],
        ),
        [0, 0, 1, 0.84],
        [0, 0, -1, 0.84],
      ];
    },
  },
  {
    id: 'd12',
    name: '十二面骰',
    group: '骰子',
    planes: () => {
      const list: V3[] = [];
      for (const a of signs)
        for (const b of signs) list.push([0, a, b * PHI], [a, b * PHI, 0], [a * PHI, 0, b]);
      return solidOf(list, 0.72);
    },
  },
  {
    id: 'd20',
    name: '二十面骰',
    group: '骰子',
    planes: () => {
      const list: V3[] = [];
      for (const a of signs)
        for (const b of signs) {
          for (const c of signs) list.push([a, b, c]);
          list.push([0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [a * PHI, 0, b / PHI]);
        }
      return solidOf(list, 0.74);
    },
  },
];
export const cutOf = (id: string): CutDef => CUTS.find((c) => c.id === id) ?? (CUTS[0] as CutDef);
export const MAX_PLANES = 96;

/* ---------- 從平面算出每一面 ---------- */

/** 每一面的輪廓；切不到的面不會出現 */
export function facesOf(planes: readonly Plane[]): { n: V3; ring: V3[] }[] {
  const out: { n: V3; ring: V3[] }[] = [];
  planes.forEach((p, i) => {
    const n: V3 = [p[0], p[1], p[2]];
    const u = norm(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const v = cross(n, u);
    const c = scale(n, p[3]);
    let ring: V3[] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a = 0, b = 0]) => add(add(c, u, a * 9), v, b * 9));
    for (let j = 0; j < planes.length && ring.length > 2; j++) {
      if (j === i) continue;
      const q = planes[j] as Plane;
      const far = (a: V3) => q[0] * a[0] + q[1] * a[1] + q[2] * a[2] - q[3];
      const next: V3[] = [];
      ring.forEach((a, k) => {
        const b = ring[(k + 1) % ring.length] as V3;
        const [da, db] = [far(a), far(b)];
        if (da <= 1e-7) next.push(a);
        if (da > 1e-7 !== db > 1e-7) next.push(add(a, add(b, a, -1), da / (da - db)));
      });
      ring = next;
    }
    /* 太小的（只碰到一個角）不算 */
    let area = 0;
    for (let k = 2; k < ring.length; k++) {
      const e = cross(
        add(ring[k - 1] as V3, ring[0] as V3, -1),
        add(ring[k] as V3, ring[0] as V3, -1),
      );
      area += Math.hypot(...e) / 2;
    }
    if (ring.length > 2 && area > 1e-5) out.push({ n, ring });
  });
  return out;
}

type Tri = [V3, V3, V3, V3, V3, V3];
/** 圓滑的蛋面：照緯度鋪三角形；碰到底部的平面就切平 */
function eggMesh(half: V3, planes: readonly Plane[]): Tri[] {
  const floor = planes.find((p) => p[2] < -0.99);
  const low = floor ? -Math.asin(Math.min(1, floor[3] / half[2])) : -Math.PI / 2;
  const [N, M] = [72, 40];
  const put = (i: number, j: number): V3 => {
    const lat = low + ((Math.PI / 2 - low) * j) / M;
    const a = (i / N) * TAU;
    return [
      half[0] * Math.cos(lat) * Math.cos(a),
      half[1] * Math.cos(lat) * Math.sin(a),
      half[2] * Math.sin(lat),
    ];
  };
  const nor = (p: V3): V3 => norm([p[0] / half[0] ** 2, p[1] / half[1] ** 2, p[2] / half[2] ** 2]);
  const out: Tri[] = [];
  const tri = (a: V3, b: V3, c: V3) => out.push([a, nor(a), b, nor(b), c, nor(c)]);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const [a, b, c, d] = [put(i, j), put(i + 1, j), put(i + 1, j + 1), put(i, j + 1)];
      if (j > 0 || floor) tri(a, b, c);
      if (j < M - 1) tri(a, c, d);
    }
    if (floor) {
      const n: V3 = [0, 0, -1];
      const z = -floor[3];
      out.push([[0, 0, z], n, put(i + 1, 0), n, put(i, 0), n]);
    }
  }
  return out;
}

const made = new Map<string, Solid>();
export function solidFor(id: string): Solid {
  const def = cutOf(id);
  const old = made.get(def.id);
  if (old) return old;
  const raw = def.planes();
  let tris: Tri[];
  let planes = raw;
  if (def.egg) tris = eggMesh(def.egg, raw);
  else {
    const faces = facesOf(raw);
    planes = faces.map(({ n, ring }) => [n[0], n[1], n[2], dot(n, ring[0] as V3)]);
    tris = faces.flatMap(({ n, ring }) =>
      ring.slice(2).map((c, k): Tri => [ring[0] as V3, n, ring[k + 1] as V3, n, c, n]),
    );
  }
  /* 重心與轉動慣量：從原點切成一塊一塊的四面體 */
  let vol = 0;
  let mid: V3 = [0, 0, 0];
  const second: V3 = [0, 0, 0];
  for (const [a, , b, , c] of tris) {
    const v = dot(a, cross(b, c)) / 6;
    vol += v;
    mid = add(mid, add(add(a, b), c), v / 4);
    for (const k of [0, 1, 2] as const)
      second[k] +=
        (v / 10) * (a[k] ** 2 + b[k] ** 2 + c[k] ** 2 + a[k] * b[k] + b[k] * c[k] + a[k] * c[k]);
  }
  mid = scale(mid, 1 / vol);
  const s = second.map((v, k) => v / vol - (mid[k] ?? 0) ** 2) as V3;
  const mesh = new Float32Array(tris.length * 18);
  const tips = new Map<string, V3>();
  const half: V3 = [0, 0, 0];
  tris.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const p = add(t[k * 2] as V3, mid, -1);
      mesh.set([...p, ...(t[k * 2 + 1] as V3)], i * 18 + k * 6);
      const key = p.map((v) => Math.round(v * 1e3)).join();
      if (!tips.has(key)) tips.set(key, p);
      for (const j of [0, 1, 2] as const) half[j] = Math.max(half[j], Math.abs(p[j]));
    }
  });
  let list = [...tips.values()];
  /* 圓的點太多，隔幾個取一個就夠滾了 */
  if (def.egg) list = list.filter((_, i) => i % 5 === 0);
  const solid: Solid = {
    planes: planes.map((p) => [
      p[0],
      p[1],
      p[2],
      p[3] - (p[0] * mid[0] + p[1] * mid[1] + p[2] * mid[2]),
    ]),
    egg: def.egg ?? null,
    eggAt: scale(mid, -1),
    mesh,
    tips: list,
    inertia: [s[1] + s[2], s[0] + s[2], s[0] + s[1]],
    half,
    reach: Math.max(...list.map((p) => Math.hypot(...p))),
  };
  made.set(def.id, solid);
  return solid;
}

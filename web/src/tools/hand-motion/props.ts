/**
 * 道具（規格 3.5）：全部是本站自己做的簡單形狀，單位 mm。
 *
 * 原點是手握住的地方，+y＝大拇指那一邊（劍身往上），+x＝指尖的方向（槍口往前），+z＝朝向手掌的那一面。
 * 同一種握法可以換成別的東西（FAMILY）：碰到手的地方一樣粗，換了手指也不會穿過去。
 */
import {
  BoxGeometry,
  type BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  OctahedronGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface Piece {
  geometry: BufferGeometry;
  color: string;
}

const STEEL = '#c3cad0';
const DARK = '#4c525a';
const GOLD = '#d3a84a';
const WOOD = '#a07349';
const DEEP = '#6e4c31';
const LEATHER = '#7a4a34';
const CREAM = '#efe6d2';
const RED = '#c2483e';
const GLASS = '#b9d8dc';

/* ---------- 形狀 ---------- */

const join = (list: BufferGeometry[]): BufferGeometry => {
  if (list.length === 1) return list[0]!;
  const flat = list.map((g) => {
    const v = g.index ? g.toNonIndexed() : g;
    v.deleteAttribute('uv');
    return v;
  });
  return mergeGeometries(flat)!;
};
const p = (color: string, ...list: BufferGeometry[]): Piece => ({ color, geometry: join(list) });
/** 直的圓柱：從 y0 到 y1 */
const cyl = (r0: number, r1: number, y0: number, y1: number, n = 40) =>
  new CylinderGeometry(r1, r0, y1 - y0, n).translate(0, (y0 + y1) / 2, 0);
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0): BufferGeometry =>
  new BoxGeometry(w, h, d).translate(x, y, z);
const orb = (r: number, x = 0, y = 0, z = 0) => new SphereGeometry(r, 40, 26).translate(x, y, z);
/** 躺平的圈（繞著 y 軸） */
const hoop = (r: number, t: number, y = 0, n = 40) =>
  new TorusGeometry(r, t, 12, n).rotateX(Math.PI / 2).translate(0, y, 0);
/** 繞著 y 軸轉一圈：[半徑, 高度] */
const lathe = (rows: readonly (readonly [number, number])[], n = 44) =>
  new LatheGeometry(
    rows.map(([r, y]) => new Vector2(Math.max(0.01, r), y)),
    n,
  );
const pipe = (points: readonly (readonly [number, number, number])[], r: number, closed = false) =>
  new TubeGeometry(
    new CatmullRomCurve3(
      points.map((v) => new Vector3(...v)),
      closed,
    ),
    Math.max(24, points.length * 8),
    r,
    12,
    closed,
  );
/** 在 xy 平面畫外形，往 z 加厚（以 z＝0 為中心） */
const slab = (points: readonly (readonly [number, number])[], depth: number, bevel = 0) => {
  const s = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  const d = Math.max(0.1, depth - bevel * 2);
  return new ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 16,
  }).translate(0, 0, -d / 2);
};
/** 圓角長方形 */
const card = (w: number, h: number, d: number, r: number, bevel = 0.4) => {
  const pts: [number, number][] = [];
  for (const [sx, sy, a0] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ] as const)
    for (let i = 0; i <= 5; i++) {
      const a = ((a0 + i / 5) * Math.PI) / 2;
      pts.push([
        sx * (w / 2 - bevel - r) + Math.cos(a) * r,
        sy * (h / 2 - bevel - r) + Math.sin(a) * r,
      ]);
    }
  return slab(pts, d, bevel);
};
/** 劍身：左右對稱的菱形切面 [y, 半寬]，中間厚 */
function blade(rows: readonly (readonly [number, number])[], thick: number): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const [y0, w0] = rows[i]!;
    const [y1, w1] = rows[i + 1]!;
    const g = new CylinderGeometry(1, 1, y1 - y0, 4, 1, i > 0);
    const v = g.attributes.position!;
    for (let k = 0; k < v.count; k++) {
      const up = v.getY(k) > 0;
      const w = up ? w1 : w0;
      const a = Math.atan2(v.getX(k), v.getZ(k));
      const t = thick * Math.min(1, w / 9);
      v.setXYZ(k, Math.sin(a) * w, up ? y1 : y0, Math.cos(a) * t);
    }
    const f = g.toNonIndexed();
    f.computeVertexNormals();
    parts.push(f);
  }
  return join(parts);
}
/** 一圈一圈纏上去的握把 */
const wrapped = (r: number, y0: number, y1: number, step = 7) => {
  const out: BufferGeometry[] = [cyl(r * 0.94, r * 0.94, y0, y1)];
  for (let y = y0 + step / 2; y < y1; y += step) out.push(hoop(r * 0.9, r * 0.13, y, 32));
  return out;
};
const starAt = (n: number, big: number, small: number) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? small : big;
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  });
/** 鎖鏈：一節橫、一節直 */
const links = (r: number, from: number, to: number) => {
  const out: BufferGeometry[] = [];
  const long = r * 2.3;
  for (let y = from, i = 0; y < to; y += long * 0.94, i++) {
    const g = new TorusGeometry(r * 0.72, r * 0.27, 10, 22).scale(1, 1.62, 1);
    if (i % 2) g.rotateY(Math.PI / 2);
    out.push(g.translate(0, y, 0));
  }
  return out;
};
const twisted = (r: number, from: number, to: number) => {
  const out: BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) {
    const pts: [number, number, number][] = [];
    for (let y = from; y <= to; y += 5) {
      const a = (y / (r * 5)) * Math.PI * 2 + (k / 3) * Math.PI * 2;
      pts.push([Math.cos(a) * r * 0.48, y, Math.sin(a) * r * 0.48]);
    }
    out.push(
      new TubeGeometry(
        new CatmullRomCurve3(pts.map((v) => new Vector3(...v))),
        pts.length * 2,
        r * 0.54,
        10,
      ),
    );
  }
  return out;
};
/** 骰子的點：在每一面放圓片 */
const DOTS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
  ],
  5: [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [0, 0],
  ],
  6: [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ],
};
function die(size: number): Piece[] {
  const h = size / 2;
  const at = (n: number, turn: (g: BufferGeometry) => BufferGeometry) =>
    DOTS[n]!.map(([x, z]) =>
      turn(
        new CylinderGeometry(size * 0.095, size * 0.095, 0.5, 14).translate(
          x * size * 0.25,
          h,
          z * size * 0.25,
        ),
      ),
    );
  const same = (g: BufferGeometry) => g;
  const dots = [
    ...at(1, same),
    ...at(6, (g) => g.rotateX(Math.PI)),
    ...at(2, (g) => g.rotateX(Math.PI / 2)),
    ...at(5, (g) => g.rotateX(-Math.PI / 2)),
    ...at(3, (g) => g.rotateZ(Math.PI / 2)),
    ...at(4, (g) => g.rotateZ(-Math.PI / 2)),
  ];
  return [p(CREAM, card(size, size, size, size * 0.12, size * 0.08)), p(DARK, ...dots)];
}
/** 火焰：三層水滴，微微歪一邊 */
const flame = (r: number, y: number): Piece[] =>
  (
    [
      ['#e8742c', 1],
      ['#f3b13f', 0.68],
    ] as const
  ).map(([c, k]) => {
    const g = lathe(
      [
        [0.1, 0],
        [r * 0.72, r * 0.22],
        [r, r * 0.8],
        [r * 0.86, r * 1.5],
        [r * 0.5, r * 2.3],
        [r * 0.2, r * 3],
        [0.1, r * 3.5],
      ].map(([a, b]) => [a! * k, b! * k] as const),
    );
    const v = g.attributes.position!;
    for (let i = 0; i < v.count; i++) {
      const t = v.getY(i) / (r * 3.5);
      v.setX(i, v.getX(i) + Math.sin(t * 3.4) * r * 0.4 * t);
      v.setZ(i, v.getZ(i) * (1 + (k < 1 ? 0.75 : 0)));
    }
    g.computeVertexNormals();
    return p(c, g.translate(0, y, 0));
  });

/* ---------- 一種一種 ---------- */

type Build = (r: number) => Piece[];
/** r：握住的地方多粗 */
const MODELS = {
  /* 直的握把 */
  pole: {
    name: '鐵管',
    make: (r) => [
      p('#8d959c', cyl(r, r, -120, 120)),
      p(DARK, cyl(r + 1.5, r + 1.5, -120, -112), cyl(r + 1.5, r + 1.5, 112, 120)),
    ],
  },
  grip: {
    name: '把手',
    make: (r) => [
      p(DARK, cyl(r, r, -70, 70)),
      p('#2e3238', ...Array.from({ length: 15 }, (_, i) => hoop(r - 0.3, 0.9, (i - 7) * 8.4))),
      p('#d06a35', cyl(r + 0.6, r + 0.6, 70, 77), cyl(r + 0.6, r + 0.6, -77, -70)),
      p(STEEL, cyl(r, r, 77, 86), cyl(r, r, -86, -77)),
    ],
  },
  sword: {
    name: '長劍',
    make: (r) => [
      p(
        STEEL,
        blade(
          [
            [68, 23],
            [420, 20],
            [560, 16],
            [640, 0.2],
          ],
          5,
        ),
      ),
      p(
        GOLD,
        card(150, 13, 20, 5, 2).translate(0, 61, 0),
        orb(9, -76, 61),
        orb(9, 76, 61),
        orb(r * 1.25, 0, -72),
      ),
      p(LEATHER, ...wrapped(r, -60, 55)),
    ],
  },
  greatsword: {
    name: '雙手大劍',
    make: (r) => [
      p(
        STEEL,
        blade(
          [
            [70, 34],
            [520, 30],
            [700, 24],
            [800, 0.2],
          ],
          7,
        ),
      ),
      p(DARK, card(220, 17, 24, 6, 2).translate(0, 62, 0), orb(r * 1.5, 0, -186)),
      p(LEATHER, ...wrapped(r, -172, 54)),
    ],
  },
  katana: {
    name: '日本刀',
    make: (r) => {
      const pts: [number, number][] = [];
      const bend = (y: number) => -((y / 640) ** 2) * 52;
      for (let y = 56; y <= 640; y += 36) pts.push([bend(y) - 15, y]);
      pts.push([bend(672) + 6, 680]);
      for (let y = 640; y >= 56; y -= 36) pts.push([bend(y) + 15, y]);
      return [
        p(STEEL, slab(pts, 7, 2.4)),
        p(GOLD, cyl(38, 38, 48, 54), cyl(r + 1, r + 1, 54, 64), cyl(r + 1, r + 1, -196, -186)),
        p('#3a4358', ...wrapped(r, -186, 48, 13)),
      ];
    },
  },
  dagger: {
    name: '匕首',
    make: (r) => [
      p(
        STEEL,
        blade(
          [
            [62, 15],
            [150, 13],
            [205, 8],
            [236, 0.2],
          ],
          4,
        ),
      ),
      p(GOLD, card(74, 10, 17, 4, 2).translate(0, 57, 0), orb(r * 1.1, 0, -64)),
      p(LEATHER, ...wrapped(r, -54, 52, 8)),
    ],
  },
  axe: {
    name: '戰斧',
    make: (r) => [
      p(WOOD, cyl(r, r, -170, 330)),
      p(
        STEEL,
        slab(
          [
            [-16, 306],
            [22, 300],
            [70, 340],
            [104, 352],
            [118, 285],
            [112, 218],
            [100, 176],
            [66, 196],
            [22, 238],
            [-16, 232],
          ],
          15,
          3,
        ),
      ),
      p(DARK, cyl(r + 3, r + 3, 226, 312), cyl(r + 2, r + 2, -178, -160)),
    ],
  },
  hammer: {
    name: '戰鎚',
    make: (r) => [
      p(WOOD, cyl(r, r, -150, 300)),
      p(DARK, card(150, 78, 78, 10, 6).translate(0, 300, 0)),
      p(
        GOLD,
        card(16, 84, 84, 8, 3).translate(-48, 300, 0),
        card(16, 84, 84, 8, 3).translate(48, 300, 0),
        cyl(r + 2, r + 2, -158, -142),
      ),
    ],
  },
  spear: {
    name: '長槍',
    make: (r) => [
      p(WOOD, cyl(r, r, -480, 520)),
      p(
        STEEL,
        blade(
          [
            [540, 10],
            [580, 24],
            [640, 18],
            [730, 0.2],
          ],
          6,
        ),
      ),
      p(
        RED,
        lathe([
          [r + 2, 540],
          [r + 14, 505],
          [r + 9, 480],
          [r + 1, 470],
        ]),
      ),
    ],
  },
  staff: {
    name: '法杖',
    make: (r) => [
      p(DEEP, cyl(r * 0.9, r, -430, 230)),
      p(
        GOLD,
        pipe(
          [
            [0, 225, 0],
            [44, 262, 0],
            [52, 322, 0],
            [18, 366, 0],
          ],
          7,
        ),
        pipe(
          [
            [0, 225, 0],
            [-44, 262, 0],
            [-52, 322, 0],
            [-18, 366, 0],
          ],
          7,
        ),
        cyl(r + 3, r + 3, 214, 232),
      ),
      p('#6fa3d8', orb(30, 0, 306)),
    ],
  },
  torch: {
    name: '火把',
    make: (r) => [
      p(DEEP, cyl(r * 0.86, r * 1.05, -150, 130)),
      p(
        '#c9b28a',
        cyl(r * 1.35, r * 1.75, 120, 190),
        ...[128, 146, 164, 182].map((y, i) => hoop(r * (1.36 + i * 0.1), 3.4, y)),
      ),
      ...flame(40, 176),
    ],
  },
  club: {
    name: '木棒',
    make: (r) => [
      p(
        WOOD,
        lathe([
          [0.1, -118],
          [r * 1.25, -114],
          [r * 1.25, -100],
          [r, -90],
          [r, 70],
          [r * 1.5, 190],
          [r * 2, 330],
          [r * 1.9, 366],
          [0.1, 380],
        ]),
      ),
    ],
  },
  flashlight: {
    name: '手電筒',
    make: (r) => [
      p(
        DARK,
        cyl(r, r, -84, 72),
        lathe([
          [r, 72],
          [r * 1.6, 104],
          [r * 1.65, 138],
          [r * 1.45, 140],
        ]),
      ),
      p('#f3e7b1', cyl(r * 1.42, r * 1.42, 130, 137)),
      p('#d06a35', card(8, 22, 6, 3, 1).translate(0, 60, r)),
    ],
  },
  umbrella: {
    name: '收起的傘',
    make: (r) => [
      p(
        DEEP,
        cyl(r, r, -66, 62),
        pipe(
          [
            [0, -64, 0],
            [0, -100, 0],
            [22, -122, 0],
            [46, -104, 0],
            [48, -84, 0],
          ],
          r * 0.8,
        ),
      ),
      p(
        '#456a8c',
        lathe([
          [r * 0.9, 62],
          [r * 1.9, 100],
          [r * 2, 260],
          [r * 1.3, 470],
          [3, 540],
        ]),
      ),
      p(STEEL, cyl(3, 2, 536, 590)),
    ],
  },
  mic: {
    name: '麥克風',
    make: (r) => [
      p(DARK, cyl(r * 0.78, r, -104, 72)),
      p('#aab0b6', orb(r * 1.5, 0, 98)),
      p(STEEL, hoop(r * 1.42, 3.4, 92)),
    ],
  },
  /* 細的繩子 */
  rope: { name: '麻繩', make: (r) => [p('#c2a36f', ...twisted(r, -230, 230))] },
  chain: { name: '鎖鏈', make: (r) => [p('#9aa2aa', ...links(r * 1.12, -230, 230))] },
  vine: {
    name: '藤蔓',
    make: (r) => [
      p(
        '#5f7d45',
        pipe(
          [
            [0, -230, 0],
            [5, -150, 3],
            [0, -40, 0],
            [0, 40, 0],
            [-5, 150, 3],
            [0, 230, 0],
          ],
          r * 0.92,
        ),
      ),
      p(
        '#7fa35a',
        ...[-190, -130, 96, 140, 200].map((y, i) =>
          slab(
            [
              [0, 0],
              [16, 12],
              [20, 30],
              [0, 52],
              [-20, 30],
              [-16, 12],
            ],
            3,
            1,
          )
            .rotateZ(i % 2 ? 1.1 : -1.1)
            .translate(i % 2 ? -r : r, y, 0),
        ),
      ),
    ],
  },
  /* 圈 */
  ring: { name: '鐵環', make: (r) => [p('#a8763f', new TorusGeometry(56, r, 22, 72))] },
  wreath: {
    name: '花圈',
    make: (r) => [
      p('#64814a', new TorusGeometry(56, r * 0.86, 16, 60)),
      p(
        '#e3a0a8',
        ...Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2 + 2.6;
          return Math.sin(a) > 0.55
            ? orb(1, 0, 0, 0).translate(Math.cos(a) * 56, Math.sin(a) * 56, 0)
            : orb(11, Math.cos(a) * 60, Math.sin(a) * 60, 0);
        }),
      ),
    ],
  },
  /* 球 */
  ball: {
    name: '皮球',
    make: (r) => [
      p('#c0553a', orb(r)),
      p(
        CREAM,
        new TorusGeometry(r - 0.2, 0.8, 8, 80),
        new TorusGeometry(r - 0.2, 0.8, 8, 80).rotateY(Math.PI / 2),
      ),
    ],
  },
  crystal: {
    name: '水晶球',
    make: (r) => [
      p('#a9c4e6', orb(r)),
      p(
        '#ffffff',
        new SphereGeometry(r * 0.2, 20, 12).scale(1, 0.6, 1).translate(-r * 0.5, r * 0.72, r * 0.5),
      ),
    ],
  },
  apple: {
    name: '蘋果',
    make: (r) => [
      p(
        '#b93a35',
        lathe([
          [0.1, -r * 0.84],
          [r * 0.3, -r * 0.94],
          [r * 0.76, -r * 0.72],
          [r, 0],
          [r * 0.93, r * 0.5],
          [r * 0.6, r * 0.84],
          [r * 0.28, r * 0.84],
          [0.1, r * 0.66],
        ]),
      ),
      p(
        DEEP,
        pipe(
          [
            [0, r * 0.66, 0],
            [1, r, 0],
            [5, r * 1.28, 0],
          ],
          1.9,
        ),
      ),
      p(
        '#6d9150',
        slab(
          [
            [0, 0],
            [9, 5],
            [24, 4],
            [32, 0],
            [22, -7],
            [8, -6],
          ],
          2,
          0.6,
        )
          .rotateZ(0.4)
          .translate(3, r * 1.08, 0),
      ),
    ],
  },
  d20: { name: '二十面骰', make: (r) => [p('#7a5ab0', new IcosahedronGeometry(r * 1.1, 0))] },
  fireball: {
    name: '火球',
    make: (r) => [
      p('#f3b13f', orb(r * 0.98)),
      p(
        '#e8742c',
        ...Array.from({ length: 9 }, (_, i) => {
          const a = i < 6 ? 0.92 : 0.36;
          const long = r * (i % 2 ? 1.05 : 1.3);
          return lathe(
            [
              [0.1, 0],
              [r * 0.3, long * 0.12],
              [r * 0.34, long * 0.34],
              [r * 0.16, long * 0.7],
              [0.1, long],
            ],
            18,
          )
            .translate(0, r * 0.72, 0)
            .rotateX(a)
            .rotateY(((i < 6 ? i / 6 : i / 3 + 0.12) as number) * Math.PI * 2);
        }),
      ),
    ],
  },
  snowball: { name: '雪球', make: (r) => [p('#eef3f6', new IcosahedronGeometry(r, 3))] },
  /* 小東西 */
  bead: { name: '珠子', make: (r) => [p('#dd9a4e', orb(r))] },
  gem: {
    name: '寶石',
    make: (r) => [
      p(
        '#5aa77f',
        lathe(
          [
            [0.1, -r * 1.25],
            [r * 1.05, r * 0.15],
            [r * 0.72, r * 0.62],
            [0.1, r * 0.62],
          ],
          8,
        ).toNonIndexed(),
      ),
    ],
  },
  die: { name: '六面骰', make: (r) => die(r * 1.9) },
  pill: {
    name: '藥丸',
    make: (r) => [
      p('#e6e0d4', new CapsuleGeometry(r * 0.86, r * 1.1, 8, 24)),
      p(
        RED,
        new CapsuleGeometry(r * 0.88, r * 1.1, 8, 24, 1)
          .scale(1, 0.52, 1)
          .translate(0, r * 0.66, 0),
      ),
    ],
  },
  /* 片 */
  tarot: {
    name: '塔羅牌',
    make: (r) => [
      p('#35406e', card(70, 120, r, 5)),
      p(
        GOLD,
        ...[-1, 1].flatMap((s) => [
          slab(starAt(8, 21, 8), 0.5).translate(0, 0, s * (r / 2 + 0.1)),
          ...[
            [0, 54, 60, 1.6],
            [0, -54, 60, 1.6],
            [30, 0, 1.6, 108],
            [-30, 0, 1.6, 108],
          ].map(([x, y, w, h]) => box(w!, h!, 0.5, x, y, s * (r / 2 + 0.1))),
        ]),
      ),
    ],
  },
  charm: {
    name: '符紙',
    make: (r) => [
      p('#e9cf87', card(50, 132, r * 0.6, 1)),
      p(
        RED,
        ...[-1, 1].flatMap((s) => [
          box(3, 78, 0.5, 0, -6, s * (r * 0.3 + 0.1)),
          ...[44, 30, 14, -6, -26].map((y, i) =>
            box([30, 22, 32, 20, 28][i]!, 3, 0.5, 0, y, s * (r * 0.3 + 0.1)),
          ),
          hoop(9, 1.5)
            .rotateX(Math.PI / 2)
            .translate(0, -50, s * (r * 0.3)),
        ]),
      ),
    ],
  },
  photo: {
    name: '拍立得',
    make: (r) => [
      p('#f4f1ea', card(80, 96, r * 0.7, 2)),
      p('#6d8794', box(66, 64, 0.5, 0, 9, r * 0.35 + 0.1)),
      p(
        '#3d4d57',
        slab(
          [
            [-33, -23],
            [33, -23],
            [33, -6],
            [12, 12],
            [-4, -4],
            [-16, 8],
            [-33, -10],
          ],
          0.6,
        ).translate(0, 0, r * 0.35 + 0.3),
      ),
    ],
  },
  poker: {
    name: '撲克牌',
    make: (r) => [
      p('#f6f3ec', card(63, 88, r * 0.6, 4)),
      p(
        RED,
        ...[-1, 1].flatMap((s) =>
          [
            [0, 0, 1],
            [-24, 34, 0.36],
            [24, -34, 0.36],
          ].map(([x, y, k]) =>
            slab(
              [
                [0, -15],
                [13, 2],
                [12, 11],
                [5, 13],
                [0, 8],
                [-5, 13],
                [-12, 11],
                [-13, 2],
              ].map(([a, b]) => [a! * k!, b! * k!] as const),
              0.5,
            ).translate(x!, y!, s * (r * 0.3 + 0.1)),
          ),
        ),
      ),
    ],
  },
  coin: {
    name: '金幣',
    make: (r) => [
      p(GOLD, cyl(r, r, -2, 2)),
      p(
        '#a87c2c',
        hoop(r * 0.82, 0.7, 2),
        hoop(r * 0.82, 0.7, -2),
        ...[-1, 1].map((s) =>
          slab(starAt(5, r * 0.55, r * 0.24), 0.6)
            .rotateX(Math.PI / 2)
            .translate(0, s * 2.1, 0),
        ),
      ),
    ],
  },
  chip: {
    name: '籌碼',
    make: (r) => [
      p(RED, cyl(r, r, -2, 2)),
      p(
        '#f4efe4',
        ...Array.from({ length: 6 }, (_, i) =>
          box(r * 0.34, 4.4, r * 0.42, 0, 0, r * 0.84).rotateY((i / 6) * Math.PI * 2),
        ),
        cyl(r * 0.52, r * 0.52, -2.2, 2.2),
      ),
    ],
  },
  band: {
    name: '戒指',
    make: (r) => [
      p(GOLD, new TorusGeometry(r - 2.4, 2.4, 14, 48).rotateX(Math.PI / 2)),
      p('#c6455a', new OctahedronGeometry(4.4).translate(-r - 1.4, 0, 0)),
    ],
  },
  /* 固定的東西 */
  knob: {
    name: '旋鈕',
    make: (r) => [
      p('#5c6b74', orb(r)),
      p(CREAM, box(2.4, r * 0.9, 3, 0, r * 0.52, r * 0.78)),
      p(
        DARK,
        new CylinderGeometry(r * 0.66, r * 0.8, r * 1.1, 32)
          .rotateX(Math.PI / 2)
          .translate(0, 0, -r * 1.1),
        box(120, 120, 6, 0, 0, -r * 1.75),
      ),
    ],
  },
  doorknob: {
    name: '門把',
    make: (r) => [
      p(
        GOLD,
        orb(r),
        new CylinderGeometry(9, 9, r * 1.4, 24).rotateX(Math.PI / 2).translate(0, 0, -r),
        new CylinderGeometry(r * 1.1, r * 1.1, 5, 40)
          .rotateX(Math.PI / 2)
          .translate(0, 0, -r * 1.7),
      ),
      p(WOOD, box(130, 210, 12, 0, -20, -r * 2)),
    ],
  },
  gemknob: {
    name: '寶石機關',
    make: (r) => [
      p('#5d86c4', new IcosahedronGeometry(r * 1.04, 1)),
      p(
        '#7d7a74',
        new CylinderGeometry(r * 1.25, r * 1.5, 14, 8)
          .rotateX(Math.PI / 2)
          .translate(0, 0, -r * 0.95),
        box(140, 140, 16, 0, 0, -r * 1.55),
      ),
    ],
  },
  suitcase: {
    name: '手提箱',
    make: () => [
      p(DARK, card(36, 129, 26, 6, 4)),
      p('#8f6a48', box(100, 250, 150, 0, 0, -128)),
      p(DEEP, box(104, 14, 154, 0, 84, -128), box(104, 14, 154, 0, -84, -128)),
      p(
        GOLD,
        box(16, 12, 38, 0, 58, -32),
        box(16, 12, 38, 0, -58, -32),
        box(6, 22, 16, 51, 0, -86),
      ),
    ],
  },
  lantern: {
    name: '提燈',
    make: () => [
      p(
        DARK,
        card(34, 129, 24, 6, 5),
        pipe(
          [
            [0, 60, 0],
            [0, 78, -40],
            [0, 66, -86],
          ],
          4,
        ),
        pipe(
          [
            [0, -60, 0],
            [0, -78, -40],
            [0, -66, -86],
          ],
          4,
        ),
      ),
      p(
        '#5a5148',
        new CylinderGeometry(30, 66, 34, 8).rotateX(Math.PI / 2).translate(0, 0, -92),
        new CylinderGeometry(66, 70, 18, 8).rotateX(Math.PI / 2).translate(0, 0, -238),
        ...Array.from({ length: 8 }, (_, i) =>
          cyl(4, 4, -60, 60, 8)
            .rotateX(Math.PI / 2)
            .translate(
              Math.cos((i / 8) * Math.PI * 2 + 0.39) * 58,
              Math.sin((i / 8) * Math.PI * 2 + 0.39) * 58,
              -168,
            ),
        ),
      ),
      p('#f3c65a', new SphereGeometry(30, 24, 16).scale(1, 1, 1.4).translate(0, 0, -172)),
    ],
  },
  basket: {
    name: '野餐籃',
    make: () => [
      p(
        WOOD,
        card(34, 129, 24, 9, 6),
        pipe(
          [
            [0, 58, 0],
            [0, 92, -44],
            [0, 104, -104],
          ],
          7,
        ),
        pipe(
          [
            [0, -58, 0],
            [0, -92, -44],
            [0, -104, -104],
          ],
          7,
        ),
      ),
      p('#b98d5a', box(140, 230, 88, 0, 0, -150)),
      p(DEEP, ...[-112, -134, -156, -178].map((z) => box(143, 233, 4, 0, 0, z))),
      p('#d8626a', box(150, 240, 10, 0, 0, -102)),
    ],
  },
  /* 筆：+y 是筆尾 */
  pencil: {
    name: '鉛筆',
    make: (r) => [
      p('#e0a63c', cyl(r, r, -54, 66, 6).toNonIndexed()),
      p('#e9d3ae', cyl(1.6, r, -68, -54, 24)),
      p(DARK, cyl(0.3, 1.6, -72, -68, 16)),
      p(STEEL, cyl(r, r, 60, 68)),
      p('#dd8b86', cyl(r * 0.95, r * 0.95, 68, 78)),
    ],
  },
  quill: {
    name: '羽毛筆',
    make: (r) => [
      p(
        CREAM,
        cyl(r * 0.62, r * 0.5, -60, 150),
        lathe([
          [r * 0.7, -50],
          [r, -30],
          [r, 10],
          [r * 0.6, 24],
        ]),
      ),
      p(DARK, cyl(0.3, r * 0.6, -72, -60)),
      p(
        '#e8e4da',
        slab(
          [
            [2, 34],
            [15, 60],
            [24, 110],
            [21, 168],
            [6, 232],
            [-10, 210],
            [-19, 150],
            [-17, 90],
            [-8, 48],
          ],
          2,
          0.6,
        ),
      ),
    ],
  },
  brush: {
    name: '毛筆',
    make: (r) => [
      p('#8a5a36', cyl(r, r * 0.9, -40, 150)),
      p(
        DARK,
        lathe([
          [0.2, -72],
          [3, -62],
          [r * 0.95, -46],
          [r * 0.9, -38],
        ]),
      ),
      p(CREAM, cyl(r * 1.06, r * 1.06, -42, -34)),
      p(
        RED,
        pipe(
          [
            [0, 150, 0],
            [8, 162, 0],
            [0, 172, 0],
            [-8, 162, 0],
          ],
          1,
          true,
        ),
      ),
    ],
  },
  pen: {
    name: '鋼筆',
    make: (r) => [
      p('#2d3a52', cyl(r * 0.9, r, -50, 70)),
      p(
        GOLD,
        slab(
          [
            [0, -72],
            [4, -58],
            [3, -48],
            [-3, -48],
            [-4, -58],
          ],
          1.4,
        ),
        hoop(r, 0.9, 12),
        cyl(r * 0.5, r * 0.4, 70, 74),
      ),
      p('#24304a', cyl(r * 0.55, r * 0.9, -56, -50)),
    ],
  },
  wand: {
    name: '魔杖',
    make: (r) => [
      p(
        DEEP,
        cyl(1.8, r * 0.9, -210, -20),
        lathe([
          [r * 0.9, -20],
          [r * 1.05, 10],
          [r * 0.8, 30],
          [r * 1.05, 50],
          [r * 0.95, 66],
          [0.1, 74],
        ]),
      ),
      p(GOLD, hoop(r * 0.92, 1.1, -20), hoop(r * 0.92, 1.1, 30)),
    ],
  },
  chalk: { name: '粉筆', make: (r) => [p('#f4f2ec', cyl(r * 0.96, r, -72, 24))] },
  /* 紙、桌面 */
  paper: { name: '白紙', make: () => [p('#fbfaf6', box(210, 0.6, 148, 0, -0.4, 0))] },
  parchment: {
    name: '羊皮紙',
    make: () => [
      p('#e6d2a4', box(210, 0.6, 148, 0, -0.4, 0)),
      p(
        '#d8bf88',
        cyl(7, 7, -78, 78)
          .rotateX(Math.PI / 2)
          .translate(-108, 5, 0),
        cyl(7, 7, -78, 78)
          .rotateX(Math.PI / 2)
          .translate(108, 5, 0),
      ),
    ],
  },
  table: {
    name: '木桌',
    make: () => [
      p('#a67c52', box(260, 240, 14, 20, 0, -1)),
      p('#8a6541', box(260, 1.4, 0.6, 20, -40, 6.1), box(260, 1.4, 0.6, 20, 42, 6.1)),
    ],
  },
  tablet: {
    name: '平板',
    make: () => [
      p(DARK, card(175, 161, 12, 10, 1.5)),
      p('#dfe7ea', card(156, 142, 0.6, 4, 0).translate(0, 0, 6)),
    ],
  },
  stone: {
    name: '石板',
    make: () => [
      p('#9a978f', card(190, 170, 12, 3, 3)),
      p(
        '#77746d',
        hoop(54, 1.6)
          .rotateX(Math.PI / 2)
          .translate(0, 0, 6),
        hoop(40, 1.2)
          .rotateX(Math.PI / 2)
          .translate(0, 0, 6),
        slab(starAt(6, 40, 23), 0.6).translate(0, 0, 5.9),
      ),
    ],
  },
  piano: {
    name: '琴鍵',
    make: () => [
      p(
        '#f5f2ea',
        ...Array.from({ length: 7 }, (_, i) => box(170, 22.2, 12, 0, (i - 3) * 23.2, 0)),
      ),
      p('#2b2b30', ...[-2.5, -1.5, 0.5, 1.5, 2.5].map((i) => box(74, 11, 9, -48, i * 23.2, 8))),
      p(DARK, box(172, 164, 8, 0, 0, -9)),
    ],
  },
  /* 岩點 */
  hold: {
    name: '攀岩握點',
    make: () => [
      p('#c2593c', card(33, 136, 31, 9, 6)),
      p(
        DARK,
        new CylinderGeometry(5, 5, 2, 20).rotateX(Math.PI / 2).translate(0, 48, -15),
        new CylinderGeometry(5, 5, 2, 20).rotateX(Math.PI / 2).translate(0, -48, -15),
      ),
      p('#cfc8bb', box(300, 280, 12, 0, 0, -21)),
    ],
  },
  ledge: {
    name: '窗台磚塊',
    make: () => [
      p('#b7ada0', box(33, 240, 31)),
      p(
        '#a2694f',
        ...[-1, 0, 1].flatMap((i) =>
          [-1, 0, 1].map((j) => box(46, 92, 20, -44 - j * 48 + 24, i * 95 + (j ? 0 : 0), -26)),
        ),
      ),
      p('#d8d1c6', box(190, 290, 8, -40, 0, -32)),
    ],
  },
  crimp: {
    name: '攀岩薄點',
    make: () => [p('#d08a3c', card(48, 139, 29, 6, 4)), p('#cfc8bb', box(300, 280, 12, 0, 0, -20))],
  },
  slope: {
    name: '攀岩圓球點',
    make: () => [p('#4f88a6', orb(68)), p('#cfc8bb', box(320, 300, 12, 0, 0, -40))],
  },
  pocket: { name: '攀岩小點', make: () => [p('#7aa35c', card(26, 52, 24, 7, 5))] },
  rock: {
    name: '岩石',
    make: () => [
      p(
        '#8d8a83',
        card(33, 150, 31, 9, 6),
        new DodecahedronGeometry(120, 0).scale(1, 1.2, 0.5).translate(-60, 0, -66),
      ),
    ],
  },
  lever: {
    name: '煞車桿',
    make: () => [
      p(STEEL, cyl(4.7, 4.7, -40, 40), orb(6.4, 0, -40)),
      p(
        DARK,
        pipe(
          [
            [0, 38, 0],
            [-18, 44, 0],
            [-60, 40, 0],
          ],
          5.6,
        ),
      ),
    ],
  },
  /* 兩手一起拿 */
  bar: {
    name: '鐵桿',
    make: (r) => [
      p('#8d959c', cyl(r, r, -200, 200)),
      p(DARK, cyl(r + 1, r + 1, -208, -196), cyl(r + 1, r + 1, 196, 208)),
    ],
  },
  longpole: { name: '木棍', make: (r) => [p(WOOD, cyl(r, r * 0.96, -420, 420))] },
  tube: {
    name: '圓筒',
    make: (r) => [
      p('#5b83a6', cyl(r, r, -74, 74)),
      p(CREAM, hoop(r - 0.4, 1.4, -62), hoop(r - 0.4, 1.4, -56)),
    ],
  },
  cap: {
    name: '圓筒的蓋子',
    make: (r) => [
      p('#d9973f', cyl(r, r, -71, 71)),
      p(CREAM, hoop(r - 0.4, 1.4, 60), hoop(r - 0.4, 1.4, 54)),
    ],
  },
  scrollcase: {
    name: '卷軸筒',
    make: (r) => [
      p(LEATHER, cyl(r, r, -74, 74)),
      p(GOLD, hoop(r - 0.6, 2, -68), hoop(r - 0.6, 2, 66)),
    ],
  },
  scrollcap: {
    name: '卷軸筒的蓋子',
    make: (r) => [
      p(LEATHER, cyl(r, r, -71, 68)),
      p(
        GOLD,
        hoop(r - 0.6, 2, -64),
        lathe([
          [r, 68],
          [r * 0.8, 78],
          [6, 84],
          [0.1, 85],
        ]),
      ),
    ],
  },
  /* 只給跑團手勢用 */
  pistol: {
    name: '手槍',
    make: () => [
      p('#454a52', card(176, 30, 25, 4, 2).translate(62, 62, 0)),
      p(
        '#5a3f2e',
        slab(
          [
            [-34, 48],
            [10, 48],
            [4, -8],
            [-8, -58],
            [-48, -58],
            [-40, -6],
          ],
          27,
          4,
        ),
      ),
      p(
        '#33373d',
        pipe(
          [
            [14, 46, 0],
            [12, 20, 0],
            [30, 12, 0],
            [50, 20, 0],
            [52, 46, 0],
          ],
          3.4,
        ),
        slab(
          [
            [24, 46],
            [30, 46],
            [27, 24],
            [22, 24],
          ],
          6,
        ),
        box(5, 6, 5, 138, 80),
        box(8, 8, 12, -18, 80),
      ),
      p(
        '#1e2024',
        new CylinderGeometry(6.5, 6.5, 6, 24).rotateZ(Math.PI / 2).translate(149, 64, 0),
      ),
    ],
  },
  flintlock: {
    name: '燧發槍',
    make: () => [
      p(
        DEEP,
        slab(
          [
            [-44, -62],
            [-14, -66],
            [0, -20],
            [18, 22],
            [60, 44],
            [170, 48],
            [170, 60],
            [-6, 62],
            [-30, 42],
            [-36, 0],
          ],
          25,
          5,
        ),
      ),
      p(
        '#8c9197',
        new CylinderGeometry(10, 12, 220, 28).rotateZ(-Math.PI / 2).translate(108, 68, 0),
        pipe(
          [
            [-2, 66, -10],
            [-18, 84, -10],
            [-10, 96, -10],
            [4, 92, -10],
          ],
          4,
        ),
      ),
      p(
        GOLD,
        pipe(
          [
            [22, 28, 0],
            [20, 4, 0],
            [38, -2, 0],
            [58, 10, 0],
            [62, 42, 0],
          ],
          3,
        ),
        new CylinderGeometry(12.6, 12.6, 9, 28).rotateZ(Math.PI / 2).translate(212, 68, 0),
        orb(17, -30, -66),
      ),
    ],
  },
  bow: {
    name: '弓',
    make: (r) => [
      p(
        DEEP,
        pipe(
          [
            [-60, -560, 0],
            [6, -420, 0],
            [34, -240, 0],
            [8, -70, 0],
            [0, 0, 0],
            [8, 70, 0],
            [34, 240, 0],
            [6, 420, 0],
            [-60, 560, 0],
          ],
          9,
        ),
      ),
      p(LEATHER, ...wrapped(r, -52, 52, 8)),
      p(CREAM, cyl(1.3, 1.3, -556, 556, 8).translate(-58, 0, 0)),
    ],
  },
  arrow: {
    name: '弓弦與箭',
    make: () => [
      p(
        CREAM,
        pipe(
          [
            [-0.5, 0, 0],
            [60, 250, 0],
          ],
          1.4,
        ),
        pipe(
          [
            [-0.5, 0, 0],
            [60, -250, 0],
          ],
          1.4,
        ),
      ),
      p(WOOD, new CylinderGeometry(4, 4, 420, 16).rotateZ(Math.PI / 2).translate(208, 0, 0)),
      p(
        RED,
        slab(
          [
            [8, 0],
            [2, 16],
            [48, 16],
            [62, 0],
          ],
          1.4,
        ),
        slab(
          [
            [8, 0],
            [2, -16],
            [48, -16],
            [62, 0],
          ],
          1.4,
        ),
      ),
      p(STEEL, new ConeGeometry(9, 32, 4).rotateZ(-Math.PI / 2).translate(434, 0, 0)),
    ],
  },
  knife: {
    name: '飛刀',
    make: (r) => [
      p(
        STEEL,
        blade(
          [
            [30, 8],
            [60, 13],
            [110, 9],
            [146, 0.2],
          ],
          3.4,
        ),
      ),
      p(
        DARK,
        card(13, 78, r, 4, 1.4).translate(0, -10, 0),
        hoop(8, 2.6)
          .rotateX(Math.PI / 2)
          .translate(0, -56, 0),
      ),
    ],
  },
  potion: {
    name: '藥水瓶',
    make: (r) => [
      p(
        '#8f6fc0',
        lathe([
          [0.1, -r * 0.98],
          [r * 0.7, -r * 0.9],
          [r, -r * 0.1],
          [r * 0.93, r * 0.3],
          [0.1, r * 0.34],
        ]),
      ),
      p(
        GLASS,
        lathe([
          [r * 0.94, r * 0.3],
          [r * 0.78, r * 0.7],
          [r * 0.36, r * 0.96],
          [r * 0.32, r * 1.5],
          [r * 0.46, r * 1.56],
          [r * 0.46, r * 1.66],
          [r * 0.3, r * 1.68],
        ]),
      ),
      p(WOOD, cyl(r * 0.28, r * 0.34, r * 1.55, r * 2)),
    ],
  },
  vial: {
    name: '試管',
    make: (r) => [
      p(
        '#62a88a',
        lathe([
          [0.1, -64],
          [r * 0.7, -61],
          [r, -52],
          [r, 6],
          [0.1, 6.4],
        ]),
      ),
      p(GLASS, cyl(r, r, 6, 62), hoop(r, 1.4, 62)),
      p(WOOD, cyl(r * 0.8, r * 1.05, 54, 76)),
    ],
  },
  teacup: {
    name: '茶杯',
    make: () => [
      p(
        '#f1ede4',
        lathe([
          [0.1, -30],
          [22, -30],
          [24, -26],
          [38, 4],
          [42, 32],
          [40, 32],
          [35, 6],
          [20, -20],
          [0.1, -22],
        ]).translate(-58, 0, 0),
        pipe(
          [
            [-19, 22, 0],
            [2, 24, 0],
            [10, 4, 0],
            [-4, -14, 0],
            [-28, -14, 0],
          ],
          3.6,
        ),
      ),
      p('#a8653a', cyl(37, 38.5, 18, 20).translate(-58, 0, 0)),
      p('#5d87b0', hoop(40.6, 1.2, 26).translate(-58, 0, 0)),
    ],
  },
  goblet: {
    name: '酒杯',
    make: () => [
      p(
        GOLD,
        lathe([
          [0.1, -92],
          [34, -92],
          [30, -86],
          [8, -78],
          [6, -44],
          [12, -34],
          [34, -14],
          [44, 20],
          [43, 62],
          [40, 62],
          [40, 22],
          [30, -8],
          [0.1, -20],
        ]),
      ),
      p('#8c2f3f', cyl(40, 40, 38, 40)),
      p(
        RED,
        ...Array.from({ length: 6 }, (_, i) =>
          orb(5, Math.cos((i / 6) * 6.283) * 44, 24, Math.sin((i / 6) * 6.283) * 44),
        ),
      ),
    ],
  },
  phone: {
    name: '手機',
    make: () => [
      p('#2f343b', card(74, 150, 9, 10, 1.6)),
      p('#b9d3e2', card(66, 138, 0.6, 7, 0).translate(0, 0, -4.8)),
      p('#14161a', card(28, 30, 2, 7, 0.4).translate(-17, 54, 4.8)),
    ],
  },
  key: {
    name: '鑰匙',
    make: () => [
      p(
        '#b08d4a',
        new TorusGeometry(16, 4.6, 12, 40).scale(1, 1, 0.9).translate(-10, 0, 0),
        new CylinderGeometry(4, 4, 74, 20).rotateZ(Math.PI / 2).translate(42, 0, 0),
        box(8, 20, 5, 72, -12),
        box(8, 14, 5, 58, -9),
        hoop(6, 2, 0)
          .rotateZ(Math.PI / 2)
          .translate(10, 0, 0),
      ),
    ],
  },
  magnifier: {
    name: '放大鏡',
    make: (r) => [
      p(
        DEEP,
        lathe([
          [0.1, -72],
          [r, -66],
          [r * 1.06, -30],
          [r * 0.82, 30],
          [r * 0.9, 46],
        ]),
      ),
      p(GOLD, cyl(5, 5, 44, 64), new TorusGeometry(48, 5, 14, 60).translate(0, 116, 0)),
      p(GLASS, new CylinderGeometry(45, 45, 4, 48).rotateX(Math.PI / 2).translate(0, 116, 0)),
    ],
  },
  book: {
    name: '打開的書',
    make: () => [
      p(
        '#7b3b3b',
        box(140, 212, 5, 72, 0, 5).rotateY(-0.13),
        box(140, 212, 5, -72, 0, 5).rotateY(0.13),
        box(12, 212, 5, 0, 0, 5),
      ),
      p(
        '#f3ecd9',
        box(132, 200, 15, 69, 0, -5).rotateY(-0.13),
        box(132, 200, 15, -69, 0, -5).rotateY(0.13),
      ),
      p(
        '#8a8072',
        ...[-1, 1].flatMap((s) =>
          Array.from({ length: 9 }, (_, i) =>
            box(96, 1.8, 0.5, s * 70, 70 - i * 17, -12.9).rotateY(-s * 0.13),
          ),
        ),
      ),
    ],
  },
  closedbook: {
    name: '魔法書',
    make: () => [
      p(
        '#3f4f7a',
        box(150, 210, 5, 0, 0, 17),
        box(150, 210, 5, 0, 0, -17),
        box(6, 210, 39, -74, 0, 0),
      ),
      p('#f0e6cd', box(140, 200, 29, 2, 0, 0)),
      p(
        GOLD,
        slab(starAt(8, 38, 16), 1.4).translate(0, 0, -19.6),
        hoop(52, 1.4)
          .rotateX(Math.PI / 2)
          .translate(0, 0, -19.6),
        box(24, 24, 1.4, 62, 92, -19.6),
        box(24, 24, 1.4, 62, -92, -19.6),
      ),
    ],
  },
  scroll: {
    name: '展開的卷軸',
    make: (r) => [
      p('#ead8ac', box(1.4, 150, 230, 0, 0, 0)),
      p(
        '#dcc48c',
        cyl(r, r, -78, 78).translate(0, 0, 122),
        cyl(r, r, -78, 78).translate(0, 0, -122),
      ),
      p(
        DEEP,
        ...[-1, 1].flatMap((s) => [
          cyl(6, 6, 78, 100).translate(0, 0, s * 122),
          cyl(6, 6, -100, -78).translate(0, 0, s * 122),
          orb(9, 0, 102, s * 122),
          orb(9, 0, -102, s * 122),
        ]),
      ),
    ],
  },
  rose: {
    name: '玫瑰',
    make: () => [
      p(
        '#5f8148',
        cyl(2.6, 2.6, -120, 96, 12),
        ...[-46, 34].map((y, i) =>
          slab(
            [
              [0, 0],
              [12, 10],
              [16, 26],
              [0, 46],
              [-16, 26],
              [-12, 10],
            ],
            2,
            0.8,
          )
            .rotateZ(i ? -1.1 : 1.1)
            .translate(i ? 2 : -2, y, 0),
        ),
      ),
      p(
        '#c23a52',
        lathe([
          [0.1, 92],
          [16, 96],
          [25, 112],
          [22, 130],
          [18, 126],
          [0.1, 118],
        ]),
        orb(14, 0, 122),
        ...Array.from({ length: 5 }, (_, i) =>
          new SphereGeometry(17, 20, 14)
            .scale(1, 1.05, 0.34)
            .rotateX(-0.42)
            .translate(0, 118, 15)
            .rotateY((i / 5) * Math.PI * 2),
        ),
      ),
    ],
  },
  fan: {
    name: '摺扇',
    make: () => [
      p(
        '#e7d9bf',
        ...Array.from({ length: 12 }, (_, i) =>
          box(23, 104, 1.2, 0, 150, i % 2 ? 0.9 : -0.9).rotateZ((i - 5.5) * -0.128),
        ),
      ),
      p(
        DEEP,
        ...Array.from({ length: 13 }, (_, i) =>
          box(5, 118, 2.2, 0, 50, 0).rotateZ((i - 6) * -0.128),
        ),
        new CylinderGeometry(7, 7, 11, 20).rotateX(Math.PI / 2),
      ),
      p(
        RED,
        ...Array.from({ length: 12 }, (_, i) =>
          box(24, 8, 1.6, 0, 200, i % 2 ? 0.9 : -0.9).rotateZ((i - 5.5) * -0.128),
        ),
      ),
    ],
  },
  mask: {
    name: '面具',
    make: () => [
      p(
        '#f0ebe0',
        new SphereGeometry(88, 40, 30, 0, Math.PI * 2, 0, Math.PI / 2.1)
          .scale(0.9, 0.42, 1.16)
          .rotateX(-Math.PI / 2),
      ),
      p(
        '#35302d',
        ...[-1, 1].map((s) =>
          new SphereGeometry(15, 24, 12)
            .scale(1.2, 0.6, 0.5)
            .rotateZ(s * 0.2)
            .translate(s * 30, 18, -33),
        ),
        pipe(
          [
            [-24, -44, -29],
            [0, -52, -31],
            [24, -44, -29],
          ],
          2.6,
        ),
      ),
      p(
        RED,
        ...[-1, 1].map((s) =>
          new SphereGeometry(9, 20, 12).scale(1, 1, 0.4).translate(s * 46, -14, -28),
        ),
      ),
    ],
  },
} satisfies Record<string, { name: string; make: Build }>;
export type PropId = keyof typeof MODELS;
export const isProp = (v: unknown): v is PropId => typeof v === 'string' && v in MODELS;
export const propName = (id: PropId): string => MODELS[id].name;

/* ---------- 同一種握法可以換什麼 ---------- */

interface Family {
  /** 握住的地方多粗 */
  r: number;
  list: readonly PropId[];
}
const POLES = [
  'sword',
  'dagger',
  'axe',
  'hammer',
  'spear',
  'staff',
  'torch',
  'club',
  'flashlight',
  'umbrella',
  'mic',
] as const;
const PENS = ['pencil', 'quill', 'brush', 'pen', 'wand', 'chalk'] as const;
const DESKS = ['table', 'tablet', 'stone', 'piano'] as const;
const EDGES = ['hold', 'ledge', 'rock'] as const;
/** 動作檔裡的道具種類 → 第一個是原本的樣子 */
export const FAMILY = {
  rail: { r: 15, list: ['pole', ...POLES] },
  grip: { r: 21, list: ['grip', 'pole', ...POLES] },
  rope: { r: 11, list: ['rope', 'chain', 'vine'] },
  line: { r: 15, list: ['longpole', 'rope', 'chain', 'vine'] },
  rim: { r: 9, list: ['ring', 'wreath'] },
  ball: { r: 35, list: ['ball', 'crystal', 'apple', 'd20', 'fireball', 'snowball', 'potion'] },
  bead: { r: 7.5, list: ['bead', 'gem', 'die', 'pill'] },
  card: { r: 3.4, list: ['tarot', 'charm', 'photo', 'poker'] },
  token: { r: 14, list: ['coin', 'chip', 'band'] },
  knob: { r: 24, list: ['knob', 'doorknob', 'gemknob'] },
  case: { r: 13, list: ['suitcase', 'lantern', 'basket'] },
  stylus: { r: 5.75, list: PENS },
  paper: { r: 1, list: ['paper', 'parchment'] },
  pad: { r: 6, list: ['tablet', 'table', 'stone', 'piano'] },
  button: { r: 6, list: ['tablet', 'table', 'stone', 'piano'] },
  track: { r: 6, list: ['tablet', 'table', 'stone', 'piano'] },
  spread: { r: 6, list: ['tablet', 'table', 'stone'] },
  keys: { r: 6, list: DESKS },
  slider: { r: 6, list: ['tablet', 'table', 'stone'] },
  jug: { r: 15, list: EDGES },
  crimp: { r: 14, list: ['crimp', 'rock'] },
  slab: { r: 68, list: ['slope'] },
  pocket: { r: 12, list: ['pocket'] },
  lever: { r: 4.7, list: ['lever'] },
  bar: { r: 15, list: ['bar', 'longpole', 'spear'] },
  tube: { r: 21, list: ['tube', 'scrollcase'] },
  cap: { r: 21, list: ['cap', 'scrollcap'] },
} as const satisfies Record<string, Family>;
export type FamilyId = keyof typeof FAMILY;

/** 道具種類（可以寫成「種類:換成什麼」或「#道具:粗細」）→ 每一塊 */
export function propPieces(kind: string): Piece[] {
  const [base = '', swap] = kind.split(':');
  if (base.startsWith('#')) {
    const id = base.slice(1);
    return isProp(id) ? (MODELS[id].make as Build)(Number(swap) || 14) : [];
  }
  const f: Family | undefined = FAMILY[base as FamilyId];
  if (!f) return [];
  const id = isProp(swap) && f.list.includes(swap) ? swap : f.list[0]!;
  const out = (MODELS[id].make as Build)(f.r);
  /* 塔羅牌這類直的牌，捏在下緣 */
  if (base === 'card') for (const v of out) v.geometry.translate(0, 22, 0);
  return out;
}

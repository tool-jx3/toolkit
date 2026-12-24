/** 裝飾的形狀：巧克力、餅乾圖案、跑團小物、花與糖。 */
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  OctahedronGeometry,
  Path,
  PlaneGeometry,
  Shape,
  type ShapePath,
  SRGBColorSpace,
  TetrahedronGeometry,
} from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { charmPath } from '@/core/vector/charms';
import { type EmblemId, emblemShapes } from '@/core/vector/emblems';
import {
  bake,
  CRUST,
  type Look,
  type Maker,
  one,
  ringBalls,
  round,
  WHITE,
  WOOD,
} from './forms-food';
import {
  aim,
  ball,
  build,
  curve,
  dice,
  type Form,
  fbm,
  join,
  lathe,
  many,
  mix,
  noise,
  type Paint,
  type Part,
  painted,
  put,
  type RGB,
  rgb,
  skin,
  slab,
  spread,
  step,
  TAU,
  times,
  tube,
  type V3,
} from './mold';

const DARK = rgb('#2b1c18');
const LEAF = rgb('#4f8a3c');
const GOLD = rgb('#f0bf55');

/* ---------- 平面的圖案 ---------- */

const loader = new SVGLoader();
/** SVG 路徑（中心 0、約 100 寬、y 往下）→ 輪廓；size 是高 */
function outlines(d: string, size: number): Shape[] {
  const doc = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  const k = size / 100;
  return doc.paths.flatMap((p: ShapePath) =>
    p.toShapes().map((s: Shape) => {
      /* y 反過來時，外圈與洞的方向也反過來 */
      const flip = (q: Path | Shape) =>
        q
          .getPoints(8)
          .map((v) => v.clone().set(v.x * k, -v.y * k))
          .reverse();
      const out = new Shape(flip(s));
      out.holes = s.holes.map((h) => new Path(flip(h)));
      return out;
    }),
  );
}
/** 54 種紋樣做成立體的片 */
export function emblemSlab(id: EmblemId, size: number, thick: number, color: Paint) {
  const list: BufferGeometry[] = [];
  for (const s of emblemShapes(id, { fill: '#000' })) {
    if (s.type !== 'path') continue;
    if (s.fill)
      for (const o of outlines(s.d, size))
        list.push(slab(o, thick, color, { bevel: 0.05, curveSegments: 4 }));
    else if (s.stroke) {
      const doc = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${s.d}"/></svg>`);
      const w = ((s.width ?? 4) * size) / 200;
      for (const p of doc.paths)
        for (const sub of p.subPaths) {
          const pts = sub.getPoints(6).map((v) => [(v.x * size) / 100, (-v.y * size) / 100, 0]);
          if (pts.length > 1)
            list.push(
              tube((t) => curve(pts, t) as unknown as V3, w, color, {
                nu: 8,
                nv: pts.length * 3,
                flat: 1,
              }),
            );
        }
    }
  }
  return join(list);
}
const flatBalls = (w: number, h: number, r: number, y = 0): Form['balls'] => {
  const nx = Math.max(1, Math.round(w / r / 1.6));
  const ny = Math.max(1, Math.round(h / r / 1.6));
  return Array.from(
    { length: nx * ny },
    (_, i) =>
      [
        nx > 1 ? ((i % nx) / (nx - 1) - 0.5) * (w - r * 2) : 0,
        y + (ny > 1 ? (Math.floor(i / nx) / (ny - 1) - 0.5) * (h - r * 2) : 0),
        0,
        r,
      ] as const,
  );
};
const rounded = (w: number, h: number, r: number): Shape => {
  const s = new Shape();
  const [x, y] = [w / 2, h / 2];
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
};
const poly = (pts: readonly (readonly number[])[]): Shape => {
  const s = new Shape();
  pts.forEach((p, i) => {
    if (i) s.lineTo(p[0] as number, p[1] as number);
    else s.moveTo(p[0] as number, p[1] as number);
  });
  s.closePath();
  return s;
};
/** 圓滑的封閉輪廓（通過每一點） */
const blob = (pts: readonly (readonly number[])[], n = 8): Shape => {
  const loop = [...pts, ...pts.slice(0, 3)];
  const total = pts.length * n;
  return poly(
    Array.from({ length: total }, (_, i) => curve(loop, (1 + i / n) / (loop.length - 1))),
  );
};
const mirrored = (right: readonly (readonly [number, number])[]) => [
  ...right,
  ...[...right].reverse().map(([x, y]) => [-x, y] as const),
];

/** 紋樣餅乾：餅乾上凸起糖霜的圖案 */
export const emblemCookie =
  (id: EmblemId): Maker =>
  ({ a, b, seed }) => {
    const n = 14;
    const s = blob(
      Array.from({ length: n }, (_, i) => {
        const t = (i / n) * TAU;
        const r = 1.7 + (i % 2 ? 0.07 : -0.07);
        return [Math.cos(t) * r, Math.sin(t) * r];
      }),
      5,
    );
    const g = emblemSlab(id, 2.35, 0.14, b);
    return {
      parts: [
        one('baked', slab(s, 0.42, bake(a, seed), { bevel: 0.12 })),
        one('cream', put(g.clone(), [0, 0, 0.25]), put(g, [0, 0, -0.25], [0, 180, 0])),
      ],
      balls: flatBalls(3.3, 3.3, 0.45),
      stick: -0.84,
    };
  };
export const emblemChoco =
  (id: EmblemId): Maker =>
  ({ a }) => ({
    parts: [one('choco', emblemSlab(id, 3.6, 0.3, a))],
    balls: flatBalls(2.6, 3, 0.45, 0.1),
    stick: -1.03,
  });
/** 插籤：紋樣在上面，下面一根細棒 */
export const emblemPick =
  (id: EmblemId): Maker =>
  ({ a, b }) => ({
    parts: [
      one('metal', put(emblemSlab(id, 2.7, 0.22, a), [0, 6.2, 0])),
      one(
        'metal',
        tube((t) => [0, t * 5.4, 0], 0.075, b, { nu: 10, nv: 4 }),
        put(ball(0.17, b, { nu: 14, nv: 10 }), [0, 4.8, 0]),
      ),
    ],
    balls: [
      [0, 5.6, 0, 0.7],
      [0, 6.6, 0, 0.7],
    ],
    stick: 2.4,
  });

/* ---------- 巧克力 ---------- */

export const bar: Maker = ({ a }) => {
  const list: BufferGeometry[] = [slab(rounded(2.5, 3.6, 0.08), 0.28, a, { bevel: 0.05 })];
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 3; j++)
      for (const z of [1, -1])
        list.push(
          put(
            painted(new CylinderGeometry(0.58, 0.76, 0.16, 4), a),
            [(i - 0.5) * 1.17, (j - 1) * 1.13, z * 0.2],
            [z * 90, 0, 0],
            [1, 1, 1],
          ),
        );
  /* 四角柱轉 45 度才會和邊平行 */
  for (let i = 1; i < list.length; i++) {
    const g = list[i] as BufferGeometry;
    g.computeBoundingBox();
    const c = g.boundingBox;
    if (!c) continue;
    const [x, y] = [(c.min.x + c.max.x) / 2, (c.min.y + c.max.y) / 2];
    g.translate(-x, -y, 0)
      .rotateZ(Math.PI / 4)
      .translate(x, y, 0);
  }
  return { parts: [one('choco', ...list)], balls: flatBalls(2.4, 3.4, 0.4), stick: -0.8 };
};
export const curl: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const turns = 2.4;
  return {
    parts: [
      one(
        'choco',
        skin(
          130,
          6,
          (u, v) => {
            const ang = u * turns * TAU + g.range(0, 0);
            const r = 0.75 + Math.sin(u * Math.PI) * 0.12;
            return [Math.cos(ang) * r, u * 4 + (v - 0.5) * 0.85, Math.sin(ang) * r];
          },
          (_u, v) => mix(a, b, step(0.42, 0.5, v) * step(0.58, 0.5, v)),
          false,
        ),
      ),
    ],
    balls: [1, 2, 3].map((y) => [0, y, 0, 0.8] as const),
    stick: 0.6,
  };
};
export const ringChoco: Maker = ({ a }) => ({
  parts: [
    one(
      'choco',
      put(
        skin(
          96,
          4,
          (u, v) => {
            const t = u * TAU;
            return [Math.cos(t) * 1.7, 1.7 + Math.sin(t) * 1.7, (v - 0.5) * 0.62];
          },
          a,
        ),
        [0, 0, 0],
        [0, 30, 0],
      ),
    ),
  ],
  balls: ringBalls(10, 1.7, 0, 0.32).map(([x, , z, r]) => [x, z + 1.7, 0, r] as const),
  stick: 0.7,
});
/** 不規則的薄片 */
export const shard: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const pts = [
    [-0.5, -0.4],
    [0.55, -0.5],
    [1.15, 1.1],
    [1.4, 2.7],
    [0.55, 3.2 + g.next()],
    [-0.1, 2.7],
    [-0.75, 3.5 + g.next() * 0.6],
    [-1.25, 1.7],
  ].map(([x, y]) => [(x as number) + g.signed() * 0.18, (y as number) + g.signed() * 0.18]);
  const geo = slab(
    poly(pts),
    0.13,
    (_u, _v, [x, y]) => mix(a, b, step(0.6, 0.72, fbm(x * 1.2 + seed, y * 1.2, 0, 3))),
    { bevel: 0.03 },
  );
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++)
    p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 1.3 + p.getY(i) * 0.5) * 0.14);
  geo.computeVertexNormals();
  return { parts: [one('choco', geo)], balls: flatBalls(1.8, 3, 0.4, 1.6), stick: 0.8 };
};
export const truffle: Maker = ({ a, b, seed }) => {
  const s = seed;
  return {
    parts: [
      one('choco', ball(0.95, a, { nu: 40, nv: 28 })),
      one(
        'choco',
        tube(
          (t) => {
            const k = (t - 0.5) * 2;
            const w = Math.sin(t * Math.PI * 9 + s) * 0.62;
            const l = Math.hypot(k * 0.8, w);
            return [k * 0.8, Math.sqrt(Math.max(0, 0.96 - l * l)) * 0.99, w];
          },
          0.055,
          b,
          { nu: 7, nv: 140 },
        ),
      ),
    ],
    balls: round(0.93),
  };
};
const pair = (make: (s: number) => BufferGeometry, apart: number, tilt: number, y = 0) =>
  [-1, 1].map((s) => put(make(s), [s * apart, y, 0], [0, 0, -s * tilt]));
export const catEars: Maker = ({ a, b }) => {
  const ear = (k: number, c: RGB, z: number) => () => {
    const g = slab(
      blob([
        [-0.95, -0.5],
        [0, -0.7],
        [0.95, -0.5],
        [0.72, 0.65],
        [0.12, 1.7],
        [-0.12, 1.7],
        [-0.72, 0.65],
      ]),
      0.3,
      c,
      { bevel: 0.12 },
    );
    return put(g, [0, 0.12 * (1 - k), z], [0, 0, 0], [k, k, k]);
  };
  return {
    parts: [
      one('choco', ...pair(ear(1, a, 0), 1.3, 16, 0.7)),
      one('choco', ...pair(ear(0.62, b, 0.13), 1.3, 16, 0.7)),
    ],
    balls: [
      [-1.35, 1, 0, 0.6],
      [1.35, 1, 0, 0.6],
    ],
    stick: 0.7,
  };
};
export const bunnyEars: Maker = ({ a, b }) => {
  const ear = (k: number, c: RGB, z: number) => () =>
    put(
      slab(
        blob([
          [-0.4, -0.8],
          [0.4, -0.8],
          [0.68, 1.1],
          [0.45, 2.9],
          [0, 3.35],
          [-0.45, 2.9],
          [-0.68, 1.1],
        ]),
        0.3,
        c,
        { bevel: 0.12 },
      ),
      [0, 0.5 * (1 - k), z],
      [0, 0, 0],
      [k * 0.9, k, k],
    );
  return {
    parts: [
      one('choco', ...pair(ear(1, a, 0), 0.8, 10, 0.8)),
      one('choco', ...pair(ear(0.64, b, 0.14), 0.8, 10, 0.8)),
    ],
    balls: [
      [-1.05, 2.2, 0, 0.6],
      [1.05, 2.2, 0, 0.6],
    ],
    stick: 0.8,
  };
};
export const horns: Maker = ({ a, b }) => ({
  parts: [
    one(
      'choco',
      ...[-1, 1].map((s) =>
        tube(
          (t) => [s * (0.95 + Math.sin(t * 2.5) * 0.85), -0.5 + t * 3.1, Math.sin(t * 2) * -0.2],
          (v) => 0.52 * (1 - v) ** 0.75 + 0.02,
          (_u, v) => mix(a, b, step(0.45, 1, v)),
          { nu: 20, nv: 44, lobe: (_u, v) => 1 + 0.05 * Math.sin(v * 60) },
        ),
      ),
    ),
  ],
  balls: [
    [-1.6, 1, 0, 0.45],
    [1.6, 1, 0, 0.45],
  ],
  stick: 0.6,
});
export const batWings: Maker = ({ a, b }) => {
  const s = [
    [0.1, 0.5],
    [0.8, 1.5],
    [1.6, 2.5],
    [2, 2.2],
    [3.1, 2.1],
    [3.7, 1],
    [3.45, -0.1],
    [2.95, 0.42],
    [2.4, 0.45],
    [2.1, -0.35],
    [1.6, 0.15],
    [1.05, 0.1],
    [0.7, -0.6],
    [0.1, -0.5],
  ];
  const wing = (k: number) => {
    const g = slab(poly(s), 0.18, a, { bevel: 0.05 });
    const ribs = [
      [3.6, 0.95],
      [2.42, 0.45],
      [2.05, -0.2],
      [0.72, -0.45],
    ].map(([x, y]) =>
      tube(
        (t) => [1.65 + ((x as number) - 1.65) * t, 2.35 + ((y as number) - 2.35) * t, 0.1],
        (v) => 0.075 * (1 - v * 0.5),
        b,
        { nu: 6, nv: 4 },
      ),
    );
    return put(join([g, ...ribs]), [0, 0, 0], [0, k > 0 ? -18 : 198, 0]);
  };
  const right = wing(1);
  const left = wing(1);
  const p = left.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i));
  const idx = left.index;
  if (idx)
    for (let i = 0; i < idx.count; i += 3) {
      const t = idx.getX(i);
      idx.setX(i, idx.getX(i + 1));
      idx.setX(i + 1, t);
    }
  left.computeVertexNormals();
  return {
    parts: [one('choco', right, left)],
    balls: [
      [-2.2, 1.2, 0.4, 0.6],
      [2.2, 1.2, 0.4, 0.6],
    ],
    stick: 0.6,
  };
};
export const angelWings: Maker = ({ a, b }) => {
  const list: BufferGeometry[] = [];
  for (const s of [-1, 1])
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 6 - row; i++) {
        const t = i / (5 - row);
        const deg = 8 + t * 92;
        const len = (2.9 - row * 0.75) * (1 - t * 0.42);
        const g = put(
          ball(1, (_u, v) => mix(b, a, step(0, 0.8, v)), { nu: 12, nv: 10 }),
          [0, len / 2, 0],
          [0, 0, 0],
          [0.34 - row * 0.04, len / 2, 0.08],
        );
        list.push(put(g, [s * 0.28, 0.1 + row * 0.12, row * 0.1], [0, s * -14, -s * deg]));
      }
  return {
    parts: [one('petal', ...list)],
    balls: [
      [-1.6, 1.2, 0, 0.7],
      [1.6, 1.2, 0, 0.7],
    ],
    stick: 0.4,
  };
};
export const butterfly: Maker = ({ a, b, seed }) => {
  const half = [
    [0.05, 0.2],
    [0.5, 1.3],
    [1.5, 1.95],
    [2.15, 1.5],
    [1.9, 0.55],
    [1.05, 0.05],
    [1.65, -0.45],
    [1.5, -1.3],
    [0.8, -1.5],
    [0.25, -0.75],
  ];
  const list = [-1, 1].map((s) => {
    const wing = skin(
      40,
      18,
      (u, v) => {
        const p = curve([...half, half[0] as number[]], u);
        const [cx, cy] = [0.95, 0.15];
        return [
          (cx + ((p[0] as number) - cx) * v) * s,
          cy + ((p[1] as number) - cy) * v,
          (cx + ((p[0] as number) - cx) * v) * 0.42,
        ];
      },
      (u, v) => {
        const vein = step(0.42, 0.5, Math.abs(((u * 13) % 1) - 0.5)) * step(0.3, 0.6, v) * 0.6;
        const spot = step(0.86, 0.9, v) * step(0.32, 0.2, Math.abs(((u * 17 + seed) % 1) - 0.5));
        return mix(mix(a, b, Math.max(vein, step(0.8, 0.84, v))), WHITE, spot);
      },
    );
    return wing;
  });
  return {
    parts: [
      one('petal', ...list.map((g) => put(g, [0, 0.8, 0]))),
      one(
        'choco',
        tube(
          (t) => [0, -0.5 + t * 2.1, 0.02],
          (v) => 0.05 + 0.08 * Math.sin(v * Math.PI),
          DARK,
          { nu: 8, nv: 12 },
        ),
        ...[-1, 1].map((s) =>
          tube(
            (t) => [s * t * 0.55, 1.55 + t * 0.7 - t * t * 0.1, 0.1 * t],
            (v) => 0.02 + (v > 0.92 ? 0.035 : 0),
            DARK,
            { nu: 5, nv: 10 },
          ),
        ),
      ),
    ],
    balls: [
      [-1.1, 1, 0.4, 0.6],
      [1.1, 1, 0.4, 0.6],
      [0, 0.4, 0, 0.5],
    ],
  };
};
/** 魔法陣：巧克力的線 */
export const circleRune: Maker = ({ a, b }) => {
  const r = 1.85;
  const hoop = (k: number, w: number) =>
    tube((t) => [Math.cos(t * TAU) * k, Math.sin(t * TAU) * k, 0], w, a, {
      nu: 8,
      nv: 90,
      closed: true,
    });
  const pts = Array.from({ length: 5 }, (_, i) => {
    const t = Math.PI / 2 + ((i * 2) / 5) * TAU;
    return [Math.cos(t) * 1.42, Math.sin(t) * 1.42] as const;
  });
  const lines = pts.map((p, i) => {
    const q = pts[(i + 1) % 5] as readonly [number, number];
    return tube((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0.02], 0.055, a, {
      nu: 7,
      nv: 6,
    });
  });
  const marks = Array.from({ length: 20 }, (_, i) => {
    const t = (i / 20) * TAU;
    const k = i % 2 ? 0.07 : 0.12;
    return tube(
      (s) => [
        Math.cos(t) * (1.64 + (s - 0.5) * k * 2),
        Math.sin(t) * (1.64 + (s - 0.5) * k * 2),
        0,
      ],
      0.035,
      b,
      { nu: 6, nv: 2 },
    );
  });
  return {
    parts: [
      one('choco', hoop(r, 0.085), hoop(1.42, 0.06), ...lines),
      one('metal', ...marks, put(ball(0.2, b, { nu: 16, nv: 12 }), [0, 0, 0.04])),
    ].map((p) => ({ ...p, geo: put(p.geo, [0, r, 0]) })),
    balls: ringBalls(9, 1.6, 0, 0.3).map(([x, , z]) => [x, z + r, 0, 0.32] as const),
    stick: 0.6,
  };
};

/* ---------- 圖片與文字 ---------- */

/** 餅乾、巧克力片上印字或圖：draw 畫在方形畫布上 */
export function printed(
  l: Look,
  look: 'choco' | 'baked' | 'wafer',
  image: HTMLCanvasElement | null,
  ratio: number,
): Form {
  /* 面積差不多一樣大，長寬照圖 */
  const w = Math.min(4.4, 3 * Math.sqrt(ratio));
  const h = Math.min(3.8, w / ratio);
  const width = Math.min(w, h * ratio);
  const thick = look === 'wafer' ? 0.1 : 0.34;
  const s = rounded(width, h, look === 'choco' ? 0.14 : 0.32);
  const base = slab(s, thick, look === 'choco' ? l.a : bake(l.a, l.seed), {
    bevel: look === 'wafer' ? 0.02 : 0.1,
  });
  const parts: Part[] = [one(look === 'choco' ? 'choco' : 'baked', base)];
  if (image) {
    const map = new CanvasTexture(image);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    const face = (z: number) => {
      const g = new PlaneGeometry(width * 0.92, h * 0.92, 1, 1);
      g.setAttribute('color', new Float32BufferAttribute(new Array(12).fill(1), 3));
      g.translate(0, 0, thick / 2 + 0.012);
      if (z < 0) g.rotateY(Math.PI);
      return g;
    };
    parts.push({ mat: 'plain', geo: face(1), map }, { mat: 'plain', geo: face(-1), map });
  }
  return { parts, balls: flatBalls(width, h, 0.42), stick: 0.14 * Math.min(h, 1.8) - h / 2 };
}
/** 自己畫的巧克力線：strokes 是 0～100 的點（y 往下） */
export function drawn(l: Look, strokes: readonly (readonly number[])[]): Form {
  const k = 4 / 100;
  const list: BufferGeometry[] = [];
  let low = 99;
  let high = -99;
  let side = 0;
  for (const s of strokes) {
    const pts: number[][] = [];
    for (let i = 0; i + 1 < s.length; i += 2) {
      const [x, y] = [((s[i] as number) - 50) * k, (100 - (s[i + 1] as number)) * k];
      pts.push([x, y, 0]);
      low = Math.min(low, y);
      high = Math.max(high, y);
      side = Math.max(side, Math.abs(x));
    }
    if (pts.length === 1)
      list.push(put(ball(0.16, l.a, { nu: 14, nv: 10 }), pts[0] as unknown as V3));
    else if (pts.length > 1)
      list.push(
        tube(
          (t) => curve(pts, t) as unknown as V3,
          (v) => 0.135 * (0.92 + 0.12 * noise(v * pts.length, l.seed, 0)),
          l.a,
          {
            nu: 10,
            nv: Math.min(240, pts.length * 3),
            flat: 0.8,
          },
        ),
      );
  }
  if (!list.length) list.push(ball(0.16, l.a, { nu: 14, nv: 10 }));
  if (low > high) [low, high, side] = [0, 0.3, 0.2];
  const g = join(list);
  g.translate(0, -low, 0);
  return {
    parts: [one('choco', g)],
    balls: flatBalls(side * 2, high - low, 0.35, (high - low) / 2),
    stick: 0.7,
  };
}
/** 插著的小旗子 */
export function flag(l: Look, image: HTMLCanvasElement | null): Form {
  const wave = (x: number) => Math.sin(x * 2.1) * 0.16;
  const map = image ? new CanvasTexture(image) : undefined;
  if (map) {
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
  }
  const cloth = new PlaneGeometry(3.4, 1.7, 24, 1);
  const p = cloth.getAttribute('position');
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, p.getX(i) + 1.72, p.getY(i) + 6.2, wave(p.getX(i) + 1.7));
  cloth.setAttribute(
    'color',
    new Float32BufferAttribute(new Array(p.count).fill([...(map ? [1, 1, 1] : l.a)]).flat(), 3),
  );
  cloth.computeVertexNormals();
  return {
    parts: [
      map ? { mat: 'petal', geo: cloth, map } : { mat: 'petal', geo: cloth },
      one(
        'baked',
        tube((t) => [0, t * 7.2, 0], 0.075, WOOD, { nu: 8, nv: 6 }),
      ),
      one('metal', put(ball(0.15, l.b, { nu: 14, nv: 10 }), [0, 7.25, 0])),
    ],
    balls: [
      [1, 6.2, 0, 0.8],
      [2.4, 6.2, 0, 0.8],
    ],
    stick: 2.6,
  };
}

/* ---------- 跑團小物 ---------- */

type Solid = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20';
const d10 = (r: number): BufferGeometry => {
  const ring = Array.from({ length: 10 }, (_, i) => {
    const t = (i / 10) * TAU;
    return [Math.cos(t) * r, (i % 2 ? 1 : -1) * 0.105 * r, Math.sin(t) * r];
  });
  const pos: number[] = [];
  for (let i = 0; i < 10; i++) {
    const [a, b, c] = [ring[i], ring[(i + 1) % 10], ring[(i + 2) % 10]] as [
      number[],
      number[],
      number[],
    ];
    const top = i % 2 === 0;
    const tip = [0, top ? r : -r, 0];
    /* 上半的面從低點出發經過高點 */
    if (top) pos.push(...tip, ...c, ...b, ...tip, ...b, ...a);
    else pos.push(...tip, ...a, ...b, ...tip, ...b, ...c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};
/** 骰子糖：每一面有數字 */
export const die =
  (kind: Solid): Maker =>
  ({ a, b, seed }) => {
    const r = kind === 'd4' ? 1.5 : 1.25;
    const raw =
      kind === 'd4'
        ? new TetrahedronGeometry(r)
        : kind === 'd6'
          ? new BoxGeometry(1.7, 1.7, 1.7)
          : kind === 'd8'
            ? new OctahedronGeometry(r)
            : kind === 'd10'
              ? d10(r)
              : kind === 'd12'
                ? new DodecahedronGeometry(r)
                : new IcosahedronGeometry(r);
    const solid = raw.index ? raw.toNonIndexed() : raw;
    /* 找出每一面（法線相同的三角形） */
    const p = solid.getAttribute('position');
    const faces: { n: V3; c: [number, number, number]; m: number; up: V3 }[] = [];
    for (let i = 0; i < p.count; i += 3) {
      const v = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]) as [
        number[],
        number[],
        number[],
      ];
      const e = [0, 1].map((k) =>
        [0, 1, 2].map(
          (q) => ((v[k + 1] as number[])[q] as number) - ((v[0] as number[])[q] as number),
        ),
      ) as [number[], number[]];
      const n0 = [
        (e[0][1] as number) * (e[1][2] as number) - (e[0][2] as number) * (e[1][1] as number),
        (e[0][2] as number) * (e[1][0] as number) - (e[0][0] as number) * (e[1][2] as number),
        (e[0][0] as number) * (e[1][1] as number) - (e[0][1] as number) * (e[1][0] as number),
      ];
      const l = Math.hypot(...n0) || 1;
      const n = n0.map((x) => x / l) as unknown as V3;
      let f = faces.find((x) => x.n[0] * n[0] + x.n[1] * n[1] + x.n[2] * n[2] > 0.995);
      if (!f) {
        f = { n, c: [0, 0, 0], m: 0, up: v[0] as unknown as V3 };
        faces.push(f);
      }
      for (const q of v) for (let k = 0; k < 3; k++) f.c[k] = (f.c[k] as number) + (q[k] as number);
      f.m += 3;
    }
    const art = document.createElement('canvas');
    art.width = 640;
    art.height = 512;
    const ctx = art.getContext('2d') as CanvasRenderingContext2D;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 84px Georgia, "Times New Roman", serif';
    const n = faces.length;
    faces.forEach((_f, i) => {
      const [x, y] = [(i % 5) * 128 + 64, Math.floor(i / 5) * 128 + 64];
      const say = kind === 'd10' ? String(i) : String(i + 1);
      if (kind === 'd6') {
        const at: Record<number, number[][]> = {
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
            [1, -1],
            [-1, 1],
            [1, 1],
          ],
          5: [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
            [0, 0],
          ],
          6: [
            [-1, -1],
            [1, -1],
            [-1, 0],
            [1, 0],
            [-1, 1],
            [1, 1],
          ],
        };
        for (const [dx, dy] of at[i + 1] ?? []) {
          ctx.beginPath();
          ctx.arc(x + (dx as number) * 34, y + (dy as number) * 34, 12, 0, TAU);
          ctx.fill();
        }
      } else {
        ctx.fillText(say, x, y + 6);
        if (n > 8 && (say === '6' || say === '9')) ctx.fillRect(x - 20, y + 42, 40, 7);
      }
    });
    const map = new CanvasTexture(art);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    const size = { d4: 0.95, d6: 1.45, d8: 0.95, d10: 0.72, d12: 0.95, d20: 0.68 }[kind];
    const decals: BufferGeometry[] = faces.map((f, i) => {
      const c = f.c.map((x) => x / f.m) as unknown as V3;
      const g = new PlaneGeometry(size, size);
      const uv = g.getAttribute('uv');
      for (let k = 0; k < 4; k++)
        uv.setXY(k, ((i % 5) + uv.getX(k)) / 5, 1 - (Math.floor(i / 5) + 1 - uv.getY(k)) / 4);
      g.setAttribute('color', new Float32BufferAttribute([...b, ...b, ...b, ...b], 3));
      /* 平面的 z 對著面的法線，y 對著一個頂點 */
      const z = f.n;
      const u = [0, 1, 2].map((k) => (f.up[k] as number) - (c[k] as number));
      const d = (u[0] as number) * z[0] + (u[1] as number) * z[1] + (u[2] as number) * z[2];
      const yy =
        kind === 'd6'
          ? Math.abs(z[1]) > 0.9
            ? [0, 0, 1]
            : [0, 1, 0]
          : u.map((x, k) => x - d * (z[k] as number));
      const l = Math.hypot(...(yy as [number, number, number])) || 1;
      const y = yy.map((x) => x / l) as unknown as V3;
      const x: V3 = [
        y[1] * z[2] - y[2] * z[1],
        y[2] * z[0] - y[0] * z[2],
        y[0] * z[1] - y[1] * z[0],
      ];
      const q = g.getAttribute('position');
      const nn = g.getAttribute('normal');
      for (let k = 0; k < 4; k++) {
        const [px, py] = [q.getX(k), q.getY(k)];
        q.setXYZ(
          k,
          c[0] + x[0] * px + y[0] * py + z[0] * 0.012,
          c[1] + x[1] * px + y[1] * py + z[1] * 0.012,
          c[2] + x[2] * px + y[2] * py + z[2] * 0.012,
        );
        nn.setXYZ(k, z[0], z[1], z[2]);
      }
      return g;
    });
    const body = painted(solid, (_u, _v, q) =>
      times(a, 0.8 + fbm(q[0] * 1.4 + seed, q[1] * 1.4, q[2] * 1.4) * 0.45),
    );
    body.computeVertexNormals();
    return {
      parts: [
        { mat: 'candy', geo: body },
        { mat: 'plain', geo: join(decals), map },
      ],
      balls: kind === 'd6' ? [[0, 0, 0, 0.95]] : round(kind === 'd4' ? 0.7 : r * 0.9),
    };
  };
export const skull: Maker = ({ a, seed }) => {
  const socket = (x: number, y: number, cx: number, cy: number, w: number, h: number) =>
    step(1, 0.55, Math.hypot((x - cx) / w, (y - cy) / h));
  const head = skin(
    90,
    70,
    (u, v) => {
      const t = u * TAU;
      const b = (v - 0.5) * Math.PI;
      let [x, y, z] = [Math.cos(b) * Math.cos(t), Math.sin(b), Math.cos(b) * Math.sin(t)];
      const jaw = step(-0.2, -0.75, y);
      x *= 1.12 - jaw * 0.42;
      z = z * 1.24 + (z > 0 ? 0 : -0.1);
      if (z > 0) z *= 1 - jaw * 0.12;
      y = y * 1.12 - jaw * 0.32;
      if (z > 0) {
        const s = Math.max(
          socket(x, y, 0.42, -0.02, 0.36, 0.34),
          socket(x, y, -0.42, -0.02, 0.36, 0.34),
        );
        const nose = socket(x, y, 0, -0.46, 0.15, 0.22);
        z -= s * 0.42 + nose * 0.26;
        z += 0.14 * Math.exp(-(((y - 0.42) / 0.2) ** 2)) * step(0.95, 0.5, Math.abs(x));
        if (y < -0.72)
          z -= 0.05 * step(0.35, 0.5, Math.abs(((x * 4.4 + 0.5) % 1) + (x < 0 ? 1 : 0) - 0.5));
      }
      return [x, y, z];
    },
    (_u, _v, [x, y, z]) => {
      if (z > 0) {
        const s = Math.max(
          socket(x, y, 0.42, -0.02, 0.36, 0.34),
          socket(x, y, -0.42, -0.02, 0.36, 0.34),
          socket(x, y, 0, -0.46, 0.15, 0.22),
        );
        const line =
          y < -0.72 && y > -1.3
            ? step(0.44, 0.49, Math.abs(((((x * 4.4) % 1) + 1) % 1) - 0.5)) * 0.75
            : 0;
        const bite = Math.exp(-(((y + 1.0) / 0.035) ** 2)) * step(0.62, 0.5, Math.abs(x)) * 0.8;
        return mix(
          times(a, 0.95 + noise(x * 4 + seed, y * 4, z * 4) * 0.1),
          times(a, 0.06),
          Math.max(step(0.1, 0.7, s), line, bite),
        );
      }
      return a;
    },
  );
  return {
    parts: [one('petal', head)],
    balls: [
      [0, 0.1, 0, 1.12],
      [0, -0.75, 0.35, 0.72],
    ],
  };
};
export const eyeball: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'candy',
      ball(
        1.05,
        (_u, _v, [x, y, z]) => {
          const q = Math.hypot(x, y) / 1.05;
          const t = Math.atan2(y, x);
          if (z > 0) {
            if (q < 0.2) return DARK;
            if (q < 0.5)
              return mix(
                times(a, 0.35 + noise(t * 8, q * 3, seed) * 0.95),
                DARK,
                step(0.44, 0.5, q),
              );
          }
          const back = step(0.4, -0.9, z);
          const vein =
            step(0.055, 0.015, Math.abs(noise(t * 2.2 + seed, z * 3, 1) - 0.5)) *
            step(0.55, 0.05, z);
          return mix(WHITE, b, Math.max(vein * 0.85, back * 0.4));
        },
        { nu: 130, nv: 90 },
      ),
    ),
  ],
  balls: round(1.02),
});
/** 觸手：越上面越細、捲起來，內側有吸盤 */
export const tentacle: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const [k, spin] = [g.range(0.9, 1.15), g.signed() * 0.6];
  const path = (t: number): V3 => {
    const bend = t < 0.5 ? 0 : (t - 0.5) * 2;
    const ang = bend ** 1.3 * 6.6 * k;
    const r = 1.15 * (1 - bend * 0.62);
    const base: V3 = [Math.sin(t * 5) * 0.4 * (1 - bend), Math.min(t, 0.5) * 8.4, 0];
    const cx = base[0] + 1.15;
    return bend > 0
      ? [cx - Math.cos(ang) * r, 4.2 + Math.sin(ang) * r, bend * 0.5 * spin]
      : [base[0] + step(0.36, 0.5, t) * 0, base[1], 0];
  };
  const wide = (v: number) => 0.66 * (1 - v) ** 0.72 + 0.05;
  const sucker = lathe(
    [
      [0, 0],
      [0.11, 0.02],
      [0.17, 0.09],
      [0.2, 0.03],
      [0.19, -0.06],
    ].reverse() as [number, number][],
    b,
    { nu: 14, nv: 8 },
  );
  const spots: { at: V3; up: V3; scale: number }[] = [];
  for (let i = 0; i < 30; i++) {
    const t = 0.18 + (i / 30) * 0.78;
    const [p, q] = [path(t), path(t + 0.01)];
    const d: V3 = [q[0] - p[0], q[1] - p[1], 0];
    const l = Math.hypot(d[0], d[1]) || 1;
    const inward: V3 = [d[1] / l, -d[0] / l, 0];
    for (const s of [-1, 1]) {
      const n: V3 = [inward[0] * 0.8, inward[1] * 0.8, s * 0.58];
      const w = wide(t) * 0.97;
      spots.push({
        at: [p[0] + n[0] * w, p[1] + n[1] * w, p[2] + n[2] * w],
        up: n,
        scale: 0.25 + wide(t) * 1.5,
      });
    }
  }
  return {
    parts: [
      one(
        'candy',
        tube(
          path,
          wide,
          (_u, v, p) =>
            mix(
              times(a, 0.75 + noise(p[0] * 3 + seed, p[1] * 3, p[2] * 3) * 0.5),
              times(a, 1.25),
              v,
            ),
          { nu: 24, nv: 110 },
        ),
      ),
      one('candy', many(sucker, spots)),
    ],
    balls: [
      [0.3, 2.6, 0, 0.6],
      [0.3, 3.8, 0, 0.55],
      [1.2, 5, 0, 0.7],
    ],
    stick: 1.4,
  };
};
export const ghost: Maker = ({ a, seed }) => {
  const body = skin(
    64,
    50,
    (u, v) => {
      const t = u * TAU;
      const [r, y] = curve(
        [
          [0, -0.9],
          [1.05, -0.95],
          [1.16, -0.62],
          [0.98, 0.1],
          [0.86, 0.75],
          [0.6, 1.35],
          [0.22, 1.85],
          [0, 1.98],
        ],
        v,
      ) as [number, number];
      const hem = step(-0.35, -0.95, y) * 0.13 * Math.sin(t * 7 + seed);
      const ring = 0.03 * Math.sin(y * 7);
      const k = Math.max(0, r) * (1 + hem) + ring * step(0.1, 0.5, r);
      return [Math.cos(t) * k + step(1, 2, y) * 0.22, y, Math.sin(t) * k];
    },
    a,
  );
  const dark = [-0.3, 0.3].map((x) =>
    put(ball(1, DARK, { nu: 12, nv: 10 }), [x, 0.62, 0.84], [-8, x * 40, 0], [0.12, 0.19, 0.07]),
  );
  return {
    parts: [
      one('cream', body),
      one(
        'choco',
        ...dark,
        put(ball(1, DARK, { nu: 12, nv: 10 }), [0, 0.22, 0.95], [0, 0, 0], [0.13, 0.17, 0.07]),
      ),
    ],
    balls: [
      [0, -0.2, 0, 0.95],
      [0, 0.7, 0, 0.75],
      [0.1, 1.5, 0, 0.4],
    ],
  };
};
export const slime: Maker = ({ a, seed }) => ({
  parts: [
    one(
      'candy',
      lathe(
        [
          [0, -0.95],
          [1.35, -0.95],
          [1.6, -0.62],
          [1.35, 0.1],
          [0.85, 0.75],
          [0.36, 1.25],
          [0.1, 1.72],
          [0, 1.78],
        ],
        (_u, v, p) => times(a, 0.72 + v * 0.5 + noise(p[0] * 2 + seed, p[1] * 2, 0) * 0.1),
        { nu: 48, nv: 40 },
      ),
    ),
    one(
      'plain',
      ...[-0.4, 0.4].map((x) =>
        put(
          ball(1, WHITE, { nu: 14, nv: 10 }),
          [x, 0.02, 1.24],
          [-24, x * 42, 0],
          [0.21, 0.26, 0.09],
        ),
      ),
    ),
    one(
      'choco',
      ...[-0.4, 0.4].map((x) =>
        put(
          ball(1, DARK, { nu: 12, nv: 8 }),
          [x * 0.98, 0, 1.33],
          [-24, x * 42, 0],
          [0.09, 0.13, 0.05],
        ),
      ),
      tube(
        (t) => [
          (t - 0.5) * 0.62,
          -0.36 - Math.sin(t * Math.PI) * 0.14,
          1.47 - Math.abs(t - 0.5) * 0.14,
        ],
        0.045,
        DARK,
        { nu: 6, nv: 10 },
      ),
    ),
  ],
  balls: [[0, -0.15, 0, 0.8], ...ringBalls(6, 0.75, -0.3, 0.64), [0, 0.7, 0, 0.55]],
});
export const potion: Maker = ({ a, b }) => {
  const glass = lathe(
    [
      [0, -1.1],
      [0.7, -1.08],
      [1.06, -0.5],
      [1.02, 0.05],
      [0.66, 0.6],
      [0.36, 0.85],
      [0.34, 1.35],
      [0.46, 1.42],
      [0.44, 1.52],
      [0.3, 1.52],
    ],
    (_u, _v, p) => (p[1] > 0.22 ? mix(WHITE, a, 0.18) : times(a, 0.8 + (p[1] + 1.1) * 0.3)),
    { nu: 44, nv: 60 },
  );
  return {
    parts: [
      one('candy', glass),
      one(
        'baked',
        lathe(
          [
            [0, 1.3],
            [0.31, 1.3],
            [0.36, 1.86],
            [0, 1.88],
          ],
          b,
          { nu: 20, sharp: true },
        ),
      ),
    ],
    balls: [
      [0, -0.2, 0, 0.98],
      [0, 1, 0, 0.42],
      [0, 1.6, 0, 0.35],
    ],
  };
};
/** 切割過的寶石糖 */
export const gem: Maker = ({ a, b, seed }) => {
  const n = 8;
  const ring = (r: number, y: number, k: number) =>
    Array.from({ length: n }, (_, i) => {
      const t = ((i + k) / n) * TAU;
      return [Math.cos(t) * r, y, Math.sin(t) * r] as V3;
    });
  const [t, u, w, l] = [
    ring(0.72, 0.62, 0.5),
    ring(1.08, 0.36, 0),
    ring(1.24, 0, 0.5),
    [0, -1.35, 0] as V3,
  ];
  const pos: number[] = [];
  const tri = (...v: V3[]) => {
    for (const q of v) pos.push(...q);
  };
  const g = (r: V3[], i: number) => r[(i + n) % n] as V3;
  for (let i = 0; i < n; i++) {
    tri([0, 0.62, 0], g(t, i + 1), g(t, i));
    tri(g(t, i), g(t, i + 1), g(u, i + 1));
    tri(g(u, i), g(t, i), g(u, i + 1));
    tri(g(u, i), g(u, i + 1), g(w, i));
    tri(g(w, i), g(u, i + 1), g(w, i + 1));
    tri(g(w, i), g(w, i + 1), l);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const r = dice(seed);
  let c: RGB = a;
  let i = 0;
  const m = painted(geo, () => {
    if (i++ % 3 === 0) c = times(mix(a, b, r.next() * 0.6), 0.55 + r.next() * 0.9);
    return c;
  });
  return {
    parts: [{ mat: 'candy', geo: m }],
    balls: [
      [0, 0.05, 0, 0.9],
      [0, -0.75, 0, 0.42],
    ],
  };
};
/** 琥珀糖：一叢不規則的晶體 */
export const amber: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const list = Array.from({ length: 6 }, (_, i) => {
    const h = g.range(1, 2.1) * (i ? 1 : 1.25);
    const r = g.range(0.34, 0.52);
    const n = 5 + (i % 2);
    const c = new CylinderGeometry(r * 0.35, r, h, n, 1).toNonIndexed();
    c.computeVertexNormals();
    c.translate(0, h / 2, 0);
    const m = painted(c, (_u, _v, p) => mix(a, b, p[1] / h));
    const t = i * 1.2 + g.signed() * 0.3;
    const out = i ? g.range(0.4, 0.8) : 0.05;
    return aim(
      m,
      [Math.cos(t) * out * 0.7, -0.7, Math.sin(t) * out * 0.7],
      [Math.cos(t) * out, 1, Math.sin(t) * out],
      1,
      g.range(0, 3),
    );
  });
  return {
    parts: [one('candy', ...list)],
    balls: [[0, -0.1, 0, 0.7], [0, 0.8, 0, 0.5], ...ringBalls(5, 0.6, -0.2, 0.45)],
  };
};
export const mushroom: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const cap = [
    [0, 0.1],
    [0.85, 0.05],
    [1.22, 0.12],
    [1.2, 0.42],
    [0.85, 0.95],
    [0.4, 1.2],
    [0, 1.26],
  ] as const;
  const dots = Array.from({ length: 11 }, (_, i) => {
    const v = 0.55 + ((i * 0.37) % 1) * 0.42;
    const t = i * 2.4 + g.signed() * 0.2;
    const [r, y] = curve(cap, v) as [number, number];
    return {
      at: [Math.cos(t) * r, y, Math.sin(t) * r] as V3,
      up: [Math.cos(t) * r, y, Math.sin(t) * r] as V3,
      scale: g.range(0.6, 1.25),
    };
  });
  return {
    parts: [
      one(
        'fruit',
        lathe(cap, (_u, v) => (v < 0.24 ? times(WHITE, 0.85) : a), { nu: 44, nv: 30 }),
      ),
      one(
        'petal',
        lathe(
          [
            [0, -1.1],
            [0.5, -1.05],
            [0.46, -0.6],
            [0.34, -0.1],
            [0.36, 0.14],
            [0, 0.14],
          ],
          WHITE,
          { nu: 28, nv: 18 },
        ),
        many(
          ball(0.15, b, { nu: 12, nv: 8, shape: ([x, y, z]) => [x * 0.16, y * 0.07, z * 0.16] }),
          dots,
        ),
      ),
    ],
    balls: [[0, 0.35, 0, 0.85], [0, -0.65, 0, 0.45], ...ringBalls(6, 0.75, 0.3, 0.4)],
  };
};
export const pumpkin: Maker = ({ a, seed }) => {
  const face = (x: number, y: number) => {
    const eye = (s: number) =>
      Math.abs(x - s * 0.42) < (0.42 - y) * 0.5 && y > 0.06 && y < 0.42 ? 1 : 0;
    const m =
      Math.abs(x) < 0.75 && y < -0.12 - (0.56 - x * x) * 0.12 && y > -0.42 + x * x * 0.45 ? 1 : 0;
    const tooth = Math.abs(x) < 0.14 && y > -0.27 ? 0 : 1;
    return Math.max(eye(1), eye(-1), m * tooth);
  };
  return {
    parts: [
      one(
        'fruit',
        ball(
          1.25,
          (_u, _v, [x, y, z]) =>
            z > 0.3 && face(x, y)
              ? rgb('#3a1c08')
              : times(a, 0.8 + noise(x * 5 + seed, y, z * 5) * 0.3),
          {
            nu: 150,
            nv: 90,
            shape: ([x, y, z]) => {
              const t = Math.atan2(z, x);
              const k = 1 - 0.1 * Math.abs(Math.sin(t * 5)) ** 0.5 + 0.06;
              const dip = 1 - 0.24 * Math.exp(-(x * x + z * z) * 7);
              return [x * 1.32 * k, y * 1.02 * dip, z * 1.32 * k];
            },
          },
        ),
      ),
      one(
        'plain',
        tube(
          (t) => [t * t * 0.3, 0.75 + t * 0.75, 0],
          (v) => 0.2 - v * 0.06,
          rgb('#5f7a35'),
          { nu: 10, nv: 8, lobe: (u) => 1 + 0.16 * Math.cos(u * TAU * 5) },
        ),
      ),
    ],
    balls: [[0, 0, 0, 1], ...ringBalls(6, 0.5, 0, 0.85)],
  };
};
export const candle: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'petal',
      tube(
        (t) => [0, t * 4.4, 0],
        (v) => 0.26 + (noise(v * 5, seed, 0) - 0.5) * 0.03,
        (u, v) => mix(a, b, step(0.42, 0.5, Math.abs(((u + v * 3.4) % 1) - 0.5))),
        { nu: 26, nv: 60 },
      ),
    ),
    one(
      'choco',
      tube((t) => [0, 4.35 + t * 0.35, 0], 0.03, DARK, { nu: 5, nv: 2 }),
    ),
    one(
      'glow',
      lathe(
        [
          [0, 4.55],
          [0.17, 4.75],
          [0.2, 4.95],
          [0.1, 5.35],
          [0, 5.7],
        ],
        (_u, v) => mix(rgb('#ff9a2e'), rgb('#fff2b0'), 1 - Math.abs(v - 0.35) * 1.6),
        { nu: 18, nv: 16 },
      ),
    ),
  ],
  balls: [
    [0, 2.5, 0, 0.35],
    [0, 3.7, 0, 0.35],
  ],
  stick: 1.5,
});
export const planet: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'candy',
      ball(
        1.1,
        (_u, _v, [x, y, z]) =>
          mix(
            a,
            b,
            step(
              0.35,
              0.65,
              noise(1, y * 5 + (fbm(x * 1.5 + seed, y * 2, z * 1.5) - 0.5) * 3, seed),
            ),
          ),
        { nu: 60, nv: 44 },
      ),
    ),
    one(
      'metal',
      put(
        skin(
          80,
          6,
          (u, v) => {
            const t = u * TAU;
            const r = 1.45 + (v < 0.5 ? v * 2 : 2 - v * 2) * 0.55;
            return [Math.cos(t) * r, v < 0.5 ? 0.03 : -0.03, Math.sin(t) * r];
          },
          (_u, v) => mix(b, GOLD, 0.5 + 0.5 * Math.sin(v * 26)),
        ),
        [0, 0, 0],
        [18, 0, 16],
      ),
    ),
  ],
  balls: round(1.08),
});
export const goldfish: Maker = ({ a, b, seed }) => {
  const body = ball(
    1,
    (_u, _v, p) => mix(a, b, step(0.45, 0.62, fbm(p[0] * 1.4 + seed, p[1] * 1.4, p[2] * 1.4))),
    {
      nu: 40,
      nv: 30,
      shape: ([x, y, z]) => {
        /* 頭在 +x */
        const t = (x + 1) / 2;
        const k = Math.sin(Math.min(1, t * 0.86 + 0.14) * Math.PI) ** 0.5;
        return [x * 0.95, y * 0.62 * (0.35 + 0.65 * k), z * 0.44 * (0.3 + 0.7 * k)];
      },
    },
  );
  const fin = (pts: number[][], bend: number) =>
    skin(
      16,
      10,
      (u, v) => {
        const p = curve(pts, u) as [number, number];
        const o = pts[0] as [number, number];
        const [x, y] = [o[0] + (p[0] - o[0]) * v, o[1] + (p[1] - o[1]) * v];
        return [x, y, Math.sin(v * 3 + u * 5) * bend * v];
      },
      (u, v) => mix(b, a, v * 0.7 + 0.2 * Math.sin(u * 40)),
      false,
    );
  return {
    parts: [
      one('candy', body),
      one(
        'petal',
        fin(
          [
            [-0.8, 0],
            [-1.7, 1],
            [-2.1, 0.75],
            [-1.75, 0.1],
            [-2.15, -0.7],
            [-1.6, -0.95],
            [-0.8, 0],
          ],
          0.2,
        ),
        fin(
          [
            [0.3, 0.45],
            [0, 1.05],
            [-0.5, 0.95],
            [-0.6, 0.4],
            [0.3, 0.45],
          ],
          0.06,
        ),
        fin(
          [
            [0.2, -0.35],
            [-0.1, -0.95],
            [-0.45, -0.8],
            [0.2, -0.35],
          ],
          0.25,
        ),
      ),
      one(
        'choco',
        ...[-1, 1].map((s) => put(ball(0.09, DARK, { nu: 10, nv: 8 }), [0.62, 0.12, s * 0.3])),
      ),
    ],
    balls: [
      [0.2, 0, 0, 0.55],
      [-0.5, 0, 0, 0.42],
      [-1.5, 0.1, 0, 0.4],
    ],
  };
};
export const jellyfish: Maker = ({ a, b, seed }) => {
  const bell = skin(
    48,
    24,
    (u, v) => {
      const t = u * TAU;
      const [r, y] = curve(
        [
          [0.75, 0],
          [1.12, -0.12],
          [1.2, 0.2],
          [1, 0.75],
          [0.55, 1.12],
          [0, 1.24],
        ],
        v,
      ) as [number, number];
      const k = Math.max(0, r) * (1 + 0.05 * Math.cos(t * 9) * step(0.5, 0, v));
      return [Math.cos(t) * k, y, Math.sin(t) * k];
    },
    (_u, v) => mix(b, a, step(0, 0.5, v)),
  );
  const g = dice(seed);
  const arms = Array.from({ length: 9 }, (_, i) => {
    const t = (i / 9) * TAU;
    const r = i % 2 ? 0.75 : 0.42;
    const [len, w] = [g.range(1.2, 2), g.range(0, 6)];
    return tube(
      (k) => [
        Math.cos(t) * r + Math.sin(k * 7 + w) * 0.12,
        0.1 - k * len,
        Math.sin(t) * r + Math.cos(k * 6 + w) * 0.12,
      ],
      (v) => (i % 2 ? 0.045 : 0.09) * (1 - v * 0.7),
      mix(a, b, 0.6),
      { nu: 7, nv: 22 },
    );
  });
  return {
    parts: [one('candy', bell, ...arms)],
    balls: [
      [0, 0.3, 0, 0.95],
      [0, -0.7, 0, 0.6],
    ],
  };
};
export const paw: Maker = ({ a, b }) => {
  const bean = (x: number, y: number, w: number, h: number) =>
    put(ball(1, b, { nu: 18, nv: 12 }), [x, y, 0.5], [0, 0, 0], [w, h, 0.22]);
  return {
    parts: [
      one(
        'petal',
        ball(1, a, {
          nu: 48,
          nv: 32,
          shape: ([x, y, z]) => {
            const toes = y > 0 ? 0.1 * Math.cos(Math.atan2(y, x) * 8 + Math.PI) : 0;
            return [x * (1.3 + toes), y * (1.2 + toes), z * 0.6];
          },
        }),
      ),
      one(
        'candy',
        bean(0, -0.3, 0.52, 0.42),
        bean(-0.72, 0.18, 0.2, 0.26),
        bean(-0.27, 0.58, 0.2, 0.26),
        bean(0.27, 0.58, 0.2, 0.26),
        bean(0.72, 0.18, 0.2, 0.26),
      ),
    ],
    balls: [
      [0, 0, 0, 0.62],
      ...ringBalls(6, 0.65, 0, 0.55).map(([x, , z, r]) => [x, z, 0, r] as const),
    ],
  };
};
export const spider: Maker = ({ a, b }) => {
  const legs = [-1, 1].flatMap((s) =>
    [0, 1, 2, 3].map((i) => {
      const z = 0.45 - i * 0.32;
      const out = [1.15, 1.4, 1.4, 1.2][i] as number;
      const fz = [1.1, 0.4, -0.45, -1.2][i] as number;
      return tube(
        (t) =>
          curve(
            [
              [0, 0.1, z * 0.6],
              [s * out * 0.55, 0.75, (z + fz) / 2],
              [s * out, 0.1, fz * 0.9],
              [s * (out + 0.15), -0.5, fz],
            ],
            t,
          ) as unknown as V3,
        (v) => 0.075 * (1 - v * 0.6),
        a,
        { nu: 7, nv: 18 },
      );
    }),
  );
  return {
    parts: [
      one(
        'choco',
        put(ball(0.68, a, { nu: 28, nv: 20 }), [0, 0.12, -0.6], [0, 0, 0], [1, 0.88, 1.1]),
        put(ball(0.42, a, { nu: 22, nv: 16 }), [0, 0.02, 0.38]),
        ...legs,
      ),
      one(
        'candy',
        ...[-0.15, 0.15].map((x) => put(ball(0.1, b, { nu: 10, nv: 8 }), [x, 0.16, 0.74])),
        put(emblemlet(b), [0, 0.7, -0.6], [-90, 0, 0]),
      ),
    ],
    balls: [
      [0, 0, -0.5, 0.62],
      [0, 0, 0.4, 0.45],
      [1.2, -0.3, 0.6, 0.2],
      [-1.2, -0.3, 0.6, 0.2],
      [1.2, -0.3, -0.8, 0.2],
      [-1.2, -0.3, -0.8, 0.2],
    ],
  };
};
const emblemlet = (c: RGB) =>
  slab(
    poly([
      [-0.18, 0.28],
      [0.18, 0.28],
      [0.04, 0],
      [0.18, -0.28],
      [-0.18, -0.28],
      [-0.04, 0],
    ]),
    0.05,
    c,
    { bevel: 0.01 },
  );
export const bone: Maker = ({ a, seed }) => ({
  parts: [
    one(
      'baked',
      slab(
        blob(
          [
            [0.3, -1],
            [0.34, -1.35],
            [0.72, -1.5],
            [0.7, -1.95],
            [0.28, -2.05],
            [0, -1.8],
            [-0.28, -2.05],
            [-0.7, -1.95],
            [-0.72, -1.5],
            [-0.34, -1.35],
            [-0.3, -1],
            [-0.28, 1],
            [-0.34, 1.35],
            [-0.72, 1.5],
            [-0.7, 1.95],
            [-0.28, 2.05],
            [0, 1.8],
            [0.28, 2.05],
            [0.7, 1.95],
            [0.72, 1.5],
            [0.34, 1.35],
            [0.28, 1],
          ],
          4,
        ),
        0.5,
        bake(a, seed),
        { bevel: 0.2 },
      ),
    ),
  ],
  balls: [-1.6, -0.8, 0, 0.8, 1.6].map((y) => [0, y, 0, Math.abs(y) > 1 ? 0.5 : 0.32] as const),
  stick: -0.96,
});
export function tomb(l: Look, image: HTMLCanvasElement | null): Form {
  const s = new Shape();
  s.moveTo(-1.35, -1.4);
  s.lineTo(1.35, -1.4);
  s.lineTo(1.35, 1.2);
  s.absarc(0, 1.2, 1.35, 0, Math.PI, false);
  s.closePath();
  const parts: Part[] = [one('baked', slab(s, 0.5, bake(l.a, l.seed), { bevel: 0.13 }))];
  if (image) {
    const map = new CanvasTexture(image);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    const g = new PlaneGeometry(2.3, 2.3);
    g.setAttribute('color', new Float32BufferAttribute(new Array(12).fill(1), 3));
    g.translate(0, 0.45, 0.265);
    parts.push({ mat: 'plain', geo: g, map });
  }
  return { parts, balls: flatBalls(2.6, 3.8, 0.5, 0.5), stick: -0.9 };
}
export const coffin: Maker = ({ a, b }) => {
  const s = (k: number) =>
    poly(
      [
        [-0.62, 1.8],
        [0.62, 1.8],
        [1.05, 0.75],
        [0.6, -1.8],
        [-0.6, -1.8],
        [-1.05, 0.75],
      ].map(([x, y]) => [(x as number) * k, (y as number) * k]),
    );
  return {
    parts: [
      one(
        'choco',
        slab(s(1), 0.62, a, { bevel: 0.08 }),
        put(slab(s(0.82), 0.16, times(a, 1.35), { bevel: 0.05 }), [0, 0, 0.34]),
      ),
      one(
        'metal',
        put(
          join([
            slab(rounded(0.2, 1.7, 0.03), 0.1, b, { bevel: 0.02 }),
            put(slab(rounded(0.95, 0.2, 0.03), 0.1, b, { bevel: 0.02 }), [0, 0.35, 0]),
          ]),
          [0, 0.15, 0.44],
        ),
      ),
    ],
    balls: flatBalls(1.6, 3.6, 0.5),
    stick: -0.9,
  };
};
export const book: Maker = ({ a, b }) => ({
  parts: [
    one(
      'choco',
      put(slab(rounded(2.2, 2.9, 0.1), 0.12, a, { bevel: 0.04 }), [0, 0, 0.36]),
      put(slab(rounded(2.2, 2.9, 0.1), 0.12, a, { bevel: 0.04 }), [0, 0, -0.36]),
      put(
        slab(rounded(0.84, 2.9, 0.1), 0.12, times(a, 0.8), { bevel: 0.04 }),
        [-1.08, 0, 0],
        [0, 90, 0],
      ),
    ),
    one(
      'cream',
      painted(new BoxGeometry(2, 2.7, 0.6), (_u, _v, p) =>
        times(WHITE, 0.85 + 0.15 * Math.sin(p[2] * 60)),
      ),
    ),
    one(
      'metal',
      put(emblemSlab('star5', 1.2, 0.08, b), [0.05, 0.1, 0.46]),
      ...[
        [1, 1.35],
        [1, -1.35],
      ].map(([x, y]) =>
        put(
          slab(
            poly([
              [0, 0],
              [-0.5, 0],
              [0, (y as number) > 0 ? -0.5 : 0.5],
            ]),
            0.06,
            b,
            { bevel: 0.01 },
          ),
          [(x as number) + 0.05, y as number, 0.44],
        ),
      ),
    ),
  ],
  balls: flatBalls(2.2, 2.9, 0.5),
});
/** 迷你陽傘 */
export const parasol: Maker = ({ a, b }) => ({
  parts: [
    one(
      'petal',
      skin(
        96,
        14,
        (u, v) => {
          const t = u * TAU;
          const q = 1 - v;
          const fold = Math.cos(t * 8) * 0.5 + 0.5;
          const r = q * 2.3 * (0.93 + fold * 0.07);
          return [Math.cos(t) * r, 6.6 - q ** 1.7 * 1.15 - (1 - fold) * q * 0.12, Math.sin(t) * r];
        },
        (u, v) =>
          mix(Math.floor(u * 8 + 0.5) % 2 ? a : b, WHITE, step(0.24, 0.2, v) * step(0.12, 0.16, v)),
      ),
    ),
    one(
      'baked',
      tube(
        (t) => [0, t * 6.95, 0],
        (v) => 0.07 * (v > 0.97 ? 0.4 : 1),
        WOOD,
        { nu: 8, nv: 20 },
      ),
    ),
  ],
  balls: [[0, 5.9, 0, 0.55], ...ringBalls(6, 1.6, 5.6, 0.5)],
  stick: 2.2,
});
/** 仙女棒 */
export const sparkler: Maker = ({ a, seed }) => {
  const g = dice(seed);
  const rays = spread(70).map((d) => {
    const len = g.range(0.5, 1.5);
    return tube(
      (t) => [d[0] * (0.15 + t * len), 6 + d[1] * (0.15 + t * len), d[2] * (0.15 + t * len)],
      (v) => 0.028 * (1 - v * 0.8),
      mix(a, WHITE, g.next()),
      { nu: 4, nv: 2 },
    );
  });
  const stars = spread(40).map((d) => {
    const k = g.range(0.7, 1.75);
    return {
      at: [d[0] * k, 6 + d[1] * k, d[2] * k] as V3,
      up: [0, 1, 0] as V3,
      scale: g.range(0.5, 1.5),
    };
  });
  return {
    parts: [
      one(
        'glow',
        ...rays,
        many(painted(new OctahedronGeometry(0.06), mix(a, WHITE, 0.4)), stars),
        put(ball(0.18, WHITE, { nu: 10, nv: 8 }), [0, 6, 0]),
      ),
      one(
        'metal',
        tube((t) => [0, t * 6, 0], 0.045, rgb('#8d8d94'), { nu: 6, nv: 4 }),
      ),
    ],
    balls: [[0, 6, 0, 0.55]],
    stick: 2.4,
  };
};

/* ---------- 花、葉、糖 ---------- */

const leafBlade = (len: number, wide: number, color: Paint, bend: number, tooth = 0) =>
  skin(
    10,
    22,
    (u, v) => {
      const w = Math.sin(v ** 0.8 * Math.PI) ** 0.85 * wide * (1 + tooth * (((v * 11) % 1) - 0.5));
      const x = (u - 0.5) * 2 * w;
      return [
        x,
        v * len,
        Math.abs(u - 0.5) * 0.3 * wide +
          Math.sin(v * 2) * bend +
          Math.sin(v * 26) * 0.02 * Math.abs(u - 0.5) * 2,
      ];
    },
    (u, v, p) => {
      const c = tintOf(color, u, v, p);
      const vein = Math.max(
        step(0.05, 0.01, Math.abs(u - 0.5)),
        step(0.44, 0.5, Math.abs(((v * 7 - Math.abs(u - 0.5) * 3 + 9) % 1) - 0.5)) * 0.5,
      );
      return mix(c, times(c, 1.6), vein * 0.5);
    },
    false,
  );
const tintOf = (c: Paint, u: number, v: number, p: V3): RGB =>
  typeof c === 'function' ? c(u, v, p) : c;
export const mint: Maker = ({ a, seed }) => {
  const g = dice(seed);
  const list = [0, 1, 2, 3, 4].map((i) => {
    const t = i * 1.257 + g.signed() * 0.2;
    const out = i === 4 ? 0.12 : 0.85;
    return aim(
      leafBlade(i === 4 ? 1.1 : 1.55, 0.5, a, 0.16, 0.12),
      [0, -0.1, 0],
      [Math.cos(t) * out, i === 4 ? 1 : 0.62, Math.sin(t) * out],
      1,
      i === 4 ? 0 : 1.57 + 0.0,
    );
  });
  return {
    parts: [one('petal', ...list)],
    balls: [[0, 0.12, 0, 0.35], ...ringBalls(5, 0.8, 0.45, 0.2)],
  };
};
export const rosemary: Maker = ({ a, seed }) => {
  const g = dice(seed);
  const spine = (t: number): V3 => [Math.sin(t * 2) * 0.4, t * 5.4, 0];
  const spots = Array.from({ length: 90 }, (_, i) => {
    const p = spine(0.24 + (i / 90) * 0.76);
    const t = i * 2.4;
    return {
      at: p,
      up: [Math.cos(t) * 0.9, 0.75, Math.sin(t) * 0.9] as V3,
      scale: g.range(0.75, 1.1) * (1 - (i / 90) * 0.4),
    };
  });
  return {
    parts: [
      one(
        'petal',
        many(
          put(
            ball(1, (_u, v) => mix(times(a, 0.7), a, v), { nu: 6, nv: 6 }),
            [0, 0.45, 0],
            [0, 0, 0],
            [0.06, 0.45, 0.035],
          ),
          spots,
        ),
        tube(spine, 0.05, times(a, 0.7), { nu: 6, nv: 20 }),
      ),
    ],
    balls: [
      [0.3, 3, 0, 0.4],
      [0.35, 4.3, 0, 0.35],
    ],
    stick: 1.3,
  };
};
const petalRing = (
  n: number,
  len: number,
  wide: number,
  cup: number,
  color: Paint,
  {
    y = 0,
    notch = 0,
    turn = 0,
    curl = 0,
  }: { y?: number; notch?: number; turn?: number; curl?: number } = {},
) =>
  Array.from({ length: n }, (_, i) => {
    const t = ((i + turn) / n) * TAU;
    return skin(
      12,
      14,
      (u, v) => {
        const s = (u - 0.5) * 2;
        const w = Math.sin((v * 0.82 + 0.1) * Math.PI) ** 0.7 * wide;
        const l = v * len * (1 - notch * (1 - Math.abs(s)) * v ** 8);
        const h = y + cup * v * v - curl * Math.max(0, v - 0.6) ** 2 * 3 + s * s * 0.14 * wide;
        return [Math.cos(t) * l - Math.sin(t) * s * w, h, Math.sin(t) * l + Math.cos(t) * s * w];
      },
      color,
      false,
    );
  });
export const pansy: Maker = ({ a, b, seed }) => {
  const heart = (_u: number, v: number): RGB => {
    const w = noise(_u * 14 + seed, v * 3, 0) * 0.22;
    return mix(rgb('#ffd84a'), mix(b, a, step(0.42, 0.62, v + w)), step(0.13, 0.2, v));
  };
  const list = petalRing(5, 1.35, 0.78, 0.18, heart);
  return {
    parts: [
      one('petal', ...list),
      one('plain', put(ball(0.14, rgb('#ffc93a'), { nu: 10, nv: 8 }), [0, 0.06, 0])),
    ],
    balls: [[0, 0.15, 0, 0.3], ...ringBalls(5, 0.85, 0.25, 0.25)],
  };
};
export const sakura: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const stamens = Array.from({ length: 12 }, (_, i) => {
    const t = (i / 12) * TAU;
    const [x, z, h] = [Math.cos(t) * 0.3, Math.sin(t) * 0.3, g.range(0.35, 0.5)];
    return join([
      tube((k) => [x * k, 0.05 + h * k, z * k], 0.014, b, { nu: 4, nv: 3 }),
      put(ball(0.045, rgb('#ffd45e'), { nu: 6, nv: 5 }), [x, 0.05 + h, z]),
    ]);
  });
  return {
    parts: [
      one(
        'petal',
        ...petalRing(5, 1.25, 0.62, 0.34, (_u, v) => mix(b, a, step(0.05, 0.5, v)), {
          notch: 0.24,
        }),
      ),
      one('plain', ...stamens),
    ],
    balls: [[0, 0.2, 0, 0.3], ...ringBalls(5, 0.75, 0.3, 0.24)],
  };
};
export const rose: Maker = ({ a, b }) => {
  const list: BufferGeometry[] = [];
  for (let ring = 0; ring < 5; ring++) {
    const n = 3 + ring;
    for (let i = 0; i < n; i++) {
      const base = (i / n) * TAU + ring * 0.83;
      const w = (TAU / n) * 0.72;
      const r0 = 0.1 + ring * 0.2;
      const h = 1.5 - ring * 0.1;
      list.push(
        skin(
          14,
          12,
          (u, v) => {
            const t = base + (u - 0.5) * 2 * w;
            const open = 0.02 + ring * 0.075;
            const r =
              r0 * (0.45 + 0.55 * Math.min(1, v * 2.4)) +
              open * v * v +
              step(0.75, 1, v) * ring * 0.06;
            const top = 1 - Math.abs(u - 0.5) ** 2.4 * 2;
            return [
              Math.cos(t) * r,
              -0.55 + v * h * (0.62 + 0.38 * top) - step(0.8, 1, v) * ring * 0.05,
              Math.sin(t) * r,
            ];
          },
          (_u, v) => mix(b, a, step(0.1, 0.85, v)),
          false,
        ),
      );
    }
  }
  return {
    parts: [
      one('petal', ...list),
      one('petal', ...petalRing(5, 1.1, 0.24, -0.1, LEAF, { y: -0.55, turn: 0.3 })),
    ],
    balls: [
      [0, 0, 0, 0.85],
      [0, -0.3, 0, 0.75],
    ],
  };
};
/** 彼岸花 */
export const spiderLily: Maker = ({ a, b }) => {
  const y = 4.4;
  const list: BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * TAU;
    const up = i % 2 ? 0.9 : 1.2;
    list.push(
      skin(
        5,
        22,
        (u, v) => {
          const k = v * 3.3;
          const r = Math.sin(Math.min(2.7, k)) * 1.15 + v * 0.35;
          const h = y + (1 - Math.cos(Math.min(2.6, k))) * 0.55 * up;
          const w = 0.13 * Math.sin((v * 0.86 + 0.12) * Math.PI) * (1 + 0.25 * Math.sin(v * 40));
          const s = (u - 0.5) * 2 * w;
          return [Math.cos(t) * r - Math.sin(t) * s, h, Math.sin(t) * r + Math.cos(t) * s];
        },
        (_u, v) => mix(b, a, step(0, 0.4, v)),
        false,
      ),
      tube(
        (k) => {
          const tt = t + 0.26;
          return [Math.cos(tt) * k * 2.1, y + Math.sin(k * 2.3) * 1.25, Math.sin(tt) * k * 2.1];
        },
        (v) => 0.022 + (v > 0.95 ? 0.045 : 0),
        a,
        { nu: 5, nv: 20 },
      ),
    );
  }
  return {
    parts: [
      one('petal', ...list),
      one(
        'plain',
        tube((t) => [0, t * y, 0], 0.09, LEAF, { nu: 8, nv: 6 }),
      ),
    ],
    balls: [[0, y + 0.4, 0, 0.55], ...ringBalls(6, 1.2, y + 0.3, 0.4)],
    stick: 1.8,
  };
};
export const maple: Maker = ({ a, b, seed }) => {
  const tips = [
    [0, 2.1],
    [38, 1.7],
    [82, 1.55],
    [122, 0.95],
  ];
  const right: [number, number][] = [];
  tips.forEach(([deg, len], i) => {
    const t = ((deg as number) * Math.PI) / 180;
    const w = 0.17;
    for (const [k, o] of [
      [0.62, -1],
      [0.7, -1.9],
      [1, 0],
      [0.7, 1.9],
      [0.62, 1],
    ] as const) {
      if (i === 0 && o < 0) continue;
      right.push([
        Math.sin(t) * (len as number) * k + Math.cos(t) * w * o,
        Math.cos(t) * (len as number) * k - Math.sin(t) * w * o,
      ]);
    }
    const next = tips[i + 1];
    if (next) {
      const m = (((deg as number) + (next[0] as number)) / 2) * (Math.PI / 180);
      right.push([Math.sin(m) * 0.72, Math.cos(m) * 0.72]);
    }
  });
  right.push([0.12, -0.5]);
  const g = slab(
    poly(mirrored(right)),
    0.05,
    (_u, _v, p) =>
      mix(a, b, step(0.3, 1.7, Math.hypot(p[0], p[1]) + noise(p[0] * 3 + seed, p[1] * 3, 0) * 0.6)),
    { bevel: 0 },
  );
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++)
    p.setZ(i, p.getZ(i) + Math.hypot(p.getX(i), p.getY(i)) ** 2 * 0.07);
  g.computeVertexNormals();
  return {
    parts: [
      one(
        'petal',
        put(g, [0, 0.4, 0]),
        tube((t) => [Math.sin(t * 1.4) * 0.2, -0.1 - t * 1.5, 0], 0.035, b, { nu: 6, nv: 8 }),
      ),
    ],
    balls: [
      [0, 0.5, 0, 0.5],
      [0.8, 0.8, 0, 0.35],
      [-0.8, 0.8, 0, 0.35],
    ],
    stick: 0.4,
  };
};
export const goldLeaf: Maker = ({ a, seed }) => {
  const g = dice(seed);
  const list = Array.from({ length: 5 }, (_, i) =>
    put(
      skin(
        9,
        9,
        (u, v) => {
          const [x, y] = [(u - 0.5) * 2, (v - 0.5) * 2];
          const q = 0.5 + noise(x * 2 + i * 7 + seed, y * 2, 0) * 0.65;
          return [x * 0.5 * q, y * 0.5 * q, (noise(x * 2.6 + i * 3, y * 2.6, seed) - 0.5) * 0.7];
        },
        a,
        false,
      ),
      [g.signed() * 0.35, g.next() * 0.25, g.signed() * 0.35],
      [g.range(40, 140), g.range(0, 360), 0],
    ),
  );
  return { parts: [one('metal', ...list)], balls: [[0, 0.1, 0, 0.3]] };
};
/** 泡泡糖網：不規則的洞 */
export const lace: Maker = ({ a, seed }) => {
  const g = dice(seed);
  const cells: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < 700 && cells.length < 46; i++) {
    const [x, y] = [g.signed() * 1.75, g.range(0, 4.4)];
    const edge = 1 - Math.hypot(x / 1.9, (y - 2.2) / 2.45);
    if (edge < 0) continue;
    let r = Math.min(g.range(0.16, 0.5), edge * 2.2 + 0.12);
    for (const c of cells) r = Math.min(r, Math.hypot(c.x - x, c.y - y) - c.r + 0.035);
    if (r > 0.13) cells.push({ x, y, r });
  }
  const bend = (x: number, y: number) => 0.12 * x * x + Math.sin(y * 1.2) * 0.14;
  const list = cells.map((c) =>
    tube(
      (t) => {
        const [x, y] = [c.x + Math.cos(t * TAU) * c.r, c.y + Math.sin(t * TAU) * c.r];
        return [x, y, bend(x, y)];
      },
      0.052,
      (_u, _v, p) => times(a, 0.8 + noise(p[0] * 4, p[1] * 4, seed) * 0.4),
      { nu: 7, nv: 26, closed: true },
    ),
  );
  return { parts: [one('candy', ...list)], balls: flatBalls(2.6, 3.8, 0.4, 2.3), stick: 0.5 };
};
export const pearls: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const list = Array.from({ length: 9 }, (_, i) => {
    const t = i * 2.4;
    const r = Math.sqrt(i / 9) * 0.95;
    return put(ball(g.range(0.13, 0.26), g.next() > 0.4 ? a : b, { nu: 18, nv: 12 }), [
      Math.cos(t) * r,
      0,
      Math.sin(t) * r,
    ]);
  });
  return { parts: [one('metal', ...list)], balls: ringBalls(6, 0.6, 0, 0.22) };
};
export const konpeito: Maker = ({ a, b, seed }) => {
  const dirs = spread(22);
  const g = dice(seed);
  const star = (r: number, c: RGB) =>
    ball(r, c, {
      nu: 40,
      nv: 28,
      shape: ([x, y, z]) => {
        let m = 0;
        for (const d of dirs) m = Math.max(m, d[0] * x + d[1] * y + d[2] * z);
        const k = r * (0.8 + 0.42 * step(0.86, 1, m));
        return [x * k, y * k, z * k];
      },
    });
  const mid = mix(a, b, 0.5);
  const at: V3[] = [
    [0, 0, 0.3],
    [-0.62, 0, -0.25],
    [0.6, 0.02, -0.25],
    [0.05, 0.6, -0.05],
  ];
  return {
    parts: [
      one(
        'candy',
        ...at.map((p, i) =>
          put(star(g.range(0.36, 0.44), [a, b, mid, WHITE][i] as RGB), p, [
            g.range(0, 90),
            g.range(0, 90),
            0,
          ]),
        ),
      ),
    ],
    balls: at.map((p) => [...p, 0.36] as const),
  };
};
export const ribbon: Maker = ({ a, b }) => {
  const loop = (s: number) =>
    skin(
      28,
      8,
      (u, v) => {
        const t = u * TAU;
        const x = s * (1 - Math.cos(t)) * 0.72;
        const w = 0.28 + 0.42 * Math.abs(x) * 0.62;
        return [
          x,
          0.1 + Math.sin(t) * 0.16 + (v - 0.5) * 2 * w + Math.abs(x) * 0.12,
          Math.sin(t) * 0.32,
        ];
      },
      (_u, v) => mix(a, b, step(0.86, 0.9, v) + step(0.14, 0.1, v)),
      false,
    );
  const tail = (s: number) =>
    skin(
      8,
      16,
      (u, v) => [
        s * (0.1 + v * 0.75) + (u - 0.5) * 0.5,
        -0.05 - v * 1.6 - Math.abs(u - 0.5) * -0.3 * step(0.9, 1, v),
        0.1 + Math.sin(v * 5) * 0.13,
      ],
      (u) => mix(a, b, step(0.4, 0.44, Math.abs(u - 0.5))),
      false,
    );
  return {
    parts: [
      one('petal', loop(-1), loop(1), tail(-1), tail(1)),
      one(
        'petal',
        put(ball(1, a, { nu: 18, nv: 12 }), [0, 0.1, 0.05], [0, 0, 0], [0.26, 0.34, 0.3]),
      ),
    ],
    balls: [
      [0.8, 0.2, 0, 0.5],
      [-0.8, 0.2, 0, 0.5],
      [0, 0, 0, 0.4],
    ],
  };
};
export const plume: Maker = ({ a, b, seed }) => {
  const spine = (t: number): V3 => [Math.sin(t * 1.5) * 0.75, t * 5, Math.sin(t * 2) * 0.2];
  const list: BufferGeometry[] = [];
  for (const s of [-1, 1])
    list.push(
      skin(
        10,
        60,
        (u, v) => {
          const t = 0.2 + v * 0.8;
          const p = spine(t);
          const w =
            Math.sin((v * 0.93 + 0.07) * Math.PI) ** 0.6 *
            0.72 *
            (1 - 0.35 * step(0.6, 0.95, noise(v * 26, s * 9 + seed, 0)));
          return [p[0] + s * u * w, p[1] + u * w * 0.75, p[2] - u * u * 0.18];
        },
        (u, v) =>
          mix(mix(a, b, step(0.55, 1, v)), WHITE, 0.25 * Math.abs(Math.sin(v * 160 + u * 6)) * u),
        false,
      ),
    );
  return {
    parts: [
      one('petal', ...list),
      one(
        'petal',
        tube(spine, (v) => 0.055 * (1 - v * 0.7), WHITE, { nu: 6, nv: 24 }),
      ),
    ],
    balls: [
      [0.4, 2.4, 0, 0.45],
      [0.7, 3.6, 0, 0.45],
    ],
    stick: 0.8,
  };
};
/** 蒟蒻、果凍切的方塊 */
export const cube: Maker = ({ a, seed }) => {
  const g = dice(seed);
  const at: V3[] = [
    [-0.6, 0, 0.35],
    [0.62, 0, 0.3],
    [0, 0.02, -0.65],
    [0.05, 0.98, 0],
  ];
  return {
    parts: [
      one(
        'candy',
        ...at.map((p) =>
          put(slab(rounded(1, 1, 0.1), 1, times(a, g.range(0.85, 1.15)), { bevel: 0.08 }), p, [
            0,
            g.range(-30, 30),
            0,
          ]),
        ),
      ),
    ],
    balls: at.map((p) => [...p, 0.58] as const),
  };
};
export const heartCandy: Maker = ({ a }) => ({
  parts: [
    one(
      'candy',
      ...outlines(charmPath('heart'), 2.4).map((s) => slab(s, 0.85, a, { bevel: 0.34 })),
    ),
  ],
  balls: flatBalls(2, 1.8, 0.5),
});
export { build, CRUST };

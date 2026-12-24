/**
 * 人手的模型：一整塊平滑的手，照骨架（rig.ts）的尺寸自己捏的。
 * 手掌那一面的厚度和原作的機械手一樣，握東西才剛好碰到；手背和兩側瘦一點。
 */
import { BufferGeometry, Float32BufferAttribute, Quaternion, Vector3 } from 'three';
import { meshSolids } from '../../src/core/sdf/mesh';
import { blend, type P3 } from '../../src/core/sdf/shapes';
import type { HandMesh } from '../../src/tools/hand-motion/mesh';
import { BIND, BIND_JOINTS, boneOf, FINGERS, layBones } from '../../src/tools/hand-motion/rig';

const { abs, exp, max, min, sqrt } = Math;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const ease = (v: number, a: number, b: number) => {
  const u = clamp((v - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

/** 一個位置的切面：[沿著骨頭的位置, 半寬, 手背那一面, 掌心那一面, 左右偏多少, 多方] */
type Cut = readonly [number, number, number, number, number?, number?];
/** 沿著 x 的一條肉；兩端是圓的（head、tail：從多遠開始收圓） */
function flesh(cuts: readonly Cut[], tail: number, head: number) {
  const lo = cuts[0]![0];
  const hi = cuts[cuts.length - 1]![0];
  /* 先算好每 0.5 mm 的切面 */
  const n = Math.ceil((hi - lo) / 0.5) + 1;
  const table = new Float64Array(n * 5);
  for (let i = 0; i < n; i++) {
    const x = min(hi, lo + i * 0.5);
    let k = 0;
    while (k < cuts.length - 2 && cuts[k + 1]![0] < x) k++;
    const [p, a, b, q] = [
      cuts[max(0, k - 1)]!,
      cuts[k]!,
      cuts[k + 1]!,
      cuts[min(cuts.length - 1, k + 2)]!,
    ];
    const w = b[0] - a[0];
    const u = (x - a[0]) / w;
    for (let j = 1; j <= 5; j++) {
      const base = j === 5 ? 2 : 0;
      const [vp, va, vb, vq] = [p, a, b, q].map((c) => c[j] ?? base) as [
        number,
        number,
        number,
        number,
      ];
      const ma = p === a ? (vb - va) / w : (vb - vp) / (b[0] - p[0]);
      const mb = q === b ? (vb - va) / w : (vq - va) / (q[0] - a[0]);
      const u2 = u * u;
      const u3 = u2 * u;
      table[i * 5 + j - 1] =
        va * (2 * u3 - 3 * u2 + 1) +
        ma * w * (u3 - 2 * u2 + u) +
        vb * (3 * u2 - 2 * u3) +
        mb * w * (u3 - u2);
    }
  }
  const at = (x: number): [number, number, number, number, number] => {
    const f = clamp((x - lo) / 0.5, 0, n - 1.001);
    const i = Math.floor(f);
    const t = f - i;
    const g = (j: number) => table[i * 5 + j]! * (1 - t) + table[i * 5 + 5 + j]! * t;
    return [g(0), g(1), g(2), g(3), g(4)];
  };
  const field = (x: number, y: number, z: number): number => {
    const cx = clamp(x, lo + tail, hi - head);
    const [w, up, down, off, pow] = at(clamp(x, lo, hi));
    const h = z > 0 ? up : down;
    /* 頭尾收圓：把超過的長度當成第三個方向 */
    const e = x > cx ? (x - cx) / head : x < cx ? (cx - x) / tail : 0;
    const a = abs((y - off) / w);
    const b = abs(z / h);
    const k = (a ** pow + b ** pow + e ** pow) ** (1 / pow);
    if (k < 1e-3) return -min(w, h);
    const m = k ** (1 - pow);
    const ga = (a ** (pow - 1) * m) / w;
    const gb = (b ** (pow - 1) * m) / h;
    const ge = e ? (e ** (pow - 1) * m) / (x > cx ? head : tail) : 0;
    return (k - 1) / max(1e-4, sqrt(ga * ga + gb * gb + ge * ge));
  };
  return { field, at };
}

/* ---------- 手指 ---------- */

/** 食指的形狀；其他手指照長短、粗細縮放。x 用「第幾節＋這一節的幾成」 */
const FINGER: readonly (readonly [number, number, number, number])[] = [
  [-0.6, 7.2, 5.2, 8],
  [-0.25, 9.2, 7.6, 10.5],
  [0, 9.8, 9.4, 11.5],
  [0.2, 9.4, 7.9, 11.2],
  [0.45, 8.8, 7, 10.4],
  [0.7, 8.4, 6.8, 10],
  [0.88, 8.8, 7.5, 9],
  [1, 9, 7.9, 8.7],
  [1.18, 8.6, 7.2, 9.2],
  [1.5, 7.9, 6.4, 9.4],
  [1.8, 7.8, 6.4, 8.6],
  [2, 8, 6.7, 8.1],
  [2.22, 7.8, 6.1, 8.6],
  [2.5, 7.7, 5.7, 8.9],
  [2.75, 7.2, 5.3, 8.4],
  [3, 6.4, 4.9, 7.4],
];
const THUMB: readonly (readonly [number, number, number, number])[] = [
  [-0.18, 9, 8, 11],
  [0.1, 10.5, 9.5, 13],
  [0.5, 11.2, 9.4, 13.2],
  [0.85, 11, 9.6, 11.6],
  [1, 11.4, 10.2, 11.2],
  [1.2, 10.4, 8.7, 11],
  [1.5, 9.6, 7.9, 10.6],
  [1.82, 9.9, 8.2, 9.6],
  [2, 10.3, 8.3, 9.4],
  [2.25, 10.6, 7.5, 10],
  [2.55, 10.4, 6.7, 10.2],
  [2.8, 9.4, 6, 9.4],
  [3, 8.2, 5.2, 8],
];
/** 粗細（和食指比） */
const THICK = { index: 1, middle: 1.03, ring: 0.96, pinky: 0.85, thumb: 1 } as const;
const HEAD = { index: 9.5, middle: 10, ring: 9.5, pinky: 8.3, thumb: 12 } as const;

const bound = layBones(BIND_JOINTS as Quaternion[], new Quaternion());
const parts = FINGERS.map((f, i) => {
  const { long } = BIND[f];
  const from = (u: number) => {
    const k = clamp(Math.floor(u), 0, 2);
    return long.slice(0, k).reduce((s, v) => s + v, 0) + (u - k) * long[k]!;
  };
  const table = f === 'thumb' ? THUMB : FINGER;
  const cuts = table.map(
    ([u, w, a, b]) => [from(u), w * THICK[f], a * THICK[f], b * THICK[f], 0, 2.15] as Cut,
  );
  const b = bound[boneOf(i, 0)]!;
  const inv = b.q.clone().invert();
  return {
    name: f,
    ...flesh(cuts, 6, HEAD[f]),
    joints: [0, long[0], long[0] + long[1]] as const,
    long: long[0] + long[1] + long[2],
    /** 手掌座標 → 這根手指的座標 */
    local: (x: number, y: number, z: number, out: Vector3) =>
      out.set(x - b.p.x, y - b.p.y, z - b.p.z).applyQuaternion(inv),
  };
});

/* ---------- 手掌與前臂 ---------- */

/** 手指根部連成一道弧：沿著弧量 x */
const arc = (x: number, y: number) => x + 0.0082 * (y - 9) ** 2;
const palm = flesh(
  [
    [-176, 36, 32, 33, 0, 2.1],
    [-140, 36.5, 32, 34, 0, 2.1],
    [-100, 34.5, 28, 30, 0, 2.1],
    [-60, 30.5, 21.5, 23.5, 0, 2.15],
    [-30, 28.2, 17.8, 19, 0, 2.25],
    [-10, 28.4, 16.6, 16.8, 0, 2.35],
    [6, 28.6, 14.6, 15.2, 0, 2.4],
    [26, 33.5, 13.6, 14.2, -1.6, 2.5],
    [48, 38.2, 12.6, 12.2, -2.4, 2.6],
    [74, 40.4, 11, 11.6, -1.4, 2.6],
    [98, 40.2, 8.6, 12.4, -0.4, 2.5],
    [113, 38.6, 5.4, 11.8, 0, 2.4],
    [121, 37.5, 3.6, 9.6, 0, 2.3],
  ],
  1.5,
  9,
);
const egg = (c: P3, r: P3, x: number, y: number, z: number) => {
  const [a, b, d] = [(x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]];
  const k0 = sqrt(a * a + b * b + d * d);
  const k1 = sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2);
  return k1 < 1e-9 ? -min(...r) : (k0 * (k0 - 1)) / k1;
};
const line = (a: P3, b: P3, ra: number, rb: number, x: number, y: number, z: number) => {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const t = clamp(
    ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz),
    0,
    1,
  );
  return (
    sqrt((x - a[0] - bx * t) ** 2 + (y - a[1] - by * t) ** 2 + (z - a[2] - bz * t) ** 2) -
    ra -
    (rb - ra) * t
  );
};
/** 掌紋：感情線、智慧線、生命線、手腕兩條 [x, y] */
const PALM_LINES: readonly (readonly (readonly [number, number])[])[] = [
  [
    [82, -37],
    [88, -24],
    [92, -8],
    [97, 6],
    [106, 15],
  ],
  [
    [62, -31],
    [68, -14],
    [76, 6],
    [82, 24],
    [82, 36],
  ],
  [
    [84, 36],
    [77, 24],
    [64, 13],
    [44, 7],
    [22, 5],
    [10, 6],
  ],
  [
    [2, -24],
    [4, 0],
    [2, 24],
  ],
  [
    [-5, -24],
    [-4, 0],
    [-6, 24],
  ],
];
const smoothLine = (pts: readonly (readonly [number, number])[]) => {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p, a, b, q] = [
      pts[max(0, i - 1)]!,
      pts[i]!,
      pts[i + 1]!,
      pts[min(pts.length - 1, i + 2)]!,
    ];
    for (let s = 0; s < 8; s++) {
      const t = s / 8;
      out.push(
        [0, 1].map((k) => {
          const [vp, va, vb, vq] = [p[k]!, a[k]!, b[k]!, q[k]!];
          return (
            0.5 *
            (2 * va +
              (vb - vp) * t +
              (2 * vp - 5 * va + 4 * vb - vq) * t * t +
              (3 * va - vp - 3 * vb + vq) * t ** 3)
          );
        }) as [number, number],
      );
    }
  }
  out.push([...pts[pts.length - 1]!]);
  return out;
};
const LINES = PALM_LINES.map(smoothLine);
const toLine = (
  pts: readonly (readonly [number, number])[],
  x: number,
  y: number,
): [number, number] => {
  let best = 1e9;
  let where = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i]!;
    const [ex, ey] = [pts[i + 1]![0] - ax, pts[i + 1]![1] - ay];
    const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1);
    const d = (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2;
    if (d < best) {
      best = d;
      where = (i + t) / (pts.length - 1);
    }
  }
  return [sqrt(best), where];
};
const groove = (d: number, w: number) => exp(-((d / w) ** 2));

/** 虎口：大拇指根部到食指根部之間的一片，外緣往裡面彎 */
const WEB: readonly P3[] = [
  [44, 26, -10],
  [62, 48, -13.5],
  [88, 30, -4],
];
const web = (() => {
  const [a, b, c] = WEB.map((p) => new Vector3(...p)) as [Vector3, Vector3, Vector3];
  const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  const u = c.clone().sub(a).normalize();
  const w = n.clone().cross(u);
  const flat = [a, b, c].map((p) => [p.clone().sub(a).dot(u), p.clone().sub(a).dot(w)] as const);
  const dir = Math.sign(flat[1]![1]);
  /* 外緣的圓：讓邊往手掌凹進去 */
  const cut = b
    .clone()
    .addScaledVector(b.clone().sub(a.clone().add(c).multiplyScalar(0.5)).normalize(), 6);
  const p = new Vector3();
  return (x: number, y: number, z: number): number => {
    p.set(x, y, z).sub(a);
    const [s, t, h] = [p.dot(u), p.dot(w), p.dot(n)];
    let far = -1e9;
    for (let i = 0; i < 3; i++) {
      const [px, py] = flat[i]!;
      const [qx, qy] = flat[(i + 1) % 3]!;
      const [ex, ey] = [qx - px, qy - py];
      far = max(far, (dir * ((s - px) * ey - (t - py) * ex)) / Math.hypot(ex, ey));
    }
    const round = 21 - Math.hypot(x - cut.x, y - cut.y, z - cut.z);
    return sqrt(max(0, max(far, round)) ** 2 + h * h) - 5.5;
  };
})();

const v = new Vector3();
/** 整隻手的距離 */
export function handField(x: number, y: number, z: number): number {
  let d = palm.field(x < 60 ? x : arc(x, y) * ease(x, 60, 95) + x * (1 - ease(x, 60, 95)), y, z);
  if (x > -30) {
    /* 大拇指根部的肉、小指那一側的肉、手指根部的肉墊 */
    d = blend(d, egg([38, 19, -9.5], [31, 15.5, 11.5], x, y, z), 9);
    d = blend(d, egg([40, -25, -7], [36, 14, 11.5], x, y, z), 9);
    for (const [cx, cy] of [
      [101, 20],
      [103, -1],
      [97, -21],
    ] as const)
      d = blend(d, egg([cx, cy, -8], [12, 9.5, 8.2], x, y, z), 6);
    /* 手背的筋 */
    if (z > 0)
      for (const [f, cy] of [
        ['index', 9],
        ['middle', 3],
        ['ring', -3.5],
        ['pinky', -10],
      ] as const) {
        const b = BIND[f].at;
        d = blend(d, line([16, cy, 9.6], [b[0] - 5, b[1], b[2] + 7.4], 1.2, 2, x, y, z), 5);
      }
  }
  /* 虎口的皮 */
  if (x > 30 && y > 15) d = blend(d, web(x, y, z), 7);
  /* 掌心凹下去 */
  if (z < 4 && x > 30 && x < 100) d = max(d, -egg([66, 1, -21], [25, 15, 10.5], x, y, z) * 1) + 0;
  let near = 1e9;
  let fold = 0;
  for (const [i, p] of parts.entries()) {
    p.local(x, y, z, v);
    if (v.x < -40 || v.x > p.long + 40 || abs(v.y) > 45 || abs(v.z) > 45) continue;
    const e = p.field(v.x, v.y, v.z);
    d = blend(d, e, i === 4 ? 8 : v.x < 24 ? 4.2 : 1);
    if (e < near) {
      near = e;
      /* 指節的皺褶：掌心那一面一條深的，手背那一面幾條淺的 */
      const thumb = i === 4;
      const t = THICK[p.name];
      const under = ease(-v.z, 0.5, 4);
      const over = ease(v.z, 2, 5);
      const [, one, two] = p.joints;
      fold =
        under *
          (0.85 * groove(v.x - one + 0.6, 1) +
            (thumb ? 0 : 0.5 * groove(v.x - one - 2.4, 0.9)) +
            0.8 * groove(v.x - two + 0.2, 0.9) +
            (thumb ? 0 : 0.7 * groove(v.x - 19 * t, 1))) +
        over *
          (thumb
            ? 0
            : 0.32 *
              (groove(v.x - one + 3, 0.8) + groove(v.x - one, 0.8) + groove(v.x - one - 3, 0.8))) +
        over * 0.25 * (groove(v.x - two + 1.4, 0.7) + groove(v.x - two - 1.2, 0.7));
    }
  }
  if (near < 3) d += fold * (1 - ease(near, 0.5, 3));
  if (z < -5 && x > -12 && x < 112)
    LINES.forEach((pts, i) => {
      const [far, t] = toLine(pts, x, y);
      if (far < 5)
        d +=
          (i > 2 ? 0.55 : 0.95) *
          groove(far, 1.05) *
          ease(t, 0, 0.14) *
          (1 - ease(t, 0.86, 1)) *
          ease(-z, 5, 8);
    });
  return d;
}

/* ---------- 跟著哪根骨頭 ---------- */

export function weightsAt(x: number, y: number, z: number): [number, number][] {
  const w = new Map<number, number>();
  const add = (b: number, k: number) => {
    if (k > 0) w.set(b, (w.get(b) ?? 0) + k);
  };
  const arm = 1 - ease(x, -20, 12);
  let left = 1;
  /* 大拇指：根部的肉跟著它，越靠近掌心跟得越少 */
  const thumb = parts[4]!;
  thumb.local(x, y, z, v);
  {
    const t = v.clone();
    const e = thumb.field(t.x, t.y, t.z);
    const near = 1 - ease(e, 0.5, 13);
    const along = ease(t.x, -8, 30);
    const own = near * along;
    const second = ease(t.x, thumb.joints[1] - 8, thumb.joints[1] + 8);
    const third = ease(t.x, thumb.joints[2] - 7, thumb.joints[2] + 7);
    const k = max(own, second * near);
    add(boneOf(4, 0), k * (1 - second));
    add(boneOf(4, 1), k * second * (1 - third));
    add(boneOf(4, 2), k * second * third);
    left -= k;
  }
  /* 四根手指：看離哪一根最近，根部兩根之間慢慢混過去 */
  const list = [0, 1, 2, 3].map((i) => {
    parts[i]!.local(x, y, z, v);
    return { i, x: v.x, y: v.y, z: v.z, e: abs(v.y) + 0.001 };
  });
  list.sort((a, b) => a.e - b.e);
  const [a, b] = [list[0]!, list[1]!];
  const share = a.x < 26 ? 0.5 * (1 - ease(b.e - a.e, 0, 9 - 5 * ease(a.x, 8, 24))) : 0;
  for (const [f, k] of [
    [a, 1 - share],
    [b, share],
  ] as const) {
    if (k <= 0) continue;
    const p = parts[f.i]!;
    /* 掌心那一面晚一點才跟著彎 */
    const late = f.z < 0 ? 4 : -2;
    const one = ease(f.x, -11 + late, 12 + late);
    const two = ease(f.x, p.joints[1] - 7, p.joints[1] + 7);
    const three = ease(f.x, p.joints[2] - 6, p.joints[2] + 6);
    add(boneOf(f.i, 0), left * k * one * (1 - two));
    add(boneOf(f.i, 1), left * k * one * two * (1 - three));
    add(boneOf(f.i, 2), left * k * one * two * three);
    add(1, left * k * (1 - one) * (1 - arm));
    add(0, left * k * (1 - one) * arm);
  }
  return [...w].sort((p, q) => q[1] - p[1]).slice(0, 4);
}

/** 指甲：[從第三節的哪裡, 到哪裡, 半寬, 前緣多彎] */
const NAILS = {
  index: [9, 22.4, 5.4],
  middle: [9.4, 23.4, 5.7],
  ring: [9.2, 22.9, 5.3],
  pinky: [8.4, 19.6, 4.4],
  thumb: [10, 27, 7.6],
} as const;
const ROWS = 12;
const COLS = 12;
/** 一片一片貼在指頭上：先找到表面，再往外浮一點，邊緣沉下去 */
function nails() {
  const position: number[] = [];
  const index: number[] = [];
  const bone: number[] = [];
  parts.forEach((p, i) => {
    const [from, to, wide] = NAILS[p.name];
    const at = p.joints[2];
    const b = bound[boneOf(i, 0)]!;
    const base = position.length / 3;
    /* 上面一片、下面一片（藏在指頭裡），邊緣接起來 */
    for (let r = 0; r <= ROWS; r++)
      for (let c = 0; c <= COLS; c++) {
        const [u, t] = [(c / COLS) * 2 - 1, r / ROWS];
        /* 根部圓、前緣微微圓 */
        const start = from + 2.6 * u * u;
        const end = to - 1.5 * u * u;
        const x = at + start + (end - start) * t;
        const y = u * wide * (0.9 + 0.1 * Math.sin(Math.PI * (0.2 + 0.6 * t)));
        /* 沿著往外斜的方向找表面，兩側才包得住 */
        const tilt = u * 0.85;
        const dir = new Vector3(0, Math.sin(tilt), Math.cos(tilt));
        const start0 = new Vector3(x, y * 0.35, -1);
        let [lo, hi] = [0, 16];
        for (let k = 0; k < 24; k++) {
          const mid = (lo + hi) / 2;
          if (p.field(start0.x, start0.y + dir.y * mid, start0.z + dir.z * mid) < 0) lo = mid;
          else hi = mid;
        }
        const edge = max(abs(u), abs(t * 2 - 1) ** 3);
        /* 前緣長出來一點點，其他三邊沉進肉裡 */
        const lift = edge > 0.97 && !(t > 0.97 && abs(u) < 0.9) ? -0.35 : 0.42;
        const s = start0
          .addScaledVector(dir, lo + lift)
          .applyQuaternion(b.q)
          .add(b.p);
        position.push(s.x, s.y, s.z);
        bone.push(boneOf(i, 2));
      }
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const k = base + r * (COLS + 1) + c;
        index.push(k, k + COLS + 1, k + 1, k + 1, k + COLS + 1, k + COLS + 2);
      }
  });
  return { position, index, bone };
}
function withNails(m: HandMesh): HandMesh {
  const add = nails();
  const n = m.tone.length;
  const more = add.bone.length;
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(add.position, 3));
  g.setIndex(add.index);
  g.computeVertexNormals();
  const join = <T extends Float32Array | Uint8Array | Uint32Array>(
    a: T,
    b: ArrayLike<number>,
  ): T => {
    const out = new (a.constructor as new (k: number) => T)(a.length + b.length);
    out.set(a);
    out.set(b, a.length);
    return out;
  };
  return {
    position: join(m.position, add.position),
    normal: join(m.normal, g.attributes.normal!.array),
    bone: join(
      m.bone,
      add.bone.flatMap((b) => [b, 0, 0, 0]),
    ),
    weight: join(
      m.weight,
      add.bone.flatMap(() => [255, 0, 0, 0]),
    ),
    tone: join(m.tone, new Array(more).fill(1)),
    shade: join(m.shade, new Array(more).fill(255)),
    index: join(
      m.index,
      add.index.map((i) => i + n),
    ),
  };
}

export function humanHand(cell: number): HandMesh {
  const { mesh } = meshSolids([{ f: handField, at: [10, 0, 0], r: 200, tone: 0, group: 0, k: 0 }], {
    cell,
  });
  const n = mesh.position.length / 3;
  const bone = new Uint8Array(n * 4);
  const weight = new Uint8Array(n * 4);
  const shade = new Uint8Array(n).fill(255);
  const normal = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [mesh.position[i * 3]!, mesh.position[i * 3 + 1]!, mesh.position[i * 3 + 2]!];
    const h = 0.35;
    const g = new Vector3(
      handField(x + h, y, z) - handField(x - h, y, z),
      handField(x, y + h, z) - handField(x, y - h, z),
      handField(x, y, z + h) - handField(x, y, z - h),
    ).normalize();
    normal.set([g.x, g.y, g.z], i * 3);
    const list = weightsAt(x, y, z);
    const sum = list.reduce((s, [, k]) => s + k, 0) || 1;
    let rest = 255;
    list.forEach(([b, k], j) => {
      const u = j === list.length - 1 ? rest : Math.round((k / sum) * 255);
      bone[i * 4 + j] = b;
      weight[i * 4 + j] = u;
      rest -= u;
    });
  }
  return withNails({
    position: mesh.position,
    normal,
    bone,
    weight,
    shade,
    tone: new Uint8Array(n),
    index: mesh.index,
  });
}

/** 身體：軀幹、手腳、手、腳。形狀用「離表面多遠」寫（core/sdf），衣服也拿同一份來放大。單位公分。 */
import {
  type Body,
  fingerBones,
  SHIN,
  SIDES,
  type Side,
  signOf,
  THIGH,
} from '@/core/doll/skeleton';
import {
  box,
  egg,
  type Hoop,
  meshSolids,
  type P3,
  place,
  type Shape,
  type Solid,
  stick,
  tube,
  union,
} from '@/core/sdf';
import {
  crestShape,
  type Girth,
  girthShape,
  hoopAt,
  lying,
  type Mold,
  mirrorShape,
  radiusAt,
  trunkHoopsOf,
} from './anime/mold';
import { fromSolid, type Geo, keep } from './mesh';
import { FLAT, type Rig } from './rig';

/** 身材：core/doll 的（肌肉、脂肪只有它的人體用得到，這裡沒有），加上線條 */
export interface Figure extends Omit<Body, 'muscle' | 'fat'> {
  /** 胸前的份量 0～100 */
  bust: number;
  /** 線條：0＝柔和、100＝陽剛（肩、腰、手腳的粗細分布） */
  frame: number;
  /** 載入的人體：下面的形狀都改用量到的 */
  mold?: Mold;
}
/** 滑桿調的那些 */
export type FigureKey = Exclude<keyof Figure, 'mold'>;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const deep = (k: number) => 0.35 + 0.65 * k;

/** 往外多少（公分）：照高度變化，衣服用 */
export type Ease = number | ((y: number) => number);
const easeAt = (e: Ease, y: number) => (typeof e === 'number' ? e : e(y));

/**
 * 軀幹：從胯下到脖子根。高度用關節的位置寫，體型變了形狀跟著走。
 * flat＝把胸前、腰的起伏拉平多少（寬鬆的衣服不會貼著身體）
 */
export function trunkHoops(r: Rig, f: Figure, ease: Ease = 0, flat = 0): Hoop[] {
  if (f.mold) return trunkHoopsOf(f.mold, ease, flat);
  const y0 = r.m.rest.hips.y;
  const t = f.frame / 100;
  const hip = f.hip / 100;
  const waist = f.waist / 100;
  const chest = f.chest / 100;
  const sh = 0.4 * chest + 0.6 * (f.shoulder / 100);
  const raw: [number, number, number, number][] = [
    [-13.5, 6.5 * hip, 4.6 * deep(hip), -5.4 * deep(hip)],
    [-9.5, mix(13.4, 12.4, t) * hip, 7.2 * deep(hip), -9.0 * deep(hip)],
    [-4, mix(15.2, 14.4, t) * hip, 8.2 * deep(hip), -mix(10.8, 9.6, t) * deep(hip)],
    [2, mix(14.7, 14.1, t) * hip, 8.4 * deep(hip), -mix(9.4, 8.8, t) * deep(hip)],
    [8, mix(12.9, 13.4, t) * mix(hip, waist, 0.6), 7.9 * deep(waist), -7.0 * deep(waist)],
    [14, mix(11.1, 12.9, t) * waist, 7.5 * deep(waist), -6.7 * deep(waist)],
    [20, mix(11.4, 13.7, t) * mix(waist, chest, 0.5), 8.0 * deep(chest), -7.6 * deep(chest)],
    [28, mix(12.9, 15.2, t) * chest, 8.8 * deep(chest), -8.9 * deep(chest)],
    [35, mix(13.6, 16.4, t) * chest, mix(8.8, 9.4, t) * deep(chest), -9.6 * deep(chest)],
    [41, mix(14.6, 16.6, t) * sh, mix(7.6, 8.2, t) * deep(chest), -9.3 * deep(chest)],
    [45.4, mix(13.2, 15.0, t) * sh, 5.8, -7.9],
    [48.6, mix(8.4, 9.8, t) * sh, 4.4, -6.6],
    [51.5, 5.2, 3.4, -5.6],
  ];
  const widest = Math.max(...raw.slice(5, 10).map((h) => h[1]));
  const front = Math.max(...raw.slice(5, 9).map((h) => h[2]));
  const back = Math.min(...raw.slice(5, 9).map((h) => h[3]));
  return raw.map(([y, w, a, b], i) => {
    const e = easeAt(ease, y0 + y);
    const k = i >= 3 && i <= 8 ? flat : 0;
    return [y0 + y, mix(w, widest, k) + e, mix(a, front, k) + e, mix(b, back, k) - e] as const;
  });
}
export const trunkShape = (r: Rig, f: Figure, ease: Ease = 0, flat = 0): Shape =>
  f.mold
    ? girthShape(f.mold.trunk, ease, flat)
    : tube(trunkHoops(r, f, ease, flat), { end: 3, steep: 1.25 });

export function bustShape(r: Rig, f: Figure, by = 0): Shape | null {
  const v = f.bust / 100;
  if (v < 0.04 || f.mold) return null;
  const c = f.chest / 100;
  const y = r.m.rest.chest.y + 12.4;
  const s = 4.4 + 2.5 * v;
  return union(
    [1, -1].map((k) =>
      egg(
        [k * 6.1 * c, y - v * 0.8, (3.6 + 2.7 * v) * deep(c)],
        [s + 0.5 + by, s + 0.2 + by, s * 0.98 + by],
      ),
    ),
    2.4,
  );
}
/** 脖子到肩膀的斜面：沒有這一塊，手放下來時肩膀會凹一條溝 */
export function yokeShape(r: Rig, f: Figure, by = 0): Shape {
  const y = r.m.rest.neck.y;
  const [a] = armRadii(f);
  const crest = f.mold?.crest && crestShape(f.mold.crest, by + 0.35);
  return union([
    ...(crest ? [crest] : []),
    ...SIDES.map((s) => {
      const p = r.place[`arm${s}`].p;
      return stick(
        [signOf(s) * 3.6, y - 2.6, p.z - 1],
        f.mold ? [p.x * 0.92, p.y - 0.5, p.z] : [p.x * 0.97, p.y + 0.5, p.z],
        (f.mold ? 2.2 : 3.2) + by,
        a * (f.mold ? 0.72 : 0.98) + by,
      );
    }),
  ]);
}
export const neckShape = (r: Rig, f: Figure, by = 0): Shape => {
  if (f.mold) return girthShape(f.mold.neck, by);
  const y = r.m.rest.neck.y;
  const k =
    mix(0.88, 1.12, f.frame / 100) *
    (0.55 + 0.45 * (f.limb / 100)) *
    (0.55 + 0.45 * (f.head / 100));
  return tube(
    [
      [y - 5, 6.2 * k + by, 4.2 * k + by, -6.4 * k - by],
      [y - 1, 4.9 * k + by, 3.9 * k + by, -5.4 * k - by],
      [y + 4, 4.5 * k + by, 4.2 * k + by, -4.6 * k - by],
      [y + 10, 4.6 * k + by, 5.0 * k + by, -4.0 * k - by],
      [y + 14, 4.4 * k + by, 4.6 * k + by, -3.6 * k - by],
    ],
    { end: 1 },
  );
};

const thick = (f: Figure) => (f.limb / 100) * mix(0.84, 1.02, f.frame / 100);
export const armRadii = (f: Figure): [number, number, number, number, number] => {
  if (f.mold) {
    const { arm, fore, metrics } = f.mold;
    return [
      radiusAt(arm, -4),
      radiusAt(arm, -metrics.upper * 0.45),
      radiusAt(fore, 0),
      radiusAt(fore, -metrics.fore * 0.24),
      radiusAt(fore, -metrics.fore * 0.92),
    ];
  }
  const t = thick(f);
  return [4.5 * t, 3.9 * t, 3.35 * t, 3.4 * t, 2.35 * t];
};
/** 上手臂，在關節的座標：往 −y */
export function upperArm(r: Rig, f: Figure, side: Side, by = 0): Shape {
  if (f.mold) {
    const g = girthShape(f.mold.arm, by, 0, 2.4);
    return side === 'L' ? g : mirrorShape(g);
  }
  const L = r.m.upper;
  const [a, b, c] = armRadii(f);
  const s = signOf(side);
  const h = (y: number, q: number, x = 0): Hoop => [
    y,
    q + by,
    q * 1.06 + by,
    -q * 1.06 - by,
    x * s,
  ];
  return tube(
    [
      h(3.6, a * 0.8),
      h(1.5, a * 0.98),
      h(-3, a * 1.04, 0.25),
      h(-L * 0.4, b, 0.15),
      h(-L * 0.75, (b + c) / 2 - 0.1),
      h(-L, c),
      h(-L - 4, c),
    ],
    { end: 2.4 },
  );
}
export function foreArm(r: Rig, f: Figure, by = 0, side: Side = 'L'): Shape {
  if (f.mold) {
    const g = girthShape(f.mold.fore, by);
    return side === 'L' ? g : mirrorShape(g);
  }
  const L = r.m.fore;
  const [, , c, d, e] = armRadii(f);
  const h = (y: number, q: number, k = 1): Hoop => [y, q + by, q * k + by, -q * k - by];
  return tube(
    [
      h(4, c),
      h(0, c),
      h(-L * 0.24, d * 1.03, 1.04),
      h(-L * 0.55, d * 0.84, 1.04),
      h(-L * 0.85, e * 1.04, 1.08),
      h(-L * 1.03, e * 0.98, 1.12),
    ],
    { end: 1 },
  );
}
export const legRadii = (f: Figure): [number, number, number, number, number] => {
  if (f.mold) {
    const { thigh, shin, metrics } = f.mold;
    return [
      radiusAt(thigh, -metrics.thigh * 0.12),
      radiusAt(thigh, -metrics.thigh * 0.5),
      radiusAt(shin, 0),
      radiusAt(shin, -metrics.shin * 0.26),
      radiusAt(shin, -metrics.shin + 1),
    ];
  }
  const t = thick(f);
  const u = (f.limb / 100) * mix(0.93, 0.98, f.frame / 100);
  return [8.7 * u, 6.7 * u, 5.05 * t, 5.3 * t, 3.2 * t];
};
export function thighShape(r: Rig, f: Figure, side: Side, by = 0): Shape {
  if (f.mold) {
    const g = girthShape(f.mold.thigh, by, 0, 2);
    return side === 'L' ? g : mirrorShape(g);
  }
  const L = r.m.thigh;
  const k = L / THIGH;
  const [a, b, c] = legRadii(f);
  const s = signOf(side);
  return tube(
    [
      [4, a * 0.92 + by, a * 0.9 + by, -a * 0.95 - by, 0.4 * s],
      [-5 * k, a + by, a * 1.02 + by, -a * 1.06 - by, 0.1 * s],
      [-20 * k, b * 1.06 + by, b * 1.14 + by, -b * 1.06 - by],
      [-34 * k, b * 0.84 + by, b * 0.92 + by, -b * 0.86 - by],
      [-L, c + by, c * 1.05 + by, -c * 0.98 - by],
      [-L - 5, c * 0.98 + by, c * 0.98 + by, -c * 1.02 - by],
    ],
    { end: 2 },
  );
}
export function shinShape(r: Rig, f: Figure, by = 0, side: Side = 'L'): Shape {
  if (f.mold) {
    const g = girthShape(f.mold.shin, by);
    return side === 'L' ? g : mirrorShape(g);
  }
  const L = r.m.shin;
  const k = L / SHIN;
  const [, , c, d, e] = legRadii(f);
  return tube(
    [
      [5, c * 0.98 + by, c * 1.0 + by, -c * 0.95 - by],
      [0, c + by, c * 1.05 + by, -c * 1.0 - by],
      [-9 * k, d + by, d * 0.9 + by, -d * 1.18 - by],
      [-15 * k, d * 0.96 + by, d * 0.82 + by, -d * 1.14 - by],
      [-27 * k, d * 0.7 + by, d * 0.66 + by, -d * 0.8 - by],
      [-L + 1, e + by, e * 1.05 + by, -e * 1.05 - by],
      [-L - 3, e * 1.02 + by, e * 1.2 + by, -e * 1.15 - by],
    ],
    { end: 1 },
  );
}
/** 載入的人體的腳踝：小腿最下面那一段，接到腳掌 */
const ankleShape = (shin: Girth, length: number, by: number): Shape => {
  const [w, zf, zb, x] = hoopAt(shin, -length + 1);
  const c = (zf + zb) / 2;
  const r = Math.min(w, (zf - zb) / 2);
  return stick([x, 2.5, c], [x, -3.2, c + 0.3], r + by, r * 1.04 + by);
};
/** 腳掌：腳踝的座標（腳底 −7.5） */
export function footShape(f: Figure, side: Side, by = 0): Shape {
  if (f.mold) {
    const { foot, shin, metrics } = f.mold;
    const g = union(
      [lying(girthShape(foot, by + 0.3, 0, 2.4, by + 0.9)), ankleShape(shin, metrics.shin, by)],
      1.4,
    );
    return side === 'L' ? g : mirrorShape(g);
  }
  const e = legRadii(f)[4] * 1.02;
  const t = 0.35 + 0.65 * thick(f) + 0.08;
  const s = signOf(side);
  const v = (x: number, y: number, z: number): P3 => [x * s, y, z];
  return union(
    [
      stick(v(0, 2.5, 0), v(0, -3.2, 0.3), e + by, e * 1.06 + by),
      egg(v(0, -4.4, -2.6), [3.2 * t + by, 3.1 + by, 3.7 + by]),
      stick(v(0, -3.4, 1.2), v(0.5, -5.6, 10), 3.0 * t + by, 2.0 * t + by),
      egg(v(0.4, -5.8, 9), [4.1 * t + by, 1.8 + by, 5.6 + by]),
      egg(v(0.9, -6.1, 13.4), [3.5 * t + by, 1.45 + by, 3.9 + by]),
    ],
    2.2,
  );
}
/** 手：手腕的座標，還沒乘手的大小 */
export function palmShape(side: Side, wrist = 2): Shape {
  const s = signOf(side);
  return union(
    [
      stick([0, 1.5, 0], [0, -2.2, 0.1], wrist, wrist * 1.06),
      box([0, -5.2, 0.1], [1.35, 4.4, 3.7], 1.3),
      box([0, -8.2, 0], [1.2, 2.2, 3.75], 1.15),
      egg([-0.7 * s, -4.3, 2.2], [1.5, 2.9, 1.6]),
    ],
    1.5,
  );
}
export function fingerShapes(side: Side): Shape[] {
  return Object.values(fingerBones(FLAT, side)).map((chain) => {
    const parts = chain.map((b, i) => {
      const k = 0.8 - i * 0.045;
      return stick(
        [b.a.x, b.a.y, b.a.z],
        [b.b.x, b.b.y, b.b.z],
        b.r * k,
        b.r * (k - (i === 2 ? 0.16 : 0.045)),
      );
    });
    return union(parts, 0.15);
  });
}

const solid = (s: Shape, group: number, k: number, tone = 0): Solid => ({ ...s, group, k, tone });
/** 身體的每一塊（世界座標） */
export const legShapes = (r: Rig, f: Figure): Shape[] =>
  SIDES.map((s) =>
    union([
      place(r.frame(`thigh${s}`), thighShape(r, f, s)),
      place(r.frame(`shin${s}`), shinShape(r, f, 0, s)),
    ]),
  );
export function bodyShapes(r: Rig, f: Figure): Shape[] {
  const out = [trunkShape(r, f), neckShape(r, f), yokeShape(r, f)];
  const bust = bustShape(r, f);
  if (bust) out.push(bust);
  for (const s of SIDES)
    out.push(
      union([
        place(r.frame(`arm${s}`), upperArm(r, f, s)),
        place(r.frame(`fore${s}`), foreArm(r, f, 0, s)),
      ]),
      union([
        place(r.frame(`thigh${s}`), thighShape(r, f, s)),
        place(r.frame(`shin${s}`), shinShape(r, f, 0, s)),
      ]),
    );
  return out;
}
export const bodySolids = (r: Rig, f: Figure): Solid[] =>
  bodyShapes(r, f).map((s) => solid(s, 0, 3));

/** 皮膚的網格：身體、手、腳分開做（手要細） */
export interface BodyMesh {
  body: Geo;
  hands: Record<Side, Geo>;
  feet: Record<Side, Geo>;
}
export function makeBody(r: Rig, f: Figure, coarse = false): BodyMesh {
  const cell = coarse ? 1.1 : 0.72;
  const wrist = (s: Side) => {
    const { p } = r.place[`hand${s}`];
    const u = p.clone().sub(r.place[`fore${s}`].p).normalize();
    /* 只看手附近，不要切到腿 */
    return (x: number, y: number, z: number) => {
      const t = (x - p.x) * u.x + (y - p.y) * u.y + (z - p.z) * u.z;
      const off = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2 - t * t;
      return off < 90 ? t : -9;
    };
  };
  const [wl, wr] = [wrist('L'), wrist('R')];
  const ankle = r.m.rest.footL.y + 1.6;
  const top = r.m.rest.head.y + 5;
  let body = fromSolid(meshSolids(bodySolids(r, f), { cell, crumb: 1 }).mesh);
  body = keep(body, (x, y, z) => Math.max(wl(x, y, z), wr(x, y, z), ankle - y, y - top) + 0.01);
  const size = f.hand / 100;
  const hands = {} as Record<Side, Geo>;
  const feet = {} as Record<Side, Geo>;
  for (const s of SIDES) {
    const hf = r.frame(`hand${s}`, size);
    const cut = s === 'L' ? wl : wr;
    const g = fromSolid(
      meshSolids(
        [
          solid(place(hf, palmShape(s, armRadii(f)[4] / size)), 0, 0.9),
          solid(place(r.frame(`fore${s}`), foreArm(r, f, 0, s)), 0, 0.9),
          ...fingerShapes(s).map((v) => solid(place(hf, v), 0, 0.42)),
        ],
        { cell: coarse ? 0.42 : 0.3, crumb: 0.01 },
      ).mesh,
    );
    const h = keep(g, (x, y, z) => -cut(x, y, z) - 0.35);
    /* 手腕的邊往裡收，埋進前臂，接縫才不會有一圈凸起 */
    for (let i = 0; i < h.position.length; i += 3) {
      const [x = 0, y = 0, z = 0] = h.position.subarray(i, i + 3);
      const k = 1 - Math.min(1, Math.max(0, (cut(x, y, z) + 0.35) / 2.4));
      for (let j = 0; j < 3; j++)
        h.position[i + j] = (h.position[i + j] ?? 0) - (h.normal[i + j] ?? 0) * k * 0.34 * size;
    }
    hands[s] = h;
    const ff = fromSolid(
      meshSolids(
        [
          solid(place(r.frame(`foot${s}`), footShape(f, s)), 0, 2),
          solid(place(r.frame(`shin${s}`), shinShape(r, f, 0, s)), 0, 2),
        ],
        { cell: coarse ? 0.75 : 0.5, crumb: 0.1 },
      ).mesh,
    );
    feet[s] = keep(ff, (_x, y) => y - ankle - 0.35);
  }
  return { body, hands, feet };
}

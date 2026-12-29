/** 衣服：上衣、外套、裙子、褲子、襪子、鞋子、手套、脖子、腰帶。全部由幾個可以混搭的部分組成。 */

import { type Side, signOf } from '@/core/doll/skeleton';
import { type Field, type Hoop, place, type Shape, tube } from '@/core/sdf';
import { hoopAt } from './anime/mold';
import {
  bodyShapes,
  bustShape,
  footShape,
  legRadii,
  legShapes,
  neckShape,
  shinShape,
  yokeShape,
} from './body';
import {
  type Bind,
  Builder,
  type Cloth,
  disc,
  ease,
  type Garment,
  keep,
  lerp,
  mergeGeos,
  pipe,
  SIDES,
  sheet,
  split,
  type Tailor,
  type Tone,
  type V3,
} from './cloth';
import type { Kit } from './kit';
import { type Fn, finer, type Geo, mirrorGeo, outside, puff, turned, withNormals } from './mesh';
import { bowGeo, put } from './shapes';

/* ---------- 選項 ---------- */
export const SLEEVES = [
  'none',
  'cap',
  'plain',
  'tight',
  'puff',
  'balloon',
  'bell',
  'wide',
  'lantern',
] as const;
export const NECKS = ['crew', 'v', 'deep', 'square', 'boat', 'high', 'off'] as const;
export const COLLARS = [
  'none',
  'shirt',
  'sailor',
  'round',
  'stand',
  'hood',
  'lapel',
  'kimono',
  'frill',
  'fur',
] as const;
export const FRONTS_CLOTH = ['none', 'button', 'double', 'zip', 'lace', 'placket'] as const;
export const TIES = [
  'none',
  'bow',
  'bigbow',
  'necktie',
  'ribbon',
  'jabot',
  'scarf',
  'muffler',
  'choker',
  'pendant',
  'bell',
  'cross',
  'kerchief',
] as const;
export const BOTTOMS = [
  'none',
  'pleated',
  'flare',
  'circle',
  'tight',
  'tiered',
  'bubble',
  'long',
  'mermaid',
  'pants',
  'slim',
  'wide',
  'flared',
  'shorts',
  'bloomer',
  'hakama',
  'sarouel',
] as const;
export const OUTERS = [
  'none',
  'jacket',
  'blazer',
  'cardigan',
  'coat',
  'trench',
  'drop',
  'hoodie',
  'bolero',
  'vest',
  'haori',
  'robe',
  'cape',
  'cloak',
  'military',
  'lab',
  'armor',
] as const;
export const SOCKS = ['none', 'ankle', 'crew', 'high', 'over', 'thigh', 'tights'] as const;
export const SHOES = [
  'none',
  'loafer',
  'sneaker',
  'high',
  'mary',
  'pumps',
  'short',
  'boots',
  'long',
  'lace',
  'sandal',
  'geta',
  'greave',
] as const;
export const GLOVES = ['none', 'short', 'long', 'fingerless', 'gauntlet', 'cuffs'] as const;
export const WAISTS = [
  'none',
  'belt',
  'wide',
  'sash',
  'obi',
  'corset',
  'apron',
  'backbow',
  'chain',
  'pouch',
  'utility',
] as const;
export const HEMS = ['plain', 'line', 'double', 'frill', 'lace'] as const;
export type Sleeve = (typeof SLEEVES)[number];
export type Neck = (typeof NECKS)[number];
export type Collar = (typeof COLLARS)[number];
export type Front = (typeof FRONTS_CLOTH)[number];
export type Tie = (typeof TIES)[number];
export type Bottom = (typeof BOTTOMS)[number];
export type Outer = (typeof OUTERS)[number];
export type Sock = (typeof SOCKS)[number];
export type Shoe = (typeof SHOES)[number];
export type Glove = (typeof GLOVES)[number];
export type Waist = (typeof WAISTS)[number];
export type Hem = (typeof HEMS)[number];

export interface Top {
  on: boolean;
  /** 0＝貼身、100＝很寬鬆 */
  fit: number;
  /** 下襬：0＝腰、50＝臀、100＝大腿 */
  length: number;
  sleeve: Sleeve;
  sleeveLength: number;
  sleeveFit: number;
  neck: Neck;
  collar: Collar;
  front: Front;
  hem: Hem;
  /** 紮進下半身 */
  tuck: boolean;
  pocket: boolean;
}
export interface Lower {
  kind: Bottom;
  /** 百分比 */
  length: number;
  flare: number;
  pleats: number;
  hem: Hem;
  /** 和上衣同一個顏色（連身裙） */
  joined: boolean;
}
export interface OuterWear {
  kind: Outer;
  length: number;
  sleeveLength: number;
  fit: number;
  open: number;
}
export interface Outfit {
  top: Top;
  bottom: Lower;
  outer: OuterWear;
  socks: Sock;
  shoes: Shoe;
  gloves: Glove;
  tie: Tie;
  waist: Waist;
  /** 機能風配件：可以好幾樣一起戴 */
  kit: Kit[];
}
export const plainOutfit = (): Outfit => ({
  top: {
    on: true,
    fit: 20,
    length: 40,
    sleeve: 'plain',
    sleeveLength: 28,
    sleeveFit: 30,
    neck: 'crew',
    collar: 'none',
    front: 'none',
    hem: 'plain',
    tuck: true,
    pocket: false,
  },
  bottom: { kind: 'pleated', length: 100, flare: 100, pleats: 22, hem: 'plain', joined: false },
  outer: { kind: 'none', length: 100, sleeveLength: 100, fit: 40, open: 50 },
  socks: 'high',
  shoes: 'loafer',
  gloves: 'none',
  tie: 'none',
  waist: 'none',
  kit: [],
});

const never = -99;

/* ---------- 上身 ---------- */

interface BodiceOptions {
  /** 往外多少公分 */
  loose: number;
  flat: number;
  hemY: number;
  /** 下襬往外張開多少 */
  flare: number;
  sleeve: Sleeve;
  sleeveLength: number;
  sleeveFit: number;
  /** slip＝滑到上臂的外套 */
  neck: Neck | 'slip';
  /** 前面打開多寬（0＝不打開） */
  open: number;
  /** 打開的地方從哪個高度開始變成 V */
  openTop?: number;
  /** 最多打開幾公分（單邊） */
  openMost?: number;
}
export interface Bodice {
  geo: Geo;
  /** 不含袖子的表面：腰帶、羅紋貼這一層 */
  core: Field;
  /** 布的表面（還沒切） */
  field: Field;
  clip: Field;
  cuffAt: number;
  neckEdge: Field;
}
const field =
  (list: readonly Shape[], k: number): Field =>
  (x, y, z) => {
    let d = Number.POSITIVE_INFINITY;
    for (const s of list) {
      const e = s.f(x, y, z);
      const h = k - Math.abs(d - e);
      d = h > 0 ? Math.min(d, e) - (h * h) / (4 * k) : Math.min(d, e);
    }
    return d;
  };

/** 袖子一段一段的粗細：[在手臂的哪裡, 半徑] */
function sleeveHoops(
  t: Tailor,
  kind: Sleeve,
  end: number,
  loose: number,
  fit: number,
): [number, number, number?][] {
  const r = (v: number) => t.armRadius(Math.min(1, Math.max(0, v)));
  const w = loose * 0.55 + 0.35 + fit * 0.035;
  const at = (k: number): number => k * end;
  const over = end + 0.08;
  const base = (r(0) + loose * 0.5) * 0.9;
  switch (kind) {
    case 'tight':
      return [
        [-0.05, base],
        [0.12, r(0.12) + 0.5],
        [0.5, r(0.5) + 0.4],
        [1.06, r(1) + 0.38],
      ];
    case 'puff': {
      const b = 2.6 + fit * 0.045;
      return [
        [-0.06, base + 0.3],
        [at(0.18), r(at(0.2)) + b * 0.9],
        [at(0.52), r(at(0.5)) + b * 1.1],
        [at(0.86), r(at(0.86)) + b * 0.55],
        [end, r(end) + 0.55],
        [over, r(end) + 0.55],
      ];
    }
    case 'balloon': {
      const b = 2.4 + fit * 0.05;
      return [
        [-0.05, base],
        [at(0.25), r(at(0.25)) + b * 0.55],
        [at(0.6), r(at(0.6)) + b],
        [at(0.86), r(at(0.86)) + b * 1.15],
        [at(0.96), r(end) + b * 0.4],
        [end, r(end) + 0.5],
        [over, r(end) + 0.5],
      ];
    }
    case 'lantern': {
      const b = 2.6 + fit * 0.05;
      const k = Math.max(0.42, end * 0.45);
      return [
        [-0.05, base],
        [0.15, r(0.15) + 0.5],
        [k, r(k) + 0.45],
        [lerp(k, end, 0.45), r(lerp(k, end, 0.5)) + b],
        [lerp(k, end, 0.85), r(end) + b * 0.9],
        [end, r(end) + 0.5],
        [over, r(end) + 0.5],
      ];
    }
    case 'bell': {
      const b = 3 + fit * 0.07;
      return [
        [-0.05, base],
        [at(0.3), r(at(0.3)) + w * 0.7],
        [at(0.6), r(at(0.6)) + w * 0.6 + b * 0.22],
        [end, r(end) + b],
        [over, r(end) + b * 1.15],
      ];
    }
    case 'wide': {
      const b = 5 + fit * 0.08;
      return [
        [-0.06, base + 0.6],
        [at(0.2), r(0.1) + 1.8],
        [at(0.45), r(0.4) + b * 0.6, r(0.4) + b * 0.42],
        [end, r(end) + b, r(end) + b * 0.42],
        [over, r(end) + b, r(end) + b * 0.42],
      ];
    }
    default:
      return [
        [-0.05, base],
        [0.15, r(0.15) + w],
        [0.45, r(0.45) + w],
        [Math.max(0.5, end * 0.9), r(end) + w * 0.95],
        [Math.max(0.56, over), r(end) + w * 0.9],
      ];
  }
}

/** 落肩外套的上緣：背後往下垂，往手臂外側稍微高一點 */
const slipEdge = (shoulder: number, x: number, z: number): number => {
  const ax = Math.abs(x);
  const back = Math.max(0, 1 - (ax / 17) ** 2) * ease(2, -8, z);
  return shoulder - 9 - back * 3.4 + Math.max(0, ax - 17) * 0.12;
};
export function bodice(t: Tailor, o: BodiceOptions): Bodice {
  const { rig, fig } = t;
  const low = Math.min(o.hemY - 3, t.hipY - 6);
  const trunk = t.trunk(
    (y) => o.loose * (0.75 + 0.25 * ease(t.neckY, t.neckY - 14, y)),
    o.flat,
    (hoops) => {
      if (o.hemY > t.hipY + 2 && !o.flare) return hoops;
      /* 下襬往下延長：蓋住臀部再往外張 */
      const keepHoops = hoops.filter((h) => h[0] > t.hipY - 5);
      const [y0, w, f, b] = keepHoops[0] as Hoop;
      const span = Math.max(1, y0 - low);
      const list: Hoop[] = [];
      for (const k of [1, 0.66, 0.33]) {
        const g = o.flare * k * (span / 30) ** 0.8;
        list.push([y0 - span * k, w + g, f + g * 0.9, b - g * 0.9]);
      }
      return [...list, ...keepHoops];
    },
  );
  const shapes: Shape[] = [trunk, yokeShape(rig, fig, o.loose * 0.8)];
  const bust = bustShape(rig, fig, o.loose);
  if (bust) shapes.push(bust);
  if (o.neck === 'high') shapes.push(neckShape(rig, fig, 0.45 + o.loose * 0.12));
  const end =
    o.sleeve === 'none' ? 0.02 : o.sleeve === 'cap' ? 0.14 : 0.1 + 0.9 * (o.sleeveLength / 100);
  const hoops = sleeveHoops(
    t,
    o.sleeve === 'cap' || o.sleeve === 'none' ? 'plain' : o.sleeve,
    end,
    o.loose,
    o.sleeveFit,
  );
  for (const s of SIDES) shapes.push(t.sleeve(s, hoops));
  const f = field(shapes, 2.6);
  const core = field(shapes.slice(0, -2), 2.6);
  const cuffAt = end * t.armLength;
  const short = o.sleeve === 'none' || o.sleeve === 'cap';
  const cuff = t.cuff(
    cuffAt + (o.sleeve === 'none' ? -0.6 : 0),
    o.sleeve === 'wide' || o.sleeve === 'bell' ? 19 : short ? 6.6 + o.loose : 13,
  );
  const ny = t.neckY;
  const neckEdge: Field = (x, y, z) => {
    const ax = Math.abs(x);
    /* 只在脖子附近：寬鬆的肩膀比領口高，不可以一起切掉 */
    const ring = y - (ny + 1.2 - z * 0.42) - Math.max(0, ax - 7.6) * 1.5;
    switch (o.neck) {
      case 'v':
        return z > 0.5 ? Math.max(ring, (y - (ny - 13) - ax * 1.55) * 0.55) : ring;
      case 'deep':
        return z > 0.5 ? Math.max(ring, (y - (ny - 20) - ax * 2.3) * 0.4) : ring;
      case 'square':
        return z > 0.5 ? Math.max(ring, Math.min(y - (ny - 7.5), 8.2 - ax)) : ring;
      case 'boat':
        return y - (ny - 2.4 + Math.max(0, ax - 8.5) * 1.6);
      case 'high':
        return y - (ny + 6.6 - z * 0.12) - Math.max(0, ax - 9) * 1.5;
      case 'slip':
        return y - slipEdge(rig.m.rest.armL.y, x, z);
      case 'off':
        return y - (rig.m.rest.armL.y - 4.4 - (z > 0 ? 0.6 : 0));
      default:
        return ring;
    }
  };
  const openAt: Field = o.open
    ? (x, y, z) => {
        if (z < 0) return never;
        const v = o.openTop === undefined ? 0 : Math.max(0, y - o.openTop) * 0.42;
        return (
          Math.min(o.openMost ?? 7.2, o.open * 0.5 + v) +
          Math.max(0, t.waistY - y) * 0.02 * o.open -
          Math.abs(x)
        );
      }
    : () => never;
  const clip: Field = (x, y, z) =>
    Math.max(o.hemY - y, neckEdge(x, y, z), cuff(x, y, z), openAt(x, y, z));
  let geo = t.mesh(shapes.map((s) => t.solid(s, 2.6)));
  geo = keep(geo, (x, y, z) => cuff(x, y, z));
  geo = keep(geo, neckEdge);
  geo = keep(geo, (_x, y) => o.hemY - y);
  if (o.open) geo = keep(geo, openAt);
  return { geo, core, field: f, clip, cuffAt, neckEdge };
}
/** 衣服蓋住的地方（離開口 margin 以內的還看得到） */
export const under =
  (b: Pick<Bodice, 'field' | 'clip'>, margin: number, deep = -0.5) =>
  (x: number, y: number, z: number): boolean =>
    b.clip(x, y, z) < -margin && b.field(x, y, z) < -deep;

/** 荷葉邊：沿著一圈（或一段）往外往下的波浪 */
export function frill(
  at: (u: number) => { p: V3; out: V3; down: V3 },
  high: number,
  waves: number,
  { cols = waves * 6, closed = true, deep = 0.32, rows = 4 } = {},
): Geo {
  return sheet(
    rows,
    cols,
    (v, u) => {
      const { p, out, down } = at(u);
      const w = Math.sin(u * waves * Math.PI * 2) * deep * high * v;
      const o = 0.12 + high * 0.28 * v + w;
      return [0, 1, 2].map(
        (i) => (p[i] as number) + (out[i] as number) * o + (down[i] as number) * high * v,
      ) as V3;
    },
    { closed, flip: true },
  );
}

/** 切出下襬、袖口的滾邊 */
function trimmed(
  t: Tailor,
  b: Bodice,
  kind: Hem,
  hemY: number,
  name: string,
  more: {
    bind: (x: number, y: number, z: number) => ReturnType<typeof t.bind.body>;
    thick: number;
    collar: boolean;
    sleeves: boolean;
    sway?: (x: number, y: number, z: number) => number;
  },
) {
  let main = b.geo;
  const extra: Geo[] = [];
  const cuff = t.cuff(b.cuffAt, 19);
  const edges: Field[] = [];
  if (more.sleeves) edges.push((x, y, z) => cuff(x, y, z));
  edges.push((_x, y) => hemY - y);
  if (more.collar) edges.push(b.neckEdge);
  const band = (from: number, to: number) => {
    for (const e of edges) {
      const [rest, strip] = split(main, (x, y, z) => e(x, y, z) + to);
      const [inner, outer] = split(strip, (x, y, z) => e(x, y, z) + from);
      extra.push(inner);
      main = mergeGeos([rest, outer].filter((g) => g.index.length));
    }
  };
  if (kind === 'line') band(0.01, 1.5);
  if (kind === 'double') {
    band(0.9, 1.7);
    band(2.5, 3.1);
  }
  if (kind === 'lace') band(0.01, 2.2);
  t.add(name, main, { bind: more.bind, thick: more.thick, sway: more.sway ?? null });
  for (const g of extra)
    t.add(`${name}-trim`, g, {
      tone: 'trim',
      bind: more.bind,
      thick: more.thick,
      sway: more.sway ?? null,
    });
  if (kind === 'frill' && more.sleeves) {
    /* 袖口的荷葉邊 */
    for (const s of SIDES)
      t.add(`${name}-frill`, sleeveFrill(t, s, b.cuffAt / t.armLength, b.field, 2.6), {
        tone: 'trim',
        bind: more.bind,
      });
  }
}
function sleeveFrill(t: Tailor, side: Side, at: number, f: Field, high: number): Geo {
  const { p, q } = t.rig.place[`arm${side}`];
  const base = p.clone();
  const L = at * t.armLength;
  const v = base.clone();
  const dir = v.clone().set(0, -1, 0).applyQuaternion(q);
  return frill(
    (u) => {
      const a = u * Math.PI * 2;
      const o = p.clone().set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q);
      const c = p.clone().addScaledVector(dir, L - 0.4);
      let r = 14;
      for (let i = 0; i < 30; i++) {
        const d = f(c.x + o.x * r, c.y + o.y * r, c.z + o.z * r);
        if (d < 0.05) break;
        r -= Math.max(0.05, d * 0.8);
        if (r < 1) break;
      }
      return {
        p: [c.x + o.x * r, c.y + o.y * r, c.z + o.z * r],
        out: [o.x, o.y, o.z],
        down: [dir.x, dir.y, dir.z],
      };
    },
    high,
    9,
  );
}

/* ---------- 領子 ---------- */

/** 脖子一圈的位置（a：0＝正前方） */
function neckRing(t: Tailor, a: number, r: number, y: number): V3 {
  const { mold } = t.fig;
  if (mold?.crest) {
    /* 寫實的脖子比較粗：照量到的 */
    const [w, front, back] = hoopAt(mold.neck, t.neckY + 2.5);
    const c = Math.cos(a);
    return [
      Math.sin(a) * (w + r + 0.2),
      y,
      (front + back) / 2 + c * ((front - back) / 2 + r + 0.2),
    ];
  }
  const k = 0.72 + 0.28 * (t.fig.limb / 100);
  return [Math.sin(a) * (5.6 * k + r), y, Math.cos(a) * (5.4 * k + r) - 1.2];
}
function collarOf(t: Tailor, kind: Collar, b: Bodice, neck: Neck, tone: Tone, line: Tone): void {
  const ny = t.neckY;
  const f = b.field;
  const bind = t.bind.trunk;
  const vDepth = neck === 'deep' ? 20 : neck === 'v' ? 13 : 5.5;
  switch (kind) {
    case 'shirt': {
      /* 立起來再往下折，前面兩個尖角 */
      const gap = 0.16;
      const flap = sheet(5, 48, (v, u) => {
        const a = lerp(gap, Math.PI * 2 - gap, u);
        const fr = Math.exp(-((Math.min(a, Math.PI * 2 - a) / 0.55) ** 2));
        const y0 = ny + 4.4 - Math.cos(a) * 1.9;
        const drop = (5.2 + 1.3 * fr) * v;
        return neckRing(
          t,
          a + (a < Math.PI ? 1 : -1) * fr * 0.22 * v,
          0.55 + 2.3 * v ** 1.1 + 0.3 * fr * v,
          y0 - drop,
        );
      });
      const stand = sheet(2, 48, (v, u) => {
        const a = lerp(gap * 0.6, Math.PI * 2 - gap * 0.6, u);
        return neckRing(t, a, 0.7 - v * 0.2, ny + 0.2 - Math.cos(a) * 1.9 + v * 4.1);
      });
      t.add('collar', t.outward(flap, 1), { tone, bind, thick: 0.18 });
      t.add('collar', stand, { tone, bind });
      break;
    }
    case 'round': {
      const g = sheet(6, 56, (v, u) => {
        const a = lerp(0.1, Math.PI * 2 - 0.1, u);
        const end = Math.sin(Math.min(1, Math.min(u, 1 - u) / 0.09) * (Math.PI / 2));
        const p = neckRing(t, a, 0.2 + 6.2 * v * end, ny + 1 - 4.6 * v * end - Math.cos(a) * 1.8);
        return v < 0.02 ? p : t.snap(f, p, 0.4);
      });
      t.add('collar', t.outward(g, 1), { tone, bind, thick: 0.2 });
      break;
    }
    case 'sailor': {
      /* 前面 V 字、後面一大片方的 */
      const half = 46;
      /* 不要寬到手臂上：袖子會把它戳破 */
      const armX = t.rig.place.armL.p.x;
      const edge = armX * 0.62;
      const wide = armX * 0.74;
      const point = (v: number, u: number): V3 => {
        const a = u * Math.PI;
        /* 內緣：沿著領口 */
        const inner: V3 =
          u < 0.3
            ? (() => {
                const k = u / 0.3;
                const wide = t.fig.mold?.crest ? neckRing(t, 1.35, 0.4, 0) : [6.4, 0, 6];
                return [
                  lerp(0.35, wide[0] as number, k ** 0.85),
                  lerp(ny - vDepth, ny + 0.6, k),
                  lerp(6, wide[2] as number, k),
                ];
              })()
            : neckRing(t, lerp(1.35, Math.PI, (u - 0.3) / 0.7), 0.4, ny + 1.6 - Math.cos(a) * 1.2);
        const outer: V3 =
          u < 0.3
            ? [
                lerp(0.9, edge, (u / 0.3) ** 0.8),
                lerp(ny - vDepth - 1.4, ny - 5, (u / 0.3) ** 1.3),
                8,
              ]
            : u < 0.55
              ? (() => {
                  /* 從肩膀上面過去 */
                  const k = (u - 0.3) / 0.25;
                  return [edge, ny - 5 + Math.sin(k * Math.PI) * 5, lerp(7, -8, k)];
                })()
              : u < 0.68
                ? [
                    lerp(edge, wide, (u - 0.55) / 0.13),
                    lerp(ny - 5, ny - 16, (u - 0.55) / 0.13),
                    -10,
                  ]
                : [lerp(wide, 0, (u - 0.68) / 0.32), ny - 16.5, -12];
        const p: V3 = [
          lerp(inner[0], outer[0], v),
          lerp(inner[1], outer[1], v),
          lerp(inner[2], outer[2], v),
        ];
        /* 載入的人體胸口比較高：從裡面開始的先往前移到外面，才不會往旁邊擠 */
        if (t.fig.mold?.crest && u < 0.3) for (let i = 0; i < 80 && f(...p) < 0.4; i++) p[2] += 0.2;
        return t.snap(f, p, 0.42 + 0.12 * v);
      };
      const g = sheet(12, half, point);
      const all = mergeGeos([t.outward(g, 1), mirrorGeo(t.outward(g, 1))]);
      const ok = withNormals(all);
      t.add('sailor', ok, { tone, bind: t.bind.body, thick: 0.2 });
      for (const [v0, v1] of [
        [0.82, 0.88],
        [0.7, 0.74],
      ] as const) {
        const s = sheet(1, half * 2, (v, u) => {
          const p = point(lerp(v0, v1, v), u);
          return t.snap(f, p, 0.62 + 0.1 * v0);
        });
        t.add('sailor-line', mergeGeos([t.outward(s, 1), mirrorGeo(t.outward(s, 1))]), {
          tone: line,
          bind: t.bind.body,
          line: 0,
        });
      }
      break;
    }
    case 'stand': {
      const g = sheet(3, 48, (v, u) => {
        const a = lerp(0.12, Math.PI * 2 - 0.12, u);
        return neckRing(t, a, 0.8 - 0.1 * v, ny - 0.6 - Math.cos(a) * 2 + v * 4.8);
      });
      t.add('collar', g, { tone, bind, thick: 0.25 });
      break;
    }
    case 'frill': {
      t.add(
        'collar',
        frill(
          (u) => {
            const a = u * Math.PI * 2;
            return {
              p: neckRing(t, a, 0.3, ny + 2.6 - Math.cos(a) * 1.8),
              out: [Math.sin(a), 0.1, Math.cos(a)],
              down: [Math.sin(a) * 0.62, -0.95, Math.cos(a) * 0.62],
            };
          },
          4.2,
          13,
        ),
        { tone, bind },
      );
      break;
    }
    case 'fur': {
      const b2 = new Builder();
      for (let i = 0; i < 26; i++) {
        const a = lerp(0.3, Math.PI * 2 - 0.3, i / 25);
        const c = t.snap(f, neckRing(t, a, 3.4, ny - 1 - Math.cos(a) * 3), 1.3);
        const k = i % 2 ? 1 : 1.16;
        b2.add(
          sheet(
            6,
            10,
            (v, u) => {
              const th = v * Math.PI;
              const ph = u * Math.PI * 2;
              const bump = 1 + 0.16 * Math.sin(ph * 5 + i) * Math.sin(th * 3);
              return [
                c[0] + Math.sin(th) * Math.cos(ph) * 2.7 * k * bump,
                c[1] + Math.cos(th) * 2.4 * k * bump,
                c[2] + Math.sin(th) * Math.sin(ph) * 2.7 * k * bump,
              ];
            },
            { closed: true, flip: true },
          ),
        );
      }
      t.add('fur', outside(b2.done()), { tone, bind: t.bind.trunk, line: 0.7 });
      break;
    }
    case 'hood': {
      /* 放下來的帽子：掛在背後的布袋，前面繞到胸口 */
      const g = sheet(12, 44, (v, u) => {
        const a = lerp(0.36, Math.PI * 2 - 0.36, u);
        const back = ease(0.2, 1, (1 - Math.cos(a)) / 2);
        const b1 = v * Math.PI * 1.02;
        const fat = 2.0 + 3.6 * back;
        const c = neckRing(t, a, 1.5 + fat * 0.75, ny + 1.8 - Math.cos(a) * 2.2 - back * 3.8);
        const out: V3 = [Math.sin(a), 0, Math.cos(a)];
        const r = -Math.cos(b1) * fat * 0.92;
        const y =
          Math.sin(b1) * fat * (0.62 + 0.25 * back) - (v > 0.5 ? (v - 0.5) * 2 * back * 6.5 : 0);
        return [
          c[0] + out[0] * r,
          c[1] + y,
          c[2] + out[2] * r - (v > 0.5 ? back * (v - 0.5) * 1.2 : 0),
        ];
      });
      t.add('hood', t.outward(g, 1), { tone, bind, thick: 0.3 });
      if (neck === 'crew' && b.cuffAt)
        for (const s of [1, -1])
          t.add(
            'string',
            pipe(
              [0, 1, 2, 3].map((i) =>
                t.snap(f, t.front(f, s * (2.4 + i * 0.12), ny - 4.4 - i * 3.2), 0.5),
              ),
              () => [0.3, 0.3],
              { n: 10, around: 6 },
            ),
            { tone: line, bind: t.bind.body },
          );
      break;
    }
    case 'lapel': {
      const g = sheet(14, 8, (v, u) => {
        const y = lerp(ny + 1.2, ny - vDepth - 8, v);
        const inner = lerp(5.6, 0.7, v ** 0.8);
        const w =
          5.6 *
          Math.sin(Math.min(1, v * 2.6 + 0.28) * (Math.PI / 2)) *
          (1 - ease(0.55, 1, v) * 0.96);
        const notch = v > 0.2 && v < 0.27 ? 0.55 : 1;
        const p = t.front(f, inner + u * w * notch, y);
        return t.snap(f, p, 0.45 + 0.2 * u);
      });
      const one = t.outward(g, 1);
      t.add('lapel', mergeGeos([one, mirrorGeo(one)]), { tone, bind: t.bind.body, thick: 0.25 });
      const c = sheet(4, 40, (v, u) => {
        const a = lerp(0.95, Math.PI * 2 - 0.95, u);
        return neckRing(t, a, 0.9 + 2.2 * v, ny + 3.0 - Math.cos(a) * 1.4 - 4.4 * v);
      });
      t.add('lapel', t.outward(c, 1), { tone, bind, thick: 0.25 });
      break;
    }
    case 'kimono': {
      /* 左前在上的 Y 字領 */
      for (const [i, s] of ([-1, 1] as const).entries()) {
        const g = sheet(22, 4, (v, u) => {
          const y = lerp(ny + 1.4, t.waistY + 1, v);
          const x = s * lerp(5.7, -2.6, v ** 0.9);
          const p = t.front(f, x + s * (u - 0.2) * 3.2, y);
          return t.snap(f, p, 0.3 + i * 0.28);
        });
        t.add('eri', t.outward(g, 1), { tone, bind: t.bind.body, thick: 0.2 });
      }
      const c = sheet(3, 40, (v, u) => {
        const a = lerp(1.0, Math.PI * 2 - 1.0, u);
        return neckRing(t, a, 1.3 + 0.7 * v, ny + 3.4 - Math.cos(a) * 1.6 - 3.2 * v);
      });
      t.add('eri', t.outward(c, 1), { tone, bind, thick: 0.25 });
      break;
    }
    default:
      break;
  }
}
function frontOf(
  t: Tailor,
  kind: Front,
  f: Field,
  top: number,
  low: number,
  tone: Tone,
  gold: Tone,
): void {
  const bind = t.bind.body;
  const n = Math.max(2, Math.round((top - low) / 6));
  const ys = Array.from({ length: n }, (_, i) =>
    lerp(top - 1.6, low + 2.4, n === 1 ? 0 : i / (n - 1)),
  );
  if (kind === 'button' || kind === 'placket') {
    t.add(
      'placket',
      t.patch(f, 16, 2, (v, u) => [(u - 0.5) * 2.6, lerp(top, low, v)], 0.16),
      { tone, bind, thick: 0.16, line: 0.6 },
    );
    if (kind === 'button')
      t.add(
        'button',
        t.studs(
          f,
          ys.map((y) => [0, y]),
          0.62,
          0.55,
        ),
        { tone: gold, bind, line: 0.7 },
      );
  }
  if (kind === 'double') {
    t.add(
      'button',
      t.studs(
        f,
        ys.flatMap(
          (y) =>
            [
              [3.6, y],
              [-3.6, y],
            ] as [number, number][],
        ),
        0.85,
        0.5,
      ),
      { tone: gold, bind, line: 0.7 },
    );
    t.add(
      'edge',
      t.patch(f, 18, 1, (v, u) => [-5.6 + u * 0.35, lerp(top, low, v)], 0.12),
      { tone, bind, line: 0 },
    );
  }
  if (kind === 'zip') {
    t.add(
      'zip',
      t.patch(f, 18, 2, (v, u) => [(u - 0.5) * 1.5, lerp(top, low, v)], 0.18),
      { tone, bind, thick: 0.18, line: 0.5 },
    );
    t.add(
      'zip',
      t.patch(f, 18, 1, (v, u) => [(u - 0.5) * 0.45, lerp(top, low, v)], 0.34),
      { tone: gold, bind, line: 0 },
    );
    t.add('zip', t.studs(f, [[0, top - 1.4]], 0.6, 0.8), { tone: gold, bind });
  }
  if (kind === 'lace') {
    const b = new Builder();
    for (const y of ys)
      for (const s of [1, -1])
        b.add(
          pipe(
            [0, 1, 2, 3].map((i) =>
              t.snap(f, t.front(f, s * lerp(-1.9, 1.9, i / 3), y - i * 0.9), 0.32),
            ),
            () => [0.24, 0.24],
            { n: 8, around: 6 },
          ),
        );
    t.add('lace', b.done(), { tone, bind });
  }
}

/* ---------- 上衣 ---------- */

export function hemOf(t: Tailor, length: number): number {
  return length <= 50
    ? lerp(t.waistY + 2, t.hipY - 5, length / 50)
    : lerp(t.hipY - 5, t.hipY - 5 - t.rig.m.thigh * 0.55, (length - 50) / 50);
}
export function makeTop(
  t: Tailor,
  o: Top,
  tie: Tie,
  joined: boolean,
): { garment: Garment; body: Bodice; hemY: number; loose: number } {
  const loose = 0.55 + (o.fit / 100) * 3.6;
  const hemY = joined ? t.waistY - 1.5 : hemOf(t, o.length);
  const long = !joined && o.length > 50;
  const b = bodice(t, {
    loose,
    flat: o.fit / 130,
    hemY,
    flare: long ? 4 + o.fit * 0.05 : 0,
    sleeve: o.sleeve,
    sleeveLength: o.sleeveLength,
    sleeveFit: o.sleeveFit,
    neck: o.neck,
    open: 0,
  });
  const bind = long ? t.dress(0.8) : t.bind.body;
  trimmed(t, b, o.hem, hemY, 'top', {
    bind,
    thick: 0.28,
    collar: o.collar === 'none' && o.neck !== 'high',
    sleeves: o.sleeve !== 'none',
  });
  collarOf(t, o.collar, b, o.neck, 'sub', 'trim');
  const top =
    o.neck === 'v'
      ? t.neckY - 13.5
      : o.neck === 'deep'
        ? t.neckY - 20.5
        : o.neck === 'square'
          ? t.neckY - 8
          : o.neck === 'high'
            ? t.neckY + 4
            : o.neck === 'off'
              ? t.rig.m.rest.armL.y - 6
              : t.neckY - 2;
  frontOf(t, o.front, b.field, top, hemY + 0.6, 'sub', 'metal');
  if (o.pocket) {
    const y = t.rig.m.rest.chest.y + 12;
    const poc = t.patch(
      b.field,
      6,
      6,
      (v, u) => [4.2 + u * 5.2, y + 3 - v * (5.6 - Math.abs(u - 0.5) * 1.6)],
      0.2,
    );
    t.add('pocket', poc, { tone: 'main', print: false, thick: 0.2 });
    t.add(
      'pocket',
      t.patch(b.field, 1, 6, (v, u) => [4.2 + u * 5.2, y + 3 - v * 0.8], 0.36),
      { tone: 'sub', line: 0 },
    );
  }
  tieOf(t, tie, b.field, o.neck);
  t.covers(under(b, o.sleeve === 'wide' || o.sleeve === 'bell' ? 7 : 1.6));
  if (!o.tuck && !joined)
    t.covers((x, y, z) => y > hemY + 1 && y < t.waistY + 4 && b.core(x, y, z) < 4);
  return { garment: t.out, body: b, hemY, loose };
}

/* ---------- 脖子上 ---------- */
export function tieOf(t: Tailor, kind: Tie, f: Field, neck: Neck): void {
  const ny = t.neckY;
  const at = neck === 'v' ? ny - 12.5 : neck === 'deep' ? ny - 18 : ny - 2.6;
  const spot = t.snap(f, t.front(f, 0, at), 0.7);
  const chest = t.bind.body;
  const w = t.bind.body(...spot);
  const rigid = () => w;
  const ring = (y0: number, y1: number, r0: number, r1: number, tone: Tone = 'sub') =>
    t.add(
      'band',
      sheet(
        2,
        48,
        (v, u) =>
          neckRing(
            t,
            u * Math.PI * 2,
            lerp(r0, r1, v),
            lerp(y0, y1, v) - Math.cos(u * Math.PI * 2) * 1.3,
          ),
        { closed: true, flip: true },
      ),
      { tone, bind: t.bind.trunk, thick: 0.15 },
    );
  switch (kind) {
    case 'bow':
    case 'bigbow': {
      const k = kind === 'bow' ? 5 : 8.4;
      const { loops, knot } = bowGeo(k, kind === 'bow' ? 1 : 0.8);
      t.add('bow', t.float(f, put(loops, spot, 0, -0.12), 0.35), {
        tone: 'sub',
        bind: rigid,
        thick: 0.2,
      });
      t.add('bow', put(knot, spot, 0, -0.12), { tone: 'sub', bind: rigid });
      break;
    }
    case 'ribbon': {
      const { loops, knot } = bowGeo(3.4, 2.1);
      t.add('bow', t.float(f, put(loops, spot), 0.3), { tone: 'sub', bind: rigid, thick: 0.12 });
      t.add('bow', put(knot, spot), { tone: 'sub', bind: rigid });
      break;
    }
    case 'necktie': {
      const y0 = at + 0.4;
      const l = 24;
      t.add(
        'tie',
        t.patch(
          f,
          20,
          4,
          (v, u) => {
            const w0 = v < 0.94 ? lerp(1.0, 2.7, v ** 0.8) : lerp(2.65, 0, (v - 0.94) / 0.06);
            return [(u - 0.5) * 2 * w0, y0 - v * l];
          },
          0.6,
        ),
        { tone: 'sub', bind: chest, thick: 0.25 },
      );
      t.add('tie', put(disc([0, 0, 0], [0, -0.1, 1], 1.5, 1.0, 6), spot), {
        tone: 'sub',
        bind: rigid,
      });
      break;
    }
    case 'jabot': {
      const b = new Builder();
      for (let i = 0; i < 4; i++) {
        const c = t.snap(f, t.front(f, 0, at - i * 3.2), 0.8 + 0.2 * (3 - i));
        const wide = 3.0 + i * 0.75;
        b.add(
          sheet(4, 40, (v, u) => {
            const x = (u - 0.5) * 2 * wide * (0.55 + 0.45 * v);
            return [
              c[0] + x,
              c[1] - v * 4.4 + Math.abs(u - 0.5) * 1.6,
              c[2] + 0.5 + Math.sin(u * Math.PI * 9) * 0.65 * v - Math.abs(u - 0.5) * 1.2,
            ];
          }),
        );
      }
      t.add('jabot', t.outward(b.done(), 1), { tone: 'sub', bind: rigid });
      t.add(
        'jabot',
        put(disc([0, 0, 0], [0, 0, 1], 1.4, 1), [spot[0], spot[1] + 0.6, spot[2] + 1.2]),
        { tone: 'metal', bind: rigid },
      );
      break;
    }
    case 'scarf':
    case 'muffler': {
      const fat = kind === 'scarf' ? 1.9 : 2.8;
      const pts = Array.from({ length: 33 }, (_, i) => {
        const a = (i / 32) * Math.PI * 2;
        return neckRing(
          t,
          a,
          fat * 0.85 + 0.5,
          ny + 1.6 - Math.cos(a) * 2.4 + Math.sin(a * 2 + 1) * 0.3,
        );
      });
      t.add(
        'scarf',
        pipe(pts, (v) => [fat * (1 + 0.08 * Math.sin(v * 40)), fat * 0.95], {
          n: 64,
          around: 12,
          up: [0, 1, 0],
        }),
        { tone: 'sub', bind: t.bind.trunk },
      );
      const long = kind === 'scarf' ? 16 : 30;
      const sway = (_x: number, y: number) => Math.max(0, (at - y) / 40);
      for (const s of kind === 'scarf' ? [1, -1] : [1])
        t.add(
          'scarf',
          t.patch(
            f,
            14,
            4,
            (v, u) => [
              s * (2.4 + v * 1.6) + (u - 0.5) * (kind === 'scarf' ? 3.6 : 7),
              ny - 0.5 - v * long,
            ],
            1.0,
          ),
          { tone: 'sub', bind: chest, thick: 0.4, sway },
        );
      break;
    }
    case 'kerchief': {
      t.add(
        'kerchief',
        t.patch(
          f,
          12,
          10,
          (v, u) => [
            (u - 0.5) * 2 * lerp(8.4, 0.15, v),
            ny - 0.6 - v * 11 - (1 - Math.abs(u - 0.5) * 2) * 0.4,
          ],
          0.7,
        ),
        { tone: 'sub', bind: chest, thick: 0.2 },
      );
      ring(ny + 3.4, ny - 0.4, 0.5, 1.6);
      break;
    }
    case 'choker':
      ring(ny + 4.6, ny + 2.9, 0.1, 0.14);
      t.add('gem', put(disc([0, 0, 0], [0, 0, 1], 0.9, 0.7), neckRing(t, 0, 0.3, ny + 1.9)), {
        tone: 'metal',
        bind: t.bind.trunk,
      });
      break;
    case 'bell': {
      ring(ny + 4.4, ny + 2.8, 0.15, 0.2);
      const c = neckRing(t, 0, 1.4, ny + 1);
      t.add(
        'bell',
        outside(
          sheet(
            10,
            16,
            (v, u) => {
              const [a, b] = [v * Math.PI, u * Math.PI * 2];
              return [
                c[0] + Math.sin(a) * Math.cos(b) * 1.7,
                c[1] + Math.cos(a) * 1.7,
                c[2] + Math.sin(a) * Math.sin(b) * 1.7,
              ];
            },
            { closed: true },
          ),
        ),
        { tone: 'metal', bind: t.bind.trunk },
      );
      break;
    }
    case 'pendant':
    case 'cross': {
      const low = Math.min(at + 1, ny - 9);
      const b = new Builder();
      for (const s of [1, -1])
        b.add(
          pipe(
            Array.from({ length: 7 }, (_, i) => {
              const k = i / 6;
              return t.snap(
                f,
                i < 1
                  ? neckRing(t, s * 1.1, 1.4, ny + 0.6)
                  : t.front(f, s * lerp(5.4, 0.1, k ** 0.8), lerp(ny - 1.4, low, k)),
                0.3,
              );
            }),
            () => [0.16, 0.16],
            { n: 18, around: 6 },
          ),
        );
      t.add('chain', b.done(), { tone: 'metal', bind: chest, line: 0.5 });
      const p = t.snap(f, t.front(f, 0, low - 1.2), 0.5);
      if (kind === 'pendant')
        t.add('gem', put(disc([0, 0, 0], [0, 0, 1], 1.3, 0.8, 6), p), { tone: 'sub', bind: rigid });
      else {
        const bar = (x: number, y: number) =>
          sheet(
            3,
            4,
            (v, u) => {
              const a = u * Math.PI * 2 + Math.PI / 4;
              const e = v === 0 || v === 1 ? 0.001 : 1;
              return [
                p[0] + Math.cos(a) * x * 1.3 * e,
                p[1] - 0.6 + Math.sin(a) * y * 1.3 * e + (x > y ? 0.9 : 0),
                p[2] + (v < 0.5 ? -0.2 : 0.4),
              ];
            },
            { closed: true },
          );
        t.add('cross', mergeGeos([bar(0.45, 2.2), bar(1.5, 0.45)]), { tone: 'metal', bind: rigid });
      }
      break;
    }
    default:
      break;
  }
}

/* ---------- 下身 ---------- */

export const isSkirt = (k: Bottom): boolean =>
  ['pleated', 'flare', 'circle', 'tight', 'tiered', 'bubble', 'long', 'mermaid'].includes(k);
/** 腰到臀的外圍：角度 a、高度 y 的半徑（兩條腿當成一塊） */
function girth(t: Tailor): (a: number, y: number, by: number) => number {
  const body = [t.trunk(0), ...legShapes(t.rig, t.fig)];
  const f: Field = (x, y, z) => Math.min(...body.map((s) => s.f(x, y, z)));
  return (a, y, by) => {
    const [sx, sz] = [Math.sin(a), Math.cos(a)];
    let r = 34;
    for (let i = 0; i < 40; i++) {
      const d = f(sx * r, y, sz * r);
      if (d < 0.05) break;
      r -= Math.max(0.05, d * 0.8);
      if (r < 1) break;
    }
    return r + by;
  };
}
interface SkirtOptions {
  top: number;
  low: number;
  /** 下襬比臀部多出多少 */
  flare: number;
  /** 鼓起來的樣子：0＝直的、1＝圓的 */
  round: number;
  pleats: number;
  pleatDepth: number;
  /** 柔軟的波浪 */
  folds: number;
  foldDepth: number;
  by: number;
  /** 前面打開多寬（弧度） */
  open?: number;
}
export function skirtGeo(
  t: Tailor,
  o: SkirtOptions,
): { geo: Geo; at: (v: number, u: number) => V3 } {
  const g = girth(t);
  const COLS = o.pleats ? o.pleats * 6 : 96;
  const N = 24;
  const hipY = t.hipY - 3;
  /* 每個角度先量好：腰、臀 */
  const cache = new Map<number, { rows: number[] }>();
  const ROWS = 18;
  const rowsAt = (k: number) => {
    const hit = cache.get(k);
    if (hit) return hit.rows;
    const a = (k / N) * Math.PI * 2;
    const rows: number[] = [];
    let far = 0;
    const span = o.top - o.low;
    for (let i = 0; i <= ROWS; i++) {
      const v = i / ROWS;
      const y = lerp(o.top, o.low, v);
      const body = y > hipY - 12 ? g(a, y, o.by) : 0;
      const waist = rows[0] ?? body;
      const past = Math.max(0, o.top - y);
      const line =
        waist +
        o.flare *
          (o.round > 0
            ? Math.sin(Math.min(1, v) * (Math.PI / 2)) ** lerp(1, 0.55, o.round) *
                lerp(1, 1, o.round) +
              v * 0.0
            : v) *
          1 +
        Math.min(past, 16) * 0.16 * (span > 10 ? 1 : 0);
      far = Math.max(o.flare < 1 ? far * 0.985 : far, body, line);
      rows.push(o.flare < 1 && y < hipY - 12 ? far + o.flare * v : far);
    }
    cache.set(k, { rows });
    return rows;
  };
  const at = (v: number, u: number): V3 => {
    const a = u * Math.PI * 2;
    const kf = (u - Math.floor(u)) * N;
    const k0 = Math.floor(kf) % N;
    const q = kf - Math.floor(kf);
    const [ra, rb] = [rowsAt(k0), rowsAt((k0 + 1) % N)];
    const s = Math.min(ROWS - 1e-6, Math.max(0, v * ROWS));
    const i = Math.floor(s);
    const f = s - i;
    const val = (r: number[]) => (r[i] as number) * (1 - f) + (r[i + 1] as number) * f;
    let r = val(ra) * (1 - q) + val(rb) * q;
    let turn = 0;
    if (o.pleats) {
      /* 倒向一邊的褶子 */
      const x = (u * o.pleats) % 1;
      const saw = x < 0.72 ? x / 0.72 : 1 - (x - 0.72) / 0.28;
      const grow = 0.18 + 0.82 * v;
      r += (saw - 0.5) * o.pleatDepth * grow;
      turn = -(x > 0.72 ? (x - 0.72) * 0.6 : 0) * (1 / o.pleats) * grow;
    }
    if (o.folds)
      r +=
        Math.sin(u * o.folds * Math.PI * 2 + 0.7) *
        o.foldDepth *
        v ** 1.3 *
        (1 + 0.35 * Math.sin(u * Math.PI * 2 * 3 + 1));
    const b = a + turn * Math.PI * 2;
    return [Math.sin(b) * r, lerp(o.top, o.low, v), Math.cos(b) * r];
  };
  const geo = sheet(44, COLS, (v, u) => at(v, o.open ? lerp(o.open, 1 - o.open, u) : u), {
    closed: !o.open,
    flip: true,
    uv: [10, (o.top - o.low) / 8],
  });
  return { geo, at };
}
/** 裙子的下襬花樣 */
function skirtHem(
  t: Tailor,
  geo: Geo,
  at: (v: number, u: number) => V3,
  kind: Hem,
  o: { top: number; low: number },
  tone: Tone,
  add: (n: string, g: Geo, tone: Tone) => void,
) {
  let main = geo;
  const y = (g: Geo, a: number, b: number) => {
    const [rest, strip] = split(g, (_x, py) => o.low + b - py);
    const [inner, outer] = split(strip, (_x, py) => o.low + a - py);
    main = mergeGeos([rest, outer].filter((v) => v.index.length));
    return inner;
  };
  if (kind === 'line') add('hem', y(main, 0, 1.8), 'trim');
  if (kind === 'double') {
    add('hem', y(main, 1.4, 2.2), 'trim');
    add('hem', y(main, 3.0, 3.6), 'trim');
  }
  add('skirt', main, tone);
  if (kind === 'frill' || kind === 'lace') {
    const high = kind === 'frill' ? 4.2 : 3;
    const g = frill(
      (u) => {
        const p = at(0.985, u);
        const l = Math.hypot(p[0], p[2]) || 1;
        return {
          p,
          out: [p[0] / l, 0, p[2] / l],
          down: [(p[0] / l) * 0.12, -1, (p[2] / l) * 0.12],
        };
      },
      high,
      kind === 'frill' ? 26 : 34,
      { deep: kind === 'frill' ? 0.24 : 0.16 },
    );
    add('frill', g, 'trim');
  }
  void t;
}
export function makeBottom(
  t: Tailor,
  o: Lower,
  topLoose: number,
): { garment: Garment; waist: number; loose: number } {
  const k = o.length / 100;
  const thigh = t.rig.m.thigh;
  const top = o.joined ? t.waistY : o.kind === 'hakama' ? t.waistY + 4 : t.waistY - 2.5;
  const by = o.joined ? topLoose + 0.15 : 0.9 + topLoose * 0.35;
  const swayFor = (low: number) => (_x: number, y: number) =>
    Math.max(0, Math.min(1, (top - 14 - y) / Math.max(20, top - low))) * 0.55;
  if (isSkirt(o.kind)) {
    const fl = o.flare / 100;
    const base: Record<string, { len: number; opt: Partial<SkirtOptions> }> = {
      pleated: {
        len: 0.66,
        opt: { flare: 11 * fl, pleats: Math.round(o.pleats), pleatDepth: 2.1, round: 0 },
      },
      flare: { len: 0.7, opt: { flare: 14 * fl, folds: 9, foldDepth: 1.9 } },
      circle: { len: 0.62, opt: { flare: 25 * fl, folds: 13, foldDepth: 2.6, round: 0.5 } },
      tight: { len: 0.82, opt: { flare: 0.3 * fl } },
      tiered: { len: 0.74, opt: { flare: 13 * fl, folds: 14, foldDepth: 1.1 } },
      bubble: { len: 0.6, opt: { flare: 14 * fl, folds: 16, foldDepth: 0.9, round: 1 } },
      long: { len: 1.72, opt: { flare: 19 * fl, folds: 10, foldDepth: 2.6 } },
      mermaid: { len: 1.72, opt: { flare: 0.4 } },
    };
    const b = base[o.kind] as { len: number; opt: Partial<SkirtOptions> };
    const low = Math.max(
      -3,
      top -
        Math.min(1, 1) *
          (17 + thigh * b.len * k) *
          (o.kind === 'long' || o.kind === 'mermaid' ? 1 : 1),
    );
    const bind = t.skirt(o.kind === 'tight' || o.kind === 'mermaid' ? 0.95 : 0.8);
    const sway = o.kind === 'tight' ? undefined : swayFor(low);
    const tone: Tone = 'main';
    const add = (n: string, g: Geo, to: Tone, thick = 0.25) =>
      t.add(n, g, { tone: to, bind, thick, sway: sway ?? null, uv: false });
    const full = (s: number, e: number, opt: Partial<SkirtOptions>) =>
      skirtGeo(t, {
        top: s,
        low: e,
        flare: 0,
        round: 0,
        pleats: 0,
        pleatDepth: 0,
        folds: 0,
        foldDepth: 0,
        by,
        ...opt,
      });
    if (o.kind === 'tiered') {
      const n = 3;
      for (let i = 0; i < n; i++) {
        const s = lerp(top, low, i / n);
        const e = lerp(top, low, (i + 1) / n);
        const all = full(top, low, { ...b.opt, folds: 0, foldDepth: 0 });
        const g = sheet(
          6,
          132,
          (v, u) => {
            const p = all.at(lerp(i / n, (i + 1) / n, v) * 0.999, u);
            const l = Math.hypot(p[0], p[2]) || 1;
            const w = 0.5 + v * 1.7 + Math.sin(u * Math.PI * 2 * 22 + i) * 0.85 * v;
            return [p[0] + (p[0] / l) * w, lerp(s + (i ? 1 : 0), e, v), p[2] + (p[2] / l) * w];
          },
          { closed: true, flip: true, uv: [10, (s - e) / 8] },
        );
        add(`tier${i}`, g, i % 2 && o.hem !== 'plain' ? 'trim' : tone);
      }
    } else if (o.kind === 'mermaid') {
      const knee = t.rig.m.rest.shinL.y + 4;
      const { geo, at } = full(top, knee, { flare: 0.2 });
      add('skirt', geo, tone, 0);
      const g = sheet(
        12,
        110,
        (v, u) => {
          const p = at(0.999, u);
          const l = Math.hypot(p[0], p[2]) || 1;
          const w = 15 * fl * v ** 1.35 + Math.sin(u * Math.PI * 2 * 12) * 2.4 * v;
          return [
            p[0] + (p[0] / l) * w,
            lerp(knee + 0.1, Math.max(-3, low), v),
            p[2] + (p[2] / l) * w,
          ];
        },
        { closed: true, flip: true, uv: [10, 4] },
      );
      add('skirt2', g, o.hem === 'plain' ? tone : 'trim');
    } else {
      const { geo, at } = full(top, low, b.opt);
      if (o.kind === 'bubble') {
        const g = sheet(
          18,
          110,
          (v, u) => {
            const p = at(Math.min(1, v * 1.12), u);
            const l = Math.hypot(p[0], p[2]) || 1;
            const w = 3.4 * Math.sin(Math.min(1, v * 1.02) * Math.PI) - ease(0.86, 1, v) * 5;
            return [
              p[0] + (p[0] / l) * w,
              lerp(top, low, Math.min(1, v * 1.12)) + ease(0.86, 1, v) * 1.4,
              p[2] + (p[2] / l) * w,
            ];
          },
          { closed: true, flip: true, uv: [10, (top - low) / 8] },
        );
        add('skirt', g, tone);
      } else skirtHem(t, geo, at, o.hem, { top, low }, tone, add);
    }
    if (!o.joined) {
      const f = girth(t);
      t.add(
        'waist',
        sheet(
          3,
          72,
          (v, u) => {
            const a = u * Math.PI * 2;
            const y = lerp(top + 0.4, top - 3.2, v);
            const r = f(a, y, by + 0.65 + v * 0.45);
            return [Math.sin(a) * r, y, Math.cos(a) * r];
          },
          { closed: true, flip: true, uv: [10, 0.4] },
        ),
        { tone: 'sub', bind: t.bind.trunk, thick: 0.3 },
      );
    }
    /* 窄裙貼著腿，裡面的打底褲腳會從裙子鼓出來，所以藏到比較下面 */
    const narrow = o.kind === 'tight' || o.kind === 'mermaid';
    const reach = low + (top - low) * (narrow ? 0.16 : 0.42);
    t.covers(
      (x, y, z) =>
        y < top - 0.6 &&
        y > reach &&
        Math.hypot(x, z) < 34 &&
        t.arm(x >= 0 ? 'L' : 'R')(x, y, z)[1] > 8,
    );
    return { garment: t.out, waist: top, loose: by };
  }
  /* 褲子 */
  const L = t.legLength;
  const R = legRadii(t.fig);
  const legAt = (v: number) => {
    /* v：0＝胯、1＝腳踝 */
    const pts = [
      [0, R[0]],
      [0.24, R[1] * 1.08],
      [0.5, R[2]],
      [0.64, R[3] * 1.06],
      [1, R[4]],
    ] as const;
    let i = 0;
    while (i < pts.length - 2 && v > (pts[i + 1] as readonly [number, number])[0]) i++;
    const [a, b] = [pts[i], pts[i + 1]] as [readonly [number, number], readonly [number, number]];
    return lerp(a[1], b[1], Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0]))));
  };
  type P = [number, number][];
  const fl = o.flare / 100;
  const shapeOf: Record<string, { len: number; w: P; hip: number; gap?: number }> = {
    pants: {
      len: 0.98,
      w: [
        [0, 1.2],
        [0.3, 1.6 * fl],
        [0.6, 2.0 * fl],
        [1.05, 3.2 * fl],
      ],
      hip: 0.9,
    },
    slim: {
      len: 0.96,
      w: [
        [0, 0.7],
        [0.3, 0.6],
        [0.6, 0.6],
        [1.05, 0.7],
      ],
      hip: 0.6,
    },
    wide: {
      len: 1.0,
      w: [
        [0, 1.8],
        [0.3, 3.4 * fl],
        [0.6, 5.8 * fl],
        [1.05, 8.8 * fl],
      ],
      hip: 1.4,
      gap: 2.6,
    },
    flared: {
      len: 1.0,
      w: [
        [0, 0.8],
        [0.3, 0.8],
        [0.52, 0.9],
        [0.8, 3.6 * fl],
        [1.05, 7 * fl],
      ],
      hip: 0.7,
      gap: 0.8,
    },
    shorts: {
      len: 0.3,
      w: [
        [0, 1.4],
        [0.2, 1.8 * fl],
        [0.45, 2.6 * fl],
      ],
      hip: 1,
    },
    bloomer: {
      len: 0.34,
      w: [
        [0, 2.6],
        [0.12, 4.6 * fl],
        [0.24, 4.2 * fl],
        [0.33, 0.9],
        [0.45, 0.7],
      ],
      hip: 1.8,
      gap: 0.8,
    },
    hakama: {
      len: 0.97,
      w: [
        [0, 3.4],
        [0.3, 6 * fl],
        [0.6, 8.6 * fl],
        [1.05, 12.4 * fl],
      ],
      hip: 2.2,
      gap: 4,
    },
    sarouel: {
      len: 0.92,
      w: [
        [0, 3],
        [0.25, 6 * fl],
        [0.5, 7 * fl],
        [0.8, 4.6 * fl],
        [0.92, 0.9],
        [1.05, 0.8],
      ],
      hip: 2,
      gap: 1.4,
    },
  };
  const s = shapeOf[o.kind];
  if (!s) return { garment: t.out, waist: top, loose: by };
  const end = Math.min(1.02, s.len * k);
  const stretch = o.kind === 'bloomer' || o.kind === 'sarouel' ? end / s.len : 1;
  const extra = (v: number) => {
    const p = s.w.map(([a, b]) => [a * stretch, b] as const);
    let i = 0;
    while (i < p.length - 2 && v > (p[i + 1] as readonly [number, number])[0]) i++;
    const [a, b] = [p[i], p[i + 1]] as [readonly [number, number], readonly [number, number]];
    const q = Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0])));
    return lerp(a[1], b[1], q * q * (3 - 2 * q));
  };
  const hip = t.trunk((y) => (y > t.hipY + 8 ? by + 0.2 : Math.max(by * 0.8, s.hip)));
  const bare = legShapes(t.rig, t.fig);
  const legs = SIDES.map((side) => {
    const sg = signOf(side);
    const hoops: Hoop[] = [-0.1, 0.05, 0.18, 0.32, 0.46, 0.6, 0.75, 0.9, 1.05].map((v) => {
      const w =
        (legAt(Math.max(0, v)) + extra(Math.max(0, v))) * (v < 0 ? 0.6 : v < 0.1 ? 0.96 : 1);
      return [-v * L, w, w * 1.02, -w * 1.02, sg * (s.gap ?? 0) * Math.min(1, Math.max(0, v) * 2)];
    });
    return t.around(
      place(t.legFrame(side), tube(hoops, { end: 1, steep: 1.3 })),
      [bare[side === 'L' ? 0 : 1] as Shape],
      0.55,
    );
  });
  const shapes = [hip, ...legs];
  const f = field(shapes, 2);
  const low = t.rig.m.rest.thighL.y - end * L;
  const clip: Field = (_x, y) => Math.max(y - top, low - y);
  let geo = t.mesh(shapes.map((v) => t.solid(v, 2)));
  geo = keep(geo, clip);
  const bind = t.bind.body;
  let main = geo;
  if (o.hem === 'line' || o.hem === 'double') {
    const [rest, strip] = split(main, (_x, y) => low + 2 - y);
    main = rest;
    t.add('hem', strip, { tone: 'trim', bind, thick: 0.3 });
  }
  t.add('pants', main, { bind, thick: 0.3 });
  if (o.hem === 'frill' || o.hem === 'lace')
    for (const side of SIDES) {
      const c = t.rig.place[`thigh${side}`].p;
      const cx = c.x + signOf(side) * (s.gap ?? 0) * Math.min(1, end * 2);
      const r = legAt(end) + extra(end);
      t.add(
        'frill',
        frill(
          (u) => {
            const a = u * Math.PI * 2;
            return {
              p: [cx + Math.sin(a) * r, low + 0.2, Math.cos(a) * r],
              out: [Math.sin(a), 0, Math.cos(a)],
              down: [0, -1, 0],
            };
          },
          3,
          12,
        ),
        { tone: 'trim', bind },
      );
    }
  t.add('waist', t.belt(f, top - 3, top + 0.3, 0.3), {
    tone: 'sub',
    bind: t.bind.trunk,
    thick: 0.3,
  });
  if (o.kind === 'hakama')
    for (const x of [-9, -4.5, 4.5, 9])
      t.add(
        'fold',
        t.patch(
          f,
          20,
          1,
          (v, u) => [x * (1 + v * 0.5) + (u - 0.5) * 0.3, lerp(top - 3, low + 2, v)],
          0.14,
        ),
        { tone: 'trim', bind, line: 0 },
      );
  const room =
    o.kind === 'wide' || o.kind === 'hakama' || o.kind === 'shorts' || o.kind === 'flared'
      ? 6
      : 1.6;
  t.covers((x, y, z) => y < top - 0.8 && y > low + room && f(x, y, z) < 0.8);
  return { garment: t.out, waist: top, loose: Math.max(by, s.hip) };
}

/* ---------- 外套 ---------- */
/** 裙子上的短外套：[最多蓋到腰下幾公分, 下擺張開多少] */
const OVER_SKIRT: Partial<Record<Bottom, [number, number]>> = {
  bubble: [4, 0],
  circle: [4, 1],
  tiered: [4, 0.5],
  flare: [8, 2.5],
  long: [8, 2.5],
  pleated: [9, 3],
};
export function makeOuter(
  t: Tailor,
  o: OuterWear,
  topLoose: number,
  /** 下面的裙子：短外套太長會插進蓬起來的裙子裡，所以收短、下擺張開一點 */
  skirt: Bottom = 'none',
): Garment {
  if (o.kind === 'none') return t.out;
  const loose = Math.max(1.5, topLoose + 1.0) + (o.fit / 100) * 2.4;
  const k = o.length / 100;
  const gap = 1.2 + (o.open / 100) * 11;
  const [most, spread] = OVER_SKIRT[skirt] ?? [1000, 0];
  const down = (cm: number) => t.waistY - (cm * k < 30 ? Math.min(cm * k, most) : cm * k);
  const sl = o.sleeveLength;
  const build = (
    opt: Partial<BodiceOptions> & { hemY: number },
    more: { hem?: Hem; collar?: Collar; swing?: number; folds?: number } = {},
  ) => {
    const b = bodice(t, {
      loose,
      flat: 0.45,
      flare: spread,
      sleeve: 'plain',
      sleeveLength: sl,
      sleeveFit: 32 + o.fit * 0.3,
      neck: 'crew',
      open: gap,
      openTop: t.neckY - 14,
      ...opt,
    });
    const long = opt.hemY < t.hipY - 4;
    if (more.folds) b.geo = pleated(b.geo, t.waistY - 4, opt.hemY, more.folds);
    const bind = long ? t.dress(more.swing ?? 0.8) : t.bind.body;
    trimmed(t, b, more.hem ?? 'plain', opt.hemY, 'outer', {
      bind,
      thick: 0.45,
      collar: false,
      sleeves: true,
      ...(long ? { sway: (_x: number, y: number) => Math.max(0, (t.hipY - y) / 90) } : {}),
    });
    if (more.collar) collarOf(t, more.collar, b, 'v', 'sub', 'trim');
    /* 外套底下的東西鼓出來也一起藏起來（裙子的褶、裡面的袖子） */
    /* 滑下來的外套上緣離身體很遠，從縫裡看得到裡面：藏得少一點 */
    t.covers(under(b, opt.neck === 'slip' ? 9 : 2.2, -4.5));
    t.covers(
      (x, y, z) =>
        y > opt.hemY + 0.4 &&
        y < t.waistY &&
        b.core(x, y, z) < 4.5 &&
        b.clip(x, Math.max(y, opt.hemY + 9), z) < -1.5,
    );
    return b;
  };
  switch (o.kind) {
    case 'jacket': {
      const y = down(13);
      const b = build({ hemY: y, sleeveFit: 48 }, { collar: 'stand' });
      rib(t, b, y, 4);
      break;
    }
    case 'blazer':
      frontButtons(
        t,
        build({ hemY: down(24), flare: 1 }, { collar: 'lapel' }).field,
        gap,
        down(6),
        2,
      );
      break;
    case 'military': {
      const b = build(
        { hemY: down(26), flare: 2, open: Math.min(gap, 3), openTop: 400 },
        { collar: 'stand', hem: 'line' },
      );
      frontOf(t, 'double', b.field, t.neckY - 5, down(2), 'trim', 'metal');
      shoulderBoards(t, b.field);
      break;
    }
    case 'cardigan': {
      const y = down(22);
      const b = build({ hemY: y, sleeve: 'balloon', sleeveFit: 10 }, {});
      rib(t, b, y, 4);
      frontButtons(t, b.field, gap, down(-4), 3);
      break;
    }
    case 'coat':
      build({ hemY: down(66), flare: 7 }, { collar: 'lapel' });
      break;
    case 'trench': {
      const b = build({ hemY: down(70), flare: 8, open: Math.min(gap, 5) }, { collar: 'lapel' });
      t.add('belt', t.belt(b.core, t.waistY - 3.6, t.waistY + 0.4, 0.3), {
        tone: 'trim',
        bind: t.bind.trunk,
        thick: 0.3,
      });
      frontOf(t, 'double', b.field, t.neckY - 16, down(22), 'trim', 'metal');
      break;
    }
    case 'drop': {
      const wide = lerp(6, 13, o.open / 100);
      const b = build(
        {
          hemY: down(74),
          flare: 5 + spread,
          sleeveFit: 40 + o.fit * 0.5,
          neck: 'slip',
          open: wide * 2,
          openTop: undefined,
          openMost: wide,
        },
        { hem: 'line', swing: 0.7, folds: 2.2 },
      );
      slipCollar(t, b, wide);
      break;
    }
    case 'lab':
      build({ hemY: down(68), flare: 5 }, { collar: 'lapel' });
      break;
    case 'hoodie': {
      const y = down(19);
      const b = build({ hemY: y, sleeveFit: 60 }, { collar: 'hood' });
      rib(t, b, y, 4);
      break;
    }
    case 'bolero':
      build(
        { hemY: down(-9), sleeveLength: sl * 0.5, sleeve: 'puff', open: gap + 6 },
        { collar: 'round', hem: 'line' },
      );
      break;
    case 'vest':
      build({ hemY: down(13), sleeve: 'none', open: Math.min(gap, 4) }, { hem: 'plain' });
      break;
    case 'haori':
      build(
        {
          hemY: down(46),
          flare: 3,
          sleeve: 'wide',
          sleeveLength: Math.min(sl, 86),
          sleeveFit: 80,
          openTop: 400,
          open: gap + 4,
        },
        { hem: 'line' },
      );
      break;
    case 'robe':
      build(
        { hemY: down(98), flare: 13, sleeve: 'bell', sleeveFit: 90, openTop: t.neckY - 22 },
        { collar: 'hood', hem: 'line' },
      );
      break;
    case 'armor':
      armor(t, topLoose);
      break;
    case 'cape':
    case 'cloak': {
      const len = (o.kind === 'cape' ? 34 : 104) * k;
      const y0 = t.neckY + 0.6;
      const spread = o.kind === 'cape' ? 0.5 : 0.62;
      const f = field(bodyShapes(t.rig, t.fig), 3);
      const open = lerp(0.35, 1.5, o.open / 100);
      const at = (v: number, u: number): V3 => {
        const a = lerp(open, Math.PI * 2 - open, u);
        const fall = v * len;
        const y = y0 - fall - Math.cos(a) * 1.6 * (1 - v);
        const sh = 17.4 * (t.fig.shoulder / 100) + 4.6;
        const r0 = 6.2;
        const rx =
          r0 +
          (sh - r0) * Math.sin(Math.min(1, fall / 13) * (Math.PI / 2)) +
          Math.max(0, fall - 13) * 0.11 * spread * 2;
        const rz =
          r0 -
          0.4 +
          (13.2 - r0) * Math.sin(Math.min(1, fall / 17) * (Math.PI / 2)) +
          Math.max(0, fall - 17) * 0.15 * spread * 2;
        const w = 1 + Math.sin(a * 9 + 0.4) * 0.055 * ease(6, 40, fall);
        return [Math.sin(a) * rx * w, y, Math.cos(a) * rz * w - 1.4];
      };
      const swing = t.skirt(0.45);
      const bind = (x: number, y: number, z: number) =>
        y > t.hipY + 4 ? t.bind.trunk(x, Math.min(y, t.neckY - 5), z) : swing(x, y, z);
      const sway = (_x: number, y: number) => Math.max(0, (t.neckY - 24 - y) / 100);
      const g = sheet(26, 110, at, { flip: true, uv: [9, len / 8] });
      const low = y0 - len;
      const [main, strip] = split(g, (_x, y) => low + 2.4 - y);
      t.add('cape', main, { bind, thick: 0.4, sway, uv: false });
      t.add('cape', strip, { tone: 'trim', bind, thick: 0.4, sway });
      collarOf(
        t,
        o.kind === 'cloak' ? 'hood' : 'stand',
        { geo: g, core: f, field: f, clip: () => -9, cuffAt: 0, neckEdge: () => -9 },
        'crew',
        'main',
        'trim',
      );
      t.add(
        'clasp',
        put(disc([0, 0, 0], [0, 0, 1], 1.6, 0.9), [0, y0 - 2.6, 6.6 + (t.fig.limb - 88) * 0.02]),
        { tone: 'metal', bind: t.bind.trunk },
      );
      break;
    }
    default:
      break;
  }
  return t.out;
}
/** 長下襬的直摺：腰以下慢慢鼓起來，前面兩片再垂低一點 */
function pleated(g: Geo, top: number, low: number, deep: number): Geo {
  const p = g.position.slice();
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = [p[i], p[i + 1], p[i + 2]] as V3;
    /* 兩隻手的袖子不動 */
    const k = ease(top, low, y) * (1 - ease(20, 26, Math.hypot(x, z) - (top - y) * 0.2));
    if (k <= 0) continue;
    const a = Math.atan2(x, z);
    const r = Math.max(1, Math.hypot(x, z));
    const out = 1 + ((Math.cos(a * 11) + Math.cos(a * 5 + 0.8) * 0.6) * deep * k) / r;
    p[i] = x * out;
    p[i + 1] = y - k * 7 * Math.max(0, Math.cos(a));
    p[i + 2] = z * out;
  }
  return withNormals({ ...g, position: p });
}
/** 落肩外套的領子：沿著上緣繞過兩隻手臂與背後，立起來再往外翻 */
function slipCollar(t: Tailor, b: Bodice, wide: number): void {
  const shoulder = t.rig.m.rest.armL.y;
  const y0 = shoulder - 9;
  const face = t.front(b.field, wide + 0.4, y0);
  const from = Math.atan2(face[0], face[2]);
  /* 立起來多高、往外多少 */
  const fold: readonly (readonly [number, number])[] = [
    [-0.6, 0.35],
    [2, 0.7],
    [3.7, 1.2],
    [4.1, 2.1],
    [3.2, 3],
    [0.8, 3.7],
    [-2.6, 4.1],
  ];
  const g = sheet(fold.length - 1, 110, (v, u) => {
    const a = lerp(from, Math.PI * 2 - from, u);
    const [sx, sz] = [Math.sin(a), Math.cos(a)];
    let r = 44;
    for (let i = 0; i < 60; i++) {
      const d = b.field(sx * r, slipEdge(shoulder, sx * r, sz * r), sz * r);
      if (d < 0.05) break;
      r -= Math.max(0.03, d * 0.8);
      if (r < 1) break;
    }
    const [up, out] = fold[Math.round(v * (fold.length - 1))] as readonly [number, number];
    /* 兩端收小 */
    const end = 0.45 + 0.55 * ease(0, 0.07, Math.min(u, 1 - u));
    return [
      sx * (r + out * end),
      slipEdge(shoulder, sx * r, sz * r) + up * end,
      sz * (r + out * end),
    ];
  });
  t.add('collar', g, { tone: 'sub', bind: t.bind.body, thick: 0.4 });
}
/** 羅紋的袖口與下襬 */
function rib(t: Tailor, b: Bodice, hemY: number, high: number): void {
  const [x0, x1] = [hemY, hemY + high];
  t.add(
    'rib',
    keep(t.belt(b.core, x0 - 0.4, x1, 0.4, { rows: 3, cols: 120 }), (x, y, z) =>
      Math.max(b.clip(x, y, z) - 0.5, never),
    ),
    { tone: 'trim', bind: t.bind.body, thick: 0.4 },
  );
  for (const s of SIDES) {
    const [arm, L] = [t.rig.place[`arm${s}`], b.cuffAt];
    const g = sheet(
      3,
      30,
      (v, u) => {
        const a = u * Math.PI * 2;
        const o = arm.p.clone().set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(arm.q);
        const c = arm.p
          .clone()
          .set(0, -(L - 3.4 + v * 3.6), 0)
          .applyQuaternion(arm.q)
          .add(arm.p);
        let r = 14;
        for (let i = 0; i < 30; i++) {
          const d = b.field(c.x + o.x * r, c.y + o.y * r, c.z + o.z * r);
          if (d < 0.16) break;
          r -= Math.max(0.05, d * 0.8);
          if (r < 1) break;
        }
        return [c.x + o.x * r, c.y + o.y * r, c.z + o.z * r];
      },
      { closed: true, flip: false },
    );
    t.add('rib', g, { tone: 'trim', bind: t.bind.body, thick: 0.4 });
  }
}
function frontButtons(t: Tailor, f: Field, gap: number, y: number, n: number): void {
  t.add(
    'button',
    t.studs(
      f,
      Array.from({ length: n }, (_, i) => [gap * 0.5 + 1.8, y - i * 6] as const),
      0.8,
      0.5,
    ),
    { tone: 'metal', bind: t.bind.body },
  );
}
function shoulderBoards(t: Tailor, f: Field): void {
  const y = t.rig.m.rest.armL.y + 6;
  for (const s of [1, -1]) {
    const g = sheet(8, 6, (v, u) =>
      t.snap(f, [s * lerp(7.4, 17 * (t.fig.shoulder / 100), v), y, lerp(-2.6, 2.6, u)], 0.7),
    );
    let up = 0;
    for (let i = 1; i < g.normal.length; i += 3) up += g.normal[i] as number;
    const ok = up >= 0 ? g : turned(g);
    t.add('board', ok, { tone: 'trim', bind: t.bind.body, thick: 0.4 });
  }
}
function armor(t: Tailor, topLoose: number): void {
  const loose = topLoose + 1.1;
  const b = bodice(t, {
    loose,
    flat: 0.1,
    hemY: t.waistY - 1,
    flare: 0,
    sleeve: 'none',
    sleeveLength: 0,
    sleeveFit: 0,
    neck: 'crew',
    open: 0,
  });
  t.add('plate', b.geo, { tone: 'plate', bind: t.bind.trunk, thick: 0.7, print: false });
  t.add('edge', t.belt(b.core, t.waistY - 1.6, t.waistY + 1.2, 0.35), {
    tone: 'trim',
    bind: t.bind.trunk,
    thick: 0.4,
  });
  t.add(
    'gem',
    put(
      disc([0, 0, 0], [0, 0, 1], 1.7, 1),
      t.snap(b.field, t.front(b.field, 0, t.neckY - 11), 0.3),
    ),
    { tone: 'sub', bind: t.bind.trunk },
  );
  /* 腰甲：前後左右幾片 */
  for (const [a, w] of [
    [0.62, 0.46],
    [-0.62, 0.46],
    [1.62, 0.5],
    [-1.62, 0.5],
    [2.6, 0.46],
    [-2.6, 0.46],
  ] as const) {
    const g = sheet(
      8,
      8,
      (v, u) => {
        const an = a + (u - 0.5) * 2 * w * (1 - 0.35 * v ** 3);
        const y = t.waistY - 1.4 - v * (17 - Math.abs(u - 0.5) * 5 * v);
        const r = 15.4 * (t.fig.hip / 100) + topLoose + 0.8 + v * 3.4;
        return [Math.sin(an) * r * 1.08, y, Math.cos(an) * r * 0.82];
      },
      { flip: true },
    );
    t.add('tasset', g, { tone: 'plate', bind: t.skirt(0.5), thick: 0.6, print: false });
  }
  /* 肩甲：三層 */
  for (const s of SIDES) {
    const sg = signOf(s);
    const { p } = t.rig.place[`arm${s}`];
    for (let i = 0; i < 3; i++) {
      const g = sheet(
        7,
        18,
        (v, u) => {
          const th = lerp(0.1, 1.5, v) + i * 0.16;
          const ph = lerp(-0.62, 0.62, u) * Math.PI;
          const r = 7.6 - i * 0.45 + loose * 0.4;
          const out = Math.sin(th) * Math.cos(ph);
          return [
            p.x + sg * (out * r + 0.8 + i * 1.1),
            p.y + Math.cos(th) * r * 0.92 - i * 2.0 + 0.8,
            p.z + Math.sin(th) * Math.sin(ph) * r * 1.02,
          ];
        },
        { flip: sg > 0 },
      );
      t.add('pauldron', g, { tone: 'plate', bind: t.bind.body, thick: 0.5, print: false });
    }
  }
  t.covers(under(b, 1.6));
}

/* ---------- 裡面的打底、襪子、鞋子、手套 ---------- */
/** 沿著法線往外 by 公分 */
const puffed = (g: Geo, by: number): Geo => ({
  ...g,
  position: g.position.map((v, i) => v + (g.normal[i] as number) * by),
});
/**
 * 打底的衣服。skin：直接貼著這個皮膚做（寫實人體、VRoid 素體），不然照身體的形狀做。
 * ride：點很少的模型。每一點有多少跟著手臂（照它決定袖口，邊緣也先切細），和怎麼跟著皮膚動。
 */
export function makeSuit(
  t: Tailor,
  skin?: Geo,
  ride?: { arms: ArrayLike<number>; strap: number; bind: Bind },
): Garment {
  const arms = ride?.arms;
  const shapes = bodyShapes(t.rig, t.fig).map(
    (s): Shape => ({ ...s, f: (x, y, z) => s.f(x, y, z) - 0.22, r: s.r + 0.3 }),
  );
  const f = field(shapes, 3);
  const cuff = t.cuff(-1.2, 5.8);
  const low = t.hipY - 19;
  const ny = t.neckY;
  const clip: Field = (x, y, z) =>
    Math.max(
      low - y,
      cuff(x, y, z),
      y - (ny - 4.5 - z * 0.5),
      z > 0 ? (y - (ny - 6)) * 0.8 : never,
    );
  /* 貼著皮膚做的是背心：領口往下彎，肩帶搭在肩膀中間 */
  const { armL } = t.rig.m.rest;
  const trunk: Field = (x, y, z) => {
    const ax = Math.abs(x);
    const neck =
      ny -
      (z > 0 ? 12 : 8) +
      Math.max(0, ax - 2) ** 2 * (z > 0 ? 0.16 : 0.1) +
      Math.max(0, ax - 6) * 1.6 +
      Math.max(0, ax - 4) * (ride?.strap ?? 0);
    /* 照手臂的份量決定袖口時，腋下以下整個包起來 */
    const side = armL.x * 0.72 + Math.max(0, armL.y - (arms ? 3 : 6) - y) * (arms ? 3 : 1.2);
    return Math.max(low - y, y - neck, ax - side);
  };
  const vest: Field = (x, y, z) => Math.max(trunk(x, y, z), cuff(x, y, z));
  /* 跟著手臂的份量借放在貼圖的位置 */
  const bare: Fn = (x, y, z, u) => Math.max(trunk(x, y, z), (u - 0.5) * 12);
  const share = (g: Geo, list: ArrayLike<number>): Geo => ({
    ...g,
    uv: Float32Array.from({ length: list.length * 2 }, (_, i) => (i % 2 ? 0 : Number(list[i / 2]))),
  });
  const g = skin
    ? arms
      ? keep(finer(share(puffed(skin, 0.3), arms), bare), bare)
      : keep(puffed(skin, 0.3), vest)
    : keep(t.mesh(shapes.map((s) => t.solid(s, 3))), clip);
  t.add('suit', g, {
    tone: 'inner',
    print: false,
    double: false,
    ...(ride && { bind: ride.bind }),
  });
  /* 袖口是照份量切的時候，附近的皮膚留著，才不會露出洞 */
  const near = (x: number, y: number) =>
    arms && y > armL.y - 14 ? Math.abs(x) - (armL.x - 4) : never;
  t.covers(
    skin
      ? (x, y, z) => Math.max(vest(x, y, z), near(x, y)) < -0.8
      : under({ field: f, clip }, 0.8, 0.1),
  );
  return t.out;
}
export function makeSocks(t: Tailor, kind: Sock): Garment {
  if (kind === 'none') return t.out;
  const { rig, fig } = t;
  const by = 0.24;
  const ankle = rig.m.rest.footL.y;
  const knee = rig.m.rest.shinL.y;
  const top = {
    ankle: ankle + 3,
    crew: ankle + 14,
    high: knee - 6,
    over: knee + 11,
    thigh: rig.m.rest.thighL.y - rig.m.thigh * 0.48,
    tights: 999,
  }[kind];
  const legs = legShapes(rig, fig).map(
    (s): Shape => ({ ...s, f: (x, y, z) => s.f(x, y, z) - by, r: s.r + by }),
  );
  const feet = SIDES.map((s) => place(rig.frame(`foot${s}`), footShape(fig, s, by)));
  const list = kind === 'tights' ? [...legs, ...feet, t.trunk(by)] : [...legs, ...feet];
  const lim = kind === 'tights' ? t.waistY - 6 : top;
  const f = field(list, 2);
  let g = keep(
    t.mesh(
      list.map((s) => t.solid(s, 2)),
      t.cell * 0.85,
    ),
    (_x, y) => y - lim,
  );
  if (kind !== 'tights') {
    const [rest, band] = split(g, (_x, y) => y - (lim - 2.2));
    g = rest;
    t.add('band', band, { tone: 'sub', thick: 0.25 });
  }
  t.add('sock', g, { thick: 0.2, print: true });
  /* 載入的人體腳背、腳踝比襪子的形狀高一點：貼近襪子的皮膚也收起來才不會露出來 */
  const near = fig.mold ? 1 : -0.08;
  t.covers((x, y, z) => y < lim - 0.8 && f(x, y, z) < near);
  return t.out;
}
/** 腳踮起來幾度 */
export const heelOf = (s: Shoe): number =>
  s === 'pumps' ? 27 : s === 'lace' || s === 'long' ? 15 : 0;
/** 鞋跟離腳尖的關節多遠（公分） */
const HEEL_ARM = 13;
/** 鞋底多厚 */
export const soleOf = (s: Shoe): number =>
  ({
    none: 0,
    loafer: 0.9,
    sneaker: 1.7,
    high: 1.7,
    mary: 0.9,
    pumps: 0.6,
    short: 1.3,
    boots: 1.4,
    long: 1.0,
    lace: 1.2,
    sandal: 1.2,
    geta: 1.5,
    greave: 1.0,
  })[s];
/** 人要站高多少（下駄的齒也算） */
export const standOf = (s: Shoe): number => soleOf(s) + (s === 'geta' ? 3.4 : 0);
/** 靴筒到腳踝上面多高（公分） */
const shoeHeight = (kind: Shoe, shin: number): number =>
  ({
    none: 0,
    loafer: -1.2,
    sneaker: 0.4,
    high: 6,
    mary: -2.6,
    pumps: -3.2,
    short: 11,
    boots: shin * 0.58,
    long: shin * 0.9,
    lace: shin * 0.62,
    sandal: -4,
    geta: -4,
    greave: shin * 0.92,
  })[kind];
/** 長靴的上緣在哪個高度；褲管塞進去。不是長靴時是 null */
export const bootTop = (t: Tailor, kind: Shoe): number | null =>
  kind === 'boots' || kind === 'long' || kind === 'lace' || kind === 'greave'
    ? t.rig.m.rest.footL.y + shoeHeight(kind, t.rig.m.shin)
    : null;
export function makeShoes(t: Tailor, kind: Shoe): Garment {
  if (kind === 'none') return t.out;
  const { rig, fig } = t;
  const heel = heelOf(kind);
  const ankle = rig.m.rest.footL.y;
  const shin = rig.m.shin;
  const open = kind === 'sandal' || kind === 'geta';
  const low = kind === 'loafer' || kind === 'sneaker' || kind === 'mary' || kind === 'pumps';
  const by = low ? 0.5 : 0.75;
  const height = shoeHeight(kind, shin);
  const sole = 0; // 腳底的高度
  for (const s of SIDES) {
    const sg = signOf(s);
    const at = rig.at(`foot${s}`);
    const foot = place(rig.frame(`foot${s}`), footShape(fig, s, by));
    const R = legRadii(fig)[4];
    /* 鞋底：腳掌的輪廓往外一圈，壓扁 */
    const plan = place(
      rig.frame(`foot${s}`),
      footShape(fig, s, by + (kind === 'geta' ? 0.9 : 0.4)),
    ).f;
    const thick = soleOf(kind);
    const bind = (x: number, y: number, z: number) => t.bind.leg(s, x, y, z);
    const mid: V3 = [at[0], 0, at[2] + 4];
    const rim = (u: number): [number, number] => {
      const a = u * Math.PI * 2;
      const [c, d] = [Math.sin(a), Math.cos(a)];
      let r = 19;
      for (let i = 0; i < 40; i++) {
        const e = plan(mid[0] + c * r, 2.0, mid[2] + d * r);
        if (e < 0.03) break;
        r -= Math.max(0.03, e * 0.85);
        if (r < 0.5) break;
      }
      return [mid[0] + c * r, mid[2] + d * r];
    };
    const SOLE = [
      [0, 0.5],
      [0.98, 0.62],
      [1, 0.4],
      [1, -thick + 0.2],
      [0.97, -thick],
      [0, -thick],
    ] as const;
    const ring = Array.from({ length: 60 }, (_, i) => rim(i / 60));
    const g = sheet(
      SOLE.length - 1,
      60,
      (v, u) => {
        const [k, y] = SOLE[Math.round(v * (SOLE.length - 1))] as readonly [number, number];
        const [x, z] = ring[Math.round(u * 60) % 60] as [number, number];
        return [lerp(mid[0], x, Math.max(k, 0.001)), y, lerp(mid[2], z, Math.max(k, 0.001))];
      },
      { closed: true, flip: true },
    );
    t.add('sole', g, { tone: open ? 'main' : 'sub', bind, double: true, print: false });
    if (heel || kind === 'loafer' || kind === 'boots' || kind === 'short') {
      /* 有跟的鞋：腳會踮起來（擺姿勢時處理），鞋跟先往前斜，踮起來之後才是直的 */
      const th = (heel * Math.PI) / 180;
      const hh = heel ? thick + HEEL_ARM * Math.tan(th) : thick + 0.9;
      const [r0, r1] = kind === 'pumps' ? [2.2, 0.75] : [2.9, 2.5];
      const w0 = t.bind.leg(s, at[0], 3, at[2] - 3);
      t.add(
        'heel',
        sheet(
          5,
          18,
          (v, u) => {
            const a = u * Math.PI * 2;
            const k = Math.min(1, v * 1.25);
            const r = v === 1 ? 0.01 : lerp(r0, r1, k ** 0.6);
            const d = -k * hh;
            const [y, z] = [
              Math.cos(a) * r * Math.sin(th) * k + d * Math.cos(th),
              Math.cos(a) * r - d * Math.sin(th),
            ];
            return [at[0] + Math.sin(a) * r, 0.1 + y, at[2] - 3 + z];
          },
          { closed: true },
        ),
        { tone: 'sub', bind: () => w0, print: false },
      );
    }
    if (open) {
      /* 夾腳的帶子 */
      const f = place(rig.frame(`foot${s}`), footShape(fig, s, 0)).f;
      const toe: V3 = t.snap(f, [at[0] + sg * 0.1, 3.4, at[2] + 12.2], 0.3);
      for (const k of [1, -1])
        t.add(
          'strap',
          pipe(
            [
              toe,
              t.snap(f, [at[0] + k * 2.4, 5, at[2] + 8.4], 0.4),
              t.snap(f, [at[0] + k * 3.6, 2.6, at[2] + 3.6], 0.4),
            ],
            () => [0.75, 0.42],
            { n: 14, around: 8 },
          ),
          { tone: 'sub', bind, print: false },
        );
      if (kind === 'geta')
        for (const z of [-1.4, 8.2])
          t.add(
            'tooth',
            t.mesh(
              [
                t.solid(
                  {
                    f: (x, y, zz) =>
                      Math.max(
                        Math.abs(x - at[0] - sg * 0.4) - 3.7,
                        Math.abs(zz - at[2] - z) - 0.9,
                        y + thick - 0.2,
                        -y - thick - 3.4,
                      ),
                    at: [at[0], -3, at[2] + z],
                    r: 7,
                  },
                  0,
                ),
              ],
              0.5,
            ),
            {
              tone: 'main',
              bind: () => t.bind.leg(s, at[0], 3, at[2]),
              double: false,
              print: false,
            },
          );
      continue;
    }
    const lim = ankle + height;
    const tubeUp = !low
      ? place(
          rig.frame(`shin${s}`),
          tube(
            [
              [-shin - 2.5, R + by + 0.5, R * 1.25 + by + 0.4, -R * 1.2 - by - 0.4],
              [-shin + 4, R + by + 0.5, R * 1.08 + by + 0.5, -R * 1.1 - by - 0.5],
              [-shin + 12, R * 1.18 + by + 0.6, R * 1.12 + by + 0.6, -R * 1.3 - by - 0.6],
              [
                -shin * 0.38,
                legRadii(fig)[3] + by + 0.5,
                legRadii(fig)[3] * 0.86 + by + 0.6,
                -legRadii(fig)[3] * 1.18 - by - 0.6,
              ],
              [
                -shin * 0.12,
                legRadii(fig)[2] + by + 1.0,
                legRadii(fig)[2] + by + 1.0,
                -legRadii(fig)[2] - by - 1.2,
              ],
              [
                3,
                legRadii(fig)[2] + by + 1.2,
                legRadii(fig)[2] + by + 1.2,
                -legRadii(fig)[2] - by - 1.4,
              ],
            ],
            { end: 1 },
          ),
        )
      : null;
    const shaft =
      tubeUp &&
      t.around(tubeUp, [place(rig.frame(`shin${s}`), shinShape(rig, fig, 0, s))], by + 0.45);
    const shapes = shaft ? [foot, shaft] : [foot];
    const f = field(shapes, 2);
    const slope = low ? 0.34 : kind === 'long' || kind === 'greave' ? -0.12 : 0;
    const vamp =
      kind === 'mary'
        ? (z: number, y: number) => Math.min(y - 3.2, 9.4 - z)
        : kind === 'pumps'
          ? (z: number, y: number) => Math.min(y - 3.0, 10.4 - z)
          : null;
    const clip: Field = (_x, y, z) => {
      const zz = z - at[2];
      let v = Math.max(y - lim + slope * Math.max(-3, Math.min(7, zz)), sole + 0.2 - y);
      if (vamp) v = Math.max(v, zz > -1 ? vamp(zz, y) : never);
      return v;
    };
    let m = keep(
      t.mesh(
        shapes.map((v) => t.solid(v, 2)),
        0.55,
      ),
      clip,
    );
    if (!low) {
      const [rest, band] = split(
        m,
        (_x, y, z) => y - (lim - 2 + slope * Math.max(-3, Math.min(7, z - at[2])) * -1),
      );
      m = rest;
      t.add('cuff', band, { tone: 'trim', bind, thick: 0.45, print: false });
    }
    const metal = kind === 'greave';
    if (kind === 'sneaker' || kind === 'high') {
      const [rest, cap] = split(m, (_x, y, z) => z - (at[2] + 11.6) - (y - 2) * 0.35);
      m = rest;
      t.add('toecap', cap, { tone: 'sub', bind, print: false });
    }
    t.add('shoe', m, { tone: metal ? 'plate' : 'main', bind, thick: 0.35, print: false });
    if (kind === 'sneaker' || kind === 'high' || kind === 'lace') {
      const n = kind === 'lace' ? 9 : 4;
      const b = new Builder();
      for (let i = 0; i < n; i++) {
        const v = i / Math.max(1, n - 1);
        const y = kind === 'lace' ? lerp(5, lim - 3, v) : lerp(4.6, 7.6, v);
        const z = kind === 'lace' ? at[2] + 9 - Math.min(1, v * 4) * 3 : at[2] + lerp(9.4, 5.2, v);
        b.add(
          pipe(
            [-1, 0, 1].map((k) => t.snap(f, [at[0] + k * 1.7, y, z + 2], 0.22)),
            () => [0.34, 0.2],
            { n: 6, around: 6 },
          ),
        );
      }
      t.add('laces', b.done(), { tone: 'trim', bind, print: false, line: 0.6 });
    }
    if (kind === 'mary')
      t.add(
        'strap',
        pipe(
          [-1, -0.5, 0, 0.5, 1].map((k) =>
            t.snap(f, [at[0] + k * 3.6, 4.4 + (1 - k * k) * 2.4, at[2] + 4.6], 0.25),
          ),
          () => [0.8, 0.3],
          { n: 14, around: 8 },
        ),
        { tone: 'main', bind, print: false },
      );
    if (kind === 'loafer')
      t.add(
        'strap',
        pipe(
          [-1, -0.5, 0, 0.5, 1].map((k) =>
            t.snap(f, [at[0] + k * 3.4, 3.4 + (1 - k * k) * 1.6, at[2] + 7.6], 0.16),
          ),
          () => [1.1, 0.28],
          { n: 14, around: 8 },
        ),
        { tone: 'sub', bind, print: false },
      );
    t.covers((x, y, z) => x * sg > 0 && clip(x, y, z) < -0.5 && f(x, y, z) < -0.1);
    if (y0IsFoot(kind)) t.covers((x, y, z) => x * sg > 0 && y < 2.6 && f(x, y, z) < 0.1);
  }
  return t.out;
}
const y0IsFoot = (k: Shoe) => k !== 'sandal' && k !== 'geta' && k !== 'none';

export function makeGloves(t: Tailor, kind: Glove, hands: Record<Side, Geo>): Garment {
  if (kind === 'none') return t.out;
  const L = t.armLength;
  for (const s of SIDES) {
    const len = { none: 0, short: 0.05, long: 0.62, fingerless: 0.07, gauntlet: 0.4, cuffs: 0.12 }[
      kind
    ];
    const r = (v: number) => t.armRadius(v) + (kind === 'gauntlet' ? 1.1 : 0.42);
    const from = 1 - len;
    const arm = t.arm(s);
    if (kind !== 'cuffs') {
      let g = puff(hands[s], 0.2);
      if (kind === 'fingerless') {
        const { p, q } = t.rig.place[`hand${s}`];
        const inv = q.clone().invert();
        const v = p.clone();
        const size = t.fig.hand / 100;
        g = keep(
          g,
          (x, y, z) => -v.set(x - p.x, y - p.y, z - p.z).applyQuaternion(inv).y / size - 11.4,
        );
      }
      t.add('glove', g, {
        bind: (x, y, z) => t.bind.hand(s, x, y, z),
        print: false,
        thick: kind === 'fingerless' ? 0.2 : 0,
      });
    }
    const flareTop = kind === 'gauntlet' ? 1.9 : kind === 'cuffs' ? 0.7 : 0.1;
    const { p, q } = t.rig.place[`arm${s}`];
    const g = sheet(
      12,
      28,
      (v, u) => {
        const at = lerp(from, kind === 'cuffs' ? 1.0 : 1.02, v);
        const a = u * Math.PI * 2;
        const rr = r(at) + flareTop * (1 - v) ** 2 + (kind === 'cuffs' ? 0.8 : 0);
        const w = p
          .clone()
          .set(Math.cos(a) * rr, -at * L, Math.sin(a) * rr)
          .applyQuaternion(q)
          .add(p);
        return [w.x, w.y, w.z];
      },
      { closed: true },
    );
    const bind = (x: number, y: number, z: number) => t.bind.arm(s, x, y, z);
    t.add('glove', g, {
      tone: kind === 'gauntlet' ? 'plate' : kind === 'cuffs' ? 'sub' : 'main',
      bind,
      thick: 0.25,
      print: false,
    });
    if (kind !== 'cuffs') {
      const band = sheet(
        2,
        28,
        (v, u) => {
          const at = lerp(from - 0.004, from + 0.03, v);
          const a = u * Math.PI * 2;
          const rr = r(at) + flareTop * (1 - v * 0.2) + 0.14;
          const w = p
            .clone()
            .set(Math.cos(a) * rr, -at * L, Math.sin(a) * rr)
            .applyQuaternion(q)
            .add(p);
          return [w.x, w.y, w.z];
        },
        { closed: true },
      );
      t.add('glove', band, { tone: 'sub', bind, thick: 0.2, print: false });
      t.covers((x, y, z) => {
        const [d, off] = arm(x, y, z);
        const k = d / L;
        return off < 9 && k > from + 0.03 && (kind !== 'fingerless' || k < 1.05);
      });
    }
  }
  return t.out;
}

/* ---------- 腰 ---------- */
/** 裙子最外面到哪裡：圍裙要蓋在上面 */
export function reachOf(parts: readonly Cloth[]): (a: number, y: number) => number {
  const N = 48;
  const step = 2;
  const far = new Map<number, number>();
  const key = (a: number, y: number) =>
    Math.round(y / step) * 1000 + (((Math.round((a / (Math.PI * 2)) * N) % N) + N) % N);
  for (const { geo } of parts)
    for (let i = 0; i < geo.position.length; i += 3) {
      const [x, y, z] = [geo.position[i], geo.position[i + 1], geo.position[i + 2]] as V3;
      const k = key(Math.atan2(x, z), y);
      far.set(k, Math.max(far.get(k) ?? 0, Math.hypot(x, z)));
    }
  const near = (a: number, y: number) => {
    let r = 0;
    for (const da of [-1, 0, 1])
      for (const dy of [-1, 0, 1])
        r = Math.max(r, far.get(key(a + (da * Math.PI * 2) / N, y + dy * step)) ?? 0);
    return r;
  };
  /* 裙子比圍裙短的時候，下面沿用上面的寬度 */
  const low = Math.min(...[...far.keys()].map((k) => Math.floor(k / 1000) * step));
  return (a, y) => near(a, Math.max(y, low + step));
}
export function makeWaist(
  t: Tailor,
  kind: Waist,
  loose: number,
  waistY: number,
  reach: (a: number, y: number) => number = () => 0,
): Garment {
  if (kind === 'none') return t.out;
  const trunk = t.trunk(loose + 0.25);
  const f = trunk.f;
  const y = waistY - 1.6;
  const bind = t.bind.trunk;
  const back = (yy: number, lift = 0.5): V3 => t.snap(f, t.front(f, 0, yy, true), lift);
  const front = (x: number, yy: number, lift = 0.5): V3 => t.snap(f, t.front(f, x, yy), lift);
  const span: Partial<Record<Waist, [number, number]>> = {
    wide: [y - 3.4, y + 3.8],
    corset: [y - 5.5, y + 11.5],
    obi: [y - 4.4, y + 8],
    sash: [y - 2.4, y + 2.4],
    belt: [y - 1.6, y + 1.6],
    pouch: [y - 1.6, y + 1.6],
    backbow: [y - 1.8, y + 1.8],
    utility: [y - 2.3, y + 2.3],
  };
  const hide = span[kind];
  if (hide) t.covers((x, yy, z) => yy > hide[0] + 0.5 && yy < hide[1] - 0.5 && f(x, yy, z) < 4);
  switch (kind) {
    case 'belt':
    case 'pouch': {
      t.add('belt', t.belt(f, y - 1.6, y + 1.6, 0.4), { bind, thick: 0.4 });
      const c = front(0, y, 0.7);
      const ring = (a: number, b: number, z: number) =>
        sheet(
          1,
          4,
          (v, u) => {
            const q = u * Math.PI * 2 + Math.PI / 4;
            return [
              c[0] + Math.cos(q) * lerp(a, b, v) * 1.5,
              c[1] + Math.sin(q) * lerp(a, b, v) * 1.25,
              c[2] + z,
            ];
          },
          { closed: true, flip: true },
        );
      t.add('buckle', withNormals(ring(1.0, 1.8, 0.3)), { tone: 'metal', bind, thick: 0.5 });
      if (kind === 'pouch')
        for (const s of [1, -1]) {
          const p = t.snap(f, [s * 13, y - 3.2, 4], 1.6);
          t.add(
            'pouch',
            t.mesh(
              [
                t.solid(
                  {
                    f: (x, yy, z) => {
                      const [a, b, d] = [
                        Math.abs(x - p[0]) - 1.6,
                        Math.abs(yy - p[1]) - 2.6,
                        Math.abs(z - p[2]) - 2.4,
                      ];
                      return (
                        Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) +
                        Math.min(0, Math.max(a, b, d)) -
                        0.7
                      );
                    },
                    at: p,
                    r: 5,
                  },
                  0,
                ),
              ],
              0.55,
            ),
            { tone: 'main', bind: t.bind.body, double: false },
          );
        }
      break;
    }
    case 'utility': {
      /* 機能腰帶：織帶、方扣、垂下來的帶尾、一側的扁包 */
      t.add('belt', t.belt(f, y - 2.3, y + 2.3, 0.45, { rows: 3 }), { bind, thick: 0.45 });
      t.add('webbing', t.belt(f, y - 0.8, y + 0.8, 0.8), { tone: 'trim', bind, thick: 0.2 });
      const g: Field = (x, yy, z) => f(x, yy, z) - 0.8;
      const box = (x0: number, x1: number, a: number, b: number, lift: number) =>
        t.patch(g, 4, 6, (v, u) => [lerp(x0, x1, u), lerp(b, a, v)], lift);
      t.add('buckle', box(-3.2, 3.2, y - 1.9, y + 1.9, 0.5), { tone: 'metal', bind, thick: 0.5 });
      t.add('buckle', box(-1.3, 1.3, y - 1.1, y + 1.1, 0.85), { tone: 'sub', bind, thick: 0.3 });
      const p = front(5.4, y, 1.7);
      const hang = {
        bind: t.skirt(0.8),
        sway: (_x: number, yy: number) => Math.max(0, (y - yy) / 40),
      };
      const strip = (v0: number, v1: number) =>
        sheet(
          10,
          2,
          (v, u) => {
            const k = lerp(v0, v1, v);
            return [
              p[0] + (u - 0.5) * 2.2 + k * 1.6,
              p[1] + 1 - k * 21,
              p[2] + 0.4 + k * 3.4 + Math.sin(k * 5) * 0.4,
            ];
          },
          { flip: true },
        );
      t.add('strap', strip(0, 0.94), { tone: 'trim', ...hang, thick: 0.25 });
      t.add('strap', strip(0.92, 1), { tone: 'metal', ...hang, thick: 0.35 });
      const q = t.snap(f, [-13, y - 4.4, 3], 1.7);
      const pouch = (dy: number, high: number, grow: number) =>
        t.mesh(
          [
            t.solid(
              {
                f: (x, yy, z) => {
                  const [a, b, c] = [
                    Math.abs(x - q[0]) - 1.3 - grow,
                    Math.abs(yy - q[1] - dy) - high,
                    Math.abs(z - q[2]) - 3.4 - grow,
                  ];
                  return (
                    Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) +
                    Math.min(0, Math.max(a, b, c)) -
                    0.5
                  );
                },
                at: [q[0], q[1] + dy, q[2]],
                r: 7,
              },
              0,
            ),
          ],
          0.5,
        );
      t.add('pouch', pouch(0, 3.4, 0), { bind: t.bind.body, double: false });
      t.add('pouch', pouch(2.7, 1, 0.25), { tone: 'sub', bind: t.bind.body, double: false });
      break;
    }
    case 'wide':
      t.add('belt', t.belt(f, y - 3.4, y + 3.8, 0.4, { rows: 4 }), { bind, thick: 0.4 });
      frontOf(t, 'lace', (x, yy, z) => f(x, yy, z) - 0.4, y + 3.6, y - 3.2, 'sub', 'metal');
      break;
    case 'corset': {
      t.add('corset', t.belt(f, y - 5.5, y + 11.5, 0.4, { rows: 10 }), { bind, thick: 0.4 });
      const g: Field = (x, yy, z) => f(x, yy, z) - 0.4;
      frontOf(t, 'lace', g, y + 11, y - 5, 'sub', 'metal');
      for (const a of [-7, 7])
        t.add(
          'bone',
          t.patch(g, 12, 1, (v, u) => [a + (u - 0.5) * 0.5, lerp(y + 11, y - 5, v)], 0.12),
          { tone: 'sub', bind, line: 0 },
        );
      break;
    }
    case 'sash': {
      t.add('sash', t.belt(f, y - 2.4, y + 2.4, 0.5, { rows: 3 }), { bind, thick: 0.4 });
      const p = front(5, y, 0.9);
      for (const [dx, l] of [
        [0, 26],
        [2.4, 21],
      ] as const)
        t.add(
          'sash',
          sheet(
            12,
            3,
            (v, u) => [
              p[0] + dx + (u - 0.5) * (2.6 + v * 1.6) + v * 2,
              p[1] - v * l,
              p[2] + 0.6 + v * 2.4 + Math.sin(v * 5) * 0.4,
            ],
            { flip: true },
          ),
          { bind: t.skirt(0.8), thick: 0.2, sway: (_x, yy) => Math.max(0, (y - yy) / 40) },
        );
      t.add('sash', put(disc([0, 0, 0], [0.3, 0, 1], 1.8, 1.4), p), { bind });
      break;
    }
    case 'obi': {
      t.add('obi', t.belt(f, y - 4.4, y + 8, 0.7, { rows: 6 }), { bind, thick: 0.5 });
      t.add(
        'cord',
        t.belt((x, yy, z) => f(x, yy, z) - 0.7, y + 1.2, y + 2.6, 0.35),
        { tone: 'sub', bind, thick: 0.3 },
      );
      const { loops, knot } = bowGeo(12, 0.9, 0.12);
      const p = back(y + 5, 1.6);
      t.add('obi', put(loops, p, Math.PI, 0.1), { bind, thick: 0.4 });
      t.add('obi', put(knot, p, Math.PI), { tone: 'sub', bind });
      break;
    }
    case 'backbow': {
      t.add('ribbon', t.belt(f, y - 1.8, y + 1.8, 0.45, { rows: 2 }), { bind, thick: 0.3 });
      const { loops, knot } = bowGeo(13.5, 1.5, 0.22);
      const p = back(y, 1.2);
      const w = t.bind.trunk(...p);
      t.add('ribbon', put(loops, p, Math.PI, 0.1), { bind: () => w, thick: 0.3 });
      t.add('ribbon', put(knot, p, Math.PI), { bind: () => w });
      break;
    }
    case 'apron': {
      const g = girth(t);
      const l = t.rig.m.thigh * 0.86;
      t.add(
        'apron',
        sheet(
          18,
          36,
          (v, u) => {
            const x = (u - 0.5) * 2;
            const a = x * (0.98 + 0.14 * v);
            const yy = y + 1 - v * l * (1 - 0.13 * x * x);
            const r = Math.max(yy > t.hipY - 12 ? g(a, yy, loose + 0.9) : 0, reach(a, yy) + 0.7);
            return [Math.sin(a) * r, yy, Math.cos(a) * r];
          },
          { flip: true, uv: [2, 3] },
        ),
        { bind: t.skirt(0.8), thick: 0.2, print: true, uv: false },
      );
      t.add('band', t.belt(f, y - 1.2, y + 1.8, 0.6), { tone: 'sub', bind, thick: 0.3 });
      const { loops, knot } = bowGeo(10, 1.7, 0.25);
      const p = back(y, 1.2);
      const w = t.bind.trunk(...p);
      t.add('bow', put(loops, p, Math.PI, 0.1), { tone: 'sub', bind: () => w, thick: 0.2 });
      t.add('bow', put(knot, p, Math.PI), { tone: 'sub', bind: () => w });
      break;
    }
    case 'chain': {
      const b = new Builder();
      for (const dip of [3.5, 7]) {
        const pts = Array.from({ length: 9 }, (_, i) => {
          const v = i / 8;
          const a = lerp(0.35, 1.9, v);
          const r = 15.5 * (t.fig.hip / 100) + loose + 1.4;
          return [
            Math.sin(a) * r,
            y - 1 - Math.sin(v * Math.PI) * dip,
            Math.cos(a) * r * 0.8,
          ] as V3;
        });
        b.add(
          pipe(pts, (v) => [0.3 + 0.12 * Math.sin(v * 140), 0.3 + 0.12 * Math.sin(v * 140)], {
            n: 80,
            around: 6,
          }),
        );
      }
      t.add('belt', t.belt(f, y - 1.1, y + 1.1, 0.4), { bind, thick: 0.4 });
      t.add('chain', b.done(), { tone: 'metal', bind: t.bind.body, line: 0.6 });
      break;
    }
    default:
      break;
  }
  return t.out;
}
export type { Cloth };

/** 疊放：每個配料是幾顆球，從上往下放到碰到東西為止。純計算，不碰 3D。 */
import type { CupShape } from './cups';
import type { Layer, Recipe, Top } from './model';
import { type Form, noise, type V3 } from './mold';
import { layerBody, type Spot } from './pantry';

/* ---------- 每一層的高度 ---------- */

export interface Level {
  /** 這一層的下緣與上緣（平均高度） */
  low: number;
  high: number;
  /** 上緣起伏多少 */
  rough: number;
  seed: number;
}
const ROUGH = { cream: 0.13, clear: 0.015, cake: 0.05, grain: 0.09 } as const;
export function levels(recipe: Pick<Recipe, 'layers' | 'fill'>, cup: CupShape): Level[] {
  const total = recipe.layers.reduce((a, l) => a + l.thick, 0);
  const tall =
    (cup.rim - cup.low) * (recipe.fill / 100) - (cup.cup.wavy ? 1.6 * (recipe.fill / 100) : 0);
  let y = cup.low;
  return recipe.layers.map((l: Layer, i) => {
    const low = y;
    y += (l.thick / total) * tall;
    return {
      low,
      high: y,
      rough: Math.min(ROUGH[layerBody(l.kind)], (y - low) * 0.3),
      seed: i * 5.3 + 1,
    };
  });
}
/** 某一層上緣在 (x, z) 的高度 */
export const surface = (l: Level, x: number, z: number): number =>
  l.high +
  (noise(x * 0.75 + l.seed, z * 0.75, l.seed) + noise(x * 1.9, z * 1.9 + l.seed, 3) * 0.5 - 0.75) *
    2 *
    l.rough;

/* ---------- 位置 ---------- */

export type Ball = [x: number, y: number, z: number, r: number];
/** 一個配料的一份（圍一圈時有好幾份） */
export interface Placed {
  top: Top;
  /** 第幾個配料、第幾份 */
  index: number;
  copy: number;
  at: V3;
  /** 3 × 3，一列一列 */
  turn: number[];
  scale: number;
  balls: Ball[];
}
const mul = (a: number[], b: number[]): number[] =>
  Array.from({ length: 9 }, (_, i) => {
    const [r, c] = [Math.floor(i / 3), i % 3];
    return (
      (a[r * 3] as number) * (b[c] as number) +
      (a[r * 3 + 1] as number) * (b[3 + c] as number) +
      (a[r * 3 + 2] as number) * (b[6 + c] as number)
    );
  });
const spinX = (a: number) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const spinY = (a: number) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
export const applied = (m: number[], v: readonly number[]): V3 =>
  [0, 1, 2].map(
    (r) =>
      (m[r * 3] as number) * (v[0] as number) +
      (m[r * 3 + 1] as number) * (v[1] as number) +
      (m[r * 3 + 2] as number) * (v[2] as number),
  ) as unknown as V3;

export interface Place {
  x: number;
  z: number;
  turn: number[];
}
/** 水平位置與方向；reach 100 是杯口 */
export function placeOf(
  t: Pick<Top, 'angle' | 'reach' | 'turn' | 'tip' | 'lean' | 'count'>,
  copy: number,
  mouth: number,
): Place {
  const d = Math.PI / 180;
  const extra = (copy / t.count) * 360;
  const a = (t.angle + extra) * d;
  const r = (t.reach / 100) * mouth;
  /* 往外倒：先轉到那個方向，倒下去，再轉回來 */
  const lean = mul(mul(spinY(a), spinX(t.lean * d)), spinY(-a));
  return {
    x: Math.sin(a) * r,
    z: Math.cos(a) * r,
    turn: mul(lean, mul(spinY((t.turn + extra) * d), spinX(-t.tip * d))),
  };
}

export interface Bed {
  cup: CupShape;
  /** 最上面一層的表面；沒有材料時是杯底 */
  ground: (x: number, z: number) => number;
  mouth: number;
}
export function bedOf(recipe: Pick<Recipe, 'layers' | 'fill'>, cup: CupShape): Bed {
  const last = levels(recipe, cup).at(-1);
  return {
    cup,
    ground: last ? (x, z) => surface(last, x, z) : () => cup.low,
    mouth: cup.radius(cup.rim),
  };
}
/** 陷進去一點，看起來才像放在奶油上 */
const SINK = 0.12;
const SQUASH = 0.92;

function free(
  balls: readonly (readonly number[])[],
  y: number,
  bed: Bed,
  others: readonly Ball[],
): boolean {
  const { cup, ground } = bed;
  const mouth = bed.mouth;
  for (const b of balls) {
    const [x, by, z, r] = b as unknown as Ball;
    const cy = y + by;
    const rho = Math.hypot(x, z);
    if (rho < mouth) {
      const g = ground(x, z);
      if (cy - r * (1 - SINK) < g) return false;
    }
    if (cy < cup.rim) {
      if (rho - r < mouth && rho + r * SQUASH > cup.radius(cy)) return false;
    } else {
      const d = Math.abs(rho - mouth);
      const h = cy - cup.rim;
      if (d * d + h * h < (r * SQUASH) ** 2) return false;
    }
    for (const o of others) {
      /* 大球（冰淇淋、奶油）碰在一起會擠進去一點 */
      const k = (r + o[3]) * (Math.min(r, o[3]) > 1.1 ? 0.8 : SQUASH);
      if ((x - o[0]) ** 2 + (cy - o[1]) ** 2 + (z - o[2]) ** 2 < k * k) return false;
    }
  }
  return true;
}
/** 這個位置現在最高的表面（插東西用） */
function highest(x: number, z: number, bed: Bed, others: readonly Ball[]): number {
  let y = bed.ground(x, z);
  for (const o of others) {
    const d = (x - o[0]) ** 2 + (z - o[2]) ** 2;
    const r = o[3];
    /* 薄片和細的東西撐不住別人 */
    if (r < 0.58) continue;
    if (d < r * r * 0.8) y = Math.max(y, o[1] + Math.sqrt(r * r - d));
  }
  return y;
}
/** 放下去：回傳高度 */
export function drop(
  form: Pick<Form, 'balls' | 'stick'>,
  p: Place,
  scale: number,
  bed: Bed,
  others: readonly Ball[],
): { y: number; balls: Ball[] } {
  const local = form.balls.map((b) => {
    const v = applied(p.turn, b);
    return [v[0] * scale + p.x, v[1] * scale, v[2] * scale + p.z, b[3] * scale] as Ball;
  });
  const at = (y: number) => local.map((b) => [b[0], b[1] + y, b[2], b[3]] as Ball);
  if (form.stick) {
    const y = highest(p.x, p.z, bed, others) - form.stick * scale;
    return { y, balls: at(y) };
  }
  let low = bed.ground(p.x, p.z);
  for (const b of local) low = Math.min(low, bed.cup.low - b[1]);
  let y = low;
  const high = bed.cup.rim + 26;
  while (y < high && !free(local, y, bed, others)) y += 0.14;
  /* 粗略找到之後，再往下修細 */
  for (let i = 0, s = 0.07; i < 4; i++, s /= 2) if (free(local, y - s, bed, others)) y -= s;
  return { y, balls: at(y) };
}

/** 照順序一個一個放 */
export function settle(
  tops: readonly Top[],
  formOf: (t: Top) => Pick<Form, 'balls' | 'stick'>,
  bed: Bed,
): Placed[] {
  const out: Placed[] = [];
  const all: Ball[] = [];
  tops.forEach((top, index) => {
    const form = formOf(top);
    const scale = top.size / 100;
    const mine: Ball[] = [];
    for (let copy = 0; copy < top.count; copy++) {
      const p = placeOf(top, copy, bed.mouth);
      /* 圍一圈的彼此可以靠在一起，不會疊上去 */
      const { y, balls } = drop(form, p, scale, bed, all);
      const lift = top.lift / 10;
      const moved = balls.map((b) => [b[0], b[1] + lift, b[2], b[3]] as Ball);
      mine.push(...moved);
      out.push({ top, index, copy, at: [p.x, y + lift, p.z], turn: p.turn, scale, balls: moved });
    }
    all.push(...mine);
  });
  return out;
}
/** 給新的配料找個好位置：低、靠前面、不貼著別人；後面的薄片要露得出來 */
export function findSpot(
  top: Top,
  form: Pick<Form, 'balls' | 'stick'>,
  bed: Bed,
  others: readonly Ball[],
  spot: Spot,
  wide = false,
): { angle: number; reach: number; lift: number } {
  if (spot === 'top' && !others.length) return { angle: 0, reach: 0, lift: 0 };
  if (spot === 'scoop' && !others.length) return { angle: -84, reach: 50, lift: 0 };
  const scale = top.size / 100;
  if (wide) {
    /* 正後方，底部藏在冰淇淋後面 */
    const reach = 30;
    const { y } = drop(
      form,
      placeOf({ ...top, angle: 180, reach, count: 1 }, 0, bed.mouth),
      scale,
      bed,
      others,
    );
    const crest = others.reduce((a, o) => (o[3] > 1 ? Math.max(a, o[1] + o[3] * 0.6) : a), y);
    return { angle: 180, reach, lift: Math.round(Math.min(60, Math.max(0, (crest - y) * 10))) };
  }
  const back = spot === 'back' || spot === 'stab';
  const reaches =
    spot === 'top'
      ? [0, 12, 34, 52]
      : spot === 'scoop'
        ? [0, 26, 50]
        : back
          ? [34, 48]
          : [40, 58, 76];
  /* 冰淇淋、奶油堆到多高；再上去的位置（疊在別的配料頂上）盡量不選 */
  const peak = others.reduce(
    (m, o) => (o[3] > 0.9 ? Math.max(m, o[1] + o[3]) : m),
    bed.ground(0, 0),
  );
  let best = { angle: 0, reach: 0, lift: 0 };
  let score = Number.POSITIVE_INFINITY;
  for (const reach of reaches)
    for (let i = 0; i < 16; i++) {
      const angle = -180 + i * 22.5;
      const p = placeOf({ ...top, angle, reach, count: 1 }, 0, bed.mouth);
      const { y, balls } = drop(form, p, scale, bed, others);
      /* 旁邊已經有插著的東西時離遠一點 */
      const crowd =
        others.reduce(
          (a, o) =>
            a +
            Math.max(
              0,
              1.1 -
                Math.min(
                  ...balls.map(
                    (b) => Math.hypot(b[0] - o[0], b[1] - o[1], b[2] - o[2]) - b[3] - o[3],
                  ),
                ),
            ),
          0,
        ) * (back ? 0.05 : 0.12);
      const front = Math.cos((angle * Math.PI) / 180);
      const foot = Math.min(...balls.map((b) => b[1] - b[3]));
      const over = Math.max(0, (form.stick ? y : foot) - peak - 0.4) * 1.6;
      const place = {
        top: -y * 0.02 + reach * 0.03,
        scoop: y - front * 0.55,
        side: y - front * 0.55,
        /* 插在冰淇淋的後半面，高的地方 */
        back: front * 1.6 - Math.min(y, peak) * 0.55,
        stab: front * 1.6 - Math.min(y, peak) * 0.55,
      }[spot];
      if (place + crowd + over < score - 1e-6) {
        score = place + crowd + over;
        best = { angle, reach, lift: 0 };
      }
    }
  return best;
}

/** 設定 → 引擎要的數字：形狀、液面、杯裡的東西擺在哪裡、光線、鏡頭。 */

import { aspectOf, type ExtraDoc, type GlassDoc, type PropDoc } from './doc';
import { rotate } from './engine';
import { type ExtraDef, extraOf } from './extras';
import { CUTS } from './glasses';
import { LIGHTS, STUDIOS, TABLES } from './rooms';
import type { Cam, Item, P2, Prop, Scene, V3, V4 } from './scene';
import { CAP_STUFF, capOutline, opened, outline, radiusAt, shapeOf } from './shapes';

const RAD = Math.PI / 180;
export const lin = (hex: string): V3 => {
  const n = Number.parseInt(hex.slice(1, 7), 16) || 0;
  return [n >> 16, (n >> 8) & 255, n & 255].map((c) => (c / 255) ** 2.2) as V3;
};
/** 透過去的顏色 → 每公分吸收多少 */
const absorb = (hex: string, k: number): V3 =>
  lin(hex).map((c) => -Math.log(Math.max(0.0015, c)) * k) as V3;
const axis = (x: number, y: number, z: number, a: number): V4 => {
  const s = Math.sin(a / 2);
  return [x * s, y * s, z * s, Math.cos(a / 2)];
};
const times = (a: V4, b: V4): V4 => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const random = (seed: number) => {
  let s = (seed * 7919 + 13) % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

/** 一個杯子的幾何：畫面、擺放、縮圖都用它 */
export interface Body {
  outer: P2[];
  open: P2[];
  /** 裡面的半徑 */
  inside(y: number): number;
  height: number;
  radius: number;
  wall: number;
  floor: number;
  round: number;
  top: number;
  /** 深度是寬度的幾倍 */
  flat: number;
  rot: V4;
  /** 抬高多少才剛好放在桌上 */
  lift: number;
}
export function bodyOf(p: PropDoc): Body {
  const s = shapeOf(p.shape);
  const w = (p.size * p.wide) / 10000;
  const h = (p.size * p.tall) / 10000;
  const outer = outline(s.outer, w, h);
  const radius = Math.max(...outer.map((q) => q[0]));
  const height = Math.max(...outer.map((q) => q[1]));
  const wall = Math.min((s.wall * p.wall * p.size) / 10000, radius * 0.6);
  const floor = Math.min((s.floor + ((p.base - 100) / 100) * 1.1) * h, s.top * h * 0.7);
  const flat =
    s.cut?.kind === 'box'
      ? s.cut.depth
      : s.cut?.kind === 'front'
        ? Math.max(...(s.depths ?? []).map((d) => d[1])) / Math.max(...s.outer.map((q) => q[0]))
        : 1;
  /* 先往旁邊倒，再原地轉 */
  const rot = times(axis(0, 1, 0, p.turn * RAD), axis(0, 0, 1, -p.lean * RAD));
  let low = 0;
  for (const [r, y] of outer)
    for (const sign of [-1, 1]) low = Math.min(low, rotate(rot, [sign * r, y, 0])[1]);
  return {
    outer,
    open: s.solid ? outer : opened(outer),
    inside: (y) => (y < floor ? 0 : Math.max(0, radiusAt(outer, y) - wall)),
    height,
    radius,
    wall,
    floor: Math.max(wall * 0.8, floor),
    round: s.round * p.size * 0.01,
    top: s.top * h,
    flat,
    rot,
    lift: -low,
  };
}
/** 佔桌面的哪裡、多大（擺放時不要撞在一起） */
/** 把手伸出去多遠、圈有多粗（公分） */
const handleOf = (p: PropDoc): V4 => {
  const h = shapeOf(p.shape).handle;
  const k = (p.size * p.wide) / 10000;
  const kh = (p.size * p.tall) / 10000;
  return h ? [h[0] * k, h[1] * kh, h[2] * kh, h[3] * k] : [0, 0, 0, 0];
};
/** 繞著中間轉一圈會掃到多遠（方的算到角落，有把手的算到把手） */
const girth = (p: PropDoc, b: Body): number => {
  const { cut } = shapeOf(p.shape);
  const h = handleOf(p);
  return Math.max(
    cut?.kind === 'poly'
      ? b.radius / Math.max(0.5, Math.cos(Math.PI / cut.sides))
      : cut
        ? b.radius * Math.hypot(1, b.flat)
        : b.radius,
    h[3] ? h[0] + h[2] * 0.62 + h[3] * 1.2 : 0,
  );
};
/** 這樣東西往三個方向各伸多遠 */
const extent = (it: Item): V3 => {
  const k = REACH[it.kind];
  if (!k) return [it.size * 1.35, it.size * 1.35, it.size * 1.35];
  const dir = rotate(it.rot, [0, 1, 0]);
  return [0, 1, 2].map((i) => Math.abs(dir[i]) * it.size * k + it.size * 0.5) as V3;
};
/** 伸出杯口的檸檬片、吸管離中間多遠（在杯子裡的不會比杯子寬，不用算） */
const sticksOut = (b: Body, items: Item[]): number =>
  Math.max(
    0,
    ...items.map((it) => {
      if (it.pos[1] + extent(it)[1] <= b.height) return 0;
      const k = REACH[it.kind];
      const dir = rotate(it.rot, [0, 1, 0]);
      /* 2 是切片：不會比自己的半徑再伸出去 */
      const out = k
        ? Math.hypot(dir[0], dir[2]) * it.size * k + it.size * 0.5
        : it.size * (it.kind === 2 ? 1.08 : 1.35);
      return Math.hypot(it.pos[0], it.pos[2]) + out;
    }),
  );
/** 杯子裡的「上」與液面 */
const pourOf = (p: PropDoc, b: Body) => {
  const slope = p.slope * RAD;
  const up = rotate(
    [-b.rot[0], -b.rot[1], -b.rot[2], b.rot[3]],
    [Math.sin(slope), Math.cos(slope), 0],
  );
  return { up, ...levelOf(p, b, up) };
};
export function footprint(p: PropDoc): { x: number; z: number; r: number } {
  const b = bodyOf(p);
  const mid = rotate(b.rot, [0, b.height / 2, 0]);
  const lying = Math.abs(Math.sin(p.lean * RAD));
  const { up, level } = pourOf(p, b);
  const out = shapeOf(p.shape).solid ? 0 : sticksOut(b, placeItems(p, b, up, level));
  return {
    x: p.x + mid[0],
    z: p.z + mid[2],
    r: Math.max(girth(p, b), out, (lying * b.height) / 2) + 0.35,
  };
}
/** 撞在一起的互相推開；keep 是現在拿著的那一個，不動 */
export function spread(props: PropDoc[], keep = ''): void {
  /* 大小和離自己的位置多遠不會變，先量好 */
  const size = props.map((p) => {
    const f = footprint(p);
    return { x: f.x - p.x, z: f.z - p.z, r: f.r };
  });
  for (let n = 0; n < 40; n++) {
    let moved = false;
    for (let i = 0; i < props.length; i++)
      for (let j = i + 1; j < props.length; j++) {
        const a = size[i];
        const b = size[j];
        let dx = props[j].x + b.x - props[i].x - a.x;
        let dz = props[j].z + b.z - props[i].z - a.z;
        let far = Math.hypot(dx, dz);
        const over = a.r + b.r - far;
        if (over <= 0.01) continue;
        if (far < 0.01) {
          dx = 1;
          dz = 0.3 * (i + 1);
          far = Math.hypot(dx, dz);
        }
        const share = props[i].id === keep ? 0 : props[j].id === keep ? 1 : 0.5;
        const k = (over + 0.02) / far;
        props[i].x -= dx * k * share;
        props[i].z -= dz * k * share;
        props[j].x += dx * k * (1 - share);
        props[j].z += dz * k * (1 - share);
        moved = true;
      }
    if (!moved) break;
  }
  for (const p of props) {
    p.x = Math.round(Math.max(-40, Math.min(40, p.x)) * 100) / 100;
    p.z = Math.round(Math.max(-40, Math.min(40, p.z)) * 100) / 100;
  }
}

/** 液面多高（沿著「上」的方向量） */
function levelOf(p: PropDoc, b: Body, up: V3): { level: number; bottom: number } {
  let low = 1e9;
  let high = -1e9;
  for (let y = b.floor; y <= b.height; y += b.height / 60) {
    const r = b.inside(y);
    if (r <= 0) continue;
    const reach = r * Math.hypot(up[0], up[2] * b.flat);
    low = Math.min(low, y * up[1] - reach);
    high = Math.max(high, y * up[1] + reach);
  }
  /* 沒有蓋子的，倒到杯口最低的地方就會流出來 */
  const lip = b.top * up[1] - b.inside(b.top) * Math.hypot(up[0], up[2] * b.flat);
  const most =
    p.cap.kind === 'none' ? Math.max(low + 0.3, lip) : Math.min(high, Math.max(lip, high * 0.92));
  return { level: low + ((most - low) * p.fill) / 100, bottom: low };
}

/** 有正面的（眼珠、骷髏頭、星星、鑰匙、蘑菇）朝著前面 */
const FACING = new Set([8, 11, 12, 18, 19]);
/** 杯裡的東西擺在哪裡：往上浮或往下沉，互相推開 */
function placeItems(p: PropDoc, b: Body, up: V3, level: number): Item[] {
  const out: Item[] = [];
  const r = random(p.seed);
  interface Ball {
    d: ExtraDef;
    x: ExtraDoc;
    pos: V3;
    size: number;
    want: number;
    rot: V4;
  }
  const balls: Ball[] = [];
  const spin = (): V4 => times(axis(0, 1, 0, r() * 6.28), axis(1, 0, 0, (r() - 0.5) * 2.4));
  const full = p.fill > 0;
  for (const x of p.extras) {
    const d = extraOf(x.kind);
    if (!d) continue;
    const size = d.size * (x.size / 100);
    if (d.where === 'rim') {
      const lip = b.outer[b.outer.length - 2];
      for (let i = 0; i < Math.min(4, x.count); i++) {
        const a = -0.7 + i * 1.5;
        const at = lip[0] - b.wall * 0.5;
        out.push({
          pos: [Math.cos(a) * at, lip[1] + size * 0.32, Math.sin(a) * at * b.flat],
          rot: times(axis(0, 1, 0, -a), axis(0, 0, 1, 0.35)),
          size,
          kind: d.kind,
          color: lin(x.color),
          color2: lin(x.color2),
        });
      }
      continue;
    }
    if (d.where === 'stick') {
      const half = d.kind === 7 ? 3.2 : d.kind === 21 ? 2.2 : 2.6;
      for (let i = 0; i < Math.min(3, x.count); i++) {
        const mouth = Math.max(0.2, b.inside(b.height - 0.05) - 0.35 * size * 0.3);
        const low = Math.max(0.2, b.inside(b.floor + 1.2) * 0.7);
        const from: V3 = [-low, b.floor + 0.5, 0];
        const lipAt: V3 = [mouth * 0.9, b.height, 0];
        const dir: V3 = [lipAt[0] - from[0], lipAt[1] - from[1], 0];
        const n = Math.hypot(dir[0], dir[1]);
        const tilt = Math.atan2(dir[0], dir[1]);
        /* 太短的就拉長，露出杯口才像插著 */
        const s = Math.max(size, (n + 1.5) / (half * 2));
        const at = half * s;
        const turn = 0.5 + i * 0.5 + r() * 0.3;
        const c: V3 = [from[0] + (dir[0] / n) * at, from[1] + (dir[1] / n) * at, 0];
        const q = axis(0, 1, 0, turn);
        out.push({
          pos: rotate(q, c),
          rot: times(q, axis(0, 0, 1, -tilt)),
          size: s,
          kind: d.kind,
          color: lin(x.color),
          color2: lin(x.color2),
        });
      }
      continue;
    }
    for (let i = 0; i < x.count && balls.length < 28; i++) {
      const y = b.floor + size + r() * Math.max(0.1, (full ? level : b.top) - b.floor - size);
      const at = Math.max(0, b.inside(y) - size) * Math.sqrt(r());
      const a = r() * 6.28;
      balls.push({
        d,
        x,
        size,
        want: full ? (d.where === 'float' ? 1 : d.where === 'mid' ? 0 : -1) : -1,
        pos: [Math.cos(a) * at, y, Math.sin(a) * at * b.flat],
        rot:
          d.kind === 9
            ? axis(0.4, 0, 0.9, 0.12 + r() * 0.35)
            : FACING.has(d.kind)
              ? times(axis(0, 1, 0, (r() - 0.5) * 1.1), axis(0.5, 0, 0.8, (r() - 0.5) * 1.2))
              : spin(),
      });
    }
  }
  /* 每一種東西的實際半徑（item() 裡的樣子大約多大） */
  const girth = (k: Ball) =>
    k.size *
    (k.d.kind === 0
      ? 0.98
      : k.d.kind === 9 || k.d.kind === 13 || k.d.kind === 6
        ? 0.55
        : k.d.kind === 2
          ? 0.7
          : 0.88);
  for (let n = 0; n < 160; n++) {
    for (const k of balls) {
      const v = k.want * 0.09;
      k.pos = [k.pos[0] + up[0] * v, k.pos[1] + up[1] * v, k.pos[2] + up[2] * v];
    }
    for (let i = 0; i < balls.length; i++)
      for (let j = i + 1; j < balls.length; j++) {
        const A = balls[i];
        const B = balls[j];
        const e: V3 = [B.pos[0] - A.pos[0], B.pos[1] - A.pos[1], B.pos[2] - A.pos[2]];
        const len = Math.hypot(...e) || 0.01;
        const over = girth(A) + girth(B) - len;
        if (over <= 0) continue;
        const f = (over * 0.5) / len;
        for (let c = 0; c < 3; c++) {
          A.pos[c] -= e[c] * f;
          B.pos[c] += e[c] * f;
        }
      }
    for (const k of balls) {
      const g = girth(k);
      k.pos[1] = Math.max(
        b.floor + g * (k.d.kind === 9 ? 0.25 : 0.95),
        Math.min(b.height + 6, k.pos[1]),
      );
      if (k.want >= 0) {
        /* 浮著的露出一點點 */
        const h = k.pos[0] * up[0] + k.pos[1] * up[1] + k.pos[2] * up[2];
        const over = h - (level - g * (k.want ? 0.72 : 1.3));
        if (over > 0) for (let c = 0; c < 3; c++) k.pos[c] -= up[c] * over;
      }
      const room = Math.max(
        0.02,
        Math.min(b.inside(k.pos[1]), b.inside(k.pos[1] - g * 0.5) || 99) - g - 0.05,
      );
      const far = Math.hypot(k.pos[0], k.pos[2] / b.flat);
      if (far > room) {
        k.pos[0] *= room / far;
        k.pos[2] *= room / far;
      }
    }
  }
  for (const k of balls)
    out.push({
      pos: k.pos,
      rot: k.rot,
      size: k.size,
      kind: k.d.kind,
      color: lin(k.x.color),
      color2: lin(k.x.color2),
    });
  return out;
}
const REACH: Record<number, number> = { 7: 3.3, 5: 3.1, 21: 2.3, 14: 1.2, 3: 1.8 };

const LABEL_INK = { paper: 0, etch: 1, gold: 2, print: 3 } as const;

const plugOf = (p: PropDoc, b: Body) => {
  const s = shapeOf(p.shape);
  const cap = s.neck && !s.solid ? p.cap.kind : 'none';
  const neck = (s.neck ?? 1) * ((p.size * p.wide) / 10000);
  return { cap, neck, plug: capOutline(cap, neck, b.wall, b.height) };
};
/** 連瓶塞、插著的吸管一共多高 */
const tallOf = (p: PropDoc, b: Body): number =>
  Math.max(
    b.height,
    ...plugOf(p, b).plug.map((q) => q[1]),
    p.extras.some((x) => ['rim', 'stick'].includes(extraOf(x.kind)?.where ?? ''))
      ? b.height + 2.4
      : 0,
  );

export function buildProp(p: PropDoc, items: Item[]): Prop {
  const s = shapeOf(p.shape);
  const b = bodyOf(p);
  const look = p.glass;
  const { cap, neck, plug } = plugOf(p, b);
  const { up, level, bottom } = pourOf(p, b);
  const has = p.fill > 0 && !s.solid;
  const start = items.length;
  if (!s.solid) items.push(...placeItems(p, b, up, level));
  const mine = items.slice(start);

  /* 外框 */
  let wide = b.radius;
  let left = -b.radius;
  let deep = s.cut?.kind === 'box' || s.cut?.kind === 'front' ? b.radius * b.flat : b.radius;
  let y1 = b.height;
  for (const q of plug) {
    y1 = Math.max(y1, q[1]);
    wide = Math.max(wide, q[0]);
    left = Math.min(left, -q[0]);
    deep = Math.max(deep, q[0]);
  }
  const k = (p.size * p.wide) / 10000;
  const kh = (p.size * p.tall) / 10000;
  const hnd = handleOf(p);
  const reach = Math.max(girth(p, b), sticksOut(b, mine));
  if (s.handle) wide = Math.max(wide, hnd[0] + hnd[2] * 0.62 + hnd[3] * 1.2);
  for (const it of mine) {
    const e = extent(it);
    wide = Math.max(wide, it.pos[0] + e[0]);
    left = Math.min(left, it.pos[0] - e[0]);
    deep = Math.max(deep, Math.abs(it.pos[2]) + e[2]);
    y1 = Math.max(y1, it.pos[1] + e[1]);
  }
  const half: V3 = [Math.max(wide, -left) + 0.12, y1 / 2 + 0.12, deep + 0.12];
  const dom: V3 = [
    Math.max(b.radius, neck * 1.6) + 0.35,
    -0.35,
    Math.max(b.height, plug.length ? y1 : 0) + 0.35,
  ];
  const texel = Math.max(dom[0] / 192, (dom[2] - dom[1]) / 640) * 1.15;

  const cutKind = CUTS.indexOf(p.cut.kind);
  const b0 = s.band[0] * kh;
  const b1 = s.band[1] * kh;
  const round = b.radius;
  /* 挖太深會破 */
  const deepCut = Math.min(p.cut.deep / 10, s.solid ? 0.6 : b.wall * 0.86 + 0.06);
  const dense =
    ({ ring: 0.35, dots: 0.35, hammer: 0.16, swirl: 0.12, diamond: 0.3 } as Record<string, number>)[
      p.cut.kind
    ] ?? 0.3;
  const steep = cutKind ? (deepCut * p.cut.count) / Math.max(1, round * 2) : 0;
  const twist = ((p.twist / 100) * 5) / Math.max(4, b.height);
  const front = s.cut?.kind === 'front';
  const step =
    0.94 / Math.sqrt(1 + steep * steep * 1.6 + (twist * round) ** 2) -
    (front || s.skull ? 0.12 : 0);
  const sec: number[] = !s.cut
    ? [0, round, 0, 0]
    : s.cut.kind === 'box'
      ? [1, round, s.cut.depth, s.cut.corner * k]
      : s.cut.kind === 'poly'
        ? [2, round, s.cut.sides, s.cut.sharp]
        : [3, round, 1, s.cut.round * k];
  /* 多角形要從外接圓算，剖面是到邊的距離 */
  if (s.cut?.kind === 'poly') {
    const out = 1 / Math.max(0.5, Math.cos(Math.PI / s.cut.sides));
    half[0] *= out;
    half[2] *= out;
    dom[0] *= 1.02;
  }
  const depths: P2[] = (s.depths ?? [[0, 0]]).map(([y, v]) => [y * kh, front ? v * k : v]);

  const cl = p.drink.cloud / 100;
  const soft = p.drink.soft / 100;
  const label = p.label;
  const lh = Math.min(s.label[1] * 1.25, b.height * 0.6) * kh * (label.size / 100);
  const lw = lh;
  const lr = Math.max(0.5, radiusAt(b.outer, s.label[0] * kh));
  const flatFace = s.cut?.kind === 'box' || front;
  const opaque = { glass: 0, metal: 1, ceramic: 2, wood: 3 }[look.stuff];
  const rows: number[][] = [];
  rows[0] = [p.x, b.lift + 0.012, p.z, 0];
  rows[1] = b.rot;
  /* 外框是方塊和圓柱重疊的地方：只用方塊，旁邊的東西會被角落蓋掉一塊 */
  rows[2] = [...half, reach + 0.12];
  rows[3] = [...dom, texel];
  rows[4] = sec;
  rows[5] = [b.wall, b.floor, Math.max(0.12, b.round), s.solid ? 1 : 0];
  rows[6] = [...(opaque ? lin(look.color) : absorb(look.color, look.depth / 74)), b.height];
  const frost = (look.frost / 100) ** 1.4 * 0.6;
  rows[7] = [look.bend, frost, (look.rainbow / 100) * 0.16, opaque];
  rows[8] = [...absorb(look.color2, look.depth / 74), { none: 0, up: 1, cloud: 2 }[look.mix]];
  rows[9] = [cutKind, p.cut.count, deepCut, (0.25 + p.cut.dense / 40) * dense * 2];
  rows[10] = [
    b0 + ((b1 - b0) * p.cut.from) / 100,
    b0 + ((b1 - b0) * Math.max(p.cut.to, p.cut.from + 3)) / 100,
    Math.max(0.42, step),
    twist,
  ];
  rows[11] = [...up, has ? level : -1e3];
  rows[12] = [1.34, cl ** 2 * 7, (p.drink.glow / 100) ** 1.3 * 0.5, (p.drink.fizz / 100) * 0.6];
  rows[13] = [...lin(p.drink.bottom), bottom];
  rows[14] = [...lin(p.drink.middle), Math.max(0.05, Math.min(0.95, p.drink.mid / 100))];
  rows[15] = [...lin(p.drink.top), soft];
  rows[16] = [p.drink.swirl / 100, 1.2, p.drink.glitter / 100, 0];
  rows[17] = [s.skull ? k : 0, p.drink.depth / 300, kh, has ? p.drink.foam : 0];
  rows[18] = [CAP_STUFF[cap], ...lin(p.cap.color)];
  rows[19] = [...lin(p.drink.accent), Math.max(0.3, ...plug.map((q) => q[0]))];
  rows[20] = [
    flatFace ? (label.turn / 90) * lr * 0.6 : label.turn * RAD * lr,
    (s.label[0] + (label.up / 100) * s.label[0]) * kh,
    lw,
    lh,
  ];
  rows[21] = [label.style === 'none' ? 0 : 1, LABEL_INK[label.ink], lr, s.solid ? 0 : p.gilt / 10];
  rows[22] = [start, mine.length, look.crackle / 100, b.height];
  rows[23] = hnd;
  rows[24] = [...lin(look.color), (look.glow / 100) * 0.7];
  rows[25] = [...lin(p.drink.foamColor), 0];
  rows[26] = [...lin(p.giltColor), look.film / 100];
  return {
    pos: [p.x, b.lift + 0.012, p.z],
    rot: b.rot,
    half,
    middle: y1 / 2,
    dom,
    paths: [b.outer, b.open, plug],
    depths,
    rows,
  };
}

export function buildScene(
  d: GlassDoc,
  o: { clock?: number; moving?: boolean; sunTurn?: number } = {},
): Scene {
  const items: Item[] = [];
  /* 調大小、插吸管之後可能又碰在一起，畫的時候一定要分開 */
  const placed = d.props.map((p) => ({ ...p }));
  spread(placed);
  const props = placed.map((p) => buildProp(p, items));
  const t = TABLES[d.table.kind];
  const st = STUDIOS[d.studio.kind];
  const li = LIGHTS[d.sun.kind];
  const e = li.power * (d.sun.power / 100);
  const seg = Math.max(...props.map((p) => (p.rows[7][3] ? 0 : 1)), 0);
  return {
    props,
    items: items.slice(0, 64),
    studio: {
      panels: st.panels,
      artPower: st.art,
      power: d.studio.power / 100,
      blur: (d.studio.blur / 100) * 6,
      photo: d.studio.kind === 'image' ? [0.36, 0.42, 0.5, 0.46] : [0, 0, 0, 0],
    },
    sun: {
      az: d.sun.az + (o.sunTurn ?? 0),
      alt: d.sun.alt,
      dist: li.dist,
      size: 0.18 + (d.sun.size / 100) ** 1.5 * 14,
      color: lin(d.sun.color).map((c) => c * e) as V3,
      goboSize: 46 * (d.sun.shadeSize / 100),
    },
    table: {
      on: d.table.kind !== 'none',
      kind: t.kind,
      a: lin(d.table.color),
      b: lin(d.table.color2),
      size: t.size,
      gloss: d.table.gloss / 100,
      rough: t.rough,
      bump: t.bump * 0.5,
      edge: d.table.edge,
    },
    wall: { on: d.wall.on && d.table.kind !== 'none', z: d.wall.far, color: lin(d.wall.color) },
    lens: {
      exposure: d.look.exposure / 100,
      bloom: d.look.bloom / 250,
      vignette: (d.look.vignette / 100) * 0.75,
      saturation: d.look.saturation / 100,
      contrast: d.look.contrast / 100,
    },
    bounces: seg ? 18 : 10,
    clock: o.clock ?? 0,
    moving: o.moving ?? false,
  };
}
export const camOf = (d: Pick<GlassDoc, 'cam'>, turn = 0): Cam => ({
  yaw: d.cam.yaw + turn,
  pitch: d.cam.pitch,
  dist: d.cam.dist,
  target: [d.cam.x, d.cam.y, d.cam.z],
  fov: d.cam.fov,
  lens: (d.cam.lens / 100) ** 1.5 * 1.6,
  focus: 0,
});

/** 看得到全部東西的鏡頭（方向不變）；close 大於 1 就更近 */
export function frameAll(
  d: Pick<GlassDoc, 'props' | 'cam' | 'aspect'>,
  close = 1,
): GlassDoc['cam'] {
  const c = Math.cos(d.cam.yaw * RAD);
  const s = Math.sin(d.cam.yaw * RAD);
  let x0 = 1e9;
  let x1 = -1e9;
  let z0 = 1e9;
  let z1 = -1e9;
  let high = 1;
  for (const p of d.props) {
    const b = bodyOf(p);
    const f = footprint(p);
    /* 換成鏡頭看過去的左右與前後 */
    const u = f.x * c - f.z * s;
    const v = f.x * s + f.z * c;
    x0 = Math.min(x0, u - f.r);
    x1 = Math.max(x1, u + f.r);
    z0 = Math.min(z0, v - f.r);
    z1 = Math.max(z1, v + f.r);
    const lean = Math.abs(p.lean) * RAD;
    high = Math.max(high, tallOf(p, b) * Math.cos(lean) + b.radius * Math.sin(lean) * 2);
  }
  const u = (x0 + x1) / 2;
  const v = (z0 + z1) / 2;
  const a = aspectOf(d.aspect);
  const t = Math.tan((d.cam.fov * RAD) / 2);
  const pitch = d.cam.pitch * RAD;
  const deep = z1 - z0;
  const wide = ((x1 - x0) / 2) * 1.06 + 0.7;
  const tall = ((high * Math.cos(pitch) + deep * Math.sin(pitch)) / 2) * 1.1 + 0.8;
  const dist =
    Math.max(wide / (a >= 1 ? t * a : t), tall / (a >= 1 ? t : t / a)) +
    deep * 0.4 * Math.cos(pitch);
  const r = (n: number) => Math.round(n * 100) / 100;
  return {
    ...d.cam,
    dist: r(Math.min(400, dist / close)),
    x: r(u * c + v * s),
    y: r(high * 0.49),
    z: r(-u * s + v * c),
  };
}

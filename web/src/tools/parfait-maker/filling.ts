/** 杯子裡的東西：每一層的形狀、顆粒狀的材料、浮在裡面的小東西。 */
import { BoxGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { CupShape } from './cups';
import { makeBit } from './kitchen';
import { type Level, surface } from './layout';
import type { Layer } from './model';
import {
  ball,
  build,
  curve,
  dice,
  fbm,
  lathe,
  type Mat,
  many,
  mix,
  noise,
  type Part,
  painted,
  put,
  type RGB,
  rgb,
  step,
  TAU,
  times,
  tube,
  type V3,
} from './mold';
import { type LayerKind, layerBody } from './pantry';

/** 貼著玻璃留多少縫 */
const GAP = 0.035;

/** 一層的外殼：側面加上表面；grow 是長到幾成（倒進去的動畫） */
export function layerShell(
  cup: CupShape,
  under: Level | null,
  level: Level,
  color: (x: number, y: number, z: number, side: boolean) => RGB,
  { inset = GAP, grow = 1, fine = 1 }: { inset?: number; grow?: number; fine?: number } = {},
): BufferGeometry {
  const nu = Math.round(96 * fine);
  const rows = Math.max(5, Math.min(26, Math.round((level.high - level.low) * 6 * fine)));
  const rings = Math.round(18 * fine);
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const floor = (x: number, z: number) => (under ? surface(under, x, z) : level.low + 0.01);
  const roof = (x: number, z: number) => {
    const f = floor(x, z);
    return f + (Math.max(f + 0.02, surface(level, x, z)) - f) * grow;
  };
  const add = (p: V3, side: boolean) => {
    pos.push(p[0], p[1], p[2]);
    col.push(...color(p[0], p[1], p[2], side));
  };
  const rim = (a: number, y: number) => Math.max(0.02, cup.radius(y) + cup.wave(y, a)[0] - inset);
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < nu; i++) {
      const a = (i / nu) * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const guess = rim(a, level.low + (level.high - level.low) * (j / rows) * grow);
      const [f, t] = [floor(c * guess, s * guess), roof(c * guess, s * guess)];
      const y = f + (t - f) * (j / rows);
      const r = rim(a, y);
      add([c * r, y, s * r], true);
    }
  for (let j = 0; j <= rings; j++)
    for (let i = 0; i < nu; i++) {
      const a = (i / nu) * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const e = rim(a, roof(c * rim(a, level.high), s * rim(a, level.high)));
      const r = e * (1 - j / rings);
      add([c * r, roof(c * r, s * r), s * r], false);
    }
  const total = rows + rings + 2;
  for (let j = 0; j < total - 1; j++) {
    /* 側面和表面之間是折角，不接起來 */
    if (j === rows) continue;
    for (let i = 0; i < nu; i++) {
      const a = j * nu + i;
      const b = j * nu + ((i + 1) % nu);
      index.push(a, a + nu, b, b, a + nu, b + nu);
    }
  }
  return build(pos, col, index);
}

/* ---------- 顆粒 ---------- */

interface Grain {
  mat: Mat;
  shape: () => BufferGeometry;
  /** 一顆佔多寬 */
  pitch: number;
  /** 躺平的程度 */
  flat?: boolean;
  vary: number;
  core: number;
}
const WHITE: RGB = [1, 1, 1];
const flake = (): BufferGeometry => {
  const g = ball(1, WHITE, {
    nu: 9,
    nv: 6,
    shape: ([x, y, z]) => [
      x * 0.42,
      y * 0.05 + (x * x - z * z) * 0.13,
      z * 0.36 * (1 + 0.3 * Math.sin(x * 5)),
    ],
  });
  return g;
};
const GRAINS: Partial<Record<LayerKind, Grain>> = {
  flakes: { mat: 'baked', shape: flake, pitch: 0.36, vary: 0.35, core: 0.7 },
  crumb: {
    mat: 'baked',
    shape: () =>
      ball(1, WHITE, {
        nu: 8,
        nv: 6,
        shape: ([x, y, z]) => {
          const k = 0.2 * (0.8 + noise(x * 2, y * 2, z * 2) * 0.6);
          return [x * k * 1.2, y * k, z * k];
        },
      }),
    pitch: 0.3,
    vary: 0.4,
    core: 0.75,
  },
  granola: {
    mat: 'baked',
    shape: () =>
      ball(1, WHITE, {
        nu: 10,
        nv: 7,
        shape: ([x, y, z]) => {
          const k = 0.3 * (0.75 + noise(x * 2.4, y * 2.4, z * 2.4) * 0.6);
          return [x * k * 1.35, y * k * 0.8, z * k];
        },
      }),
    pitch: 0.44,
    vary: 0.6,
    core: 0.6,
  },
  boba: {
    mat: 'candy',
    shape: () => ball(0.36, WHITE, { nu: 20, nv: 14 }),
    pitch: 0.64,
    vary: 0.25,
    core: 0.45,
  },
  beans: {
    mat: 'candy',
    shape: () => put(ball(1, WHITE, { nu: 16, nv: 11 }), [0, 0, 0], [0, 0, 0], [0.34, 0.22, 0.23]),
    pitch: 0.5,
    vary: 0.45,
    core: 0.6,
  },
  cubes: {
    mat: 'fruit',
    shape: () => painted(new BoxGeometry(0.56, 0.56, 0.56, 2, 2, 2), WHITE),
    pitch: 0.66,
    vary: 0.3,
    core: 0.8,
  },
  crushed: {
    mat: 'candy',
    shape: () => painted(new BoxGeometry(0.5, 0.36, 0.42), WHITE),
    pitch: 0.46,
    vary: 0.2,
    core: 0.95,
  },
  marbles: {
    mat: 'candy',
    shape: () => ball(0.4, WHITE, { nu: 22, nv: 16 }),
    pitch: 0.74,
    vary: 0.15,
    core: 0.85,
  },
};
function grains(cup: CupShape, under: Level | null, level: Level, layer: Layer, g: Grain): Part[] {
  const r = dice(`${layer.kind}${level.seed}`);
  const [a, b] = [rgb(layer.color), rgb(layer.color2)];
  const spots: { at: V3; up: V3; scale: number; spin: number; color: RGB }[] = [];
  const add = (at: V3, out: V3, wall: boolean) => {
    const two =
      layer.kind === 'marbles' ? (r.next() > 0.5 ? a : b) : mix(a, b, r.next() * r.next());
    spots.push({
      at,
      up:
        wall && layer.kind === 'flakes'
          ? [out[0] + r.signed() * 0.8, r.signed() * 0.8, out[2] + r.signed() * 0.8]
          : [r.signed(), r.signed(), r.signed() + 0.01],
      scale: r.range(0.82, 1.18),
      spin: r.range(0, 6),
      color: times(two, 1 - g.vary / 2 + r.next() * g.vary),
    });
  };
  const half = g.pitch * 0.5;
  const high = Math.max(1, Math.round((level.high - level.low) / (g.pitch * 0.86)));
  for (let j = 0; j < high; j++) {
    const y0 = level.low + ((j + 0.5) / high) * (level.high - level.low);
    const rr = cup.radius(y0);
    const n = Math.max(1, Math.round((rr * TAU) / g.pitch));
    for (let i = 0; i < n; i++) {
      const ang = ((i + (j % 2) * 0.5 + r.signed() * 0.18) / n) * TAU;
      const [c, s] = [Math.cos(ang), Math.sin(ang)];
      const base = under ? surface(under, c * rr, s * rr) : level.low;
      const y = Math.max(base + half * 0.7, y0 + r.signed() * g.pitch * 0.2);
      const k = Math.max(0.05, cup.radius(y) - GAP - half * r.range(0.78, 1.1));
      add([c * k, Math.min(y, surface(level, c * k, s * k) - half * 0.3), s * k], [c, 0, s], true);
    }
  }
  const top = cup.radius(level.high) - half;
  const count = Math.round((Math.PI * top * top) / (g.pitch * g.pitch * 0.74));
  for (let i = 0; i < count; i++) {
    const k = Math.sqrt((i + 0.5) / count) * top;
    const ang = i * 2.39996;
    const [x, z] = [Math.cos(ang) * k, Math.sin(ang) * k];
    add([x, surface(level, x, z) - half * r.range(0.4, 1), z], [0, 1, 0], false);
  }
  const deep = times(mix(a, b, 0.4), g.core);
  return [
    {
      mat: g.mat === 'candy' ? 'plain' : g.mat,
      geo: layerShell(cup, under, { ...level, high: level.high - half * 0.8 }, () => deep, {
        inset: half * 1.25,
      }),
    },
    { mat: g.mat, geo: pressed(many(g.shape(), spots), cup) },
  ];
}

/** 不透光的一層與顆粒 */
export function solidLayer(
  cup: CupShape,
  under: Level | null,
  level: Level,
  layer: Layer,
  grow = 1,
): Part[] {
  const g = GRAINS[layer.kind];
  if (g) return grains(cup, under, level, layer, g);
  const [a, b] = [rgb(layer.color), rgb(layer.color2)];
  const s = level.seed;
  const span = Math.max(0.1, level.high - level.low);
  const inset = layer.bit === 'none' ? GAP : 0.13;
  switch (layer.kind) {
    case 'sponge':
    case 'brownie': {
      const geo = layerShell(
        cup,
        under,
        level,
        (x, y, z, side) => {
          const t = (y - level.low) / span;
          const hole = noise(x * 6 + s, y * 6, z * 6);
          const c = times(a, 0.82 + hole * 0.36);
          const crust = side ? Math.max(step(0.2, 0.05, t), step(0.82, 0.96, t)) : 0.85;
          return mix(c, b, crust * 0.8);
        },
        { inset: inset + 0.02, grow, fine: 1.4 },
      );
      return [{ mat: 'baked', geo }];
    }
    default: {
      const icy = layer.kind === 'ice';
      const geo = layerShell(
        cup,
        under,
        level,
        (x, y, z) => {
          const v = fbm(x * 1.1 + s, y * 2.2, z * 1.1, 3);
          return times(a, icy ? 0.9 + v * 0.18 : 0.96 + v * 0.08);
        },
        { inset, grow },
      );
      return [{ mat: icy ? 'ice' : 'cream', geo }];
    }
  }
}

/** 浮在裡面、或貼著玻璃的小東西 */
export function bitParts(cup: CupShape, _under: Level | null, level: Level, layer: Layer): Part[] {
  if (layer.bit === 'none') return [];
  const { form, scale } = makeBit(layer.bit, layer.bitColor);
  if (layer.bit === 'sakura') for (const p of form.parts) put(p.geo, [0, 0, 0], [90, 0, 0]);
  const r = dice(`${layer.bit}${level.seed}`);
  const clear = layerBody(layer.kind) === 'clear';
  const flat =
    layer.bit === 'berrySlice' ||
    layer.bit === 'sakura' ||
    layer.bit === 'citrus' ||
    layer.bit === 'kiwi' ||
    layer.bit === 'star' ||
    layer.bit === 'heart' ||
    layer.bit === 'skull' ||
    layer.bit === 'eyeball';
  const size = Math.max(...form.balls.map((b) => Math.hypot(b[0], b[1], b[2]) + b[3])) * scale;
  const span = level.high - level.low;
  const k = Math.min(1, (span * 0.5) / (size * 0.85));
  const spots = Array.from({ length: layer.bits }, (_, i) => {
    const ang = (i / layer.bits) * TAU + r.signed() * (1.6 / layer.bits) + 0.35;
    /* 一高一低錯開 */
    const t =
      0.5 + (i % 2 ? -1 : 1) * r.range(0.04, 0.4) * Math.max(0, 1 - (size * k * 1.7) / span);
    const y = level.low + span * t;
    const wall = cup.radius(y) - GAP;
    const thick = flat ? 0.34 * scale * k : size * k;
    const out = clear ? wall - thick * r.range(1, 1.7) - 0.08 : wall - thick * (flat ? 0.55 : 0.8);
    return {
      ang,
      y,
      out: Math.max(0, out),
      roll: flat ? r.signed() * 40 : r.range(0, 360),
      up: r.signed() * 25,
    };
  });
  /* 葉子可以超出去，切面要貼著玻璃 */
  const front = Math.max(
    ...form.parts
      .filter((p) => layer.bit !== 'berrySlice' || p.mat !== 'petal')
      .map((p) => {
        p.geo.computeBoundingBox();
        return p.geo.boundingBox?.max.z ?? 0;
      }),
  );
  return form.parts.map((p) => {
    const list = spots.map((s) => {
      const g = p.geo.clone();
      put(g, [0, 0, 0], [flat ? 0 : s.up, 0, s.roll], scale * k);
      if (!flat)
        return pressed(
          put(
            g,
            [Math.sin(s.ang) * s.out, s.y, Math.cos(s.ang) * s.out],
            [0, (s.ang * 180) / Math.PI, 0],
          ),
          cup,
        );
      /* 切片彎成杯壁的弧度，貼在玻璃上 */
      const back = clear
        ? 0.14 + (s.up + 25) * 0.012
        : layer.bit === 'skull'
          ? -0.3
          : layer.bit === 'sakura'
            ? -0.35
            : 0.015;
      const pos = g.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const y = s.y + pos.getY(i);
        const w = Math.max(0.3, cup.radius(y) - back);
        const most = cup.radius(y) - 0.012;
        const t = s.ang + pos.getX(i) / Math.max(0.6, w);
        const o = Math.min(most, Math.max(0, w - (front * scale * k - pos.getZ(i))));
        pos.setXYZ(i, Math.sin(t) * o, y, Math.cos(t) * o);
      }
      g.computeVertexNormals();
      return g;
    });
    p.geo.dispose();
    return { ...p, geo: mergeAll(list) };
  });
}
/** 超出玻璃的地方壓平在杯壁上 */
function pressed(g: BufferGeometry, cup: CupShape): BufferGeometry {
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const most = Math.max(0.05, cup.radius(y) - 0.025);
    const r = Math.hypot(x, z);
    if (y < cup.rim && r > most) pos.setXYZ(i, (x * most) / r, y, (z * most) / r);
  }
  return g;
}
const mergeAll = (list: BufferGeometry[]): BufferGeometry => {
  const g = mergeGeometries(list, false);
  if (!g) throw new Error('形狀合不起來');
  for (const x of list) x.dispose();
  return g;
};

/* ---------- 杯子 ---------- */

/** 玻璃：外面、裡面；solid 是實心的地方（1＝杯腳與厚底），畫法不一樣 */
export function cupParts(cup: CupShape): {
  outer: BufferGeometry;
  inner: BufferGeometry;
  foot: BufferGeometry;
} {
  const { foot, wall, handle } = cup.cup;
  const nu = cup.cup.wavy || cup.cup.flute ? 160 : 96;
  const low = cup.low;
  const rows = 64;
  const ys = Array.from({ length: rows + 1 }, (_, i) => low + (cup.rim - low) * (i / rows) ** 1.25);
  const ring =
    (y: number, extra: number) =>
    (a: number): V3 => {
      const [dr, dy] = cup.wave(y, a);
      const r = cup.radius(y) + dr + extra;
      return [Math.cos(a) * r, y + dy, Math.sin(a) * r];
    };
  const surfaceOf = (list: ((a: number) => V3)[], solid: (j: number) => number): BufferGeometry => {
    const pos: number[] = [];
    const col: number[] = [];
    const index: number[] = [];
    list.forEach((f, j) => {
      for (let i = 0; i < nu; i++) {
        pos.push(...f((i / nu) * TAU));
        col.push(solid(j), 0, 0);
      }
    });
    for (let j = 0; j < list.length - 1; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * nu + i;
        const b = j * nu + ((i + 1) % nu);
        index.push(a, a + nu, b, b, a + nu, b + nu);
      }
    return build(pos, col, index);
  };
  /* 杯腳：平滑的曲線接到杯身外側 */
  const joinAt = foot.at(-1) as readonly [number, number];
  const base = lathe(foot, (_u, _v) => [1, 0, 0], { nu, nv: 90 });
  const start = ys.findIndex((y) => y > joinAt[1] && cup.radius(y) + wall > joinAt[0] * 0.7);
  const wallRings = ys.slice(Math.max(0, start)).map((y) => ring(y, wall));
  /* 杯口：外面翻到裡面的圓邊 */
  const lip = [0.35, 0.7, 1].map((t) => (a: number): V3 => {
    const p = ring(cup.rim, wall / 2 + Math.cos(t * Math.PI) * (wall / 2))(a);
    return [p[0], p[1] + Math.sin(t * Math.PI) * wall * 0.5, p[2]];
  });
  const joint = (a: number): V3 => [Math.cos(a) * joinAt[0], joinAt[1], Math.sin(a) * joinAt[0]];
  const first = ys[Math.max(0, start)] as number;
  const outer = surfaceOf([joint, ...wallRings, ...lip], (j) =>
    j === 0 ? 1 : step(first + 0.9, first, ys[Math.max(0, start) + j - 1] ?? cup.rim),
  );
  const inner = surfaceOf(
    [...ys].reverse().map((y) => ring(y, 0)),
    () => 0,
  );
  const extra: BufferGeometry[] = [];
  if (handle) {
    const r = (y: number) => cup.radius(y) + wall * 0.6;
    const mid = (handle.top + handle.bottom) / 2;
    const pts: V3[] = [
      [r(handle.top), handle.top, 0],
      [r(handle.top) + handle.out * 0.75, handle.top + 0.15, 0],
      [r(mid) + handle.out, mid + 0.3, 0],
      [r(handle.bottom) + handle.out * 0.62, handle.bottom + 0.1, 0],
      [r(handle.bottom), handle.bottom, 0],
    ];
    extra.push(tubeOf(pts));
  }
  const bottom = extra.length ? mergeAll([base, ...extra]) : base;
  return { outer, inner, foot: bottom };
}
const tubeOf = (pts: V3[]) =>
  tube((t) => curve(pts, t) as unknown as V3, 0.3, [1, 0, 0], {
    nu: 18,
    nv: 48,
    flat: 1.3,
    cap: false,
  });

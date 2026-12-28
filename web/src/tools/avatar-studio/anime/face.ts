/**
 * 載入的人體的臉：五官與表情。移動眼睛的方式改寫自 anime-body 的 body_convert（Apache-2.0）。
 * 頭的點在做衣服的姿勢；表情是「哪些點移動多少」，照份量加起來。
 */
import type { Expression } from '../face';
import type { Geo } from '../mesh';
import type { Skin } from '../rig';
import type { Common, PartName, Person } from './grow';

/** 一個表情：哪些點、移動多少、面的方向改多少 */
export interface FaceMove {
  name: string;
  point: Uint32Array;
  move: Float32Array;
  turn: Float32Array;
}
export interface AnimeFace {
  id: string;
  /** 全部零件共用的點 */
  geo: Omit<Geo, 'index'>;
  skin: Skin;
  parts: { name: PartName; index: Uint32Array }[];
  moves: FaceMove[];
}
type V3 = [number, number, number];
interface Placed {
  id: string;
  position: Float32Array;
  normal: Float32Array;
  tangent: Float32Array;
  shade: Float32Array;
  skin: Skin;
  /** 公尺 → 這個工具的單位的 1/100 */
  unit: number;
}

/** 面的方向：周圍的三角形照面積平均 */
export function facing(p: ArrayLike<number>, tri: ArrayLike<number>, count: number): Float32Array {
  const out = new Float32Array(count * 3);
  for (let t = 0; t < tri.length; t += 3) {
    const [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]] as [number, number, number];
    const e = (i: number, k: number) => (p[i * 3 + k] as number) - (p[a * 3 + k] as number);
    const n: V3 = [
      e(b, 1) * e(c, 2) - e(b, 2) * e(c, 1),
      e(b, 2) * e(c, 0) - e(b, 0) * e(c, 2),
      e(b, 0) * e(c, 1) - e(b, 1) * e(c, 0),
    ];
    for (const i of [a, b, c])
      for (let k = 0; k < 3; k++) out[i * 3 + k] = (out[i * 3 + k] as number) + (n[k] as number);
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i] as number, out[i + 1] as number, out[i + 2] as number) || 1;
    for (let k = 0; k < 3; k++) out[i + k] = (out[i + k] as number) / l;
  }
  return out;
}

/* ---------- 眼睛往哪裡看 ---------- */
/** 名字、虹膜移動幾公釐 */
const GAZE = [
  ['lookLeft', 3, 0],
  ['lookRight', -3, 0],
  ['lookUp', 0, 3],
  ['lookDown', 0, -2],
] as const;
const CELL = 0.002;
/** 眼白與虹膜、虹膜與亮點之間最少留多少（公尺） */
const CLEAR = 1e-4;
type Tri3 = [V3, V3, V3];
/** 從正面看過去的一個面：查某個位置有多前面 */
class Front {
  private readonly cells = new Map<number, Tri3[]>();
  private readonly all: V3[] = [];
  constructor(list: readonly Tri3[]) {
    for (const t of list) {
      const [a, b, c] = t;
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (nz <= 0.15 * Math.hypot(nx, ny, nz)) continue;
      this.all.push(a, b, c);
      const span = (k: 0 | 1): [number, number] => {
        const v = [a[k], b[k], c[k]];
        return [Math.floor(Math.min(...v) / CELL), Math.floor(Math.max(...v) / CELL)];
      };
      const [[x0, x1], [y0, y1]] = [span(0), span(1)];
      for (let x = x0; x <= x1; x++)
        for (let y = y0; y <= y1; y++) {
          const k = x * 8192 + y;
          const cell = this.cells.get(k);
          if (cell) cell.push(t);
          else this.cells.set(k, [t]);
        }
    }
  }
  at(x: number, y: number): number | null {
    let best: number | null = null;
    for (const [a, b, c] of this.cells.get(Math.floor(x / CELL) * 8192 + Math.floor(y / CELL)) ??
      []) {
      const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / d;
      const v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / d;
      const w = 1 - u - v;
      if (Math.min(u, v, w) < -1e-5) continue;
      const z = u * a[2] + v * b[2] + w * c[2];
      if (best === null || z > best) best = z;
    }
    return best;
  }
  /** 超出去的地方從最近的點往後退 */
  depth(x: number, y: number): number {
    const z = this.at(x, y);
    if (z !== null) return z;
    let near = Number.POSITIVE_INFINITY;
    let out = 0;
    for (const p of this.all) {
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < near) {
        near = d;
        out = p[2] - d;
      }
    }
    return out;
  }
}
/** 虹膜貼著眼白滑、亮點貼著虹膜滑；不會跑到眼皮前面。回傳每個方向每個點移動多少（公尺） */
function gazeMoves(c: Common, points: Float32Array): { points: number[]; moves: V3[] }[] {
  const place = (i: number): V3 => [
    points[i * 3] as number,
    points[i * 3 + 1] as number,
    points[i * 3 + 2] as number,
  ];
  const trianglesOf = (yes: (p: Common['parts'][number]) => boolean): V3[] =>
    c.parts.filter(yes).flatMap((p) => {
      const out: V3[] = [];
      for (let t = p.from * 3; t < p.to * 3; t += 3)
        out.push([c.triangles[t], c.triangles[t + 1], c.triangles[t + 2]] as V3);
      return out;
    });
  const solid = (list: V3[], at: (i: number) => V3 = place) =>
    new Front(list.map((t) => t.map(at) as Tri3));
  const used = (list: V3[]) => [...new Set(list.flat())].sort((a, b) => a - b);
  const irisT = trianglesOf((p) => p.name === 'iris');
  const glintT = trianglesOf((p) => p.name === 'glint');
  const still = solid(trianglesOf((p) => p.name === 'white'));
  const lid = solid(trianglesOf((p) => p.picture === 1));
  const slide = (
    list: number[],
    base: Front,
    under: (along: readonly number[]) => Front,
  ): V3[][] => {
    const out: V3[][] = GAZE.map(() => []);
    for (const i of list) {
      const p = place(i);
      const gap = Math.max(CLEAR, p[2] - base.depth(p[0], p[1]));
      const forward = (along: readonly number[]) => {
        let [x, y] = p;
        for (const g of along) {
          x += (GAZE[g] as (typeof GAZE)[number])[1] / 1e3;
          y += (GAZE[g] as (typeof GAZE)[number])[2] / 1e3;
        }
        const below = under(along).depth(x, y);
        const skin = lid.at(x, y);
        const z =
          skin !== null && skin > below ? Math.min(below + gap, (below + skin) / 2) : below + gap;
        return z - p[2];
      };
      const one = GAZE.map((_, g) => forward([g]));
      /* 平常藏在下眼皮後面的邊，往上看時不可以跑出來 */
      for (const share of [0.25, 0.5, 0.75]) {
        const y = p[1] + (share * GAZE[2][2]) / 1e3;
        const below = base.depth(p[0], y);
        const skin = lid.at(p[0], y);
        const z =
          skin !== null && skin > below
            ? Math.min(below + CLEAR, (below + skin) / 2)
            : below + CLEAR;
        one[2] = Math.max(one[2] as number, (z - p[2]) / share);
      }
      /* 斜著看是兩個方向加起來：不夠前面的各補一半 */
      const more = [0, 0, 0, 0];
      for (const [h, v] of [
        [0, 2],
        [0, 3],
        [1, 2],
        [1, 3],
      ] as const) {
        const short = (forward([h, v]) - (one[h] as number) - (one[v] as number)) / 2;
        more[h] = Math.max(more[h] as number, short);
        more[v] = Math.max(more[v] as number, short);
      }
      GAZE.forEach(([, x, y], g) => {
        out[g]?.push([x / 1e3, y / 1e3, (one[g] as number) + (more[g] as number)]);
      });
    }
    return out;
  };
  const [iris, glint] = [used(irisT), used(glintT)];
  const a = slide(iris, still, () => still);
  const seat = new Map(iris.map((i, k) => [i, k]));
  const fronts = new Map<string, Front>();
  const irisAt = (along: readonly number[]): Front => {
    const key = along.join();
    const hit = fronts.get(key);
    if (hit) return hit;
    const f = solid(irisT, (i) => {
      const p = place(i);
      for (const g of along) {
        const d = a[g]?.[seat.get(i) as number] as V3;
        for (let k = 0; k < 3; k++) p[k] = (p[k] as number) + (d[k] as number);
      }
      return p;
    });
    fronts.set(key, f);
    return f;
  };
  const b = slide(glint, irisAt([]), irisAt);
  /* 往上看：虹膜的下緣藏在下眼皮後面，越靠近下緣動越少 */
  const bottom = [1, -1].map((s) =>
    iris.reduce((low, i) => {
      const p = place(i);
      return p[0] * s > 0 ? Math.min(low, p[1]) : low;
    }, Number.POSITIVE_INFINITY),
  );
  iris.forEach((i, k) => {
    const p = place(i);
    const share = Math.min(1, Math.max(0, (p[1] - (bottom[p[0] > 0 ? 0 : 1] as number)) / 0.01));
    const d = a[2]?.[k] as V3;
    d[1] *= share;
    d[2] *= share;
  });
  return GAZE.map((_, g) => ({
    points: [...iris, ...glint],
    moves: [...(a[g] as V3[]), ...(b[g] as V3[])],
  }));
}

/** 左右眼分開的（眨一隻眼） */
const SPLIT = new Set(['blink', 'joy', 'wide', 'narrow', 'raise', 'worry', 'frown']);

export function faceOfPerson(c: Common, person: Person, at: Placed): AnimeFace {
  const mine = c.parts.filter((p) => p.name !== 'body');
  const number = new Int32Array(c.count).fill(-1);
  const list: number[] = [];
  const parts = mine.map((p) => ({
    name: p.name,
    index: c.triangles.slice(p.from * 3, p.to * 3).map((i) => {
      if ((number[i] as number) < 0) {
        number[i] = list.length;
        list.push(i);
      }
      return number[i] as number;
    }),
  }));
  const pick = (a: Float32Array, w: number) => {
    const o = new Float32Array(list.length * w);
    list.forEach((v, i) => {
      for (let j = 0; j < w; j++) o[i * w + j] = a[v * w + j] as number;
    });
    return o;
  };
  const bones = new Uint8Array(list.length * 4);
  list.forEach((v, i) => {
    for (let j = 0; j < 4; j++) bones[i * 4 + j] = at.skin.bones[v * 4 + j] as number;
  });
  const geo = {
    position: pick(at.position, 3),
    normal: pick(at.normal, 3),
    uv: pick(c.uv, 2),
    tangent: pick(at.tangent, 4),
    shade: pick(at.shade, 4),
  };

  /* 面的方向：貼圖接縫切開的點當成同一個 */
  const same = new Map<string, number>();
  const one = new Int32Array(list.length).fill(-1);
  const spot: number[] = [];
  const tri: number[] = [];
  for (const p of parts.filter((_, i) => mine[i]?.picture === 1))
    for (const i of p.index) {
      if ((one[i] as number) < 0) {
        const xyz = geo.position.subarray(i * 3, i * 3 + 3);
        const key = xyz.join();
        const k = same.get(key) ?? spot.length / 3;
        if (!same.has(key)) {
          same.set(key, k);
          spot.push(...xyz);
        }
        one[i] = k;
      }
      tri.push(one[i] as number);
    }
  const count = spot.length / 3;
  const before = facing(spot, tri, count);
  const turnsOf = (rows: ReadonlyMap<number, V3>): Map<number, V3> => {
    const now = spot.slice();
    for (const [i, d] of rows) {
      const k = one[i] as number;
      if (k >= 0)
        for (let j = 0; j < 3; j++) now[k * 3 + j] = (spot[k * 3 + j] as number) + (d[j] as number);
    }
    const after = facing(now, tri, count);
    const out = new Map<number, V3>();
    for (let i = 0; i < one.length; i++) {
      const k = (one[i] as number) * 3;
      if (k < 0) continue;
      const n = [0, 1, 2].map((j) => geo.normal[i * 3 + j] as number) as V3;
      const to = n.map((v, j) => v + (after[k + j] as number) - (before[k + j] as number)) as V3;
      const l = Math.hypot(...to) || 1;
      const d = to.map((v, j) => v / l - (n[j] as number)) as V3;
      if (d.some((v) => Math.abs(v) > 1e-3)) out.set(i, d);
    }
    return out;
  };
  const moves: FaceMove[] = [];
  const put = (name: string, rows: ReadonlyMap<number, V3>, turns: ReadonlyMap<number, V3>) => {
    const point = Uint32Array.from(new Set([...rows.keys(), ...turns.keys()]));
    const move = new Float32Array(point.length * 3);
    const turn = new Float32Array(point.length * 3);
    point.forEach((i, k) => {
      move.set(rows.get(i) ?? [0, 0, 0], k * 3);
      turn.set(turns.get(i) ?? [0, 0, 0], k * 3);
    });
    moves.push({ name, point, move, turn });
  };
  const u = at.unit * 100;
  c.expressionName.forEach((name, e) => {
    const rows = new Map<number, V3>();
    for (let i = c.expressionStart[e] as number; i < (c.expressionStart[e + 1] as number); i++) {
      const k = number[c.expressionPoint[i] as number] as number;
      if (k < 0) continue;
      rows.set(k, [0, 1, 2].map((j) => (person.expressionMove[i * 3 + j] as number) * u) as V3);
    }
    const turns = turnsOf(rows);
    if (!SPLIT.has(name)) {
      put(name, rows, turns);
      return;
    }
    for (const [tail, s] of [
      ['L', 1],
      ['R', -1],
    ] as const) {
      const side = (r: ReadonlyMap<number, V3>) =>
        new Map([...r].filter(([i]) => (geo.position[i * 3] as number) * s > 0));
      put(name + tail, side(rows), side(turns));
    }
  });
  gazeMoves(c, person.points).forEach((g, i) => {
    const rows = new Map<number, V3>();
    g.points.forEach((p, k) => {
      const at2 = number[p] as number;
      if (at2 >= 0) rows.set(at2, (g.moves[k] as V3).map((v) => v * u) as V3);
    });
    put((GAZE[i] as (typeof GAZE)[number])[0], rows, new Map());
  });
  /* 虹膜換顏色時上下不一樣：把高度（−1～1）記在 shade 的第一格 */
  const iris = parts.find((p) => p.name === 'iris')?.index ?? new Uint32Array(0);
  const high = Array.from(iris, (i) => geo.position[i * 3 + 1] as number);
  const [y0, y1] = [Math.min(...high), Math.max(...high)];
  for (const i of iris)
    geo.shade[i * 4] = (((geo.position[i * 3 + 1] as number) - y0) / (y1 - y0 || 1)) * 2 - 1;
  /* 嘴角往下：模型沒有這個表情，把嘴巴附近的點往下帶 */
  const teeth = parts.find((p) => p.name === 'teeth')?.index ?? new Uint32Array(0);
  const [mx, my] = [0, 1].map((j) => {
    const v = Array.from(teeth, (i) => geo.position[i * 3 + j] as number);
    return v.length ? (Math.min(...v) + Math.max(...v)) / 2 : 0;
  }) as [number, number];
  const front = geo.position.reduce((z, v, i) => (i % 3 === 2 ? Math.max(z, v) : z), -99);
  const sulk = new Map<number, V3>();
  if (teeth.length)
    for (let i = 0; i < list.length; i++) {
      const [x, y, z] = geo.position.subarray(i * 3, i * 3 + 3) as unknown as V3;
      if (z < front - 9 || y > my + 5) continue;
      const u = Math.abs(x - mx) / 2.4;
      const bend = u < 1 ? 0.28 - 0.95 * u * u : -0.67 * Math.exp(-((u - 1) ** 2) * 3.2);
      const k = bend * Math.exp(-(((y - my) / 1.5) ** 2));
      if (Math.abs(k) > 0.004) sulk.set(i, [0, k, 0]);
    }
  put('sulk', sulk, turnsOf(sulk));
  return { id: at.id, geo, skin: { bones, weights: pick(at.skin.weights, 4) }, parts, moves };
}

/* ---------- 這個工具的表情 → 模型的表情 ---------- */
const up = (v: number) => Math.max(0, Math.min(1, v));
export function amountsOf(x: Expression): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [tail, open] of [
    ['L', x.openL],
    ['R', x.openR],
  ] as const) {
    const shut = up(1 - open);
    const joy = up(x.joy);
    /* 閉起來的時候：一般的閉眼與笑眼照份量混合；張著的時候笑只讓下眼皮往上一點 */
    out[`blink${tail}`] = shut * (1 - joy);
    out[`joy${tail}`] = shut * joy + (1 - shut) * joy * 0.25;
    out[`wide${tail}`] = up((open - 1) / 0.35);
    const odd = tail === 'L' ? x.browOdd : -x.browOdd;
    out[`raise${tail}`] = up(x.browY + odd * 0.6);
    out[`worry${tail}`] = up(-x.browTilt);
    out[`frown${tail}`] = Math.min(1, up(x.browTilt) + up(-x.browY) * 0.35);
  }
  /* 嘴巴 */
  const round = up(x.round);
  const wide = up((x.width - 1) / 0.7);
  const thin = up((1 - x.width) / 0.6);
  const open = up(x.open);
  out.a = open * (1 - round) * (1 - wide * 0.45);
  out.i = open * (1 - round) * wide * 0.7;
  out.o = open * round;
  out.u = Math.max(thin * 0.6 * (1 - open), round * (1 - open) * 0.7);
  out.smile = up(x.smile) * (1 - open * 0.35);
  out.sulk = up(-x.smile);
  out.lookLeft = up(x.gazeX);
  out.lookRight = up(-x.gazeX);
  out.lookUp = up(x.gazeY);
  out.lookDown = up(-x.gazeY);
  return out;
}
/** 做好表情的臉 */
export function faceWith(f: AnimeFace, x: Expression): Omit<Geo, 'index'> {
  const by = amountsOf(x);
  const position = f.geo.position.slice();
  const normal = f.geo.normal.slice();
  for (const v of f.moves) {
    const k = by[v.name] ?? 0;
    if (!k) continue;
    v.point.forEach((i, r) => {
      for (let j = 0; j < 3; j++) {
        position[i * 3 + j] = (position[i * 3 + j] as number) + k * (v.move[r * 3 + j] as number);
        normal[i * 3 + j] = (normal[i * 3 + j] as number) + k * (v.turn[r * 3 + j] as number);
      }
    });
  }
  return { ...f.geo, position, normal };
}

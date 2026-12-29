/**
 * 別人的衣服穿到現在的角色身上。
 *
 * 1. 換位置：軀幹照肩膀、胯下、脖子的高度與寬度對過去（每個軟體的脊椎骨位置都不一樣，不能一根對一根），
 *    手腳照那一段骨頭的方向與長度對過去。
 * 2. 讓開身體：衣服陷進身體的地方往外推；同一個地方的裡外兩層一起推，順序不會亂。
 * 3. 權重：手腳沿用檔案的，軀幹用本站自己的；裙子用本站裙子的算法，抬腿才不會破。
 */
import { type Matrix4, Quaternion, Vector3 } from 'three';
import type { Joint } from '@/core/doll/skeleton';
import { buildTree, cast, nearest, type Tree } from '@/tools/hair-strands/solve/bvh';
import type { Geo } from '../mesh';
import { B, best, binder, type Digit, fingerBase, type Rig, type Skin, type Weights } from '../rig';
import { type Raw, type RawPart, share, type V3 } from './raw';

/** 要穿哪一個檔案的哪幾塊、怎麼調 */
export interface WearOrder {
  file: string;
  parts: string[];
  /** 寬鬆（%） */
  fit: number;
  /** 往上移（公分） */
  up: number;
  /** 沒有骨架的檔案：固定在哪裡 */
  pin: Pin;
}
export const PIN_AT = ['head', 'chest', 'hips', 'handL', 'handR', 'footL', 'footR'] as const;
export type PinAt = (typeof PIN_AT)[number];
export interface Pin {
  at: PinAt;
  /** 最長的一邊多長（公分） */
  size: number;
  x: number;
  y: number;
  z: number;
  /** 往左右轉（度） */
  turn: number;
}
export interface WornPiece {
  file: string;
  part: string;
  geo: Geo;
  skin: Skin;
  /** 是裙子多少（0～1），越下面越多：風吹得動、會搖 */
  sway: Float32Array;
}

/* ---------- 骨頭的對照 ---------- */
const TRUNK = /^(hips|spine|chest|upperChest|neck|head|leftShoulder|rightShoulder)$/;
const LIMBS: Record<string, readonly [Joint, string, Joint]> = {};
for (const [s, side] of [
  ['L', 'left'],
  ['R', 'right'],
] as const)
  Object.assign(LIMBS, {
    [`${side}UpperArm`]: [`arm${s}`, `${side}LowerArm`, `fore${s}`],
    [`${side}LowerArm`]: [`fore${s}`, `${side}Hand`, `hand${s}`],
    [`${side}UpperLeg`]: [`thigh${s}`, `${side}LowerLeg`, `shin${s}`],
    [`${side}LowerLeg`]: [`shin${s}`, `${side}Foot`, `foot${s}`],
    [`${side}Foot`]: [`foot${s}`, `${side}Toes`, `toe${s}`],
  });
const FINGER =
  /^(left|right)(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal)$/;
function fingerOf(name: string): number | null {
  const m = FINGER.exec(name);
  if (!m) return null;
  const digit = (m[2] === 'Little' ? 'pinky' : m[2]?.toLowerCase()) as Digit;
  const steps =
    digit === 'thumb'
      ? ['Metacarpal', 'Proximal', 'Distal']
      : ['Proximal', 'Intermediate', 'Distal'];
  return (
    fingerBase(m[1] === 'left' ? 'L' : 'R', digit) + Math.max(0, steps.indexOf(m[3] as string))
  );
}
type Move = (p: Vector3, n: Vector3) => void;
interface Plan {
  /** 每根骨頭把點搬到哪裡 */
  moves: Move[];
  /** 每根骨頭換成本站的哪一根；null＝軀幹，用本站的算法 */
  bones: (number | null)[];
  skirt: Move;
  /** 胯下的高度（搬過去以後） */
  crotch: number;
}
const vec = (p: V3) => new Vector3(...p);
const line = (x: number, a: number, b: number, c: number, d: number) =>
  c + ((x - a) / (b - a || 1)) * (d - c);

function planOf(raw: Raw, rig: Rig, order: WearOrder): Plan | null {
  const src = (n: string) => (raw.at[n] ? vec(raw.at[n] as V3) : null);
  const dst = (j: Joint) => rig.place[j].p;
  const [lu, ru, la, ra] = ['leftUpperLeg', 'rightUpperLeg', 'leftUpperArm', 'rightUpperArm'].map(
    src,
  );
  const neck = src('neck') ?? src('head');
  const ankle = src('leftFoot') ?? src('leftLowerLeg');
  if (!lu || !ru || !la || !ra || !neck || !ankle) return null;
  const loose = order.fit / 100;
  /* 軀幹：胯下、肩膀、脖子三個高度 */
  const levels = [
    { a: (lu.y + ru.y) / 2, b: dst('thighL').y, w: Math.abs(lu.x - ru.x), W: dst('thighL').x * 2 },
    { a: (la.y + ra.y) / 2, b: dst('armL').y, w: Math.abs(la.x - ra.x), W: dst('armL').x * 2 },
  ] as const;
  const [low, high] = levels;
  const top = { a: neck.y, b: dst('neck').y };
  const flip = top.a - high.a < 1;
  const tall = (high.b - low.b) / (high.a - low.a || 1);
  const legs = (low.b - dst('footL').y) / (low.a - ankle.y || 1);
  const height = (y: number): number =>
    (y < low.a
      ? low.b + (y - low.a) * legs
      : y < high.a
        ? line(y, low.a, high.a, low.b, high.b)
        : flip || y > top.a
          ? (flip ? high.b : top.b) + (y - (flip ? high.a : top.a)) * tall
          : line(y, high.a, top.a, high.b, top.b)) + order.up;
  const mid = (la.x + ra.x) / 2;
  const z0 = [(lu.z + ru.z) / 2, (la.z + ra.z) / 2] as const;
  const z1 = [dst('thighL').z, dst('armL').z] as const;
  /* 左右照肩寬；腿的骨頭離多開每個軟體差很多，只參考一點 */
  const wide = high.W / (high.w || 1);
  const hip =
    wide + (Math.min(1.35 * wide, Math.max(0.75 * wide, low.W / (low.w || 1))) - wide) * 0.35;
  const trunk: Move = (p, n) => {
    const t = Math.min(1, Math.max(0, (p.y - low.a) / (high.a - low.a || 1)));
    const k = (hip + (wide - hip) * t) * loose;
    const [a, b] = [z0[0] + (z0[1] - z0[0]) * t, z1[0] + (z1[1] - z1[0]) * t];
    p.set((p.x - mid) * k, height(p.y), (p.z - a) * k + b);
    n.set(n.x / k, n.y / tall, n.z / k).normalize();
  };
  const skirt: Move = (p, n) => {
    const k = hip * loose;
    p.set((p.x - mid) * k, height(p.y), (p.z - z0[0]) * k + z1[0]);
    n.set(n.x / k, n.y / legs, n.z / k).normalize();
  };
  const size = ((wide + tall) / 2) * loose;
  const moves: Move[] = [];
  const bones: (number | null)[] = [];
  const segments = new Map<string, Move>();
  for (const name of raw.joints) {
    if (TRUNK.test(name)) {
      moves.push(trunk);
      bones.push(null);
      continue;
    }
    const finger = fingerOf(name);
    const at = src(name) as Vector3;
    if (finger !== null) {
      moves.push(alongFinger(raw, rig, name, finger, size));
      bones.push(finger);
      continue;
    }
    const side = name.startsWith('left') ? 'L' : 'R';
    if (/Hand$/.test(name)) {
      const from = src(name.replace('Hand', 'LowerArm')) as Vector3 | null;
      const q = new Quaternion();
      if (from)
        q.setFromUnitVectors(
          at.clone().sub(from).normalize(),
          dst(`hand${side}`)
            .clone()
            .sub(dst(`fore${side}`))
            .normalize(),
        );
      const to = dst(`hand${side}`);
      const move: Move = (p, n) => {
        p.sub(at).applyQuaternion(q).multiplyScalar(size).add(to);
        n.applyQuaternion(q);
      };
      segments.set(name, move);
      moves.push(move);
      bones.push(B[`hand${side}`]);
      continue;
    }
    const limb = LIMBS[name];
    if (!limb) {
      moves.push(
        /Toes$/.test(name) ? (segments.get(name.replace('Toes', 'Foot')) ?? trunk) : trunk,
      );
      bones.push(/Toes$/.test(name) ? B[`toe${side}`] : null);
      continue;
    }
    const [joint, next, to] = limb;
    const end = src(next);
    const base = dst(joint);
    if (/Foot$/.test(name)) {
      /* 鞋子：腳底本來在地上的還是在地上；只轉水平的方向 */
      const yaw = (a: Vector3, b: Vector3) => Math.atan2(b.x - a.x, b.z - a.z);
      const turn = end ? yaw(base, dst(to)) - yaw(at, end) : 0;
      const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn);
      const long = end ? base.distanceTo(dst(to)) / at.distanceTo(end) : size;
      const k = ((long + size) / 2) * (0.4 + 0.6 * loose);
      /* 高跟鞋的腳踝比較高，照高度壓會把鞋子壓扁、腳背穿出來：壓扁不超過整隻鞋縮小的比例，鞋底太低時人會站高 */
      const up = Math.min(1.4, Math.max(0.6, k, base.y / (at.y - floorOf(raw) || 1)));
      const move: Move = (p, n) => {
        p.sub(at).applyQuaternion(q);
        p.set(p.x * k + base.x, p.y * up + base.y, p.z * k + base.z);
        n.applyQuaternion(q);
      };
      segments.set(name, move);
      moves.push(move);
      bones.push(B[joint]);
      continue;
    }
    const dir = end ? end.clone().sub(at).normalize() : new Vector3(0, -1, 0);
    const want = dst(to).clone().sub(base).normalize();
    const q = new Quaternion().setFromUnitVectors(dir, want);
    const along = end ? base.distanceTo(dst(to)) / (at.distanceTo(end) || 1) : size;
    const move: Move = (p, n) => {
      p.sub(at);
      const t = p.dot(dir);
      p.addScaledVector(dir, -t)
        .multiplyScalar(size)
        .addScaledVector(dir, t * along);
      p.applyQuaternion(q).add(base);
      n.applyQuaternion(q);
    };
    segments.set(name, move);
    moves.push(move);
    bones.push(B[joint]);
  }
  return { moves, bones, skirt, crotch: low.b };
}
/** 手套的手指：一節一節對到現在的手指上 */
function alongFinger(raw: Raw, rig: Rig, name: string, bone: number, size: number): Move {
  const steps = name.includes('Thumb')
    ? ['Metacarpal', 'Proximal', 'Distal']
    : ['Proximal', 'Intermediate', 'Distal'];
  const i = steps.findIndex((s) => name.endsWith(s));
  const src = (k: number) => {
    const at = raw.at[name.replace(steps[i] as string, steps[k] as string)];
    return at ? vec(at) : null;
  };
  const dst = (k: number) =>
    new Vector3().setFromMatrixPosition(rig.matrices[bone - i + k] as Matrix4);
  const from = src(i) as Vector3;
  const to = dst(i);
  /* 最後一節照前一節的方向 */
  const [a, b] = i < 2 ? [i, i + 1] : [i - 1, i];
  const [p0, p1] = [src(a), src(b)];
  const q = new Quaternion();
  let along = size;
  const dir = new Vector3(0, -1, 0);
  if (p0 && p1) {
    dir.copy(p1).sub(p0);
    const want = dst(b).sub(dst(a));
    if (i < 2) along = want.length() / (dir.length() || 1);
    q.setFromUnitVectors(dir.normalize(), want.normalize());
  }
  return (p, n) => {
    p.sub(from);
    const t = p.dot(dir);
    p.addScaledVector(dir, -t)
      .multiplyScalar(size)
      .addScaledVector(dir, t * along);
    p.applyQuaternion(q).add(to);
    n.applyQuaternion(q);
  };
}
/** 腳底的高度：最低的那一點，但不超過 T 字站姿的地面太多 */
const floorOf = (raw: Raw): number => {
  let low = Number.POSITIVE_INFINITY;
  for (const p of raw.parts)
    if (p.kind === 'body')
      for (let i = 1; i < p.position.length; i += 3) low = Math.min(low, p.position[i] as number);
  const ankle = raw.at.leftFoot?.[1] ?? 8;
  return Number.isFinite(low) && ankle - low > 2 && ankle - low < 25 ? low : ankle - 9;
};

/* ---------- 讓開身體 ---------- */
export interface Flesh {
  tree: Tree;
  normal: Float32Array;
  skin: Skin;
}
/** 身體（與穿在裡面的東西）合成一塊，衣服照它往外推 */
export function fleshOf(list: readonly { geo: Geo; skin: Skin }[]): Flesh {
  const size = (f: (g: Geo) => number) => list.reduce((s, p) => s + f(p.geo), 0);
  const pos = new Float32Array(size((g) => g.position.length));
  const normal = new Float32Array(pos.length);
  const idx = new Uint32Array(size((g) => g.index.length));
  const many = (pos.length / 3) * 4;
  const skin: Skin = { bones: new Uint8Array(many), weights: new Float32Array(many) };
  let [a, b] = [0, 0];
  for (const { geo, skin: own } of list) {
    skin.bones.set(own.bones, (a / 3) * 4);
    skin.weights.set(own.weights, (a / 3) * 4);
    pos.set(geo.position, a);
    normal.set(geo.normal, a);
    for (let i = 0; i < geo.index.length; i++) idx[b + i] = (geo.index[i] as number) + a / 3;
    a += geo.position.length;
    b += geo.index.length;
  }
  return { tree: buildTree(pos, idx), normal, skin };
}
const GAP = 0.45;
/** 每一點離皮膚多遠（在裡面是負的）與往外的方向 */
function depthOf(position: Float32Array, flesh: Flesh) {
  const n = position.length / 3;
  const depth = new Float32Array(n).fill(99);
  const out = new Float32Array(n * 3);
  const { tree, normal } = flesh;
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]] as V3;
    const hit = nearest(tree, x, y, z, 6);
    if (!hit) continue;
    const d: V3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const v = tree.tri[hit.face * 3 + k] as number;
      for (let j = 0; j < 3; j++) d[j] = (d[j] as number) + (normal[v * 3 + j] as number);
    }
    const l = Math.hypot(...d) || 1;
    for (let j = 0; j < 3; j++) out[i * 3 + j] = (d[j] as number) / l;
    const s = ((x - hit.x) * d[0] + (y - hit.y) * d[1] + (z - hit.z) * d[2]) / l;
    depth[i] = s < 0 ? -hit.d : hit.d;
  }
  return { depth, out };
}
/** 貼著皮膚的衣服離皮膚多遠 */
const SNUG = 0.2;
/** 整片貼到皮膚上：凹的地方往裡收、凸的地方往外讓 */
function cling(position: Float32Array, flesh: Flesh, foot: Float32Array | null): void {
  const { depth, out } = depthOf(position, flesh);
  for (let i = 0; i < depth.length; i++) {
    const d = depth[i] as number;
    if (d > 90) continue;
    /* 到了腳踝慢慢放開：鞋子裡的那一段照鞋子的樣子 */
    const k = foot ? Math.min(1, Math.max(0, 1.2 - (foot[i] as number) * 1.4)) : 1;
    for (let j = i * 3; j < i * 3 + 3; j++)
      position[j] = (position[j] as number) + (out[j] as number) * (SNUG - d) * k;
  }
}
/** 這個地方的皮膚跟著哪幾根骨頭：貼著皮膚的衣服用一樣的，彎膝蓋時皮膚才不會穿出來 */
function skinNear({ tree, skin }: Flesh, x: number, y: number, z: number): Weights | null {
  const hit = nearest(tree, x, y, z, 3);
  if (!hit) return null;
  const out: Weights = [];
  for (let k = hit.face * 3; k < hit.face * 3 + 3; k++) {
    const v = tree.tri[k] as number;
    const [a, b, c] = [0, 1, 2].map((j) => tree.pos[v * 3 + j]) as V3;
    const near = 1 / (0.05 + Math.hypot(a - hit.x, b - hit.y, c - hit.z));
    for (let j = v * 4; j < v * 4 + 4; j++)
      if (skin.weights[j]) out.push([skin.bones[j] as number, (skin.weights[j] as number) * near]);
  }
  return out;
}
/** 附近的點：每 1.2 公分留一點（留分數最高的），範圍是 reach 公分 */
function around(position: Float32Array, score: (i: number) => number, reach: number) {
  const key = (x: number, y: number, z: number) => (x + 500) * 1e6 + (y + 500) * 1e3 + z + 500;
  const cell = (i: number, k: number, size: number) =>
    Math.floor((position[i * 3 + k] as number) / size);
  const top = new Map<number, number>();
  for (let i = 0; i < position.length / 3; i++) {
    const s = score(i);
    if (s <= 0) continue;
    const id = key(cell(i, 0, 1.2), cell(i, 1, 1.2), cell(i, 2, 1.2));
    const old = top.get(id);
    if (old === undefined || s > score(old)) top.set(id, i);
  }
  const cells = new Map<number, number[]>();
  for (const i of top.values()) {
    const id = key(cell(i, 0, reach), cell(i, 1, reach), cell(i, 2, reach));
    const list = cells.get(id);
    if (list) list.push(i);
    else cells.set(id, [i]);
  }
  /** near＝離多近（1＝同一點，0＝reach 那麼遠） */
  const each = (i: number, use: (j: number, near: number) => void) => {
    const [a, b, c] = [cell(i, 0, reach), cell(i, 1, reach), cell(i, 2, reach)];
    for (let q = 0; q < 27; q++)
      for (const j of cells.get(
        key(a + (q % 3) - 1, b + (Math.floor(q / 3) % 3) - 1, c + Math.floor(q / 9) - 1),
      ) ?? []) {
        const x = (position[i * 3] as number) - (position[j * 3] as number);
        const y = (position[i * 3 + 1] as number) - (position[j * 3 + 1] as number);
        const z = (position[i * 3 + 2] as number) - (position[j * 3 + 2] as number);
        const w = 1 - (x * x + y * y + z * z) / (reach * reach);
        if (w > 0) use(j, w);
      }
  };
  return { size: top.size, each };
}
const dot3 = (a: Float32Array, i: number, b: Float32Array, j: number) =>
  (a[i * 3] as number) * (b[j * 3] as number) +
  (a[i * 3 + 1] as number) * (b[j * 3 + 1] as number) +
  (a[i * 3 + 2] as number) * (b[j * 3 + 2] as number);

/** 往哪裡推：布的正面和皮膚的外面折衷，再和附近的平均，裡外兩層才會往同一邊讓 */
function waysOf(
  position: Float32Array,
  normal: Float32Array,
  depth: Float32Array,
  out: Float32Array,
) {
  const n = depth.length;
  const go = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = dot3(out, i, normal, i) < 0 ? -1 : 1;
    const v = [0, 1, 2].map(
      (j) => (out[i * 3 + j] as number) * 0.5 + k * (normal[i * 3 + j] as number),
    ) as V3;
    const l = Math.hypot(...v) || 1;
    for (let j = 0; j < 3; j++) go[i * 3 + j] = (v[j] as number) / l;
  }
  const near = around(position, (i) => ((depth[i] as number) < 6 ? 1 : 0), 4);
  const way = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    if ((depth[i] as number) > 90) continue;
    const v: V3 = [0, 0, 0];
    near.each(i, (j, w) => {
      if (dot3(out, i, go, j) < 0.2) return;
      for (let k = 0; k < 3; k++) v[k] = (v[k] as number) + (go[j * 3 + k] as number) * w * w;
    });
    const l = Math.hypot(...v);
    for (let k = 0; k < 3; k++)
      way[i * 3 + k] = l > 1e-4 ? (v[k] as number) / l : (go[i * 3 + k] as number);
  }
  return way;
}
/** 推的時候附近的一起讓：裡外兩層、接縫兩邊才不會分開 */
function spread(position: Float32Array, need: Float32Array, way: Float32Array): boolean {
  const near = around(position, (i) => need[i] as number, 5);
  if (!near.size) return false;
  const add = Float32Array.from(need);
  for (let i = 0; i < need.length; i++)
    near.each(i, (j, w) => {
      const v = (need[j] as number) * w;
      if (v > (add[i] as number) && dot3(way, i, way, j) > 0) add[i] = v;
    });
  for (let i = 0; i < position.length; i++)
    position[i] = (position[i] as number) + (way[i] as number) * (add[Math.floor(i / 3)] as number);
  return true;
}
/**
 * 陷進身體的往外推。lift＝要離身體多遠（裡面還穿著別的時多一點）。
 * 照布自己的正面往外推：胸前平平的一塊布才會整片蓋上去，不會往兩邊分開。
 * near＝手套與鞋子：手指、腳很細又靠在一起，各自往最近的地方讓這麼多公分就好（0＝不是）。
 */
export function clear(
  position: Float32Array,
  normal: Float32Array,
  flesh: Flesh,
  lift = GAP,
  near?: Float32Array,
): void {
  const n = position.length / 3;
  for (let round = 0; round < 2; round++) {
    const { depth, out } = depthOf(position, flesh);
    const way = waysOf(position, normal, depth, out);
    const need = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const d = depth[i] as number;
      if (near?.[i]) {
        const go = Math.max(0, (near[i] as number) - d);
        for (let k = 0; k < 3; k++)
          position[i * 3 + k] = (position[i * 3 + k] as number) + (out[i * 3 + k] as number) * go;
        for (let k = 0; k < 3; k++) way[i * 3 + k] = 0;
        continue;
      }
      if (d >= lift) continue;
      need[i] = lift - d;
      if (d >= 0) continue;
      const hit = cast(
        flesh.tree,
        ...([0, 1, 2].map((k) => position[i * 3 + k]) as V3),
        ...([0, 1, 2].map((k) => way[i * 3 + k]) as V3),
        9,
      );
      /* 繞太遠的不算：那個方向不是出去的路 */
      if (hit && hit.t < 1.2 - d * 1.7) need[i] = hit.t + lift;
    }
    if (!spread(position, need, way)) return;
  }
}

/**
 * 布的面很大塊時，頂點都讓開了，中間還是會被身體（胸部、膝蓋）頂穿：反過來看每一點皮膚，
 * 跑到布外面的，把那一塊布往外推。
 */
export function liftOver(
  position: Float32Array,
  index: Uint32Array,
  flesh: Flesh,
  gap = 0.25,
  near?: Float32Array,
): void {
  const { pos, tri } = flesh.tree;
  const skin = new Uint8Array(pos.length / 3);
  for (const v of tri) skin[v] = 1;
  const lo: V3 = [99999, 99999, 99999];
  const hi: V3 = [-99999, -99999, -99999];
  for (let i = 0; i < position.length; i++) {
    const k = i % 3;
    lo[k] = Math.min(lo[k] as number, position[i] as number);
    hi[k] = Math.max(hi[k] as number, position[i] as number);
  }
  const count = position.length / 3;
  for (let round = 0; round < 3; round++) {
    const cloth = buildTree(position, index);
    const { out } = depthOf(position, flesh);
    const most = new Float32Array(count);
    for (let i = 0; i < skin.length; i++) {
      if (!skin[i]) continue;
      const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]] as V3;
      if (p.some((v, k) => v < (lo[k] as number) - 1 || v > (hi[k] as number) + 1)) continue;
      const hit = nearest(cloth, p[0], p[1], p[2], 2.2);
      if (!hit) continue;
      const n = [flesh.normal[i * 3], flesh.normal[i * 3 + 1], flesh.normal[i * 3 + 2]] as V3;
      const s = (hit.x - p[0]) * n[0] + (hit.y - p[1]) * n[1] + (hit.z - p[2]) * n[2];
      /* 最近的地方在旁邊＝在布的邊緣外面，本來就該露出來 */
      if (s >= gap * 0.6 || (hit.d > 0.15 && Math.abs(s) < hit.d * 0.85)) continue;
      for (let k = 0; k < 3; k++) {
        const v = index[hit.face * 3 + k] as number;
        /* 那塊布是包著另一個地方的（手臂旁邊的身體）就不推 */
        const same =
          (out[v * 3] as number) * n[0] +
          (out[v * 3 + 1] as number) * n[1] +
          (out[v * 3 + 2] as number) * n[2];
        if (same > 0.4 && !near?.[v]) most[v] = Math.max(most[v] as number, gap - s);
      }
    }
    if (near) for (let i = 0; i < count; i++) if (near[i]) out.fill(0, i * 3, i * 3 + 3);
    if (!spread(position, most, out)) return;
  }
}
/* ---------- 穿上去 ---------- */
/** layer＝第幾件：後面的穿在外面 */
export function wearPiece(
  raw: Raw,
  rig: Rig,
  order: WearOrder,
  flesh: Flesh,
  layer = 0,
): WornPiece[] {
  const parts = raw.parts.filter((p) => order.parts.includes(p.id));
  if (!parts.length) return [];
  if (!raw.joints.length) return pinned(raw, parts, rig, order.pin);
  const plan = planOf(raw, rig, order);
  if (!plan) return [];
  const bind = binder(rig);
  const skirt = bind.skirt(0.8);
  const { crotch } = plan;
  const p = new Vector3();
  const n = new Vector3();
  const [q, m] = [new Vector3(), new Vector3()];
  const total = parts.reduce((s, v) => s + v.position.length, 0);
  const all = new Float32Array(total);
  let at = 0;
  const made = parts.map((part) => {
    const count = part.position.length / 3;
    const position = all.subarray(at, at + part.position.length);
    at += part.position.length;
    const normal = new Float32Array(part.normal.length);
    for (let i = 0; i < count; i++) {
      q.set(0, 0, 0);
      m.set(0, 0, 0);
      const hang = part.loose[i] as number;
      const use = (move: Move, w: number) => {
        if (w <= 0) return;
        p.fromArray(part.position, i * 3);
        n.fromArray(part.normal, i * 3);
        move(p, n);
        q.addScaledVector(p, w);
        m.addScaledVector(n, w);
      };
      use(plan.skirt, hang);
      for (let k = 0; k < 4; k++)
        use(
          plan.moves[part.joint[i * 4 + k] as number] as Move,
          (part.weight[i * 4 + k] as number) * (1 - hang),
        );
      q.toArray(position, i * 3);
      m.normalize().toArray(normal, i * 3);
    }
    return { part, position, normal };
  });
  /* 腳照鞋子原來的樣子放，不往外推：高跟鞋裡的腳是斜的，照現在平平的腳推會變形。蓋住的腳不畫（shoed） */
  const feet = hasFeet(raw) && parts.some((v) => !v.snug && most(share(raw, v, FEET)) > 0.5);
  for (const { part, position } of made) {
    if (!part.snug) continue;
    const foot = feet ? share(raw, part, FEET) : null;
    cling(position, flesh, foot);
    /* 布的面比皮膚粗的時候，小腿、手臂的圓弧會從兩點中間頂出來 */
    liftOver(
      position,
      part.index,
      flesh,
      SNUG * 0.7,
      foot?.map((w) => (w > 0.5 ? 1 : 0)),
    );
  }
  const facing = new Float32Array(total);
  at = 0;
  for (const m of made) {
    facing.set(m.normal, at);
    at += m.normal.length;
  }
  const small = raw.joints.map((j) => {
    if (/Hand$/.test(j) || FINGER.test(j)) return 0.2;
    return /Foot$|Toes$/.test(j) ? 0.35 : 0;
  });
  const near = Float32Array.from(
    parts.flatMap((v) => {
      const foot = feet ? share(raw, v, FEET) : null;
      return Array.from(v.loose, (_, i) => {
        if (foot && (foot[i] as number) > 0.5) return LEAVE;
        if (v.snug) return SNUG;
        let w = 0;
        let gap = 0;
        for (let k = i * 4; k < i * 4 + 4; k++) {
          const g = small[v.joint[k] as number] as number;
          if (g) w += v.weight[k] as number;
          gap = Math.max(gap, g);
        }
        return w > 0.5 ? gap : 0;
      });
    }),
  );
  clear(all, facing, flesh, GAP + layer * 0.3, near);
  const faces = new Uint32Array(parts.reduce((c, v) => c + v.index.length, 0));
  let [f, base] = [0, 0];
  for (const { index, position } of parts) {
    for (const v of index) faces[f++] = v + base;
    base += position.length / 3;
  }
  liftOver(all, faces, flesh, 0.25 + layer * 0.3, near);
  return made.map(({ part, position, normal }): WornPiece => {
    const count = position.length / 3;
    const first = (position.byteOffset - all.byteOffset) / 12;
    const skin: Skin = { bones: new Uint8Array(count * 4), weights: new Float32Array(count * 4) };
    const sway = new Float32Array(count);
    let floor = crotch - 1;
    for (let i = 0; i < count; i++)
      if ((part.loose[i] as number) > 0.5) floor = Math.min(floor, position[i * 3 + 1] as number);
    for (let i = 0; i < count; i++) {
      const [x, y, z] = [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]] as V3;
      const hang = part.loose[i] as number;
      const w: Weights = [];
      let body = 0;
      for (let k = 0; k < 4; k++) {
        const v = (part.weight[i * 4 + k] as number) * (1 - hang);
        if (v <= 0) continue;
        const bone = plan.bones[part.joint[i * 4 + k] as number] ?? null;
        if (bone === null) body += v;
        else w.push([bone, v]);
      }
      if (body > 0) for (const [b, v] of bind.trunk(x, y, z)) w.push([b, v * body]);
      if (hang > 0) for (const [b, v] of skirt(x, y, z)) w.push([b, v * hang]);
      const tight = part.snug && (near[first + i] as number) > 0 ? skinNear(flesh, x, y, z) : null;
      best(tight ?? w).forEach(([b, v], k) => {
        skin.bones[i * 4 + k] = b;
        skin.weights[i * 4 + k] = v;
      });
      sway[i] = hang * Math.min(1, Math.max(0, (crotch - y) / (crotch - floor)));
    }
    return {
      file: raw.id,
      part: part.id,
      geo: {
        position: position.slice(),
        normal,
        uv: part.uv,
        index: shown(parts, part, raw.at.leftUpperLeg?.[1] ?? 0),
      },
      skin,
      sway,
    };
  });
}
const FEET = /Foot$|Toes$/;
/** 不用讓開身體的點 */
const LEAVE = -99;
const most = (list: Float32Array) => list.reduce((a, b) => Math.max(a, b), 0);
const hasFeet = (raw: Raw) =>
  raw.parts.some((p) => p.kind === 'body' && most(share(raw, p, FEET)) > 0.5);
const coveredOf = new WeakMap<Raw, { key: string; spots: Float32Array[] }>();
/**
 * 檔案裡穿著鞋子的那雙腳，哪些地方被鞋子、襪子蓋住：現在的腳同一個地方就不畫。
 * 回傳的函式：這一點離得最近的那一點是不是蓋住的；檔案裡沒有腳就是 null。
 */
export function shoed(
  raw: Raw,
  rig: Rig,
  order: WearOrder,
): ((x: number, y: number, z: number) => boolean) | null {
  const worn = raw.parts.filter((p) => order.parts.includes(p.id));
  if (!worn.some((v) => !v.snug && most(share(raw, v, FEET)) > 0.5) || !hasFeet(raw)) return null;
  const plan = planOf(raw, rig, order);
  if (!plan) return null;
  const key = order.parts.join();
  let spots = coveredOf.get(raw)?.spots;
  if (!spots || coveredOf.get(raw)?.key !== key) {
    const tree = coverTree(worn.map((r) => ({ piece: { geo: r }, raw: r })));
    /* 每一點：x、y、z、哪根骨頭、蓋住了沒有 */
    spots = raw.parts.flatMap((p) => {
      if (p.kind !== 'body') return [];
      const foot = share(raw, p, FEET);
      return Array.from(foot).flatMap((w, i) => {
        if (w <= 0.2) return [];
        let at = i * 4;
        for (let k = at + 1; k < i * 4 + 4; k++)
          if ((p.weight[k] as number) > (p.weight[at] as number)) at = k;
        const [x, y, z] = [0, 1, 2].map((k) => p.position[i * 3 + k]) as V3;
        const [u, v, t] = [0, 1, 2].map((k) => p.normal[i * 3 + k]) as V3;
        /* 腳底一定在鞋子裡；襪子和皮膚在同一個位置，射線會剛好從邊上漏過去，貼著的直接算 */
        const on =
          v < -0.4 ||
          (tree &&
            (nearest(tree, x, y, z, 0.25) ||
              cast(tree, x - u * 0.6, y - v * 0.6, z - t * 0.6, u, v, t, 6)))
            ? 1
            : 0;
        return [Float32Array.of(x, y, z, p.joint[at] as number, on)];
      });
    });
    coveredOf.set(raw, { key, spots });
  }
  const n = new Vector3();
  const list = spots.map(([x, y, z, joint, on]) => {
    const p = new Vector3(x, y, z);
    (plan.moves[joint as number] as Move)(p, n);
    return { p, on: on === 1 };
  });
  return (x, y, z) => {
    let best = 200;
    let on = false;
    for (const v of list) {
      const d = (v.p.x - x) ** 2 + (v.p.y - y) ** 2 + (v.p.z - z) ** 2;
      if (d < best) {
        best = d;
        on = v.on;
      }
    }
    return on;
  };
}
/** 沒有骨架的檔案：整個固定在一個地方 */
function pinned(raw: Raw, parts: readonly RawPart[], rig: Rig, pin: Pin): WornPiece[] {
  const lo: V3 = [99999, 99999, 99999];
  const hi: V3 = [-99999, -99999, -99999];
  for (const p of parts)
    for (let i = 0; i < p.position.length; i++) {
      const k = i % 3;
      lo[k] = Math.min(lo[k] as number, p.position[i] as number);
      hi[k] = Math.max(hi[k] as number, p.position[i] as number);
    }
  const k = pin.size / (Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1);
  const c = lo.map((v, i) => (v + (hi[i] as number)) / 2) as V3;
  const a = (pin.turn * Math.PI) / 180;
  const [cs, sn] = [Math.cos(a), Math.sin(a)];
  const to = rig.place[pin.at].p;
  const bone = B[pin.at];
  return parts.map((part) => {
    const n = part.position.length / 3;
    const position = new Float32Array(n * 3);
    const normal = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i += 3) {
      const [x, y, z] = [0, 1, 2].map(
        (j) => ((part.position[i + j] as number) - (c[j] as number)) * k,
      ) as V3;
      position[i] = x * cs + z * sn + to.x + pin.x;
      position[i + 1] = y + to.y + pin.y;
      position[i + 2] = -x * sn + z * cs + to.z + pin.z;
      const [u, v, w] = [part.normal[i], part.normal[i + 1], part.normal[i + 2]] as V3;
      normal[i] = u * cs + w * sn;
      normal[i + 1] = v;
      normal[i + 2] = -u * sn + w * cs;
    }
    const skin: Skin = { bones: new Uint8Array(n * 4), weights: new Float32Array(n * 4) };
    for (let i = 0; i < n; i++) {
      skin.bones[i * 4] = bone;
      skin.weights[i * 4] = 1;
    }
    return {
      file: raw.id,
      part: part.id,
      geo: { position, normal, uv: part.uv, index: part.index },
      skin,
      sway: new Float32Array(n),
    };
  });
}

/* ---------- 被蓋住的皮膚 ---------- */
/** 蓋住的樹：貼圖透明的地方、會掀起來的裙子不算 */
export function coverTree(
  list: readonly { piece: Pick<WornPiece, 'geo'>; raw: RawPart }[],
): Tree | null {
  const pos = new Float32Array(list.reduce((s, v) => s + v.piece.geo.position.length, 0));
  const idx: number[] = [];
  let at = 0;
  for (const { piece, raw } of list) {
    pos.set(piece.geo.position, at);
    const ix = piece.geo.index;
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]] as V3;
      if (raw.hole[a] || raw.hole[b] || raw.hole[c]) continue;
      if ((raw.loose[a] as number) + (raw.loose[b] as number) + (raw.loose[c] as number) > 1)
        continue;
      idx.push(a + at / 3, b + at / 3, c + at / 3);
    }
    at += piece.geo.position.length;
  }
  return idx.length ? buildTree(pos, Uint32Array.from(idx)) : null;
}
/** 檔案裡本來就被外面那件蓋住的布（塞在上衣裡的褲頭）不畫：換了身材，裡面的才不會穿出來 */
const shownOf = new WeakMap<RawPart, { key: string; index: Uint32Array }>();
/** 從身體中間往外的方向：褲頭的邊緣朝上，照它的正面看會以為沒被蓋住 */
function aside(geo: Geo, hips: number): Float32Array {
  const out = new Float32Array(geo.position.length);
  for (let i = 0; i < out.length; i += 3) {
    const [x, z] = [geo.position[i] as number, geo.position[i + 2] as number];
    /* 手臂不看：從身體往外是沿著手臂。腿也不看：裙子掀起來會露出來 */
    if (Math.abs(x) > 19 || (geo.position[i + 1] as number) < hips) continue;
    const l = Math.hypot(x, z) || 1;
    out[i] = x / l;
    out[i + 2] = z / l;
  }
  return out;
}
function shown(parts: readonly RawPart[], part: RawPart, hips: number): Uint32Array {
  const key = parts.map((p) => p.id).join();
  const old = shownOf.get(part);
  if (old?.key === key) return old.index;
  const above = (list: readonly RawPart[]) =>
    coverTree(list.map((r) => ({ piece: { geo: r }, raw: r })));
  const other = above(parts.filter((p) => p !== part));
  const self = above([part]);
  const a = other && hidden(part, other, 8, -0.05, aside(part, hips));
  const b = self && hidden(part, self, 1.2, -0.1);
  const list: number[] = [];
  for (let i = 0; i < part.index.length; i += 3) {
    const f = [part.index[i], part.index[i + 1], part.index[i + 2]] as V3;
    if (f.every((v) => a?.[v]) || f.every((v) => b?.[v] && !part.loose[v])) continue;
    list.push(...f);
  }
  const index = Uint32Array.from(list);
  shownOf.set(part, { key, index });
  return index;
}
/** 離肩關節多近算腋下（公分） */
const ARMPIT = 27;
/** also＝另外再看的方向。arms＝兩邊的肩關節：腋下朝身體裡面，照正面看不到布，改看前、後、外側是不是都有布。back＝稍微頂出布外面多少也算被蓋住（公分）。往外看出去有布擋著的點；旁邊一圈也都被擋著才算，領口、袖口才不會缺一塊 */
export function hidden(
  geo: Geo,
  tree: Tree,
  reach = 4,
  back = 0.5,
  also?: Float32Array,
  arms: readonly V3[] = [],
): Uint8Array {
  const n = geo.position.length / 3;
  const out = new Uint8Array(n);
  const { position: p, normal: m } = geo;
  /* 剛好從兩塊布的縫漏過去時，低一點再看一次 */
  const side = (x: number, y: number, z: number, to: number) =>
    cast(tree, x, y, z, 0, 0, to, 22) ?? cast(tree, x, y - 2, z, 0, 0, to, 22);
  for (let i = 0; i < n; i++) {
    const [x, y, z, u, v, w] = [
      p[i * 3],
      p[i * 3 + 1],
      p[i * 3 + 2],
      m[i * 3],
      m[i * 3 + 1],
      m[i * 3 + 2],
    ] as [number, number, number, number, number, number];
    /* 鞋子照原來的形狀，不撐大：腳趾、腳跟頂出去多一點也算在鞋子裡 */
    const b = back > 0 && y < 12 ? 2.5 : back;
    if (cast(tree, x - u * b, y - v * b, z - w * b, u, v, w, reach + b)) out[i] = 1;
    else if (
      arms.some((a) => Math.hypot(x - a[0], y - a[1], z - a[2]) < ARMPIT) &&
      side(x, y, z, 1) &&
      side(x, y, z, -1) &&
      cast(tree, x, y, z, Math.sign(x), 0, 0, 30)
    )
      out[i] = 1;
    else if (also) {
      const [r, s, t] = [also[i * 3], also[i * 3 + 1], also[i * 3 + 2]] as V3;
      if ((r || t) && cast(tree, x, y, z, r, s, t, 25)) out[i] = 1;
    }
  }
  for (let round = 0; round < 2; round++) {
    const open = new Uint8Array(n);
    for (let i = 0; i < geo.index.length; i += 3) {
      const [a, b, c] = [geo.index[i], geo.index[i + 1], geo.index[i + 2]] as V3;
      if (!out[a] || !out[b] || !out[c]) open[a] = open[b] = open[c] = 1;
    }
    for (let i = 0; i < n; i++) if (open[i]) out[i] = 0;
  }
  return out;
}

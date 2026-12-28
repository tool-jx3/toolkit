/**
 * 載入的人體 → 這個工具的身材：關節的位置、每個高度的外圍、頭的形狀。
 * 衣服、頭髮、配件、姿勢都照這些數字做，所以換了身體還是合身。
 *
 * 單位：這個工具的身體是「公分」但一律當成 172 公分高（rig.ts），載入的人體也先放大到一樣高；
 * 真正的身高在 Metrics.scale。
 */
import { Triangle, Vector3 } from 'three';
import { FOOT_H, JOINTS, type Joint, type Metrics, parentOf, sideOf } from '@/core/doll/skeleton';
import type { Hoop, P3, Shape } from '@/core/sdf';
import type { Common, Person } from './grow';
import { hullOf } from './solve';

const TALL = 172;
const COLS = 64;
const TAU = Math.PI * 2;

/** 一段身體（軀幹、手臂、腿…）繞一圈量到的外圍：沿著 y 一層一層，凹的地方照拉緊的布 */
export interface Girth {
  low: number;
  high: number;
  rows: number;
  /** 每一層的中心 x、z */
  mid: Float32Array;
  /** rows × COLS：從中心往每個方向多遠；角度 0 是 +z，往 +x 轉 */
  far: Float32Array;
}
export interface HeadMold {
  /** 頭的座標（head.ts）的原點在哪裡、放大多少 */
  at: P3;
  k: number;
  /** 頭皮與臉（頭的座標），量形狀用 */
  position: Float32Array;
  index: Uint32Array;
  eye: { x: number; y: number; a: number; b: number };
  mouthY: number;
}
export interface Mold {
  /** 尺寸一樣就一樣 */
  id: string;
  metrics: Metrics;
  /** 左手每根手指三節的起點（手掌的座標）；右手鏡射 */
  digits: Record<'thumb' | 'index' | 'middle' | 'ring' | 'pinky', [P3, P3, P3]>;
  trunk: Girth;
  neck: Girth;
  arm: Girth;
  fore: Girth;
  thigh: Girth;
  shin: Girth;
  /** 沿著 z 量 */
  foot: Girth;
  head: HeadMold;
  /** 脖子到肩膀離皮膚多遠（做衣服的姿勢）；只有寫實人體有，斜方肌比較高 */
  crest?: Crest;
}
/** 左半邊的格子：每一點離皮膚幾公分（裡面是負的），太遠的只記到 REACH */
export interface Crest {
  at: P3;
  step: number;
  size: P3;
  far: Float32Array;
}

/* ---------- 量 ---------- */
type Pick = (i: number) => boolean;
/** points 已經在那一段自己的座標；看三角形的三個角有沒有都選到 */
function measure(
  points: Float32Array,
  triangles: Uint32Array,
  pick: Pick,
  low: number,
  high: number,
  rows: number,
): Girth {
  const cuts: [number, number][][] = Array.from({ length: rows }, () => []);
  const step = (high - low) / (rows - 1);
  const P = (i: number, c: number) => points[i * 3 + c] as number;
  for (let t = 0; t < triangles.length; t += 3) {
    const v = [triangles[t], triangles[t + 1], triangles[t + 2]] as [number, number, number];
    const ys = v.map((i) => P(i, 1)) as [number, number, number];
    const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
    if (y1 < low || y0 > high) continue;
    if (!pick(v[0]) || !pick(v[1]) || !pick(v[2])) continue;
    const from = Math.max(0, Math.ceil((y0 - low) / step));
    const to = Math.min(rows - 1, Math.floor((y1 - low) / step));
    for (let r = from; r <= to; r++) {
      const y = low + r * step;
      for (let e = 0; e < 3; e++) {
        const [a, b] = [v[e] as number, v[(e + 1) % 3] as number];
        if (P(a, 1) > y === P(b, 1) > y) continue;
        const s = (y - P(a, 1)) / (P(b, 1) - P(a, 1));
        (cuts[r] as [number, number][]).push([
          P(a, 0) + s * (P(b, 0) - P(a, 0)),
          P(a, 2) + s * (P(b, 2) - P(a, 2)),
        ]);
      }
    }
  }
  const mid = new Float32Array(rows * 2);
  const far = new Float32Array(rows * COLS);
  const good: number[] = [];
  cuts.forEach((c, r) => {
    const h = hullOf(c);
    if (h.length < 3) return;
    good.push(r);
    const xs = h.map((p) => p[0]);
    const zs = h.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    mid.set([cx, cz], r * 2);
    for (let j = 0; j < COLS; j++) {
      const a = (j / COLS) * TAU;
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      let best = 0;
      for (let i = 0; i < h.length; i++) {
        const p = h[i] as [number, number];
        const q = h[(i + 1) % h.length] as [number, number];
        const [px, pz] = [p[0] - cx, p[1] - cz];
        const [ex, ez] = [q[0] - p[0], q[1] - p[1]];
        const den = dx * ez - dz * ex;
        if (Math.abs(den) < 1e-9) continue;
        const u = (px * ez - pz * ex) / den;
        const w = (px * dz - pz * dx) / den;
        if (u > 0 && w >= -1e-6 && w <= 1 + 1e-6) best = Math.max(best, u);
      }
      far[r * COLS + j] = best;
    }
  });
  /* 沒量到的層用最近的那一層 */
  for (let r = 0; r < rows; r++) {
    if (good.includes(r) || !good.length) continue;
    const near = good.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a));
    mid.copyWithin(r * 2, near * 2, near * 2 + 2);
    far.copyWithin(r * COLS, near * COLS, near * COLS + COLS);
  }
  return { low, high, rows, mid, far };
}

/** 往外多少：照高度變化 */
type Ease = number | ((y: number) => number);
/** 量到的外圍 → 形狀。flat：把起伏拉平多少（寬鬆的衣服）；end：兩頭多圓；longer：兩頭各加長多少 */
export function girthShape(g: Girth, ease: Ease = 0, flat = 0, end = 1, longer = 0): Shape {
  const { low, high, rows, mid } = g;
  const step = (high - low) / (rows - 1);
  let { far } = g;
  if (flat > 0) {
    far = far.slice();
    const [r0, r1] = [Math.round(rows * 0.25), Math.round(rows * 0.8)];
    for (let j = 0; j < COLS; j++) {
      let top = 0;
      for (let r = r0; r <= r1; r++) top = Math.max(top, far[r * COLS + j] as number);
      for (let r = 0; r < rows; r++) {
        const edge = Math.min(1, Math.max(0, r - r0 + 3) / 3, Math.max(0, r1 + 3 - r) / 3);
        const k = r * COLS + j;
        far[k] = (far[k] as number) + (top - (far[k] as number)) * flat * edge;
      }
    }
  }
  const most = far.reduce((a, b) => Math.max(a, b), 0);
  const more =
    typeof ease === 'number'
      ? ease
      : Math.max(...[0, 0.5, 1].map((t) => ease(low + (high - low) * t)));
  let [sx, sz] = [0, 0];
  for (let r = 0; r < rows; r++) {
    sx += (mid[r * 2] as number) / rows;
    sz += (mid[r * 2 + 1] as number) / rows;
  }
  let drift = 0;
  for (let r = 0; r < rows; r++)
    drift = Math.max(
      drift,
      Math.hypot((mid[r * 2] as number) - sx, (mid[r * 2 + 1] as number) - sz),
    );
  return {
    f: (x, y, z) => {
      const v = Math.min(rows - 1.000001, Math.max(0, (y - low) / step));
      const r = v | 0;
      const t = v - r;
      const s = 1 - t;
      const u = x - (mid[r * 2] as number) * s - (mid[r * 2 + 2] as number) * t;
      const w = z - (mid[r * 2 + 1] as number) * s - (mid[r * 2 + 3] as number) * t;
      const a = (Math.atan2(u, w) / TAU) * COLS + COLS;
      const j = a | 0;
      const q = a - j;
      const [j0, j1] = [j % COLS, (j + 1) % COLS];
      const row = r * COLS;
      const R =
        ((far[row + j0] as number) * (1 - q) + (far[row + j1] as number) * q) * s +
        ((far[row + COLS + j0] as number) * (1 - q) + (far[row + COLS + j1] as number) * q) * t;
      const e = typeof ease === 'number' ? ease : ease(y);
      const d = (Math.sqrt(u * u + w * w) - R - e) * 0.82;
      const over = Math.max(low - y, y - high) - longer + end;
      const g0 = d + end;
      return (over > 0 && g0 > 0 ? Math.hypot(over, g0) : Math.max(over, g0)) - end;
    },
    at: [sx, (low + high) / 2, sz],
    r: Math.hypot((high - low) / 2 + longer, most + Math.max(0, more) + drift),
  };
}
const REACH = 7;
type Range = readonly [number, number];
/** 脖子到肩膀的皮膚 → 距離的格子 */
export function crestOf(p: Float32Array, index: ArrayLike<number>, m: Metrics): Crest {
  const { neck, armL } = m.rest;
  const step = 1;
  const at: P3 = [-2, armL.y - 9, armL.z - 17];
  const size = [armL.x + 5, neck.y + 5.5, armL.z + 18].map(
    (v, k) => Math.ceil((v - (at[k] as number)) / step) + 1,
  ) as [number, number, number];
  const [nx, ny, nz] = size;
  const far = new Float32Array(nx * ny * nz).fill(1e3);
  const T = new Triangle();
  const [n, q, near] = [new Vector3(), new Vector3(), new Vector3()];
  const corners = [T.a, T.b, T.c];
  for (let t = 0; t < index.length; t += 3) {
    corners.forEach((v, i) => {
      v.fromArray(p, (index[t + i] as number) * 3);
    });
    if (T.getArea() < 1e-7) continue;
    const range = [0, 1, 2].map((k) => {
      const v = corners.map((c) => c.getComponent(k) - (at[k] as number));
      return [
        Math.max(0, Math.ceil((Math.min(...v) - REACH) / step)),
        Math.min((size[k] as number) - 1, Math.floor((Math.max(...v) + REACH) / step)),
      ] as const;
    }) as [Range, Range, Range];
    T.getNormal(n);
    for (let i = range[0][0]; i <= range[0][1]; i++)
      for (let j = range[1][0]; j <= range[1][1]; j++)
        for (let k = range[2][0]; k <= range[2][1]; k++) {
          q.set(at[0] + i * step, at[1] + j * step, at[2] + k * step);
          T.closestPointToPoint(q, near);
          const d = q.distanceTo(near);
          const o = (i * ny + j) * nz + k;
          const was = far[o] as number;
          if (d > REACH || d > Math.abs(was) + 1e-4) continue;
          const side = q.sub(near).dot(n);
          /* 最近的地方是邊或角時，好幾個三角形一樣近：看朝得最正的那個 */
          if (d > Math.abs(was) - 1e-4 && Math.abs(side) < 0.5 * d) continue;
          far[o] = side < 0 ? -d : d;
        }
  }
  /* 離皮膚遠的：跟著前一格（由外往裡掃，外面是正的） */
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      let side = 1;
      for (let k = 0; k < nz; k++) {
        const o = (i * ny + j) * nz + k;
        const v = far[o] as number;
        if (v > 100) far[o] = side * REACH;
        else side = Math.sign(v) || side;
      }
    }
  /* 抹順一點：領子要貼在上面 */
  for (let pass = 0; pass < 2; pass++)
    for (const [hop, most, get] of [
      [ny * nz, nx, (o: number) => Math.floor(o / (ny * nz))],
      [nz, ny, (o: number) => Math.floor(o / nz) % ny],
      [1, nz, (o: number) => o % nz],
    ] as const) {
      const was = far.slice();
      for (let o = 0; o < far.length; o++) {
        const i = get(o);
        const [lo, hi] = [i ? o - hop : o, i < most - 1 ? o + hop : o];
        far[o] = ((was[lo] as number) + 2 * (was[o] as number) + (was[hi] as number)) / 4;
      }
    }
  return { at, step, size, far };
}
/** 兩邊肩膀與脖子根：ease＝離皮膚多少 */
export function crestShape(c: Crest, ease: number): Shape {
  const by = Math.min(ease, REACH - 1.5);
  const [, ny, nz] = c.size;
  const [x0, y0, z0] = c.at;
  const [wx, wy, wz] = c.size.map((v) => (v - 1) * c.step) as [number, number, number];
  const { far } = c;
  return {
    f: (px, y, z) => {
      const [u, v, w] = [Math.abs(px) - x0, y - y0, z - z0];
      const [a, b, d] = [
        Math.min(wx - 1e-4, Math.max(0, u)),
        Math.min(wy - 1e-4, Math.max(0, v)),
        Math.min(wz - 1e-4, Math.max(0, w)),
      ];
      const [gi, gj, gk] = [a / c.step, b / c.step, d / c.step];
      const [i, j, k] = [gi | 0, gj | 0, gk | 0];
      const [s, t, r] = [gi - i, gj - j, gk - k];
      const line = (o: number) => (far[o] as number) * (1 - r) + (far[o + 1] as number) * r;
      const o = (i * ny + j) * nz + k;
      const e = o + ny * nz;
      const near =
        (line(o) * (1 - t) + line(o + nz) * t) * (1 - s) +
        (line(e) * (1 - t) + line(e + nz) * t) * s;
      /* 往手臂、往胸口慢慢沉進去，邊緣才不會有稜角 */
      const sink = Math.max(0, 4 - b) * 0.5 + Math.max(0, a - wx + 4) * 0.5;
      const out = Math.hypot(u - a, v - b, w - d);
      return near + sink - by + out;
    },
    at: [0, y0 + wy / 2, z0 + wz / 2],
    r: Math.hypot(x0 + wx, wy / 2, wz / 2) + Math.max(0, by),
  };
}
/** 某一層的半寬、前緣、後緣 */
export function hoopAt(g: Girth, y: number): [w: number, front: number, back: number, x: number] {
  const v = Math.min(g.rows - 1, Math.max(0, ((y - g.low) / (g.high - g.low)) * (g.rows - 1)));
  const at = (r: number): [number, number, number, number] => {
    let [x0, x1, z0, z1] = [0, 0, 0, 0];
    for (let j = 0; j < COLS; j++) {
      const a = (j / COLS) * TAU;
      const d = g.far[r * COLS + j] as number;
      x0 = Math.min(x0, d * Math.sin(a));
      x1 = Math.max(x1, d * Math.sin(a));
      z0 = Math.min(z0, d * Math.cos(a));
      z1 = Math.max(z1, d * Math.cos(a));
    }
    const cz = g.mid[r * 2 + 1] as number;
    return [(x1 - x0) / 2, cz + z1, cz + z0, (g.mid[r * 2] as number) + (x0 + x1) / 2];
  };
  const r = Math.floor(v);
  const [a, b] = [at(r), at(Math.min(g.rows - 1, r + 1))];
  return a.map((p, i) => p + ((b[i] as number) - p) * (v - r)) as [number, number, number, number];
}
/** 平均半徑 */
export function radiusAt(g: Girth, y: number): number {
  const v = Math.min(g.rows - 1, Math.max(0, ((y - g.low) / (g.high - g.low)) * (g.rows - 1)));
  const at = (r: number) => {
    let s = 0;
    for (let j = 0; j < COLS; j++) s += g.far[r * COLS + j] as number;
    return s / COLS;
  };
  const r = Math.floor(v);
  return at(r) + (at(Math.min(g.rows - 1, r + 1)) - at(r)) * (v - r);
}
/** 左邊量到的 → 右邊 */
export const mirrorShape = (s: Shape): Shape => ({
  f: (x, y, z) => s.f(-x, y, z),
  at: [-s.at[0], s.at[1], s.at[2]],
  r: s.r,
});
/** 沿著 z 量的（腳掌）轉回來：量的時候 (x, z, −y) → (x, y, z) */
export const lying = (s: Shape): Shape => ({
  f: (x, y, z) => s.f(x, z, -y),
  at: [s.at[0], -s.at[2], s.at[1]],
  r: s.r,
});

/* ---------- 骨頭 ---------- */
const NAMES: Record<string, string> = {
  hips: 'hips',
  spine: 'waist',
  chest: 'chest',
  upperChest: 'chest',
  neck: 'neck',
  head: 'head',
  Eye: 'head',
  Shoulder: 'clav',
  UpperArm: 'arm',
  LowerArm: 'fore',
  Hand: 'hand',
  UpperLeg: 'thigh',
  LowerLeg: 'shin',
  Foot: 'foot',
  Toes: 'toe',
};
const DIGIT: Record<string, string> = {
  Thumb: 'thumb',
  Index: 'index',
  Middle: 'middle',
  Ring: 'ring',
  Little: 'pinky',
};
/** VRM 的骨頭名字 → rig.ts 的名字（認不得的是 null） */
export function studioBone(name: string): string | null {
  const side = name.startsWith('left') ? 'L' : name.startsWith('right') ? 'R' : '';
  const rest = side ? name.slice(side === 'L' ? 4 : 5) : name;
  const m = /^(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal)$/.exec(
    rest,
  );
  if (m) {
    const thumb = m[1] === 'Thumb';
    const part = thumb
      ? ['Metacarpal', 'Proximal', 'Distal'].indexOf(m[2] as string)
      : ['Proximal', 'Intermediate', 'Distal'].indexOf(m[2] as string);
    return part < 0 ? null : `${DIGIT[m[1] as string]}${part}${side}`;
  }
  const hit = NAMES[rest];
  return hit ? (hit === 'head' ? hit : `${hit}${side}`) : null;
}

/** 量好的一個人與換好單位的點（T 字站姿） */
export interface Molded {
  mold: Mold;
  /** T 字站姿、這個工具的單位 */
  position: Float32Array;
  unit: number;
}
/** 由 T 字的關節位置做出骨架的尺寸；手轉回垂下來的樣子。載入別人的模型時也用 */
export function metricsFrom(at: (joint: Joint) => Vector3, scale: number): Metrics {
  const rest = {} as Record<Joint, Vector3>;
  const offset = {} as Record<Joint, Vector3>;
  for (const j of JOINTS) {
    if (sideOf(j) === 'R') {
      const o = (offset[`${j.slice(0, -1)}L` as Joint] as Vector3).clone();
      offset[j] = o.setX(-o.x);
    } else {
      const p = parentOf(j);
      const d = at(j).clone();
      if (p) d.sub(at(p));
      /* 手臂往 +x 伸直 → 往 −y 垂下 */
      offset[j] = p && /^(arm|fore)/.test(p) ? new Vector3(d.y, -d.x, d.z) : d;
    }
    const p = parentOf(j);
    rest[j] = p ? rest[p].clone().add(offset[j]) : offset[j].clone();
  }
  return {
    offset,
    rest,
    thigh: offset.shinL.length(),
    shin: offset.footL.length(),
    upper: offset.foreL.length(),
    fore: offset.handL.length(),
    scale,
  };
}

/** 量身體要用到的：T 字站姿的點（公尺）、三角形、骨頭 */
export interface Measurable {
  count: number;
  triangles: Uint32Array;
  parts: Common['parts'];
  boneName: string[];
  boneIndex: Uint8Array;
  boneWeight: Float32Array;
}
export function moldOf(
  c: Measurable,
  p: { points: Person['points']; bones: Person['bones'] },
  id: string,
): Molded {
  let top = 0;
  for (let i = 1; i < p.points.length; i += 3) top = Math.max(top, p.points[i] as number);
  const unit = TALL / (top * 100);
  const u = unit * 100;
  const position = p.points.map((v) => v * u);
  const bone = (name: string): Vector3 => {
    const i = c.boneName.indexOf(name) * 3;
    return new Vector3(
      (p.bones[i] as number) * u,
      (p.bones[i + 1] as number) * u,
      (p.bones[i + 2] as number) * u,
    );
  };
  /* 關節 */
  const thigh = bone('leftUpperLeg');
  const hips = new Vector3(0, thigh.y + 7, bone('hips').z);
  const foot = bone('leftFoot').setY(FOOT_H);
  const joints: Partial<Record<Joint, Vector3>> = {
    hips,
    waist: bone('spine').setY(Math.max(bone('spine').y, hips.y + 3)),
    chest: bone('chest'),
    neck: bone('neck'),
    head: bone('head'),
    clavL: bone('leftShoulder'),
    armL: bone('leftUpperArm'),
    foreL: bone('leftLowerArm'),
    handL: bone('leftHand'),
    thighL: thigh,
    shinL: bone('leftLowerLeg'),
    footL: foot,
    toeL: bone('leftToes').setY(FOOT_H - 5.6),
  };
  const J = (j: Joint) => joints[j] as Vector3;
  const metrics = metricsFrom(J, 1 / unit);

  /* 每一點屬於哪一段 */
  const n = c.count;
  const group = c.boneName.map((name) => {
    const b = studioBone(name) ?? 'hips';
    if (/^(arm|fore|hand|thumb|index|middle|ring|pinky)/.test(b)) return 1;
    if (/^(thigh|shin|foot|toe)/.test(b)) return 2;
    if (/^(neck|head)/.test(b)) return 3;
    return 0;
  });
  const share = [0, 1, 2, 3].map(() => new Float32Array(n));
  for (let i = 0; i < n * 4; i++) {
    const w = c.boneWeight[i] as number;
    if (!w) continue;
    const s = share[group[c.boneIndex[i] as number] as number] as Float32Array;
    s[i >> 2] = (s[i >> 2] as number) + w;
  }
  const [, arms, legs, necks] = share as [Float32Array, Float32Array, Float32Array, Float32Array];
  const skin = c.parts.filter((v) => v.name === 'body' || v.name === 'head');
  const tri = Uint32Array.from(
    skin.flatMap((v) => [...c.triangles.subarray(v.from * 3, v.to * 3)]),
  );
  const X = (i: number) => position[i * 3] as number;
  const Y = (i: number) => position[i * 3 + 1] as number;
  const Z = (i: number) => position[i * 3 + 2] as number;
  const moved = (f: (x: number, y: number, z: number) => readonly [number, number, number]) => {
    const out = new Float32Array(position.length);
    for (let i = 0; i < n; i++) out.set(f(X(i), Y(i), Z(i)), i * 3);
    return out;
  };
  const crotch = c.parts.length ? crotchOf(position, tri, legs, thigh.y) : thigh.y - 5;
  const neckY = J('neck').y;
  const trunk = measure(
    position,
    tri,
    (i) => (arms[i] as number) < 0.75 && (Y(i) > crotch - 3 || (legs[i] as number) < 0.6),
    crotch - 1,
    neckY + 1,
    44,
  );
  const neck = measure(
    position,
    tri,
    (i) => (necks[i] as number) > 0.15 && Z(i) < 5 * unit && Math.abs(X(i)) < 7 * unit,
    neckY - 4,
    neckY + 7,
    12,
  );
  const along = (j: Joint) => {
    const o = J(j);
    return moved((x, y, z) => [y - o.y, -(x - o.x), z - o.z]);
  };
  const hang = (j: Joint) => {
    const o = J(j);
    return moved((x, y, z) => [x - o.x, y - o.y, z - o.z]);
  };
  const inArm: Pick = (i) => (arms[i] as number) > 0.2 && X(i) > 0;
  const inLeg: Pick = (i) => (legs[i] as number) > 0.2 && X(i) > 0;
  const arm = measure(along('armL'), tri, inArm, -metrics.upper - 3, 3, 24);
  const fore = measure(along('foreL'), tri, inArm, -metrics.fore - 1.5, 4, 22);
  const upper = measure(hang('thighL'), tri, inLeg, -metrics.thigh - 5, 4, 30);
  const shin = measure(hang('shinL'), tri, inLeg, -metrics.shin + 1.5, 5, 26);
  const f = J('footL');
  const low = moved((x, y, z) => [x - f.x, z - f.z, -(y - f.y)]);
  const inFoot: Pick = (i) => X(i) > 0 && Y(i) < FOOT_H + 1.5 && (legs[i] as number) > 0.5;
  let [heel, tip] = [0, 0];
  for (let i = 0; i < n; i++)
    if (inFoot(i)) {
      heel = Math.min(heel, Z(i) - f.z);
      tip = Math.max(tip, Z(i) - f.z);
    }
  const footGirth = measure(low, tri, inFoot, heel + 0.12, tip - 0.12, 30);

  /* 手指：手掌的座標（手指往 −y、掌心往 −x、大拇指往 +z） */
  const palm = J('handL');
  const digit = (title: string, parts: readonly string[]) =>
    parts.map((q): P3 => {
      const b = bone(`left${title}${q}`);
      return [b.y - palm.y, -(b.x - palm.x), b.z - palm.z];
    }) as [P3, P3, P3];
  const three = ['Proximal', 'Intermediate', 'Distal'];
  const digits: Mold['digits'] = {
    thumb: digit('Thumb', ['Metacarpal', 'Proximal', 'Distal']),
    index: digit('Index', three),
    middle: digit('Middle', three),
    ring: digit('Ring', three),
    pinky: digit('Little', three),
  };
  return {
    mold: {
      id,
      metrics,
      digits,
      trunk,
      neck,
      arm,
      fore,
      thigh: upper,
      shin,
      foot: footGirth,
      head: headMold(c, position),
    },
    position,
    unit,
  };
}
/** 胯下的高度：身體正中間最低的地方 */
function crotchOf(p: Float32Array, tri: Uint32Array, legs: Float32Array, hip: number): number {
  let y = hip;
  for (const i of tri) {
    const h = p[i * 3 + 1] as number;
    if (Math.abs(p[i * 3] as number) < 0.25 && h > hip - 14 && (legs[i] as number) < 1.01)
      y = Math.min(y, h);
  }
  return y;
}
/** 頭：下巴與頭頂對到這個工具的頭（下巴 −0.42、頭頂 21.8），髮型、帽子、眼鏡就會在對的地方 */
function headMold(c: Measurable, p: Float32Array): HeadMold {
  const part = (name: string) => c.parts.find((v) => v.name === name);
  const box = (name: string, left = false) => {
    const v = part(name);
    const lo = [1e9, 1e9, 1e9];
    const hi = [-1e9, -1e9, -1e9];
    if (v)
      for (let t = v.from * 3; t < v.to * 3; t++) {
        const i = (c.triangles[t] as number) * 3;
        if (left && (p[i] as number) < 0) continue;
        for (let k = 0; k < 3; k++) {
          lo[k] = Math.min(lo[k] as number, p[i + k] as number);
          hi[k] = Math.max(hi[k] as number, p[i + k] as number);
        }
      }
    return { lo: lo as [number, number, number], hi: hi as [number, number, number] };
  };
  const head = part('head') as Common['parts'][number];
  const list = c.triangles.subarray(head.from * 3, head.to * 3);
  const mouth = box('teeth');
  const iris = box('iris', true);
  const mouthAt = (mouth.lo[1] + mouth.hi[1]) / 2;
  /* 下巴：嘴的下面、臉正中間往前凸的最低點 */
  let chin = mouthAt - 3;
  for (const i of list) {
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] as [number, number, number];
    if (Math.abs(x) < 0.6 && z > mouth.hi[2] - 3.2) chin = Math.min(chin, y);
  }
  let top = chin;
  let [back, front] = [0, 0];
  for (const i of list) {
    const [y, z] = [p[i * 3 + 1], p[i * 3 + 2]] as [number, number];
    top = Math.max(top, y);
    if (y > iris.hi[1]) {
      back = Math.min(back, z);
      front = Math.max(front, z);
    }
  }
  const k = (top - chin) / 22.22;
  const at: P3 = [0, chin + 0.42 * k, (front + back) / 2 + 0.6 * k];
  const map = new Map<number, number>();
  const points: number[] = [];
  const index: number[] = [];
  const local = (i: number): number => {
    const hit = map.get(i);
    if (hit !== undefined) return hit;
    for (let j = 0; j < 3; j++) points.push(((p[i * 3 + j] as number) - at[j]!) / k);
    map.set(i, map.size);
    return map.size - 1;
  };
  for (let t = 0; t < list.length; t += 3) {
    const v = [list[t], list[t + 1], list[t + 2]] as [number, number, number];
    /* 脖子、嘴裡面不算 */
    if (v.every((i) => (p[i * 3 + 1] as number) < chin && (p[i * 3 + 2] as number) < 6 * k))
      continue;
    index.push(...v.map(local));
  }
  const eye = box('white', true);
  const H = (y: number) => (y - at[1]) / k;
  return {
    at,
    k,
    position: Float32Array.from(points),
    index: Uint32Array.from(index),
    eye: {
      x: (iris.lo[0] + iris.hi[0]) / 2 / k,
      y: H((iris.lo[1] + iris.hi[1]) / 2),
      a: (eye.hi[0] - eye.lo[0]) / 2 / k,
      b: (eye.hi[1] - eye.lo[1]) / 2 / k,
    },
    mouthY: H(mouthAt),
  };
}

/* ---------- 給衣服用的一圈一圈 ---------- */
/** 軀幹的橫切面（比量到的小一點，只負責接到下襬；外形由 girthShape 決定） */
export function trunkHoopsOf(m: Mold, ease: Ease, flat: number): Hoop[] {
  const { low, high } = m.trunk;
  const N = 13;
  const raw = Array.from({ length: N }, (_, i) => {
    const y = low + ((high - low) * i) / (N - 1);
    return [y, ...hoopAt(m.trunk, y)] as [number, number, number, number, number];
  });
  const mid = raw.slice(4, 11);
  const w = Math.max(...mid.map((h) => h[1]));
  const f = Math.max(...mid.map((h) => h[2]));
  const b = Math.min(...mid.map((h) => h[3]));
  return raw.map(([y, x, zf, zb], i) => {
    const e = (typeof ease === 'number' ? ease : ease(y)) - 0.7;
    const k = i >= 4 && i <= 10 ? flat : 0;
    const lerp = (p: number, q: number) => p + (q - p) * k;
    return [y, lerp(x, w) + e, lerp(zf, f) + e, lerp(zb, b) - e] as const;
  });
}

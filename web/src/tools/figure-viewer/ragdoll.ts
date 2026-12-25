/**
 * 受重力影響的身體（規格 3.6）：15 塊剛體，關節有活動範圍，「肌力」決定每個關節多用力回到原本的姿勢。純計算。
 *
 * 肌力 100＝撐得住整個姿勢，越小越往下垂，0＝完全癱倒。解法是 XPBD（Müller 等人 2020〈Detailed Rigid Body
 * Simulation with Extended Position Based Dynamics〉）：每一格切成很多小步，再硬的關節也不會抖飛。
 * 每一塊的座標軸就是 T 字站姿的世界座標，所以轉多少可以直接交給 rig.ts。單位是公尺、公斤。
 */
import { Euler, Quaternion, Vector3 } from 'three';
import type { Rest } from '@/tools/motion-capture/humanoid';
import { type Pose, placesOf } from './rig';

type Range = readonly [number, number];
interface Plan {
  bone: string;
  up: string | null;
  /** 從自己的關節到哪裡；沒有那根骨頭就用 length */
  to: string | null;
  way: readonly [number, number, number];
  /** 身高的幾倍 */
  length: number;
  size: number;
  mass: number;
  order: Euler['order'];
  /** x、y、z 可以轉幾度（左邊；右邊的 y、z 相反） */
  limit: readonly [Range, Range, Range];
}
const free: Range = [-180, 180];
const CORE: readonly Plan[] = [
  {
    bone: 'hips',
    up: null,
    to: 'spine',
    way: [0, 1, 0],
    length: 0.06,
    size: 0.07,
    mass: 11,
    order: 'XYZ',
    limit: [free, free, free],
  },
  {
    bone: 'spine',
    up: 'hips',
    to: 'neck',
    way: [0, 1, 0],
    length: 0.25,
    size: 0.068,
    mass: 24,
    order: 'XYZ',
    limit: [
      [-25, 65],
      [-40, 40],
      [-35, 35],
    ],
  },
  {
    bone: 'neck',
    up: 'spine',
    to: null,
    way: [0, 1, 0],
    length: 0.13,
    size: 0.055,
    mass: 5,
    order: 'XYZ',
    limit: [
      [-45, 50],
      [-65, 65],
      [-38, 38],
    ],
  },
];
const LIMBS: readonly Plan[] = [
  {
    bone: 'UpperArm',
    up: 'spine',
    to: 'LowerArm',
    way: [1, 0, 0],
    length: 0.17,
    size: 0.027,
    mass: 2.2,
    order: 'YZX',
    limit: [
      [-80, 80],
      [-135, 40],
      [-88, 80],
    ],
  },
  {
    bone: 'LowerArm',
    up: 'UpperArm',
    to: 'Hand',
    way: [1, 0, 0],
    length: 0.15,
    size: 0.021,
    mass: 1.4,
    order: 'ZYX',
    limit: [
      [-85, 85],
      [-150, 2],
      [-5, 5],
    ],
  },
  {
    bone: 'Hand',
    up: 'LowerArm',
    to: null,
    way: [1, 0, 0],
    length: 0.09,
    size: 0.018,
    mass: 0.6,
    order: 'YZX',
    limit: [
      [-8, 8],
      [-28, 28],
      [-75, 70],
    ],
  },
  {
    bone: 'UpperLeg',
    up: 'hips',
    to: 'LowerLeg',
    way: [0, -1, 0],
    length: 0.25,
    size: 0.044,
    mass: 8,
    order: 'XZY',
    limit: [
      [-125, 30],
      [-45, 45],
      [-22, 55],
    ],
  },
  {
    bone: 'LowerLeg',
    up: 'UpperLeg',
    to: 'Foot',
    way: [0, -1, 0],
    length: 0.24,
    size: 0.031,
    mass: 3.8,
    order: 'YZX',
    limit: [
      [-2, 150],
      [-15, 15],
      [-4, 4],
    ],
  },
  {
    bone: 'Foot',
    up: 'LowerLeg',
    to: null,
    way: [0, -0.35, 1],
    length: 0.1,
    size: 0.02,
    mass: 1.1,
    order: 'XYZ',
    limit: [
      [-45, 30],
      [-20, 20],
      [-20, 20],
    ],
  },
];
/** 跟著哪一塊走；[a, b, 多少] 是夾在中間的 */
const FOLLOW = (bone: string): readonly [string, string, number] => {
  const m = /^(left|right)(.+)$/.exec(bone);
  if (!m) {
    if (bone === 'spine') return ['hips', 'spine', 0.55];
    if (bone === 'head') return ['spine', 'neck', 1];
    if (bone === 'neck') return ['spine', 'neck', 0.5];
    return bone === 'hips' ? ['hips', 'hips', 0] : ['spine', 'spine', 0];
  }
  const [, s, part] = m;
  const own = part === 'Toes' ? `${s}Foot` : /Arm|Leg|Foot/.test(part!) ? bone : `${s}Hand`;
  return part === 'Shoulder' ? ['spine', 'spine', 0] : [own, own, 0];
};

export interface Chunk {
  bone: string;
  up: Chunk | null;
  /** 重心 */
  x: Vector3;
  q: Quaternion;
  v: Vector3;
  w: Vector3;
  lastX: Vector3;
  lastQ: Quaternion;
  /** 1／質量、1／轉動慣量（自己的座標軸） */
  im: number;
  ii: Vector3;
  /** 自己的關節在重心的哪裡 */
  joint: Vector3;
  /** 上面那一塊的重心到這個關節 */
  socket: Vector3;
  /** 膠囊的兩頭 */
  ends: [Vector3, Vector3];
  r: number;
  order: Euler['order'];
  limit: readonly [Range, Range, Range];
  /** 想要轉到哪裡（相對上面那一塊） */
  want: Quaternion;
}
const RAD = Math.PI / 180;
const STEPS = 12;

const n = new Vector3();
const p = new Vector3();
const a1 = new Vector3();
const a2 = new Vector3();
const t1 = new Vector3();
const t2 = new Vector3();
const qa = new Quaternion();
const qb = new Quaternion();
const qc = new Quaternion();
const dq = new Quaternion();
const e = new Euler();

/** 世界方向的 v 乘上 1／慣量 */
const spinOf = (c: Chunk, v: Vector3, out: Vector3): Vector3 => {
  qc.copy(c.q).invert();
  return out.copy(v).applyQuaternion(qc).multiply(c.ii).applyQuaternion(c.q);
};
const turnBy = (c: Chunk, w: Vector3, k: number): void => {
  dq.set(w.x * k, w.y * k, w.z * k, 0).multiply(c.q);
  c.q.set(c.q.x + dq.x / 2, c.q.y + dq.y / 2, c.q.z + dq.z / 2, c.q.w + dq.w / 2).normalize();
};
const weightAt = (c: Chunk, r: Vector3, way: Vector3): number => {
  t1.copy(r).cross(way);
  return c.im + t1.dot(spinOf(c, t1, t2));
};
/** 在 r（重心到施力點，世界方向）推一下 */
const shove = (c: Chunk, r: Vector3, push: Vector3, k: number): void => {
  c.x.addScaledVector(push, k * c.im);
  t1.copy(r).cross(push);
  turnBy(c, spinOf(c, t1, t2), k);
};
/** 兩點拉在一起 */
function pull(
  a: Chunk,
  ra: Vector3,
  b: Chunk | null,
  rb: Vector3,
  gap: Vector3,
  soft: number,
): void {
  const c = gap.length();
  if (c < 1e-9) return;
  n.copy(gap).divideScalar(c);
  const w = weightAt(a, ra, n) + (b ? weightAt(b, rb, n) : 0) + soft;
  const l = c / w;
  p.copy(n).multiplyScalar(l);
  shove(a, ra, p, 1);
  if (b) shove(b, rb, p, -1);
}
/** a 要再轉 err（轉軸 × 弧度）；反作用力給 b */
function twist(a: Chunk, b: Chunk | null, err: Vector3, soft: number): void {
  const c = err.length();
  if (c < 1e-7) return;
  n.copy(err).divideScalar(c);
  spinOf(a, n, a1);
  const wa = n.dot(a1);
  let wb = 0;
  if (b) wb = n.dot(spinOf(b, n, a2));
  const l = c / (wa + wb + soft);
  turnBy(a, a1, l);
  if (b) turnBy(b, a2, -l);
}
const axisOf = (q: Quaternion, out: Vector3): Vector3 => {
  const s = q.w < 0 ? -1 : 1;
  const l = Math.hypot(q.x, q.y, q.z);
  const k = l < 1e-9 ? 2 : (2 * Math.atan2(l, Math.abs(q.w))) / l;
  return out.set(q.x, q.y, q.z).multiplyScalar(s * k);
};
/** 兩段線最近的兩點，回傳各在幾分之幾 */
export function closest(
  p1: Vector3,
  q1: Vector3,
  p2: Vector3,
  q2: Vector3,
): readonly [number, number] {
  const d1 = q1.clone().sub(p1);
  const d2 = q2.clone().sub(p2);
  const r = p1.clone().sub(p2);
  const a = d1.lengthSq() || 1e-9;
  const c = d2.lengthSq() || 1e-9;
  const f = d2.dot(r);
  const b = d1.dot(d2);
  const g = d1.dot(r);
  const den = a * c - b * b;
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  let s = den > 1e-9 ? clamp((b * f - g * c) / den) : 0.5;
  let t = (b * s + f) / c;
  if (t < 0 || t > 1) {
    t = clamp(t);
    s = clamp((b * t - g) / a);
  }
  return [s, t];
}

export interface Grab {
  bone: string;
  /** 抓在那一塊的哪裡（重心算起，自己的座標軸） */
  at: Vector3;
  to: Vector3;
}
export class Ragdoll {
  readonly chunks: Chunk[] = [];
  /** 0～1 */
  muscle = 1;
  /** 重力是平常的幾倍 */
  gravity = 1;
  grab: Grab | null = null;
  private readonly by = new Map<string, Chunk>();
  private readonly pairs: [Chunk, Chunk][] = [];
  private target: Pose | null = null;
  private readonly rootAt = new Vector3();
  private readonly rootTurn = new Quaternion();
  private readonly tall: number;

  constructor(readonly rest: Rest) {
    const feet = (rest.get('leftFoot')!.y + rest.get('rightFoot')!.y) / 2;
    this.tall = (rest.get('head')!.y - feet) / 0.82;
    for (const c of CORE) this.add(c, '');
    for (const side of ['left', 'right']) for (const c of LIMBS) this.add(c, side);
    const far = (a: Chunk, b: Chunk): boolean => {
      if (a.up === b || b.up === a) return false;
      /* 隔一節的也不算：腋下、髖部本來就碰在一起 */
      if (a.up?.up === b || b.up?.up === a) return /Hand|LowerArm/.test(a.bone + b.bone);
      if (a.up && a.up === b.up) return /Leg|Arm/.test(a.bone) && /UpperLeg/.test(a.bone);
      return true;
    };
    this.chunks.forEach((a, i) => {
      for (const b of this.chunks.slice(i + 1)) if (far(a, b)) this.pairs.push([a, b]);
    });
  }
  private jointAt(bone: string): Vector3 | null {
    const { rest } = this;
    if (bone === 'neck') return rest.get('neck') ?? rest.get('head') ?? null;
    return rest.get(bone) ?? null;
  }
  private add(c: Plan, side: string): void {
    const k = side === 'right' ? -1 : 1;
    const bone = side + c.bone;
    const upName = c.up && (/^(?:hips|spine)$/.test(c.up) ? c.up : side + c.up);
    const at = this.jointAt(bone)!;
    const to = c.to && this.jointAt(side + c.to);
    const end = to
      ? to.clone()
      : new Vector3(c.way[0] * k, c.way[1], c.way[2])
          .normalize()
          .multiplyScalar(c.length * this.tall)
          .add(at);
    /* 骨盆是橫的：兩條腿的根部之間 */
    const [a, b] =
      c.bone === 'hips'
        ? [this.rest.get('leftUpperLeg')!, this.rest.get('rightUpperLeg')!]
        : [at, end];
    const x = a.clone().add(b).divideScalar(2);
    const r = c.size * this.tall;
    const long = a.distanceTo(b) + r;
    const mass = c.mass;
    /* 圓柱的慣量；太細的加一點，不然轉起來會抖 */
    const thin = mass * (r * r * 0.5 + 0.0012);
    const wide = mass * ((3 * r * r + long * long) / 12 + 0.0006);
    const d = b.clone().sub(a);
    const main = [Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)];
    const axis = main.indexOf(Math.max(...main));
    const up = upName ? this.by.get(upName)! : null;
    const flip = (v: Range): Range => (k < 0 ? [-v[1], -v[0]] : v);
    const chunk: Chunk = {
      bone,
      up,
      x: x.clone(),
      q: new Quaternion(),
      v: new Vector3(),
      w: new Vector3(),
      lastX: new Vector3(),
      lastQ: new Quaternion(),
      im: 1 / mass,
      ii: new Vector3(
        1 / (axis === 0 ? thin : wide),
        1 / (axis === 1 ? thin : wide),
        1 / (axis === 2 ? thin : wide),
      ),
      joint: at.clone().sub(x),
      socket: up ? at.clone().sub(this.home.get(up)!) : new Vector3(),
      ends: [a.clone().sub(x), b.clone().sub(x)],
      r,
      order: c.order,
      limit: [c.limit[0], flip(c.limit[1]), flip(c.limit[2])],
      want: new Quaternion(),
    };
    this.home.set(chunk, x);
    this.by.set(bone, chunk);
    this.chunks.push(chunk);
  }
  private readonly home = new Map<Chunk, Vector3>();

  /** 想要的姿勢（動作的這一格） */
  aim(pose: Pose): void {
    this.target = pose;
    const w = (c: Chunk) => this.lead(pose, c.bone);
    for (const c of this.chunks)
      if (c.up) c.want.copy(w(c.up)).invert().multiply(w(c));
      else {
        this.rootTurn.copy(w(c));
        this.rootAt.copy(c.joint).negate().applyQuaternion(this.rootTurn).add(pose.hips);
      }
  }
  /** 那一塊照哪一根骨頭：身體看胸口，頭看頭 */
  private lead(pose: Pose, bone: string): Quaternion {
    const w = pose.world;
    const pick =
      bone === 'spine'
        ? (w.get('upperChest') ?? w.get('chest') ?? w.get('spine'))
        : bone === 'neck'
          ? (w.get('head') ?? w.get('neck'))
          : w.get(bone);
    return pick ?? new Quaternion();
  }
  /** 直接擺成這個姿勢（開始、站回來） */
  start(pose: Pose): void {
    this.aim(pose);
    const at = placesOf(this, pose);
    for (const c of this.chunks) {
      c.q.copy(this.lead(pose, c.bone));
      const j = c.bone === 'neck' ? (at.get('neck') ?? at.get('head')!) : at.get(c.bone)!;
      if (c.up) j.copy(c.socket).applyQuaternion(c.up.q).add(c.up.x);
      c.x.copy(c.joint).negate().applyQuaternion(c.q).add(j);
      c.v.set(0, 0, 0);
      c.w.set(0, 0, 0);
    }
  }
  push(way: Vector3): void {
    for (const c of this.chunks) {
      const k = c.bone === 'spine' ? 1 : c.bone === 'neck' ? 1.2 : c.bone === 'hips' ? 0.7 : 0.35;
      c.v.addScaledVector(way, k);
    }
  }

  step(dt: number): void {
    if (!this.target) return;
    const h = dt / STEPS;
    const m = Math.max(0, Math.min(1, this.muscle));
    /* 力氣照平方長：滑桿中間剛好是「站不太住」 */
    const hold = m * m * 1600 + (m > 0.9 ? (m - 0.9) * 60000 : 0);
    const soft = hold > 0.01 ? 1 / (hold * h * h) : 0;
    /* 骨盆靠腳撐著：肌力不到三成就撐不住 */
    const stand = Math.max(0, (m - 0.25) / 0.75) ** 2 * 26000 * (m > 0.9 ? 8 : 1);
    const calm = Math.exp(-h * (0.6 + 5 * m));
    for (let s = 0; s < STEPS; s++) {
      for (const c of this.chunks) {
        c.lastX.copy(c.x);
        c.lastQ.copy(c.q);
        c.v.y -= 9.81 * this.gravity * h;
        c.x.addScaledVector(c.v, h);
        turnBy(c, c.w, h);
      }
      const root = this.chunks[0]!;
      if (stand > 1) {
        n.copy(this.rootAt).sub(root.x);
        root.x.addScaledVector(n, root.im / (root.im + 1 / (stand * h * h)));
        qa.copy(this.rootTurn).multiply(qb.copy(root.q).invert());
        twist(root, null, axisOf(qa, a1).clone(), 1 / (stand * 0.2 * h * h));
      }
      for (const c of this.chunks) if (c.up) this.jointFix(c, c.up, soft);
      if (this.grab) {
        const c = this.by.get(this.grab.bone);
        if (c) {
          const r = this.grab.at.clone().applyQuaternion(c.q);
          const gap = this.grab.to.clone().sub(c.x).sub(r);
          pull(c, r, null, r, gap, 1 / (3000 * h * h));
        }
      }
      this.floor();
      this.touch();
      for (const c of this.chunks) {
        c.v.copy(c.x).sub(c.lastX).divideScalar(h);
        qa.copy(c.q).multiply(qb.copy(c.lastQ).invert());
        axisOf(qa, c.w).divideScalar(h);
        c.v.multiplyScalar(Math.exp(-h * 0.25)).clampLength(0, 14);
        c.w.clampLength(0, 40);
      }
      /* 關節的阻力：上下兩塊轉的速度慢慢變成一樣 */
      for (const c of this.chunks) {
        if (!c.up) continue;
        const ia = c.ii.x + c.ii.y + c.ii.z;
        const ib = c.up.ii.x + c.up.ii.y + c.up.ii.z;
        n.copy(c.up.w)
          .sub(c.w)
          .multiplyScalar(1 - calm ** 2);
        c.w.addScaledVector(n, ia / (ia + ib));
        c.up.w.addScaledVector(n, -ib / (ia + ib));
      }
    }
  }
  private jointFix(c: Chunk, up: Chunk, soft: number): void {
    /* 相對上面那一塊轉了多少 */
    if (soft) {
      qa.copy(up.q).multiply(c.want).multiply(qb.copy(c.q).invert());
      twist(c, up, axisOf(qa, a1).clone(), soft);
    }
    qa.copy(up.q).invert().multiply(c.q);
    e.setFromQuaternion(qa, c.order);
    const [x, y, z] = c.limit;
    const cx = clampTo(e.x, x);
    const cy = clampTo(e.y, y);
    const cz = clampTo(e.z, z);
    if (cx !== e.x || cy !== e.y || cz !== e.z) {
      e.set(cx, cy, cz, c.order);
      qb.setFromEuler(e);
      qa.copy(up.q).multiply(qb).multiply(qb.copy(c.q).invert());
      twist(c, up, axisOf(qa, a1).multiplyScalar(0.35).clone(), 0);
    }
    const r1 = c.joint.clone().applyQuaternion(c.q);
    const r2 = c.socket.clone().applyQuaternion(up.q);
    const gap = up.x.clone().add(r2).sub(c.x).sub(r1);
    pull(c, r1, up, r2, gap, 0);
  }
  private floor(): void {
    const r = new Vector3();
    const move = new Vector3();
    const was = new Vector3();
    for (const c of this.chunks)
      for (const end of c.ends) {
        r.copy(end).applyQuaternion(c.q);
        const low = c.x.y + r.y - c.r;
        if (low >= 0) continue;
        r.y -= c.r;
        n.set(0, 1, 0);
        const l = -low / weightAt(c, r, n);
        shove(c, r, p.set(0, 1, 0), l);
        /* 摩擦：這一小步滑掉的拉回來，最多到壓著的力 × 0.8 */
        was.copy(end).applyQuaternion(c.lastQ).add(c.lastX);
        move.copy(end).applyQuaternion(c.q).add(c.x).sub(was).negate().setY(0);
        const slid = move.length();
        if (slid < 1e-8) continue;
        n.copy(move).divideScalar(slid);
        const f = Math.min(slid / weightAt(c, r, n), l * 0.8);
        shove(c, r, p.copy(n), f);
      }
  }
  private touch(): void {
    for (const [a, b] of this.pairs) {
      const reach = a.r + b.r;
      if (a.x.distanceToSquared(b.x) > (reach + 0.5 * this.tall) ** 2) continue;
      const [p1, q1] = a.ends.map((v) => v.clone().applyQuaternion(a.q).add(a.x)) as [
        Vector3,
        Vector3,
      ];
      const [p2, q2] = b.ends.map((v) => v.clone().applyQuaternion(b.q).add(b.x)) as [
        Vector3,
        Vector3,
      ];
      const [s, t] = closest(p1, q1, p2, q2);
      const at1 = p1.lerp(q1, s);
      const at2 = p2.lerp(q2, t);
      const gap = at1.clone().sub(at2);
      const d = gap.length();
      if (d >= reach || d < 1e-6) continue;
      gap.multiplyScalar((reach - d) / d).multiplyScalar(0.5);
      pull(a, at1.sub(a.x), b, at2.sub(b.x), gap, 0);
    }
  }
  /** 現在的樣子 */
  pose(): Pose {
    const target = this.target!;
    const world = new Map<string, Quaternion>();
    const change = new Map(
      this.chunks.map((c) => [
        c.bone,
        c.q.clone().multiply(this.lead(target, c.bone).clone().invert()),
      ]),
    );
    for (const [bone, w] of target.world) {
      const [a, b, k] = FOLLOW(bone);
      const d = change.get(a)!.clone();
      if (k) d.slerp(change.get(b)!, k);
      world.set(bone, d.multiply(w));
    }
    const root = this.chunks[0]!;
    return { world, hips: root.joint.clone().applyQuaternion(root.q).add(root.x) };
  }
  /** 畫面上的射線碰到哪一塊 */
  hit(from: Vector3, way: Vector3): Grab | null {
    let best: Grab | null = null;
    let near = Number.POSITIVE_INFINITY;
    const end = from.clone().addScaledVector(way, 50);
    for (const c of this.chunks) {
      const [a, b] = c.ends.map((v) => v.clone().applyQuaternion(c.q).add(c.x)) as [
        Vector3,
        Vector3,
      ];
      const [s, t] = closest(from, end, a, b);
      const on = from.clone().lerp(end, s);
      if (on.distanceTo(a.lerp(b, t)) > c.r * 1.25 || s * 50 >= near) continue;
      near = s * 50;
      best = {
        bone: c.bone,
        at: on.clone().sub(c.x).applyQuaternion(c.q.clone().invert()),
        to: on,
      };
    }
    return best;
  }
  /** 停下來了沒 */
  get still(): boolean {
    return this.chunks.every((c) => c.v.lengthSq() < 4e-4 && c.w.lengthSq() < 0.01);
  }
}
const clampTo = (v: number, [a, b]: Range): number => Math.max(a * RAD, Math.min(b * RAD, v));

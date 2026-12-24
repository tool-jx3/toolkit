/**
 * 布的模擬：把每一個畫面切成很多小步，每一步照順序修正「布拉不長、彎了會想彈回來、不能穿過身體、布不能穿過布」
 * （XPBD，小步長、每步一輪）。長度公分、時間秒。純計算，不碰畫面，在 Worker 與測試裡都能跑。
 */
import type { Fabric } from './fabric';
import type { Cloth } from './sew';
import { type Block, type Lathe, latheDistance } from './solids';

export const GRAVITY = 981;

/** 會動的一節身體：每一個畫面給新的位置（世界座標＝R × 自己的座標 × scale ＋ t） */
export interface Mover {
  shape: Lathe;
  /** 屬於哪一節（釘住的點用） */
  bone: number;
  /** 哪一肢（軀幹、左手…）：布先跟著自己的那一肢，別的肢體夾過來時不會被擠來擠去 */
  limb?: number;
}
/** 一節骨頭的位置：四元數 xyzw、位置、大小 */
export type Pose = Float32Array;
export const POSE_SIZE = 8;

export interface Pin {
  /** 哪一個點 */
  i: number;
  /** 跟著哪一節走；−1＝固定在世界的一點 */
  bone: number;
  at: readonly [number, number, number];
  /** 0～1：1＝完全固定 */
  hold: number;
}
export interface Part {
  cloth: Cloth;
  fabric: Fabric;
  /** 第幾層（0＝最裡面）；可以每一點不同 */
  layer?: number | ((i: number) => number);
  pins?: readonly Pin[];
  /** 布的厚度（公分） */
  thick?: number;
  /** 布碰布時隔多開（1＝照格子大小；百褶這種本來就疊在一起的要小） */
  gap?: number;
  /** 哪些點比較硬（貼了布襯的領子）：0～1，比布料本身硬才算 */
  stiff?: (i: number) => number;
}
export interface SolverOptions {
  /** 格子大小（公分） */
  step: number;
  substeps?: number;
  movers?: readonly Mover[];
  /** 幾節骨頭 */
  bones?: number;
  blocks?: readonly Block[];
  floor?: number | null;
  /** 布碰布 */
  self?: boolean;
}
export interface Wind {
  /** 往哪裡吹（公分／秒） */
  x: number;
  y: number;
  z: number;
  /** 陣風 0～1 */
  gust: number;
}

/** 一個點附近最多幾節身體（蹲著、抱膝時很多節擠在一起） */
const NEAR = 14;
/** 碰到以後往外彈的速度去掉幾成 */
const SOAK = 0.9;
/** 布碰布：一小步最多推開幾格 */
const SHOVE = 0.025;
const STAY = [0, 0, 0] as const;
/** 拉到原來的幾倍算夾住了 */
const STUCK = 1.3;

export class Solver {
  readonly n: number;
  readonly x: Float32Array;
  /** 每個點朝外的方向 */
  readonly normal: Float32Array;
  readonly tris: Uint32Array;
  /** 每一件從第幾個點開始 */
  readonly starts: number[] = [];
  readonly length: Float32Array;
  readonly edges: Uint32Array;
  wind: Wind = { x: 0, y: 0, z: 0, gust: 0 };
  gravity = GRAVITY;
  /** 家具離原位多遠（1＝在 `Block.from`、0＝放好了）：坐下以後才推過來，布才會留在椅面上 */
  slide = 0;
  /** 剛穿上的時候：外面那層就算陷在裡面很深，也推到外面來 */
  sorting = false;
  private slid = this.slide;
  time = 0;
  /** 0～1：要它靜下來的時候慢慢加大，晃動很快就停 */
  calm = 0;
  /** 這個畫面動得最快的點（公分／秒，去掉最快的一小撮） */
  speed = Number.POSITIVE_INFINITY;

  private readonly prev: Float32Array;
  private readonly v: Float32Array;
  private readonly force: Float32Array;
  private readonly w: Float32Array;
  private readonly layer: Float32Array;
  private readonly pad: Float32Array;
  private readonly fat: Float32Array;
  private readonly mass: Float32Array;
  private readonly rub: Float32Array;
  private readonly damp: Float32Array;
  /** 四種彈簧接在一起：先長度、再摺線、再彎曲、再長彎曲 */
  private readonly links: Uint32Array;
  private readonly rest: Float32Array;
  private readonly soft: Float32Array;
  /** 前面幾條是兩邊都管的（拉長、壓短都修正） */
  private readonly both: number;
  private readonly nearStart: Uint32Array;
  private readonly nearList: Uint32Array;
  private readonly step: number;
  private readonly substeps: number;
  private readonly movers: readonly Mover[];
  /** 不會動的家具；換家具時直接換掉 */
  blocks: readonly Block[];
  private readonly floor: number | null;
  private readonly self: boolean;
  /** 骨頭：上一個畫面、這個畫面、目前這一小步與上一小步的矩陣（12 個數） */
  private readonly poseA: Pose;
  private readonly poseB: Pose;
  private readonly mat: Float64Array;
  private readonly was: Float64Array;
  private readonly close: Uint8Array;
  private readonly closeCount: Uint8Array;
  private pairs = new Uint32Array(1 << 14);
  private pairCount = 0;
  private readonly stuck: Uint8Array;
  private readonly heads: Int32Array;
  private readonly nextIn: Int32Array;
  private pins: Pin[] = [];
  private readonly grabs = new Map<
    string,
    { list: { i: number; d: [number, number, number]; k: number }[]; to: [number, number, number] }
  >();
  private posed = false;
  /** 每個點貼著哪一肢（一開始最近的） */
  private readonly home: Int8Array;

  constructor(parts: readonly Part[], o: SolverOptions) {
    this.step = o.step;
    this.substeps = o.substeps ?? 12;
    this.movers = o.movers ?? [];
    this.blocks = o.blocks ?? [];
    this.floor = o.floor === undefined ? 0 : o.floor;
    this.self = o.self ?? true;
    const total = parts.reduce((s, p) => s + p.cloth.rest.length / 3, 0);
    this.n = total;
    this.x = new Float32Array(total * 3);
    this.prev = new Float32Array(total * 3);
    this.v = new Float32Array(total * 3);
    this.force = new Float32Array(total * 3);
    this.normal = new Float32Array(total * 3);
    this.w = new Float32Array(total);
    this.layer = new Float32Array(total);
    this.pad = new Float32Array(total);
    this.fat = new Float32Array(total);
    this.mass = new Float32Array(total);
    this.rub = new Float32Array(total);
    this.damp = new Float32Array(total);
    const tris: number[] = [];
    const edge: number[] = [];
    const len: number[] = [];
    const groups: { ij: number[]; rest: number[]; soft: number[] }[] = [0, 1, 2, 3].map(() => ({
      ij: [],
      rest: [],
      soft: [],
    }));
    const cell = o.step * o.step;
    let from = 0;
    for (const p of parts) {
      const c = p.cloth;
      const n = c.rest.length / 3;
      this.starts.push(from);
      this.x.set(c.rest, from * 3);
      for (let i = 0; i < n; i++) {
        const m = Math.max(0.35, c.area[i]! / cell) * p.fabric.weight;
        this.mass[from + i] = m;
        this.w[from + i] = 1 / m;
        const layer = typeof p.layer !== 'function' ? (p.layer ?? 0) : p.layer(i);
        this.layer[from + i] = layer;
        this.pad[from + i] = (p.thick ?? 0.35) + layer * 0.45;
        this.fat[from + i] = this.gap * (p.gap ?? 1);
        this.rub[from + i] = p.fabric.friction;
        this.damp[from + i] = p.fabric.damp;
      }
      for (const t of c.tris) tris.push(t + from);
      for (const i of c.edges) edge.push(i + from);
      for (const v of c.length) len.push(v);
      const { stretch, shear, stiff } = p.fabric;
      const push = (
        k: 0 | 1 | 2 | 3,
        ij: Uint32Array,
        rest: Float32Array,
        soft: (e: number) => number,
      ) => {
        const g = groups[k]!;
        for (let e = 0; e < rest.length; e++) {
          g.ij.push(ij[e * 2]! + from, ij[e * 2 + 1]! + from);
          g.rest.push(rest[e]!);
          g.soft.push(soft(e));
        }
      };
      /*
       * 軟的程度：0＝每一小步完全修正，1＝修正約三分之二，10＝約六分之一（相對於一格棉布的重量、每秒 720 小步）。
       * 順著布紋幾乎拉不開；斜的方向照布料；彎曲用等比的刻度，絲和皮革差幾百倍。
       */
      const unit = 1 / 720 ** 2;
      const along = 1e-3 + stretch * stretch * 2.4;
      const slant = along + shear * shear * 16;
      push(0, c.edges, c.length, (e) => (along + (slant - along) * c.bias[e]!) * unit);
      push(1, c.folds, c.foldLength, () => 6 * unit);
      const bend = 1500 * 0.0022 ** stiff * unit;
      const { stiff: more } = p;
      push(2, c.bends, c.bendLength, (e) =>
        more
          ? 1500 *
            0.0022 ** Math.max(stiff, Math.min(more(c.bends[e * 2]!), more(c.bends[e * 2 + 1]!))) *
            unit
          : bend,
      );
      if (stiff > 0.05) {
        const long = 2600 * 0.0022 ** stiff * unit;
        push(3, c.longs, c.longLength, () => long);
      }
      from += n;
    }
    this.tris = new Uint32Array(tris);
    this.edges = new Uint32Array(edge);
    this.length = new Float32Array(len);
    this.links = new Uint32Array(groups.flatMap((g) => g.ij));
    this.rest = new Float32Array(groups.flatMap((g) => g.rest));
    this.soft = new Float32Array(groups.flatMap((g) => g.soft));
    this.both = groups[0]!.rest.length + groups[1]!.rest.length;
    this.prev.set(this.x);

    /* 相連的點不算布碰布 */
    const deg = new Uint32Array(total + 1);
    const joined = [...edge, ...groups[2]!.ij, ...groups[1]!.ij];
    for (const i of joined) deg[i + 1]!++;
    for (let i = 0; i < total; i++) deg[i + 1]! += deg[i]!;
    this.nearStart = deg;
    this.nearList = new Uint32Array(joined.length);
    const fill = deg.slice();
    for (let e = 0; e < joined.length; e += 2) {
      this.nearList[fill[joined[e]!]!++] = joined[e + 1]!;
      this.nearList[fill[joined[e + 1]!]!++] = joined[e]!;
    }
    const bones = o.bones ?? 0;
    this.poseA = new Float32Array(bones * POSE_SIZE);
    this.poseB = new Float32Array(bones * POSE_SIZE);
    this.mat = new Float64Array(bones * 12);
    this.was = new Float64Array(bones * 12);
    this.close = new Uint8Array(total * NEAR);
    this.closeCount = new Uint8Array(total);
    this.heads = new Int32Array(1 << 15);
    this.nextIn = new Int32Array(total);
    this.home = new Int8Array(total);
    this.stuck = new Uint8Array(total);

    this.setPins(
      parts.flatMap((p, k) => (p.pins ?? []).map((v) => ({ ...v, i: v.i + this.starts[k]! }))),
    );
    this.normals();
  }

  /* ---------- 釘住、拖著 ---------- */

  setPins(pins: readonly Pin[]): void {
    for (const p of this.pins) this.w[p.i] = 1 / this.mass[p.i]!;
    this.pins = [...pins];
    for (const p of this.pins) if (p.hold >= 1) this.w[p.i] = 0;
  }
  /** 抓住一個點附近的布；reach＝多大一把（公分） */
  grab(id: string, i: number, reach = this.step * 2.2): void {
    const [x, y, z] = [this.x[i * 3]!, this.x[i * 3 + 1]!, this.x[i * 3 + 2]!];
    const list: { i: number; d: [number, number, number]; k: number }[] = [];
    /* 沿著布找過去，不會抓到後面那一層 */
    const seen = new Set([i]);
    const queue = [i];
    for (let q = 0; q < queue.length; q++) {
      const j = queue[q]!;
      const d: [number, number, number] = [
        this.x[j * 3]! - x,
        this.x[j * 3 + 1]! - y,
        this.x[j * 3 + 2]! - z,
      ];
      const far = Math.hypot(...d);
      if (far > reach) continue;
      list.push({ i: j, d, k: 1 - (far / reach) * 0.6 });
      for (let e = this.nearStart[j]!; e < this.nearStart[j + 1]!; e++) {
        const m = this.nearList[e]!;
        if (!seen.has(m)) {
          seen.add(m);
          queue.push(m);
        }
      }
    }
    this.grabs.set(id, { list, to: [x, y, z] });
  }
  drag(id: string, to: readonly [number, number, number]): void {
    const g = this.grabs.get(id);
    if (g) g.to = [...to];
  }
  release(id?: string): void {
    if (id === undefined) this.grabs.clear();
    else this.grabs.delete(id);
  }
  /** 抓著的點：編號、第幾個點、拉到哪裡 */
  held(): { id: string; i: number; to: [number, number, number] }[] {
    return [...this.grabs].map(([id, g]) => ({ id, i: g.list[0]!.i, to: g.to }));
  }

  /* ---------- 身體 ---------- */

  /** 這個畫面結束時身體在哪裡 */
  setPose(p: Pose): void {
    this.poseA.set(this.posed ? this.poseB : p);
    this.poseB.set(p);
    if (!this.posed) {
      this.matrices(1);
      this.was.set(this.mat);
      this.posed = true;
      this.settleHome();
    }
  }
  private settleHome(): void {
    const { movers, x, n, home, mat: m } = this;
    const out = [0, 0, 0, 0];
    const near = new Float32Array(n).fill(Infinity);
    for (const { shape, bone, limb = 0 } of movers) {
      const q = bone * 12;
      const g2 = m[q]! ** 2 + m[q + 4]! ** 2 + m[q + 8]! ** 2;
      for (let i = 0; i < n; i++) {
        const dx = x[i * 3]! - m[q + 3]!;
        const dy = x[i * 3 + 1]! - m[q + 7]!;
        const dz = x[i * 3 + 2]! - m[q + 11]!;
        const at = (k: number) => (m[q + k]! * dx + m[q + 4 + k]! * dy + m[q + 8 + k]! * dz) / g2;
        if (!latheDistance(shape, at(0), at(1), at(2), out) || out[0]! >= near[i]!) continue;
        near[i] = out[0]!;
        home[i] = limb;
      }
    }
  }
  private matrices(t: number): void {
    const { poseA: a, poseB: b, mat: m } = this;
    for (let k = 0; k * POSE_SIZE < a.length; k++) {
      const o = k * POSE_SIZE;
      const s = 1 - t;
      const flip =
        a[o]! * b[o]! + a[o + 1]! * b[o + 1]! + a[o + 2]! * b[o + 2]! + a[o + 3]! * b[o + 3]! < 0
          ? -t
          : t;
      let x = a[o]! * s + b[o]! * flip;
      let y = a[o + 1]! * s + b[o + 1]! * flip;
      let z = a[o + 2]! * s + b[o + 2]! * flip;
      let w = a[o + 3]! * s + b[o + 3]! * flip;
      const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1);
      x *= l;
      y *= l;
      z *= l;
      w *= l;
      const g = a[o + 7]! * s + b[o + 7]! * t;
      const q = k * 12;
      m[q] = (1 - 2 * (y * y + z * z)) * g;
      m[q + 1] = 2 * (x * y - z * w) * g;
      m[q + 2] = 2 * (x * z + y * w) * g;
      m[q + 3] = a[o + 4]! * s + b[o + 4]! * t;
      m[q + 4] = 2 * (x * y + z * w) * g;
      m[q + 5] = (1 - 2 * (x * x + z * z)) * g;
      m[q + 6] = 2 * (y * z - x * w) * g;
      m[q + 7] = a[o + 5]! * s + b[o + 5]! * t;
      m[q + 8] = 2 * (x * z - y * w) * g;
      m[q + 9] = 2 * (y * z + x * w) * g;
      m[q + 10] = (1 - 2 * (x * x + y * y)) * g;
      m[q + 11] = a[o + 6]! * s + b[o + 6]! * t;
    }
  }
  /** 每個點附近有哪幾節身體 */
  private nearby(): void {
    const { movers, x, n, close, closeCount, home } = this;
    closeCount.fill(0);
    /* 自己那一肢排在前面 */
    for (const own of [true, false])
      movers.forEach((mv, id) => {
        const limb = mv.limb ?? 0;
        const o = mv.bone * POSE_SIZE;
        const q = mv.bone * 12;
        const c = mv.shape.centre;
        const m = this.mat;
        const cx = m[q]! * c[0] + m[q + 1]! * c[1] + m[q + 2]! * c[2] + m[q + 3]!;
        const cy = m[q + 4]! * c[0] + m[q + 5]! * c[1] + m[q + 6]! * c[2] + m[q + 7]!;
        const cz = m[q + 8]! * c[0] + m[q + 9]! * c[1] + m[q + 10]! * c[2] + m[q + 11]!;
        const move = Math.hypot(
          this.poseB[o + 4]! - this.poseA[o + 4]!,
          this.poseB[o + 5]! - this.poseA[o + 5]!,
          this.poseB[o + 6]! - this.poseA[o + 6]!,
        );
        const r = mv.shape.radius * this.poseB[o + 7]! + 5 + move * 1.5;
        const rr = r * r;
        for (let i = 0; i < n; i++) {
          if ((home[i] === limb) !== own) continue;
          const dx = x[i * 3]! - cx;
          const dy = x[i * 3 + 1]! - cy;
          const dz = x[i * 3 + 2]! - cz;
          if (dx * dx + dy * dy + dz * dz < rr && closeCount[i]! < NEAR)
            close[i * NEAR + closeCount[i]!++] = id;
        }
      });
  }

  /* ---------- 一個畫面 ---------- */

  advance(dt = 1 / 60): void {
    const { n, x, prev, v, force, w, substeps } = this;
    const h = dt / substeps;
    this.normals();
    this.blow(dt);
    this.matrices(0);
    this.nearby();
    if (this.self) this.findPairs();
    const most = (this.step * 0.75) / h;
    for (let s = 1; s <= substeps; s++) {
      this.was.set(this.mat);
      this.matrices(s / substeps);
      const g = this.gravity * h;
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        prev[k] = x[k]!;
        prev[k + 1] = x[k + 1]!;
        prev[k + 2] = x[k + 2]!;
        if (w[i] === 0) continue;
        v[k]! += force[k]! * h;
        v[k + 1]! += force[k + 1]! * h - g;
        v[k + 2]! += force[k + 2]! * h;
        x[k]! += v[k]! * h;
        x[k + 1]! += v[k + 1]! * h;
        x[k + 2]! += v[k + 2]! * h;
      }
      this.hold();
      this.springs(h);
      if (this.self) this.apart();
      const went = (this.slide - this.slid) / substeps;
      this.collide(this.slid + went * s, went);
      const inv = 1 / h;
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        const f = Math.max(0, 1 - (this.damp[i]! + this.calm * 40) * h);
        let vx = (x[k]! - prev[k]!) * inv * f;
        let vy = (x[k + 1]! - prev[k + 1]!) * inv * f;
        let vz = (x[k + 2]! - prev[k + 2]!) * inv * f;
        const l = Math.sqrt(vx * vx + vy * vy + vz * vz);
        if (l > most) {
          const c = most / l;
          vx *= c;
          vy *= c;
          vz *= c;
        }
        v[k] = vx;
        v[k + 1] = vy;
        v[k + 2] = vz;
      }
      if (s % 3 === 0) this.smooth();
    }
    this.slid = this.slide;
    this.time += dt;
    this.measure();
  }
  /** 布裡面的摩擦：相鄰的點速度互相靠近，抖動很快就停、整片的擺動不受影響 */
  private smooth(): void {
    const { v, w, edges } = this;
    const f = 0.2 + this.calm * 0.25;
    for (let e = 0; e < edges.length; e += 2) {
      const i = edges[e]!;
      const j = edges[e + 1]!;
      const sum = w[i]! + w[j]!;
      if (sum === 0) continue;
      const a = i * 3;
      const b = j * 3;
      const ki = (w[i]! / sum) * f;
      const kj = (w[j]! / sum) * f;
      for (let c = 0; c < 3; c++) {
        const d = v[b + c]! - v[a + c]!;
        v[a + c]! += d * ki;
        v[b + c]! -= d * kj;
      }
    }
  }
  /** 靜下來了沒：取第 98 百分位的速度 */
  private measure(): void {
    const { n, v } = this;
    const bins = new Uint32Array(64);
    for (let i = 0; i < n; i++) {
      const s = Math.hypot(v[i * 3]!, v[i * 3 + 1]!, v[i * 3 + 2]!);
      bins[Math.min(63, Math.floor(s))]!++;
    }
    let left = n * 0.02;
    let k = 63;
    while (k > 0 && left - bins[k]! >= 0) left -= bins[k--]!;
    this.speed = n ? k : 0;
  }
  private hold(): void {
    const { x, mat: m } = this;
    for (const p of this.pins) {
      let [a, b, c] = p.at;
      if (p.bone >= 0) {
        const q = p.bone * 12;
        [a, b, c] = [
          m[q]! * a + m[q + 1]! * b + m[q + 2]! * c + m[q + 3]!,
          m[q + 4]! * a + m[q + 5]! * b + m[q + 6]! * c + m[q + 7]!,
          m[q + 8]! * a + m[q + 9]! * b + m[q + 10]! * c + m[q + 11]!,
        ];
      }
      const k = p.i * 3;
      x[k]! += (a - x[k]!) * p.hold;
      x[k + 1]! += (b - x[k + 1]!) * p.hold;
      x[k + 2]! += (c - x[k + 2]!) * p.hold;
    }
    /* 拖：一步最多走一點，布才跟得上 */
    const most = this.step * 0.22;
    for (const { list, to } of this.grabs.values())
      for (const { i, d, k: f } of list) {
        if (this.w[i] === 0) continue;
        const k = i * 3;
        const dx = to[0] + d[0] - x[k]!;
        const dy = to[1] + d[1] - x[k + 1]!;
        const dz = to[2] + d[2] - x[k + 2]!;
        const l = Math.hypot(dx, dy, dz);
        const t = Math.min(0.3 * f, most / (l || 1));
        x[k]! += dx * t;
        x[k + 1]! += dy * t;
        x[k + 2]! += dz * t;
      }
  }
  private springs(h: number): void {
    const { x, w, links, rest, soft } = this;
    const ih2 = 1 / (h * h);
    const total = rest.length;
    /* 彎曲只在被壓短時推開：拉長的事由布紋管 */
    const first = this.both;
    for (let e = 0; e < total; e++) {
      const i = links[e * 2]!;
      const j = links[e * 2 + 1]!;
      const wi = w[i]!;
      const wj = w[j]!;
      const sum = wi + wj;
      if (sum === 0) continue;
      const a = i * 3;
      const b = j * 3;
      const dx = x[a]! - x[b]!;
      const dy = x[a + 1]! - x[b + 1]!;
      const dz = x[a + 2]! - x[b + 2]!;
      const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const c = l - rest[e]!;
      if (l < 1e-6 || (e >= first && c > 0)) continue;
      const k = c / ((sum + soft[e]! * ih2) * l);
      x[a]! -= dx * k * wi;
      x[a + 1]! -= dy * k * wi;
      x[a + 2]! -= dz * k * wi;
      x[b]! += dx * k * wj;
      x[b + 1]! += dy * k * wj;
      x[b + 2]! += dz * k * wj;
    }
  }

  /* ---------- 布碰布 ---------- */

  private get gap(): number {
    return this.step * 0.86;
  }
  /** 被拉得太長的點：多半是夾住了，先不管布碰布，讓它滑出來，不然會越擠越緊 */
  private findStuck(): void {
    const { x, links, rest, stuck, both } = this;
    stuck.fill(0);
    for (let e = 0; e < both; e++) {
      const i = links[e * 2]!;
      const j = links[e * 2 + 1]!;
      const a = i * 3;
      const b = j * 3;
      const l = Math.hypot(x[a]! - x[b]!, x[a + 1]! - x[b + 1]!, x[a + 2]! - x[b + 2]!);
      if (l < rest[e]! * STUCK) continue;
      stuck[i] = 1;
      stuck[j] = 1;
    }
  }
  private findPairs(): void {
    const { n, x, heads, nextIn, nearStart, nearList, w, stuck, layer } = this;
    this.findStuck();
    const reach = this.gap * (this.sorting ? 3 : 1.35);
    const r2 = reach * reach;
    const far2 = this.sorting ? (this.gap * 1.35) ** 2 : 0;
    const inv = 1 / reach;
    const mask = heads.length - 1;
    heads.fill(-1);
    const hash = (a: number, b: number, c: number) =>
      ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & mask;
    let count = 0;
    for (let i = 0; i < n; i++) {
      if (stuck[i]) continue;
      const px = x[i * 3]!;
      const py = x[i * 3 + 1]!;
      const pz = x[i * 3 + 2]!;
      const cx = Math.floor(px * inv);
      const cy = Math.floor(py * inv);
      const cz = Math.floor(pz * inv);
      for (let a = cx - 1; a <= cx + 1; a++)
        for (let b = cy - 1; b <= cy + 1; b++)
          for (let c = cz - 1; c <= cz + 1; c++) {
            for (let j = heads[hash(a, b, c)]!; j >= 0; j = nextIn[j]!) {
              const dx = x[j * 3]! - px;
              const dy = x[j * 3 + 1]! - py;
              const dz = x[j * 3 + 2]! - pz;
              if (dx * dx + dy * dy + dz * dz > r2) continue;
              /* 雜湊撞在一起的格子會重複找到 */
              if (
                Math.floor(x[j * 3]! * inv) !== a ||
                Math.floor(x[j * 3 + 1]! * inv) !== b ||
                Math.floor(x[j * 3 + 2]! * inv) !== c
              )
                continue;
              if (w[i] === 0 && w[j] === 0) continue;
              /* 理順的時候看得比較遠，但同一層的還是只管旁邊的 */
              if (
                far2 > 0 &&
                dx * dx + dy * dy + dz * dz > far2 &&
                Math.abs(layer[i]! - layer[j]!) < 0.6
              )
                continue;
              let linked = false;
              for (let e = nearStart[i]!; e < nearStart[i + 1]!; e++)
                if (nearList[e] === j) {
                  linked = true;
                  break;
                }
              if (linked) continue;
              if (count * 2 + 2 > this.pairs.length) {
                const more = new Uint32Array(this.pairs.length * 2);
                more.set(this.pairs);
                this.pairs = more;
              }
              this.pairs[count * 2] = i;
              this.pairs[count * 2 + 1] = j;
              count++;
            }
          }
      const k = hash(cx, cy, cz);
      nextIn[i] = heads[k]!;
      heads[k] = i;
    }
    this.pairCount = count;
  }
  private apart(): void {
    const { x, w, prev, pairs, pairCount, layer, normal, rub, fat } = this;
    const deep = this.sorting ? 3 : 1;
    const most = (this.gap * deep) ** 2 * 1.8;
    const sheet = this.step * 0.5;
    /* 一小步最多推開一點：疊得很深時慢慢分開，不會炸開 */
    const shove = this.step * SHOVE;
    for (let e = 0; e < pairCount; e++) {
      let i = pairs[e * 2]!;
      let j = pairs[e * 2 + 1]!;
      let a = i * 3;
      let b = j * 3;
      let dx = x[a]! - x[b]!;
      let dy = x[a + 1]! - x[b + 1]!;
      let dz = x[a + 2]! - x[b + 2]!;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > most) continue;
      const gap = Math.min(fat[i]!, fat[j]!);
      const g2 = gap * gap;
      const wi = w[i]!;
      const wj = w[j]!;
      const sum = wi + wj;
      if (sum === 0) continue;
      let px = 0;
      let py = 0;
      let pz = 0;
      const diff = layer[i]! - layer[j]!;
      const alike =
        normal[a]! * normal[b]! + normal[a + 1]! * normal[b + 1]! + normal[a + 2]! * normal[b + 2]!;
      if (Math.abs(diff) > 0.25 && (alike > 0.1 || deep > 1)) {
        /* 一個在前片、一個在後片（身側、袖子的邊）：分不出誰在外面，先不管 */
        if (alike <= 0.1) continue;
        /* 不同層：外面那層要在裡面那層的外側 */
        if (diff < 0) {
          [i, j, a, b] = [j, i, b, a];
          dx = -dx;
          dy = -dy;
          dz = -dz;
        }
        const s = dx * normal[b]! + dy * normal[b + 1]! + dz * normal[b + 2]!;
        if (s >= sheet || s < -gap * deep) continue;
        const push = Math.min((sheet - s) * 0.5, shove);
        px = normal[b]! * push;
        py = normal[b + 1]! * push;
        pz = normal[b + 2]! * push;
      } else {
        if (d2 >= g2 || d2 < 1e-9) continue;
        const l = Math.sqrt(d2);
        const push = Math.min(gap - l, shove) / l;
        px = dx * push;
        py = dy * push;
        pz = dz * push;
      }
      const ki = w[i]! / sum;
      const kj = w[j]! / sum;
      x[a]! += px * ki;
      x[a + 1]! += py * ki;
      x[a + 2]! += pz * ki;
      x[b]! -= px * kj;
      x[b + 1]! -= py * kj;
      x[b + 2]! -= pz * kj;
      /* 布和布磨在一起：這一小步的相對移動減掉一些 */
      let vx = x[a]! - prev[a]! - x[b]! + prev[b]!;
      let vy = x[a + 1]! - prev[a + 1]! - x[b + 1]! + prev[b + 1]!;
      let vz = x[a + 2]! - prev[a + 2]! - x[b + 2]! + prev[b + 2]!;
      const f = Math.min(0.5, (rub[i]! + rub[j]!) * 0.25);
      vx *= f;
      vy *= f;
      vz *= f;
      x[a]! -= vx * ki;
      x[a + 1]! -= vy * ki;
      x[a + 2]! -= vz * ki;
      x[b]! += vx * kj;
      x[b + 1]! += vy * kj;
      x[b + 2]! += vz * kj;
    }
  }

  /* ---------- 碰到身體、家具、地板 ---------- */

  /** off＝家具現在離原位多遠、went＝這一小步走了多少 */
  private collide(off: number, went: number): void {
    const { n, x, w, pad, rub, movers, mat: m, was, close, closeCount, blocks, floor } = this;
    for (let i = 0; i < n; i++) {
      if (w[i] === 0) continue;
      const k = i * 3;
      const thick = pad[i]!;
      const count = closeCount[i]!;
      /* 第一個碰到的方向；從對面夾過來的就不管，不然布會被兩邊推來推去、一路擠走 */
      let fx = 0;
      let fy = 0;
      let fz = 0;
      let first = 0;
      for (let c = 0; c < count; c++) {
        const mv = movers[close[i * NEAR + c]!]!;
        const s = mv.shape;
        const q = mv.bone * 12;
        const dx = x[k]! - m[q + 3]!;
        const dy = x[k + 1]! - m[q + 7]!;
        const dz = x[k + 2]! - m[q + 11]!;
        /* 矩陣有乘大小：除以大小的平方就是反過來 */
        const g2 = m[q]! * m[q]! + m[q + 4]! * m[q + 4]! + m[q + 8]! * m[q + 8]!;
        const lx = (m[q]! * dx + m[q + 4]! * dy + m[q + 8]! * dz) / g2;
        const ly = (m[q + 1]! * dx + m[q + 5]! * dy + m[q + 9]! * dz) / g2;
        const lz = (m[q + 2]! * dx + m[q + 6]! * dy + m[q + 10]! * dz) / g2;
        const f = ((s.axis === 1 ? ly : lz) - s.from) / s.gap;
        if (f < 0 || f > s.count - 1) continue;
        const cell = Math.min(s.count - 2, f | 0);
        const t = f - cell;
        const r = s.rows;
        const a = cell * 4;
        const rw = r[a]! + (r[a + 4]! - r[a]!) * t;
        const rh = r[a + 1]! + (r[a + 5]! - r[a + 1]!) * t;
        const bx = lx - (r[a + 2]! + (r[a + 6]! - r[a + 2]!) * t);
        const cz = (s.axis === 1 ? lz : ly) - (r[a + 3]! + (r[a + 7]! - r[a + 3]!) * t);
        const gx = bx / (rw * rw);
        const gz = cz / (rh * rh);
        const rho2 = bx * gx + cz * gz;
        const size = Math.sqrt(g2);
        const lim = 1 + (thick * 1.8) / (size * Math.min(rw, rh));
        if (rho2 > lim * lim) continue;
        const rho = Math.max(1e-3, Math.sqrt(rho2));
        const ga =
          -(
            gx * (r[a + 6]! - r[a + 2]!) +
            gz * (r[a + 7]! - r[a + 3]!) +
            (bx * gx * (r[a + 4]! - r[a]!)) / rw +
            (cz * gz * (r[a + 5]! - r[a + 1]!)) / rh
          ) / s.gap;
        const len = Math.sqrt(gx * gx + gz * gz + ga * ga) || 1e-6;
        /* 剛好在中軸上時沒有方向，算出來會是無限深：最深就是半徑 */
        const depth = Math.min(
          thick - (((rho - 1) * rho) / len) * size,
          thick + Math.min(rw, rh) * size,
        );
        if (depth <= 0) continue;
        const ax = gx / len;
        const ay = (s.axis === 1 ? ga : gz) / len;
        const az = (s.axis === 1 ? gz : ga) / len;
        const nx = (m[q]! * ax + m[q + 1]! * ay + m[q + 2]! * az) / size;
        const ny = (m[q + 4]! * ax + m[q + 5]! * ay + m[q + 6]! * az) / size;
        const nz = (m[q + 8]! * ax + m[q + 9]! * ay + m[q + 10]! * az) / size;
        const limb = mv.limb ?? 0;
        if (limb !== first && fx * nx + fy * ny + fz * nz < -0.2) continue;
        if (fx === 0 && fy === 0 && fz === 0) {
          first = limb;
          fx = nx;
          fy = ny;
          fz = nz;
        }
        x[k]! += nx * depth;
        x[k + 1]! += ny * depth;
        x[k + 2]! += nz * depth;
        /* 身體的這一點這一小步移動了多少；布跟著它走 */
        const ox =
          x[k]! - nx * depth - (was[q]! * lx + was[q + 1]! * ly + was[q + 2]! * lz + was[q + 3]!);
        const oy =
          x[k + 1]! -
          ny * depth -
          (was[q + 4]! * lx + was[q + 5]! * ly + was[q + 6]! * lz + was[q + 7]!);
        const oz =
          x[k + 2]! -
          nz * depth -
          (was[q + 8]! * lx + was[q + 9]! * ly + was[q + 10]! * lz + was[q + 11]!);
        this.rubOff(k, nx, ny, nz, ox, oy, oz, depth * rub[i]!);
      }
      for (const b of blocks) {
        const fr = b.from ?? STAY;
        const px = x[k]! - fr[0] * off;
        const py = x[k + 1]! - fr[1] * off;
        const pz = x[k + 2]! - fr[2] * off;
        if (
          px < b.low[0] - thick ||
          px > b.high[0] + thick ||
          py < b.low[1] - thick ||
          py > b.high[1] + thick ||
          pz < b.low[2] - thick ||
          pz > b.high[2] + thick
        )
          continue;
        let far = -Infinity;
        let at = 0;
        const p = b.planes;
        for (let e = 0; e < p.length; e += 4) {
          const d = p[e]! * px + p[e + 1]! * py + p[e + 2]! * pz - p[e + 3]!;
          if (d > far) {
            far = d;
            at = e;
            if (d > thick) break;
          }
        }
        const depth = thick - far;
        if (depth <= 0 || fx * p[at]! + fy * p[at + 1]! + fz * p[at + 2]! < -0.2) continue;
        x[k]! += p[at]! * depth;
        x[k + 1]! += p[at + 1]! * depth;
        x[k + 2]! += p[at + 2]! * depth;
        const rough = depth * rub[i]! * 2.2;
        this.rubOff(
          k,
          p[at]!,
          p[at + 1]!,
          p[at + 2]!,
          fr[0] * went,
          fr[1] * went,
          fr[2] * went,
          rough,
        );
      }
      if (floor !== null && x[k + 1]! < floor + (fy < -0.2 ? 0.05 : thick)) {
        const to = floor + (fy < -0.2 ? 0.05 : thick);
        const depth = to - x[k + 1]!;
        x[k + 1] = to;
        this.rubOff(k, 0, 1, 0, 0, 0, 0, depth * rub[i]! * 2.5 + 0.004);
      }
    }
  }
  /** 沿著表面滑的部分減掉（最多減 most） */
  private rubOff(
    k: number,
    nx: number,
    ny: number,
    nz: number,
    mx: number,
    my: number,
    mz: number,
    most: number,
  ): void {
    const { x, prev } = this;
    let dx = x[k]! - prev[k]! - mx;
    let dy = x[k + 1]! - prev[k + 1]! - my;
    let dz = x[k + 2]! - prev[k + 2]! - mz;
    const d = dx * nx + dy * ny + dz * nz;
    if (d > 0) {
      prev[k]! += nx * d * SOAK;
      prev[k + 1]! += ny * d * SOAK;
      prev[k + 2]! += nz * d * SOAK;
    }
    dx -= nx * d;
    dy -= ny * d;
    dz -= nz * d;
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (l < 1e-9) return;
    const t = Math.min(1, most / l);
    x[k]! -= dx * t;
    x[k + 1]! -= dy * t;
    x[k + 2]! -= dz * t;
  }

  /* ---------- 風、法線 ---------- */

  private blow(_dt: number): void {
    const { tris, x, v, force, w, wind, time } = this;
    force.fill(0);
    const k = 0.0011;
    const { gust } = wind;
    for (let t = 0; t < tris.length; t += 3) {
      const a = tris[t]! * 3;
      const b = tris[t + 1]! * 3;
      const c = tris[t + 2]! * 3;
      const ux = x[b]! - x[a]!;
      const uy = x[b + 1]! - x[a + 1]!;
      const uz = x[b + 2]! - x[a + 2]!;
      const vx = x[c]! - x[a]!;
      const vy = x[c + 1]! - x[a + 1]!;
      const vz = x[c + 2]! - x[a + 2]!;
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-6) continue;
      let g = 1;
      if (gust > 0) {
        const p = x[a]! * 0.021 + x[a + 1]! * 0.013 + x[a + 2]! * 0.017;
        g =
          1 +
          gust *
            (0.55 * Math.sin(time * 2.3 + p) +
              0.35 * Math.sin(time * 5.1 - p * 1.7) +
              0.25 * Math.sin(time * 9.7 + p * 2.9));
      }
      const rx = wind.x * g - (v[a]! + v[b]! + v[c]!) / 3;
      const ry = wind.y * g - (v[a + 1]! + v[b + 1]! + v[c + 1]!) / 3;
      const rz = wind.z * g - (v[a + 2]! + v[b + 2]! + v[c + 2]!) / 3;
      const d = (rx * nx + ry * ny + rz * nz) / l;
      /* 迎著風的面積 × 風速的平方 */
      const f = Math.max(-9000, Math.min(9000, d * Math.abs(d) * k + d * 0.6));
      for (const i of [a, b, c]) {
        const m = w[i / 3]! * 0.45;
        force[i]! += (nx / l) * f * m;
        force[i + 1]! += (ny / l) * f * m;
        force[i + 2]! += (nz / l) * f * m;
      }
    }
  }
  private normals(): void {
    computeNormals(this.x, this.tris, this.normal);
  }
}

export function computeNormals(x: Float32Array, tris: Uint32Array, out: Float32Array): void {
  out.fill(0);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t]! * 3;
    const b = tris[t + 1]! * 3;
    const c = tris[t + 2]! * 3;
    const ux = x[b]! - x[a]!;
    const uy = x[b + 1]! - x[a + 1]!;
    const uz = x[b + 2]! - x[a + 2]!;
    const vx = x[c]! - x[a]!;
    const vy = x[c + 1]! - x[a + 1]!;
    const vz = x[c + 2]! - x[a + 2]!;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    out[a]! += nx;
    out[a + 1]! += ny;
    out[a + 2]! += nz;
    out[b]! += nx;
    out[b + 1]! += ny;
    out[b + 2]! += nz;
    out[c]! += nx;
    out[c + 1]! += ny;
    out[c + 2]! += nz;
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.sqrt(out[i]! ** 2 + out[i + 1]! ** 2 + out[i + 2]! ** 2) || 1;
    out[i]! /= l;
    out[i + 1]! /= l;
    out[i + 2]! /= l;
  }
}

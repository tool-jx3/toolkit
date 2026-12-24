/**
 * 頭髮與裙襬的晃動（規格 3.6）：把離身體遠的地方分成幾百個小塊，每塊一個質點，跟著原本的位置走、
 * 但是慢半拍、會往下垂、會被風吹；每個頂點照旁邊四個質點移動（在顯示卡上算）。
 *
 * 模型做好的時候就已經是「站著往下垂」的樣子，所以只加「身體歪了之後，重力方向差多少」。
 */
import {
  BufferAttribute,
  type BufferGeometry,
  DataTexture,
  FloatType,
  Matrix4,
  type Mesh,
  NearestFilter,
  RGBAFormat,
  SkinnedMesh,
  Vector3,
} from 'three';
import { nearest } from './daz/build';

/** 身體的一段：頭髮不可以穿進去 */
export interface Guard {
  a: Vector3;
  b: Vector3;
  r: number;
}
export interface SwayInput {
  mesh: Mesh;
  kind: 'hair' | 'wear';
}
export interface Room {
  /** 站好時身體表面的點（公尺，世界座標） */
  body: Float32Array;
  /** 頭的關節、頭頂的高度 */
  head: number;
  top: number;
}
const ramp = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const MOST = 420;
const LINKS = 6;

/** 每個頂點多自由（0＝黏在身上）。cm：離皮膚幾公分、高度 */
export function freedom(kind: SwayInput['kind'], away: number, y: number, room: Room): number {
  if (kind === 'wear') return ramp(2.5, 10, away);
  const down = (room.top - y) / Math.max(1, room.top - room.head);
  return Math.max(ramp(0.6, 1.5, down), 0.8 * ramp(6, 15, away)) * ramp(0, 1, away);
}

export interface Clusters {
  /** 質點的位置（公分）與多自由 */
  at: Float32Array;
  free: Float32Array;
  /** 離質點中心最近的頂點 */
  lead: Uint32Array;
  links: [number, number, number][];
}
/** 分成小塊：格子越來越大，直到不超過 MOST 塊 */
export function clusters(points: Float32Array, free: Float32Array, cell = 3.2): Clusters {
  const n = points.length / 3;
  let map = new Map<string, number[]>();
  for (let size = cell; ; size *= 1.2) {
    map = new Map();
    for (let i = 0; i < n; i++) {
      if (free[i]! < 0.01) continue;
      const key = [0, 1, 2].map((k) => Math.round(points[i * 3 + k]! / size)).join();
      const l = map.get(key);
      if (l) l.push(i);
      else map.set(key, [i]);
    }
    if (map.size <= MOST) break;
  }
  const rows = [...map.values()];
  const at = new Float32Array(rows.length * 3);
  const f = new Float32Array(rows.length);
  const lead = new Uint32Array(rows.length);
  rows.forEach((l, c) => {
    for (const i of l) {
      for (let k = 0; k < 3; k++) at[c * 3 + k]! += points[i * 3 + k]! / l.length;
      f[c]! += free[i]! / l.length;
    }
    let best = Number.POSITIVE_INFINITY;
    for (const i of l) {
      const d = [0, 1, 2].reduce((s, k) => s + (points[i * 3 + k]! - at[c * 3 + k]!) ** 2, 0);
      if (d < best) {
        best = d;
        lead[c] = i;
      }
    }
  });
  const links: Clusters['links'] = [];
  const seen = new Set<string>();
  for (let a = 0; a < rows.length; a++) {
    const near = rows
      .map((_, b): [number, number] => [
        Math.hypot(
          at[a * 3]! - at[b * 3]!,
          at[a * 3 + 1]! - at[b * 3 + 1]!,
          at[a * 3 + 2]! - at[b * 3 + 2]!,
        ),
        b,
      ])
      .filter(([d, b]) => b !== a && d < cell * 5)
      .sort((x, y) => x[0] - y[0])
      .slice(0, LINKS);
    for (const [d, b] of near) {
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      if (seen.has(key)) continue;
      seen.add(key);
      links.push([a, b, d]);
    }
  }
  return { at, free: f, lead, links };
}

interface Moving {
  mesh: Mesh;
  c: Clusters;
  /** 在模型自己的座標裡（沒有轉過骨頭） */
  home: Vector3[];
  /** 站好時的「上面」 */
  ups: Vector3[];
  /** 每個質點跟著哪幾根骨頭 */
  bones: [number, number][][];
  want: Vector3[];
  /** 身體歪了多少造成的重力差 */
  pull: Vector3[];
  x: Vector3[];
  last: Vector3[];
  map: DataTexture;
  geometry: BufferGeometry;
}
const m = new Matrix4();
const v = new Vector3();
const d = new Vector3();
const G = -9.81;

/** 站好時的點 → 現在在世界的哪裡（結果在 m） */
const matrixAt = (mesh: Mesh, bone: number | undefined): Matrix4 => {
  if (bone === undefined || !(mesh instanceof SkinnedMesh)) return m.copy(mesh.matrixWorld);
  const s = mesh.skeleton;
  return m
    .multiplyMatrices(s.bones[bone]!.matrixWorld, s.boneInverses[bone]!)
    .multiply(mesh.bindMatrix);
};

export class Sway {
  /** 0～1：越大越軟 */
  soft = 0.5;
  /** 風（公尺／秒²），往畫面右邊 */
  wind = 0;
  private readonly list: Moving[] = [];
  private time = 0;
  private fresh = true;

  /** 模型要停在原本的站姿。回傳要接上去的貼圖（沒有會晃的地方是 null） */
  add({ mesh, kind }: SwayInput, room: Room): DataTexture | null {
    const g = mesh.geometry;
    const n = g.attributes.position!.count;
    const points = new Float32Array(n * 3);
    mesh.updateMatrixWorld(true);
    for (let i = 0; i < n; i++)
      mesh
        .getVertexPosition(i, v)
        .applyMatrix4(mesh.matrixWorld)
        .multiplyScalar(100)
        .toArray(points, i * 3);
    const near = nearest(points, room.body);
    const free = new Float32Array(n);
    let any = 0;
    for (let i = 0; i < n; i++) {
      const b = near.at[i * 4]! * 3;
      const away = Math.hypot(
        points[i * 3]! - room.body[b]!,
        points[i * 3 + 1]! - room.body[b + 1]!,
        points[i * 3 + 2]! - room.body[b + 2]!,
      );
      free[i] = freedom(kind, away, points[i * 3 + 1]!, room);
      if (free[i]! > 0.1) any++;
    }
    if (any < Math.max(20, n * 0.01)) return null;
    const c = clusters(points, free);
    const count = c.free.length;
    const by = nearest(points, c.at, 8);
    const at = new Float32Array(n * 4);
    const weight = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const k = ramp(0, 0.12, free[i]!);
      for (let j = 0; j < 4; j++) {
        at[i * 4 + j] = by.at[i * 4 + j]!;
        weight[i * 4 + j] = by.weight[i * 4 + j]! * k;
      }
    }
    g.setAttribute('swayAt', new BufferAttribute(at, 4));
    g.setAttribute('swayBy', new BufferAttribute(weight, 4));
    const map = new DataTexture(new Float32Array(count * 4), count, 1, RGBAFormat, FloatType);
    map.minFilter = NearestFilter;
    map.magFilter = NearestFilter;
    map.needsUpdate = true;
    const home: Vector3[] = [];
    const ups: Vector3[] = [];
    const bones: Moving['bones'] = [];
    const skinIndex = g.attributes.skinIndex;
    const skinWeight = g.attributes.skinWeight;
    for (let i = 0; i < count; i++) {
      const l: [number, number][] = [];
      if (mesh instanceof SkinnedMesh && skinIndex && skinWeight)
        for (let k = 0; k < 4; k++) {
          const w = skinWeight.getComponent(c.lead[i]!, k);
          if (w > 0.02) l.push([skinIndex.getComponent(c.lead[i]!, k), w]);
        }
      const back = matrixAt(mesh, l[0]?.[0]).invert();
      home.push(
        new Vector3()
          .fromArray(c.at, i * 3)
          .divideScalar(100)
          .applyMatrix4(back),
      );
      ups.push(new Vector3(0, 1, 0).transformDirection(back));
      bones.push(l);
    }
    this.list.push({
      mesh,
      c,
      home,
      ups,
      bones,
      want: home.map(() => new Vector3()),
      pull: home.map(() => new Vector3()),
      x: home.map(() => new Vector3()),
      last: home.map(() => new Vector3()),
      map,
      geometry: g,
    });
    this.fresh = true;
    return map;
  }
  get count(): number {
    return this.list.length;
  }
  remove(mesh: Mesh): void {
    const i = this.list.findIndex((k) => k.mesh === mesh);
    if (i >= 0) this.list.splice(i, 1)[0]!.map.dispose();
  }
  /** 從頭開始：跳到別的時間、換姿勢 */
  reset(): void {
    this.fresh = true;
  }

  private follow(k: Moving): void {
    k.home.forEach((h, i) => {
      const l = k.bones[i]!;
      const want = k.want[i]!.set(0, 0, 0);
      const pull = k.pull[i]!.set(0, 0, 0);
      let sum = 0;
      for (const [b, w] of l.length ? l : [[undefined, 1] as const]) {
        matrixAt(k.mesh, b);
        want.addScaledVector(v.copy(h).applyMatrix4(m), w);
        /* 原本的「上面」現在朝哪邊：身體歪了，重力差的就是這兩個方向的差 */
        pull.addScaledVector(v.copy(k.ups[i]!).transformDirection(m), w);
        sum += w;
      }
      want.divideScalar(sum);
      pull.normalize().multiplyScalar(-G);
      pull.y += G;
    });
  }

  step(dt: number, guards: readonly Guard[]): void {
    if (!this.list.length) return;
    this.time += dt;
    const fresh = this.fresh;
    this.fresh = false;
    const steps = fresh ? 1 : Math.max(1, Math.min(6, Math.ceil(dt / 0.012)));
    const h = dt / steps;
    const line = guards.map((g) => ({ ...g, d: g.b.clone().sub(g.a) }));
    for (const k of this.list) {
      if (!k.mesh.visible) continue;
      const from = fresh ? null : k.want.map((w) => w.clone());
      this.follow(k);
      const { free } = k.c;
      const data = k.map.image.data as Float32Array;
      if (fresh || dt <= 0) {
        k.want.forEach((w, i) => {
          if (!fresh) return;
          k.x[i]!.copy(w);
          k.last[i]!.copy(w);
        });
        if (fresh) {
          data.fill(0);
          k.map.needsUpdate = true;
        }
        continue;
      }
      const keep = Math.exp(-h * (2.2 + 3 * (1 - this.soft)));
      const goal = new Vector3();
      for (let s = 1; s <= steps; s++) {
        const gust =
          this.wind *
          (0.65 + 0.35 * Math.sin(this.time * 2.3 + s * h) + 0.25 * Math.sin(this.time * 5.1));
        k.x.forEach((x, i) => {
          goal.copy(from![i]!).lerp(k.want[i]!, s / steps);
          const f = free[i]!;
          if (f < 0.04) {
            k.last[i]!.copy(x);
            x.copy(goal);
            return;
          }
          const stiff = 900 * (1 - f) ** 3 + 55 - 47 * f * this.soft;
          d.copy(x).sub(k.last[i]!).multiplyScalar(keep);
          k.last[i]!.copy(x);
          const kk = Math.min(0.9, stiff * h * h);
          x.add(d)
            .addScaledVector(k.pull[i]!, h * h * f)
            .addScaledVector(goal.sub(x), kk);
          x.x += gust * f * h * h;
          x.z += gust * 0.25 * f * h * h * Math.sin(this.time * 1.7 + i);
        });
        for (let it = 0; it < 3; it++)
          for (const [a, b, long] of k.c.links) {
            const xa = k.x[a]!;
            const xb = k.x[b]!;
            d.copy(xb).sub(xa);
            const len = d.length();
            const wa = free[a]! < 0.04 ? 0 : 1;
            const wb = free[b]! < 0.04 ? 0 : 1;
            if (len < 1e-6 || !(wa + wb)) continue;
            d.multiplyScalar(((len - long / 100) / len) * (0.55 / (wa + wb)));
            if (wa) xa.add(d);
            if (wb) xb.sub(d);
          }
        k.x.forEach((x, i) => {
          if (free[i]! < 0.04) return;
          const w = k.want[i]!;
          for (const g of line) {
            /* 不能比原本更深：原本就在裡面的不用推 */
            const deep = Math.min(g.r, away(w, g) * 0.98);
            const now = away(x, g);
            if (now >= deep || now < 1e-6) continue;
            x.addScaledVector(d, (deep - now) / now);
          }
          d.copy(x).sub(w);
          const most = 0.06 + 0.4 * free[i]!;
          if (d.lengthSq() > most * most) x.copy(w).add(d.setLength(most));
        });
      }
      k.x.forEach((x, i) => {
        d.copy(x)
          .sub(k.want[i]!)
          .toArray(data, i * 4);
      });
      k.map.needsUpdate = true;
    }
  }
  dispose(): void {
    for (const k of this.list) k.map.dispose();
    this.list.length = 0;
  }
}
/** 離這一段多遠；d 留著「從線指向點」 */
function away(p: Vector3, g: Guard & { d: Vector3 }): number {
  d.copy(p).sub(g.a);
  const t = Math.max(0, Math.min(1, d.dot(g.d) / (g.d.lengthSq() || 1e-9)));
  d.addScaledVector(g.d, -t);
  return d.length();
}

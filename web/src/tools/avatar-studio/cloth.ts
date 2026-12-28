/**
 * 做衣服的工具：把身體的形狀放大當布料的表面，照領口、袖口、下襬切開；領子、口袋、釦子貼在表面上。
 * 每一塊布都用身體的骨頭權重，所以擺姿勢時跟著動。
 */
import { SIDES, type Side, signOf } from '@/core/doll/skeleton';
import {
  type Field,
  type Hoop,
  meshSolids,
  place,
  type Shape,
  type Solid,
  tube,
  union,
} from '@/core/sdf';
import { girthShape, radiusAt } from './anime/mold';
import type { Figure } from './body';
import { foreArm, trunkHoops, upperArm } from './body';
import {
  Builder,
  fromSolid,
  type Geo,
  hem,
  keep,
  mergeGeos,
  setUv,
  sheet,
  split,
  turned,
  withNormals,
} from './mesh';
import { B, type Binder, binder, only, type Rig, type Skin, skinOf, type Weights } from './rig';
import { disc, ease, lerp, pipe, type V3 } from './shapes';

/** plate＝主色的金屬（鎧甲） */
export type Tone = 'main' | 'plate' | 'sub' | 'trim' | 'metal' | 'skin' | 'inner';
export type Bind = (x: number, y: number, z: number) => Weights;
export interface Cloth {
  id: string;
  tone: Tone;
  geo: Geo;
  skin: Skin;
  /** 花紋印在這一塊 */
  print: boolean;
  double: boolean;
  line: number;
  sway?: Float32Array;
  /** 抬腿時往大腿貼多少（公分），一個點一個 */
  drape?: Float32Array;
  glow?: number;
  alpha?: number;
}
/** 這個點在這件衣服底下（看不到）嗎 */
export type Covers = (x: number, y: number, z: number) => boolean;
export interface Garment {
  parts: Cloth[];
  covers: Covers[];
}
export const nothing = (): Garment => ({ parts: [], covers: [] });

/** 一格花紋幾公分 */
const TILE = 8;

interface AddOptions {
  tone?: Tone;
  bind?: Bind;
  print?: boolean;
  thick?: number;
  double?: boolean;
  line?: number;
  sway?: ((x: number, y: number, z: number) => number) | null;
  uv?: boolean;
  glow?: number;
  alpha?: number;
}
const grown =
  (f: Field, by: number): Field =>
  (x, y, z) =>
    f(x, y, z) - by;
export class Tailor {
  readonly bind: Binder;
  readonly out: Garment = nothing();
  /** 整隻手臂的長度（肩膀到手腕） */
  readonly armLength: number;
  readonly legLength: number;
  readonly hipY: number;
  readonly crotch: number;
  readonly neckY: number;
  readonly waistY: number;
  readonly cell: number;
  constructor(
    readonly rig: Rig,
    readonly fig: Figure,
    readonly prefix: string,
    coarse = false,
  ) {
    this.bind = binder(rig);
    this.armLength = rig.m.upper + rig.m.fore;
    this.legLength = rig.m.thigh + rig.m.shin;
    this.hipY = rig.m.rest.hips.y;
    this.crotch = this.hipY - 11;
    this.neckY = rig.m.rest.neck.y;
    this.waistY = this.hipY + 14;
    this.cell = coarse ? 1.35 : 0.85;
  }
  solid(s: Shape, k = 2.4, group = 0): Solid {
    return { ...s, group, k, tone: 0 };
  }
  mesh(list: readonly Solid[], cell = this.cell): Geo {
    return fromSolid(meshSolids(list, { cell, crumb: 1 }).mesh);
  }
  /** 沿著手臂量：過了肩膀幾公分、離手臂的中線多遠 */
  arm(side: Side): (x: number, y: number, z: number) => [t: number, off: number] {
    const o = this.rig.place[`arm${side}`].p;
    const u = this.rig.place[`fore${side}`].p.clone().sub(o).normalize();
    return (x, y, z) => {
      const [a, b, c] = [x - o.x, y - o.y, z - o.z];
      const t = a * u.x + b * u.y + c * u.z;
      return [t, Math.sqrt(Math.max(0, a * a + b * b + c * c - t * t))];
    };
  }
  /** 手臂上過了 length 的地方（正的＝要切掉） */
  cuff(length: number, wide = 11): Field {
    const [l, r] = [this.arm('L'), this.arm('R')];
    return (x, y, z) => {
      const [t, off] = x >= 0 ? l(x, y, z) : r(x, y, z);
      return Math.max(-50, t - length - Math.max(0, off - wide) * 1.8 - Math.max(0, -3 - t) * 4);
    };
  }
  armFrame = (side: Side) => this.rig.frame(`arm${side}`);
  legFrame = (side: Side) => this.rig.frame(`thigh${side}`);
  /** 手臂的粗細（t：肩膀 0～手腕 1） */
  armRadius(t: number): number {
    const { mold } = this.fig;
    if (mold) {
      const { upper, fore } = mold.metrics;
      const d = t * this.armLength;
      return d < upper ? radiusAt(mold.arm, -d) : radiusAt(mold.fore, -Math.min(fore, d - upper));
    }
    const k = (this.fig.limb / 100) * lerp(0.84, 1.02, this.fig.frame / 100);
    return k * (t < 0.5 ? lerp(4.6, 3.4, t * 2) : lerp(3.4, 2.4, t * 2 - 1));
  }
  /** 袖子、褲管這種管子：r 是每一段往外多少 */
  sleeve(side: Side, hoops: readonly [t: number, r: number, depth?: number][]): Shape {
    const L = this.armLength;
    const s = place(
      this.armFrame(side),
      tube(
        hoops.map(([t, r, d]) => [-t * L, r, d ?? r, -(d ?? r)] as Hoop),
        { end: 1, steep: 1.3 },
      ),
    );
    /* 喇叭袖口的角落比較遠：範圍放大，網格才不會少一塊 */
    const tubeShape = { ...s, r: s.r + Math.max(...hoops.map((h) => h[1])) };
    if (!this.fig.mold) return tubeShape;
    const room = Math.min(...hoops.map(([t, r]) => r - this.armRadius(Math.max(0, t))));
    return this.around(
      tubeShape,
      [
        place(this.armFrame(side), upperArm(this.rig, this.fig, side)),
        place(this.rig.frame(`fore${side}`), foreArm(this.rig, this.fig, 0, side)),
      ],
      Math.max(0.4, room),
    );
  }
  /** 載入的人體手腳不是正圓的（小腿肚、前臂會偏一邊）：管子至少要包住 by 公分的外面 */
  around(shape: Shape, inner: readonly Shape[], by: number): Shape {
    if (!this.fig.mold) return shape;
    return union([shape, ...inner.map((v) => ({ ...v, f: grown(v.f, by), r: v.r + by }))], 0.8);
  }
  trunk(
    easeBy: number | ((y: number) => number),
    flat = 0,
    extra: (h: Hoop[]) => Hoop[] = (h) => h,
  ): Shape {
    const hoops = extra(trunkHoops(this.rig, this.fig, easeBy, flat));
    const shape = tube(hoops, { end: 2, steep: 1.35 });
    const { mold } = this.fig;
    if (!mold) return shape;
    /* 載入的人體：外形照量到的，一圈一圈的只負責延長出去的下襬 */
    return union([girthShape(mold.trunk, easeBy, flat, 2), shape], 1.2);
  }

  /** 放進去：印花的座標、權重、邊緣的厚度都在這裡加 */
  add(name: string, geo: Geo, o: AddOptions = {}): this {
    const {
      tone = 'main',
      bind = this.bind.body,
      thick = 0,
      double = true,
      line = 1,
      sway,
      uv = true,
      glow = 0,
      alpha = 1,
    } = o;
    const print = o.print ?? tone === 'main';
    if (!geo.index.length) return this;
    let g = uv && print ? this.wrap(geo) : geo;
    if (thick) g = hem(g, thick);
    const p = g.position;
    this.out.parts.push({
      id: `${this.prefix}:${name}:${this.out.parts.length}`,
      tone,
      geo: g,
      skin: skinOf(p, bind),
      print,
      double,
      line,
      ...(sway
        ? {
            sway: Float32Array.from({ length: p.length / 3 }, (_, i) =>
              sway(p[i * 3] as number, p[i * 3 + 1] as number, p[i * 3 + 2] as number),
            ),
          }
        : {}),
      ...(glow ? { glow } : {}),
      ...(alpha < 1 ? { alpha } : {}),
    });
    return this;
  }
  covers(f: Covers): this {
    this.out.covers.push(f);
    return this;
  }
  /** 印花的座標：身體繞一圈、手臂繞一圈，接縫在背後與腋下 */
  private wrap(g: Geo): Geo {
    const turns = 10;
    const [l, r] = [this.arm('L'), this.arm('R')];
    const sleeve: Field = (x, y, z) => {
      const [t, off] = x >= 0 ? l(x, y, z) : r(x, y, z);
      return off < 13 ? 1.5 - t : 9;
    };
    const parts: Geo[] = [];
    const [arms, body] = split(g, sleeve);
    for (const [k, half] of split(body, (x) => x).entries())
      if (half.index.length)
        parts.push(
          setUv(half, (x, y, z) => {
            const a = Math.atan2(k ? Math.max(1e-5, x) : Math.min(-1e-5, x), z);
            return [(a / (Math.PI * 2)) * turns, y / TILE];
          }),
        );
    for (const [k, half] of split(arms, (x) => x).entries()) {
      if (!half.index.length) continue;
      const side: Side = k ? 'L' : 'R';
      const { p, q } = this.rig.place[`arm${side}`];
      const inv = q.clone().invert();
      const v = p.clone();
      const local = (x: number, y: number, z: number) =>
        v.set(x - p.x, y - p.y, z - p.z).applyQuaternion(inv);
      const s = signOf(side);
      for (const [j, part] of split(half, (x, y, z) => local(x, y, z).z).entries())
        if (part.index.length)
          parts.push(
            setUv(part, (x, y, z) => {
              const w = local(x, y, z);
              const a = Math.atan2(j ? Math.max(1e-5, w.z) : Math.min(-1e-5, w.z), w.x * s);
              return [(a / (Math.PI * 2)) * 4, w.y / TILE];
            }),
          );
    }
    return mergeGeos(parts);
  }

  /** 把點拉到布的表面上，再浮起 lift；回傳位置與法線 */
  snap(f: Field, p: V3, lift: number): V3 {
    let [x, y, z] = p;
    let n: V3 = [0, 0, 1];
    for (let i = 0; i < 9; i++) {
      const d = f(x, y, z);
      const e = 0.12;
      const gx = f(x + e, y, z) - f(x - e, y, z);
      const gy = f(x, y + e, z) - f(x, y - e, z);
      const gz = f(x, y, z + e) - f(x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1;
      n = [gx / l, gy / l, gz / l];
      const step = d - lift;
      x -= n[0] * step;
      y -= n[1] * step;
      z -= n[2] * step;
      if (Math.abs(step) < 0.02) break;
    }
    return [x, y, z];
  }
  /** 從正前方（back：正後方）看 (x, y) 的那一點，布的表面在哪裡 */
  front(f: Field, x: number, y: number, back = false): V3 {
    const s = back ? -1 : 1;
    let z = 34 * s;
    for (let i = 0; i < 60; i++) {
      const d = f(x, y, z);
      if (d < 0.02) break;
      z -= s * Math.max(0.03, d * 0.9);
      if (z * s < -6) break;
    }
    return [x, y, z];
  }
  /** 貼在正面的一片：at(v, u) 給 (x, y) */
  patch(
    f: Field,
    rows: number,
    cols: number,
    at: (v: number, u: number) => readonly [number, number],
    lift: number,
    back = false,
  ): Geo {
    const g = sheet(rows, cols, (v, u) => {
      const [x, y] = at(v, u);
      const p = this.front(f, x, y, back);
      return this.snap(f, p, lift);
    });
    return this.outward(g, back ? -1 : 1);
  }
  /** 陷進布裡的地方往前推出來 */
  float(f: Field, g: Geo, lift: number): Geo {
    const p = g.position.slice();
    for (let i = 0; i < p.length; i += 3) {
      const [x, y, z] = [p[i], p[i + 1], p[i + 2]] as V3;
      if (f(x, y, z) < lift) p[i + 2] = this.front(f, x, y)[2] + lift;
    }
    return withNormals({ ...g, position: p });
  }
  /** 薄片的正面要朝外（朝 z 的 dir） */
  outward(g: Geo, dir: 1 | -1): Geo {
    let s = 0;
    for (let i = 2; i < g.normal.length; i += 3) s += g.normal[i] as number;
    return s * dir >= 0 ? g : turned(g);
  }
  /** 繞身體一圈的帶子 */
  belt(
    f: Field,
    y0: number,
    y1: number,
    lift: number,
    { rows = 2, cols = 72, tilt = 0 } = {},
  ): Geo {
    return sheet(
      rows,
      cols,
      (v, u) => {
        const a = u * Math.PI * 2;
        const [c, s] = [Math.sin(a), Math.cos(a)];
        const y = lerp(y0, y1, v) + tilt * s;
        let r = 27;
        for (let i = 0; i < 50; i++) {
          const d = f(c * r, y, s * r);
          if (d < lift + 0.02) break;
          r -= Math.max(0.03, (d - lift) * 0.85);
          if (r < 1) break;
        }
        return [c * r, y, s * r];
      },
      { closed: true, flip: false },
    );
  }
  /** 沿著一條線放一排圓釦子 */
  studs(
    f: Field,
    points: readonly (readonly [number, number])[],
    r: number,
    lift = 0.35,
    back = false,
  ): Geo {
    const b = new Builder();
    for (const [x, y] of points) {
      const c = this.snap(f, this.front(f, x, y, back), 0);
      const o = this.snap(f, this.front(f, x, y, back), 1);
      b.add(disc(c, [o[0] - c[0], o[1] - c[1], o[2] - c[2]], r, lift));
    }
    return b.done();
  }
  /** 裙子、下襬要不要跟著腿 */
  skirt = (swing = 0.75): Bind => this.bind.skirt(swing);
  /** 上半身照身體、骨盆以下照裙子 */
  dress = (swing = 0.75): Bind => {
    const s = this.bind.skirt(swing);
    const y0 = this.hipY + 3;
    const [l, r] = [this.arm('L'), this.arm('R')];
    /* 垂得很低的寬袖子也是手臂，不是裙子 */
    const sleeve: Field = (x, y, z) => {
      const [t, off] = x >= 0 ? l(x, y, z) : r(x, y, z);
      return Math.min(t - 24, 17 - off);
    };
    return (x, y, z) => (y > y0 || sleeve(x, y, z) > 0 ? this.bind.body(x, y, z) : s(x, y, z));
  };
  rigid = (joint: keyof typeof B): Bind => {
    const w = only(B[joint]);
    return () => w;
  };
}
export { Builder, disc, ease, keep, lerp, mergeGeos, pipe, SIDES, sheet, split, type V3 };

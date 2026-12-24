/** 用零件拼一個東西：位置是「那一格的左上角＝0,0」，會照方向轉 */
import { type Paint, rampOf, type TextureId } from './paint';
import type { Part, Prim } from './ray';

const cache = new Map<string, Paint>();
export function paint(
  color: string,
  tex: TextureId = 'plain',
  other = '#f0e6d0',
  more: { glow?: boolean; bare?: boolean } = {},
): Paint {
  const key = `${color}|${tex}|${other}|${more.glow}|${more.bare}`;
  let p = cache.get(key);
  if (!p) {
    p = { ramp: rampOf(color), other: rampOf(other), tex, glow: !!more.glow, bare: !!more.bare };
    cache.set(key, p);
  }
  return p;
}
export interface Lamp {
  x: number;
  y: number;
  z: number;
  /** 照多遠（格） */
  r: number;
  color: string;
}
export interface Fire {
  x: number;
  y: number;
  z: number;
  size: number;
  kind: 'fire' | 'smoke' | 'spray' | 'spark';
}
export class Builder {
  constructor(
    readonly parts: Part[],
    readonly lamps: Lamp[],
    readonly fires: Fire[],
    private readonly id: number,
    private readonly cell: number,
    private readonly x: number,
    private readonly y: number,
    private readonly z: number,
    /** 佔幾格（轉之前） */
    private readonly w: number,
    private readonly h: number,
    private readonly turn: number,
    /** 顏色選哪一種 */
    readonly c: number,
    /** 每個東西自己的亂數 0～1 */
    readonly rnd: (k: number) => number,
  ) {}
  /** 轉方向（每次 90°）之後的世界位置 */
  private spot(x: number, y: number): [number, number] {
    const { w, h } = this;
    const [a, b] =
      this.turn === 1
        ? [h - y, x]
        : this.turn === 2
          ? [w - x, h - y]
          : this.turn === 3
            ? [y, w - x]
            : [x, y];
    return [this.x + a, this.y + b];
  }
  private add(prim: Prim, p: Paint, flat?: boolean): void {
    this.parts.push({ prim, paint: p, id: this.id, cell: this.cell, flat });
  }
  box(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    p: Paint,
    flat = false,
  ): this {
    const [a, b] = this.spot(x0, y0);
    const [c, d] = this.spot(x1, y1);
    this.add(
      {
        t: 'box',
        a: [
          Math.min(a, c),
          Math.min(b, d),
          z0 + this.z,
          Math.max(a, c),
          Math.max(b, d),
          z1 + this.z,
        ],
      },
      p,
      flat,
    );
    return this;
  }
  ball(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, p: Paint): this {
    const [x, y] = this.spot(cx, cy);
    const [u, v] = this.turn % 2 ? [ry, rx] : [rx, ry];
    const z = cz + this.z;
    this.add(
      { t: 'ball', a: [x - u, y - v, z - rz, x + u, y + v, z + rz], c: [x, y, z], r: [u, v, rz] },
      p,
    );
    return this;
  }
  /** 直立的圓柱、圓錐（r0 下面、r1 上面） */
  cone(cx: number, cy: number, z0: number, z1: number, r0: number, r1: number, p: Paint): this {
    const [x, y] = this.spot(cx, cy);
    const r = Math.max(r0, r1);
    this.add(
      {
        t: 'cone',
        a: [x - r, y - r, z0 + this.z, x + r, y + r, z1 + this.z],
        c: [x, y, z0 + this.z, z1 + this.z],
        r0,
        r1: Math.max(0.001, r1),
      },
      p,
    );
    return this;
  }
  /** 斜的屋頂：along＝屋脊沿著 x 還是 y；hip＝四面都斜 */
  roof(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    along: 'x' | 'y',
    p: Paint,
    hip = 0,
  ): this {
    const [a, b] = this.spot(x0, y0);
    const [c, d] = this.spot(x1, y1);
    const [xa, xb, ya, yb] = [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)];
    const lo = z0 + this.z;
    const hi = z1 + this.z;
    const way = this.turn % 2 ? (along === 'x' ? 'y' : 'x') : along;
    const planes: number[][] = [[0, 0, -1, -lo]];
    const slope = (axis: 0 | 1, sign: 1 | -1, edge: number, run: number) => {
      /* 從邊緣往上斜：在 edge 高 lo，往裡 run 之後高 hi */
      const k = (hi - lo) / run;
      const l = Math.hypot(k, 1);
      const q = [0, 0, 1 / l, 0];
      q[axis] = (sign * k) / l;
      q[3] = (sign * k * edge + lo) / l;
      planes.push(q);
    };
    const flat = (axis: 0 | 1, sign: 1 | -1, edge: number) => {
      const q = [0, 0, 0, sign * edge];
      q[axis] = sign;
      planes.push(q);
    };
    const [halfX, halfY] = [(xb - xa) / 2, (yb - ya) / 2];
    if (way === 'x') {
      slope(1, 1, yb, halfY);
      slope(1, -1, ya, halfY);
      if (hip) {
        slope(0, 1, xb, halfX * hip);
        slope(0, -1, xa, halfX * hip);
      } else {
        flat(0, 1, xb);
        flat(0, -1, xa);
      }
    } else {
      slope(0, 1, xb, halfX);
      slope(0, -1, xa, halfX);
      if (hip) {
        slope(1, 1, yb, halfY * hip);
        slope(1, -1, ya, halfY * hip);
      } else {
        flat(1, 1, yb);
        flat(1, -1, ya);
      }
    }
    this.add({ t: 'hull', a: [xa, ya, lo, xb, yb, hi], planes }, p);
    return this;
  }
  lamp(x: number, y: number, z: number, r: number, color = '#ffb552'): this {
    const [a, b] = this.spot(x, y);
    this.lamps.push({ x: a, y: b, z: z + this.z, r, color });
    return this;
  }
  fire(x: number, y: number, z: number, size = 1, kind: Fire['kind'] = 'fire'): this {
    const [a, b] = this.spot(x, y);
    this.fires.push({ x: a, y: b, z: z + this.z, size, kind });
    return this;
  }
  /** 某一面牆上的窗、門：side 's'＝y 大的那面、'e'＝x 大的那面（轉之前），at＝沿著牆的中心 */
  on(
    side: 's' | 'e' | 'n' | 'w',
    wall: number,
    at: number,
    z0: number,
    wide: number,
    tall: number,
    p: Paint,
    out = 0.05,
  ): this {
    const [a, b] = [at - wide / 2, at + wide / 2];
    if (side === 's') return this.box(a, wall, z0, b, wall + out, z0 + tall, p, true);
    if (side === 'n') return this.box(a, wall - out, z0, b, wall, z0 + tall, p, true);
    if (side === 'e') return this.box(wall, a, z0, wall + out, b, z0 + tall, p, true);
    return this.box(wall - out, a, z0, wall, b, z0 + tall, p, true);
  }
}

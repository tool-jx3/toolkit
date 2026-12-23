/**
 * 拼家具用的積木：方塊、圓柱、圓錐、球、環、薄板，一塊一種顏色，最後合成一個立體。
 *
 * 單位是公尺；y 是每一塊的底（球與環是中心）；正面朝 +z。
 * `glow` 以後加的是會發光的部分（燈罩、螢幕、窗外的天），另外放一個立體。
 */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';

export type V3 = readonly [number, number, number];

class Pile {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly color: number[] = [];

  build(): BufferGeometry | null {
    if (!this.position.length) return null;
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.normal, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.color, 3));
    return g;
  }
}

export interface Shape {
  solid: BufferGeometry | null;
  glow: BufferGeometry | null;
}

export class Kit {
  private readonly solid = new Pile();
  private readonly light = new Pile();
  private pile = this.solid;
  private readonly base = new Matrix4();

  /** 接下來加的會發光（true）或不會（false） */
  glow(on = true): this {
    this.pile = on ? this.light : this.solid;
    return this;
  }
  /** 接下來加的都先轉、再移到這裡；不給＝回到原點 */
  at(x = 0, y = 0, z = 0, turn: V3 = [0, 0, 0]): this {
    this.base.compose(
      new Vector3(x, y, z),
      new Quaternion().setFromEuler(new Euler(...turn)),
      new Vector3(1, 1, 1),
    );
    return this;
  }
  private put(
    g: BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    turn: V3 = [0, 0, 0],
    size: V3 = [1, 1, 1],
  ): this {
    const flat = g.index ? g.toNonIndexed() : g;
    flat.applyMatrix4(
      new Matrix4()
        .compose(
          new Vector3(x, y, z),
          new Quaternion().setFromEuler(new Euler(...turn)),
          new Vector3(...size),
        )
        .premultiply(this.base),
    );
    flat.computeVertexNormals();
    const c = new Color(color);
    const p = flat.getAttribute('position');
    const n = flat.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      this.pile.position.push(p.getX(i), p.getY(i), p.getZ(i));
      this.pile.normal.push(n.getX(i), n.getY(i), n.getZ(i));
      this.pile.color.push(c.r, c.g, c.b);
    }
    if (flat !== g) flat.dispose();
    g.dispose();
    return this;
  }
  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, turn?: V3): this {
    return this.put(new BoxGeometry(w, h, d), color, x, y + h / 2, z, turn);
  }
  /** 圓柱；r1 上面、r0 下面 */
  tube(
    r1: number,
    r0: number,
    h: number,
    color: string,
    x = 0,
    y = 0,
    z = 0,
    sides = 14,
    turn?: V3,
  ): this {
    return this.put(new CylinderGeometry(r1, r0, h, sides), color, x, y + h / 2, z, turn);
  }
  cone(r: number, h: number, color: string, x = 0, y = 0, z = 0, sides = 12, turn?: V3): this {
    return this.put(new ConeGeometry(r, h, sides), color, x, y + h / 2, z, turn);
  }
  ball(r: number, color: string, x = 0, y = 0, z = 0, size?: V3, detail = 2): this {
    return this.put(new IcosahedronGeometry(r, detail), color, x, y, z, undefined, size);
  }
  /** 環；預設直立（面朝 z） */
  ring(r: number, thick: number, color: string, x = 0, y = 0, z = 0, turn?: V3): this {
    return this.put(new TorusGeometry(r, thick, 6, 22), color, x, y, z, turn);
  }
  /** 四支腳：w × d 的四個角 */
  legs(w: number, h: number, d: number, thick: number, color: string, y = 0): this {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        this.box(thick, h, thick, color, (sx * (w - thick)) / 2, y, (sz * (d - thick)) / 2);
    return this;
  }
  done(): Shape {
    return { solid: this.solid.build(), glow: this.light.build() };
  }
}

/** 調亮（k > 0，往白）或調暗（k < 0，往黑） */
export function tone(hex: string, k: number): string {
  const c = new Color(hex);
  const to = new Color(k > 0 ? '#ffffff' : '#000000');
  const [a, b] = [c.getHex(), to.getHex()];
  const mix = (shift: number) => {
    const p = (a >> shift) & 255;
    const q = (b >> shift) & 255;
    return Math.round(p + (q - p) * Math.min(1, Math.abs(k)));
  };
  return `#${((mix(16) << 16) | (mix(8) << 8) | mix(0)).toString(16).padStart(6, '0')}`;
}

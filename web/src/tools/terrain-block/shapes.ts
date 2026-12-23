/**
 * 樹、石頭、房子、地標的立體（規格 3.6、3.7）：全部用簡單的幾何拼，每一面一種顏色。
 *
 * 單位：1 是一間小房子的寬；底在 y＝0，下面多一截插進地裡（斜坡上才不會懸空）；正面朝 +z。
 * 頂點的 part：0 照原本的顏色、1 乘上每一個自己的顏色（屋頂、樹葉）、2 晚上會亮的窗。
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';
import { linear } from './ground';
import type { ThingKind } from './model';
import type { HouseSpot, TreeShape } from './scatter';

type V3 = readonly [number, number, number];
interface Place {
  at?: V3;
  turn?: V3;
  scale?: V3;
  /** 0 原色、1 自己的顏色、2 會亮的窗 */
  part?: 0 | 1 | 2;
}

const WALL = '#efe3cd';
const WOOD = '#7a5236';
const DARK = '#4a3526';
const STONE = '#a7a398';
const STONE_DARK = '#7d7a72';
const GLOW = '#3c4650';
const ROOT = 0.6;

/** 一塊一塊加上去，最後合成一個 */
class Kit {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly color: number[] = [];
  private readonly part: number[] = [];

  add(g: BufferGeometry, color: string, p: Place = {}): this {
    const flat = g.index ? g.toNonIndexed() : g;
    const m = new Matrix4().compose(
      new Vector3(...(p.at ?? [0, 0, 0])),
      new Quaternion().setFromEuler(new Euler(...(p.turn ?? [0, 0, 0]))),
      new Vector3(...(p.scale ?? [1, 1, 1])),
    );
    flat.applyMatrix4(m);
    flat.computeVertexNormals();
    const c = linear(color);
    const pos = flat.getAttribute('position');
    const nor = flat.getAttribute('normal');
    for (let i = 0; i < pos.count; i++) {
      this.position.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      this.normal.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      this.color.push(...c);
      this.part.push(p.part ?? 0);
    }
    if (flat !== g) flat.dispose();
    g.dispose();
    return this;
  }
  /** 底在 y、置中的方塊 */
  box(w: number, h: number, d: number, color: string, at: V3 = [0, 0, 0], p: Place = {}): this {
    return this.add(new BoxGeometry(w, h, d), color, {
      ...p,
      at: [at[0], at[1] + h / 2, at[2]],
    });
  }
  /** 底在 y 的圓柱（上下可以不一樣粗） */
  tube(
    r1: number,
    r0: number,
    h: number,
    color: string,
    at: V3 = [0, 0, 0],
    sides = 10,
    p: Place = {},
  ): this {
    return this.add(new CylinderGeometry(r1, r0, h, sides), color, {
      ...p,
      at: [at[0], at[1] + h / 2, at[2]],
    });
  }
  cone(r: number, h: number, color: string, at: V3 = [0, 0, 0], sides = 10, p: Place = {}): this {
    return this.add(new ConeGeometry(r, h, sides), color, {
      ...p,
      at: [at[0], at[1] + h / 2, at[2]],
    });
  }
  ball(r: number, color: string, at: V3, p: Place = {}, detail = 1): this {
    return this.add(new IcosahedronGeometry(r, detail), color, { ...p, at });
  }
  /** 兩面斜的屋頂：屋脊沿 x；w × d 是屋簷的大小 */
  gable(w: number, h: number, d: number, color: string, at: V3 = [0, 0, 0], p: Place = {}): this {
    const [x, z] = [w / 2, d / 2];
    return this.prism(
      [
        [-x, 0, -z],
        [x, 0, -z],
        [x, 0, z],
        [-x, 0, z],
        [-x, h, 0],
        [x, h, 0],
      ],
      color,
      at,
      p,
    );
  }
  /** 四面斜的屋頂：屋脊長 top */
  hip(
    w: number,
    h: number,
    d: number,
    top: number,
    color: string,
    at: V3 = [0, 0, 0],
    p: Place = {},
  ): this {
    const [x, z] = [w / 2, d / 2];
    return this.prism(
      [
        [-x, 0, -z],
        [x, 0, -z],
        [x, 0, z],
        [-x, 0, z],
        [-top / 2, h, 0],
        [top / 2, h, 0],
      ],
      color,
      at,
      p,
    );
  }
  private prism(v: V3[], color: string, at: V3, p: Place): this {
    const faces = [
      [3, 2, 5, 3, 5, 4],
      [1, 0, 4, 1, 4, 5],
      [2, 1, 5],
      [0, 3, 4],
      [0, 1, 2, 0, 2, 3],
    ].flat();
    const g = new BufferGeometry();
    g.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(faces.flatMap((i) => [...v[i]])), 3),
    );
    return this.add(g, color, { ...p, at });
  }
  /** 四角（或 n 角）的錐，邊對齊 x、z */
  pyramid(w: number, h: number, color: string, at: V3 = [0, 0, 0], p: Place = {}): this {
    return this.cone(w / Math.SQRT2, h, color, at, 4, { ...p, turn: [0, Math.PI / 4, 0] });
  }
  /** 一圈城垛 */
  merlons(r: number, y: number, n: number, color: string, size = 0.1): this {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.box(size, size * 1.1, size, color, [Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    return this;
  }
  done(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.color), 3));
    g.setAttribute('part', new BufferAttribute(new Float32Array(this.part), 1));
    return g;
  }
}

/* ---------- 植物、石頭 ---------- */

const LEAF = '#ffffff';
const TREES: Record<TreeShape, (k: Kit) => Kit> = {
  conifer: (k) =>
    k
      .tube(0.05, 0.07, 0.6, WOOD, [0, -0.3, 0], 5)
      .cone(0.4, 0.62, '#c9d2c4', [0, 0.22, 0], 7, { part: 1 })
      .cone(0.31, 0.55, '#e2eadb', [0, 0.56, 0], 7, { part: 1 })
      .cone(0.2, 0.48, LEAF, [0, 0.9, 0], 7, { part: 1 }),
  broad: (k) =>
    k
      .tube(0.06, 0.08, 0.7, WOOD, [0, -0.3, 0], 5)
      .ball(0.36, '#dfe6d6', [0, 0.62, 0], { part: 1, scale: [1, 0.86, 1] })
      .ball(0.25, LEAF, [0.17, 0.82, 0.08], { part: 1 })
      .ball(0.24, '#c9d2c0', [-0.2, 0.6, -0.12], { part: 1 }),
  palm: (k) => {
    k.tube(0.045, 0.07, 1.3, '#9a7a52', [0, -0.3, 0], 5, { turn: [0, 0, -0.1] });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      k.add(new ConeGeometry(0.1, 0.62, 3), i % 2 ? LEAF : '#dbe4cf', {
        at: [0.06 + Math.cos(a) * 0.26, 0.96, Math.sin(a) * 0.26],
        turn: [Math.sin(a) * 1.95, 0, -Math.cos(a) * 1.95],
        scale: [1, 1, 0.35],
        part: 1,
      });
    }
    return k;
  },
  dead: (k) =>
    k
      .tube(0.03, 0.08, 1.1, '#8b7a6a', [0, -0.3, 0], 5)
      .tube(0.015, 0.035, 0.5, '#8b7a6a', [0.14, 0.42, 0], 4, { turn: [0, 0, -0.8] })
      .tube(0.012, 0.03, 0.45, '#9a8a78', [-0.12, 0.55, 0.03], 4, { turn: [0.2, 0, 0.75] })
      .tube(0.01, 0.025, 0.36, '#9a8a78', [0, 0.62, -0.12], 4, { turn: [-0.8, 0, 0] }),
  cactus: (k) =>
    k
      .tube(0.09, 0.1, 1.15, LEAF, [0, -0.3, 0], 7, { part: 1 })
      .ball(0.09, LEAF, [0, 0.85, 0], { part: 1 }, 0)
      .tube(0.06, 0.06, 0.2, '#e4ead9', [0.16, 0.36, 0], 6, { part: 1, turn: [0, 0, Math.PI / 2] })
      .tube(0.06, 0.06, 0.34, LEAF, [0.25, 0.42, 0], 6, { part: 1 })
      .tube(0.05, 0.05, 0.18, '#e4ead9', [-0.15, 0.2, 0], 6, { part: 1, turn: [0, 0, Math.PI / 2] })
      .tube(0.05, 0.05, 0.26, LEAF, [-0.22, 0.25, 0], 6, { part: 1 }),
  bamboo: (k) => {
    for (const [x, z, h] of [
      [0, 0, 1.5],
      [0.16, 0.08, 1.25],
      [-0.13, 0.12, 1.35],
      [0.05, -0.16, 1.15],
    ] as const) {
      k.tube(0.022, 0.028, h + 0.3, '#d6e0a8', [x, -0.3, z], 5, { part: 1 });
      k.ball(0.17, LEAF, [x + 0.05, h - 0.02, z], { part: 1, scale: [1, 0.75, 1] }, 0);
      k.ball(0.13, '#d9e4cc', [x - 0.07, h - 0.25, z + 0.04], { part: 1, scale: [1, 0.7, 1] }, 0);
    }
    return k;
  },
  mushroom: (k) =>
    k
      .tube(0.07, 0.11, 0.85, '#f0e6d4', [0, -0.3, 0], 7)
      .add(new IcosahedronGeometry(0.36, 1), LEAF, {
        at: [0, 0.54, 0],
        scale: [1, 0.55, 1],
        part: 1,
      })
      .ball(0.06, '#fff6e4', [0.17, 0.68, 0.16], {}, 0)
      .ball(0.05, '#fff6e4', [-0.18, 0.67, 0.1], {}, 0)
      .ball(0.05, '#fff6e4', [0.03, 0.7, -0.2], {}, 0)
      .tube(0.03, 0.045, 0.45, '#f0e6d4', [0.28, -0.2, 0.12], 5)
      .add(new IcosahedronGeometry(0.14, 0), '#e6dccb', {
        at: [0.28, 0.26, 0.12],
        scale: [1, 0.6, 1],
        part: 1,
      }),
  crystal: (k) =>
    k
      .tube(0.02, 0.13, 1.1, LEAF, [0, -0.25, 0], 5, { part: 1 })
      .tube(0.015, 0.09, 0.75, '#dfe6f0', [0.16, -0.2, 0.05], 5, { part: 1, turn: [0, 0, -0.42] })
      .tube(0.015, 0.08, 0.62, '#eef2f8', [-0.13, -0.2, 0.08], 5, {
        part: 1,
        turn: [0.3, 0, 0.45],
      }),
};
export const treeGeometry = (shape: TreeShape): BufferGeometry => TREES[shape](new Kit()).done();
export const rockGeometry = (): BufferGeometry =>
  new Kit()
    .add(new IcosahedronGeometry(0.2, 0), '#ffffff', {
      at: [0, 0.04, 0],
      scale: [1.15, 0.8, 0.9],
      part: 1,
    })
    .add(new IcosahedronGeometry(0.12, 0), '#dcdcdc', { at: [0.17, 0.02, 0.09], part: 1 })
    .done();

/* ---------- 房子 ---------- */

/** 一間有門、有窗的牆 */
function walls(k: Kit, w: number, h: number, d: number, color: string, door = DARK, x = 0): Kit {
  k.box(w, h + ROOT, d, color, [x, -ROOT, 0]);
  k.box(0.13, 0.24, 0.03, door, [x - w * 0.16, 0, d / 2]);
  for (const s of [0.2, 0.36])
    if (w > 0.7 || s === 0.2)
      k.box(0.1, 0.1, 0.03, GLOW, [x + w * s, h * 0.45, d / 2], { part: 2 });
  k.box(0.1, 0.1, 0.03, GLOW, [x - w * 0.2, h * 0.45, -d / 2], { part: 2 });
  k.box(0.1, 0.1, 0.03, GLOW, [x + w * 0.2, h * 0.45, -d / 2], { part: 2 });
  k.box(0.03, 0.1, 0.1, GLOW, [x + w / 2, h * 0.45, 0], { part: 2 });
  k.box(0.03, 0.1, 0.1, GLOW, [x - w / 2, h * 0.45, 0], { part: 2 });
  return k;
}
const HOUSES: Record<HouseSpot['town'], readonly ((k: Kit) => Kit)[]> = {
  village: [
    (k) =>
      walls(k, 0.86, 0.42, 0.6, WALL)
        .gable(1, 0.4, 0.78, '#ffffff', [0, 0.42, 0], { part: 1 })
        .box(0.12, 0.34, 0.12, STONE, [0.26, 0.55, -0.12]),
    (k) =>
      walls(k, 1.15, 0.46, 0.62, '#e8d5b5')
        .gable(1.3, 0.42, 0.8, '#ffffff', [0, 0.46, 0], { part: 1 })
        .box(0.5, 0.42 + ROOT, 0.5, WALL, [-0.3, -ROOT, 0.42])
        .gable(0.62, 0.34, 0.62, '#eeeeee', [-0.3, 0.42, 0.46], {
          part: 1,
          turn: [0, Math.PI / 2, 0],
        })
        .box(0.12, 0.36, 0.12, STONE, [0.4, 0.6, 0.1]),
    (k) => CHURCH(k),
  ],
  north: [
    (k) =>
      walls(k, 0.9, 0.38, 0.58, '#9c3a2c', '#f3eee2')
        .box(0.94, 0.05, 0.62, '#f3eee2', [0, 0.36, 0])
        .gable(1.02, 0.52, 0.78, '#5d564d', [0, 0.4, 0]),
    (k) =>
      walls(k, 1.2, 0.36, 0.56, '#c79a4a', '#f3eee2')
        .box(1.24, 0.05, 0.6, '#f3eee2', [0, 0.34, 0])
        .gable(1.32, 0.5, 0.76, '#4c5a48', [0, 0.38, 0]),
    (k) =>
      walls(k, 0.8, 0.5, 0.8, '#5a4030')
        .gable(1, 0.5, 1, '#4a3a2e', [0, 0.5, 0], { turn: [0, Math.PI / 2, 0] })
        .box(0.5, 0.3, 0.5, '#5a4030', [0, 0.8, 0])
        .gable(0.68, 0.42, 0.68, '#4a3a2e', [0, 1.1, 0], { turn: [0, Math.PI / 2, 0] })
        .cone(0.16, 0.5, '#3d3027', [0, 1.4, 0], 4),
  ],
  japan: [
    (k) =>
      walls(k, 0.86, 0.36, 0.56, '#e9dfca', WOOD)
        .box(0.9, 0.07, 0.6, WOOD, [0, 0.31, 0])
        .hip(1.18, 0.34, 0.92, 0.5, '#4b5563', [0, 0.37, 0]),
    (k) =>
      walls(k, 1.1, 0.34, 0.58, '#8d6b4c', '#efe6d2')
        .hip(1.4, 0.2, 0.96, 1, '#3f4754', [0, 0.34, 0])
        .box(0.72, 0.24, 0.42, '#e9dfca', [0, 0.44, 0])
        .hip(1, 0.32, 0.76, 0.5, '#4b5563', [0, 0.66, 0]),
    (k) =>
      k
        .box(1.1, 0.16 + ROOT, 0.96, STONE, [0, -ROOT, 0])
        .box(0.78, 0.36, 0.6, '#b2402f', [0, 0.16, 0])
        .box(0.16, 0.28, 0.03, DARK, [0, 0.16, 0.31])
        .hip(1.3, 0.46, 1.1, 0.56, '#3f4754', [0, 0.5, 0])
        .box(0.66, 0.06, 0.08, '#c9a24a', [0, 0.93, 0]),
  ],
  desert: [
    (k) =>
      walls(k, 0.8, 0.46, 0.66, '#e2c08a', WOOD)
        .box(0.86, 0.07, 0.72, '#d3ae76', [0, 0.46, 0])
        .box(0.4, 0.28, 0.4, '#e9cb98', [-0.14, 0.52, -0.06])
        .box(0.45, 0.06, 0.45, '#d3ae76', [-0.14, 0.8, -0.06]),
    (k) =>
      walls(k, 1.05, 0.36, 0.6, '#d8b37c', WOOD)
        .box(1.1, 0.06, 0.65, '#c9a067', [0, 0.36, 0])
        .box(0.5, 0.03, 0.4, '#ffffff', [0.2, 0.3, 0.46], { part: 1, turn: [0.18, 0, 0] })
        .tube(0.02, 0.02, 0.3, WOOD, [0, 0, 0.62], 4)
        .tube(0.02, 0.02, 0.3, WOOD, [0.42, 0, 0.62], 4),
    (k) =>
      k
        .box(0.96, 0.56 + ROOT, 0.96, '#ead2a4', [0, -ROOT, 0])
        .box(0.2, 0.34, 0.03, DARK, [0, 0, 0.49])
        .ball(0.4, '#ffffff', [0, 0.58, 0], { part: 1 }, 2)
        .tube(0.06, 0.08, 1.15, '#ead2a4', [0.58, -0.1, 0.4], 8)
        .cone(0.1, 0.24, '#ffffff', [0.58, 1.04, 0.4], 8, { part: 1 }),
  ],
  stone: [
    (k) => walls(k, 0.74, 0.62, 0.6, '#b9b3a6').gable(0.86, 0.44, 0.76, '#5f6b7a', [0, 0.62, 0]),
    (k) =>
      walls(k, 0.7, 0.86, 0.62, '#c9c1b0')
        .gable(0.82, 0.46, 0.78, '#6b5a55', [0, 0.86, 0])
        .box(0.12, 0.3, 0.12, STONE_DARK, [0.2, 1.05, 0.1]),
    (k) => TOWER(k),
  ],
  camp: [
    (k) => TENT(k),
    (k) =>
      k
        .cone(0.5, 0.86, '#ffffff', [0, -0.08, 0], 8, { part: 1 })
        .tube(0.02, 0.02, 0.24, WOOD, [0, 0.7, 0], 4)
        .add(new ConeGeometry(0.14, 0.34, 3), DARK, { at: [0, 0.14, 0.4], scale: [1, 1, 0.4] }),
    (k) => FIRE(k),
  ],
  ruins: [
    (k) =>
      k
        .box(0.9, 0.12 + ROOT, 0.7, STONE_DARK, [0, -ROOT, 0])
        .box(0.12, 0.62, 0.66, STONE, [-0.38, 0.1, 0])
        .box(0.5, 0.36, 0.12, STONE, [-0.14, 0.1, -0.29])
        .box(0.24, 0.2, 0.12, STONE, [0.26, 0.1, -0.29])
        .box(0.18, 0.12, 0.2, STONE, [0.24, 0.1, 0.16], { turn: [0, 0.6, 0.1] }),
    (k) =>
      k
        .tube(0.1, 0.12, 0.9 + ROOT, STONE, [-0.3, -ROOT, 0], 8)
        .tube(0.1, 0.12, 0.42 + ROOT, STONE, [0.1, -ROOT, 0.1], 8)
        .tube(0.09, 0.09, 0.5, '#b8b4a8', [0.38, 0.02, 0.2], 8, { turn: [Math.PI / 2, 0, 0.5] })
        .box(0.32, 0.1, 0.32, STONE_DARK, [-0.3, 0.9, 0]),
    (k) => TEMPLE(k),
  ],
};
export const HOUSE_MODELS = 3;
export const houseGeometry = (town: HouseSpot['town'], model: number): BufferGeometry =>
  HOUSES[town][model](new Kit()).done();

/* ---------- 地標 ---------- */

function CHURCH(k: Kit): Kit {
  return walls(k, 1.1, 0.56, 0.62, WALL)
    .gable(1.2, 0.46, 0.8, '#ffffff', [0, 0.56, 0], { part: 1 })
    .box(0.42, 1.15 + ROOT, 0.42, '#f3ead8', [-0.66, -ROOT, 0])
    .box(0.1, 0.18, 0.44, GLOW, [-0.66, 0.78, 0], { part: 2 })
    .pyramid(0.52, 0.7, '#ffffff', [-0.66, 1.15, 0], { part: 1 })
    .box(0.03, 0.22, 0.03, '#d9b45a', [-0.66, 1.82, 0])
    .box(0.13, 0.03, 0.03, '#d9b45a', [-0.66, 1.92, 0]);
}
function TOWER(k: Kit): Kit {
  return k
    .tube(0.3, 0.36, 1.5 + ROOT, STONE, [0, -ROOT, 0], 12)
    .tube(0.38, 0.32, 0.16, STONE_DARK, [0, 1.46, 0], 12)
    .merlons(0.33, 1.62, 8, STONE, 0.12)
    .cone(0.34, 0.62, '#ffffff', [0, 1.62, 0], 12, { part: 1 })
    .box(0.14, 0.26, 0.05, DARK, [0, 0, 0.35])
    .box(0.07, 0.16, 0.05, GLOW, [0, 0.72, 0.33], { part: 2 })
    .box(0.05, 0.16, 0.07, GLOW, [0.33, 1.05, 0], { part: 2 })
    .box(0.05, 0.16, 0.07, GLOW, [-0.33, 0.9, 0], { part: 2 });
}
function TENT(k: Kit): Kit {
  return k
    .gable(0.95, 0.62, 0.86, '#ffffff', [0, -0.03, 0], { part: 1 })
    .add(new ConeGeometry(0.16, 0.42, 3), DARK, {
      at: [0.47, 0.17, 0],
      turn: [0, Math.PI / 2, 0],
      scale: [1, 1, 0.25],
    })
    .tube(0.018, 0.018, 0.16, WOOD, [0.48, 0.55, 0], 4);
}
function FIRE(k: Kit): Kit {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    k.ball(0.07, STONE_DARK, [Math.cos(a) * 0.24, 0.02, Math.sin(a) * 0.24], {}, 0);
  }
  return k
    .tube(0.03, 0.03, 0.4, WOOD, [0, -0.1, 0], 5, { turn: [0, 0, 1.1] })
    .tube(0.03, 0.03, 0.4, WOOD, [0, -0.1, 0], 5, { turn: [1.1, 0, 0] })
    .cone(0.13, 0.36, '#ff8a2a', [0, 0.05, 0], 6, { part: 2 })
    .cone(0.07, 0.26, '#ffd76a', [0.03, 0.05, 0.04], 6, { part: 2 });
}
function TEMPLE(k: Kit): Kit {
  k.box(1.7, 0.1 + ROOT, 1.15, STONE_DARK, [0, -ROOT, 0]).box(1.55, 0.09, 1, STONE, [0, 0.1, 0]);
  for (const x of [-0.65, -0.22, 0.22, 0.65])
    for (const z of [-0.4, 0.4])
      if (!(x > 0.6 && z > 0)) k.tube(0.07, 0.085, 0.72, '#cfc9ba', [x, 0.19, z], 8);
  return k
    .tube(0.07, 0.085, 0.3, '#cfc9ba', [0.65, 0.19, 0.4], 8)
    .box(1.5, 0.1, 0.95, '#c3bdad', [-0.02, 0.91, -0.02])
    .gable(1.5, 0.26, 0.98, '#b7b1a2', [-0.02, 1.01, -0.02]);
}
const THING_SHAPES: Record<ThingKind, (k: Kit) => Kit> = {
  castle: (k) => {
    const s = 0.92;
    for (const [x, z] of [
      [-s, -s],
      [s, -s],
      [-s, s],
      [s, s],
    ])
      k.tube(0.25, 0.29, 1.15 + ROOT, STONE, [x, -ROOT, z], 10)
        .tube(0.3, 0.27, 0.12, STONE_DARK, [x, 1.12, z], 10)
        .cone(0.32, 0.56, '#ffffff', [x, 1.24, z], 10, { part: 1 });
    for (const [x, z, w, d] of [
      [0, -s, 1.7, 0.2],
      [0, s, 1.7, 0.2],
      [-s, 0, 0.2, 1.7],
      [s, 0, 0.2, 1.7],
    ]) {
      k.box(w, 0.72 + ROOT, d, '#b9b5a9', [x, -ROOT, z]);
      for (let i = -3; i <= 3; i++)
        k.box(0.12, 0.12, 0.12, STONE, [w > 1 ? i * 0.22 : x, 0.72, w > 1 ? z : i * 0.22]);
    }
    return k
      .box(0.36, 0.52, 0.26, DARK, [0, 0, s])
      .box(0.86, 1.35 + ROOT, 0.86, '#c4bfb2', [0, -ROOT, -0.12])
      .box(0.96, 0.12, 0.96, STONE_DARK, [0, 1.35, -0.12])
      .hip(0.9, 0.6, 0.9, 0.3, '#ffffff', [0, 1.47, -0.12], { part: 1 })
      .box(0.1, 0.2, 0.9, GLOW, [-0.2, 0.92, -0.12], { part: 2 })
      .box(0.1, 0.2, 0.9, GLOW, [0.2, 0.92, -0.12], { part: 2 })
      .box(0.9, 0.2, 0.1, GLOW, [0, 0.92, -0.12], { part: 2 })
      .tube(0.012, 0.012, 0.5, DARK, [0, 1.95, -0.12], 4)
      .box(0.26, 0.15, 0.015, '#ffffff', [0.14, 2.26, -0.12], { part: 1 });
  },
  tower: TOWER,
  church: CHURCH,
  lighthouse: (k) =>
    k
      .tube(0.4, 0.46, 0.2 + ROOT, STONE, [0, -ROOT, 0], 12)
      .tube(0.27, 0.32, 0.5, '#f6f3ec', [0, 0.2, 0], 12)
      .tube(0.235, 0.27, 0.42, '#ffffff', [0, 0.7, 0], 12, { part: 1 })
      .tube(0.2, 0.235, 0.42, '#f6f3ec', [0, 1.12, 0], 12)
      .tube(0.29, 0.29, 0.05, STONE_DARK, [0, 1.54, 0], 12)
      .tube(0.14, 0.14, 0.24, '#ffe9a6', [0, 1.59, 0], 8, { part: 2 })
      .cone(0.24, 0.26, '#ffffff', [0, 1.83, 0], 12, { part: 1 })
      .box(0.14, 0.26, 0.05, DARK, [0, 0.2, 0.31]),
  windmill: (k) => {
    k.tube(0.27, 0.42, 1.15 + ROOT, '#efe5d2', [0, -ROOT, 0], 10)
      .cone(0.36, 0.42, '#ffffff', [0, 1.15, 0], 10, { part: 1 })
      .box(0.15, 0.28, 0.05, DARK, [0, 0, 0.4])
      .box(0.1, 0.1, 0.05, GLOW, [0, 0.7, 0.32], { part: 2 })
      .tube(0.045, 0.045, 0.2, DARK, [0, 1.08, 0.36], 6, { turn: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const at = (r: number): V3 => [-Math.sin(a) * r, 1.13 + Math.cos(a) * r, 0.47];
      k.add(new BoxGeometry(0.17, 0.6, 0.02), '#f8f1e0', { at: at(0.45), turn: [0, 0, a] });
      k.add(new BoxGeometry(0.035, 0.8, 0.04), WOOD, { at: at(0.38), turn: [0, 0, a] });
    }
    return k;
  },
  house: (k) => HOUSES.village[1](k),
  well: (k) =>
    k
      .tube(0.24, 0.26, 0.24 + ROOT, STONE, [0, -ROOT, 0], 12)
      .tube(0.18, 0.18, 0.02, '#23343d', [0, 0.235, 0], 12)
      .tube(0.025, 0.025, 0.5, WOOD, [-0.21, 0.2, 0], 5)
      .tube(0.025, 0.025, 0.5, WOOD, [0.21, 0.2, 0], 5)
      .gable(0.62, 0.2, 0.46, '#ffffff', [0, 0.68, 0], { part: 1 }),
  bridge: (k) => {
    /* 沿 x 走的拱橋，長 3 */
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10 - 0.5;
      const y = 0.34 * (1 - 4 * u * u);
      const tilt = -Math.atan(0.34 * 8 * u) / 3;
      k.box(0.34, 0.1, 0.56, i % 2 ? '#b49a78' : '#a68b69', [u * 3, y, 0], { turn: [0, 0, tilt] });
      for (const z of [-0.26, 0.26]) {
        k.box(0.05, 0.24, 0.05, '#ffffff', [u * 3, y + 0.08, z], { part: 1 });
        k.box(0.32, 0.045, 0.045, '#ffffff', [u * 3, y + 0.28, z], { part: 1, turn: [0, 0, tilt] });
      }
    }
    for (const x of [-0.9, 0.9]) k.box(0.2, 1.4, 0.5, STONE_DARK, [x, -1.2, 0]);
    return k;
  },
  torii: (k) =>
    k
      .tube(0.06, 0.075, 1.1 + ROOT, '#ffffff', [-0.42, -ROOT, 0], 8, { part: 1 })
      .tube(0.06, 0.075, 1.1 + ROOT, '#ffffff', [0.42, -ROOT, 0], 8, { part: 1 })
      .box(1.06, 0.08, 0.1, '#ffffff', [0, 0.82, 0], { part: 1 })
      .box(1.34, 0.1, 0.14, '#ffffff', [0, 1.08, 0], { part: 1 })
      .box(1.44, 0.05, 0.18, '#2f2a28', [0, 1.18, 0])
      .box(0.1, 0.18, 0.06, '#ffffff', [0, 0.9, 0], { part: 1 }),
  pagoda: (k) => {
    k.box(1.1, 0.14 + ROOT, 1.1, STONE, [0, -ROOT, 0]);
    for (let i = 0; i < 4; i++) {
      const w = 0.72 - i * 0.12;
      const y = 0.14 + i * 0.48;
      k.box(w, 0.32, w, '#f0e6d2', [0, y, 0])
        .box(w * 0.22, 0.2, w + 0.02, GLOW, [0, y + 0.02, 0], { part: 2 })
        .box(w + 0.04, 0.05, w + 0.04, '#ffffff', [0, y + 0.29, 0], { part: 1 })
        .hip(w * 1.75, 0.2, w * 1.75, w * 0.5, '#46505e', [0, y + 0.33, 0]);
    }
    return k.tube(0.02, 0.03, 0.46, '#d9b45a', [0, 2.1, 0], 5);
  },
  pyramid: (k) =>
    k
      .pyramid(2.4, 1.5, '#e4c78e', [0, 0, 0])
      .box(2.4, ROOT, 2.4, '#d9ba80', [0, -ROOT, 0])
      .pyramid(0.52, 0.34, '#ffffff', [0, 1.2, 0], { part: 1 })
      .box(0.34, 0.3, 0.5, '#c9a86c', [0, 0, 0.98])
      .box(0.18, 0.22, 0.52, DARK, [0, 0, 0.99]),
  obelisk: (k) =>
    k
      .box(0.56, 0.14 + ROOT, 0.56, STONE_DARK, [0, -ROOT, 0])
      .add(new CylinderGeometry(0.13, 0.22, 1.5, 4), '#ffffff', {
        at: [0, 0.89, 0],
        turn: [0, Math.PI / 4, 0],
        part: 1,
      })
      .pyramid(0.19, 0.2, '#e8cf7a', [0, 1.64, 0])
      .box(0.05, 0.5, 0.3, GLOW, [0, 0.55, 0], { part: 2 }),
  stones: (k) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const [x, z] = [Math.cos(a) * 0.92, Math.sin(a) * 0.92];
      const h = [0.72, 0.7, 0.76, 0.46, 0.72, 0.74, 0.6, 0.7][i];
      k.box(0.2, h + ROOT, 0.13, i % 2 ? STONE : '#b7b3a7', [x, -ROOT, z], {
        turn: [0, Math.PI / 2 - a, i === 3 ? 0.12 : 0],
      });
    }
    for (const i of [0, 4]) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      k.box(0.86, 0.13, 0.17, STONE_DARK, [Math.cos(a) * 0.86, 0.72, Math.sin(a) * 0.86], {
        turn: [0, Math.PI / 2 - a, 0],
      });
    }
    return k.box(0.5, 0.14 + ROOT, 0.26, STONE_DARK, [0, -ROOT, 0]);
  },
  temple: TEMPLE,
  graves: (k) => {
    for (const [x, z, r, h] of [
      [-0.42, -0.2, 0.1, 0.34],
      [0, -0.24, -0.06, 0.28],
      [0.4, -0.18, 0.05, 0.36],
      [-0.22, 0.26, -0.12, 0.26],
      [0.24, 0.28, 0.16, 0.3],
    ])
      k.box(0.2, h + 0.3, 0.07, STONE, [x, -0.3, z], { turn: [r, 0, r] }).box(
        0.22,
        0.05,
        0.36,
        '#6b5a45',
        [x, -0.01, z + 0.22],
      );
    return k
      .box(0.05, 0.62, 0.05, STONE_DARK, [0.72, -0.1, 0.05])
      .box(0.26, 0.05, 0.05, STONE_DARK, [0.72, 0.32, 0.05]);
  },
  tent: TENT,
  campfire: FIRE,
  flag: (k) =>
    k
      .tube(0.025, 0.03, 1.5 + 0.3, WOOD, [0, -0.3, 0], 6)
      .ball(0.05, '#d9b45a', [0, 1.52, 0], {}, 0)
      .box(0.52, 0.34, 0.02, '#ffffff', [0.28, 1.1, 0], { part: 1 })
      .add(new ConeGeometry(0.17, 0.2, 4), '#ffffff', {
        at: [0.62, 1.27, 0],
        turn: [0, 0, -Math.PI / 2],
        scale: [1, 1, 0.08],
        part: 1,
      }),
  boat: (k) => BOAT(k, 1).box(0.05, 0.05, 0.5, '#c9a878', [0, 0.16, 0]),
  ship: (k) =>
    BOAT(k, 2)
      .tube(0.03, 0.04, 1.5, WOOD, [0.12, 0.1, 0], 6)
      .tube(0.025, 0.03, 1.1, WOOD, [-0.52, 0.1, 0], 6)
      .box(0.03, 0.62, 0.86, '#ffffff', [0.17, 0.72, 0], { part: 1 })
      .box(0.03, 0.34, 0.62, '#f2f2f2', [0.17, 1.38, 0], { part: 1 })
      .box(0.03, 0.5, 0.66, '#ffffff', [-0.47, 0.56, 0], { part: 1 })
      .box(0.46, 0.22, 0.48, WOOD, [-0.72, 0.28, 0])
      .box(0.02, 0.09, 0.3, GLOW, [-0.96, 0.36, 0], { part: 2 }),
  cave: (k) =>
    k
      .add(new IcosahedronGeometry(0.62, 1), '#ffffff', {
        at: [0, 0.1, -0.12],
        scale: [1.1, 0.85, 0.8],
        part: 1,
      })
      .ball(0.26, '#d8d8d8', [-0.55, 0.05, 0.18], { part: 1 }, 0)
      .ball(0.22, '#e6e6e6', [0.56, 0.04, 0.2], { part: 1 }, 0)
      .add(new CylinderGeometry(0.27, 0.3, 0.2, 10), '#14110f', {
        at: [0, 0.12, 0.34],
        turn: [Math.PI / 2, 0, 0],
      }),
  portal: (k) =>
    k
      .box(1.1, 0.12 + ROOT, 0.5, STONE_DARK, [0, -ROOT, 0])
      .add(new TorusGeometry(0.46, 0.09, 6, 18), STONE, { at: [0, 0.62, 0] })
      .add(new CylinderGeometry(0.4, 0.4, 0.03, 18), '#ffffff', {
        at: [0, 0.62, 0],
        turn: [Math.PI / 2, 0, 0],
        part: 1,
      })
      .ball(0.07, '#ffe9a6', [0, 1.13, 0], { part: 2 }, 0),
  crystal: (k) => {
    TREES.crystal(k);
    return k
      .tube(0.03, 0.2, 1.7, '#ffffff', [0.05, -0.3, -0.18], 6, { part: 1, turn: [-0.12, 0, -0.1] })
      .tube(0.02, 0.12, 0.8, '#e2e8f2', [-0.3, -0.2, -0.1], 6, { part: 1, turn: [-0.2, 0, 0.6] });
  },
  bigtree: (k) => {
    k.tube(0.16, 0.34, 1.5 + ROOT, '#6f5138', [0, -ROOT, 0], 9);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.tube(0.03, 0.1, 0.62, '#6f5138', [Math.cos(a) * 0.32, -0.22, Math.sin(a) * 0.32], 5, {
        turn: [-Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75],
      });
    }
    for (const [x, y, z, r, c] of [
      [0, 1.95, 0, 0.72, '#ffffff'],
      [0.62, 1.6, 0.2, 0.5, '#dfe6d6'],
      [-0.6, 1.65, 0.12, 0.52, '#d3dcc9'],
      [0.1, 1.55, 0.62, 0.48, '#eaf0e2'],
      [-0.08, 1.6, -0.62, 0.5, '#c9d2c0'],
    ] as const)
      k.ball(r, c, [x, y, z], { part: 1, scale: [1, 0.8, 1] });
    return k;
  },
  bones: (k) => {
    for (let i = 0; i < 6; i++) {
      const x = -0.75 + i * 0.27;
      const s = 0.42 - Math.abs(i - 2) * 0.045;
      k.add(new TorusGeometry(s, 0.035, 5, 12, Math.PI), '#ece4d0', {
        at: [x, -0.02, 0],
        turn: [0, Math.PI / 2, 0],
      });
      k.ball(0.07, '#dfd6c0', [x, s - 0.02, 0], {}, 0);
    }
    return k
      .add(new IcosahedronGeometry(0.24, 1), '#f1ead8', {
        at: [1, 0.18, 0],
        scale: [1.35, 0.85, 0.9],
      })
      .ball(0.06, '#2a2420', [1.12, 0.26, 0.16], {}, 0)
      .ball(0.06, '#2a2420', [1.12, 0.26, -0.16], {}, 0)
      .cone(0.05, 0.34, '#e4dbc4', [0.82, 0.3, 0.14], 5, { turn: [0.2, 0, 0.8] })
      .cone(0.05, 0.34, '#e4dbc4', [0.82, 0.3, -0.14], 5, { turn: [-0.2, 0, 0.8] });
  },
  witchhut: (k) =>
    k
      .tube(0.05, 0.06, 0.6 + ROOT, WOOD, [-0.26, -ROOT, -0.2], 5)
      .tube(0.05, 0.06, 0.6 + ROOT, WOOD, [0.26, -ROOT, -0.2], 5)
      .tube(0.05, 0.06, 0.6 + ROOT, WOOD, [-0.26, -ROOT, 0.2], 5)
      .tube(0.05, 0.06, 0.6 + ROOT, WOOD, [0.26, -ROOT, 0.2], 5)
      .box(0.8, 0.07, 0.7, DARK, [0, 0.58, 0])
      .box(0.64, 0.42, 0.54, '#8a6a4c', [0, 0.65, 0])
      .box(0.14, 0.26, 0.03, DARK, [-0.12, 0.65, 0.27])
      .box(0.12, 0.12, 0.03, GLOW, [0.16, 0.8, 0.27], { part: 2 })
      .box(0.03, 0.12, 0.12, GLOW, [0.32, 0.8, 0], { part: 2 })
      .cone(0.6, 0.66, '#ffffff', [0, 1.05, 0], 6, { part: 1 })
      .cone(0.18, 0.44, '#ffffff', [0.05, 1.5, 0], 6, { part: 1, turn: [0, 0, -0.35] }),
};
function BOAT(k: Kit, length: number): Kit {
  const w = 0.24 + length * 0.09;
  return k
    .add(new CylinderGeometry(w, w * 0.55, 0.26, 4), WOOD, {
      at: [0, 0.08, 0],
      turn: [0, Math.PI / 4, 0],
      scale: [1.2, 1, 1],
    })
    .box(length * 0.62, 0.26, w * 1.2, WOOD, [0, -0.05, 0])
    .add(new ConeGeometry(w * 0.85, length * 0.4, 4), WOOD, {
      at: [length * 0.48, 0.08, 0],
      turn: [Math.PI / 4, 0, -Math.PI / 2],
      scale: [0.7, 1, 1],
    })
    .box(length * 0.6, 0.03, w * 0.95, '#c9a878', [0, 0.2, 0]);
}
/** 水上的東西停在水面，不插進地裡 */
export const FLOATS: ReadonlySet<ThingKind> = new Set(['boat', 'ship']);
export const thingGeometry = (kind: ThingKind): BufferGeometry =>
  THING_SHAPES[kind](new Kit()).done();

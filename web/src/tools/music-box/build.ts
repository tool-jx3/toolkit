/** 立體的音樂盒：盒身、蓋子、滾筒與音梳、發條鑰匙。只管形狀，畫面與光線在 stage.ts。 */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Quaternion,
  Shape,
  ShapeGeometry,
  ShapeUtils,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { frontLines, metalMaterial, textureOf, topLines, WOOD, woodMaterial } from './looks';
import type { MetalId, ShapeId, WoodId } from './model';
import { COMBS, type CombId, type Note, TICKS } from './music';

/** 盒身多高、壁多厚 */
export const BODY = 1.25;
const WALL = 0.16;
const FLOOR = 0.12;
type V2 = [x: number, z: number];

/* ---------- 外形 ---------- */

const ROUND = 72;
/** 沿著線每隔一樣長取一點（原本的點在凹口和尖端擠在一起，往裡縮時會打結） */
function even(pts: readonly V2[], count: number): V2[] {
  const far = [0];
  for (let i = 1; i <= pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i % pts.length]!];
    far.push(far[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const whole = far[pts.length]!;
  let k = 0;
  return Array.from({ length: count }, (_, i): V2 => {
    const want = ((i + 0.5) / count) * whole;
    while (far[k + 1]! < want) k++;
    const [a, b] = [pts[k]!, pts[(k + 1) % pts.length]!];
    const f = (want - far[k]!) / (far[k + 1]! - far[k]!);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  });
}
/** 俯看的外框（z 往前），逆時針 */
function outline(shape: ShapeId): V2[] {
  if (shape === 'round')
    return Array.from({ length: ROUND }, (_, i): V2 => {
      const a = (i / ROUND) * Math.PI * 2;
      return [Math.cos(a) * 2.2, Math.sin(a) * 2.2];
    });
  if (shape === 'octagon') {
    const [w, d, c] = [2.35, 1.95, 0.9];
    return [
      [w, -d + c],
      [w, d - c],
      [w - c, d],
      [-w + c, d],
      [-w, d - c],
      [-w, -d + c],
      [-w + c, -d],
      [w - c, -d],
    ];
  }
  if (shape === 'heart') {
    const fine = Array.from({ length: 1440 }, (_, i): V2 => {
      const t = (i / 1440) * Math.PI * 2;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return [16 * Math.sin(t) ** 3 * 0.158, -(y + 2.6) * 0.15];
    }).reverse();
    return even(fine, 84);
  }
  const [w, d, r] = [2.6, 1.72, 0.3];
  const out: V2[] = [];
  for (const [cx, cz, from] of [
    [w - r, d - r, 0],
    [-w + r, d - r, 1],
    [-w + r, -d + r, 2],
    [w - r, -d + r, 3],
  ] as const)
    for (let i = 0; i <= 8; i++) {
      const a = ((from + i / 8) * Math.PI) / 2;
      out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  return out;
}
/** 往裡縮（負的是往外） */
function inset(pts: readonly V2[], by: number): V2[] {
  const n = pts.length;
  let area = 0;
  pts.forEach(([x, z], i) => {
    const [a, b] = pts[(i + 1) % n]!;
    area += x * b - a * z;
  });
  const side = Math.sign(area);
  return pts.map(([x, z], i) => {
    const a = pts[(i + n - 1) % n]!;
    const b = pts[(i + 1) % n]!;
    const u = new Vector2(x - a[0], z - a[1]).normalize();
    const v = new Vector2(b[0] - x, b[1] - z).normalize();
    const m = new Vector2(-(u.y + v.y), u.x + v.x).normalize();
    const k = Math.min(1.5, 1 / Math.max(0.3, m.x * -u.y + m.y * u.x));
    return [x + m.x * by * k * side, z + m.y * by * k * side];
  });
}
/* 擠出的形狀躺平時 y 變成 −z，所以這裡先反過來 */
const flat = (pts: readonly V2[]) => pts.map(([x, z]) => new Vector2(x, -z));
/** 外框逆時針、洞順時針：方向一樣的話，洞的內側會變成看不見的背面 */
const turn = (pts: Vector2[], clockwise: boolean) =>
  ShapeUtils.isClockWise(pts) === clockwise ? pts : pts.reverse();
const solid = (pts: readonly V2[], hole?: readonly V2[]) => {
  const s = new Shape(turn(flat(pts), false));
  if (hole) s.holes.push(new Path(turn(flat(hole), true)));
  return s;
};
function slab(s: Shape, high: number, bevel = 0.03): BufferGeometry {
  const b = Math.min(bevel, high / 3);
  const g = new ExtrudeGeometry(s, {
    depth: high - b * 2,
    bevelEnabled: b > 0,
    bevelSize: b,
    bevelThickness: b,
    bevelOffset: -b,
    bevelSegments: 3,
    curveSegments: 1,
  });
  g.translate(0, 0, b);
  g.rotateX(-Math.PI / 2);
  return g;
}
/** 平放的一片，貼圖撐滿外框的範圍；down：朝下 */
function sheetOf(pts: readonly V2[], down = false): { geo: BufferGeometry; ratio: number } {
  const geo = new ShapeGeometry(new Shape(flat(pts)));
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  /* 下面轉成平放之後，外框的數字會跟著變 */
  const ratio = (max.x - min.x) / (max.y - min.y);
  const pos = geo.attributes.position!;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - min.x) / (max.x - min.x);
    uv[i * 2 + 1] = (pos.getY(i) - min.y) / (max.y - min.y);
    /* 蓋子打開之後，後緣在下面、前緣在上面 */
    if (down) uv[i * 2 + 1] = 1 - uv[i * 2 + 1]!;
  }
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.rotateX(-Math.PI / 2);
  return { geo, ratio };
}
const mesh = (
  to: Group,
  geo: BufferGeometry,
  mat: Material,
  at: readonly [number, number, number] = [0, 0, 0],
): Mesh => {
  const m = new Mesh(geo, mat);
  m.position.set(...at);
  m.castShadow = true;
  m.receiveShadow = true;
  to.add(m);
  return m;
};

export interface CaseParts {
  root: Group;
  /** 繞著後緣轉 */
  lid: Group;
  /** 蓋子裡面貼圖的那一片 */
  panel: Mesh<BufferGeometry, MeshStandardMaterial>;
  panelRatio: number;
  /** 前後多深：蓋子打開之後就是多高 */
  deep: number;
  handle: Group;
  /** 機芯、人偶站的位置 */
  works: { at: [number, number, number]; scale: number };
  stand: [number, number, number];
}
const PLACE: Record<ShapeId, { works: [number, number]; scale: number; stand: [number, number] }> =
  {
    rect: { works: [-0.72, 0.1], scale: 1, stand: [1.55, -0.1] },
    octagon: { works: [0, 0.72], scale: 0.92, stand: [0, -1.0] },
    round: { works: [0, 0.68], scale: 0.86, stand: [0, -1.1] },
    heart: { works: [0, 0.18], scale: 0.8, stand: [0, -1.12] },
  };

/** 鉸鏈離中間多遠（半寬的幾倍） */
const HINGE: Record<ShapeId, number> = { rect: 0.55, octagon: 0.45, round: 0.14, heart: 0.5 };

export function makeCase(o: {
  shape: ShapeId;
  wood: WoodId;
  metal: MetalId;
  velvet: string;
  handle: 'key' | 'crank';
}): CaseParts {
  const root = new Group();
  const wood = woodMaterial(o.wood);
  const glass = WOOD[o.wood].kind === 'glass';
  const metal = metalMaterial(o.metal);
  const cloth = new MeshPhysicalMaterial({
    color: o.velvet,
    roughness: 0.95,
    sheen: 1,
    sheenRoughness: 0.45,
    sheenColor: new Color(o.velvet).lerp(new Color('#ffffff'), 0.35),
  });
  const out = outline(o.shape);
  const back = Math.min(...out.map((p) => p[1]));
  const right = Math.max(...out.map((p) => p[0]));
  const front = Math.max(...out.map((p) => p[1]));

  const walls = mesh(root, slab(solid(out, inset(out, WALL)), BODY), wood);
  mesh(root, slab(solid(inset(out, 0.02)), FLOOR, 0.02), glass ? metal : wood);
  if (glass) walls.renderOrder = 4;
  else
    mesh(
      root,
      slab(solid(inset(out, WALL - 0.005), inset(out, WALL + 0.035)), BODY - 0.09, 0.008),
      cloth,
      [0, 0.02, 0],
    );
  mesh(root, sheetOf(inset(out, WALL)).geo, cloth, [0, FLOOR + 0.012, 0]).castShadow = false;
  /* 金屬邊條 */
  for (const [y, h, by] of [
    [-0.035, 0.11, 0.045],
    [BODY - 0.07, 0.05, 0.018],
  ] as const)
    mesh(root, slab(solid(inset(out, -by), inset(out, 0.02)), h, 0.014), metal, [0, y, 0]);
  /* 四隻腳 */
  for (const [x, z] of [
    [-0.72, 0.62],
    [0.72, 0.62],
    [-0.72, -0.7],
    [0.72, -0.7],
  ] as const) {
    const heart = o.shape === 'heart' && z > 0;
    mesh(root, new SphereGeometry(0.15, 20, 14), metal, [
      right * x * (heart ? 0.45 : 1),
      -0.12,
      (z > 0 ? front : -back) * z * (heart ? 0.9 : 1),
    ]);
  }
  /* 正面的描金與鑰匙孔 */
  const gilt = WOOD[o.wood].lines;
  if (gilt && (o.shape === 'rect' || o.shape === 'octagon')) {
    const wide = o.shape === 'rect' ? 4.1 : 2.7;
    const m = mesh(
      root,
      new PlaneGeometry(wide, wide / 4.4),
      new MeshStandardMaterial({
        map: textureOf(frontLines(gilt)),
        transparent: true,
        metalness: 0.75,
        roughness: 0.35,
        depthWrite: false,
      }),
      [0, BODY * 0.47, front + 0.006],
    );
    m.castShadow = false;
  }
  if (o.shape !== 'heart') {
    const clasp = new Group();
    clasp.position.set(0, BODY - 0.1, front + 0.03);
    mesh(clasp, new BoxGeometry(0.34, 0.2, 0.05), metal);
    mesh(clasp, new SphereGeometry(0.055, 16, 12), metal, [0, -0.03, 0.045]);
    root.add(clasp);
  }

  /* 蓋子：原點在後緣 */
  const lid = new Group();
  lid.position.set(0, BODY + 0.004, back + 0.05);
  const shift = -back - 0.05;
  const top = mesh(lid, slab(solid(out), 0.17, 0.045), wood, [0, 0, shift]);
  if (glass) top.renderOrder = 4;
  mesh(lid, slab(solid(inset(out, -0.018), inset(out, 0.02)), 0.045, 0.012), metal, [
    0,
    0.01,
    shift,
  ]);
  const inside = inset(out, 0.24);
  mesh(lid, slab(solid(inset(out, 0.17), inside), 0.05, 0.015), metal, [0, -0.028, shift]);
  const sheet = sheetOf(inside, true);
  const panel = mesh(
    lid,
    sheet.geo,
    new MeshStandardMaterial({ roughness: 0.8, side: DoubleSide }),
    [0, -0.006, shift],
  ) as Mesh<BufferGeometry, MeshStandardMaterial>;
  panel.castShadow = false;
  if (gilt) {
    const deco = sheetOf(inset(out, 0.12));
    mesh(
      lid,
      deco.geo,
      new MeshStandardMaterial({
        map: textureOf(topLines(gilt)),
        transparent: true,
        metalness: 0.75,
        roughness: 0.35,
        depthWrite: false,
      }),
      [0, 0.174, shift],
    ).castShadow = false;
  }
  for (const s of [-1, 1])
    for (const t of [lid, root]) {
      const y = t === lid ? 0 : BODY;
      const h = mesh(t, new CylinderGeometry(0.045, 0.045, 0.3, 14), metal, [
        s * right * HINGE[o.shape],
        y,
        t === lid ? -0.03 : back + 0.02,
      ]);
      h.rotation.z = Math.PI / 2;
    }
  root.add(lid);

  /* 右邊的發條鑰匙或手搖把 */
  const place = PLACE[o.shape];
  const [hx, hz] =
    o.shape === 'heart' ? [2.36, -0.95] : o.shape === 'octagon' ? [2.36, 0] : [right, 0.1];
  const handle = new Group();
  handle.position.set(hx, 0.62, hz);
  const rod = (len: number, r: number, x: number, y = 0) => {
    const m = mesh(handle, new CylinderGeometry(r, r, len, 16), metal, [x, y, 0]);
    m.rotation.z = Math.PI / 2;
    return m;
  };
  rod(0.62, 0.05, 0.22);
  rod(0.05, 0.13, 0.03);
  if (o.handle === 'key') {
    for (const s of [-1, 1]) {
      const wing = mesh(handle, new TorusGeometry(0.17, 0.045, 12, 30), metal, [0.55, s * 0.2, 0]);
      wing.rotation.y = Math.PI / 2;
      wing.scale.set(1, 1.15, 1);
    }
    mesh(handle, new SphereGeometry(0.08, 16, 12), metal, [0.55, 0, 0]);
  } else {
    mesh(handle, new BoxGeometry(0.07, 0.78, 0.13), metal, [0.52, 0.33, 0]);
    rod(0.42, 0.035, 0.74, 0.68);
    const grip = mesh(
      handle,
      new CylinderGeometry(0.085, 0.105, 0.36, 20),
      woodMaterial(glass ? 'walnut' : o.wood),
      [0.8, 0.68, 0],
    );
    grip.rotation.z = Math.PI / 2;
  }
  root.add(handle);
  return {
    root,
    lid,
    panel,
    panelRatio: sheet.ratio,
    deep: front - back,
    handle,
    works: { at: [place.works[0], FLOOR + 0.03, place.works[1]], scale: place.scale },
    stand: [place.stand[0], FLOOR + 0.02, place.stand[1]],
  };
}

/* ---------- 機芯 ---------- */

const CYL = { r: 0.4, len: 2.0, y: 0.54, z: -0.36 };
const TIP = CYL.z + CYL.r + 0.045;
const ROOT_Z = 0.66;
/** 直接指定每樣東西轉到哪裡（弧度）：玩家的網頁要一段接得起來的動畫 */
export interface Spin {
  drum: number;
  fan: number;
  spring: number;
  figure: number;
  handle: number;
}
export interface Works {
  root: Group;
  /** beat：第幾拍；ages：每根齒上次被撥之後過了幾秒 */
  move(beat: number, ages: ReadonlyMap<number, number>, glow: Color, spin?: Spin): void;
  /** 每根齒的尖端與根部（世界座標） */
  tips(): Map<number, [tip: Vector3, base: Vector3]>;
}
/** 滾筒上的一根針：齒的位置、角度（0～1 圈） */
export interface Pin {
  x: number;
  turn: number;
}
/** 齒在滾筒上的位置（−0.5～0.5），低音在左邊 */
export const toothX = (comb: CombId, p: number): number => {
  const teeth = COMBS[comb];
  const i = teeth.indexOf(p);
  if (i >= 0) return (i + 0.5) / teeth.length - 0.5;
  const near = teeth.findIndex((x) => x > p);
  return (near < 0 ? teeth.length : Math.max(0.2, near)) / teeth.length - 0.5;
};
export const pinsOf = (notes: readonly Note[], beats: number, comb: CombId): Pin[] => {
  const has = new Set(COMBS[comb]);
  return notes
    .filter((n) => has.has(n.p))
    .map((n) => ({ x: toothX(comb, n.p), turn: n.t / TICKS / beats }));
};
export function makeWorks(o: {
  comb: CombId;
  broken: readonly number[];
  pins: readonly Pin[];
  beats: number;
  metal: MetalId;
}): Works {
  const root = new Group();
  const brass = metalMaterial(o.metal === 'silver' ? 'gold' : o.metal, 0.02);
  const steel = new MeshStandardMaterial({ color: '#c9ced6', metalness: 1, roughness: 0.24 });
  const dark = new MeshStandardMaterial({ color: '#6b7079', metalness: 1, roughness: 0.4 });
  const teeth = COMBS[o.comb];

  /* 底座 */
  const plate = new Shape();
  const [w, d, r] = [1.52, 0.98, 0.12];
  plate.moveTo(-w + r, -d);
  plate.lineTo(w - r, -d).quadraticCurveTo(w, -d, w, -d + r);
  plate.lineTo(w, d - r).quadraticCurveTo(w, d, w - r, d);
  plate.lineTo(-w + r, d).quadraticCurveTo(-w, d, -w, d - r);
  plate.lineTo(-w, -d + r).quadraticCurveTo(-w, -d, -w + r, -d);
  mesh(root, slab(plate, 0.09, 0.02), brass);
  for (const [x, z] of [
    [-1.38, 0.84],
    [1.38, 0.84],
    [-1.38, -0.84],
    [1.38, -0.84],
  ] as const) {
    mesh(root, new CylinderGeometry(0.075, 0.075, 0.05, 18), steel, [x, 0.105, z]);
    mesh(root, new BoxGeometry(0.12, 0.012, 0.02), dark, [x, 0.132, z]).rotation.y = x + z;
  }

  /* 滾筒與針 */
  const drum = new Group();
  drum.position.set(0, CYL.y, CYL.z);
  const side = (len: number, rad: number, x: number, mat: Material, seg = 48) => {
    const m = mesh(drum, new CylinderGeometry(rad, rad, len, seg), mat, [x, 0, 0]);
    m.rotation.z = Math.PI / 2;
    return m;
  };
  side(CYL.len, CYL.r, 0, brass);
  for (const s of [-1, 1]) {
    side(0.05, CYL.r + 0.035, s * (CYL.len / 2 + 0.025), brass);
    side(0.2, 0.07, s * (CYL.len / 2 + 0.12), steel, 16);
  }
  if (o.pins.length) {
    const pin = new CylinderGeometry(0.0085, 0.012, 0.055, 6);
    const many = new InstancedMesh(pin, steel, o.pins.length);
    const q = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const m4 = new Matrix4();
    const one = new Vector3(1, 1, 1);
    o.pins.forEach((p, i) => {
      const a = -p.turn * Math.PI * 2;
      const dir = new Vector3(0, Math.sin(a), Math.cos(a));
      m4.compose(
        dir
          .clone()
          .multiplyScalar(CYL.r + 0.02)
          .setX(p.x * CYL.len * 0.96),
        q.setFromUnitVectors(up, dir),
        one,
      );
      many.setMatrixAt(i, m4);
    });
    drum.add(many);
  }
  root.add(drum);

  /* 齒輪、發條盒、調速的小風扇 */
  const gear = (rad: number, n: number, thick: number) => {
    const s = new Shape();
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2;
      const q = i % 4 < 2 ? rad : rad * 0.87;
      if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    for (let i = 0; i < 4; i++) {
      const h = new Path();
      const a = (i * Math.PI) / 2;
      h.absarc(Math.cos(a) * rad * 0.5, Math.sin(a) * rad * 0.5, rad * 0.2, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
    const g = new ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 14 });
    g.translate(0, 0, -thick / 2);
    g.rotateY(Math.PI / 2);
    return g;
  };
  const big = new Group();
  big.position.set(-1.2, CYL.y, CYL.z);
  mesh(big, gear(0.47, 36, 0.05), brass);
  root.add(big);
  const spring = new Group();
  spring.position.set(-1.2, 0.36, 0.44);
  const barrel = mesh(spring, new CylinderGeometry(0.27, 0.27, 0.3, 36), brass);
  barrel.rotation.z = Math.PI / 2;
  mesh(spring, gear(0.33, 26, 0.05), steel, [-0.19, 0, 0]);
  const face = mesh(spring, new TorusGeometry(0.17, 0.02, 8, 30), dark, [0.155, 0, 0]);
  face.rotation.y = Math.PI / 2;
  root.add(spring);
  const fan = new Group();
  fan.position.set(1.24, 0.14, -0.3);
  mesh(fan, new CylinderGeometry(0.022, 0.022, 0.66, 12), steel, [0, 0.33, 0]);
  for (let i = 0; i < 2; i++) {
    const b = mesh(fan, new BoxGeometry(0.4, 0.22, 0.012), brass, [0, 0.53, 0]);
    b.rotation.y = (i * Math.PI) / 2;
  }
  mesh(fan, new CylinderGeometry(0.075, 0.075, 0.07, 18), brass, [0, 0.12, 0]);
  root.add(fan);
  for (const x of [-1.07, 1.07]) {
    const post = mesh(root, new BoxGeometry(0.07, 0.62, 0.34), brass, [x, 0.36, CYL.z]);
    post.castShadow = true;
  }

  /* 音梳：低音的齒長，高音的短 */
  const pitchW = (CYL.len * 0.96) / teeth.length;
  mesh(root, new BoxGeometry(CYL.len + 0.1, 0.09, 0.3), steel, [0, CYL.y, ROOT_Z + 0.13]);
  mesh(root, new BoxGeometry(CYL.len, CYL.y - 0.13, 0.22), brass, [
    0,
    CYL.y / 2 + 0.03,
    ROOT_Z + 0.15,
  ]);
  for (const x of [-0.72, 0, 0.72]) {
    mesh(root, new CylinderGeometry(0.075, 0.075, 0.05, 20), dark, [
      x,
      CYL.y + 0.065,
      ROOT_Z + 0.15,
    ]);
    mesh(root, new BoxGeometry(0.12, 0.012, 0.02), steel, [
      x,
      CYL.y + 0.09,
      ROOT_Z + 0.15,
    ]).rotation.y = x * 3 + 0.5;
  }
  const tooth = new BoxGeometry(1, 1, 1);
  tooth.translate(0, 0, -0.5);
  const bars = new InstancedMesh(
    tooth,
    new MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.22 }),
    teeth.length,
  );
  bars.castShadow = true;
  bars.receiveShadow = true;
  const plainColor = new Color('#cdd3dc');
  /* 會亮的部分另外疊一層：金屬本身不發光 */
  const lights = new InstancedMesh(
    tooth,
    new MeshBasicMaterial({
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    teeth.length,
  );
  root.add(bars, lights);
  const at = (i: number) => {
    const f = teeth.length > 1 ? i / (teeth.length - 1) : 0;
    const x = ((i + 0.5) / teeth.length - 0.5) * CYL.len * 0.96;
    const cut = o.broken.includes(teeth[i]!);
    /* 底下的根部跟著斜，看起來像一把梳子 */
    const base = ROOT_Z - 0.3 * f ** 0.8;
    return { x, base, long: (base - TIP) * (cut ? 0.32 : 1), cut };
  };
  teeth.forEach((_, i) => {
    const t = at(i);
    /* 根部：從齒根到梳背補滿 */
    const fill = ROOT_Z - t.base + 0.02;
    mesh(root, new BoxGeometry(pitchW * 1.001, 0.075, fill), steel, [
      t.x,
      CYL.y,
      t.base + fill / 2,
    ]);
  });
  const m4 = new Matrix4();
  const q = new Quaternion();
  const side1 = new Vector3(1, 0, 0);
  const black = new Color('#000000');
  const tint = new Color();
  return {
    root,
    move(beat, ages, glow, spin) {
      drum.rotation.x = spin ? -spin.drum : -((beat / o.beats) * Math.PI * 2);
      big.rotation.x = drum.rotation.x;
      spring.rotation.x = spin ? spin.spring : -drum.rotation.x * 1.6;
      fan.rotation.y = spin ? -spin.fan : -beat * 7;
      teeth.forEach((p, i) => {
        const t = at(i);
        const age = ages.get(p);
        const hot = age === undefined || age < 0 ? 0 : Math.exp(-age * 3.2);
        /* 真的振動快到看不見；畫成慢一點的抖動，輸出影片時也一樣 */
        const bend = t.cut ? 0 : hot * 0.085 * Math.sin((age ?? 0) * 95 + 1.2);
        q.setFromAxisAngle(side1, -bend);
        m4.compose(new Vector3(t.x, CYL.y, t.base), q, new Vector3(pitchW * 0.74, 0.042, t.long));
        bars.setMatrixAt(i, m4);
        bars.setColorAt(i, plainColor);
        m4.compose(
          new Vector3(t.x, CYL.y + 0.024, t.base),
          q,
          new Vector3(pitchW * 0.74, 0.004, hot > 0.02 && !t.cut ? t.long : 0.0001),
        );
        lights.setMatrixAt(i, m4);
        lights.setColorAt(i, tint.copy(black).lerp(glow, Math.min(1, hot * 1.3)));
      });
      bars.instanceMatrix.needsUpdate = true;
      lights.instanceMatrix.needsUpdate = true;
      if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
      if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
    },
    tips() {
      root.updateWorldMatrix(true, false);
      return new Map(
        teeth.map((p, i) => {
          const t = at(i);
          const to = (z: number) =>
            new Vector3(t.x, CYL.y + 0.05, z).applyMatrix4(root.matrixWorld);
          return [p, [to(TIP + 0.03), to(t.base)]];
        }),
      );
    },
  };
}

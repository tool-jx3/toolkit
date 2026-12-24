/**
 * 立體骰子：先在背景把物理跑完，看每顆骰子最後哪一面朝上，再把真正擲出來的數字貼到那一面，最後照錄好的動作播。
 * 所以滾出來的一定是聊天裡的結果。沒有對應形狀的骰子（D7、D100…）不滾，畫面用數字帶過。
 */
import {
  Body,
  ContactMaterial,
  ConvexPolyhedron,
  Material,
  Plane,
  Quaternion,
  Sphere,
  Vec3,
  World,
} from 'cannon-es';
import * as THREE from 'three';
import { readableTextColor } from '@/core/color';
import { disposeObject } from '@/core/three';
import type { DiceFace } from './model';

const SHAPED = [4, 6, 8, 10, 12, 20] as const;
type Sides = (typeof SHAPED)[number];
const isSides = (n: number): n is Sides => (SHAPED as readonly number[]).includes(n);

/** 把擲骰的結果變成要滾的骰子：D100、D10 的十位拆成十面骰，太多顆時只滾前面幾顆 */
export interface Rolling {
  sides: Sides;
  value: number;
  label?: string;
}
export const MAX_DICE = 12;
export function toRolling(faces: readonly DiceFace[]): Rolling[] {
  const out: Rolling[] = [];
  for (const f of faces) {
    if (f.sides === 100 && f.value >= 1 && f.value <= 100) {
      const tens = Math.floor((f.value % 100) / 10);
      out.push({ sides: 10, value: tens === 0 ? 10 : tens, label: `${tens}0` });
      out.push({
        sides: 10,
        value: f.value % 10 === 0 ? 10 : f.value % 10,
        label: String(f.value % 10),
      });
    } else if (isSides(f.sides) && f.value >= 1 && f.value <= f.sides)
      out.push({ sides: f.sides, value: f.value });
    else if (f.sides === 3 || f.sides === 2) out.push({ sides: 6, value: f.value });
  }
  return out.slice(0, MAX_DICE);
}

interface Solid {
  points: THREE.Vector3[];
  /** 每一面的頂點（從外面看逆時針） */
  faces: number[][];
  normals: THREE.Vector3[];
}
const solids = new Map<Sides, Solid>();
function solidOf(sides: Sides): Solid {
  const have = solids.get(sides);
  if (have) return have;
  let g: THREE.BufferGeometry;
  if (sides === 4) g = new THREE.TetrahedronGeometry(1.15);
  else if (sides === 6) g = new THREE.BoxGeometry(1.35, 1.35, 1.35);
  else if (sides === 8) g = new THREE.OctahedronGeometry(1.1);
  else if (sides === 12) g = new THREE.DodecahedronGeometry(1.1);
  else if (sides === 20) g = new THREE.IcosahedronGeometry(1.15);
  else {
    /* 五方偏方面體：上下兩個尖角、中間十個點 */
    const v: number[] = [0, 1.1, 0, 0, -1.1, 0];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      v.push(Math.cos(a) * 1.02, i % 2 ? -0.116 : 0.116, Math.sin(a) * 1.02);
    }
    const idx: number[] = [];
    for (let i = 0; i < 5; i++) {
      const q = (k: number) => 2 + ((2 * i + k + 10) % 10);
      idx.push(0, q(2), q(1), 0, q(1), q(0));
      idx.push(1, q(1), q(2), 1, q(2), q(3));
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
  }
  const flat = g.index ? g.toNonIndexed() : g;
  const pos = flat.getAttribute('position');
  const points: THREE.Vector3[] = [];
  const at = (i: number): number => {
    const p = new THREE.Vector3().fromBufferAttribute(pos, i);
    const found = points.findIndex((q) => q.distanceTo(p) < 1e-3);
    if (found >= 0) return found;
    points.push(p);
    return points.length - 1;
  };
  const groups: { n: THREE.Vector3; set: Set<number> }[] = [];
  for (let i = 0; i < pos.count; i += 3) {
    const tri = [at(i), at(i + 1), at(i + 2)];
    const [a, b, c] = tri.map((k) => points[k]!) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (n.dot(a) < 0) n.negate();
    const same = groups.find((v) => v.n.dot(n) > 0.995);
    if (same) for (const k of tri) same.set.add(k);
    else groups.push({ n, set: new Set(tri) });
  }
  const faces = groups.map(({ n, set }) => {
    const mid = center([...set].map((k) => points[k]!));
    const x = points[[...set][0]!]!.clone().sub(mid).normalize();
    const y = n.clone().cross(x);
    const angle = (k: number) => {
      const d = points[k]!.clone().sub(mid);
      return Math.atan2(d.dot(y), d.dot(x));
    };
    return [...set].sort((a, b) => angle(a) - angle(b));
  });
  g.dispose();
  const solid = { points, faces, normals: groups.map((v) => v.n) };
  solids.set(sides, solid);
  return solid;
}
const center = (list: readonly THREE.Vector3[]) =>
  list.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / list.length);

const numbers = new Map<string, THREE.Texture>();
function numberTexture(text: string, color: string): THREE.Texture {
  const key = `${text}/${color}`;
  const have = numbers.get(key);
  if (have) return have;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 ${text.length > 1 ? 76 : 92}px system-ui, sans-serif`;
  g.fillText(text, 64, 68);
  if (text === '6' || text === '9') g.fillRect(40, 110, 48, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  numbers.set(key, t);
  return t;
}
/** 朝上的面是 `top`、要顯示 `value` 時，每一面印什麼：把兩面的數字對調 */
export function labelsFor(sides: number, top: number, value: number): number[] {
  const out = Array.from({ length: sides }, (_, i) => i + 1);
  const from = value - 1;
  out[from] = out[top]!;
  out[top] = value;
  return out;
}

function buildDie(r: Rolling, top: number, color: string): THREE.Group {
  const s = solidOf(r.sides);
  const group = new THREE.Group();
  const pos: number[] = [];
  for (const f of s.faces)
    for (let i = 1; i + 1 < f.length; i++)
      for (const k of [f[0]!, f[i]!, f[i + 1]!]) pos.push(...s.points[k]!.toArray());
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.05 }),
  );
  mesh.castShadow = true;
  group.add(mesh);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(g, 10),
    new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }),
  );
  group.add(edges);
  const ink = readableTextColor(color);
  const labels = labelsFor(r.sides, top, r.value);
  const paper = (
    text: string,
    at: THREE.Vector3,
    n: THREE.Vector3,
    up: THREE.Vector3,
    size: number,
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({
        map: numberTexture(text, ink),
        transparent: true,
        depthWrite: false,
      }),
    );
    const y = up.clone().addScaledVector(n, -up.dot(n)).normalize();
    const x = y.clone().cross(n);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n));
    m.position.copy(at).addScaledVector(n, 0.012);
    group.add(m);
  };
  s.faces.forEach((f, i) => {
    const mid = center(f.map((k) => s.points[k]!));
    const n = s.normals[i]!;
    if (r.sides === 4) {
      /* 四面骰看朝上的角：每一面的三個角各印那個角的數字 */
      for (const k of f) {
        const p = s.points[k]!;
        paper(String(labels[k]!), mid.clone().lerp(p, 0.5), n, p.clone().sub(mid), 0.62);
      }
      return;
    }
    const v = labels[i]!;
    const text =
      r.label !== undefined
        ? r.label.length === 2
          ? `${v % 10}0`
          : String(v % 10)
        : r.sides === 10 && v === 10
          ? '10'
          : String(v);
    const up =
      r.sides === 10
        ? s.points[f.find((k) => Math.abs(s.points[k]!.y) > 1) ?? f[0]!]!.clone().sub(mid)
        : s.points[f[0]!]!.clone().sub(mid);
    paper(text, mid, n, up, { 6: 1.0, 8: 0.7, 10: 0.62, 12: 0.72, 20: 0.52 }[r.sides]);
  });
  return group;
}

interface Track {
  p: Float32Array;
  q: Float32Array;
  top: number;
}
const STEP = 1 / 60;

export function simulate(
  list: readonly Rolling[],
  half: { x: number; z: number },
  random: () => number,
): { tracks: Track[]; steps: number } {
  const world = new World({ gravity: new Vec3(0, -42, 0) });
  world.allowSleep = true;
  const table = new Material('table');
  const die = new Material('die');
  world.addContactMaterial(new ContactMaterial(table, die, { friction: 0.12, restitution: 0.42 }));
  world.addContactMaterial(new ContactMaterial(die, die, { friction: 0.05, restitution: 0.5 }));
  const wall = (x: number, y: number, z: number, axis: Vec3, angle: number) => {
    const b = new Body({
      mass: 0,
      material: table,
      shape: new Plane(),
      position: new Vec3(x, y, z),
    });
    b.quaternion.setFromAxisAngle(axis, angle);
    world.addBody(b);
  };
  const X = new Vec3(1, 0, 0);
  const Y = new Vec3(0, 1, 0);
  wall(0, 0, 0, X, -Math.PI / 2);
  wall(0, 0, -half.z, X, 0);
  wall(0, 0, half.z, X, Math.PI);
  wall(-half.x, 0, 0, Y, Math.PI / 2);
  wall(half.x, 0, 0, Y, -Math.PI / 2);
  const bodies = list.map((r, i) => {
    const s = solidOf(r.sides);
    const b = new Body({ mass: 1, material: die, angularDamping: 0.12, linearDamping: 0.08 });
    /* 桌子用真的形狀，骰子之間用球（快很多，看不出差別） */
    const hull = new ConvexPolyhedron({
      vertices: s.points.map((p) => new Vec3(p.x, p.y, p.z)),
      faces: s.faces.map((f) => [...f]),
    });
    hull.collisionFilterGroup = 2;
    hull.collisionFilterMask = 1;
    b.addShape(hull);
    const ball = new Sphere(0.95);
    ball.collisionFilterGroup = 4;
    ball.collisionFilterMask = 4;
    b.addShape(ball);
    const row = i % 4;
    b.position.set(
      -half.x + 1.6 + row * 0.5,
      3 + (i % 3) * 2.1,
      (row - 1.5) * Math.min(2.1, half.z / 2.4) + Math.floor(i / 4) * 0.4,
    );
    b.velocity.set(half.x * 1.5 + random() * 5, 2 + random() * 3, (random() - 0.5) * 8);
    b.angularVelocity.set((random() - 0.5) * 26, (random() - 0.5) * 26, -8 - random() * 14);
    b.quaternion.setFromEuler(random() * 6, random() * 6, random() * 6);
    b.allowSleep = true;
    b.sleepSpeedLimit = 0.35;
    b.sleepTimeLimit = 0.2;
    world.addBody(b);
    return b;
  });
  const max = 260;
  const tracks: Track[] = list.map(() => ({
    p: new Float32Array(max * 3),
    q: new Float32Array(max * 4),
    top: 0,
  }));
  let steps = 0;
  while (steps < max) {
    bodies.forEach((b, i) => {
      tracks[i]!.p.set([b.position.x, b.position.y, b.position.z], steps * 3);
      tracks[i]!.q.set([b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], steps * 4);
    });
    steps += 1;
    if (steps > 30 && bodies.every((b) => b.sleepState === Body.SLEEPING)) break;
    world.step(STEP);
  }
  bodies.forEach((b, i) => {
    const s = solidOf(list[i]!.sides);
    const q = new Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    const up = (list[i]!.sides === 4 ? s.points : s.normals).map(
      (v) => q.vmult(new Vec3(v.x, v.y, v.z)).y,
    );
    tracks[i]!.top = up.indexOf(Math.max(...up));
  });
  return { tracks, steps };
}

export interface DiceStage {
  roll(list: readonly Rolling[], color: string): void;
  resize(w: number, h: number): void;
  dispose(): void;
}
/** 蓋在桌面上的透明畫布；骰子停下來一會兒就淡出 */
export function createDiceStage(
  canvas: HTMLCanvasElement,
  random: () => number = Math.random,
): DiceStage {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  camera.position.set(0, 24, 7);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8b93a5', 2.1));
  const sun = new THREE.DirectionalLight('#ffffff', 2.4);
  sun.position.set(-6, 16, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 });
  scene.add(sun);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ opacity: 0.35 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const half = { x: 8, z: 5 };
  const throws: {
    group: THREE.Group;
    dice: THREE.Group[];
    tracks: Track[];
    steps: number;
    start: number;
  }[] = [];
  let raf = 0;
  const HOLD = 1500;
  const FADE = 450;
  const a = new THREE.Quaternion();
  const b = new THREE.Quaternion();
  const frame = () => {
    raf = 0;
    const now = performance.now();
    for (const t of [...throws]) {
      const ms = now - t.start;
      const end = t.steps * STEP * 1000;
      const f = Math.min(t.steps - 1, ms / 1000 / STEP);
      const i = Math.floor(f);
      const j = Math.min(t.steps - 1, i + 1);
      const k = f - i;
      t.dice.forEach((d, n) => {
        const { p, q } = t.tracks[n]!;
        d.position.set(
          p[i * 3]! + (p[j * 3]! - p[i * 3]!) * k,
          p[i * 3 + 1]! + (p[j * 3 + 1]! - p[i * 3 + 1]!) * k,
          p[i * 3 + 2]! + (p[j * 3 + 2]! - p[i * 3 + 2]!) * k,
        );
        a.fromArray(q, i * 4);
        b.fromArray(q, j * 4);
        d.quaternion.copy(a).slerp(b, k);
        d.scale.setScalar(Math.max(0.001, 1 - Math.max(0, ms - end - HOLD) / FADE));
      });
      if (ms > end + HOLD + FADE) {
        scene.remove(t.group);
        clear(t.group);
        throws.splice(throws.indexOf(t), 1);
      }
    }
    renderer.render(scene, camera);
    if (throws.length) raf = requestAnimationFrame(frame);
  };
  /** 數字的貼圖是共用的，不跟著丟 */
  const clear = (g: THREE.Object3D) => {
    g.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial)
        o.material.map = null;
    });
    disposeObject(g);
  };
  return {
    roll(list, color) {
      if (list.length === 0) return;
      const { tracks, steps } = simulate(list, half, random);
      const group = new THREE.Group();
      const dice = list.map((r, i) => buildDie(r, tracks[i]!.top, color));
      for (const d of dice) group.add(d);
      scene.add(group);
      throws.push({ group, dice, tracks, steps, start: performance.now() });
      if (!raf) raf = requestAnimationFrame(frame);
    },
    resize(w, h) {
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const tall = Math.tan((camera.fov * Math.PI) / 360) * camera.position.length();
      half.z = Math.max(3.4, tall * 0.8);
      half.x = Math.max(3.4, tall * camera.aspect * 0.86);
      if (!raf) raf = requestAnimationFrame(frame);
    },
    dispose() {
      cancelAnimationFrame(raf);
      for (const t of throws) clear(t.group);
      floor.geometry.dispose();
      floor.material.dispose();
      renderer.dispose();
      for (const t of numbers.values()) t.dispose();
      numbers.clear();
    },
  };
}

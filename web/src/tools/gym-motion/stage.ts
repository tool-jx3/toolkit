/**
 * 做動作的人（規格 3.4）：在人偶的畫面（`@/core/doll/stage`）上放身體與器材，單位公分。
 * 四種圖（實體、線稿、深度圖、骨架圖）的畫法都沿用，這裡只負責擺好、上色。
 */
import {
  type BufferGeometry,
  DoubleSide,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type Raycaster,
  SRGBColorSpace,
  Texture,
  Vector3,
} from 'three';
import type { DollDoc } from '@/core/doll/doc';
import { COLORS, LIMBS } from '@/core/doll/openpose';
import {
  DollStage,
  type Dot,
  eyeOf,
  fitLook,
  type Look,
  type PaintOptions,
  type Shape,
  type Tagged,
} from '@/core/doll/stage';
import type { Aim, Body, Gear, Take } from './codec';
import { flip, type Marks, marksOf, openPose } from './figure';
import { gearGeometries, hexOf, roughOf, stickGeometry, stretch } from './gear';
import { FRAME, type Kit, PIVOTS } from './library';
import { type Tint, tintBody } from './paint';
import { blend, lay, type Pose, sample } from './pose';
import { bodyGeometry, dress } from './skin';

export const GEARS = ['all', 'held', 'none'] as const;
/** 一張圖要畫的東西 */
export interface Shot extends Tint {
  kit: Kit;
  /** 一輪的第幾成 */
  phase: number;
  /** 哪一種錯誤的做法、做得多像（0＝正確、1＝錯誤） */
  form: string | null;
  wrong: number;
  /** 左右相反 */
  mirror: boolean;
  gear: (typeof GEARS)[number];
  /** 肌肉線條（0～100） */
  folds: number;
}
export type GymPaint = PaintOptions & { shot?: Shot };

const TAG = {
  vertex: /* glsl */ `
varying vec3 vN;
void main() {
  vN = normalMatrix * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  fragment: /* glsl */ `
uniform float uGroup;
varying vec3 vN;
void main() {
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  gl_FragColor = vec4(n.xy * 0.5 + 0.5, uGroup / 255.0, 1.0 / 255.0);
}`,
};
/** 「布」的組別：借用皺褶線畫肌肉的線條 */
const BODY_GROUP = 66;

interface Piece {
  group: Group;
  meshes: Tagged[];
}
/** 這個動作的器材：換動作才重做 */
interface Things {
  key: Take;
  /** 固定的機器與長椅 */
  still: Piece;
  /** 跟著手、跟著槓的 */
  props: Piece[];
  rigid: Piece[];
  parts: Tagged[];
  partsGroup: Group;
}

export class GymStage extends DollStage {
  /** 全部放在這裡面：左右相反時一起翻 */
  private readonly root = new Group();
  private readonly water: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private body: { mesh: Tagged; from: Body; tint: string } | null = null;
  private readonly photos = new Map<HTMLImageElement, Texture>();
  private things: Things | null = null;
  private shot: Shot | null = null;
  private live: Shot | null = null;
  private pose: Pose | null = null;
  private inkOnly = false;
  /** 滑鼠指著的肌肉；只有預覽看得到，存出去的圖沒有 */
  private spot: number | null = null;
  private painting = false;

  constructor(canvas: HTMLCanvasElement) {
    super(canvas);
    this.view.scene.add(this.root);
    this.water = new Mesh(
      new PlaneGeometry(160, 330).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({
        color: 0x4aa3d8,
        roughness: 0.15,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    this.water.renderOrder = 5;
    this.water.visible = false;
    this.root.add(this.water);
  }
  setLive(shot: Shot, doc: DollDoc, kind: PaintOptions['kind']): void {
    this.live = shot;
    this.setScene(doc, kind, null);
  }
  /** 指著哪一塊肌肉（null＝沒有），傳回有沒有換 */
  point(muscle: number | null): boolean {
    if (this.spot === muscle) return false;
    this.spot = muscle;
    return true;
  }
  override paint(o: GymPaint): void {
    const shot = o.shot ?? this.live;
    if (!shot) return;
    this.painting = !!o.shot;
    this.place(shot);
    this.inkOnly = o.kind === 'depth';
    this.ground.position.y = shot.kit.take.water === null ? -0.15 : -1e5;
    if (o.kind !== 'bones') {
      /* 光跟著鏡頭轉：轉到哪一面都看得清楚 */
      super.paint({ ...o, doc: { ...o.doc, sun: o.doc.sun + o.look.yaw } });
      this.water.visible = false;
      return;
    }
    const { renderer } = this.view;
    this.aim(o.look, o.width / o.height);
    renderer.setRenderTarget(o.target);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    this.flatten(o.width, o.height, this.boneMarks(o));
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(null);
  }

  /* ---------- 擺好 ---------- */

  private place(s: Shot): void {
    this.shot = s;
    this.pose = poseOf(s);
    this.root.scale.x = s.mirror ? -1 : 1;
    this.syncBody(s, this.pose);
    this.syncGear(s, this.pose);
    this.root.updateMatrixWorld(true);
  }
  private syncBody(s: Shot, pose: Pose): void {
    const { body, skin, photo } = s.kit;
    if (this.body?.from !== body) {
      if (this.body) this.drop([this.body.mesh], this.body.mesh);
      const mesh = this.tagged(bodyGeometry(body), 1, BODY_GROUP, 'body');
      mesh.tag.vertexShader = TAG.vertex;
      mesh.tag.fragmentShader = TAG.fragment;
      mesh.look.vertexColors = true;
      mesh.look.roughness = 0.62;
      mesh.look.map = this.photoOf(photo);
      this.root.add(mesh);
      this.body = { mesh, from: body, tint: '' };
    }
    const { mesh } = this.body;
    dress(body, skin, pose, FRAME.joints, mesh.geometry);
    const spot = this.painting ? null : this.spot;
    const tint = JSON.stringify([s.colors, s.muscles, s.mark, spot]);
    if (this.body.tint === tint) return;
    this.body.tint = tint;
    const { color } = mesh.geometry.attributes;
    tintBody(body, s, color!.array as Float32Array, spot);
    color!.needsUpdate = true;
  }
  private photoOf(img: HTMLImageElement): Texture {
    let t = this.photos.get(img);
    if (!t) {
      t = new Texture(img);
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
      t.anisotropy = 4;
      t.needsUpdate = true;
      this.photos.set(img, t);
    }
    return t;
  }
  private syncGear(s: Shot, pose: Pose): void {
    const { take } = s.kit;
    if (this.things?.key !== take) {
      this.clearThings();
      this.things = this.buildThings(s.kit);
    }
    const t = this.things!;
    t.still.group.visible = s.gear === 'all';
    for (const r of t.rigid) r.group.visible = s.gear === 'all';
    const held = s.gear !== 'none';
    t.partsGroup.visible = held;
    pose.rigid.forEach((r, i) => {
      const { group } = t.rigid[i]!;
      group.position.copy(r.p);
      group.quaternion.copy(r.q).normalize();
    });
    t.props.forEach(({ group }, i) => {
      group.visible = held;
      const joint = take.hands[i];
      if (joint === undefined) {
        if (pose.bar) group.position.copy(pose.bar);
        return;
      }
      group.position.copy(pose.p[joint]!);
      group.quaternion.copy(pose.q[joint]!);
    });
    t.parts.forEach((mesh, i) => {
      if (pose.parts) mesh.userData.gone = !stretch(mesh, pose.parts, i * 6);
    });
  }
  private buildThings(kit: Kit): Things {
    const { take, gear } = kit;
    let group = 100;
    const piece = (): Piece => {
      const g = new Group();
      this.root.add(g);
      return { group: g, meshes: [] };
    };
    const add = (to: Group, v: Gear): Tagged[] => {
      const id = group++;
      return gearGeometries(v).map(({ geometry, color }, k) => {
        const mesh = this.solid(geometry, color, 110 + k, id);
        to.add(mesh);
        return mesh;
      });
    };
    const still = piece();
    if (take.still) still.meshes.push(...add(still.group, take.still));
    for (const { name, p, q } of take.pieces) {
      const g = new Group();
      g.position.set(...p);
      g.quaternion.set(...q).normalize();
      still.group.add(g);
      still.meshes.push(...add(g, gear.get(name)!));
    }
    for (const { stick, ends } of take.fixed) {
      const mesh = this.solid(stickGeometry(stick), stick[3], 150, group);
      stretch(mesh, ends, 0);
      still.group.add(mesh);
      still.meshes.push(mesh);
    }
    group++;
    const held = (name: string): Piece => {
      const v = piece();
      v.meshes = add(v.group, gear.get(name)!);
      return v;
    };
    const props = take.prop
      ? (take.hands.length ? take.hands : [0]).map(() => held(take.prop!))
      : [];
    const rigid = take.rigid.map(held);
    const partsGroup = new Group();
    this.root.add(partsGroup);
    const parts = take.parts.map((stick) => {
      const mesh = this.solid(stickGeometry(stick), stick[3], 170, group);
      partsGroup.add(mesh);
      return mesh;
    });
    if (take.water !== null) this.water.position.y = take.water;
    return { key: take, still, props, rigid, parts, partsGroup };
  }
  private solid(geometry: BufferGeometry, color: number, id: number, group: number): Tagged {
    const mesh = this.tagged(geometry, id, Math.min(group, 249), 'thing');
    mesh.look.roughness = roughOf(color);
    mesh.name = hexOf(color);
    return mesh;
  }
  private clearThings(): void {
    const t = this.things;
    if (!t) return;
    for (const p of [t.still, ...t.props, ...t.rigid]) {
      this.drop(p.meshes, p.group);
      p.group.removeFromParent();
    }
    this.drop(t.parts, t.partsGroup);
    t.partsGroup.removeFromParent();
    this.things = null;
  }

  /* ---------- 接在人偶的畫面上 ---------- */

  protected override extras(): readonly Tagged[] {
    const t = this.things;
    return [
      ...(this.body ? [this.body.mesh] : []),
      ...(t
        ? [
            ...[t.still, ...t.props, ...t.rigid].flatMap((p) => (p.group.visible ? p.meshes : [])),
            ...(t.partsGroup.visible ? t.parts : []),
          ]
        : []),
    ];
  }
  protected override shows(v: Tagged): boolean {
    return !v.userData.gone;
  }
  protected override spots(): Dot[] {
    if (!this.shot) return [];
    const out = bodyDots(this.shot, this.pose!);
    /* 深度圖的遠近只看人，機器不會把人壓成一片灰 */
    return this.inkOnly ? out : [...out, ...boxDots(this.shot)];
  }
  protected override recolor(o: PaintOptions): void {
    const paper = o.doc.shade === 'paper';
    if (this.body) {
      const { look } = this.body.mesh;
      const map = paper ? null : this.photoOf(this.shot!.kit.photo);
      if (look.vertexColors === paper || look.map !== map) {
        look.vertexColors = !paper;
        look.map = map;
        look.needsUpdate = true;
      }
    }
    for (const v of this.extras())
      if (v.role === 'thing') v.look.color.set(paper ? '#f0f0f0' : v.name);
    this.water.visible = this.shot!.kit.take.water !== null && !paper && this.shot!.gear !== 'none';
  }
  protected override compose(u: Record<string, { value: unknown }>, o: PaintOptions): void {
    const { folds } = this.shot!;
    u.uFold!.value = folds ? 0.95 * (1 - folds / 100) ** 1.6 + 0.07 : 0;
    u.uFocal!.value = this.tagTarget.height / 2 / Math.tan((o.look.fov * Math.PI) / 360) || 1;
  }

  /* ---------- 鏡頭 ---------- */

  /** 剛好裝進整段動作的鏡頭；reach＝器材離身體多遠以內要入鏡（公分） */
  frameLook(
    shots: readonly Shot[],
    angle: Pick<Look, 'yaw' | 'pitch' | 'fov'>,
    aspect: number,
    reach = REACH,
  ): Look {
    return fitLook(
      shots.flatMap((s) => {
        const body = bodyDots(s, poseOf(s));
        return s.gear === 'none' ? body : [...body, ...nearGear(s, body, reach)];
      }),
      angle,
      aspect,
      0.05,
    );
  }

  /* ---------- 點身體 ---------- */

  /** 點到哪一塊肌肉；沒點到身體是 null，點到沒有肌肉的地方是 -1 */
  muscleAt(clientX: number, clientY: number): number | null {
    if (!this.body || !this.live) return null;
    const { mesh, from } = this.body;
    const ray: Raycaster = this.rayAt(clientX, clientY);
    const hit = ray.intersectObject(mesh, false)[0];
    if (!hit?.face) return null;
    const { a, b, c } = hit.face;
    let best = -1;
    let most = 150;
    from.muscles.forEach((w, i) => {
      const sum = w[from.weld[a]!]! + w[from.weld[b]!]! + w[from.weld[c]!]!;
      if (sum > most) {
        most = sum;
        best = i;
      }
    });
    return best;
  }

  /* ---------- 3D 檔 ---------- */

  /** 這一刻的模型（公尺） */
  model(shot: Shot): Group {
    this.painting = true;
    this.place(shot);
    this.view.scene.updateMatrixWorld(true);
    const out = new Group();
    const metre = new Matrix4().makeScale(0.01, 0.01, 0.01);
    for (const v of this.extras()) {
      if (!this.shows(v)) continue;
      const g = v.geometry.clone();
      const body = v.role === 'body';
      g.deleteAttribute('part');
      if (!body) g.deleteAttribute('uv');
      const mirror = v.matrixWorld.determinant() < 0;
      g.applyMatrix4(v.matrixWorld).applyMatrix4(metre);
      if (mirror && g.index) turnOver(g);
      const mesh = new Mesh(
        g,
        new MeshStandardMaterial({
          color: body ? '#ffffff' : v.name,
          map: body ? this.photoOf(shot.kit.photo) : null,
          vertexColors: body,
          roughness: v.look.roughness,
          side: v.look.side,
        }),
      );
      mesh.name = body ? 'body' : 'gear';
      out.add(mesh);
    }
    return out;
  }

  /* ---------- 骨架 ---------- */

  /** 18 個點在圖上的位置（px）；看不到的是 null */
  points(shot: Shot, look: Look, width: number, height: number): ([number, number] | null)[] {
    this.aim(look, width / height);
    return openPose(shotMarks(shot), eyeOf(look)).map((p) => p && this.toScreen(p, width, height));
  }
  private boneMarks({ width, height, doc, look }: PaintOptions): Shape[] {
    const list = this.points(this.shot!, look, width, height);
    const unit = (Math.min(width, height) / 512) * (doc.boneWidth / 100);
    const out: Shape[] = [];
    LIMBS.forEach(([a, b], i) => {
      const [p, q] = [list[a], list[b]];
      if (!p || !q) return;
      const [r, g, bl] = COLORS[i]!;
      out.push({
        x: (p[0] + q[0]) / 2,
        y: (p[1] + q[1]) / 2,
        rx: Math.hypot(p[0] - q[0], p[1] - q[1]) / 2,
        ry: 4 * unit,
        angle: Math.atan2(q[1] - p[1], q[0] - p[0]),
        color: [r * 0.6, g * 0.6, bl * 0.6],
      });
    });
    list.forEach((p, i) => {
      if (p) out.push({ x: p[0], y: p[1], rx: 4 * unit, ry: 4 * unit, color: COLORS[i]! });
    });
    return out;
  }
  override dispose(): void {
    this.clearThings();
    if (this.body) this.drop([this.body.mesh], this.body.mesh);
    for (const t of this.photos.values()) t.dispose();
    this.water.geometry.dispose();
    this.water.material.dispose();
    super.dispose();
  }
}

/* ---------- 姿勢 ---------- */

export function poseOf(s: Shot): Pose {
  const { forms } = s.kit.take;
  const good = sample(forms.good!, s.phase);
  /* 太快這一種錯誤沒有自己的路線：一樣的動作，只是播得快 */
  const bad = s.form && s.wrong > 0 ? forms[s.form] : undefined;
  return lay(bad ? blend(good, sample(bad, s.phase), s.wrong) : good, FRAME, PIVOTS[s.kit.sex]);
}
export function shotMarks(s: Shot, pose = poseOf(s)): Marks {
  const m = marksOf(pose, s.kit.sex, s.kit.take.rig.startsWith('palm'));
  return s.mirror ? flip(m) : m;
}

/* ---------- 範圍 ---------- */

const WIDE: Partial<Record<keyof Marks, number>> = {
  nose: 6,
  eyeL: 9,
  eyeR: 9,
  earL: 7,
  earR: 7,
  neck: 12,
  hipL: 15,
  hipR: 15,
  shoulderL: 10,
  shoulderR: 10,
  wristL: 5,
  wristR: 5,
  palmL: 9,
  palmR: 9,
  ankleL: 7,
  ankleR: 7,
};
const bodyDots = (s: Shot, pose: Pose): Dot[] =>
  (Object.entries(shotMarks(s, pose)) as [keyof Marks, Vector3][]).map(([k, p]) => ({
    p,
    r: WIDE[k] ?? (k.startsWith('knee') ? 8 : 5),
  }));
const boxDots = (s: Shot): Dot[] => {
  if (s.gear === 'none') return [];
  const [lo, hi] = s.kit.take.box;
  return corners(lo, hi).map((p) => ({ p: s.mirror ? p.setX(-p.x) : p, r: 1 }));
};
function corners(lo: readonly number[], hi: readonly number[]): Vector3[] {
  return Array.from(
    { length: 8 },
    (_, i) => new Vector3(i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]),
  );
}
/** 整台機器都裝進去人會變很小 */
const REACH = 70;
function nearGear(s: Shot, body: readonly Dot[], reach: number): Dot[] {
  const lo = new Vector3(Infinity, Infinity, Infinity);
  const hi = lo.clone().negate();
  for (const { p } of body) {
    lo.min(p);
    hi.max(p);
  }
  lo.subScalar(reach);
  hi.addScalar(reach);
  return boxDots(s).map(({ p }) => ({ p: p.clamp(lo, hi), r: 0 }));
}
/** 原作替每個動作、每種錯誤挑好的角度；換成這裡的視角大小 */
export function aimLook(a: Aim, fov: number, aspect: number, mirror: boolean): Look {
  const [x, y, z] = a.from;
  const n = Math.hypot(x, y, z) || 1;
  const tan = Math.tan((fov * Math.PI) / 360);
  return {
    yaw: (Math.atan2(mirror ? -x : x, z) * 180) / Math.PI,
    pitch: (Math.asin(MathUtils.clamp(y / n, -1, 1)) * 180) / Math.PI,
    fov,
    far: Math.max(a.h / 2 / tan, a.w / 2 / tan / aspect),
    at: [mirror ? -a.at[0] : a.at[0], a.at[1], a.at[2]],
  };
}

/** 左右翻過來之後三角形的正反也要翻 */
function turnOver(g: BufferGeometry): void {
  const idx = g.index!.clone();
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i + 1);
    idx.setX(i + 1, idx.getX(i + 2));
    idx.setX(i + 2, a);
  }
  g.setIndex(idx);
}

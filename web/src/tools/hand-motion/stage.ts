/**
 * 手的畫面（規格 3.6）：在人偶的畫面（`@/core/doll/stage`）上放手與道具，單位 mm。
 * 四種圖（實體、線稿、深度圖、骨架圖）的畫法都沿用，這裡只負責擺好、上色。
 */
import { BufferAttribute, Color, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { DollDoc } from '@/core/doll/doc';
import { HAND_LINKS, handColor } from '@/core/doll/openpose';
import {
  DollStage,
  type Dot,
  fitLook,
  type Look,
  type PaintOptions,
  type Shape,
  type Tagged,
} from '@/core/doll/stage';
import type { HandType } from './hands';
import { handMesh } from './hands';
import type { Frame, HandPose } from './moves';
import { propPieces } from './props';
import { type Bone, boneOf, bones, FINGERS, layBones, tipOf } from './rig';
import { handGeometry, skin } from './skin';

/** 一張圖要畫的東西 */
export interface Shot {
  frame: Frame;
  type: HandType;
  /** 胖瘦（mm） */
  plump: number;
  /** 皺褶線（0～100） */
  folds: number;
  /** 取景時道具離手多遠以內要入鏡（mm） */
  reach: number;
  colors: { main: string; nail: string; joint: string; accent: string };
}
export type HandPaint = PaintOptions & { shot?: Shot };

const TAG = {
  vertex: /* glsl */ `
attribute float part;
varying vec3 vN;
flat varying float vPart;
void main() {
  vN = normalMatrix * normal;
  vPart = part;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  fragment: /* glsl */ `
uniform float uGroup;
varying vec3 vN;
flat varying float vPart;
void main() {
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  gl_FragColor = vec4(n.xy * 0.5 + 0.5, uGroup / 255.0, vPart / 255.0);
}`,
};
interface Hand {
  group: Group;
  mesh: Tagged | null;
  type: HandType | null;
  list: Bone[];
  key: string;
  tint: string;
}
interface Prop {
  group: Group;
  meshes: Tagged[];
  kind: string;
}

export class HandStage extends DollStage {
  private readonly hands: Hand[] = [];
  private readonly props: Prop[] = [];
  private shot: Shot | null = null;
  private live: Shot | null = null;

  constructor(canvas: HTMLCanvasElement) {
    super(canvas);
    this.ground.position.y = -1e5;
  }
  setLive(shot: Shot, doc: DollDoc, kind: PaintOptions['kind']): void {
    this.live = shot;
    this.setScene(doc, kind, null);
  }
  override paint(o: HandPaint): void {
    const shot = o.shot ?? this.live;
    if (!shot) return;
    this.place(shot);
    if (o.kind !== 'bones') {
      /* 光跟著鏡頭轉：轉到哪一面都看得清楚 */
      super.paint({ ...o, doc: { ...o.doc, sun: o.doc.sun + o.look.yaw } });
      this.markTips(o);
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
    this.markTips(o);
  }
  /** 只有預覽畫把手 */
  private markTips(o: HandPaint): void {
    if (o.target || o.shot || !this.grips) return;
    this.flatten(o.width, o.height, this.dotMarks(o.width, o.height));
  }

  /* ---------- 擺好 ---------- */

  private place(s: Shot): void {
    this.shot = s;
    this.syncHands(s);
    this.syncProps(s);
  }
  private syncHands(s: Shot): void {
    const m = handMesh(s.type);
    while (this.hands.length < s.frame.hands.length) {
      const group = new Group();
      this.view.scene.add(group);
      this.hands.push({ group, mesh: null, type: null, list: bones(), key: '', tint: '' });
    }
    this.hands.forEach((h, i) => {
      const pose = s.frame.hands[i];
      h.group.visible = !!pose && !!m;
      if (!pose || !m) return;
      if (h.type !== s.type) {
        if (h.mesh) this.drop([h.mesh], h.mesh);
        const g = handGeometry(m);
        const n = m.tone.length;
        const part = new Float32Array(n);
        for (let k = 0; k < n; k++)
          part[k] = 1 + m.tone[k]! + (s.type === 'robot' ? m.bone[k * 4]! * 6 : 0);
        g.setAttribute('part', new BufferAttribute(part, 1));
        g.setAttribute('color', new BufferAttribute(new Float32Array(n * 3), 3));
        const mesh = this.tagged(g, 1, s.type === 'human' ? 66 + i * 16 : 110 + i * 20, 'body');
        mesh.tag.vertexShader = TAG.vertex;
        mesh.tag.fragmentShader = TAG.fragment;
        mesh.look.vertexColors = true;
        mesh.look.roughness = s.type === 'robot' ? 0.5 : 0.72;
        h.group.add(mesh);
        h.mesh = mesh;
        h.type = s.type;
        h.key = h.tint = '';
      }
      const mesh = h.mesh!;
      layBones(pose.joints, pose.fore, h.list);
      const key = `${s.plump},${pose.fore.toArray()},${pose.joints.map((q) => q.toArray()).join()}`;
      if (h.key !== key) {
        h.key = key;
        skin(m, h.list, s.plump, mesh.geometry);
      }
      const tint = Object.values(s.colors).join();
      if (h.tint !== tint) {
        h.tint = tint;
        const c = mesh.geometry.attributes.color!;
        const list = tones(s);
        for (let k = 0; k < m.tone.length; k++) {
          const t = list[m.tone[k]!] ?? list[0]!;
          const a = 0.35 + (0.65 * m.shade[k]!) / 255;
          c.setXYZ(k, t.r * a, t.g * a, t.b * a);
        }
        c.needsUpdate = true;
      }
      h.group.position.copy(pose.p);
      h.group.quaternion.copy(pose.q);
      h.group.scale.set(1, 1, pose.side === 'l' ? -1 : 1);
      h.group.updateMatrixWorld(true);
    });
  }
  private syncProps(s: Shot): void {
    while (this.props.length < s.frame.props.length) {
      const group = new Group();
      this.view.scene.add(group);
      this.props.push({ group, meshes: [], kind: '' });
    }
    this.props.forEach((v, i) => {
      const want = s.frame.props[i];
      v.group.visible = !!want;
      const kind = want?.kind ?? '';
      if (v.kind !== kind) {
        this.drop(v.meshes, v.group);
        v.kind = kind;
        v.meshes = (want ? propPieces(kind) : []).map((p, k) => {
          const mesh = this.tagged(p.geometry, 110 + k, 160 + i * 12, 'thing');
          mesh.name = p.color;
          v.group.add(mesh);
          return mesh;
        });
      }
      if (!want) return;
      v.group.position.copy(want.p);
      v.group.quaternion.copy(want.q);
      v.group.updateMatrixWorld(true);
    });
  }

  /* ---------- 接在人偶的畫面上 ---------- */

  protected override extras(): readonly Tagged[] {
    return [
      ...this.hands.flatMap((h) => (h.mesh && h.group.visible ? [h.mesh] : [])),
      ...this.props.flatMap((p) => (p.group.visible ? p.meshes : [])),
    ];
  }
  protected override spots(): Dot[] {
    return this.shot ? dotsOf(this.shot, false) : [];
  }
  protected override shows(): boolean {
    return true;
  }
  protected override recolor(o: PaintOptions): void {
    const paper = o.doc.shade === 'paper';
    for (const h of this.hands) if (h.mesh) h.mesh.look.vertexColors = !paper;
    for (const p of this.props)
      for (const m of p.meshes) m.look.color.set(paper ? '#f0f0f0' : m.name);
  }
  /** 人手的組別在「布」的範圍：借用皺褶線 */
  protected override compose(u: Record<string, { value: unknown }>, o: PaintOptions): void {
    const s = this.shot!;
    u.uFold!.value = s.type === 'human' && s.folds ? 0.95 - (s.folds / 100) * 0.75 : 0;
    u.uFocal!.value = this.tagTarget.height / 2 / Math.tan((o.look.fov * Math.PI) / 360) || 1;
  }
  /** 剛好裝進畫面的鏡頭；給好幾格時整段動作都在裡面 */
  frameLook(shots: readonly Shot[], angle: Angle, aspect: number): Look {
    return fitLook(
      shots.flatMap((s) => dotsOf(s, true)),
      angle,
      aspect,
      0.05,
    );
  }

  /* ---------- 拖指尖 ---------- */

  /** 指尖在畫面上的位置（第幾隻手 × 五根手指） */
  private tips(
    width: number,
    height: number,
  ): { hand: number; finger: number; at: [number, number] }[] {
    return (this.live?.frame.hands ?? []).flatMap((pose, hand) => {
      const list = layBones(pose.joints, pose.fore);
      return FINGERS.flatMap((_, finger) => {
        const at = this.toScreen(toScene(tipOf(list, finger), pose), width, height);
        return at ? [{ hand, finger, at }] : [];
      });
    });
  }
  pickTip(clientX: number, clientY: number, reach: number): Tip | null {
    const { width, height } = this.view.size;
    this.aim(this.getLook(), width / height);
    const r = this.view.canvas.getBoundingClientRect();
    const [x, y] = [clientX - r.left, clientY - r.top];
    let best: Tip | null = null;
    let near = reach;
    for (const t of this.tips(width, height)) {
      const d = Math.hypot((t.at[0] / width) * r.width - x, (t.at[1] / height) * r.height - y);
      if (d < near) {
        near = d;
        best = { hand: t.hand, finger: t.finger };
      }
    }
    return best;
  }
  /** 指尖在場景的哪裡 */
  tipAt(t: Tip): Vector3 {
    const pose = this.live!.frame.hands[t.hand]!;
    return toScene(tipOf(layBones(pose.joints, pose.fore), t.finger), pose);
  }
  /** 指尖在畫面上的位置（頁面座標），測試用 */
  tipClient(t: Tip): { x: number; y: number } {
    const { width, height } = this.view.size;
    this.aim(this.getLook(), width / height);
    const p = this.toScreen(this.tipAt(t), width, height) ?? [0, 0];
    const r = this.view.canvas.getBoundingClientRect();
    return { x: r.left + (p[0] / width) * r.width, y: r.top + (p[1] / height) * r.height };
  }
  /** 亮起來的把手；null＝不畫 */
  grips: { hot: Tip | null } | null = null;
  private dotMarks(width: number, height: number): Shape[] {
    const k = this.pixel;
    return this.tips(width, height).flatMap(({ hand, finger, at: [x, y] }) => {
      const hot = this.grips?.hot?.hand === hand && this.grips.hot.finger === finger;
      const r = (hot ? 8 : 6) * k;
      return [
        { x, y, rx: r + 1.8 * k, ry: r + 1.8 * k, color: [255, 255, 255] as const, alpha: 0.95 },
        { x, y, rx: r, ry: r, color: hot ? ([214, 84, 28] as const) : ([38, 92, 190] as const) },
      ];
    });
  }

  /* ---------- 3D 檔 ---------- */

  /** 現在這一格的模型（公尺） */
  model(shot: Shot): Group {
    this.place(shot);
    this.view.scene.updateMatrixWorld(true);
    const out = new Group();
    for (const v of this.extras()) {
      const g = v.geometry.clone();
      g.deleteAttribute('part');
      const skinned = v.role === 'body';
      if (!skinned) g.deleteAttribute('uv');
      const mirror = v.matrixWorld.determinant() < 0;
      g.applyMatrix4(v.matrixWorld).scale(0.001, 0.001, 0.001);
      if (mirror && g.index) {
        const idx = g.index.clone();
        for (let i = 0; i < idx.count; i += 3) {
          const a = idx.getX(i + 1);
          idx.setX(i + 1, idx.getX(i + 2));
          idx.setX(i + 2, a);
        }
        g.setIndex(idx);
      }
      const mesh = new Mesh(
        g,
        new MeshStandardMaterial({
          color: skinned ? '#ffffff' : v.name,
          vertexColors: skinned,
          roughness: v.look.roughness,
          side: v.look.side,
        }),
      );
      mesh.name = skinned ? 'hand' : 'prop';
      out.add(mesh);
    }
    return out;
  }

  private boneMarks({ width, height, doc }: PaintOptions): Shape[] {
    const out: Shape[] = [];
    const unit = (Math.min(width, height) / 512) * (doc.boneWidth / 100);
    for (const pose of this.shot!.frame.hands) {
      const at = pointsOf(pose).map((p) => this.toScreen(p, width, height) ?? [0, 0]);
      HAND_LINKS.forEach(([a, b], i) => {
        const [p, q] = [at[a]!, at[b]!] as [[number, number], [number, number]];
        out.push({
          x: (p[0] + q[0]) / 2,
          y: (p[1] + q[1]) / 2,
          rx: Math.hypot(p[0] - q[0], p[1] - q[1]) / 2,
          ry: 3 * unit,
          angle: Math.atan2(q[1] - p[1], q[0] - p[0]),
          color: handColor(i),
        });
      });
      for (const p of at)
        out.push({ x: p[0]!, y: p[1]!, rx: 4 * unit, ry: 4 * unit, color: [0, 0, 255] });
    }
    return out;
  }
  override dispose(): void {
    for (const h of this.hands) if (h.mesh) this.drop([h.mesh], h.mesh);
    for (const p of this.props) this.drop(p.meshes, p.group);
    super.dispose();
  }
}
type Angle = Pick<Look, 'yaw' | 'pitch' | 'fov'>;
export interface Tip {
  hand: number;
  finger: number;
}
/** 每種道具的外框（八個角） */
const corners = new Map<string, Vector3[]>();
function cornersOf(kind: string): Vector3[] {
  let out = corners.get(kind);
  if (!out) {
    out = [];
    for (const { geometry } of propPieces(kind)) {
      geometry.computeBoundingBox();
      const b = geometry.boundingBox!;
      for (let i = 0; i < 8; i++)
        out.push(
          new Vector3(
            i & 1 ? b.max.x : b.min.x,
            i & 2 ? b.max.y : b.min.y,
            i & 4 ? b.max.z : b.min.z,
          ),
        );
      geometry.dispose();
    }
    corners.set(kind, out);
  }
  return out;
}
/** 畫面裡的東西在哪裡；tight＝取景用：前臂只算靠近手腕的一小段，道具只算手附近的部分 */
export function dotsOf(s: Shot, tight: boolean): Dot[] {
  const out: Dot[] = [];
  for (const pose of s.frame.hands) {
    const list = layBones(pose.joints, pose.fore);
    for (const p of pointsOf(pose, list)) out.push({ p, r: 13 });
    for (const x of tight ? [-30] : [-60, -110, -150])
      out.push({
        p: toScene(new Vector3(x, 0, 0).applyQuaternion(list[0]!.q), pose),
        r: 34,
      });
  }
  const palms = s.frame.hands.map((h) => toScene(new Vector3(80, 0, -20), h));
  for (const { kind, p, q } of s.frame.props)
    for (const c of cornersOf(kind)) {
      const at = c.clone().applyQuaternion(q).add(p);
      let home = palms[0];
      for (const v of palms) if (home && v.distanceTo(at) < home.distanceTo(at)) home = v;
      if (tight && home) at.sub(home).clampLength(0, s.reach).add(home);
      out.push({ p: at, r: 1 });
    }
  return out;
}
/** 一隻手的 21 點（OpenPose 的順序：手腕、拇指、食指…小指），場景座標 */
export function pointsOf(
  pose: HandPose,
  list: readonly Bone[] = layBones(pose.joints, pose.fore),
): Vector3[] {
  const out: Vector3[] = [new Vector3()];
  for (const f of [4, 0, 1, 2, 3]) {
    for (let k = 0; k < 3; k++) out.push(list[boneOf(f, k)]!.p.clone());
    out.push(tipOf(list, f));
  }
  return out.map((p) => toScene(p, pose));
}
/** 場景 → 手掌座標（右手的寫法） */
export function fromScene(p: Vector3, pose: HandPose): Vector3 {
  const v = p.clone().sub(pose.p).applyQuaternion(pose.q.clone().invert());
  return pose.side === 'l' ? v.setZ(-v.z) : v;
}
/** 手掌座標（右手的寫法）→ 場景 */
export const toScene = (p: Vector3, h: HandPose): Vector3 =>
  p
    .setZ(h.side === 'l' ? -p.z : p.z)
    .applyQuaternion(h.q)
    .add(h.p);
const tones = (s: Shot): Color[] => {
  const main = new Color(s.colors.main);
  return s.type === 'human'
    ? [main, new Color(s.colors.nail)]
    : [
        main,
        new Color(s.colors.joint),
        new Color(s.colors.joint).lerp(main, 0.45),
        new Color(s.colors.nail),
        new Color(s.colors.accent),
      ];
};

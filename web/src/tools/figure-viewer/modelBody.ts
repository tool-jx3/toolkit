/** GLB、FBX、VRM、BVH 的人站到畫面上（規格 3.7）：找出骨架、轉正、縮成公尺、分成一件一件 */
import {
  type AnimationClip,
  AnimationMixer,
  Box3,
  Group,
  type Material,
  type Mesh,
  type Object3D,
  Quaternion,
  SkinnedMesh,
  Vector3,
} from 'three';
import { disposeObject } from '@/core/three';
import type { Character } from '@/tools/motion-capture/vrm';
import type { Body, Dial, Part, Shelf, Source } from './body';
import { findHuman } from './names';
import { isHuman } from './rig';

const HAIR = /hair|bang|ponytail|braid|twintail|ahoge|髪|髮/i;
const WEAR =
  /cloth|dress|skirt|shirt|tops?\b|bottoms|pants|jacket|coat|shoe|boot|sock|hat|cape|wear|outfit|onepiece|accessor/i;
const shelfOf = (words: string): Shelf =>
  HAIR.test(words) ? 'hair' : WEAR.test(words) ? 'wear' : 'figure';
const materialsOf = (m: Mesh): Material[] => [m.material].flat();
/** 節點名字後面的流水號拿掉 */
const tidy = (s: string): string =>
  s
    .replace(/_?\d{1,3}$/, '')
    .replace(/_/g, ' ')
    .trim();

export const EXPRESSION_LABEL: Record<string, string> = {
  happy: '開心',
  angry: '生氣',
  sad: '難過',
  relaxed: '放鬆',
  surprised: '驚訝',
  neutral: '平常',
  aa: '嘴形 a',
  ih: '嘴形 i',
  ou: '嘴形 u',
  ee: '嘴形 e',
  oh: '嘴形 o',
  blink: '閉眼',
  blinkLeft: '閉左眼',
  blinkRight: '閉右眼',
  lookUp: '往上看',
  lookDown: '往下看',
  lookLeft: '往左看',
  lookRight: '往右看',
};

export class ModelBody implements Body {
  readonly scene = new Group();
  readonly nodes: Object3D[] = [];
  readonly human = new Map<string, Object3D>();
  readonly twist = new Map<string, Object3D>();
  readonly parts: Part[] = [];
  readonly dials: Dial[] = [];
  fitted = false;
  readonly mixer: AnimationMixer;
  private readonly home = new Map<Object3D, [Vector3, Quaternion, Vector3]>();
  private readonly shapes = new Map<string, [Mesh, number][]>();

  constructor(
    readonly source: Source,
    readonly name: string,
    readonly inner: Object3D,
    readonly clips: AnimationClip[] = [],
    private readonly who: Character | null = null,
    /** 動作檔自己寫了哪個節點是哪根骨頭 */
    named: ReadonlyMap<string, Object3D> | null = null,
  ) {
    this.scene.add(inner);
    this.scene.name = name;
    this.mixer = new AnimationMixer(inner);
    if (who) this.fromVrm(who);
    else {
      const all: Object3D[] = [];
      inner.traverse((o) => all.push(o));
      const at = new Map(all.map((o, i) => [o, i]));
      if (named) for (const [b, o] of named) this.human.set(b, o);
      else {
        const found = findHuman(
          all.map((o) => ({
            /* 網格的名字常和骨頭一樣（Head、Hand），不能當成骨頭 */
            name: (o as Mesh).isMesh ? '' : o.name,
            parent: o.parent ? (at.get(o.parent) ?? -1) : -1,
          })),
        );
        if (isHuman(found.human)) {
          for (const [b, i] of found.human) this.human.set(b, all[i]!);
        }
      }
      this.nodes.push(...all);
      this.upright();
    }
    for (const o of this.nodes)
      this.home.set(o, [o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    this.split();
    this.listShapes();
  }
  private fromVrm({ vrm }: Character): void {
    const root = vrm.humanoid.normalizedHumanBonesRoot;
    root.traverse((o) => this.nodes.push(o));
    for (const [bone, b] of Object.entries(vrm.humanoid.normalizedHumanBones))
      if (b?.node) this.human.set(bone, b.node);
  }

  /** 頭朝上、臉朝 +z、公尺、腳底在地上 */
  private upright(): void {
    const at = (b: string) => this.human.get(b)!.getWorldPosition(new Vector3());
    this.scene.updateMatrixWorld(true);
    const turn = new Quaternion();
    if (isHuman(this.human)) {
      const up = at('head').sub(at('hips'));
      const snap = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ]
        .map((a) => new Vector3(...(a as [number, number, number])))
        .sort((a, b) => b.dot(up) - a.dot(up))[0]!;
      turn.setFromUnitVectors(snap, new Vector3(0, 1, 0));
      const left = at('leftUpperLeg')
        .sub(at('rightUpperLeg'))
        .add(at('leftUpperArm').sub(at('rightUpperArm')))
        .applyQuaternion(turn);
      /* 左手朝 +x 就是臉朝 +z；差一點點的當成本來就這樣站 */
      const yaw = Math.round(Math.atan2(left.z, left.x) / (Math.PI / 2)) * (Math.PI / 2);
      turn.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw));
    }
    this.scene.quaternion.copy(turn);
    this.scene.updateMatrixWorld(true);
    const box = boundsOf(this.scene);
    if (box.isEmpty() && isHuman(this.human)) {
      /* 只有骨架的動作檔 */
      for (const o of this.human.values()) box.expandByPoint(o.getWorldPosition(new Vector3()));
    }
    if (box.isEmpty()) return;
    const size = box.getSize(new Vector3());
    const tall = isHuman(this.human) ? size.y : Math.max(size.x, size.y, size.z);
    /* 公分、公釐、英吋的檔案：先試常見的單位，都不像人的身高就縮成 1.65 公尺 */
    const [low, high] = isHuman(this.human) ? [0.6, 2.6] : [0.05, 8];
    const k =
      [1, 0.01, 0.001, 0.0254, 100].find((x) => tall * x >= low && tall * x <= high) ??
      1.65 / Math.max(1e-6, tall);
    this.scene.scale.setScalar(k);
    const mid = box.getCenter(new Vector3()).multiplyScalar(k);
    this.scene.position.set(-mid.x, -box.min.y * k, -mid.z);
    this.scene.updateMatrixWorld(true);
  }

  private split(): void {
    const groups = new Map<string, Part>();
    this.inner.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = !this.who;
      const mats = materialsOf(mesh)
        .map((m) => m.name)
        .join(' ');
      /* 一個東西有好幾種材質時，GLB 會拆成幾塊叫 mesh_0、mesh_1 的：用上一層的名字 */
      const name =
        /^mesh[_\d]*$/i.test(mesh.name) && mesh.parent && mesh.parent !== this.inner
          ? mesh.parent.name || mesh.name
          : mesh.name;
      const label = tidy(name) || tidy(mats) || '模型';
      const shelf = this.human.size ? shelfOf(`${name} ${mats}`) : 'prop';
      const id = `${shelf} ${label}`;
      const p = groups.get(id);
      if (p) p.meshes.push(mesh);
      else {
        const part: Part = { id, label, shelf, loose: true, object: mesh, meshes: [mesh] };
        groups.set(id, part);
        this.parts.push(part);
      }
    });
  }
  private listShapes(): void {
    const e = this.who?.vrm.expressionManager;
    if (e) {
      for (const x of e.expressions)
        this.dials.push({
          id: x.expressionName,
          label: EXPRESSION_LABEL[x.expressionName] ?? x.expressionName,
          group: '表情',
          min: 0,
          max: 1,
        });
      return;
    }
    for (const p of this.parts)
      for (const m of p.meshes)
        for (const [name, i] of Object.entries(m.morphTargetDictionary ?? {})) {
          const l = this.shapes.get(name);
          if (l) l.push([m, i]);
          else {
            this.shapes.set(name, [[m, i]]);
            this.start.set(name, m.morphTargetInfluences?.[i] ?? 0);
            this.dials.push({
              id: name,
              label: name.replace(/^.*\./, ''),
              group: '形狀',
              min: 0,
              max: 1,
            });
          }
        }
  }
  private readonly start = new Map<string, number>();
  first(id: string): number {
    return this.start.get(id) ?? 0;
  }
  setDial(id: string, value: number): void {
    this.who?.vrm.expressionManager?.setValue(id, value);
    for (const [m, i] of this.shapes.get(id) ?? [])
      if (m.morphTargetInfluences) m.morphTargetInfluences[i] = value;
  }
  toRest(): void {
    for (const [o, [p, q, s]] of this.home) {
      o.position.copy(p);
      o.quaternion.copy(q);
      o.scale.copy(s);
    }
  }
  settle(dt: number): void {
    const vrm = this.who?.vrm;
    if (!vrm) return;
    const steps = Math.max(1, Math.min(10, Math.ceil(dt / 0.02)));
    for (let i = 0; i < steps; i++) vrm.update(dt / steps);
  }
  still(): void {
    const vrm = this.who?.vrm;
    if (!vrm) return;
    vrm.update(0);
    vrm.springBoneManager?.reset();
    for (let i = 0; i < 20; i++) vrm.update(1 / 50);
  }
  /** 自己附的動作放到第幾秒 */
  playAt(clip: AnimationClip | null, t: number): void {
    if (!clip) {
      this.mixer.stopAllAction();
      this.toRest();
      return;
    }
    const a = this.mixer.clipAction(clip);
    if (!a.isRunning()) {
      this.mixer.stopAllAction();
      this.toRest();
      a.reset().play();
    }
    this.mixer.setTime(t);
    this.scene.updateMatrixWorld(true);
  }
  dispose(): void {
    this.mixer.stopAllAction();
    this.scene.removeFromParent();
    disposeObject(this.scene);
  }
}
/** 現在的樣子有多大（帶骨架的也算） */
export function boundsOf(root: Object3D): Box3 {
  const box = new Box3();
  const v = new Vector3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !m.geometry.attributes.position) return;
    if (m instanceof SkinnedMesh) m.skeleton.update();
    const n = m.geometry.attributes.position.count;
    /* 幾十萬個點的模型不用每點都看 */
    const step = Math.max(1, Math.floor(n / 20000));
    for (let i = 0; i < n; i += step)
      box.expandByPoint(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld));
  });
  return box;
}

/**
 * 人偶的畫面與輸出（規格 3.7）：同一個 WebGL 畫布畫預覽、縮圖與匯出的圖。React 只呼叫這裡的方法。
 */
import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DepthTexture,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  FrontSide,
  GridHelper,
  Group,
  HalfFloatType,
  HemisphereLight,
  LinearFilter,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  NearestFilter,
  NoBlending,
  type Object3D,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { createOrbitView, type OrbitView } from '@/core/three';
import type { DollDoc, Figure, Hold, Thing } from './doc';
import { HANDLES, type Handle, handlePoint } from './edit';
import { stageSpheres, standing } from './figures';
import { bodyPieces, handPieces } from './flesh';
import { type Human, HumanMaker, humanOf } from './humans';
import { COLORS, HAND_LINKS, handColor, LIMBS, skeletonOf } from './openpose';
import { heldParts, type Part, sceneryParts } from './props';
import { COMPOSE_FRAGMENT, SCREEN_VERTEX, TAG_FRAGMENT, TAG_VERTEX } from './shaders';
import {
  BODY_KEYS,
  gripAt,
  JOINTS,
  limbOf,
  type Placement,
  SIDES,
  type Side,
  signOf,
} from './skeleton';
import { moveSkin, movesOf } from './skin';

export const KINDS = ['doll', 'depth', 'bones', 'line'] as const;
export type MapKind = (typeof KINDS)[number];
export const CROPS = ['full', 'knee', 'half', 'bust', 'face'] as const;
export type Crop = (typeof CROPS)[number];

/** 鏡頭：左右、上下的角度，視角（小＝平、大＝誇張），離目標多遠、看哪裡 */
export interface Look {
  yaw: number;
  pitch: number;
  fov: number;
  far: number;
  at: [number, number, number];
}
export const FOV = 28;
export const HOME: Look = { yaw: 25, pitch: 6, fov: FOV, far: 420, at: [0, 86, 0] };

const FLOOR_GROUP = 255;
const RAD = Math.PI / 180;

/** 鏡頭放在哪裡 */
export function eyeOf(l: Look): Vector3 {
  const a = l.yaw * RAD;
  const b = MathUtils.clamp(l.pitch, -89.5, 89.5) * RAD;
  return new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
    .multiplyScalar(l.far)
    .add(new Vector3(...l.at));
}
export interface Dot {
  p: Vector3;
  r: number;
}
/** 從這個角度，剛好把這些球裝進畫面 */
export function fitLook(
  dots: readonly Dot[],
  angle: Pick<Look, 'yaw' | 'pitch' | 'fov'>,
  aspect: number,
  margin = 0.07,
): Look {
  const far0 = eyeOf({ ...angle, far: 1, at: [0, 0, 0] });
  const back = far0.normalize();
  const right = new Vector3(0, 1, 0).cross(back).normalize();
  const up = back.clone().cross(right);
  const tanY = Math.tan((angle.fov * RAD) / 2) * (1 - margin * 2);
  const tanX = tanY * aspect;
  const list = dots.map(({ p, r }) => ({ x: p.dot(right), y: p.dot(up), z: p.dot(back), r }));
  let cx = 0;
  let cy = 0;
  let d = 100;
  /* 每次重新找左右、上下剛好碰到邊的距離與中心 */
  const solve = (key: 'x' | 'y', tan: number): [number, number] => {
    const hi = Math.max(...list.map((v) => v[key] + v.r * 1.04 + v.z * tan));
    const lo = Math.min(...list.map((v) => v[key] - v.r * 1.04 - v.z * tan));
    return [(hi - lo) / 2 / tan, (hi + lo) / 2];
  };
  if (list.length) {
    const [dx, x] = solve('x', tanX);
    const [dy, y] = solve('y', tanY);
    cx = x;
    cy = y;
    d = Math.max(dx, dy, Math.max(...list.map((v) => v.z + v.r)) + 12);
  }
  /* 目標放在人的深度，轉動時才會繞著人轉 */
  const zs = list.map((v) => v.z);
  const cz = zs.length ? (Math.max(...zs) + Math.min(...zs)) / 2 : 0;
  const at = right.clone().multiplyScalar(cx).addScaledVector(up, cy).addScaledVector(back, cz);
  return { ...angle, far: Math.max(15, d - cz), at: [at.x, at.y, at.z] };
}
const CROP_PARTS: Record<Crop, (limb: string) => boolean> = {
  full: () => true,
  knee: (l) => l !== 'shin' && l !== 'foot' && l !== 'toe',
  half: (l) => ['waist', 'chest', 'neck', 'head', 'arm', 'fore', 'hand'].includes(l),
  bust: (l) => ['neck', 'head', 'arm'].includes(l),
  face: (l) => l === 'head',
};

export interface Tagged extends Mesh<BufferGeometry, MeshStandardMaterial | ShaderMaterial> {
  look: MeshStandardMaterial;
  tag: ShaderMaterial;
  role: 'body' | 'prop' | 'thing' | 'cloth';
}
export interface Doll {
  group: Group;
  joints: Map<string, Group>;
  meshes: Tagged[];
  bodyKey: string;
  handKey: Record<Side, string>;
  holdKey: Record<Side, string>;
  hold: Record<Side, Group>;
  /** 人體的樣子：現在用的是哪一份 */
  human: Human | null;
  seen: Figure | null;
}
export interface Item {
  group: Group;
  meshes: Tagged[];
  kind: string;
}

/** 人體的第幾塊是頭 */
const FACE = 1;
/** 臉的十字線：頭上的點原本在頭的哪裡；脖子不畫 */
function faceHome(human: Human, size: number): Float32Array {
  const out = human.skins[FACE]!.position.slice();
  const { p } = human.bind.head;
  for (let i = 0; i < out.length; i += 3) {
    out[i] = out[i]! - p.x;
    out[i + 1] = out[i + 1]! - p.y;
    out[i + 2] = out[i + 1]! < -0.5 * size ? -1 : out[i + 2]! - p.z;
  }
  return out;
}

const PARTS = [
  'pelvis',
  'belly',
  'chest',
  'neck',
  'nose',
  'ears',
  'shoulder',
  'upper',
  'elbow',
  'fore',
  'thigh',
  'knee',
  'shin',
  'foot',
  'toe',
  'palm',
  'thumb',
  'index',
  'middle',
  'ring',
  'pinky',
];
/** 頭用 1～4（十字線），左邊的部位再加 40；手上的東西 90 起，家具 120 起 */
const idOf = (part: string, left: boolean) =>
  part === 'head' ? 1 : 10 + PARTS.indexOf(part) + (left ? 40 : 0);

/** 人偶的四種圖，加上布料皺褶用的三種：明暗分階、法線、拉扯 */
export type PaintKind = MapKind | 'steps' | 'normal' | 'strain';

export interface PaintOptions {
  kind: PaintKind;
  doc: DollDoc;
  figures: readonly Figure[];
  look: Look;
  width: number;
  height: number;
  /** null＝畫到畫布上 */
  target: WebGLRenderTarget | null;
  handles?: { figure: Figure; hot: Handle | null } | null;
  transparent?: boolean;
  /** 人體的細網格還沒做好時先用粗的，不等 */
  quick?: boolean;
}

export class DollStage {
  readonly view: OrbitView;
  protected readonly dolls: Doll[] = [];
  protected readonly items: Item[] = [];
  protected readonly ground: Mesh<PlaneGeometry, ShadowMaterial>;
  private readonly floor: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly grid: GridHelper;
  private readonly sun = new DirectionalLight(0xffffff, 2.4);
  private readonly fill = new HemisphereLight(0xffffff, 0xb9aea4, 1.5);
  private readonly ambient = new AmbientLight(0xffffff, 0.25);
  protected readonly screen: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly screenScene = new Scene();
  private readonly flat = new Scene();
  private readonly flatCamera = new OrthographicCamera(0, 1, 1, 0, -1, 1);
  private readonly shapes: Mesh<BufferGeometry, ShaderMaterial>;
  protected readonly tagTarget: WebGLRenderTarget;
  protected readonly colorTarget: WebGLRenderTarget;
  protected readonly camera = new PerspectiveCamera(FOV, 1, 1, 2000);
  protected doc: DollDoc | null = null;
  protected kind: PaintKind = 'doll';
  private handles: { figure: Figure; hot: Handle | null } | null = null;
  private quiet = false;
  /** 這一次畫人體還是木頭人偶；匯出時要細的 */
  private human = false;
  private exact = false;
  private readonly maker = new HumanMaker(() => {
    for (const d of this.dolls) d.seen = null;
    this.view.invalidate();
  });
  onLook: ((l: Look) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.view = createOrbitView(canvas, {
      width: 64,
      height: 64,
      fov: FOV,
      near: 5,
      far: 4000,
      logarithmicDepth: false,
      antialias: true,
      draw: () => this.draw(),
    });
    const { scene, renderer, controls } = this.view;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.autoClear = false;
    const half =
      renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float');
    this.tagTarget = new WebGLRenderTarget(4, 4, {
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      depthTexture: new DepthTexture(4, 4, UnsignedIntType),
    });
    this.colorTarget = new WebGLRenderTarget(4, 4, {
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      type: half ? HalfFloatType : UnsignedByteType,
      samples: 4,
    });
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.6;
    scene.add(this.sun, this.sun.target, this.fill, this.ambient);
    this.ground = new Mesh(
      new PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2),
      new ShadowMaterial({ opacity: 0.2 }),
    );
    this.ground.receiveShadow = true;
    this.ground.position.y = -0.15;
    this.floor = new Mesh(
      new PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2),
      this.tagMaterial(250, FLOOR_GROUP),
    );
    this.floor.visible = false;
    this.grid = new GridHelper(800, 16, 0x8a8f98, 0xb6bac0);
    this.grid.position.y = -0.1;
    scene.add(this.ground, this.floor, this.grid);
    this.screen = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        vertexShader: SCREEN_VERTEX,
        fragmentShader: COMPOSE_FRAGMENT,
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
        uniforms: {
          tTag: { value: this.tagTarget.texture },
          tDepth: { value: this.tagTarget.depthTexture },
          tColor: { value: this.colorTarget.texture },
          uKind: { value: 0 },
          uDetail: { value: 0 },
          uTexel: { value: new Vector2() },
          uWide: { value: 2 },
          uSeam: { value: 1.2 },
          uLine: { value: 1 },
          uInk: { value: new Vector3() },
          uBack: { value: new Vector4() },
          uClip: { value: new Vector2() },
          uRange: { value: new Vector2() },
          uFar: { value: 0.25 },
          uFloor: { value: 0.6 },
          uFold: { value: 0 },
          uFocal: { value: 1 },
          uDeep: { value: 0 },
          uSteps: { value: 0 },
        },
      }),
    );
    this.screen.frustumCulled = false;
    this.screenScene.add(this.screen);
    this.shapes = new Mesh(
      new BufferGeometry(),
      new ShaderMaterial({
        vertexShader: `attribute vec4 tint; varying vec4 vT; void main() { vT = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec4 vT; void main() { gl_FragColor = vT; }`,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        side: DoubleSide,
      }),
    );
    this.shapes.frustumCulled = false;
    this.flat.add(this.shapes);
    controls.enableDamping = false;
    controls.minDistance = 15;
    controls.maxDistance = 1800;
    controls.addEventListener('change', () => {
      if (!this.quiet) this.onLook?.(this.getLook());
    });
  }

  private tagMaterial(id: number, group: number, face = 0): ShaderMaterial {
    return new ShaderMaterial({
      vertexShader: TAG_VERTEX,
      fragmentShader: TAG_FRAGMENT,
      side: DoubleSide,
      blending: NoBlending,
      uniforms: { uId: { value: id }, uGroup: { value: group }, uFace: { value: face } },
    });
  }
  protected tagged(
    geometry: BufferGeometry,
    id: number,
    group: number,
    role: Tagged['role'],
    face = 0,
  ): Tagged {
    const look = new MeshStandardMaterial({
      roughness: 0.82,
      metalness: 0,
      side: role === 'body' ? FrontSide : DoubleSide,
    });
    const mesh = new Mesh(geometry, look) as unknown as Tagged;
    mesh.look = look;
    mesh.tag = this.tagMaterial(id, group, face);
    mesh.role = role;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
  protected drop(meshes: Tagged[], under: Object3D): Tagged[] {
    const keep: Tagged[] = [];
    for (const v of meshes) {
      let p: Object3D | null = v;
      while (p && p !== under) p = p.parent;
      if (!p) {
        keep.push(v);
        continue;
      }
      v.geometry.dispose();
      v.look.dispose();
      v.tag.dispose();
      v.removeFromParent();
    }
    return keep;
  }

  /* ---------- 給別的工具接上去的地方（布料皺褶） ---------- */

  /** 人偶以外的模型（衣服） */
  protected extras(): readonly Tagged[] {
    return [];
  }
  /** 畫面裡的東西在哪裡：遠近與光照的範圍 */
  protected spots(figures: readonly Figure[]): Dot[] {
    return figures.flatMap(stageSpheres);
  }
  /** 人偶現在擺成什麼樣子 */
  protected placed(f: Figure): ReturnType<typeof standing> {
    return standing(f);
  }
  /** 做好的一塊身體 */
  protected shaped(g: BufferGeometry): BufferGeometry {
    return g;
  }
  protected shows(v: Tagged, props: boolean): boolean {
    return v.role === 'body' || v.role === 'cloth' || props;
  }
  /** 上色之後、畫之前 */
  protected recolor(_o: PaintOptions): void {}
  protected compose(_u: Record<string, { value: unknown }>, _o: PaintOptions): void {}

  /* ---------- 人偶 ---------- */

  protected syncDolls(figures: readonly Figure[]): void {
    while (this.dolls.length > figures.length) {
      const d = this.dolls.pop()!;
      this.drop(d.meshes, d.group);
      d.group.removeFromParent();
    }
    figures.forEach((f, i) => {
      let d = this.dolls[i];
      if (!d) {
        const group = new Group();
        const joints = new Map<string, Group>();
        for (const j of JOINTS) {
          const g = new Group();
          joints.set(j, g);
          group.add(g);
        }
        const hold = { L: new Group(), R: new Group() };
        for (const s of SIDES) joints.get(`hand${s}`)!.add(hold[s]);
        d = {
          group,
          joints,
          meshes: [],
          bodyKey: '',
          handKey: { L: '', R: '' },
          holdKey: { L: '', R: '' },
          hold,
          human: null,
          seen: null,
        };
        this.dolls.push(d);
        this.view.scene.add(group);
      }
      this.syncDoll(d, f, i);
    });
  }
  protected syncDoll(d: Doll, f: Figure, i: number): void {
    if (d.seen === f) return;
    d.seen = f;
    const group = 100 + i * 20;
    const { m, place, matrix } = this.placed(f);
    const human = this.human ? this.humanFor(f) : null;
    if (d.human !== human) {
      this.strip(d);
      d.human = human;
      d.bodyKey = '';
      if (human) this.dress(d, human, group, f.body.head / 100);
    }
    const key = BODY_KEYS.map((k) => f.body[k]).join();
    if (!human && d.bodyKey !== key) {
      d.bodyKey = key;
      this.strip(d);
      for (const p of bodyPieces(f.body, m)) {
        const mesh = this.tagged(
          this.shaped(p.geometry),
          idOf(p.part, p.joint.endsWith('L')),
          group,
          'body',
          p.part === 'head' ? f.body.head / 100 : 0,
        );
        mesh.name = p.tone;
        mesh.userData.face = p.part === 'head' ? f.body.head / 100 : 0;
        d.joints.get(p.joint)!.add(mesh);
        d.meshes.push(mesh);
      }
    }
    for (const s of SIDES) {
      const hk = JSON.stringify(f.hands[s]);
      if (!human && d.handKey[s] !== hk) {
        d.handKey[s] = hk;
        const old = d.meshes.filter((v) => v.userData.hand === s);
        for (const v of old) this.drop([v], v);
        d.meshes = d.meshes.filter((v) => v.userData.hand !== s);
        for (const p of handPieces(f.hands[s], s, f.body.hand / 100)) {
          const mesh = this.tagged(this.shaped(p.geometry), idOf(p.part, s === 'L'), group, 'body');
          mesh.name = p.tone;
          mesh.userData.hand = s;
          d.joints.get(p.joint)!.add(mesh);
          d.meshes.push(mesh);
        }
      }
      this.syncHold(d, f.held[s], s, group, f.body.hand / 100);
    }
    for (const j of JOINTS) {
      const g = d.joints.get(j)!;
      g.position.copy(place[j].p);
      g.quaternion.copy(place[j].q);
    }
    if (human) this.bend(d, human, place, f);
    matrix.decompose(d.group.position, d.group.quaternion, d.group.scale);
    const skin = new Color(f.color);
    const joint = skin.clone().multiplyScalar(0.72);
    const prop = new Color(f.propColor);
    for (const v of d.meshes)
      v.look.color.copy(
        v.role === 'body' ? (v.name === 'joint' ? joint : skin) : shadeOf(prop, v.name),
      );
  }
  /** 拿掉身體（手上的東西留著） */
  private strip(d: Doll): void {
    d.handKey = { L: '', R: '' };
    for (const v of d.meshes.filter((v) => v.role === 'body')) this.drop([v], v);
    d.meshes = d.meshes.filter((v) => v.role !== 'body');
  }
  private humanFor(f: Figure): Human {
    return this.exact ? humanOf(f.body) : this.maker.get(f.body);
  }
  /** 放上人體：一整個人是同一塊，只有臉分成四塊畫十字線 */
  private dress(d: Doll, human: Human, group: number, size: number): void {
    human.skins.forEach((s, k) => {
      const g = new BufferGeometry();
      const n = s.position.length;
      g.setAttribute('position', new BufferAttribute(new Float32Array(n), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
      g.setIndex(new BufferAttribute(s.index, 1));
      const face = k === FACE ? size : 0;
      if (face) g.setAttribute('home', new BufferAttribute(faceHome(human, size), 3));
      const mesh = this.tagged(g, 1, group, 'body', face);
      if (face) mesh.tag.defines = { HOME: '' };
      mesh.name = 'skin';
      mesh.userData.face = face;
      d.group.add(mesh);
      d.meshes.push(mesh);
    });
  }
  private bend(d: Doll, human: Human, place: Placement, f: Figure): void {
    const moves = movesOf(human.bind, place, {
      size: f.body.hand / 100,
      bind: human.fingers,
      now: f.hands,
    });
    d.meshes
      .filter((v) => v.role === 'body')
      .forEach((v, k) => {
        const p = v.geometry.getAttribute('position') as BufferAttribute;
        const n = v.geometry.getAttribute('normal') as BufferAttribute;
        moveSkin(human.skins[k]!, moves, p.array as Float32Array, n.array as Float32Array);
        p.needsUpdate = n.needsUpdate = true;
      });
  }
  private syncHold(d: Doll, h: Hold, s: Side, group: number, size: number): void {
    const key = `${h.kind},${h.kind === 'bow' ? h.pull : 0}`;
    const g = d.hold[s];
    if (d.holdKey[s] !== key) {
      d.holdKey[s] = key;
      d.meshes = this.drop(d.meshes, g);
      if (h.kind !== 'none')
        heldParts(h.kind, signOf(s), h.pull / 100).forEach((p, i) => {
          const mesh = this.tagged(
            p.geometry,
            92 + i + (s === 'L' ? 12 : 0),
            group + (s === 'L' ? 1 : 2),
            'prop',
          );
          mesh.name = String(p.shade);
          g.add(mesh);
          d.meshes.push(mesh);
        });
    }
    const grip = gripAt(s).multiplyScalar(size);
    /* 東西的 y 對到大拇指（+z）、z 對到手指（−y） */
    const base = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
    const [a, b, c] = h.turn;
    const k = signOf(s);
    const extra = new Quaternion()
      .setFromAxisAngle(new Vector3(0, 1, 0), b * RAD * k)
      .premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), a * RAD))
      .premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), c * RAD * k));
    g.quaternion.copy(base).multiply(extra);
    const size2 = h.size / 100;
    g.scale.setScalar(size2);
    g.position.copy(grip).add(new Vector3(0, h.slide, 0).applyQuaternion(g.quaternion));
  }

  private syncThings(things: readonly Thing[]): void {
    while (this.items.length > things.length) {
      const v = this.items.pop()!;
      this.drop(v.meshes, v.group);
      v.group.removeFromParent();
    }
    things.forEach((t, i) => {
      let v = this.items[i];
      if (!v) {
        v = { group: new Group(), meshes: [], kind: '' };
        this.items.push(v);
        this.view.scene.add(v.group);
      }
      if (v.kind !== t.kind) {
        this.drop(v.meshes, v.group);
        v.kind = t.kind;
        v.meshes = sceneryParts(t.kind).map((p: Part, k) => {
          const mesh = this.tagged(p.geometry, 120 + k, 185 + i * 5, 'thing');
          mesh.name = String(p.shade);
          v!.group.add(mesh);
          return mesh;
        });
      }
      v.group.position.set(t.x, t.raise, t.z);
      v.group.rotation.y = t.turn * RAD;
      v.group.scale.set(t.size / 100, (t.size * t.tall) / 1e4, t.size / 100);
      const c = new Color(t.color);
      for (const mesh of v.meshes) mesh.look.color.copy(shadeOf(c, mesh.name));
    });
  }

  /* ---------- 畫 ---------- */

  setScene(
    doc: DollDoc,
    kind: PaintKind,
    handles: { figure: Figure; hot: Handle | null } | null,
  ): void {
    this.doc = doc;
    this.kind = kind;
    this.handles = handles;
    this.view.invalidate();
  }
  protected draw(): void {
    if (!this.doc) return;
    const { width, height } = this.view.size;
    this.paint({
      kind: this.kind,
      doc: this.doc,
      figures: this.doc.figures,
      look: this.getLook(),
      width,
      height,
      target: null,
      handles: this.handles,
    });
  }
  protected aim(look: Look, aspect: number): void {
    const c = this.camera;
    c.fov = look.fov;
    c.aspect = aspect;
    c.position.copy(eyeOf(look));
    c.up.set(0, 1, 0);
    c.lookAt(new Vector3(...look.at));
    c.updateMatrixWorld(true);
    c.updateProjectionMatrix();
  }

  paint(o: PaintOptions): void {
    const { doc, figures, kind, width, height, target } = o;
    const { renderer, scene } = this.view;
    const things = kind === 'bones' ? [] : doc.things;
    const human = doc.flesh === 'human';
    if (human !== this.human) for (const d of this.dolls) d.seen = null;
    this.human = human;
    this.exact = !!target && !o.quick;
    this.syncDolls(figures);
    this.syncThings(things);
    this.aim(o.look, width / height);
    const c = this.camera;
    const dots = this.spots(figures);
    const depths = dots.map((s) => ({
      d: -s.p.clone().applyMatrix4(c.matrixWorldInverse).z,
      r: s.r,
    }));
    const near = Math.min(...depths.map((v) => v.d - v.r));
    const farthest = Math.max(...depths.map((v) => v.d + v.r));
    c.near = Math.max(2, near - 160);
    c.far = farthest + (doc.depthFloor || doc.grid || things.length ? 900 : 260);
    c.updateProjectionMatrix();

    if (kind === 'bones') {
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      this.flatten(width, height, this.boneShapes(o));
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(null);
      return;
    }
    const all = [
      ...this.dolls.flatMap((d) => d.meshes),
      ...this.items.flatMap((d) => d.meshes),
      ...this.extras(),
    ];
    const shaded = kind === 'doll' || kind === 'steps' || kind === 'strain';
    const showProps = shaded || doc.props;
    for (const v of all) v.visible = this.shows(v, showProps);

    /* 1. 每一塊的編號 */
    const max = renderer.capabilities.maxTextureSize;
    const twice = Math.max(width, height) * 2 <= Math.min(max, 8192) ? 2 : 1;
    this.tagTarget.setSize(width * twice, height * twice);
    this.ground.visible = false;
    this.grid.visible = false;
    this.floor.visible = kind === 'depth' && doc.depthFloor;
    for (const v of all) {
      v.material = v.tag;
      const face = v.userData.face as number | undefined;
      if (face) v.tag.uniforms.uFace!.value = doc.cross && kind !== 'depth' ? face : 0;
    }
    renderer.setRenderTarget(this.tagTarget);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.render(scene, c);
    renderer.shadowMap.autoUpdate = shadows;
    this.floor.visible = false;
    for (const v of all) v.material = v.look;

    /* 2. 有光影的人偶 */
    if (shaded) {
      this.light(doc, dots);
      this.recolor(o);
      this.ground.visible = doc.shadow && doc.shade !== 'paper';
      this.grid.visible = doc.grid;
      this.colorTarget.setSize(width, height);
      renderer.setRenderTarget(this.colorTarget);
      renderer.clear();
      renderer.render(scene, c);
      this.ground.visible = false;
      this.grid.visible = false;
    }

    /* 3. 合成 */
    const u = this.screen.material.uniforms;
    const unit = Math.min(width, height) / 1000;
    u.uKind!.value = shaded ? 0 : kind === 'depth' ? 1 : kind === 'line' ? 2 : 3;
    u.uDetail!.value = doc.detail === 'all' ? 0 : doc.detail === 'body' ? 1 : 2;
    u.uTexel!.value.set(1 / (width * twice), 1 / (height * twice));
    const wide = Math.max(0.75, unit * 1.35 * (doc.lineWidth / 100)) * twice;
    u.uWide!.value = wide;
    u.uSeam!.value = Math.max(0.6 * twice, wide * 0.62);
    u.uLine!.value = kind === 'line' || doc.lines ? 1 : 0;
    u.uClip!.value.set(c.near, c.far);
    u.uRange!.value.set(near + 1, farthest - 1);
    u.uFar!.value = doc.depthFar / 100;
    const ink = kind === 'line' ? (doc.lineart === 'white' ? '#ffffff' : '#000000') : doc.ink;
    const back =
      kind === 'line' ? (doc.lineart === 'white' ? '#000000' : '#ffffff') : doc.background;
    const clear = shaded && (o.transparent ?? !doc.backdrop);
    u.uInk!.value.set(...rgb(ink));
    u.uBack!.value.set(...(clear ? ([0, 0, 0] as const) : rgb(back)), clear ? 0 : 1);
    this.compose(u, o);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(this.screenScene, this.flatCamera);
    if (o.handles) this.flatten(width, height, this.handleShapes(o.handles, width, height));
    renderer.setRenderTarget(null);
  }

  private light(doc: DollDoc, dots: readonly Dot[]): void {
    const a = doc.sun * RAD;
    const b = doc.sunHeight * RAD;
    const dir = new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
    const min = new Vector3(Infinity, Infinity, Infinity);
    const max = min.clone().negate();
    for (const { p, r } of dots) {
      min.min(p.clone().subScalar(r));
      max.max(p.clone().addScalar(r));
    }
    const mid = min.clone().add(max).multiplyScalar(0.5);
    const size = Math.min(700, min.distanceTo(max) / 2 + 40);
    this.sun.position.copy(mid).addScaledVector(dir, 900);
    this.sun.target.position.copy(mid);
    const s = this.sun.shadow.camera;
    s.left = s.bottom = -size;
    s.right = s.top = size;
    s.near = 100;
    s.far = 2200;
    s.updateProjectionMatrix();
    const k = doc.sunPower / 100;
    this.sun.castShadow = doc.shadow && doc.shade !== 'paper';
    this.sun.intensity = doc.shade === 'clay' ? 2.35 * k : 0;
    this.fill.intensity = doc.shade === 'clay' ? 1.35 : 0;
    this.ambient.intensity = doc.shade === 'clay' ? 0.35 : Math.PI;
    if (doc.shade === 'flat' && doc.shadow) {
      this.sun.intensity = 0.9 * k;
      this.ambient.intensity = Math.PI * 0.76;
    }
    for (const d of this.dolls)
      for (const v of d.meshes)
        if (doc.shade === 'paper') v.look.color.set(v.role === 'body' ? '#ffffff' : '#ececec');
    for (const d of this.items)
      for (const v of d.meshes) if (doc.shade === 'paper') v.look.color.set('#f4f4f4');
    /* 白紙的顏色只用這一次：下次畫之前重新上色 */
    if (doc.shade === 'paper') {
      for (const d of this.dolls) d.seen = null;
    }
  }

  /* ---------- 骨架、把手：直接畫在畫面上（px） ---------- */

  protected flatten(width: number, height: number, list: Shape[]): void {
    const pos: number[] = [];
    const tint: number[] = [];
    for (const s of list) {
      const n = 26;
      const [r, g, b] = s.color;
      const cos = Math.cos(s.angle ?? 0);
      const sin = Math.sin(s.angle ?? 0);
      const at = (i: number): [number, number] => {
        const a = (i / n) * Math.PI * 2;
        const x = Math.cos(a) * s.rx;
        const y = Math.sin(a) * s.ry;
        return [s.x + x * cos - y * sin, height - (s.y + x * sin + y * cos)];
      };
      for (let i = 0; i < n; i++) {
        pos.push(s.x, height - s.y, 0, ...at(i), 0, ...at(i + 1), 0);
        for (let k = 0; k < 3; k++) tint.push(r / 255, g / 255, b / 255, s.alpha ?? 1);
      }
    }
    const geo = this.shapes.geometry;
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('tint', new BufferAttribute(new Float32Array(tint), 4));
    this.flatCamera.right = width;
    this.flatCamera.top = height;
    this.flatCamera.updateProjectionMatrix();
    if (pos.length) this.view.renderer.render(this.flat, this.flatCamera);
    /* 每次換一份新的，舊的要丟掉 */
    geo.dispose();
  }
  /** 舞台的點 → 畫面（px）；在鏡頭後面是 null */
  protected toScreen(p: Vector3, width: number, height: number): [number, number] | null {
    const v = p.clone().project(this.camera);
    if (v.z > 1 || v.z < -1.5) return null;
    return [((v.x + 1) / 2) * width, ((1 - v.y) / 2) * height];
  }
  /** 每個人的骨架在圖上的位置（px） */
  bones(doc: DollDoc, figures: readonly Figure[], look: Look, width: number, height: number) {
    this.aim(look, width / height);
    const eye = eyeOf(look);
    return figures.map((f) => {
      const s = skeletonOf(f, eye, doc.boneHidden);
      const map = (p: Vector3 | null) => p && this.toScreen(p, width, height);
      return {
        body: s.body.map(map),
        hands: {
          L: s.hands.L.map((p) => map(p) ?? ([0, 0] as [number, number])),
          R: s.hands.R.map((p) => map(p) ?? ([0, 0] as [number, number])),
        },
      };
    });
  }
  private boneShapes(o: PaintOptions): Shape[] {
    const { doc, width, height } = o;
    const people = this.bones(doc, o.figures, o.look, width, height);
    const unit = (Math.min(width, height) / 512) * (doc.boneWidth / 100);
    const out: Shape[] = [];
    const line = (a: [number, number], b: [number, number], w: number, color: Shape['color']) =>
      out.push({
        x: (a[0] + b[0]) / 2,
        y: (a[1] + b[1]) / 2,
        rx: Math.hypot(a[0] - b[0], a[1] - b[1]) / 2,
        ry: w,
        angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
        color,
      });
    for (const p of people) {
      LIMBS.forEach(([a, b], i) => {
        const [u, v] = [p.body[a], p.body[b]];
        if (u && v) line(u, v, 4 * unit, dim(COLORS[i]!));
      });
      p.body.forEach((v, i) => {
        if (v) out.push({ x: v[0], y: v[1], rx: 4 * unit, ry: 4 * unit, color: COLORS[i]! });
      });
      if (doc.boneHands)
        for (const s of SIDES) {
          const h = p.hands[s];
          HAND_LINKS.forEach(([a, b], i) => {
            line(h[a]!, h[b]!, 1.4 * unit, handColor(i));
          });
          for (const v of h)
            out.push({ x: v[0], y: v[1], rx: 1.6 * unit, ry: 1.6 * unit, color: [0, 0, 255] });
        }
    }
    return out;
  }
  private handleShapes(
    h: { figure: Figure; hot: Handle | null },
    width: number,
    height: number,
  ): Shape[] {
    const out: Shape[] = [];
    const k = this.pixel;
    for (const [name, p] of this.handleSpots(h.figure, width, height)) {
      const small = SMALL.has(name);
      const hot = h.hot === name;
      const r = (small ? 4.2 : 6.2) * k * (hot ? 1.35 : 1);
      out.push({
        x: p[0],
        y: p[1],
        rx: r + 1.8 * k,
        ry: r + 1.8 * k,
        color: [255, 255, 255],
        alpha: 0.95,
      });
      out.push({
        x: p[0],
        y: p[1],
        rx: r,
        ry: r,
        color: hot ? [214, 84, 28] : small ? [92, 140, 214] : [38, 92, 190],
      });
    }
    return out;
  }
  private handleSpots(f: Figure, width: number, height: number): [Handle, [number, number]][] {
    const { place, matrix } = standing(f);
    return HANDLES.flatMap((h) => {
      const p = this.toScreen(
        handlePoint(h, place, f.body.head / 100).applyMatrix4(matrix),
        width,
        height,
      );
      return p ? [[h, p] as [Handle, [number, number]]] : [];
    });
  }
  /** 繪圖緩衝區的 px ÷ 畫面的 px */
  protected get pixel(): number {
    const w = this.view.canvas.getBoundingClientRect().width;
    return w > 0 ? this.view.size.width / w : 1;
  }

  /* ---------- 鏡頭 ---------- */

  getLook(): Look {
    const { camera, controls } = this.view;
    const d = camera.position.clone().sub(controls.target);
    const far = d.length() || 1;
    return {
      yaw: Math.atan2(d.x, d.z) / RAD,
      pitch: Math.asin(MathUtils.clamp(d.y / far, -1, 1)) / RAD,
      fov: camera.fov,
      far,
      at: [controls.target.x, controls.target.y, controls.target.z],
    };
  }
  setLook(l: Look): void {
    const { camera, controls } = this.view;
    this.quiet = true;
    camera.fov = l.fov;
    camera.position.copy(eyeOf(l));
    controls.target.set(...l.at);
    camera.updateProjectionMatrix();
    controls.update();
    this.quiet = false;
    this.view.invalidate();
  }
  /** 這幾個人（含手上的東西）的範圍 */
  dots(figures: readonly Figure[], crop: Crop = 'full'): Dot[] {
    const want = CROP_PARTS[crop];
    const out: Dot[] = figures.flatMap((f) => stageSpheres(f).filter((s) => want(limbOf(s.joint))));
    if (crop !== 'full' && crop !== 'knee') return out;
    this.syncDolls(figures);
    const v = new Vector3();
    for (const d of this.dolls) {
      d.group.updateMatrixWorld(true);
      for (const mesh of d.meshes) {
        if (mesh.role !== 'prop') continue;
        mesh.geometry.computeBoundingBox();
        const b = mesh.geometry.boundingBox!;
        for (let i = 0; i < 8; i++) {
          v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
          out.push({ p: v.clone().applyMatrix4(mesh.matrixWorld), r: 0.5 });
        }
      }
    }
    return out;
  }
  fit(
    figures: readonly Figure[],
    angle: Pick<Look, 'yaw' | 'pitch' | 'fov'>,
    aspect: number,
    crop: Crop = 'full',
  ): Look {
    return fitLook(this.dots(figures, crop), angle, aspect);
  }

  /* ---------- 滑鼠 ---------- */

  private local(clientX: number, clientY: number): [number, number] {
    const r = this.view.canvas.getBoundingClientRect();
    return [
      ((clientX - r.left) / r.width) * this.view.size.width,
      ((clientY - r.top) / r.height) * this.view.size.height,
    ];
  }
  /** 游標底下的把手（reach：多近算點到，畫面的 px） */
  pick(f: Figure, clientX: number, clientY: number, reach = 14): Handle | null {
    const { width, height } = this.view.size;
    this.aim(this.getLook(), width / height);
    const [x, y] = this.local(clientX, clientY);
    let best: Handle | null = null;
    let near = reach * this.pixel;
    for (const [h, p] of this.handleSpots(f, width, height)) {
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < near) {
        near = d;
        best = h;
      }
    }
    return best;
  }
  /** 游標底下的人或家具 */
  hit(clientX: number, clientY: number): { kind: 'figure' | 'thing'; index: number } | null {
    if (!this.doc) return null;
    this.syncDolls(this.doc.figures);
    this.syncThings(this.doc.things);
    const ray = this.rayAt(clientX, clientY);
    this.view.scene.updateMatrixWorld(true);
    let best: { kind: 'figure' | 'thing'; index: number } | null = null;
    let near = Number.POSITIVE_INFINITY;
    const look = (list: readonly { meshes: Tagged[] }[], kind: 'figure' | 'thing') =>
      list.forEach((v, index) => {
        for (const mesh of v.meshes) mesh.visible = true;
        const d = ray.intersectObjects(v.meshes, false)[0]?.distance ?? Number.POSITIVE_INFINITY;
        if (d < near) {
          near = d;
          best = { kind, index };
        }
      });
    look(this.dolls, 'figure');
    look(this.items, 'thing');
    return best;
  }
  protected rayAt(clientX: number, clientY: number): Raycaster {
    const { width, height } = this.view.size;
    this.aim(this.getLook(), width / height);
    const [x, y] = this.local(clientX, clientY);
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), this.camera);
    return ray;
  }
  handleAt(f: Figure, h: Handle): Vector3 {
    const { place, matrix } = standing(f);
    return handlePoint(h, place, f.body.head / 100).applyMatrix4(matrix);
  }
  /** 把手在畫面上的位置（畫面的座標），測試與鍵盤用 */
  handleClient(f: Figure, h: Handle): { x: number; y: number } {
    const { width, height } = this.view.size;
    this.aim(this.getLook(), width / height);
    const p = this.toScreen(this.handleAt(f, h), width, height) ?? [0, 0];
    const r = this.view.canvas.getBoundingClientRect();
    return { x: r.left + (p[0] / width) * r.width, y: r.top + (p[1] / height) * r.height };
  }
  /** 游標移到這裡時，和 from 同樣遠近的那一點；deep：往鏡頭的方向再推多少（公分） */
  unproject(from: Vector3, clientX: number, clientY: number, deep = 0): Vector3 {
    const { width, height } = this.view.size;
    const c = this.camera;
    this.aim(this.getLook(), width / height);
    const z = from.clone().project(c).z;
    const [x, y] = this.local(clientX, clientY);
    const p = new Vector3((x / width) * 2 - 1, 1 - (y / height) * 2, z).unproject(c);
    if (deep) p.addScaledVector(p.clone().sub(c.position).normalize(), deep);
    return p;
  }

  /* ---------- 存成圖 ---------- */

  /** 畫一張（不影響預覽），回傳畫布 */
  shoot(o: Omit<PaintOptions, 'target' | 'handles'>): HTMLCanvasElement {
    const { renderer } = this.view;
    const { width, height } = o;
    const target = new WebGLRenderTarget(width, height, { samples: o.kind === 'bones' ? 4 : 0 });
    const data = new Uint8Array(width * height * 4);
    try {
      this.paint({ ...o, target });
      renderer.readRenderTargetPixels(target, 0, 0, width, height, data);
    } finally {
      target.dispose();
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
    const image = ctx.createImageData(width, height);
    /* WebGL 由下往上，而且顏色先乘過透明度 */
    for (let y = 0; y < height; y++) {
      const from = (height - 1 - y) * width * 4;
      const to = y * width * 4;
      for (let i = 0; i < width * 4; i += 4) {
        const a = data[from + i + 3]!;
        const k = a > 0 && a < 255 ? 255 / a : 1;
        image.data[to + i] = data[from + i]! * k;
        image.data[to + i + 1] = data[from + i + 1]! * k;
        image.data[to + i + 2] = data[from + i + 2]! * k;
        image.data[to + i + 3] = a;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
  resize(width: number, height: number): void {
    this.view.setSize(width, height);
  }
  dispose(): void {
    this.maker.dispose();
    for (const d of this.dolls) this.drop(d.meshes, d.group);
    for (const d of this.items) this.drop(d.meshes, d.group);
    this.tagTarget.dispose();
    this.colorTarget.dispose();
    this.view.dispose();
  }
}

export interface Shape {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle?: number;
  color: readonly [number, number, number];
  alpha?: number;
}
const SMALL: ReadonlySet<Handle> = new Set([
  'tipL',
  'tipR',
  'toeL',
  'toeR',
  'face',
  'elbowL',
  'elbowR',
  'kneeL',
  'kneeR',
]);
const dim = ([r, g, b]: readonly [number, number, number]): Shape['color'] => [
  r * 0.6,
  g * 0.6,
  b * 0.6,
];
const shadeOf = (c: Color, name: string): Color =>
  name === '1'
    ? c.clone().lerp(new Color('#ffffff'), 0.5)
    : name === '-1'
      ? c.clone().multiplyScalar(0.45)
      : c;
const rgb = (hex: string): [number, number, number] => {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

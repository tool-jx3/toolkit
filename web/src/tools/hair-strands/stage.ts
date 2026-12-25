/**
 * 立體畫面：髮絲、頭、原本的模型、影子、流向線。
 * 座標都換成「頭的平均半徑＝1、頭的中心在原點、臉朝 +z」（solve/groom.ts 的 intoFrame），鏡頭、光、影子的數字才固定。
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DepthTexture,
  DoubleSide,
  FloatType,
  GLSL3,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearMipmapLinearFilter,
  LineSegments,
  Matrix4,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  type PerspectiveCamera,
  PlaneGeometry,
  RawShaderMaterial,
  RGBAFormat,
  Scene,
  SRGBColorSpace,
  Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { createOrbitView, type OrbitView } from '@/core/three';
import type { Fibers } from './finish';
import { MOVE_STEPS, type Pose } from './motion';
import {
  BACK_FRAG,
  BACK_VERT,
  DEPTH_FRAG,
  HAIR_FRAG,
  HAIR_VERT,
  LINE_FRAG,
  LINE_VERT,
  SOLID_DEPTH_FRAG,
  SOLID_FRAG,
  SOLID_VERT,
} from './shaders';
import type { Strands } from './solve/groom';
import type { V3 } from './solve/head';

export interface Look {
  yaw: number;
  pitch: number;
  far: number;
  /** 看著哪裡 */
  at: [number, number, number];
}
export const FOV = 28;

/** 顯示用的實心模型（已經換過座標） */
export interface Solid {
  pos: Float32Array;
  idx: Uint32Array;
  normal?: Float32Array | null;
  color?: Float32Array | null;
  uv?: Float32Array | null;
  map?: ImageBitmap | HTMLCanvasElement | null;
  tint?: string;
  /** 每一點有多少頭髮蓋著（0～1） */
  scalp?: Float32Array | null;
}
export const BACKS = ['studio', 'plain', 'clear'] as const;
export type Back = (typeof BACKS)[number];
export interface Paint {
  /** 顏色從模型來多少（0～1），其他用根、中、尾三色 */
  source: number;
  root: string;
  mid: string;
  tip: string;
  saturation: number;
  vary: number;
  gloss: number;
  shine: number;
  shadow: number;
  deep: number;
  rootDark: number;
  toon: boolean;
  /** 粗細（頭的半徑的千分之幾） */
  width: number;
  taper: number;
  /** 畫幾成 */
  density: number;
  sun: number;
  sunHeight: number;
  sunPower: number;
  ambient: number;
  sunColor: string;
  head: boolean;
  headColor: string;
  /** 頭不畫出來，但後面的頭髮還是被擋住 */
  headMask: boolean;
  back: Back;
  backColor: string;
}
export type Show = 'fiber' | 'source' | 'flow' | 'shell';

const texture = (data: Float32Array | Uint8Array, count: number): DataTexture => {
  const w = 2048;
  const h = Math.max(1, Math.ceil(count / w));
  const float = data instanceof Float32Array;
  const full = float ? new Float32Array(w * h * 4) : new Uint8Array(w * h * 4);
  full.set(data);
  const t = new DataTexture(full, w, h, RGBAFormat, float ? FloatType : UnsignedByteType);
  t.minFilter = NearestFilter;
  t.magFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
};
const rgb = (hex: string): Vector3 => {
  const c = new Color().setStyle(hex, SRGBColorSpace);
  const s = c.getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace);
  return new Vector3(s.r, s.g, s.b);
};
const SHADOW = 1024;

export class HairStage {
  readonly view: OrbitView;
  onLook: ((l: Look) => void) | null = null;
  /** 對照：左邊畫髮絲、右邊畫原本的模型（0～1；null＝不對照） */
  wipe: number | null = null;
  show: Show = 'fiber';
  private readonly scene = new Scene();
  private readonly sun = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  private readonly shadow: WebGLRenderTarget;
  private readonly hair = new Group();
  private readonly solids = new Group();
  private readonly uniforms: Record<string, { value: unknown }>;
  private readonly hairMat: RawShaderMaterial;
  private readonly hairDepth: RawShaderMaterial;
  private readonly lineMat: RawShaderMaterial;
  private readonly backMesh: Mesh;
  private readonly backMat: RawShaderMaterial;
  private fiber: Mesh | null = null;
  private lines: LineSegments | null = null;
  private head: Mesh | null = null;
  private source: Mesh | null = null;
  private shell: Mesh | null = null;
  private paintNow: Paint | null = null;
  private count = 0;
  /** 模型原本的顏色平均；null＝模型沒有顏色，照設定的三個顏色 */
  private tint: V3 | null = null;
  private stale = true;
  private box = { min: new Vector3(-1, -1, -1), max: new Vector3(1, 1, 1) };
  private busy = false;

  constructor(canvas: HTMLCanvasElement) {
    this.view = createOrbitView(canvas, {
      width: 600,
      height: 600,
      fov: FOV,
      near: 0.1,
      far: 120,
      position: [0, 0, 12],
      logarithmicDepth: false,
      draw: (r, _, camera) => {
        if (!this.busy) this.draw(r, camera, null, r.domElement.width, r.domElement.height);
      },
    });
    const { controls } = this.view;
    controls.minDistance = 1.2;
    controls.maxDistance = 60;
    controls.addEventListener('change', () => this.onLook?.(this.getLook()));
    const depth = new DepthTexture(SHADOW, SHADOW, FloatType);
    this.shadow = new WebGLRenderTarget(SHADOW, SHADOW, { depthTexture: depth });
    const u = (value: unknown) => ({ value });
    this.uniforms = {
      uPos: u(null),
      uInfo: u(null),
      uParent: u(null),
      uNormal: u(null),
      uColor: u(null),
      uMove: u(null),
      uMoving: u(0),
      uPoints: u(2),
      uEye: u(new Vector3()),
      uWidth: u(0.01),
      uTaper: u(0.7),
      uPixel: u(0.001),
      uFlat: u(0),
      uToward: u(new Vector3(0, 0, 1)),
      uLight: u(new Vector3(0, 1, 0)),
      uLightColor: u(new Vector3(1, 1, 1)),
      uRim: u(new Vector3(0, 0.5, -1)),
      uAmbient: u(0.4),
      uSource: u(1),
      uRoot: u(new Vector3()),
      uMid: u(new Vector3()),
      uTip: u(new Vector3()),
      uVary: u(0.4),
      uGloss: u(0.4),
      uShine: u(1),
      uShadow: u(1),
      uDeep: u(1),
      uRootDark: u(0.4),
      uToon: u(0),
      uSat: u(1),
      uCross: u(1),
      uScalp: u(new Vector3()),
      uShadowMatrix: u(new Matrix4()),
      uShadowMap: u(depth),
      uShadowFar: u(1),
    };
    const raw = (vertexShader: string, fragmentShader: string, more = {}) =>
      new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader,
        fragmentShader,
        uniforms: this.uniforms,
        side: DoubleSide,
        ...more,
      });
    this.hairMat = raw(HAIR_VERT, HAIR_FRAG);
    this.hairDepth = raw(HAIR_VERT, DEPTH_FRAG);
    this.lineMat = raw(LINE_VERT, LINE_FRAG);
    this.backMat = raw(BACK_VERT, BACK_FRAG, {
      uniforms: { uKind: u(0), uTint: u(new Vector3(1, 1, 1)), uSize: u(new Vector2(1, 1)) },
      depthTest: false,
      depthWrite: false,
    });
    this.backMesh = new Mesh(new PlaneGeometry(2, 2), this.backMat);
    this.backMesh.frustumCulled = false;
    this.backMesh.renderOrder = -10;
    this.scene.add(this.backMesh, this.hair, this.solids);
  }

  /* ---------- 放東西 ---------- */

  /** 長出來的髮絲（顏色、朝向、束）與造型之後的每一根 */
  setFibers(s: Strands, f: Fibers): void {
    const { points: N } = s;
    const m = s.n * N;
    this.tint = s.tint;
    this.dye();
    const nor = new Uint8Array(m * 4);
    const col = new Uint8Array(m * 4);
    for (let i = 0; i < m; i++)
      for (let k = 0; k < 3; k++) {
        nor[i * 4 + k] = Math.round((s.normal[i * 3 + k]! * 0.5 + 0.5) * 255);
        col[i * 4 + k] = Math.round(Math.max(0, s.color[i * 3 + k]!) * 255);
      }
    const pos = new Float32Array(f.n * N * 4);
    const info = new Float32Array(f.n * 4);
    const { min, max } = this.box;
    min.setScalar(Infinity);
    max.setScalar(-Infinity);
    for (let i = 0; i < f.n; i++) {
      const p = f.parent[i]!;
      for (let j = 0; j < N; j++) {
        const a = (i * N + j) * 3;
        const b = (i * N + j) * 4;
        const [x, y, z] = [f.pos[a]!, f.pos[a + 1]!, f.pos[a + 2]!];
        pos[b] = x;
        pos[b + 1] = y;
        pos[b + 2] = z;
        pos[b + 3] = s.shade[p * N + j]!;
        if (x < min.x) min.x = x;
        if (y < min.y) min.y = y;
        if (z < min.z) min.z = z;
        if (x > max.x) max.x = x;
        if (y > max.y) max.y = y;
        if (z > max.z) max.z = z;
      }
      info[i * 4] = p;
      info[i * 4 + 1] = f.luck[i]!;
      info[i * 4 + 2] = s.lock[p]!;
      info[i * 4 + 3] = (0.75 + 0.5 * f.luck[i]!) * (f.stray[i] ? 0.8 : 1);
    }
    const set = (key: string, t: DataTexture) => {
      (this.uniforms[key]!.value as Texture | null)?.dispose();
      this.uniforms[key]!.value = t;
    };
    set('uPos', texture(pos, f.n * N));
    set('uInfo', texture(info, f.n));
    set('uNormal', texture(nor, m));
    set('uColor', texture(col, m));
    this.uniforms.uPoints!.value = N;
    this.count = f.n;
    /* 帶子的形狀：每一點左右兩個 */
    this.fiber?.geometry.dispose();
    const g = new InstancedBufferGeometry();
    g.setAttribute(
      'corner',
      new BufferAttribute(
        Float32Array.from({ length: N * 2 }, (_, i) => (i % 2 ? 1 : -1)),
        1,
      ),
    );
    const ix: number[] = [];
    for (let j = 0; j < N - 1; j++) {
      const a = j * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    g.setIndex(ix);
    /* 畫幾成時平均地少 */
    const order = new Float32Array(f.n);
    let h = 1;
    while (gcd(h, f.n) !== 1 || h < f.n * 0.6) h++;
    for (let i = 0; i < f.n; i++) order[i] = (i * h) % f.n;
    g.setAttribute('strand', new InstancedBufferAttribute(order, 1));
    if (this.fiber) this.fiber.geometry = g;
    else {
      this.fiber = new Mesh(g, this.hairMat);
      this.fiber.frustumCulled = false;
      this.hair.add(this.fiber);
    }
    /* 流向線：每一束的代表 */
    this.lines?.geometry.dispose();
    const lead = [...s.lead].map((i) => i * (f.n / s.n));
    const strand = new Float32Array(lead.length * N);
    const corner = new Float32Array(lead.length * N);
    const li: number[] = [];
    lead.forEach((i, a) => {
      for (let j = 0; j < N; j++) {
        strand[a * N + j] = i;
        corner[a * N + j] = j;
        if (j) li.push(a * N + j - 1, a * N + j);
      }
    });
    const lg = new BufferGeometry();
    lg.setAttribute('strand', new BufferAttribute(strand, 1));
    lg.setAttribute('corner', new BufferAttribute(corner, 1));
    lg.setIndex(li);
    if (this.lines) this.lines.geometry = lg;
    else {
      this.lines = new LineSegments(lg, this.lineMat);
      this.lines.frustumCulled = false;
      this.hair.add(this.lines);
    }
    this.touch();
  }
  clear(): void {
    this.count = 0;
    this.setHead(null);
    this.setSource(null);
    this.setShell(null);
  }
  get hasHead(): boolean {
    return !!this.head;
  }
  setHead(m: Solid | null): void {
    this.head = this.swap(this.head, m);
    this.touch();
  }
  setSource(m: Solid | null): void {
    this.source = this.swap(this.source, m);
    if (m && !this.count) {
      const { min, max } = this.box;
      min.setScalar(Infinity);
      max.setScalar(-Infinity);
      const v = new Vector3();
      for (let i = 0; i < m.pos.length; i += 3) {
        v.fromArray(m.pos, i);
        min.min(v);
        max.max(v);
      }
    }
    this.touch();
  }
  /** 髮片、實心髮束 */
  setShell(m: Solid | null): void {
    this.shell = this.swap(this.shell, m);
    this.touch();
  }
  private swap(old: Mesh | null, m: Solid | null): Mesh | null {
    if (old) {
      this.solids.remove(old);
      old.geometry.dispose();
      const mat = old.material as RawShaderMaterial;
      (mat.uniforms.uMap!.value as Texture | null)?.dispose();
      mat.dispose();
      (old.userData.depth as RawShaderMaterial).dispose();
    }
    if (!m) return null;
    const g = new BufferGeometry();
    const n = m.pos.length / 3;
    g.setAttribute('position', new BufferAttribute(m.pos, 3));
    g.setIndex(new BufferAttribute(m.idx, 1));
    if (m.normal) g.setAttribute('normal', new BufferAttribute(m.normal, 3));
    else g.computeVertexNormals();
    g.setAttribute('color', new BufferAttribute(m.color ?? new Float32Array(n * 3).fill(1), 3));
    g.setAttribute('uv', new BufferAttribute(m.uv ?? new Float32Array(n * 2), 2));
    g.setAttribute('scalp', new BufferAttribute(m.scalp ?? new Float32Array(n), 1));
    let map: Texture | null = null;
    if (m.map) {
      map = new Texture(m.map);
      map.flipY = false;
      map.generateMipmaps = true;
      map.minFilter = LinearMipmapLinearFilter;
      map.anisotropy = 4;
      map.needsUpdate = true;
    }
    const uniforms = {
      ...this.uniforms,
      uMap: { value: map },
      uMapped: { value: map ? 1 : 0 },
      uTint: { value: rgb(m.tint ?? '#ffffff') },
    };
    const opts = { glslVersion: GLSL3, uniforms, side: DoubleSide } as const;
    const mesh = new Mesh(
      g,
      new RawShaderMaterial({ ...opts, vertexShader: SOLID_VERT, fragmentShader: SOLID_FRAG }),
    );
    mesh.userData.depth = new RawShaderMaterial({
      ...opts,
      vertexShader: SOLID_VERT,
      fragmentShader: SOLID_DEPTH_FRAG,
    });
    mesh.userData.color = mesh.material;
    mesh.frustumCulled = false;
    this.solids.add(mesh);
    return mesh;
  }
  /** 每一束偏多少（MOVE_STEPS × 束 × 4）；null＝不動 */
  setMove(data: Float32Array | null, rows = 0): void {
    const u = this.uniforms;
    if (!data) {
      if (u.uMoving!.value) this.touch();
      u.uMoving!.value = 0;
      return;
    }
    let t = u.uMove!.value as DataTexture | null;
    if (!t || t.image.height !== rows) {
      t?.dispose();
      t = new DataTexture(data, MOVE_STEPS, rows, RGBAFormat, FloatType);
      t.minFilter = NearestFilter;
      t.magFilter = NearestFilter;
      u.uMove!.value = t;
    }
    t.image.data = data;
    t.needsUpdate = true;
    u.uMoving!.value = 1;
    this.touch();
  }
  /** 頭轉到哪裡（左右、點頭、歪頭，度）、往上多少 */
  setTurn({ yaw, pitch, roll, up }: Pose): void {
    const k = Math.PI / 180;
    for (const g of [this.hair, this.solids]) {
      g.rotation.set(pitch * k, yaw * k, roll * k, 'YXZ');
      g.position.y = up;
    }
    this.touch();
  }
  setPaint(p: Paint): void {
    this.paintNow = p;
    const u = this.uniforms;
    (u.uRoot!.value as Vector3).copy(rgb(p.root));
    (u.uMid!.value as Vector3).copy(rgb(p.mid));
    (u.uTip!.value as Vector3).copy(rgb(p.tip));
    this.dye();
    u.uSat!.value = p.saturation;
    u.uVary!.value = p.vary;
    u.uGloss!.value = p.gloss;
    u.uShine!.value = p.shine;
    u.uShadow!.value = p.shadow;
    u.uDeep!.value = p.deep;
    u.uRootDark!.value = p.rootDark;
    u.uToon!.value = p.toon ? 1 : 0;
    u.uTaper!.value = p.taper;
    u.uAmbient!.value = p.ambient;
    const [a, h] = [(p.sun * Math.PI) / 180, (p.sunHeight * Math.PI) / 180];
    (u.uLight!.value as Vector3).set(
      Math.sin(a) * Math.cos(h),
      Math.sin(h),
      Math.cos(a) * Math.cos(h),
    );
    (u.uRim!.value as Vector3).set(-Math.sin(a) * 0.8, 0.5, -Math.cos(a)).normalize();
    (u.uLightColor!.value as Vector3).copy(rgb(p.sunColor)).multiplyScalar(p.sunPower);
    this.backMat.uniforms.uTint!.value = rgb(p.backColor);
    this.touch();
  }
  /** 用多少模型的顏色；頭皮染成髮根的顏色 */
  private dye(): void {
    const p = this.paintNow;
    if (!p) return;
    const u = this.uniforms;
    u.uSource!.value = this.tint ? p.source : 0;
    const scalp = (u.uScalp!.value as Vector3).copy(rgb(p.root));
    if (this.tint) scalp.lerp(new Vector3(...this.tint), p.source);
  }
  touch(): void {
    this.stale = true;
    this.view.invalidate();
  }

  /* ---------- 畫 ---------- */

  private castShadow(r: WebGLRenderer): void {
    const { min, max } = this.box;
    const mid = min.clone().add(max).multiplyScalar(0.5);
    const size = min.distanceTo(max) / 2 + 0.2;
    const L = this.uniforms.uLight!.value as Vector3;
    const c = this.sun;
    c.left = -size;
    c.right = size;
    c.top = size;
    c.bottom = -size;
    c.near = 0.1;
    c.far = size * 2 + 0.2;
    c.position.copy(mid).addScaledVector(L, size + 0.1);
    c.up.set(0, Math.abs(L.y) > 0.95 ? 0 : 1, Math.abs(L.y) > 0.95 ? 1 : 0);
    c.lookAt(mid);
    c.updateMatrixWorld(true);
    c.updateProjectionMatrix();
    const u = this.uniforms;
    (u.uShadowMatrix!.value as Matrix4).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    u.uShadowFar!.value = c.far - c.near;
    u.uFlat!.value = 1;
    (u.uToward!.value as Vector3).copy(L);
    u.uPixel!.value = ((size * 2) / SHADOW) * 1.2;
    u.uShadowMap!.value = null;
    this.each((m) => {
      m.material = (m.userData.depth as RawShaderMaterial) ?? m.material;
    });
    if (this.fiber) this.fiber.material = this.hairDepth;
    this.backMesh.visible = false;
    const line = this.lines?.visible;
    if (this.lines) this.lines.visible = false;
    if (this.head) this.head.visible = !!(this.paintNow?.head || this.paintNow?.headMask);
    r.setRenderTarget(this.shadow);
    r.clear();
    r.render(this.scene, c);
    r.setRenderTarget(null);
    if (this.fiber) this.fiber.material = this.hairMat;
    if (this.lines) this.lines.visible = !!line;
    this.each((m) => {
      m.material = (m.userData.color as RawShaderMaterial) ?? m.material;
    });
    this.backMesh.visible = true;
    u.uShadowMap!.value = this.shadow.depthTexture;
    u.uFlat!.value = 0;
  }
  private each(f: (m: Mesh) => void): void {
    if (this.head) f(this.head);
    if (this.source) f(this.source);
    if (this.shell) f(this.shell);
  }
  private layer(show: Show): void {
    if (this.fiber) this.fiber.visible = show === 'fiber' && this.count > 0;
    if (this.lines) this.lines.visible = show === 'flow' && this.count > 0;
    if (this.source) this.source.visible = show === 'source';
    if (this.shell) this.shell.visible = show === 'shell';
  }
  /** back：null＝照設定；數字＝整片灰（0 黑、1 白），去背時用 */
  private draw(
    r: WebGLRenderer,
    camera: PerspectiveCamera,
    target: WebGLRenderTarget | null,
    w: number,
    h: number,
    back: number | null = null,
    first = true,
  ): void {
    const p = this.paintNow;
    if (!p) return;
    const u = this.uniforms;
    const g = this.fiber?.geometry as InstancedBufferGeometry | undefined;
    if (g) g.instanceCount = Math.max(1, Math.round(this.count * p.density));
    u.uWidth!.value = (p.width / 1000) * 1.0;
    r.autoClear = false;
    if (first && this.stale) {
      this.layer(this.count ? (this.show === 'flow' ? 'fiber' : this.show) : 'source');
      this.castShadow(r);
      this.stale = false;
    }
    camera.updateMatrixWorld();
    (u.uEye!.value as Vector3).setFromMatrixPosition(camera.matrixWorld);
    u.uPixel!.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / h;
    const b = this.backMat.uniforms;
    b.uKind!.value = back !== null ? 1 : BACKS.indexOf(p.back);
    if (back !== null) (b.uTint!.value as Vector3).setScalar(back);
    else b.uTint!.value = rgb(p.backColor);
    (b.uSize!.value as Vector2).set(w, h);
    if (this.head) {
      this.head.visible = p.head || p.headMask;
      const m = this.head.material as RawShaderMaterial;
      m.colorWrite = p.head;
      m.uniforms.uTint!.value = rgb(p.headColor);
      this.head.renderOrder = -5;
    }
    r.setRenderTarget(target);
    const pass = (show: Show) => {
      this.layer(this.count ? show : 'source');
      r.clear();
      r.render(this.scene, camera);
    };
    if (this.wipe !== null && this.show !== 'source' && this.count) {
      const x = Math.round(w * this.wipe);
      r.setScissorTest(true);
      r.setScissor(0, 0, x, h);
      pass(this.show);
      r.setScissor(x, 0, w - x, h);
      pass('source');
      r.setScissorTest(false);
    } else pass(this.show);
    r.setRenderTarget(null);
  }

  /* ---------- 鏡頭 ---------- */

  getLook(): Look {
    const { camera, controls } = this.view;
    const d = camera.position.clone().sub(controls.target);
    const far = d.length();
    return {
      yaw: (Math.atan2(d.x, d.z) * 180) / Math.PI,
      pitch: (Math.asin(Math.max(-1, Math.min(1, d.y / far))) * 180) / Math.PI,
      far,
      at: controls.target.toArray() as [number, number, number],
    };
  }
  setLook(l: Look): void {
    const { camera, controls } = this.view;
    const [a, p] = [
      (l.yaw * Math.PI) / 180,
      (Math.max(-89, Math.min(89, l.pitch)) * Math.PI) / 180,
    ];
    controls.target.set(...l.at);
    camera.position
      .set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p))
      .multiplyScalar(l.far)
      .add(controls.target);
    controls.update();
    this.view.invalidate();
  }
  /** 剛好放進畫面 */
  fit(yaw: number, pitch: number, aspect: number, close = 1): Look {
    const { min, max } = this.box;
    const lo = min.clone().min(new Vector3(-1, -1.1, -1));
    const hi = max.clone().max(new Vector3(1, 1, 1));
    const at = lo.clone().add(hi).multiplyScalar(0.5);
    const a = (yaw * Math.PI) / 180;
    const wide = Math.abs(Math.cos(a)) * (hi.x - lo.x) + Math.abs(Math.sin(a)) * (hi.z - lo.z);
    const deep = Math.abs(Math.sin(a)) * (hi.x - lo.x) + Math.abs(Math.cos(a)) * (hi.z - lo.z);
    const tall = hi.y - lo.y;
    const k = Math.tan((FOV * Math.PI) / 360);
    const far = (Math.max(tall, wide / aspect) / 2 / k) * 1.12 + deep * 0.4;
    return { yaw, pitch, far: far / close, at: [at.x, at.y, at.z] };
  }

  /* ---------- 存圖 ---------- */

  /** 畫一張存檔用的圖；fine＝畫兩倍大再縮小；clear＝去背（黑底、白底各畫一次，相減就知道哪裡是透明的） */
  shoot(w: number, h: number, look: Look, clear: boolean, fine = true): ImageData {
    const { renderer: r, camera } = this.view;
    this.busy = true;
    const old = this.getLook();
    const aspect = camera.aspect;
    const wiped = this.wipe;
    this.wipe = null;
    const most = Math.min(4096, r.capabilities.maxTextureSize);
    const k = Math.max(1, Math.min(fine ? 2 : 1, Math.floor(most / Math.max(w, h))));
    const [W, H] = [w * k, h * k];
    const rt = new WebGLRenderTarget(W, H, { samples: 4 });
    try {
      this.setLook(look);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const shot = (back: number | null) => {
        this.draw(r, camera, rt, W, H, back, back !== 1);
        const px = new Uint8Array(W * H * 4);
        r.readRenderTargetPixels(rt, 0, 0, W, H, px);
        return px;
      };
      const black = shot(clear ? 0 : null);
      const white = clear ? shot(1) : null;
      const out = new ImageData(w, h);
      const q = 1 / (k * k);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let [cr, cg, cb, a] = [0, 0, 0, 0];
          for (let j = 0; j < k; j++)
            for (let i = 0; i < k; i++) {
              const s = ((H - 1 - (y * k + j)) * W + x * k + i) * 4;
              cr += black[s]!;
              cg += black[s + 1]!;
              cb += black[s + 2]!;
              a += white
                ? 255 -
                  (white[s]! -
                    black[s]! +
                    white[s + 1]! -
                    black[s + 1]! +
                    white[s + 2]! -
                    black[s + 2]!) /
                    3
                : 255;
            }
          a = Math.min(255, Math.max(0, a * q));
          const d = (y * w + x) * 4;
          const un = white && a > 0 ? 255 / a : 1;
          out.data[d] = cr * q * un;
          out.data[d + 1] = cg * q * un;
          out.data[d + 2] = cb * q * un;
          out.data[d + 3] = a;
        }
      return out;
    } finally {
      rt.dispose();
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      this.wipe = wiped;
      this.setLook(old);
      this.busy = false;
      this.view.invalidate();
    }
  }
  resize(w: number, h: number): void {
    this.view.setSize(w, h);
  }
  dispose(): void {
    this.setHead(null);
    this.setSource(null);
    this.setShell(null);
    for (const k of ['uPos', 'uInfo', 'uNormal', 'uColor', 'uMove'])
      (this.uniforms[k]!.value as Texture | null)?.dispose();
    this.fiber?.geometry.dispose();
    this.lines?.geometry.dispose();
    this.shadow.dispose();
    for (const m of [this.hairMat, this.hairDepth, this.lineMat, this.backMat]) m.dispose();
    this.view.dispose();
  }
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

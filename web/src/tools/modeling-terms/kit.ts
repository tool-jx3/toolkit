/**
 * 示範用的繪圖工具：把多邊形網格、邊線、點、箭頭、文字放進場景，每一格更新。
 * 一個示範＝建好物件，回傳「第幾步做到哪裡」的更新函式（見 demos/）。
 */
import {
  AmbientLight,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  Group,
  HemisphereLight,
  type IUniform,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  type Object3D,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Quaternion,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type Texture,
  Vector3,
  type WebGLRenderer,
  WireframeGeometry,
} from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import {
  add,
  dot,
  edgeLines,
  normalOf,
  type Poly,
  rnd,
  TAU,
  type Tag,
  unit,
  type V3,
} from './poly';

/** 畫面的底色：固定深色，亮部、線框、標色都看得清楚 */
export const BACKDROP = '#232b38';
/** 標記的顏色（和說明列的圖例同一組） */
export const INK: Record<Tag, string> = {
  0: '#cbd3df',
  1: '#f5a524',
  2: '#4cc2f1',
  3: '#f0616d',
  4: '#a48bf0',
  5: '#5fd08c',
  6: '#8793a6',
};
export const WHITE = '#f4f6fa';
const WIRE = '#27303f';

/** 第 i 步做到幾成（0～1，有緩起緩停）；lin 是等速的 */
export interface Steps {
  (i: number): number;
  lin(i: number): number;
  /** 從頭到現在幾秒（持續轉動、流動的東西用） */
  t: number;
  /** 正在第幾步（做完是最後一步） */
  at: number;
}
export type Tick = (s: Steps) => void;
export type Values = Readonly<Record<string, number>>;

export interface PolyOptions {
  /** 平滑：true 全部，數字＝相鄰兩面夾角小於幾度才平滑 */
  smooth?: boolean | number;
  /** 背景、地板這類布景：算鏡頭距離時不算進去 */
  prop?: boolean;
  /** 不畫邊線 */
  bare?: boolean;
  colors?: Partial<Record<Tag, string>>;
  opacity?: number;
  /** 兩面都畫 */
  double?: boolean;
  wire?: string;
  wireWidth?: number;
  metal?: number;
  rough?: number;
  material?: Material;
}

const PX = new Vector3(0, 1, 0);

export class Kit {
  readonly root = new Group();
  readonly lights = new Group();
  private wires: Lines[] = [];
  private meshes: { mesh: Mesh; lines: LineSegments | null }[] = [];
  private envs: { dispose(): void }[] = [];
  private labels: Label[] = [];
  private strokes: { thick(k: number): void }[] = [];
  /** 每一格畫之前（面向鏡頭的東西） */
  before: ((camera: Object3D) => void) | null = null;
  /** 視角（度）；改了之後鏡頭自動前後移，主角看起來一樣大 */
  fov = 35;

  constructor(
    readonly renderer: WebGLRenderer,
    readonly scene: Scene,
    readonly v: Values,
  ) {
    const sky = new HemisphereLight('#ffffff', '#6d7a90', 1.5);
    const sun = new DirectionalLight('#fff7ea', 2.3);
    sun.position.set(-3, 6, 4);
    const rim = new DirectionalLight('#a9c6ff', 0.8);
    rim.position.set(4, 2, -5);
    this.lights.add(sky, sun, rim);
    this.root.add(this.lights);
  }

  /** 不用預設的燈，自己打 */
  dark(level = 0): void {
    this.lights.clear();
    if (level) this.lights.add(new AmbientLight('#ffffff', level));
  }

  add<T extends Object3D>(o: T, to: Object3D = this.root): T {
    to.add(o);
    return o;
  }
  group(to: Object3D = this.root): Group {
    return this.add(new Group(), to);
  }

  /** 地面的方格 */
  floor(size = 6, y = 0): Lines {
    const pts: V3[] = [];
    for (let i = -size / 2; i <= size / 2; i++)
      pts.push([i, y, -size / 2], [i, y, size / 2], [-size / 2, y, i], [size / 2, y, i]);
    const l = this.lines('#3a4557', 1);
    l.set(pts);
    l.obj.userData.prop = true;
    return l;
  }

  poly(o: PolyOptions = {}, to: Object3D = this.root): PolyMesh {
    const p = new PolyMesh(o);
    to.add(p.obj);
    if (p.wire) {
      this.wires.push(p.wire);
      this.strokes.push(p.wire);
    }
    return p;
  }
  /** 畫一次就不再變的網格 */
  still(m: Poly, o: PolyOptions = {}, to: Object3D = this.root): PolyMesh {
    const p = this.poly(o, to);
    p.set(m);
    return p;
  }
  mesh(g: BufferGeometry, m: Material | string, to: Object3D = this.root): Mesh {
    const mesh = new Mesh(g, typeof m === 'string' ? this.mat(m) : m);
    to.add(mesh);
    this.meshes.push({ mesh, lines: null });
    return mesh;
  }
  mat(color: string, o: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
    return new MeshStandardMaterial({ color, roughness: 0.65, metalness: 0, ...o });
  }
  shader(
    uniforms: Record<string, IUniform>,
    vertexShader: string,
    fragmentShader: string,
    o: Partial<ShaderMaterial> = {},
  ): ShaderMaterial {
    const m = new ShaderMaterial({ uniforms, vertexShader, fragmentShader });
    Object.assign(m, o);
    return m;
  }

  lines(color: string, width = 2, to: Object3D = this.root, over = false): Lines {
    const l = new Lines(color, width, over);
    to.add(l.obj);
    this.strokes.push(l);
    return l;
  }
  dots(color: string, size = 9, to: Object3D = this.root): Dots {
    const d = new Dots(color, size);
    to.add(d.obj);
    this.strokes.push(d);
    return d;
  }
  arrow(color: string, r = 0.025, to: Object3D = this.root): Arrow {
    const a = new Arrow(color, r);
    to.add(a.obj);
    return a;
  }
  label(text: string, at: V3 = [0, 0, 0], o: LabelOptions = {}, to: Object3D = this.root): Label {
    const l = new Label(o);
    l.text(text);
    l.at(at);
    this.labels.push(l);
    to.add(l.obj);
    return l;
  }
  ball(r: number, color: string, at: V3 = [0, 0, 0], to: Object3D = this.root): Mesh {
    const m = new Mesh(new SphereGeometry(r, 20, 14), this.mat(color));
    m.position.set(...at);
    to.add(m);
    return m;
  }

  /** 用 2D 畫布做貼圖 */
  canvas(
    w: number,
    h: number,
    draw: (c: CanvasRenderingContext2D) => void,
    o: { data?: boolean; repeat?: boolean } = {},
  ): CanvasTexture {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    const c = el.getContext('2d');
    if (c) draw(c);
    const t = new CanvasTexture(el);
    if (!o.data) t.colorSpace = SRGBColorSpace;
    if (o.repeat !== false) t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  /** 照高度圖（0～1）算出法線貼圖 */
  normals(n: number, height: (u: number, v: number) => number, strength = 2): DataTexture {
    const h = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = height(x / n, y / n);
    const px = new Uint8Array(n * n * 4);
    const at = (x: number, y: number) => h[((y + n) % n) * n + ((x + n) % n)];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = (strength * n) / 128;
        const nx = (at(x - 1, y) - at(x + 1, y)) * k;
        const ny = (at(x, y - 1) - at(x, y + 1)) * k;
        const l = Math.hypot(nx, ny, 1);
        const i = (y * n + x) * 4;
        px[i] = (nx / l / 2 + 0.5) * 255;
        px[i + 1] = (ny / l / 2 + 0.5) * 255;
        px[i + 2] = (1 / l / 2 + 0.5) * 255;
        px[i + 3] = 255;
      }
    const t = new DataTexture(px, n, n);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.generateMipmaps = true;
    t.magFilter = 1006;
    t.minFilter = 1008;
    t.needsUpdate = true;
    return t;
  }

  /** 環境的光（反射用）：上下漸層加幾塊亮的，在程式裡畫，沒有外來的圖 */
  env(
    sky: string,
    ground: string,
    lamps: readonly { at: V3; r: number; color: string; power: number }[],
  ): Texture {
    const world = new Scene();
    const dome = new Mesh(
      new SphereGeometry(20, 32, 16),
      this.shader(
        { a: { value: new Color(sky) }, b: { value: new Color(ground) } },
        'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        'varying vec3 p; uniform vec3 a; uniform vec3 b; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-.25, .35, normalize(p).y)), 1.); }',
        { side: BackSide },
      ),
    );
    world.add(dome);
    for (const l of lamps) {
      const m = new Mesh(
        new SphereGeometry(l.r, 16, 12),
        new MeshBasicMaterial({ color: new Color(l.color).multiplyScalar(l.power) }),
      );
      m.position.set(...l.at);
      world.add(m);
    }
    const gen = new PMREMGenerator(this.renderer);
    const target = gen.fromScene(world, 0.02);
    gen.dispose();
    world.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      (m.material as Material | undefined)?.dispose();
    });
    this.envs.push(target);
    return target.texture;
  }

  /** 線和點的粗細是像素：畫面放大幾倍就跟著粗幾倍 */
  thick(k: number): void {
    for (const s of this.strokes) s.thick(k);
  }
  /** 標籤的字固定占畫面高度的幾成，鏡頭拉遠拉近都看得清楚 */
  labelScale(share: number): void {
    const s = 2 * share * Math.tan((this.fov * Math.PI) / 360);
    for (const l of this.labels) l.scale(s);
  }

  setWire(on: boolean): void {
    for (const w of this.wires) w.visible = on;
    for (const m of this.meshes) {
      const mat = m.mesh.material as Material & { wireframe?: boolean };
      if (mat instanceof ShaderMaterial) {
        mat.wireframe = on;
        continue;
      }
      if (on && !m.lines) {
        m.lines = new LineSegments(
          new WireframeGeometry(m.mesh.geometry),
          new LineBasicMaterial({ color: WIRE }),
        );
        m.lines.scale.setScalar(1.002);
        m.mesh.add(m.lines);
      }
      if (m.lines) m.lines.visible = on;
    }
  }

  dispose(): void {
    for (const e of this.envs) e.dispose();
    this.scene.environment = null;
    this.scene.background = null;
  }
}

/** 一個多邊形網格：面照標記上色、邊線畫真正的邊 */
export class PolyMesh {
  readonly obj: Mesh;
  readonly wire: Lines | null;
  private readonly tint: Color[];
  mesh: Poly = { p: [], f: [] };
  constructor(readonly o: PolyOptions) {
    const clear = o.opacity !== undefined && o.opacity < 1;
    const mat =
      o.material ??
      new MeshStandardMaterial({
        vertexColors: true,
        roughness: o.rough ?? 0.7,
        metalness: o.metal ?? 0,
        side: o.double || clear ? DoubleSide : FrontSide,
        transparent: clear,
        opacity: o.opacity ?? 1,
        depthWrite: !clear,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });
    this.tint = ([0, 1, 2, 3, 4, 5, 6] as Tag[]).map((t) => new Color(o.colors?.[t] ?? INK[t]));
    this.obj = new Mesh(new BufferGeometry(), mat);
    this.obj.frustumCulled = false;
    this.obj.userData.prop = !!o.prop;
    this.wire = o.bare ? null : new Lines(o.wire ?? (clear ? '#93a1b8' : WIRE), o.wireWidth ?? 1.6);
    if (this.wire) {
      this.wire.obj.userData.prop = true;
      this.obj.add(this.wire.obj);
    }
  }
  get visible(): boolean {
    return this.obj.visible;
  }
  set visible(on: boolean) {
    this.obj.visible = on;
  }
  color(tag: Tag, c: string): void {
    this.tint[tag].set(c);
  }
  opacity(v: number): void {
    const m = this.obj.material as MeshStandardMaterial;
    m.opacity = v;
    this.obj.visible = v > 0.01;
    if (this.wire) this.wire.opacity(v);
  }
  /** uv：每個面每個角的貼圖座標；paint：每個點的顏色 */
  set(
    m: Poly,
    extra: {
      uv?: (face: number, corner: number) => readonly [number, number];
      paint?: (point: number, face: number) => readonly [number, number, number];
    } = {},
  ): void {
    this.mesh = m;
    const tris = m.f.reduce((n, f) => n + f.v.length - 2, 0);
    const pos = new Float32Array(tris * 9);
    const nor = new Float32Array(tris * 9);
    const col = new Float32Array(tris * 9);
    const uvs = extra.uv ? new Float32Array(tris * 6) : null;
    const flat = m.f.map((f) => normalOf(m, f));
    const soft = this.o.smooth;
    const near = soft ? m.p.map(() => [] as number[]) : [];
    if (soft)
      m.f.forEach((f, i) => {
        for (const v of f.v) near[v].push(i);
      });
    const limit = typeof soft === 'number' ? Math.cos((soft * Math.PI) / 180) : -2;
    const bend = (v: number, i: number): V3 =>
      near[v].reduce<V3>(
        (s, j) => (dot(flat[j], flat[i]) >= limit ? add(s, flat[j]) : s),
        [0, 0, 0],
      );
    let k = 0;
    m.f.forEach((f, i) => {
      const c = this.tint[f.tag];
      for (let j = 2; j < f.v.length; j++)
        for (const corner of [0, j - 1, j]) {
          const v = f.v[corner];
          const n = soft ? unit(bend(v, i)) : flat[i];
          const own = extra.paint?.(v, i);
          for (let x = 0; x < 3; x++) {
            pos[k * 3 + x] = m.p[v][x];
            nor[k * 3 + x] = n[x];
          }
          col[k * 3] = own ? own[0] : c.r;
          col[k * 3 + 1] = own ? own[1] : c.g;
          col[k * 3 + 2] = own ? own[2] : c.b;
          if (uvs && extra.uv) {
            const [a, b] = extra.uv(i, corner);
            uvs[k * 2] = a;
            uvs[k * 2 + 1] = b;
          }
          k++;
        }
    });
    /* 每一格都換：直接換掉整份幾何（示範的網格都很小） */
    this.obj.geometry.dispose();
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    if (uvs) g.setAttribute('uv', new BufferAttribute(uvs, 2));
    this.obj.geometry = g;
    this.wire?.set(edgeLines(m));
  }
}

/** 固定粗細的線（像素），一對一對的點 */
export class Lines {
  readonly obj: LineSegments2;
  constructor(
    color: string,
    private readonly width: number,
    over = false,
  ) {
    const mat = new LineMaterial({ color, linewidth: width, transparent: true });
    if (over) {
      mat.depthTest = false;
      mat.depthWrite = false;
    }
    this.obj = new LineSegments2(new LineSegmentsGeometry(), mat);
    this.obj.frustumCulled = false;
    this.obj.visible = true;
    if (over) this.obj.renderOrder = 5;
    this.set([]);
  }
  set(points: V3[]): void {
    this.obj.geometry.dispose();
    const g = new LineSegmentsGeometry();
    /* 沒有線時放一條長度 0 的，不然幾何是空的 */
    g.setPositions(points.length > 1 ? points.flat() : [0, -99, 0, 0, -99, 0]);
    this.obj.geometry = g;
  }
  thick(k: number): void {
    this.obj.material.linewidth = this.width * k;
  }
  path(points: V3[], closed = false): void {
    const out: V3[] = [];
    for (let i = 0; i + 1 < points.length; i++) out.push(points[i], points[i + 1]);
    if (closed && points.length > 2) out.push(points[points.length - 1], points[0]);
    this.set(out);
  }
  opacity(v: number): void {
    this.obj.material.opacity = v;
  }
  color(c: string): void {
    this.obj.material.color.set(c);
  }
  get visible(): boolean {
    return this.obj.visible;
  }
  set visible(on: boolean) {
    this.obj.visible = on;
  }
}

let disc: CanvasTexture | null = null;
function discTexture(): CanvasTexture {
  if (disc) return disc;
  const el = document.createElement('canvas');
  el.width = el.height = 64;
  const c = el.getContext('2d');
  if (c) {
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(32, 32, 29, 0, TAU);
    c.fill();
  }
  disc = new CanvasTexture(el);
  return disc;
}
export class Dots {
  readonly obj: Points;
  constructor(
    color: string,
    private readonly size: number,
  ) {
    const mat = new PointsMaterial({
      color,
      size,
      sizeAttenuation: false,
      map: discTexture(),
      alphaTest: 0.5,
      transparent: true,
    });
    this.obj = new Points(new BufferGeometry(), mat);
    this.obj.frustumCulled = false;
    this.obj.renderOrder = 6;
  }
  thick(k: number): void {
    (this.obj.material as PointsMaterial).size = this.size * k;
  }
  set(points: readonly V3[], over = false): void {
    this.obj.geometry.dispose();
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3));
    this.obj.geometry = g;
    (this.obj.material as PointsMaterial).depthTest = !over;
  }
  opacity(v: number): void {
    (this.obj.material as PointsMaterial).opacity = v;
    this.obj.visible = v > 0.05;
  }
}

export class Arrow {
  readonly obj = new Group();
  private readonly rod: Mesh;
  private readonly tip: Mesh;
  constructor(color: string, r: number) {
    const m = new MeshBasicMaterial({ color });
    this.rod = new Mesh(new CylinderGeometry(r, r, 1, 10), m);
    this.tip = new Mesh(new ConeGeometry(r * 2.8, r * 7, 14), m);
    this.tip.userData.long = r * 7;
    this.obj.add(this.rod, this.tip);
  }
  set(a: V3, b: V3): void {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const l = d.length();
    this.obj.visible = l > 0.02;
    if (l <= 0.02) return;
    const head = Math.min(this.tip.userData.long as number, l * 0.6);
    this.obj.position.set(...a);
    this.obj.quaternion.copy(new Quaternion().setFromUnitVectors(PX, d.normalize()));
    this.rod.scale.y = Math.max(0.001, l - head);
    this.rod.position.y = (l - head) / 2;
    this.tip.scale.setScalar(head / (this.tip.userData.long as number));
    this.tip.position.y = l - head / 2;
  }
}

export interface LabelOptions {
  /** 大小的倍數，預設 1 */
  size?: number;
  color?: string;
  /** 沒有底（只有字） */
  plain?: boolean;
}
export class Label {
  readonly obj: Sprite;
  private now = '';
  private wide = 1;
  private share = 0.03;
  constructor(private readonly o: LabelOptions) {
    this.obj = new Sprite(
      new SpriteMaterial({
        depthTest: false,
        depthWrite: false,
        transparent: true,
        sizeAttenuation: false,
      }),
    );
    this.obj.renderOrder = 9;
  }
  at(p: V3): void {
    this.obj.position.set(...p);
  }
  opacity(v: number): void {
    this.obj.material.opacity = v;
    this.obj.visible = v > 0.02;
  }
  text(s: string): void {
    if (s === this.now) return;
    this.now = s;
    const el = document.createElement('canvas');
    const c = el.getContext('2d');
    if (!c) return;
    const font = '600 44px "Noto Sans TC", system-ui, sans-serif';
    c.font = font;
    const w = Math.ceil(c.measureText(s).width) + 36;
    el.width = w;
    el.height = 68;
    c.font = font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (!this.o.plain) {
      c.fillStyle = 'rgba(16,21,30,.82)';
      c.beginPath();
      c.roundRect(1, 1, w - 2, 66, 16);
      c.fill();
    }
    c.fillStyle = this.o.color ?? WHITE;
    c.fillText(s, w / 2, 37);
    this.obj.material.map?.dispose();
    const t = new CanvasTexture(el);
    t.colorSpace = SRGBColorSpace;
    this.obj.material.map = t;
    this.obj.material.needsUpdate = true;
    this.wide = w / 68;
    this.scale(this.share);
  }
  scale(share: number): void {
    this.share = share;
    const h = share * (this.o.size ?? 1);
    this.obj.scale.set(h * this.wide, h, 1);
  }
}

/** 貼圖用的棋盤格（看貼圖有沒有拉長、一塊多大） */
export function checker(
  c: CanvasRenderingContext2D,
  n: number,
  a = '#f2efe6',
  b = '#3f7f8c',
  marks = true,
): void {
  const s = c.canvas.width / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      c.fillStyle = (x + y) % 2 ? a : b;
      c.fillRect(x * s, y * s, s + 1, s + 1);
      if (!marks) continue;
      c.fillStyle = (x + y) % 2 ? b : a;
      c.font = `700 ${s * 0.42}px system-ui`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(`${String.fromCharCode(65 + (y % 26))}${x + 1}`, (x + 0.5) * s, (y + 0.54) * s);
    }
}
/** 磚牆的高度（0～1） */
export const brick =
  (rows: number) =>
  (u: number, v: number): number => {
    const y = v * rows;
    const r = Math.floor(y);
    const x = u * rows * 0.5 + (r % 2 ? 0.5 : 0);
    const [fx, fy] = [x - Math.floor(x), y - r];
    const d = Math.min(Math.min(fx, 1 - fx) * 2, Math.min(fy, 1 - fy));
    const flat = Math.min(1, Math.max(0, (d - 0.05) / 0.09));
    const id = rnd(r * 17 + (Math.floor(x) % (rows / 2)));
    return flat * (0.72 + id * 0.28);
  };

/**
 * 畫模型的攝影機（規格 3.4）。只開一個看不見的 3D 畫面，畫好再貼到 2D 畫布；
 * 畫面的範圍和裁好的設定圖一樣，所以同一個角度直接疊得起來。
 */
import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  type Material,
  Matrix4,
  type Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from 'three';
import type { Style } from './model';
import { HIGH, LOW, RAD } from './space';
import { partColor, type Subject } from './subject';

/** 畫面看到的範圍：左右 x0～x1、上下 y0～y1（身高的比例，以 (0, 0.5) 為轉動的中心） */
export interface Window2 {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export const windowOf = (half: number): Window2 => ({ x0: -half, x1: half, y0: LOW, y1: HIGH });
export interface ShotSpec {
  yaw: number;
  pitch?: number;
  win: Window2;
  width: number;
  height: number;
  style: Style;
  /** 不打光：和設定圖比顏色用 */
  plain?: boolean;
  dist: number;
  /** 模型自己的調整 */
  turn: number;
  size: number;
  lift: number;
  hidden: ReadonlySet<string>;
  /** 姿勢庫的編號；'' 是檔案原本的站姿 */
  pose?: string;
  /** 要標出來的點（身高＝1） */
  marks?: Float32Array | null;
}
const MID = 0.5;

export class Engine {
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera();
  private readonly holder = new Group();
  private readonly lights = new Group();
  private readonly key = new DirectionalLight(0xffffff, 2.1);
  private readonly dots = new Points(
    new BufferGeometry(),
    new PointsMaterial({ color: 0xff00c8, sizeAttenuation: false, size: 5, depthTest: true }),
  );
  /** 被擋住的也淡淡地看得到，才知道要轉到哪一面 */
  private readonly faint = new Points(
    this.dots.geometry,
    new PointsMaterial({
      color: 0xff00c8,
      sizeAttenuation: false,
      depthTest: false,
      transparent: true,
      opacity: 0.35,
    }),
  );
  private readonly clay = new MeshStandardMaterial({
    color: 0xcfcac4,
    roughness: 0.82,
    side: DoubleSide,
  });
  private readonly holes = new MeshStandardMaterial({
    color: 0xb9bec7,
    roughness: 0.9,
    side: DoubleSide,
  });
  private readonly tints: MeshStandardMaterial[] = [];
  private readonly plain = new Map<Material, Material>();
  private subject: Subject | null = null;
  private posed = '';
  private marked: Float32Array | null = null;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setClearColor(0x000000, 0);
    this.holes.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\n  if (!gl_FrontFacing) gl_FragColor = vec4(1.0, 0.0, 0.72, 1.0);',
      );
    };
    this.dots.frustumCulled = false;
    this.dots.renderOrder = 9;
    this.faint.frustumCulled = false;
    this.faint.renderOrder = 8;
    this.dots.add(this.faint);
    const fill = new DirectionalLight(0xdfe6ff, 0.55);
    fill.position.set(-3, 0.5, 2);
    this.key.position.set(1.6, 2.6, 3.2);
    this.lights.add(this.key, this.key.target, fill, fill.target, new AmbientLight(0xffffff, 1.15));
    this.scene.add(this.holder, this.lights, this.dots);
    this.camera.matrixAutoUpdate = false;
  }
  setSubject(s: Subject | null): void {
    if (this.subject === s) return;
    this.holder.clear();
    this.plain.clear();
    this.subject = s;
    this.posed = '';
    if (s) this.holder.add(s.group);
  }
  /** 模型自己的材質，換成不打光的 */
  private bare(m: Material): Material {
    const hit = this.plain.get(m);
    if (hit) return hit;
    const s = m as MeshStandardMaterial;
    const made = s.isMeshStandardMaterial
      ? new MeshBasicMaterial({
          color: s.color,
          map: s.map,
          transparent: s.transparent,
          opacity: s.opacity,
          alphaTest: s.alphaTest,
          side: s.side,
          vertexColors: s.vertexColors,
          depthWrite: s.depthWrite,
        })
      : m;
    this.plain.set(m, made);
    return made;
  }
  /** 擺成這個姿勢（已經是就不用再擺） */
  pose(id: string): void {
    if (this.posed === id) return;
    this.posed = id;
    this.subject?.poser?.apply(id);
  }
  /** 畫一張；回傳的畫布下一次畫就會換掉 */
  shoot(o: ShotSpec): HTMLCanvasElement {
    const { renderer: r, camera: c, subject } = this;
    const w = Math.max(1, Math.round(o.width));
    const h = Math.max(1, Math.round(o.height));
    if (this.canvas.width !== w || this.canvas.height !== h) r.setSize(w, h, false);
    this.pose(o.pose ?? '');
    this.holder.rotation.y = o.turn * RAD;
    this.holder.scale.setScalar(o.size);
    this.holder.position.y = o.lift;
    /* 沒有遠近的時候也用很遠很遠的鏡頭，兩種共用一套 */
    const d = o.dist > 0 ? Math.max(1.2, o.dist) : 400;
    const near = Math.max(0.05, d - 3);
    const k = near / d;
    const { x0, x1, y0, y1 } = o.win;
    c.projectionMatrix.makePerspective(x0 * k, x1 * k, (y1 - MID) * k, (y0 - MID) * k, near, d + 3);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const turn = new Matrix4()
      .makeRotationY(o.yaw * RAD)
      .multiply(new Matrix4().makeRotationX(-(o.pitch ?? 0) * RAD));
    c.matrix
      .makeTranslation(0, MID, 0)
      .multiply(turn)
      .multiply(new Matrix4().makeTranslation(0, 0, d));
    c.matrixWorld.copy(c.matrix);
    c.matrixWorldInverse.copy(c.matrix).invert();
    this.lights.matrixAutoUpdate = false;
    this.lights.matrix.makeTranslation(0, MID, 0).multiply(turn);

    const undo: (() => void)[] = [];
    subject?.meshes.forEach(({ key, mesh }, i) => {
      const { visible, material } = mesh;
      undo.push(() => {
        mesh.visible = visible;
        mesh.material = material;
      });
      mesh.visible = visible && !o.hidden.has(key);
      mesh.material = this.dress(mesh, i, o);
    });
    if (this.marked !== (o.marks ?? null)) {
      this.marked = o.marks ?? null;
      this.dots.geometry.dispose();
      this.dots.geometry = new BufferGeometry();
      this.dots.geometry.setAttribute(
        'position',
        new BufferAttribute(this.marked ?? new Float32Array(0), 3),
      );
      this.faint.geometry = this.dots.geometry;
    }
    this.dots.visible = !!this.marked?.length;
    this.dots.rotation.y = this.holder.rotation.y;
    this.dots.scale.copy(this.holder.scale);
    this.dots.position.copy(this.holder.position);
    this.dots.material.size = this.faint.material.size = Math.max(3, h / 110);
    r.render(this.scene, c);
    for (const f of undo) f();
    return this.canvas;
  }
  private dress(mesh: Mesh, i: number, o: ShotSpec): Material | Material[] {
    if (o.style === 'clay') return this.clay;
    if (o.style === 'holes') return this.holes;
    if (o.style === 'parts') {
      this.tints[i] ??= new MeshStandardMaterial({
        color: new Color(partColor(i)),
        roughness: 0.85,
        side: DoubleSide,
      });
      return this.tints[i];
    }
    if (!o.plain) return mesh.material;
    return Array.isArray(mesh.material)
      ? mesh.material.map((m) => this.bare(m))
      : this.bare(mesh.material);
  }
}
let one: Engine | null = null;
let failed = false;
/** 開不了 3D 時是 null */
export function engine(): Engine | null {
  if (one || failed) return one;
  try {
    one = new Engine();
  } catch {
    failed = true;
  }
  return one;
}

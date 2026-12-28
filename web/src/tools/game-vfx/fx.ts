/** 特效庫的每一種特效共同的介面，以及本站怎麼演它（時間、命中、收尾）。只推進時間，不畫圖。 */

import type { WebGLRenderer } from 'three';
import { type Camera, Group, Mesh, type Object3D, type Scene, Vector2, Vector3 } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { type Plan, turnOf } from './plan';
import type { Staging } from './staging';
import { crossedSwords, makeSword, swing } from './sword';

export type Value = number | string | boolean;
export type Options = Readonly<Record<string, Value>>;
type Vec = [number, number, number];

export interface Fx {
  /** 改整個畫面的特效（衝擊格）沒有這個 */
  readonly group?: Object3D;
  readonly phase?: string;
  readonly finished?: boolean;
  readonly variationSeed?: number;
  readonly duration?: number;
  update(dt: number, camera?: Camera): void;
  reset(options?: Record<string, unknown>): void;
  dispose(): void;
  stop?(): void;
  hit?(point?: Vector3, normal?: Vector3): void;
  render?(renderer: WebGLRenderer, scene: Scene, camera: Camera): void;
  prepare?(renderer: WebGLRenderer): void;
  setDirection?(direction: Vector3, speed?: number): void;
  setEndpoints?(from: Vector3, to: Vector3): void;
  setCamera?(camera: Camera): void;
  setCameraPosition?(position: Vector3): void;
  setObstacle?(position: Vector3, velocity: Vector3): void;
  rerollDebris?(): void;
  attachWeapon?(weapon: Object3D, points: { base: Vec; tip: Vec }): void;
  trigger?(center: { x: number; y: number }): boolean;
  setSubjects?(scene: Scene, camera: Camera, subjects: Object3D[]): void;
}
export interface FxModule {
  default: (options?: Options) => Fx;
}

const STEP = 1 / 60;
const X = new Vector3(1, 0, 0);

/** 有的特效自己帶了擋路的球和方塊（連同上面的焦痕一起藏） */
function hideObstacles(body: Object3D) {
  const shapes = new Set<unknown>();
  body.traverse((o) => {
    if (o instanceof Mesh && o.userData.isCollisionProp) shapes.add(o.geometry);
  });
  body.traverse((o) => {
    /* 特效每一格會自己改 visible，所以改用圖層 */
    if (o instanceof Mesh && shapes.has(o.geometry)) o.layers.disableAll();
  });
}
/** 特效都是一步一步算出來的：往前就接著算，往回就從頭再算一次，同一個時間一定得到同樣的畫面。 */
export class Performance {
  readonly stage = new Group();
  private readonly fx: Fx;
  private readonly body: Object3D;
  private composer: EffectComposer | null = null;
  private readonly sword: Object3D | null = null;
  private time = -1;
  private readonly start: number | undefined;

  constructor(
    make: FxModule['default'],
    readonly staging: Staging,
    options: Options,
    private readonly plan: Plan,
    renderer: WebGLRenderer,
  ) {
    const seeded = staging.seeded && plan.seed;
    this.fx = make(seeded ? { ...options, seed: 1000 + plan.seed } : options);
    this.body = this.fx.group ?? new Group();
    this.stage.add(this.body);
    this.fx.prepare?.(renderer);
    if (staging.act === 'swing' || staging.act === 'screen' || staging.sword !== undefined) {
      this.sword = staging.act === 'screen' ? crossedSwords() : makeSword();
      this.sword.visible = plan.props;
      this.stage.add(this.sword);
    }
    if (!plan.props) hideObstacles(this.body);
    /* 有些特效每次建立都換一種排法：固定下來，預覽和存檔才會一樣 */
    this.start = this.fx.variationSeed === undefined ? undefined : 7919 + plan.seed * 101;
    for (let i = 0; i < plan.seed; i++) this.fx.rerollDebris?.();
    this.rewind();
  }
  get now() {
    return this.time;
  }
  private rewind() {
    const { fx, body, plan, staging: s } = this;
    body.position.set(0, 0, 0);
    body.quaternion.identity();
    if (s.act === 'fly') body.position.x = -plan.reach / 2;
    this.time = 0;
    this.pose(0);
    if (s.act === 'swing' && this.sword) fx.attachWeapon?.(this.sword, SWORD_ENDS);
    fx.reset(this.start === undefined ? undefined : { variationSeed: this.start });
    fx.trigger?.({ x: 0.5, y: 0.5 });
    if (s.act === 'beam')
      fx.setEndpoints?.(new Vector3(-plan.reach / 2, 0, 0), new Vector3(plan.reach / 2, 0, 0));
  }
  private pose(t: number) {
    if (!this.sword || this.staging.act === 'screen') return;
    swing(this.sword, this.staging, t);
    this.sword.updateMatrixWorld(true);
  }
  /** 推進到第 t 秒 */
  seek(t: number, camera: Camera) {
    const at = new Vector3();
    if (t < this.time - 1e-6) this.rewind();
    const { fx, staging: s, plan } = this;
    fx.setCamera?.(camera);
    fx.setCameraPosition?.(camera.getWorldPosition(at));
    const form = s.form ?? 0;
    const turn = turnOf(s, plan);
    while (this.time < t - 1e-6) {
      let next = Math.min(t, this.time + STEP);
      /* 出發、打中的那一刻要剛好停在上面 */
      for (const mark of s.act === 'once' || s.act === 'screen' ? [] : [form, turn])
        if (this.time < mark - 1e-6 && next > mark) next = mark;
      if (s.act === 'fly' && Math.abs(this.time - form) < 1e-6) fx.setDirection?.(X, s.speed ?? 7);
      if (s.act !== 'once' && s.act !== 'screen' && Math.abs(this.time - turn) < 1e-6) {
        if (s.act === 'fly') fx.hit?.();
        else fx.stop?.();
      }
      this.pose(next);
      if (s.act === 'stir') {
        const a = next * 1.5;
        fx.setObstacle?.(
          new Vector3(Math.cos(a) * 3, 0.4, Math.sin(a) * 3),
          new Vector3(-Math.sin(a) * 4.5, 0, Math.cos(a) * 4.5),
        );
      }
      fx.update(next - this.time, camera);
      this.time = next;
    }
    fx.update(0, camera);
    this.stage.position.x = s.act === 'fly' && plan.follow ? -this.body.position.x : 0;
  }
  draw(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
    if (this.fx instanceof Pass) this.compose(this.fx, renderer, scene, camera);
    else if (this.fx.render) this.fx.render(renderer, scene, camera);
    else renderer.render(scene, camera);
  }
  /** 改整個畫面的特效：先把場景畫好，再交給它改 */
  private compose(pass: Pass & Fx, renderer: WebGLRenderer, scene: Scene, camera: Camera) {
    if (!this.composer) {
      this.composer = new EffectComposer(renderer);
      this.composer.addPass(new RenderPass(scene, camera));
      this.composer.addPass(pass);
      this.composer.addPass(new OutputPass());
      if (this.sword) pass.setSubjects?.(scene, camera, [this.sword]);
    }
    const { x, y } = renderer.getSize(new Vector2());
    this.composer.setSize(x, y);
    this.composer.render(0);
  }
  dispose() {
    this.composer?.dispose();
    this.stage.removeFromParent();
    this.fx.dispose();
    this.sword?.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      o.material.dispose();
    });
  }
}
/** 劍身的底和尖（劍自己的座標） */
const SWORD_ENDS: { base: Vec; tip: Vec } = { base: [0, 0.35, 0], tip: [0, 2.6, 0] };

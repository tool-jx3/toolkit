/** 示範的舞台：一次放一個示範，照時間更新；鏡頭可以轉、可以拍圖。 */
import {
  Group,
  InstancedMesh,
  type Material,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three';
import { createOrbitView, disposeObject, exportGlb, type OrbitView } from '@/core/three';
import { DEMOS, type Demo } from './demos';
import { Kit, type Steps, type Tick, type Values } from './kit';
import { clamp, type V3 } from './poly';

/** 每一步預設幾秒；最後停多久再重來 */
const STEP = 2;
export const HOLD = 1.1;
const FOV = 35;
/** 示範占畫面的幾成 */
const FILL = 0.86;

export const secsOf = (d: Demo): number[] => d.steps.map((_, i) => d.secs?.[i] ?? STEP);
export const lengthOf = (d: Demo): number => secsOf(d).reduce((a, b) => a + b, 0) + HOLD;

/** 時間 t 時每一步做到哪裡。每一步的動作在前 85% 做完，留一點時間看 */
export function stepsAt(secs: readonly number[], t: number): Steps {
  const start: number[] = [];
  let sum = 0;
  for (const s of secs) {
    start.push(sum);
    sum += s;
  }
  const lin = (i: number) => (i < secs.length ? clamp((t - start[i]) / (secs[i] * 0.85)) : 0);
  const f = ((i: number) => {
    const v = lin(i);
    return v * v * (3 - 2 * v);
  }) as Steps;
  f.lin = lin;
  f.t = t;
  f.at = Math.max(0, start.filter((s) => t >= s).length - 1);
  return f;
}

export class TermStage {
  readonly view: OrbitView;
  private kit: Kit | null = null;
  private tick: Tick | null = null;
  private demo: Demo | null = null;
  private secs: number[] = [];
  private time = 0;
  /** 標籤高度占畫面的比例 */
  private tag = 0.05;
  /** 線的粗細倍數 */
  private pen = 1;
  private quiet = false;
  private buffer: [number, number] = [960, 600];
  /** 正在匯出（播放先不要動畫面） */
  busy = false;
  /** 匯出時換了示範：等匯出完再換 */
  private later: (() => void) | null = null;
  /** 使用者自己轉過鏡頭（之後改大小就不再幫忙對準） */
  private moved = false;
  /** 現在的鏡頭距離對應的是哪一個視角 */
  private fov = FOV;

  constructor(canvas: HTMLCanvasElement) {
    this.view = createOrbitView(canvas, {
      width: 960,
      height: 600,
      fov: FOV,
      near: 0.05,
      far: 200,
      position: [3, 3, 6],
      logarithmicDepth: false,
    });
    this.view.controls.maxPolarAngle = Math.PI * 0.96;
    this.view.controls.minDistance = 1;
    this.view.controls.maxDistance = 40;
    this.view.controls.addEventListener('start', () => {
      this.moved = true;
    });
  }

  /** 換一個示範（或換了數值重做）；keep：鏡頭不動 */
  load(id: string | null, values: Values = {}, keep = false): void {
    if (this.busy) {
      this.later = () => this.load(id, values, keep);
      return;
    }
    const demo = id ? DEMOS[id] : null;
    this.demo = null;
    this.clear();
    this.view.invalidate();
    if (!demo) return;
    if (!keep) this.time = 0;
    const kit = new Kit(this.view.renderer, this.view.scene, values);
    this.kit = kit;
    this.demo = demo;
    this.secs = secsOf(demo);
    this.view.scene.add(kit.root);
    this.tick = demo.build(kit);
    if (!keep) this.home();
    this.seek(this.time);
  }
  private clear(): void {
    if (!this.kit) return;
    this.view.scene.remove(this.kit.root);
    disposeObject(this.kit.root);
    this.kit.dispose();
    this.kit = null;
    this.tick = null;
  }
  /** 換回示範原本的角度 */
  home(): void {
    const [yaw, pitch, far] = this.demo?.look ?? [30, 22, 6.2];
    const [x, y, z] = this.demo?.aim ?? [0, 0.95, 0];
    const [a, b] = [MathUtils.degToRad(yaw), MathUtils.degToRad(pitch)];
    const { camera, controls } = this.view;
    this.fov = FOV;
    camera.fov = FOV;
    camera.updateProjectionMatrix();
    this.moved = false;
    const back = this.time;
    const [aim, dist] =
      this.demo?.fit === false ? [[x, y, z], far] : this.fit([x, y, z], a, b, far);
    controls.target.set(aim[0], aim[1], aim[2]);
    camera.position.set(
      aim[0] + Math.sin(a) * Math.cos(b) * dist,
      aim[1] + Math.sin(b) * dist,
      aim[2] + Math.cos(a) * Math.cos(b) * dist,
    );
    const damp = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = damp;
    this.seek(back);
  }
  /** 整段示範會出現的範圍剛好放滿畫面：看向哪裡、多遠 */
  private fit(aim: V3, yaw: number, pitch: number, far: number): [V3, number] {
    if (!this.kit || !this.tick) return [aim, far];
    const root = this.kit.root;
    const [sa, ca, sb, cb] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const right = new Vector3(ca, 0, -sa);
    const up = new Vector3(-sa * sb, cb, -ca * sb);
    const back = new Vector3(sa * cb, sb, ca * cb);
    /* 每一個點：橫、直、離鏡頭多近，加上標籤固定大小的半寬半高 */
    const pts: number[] = [];
    const v = new Vector3();
    const s = new Vector3();
    const push = (w = 0, h = 0) => {
      v.x -= aim[0];
      v.y -= aim[1];
      v.z -= aim[2];
      pts.push(v.dot(right), v.dot(up), v.dot(back), w, h);
    };
    const visit = (o: Object3D) => {
      if (!o.visible || o.userData.prop) return;
      if ((o as { isSprite?: boolean }).isSprite) {
        o.getWorldScale(s);
        o.getWorldPosition(v);
        push(s.x / 2, s.y / 2);
      } else {
        const g = (o as Mesh).geometry;
        const pos = g?.getAttribute?.('instanceStart') ?? g?.getAttribute?.('position');
        const step = pos ? Math.max(1, Math.floor(pos.count / 260)) : 1;
        for (let i = 0; pos && i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          if (Number.isFinite(v.x) && v.y > -4) push();
        }
      }
      for (const c of o.children) visit(c);
    };
    this.kit.labelScale(this.tag);
    let start = 0;
    for (const sec of this.secs) {
      for (const k of [0.3, 0.6, 0.99]) {
        this.tick(stepsAt(this.secs, start + sec * k));
        root.updateMatrixWorld(true);
        visit(root);
      }
      start += sec;
    }
    if (!pts.length) return [aim, far];
    const ty = Math.tan(MathUtils.degToRad(FOV / 2));
    const tx = ty * this.view.camera.aspect;
    let [cx, cy, d] = [0, 0, far];
    for (let n = 0; n < 14; n++) {
      const lo = [9, 9];
      const hi = [-9, -9];
      for (let i = 0; i < pts.length; i += 5) {
        const z = Math.max(0.2, d - pts[i + 2]);
        const x = (pts[i] - cx) / z;
        const y = (pts[i + 1] - cy) / z;
        lo[0] = Math.min(lo[0], (x - pts[i + 3]) / tx);
        hi[0] = Math.max(hi[0], (x + pts[i + 3]) / tx);
        lo[1] = Math.min(lo[1], (y - pts[i + 4]) / ty);
        hi[1] = Math.max(hi[1], (y + pts[i + 4]) / ty);
      }
      cx += ((lo[0] + hi[0]) / 2) * tx * d * 0.8;
      cy += ((lo[1] + hi[1]) / 2) * ty * d * 0.8;
      const wide = Math.max((hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2);
      d *= 1 + (wide / FILL - 1) * 0.8;
    }
    const at = new Vector3(...aim).addScaledVector(right, cx).addScaledVector(up, cy);
    return [[at.x, at.y, at.z], MathUtils.clamp(d, 1.5, 38)];
  }
  /** 視角改了：鏡頭跟著前後移，主角在畫面上一樣大 */
  private lens(): void {
    const want = this.kit?.fov ?? FOV;
    if (Math.abs(want - this.fov) < 0.01) return;
    const { camera, controls } = this.view;
    const k = Math.tan(MathUtils.degToRad(this.fov / 2)) / Math.tan(MathUtils.degToRad(want / 2));
    const d = new Vector3().subVectors(camera.position, controls.target).multiplyScalar(k);
    camera.position.copy(controls.target).add(d);
    camera.fov = want;
    camera.updateProjectionMatrix();
    this.fov = want;
  }
  seek(t: number): void {
    this.time = t;
    this.tick?.(stepsAt(this.secs, t));
    this.lens();
    this.kit?.labelScale(this.quiet ? 0 : this.tag);
    this.kit?.thick(this.pen);
    this.view.invalidate();
  }
  setWire(on: boolean): void {
    this.kit?.setWire(on);
    this.view.invalidate();
  }
  /** 藏起字（測驗時不要洩漏答案） */
  hush(on: boolean): void {
    if (this.quiet === on) return;
    this.quiet = on;
    this.seek(this.time);
  }
  /** 繞著轉（度）、拉近拉遠；鍵盤和按鈕用 */
  turn(yaw: number, pitch: number): void {
    this.moved = true;
    this.view.orbit(MathUtils.degToRad(yaw), MathUtils.degToRad(pitch));
  }
  zoom(k: number): void {
    this.moved = true;
    this.view.zoom(k);
  }
  /** width、height：畫布的像素；shown：畫面上實際多高（CSS 像素） */
  resize(width: number, height: number, shown: number): void {
    const before = this.view.camera.aspect;
    this.view.setSize(width, height);
    this.buffer = [width, height];
    this.pen = (height / shown) * MathUtils.clamp(shown / 420, 0.7, 1.3);
    this.tag = MathUtils.clamp(25 / shown, 0.045, 0.1);
    if (!this.moved && Math.abs(before - this.view.camera.aspect) > 0.01) this.home();
    else this.seek(this.time);
  }
  /** 開始匯出：畫面先停住 */
  beginShots(): void {
    this.busy = true;
    this.view.stop();
  }
  endShots(): void {
    this.busy = false;
    this.view.setSize(...this.buffer);
    this.view.start();
    this.seek(this.time);
    this.later?.();
    this.later = null;
  }
  /** 畫一張到 ctx（底色由呼叫端先塗）；yaw：比現在的角度多轉幾度 */
  shoot(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    yaw = 0,
  ): void {
    const { camera, controls } = this.view;
    const [now, pen, tag] = [this.time, this.pen, this.tag];
    this.pen = h / 420;
    this.tag = 0.052;
    this.seek(t);
    const home = camera.position.clone();
    const back = camera.quaternion.clone();
    if (yaw) {
      const d = home.clone().sub(controls.target);
      d.applyAxisAngle(new Vector3(0, 1, 0), MathUtils.degToRad(yaw));
      camera.position.copy(controls.target).add(d);
      camera.lookAt(controls.target);
    }
    this.view.capture(ctx, w, h);
    camera.position.copy(home);
    camera.quaternion.copy(back);
    [this.time, this.pen, this.tag] = [now, pen, tag];
  }
  /** 現在這一刻的模型：只要實體，不要線、字和布景 */
  glb(): Promise<Uint8Array> {
    if (!this.kit) throw new Error('示範還沒準備好。');
    const out = new Group();
    this.kit.root.updateMatrixWorld(true);
    const put = (m: Mesh, at: Matrix4) => {
      const own = m.material as Material;
      const x = new Mesh(
        m.geometry,
        own instanceof MeshStandardMaterial ? own : new MeshStandardMaterial({ color: '#cbd3df' }),
      );
      x.name = `part_${String(out.children.length + 1).padStart(2, '0')}`;
      x.applyMatrix4(at);
      out.add(x);
    };
    const visit = (o: Object3D) => {
      if (!o.visible || o.userData.prop) return;
      const m = o as Mesh & { isLineSegments2?: boolean };
      if (m.isMesh && !m.isLineSegments2 && m.geometry.getAttribute('position')?.count) {
        if (m instanceof InstancedMesh)
          for (let i = 0; i < m.count; i++) {
            const at = new Matrix4();
            m.getMatrixAt(i, at);
            put(m, at.premultiply(m.matrixWorld));
          }
        else put(m, m.matrixWorld);
      }
      for (const c of o.children) visit(c);
    };
    visit(this.kit.root);
    return exportGlb(out);
  }
  dispose(): void {
    this.clear();
    this.view.dispose();
  }
}

/**
 * 3D 預覽與輸出的畫面（規格 3.7、3.10）：共用的 core/three 檢視＋這個工具的著色器。React 只呼叫這裡的方法。
 *
 * - 立體的座標（z 往上）轉成 three.js 的（y 往上）；中心放在原點，最長邊是 1。
 * - 平行投影：答案的角度要剛好疊成圖案，不能有遠近。輸出用正交鏡頭；預覽沿用共用檢視的透視鏡頭與轉動，
 *   視角縮到 0.5°、鏡頭放得很遠，前後的大小差不到 0.5%。
 * - 輸出時同一張 WebGL 畫布換成輸出的尺寸畫，結束後換回來（預覽蓋著「匯出中」）。
 */
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  RawShaderMaterial,
  Vector3,
  Vector4,
} from 'three';
import { createOrbitView, disposeObject, exportGlb, type OrbitView } from '@/core/three';
import { solidBox } from './box';
import type { BuiltSolid } from './build';
import type { Look } from './model';
import { type FramedPose, roamView } from './motion';
import { FINISH_SHADE, FRAGMENT_SHADER, faceColors, shadeUniforms, VERTEX_SHADER } from './shade';
import { normalizePose, type Pose } from './views';

/** 預覽的繪圖緩衝區（px） */
export const BUFFER = 960;
const FOV = 0.5;
const RAD = Math.PI / 180;
/** 正上方、正下方差一點點，左右的角度才留得住 */
const POLE = 89.9999;

/** sRGB（0～1）→ 線性（GLB 的頂點顏色） */
const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

function direction({ yaw, pitch }: Pose): Vector3 {
  const a = yaw * RAD;
  const b = Math.max(-POLE, Math.min(POLE, pitch)) * RAD;
  return new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
}

export class SolidStage {
  readonly view: OrbitView;
  private readonly root = new Group();
  private readonly material = new RawShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      uFront: { value: new Vector3() },
      uSide: { value: new Vector3() },
      uTop: { value: new Vector3() },
      uBase: { value: new Vector3() },
      uLight: { value: new Vector3(0, 0, 1) },
      uShade: { value: 0 },
      uGloss: { value: new Vector4() },
      uGrain: { value: new Vector3() },
      uGlow: { value: 0 },
    },
  });
  private readonly shot = new OrthographicCamera(-1, 1, 1, -1, 1, 20);
  private mesh: Mesh<BufferGeometry, RawShaderMaterial> | null = null;
  private solid: BuiltSolid | null = null;
  private look: Look | null = null;
  /** 正在播放的動作（秒 → 角度）；null＝自己轉 */
  private playing: { pose: (seconds: number) => FramedPose; at: number } | null = null;
  /** 轉到某個角度的過場 */
  private glide: { from: Pose; to: Pose; at: number; time: number } | null = null;
  onTurn: ((pose: Pose) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.view = createOrbitView(canvas, {
      width: BUFFER,
      height: BUFFER,
      fov: FOV,
      near: 20,
      far: 2000,
      logarithmicDepth: false,
      colorPipeline: 'legacy',
    });
    this.view.scene.add(this.root);
    const { controls } = this.view;
    controls.enablePan = false;
    controls.rotateSpeed = 0.9;
    controls.addEventListener('start', () => {
      this.glide = null;
    });
    controls.addEventListener('change', () => {
      this.onTurn?.(this.pose());
    });
    this.view.onFrame((dt) => this.advance(dt));
    this.jump({ yaw: 45, pitch: 30 });
  }

  /** 眼睛到中心的距離：畫面高度裝得下 view 格時 */
  private distance(view: number): number {
    const long = this.solid ? this.longSide() : 1;
    return view / long / 2 / Math.tan((FOV * RAD) / 2);
  }

  private longSide(): number {
    const v = this.solid?.volume;
    return v ? Math.max(v.nx, v.ny, v.nz) : 1;
  }

  dims(): [number, number, number] {
    const v = this.solid?.volume;
    return v ? [v.nx, v.ny, v.nz] : [1, 1, 1];
  }

  setSolid(solid: BuiltSolid | null): void {
    const zoom = this.zoom();
    if (this.mesh) {
      this.root.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh = null;
    }
    this.solid = solid;
    if (solid) {
      const { surface } = solid;
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(surface.position, 3));
      g.setAttribute('normal', new BufferAttribute(surface.normal, 3, true));
      g.setAttribute('plinth', new BufferAttribute(surface.plinth, 1));
      g.setIndex(new BufferAttribute(surface.index, 1));
      const mesh = new Mesh(g, this.material);
      mesh.frustumCulled = false;
      const [nx, ny, nz] = this.dims();
      const k = 1 / (this.longSide() * surface.unit);
      mesh.scale.setScalar(k);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(-nx / 2, -nz / 2, ny / 2).multiplyScalar(k * surface.unit);
      this.mesh = mesh;
      this.root.add(mesh);
      if (this.look) this.setLook(this.look);
      this.place(this.pose(), roamView(this.dims()) / zoom);
    }
    this.view.invalidate();
  }

  setLook(look: Look): void {
    this.look = look;
    const u = shadeUniforms(look, this.longSide());
    for (const [k, v] of Object.entries(u)) {
      const slot = this.material.uniforms[k];
      if (typeof v === 'number') slot.value = v;
      else (slot.value as Vector3 | Vector4).fromArray(v);
    }
    this.view.invalidate();
  }

  /** 目前的角度（度） */
  pose(): Pose {
    const { controls } = this.view;
    return normalizePose({
      yaw: controls.getAzimuthalAngle() / RAD,
      pitch: 90 - controls.getPolarAngle() / RAD,
    });
  }

  /** 目前放大幾倍（1＝隨便轉都裝得下） */
  zoom(): number {
    const dist = this.view.camera.position.length();
    const base = this.distance(roamView(this.dims()));
    return dist > 0 && base > 0 ? base / dist : 1;
  }

  /** 鏡頭直接放過去（沒有慣性） */
  private place(pose: Pose, view: number): void {
    const { controls, camera } = this.view;
    controls.enableDamping = false;
    controls.update();
    camera.position.copy(direction(pose).multiplyScalar(this.distance(view)));
    controls.target.set(0, 0, 0);
    const base = this.distance(roamView(this.dims()));
    controls.minDistance = base / 6;
    controls.maxDistance = base * 2;
    controls.update();
    controls.enableDamping = true;
    this.view.invalidate();
  }

  /** 馬上換到這個角度，大小回到剛好裝得下 */
  jump(pose: Pose): void {
    this.glide = null;
    this.playing = null;
    this.place(pose, roamView(this.dims()));
  }

  /** 轉過去（走比較近的那一邊）；減少動態時直接換 */
  turnTo(pose: Pose, time = 0.45): void {
    this.playing = null;
    const still =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      this.jump(pose);
      return;
    }
    const from = this.pose();
    const yaw = pose.yaw + Math.round((from.yaw - pose.yaw) / 360) * 360;
    this.glide = { from, to: { yaw, pitch: pose.pitch }, at: 0, time };
    this.view.invalidate();
  }

  /** 從現在（或正要轉去）的角度再轉幾度：方向鍵用，剛好走這麼多，不靠慣性 */
  nudge(yaw: number, pitch: number): void {
    const from = this.glide?.to ?? this.pose();
    this.turnTo(
      { yaw: from.yaw + yaw, pitch: Math.max(-90, Math.min(90, from.pitch + pitch)) },
      0.14,
    );
  }

  play(pose: ((seconds: number) => FramedPose) | null): void {
    this.glide = null;
    const was = !!this.playing;
    this.playing = pose ? { pose, at: 0 } : null;
    this.view.controls.enabled = !pose;
    if (was && !pose) this.place(this.pose(), roamView(this.dims()));
    this.view.invalidate();
  }

  private advance(dt: number): boolean {
    if (this.playing) {
      this.playing.at += dt;
      const p = this.playing.pose(this.playing.at);
      this.place(p, p.view);
      return true;
    }
    const g = this.glide;
    if (!g) return false;
    g.at = Math.min(g.time, g.at + dt);
    const k = 1 - (1 - g.at / g.time) ** 3;
    const view = roamView(this.dims()) / this.zoom();
    this.place(
      {
        yaw: g.from.yaw + (g.to.yaw - g.from.yaw) * k,
        pitch: g.from.pitch + (g.to.pitch - g.from.pitch) * k,
      },
      view,
    );
    if (g.at >= g.time) this.glide = null;
    return true;
  }

  /** 以平行投影畫一張到 ctx 的 (x, y) 起 size × size（底色由呼叫端先鋪） */
  shoot(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    pose: FramedPose,
    size: number,
    x = 0,
    y = 0,
  ): void {
    const half = pose.view / this.longSide() / 2;
    Object.assign(this.shot, { left: -half, right: half, top: half, bottom: -half });
    this.shot.position.copy(direction(pose).multiplyScalar(8));
    this.shot.lookAt(0, 0, 0);
    this.shot.updateProjectionMatrix();
    this.view.setSize(size, size);
    this.view.renderer.render(this.view.scene, this.shot);
    ctx.drawImage(this.view.canvas, x, y, size, size);
  }

  beginShots(): void {
    this.view.stop();
  }

  endShots(): void {
    this.view.setSize(BUFFER, BUFFER);
    this.view.invalidate();
    this.view.start();
  }

  /** GLB：y 往上、單位公尺、底部在 y＝0、置中，最長的一邊（含底座）是 longestMm；材質換成最接近的 PBR，顏色存在頂點 */
  async glb(look: Look, longestMm: number): Promise<Uint8Array> {
    const { solid } = this;
    if (!solid) throw new Error('沒有立體');
    const { surface } = solid;
    const { min, size } = solidBox(surface);
    const k = longestMm / 1000 / Math.max(...size, 1e-9);
    const total = surface.plinth.length;
    const position = new Float32Array(total * 3);
    const normal = new Float32Array(total * 3);
    const color = new Float32Array(total * 3);
    const u = shadeUniforms({ ...look, colors: faceColors(look) }, 1);
    for (let i = 0; i < total; i++) {
      const [x, y, z] = [0, 1, 2].map((a) => surface.position[i * 3 + a] / surface.unit - min[a]);
      const [a, b, c] = [0, 1, 2].map((d) => surface.normal[i * 3 + d]);
      const len = Math.hypot(a, b, c) || 1;
      position.set([(x - size[0] / 2) * k, z * k, (size[1] / 2 - y) * k], i * 3);
      normal.set([a / len, c / len, -b / len], i * 3);
      const share = [(a / len) ** 2, (b / len) ** 2, (c / len) ** 2];
      for (let d = 0; d < 3; d++)
        color[i * 3 + d] = linear(
          surface.plinth[i]
            ? u.uBase[d]
            : share[1] * u.uFront[d] + share[0] * u.uSide[d] + share[2] * u.uTop[d],
        );
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('normal', new BufferAttribute(normal, 3));
    g.setAttribute('color', new BufferAttribute(color, 3));
    g.setIndex(new BufferAttribute(surface.index.slice(), 1));
    const f = FINISH_SHADE[look.finish];
    const mesh = new Mesh(
      g,
      new MeshStandardMaterial({
        vertexColors: true,
        metalness: f.metallic,
        roughness: f.roughness,
        side: DoubleSide,
      }),
    );
    mesh.name = 'three-view';
    try {
      return await exportGlb(mesh);
    } finally {
      disposeObject(mesh);
    }
  }

  dispose(): void {
    this.onTurn = null;
    this.mesh?.geometry.dispose();
    this.material.dispose();
    this.view.dispose();
  }
}

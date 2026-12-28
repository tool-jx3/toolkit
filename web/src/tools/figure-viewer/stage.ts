/** 舞台：燈光、地面、鏡頭，每一格把姿勢、重力、晃動依序算完再畫（規格 3.6、3.8） */
import {
  AmbientLight,
  Color,
  DirectionalLight,
  GridHelper,
  type Material,
  Mesh,
  NeutralToneMapping,
  NoToneMapping,
  PCFShadowMap,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  ShaderChunk,
  ShadowMaterial,
  type Texture,
  Vector2,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { type Crop, type Dot, eyeOf, fitLook, type Look } from '@/core/doll/stage';
import { createOrbitView, type OrbitView } from '@/core/three';
import { autoBlink } from '@/tools/motion-capture/humanoid';
import type { Body, Part } from './body';
import type { FigureDoc, LightId } from './model';
import { boundsOf } from './modelBody';
import type { Move } from './moves';
import { Ragdoll } from './ragdoll';
import { applyPose, makeRig, type Pose, placesOf, type Rig, readPose } from './rig';
import { addTricks, dropSway } from './shading';
import { type Guard, Sway } from './sway';

export const PHYSICAL = ShaderChunk.lights_physical_pars_fragment;
const RAD = Math.PI / 180;
/** 鏡頭用公分（和人物姿勢參考一樣），模型用公尺 */
const M = 0.01;

interface LightPlan {
  key: string;
  power: number;
  fill: string;
  fillPower: number;
  /** 從背後打的輪廓光 */
  rim: string;
  rimPower: number;
  room: number;
}
const LIGHT_PLANS: Record<LightId, LightPlan> = {
  studio: {
    key: '#fff6ec',
    power: 2.6,
    fill: '#dfe9ff',
    fillPower: 0.7,
    rim: '#ffffff',
    rimPower: 1.4,
    room: 0.45,
  },
  soft: {
    key: '#ffffff',
    power: 1.3,
    fill: '#ffffff',
    fillPower: 0.8,
    rim: '#ffffff',
    rimPower: 0.4,
    room: 0.85,
  },
  side: {
    key: '#fff1df',
    power: 3.6,
    fill: '#a9bbdd',
    fillPower: 0.2,
    rim: '#ffffff',
    rimPower: 0.7,
    room: 0.16,
  },
  back: {
    key: '#fff3e2',
    power: 0.7,
    fill: '#cfdcf5',
    fillPower: 0.35,
    rim: '#fff4dc',
    rimPower: 5,
    room: 0.22,
  },
  dusk: {
    key: '#ffb27a',
    power: 3,
    fill: '#8f9de0',
    fillPower: 0.8,
    rim: '#ff8d6b',
    rimPower: 2.2,
    room: 0.25,
  },
  night: {
    key: '#9db7ff',
    power: 1.5,
    fill: '#5a5ab8',
    fillPower: 0.5,
    rim: '#8fd0ff',
    rimPower: 2.6,
    room: 0.12,
  },
};
const CROP_BONES: Record<Crop, RegExp> = {
  full: /./,
  knee: /^(?!.*(Foot|Toes|LowerLeg))/,
  half: /spine|hest|neck|head|Arm|Hand|Thumb|Index|Middle|Ring|Little/,
  bust: /neck|head|UpperArm|upperChest/,
  face: /head/,
};

/** 一段骨頭外面的一圈一圈的點（公分） */
function ringsOf({ a, b, r }: Guard): number[] {
  const out: number[] = [];
  const along = b.clone().sub(a);
  const n = Math.max(1, Math.ceil(along.length() / 0.02));
  along.normalize();
  const side = new Vector3(0, 0, 1).cross(along);
  if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
  side.normalize();
  const other = side.clone().cross(along);
  for (let i = 0; i <= n; i++)
    for (let k = 0; k < 10; k++) {
      const t = (k / 10) * Math.PI * 2;
      const p = a
        .clone()
        .lerp(b, i / n)
        .addScaledVector(side, Math.cos(t) * r * 1.3)
        .addScaledVector(other, Math.sin(t) * r * 1.3)
        .multiplyScalar(100);
      out.push(p.x, p.y, p.z);
    }
  return out;
}

export class FigureStage {
  readonly view: OrbitView;
  readonly sway = new Sway();
  onLook: ((l: Look) => void) | null = null;
  /** 抓住身體的時候（時間要繼續走才拉得動） */
  onGrab: (() => void) | null = null;
  /** 按在關節的點上（規格 3.10）；回傳 true 就不轉鏡頭 */
  onPress: ((e: PointerEvent) => boolean) | null = null;
  body: Body | null = null;
  rig: Rig | null = null;
  doll: Ragdoll | null = null;
  private readonly sun = new DirectionalLight(0xffffff, 1);
  private readonly fill = new DirectionalLight(0xffffff, 1);
  private readonly rim = new DirectionalLight(0xffffff, 1);
  private readonly ambient = new AmbientLight(0xffffff, 1);
  private readonly ground = new Mesh(
    new PlaneGeometry(40, 40),
    new ShadowMaterial({ color: 0x000000, opacity: 0.22, transparent: true }),
  );
  private readonly grid = new GridHelper(8, 32, 0x9aa3ad, 0xc4cbd3);
  private room: Texture | null = null;
  private quiet = false;
  private last: number | null = null;
  private moveKey = '';
  /** 上一格的目標姿勢 */
  private aimed: Pose | null = null;
  private tall = 1.65;
  /** 站著時整個人（含帽子、頭髮）的最高點，公尺 */
  private top = 1.7;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.view = createOrbitView(canvas, {
      width: 480,
      height: 640,
      fov: 28,
      near: 0.05,
      far: 80,
      position: [0, 1, 4],
      logarithmicDepth: false,
    });
    const { scene, renderer, controls } = this.view;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    const { shadow } = this.sun;
    this.sun.castShadow = true;
    shadow.mapSize.set(2048, 2048);
    shadow.bias = -0.0006;
    shadow.normalBias = 0.008;
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.grid.position.y = -0.002;
    scene.add(this.sun, this.sun.target, this.fill, this.rim, this.ambient, this.ground, this.grid);
    controls.minDistance = 0.12;
    controls.maxDistance = 30;
    controls.addEventListener('change', () => {
      if (!this.quiet) this.onLook?.(this.getLook());
    });
    canvas.addEventListener('pointerdown', this.press, true);
  }

  /* ---------- 換人 ---------- */

  setBody(b: Body | null): void {
    if (this.body) this.view.scene.remove(this.body.scene);
    this.body = b;
    this.rig = null;
    this.doll = null;
    this.last = null;
    this.moveKey = '';
    this.sway.dispose();
    const { renderer, scene } = this.view;
    const toon = b?.source === 'vrm';
    renderer.toneMapping = toon ? NoToneMapping : NeutralToneMapping;
    if (b && !toon && !this.room) {
      const maker = new PMREMGenerator(renderer);
      const model = new RoomEnvironment();
      this.room = maker.fromScene(model, 0.04).texture;
      model.dispose();
      maker.dispose();
    }
    scene.environment = toon ? null : this.room;
    if (b) {
      scene.add(b.scene);
      this.measure();
    }
    this.view.invalidate();
  }
  /** 體型、衣服改了：重新量骨架，頭髮裙子重新分塊 */
  measure(): void {
    const b = this.body;
    if (!b) return;
    this.rig = makeRig(b);
    b.toRest();
    b.scene.updateMatrixWorld(true);
    if (this.rig) {
      const { stand } = this.rig;
      this.tall =
        (stand.get('head')!.y - (stand.get('leftFoot')!.y + stand.get('rightFoot')!.y) / 2) / 0.82;
    }
    const box = boundsOf(b.scene);
    this.top = box.isEmpty() ? this.tall : box.max.y;
    if (this.doll && this.rig) {
      const old = this.doll;
      this.doll = new Ragdoll(this.rig.rest);
      this.doll.muscle = old.muscle;
      this.moveKey = '';
    } else this.doll = null;
    this.bindSway();
    this.last = null;
  }
  high(): number {
    return this.top;
  }
  /** 哪些東西會晃：頭髮、離身體遠的衣服。VRM 有自己的 */
  private bindSway(): void {
    const b = this.body;
    this.sway.dispose();
    for (const p of b?.parts ?? [])
      for (const mesh of p.meshes)
        for (const m of [mesh.material].flat() as Material[]) dropSway(m);
    if (!b || !this.rig || b.source === 'vrm') return;
    const skin = b.parts.filter((p) => p.shelf === 'figure');
    const points: number[] = [];
    const v = new Vector3();
    const all = skin.flatMap((p) => p.meshes);
    const count = all.reduce((s, m) => s + m.geometry.attributes.position!.count, 0);
    const step = Math.max(1, Math.floor(count / 9000));
    for (const m of all) {
      const n = m.geometry.attributes.position!.count;
      for (let i = 0; i < n; i += step) {
        m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).multiplyScalar(100);
        points.push(v.x, v.y, v.z);
      }
    }
    /* 衣服底下的身體常常整塊刪掉（捏臉軟體、遊戲的模型）：照骨架補一圈，貼身的衣服才不會當成飄著的 */
    for (const g of [...this.guards(), ...this.ends()]) points.push(...ringsOf(g));
    if (points.length < 300) return;
    const users = new Map<Material, number>();
    for (const p of b.parts)
      for (const mesh of p.meshes)
        for (const m of [mesh.material].flat() as Material[]) users.set(m, (users.get(m) ?? 0) + 1);
    const head = this.rig.stand.get('head')!.y * 100;
    const room = { body: Float32Array.from(points), head, top: head + this.tall * 13.5 };
    const soft = (p: Part): 'hair' | 'wear' | null => {
      if (/shoe|boot|heel|glove|glasses|ring|necklace|earring|jewel|hat\b/i.test(p.label))
        return null;
      return p.shelf === 'hair' || p.shelf === 'wear' ? p.shelf : null;
    };
    for (const p of b.parts) {
      const kind = soft(p);
      /* 自動裝的骨架不知道哪裡是布、哪裡是手臂：衣服再晃會皺成一塊一塊，只晃頭髮 */
      if (!kind || (b.fitted && kind === 'wear')) continue;
      for (const mesh of p.meshes) {
        const map = this.sway.add({ mesh, kind }, room);
        if (!map) continue;
        /* 每一塊有自己的晃動貼圖：好幾塊共用的材質要分開，不然會照別塊的位置動，整個破掉 */
        const own = ([mesh.material].flat() as Material[]).map((m) =>
          users.get(m)! > 1 ? m.clone() : m,
        );
        mesh.material = Array.isArray(mesh.material) ? own : own[0]!;
        for (const m of own) addTricks(m, { sway: map });
      }
    }
  }

  /* ---------- 每一格 ---------- */

  private guards(): Guard[] {
    const { rig, body } = this;
    if (!rig || !body) return [];
    const at = (b: string) => body.human.get(b)?.getWorldPosition(new Vector3());
    const k = this.tall;
    const out: Guard[] = [];
    const line = (a: string, b: string, r: number) => {
      const [p, q] = [at(a), at(b)];
      if (p && q) out.push({ a: p, b: q, r: r * k });
    };
    line('leftUpperLeg', 'rightUpperLeg', 0.062);
    line('hips', 'neck', 0.06);
    line('leftUpperArm', 'rightUpperArm', 0.036);
    line('neck', 'head', 0.03);
    for (const s of ['left', 'right']) {
      line(`${s}UpperArm`, `${s}LowerArm`, 0.024);
      line(`${s}LowerArm`, `${s}Hand`, 0.019);
      line(`${s}UpperLeg`, `${s}LowerLeg`, 0.04);
      line(`${s}LowerLeg`, `${s}Foot`, 0.028);
    }
    const head = body.human.get('head')!;
    const p = at('head')!;
    const up = new Vector3(0, 1, 0).applyQuaternion(rig.home.get('head')!.clone().invert());
    up.applyQuaternion(head.getWorldQuaternion(rig.home.get('head')!.clone()));
    out.push({
      a: p.clone().addScaledVector(up, 0.045 * k),
      b: p.clone().addScaledVector(up, 0.085 * k),
      r: 0.05 * k,
    });
    return out;
  }
  /** 手掌和腳掌 */
  private ends(): Guard[] {
    const { rig, body } = this;
    if (!rig || !body) return [];
    return ['leftFoot', 'rightFoot', 'leftHand', 'rightHand'].map((bone) => {
      const a = body.human.get(bone)!.getWorldPosition(new Vector3());
      const foot = /Foot/.test(bone);
      const way = foot ? new Vector3(0, -0.4, 1).normalize() : rig.along.get(bone)!;
      return { a, b: a.clone().addScaledVector(way, this.tall * 0.1), r: this.tall * 0.027 };
    });
  }
  /** 站回來 */
  restand(): void {
    this.moveKey = '';
  }
  push(way: Vector3): void {
    this.doll?.push(way);
  }

  /** 擺成第 t 秒的樣子（還沒畫） */
  pose(d: FigureDoc, move: Move, t: number): void {
    const { body, rig } = this;
    if (!body) return;
    let dt = this.last === null ? -1 : t - this.last;
    /* 一輪播完接回開頭，不是往回拉 */
    if (dt < 0 && this.last !== null && -dt > move.seconds * 0.6) dt += move.seconds;
    this.last = t;
    const jump = dt < 0 || dt > 0.3;
    const fresh = this.moveKey !== move.key;
    this.moveKey = move.key;

    let pose: Pose | null = null;
    if (move.pose && rig) {
      pose = move.pose(rig, t);
      if (!d.gravity) applyPose(rig, pose);
    } else if (move.own) {
      move.own(body, rig, t);
      if (rig && d.gravity) {
        body.scene.updateMatrixWorld(true);
        pose = readPose(rig);
      }
    } else body.toRest();
    this.aimed = pose;

    if (d.gravity && rig && pose) {
      if (!this.doll) {
        this.doll = new Ragdoll(rig.rest);
        this.doll.start(pose);
      } else if (jump || (fresh && move.key === '')) this.doll.start(pose);
      this.doll.muscle = d.muscle / 100;
      this.doll.aim(pose);
      if (!jump && dt > 0) this.doll.step(Math.min(dt, 1 / 20));
      applyPose(rig, this.doll.pose());
    } else this.doll = null;

    if (body.source === 'vrm') {
      const shut = d.blink && !d.dials.blink ? autoBlink(t, move.seconds) : (d.dials.blink ?? 0);
      body.setDial('blink', shut);
    }
    if (jump || fresh) {
      body.settle(0);
      if (d.sway) body.still?.();
    } else body.settle(d.sway || body.source !== 'vrm' ? dt : 0);
    body.scene.updateMatrixWorld(true);
    if (this.sway.count) {
      this.sway.soft = d.sway ? d.soft / 100 : 0;
      this.sway.wind = d.sway ? d.wind * 0.12 : 0;
      if (jump || !d.sway) this.sway.reset();
      this.sway.step(jump ? 0 : Math.min(dt, 0.1), this.guards());
    }
  }
  /** 現在這個姿勢再算一次重力（按「站回來」之後） */
  backToPose(): void {
    if (this.doll && this.aimed) this.doll.start(this.aimed);
    this.sway.reset();
    this.body?.still?.();
  }

  setScene(d: FigureDoc): void {
    const plan = LIGHT_PLANS[d.light];
    const toon = this.body?.source === 'vrm';
    const a = d.sun * RAD;
    const h = d.sunHeight * RAD;
    const from = (yaw: number, high: number) =>
      new Vector3(Math.sin(yaw) * Math.cos(high), Math.sin(high), Math.cos(yaw) * Math.cos(high));
    const at = this.center();
    const reach = Math.max(1.4, this.tall * 0.95);
    const k = d.sunPower / 100;
    /* 動漫的上色只看主光，其他的光太強會整個變白 */
    this.sun.color.set(plan.key);
    this.sun.intensity = plan.power * k * (toon ? 0.85 : 1);
    this.sun.position.copy(from(a, h)).multiplyScalar(6).add(at);
    this.sun.target.position.copy(at);
    this.fill.color.set(plan.fill);
    this.fill.intensity = plan.fillPower * k * (toon ? 0.3 : 1);
    this.fill.position.copy(from(a - 1.7, 0.25)).multiplyScalar(6);
    this.rim.color.set(plan.rim);
    this.rim.intensity = plan.rimPower * k * (toon ? 0.25 : 1);
    this.rim.position.copy(from(a + 2.6, 0.55)).multiplyScalar(6);
    this.ambient.color.set(plan.fill).lerp(new Color('#ffffff'), 0.5);
    this.ambient.intensity = (toon ? 0.4 + plan.room : 0.12) * k;
    this.view.scene.environmentIntensity = plan.room * k;
    const cam = this.sun.shadow.camera;
    cam.left = -reach;
    cam.right = reach;
    cam.top = reach;
    cam.bottom = -reach;
    cam.near = 1;
    cam.far = 12;
    cam.updateProjectionMatrix();
    this.sun.castShadow = d.shadow;
    this.ground.visible = d.shadow;
    this.grid.visible = d.grid;
  }
  private center(): Vector3 {
    const hips = this.body?.human.get('hips');
    if (hips) return hips.getWorldPosition(new Vector3()).setY(this.tall * 0.5);
    return new Vector3(0, 0.6, 0);
  }
  render(): void {
    this.view.invalidate();
  }

  /* ---------- 鏡頭 ---------- */

  fit(
    move: Move | null,
    angle: Pick<Look, 'yaw' | 'pitch' | 'fov'>,
    aspect: number,
    crop: Crop,
  ): Look {
    const { rig, body } = this;
    if (!body) return { ...angle, far: 420, at: [0, 86, 0] };
    const dots: Dot[] = [];
    const k = this.tall / 1.65;
    if (rig && !this.doll) {
      const times = move?.pose
        ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * move.seconds) / 8)
        : [null];
      for (const t of times) {
        const pose = t === null ? readPose(rig) : move!.pose!(rig, t);
        const size = (b: string) =>
          /^head/.test(b) ? 13 : /hips|spine|hest/.test(b) ? 15 : /Foot|Toes/.test(b) ? 8 : 7;
        for (const [b, p] of placesOf(rig, pose)) {
          if (!CROP_BONES[crop].test(b)) continue;
          const at = p.clone().divideScalar(M);
          if (b === 'head')
            at.add(
              new Vector3(0, 10 * k, crop === 'face' ? 2 : 0).applyQuaternion(pose.world.get(b)!),
            );
          dots.push({ p: at, r: size(b) * k });
          /* 帽子、高馬尾 */
          const over = (this.top - rig.stand.get('head')!.y) * 100;
          if (b === 'head' && crop !== 'face' && over > 23 * k)
            dots.push({
              p: p
                .clone()
                .divideScalar(M)
                .add(new Vector3(0, over - 4, 0).applyQuaternion(pose.world.get(b)!)),
              r: 5 * k,
            });
        }
      }
    }
    if (!dots.length || (crop === 'full' && !move?.pose) || this.doll) {
      const box = boundsOf(body.scene);
      if (!box.isEmpty())
        for (let i = 0; i < 8; i++)
          dots.push({
            p: new Vector3(
              i & 1 ? box.min.x : box.max.x,
              i & 2 ? box.min.y : box.max.y,
              i & 4 ? box.min.z : box.max.z,
            ).divideScalar(M),
            r: 0,
          });
    }
    return fitLook(dots, angle, aspect);
  }
  getLook(): Look {
    const { camera, controls } = this.view;
    const v = camera.position.clone().sub(controls.target);
    const far = v.length() || 1;
    const t = controls.target;
    return {
      yaw: Math.atan2(v.x, v.z) / RAD,
      pitch: Math.asin(Math.max(-1, Math.min(1, v.y / far))) / RAD,
      fov: camera.fov,
      far: far / M,
      at: [t.x / M, t.y / M, t.z / M],
    };
  }
  setLook(l: Look): void {
    const { camera, controls } = this.view;
    this.quiet = true;
    camera.fov = l.fov;
    camera.position.copy(eyeOf(l)).multiplyScalar(M);
    controls.target.set(...l.at).multiplyScalar(M);
    camera.updateProjectionMatrix();
    controls.update();
    this.quiet = false;
    this.view.invalidate();
  }
  resize(width: number, height: number): void {
    this.view.setSize(width, height);
  }
  shoot(look: Look, width: number, height: number): HTMLCanvasElement {
    this.setLook(look);
    this.view.setSize(width, height);
    this.view.render();
    return this.view.canvas;
  }

  /* ---------- 抓住身體拉 ---------- */

  private ray(e: PointerEvent): Raycaster {
    const r = this.canvas.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(
      new Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      ),
      this.view.camera,
    );
    return ray;
  }
  private readonly press = (e: PointerEvent): void => {
    if (e.button !== 0 || !e.isPrimary) return;
    if (this.onPress?.(e)) {
      e.stopImmediatePropagation();
      return;
    }
    if (!this.doll) return;
    const { ray } = this.ray(e);
    const g = this.doll.hit(ray.origin, ray.direction);
    if (!g) return;
    /* 按在身體上是拉，按在旁邊才是轉鏡頭 */
    e.stopImmediatePropagation();
    this.doll.grab = g;
    this.onGrab?.();
    const plane = new Plane().setFromNormalAndCoplanarPoint(
      this.view.camera.getWorldDirection(new Vector3()),
      g.to,
    );
    const move = (x: PointerEvent) => {
      const to = this.ray(x).ray.intersectPlane(plane, new Vector3());
      if (to) g.to.copy(to.setY(Math.max(0.02, to.y)));
    };
    const end = () => {
      if (this.doll?.grab === g) this.doll.grab = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.press, true);
    this.setBody(null);
    this.room?.dispose();
    this.ground.geometry.dispose();
    this.ground.material.dispose();
    this.grid.dispose();
    this.view.dispose();
  }
}

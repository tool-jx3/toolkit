/** 自己的 VRM 角色（規格 3.4）：讀檔、照動作擺、頭髮與裙子的晃動、畫出來。這個檔案要用 import() 載入。 */
import { type VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import {
  AmbientLight,
  DirectionalLight,
  GridHelper,
  Mesh,
  PCFShadowMap,
  PlaneGeometry,
  type Quaternion,
  ShadowMaterial,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { type Crop, type Dot, eyeOf, fitLook, type Look } from '@/core/doll/stage';
import { createOrbitView, type OrbitView } from '@/core/three';
import type { Actor, Shot } from './actor';
import {
  autoBlink,
  BONES,
  type FaceName,
  facePose,
  humanPose,
  parentIn,
  type Rest,
  STANDARD_REST,
} from './humanoid';
import type { Moment } from './motion';

export interface Character {
  vrm: VRM;
  /** 臉朝 +z 的站姿 */
  rest: Rest;
  /** VRM 0.x 的臉朝 −z：前後、左右都要反過來 */
  old: boolean;
}
export class NotVrmError extends Error {}

export async function readVrm(bytes: ArrayBuffer): Promise<Character> {
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  let vrm: VRM | undefined;
  try {
    const gltf = await loader.parseAsync(bytes, '');
    vrm = gltf.userData.vrm as VRM | undefined;
  } catch (e) {
    throw new NotVrmError((e as Error).message);
  }
  if (!vrm?.humanoid) throw new NotVrmError('no humanoid');
  VRMUtils.removeUnnecessaryVertices(vrm.scene);
  VRMUtils.combineSkeletons(vrm.scene);
  const old = vrm.meta.metaVersion === '0';
  const rest = new Map<string, Vector3>();
  vrm.scene.updateMatrixWorld(true);
  for (const bone of BONES) {
    const node = vrm.humanoid.getNormalizedBoneNode(bone as 'hips');
    if (!node) continue;
    const p = node.getWorldPosition(new Vector3());
    rest.set(bone, old ? p.set(-p.x, p.y, -p.z) : p);
  }
  VRMUtils.rotateVRM0(vrm);
  vrm.scene.traverse((o) => {
    o.frustumCulled = false;
    if ((o as Mesh).isMesh) o.castShadow = true;
  });
  return { vrm, rest, old };
}
export const freeVrm = (c: Character): void => VRMUtils.deepDispose(c.vrm.scene);

/** 名字、作者、作者寫的使用條件（給使用者看） */
export interface VrmAbout {
  name: string;
  author: string;
  notes: string[];
}
export function aboutVrm({ vrm: { meta } }: Character): VrmAbout {
  const notes: string[] = [];
  if (meta.metaVersion === '0') {
    if (meta.allowedUserName === 'OnlyAuthor') notes.push('只有作者本人可以用');
    if (meta.allowedUserName === 'ExplicitlyLicensedPerson') notes.push('要作者同意的人才可以用');
    if (meta.commercialUssageName === 'Disallow') notes.push('不能商用');
    if (meta.violentUssageName === 'Disallow') notes.push('不能用在暴力的場面');
    if (meta.licenseName === 'Redistribution_Prohibited') notes.push('不能把模型檔給別人');
    return { name: meta.title ?? '', author: meta.author ?? '', notes };
  }
  if (meta.avatarPermission === 'onlyAuthor') notes.push('只有作者本人可以用');
  if (meta.avatarPermission === 'onlySeparatelyLicensedPerson')
    notes.push('要作者同意的人才可以用');
  if (meta.commercialUsage === 'personalNonProfit') notes.push('不能商用');
  if (!meta.allowExcessivelyViolentUsage) notes.push('不能用在過度暴力的場面');
  if (meta.creditNotation === 'required') notes.push('要寫出作者的名字');
  if (!meta.allowRedistribution) notes.push('不能把模型檔給別人');
  return { name: meta.name, author: meta.authors.join('、'), notes };
}

export interface VrmStyle {
  sun: number;
  sunHeight: number;
  /** 百分比 */
  sunPower: number;
  shadow: boolean;
  grid: boolean;
  /** 表情放大多少（百分比）；0＝不要表情 */
  face: number;
  /** 沒抓到臉時自己眨眼 */
  blink: boolean;
}
export interface VrmShot {
  moment: Moment;
  /** 秒；loop＝整段多長（不循環是 0） */
  time: number;
  loop: number;
  style: VrmStyle;
}
const RAD = Math.PI / 180;
/** 舞台用公分，模型用公尺 */
const M = 0.01;
const FACES: readonly FaceName[] = ['aa', 'ou', 'happy', 'angry', 'sad', 'surprised'];
const CROP_BONES: Record<Crop, RegExp> = {
  full: /./,
  knee: /^(?!.*(Foot|Toes|LowerLeg))/,
  half: /spine|hest|neck|head|Arm|Hand|Thumb|Index|Middle|Ring|Little/,
  bust: /neck|head|UpperArm|upperChest/,
  face: /head/,
};

export class VrmStage {
  readonly view: OrbitView;
  onLook: ((l: Look) => void) | null = null;
  private who: Character | null = null;
  private readonly sun = new DirectionalLight(0xffffff, 1);
  private readonly ambient = new AmbientLight(0xffffff, 1);
  private readonly ground = new Mesh(
    new PlaneGeometry(40, 40),
    new ShadowMaterial({ color: 0x000000, opacity: 0.25, transparent: true }),
  );
  private readonly grid = new GridHelper(8, 32, 0x9aa3ad, 0xc4cbd3);
  private quiet = false;
  /** 上一次畫的時間：頭髮要照經過多久來晃 */
  private last: number | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.view = createOrbitView(canvas, {
      width: 480,
      height: 640,
      fov: 28,
      near: 0.05,
      far: 60,
      position: [0, 1, 4],
      logarithmicDepth: false,
    });
    const { scene, renderer, controls } = this.view;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.grid.position.y = -0.002;
    scene.add(this.sun, this.sun.target, this.ambient, this.ground, this.grid);
    controls.minDistance = 0.15;
    controls.maxDistance = 20;
    controls.addEventListener('change', () => {
      if (!this.quiet) this.onLook?.(this.getLook());
    });
  }
  setCharacter(c: Character | null): void {
    if (this.who) this.view.scene.remove(this.who.vrm.scene);
    this.who = c;
    this.last = null;
    if (c) this.view.scene.add(c.vrm.scene);
    this.view.invalidate();
  }

  /** 擺成這個樣子（還沒畫） */
  pose({ moment, time, loop, style }: VrmShot): void {
    const c = this.who;
    if (!c) return;
    const { vrm, old } = c;
    const { turns, hips } = humanPose(moment, c.rest);
    for (const [bone, q] of turns) {
      const node = vrm.humanoid.getNormalizedBoneNode(bone as 'hips');
      if (!node) continue;
      if (old) node.quaternion.set(-q.x, q.y, -q.z, q.w);
      else node.quaternion.copy(q);
    }
    const root = vrm.humanoid.getNormalizedBoneNode('hips');
    /* 標準骨架的根可能不在原點：只換骨盆自己的位置 */
    if (root) root.position.set(old ? -hips.x : hips.x, hips.y, old ? -hips.z : hips.z);

    const face = style.face ? facePose(moment.face, style.face / 100) : null;
    const e = vrm.expressionManager;
    const shut = !face && style.blink ? autoBlink(time, loop) : 0;
    if (e) {
      const l = face?.weights.blinkLeft ?? shut;
      const r = face?.weights.blinkRight ?? shut;
      if (e.getExpression('blinkLeft') && e.getExpression('blinkRight')) {
        e.setValue('blinkLeft', l);
        e.setValue('blinkRight', r);
      } else e.setValue('blink', (l + r) / 2);
      for (const n of FACES) e.setValue(n, face?.weights[n] ?? 0);
    }
    if (vrm.lookAt) {
      vrm.lookAt.autoUpdate = false;
      vrm.lookAt.yaw = face?.look[0] ?? 0;
      vrm.lookAt.pitch = -(face?.look[1] ?? 0);
    }
    /* 往回拉、跳很遠：頭髮從頭開始，不要甩出去 */
    const dt = this.last === null ? -1 : time - this.last;
    this.last = time;
    if (dt < 0 || dt > 0.25) {
      vrm.update(0);
      vrm.springBoneManager?.reset();
      this.settle(12);
    } else {
      /* 一次走太大步會抖 */
      const steps = Math.max(1, Math.ceil(dt / 0.02));
      for (let i = 0; i < steps; i++) vrm.update(dt / steps);
    }
    this.light(style, hips);
  }
  /** 讓頭髮、裙子先垂好 */
  private settle(times: number): void {
    for (let i = 0; i < times; i++) this.who?.vrm.update(1 / 30);
  }
  /** 循環的動作接回開頭：時間倒退，但頭髮照樣晃過去 */
  wrap(time: number): void {
    this.last = time;
  }
  private light(s: VrmStyle, hips: Vector3): void {
    const a = s.sun * RAD;
    const b = s.sunHeight * RAD;
    const at = new Vector3(hips.x, 0.8, hips.z);
    this.sun.target.position.copy(at);
    this.sun.position
      .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
      .multiplyScalar(8)
      .add(at);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -2.2;
    cam.right = cam.top = 2.2;
    cam.near = 1;
    cam.far = 20;
    cam.updateProjectionMatrix();
    const k = s.sunPower / 100;
    this.sun.intensity = Math.PI * 0.78 * k;
    this.ambient.intensity = Math.PI * 0.16 * k;
    this.ground.visible = s.shadow;
    this.sun.castShadow = s.shadow;
    this.grid.visible = s.grid;
  }

  /** 這個姿勢佔的範圍（公分） */
  dots(moment: Moment, crop: Crop): Dot[] {
    const c = this.who;
    if (!c) return [];
    const { turns, hips } = humanPose(moment, c.rest);
    const at = new Map<string, { p: Vector3; q: Quaternion }>();
    const tall = c.rest.get('hips')!.y;
    const out: Dot[] = [];
    for (const [bone, turn] of turns) {
      const up = parentIn(c.rest, bone);
      const base = up && at.get(up);
      const v = base
        ? {
            p: c.rest.get(bone)!.clone().sub(c.rest.get(up!)!).applyQuaternion(base.q).add(base.p),
            q: base.q.clone().multiply(turn),
          }
        : { p: hips.clone(), q: turn.clone() };
      at.set(bone, v);
      if (!CROP_BONES[crop].test(bone)) continue;
      const head = bone === 'head';
      const p = head ? new Vector3(0, tall * 0.13, 0).applyQuaternion(v.q).add(v.p) : v.p.clone();
      const r = head
        ? 0.24
        : /hips|spine|hest/.test(bone)
          ? 0.17
          : /Foot|Toes/.test(bone)
            ? 0.09
            : 0.07;
      out.push({ p: p.multiplyScalar(100), r: r * tall * 100 });
    }
    return out;
  }
  /** 走一公分的標準身高，這個角色走幾公分 */
  stride(): number {
    const y = this.who?.rest.get('hips')?.y;
    return y ? y / STANDARD_REST.get('hips')!.y : 1;
  }
  fit(
    moments: readonly Moment[],
    angle: Pick<Look, 'yaw' | 'pitch' | 'fov'>,
    aspect: number,
    crop: Crop,
  ): Look {
    return fitLook(
      moments.flatMap((m) => this.dots(m, crop)),
      angle,
      aspect,
    );
  }
  getLook(): Look {
    const { camera, controls } = this.view;
    const d = camera.position.clone().sub(controls.target);
    const far = d.length() || 1;
    const t = controls.target;
    return {
      yaw: Math.atan2(d.x, d.z) / RAD,
      pitch: Math.asin(Math.max(-1, Math.min(1, d.y / far))) / RAD,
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
  /** 畫一張透明的（尺寸會留著，用完自己 resize 回來） */
  shoot(look: Look, width: number, height: number): HTMLCanvasElement {
    this.setLook(look);
    this.view.setSize(width, height);
    this.view.render();
    return this.view.canvas;
  }
  dispose(): void {
    /* 角色留著：換回來時還要用 */
    this.setCharacter(null);
    this.ground.geometry.dispose();
    this.ground.material.dispose();
    this.grid.dispose();
    this.view.dispose();
  }
}

/** 換成和人偶一樣的用法 */
export function createVrmActor(canvas: HTMLCanvasElement, who: Character): Actor {
  const stage = new VrmStage(canvas);
  stage.setCharacter(who);
  stage.view.start();
  let size = { ...stage.view.size };
  let last = 0;
  const pose = (s: Shot) => {
    const { doc: d, moment, time, loop } = s;
    /* 循環接回開頭：不是往回拉，頭髮照樣晃過去 */
    if (loop && time < last && last - time > loop * 0.7) stage.wrap(time - 1 / 60);
    last = time;
    stage.pose({
      moment,
      time,
      loop,
      style: {
        sun: d.sun,
        sunHeight: d.sunHeight,
        sunPower: d.sunPower,
        shadow: d.shadow,
        grid: d.grid,
        face: d.face,
        blink: d.blink,
      },
    });
  };
  const actor: Actor = {
    onLook: null,
    draw(s) {
      pose(s);
      stage.view.invalidate();
    },
    shoot(s, look, width, height) {
      pose(s);
      return stage.shoot(look, width, height);
    },
    warm(shots) {
      stage.wrap(Number.NEGATIVE_INFINITY);
      for (const s of shots) pose(s);
      const end = shots.at(-1);
      /* 下一格是第一格 */
      if (end) {
        stage.wrap(-1 / 60);
        last = 0;
      }
    },
    restore() {
      stage.resize(size.width, size.height);
      stage.view.invalidate();
    },
    fit: (_, moments, angle, aspect, crop) => stage.fit(moments, angle, aspect, crop),
    spot: (_, m) => {
      const k = stage.stride();
      return [m.root[0] * k, m.root[1] * k];
    },
    getLook: () => stage.getLook(),
    setLook: (l) => stage.setLook(l),
    resize(width, height) {
      size = { width, height };
      stage.resize(width, height);
    },
    dispose: () => stage.dispose(),
  };
  stage.onLook = (l) => actor.onLook?.(l);
  return actor;
}

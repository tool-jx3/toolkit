/** 攝影棚：燈光、鏡頭、把好幾隻玩偶排好，拍成一張（透明底，疊在背景上）。 */
import {
  Box3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BACK_LIST, type Ctx, drawBack, type Picture } from './backdrop';
import { itemOf } from './catalog';
import { Doll } from './doll';
import { dress, posture, writeSign } from './figure';
import type { Made } from './kit';
import { poseOf } from './poses';
import type { CutDoc, DollDoc, Light } from './types';

const RAD = Math.PI / 180;
/** 後排台子的高度 */
const RISER = 10.8;
interface Lamp {
  sky: string;
  ground: string;
  fill: number;
  key: string;
  power: number;
  back: string;
  rim: number;
  shadow: number;
}
const LAMPS: Record<Light, Lamp> = {
  soft: {
    sky: '#ffffff',
    ground: '#cdb2aa',
    fill: 1.24,
    key: '#fff6ec',
    power: 1.0,
    back: '#efe6ff',
    rim: 0.35,
    shadow: 0.15,
  },
  warm: {
    sky: '#fff0d8',
    ground: '#c79a7c',
    fill: 1.12,
    key: '#ffe0ae',
    power: 1.35,
    back: '#ffb9a0',
    rim: 0.5,
    shadow: 0.18,
  },
  cool: {
    sky: '#eaf4ff',
    ground: '#a5b4cc',
    fill: 1.18,
    key: '#e6f0ff',
    power: 1.05,
    back: '#b9d4ff',
    rim: 0.6,
    shadow: 0.15,
  },
  flash: {
    sky: '#ffffff',
    ground: '#b9a8a4',
    fill: 0.82,
    key: '#ffffff',
    power: 2.0,
    back: '#ffffff',
    rim: 0.1,
    shadow: 0.26,
  },
  night: {
    sky: '#a9b4ee',
    ground: '#5a5386',
    fill: 0.95,
    key: '#d6dcff',
    power: 0.85,
    back: '#8fa2ff',
    rim: 1.1,
    shadow: 0.25,
  },
  neon: {
    sky: '#c9b0ff',
    ground: '#7a4f9c',
    fill: 0.78,
    key: '#ff9ccc',
    power: 1.25,
    back: '#5fe0ff',
    rim: 1.9,
    shadow: 0.25,
  },
};

const hidesEars = (d: DollDoc) => !!d.wear.head && !!itemOf('head', d.wear.head.id)?.hideEars;

export interface ShotInfo {
  /** 這一格的零件都做好了 */
  ready: boolean;
}
export class Studio {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(20, 1, 1, 900);
  private rig = new Group();
  private sky = new HemisphereLight('#fff', '#fff', 1);
  private key = new DirectionalLight('#fff', 1);
  private back = new DirectionalLight('#fff', 1);
  private floor: Mesh<PlaneGeometry, ShadowMaterial>;
  private step: Mesh<RoundedBoxGeometry, MeshStandardMaterial>;
  private spots: Group[] = [];
  readonly dolls: Doll[] = [];
  private box = new Box3();
  /** 牌子上的字型 */
  signFont: (px: number) => string = (px) => `900 ${px}px 'Noto Sans TC', sans-serif`;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private get: (key: string) => readonly Made[] | undefined,
    count = 4,
  ) {
    const r = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    this.renderer = r;
    r.setPixelRatio(1);
    r.setClearColor(0, 0);
    r.shadowMap.enabled = true;
    r.shadowMap.type = VSMShadowMap;
    const { scene, key } = this;
    const pm = new PMREMGenerator(r);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.4;
    pm.dispose();
    key.position.set(-15, 42, 32);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, {
      left: -34,
      right: 34,
      top: 34,
      bottom: -30,
      near: 5,
      far: 130,
    });
    key.shadow.radius = 6;
    key.shadow.blurSamples = 14;
    key.shadow.normalBias = 0.12;
    key.shadow.bias = -0.0005;
    this.back.position.set(18, 16, -22);
    this.rig.add(this.sky, key, key.target, this.back);
    scene.add(this.rig);
    this.floor = new Mesh(
      new PlaneGeometry(600, 600),
      new ShadowMaterial({ opacity: 0.15, color: '#2c1c30' }),
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.step = new Mesh(
      new RoundedBoxGeometry(1, 1, 1, 3, 0.04),
      new MeshStandardMaterial({ roughness: 0.9 }),
    );
    this.step.receiveShadow = this.step.castShadow = true;
    scene.add(this.floor, this.step);
    for (let i = 0; i < count; i++) {
      const d = new Doll();
      const g = new Group();
      g.add(d.root);
      scene.add(g);
      this.dolls.push(d);
      this.spots.push(g);
    }
  }

  /** 第幾隻站哪裡：[x, y, z, 轉, 歪] */
  static places(
    n: number,
    group: CutDoc['group'],
    sizes: readonly number[],
  ): [number, number, number, number, number][] {
    if (n === 1) return [[0, 0, 0, 0, 0]];
    if (group === 'rows' && n >= 3) {
      const front = 2;
      return Array.from({ length: n }, (_, i) => {
        const b = i >= front;
        const m = b ? n - front : front;
        const j = b ? i - front : i;
        /* 後排站開一點，臉才不會被前面的耳朵和帽子擋住 */
        const gap = b ? 17.5 : 14;
        return [(j - (m - 1) / 2) * gap, b ? RISER : 0, b ? -9 : 0, 0, 0];
      });
    }
    const gap = group === 'close' ? 10.8 : 14.2;
    const w = sizes.map((s) => gap * s);
    const total = w.reduce((a, b) => a + b, 0);
    let x = -total / 2;
    return w.map((v, i) => {
      const at = x + v / 2;
      x += v;
      const u = (i - (n - 1) / 2) / Math.max(1, (n - 1) / 2);
      return group === 'close'
        ? [at, 0, -Math.abs(u) * 0.8 + (i % 2) * 0.7, -u * 14, u * 7]
        : [at, 0, 0, 0, 0];
    });
  }

  /** 拍一格：畫到 ctx 的 (0,0,w,h) */
  shoot(
    ctx: Ctx,
    w: number,
    h: number,
    cut: CutDoc,
    dolls: readonly DollDoc[],
    o: {
      /** 會動的時候：第幾秒 */
      t?: number;
      /** 幾秒循環一次：舞蹈的速度會湊成剛好接得起來 */
      loop?: number;
      image?: Picture | null;
      bare?: boolean;
      sharp?: number;
    } = {},
  ): ShotInfo {
    let ready = true;
    const n = Math.min(dolls.length, this.dolls.length);
    const sizes = dolls.map((d) => d.size);
    const places = Studio.places(n, cut.group, sizes);
    const { shot } = cut;
    const box = this.box.makeEmpty();
    for (const [i, doll] of this.dolls.entries()) {
      const spot = this.spots[i] as Group;
      const d = dolls[i];
      const act = cut.acts[i];
      spot.visible = i < n && !!d && !!act;
      if (!spot.visible || !d || !act) continue;
      if (!dress(doll, d, act, this.get)) ready = false;
      const p = places[i] as [number, number, number, number, number];
      const pose = poseOf(act.pose);
      let t = act.moment;
      let sway = 0;
      let open = 1;
      if (o.t !== undefined) {
        const own = pose.seconds ?? 1.5;
        const rounds = o.loop ? Math.max(1, Math.round(o.loop / own)) : 1 / own;
        const run = o.loop ? (o.t / o.loop) * rounds : o.t * rounds;
        if (pose.seconds) t = run % 1;
        else sway = Math.sin((run + i * 0.25) * Math.PI * 2);
        /* 眨眼 */
        const wink = o.loop ? (o.t / o.loop + i * 0.13) % 1 : (o.t / 3 + i * 0.13) % 1;
        if (wink > 0.55 && wink < 0.6) open = 0.08;
      }
      posture(doll, d, { ...act, turn: act.turn + p[3] }, t, [shot.yaw, shot.pitch], sway, open);
      if (act.prop) writeSign(doll, act, this.signFont);
      spot.position.set(p[0] + act.x, p[1] + act.y, p[2] + act.z);
      spot.rotation.set(0, (act.turn + p[3]) * RAD, p[4] * -RAD, 'YXZ');
      spot.scale.setScalar(d.size);
      const tall = d.parts.ears === 'rabbit' && !hidesEars(d) ? 6 : 0;
      const f = pose.at(act.moment);
      const lift = pose.seconds ? 1.4 : (f.lift ?? 0) * 0.75;
      const [half, high] = f.room ?? [7.2, 18.6 + tall + lift];
      const [x, y] = [spot.position.x, spot.position.y];
      box.expandByPoint(_a.set(x - half * d.size, y, -4));
      box.expandByPoint(_a.set(x + half * d.size, y + high * d.size, 4));
    }
    /* 後排的台子 */
    const riser = cut.group === 'rows' && n >= 3;
    this.step.visible = riser;
    if (riser) {
      this.step.scale.set((n - 2) * 17.5 + 3, RISER, 9.5);
      this.step.position.set(0, RISER / 2, -9);
      const s = (BACK_LIST as Record<string, { a: string }>)[cut.back.id];
      this.step.material.color
        .set(new Color(s ? cut.back.a : '#f0e6e0'))
        .lerp(new Color('#ffffff'), 0.45);
    }
    /* 燈跟著鏡頭轉，不管從哪邊拍都亮 */
    const lamp = LAMPS[cut.light];
    this.rig.rotation.y = shot.yaw * RAD;
    this.sky.color.set(lamp.sky);
    this.sky.groundColor.set(lamp.ground);
    this.sky.intensity = lamp.fill;
    this.key.color.set(lamp.key);
    this.key.intensity = lamp.power;
    this.back.color.set(lamp.back);
    this.back.intensity = lamp.rim;
    this.floor.material.opacity = lamp.shadow;
    /* 鏡頭 */
    const cam = this.camera;
    const aspect = w / h;
    const top = box.max.y;
    const low = box.min.y;
    const [y0, y1] =
      shot.frame === 'full'
        ? [low - 1.2, top + 1.2]
        : shot.frame === 'half'
          ? [low + 5.4, top + 1]
          : [low + 7.4, Math.min(top + 0.4, low + 21)];
    const narrow = shot.frame === 'full' ? 0.6 : shot.frame === 'half' ? 0 : -0.7;
    const halfW = (box.max.x - box.min.x) / 2 + narrow;
    const halfH = (y1 - y0) / 2;
    cam.fov = shot.wide ? 58 : 20;
    const tan = Math.tan((cam.fov * RAD) / 2);
    const dist = Math.max(halfH / tan, halfW / (tan * aspect)) / shot.zoom + (shot.wide ? 3.5 : 4);
    const [a, b] = [shot.yaw * RAD, shot.pitch * RAD];
    const cx = (box.max.x + box.min.x) / 2;
    const cy = (y0 + y1) / 2;
    const view = _d.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
    cam.position.set(cx, cy, 0).addScaledVector(view, dist);
    cam.up.set(0, 1, 0);
    cam.lookAt(cx, cy, 0);
    cam.rotateZ(shot.roll * RAD);
    cam.aspect = aspect;
    /* 平移：直接移畫面，不會改變透視 */
    cam.setViewOffset(
      1000 * aspect,
      1000,
      -shot.x * 1000 * aspect,
      -shot.y * 1000,
      1000 * aspect,
      1000,
    );
    cam.updateProjectionMatrix();
    const k = Math.min(o.sharp ?? 1, 4096 / Math.max(w, h));
    const [rw, rh] = [Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))];
    const size = this.renderer.getSize(_s as never) as unknown as { x: number; y: number };
    if (size.x !== rw || size.y !== rh) this.renderer.setSize(rw, rh, false);
    this.renderer.render(this.scene, cam);
    if (!o.bare) drawBack(ctx, w, h, cut.back, o.image ?? null);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.canvas, 0, 0, w, h);
    return { ready };
  }
  dispose(): void {
    for (const d of this.dolls) d.dispose();
    this.floor.geometry.dispose();
    this.floor.material.dispose();
    this.step.geometry.dispose();
    this.step.material.dispose();
    this.scene.environment?.dispose();
    this.key.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
const _a = new Vector3();
const _d = new Vector3();
const _s = {
  x: 0,
  y: 0,
  set(x: number, y: number) {
    this.x = x;
    this.y = y;
    return this;
  },
};

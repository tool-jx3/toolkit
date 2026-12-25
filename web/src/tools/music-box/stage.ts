/** 立體的畫面：把盒子、機芯、人偶、燈光放在一起，照時間畫一格。 */
import {
  AmbientLight,
  BackSide,
  CircleGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';
import { disposeObject } from '@/core/three';
import {
  type CaseParts,
  makeCase,
  makeWorks,
  type Pin,
  pinsOf,
  type Spin,
  type Works,
} from './build';
import { makeFigure } from './figures';
import { type Ctx, lidArt, metalMaterial, sheet, textureOf } from './looks';
import type { MusicBoxDoc } from './model';
import { MOOD, paintSky } from './skies';

export interface Pose {
  /** 第幾拍（一直往上加） */
  beat: number;
  /** 蓋子開多少 0～1 */
  lid: number;
  /** 鑰匙多轉的角度（上發條） */
  key: number;
  ages: ReadonlyMap<number, number>;
  spin?: Spin;
}
export interface Extras {
  lidImage: ImageBitmap | null;
  figureImage: ImageBitmap | null;
  font: string;
  /** 字型載好了幾次：變了就重畫蓋子裡的字 */
  fonts: number;
}
/** 人偶一圈幾拍：湊成整數圈，重複播放才接得起來 */
export const turnsOf = (beats: number): number => Math.max(1, Math.round(beats / 8));

export class BoxStage {
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.5, 80);
  private readonly pmrem: PMREMGenerator;
  private env: WebGLRenderTarget | null = null;
  private readonly sun = new DirectionalLight();
  private readonly hemi = new HemisphereLight();
  private readonly soft = new AmbientLight('#ffffff', 0.1);
  private readonly table: Mesh<CircleGeometry, MeshStandardMaterial>;
  private readonly shade: Mesh<CircleGeometry, ShadowMaterial>;
  private box: CaseParts | null = null;
  private works: Works | null = null;
  private figure = new Group();
  private stand = new Group();
  private seen: Record<string, string> = {};
  private doc: MusicBoxDoc | null = null;
  private lidTex: Texture | null = null;
  private skyArt: { key: string; art: HTMLCanvasElement } | null = null;
  private glow = new Color('#ffffff');

  constructor() {
    this.canvas = document.createElement('canvas');
    this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    const r = this.renderer;
    r.setClearColor(0x000000, 0);
    r.toneMapping = NeutralToneMapping;
    r.outputColorSpace = SRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    this.pmrem = new PMREMGenerator(r);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, {
      left: -5,
      right: 5,
      top: 5,
      bottom: -5,
      near: 1,
      far: 30,
    });
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.radius = 5;
    /* 桌面往外淡掉，接到背景 */
    const fade = textureOf(
      sheet(512, 512, (g) => {
        const f = g.createRadialGradient(256, 256, 60, 256, 256, 254);
        f.addColorStop(0, '#ffffff');
        f.addColorStop(0.55, '#c8c8c8');
        f.addColorStop(1, '#000000');
        g.fillStyle = f;
        g.fillRect(0, 0, 512, 512);
      }),
    );
    this.table = new Mesh(
      new CircleGeometry(9.5, 64),
      new MeshStandardMaterial({ alphaMap: fade, transparent: true, depthWrite: false }),
    );
    this.shade = new Mesh(new CircleGeometry(12, 48), new ShadowMaterial({ opacity: 0.28 }));
    for (const m of [this.table, this.shade]) {
      m.rotation.x = -Math.PI / 2;
      m.position.y = -0.27;
      m.receiveShadow = true;
      m.renderOrder = -1;
    }
    this.scene.add(this.sun, this.sun.target, this.hemi, this.soft, this.table, this.shade);
  }

  private changed(name: string, ...k: unknown[]): boolean {
    const s = JSON.stringify(k);
    if (this.seen[name] === s) return false;
    this.seen[name] = s;
    return true;
  }
  private drop(o: Object3D | null | undefined) {
    if (!o) return;
    o.removeFromParent();
    disposeObject(o);
  }

  /** 文件變了：只重做有變的部分。pins 給了就用它（玩家的網頁用會重複的針） */
  update(d: MusicBoxDoc, ex: Extras, pins?: readonly Pin[]): void {
    this.doc = d;
    this.glow.set(d.starColor);
    if (this.changed('mood', d.back)) this.setMood(d);
    const newCase = this.changed('case', d.shape, d.wood, d.metal, d.velvet, d.handle);
    if (newCase) {
      this.works?.root.removeFromParent();
      this.stand.removeFromParent();
      this.drop(this.box?.root);
      this.box = makeCase(d);
      this.scene.add(this.box.root);
      this.seen.lid = '';
    }
    const box = this.box!;
    const newWorks = this.changed(
      'works',
      d.comb,
      d.sound.broken,
      d.metal,
      d.beats,
      pins ? pins.map((p) => [p.x, p.turn]) : d.notes.map((n) => n.t * 128 + n.p),
    );
    if (newWorks) {
      this.drop(this.works?.root);
      this.works = makeWorks({
        comb: d.comb,
        broken: d.sound.broken,
        pins: pins ?? pinsOf(d.notes, d.beats, d.comb),
        beats: d.beats,
        metal: d.metal,
      });
    }
    if (newCase || newWorks) {
      const w = this.works!.root;
      w.position.set(...box.works.at);
      w.scale.setScalar(box.works.scale);
      box.root.add(w);
    }
    if (this.changed('figure', d.figure, d.figureImage?.id, !!ex.figureImage, d.metal) || newCase) {
      this.drop(this.stand);
      this.stand = new Group();
      if (d.figure !== 'none') {
        const metal = metalMaterial(d.metal);
        const base = new Mesh(new CircleGeometry(0.5, 48), metal);
        base.rotation.x = -Math.PI / 2;
        base.position.y = 0.121;
        base.receiveShadow = true;
        const ring = new Mesh(new SphereGeometry(0.52, 48, 12, 0, Math.PI * 2, 0.9, 0.67), metal);
        ring.scale.y = 0.3;
        ring.position.y = -0.03;
        ring.castShadow = true;
        this.figure = makeFigure(d.figure, ex.figureImage);
        this.figure.position.y = 0.125;
        this.stand.add(base, ring, this.figure);
      } else this.figure = new Group();
      this.stand.position.set(...box.stand);
      box.root.add(this.stand);
    }
    if (this.changed('lid', d.lid, d.velvet, d.lidText, d.lidImage?.id, !!ex.lidImage, ex.fonts)) {
      this.lidTex?.dispose();
      this.lidTex = textureOf(
        lidArt({
          lid: d.lid,
          velvet: d.velvet,
          text: d.lidText,
          font: ex.font,
          image: ex.lidImage,
          ratio: box.panelRatio,
        }),
      );
      const m = box.panel.material;
      m.map = this.lidTex;
      m.roughness = d.lid === 'mirror' ? 0.08 : d.lid === 'own' ? 0.5 : 0.85;
      m.metalness = d.lid === 'mirror' ? 0.92 : 0;
      m.needsUpdate = true;
    }
  }

  private setMood(d: MusicBoxDoc) {
    const m = MOOD[d.back];
    this.sun.color.set(m.key);
    this.sun.intensity = m.power;
    this.sun.position.set(...m.from).multiplyScalar(1.6);
    this.hemi.color.set(m.sky);
    this.hemi.groundColor.set(m.ground);
    this.hemi.intensity = m.fill;
    this.table.visible = !!m.table;
    this.shade.visible = !m.table;
    if (m.table) {
      this.table.material.color.set(m.table);
      this.table.material.roughness = m.tableRough;
    }
    /* 反射用的房間：上中下三段顏色加幾盞燈箱 */
    const room = new Scene();
    const wall = textureOf(
      sheet(8, 256, (g) => {
        const f = g.createLinearGradient(0, 0, 0, 256);
        m.room.forEach((c, i) => {
          f.addColorStop(i / 2, c);
        });
        g.fillStyle = f;
        g.fillRect(0, 0, 8, 256);
      }),
    );
    room.add(
      new Mesh(
        new SphereGeometry(20, 32, 20),
        new MeshBasicMaterial({ map: wall, side: BackSide }),
      ),
    );
    for (const [x, y, z, w, h, k] of [
      [-9, 7, 7, 5, 9, 1],
      [10, 4, 6, 2.5, 10, 0.7],
      [0, 14, 2, 9, 5, 0.6],
      [-4, 5, -12, 10, 3, 0.35],
      [0, 11, -9, 12, 6, 0.4],
    ] as const) {
      const lamp = new Mesh(
        new PlaneGeometry(w, h),
        new MeshBasicMaterial({ color: new Color(m.lamp).multiplyScalar(m.lampPower * k) }),
      );
      lamp.position.set(x, y, z);
      lamp.lookAt(0, 0, 0);
      room.add(lamp);
    }
    this.env?.dispose();
    this.env = this.pmrem.fromScene(room, 0.03);
    this.scene.environment = this.env.texture;
    disposeObject(room);
  }

  private aim(w: number, h: number) {
    const d = this.doc!;
    const { camera: c } = this;
    c.aspect = w / h;
    const yaw = (d.yaw * Math.PI) / 180;
    const pitch = (d.pitch * Math.PI) / 180;
    /* 橫的畫面看高度，直的畫面看寬度 */
    const more = this.box!.deep - 3.44;
    const base = (13.9 + more * 1.3) * Math.max(1, 1.18 / c.aspect) * (100 / d.zoom);
    /* 放大時對準機芯，不是盒子與蓋子的正中間 */
    const near = Math.min(1, Math.max(0, (d.zoom - 100) / 60));
    const at = new Vector3(0.1, 1.8 + more * 0.3 - near * 1.1, -0.5 + near * 0.4);
    c.position.set(
      at.x + Math.sin(yaw) * Math.cos(pitch) * base,
      at.y + Math.sin(pitch) * base,
      at.z + Math.cos(yaw) * Math.cos(pitch) * base,
    );
    c.lookAt(at);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }

  /** 每根齒的尖端、根部在畫面上的位置（0～1） */
  tips(w: number, h: number): Map<number, [x: number, y: number, bx: number, by: number]> {
    this.aim(w, h);
    const out = new Map<number, [number, number, number, number]>();
    for (const [p, [a, b]] of this.works?.tips() ?? []) {
      a.project(this.camera);
      b.project(this.camera);
      out.set(p, [(a.x + 1) / 2, (1 - a.y) / 2, (b.x + 1) / 2, (1 - b.y) / 2]);
    }
    return out;
  }

  /** 畫一格（只有盒子，背景是透明的） */
  render(w: number, h: number, pose: Pose): HTMLCanvasElement {
    const d = this.doc!;
    const box = this.box!;
    const size = { w: Math.max(2, Math.round(w)), h: Math.max(2, Math.round(h)) };
    if (this.canvas.width !== size.w || this.canvas.height !== size.h)
      this.renderer.setSize(size.w, size.h, false);
    this.aim(size.w, size.h);
    box.lid.rotation.x = -pose.lid * 1.83;
    const spin = pose.spin?.figure ?? (pose.beat / d.beats) * Math.PI * 2 * turnsOf(d.beats);
    /* 蓋子關著時人偶收在裡面，打開才站起來 */
    const up = Math.min(1, Math.max(0, (pose.lid - 0.35) / 0.5));
    const rise = up * up * (3 - 2 * up);
    this.figure.rotation.y = spin + 0.25;
    this.figure.scale.set(1, Math.max(0.02, rise), 1);
    this.figure.visible = pose.lid > 0.36;
    /* 手搖把兩拍一圈；鑰匙上完發條之後慢慢轉回來 */
    box.handle.rotation.x =
      -pose.key -
      (pose.spin?.handle ?? (d.handle === 'crank' ? pose.beat * Math.PI : pose.beat * -0.12));
    this.works!.move(pose.beat, pose.ages, this.glow, pose.spin);
    this.renderer.render(this.scene, this.camera);
    return this.canvas;
  }

  /** 背景＋盒子，畫到平面的畫布上 */
  paint(g: Ctx, w: number, h: number, pose: Pose): void {
    const d = this.doc!;
    const key = JSON.stringify([d.back, d.backColor, w, h]);
    if (this.skyArt?.key !== key)
      this.skyArt = { key, art: sheet(w, h, (x) => paintSky(x, w, h, d.back, d.backColor)) };
    if (d.back !== 'clear') g.drawImage(this.skyArt.art, 0, 0, w, h);
    g.drawImage(this.render(w, h, pose), 0, 0, w, h);
  }

  dispose(): void {
    this.drop(this.box?.root);
    this.env?.dispose();
    this.pmrem.dispose();
    this.lidTex?.dispose();
    this.renderer.dispose();
  }
}

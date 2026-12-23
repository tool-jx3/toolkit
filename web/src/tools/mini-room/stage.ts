/**
 * 3D 畫面（規格 1.1～1.5）：地板、四面牆、家具、燈、窗光。React 只呼叫這裡的方法。
 *
 * - 單位是公尺，原點在地板正中間；鏡頭轉到牆的外側時，那面牆縮下去，轉開再長回來。
 * - 縮多少只看鏡頭的角度，不看時間，所以匯出的每一格都和預覽一樣。
 * - update(doc) 只重做有變的部分；火光照 0～1 的一輪循環，頭尾接得起來。
 */
import {
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  BufferGeometry as Geometry,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  PlaneGeometry,
  PointLight,
  Raycaster,
  RepeatWrapping,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type Texture,
  Vector2,
  Vector3,
} from 'three';
import { createOrbitView, disposeObject, exportGlb, type OrbitView } from '@/core/three';
import { type Glow, type PieceKind, pieceOf, pieceShape } from './furniture';
import { type Shape, tone } from './geo';
import {
  mapGrid,
  nearestSide,
  OUT,
  type Pose,
  poseOf,
  SIDES,
  type Side,
  THICK,
  wallShown,
} from './layout';
import type { Item, RoomDoc, Time } from './model';
import { type Floor, SPAN, surfaceCanvas, type Wall } from './surfaces';

const RAD = Math.PI / 180;
const FOV = 24;
const MAP_FOV = 1;
/** 同時亮的燈（每多一盞，每個像素都要多算一次） */
export const MAX_LAMPS = 8;
/** 矮牆留多少 */
const LOW = 0.14;

export interface Look {
  /** 度；0 是從正前方看 */
  yaw: number;
  /** 度；90 是正上方 */
  pitch: number;
  zoom: number;
  /** 看著的點離中心多遠（公尺） */
  x: number;
  y: number;
  z: number;
}
export const HOME: Look = { yaw: 45, pitch: 34, zoom: 1, x: 0, y: 0, z: 0 };

interface Daylight {
  sun: string;
  power: number;
  sky: string;
  ground: string;
  fill: number;
  flat: number;
  /** 窗外 */
  pane: string;
  ray: string;
  rays: number;
  /** 燈的亮度 */
  lamp: number;
}
const DAYLIGHT: Record<Time, Daylight> = {
  day: {
    sun: '#fff2dc',
    power: 2.1,
    sky: '#eef3fa',
    ground: '#b09a84',
    fill: 1.55,
    flat: 0.35,
    pane: '#ffffff',
    ray: '#fff0c8',
    rays: 1,
    lamp: 0.35,
  },
  dusk: {
    sun: '#ff9f68',
    power: 1.7,
    sky: '#b7a2c4',
    ground: '#8d6a60',
    fill: 1,
    flat: 0.2,
    pane: '#ffb27a',
    ray: '#ff9d5c',
    rays: 1.15,
    lamp: 0.8,
  },
  night: {
    sun: '#8ea6e8',
    power: 0.5,
    sky: '#4b5a8c',
    ground: '#2a2c44',
    fill: 0.62,
    flat: 0.1,
    pane: '#33508c',
    ray: '#9db8ff',
    rays: 0.55,
    lamp: 1,
  },
  dark: {
    sun: '#5a6488',
    power: 0.1,
    sky: '#2c3042',
    ground: '#191720',
    fill: 0.42,
    flat: 0.08,
    pane: '#141b2e',
    ray: '#5a6a9a',
    rays: 0.12,
    lamp: 1.15,
  },
};

export interface StageHit {
  x: number;
  z: number;
  /** 打到牆時的高度 */
  y: number;
  side: Side | null;
}

const solidMat = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });

/** 中間亮、外圍淡掉的圓 */
function glowTexture(inner: number): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    const f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, `rgba(255,255,255,${inner})`);
    f.addColorStop(0.35, `rgba(255,255,255,${inner * 0.36})`);
    f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, 128, 128);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
/** 牆面、地板的平面：貼圖照公尺重複 */
function sheet(w: number, h: number, span: number): BufferGeometry {
  const g = new PlaneGeometry(w, h);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / span, (uv.getY(i) * h) / span);
  return g;
}

interface WallPart {
  group: Group;
  shell: MeshStandardMaterial;
  face: MeshStandardMaterial;
  trim: MeshStandardMaterial;
  things: Group;
}
interface Placed {
  item: Item;
  pose: Pose;
  group: Group;
}
interface FlameMesh {
  outer: Mesh;
  inner: Mesh;
  shift: number;
}

export class RoomStage {
  readonly view: OrbitView;
  private readonly root = new Group();
  private readonly floorPart = new Group();
  private readonly things = new Group();
  private readonly effects = new Group();
  private readonly marks = new Group();
  private readonly walls: Record<Side, WallPart>;
  private readonly sun = new DirectionalLight('#ffffff', 2);
  private readonly fill = new HemisphereLight('#ffffff', '#888888', 1.4);
  private readonly flat = new AmbientLight('#ffffff', 0.3);
  private readonly lights: PointLight[] = [];
  private lamps: { glow: Glow; light: PointLight; halo: Sprite; power: number; shift: number }[] =
    [];
  private flames: FlameMesh[] = [];
  private placed: Placed[] = [];
  private readonly shapes = new Map<string, Shape>();
  private readonly textures = new Map<string, Texture>();
  private readonly pictures = new Map<string, Texture>();
  private bitmaps: ReadonlyMap<string, ImageBitmap> = new Map();
  private readonly solid = solidMat();
  private readonly bright = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  private readonly pane = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  private readonly haloArt = glowTexture(1);
  private readonly shadeArt = glowTexture(1);
  private readonly fireOut = new MeshBasicMaterial({
    color: '#ff6a12',
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    toneMapped: false,
  });
  private readonly fireIn = new MeshBasicMaterial({
    color: '#ffe680',
    transparent: true,
    depthTest: true,
    toneMapped: false,
  });
  private readonly cone = new ConeGeometry(0.34, 1, 9).translate(0, 0.5, 0);
  private readonly ray = new MeshBasicMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
    vertexColors: true,
  });
  private readonly ring: LineSegments;
  private readonly ringBack: LineSegments;
  private doc: RoomDoc | null = null;
  private aspect = 4 / 3;
  private asMap = false;
  private shade: Mesh | null = null;
  private shadeShown = true;
  private look: Look = { ...HOME };
  private placing = false;
  private phase = 0;
  private playing: number | null = null;
  onLook: ((look: Look) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.view = createOrbitView(canvas, {
      width: 960,
      height: 720,
      fov: FOV,
      near: 0.5,
      far: 200,
      logarithmicDepth: false,
    });
    const { renderer, scene, controls } = this.view;
    /* 燈靠近白牆時不會整片爆白 */
    renderer.toneMapping = NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    controls.rotateSpeed = 0.7;
    controls.maxPolarAngle = 88 * RAD;
    controls.addEventListener('change', () => {
      if (!this.placing && !this.asMap) {
        this.look = this.readLook();
        this.onLook?.(this.look);
      }
      this.showWalls();
    });
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.radius = 2.4;
    scene.add(this.sun, this.sun.target, this.fill, this.flat);
    for (let i = 0; i < MAX_LAMPS; i++) {
      const l = new PointLight('#ffffff', 0, 6, 1.7);
      /* 最亮的那盞有影子 */
      if (i === 0) {
        l.castShadow = true;
        l.shadow.mapSize.set(512, 512);
        l.shadow.camera.near = 0.12;
        l.shadow.bias = -0.004;
        l.shadow.normalBias = 0.03;
        l.shadow.radius = 3;
      }
      this.lights.push(l);
      scene.add(l);
    }
    const wall = (): WallPart => {
      const part: WallPart = {
        group: new Group(),
        shell: new MeshStandardMaterial({ roughness: 0.95 }),
        face: new MeshStandardMaterial({ roughness: 0.92 }),
        trim: new MeshStandardMaterial({ roughness: 0.8 }),
        things: new Group(),
      };
      this.root.add(part.group);
      return part;
    };
    this.walls = { n: wall(), s: wall(), w: wall(), e: wall() };
    const lines = (color: string, order: number) => {
      const l = new LineSegments(
        new Geometry(),
        new LineBasicMaterial({ color, depthTest: false, transparent: true }),
      );
      l.renderOrder = order;
      l.frustumCulled = false;
      l.visible = false;
      return l;
    };
    this.ringBack = lines('#000000', 30);
    this.ring = lines('#ffffff', 31);
    this.marks.add(this.ringBack, this.ring);
    this.root.add(this.floorPart, this.things, this.effects, this.marks);
    scene.add(this.root);
    this.view.onFrame((dt) => this.tick(dt));
  }

  /* ---------- 文件 → 畫面 ---------- */

  update(d: RoomDoc, bitmaps: ReadonlyMap<string, ImageBitmap> = this.bitmaps): void {
    const old = this.doc;
    const moved = <K extends keyof RoomDoc>(...keys: K[]) =>
      !old || keys.some((k) => old[k] !== d[k]);
    const fresh = bitmaps !== this.bitmaps;
    this.bitmaps = bitmaps;
    this.doc = d;
    const size = moved('w', 'd', 'h');
    if (
      size ||
      moved(
        'floor',
        'floorA',
        'floorB',
        'wall',
        'wallA',
        'wallB',
        'skirt',
        'trim',
        'edge',
        'base',
        'cut',
      )
    )
      this.buildRoom(d);
    if (size || fresh || moved('items')) {
      this.placeItems(d);
      if (this.asMap) this.hideHung();
    }
    if (size || moved('time', 'sun', 'lamps', 'halo', 'rays', 'items')) this.lightUp(d);
    if (size) {
      if (this.asMap) this.aimMap();
      else this.aim(this.look);
    } else if (this.asMap && moved('mapUnit', 'mapWalls')) this.aimMap();
    this.showWalls();
    this.view.renderer.shadowMap.needsUpdate = true;
    this.view.invalidate();
  }

  private texture(kind: Floor | Wall, a: string, b: string): Texture {
    const key = `${kind}|${a}|${b}`;
    const had = this.textures.get(key);
    if (had) return had;
    /* 拉顏色時會一直換，留最近用的幾張 */
    if (this.textures.size > 12)
      for (const [k, t] of [...this.textures].slice(0, 6)) {
        t.dispose();
        this.textures.delete(k);
      }
    const t = new CanvasTexture(surfaceCanvas(kind, a, b));
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    this.textures.set(key, t);
    return t;
  }

  private buildRoom(d: RoomDoc): void {
    const W = d.w + THICK * 2;
    const D = d.d + THICK * 2;
    const base = d.base / 100;
    const clear = (g: Group) => {
      for (const c of [...g.children]) {
        g.remove(c);
        if (c instanceof Mesh) c.geometry.dispose();
      }
    };
    for (const c of this.floorPart.children)
      if (c instanceof Mesh) (c.material as MeshStandardMaterial).dispose();
    clear(this.floorPart);
    const slab = new Mesh(
      new BoxGeometry(W, base, D),
      new MeshStandardMaterial({ color: d.edge, roughness: 0.95 }),
    );
    slab.position.y = -base / 2 - 0.002;
    slab.receiveShadow = true;
    const floor = new Mesh(
      sheet(d.w, d.d, SPAN[d.floor]),
      new MeshStandardMaterial({
        map: this.texture(d.floor, d.floorA, d.floorB),
        roughness: d.floor === 'marble' || d.floor === 'checker' ? 0.45 : 0.85,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    const shade = new Mesh(
      new PlaneGeometry(W * 1.75, D * 1.75),
      new MeshBasicMaterial({
        map: this.shadeArt,
        color: '#000000',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    shade.name = 'shade';
    shade.visible = this.shadeShown;
    this.shade = shade;
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = -base - 0.01;
    shade.renderOrder = -1;
    this.floorPart.add(slab, floor, shade);

    const map = this.texture(d.wall, d.wallA, d.wallB);
    for (const side of SIDES) {
      const p = this.walls[side];
      p.group.remove(p.things);
      clear(p.group);
      p.group.add(p.things);
      const along = side === 'n' || side === 's';
      const long = along ? d.w : d.d;
      const [ox, oz] = OUT[side];
      const place = (m: Object3D, inward: number, y: number) => {
        m.position.set(ox * (d.w / 2 - inward), y, oz * (d.d / 2 - inward));
        m.rotation.y =
          side === 'n' ? 0 : side === 's' ? Math.PI : side === 'w' ? Math.PI / 2 : -Math.PI / 2;
        p.group.add(m);
      };
      p.shell.color.set(d.edge);
      p.trim.color.set(d.trim);
      p.face.map = map;
      p.face.needsUpdate = true;
      const glass = d.cut === 'glass';
      for (const m of [p.shell, p.face, p.trim]) {
        m.transparent = glass;
        m.opacity = 1;
        m.depthWrite = true;
        m.needsUpdate = true;
      }
      place(
        new Mesh(new BoxGeometry(along ? long + THICK * 2 : long, d.h, THICK), p.shell),
        -THICK / 2,
        d.h / 2,
      );
      const face = new Mesh(sheet(long, d.h, SPAN[d.wall]), p.face);
      face.receiveShadow = true;
      place(face, 0.003, d.h / 2);
      const strip = (h: number, t: number, y: number) => {
        const m = new Mesh(new BoxGeometry(long, h, t), p.trim);
        m.receiveShadow = true;
        place(m, t / 2 + 0.003, y + h / 2);
      };
      const skirt = Math.min(d.h, d.skirt / 100);
      strip(0.09, 0.03, 0);
      strip(0.06, 0.035, d.h - 0.06);
      if (skirt > 0.12) {
        strip(skirt, 0.016, 0);
        strip(0.045, 0.036, skirt);
        const n = Math.max(1, Math.round(long / 0.6));
        for (let i = 0; i <= n; i++) {
          const m = new Mesh(new BoxGeometry(0.05, skirt, 0.026), p.trim);
          m.receiveShadow = true;
          place(m, 0.016, skirt / 2);
          m.position[along ? 'x' : 'z'] = (i / n - 0.5) * (long - 0.05);
        }
      }
    }
  }

  private shape(kind: PieceKind, color: string): Shape {
    const key = `${kind}|${color}`;
    let s = this.shapes.get(key);
    if (!s) {
      s = pieceShape(kind, color);
      this.shapes.set(key, s);
    }
    return s;
  }
  private picture(id: string): Texture | null {
    const had = this.pictures.get(id);
    if (had) return had;
    const b = this.bitmaps.get(id);
    if (!b) return null;
    /* 畫布的上下方向和 WebGL 一致，不用管 ImageBitmap 的翻轉 */
    const c = document.createElement('canvas');
    c.width = b.width;
    c.height = b.height;
    c.getContext('2d')?.drawImage(b, 0, 0);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    this.pictures.set(id, t);
    return t;
  }

  private placeItems(d: RoomDoc): void {
    const empty = (g: Group) => {
      g.traverse((o) => {
        /* 立體是共用的，只有放圖的那片要丟 */
        if (o instanceof Mesh && o.userData.own) {
          o.geometry.dispose();
          (o.material as MeshStandardMaterial).dispose();
        }
      });
      g.clear();
    };
    empty(this.things);
    for (const s of SIDES) empty(this.walls[s].things);
    const used = new Set<string>();
    this.flames = [];
    this.placed = d.items.map((item) => {
      const p = pieceOf(item.kind);
      const pose = poseOf(item, d);
      const g = new Group();
      g.position.set(pose.x, pose.y, pose.z);
      g.rotation.y = pose.turn;
      g.scale.setScalar(pose.scale);
      g.userData.item = item.id;
      const shape = this.shape(item.kind, item.color);
      used.add(`${item.kind}|${item.color}`);
      if (shape.solid) {
        const m = new Mesh(shape.solid, this.solid);
        m.castShadow = p.wall === undefined || p.d > 0.2;
        m.receiveShadow = true;
        g.add(m);
      }
      if (shape.glow) g.add(new Mesh(shape.glow, p.pane ? this.pane : this.bright));
      const pic = item.image && p.picture ? this.picture(item.image.id) : null;
      if (pic && p.picture) {
        const box = p.picture;
        const c = pic.image as HTMLCanvasElement;
        const k = Math.min(box.w / c.width, box.h / c.height);
        const m = new Mesh(
          new PlaneGeometry(c.width * k, c.height * k),
          new MeshStandardMaterial({
            map: pic,
            transparent: true,
            alphaTest: 0.35,
            roughness: 0.8,
            side: DoubleSide,
          }),
        );
        m.userData.own = true;
        m.castShadow = item.kind === 'standee';
        m.receiveShadow = true;
        if (box.flat) {
          m.rotation.x = -Math.PI / 2;
          m.position.set(0, box.y, box.z);
        } else
          m.position.set(0, box.y + (item.kind === 'standee' ? c.height * k : box.h) / 2, box.z);
        g.add(m);
      }
      for (const [i, f] of (p.flames ?? []).entries()) {
        const outer = new Mesh(this.cone, this.fireOut);
        const inner = new Mesh(this.cone, this.fireIn);
        for (const m of [outer, inner]) {
          m.position.set(f.x, f.y, f.z);
          m.userData.size = m === inner ? f.size * 0.76 : f.size * 1.3;
          m.renderOrder = m === inner ? 7 : 6;
          m.userData.effect = true;
          g.add(m);
        }
        this.flames.push({ outer, inner, shift: (item.x * 7.3 + item.z * 3.1 + i * 0.37) % 1 });
      }
      (pose.side ? this.walls[pose.side].things : this.things).add(g);
      return { item, pose, group: g };
    });
    if (this.shapes.size > 260)
      for (const [k, s] of this.shapes)
        if (!used.has(k)) {
          s.solid?.dispose();
          s.glow?.dispose();
          this.shapes.delete(k);
        }
  }

  private lightUp(d: RoomDoc): void {
    const day = DAYLIGHT[d.time];
    this.sun.color.set(day.sun);
    this.sun.intensity = day.power;
    const a = d.sun * RAD;
    const reach = Math.hypot(d.w, d.d, d.h);
    this.sun.position.set(Math.sin(a), 1.35, Math.cos(a)).multiplyScalar(reach);
    this.sun.target.position.set(0, 0.4, 0);
    const c = this.sun.shadow.camera;
    const half = reach * 0.62;
    Object.assign(c, {
      left: -half,
      right: half,
      top: half,
      bottom: -half,
      near: 0.1,
      far: reach * 3.4,
    });
    c.updateProjectionMatrix();
    this.fill.color.set(day.sky);
    this.fill.groundColor.set(day.ground);
    this.fill.intensity = day.fill;
    this.flat.intensity = day.flat;
    this.pane.color.set(day.pane);

    for (const o of [...this.effects.children]) {
      this.effects.remove(o);
      if (o instanceof Mesh) o.geometry.dispose();
      if (o instanceof Sprite) o.material.dispose();
    }
    /* 燈：亮的排前面，超過的只留光暈 */
    const glows = this.placed
      .flatMap((p) => {
        const glow = pieceOf(p.item.kind).glow;
        return glow ? [{ p, glow }] : [];
      })
      .sort((x, y) => y.glow.power * y.p.pose.scale - x.glow.power * x.p.pose.scale);
    const lamp = (d.lamps / 100) * day.lamp;
    for (const l of this.lights) l.intensity = 0;
    this.lamps = [];
    const at = new Vector3();
    glows.forEach(({ p, glow }, i) => {
      p.group.updateMatrix();
      at.set(...glow.at).applyMatrix4(p.group.matrix);
      const own = pieceOf(p.item.kind);
      /* 火照火的顏色，其他有自己顏色的（水晶、傳送門、魔法陣）跟著東西的顏色 */
      const color = glow.fire || glow.color !== own.color ? glow.color : p.item.color;
      const halo = new Sprite(
        new SpriteMaterial({
          map: this.haloArt,
          color,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
          opacity: 0.55 * (d.halo / 100) * Math.min(1, lamp),
        }),
      );
      halo.position.copy(at);
      halo.scale.setScalar((0.55 + glow.power * 0.075) * p.pose.scale);
      halo.renderOrder = 5;
      this.effects.add(halo);
      const light = this.lights[i];
      if (!light) return;
      light.color.set(color);
      light.position.copy(at);
      light.distance = glow.range * p.pose.scale * 1.25;
      const power = glow.power * lamp * p.pose.scale * 1.35;
      light.intensity = power;
      this.lamps.push({ glow, light, halo, power, shift: (p.item.x * 5.1 + p.item.z * 9.7) % 1 });
    });
    if (d.rays > 0) this.castRays(d, day);
    this.applyPhase();
  }

  /** 從窗戶照進來的光：地上一塊亮的，和從窗到地的一束 */
  private castRays(d: RoomDoc, day: Daylight): void {
    const pos: number[] = [];
    const col: number[] = [];
    const c = new Color(day.ray);
    const quad = (pts: readonly (readonly [Vector3, number])[]) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const [v, k] = pts[i];
        pos.push(v.x, v.y, v.z);
        col.push(c.r * k, c.g * k, c.b * k);
      }
    };
    const strong = (d.rays / 100) * day.rays;
    for (const { item, pose } of this.placed) {
      const p = pieceOf(item.kind);
      if (!p.pane || !pose.side) continue;
      const [ox, oz] = OUT[pose.side];
      const inward = new Vector3(-ox, 0, -oz);
      const right = new Vector3(-oz, 0, ox);
      const half = (Math.min(p.w, 1.6) * pose.scale) / 2.3;
      const low = pose.y + p.h * pose.scale * 0.16;
      const high = pose.y + p.h * pose.scale * 0.94;
      const depth = pose.side === 'n' || pose.side === 's' ? d.d : d.w;
      const start = new Vector3(pose.x, 0, pose.z);
      /* 光斜著進來：高的地方照得遠，也往旁邊偏一點 */
      const land = (y: number, s: number) => {
        const far = Math.min(depth - 0.05, y * 1.05 + 0.12);
        return start
          .clone()
          .addScaledVector(inward, far)
          .addScaledVector(right, s * half + far * 0.22)
          .setY(0.026);
      };
      const hole = (y: number, s: number) =>
        start
          .clone()
          .addScaledVector(inward, 0.06)
          .addScaledVector(right, s * half)
          .setY(y);
      const [a, b, e, f] = [land(low, -1), land(low, 1), land(high, 1), land(high, -1)];
      for (const v of [a, b, e, f]) {
        v.x = Math.min(d.w / 2, Math.max(-d.w / 2, v.x));
        v.z = Math.min(d.d / 2, Math.max(-d.d / 2, v.z));
      }
      const [h0, h1, h2, h3] = [hole(low, -1), hole(low, 1), hole(high, 1), hole(high, -1)];
      const spotK = 0.18 * strong;
      quad([
        [a, spotK],
        [b, spotK],
        [e, spotK * 0.8],
        [f, spotK * 0.8],
      ]);
      const s = 0.07 * strong;
      quad([
        [h0, s],
        [h1, s],
        [b, 0],
        [a, 0],
      ]);
      quad([
        [h3, s],
        [h2, s],
        [e, 0],
        [f, 0],
      ]);
      quad([
        [h0, s],
        [h3, s],
        [f, 0],
        [a, 0],
      ]);
      quad([
        [h1, s],
        [h2, s],
        [e, 0],
        [b, 0],
      ]);
    }
    if (!pos.length) return;
    const g = new Geometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    const m = new Mesh(g, this.ray);
    m.renderOrder = 4;
    m.name = 'rays';
    this.effects.add(m);
  }

  /** 照鏡頭的方向決定四面牆各露出多少 */
  private showWalls(): void {
    const d = this.doc;
    if (!d) return;
    const { camera, controls } = this.view;
    const dir = camera.position.clone().sub(controls.target).normalize();
    for (const side of SIDES) {
      const p = this.walls[side];
      const shown =
        this.asMap || d.cut === 'all' ? 1 : wallShown(dir.x * OUT[side][0] + dir.z * OUT[side][1]);
      if (d.cut === 'glass') {
        p.group.visible = true;
        p.group.scale.y = 1;
        for (const m of [p.shell, p.face, p.trim]) {
          m.opacity = 0.1 + 0.9 * shown;
          m.depthWrite = shown > 0.5;
        }
        p.things.visible = shown > 0.5;
      } else {
        const f = Math.max(d.cut === 'low' ? LOW : 0, shown);
        p.group.visible = f > 0.004;
        p.group.scale.y = Math.max(0.004, f);
        p.things.visible = shown > 0.3;
      }
      if (this.asMap) p.group.visible = d.mapWalls;
    }
  }

  /* ---------- 鏡頭 ---------- */

  private fitTo(): { distance: number; y: number } {
    const d = this.doc;
    if (!d) return { distance: 16, y: 1 };
    const W = d.w + THICK * 2;
    const D = d.d + THICK * 2;
    const round = Math.hypot(W, D);
    const p = HOME.pitch * RAD;
    /* 轉一圈都裝得下：左右看對角線，上下看地板的斜面加牆高 */
    const high = round * Math.sin(p) + (d.h + d.base / 100) * Math.cos(p);
    const t = Math.tan((FOV * RAD) / 2);
    const need = Math.max(high / 2, round / 2 / this.aspect);
    return { distance: (need / t) * 1.02 + round * 0.32, y: d.h * 0.42 - d.base / 200 };
  }
  private readLook(): Look {
    const { camera, controls } = this.view;
    const v = camera.position.clone().sub(controls.target);
    const dist = v.length() || 1;
    const f = this.fitTo();
    return {
      yaw: (((Math.atan2(v.x, v.z) / RAD) % 360) + 360) % 360,
      pitch: Math.asin(Math.min(1, Math.max(-1, v.y / dist))) / RAD,
      zoom: f.distance / dist,
      x: controls.target.x,
      y: controls.target.y - f.y,
      z: controls.target.z,
    };
  }
  private aim(look: Look): void {
    const { camera, controls } = this.view;
    const f = this.fitTo();
    const dist = f.distance / look.zoom;
    this.placing = true;
    controls.enableDamping = false;
    controls.update();
    controls.minDistance = 0;
    controls.maxDistance = Infinity;
    camera.fov = FOV;
    camera.near = 0.3;
    camera.far = f.distance * 4 + 40;
    controls.target.set(look.x, f.y + look.y, look.z);
    const a = look.yaw * RAD;
    const b = Math.min(88, Math.max(3, look.pitch)) * RAD;
    camera.position
      .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
      .multiplyScalar(dist)
      .add(controls.target);
    camera.updateProjectionMatrix();
    controls.update();
    controls.minDistance = f.distance / 9;
    controls.maxDistance = f.distance * 2.2;
    controls.enableDamping = true;
    this.placing = false;
    this.showWalls();
    this.view.invalidate();
  }
  setLook(look: Look): void {
    this.look = { ...look };
    if (!this.asMap) this.aim(this.look);
  }
  getLook(): Look {
    return this.look;
  }
  resize(width: number, height: number): void {
    const changed = Math.abs(this.aspect - width / height) > 1e-3;
    this.view.setSize(width, height);
    this.aspect = width / height;
    if (!changed) return;
    if (this.asMap) this.aimMap();
    else this.aim(this.look);
  }
  setMap(on: boolean): void {
    if (this.asMap === on) return;
    this.asMap = on;
    this.view.controls.enabled = !on;
    /* 從上面看時，吊燈和光暈會蓋住地板 */
    this.effects.visible = !on;
    this.shadeShown = !on;
    if (this.shade) this.shade.visible = !on;
    this.hideHung();
    if (on) this.aimMap();
    else this.aim(this.look);
  }
  private hideHung(): void {
    for (const p of this.placed) p.group.visible = !this.asMap || !pieceOf(p.item.kind).hang;
  }
  private aimMap(): void {
    const d = this.doc;
    if (!d) return;
    const { camera, controls } = this.view;
    this.placing = true;
    controls.enableDamping = false;
    controls.minDistance = 0;
    controls.maxDistance = Infinity;
    controls.update();
    camera.fov = MAP_FOV;
    const { cols, rows, margin } = mapGrid(d);
    const tall = d.mapUnit * (rows + margin * 2);
    const x = (cols * d.mapUnit - d.w) / 2;
    const z = (rows * d.mapUnit - d.d) / 2;
    const dist = tall / 2 / Math.tan((MAP_FOV * RAD) / 2);
    camera.near = dist - 20;
    camera.far = dist + 20;
    controls.target.set(x, 0, z);
    camera.position.set(x, dist, z + 0.001);
    camera.updateProjectionMatrix();
    controls.update();
    this.placing = false;
    this.showWalls();
    this.view.invalidate();
  }

  /* ---------- 火光 ---------- */

  setPhase(p: number): void {
    this.phase = ((p % 1) + 1) % 1;
    this.applyPhase();
    this.view.invalidate();
  }
  private applyPhase(): void {
    /* 每秒閃幾次換成一輪的整數次，頭尾才接得起來 */
    const s = this.doc?.seconds ?? 8;
    const wave = (perSecond: number, shift: number) =>
      Math.sin((this.phase * Math.max(1, Math.round(s * perSecond)) + shift) * Math.PI * 2);
    for (const f of this.flames) {
      const a = wave(1.4, f.shift) * 0.1 + wave(2.3, f.shift * 3) * 0.07;
      const b = wave(1.9, f.shift + 0.3) * 0.09;
      const o = f.outer.userData.size as number;
      const i = f.inner.userData.size as number;
      f.outer.scale.set(o * (0.8 - a * 0.5), o * (1 + a), o * (0.8 - a * 0.5));
      f.outer.rotation.z = b;
      f.inner.scale.set(i * 0.92, i * (1 + a * 1.4), i * 0.92);
      f.inner.rotation.z = b * 0.7;
    }
    const halo = 0.55 * ((this.doc?.halo ?? 0) / 100);
    for (const l of this.lamps) {
      const k = l.glow.fire
        ? 1 +
          wave(1.4, l.shift) * 0.07 +
          wave(2.3, l.shift * 3) * 0.06 +
          wave(3.7, l.shift * 5) * 0.03
        : 1;
      l.light.intensity = l.power * k;
      l.halo.material.opacity = halo * Math.min(1, l.power / (l.glow.power || 1)) * k;
    }
  }
  play(seconds: number | null): void {
    this.playing = seconds;
    this.view.invalidate();
  }
  /** 有沒有會動的東西（沒有火就不用一直重畫） */
  get lively(): boolean {
    return this.flames.length > 0 || this.lamps.some((l) => l.glow.fire);
  }
  private tick(dt: number): boolean {
    if (!this.playing || !this.lively) return false;
    this.phase = (this.phase + dt / this.playing) % 1;
    this.applyPhase();
    return true;
  }

  /* ---------- 點選 ---------- */

  private aimRay(clientX: number, clientY: number): Raycaster {
    const r = this.view.canvas.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(
      new Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2),
      this.view.camera,
    );
    return ray;
  }
  /** 打到地板的哪裡；wall＝true 時先看看得到的牆 */
  pick(clientX: number, clientY: number, wall = false): StageHit | null {
    const d = this.doc;
    if (!d) return null;
    const { ray } = this.aimRay(clientX, clientY);
    if (wall) {
      let best: { t: number; hit: StageHit } | null = null;
      for (const side of SIDES) {
        if (!this.walls[side].things.visible || !this.walls[side].group.visible) continue;
        const [ox, oz] = OUT[side];
        const speed = ray.direction.x * ox + ray.direction.z * oz;
        const t =
          (Math.abs(ox) * (d.w / 2) +
            Math.abs(oz) * (d.d / 2) -
            (ray.origin.x * ox + ray.origin.z * oz)) /
          speed;
        if (!(speed > 1e-5) || t < 0) continue;
        const p = ray.at(t, new Vector3());
        if (
          p.y < 0 ||
          p.y > d.h ||
          Math.abs(p.x) > d.w / 2 + 0.01 ||
          Math.abs(p.z) > d.d / 2 + 0.01
        )
          continue;
        if (!best || t < best.t) best = { t, hit: { x: p.x, y: p.y, z: p.z, side } };
      }
      if (best) return best.hit;
    }
    if (ray.direction.y > -1e-4) return null;
    const p = ray.at(-ray.origin.y / ray.direction.y, new Vector3());
    if (Math.abs(p.x) > d.w / 2 + 0.6 || Math.abs(p.z) > d.d / 2 + 0.6) return null;
    const x = Math.min(d.w / 2, Math.max(-d.w / 2, p.x));
    const z = Math.min(d.d / 2, Math.max(-d.d / 2, p.z));
    return { x, y: 0, z, side: wall ? nearestSide(x, z, d) : null };
  }
  /** 在離地 y 的平面上打到哪裡（搬桌上的東西時用） */
  pickAt(clientX: number, clientY: number, y: number): { x: number; z: number } | null {
    const { ray } = this.aimRay(clientX, clientY);
    if (ray.direction.y > -1e-4) return null;
    const p = ray.at((y - ray.origin.y) / ray.direction.y, new Vector3());
    return { x: p.x, z: p.z };
  }
  /** 點到哪一個東西 */
  pickItem(clientX: number, clientY: number): string | null {
    const from = this.aimRay(clientX, clientY);
    const groups: Object3D[] = [this.things];
    for (const s of SIDES)
      if (this.walls[s].things.visible && this.walls[s].group.visible)
        groups.push(this.walls[s].things);
    for (const hit of from.intersectObjects(groups, true)) {
      let o: Object3D | null = hit.object;
      while (o) {
        if (o.userData.item) return o.userData.item as string;
        o = o.parent;
      }
    }
    return null;
  }
  private ringFor: string | null = null;
  setRing(id: string | null): void {
    this.ringFor = id;
    const p = id && !this.asMap ? this.placed.find((v) => v.item.id === id) : undefined;
    this.ring.visible = !!p;
    this.ringBack.visible = !!p;
    if (p) {
      const s = pieceOf(p.item.kind);
      const k = p.pose.scale;
      const [w, h, d] = [(s.w * k) / 2 + 0.04, s.h * k, s.d * k];
      const wall = p.pose.side !== null;
      const [z0, z1] = wall ? [0.02, d] : [-d / 2 - 0.04, d / 2 + 0.04];
      const pts: number[] = [];
      const line = (a: readonly number[], b: readonly number[]) => pts.push(...a, ...b);
      /* 八個角各三段短線，看得出大小又不擋住東西 */
      const tick = 0.22;
      for (const x of [-w, w])
        for (const y of [0.01, h])
          for (const z of [z0, z1]) {
            line([x, y, z], [x * (1 - tick), y, z]);
            line([x, y, z], [x, y + (h / 2 - y) * tick * 1.4, z]);
            line([x, y, z], [x, y, z + ((z0 + z1) / 2 - z) * tick * 1.4]);
          }
      for (const [l, off] of [
        [this.ring, 0],
        [this.ringBack, 0.008],
      ] as const) {
        l.geometry.dispose();
        l.geometry = new Geometry();
        l.geometry.setAttribute('position', new Float32BufferAttribute(pts, 3));
        l.position.set(p.pose.x + off, p.pose.y - off, p.pose.z + off);
        l.rotation.y = p.pose.turn;
      }
    }
    this.view.invalidate();
  }

  /* ---------- 輸出 ---------- */

  private kept: {
    width: number;
    height: number;
    phase: number;
    playing: number | null;
    map: boolean;
    ring: string | null;
  } | null = null;
  beginShots(): void {
    this.kept = {
      ...this.view.size,
      phase: this.phase,
      playing: this.playing,
      map: this.asMap,
      ring: this.ringFor,
    };
    this.playing = null;
    this.view.stop();
    this.setRing(null);
  }
  endShots(): void {
    const k = this.kept;
    if (!k) return;
    this.kept = null;
    this.setMap(k.map);
    this.resize(k.width, k.height);
    if (k.map) this.aimMap();
    else this.aim(this.look);
    this.playing = k.playing;
    this.setPhase(k.phase);
    this.setRing(k.ring);
    this.view.start();
  }
  /** 畫一張到 ctx（底色由呼叫端先鋪）；turn 是比現在的角度多轉幾度 */
  shoot(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    width: number,
    height: number,
    phase: number,
    turn = 0,
  ): void {
    this.setMap(false);
    /* 小圖先畫大一倍再縮，邊緣比較細緻 */
    const k = Math.max(width, height) <= 1400 ? 2 : 1;
    this.resize(width * k, height * k);
    this.aim({ ...this.look, yaw: this.look.yaw + turn });
    this.setPhase(phase);
    this.drawTo(ctx, width, height);
  }
  shootMap(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    width: number,
    height: number,
  ): void {
    this.setMap(true);
    const k = Math.max(width, height) <= 2048 ? 2 : 1;
    this.resize(width * k, height * k);
    this.aimMap();
    this.drawTo(ctx, width, height);
  }
  private drawTo(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    width: number,
    height: number,
  ): void {
    this.view.render();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.view.canvas, 0, 0, width, height);
    ctx.restore();
  }

  /** 3D 檔：地板、現在看得到的牆、家具（沒有光暈與窗光） */
  async glb(): Promise<Uint8Array> {
    const hidden: Object3D[] = [];
    const hide = (o: Object3D) => {
      if (!o.visible) return;
      o.visible = false;
      hidden.push(o);
    };
    hide(this.effects);
    hide(this.marks);
    this.floorPart.traverse((o) => {
      if (o.name === 'shade') hide(o);
    });
    try {
      return await exportGlb(this.root);
    } finally {
      for (const o of hidden) o.visible = true;
    }
  }

  dispose(): void {
    this.onLook = null;
    for (const s of this.shapes.values()) {
      s.solid?.dispose();
      s.glow?.dispose();
    }
    for (const t of [...this.textures.values(), ...this.pictures.values()]) t.dispose();
    this.haloArt.dispose();
    this.shadeArt.dispose();
    disposeObject(this.root);
    this.view.dispose();
  }
}

/** 畫面後面的底色跟著時間變 */
export function skyColor(d: Pick<RoomDoc, 'time' | 'sky'>): string {
  const k = { day: 0, dusk: -0.18, night: -0.72, dark: -0.86 }[d.time];
  return k ? tone(d.sky, k) : d.sky;
}

/**
 * 3D 畫面：杯子、每一層、配料、桌面與光線。React 只呼叫這裡的方法。
 *
 * 一格畫兩次：先把不透光的東西畫進一張有深度的圖（果凍要看穿進去），再畫到畫面上。
 * update(doc) 只重做有變的部分；配料的形狀照設定記住，搬動時只換位置。
 */
import {
  BackSide,
  type BufferGeometry,
  Color,
  CubeCamera,
  DepthTexture,
  DirectionalLight,
  Group,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  type Object3D,
  OrthographicCamera,
  PCFShadowMap,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  Sphere,
  SphereGeometry,
  Texture,
  UnsignedIntType,
  Vector2,
  Vector3,
  WebGLCubeRenderTarget,
  WebGLRenderTarget,
} from 'three';
import { createOrbitView, exportGlb, type OrbitView } from '@/core/three';
import { backdropCanvas } from './backdrop';
import { type CupShape, cupShape } from './cups';
import { bitParts, cupParts, layerShell, solidLayer } from './filling';
import { formKey, makeForm, type Pictures } from './kitchen';
import {
  type Ball,
  type Bed,
  bedOf,
  findSpot,
  type Level,
  levels,
  type Placed,
  settle,
} from './layout';
import { LIGHT } from './light';
import {
  BALLS,
  food,
  type GlassLook,
  glass,
  type LiquidLook,
  liquid,
  type Room,
  type Scene2,
  shade,
  shared,
} from './materials';
import type { Layer, ParfaitDoc, Recipe, Top } from './model';
import { type Form, type Part, rgb } from './mold';
import { layerBody, toppingOf } from './pantry';
import {
  Heights,
  markParts,
  rimParts,
  signParts,
  spoonParts,
  sprinkleParts,
  syrupParts,
  tableTexture,
  underParts,
} from './props';

const RAD = Math.PI / 180;
const FOV = 20;
/** 每一層、每個配料在畫面上的位置（0～1，y 往下）；edge 是那一層的右緣 */
export interface Callouts {
  layers: { id: string; x: number; y: number; edge: number }[];
  tops: { id: string; x: number; y: number }[];
}
export interface Look {
  yaw: number;
  pitch: number;
  zoom: number;
}
export const HOME: Look = { yaw: 0, pitch: 9, zoom: 1 };
export type View3 = Pick<
  ParfaitDoc,
  | 'lamp'
  | 'lampTurn'
  | 'power'
  | 'table'
  | 'back'
  | 'back1'
  | 'back2'
  | 'shadow'
  | 'under'
  | 'spoon'
  | 'sign'
>;

const LIQUID: Record<string, Omit<LiquidLook, 'color' | 'color2'>> = {
  jelly: { blend: 1, dense: 0.2, cloud: 0.05, bubbles: 0.03, glitter: 0 },
  sauce: { blend: 1, dense: 0.42, cloud: 0.16, bubbles: 0, glitter: 0 },
  soda: { blend: 1, dense: 0.11, cloud: 0, bubbles: 0.5, glitter: 0 },
  galaxy: { blend: 1, dense: 0.34, cloud: 0.12, bubbles: 0, glitter: 0.7 },
};

interface Item {
  group: Group;
  placed: Placed;
  materials: Material[];
}
interface LayerNode {
  key: string;
  group: Group;
  layer: Layer;
  under: Level | null;
  level: Level;
}
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);

export class ParfaitStage {
  readonly view: OrbitView;
  private readonly root = new Group();
  private readonly solids = new Group();
  private readonly tops = new Group();
  private readonly clears = new Group();
  private readonly cupGlass = new Group();
  private readonly desk = new Group();
  private readonly backScene = new Scene();
  private readonly backCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly backQuad: Mesh;
  private readonly sun = new DirectionalLight();
  private readonly shadeMesh: Mesh;
  private readonly shadeMat = shade();
  private readonly table: Mesh;
  private readonly cast2 = new Mesh(
    new PlaneGeometry(60, 60, 6, 6),
    new ShadowMaterial({ opacity: 0.15, depthWrite: false }),
  );
  private readonly mirrorPlane: Mesh;
  private readonly common = shared();
  private readonly room: Room = { uRoom: { value: null }, uPower: { value: 1 } };
  private readonly inner: Scene2 = {
    uScene: { value: null },
    uDepth: { value: null },
    uSize: { value: new Vector2(2, 2) },
    uNear: { value: 1 },
    uFar: { value: 200 },
    uTime: { value: 0 },
    uBlind: { value: 0 },
    uBehind: { value: new Color() },
  };
  private readonly look3: GlassLook;
  private readonly cube = new WebGLCubeRenderTarget(256, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  });
  private readonly pmrem: PMREMGenerator;
  private envMap: WebGLRenderTarget | null = null;
  private target: WebGLRenderTarget;

  private readonly forms = new Map<string, Form>();
  private readonly layerNodes: LayerNode[] = [];
  private items: Item[] = [];
  private placed: Placed[] = [];
  private seen: Record<string, string> = {};
  private recipe: Recipe | null = null;
  private cup: CupShape = cupShape('tulip');
  private bed: Bed | null = null;
  private lookNow: Look = { ...HOME };
  private aspect = 3 / 4;
  private box = { low: 0, high: 14, wide: 4 };
  private build: number | null = null;
  private placing = false;
  private hasBack = false;
  private mirrored = false;
  private spin = 0;
  private phase = 0;
  private fonts = 0;
  onLook: ((l: Look) => void) | null = null;
  pictures: Pictures = () => null;

  constructor(canvas: HTMLCanvasElement) {
    this.view = createOrbitView(canvas, {
      width: 600,
      height: 800,
      fov: FOV,
      near: 4,
      far: 260,
      logarithmicDepth: false,
      draw: () => this.draw(),
    });
    const { renderer, scene, controls, camera } = this.view;
    this.inner.uNear.value = camera.near;
    this.inner.uFar.value = camera.far;
    renderer.toneMapping = NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    renderer.localClippingEnabled = true;
    controls.enablePan = false;
    controls.rotateSpeed = 0.7;
    controls.maxPolarAngle = 92 * RAD;
    controls.minPolarAngle = 14 * RAD;
    controls.addEventListener('change', () => {
      if (this.placing) return;
      this.lookNow = this.readLook();
      this.onLook?.(this.lookNow);
    });
    this.look3 = {
      ...this.room,
      uEdge: { value: new Color() },
      uTint: { value: new Color() },
      uTinted: { value: 0 },
    };
    this.pmrem = new PMREMGenerator(renderer);
    this.target = this.makeTarget(2, 2);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, {
      left: -14,
      right: 14,
      top: 16,
      bottom: -16,
      near: 1,
      far: 90,
    });
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.radius = 4;
    scene.add(this.sun, this.sun.target);

    this.backQuad = new Mesh(
      new PlaneGeometry(2, 2),
      new MeshBasicMaterial({ toneMapped: false, depthTest: false, depthWrite: false }),
    );
    this.backScene.add(this.backQuad);

    this.shadeMesh = new Mesh(new PlaneGeometry(64, 64, 6, 6), this.shadeMat);
    this.shadeMesh.rotation.x = -Math.PI / 2;
    this.shadeMesh.renderOrder = -1;
    this.table = new Mesh(
      new PlaneGeometry(150, 150, 10, 10),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          map: { value: null },
          uRepeat: { value: 1 },
          uLight: { value: new Color('#ffffff') },
          uFade: { value: 34 },
        },
        vertexShader: `varying vec2 vQ; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vQ = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }`,
        fragmentShader: `uniform sampler2D map; uniform float uRepeat, uFade; uniform vec3 uLight; varying vec2 vQ;
void main(){ vec2 uv = vQ / uRepeat + .5; vec4 c = texture2D(map, uv); float r = length(vQ);
  float near = 1. - smoothstep(4., uFade, r) * .18; gl_FragColor = vec4(c.rgb * uLight * near, c.a * (1. - smoothstep(uFade * .5, uFade, r)));
  #include <colorspace_fragment>
}`,
      }),
    );
    this.table.rotation.x = -Math.PI / 2;
    this.table.renderOrder = -3;
    this.mirrorPlane = new Mesh(
      new PlaneGeometry(2, 2),
      new MeshBasicMaterial({
        transparent: true,
        toneMapped: false,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.root.add(this.solids, this.tops, this.clears, this.cupGlass);
    this.cast2.rotation.x = -Math.PI / 2;
    this.cast2.receiveShadow = true;
    this.cast2.renderOrder = -2;
    this.desk.add(this.table, this.cast2, this.shadeMesh);
    scene.add(this.root, this.desk);
  }

  private makeTarget(w: number, h: number): WebGLRenderTarget {
    const depth = new DepthTexture(w, h, UnsignedIntType);
    const t = new WebGLRenderTarget(w, h, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthTexture: depth,
    });
    this.inner.uScene.value = t.texture;
    this.inner.uDepth.value = depth;
    return t;
  }

  /* ---------- 文件 → 畫面 ---------- */

  update(recipe: Recipe, v: View3, sign: HTMLCanvasElement | null = null, fonts = 0): void {
    this.fonts = fonts;
    const changed = (name: string, ...k: unknown[]): boolean => {
      const s = JSON.stringify(k);
      if (this.seen[name] === s) return false;
      this.seen[name] = s;
      return true;
    };
    this.recipe = recipe;
    const newCup = changed('cup', recipe.cup);
    if (newCup) this.cup = cupShape(recipe.cup);
    if (changed('glass', recipe.cup, recipe.rim)) this.setCup(recipe);
    this.look3.uTint.value.set(recipe.tint);
    this.look3.uTinted.value = recipe.tinted / 100;

    const lv = levels(recipe, this.cup);
    const layered = changed(
      'layers',
      recipe.cup,
      recipe.fill,
      recipe.layers.map((l) => ({ ...l, id: 0, label: 0, flavor: 0 })),
    );
    if (layered) this.setLayers(recipe, lv);
    const poured = changed(
      'bed',
      recipe.cup,
      recipe.fill,
      recipe.layers.map((l) => [l.kind, l.thick]),
    );
    if (poured || !this.bed) this.bed = bedOf(recipe, this.cup);
    const pics = recipe.tops.map((t) => (t.image ? !!this.pictures(t.image.id) : 0));
    const topped = changed(
      'tops',
      recipe.tops.map((t) => ({ ...t, label: 0, flavor: 0 })),
      pics,
      recipe.tops.some((t) => t.text) && fonts,
    );
    if (poured || topped) this.setTops(recipe);
    if (
      changed(
        'sauce',
        recipe.syrup,
        recipe.syrupColor,
        recipe.syrupMuch,
        recipe.sprinkle,
        recipe.sprinkleColor,
        recipe.sprinkleMuch,
      ) ||
      poured ||
      topped
    )
      this.setSauce(recipe);
    this.common.uDust.value = recipe.dust / 100;
    this.common.uDustColor.value.set(recipe.dustColor);

    if (changed('lamp', v.lamp, v.lampTurn, v.power)) this.setLamp(v);
    const foot = Math.max(...this.cup.cup.foot.map((p) => p[0]));
    if (
      changed('props', v.under, v.spoon, v.sign, foot, v.sign && sign ? recipe : 0, fonts) ||
      !this.propGroup
    )
      this.setProps(v, foot, sign);
    if (
      changed(
        'table',
        v.table,
        v.table === 'gingham' || v.table === 'magic' ? v.back2 : 0,
        v.back1,
        v.back2,
        v.lamp,
        v.power,
      )
    )
      this.setTable(v);
    if (changed('back', v.back, v.back1, v.back2, this.aspect)) this.setBack(v);
    this.shadeMesh.visible = v.shadow && !this.mirrored;
    this.cast2.visible = this.shadeMesh.visible;
    this.shadeMat.uniforms.uFoot.value = foot;
    this.tintShade(recipe, v);
    const wideProps = (v.spoon ? 1 : 0) + (v.sign ? 2 : 0);
    this.measure(foot, v.under, wideProps);
    this.view.renderer.shadowMap.needsUpdate = true;
    this.aim();
    this.view.invalidate();
  }

  private meshes(parts: readonly Part[], self: number, into: Group): Material[] {
    return parts.map((p) => {
      const m = food(p.mat, self, this.common, p.map);
      const mesh = new Mesh(p.geo, m);
      mesh.castShadow = p.mat !== 'glow' && !p.map;
      mesh.receiveShadow = p.mat !== 'glow';
      into.add(mesh);
      return m;
    });
  }
  private empty(g: Object3D, geometry = true): void {
    for (const c of [...g.children]) {
      c.traverse((o) => {
        const m = o as Mesh;
        if (!m.isMesh) return;
        if (geometry) {
          m.geometry.dispose();
          const map = (m.material as { map?: Texture | null }).map;
          if (map instanceof Texture) map.dispose();
        }
        (m.material as Material).dispose();
      });
      g.remove(c);
    }
  }

  private setCup(r: Recipe): void {
    this.empty(this.cupGlass);
    const { outer, inner, foot } = cupParts(this.cup);
    const add = (geo: BufferGeometry, m: Material, order: number) => {
      const mesh = new Mesh(geo, m);
      mesh.renderOrder = order;
      this.cupGlass.add(mesh);
      return mesh;
    };
    add(outer, glass(this.look3, 'far'), 1);
    add(outer, glass(this.look3, 'near'), 6);
    add(inner, glass(this.look3, 'far'), 5).visible = true;
    if (this.cup.cup.metal) {
      const g = foot.getAttribute('color');
      const c = rgb('#f0bf55');
      for (let i = 0; i < g.count; i++) g.setXYZ(i, c[0], c[1], c[2]);
      const m = new Mesh(foot, food('metal', -2, this.common));
      m.castShadow = true;
      this.cupGlass.add(m);
    } else add(foot, glass(this.look3, 'foot'), 2);
    this.meshes([...rimParts(this.cup, r.rim), ...markParts(this.cup)], -2, this.cupGlass);
  }

  private setLayers(r: Recipe, lv: Level[]): void {
    const old = new Map(this.layerNodes.map((n) => [n.key, n]));
    const next: LayerNode[] = r.layers.map((layer, i) => {
      const level = lv[i] as Level;
      const under = lv[i - 1] ?? null;
      const key = JSON.stringify([
        r.cup,
        i,
        { ...layer, id: 0, label: 0, flavor: 0 },
        level,
        under,
      ]);
      const hit = old.get(key);
      if (hit) {
        old.delete(key);
        return hit;
      }
      const group = new Group();
      const node: LayerNode = { key, group, layer, under, level };
      this.fillLayer(node, 1);
      return node;
    });
    for (const n of old.values()) {
      this.empty(n.group);
      n.group.removeFromParent();
    }
    this.layerNodes.length = 0;
    this.layerNodes.push(...next);
    for (const n of next)
      (layerBody(n.layer.kind) === 'clear' ? this.clears : this.solids).add(n.group);
  }
  /** 透光的那一層裡面的東西是不透光的，要放在另一組先畫 */
  private fillLayer(n: LayerNode, grow: number): void {
    this.empty(n.group);
    const { layer, under, level } = n;
    if (layerBody(layer.kind) === 'clear') {
      const geo = layerShell(this.cup, under, level, () => [1, 1, 1], { inset: 0.03, grow });
      const base = LIQUID[layer.kind] as Omit<LiquidLook, 'color' | 'color2'>;
      const top = level.low + (level.high - level.low) * grow;
      const mesh = new Mesh(
        geo,
        liquid(
          { ...base, color: layer.color, color2: layer.color2 },
          level.low,
          top,
          this.room,
          this.inner,
        ),
      );
      mesh.renderOrder = 3;
      mesh.userData.liquid = true;
      n.group.add(mesh);
    } else this.meshes(solidLayer(this.cup, under, level, layer, grow), -1, n.group);
    this.meshes(bitParts(this.cup, under, level, layer), -1, n.group);
  }

  formOf = (t: Top): Form => {
    const key = formKey(t, this.fonts, this.pictures);
    let f = this.forms.get(key);
    if (!f) {
      f = makeForm(t, this.pictures);
      this.forms.set(key, f);
    } else {
      /* 最近用過的排到後面 */
      this.forms.delete(key);
      this.forms.set(key, f);
    }
    return f;
  };

  private setTops(r: Recipe): void {
    this.empty(this.tops, false);
    this.placed = settle(r.tops, this.formOf, this.bed as Bed);
    const m4 = new Matrix4();
    this.items = this.placed.map((p) => {
      const group = new Group();
      const t = p.turn as [number, number, number, number, number, number, number, number, number];
      const s = p.scale;
      m4.set(
        t[0] * s,
        t[1] * s,
        t[2] * s,
        p.at[0],
        t[3] * s,
        t[4] * s,
        t[5] * s,
        p.at[1],
        t[6] * s,
        t[7] * s,
        t[8] * s,
        p.at[2],
        0,
        0,
        0,
        1,
      );
      group.applyMatrix4(m4);
      group.userData.top = p.top.id;
      const materials = this.meshes(this.formOf(p.top).parts, p.index, group);
      this.tops.add(group);
      return { group, placed: p, materials };
    });
    this.setBalls(() => true);
    /* 太多沒在用的形狀就丟掉 */
    const using = new Set(r.tops.map((t) => formKey(t, this.fonts, this.pictures)));
    for (const [k, f] of this.forms) {
      if (this.forms.size <= 48) break;
      if (using.has(k)) continue;
      for (const p of f.parts) {
        p.geo.dispose();
        p.map?.dispose();
      }
      this.forms.delete(k);
    }
  }
  private setBalls(on: (p: Placed) => boolean): void {
    const all = this.placed
      .filter(on)
      .flatMap((p) => p.balls.map((b) => ({ b, own: p.index })))
      .sort((a, b) => b.b[3] - a.b[3])
      .slice(0, BALLS);
    this.common.uCount.value = all.length;
    all.forEach(({ b, own }, i) => {
      this.common.uBalls.value[i]?.set(b[0], b[1], b[2], b[3]);
      this.common.uOwners.value[i] = own;
    });
  }

  private sauce: Group | null = null;
  private setSauce(r: Recipe): void {
    if (!this.sauce) {
      this.sauce = new Group();
      this.root.add(this.sauce);
    }
    this.empty(this.sauce);
    if (r.syrup === 'none' && r.sprinkle === 'none') return;
    const h = new Heights();
    const bed = this.bed as Bed;
    const n = Heights.N;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const [x, z] = [
          ((i / (n - 1)) * 2 - 1) * Heights.HALF,
          ((j / (n - 1)) * 2 - 1) * Heights.HALF,
        ];
        const y = bed.ground(x, z);
        if (Math.hypot(x, z) < this.cup.radius(y) - 0.15) h.add(x, y, z);
      }
    const v = new Vector3();
    for (const { group, placed } of this.items) {
      /* 插著的細東西不接醬 */
      const form = this.formOf(placed.top);
      if (form.stick) continue;
      group.updateMatrix();
      for (const p of form.parts) {
        const pos = p.geo.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(group.matrix);
          h.add(v.x, v.y, v.z);
        }
      }
    }
    h.smooth(3);
    const hill = this.placed
      .filter((p) => !this.formOf(p.top).stick)
      .flatMap((p) => p.balls)
      .reduce<Ball | null>((a, b) => (!a || b[3] > a[3] + 0.05 ? b : a), null);
    const inside = Math.min(bed.mouth, this.cup.radius(this.cup.rim - 0.6));
    this.meshes(
      [...syrupParts(r, h, inside, hill), ...sprinkleParts(r, h, inside)],
      -3,
      this.sauce,
    );
  }

  /* ---------- 光線與場景 ---------- */

  private setLamp(v: View3): void {
    const l = LIGHT[v.lamp];
    const { renderer, scene } = this.view;
    const room = new Scene();
    const sky = new SphereGeometry(100, 32, 20);
    const pos = sky.getAttribute('position');
    const [top, mid, low] = l.room.map((c) => new Color(c)) as [Color, Color, Color];
    const col = new Float32Array(pos.count * 3);
    const c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 100;
      c.copy(mid)
        .lerp(y > 0 ? top : low, Math.min(1, Math.abs(y) * 1.7))
        .multiplyScalar(l.wall);
      col.set([c.r, c.g, c.b], i * 3);
    }
    sky.setAttribute(
      'color',
      new (pos.constructor as typeof import('three').BufferAttribute)(col, 3),
    );
    room.add(
      new Mesh(
        sky,
        new MeshBasicMaterial({ vertexColors: true, side: BackSide, toneMapped: false }),
      ),
    );
    for (const [az, el, w, h, color, power] of l.panels) {
      const m = new Mesh(
        new PlaneGeometry(w, h),
        new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), toneMapped: false }),
      );
      const a = (az + v.lampTurn + 38) * RAD;
      const e = el * RAD;
      m.position.set(
        Math.sin(a) * Math.cos(e) * 60,
        Math.sin(e) * 60,
        Math.cos(a) * Math.cos(e) * 60,
      );
      m.lookAt(0, 0, 0);
      room.add(m);
    }
    const tone = renderer.toneMapping;
    const auto = renderer.autoClear;
    renderer.autoClear = true;
    new CubeCamera(0.5, 200, this.cube).update(renderer, room);
    renderer.toneMapping = tone;
    this.envMap?.dispose();
    this.envMap = this.pmrem.fromScene(room, 0.015, 0.5, 200);
    renderer.autoClear = auto;
    scene.environment = this.envMap.texture;
    scene.environmentIntensity = (l.fill * v.power) / 100;
    this.empty(room);
    this.room.uRoom.value = this.cube.texture;
    this.room.uPower.value = v.power / 100;
    this.look3.uEdge.value.set(l.edge);
    this.inner.uBehind.value.set(l.behind).multiplyScalar(l.glow);
    this.common.uGlow.value.set(l.behind).multiplyScalar((l.glow * v.power) / 100);
    const a = v.lampTurn * RAD;
    const e = l.high * RAD;
    this.sun.position.set(
      Math.sin(a) * Math.cos(e) * 36,
      Math.sin(e) * 36 + 10,
      Math.cos(a) * Math.cos(e) * 36,
    );
    this.sun.target.position.set(0, 10, 0);
    this.sun.target.updateMatrixWorld();
    this.sun.color.set(l.key);
    this.sun.intensity = (l.power * v.power) / 100;
    this.shadeMat.uniforms.uTo.value.set(-Math.sin(a), -Math.cos(a)).normalize();
  }
  private tintShade(r: Recipe, v: View3): void {
    /* 影子裡的顏色：透光的那幾層平均 */
    const c = new Color(0, 0, 0);
    let w = 0;
    let all = 0;
    for (const l of r.layers) {
      all += l.thick;
      if (layerBody(l.kind) !== 'clear') continue;
      c.add(new Color(l.color).multiplyScalar(l.thick));
      w += l.thick;
    }
    if (w) c.multiplyScalar(1 / w);
    this.shadeMat.uniforms.uColor.value.copy(c);
    this.shadeMat.uniforms.uCaustic.value = all ? (w / all) * 0.75 : 0;
    this.shadeMat.uniforms.uDark.value =
      v.lamp === 'day' || v.lamp === 'cafe' || v.lamp === 'sunset' ? 0.42 : 0.7;
  }
  private setBack(v: View3): void {
    const m = this.backQuad.material as MeshBasicMaterial;
    m.map?.dispose();
    m.map = null;
    this.hasBack = v.back !== 'clear';
    if (!this.hasBack) return;
    const t = new Texture(backdropCanvas(v, this.aspect));
    t.needsUpdate = true;
    t.colorSpace = 'srgb';
    m.map = t;
    m.needsUpdate = true;
  }
  private setTable(v: View3): void {
    const u = (this.table.material as ShaderMaterial).uniforms;
    (u.map?.value as Texture | null)?.dispose();
    const map = tableTexture(v.table, v.table === 'magic' ? v.back1 : v.back2);
    this.table.visible = !!map;
    this.mirrored = v.table === 'glass';
    if (u.map) u.map.value = map;
    const l = LIGHT[v.lamp];
    if (u.uRepeat) u.uRepeat.value = v.table === 'magic' ? 21 : v.table === 'gingham' ? 13 : 24;
    const dim = {
      day: 1,
      cafe: 0.86,
      sunset: 0.86,
      candle: 0.4,
      night: 0.3,
      moon: 0.42,
      neon: 0.42,
      stage: 0.45,
    }[v.lamp];
    if (u.uLight)
      (u.uLight.value as Color)
        .set(l.key)
        .multiplyScalar((v.table === 'magic' ? 1.5 : dim) * (v.power / 100));
    if (u.uFade) u.uFade.value = v.table === 'magic' ? 13 : 40;
  }
  private propGroup: Group | null = null;
  private setProps(v: View3, foot: number, sign: HTMLCanvasElement | null): void {
    if (!this.propGroup) {
      this.propGroup = new Group();
      this.root.add(this.propGroup);
    }
    this.empty(this.propGroup);
    const u = underParts(v.under, foot);
    const table = new Group();
    table.position.y = -u.thick;
    this.meshes(u.parts, -4, this.propGroup);
    if (v.spoon) this.meshes(spoonParts(v.under === 'none' ? foot : foot + 1.1), -5, table);
    if (v.sign && sign)
      this.meshes(signParts(sign, v.under === 'none' ? foot : foot + 0.7), -5, table);
    this.propGroup.add(table);
    this.desk.position.y = -u.thick - 0.005;
    if (v.under === 'doily') this.desk.position.y = -0.005;
  }

  /* ---------- 鏡頭 ---------- */

  private measure(foot: number, under: string, extra: number): void {
    let high = this.cup.rim + 0.4;
    let wide = Math.max(
      this.cup.radius(this.cup.rim) + (this.cup.cup.handle?.out ?? 0) * 0.6,
      foot + (under === 'none' ? 0 : 1.4),
      this.cup.radius((this.cup.low + this.cup.rim) / 2),
    );
    const s = new Sphere();
    for (const { group, placed } of this.items) {
      for (const p of this.formOf(placed.top).parts) {
        if (!p.geo.boundingSphere) p.geo.computeBoundingSphere();
        if (!p.geo.boundingBox) p.geo.computeBoundingBox();
        const b = p.geo.boundingBox;
        if (!b) continue;
        /* 八個角轉過去 */
        const v = new Vector3();
        for (let i = 0; i < 8; i++) {
          v.set(
            i & 1 ? b.max.x : b.min.x,
            i & 2 ? b.max.y : b.min.y,
            i & 4 ? b.max.z : b.min.z,
          ).applyMatrix4(group.matrix);
          high = Math.max(high, v.y);
          wide = Math.max(wide, Math.hypot(v.x, v.z) * 0.92);
        }
      }
    }
    void s;
    if (extra) wide = Math.max(wide, extra === 1 ? foot + 4 : foot + 6.4);
    this.box = {
      low: extra ? -0.6 : -0.2,
      high: Math.ceil(high * 2) / 2,
      wide: Math.ceil(wide * 4) / 4,
    };
  }
  private distance(zoom: number): number {
    const h = (this.box.high - this.box.low) * 1.13;
    const w = this.box.wide * 2 * 1.16;
    const t = Math.tan((FOV / 2) * RAD) * 2;
    return Math.max(h / t, w / (t * this.aspect)) / zoom + this.box.wide * 0.7;
  }
  private aim(): void {
    const { camera, controls } = this.view;
    const { yaw, pitch, zoom } = this.lookNow;
    const d = this.distance(zoom);
    const y = (this.box.low + this.box.high) / 2;
    const [a, e] = [(yaw + this.spin) * RAD, pitch * RAD];
    this.placing = true;
    controls.target.set(0, y, 0);
    controls.minDistance = this.distance(5);
    controls.maxDistance = this.distance(0.45);
    camera.position.set(
      Math.sin(a) * Math.cos(e) * d,
      y + Math.sin(e) * d,
      Math.cos(a) * Math.cos(e) * d,
    );
    const damp = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = damp;
    this.placing = false;
    this.view.invalidate();
  }
  private readLook(): Look {
    const { camera, controls } = this.view;
    const v = camera.position.clone().sub(controls.target);
    const d = v.length();
    const base = this.box.wide * 0.7;
    return {
      yaw: Math.round((((Math.atan2(v.x, v.z) / RAD - this.spin + 540) % 360) - 180) * 10) / 10,
      pitch: Math.round((Math.asin(v.y / d) / RAD) * 10) / 10,
      zoom: Math.round(((this.distance(1) - base) / Math.max(1, d - base)) * 1000) / 1000,
    };
  }
  setLook(l: Look): void {
    this.lookNow = { ...l };
    this.aim();
  }
  getLook = (): Look => ({ ...this.lookNow });
  setSpin(deg: number): void {
    this.spin = deg;
    this.aim();
  }
  setPhase(p: number): void {
    this.phase = p;
    this.inner.uTime.value = p;
    this.view.invalidate();
  }

  /* ---------- 倒進去的動畫 ---------- */

  /** 0～1：一層一層倒、一個一個放；null＝做好的樣子 */
  setBuild(p: number | null): void {
    if (p === this.build) return;
    const was = this.build;
    this.build = p;
    const n = this.layerNodes.length;
    const m = this.items.length;
    const part = m ? (n ? 0.55 : 0) : 1;
    const clip = new Plane(new Vector3(0, -1, 0), 0);
    this.layerNodes.forEach((node, i) => {
      const t = p === null ? 1 : Math.min(1, Math.max(0, (p / part) * n - i));
      const last = node.group.userData.grow ?? 1;
      if (t === last) return;
      node.group.userData.grow = t;
      node.group.visible = t > 0;
      if (t <= 0) return;
      const grain = layerBody(node.layer.kind) === 'grain';
      if (!grain && (last !== t || t === 1)) this.fillLayer(node, t);
      const y = node.level.low + (node.level.high - node.level.low + 0.4) * t;
      clip.constant = y;
      node.group.traverse((o) => {
        const mesh = o as Mesh;
        if (!mesh.isMesh || mesh.userData.liquid) return;
        const mat = mesh.material as Material;
        const want = t < 1 ? [clip.clone()] : null;
        if (!!want !== !!mat.clippingPlanes?.length) mat.needsUpdate = true;
        mat.clippingPlanes = want;
      });
    });
    const landed = new Set<Placed>();
    this.items.forEach(({ group, placed }, i) => {
      const t =
        p === null ? 1 : Math.min(1, Math.max(0, ((p - part) / (1 - part)) * (m + 1.4) - i) / 2.4);
      group.visible = t > 0;
      group.position.y = placed.at[1] + (1 - ease(t * 1.25)) * 7;
      if (t > 0.6) landed.add(placed);
    });
    if (this.sauce) this.sauce.visible = p === null || p > 0.985;
    if (p !== null || was !== null) this.setBalls((x) => landed.has(x));
    this.view.renderer.shadowMap.needsUpdate = true;
    this.view.invalidate();
  }

  /* ---------- 畫 ---------- */

  private draw(): void {
    const { renderer, scene, camera, size } = this.view;
    /* 果凍裡的小東西和果凍放在同一組，先只畫不透光的 */
    const liquids: Mesh[] = [];
    this.clears.traverse((o) => {
      if (o.userData.liquid) liquids.push(o as Mesh);
    });
    if (liquids.some((m) => m.parent?.visible)) {
      const w = Math.max(2, Math.round(size.width * 0.8));
      const h = Math.max(2, Math.round(size.height * 0.8));
      if (this.target.width !== w || this.target.height !== h) {
        this.target.dispose();
        this.target.depthTexture?.dispose();
        this.target = this.makeTarget(w, h);
      }
      for (const m of liquids) m.visible = false;
      this.cupGlass.visible = false;
      this.desk.visible = false;
      renderer.setRenderTarget(this.target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      for (const m of liquids) m.visible = true;
      this.cupGlass.visible = true;
      this.desk.visible = true;
    }
    renderer.setRenderTarget(null);
    renderer.clear();
    if (this.hasBack) renderer.render(this.backScene, this.backCamera);
    renderer.clearDepth();
    if (this.mirrored) {
      this.inner.uBlind.value = 1;
      this.desk.visible = false;
      const y = this.desk.position.y;
      this.root.scale.y = -1;
      this.root.position.y = y * 2;
      const keep = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.needsUpdate = false;
      renderer.render(scene, camera);
      renderer.shadowMap.needsUpdate = keep;
      this.root.scale.y = 1;
      this.root.position.y = 0;
      this.desk.visible = true;
      this.inner.uBlind.value = 0;
      this.veil(y);
      renderer.clearDepth();
    }
    renderer.render(scene, camera);
  }
  /** 玻璃桌面：倒影蓋上一層，越往下越淡 */
  private readonly veilMat = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      map: { value: null },
      uHas: { value: 0 },
      uLine: { value: 0 },
      uDrop: { value: 0.2 },
    },
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float uHas, uLine, uDrop; varying vec2 vUv;
void main(){ float t = clamp((uLine - vUv.y) / uDrop, 0., 1.); vec4 b = texture2D(map, vUv); float a = mix(.66, 1., pow(t, .7));
  if (vUv.y > uLine) discard; gl_FragColor = vec4(b.rgb, a); 
  #include <colorspace_fragment>
}`,
  });
  private veil(y: number): void {
    const { renderer, camera } = this.view;
    const back = (this.backQuad.material as MeshBasicMaterial).map;
    const at = (z: number) => new Vector3(0, y, z).project(camera).y * 0.5 + 0.5;
    this.mirrorPlane.material = this.veilMat;
    const u = this.veilMat.uniforms;
    if (u.map) u.map.value = back;
    if (u.uLine) u.uLine.value = Math.max(at(-4), at(0) + 0.02) + 0.01;
    if (u.uDrop) u.uDrop.value = 0.3;
    /* 沒有底色時，把倒影變淡就好 */
    if (!this.hasBack) {
      this.veilMat.blending = 5;
      this.veilMat.blendSrc = 200;
      this.veilMat.blendDst = 205;
      this.veilMat.blendSrcAlpha = 200;
      this.veilMat.blendDstAlpha = 205;
    } else this.veilMat.blending = 1;
    const s = new Scene();
    s.add(this.mirrorPlane);
    renderer.render(s, this.backCamera);
    s.remove(this.mirrorPlane);
  }

  resize(w: number, h: number): void {
    this.view.setSize(w, h);
    const a = w / h;
    if (Math.abs(a - this.aspect) > 0.001) {
      this.aspect = a;
      this.seen.back = '';
      this.aim();
    }
    this.view.invalidate();
  }
  /** 比例變了要重畫背景（update 會做） */
  get ratio(): number {
    return this.aspect;
  }

  /* ---------- 點選與擺放 ---------- */

  private readonly ray = new Raycaster();
  private cast(x: number, y: number): void {
    const r = this.view.canvas.getBoundingClientRect();
    this.ray.setFromCamera(
      new Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2),
      this.view.camera,
    );
  }
  pick(x: number, y: number): string | null {
    this.cast(x, y);
    const hit = this.ray.intersectObjects(this.tops.children, true)[0];
    let o: Object3D | null = hit?.object ?? null;
    while (o && !o.userData.top) o = o.parent;
    return (o?.userData.top as string) ?? null;
  }
  /** 手指移動多少（px）→ 桌面上移動多少（公分）；往上推是往後 */
  shift(dx: number, dy: number): { x: number; z: number } {
    const { camera, controls, canvas } = this.view;
    const d = camera.position.distanceTo(controls.target);
    const k = (2 * d * Math.tan((FOV / 2) * RAD)) / canvas.getBoundingClientRect().height;
    const a = (this.lookNow.yaw + this.spin) * RAD;
    const deep = dy * k * 1.8;
    return {
      x: Math.cos(a) * dx * k + Math.sin(a) * deep,
      z: -Math.sin(a) * dx * k + Math.cos(a) * deep,
    };
  }
  get mouth(): number {
    return this.cup.radius(this.cup.rim);
  }
  spotFor(t: Top): { angle: number; reach: number; lift: number } {
    const others = this.placed.flatMap((p) => p.balls);
    return findSpot(
      t,
      this.formOf(t),
      this.bed as Bed,
      others,
      toppingOf(t.kind).spot,
      toppingOf(t.kind).crest,
    );
  }
  /** 圖卡的標示：每一層、每個配料在畫面上的位置（0～1，y 往下） */
  callouts(): Callouts {
    const { camera } = this.view;
    camera.updateMatrixWorld();
    const to = (x: number, y: number, z: number) => {
      const v = new Vector3(x, y, z).project(camera);
      return { x: v.x * 0.5 + 0.5, y: 0.5 - v.y * 0.5 };
    };
    const a = (this.lookNow.yaw + this.spin) * RAD;
    const right = (r: number, y: number) => to(Math.cos(a) * r, y, -Math.sin(a) * r);
    const recipe = this.recipe as Recipe;
    return {
      layers: this.layerNodes.map((n, i) => {
        const y = (n.level.low + n.level.high) / 2;
        const p = right(0, y);
        return {
          id: recipe.layers[i]?.id ?? '',
          x: p.x,
          y: p.y,
          edge: right(this.cup.radius(y) * 0.86, y).x,
        };
      }),
      tops: this.items
        .filter((x) => x.placed.copy === 0)
        .map(({ placed }) => {
          const b = placed.balls.reduce((p, q) => (q[1] > p[1] ? q : p));
          return { id: placed.top.id, ...to(b[0], b[1], b[2]) };
        }),
    };
  }

  /** 杯底在畫面上的位置（0～1），與一公分佔畫面高度的多少 */
  footing(): { x: number; y: number; cm: number } {
    const { camera } = this.view;
    camera.updateMatrixWorld();
    const [a, b] = [0, 10].map((y) => new Vector3(0, y, 0).project(camera)) as [Vector3, Vector3];
    return { x: a.x * 0.5 + 0.5, y: 0.5 - a.y * 0.5, cm: ((b.y - a.y) * 0.5) / 10 };
  }

  /* ---------- 輸出 ---------- */

  /** 畫一張到 ctx（透明的地方照樣透明） */
  shoot(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    w: number,
    h: number,
  ): void {
    const k = Math.max(w, h) <= 1400 ? 2 : 1;
    this.resize(w * k, h * k);
    this.view.render();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.view.canvas, 0, 0, w, h);
    ctx.restore();
  }
  get now(): { phase: number; spin: number } {
    return { phase: this.phase, spin: this.spin };
  }
  async glb(): Promise<Uint8Array> {
    const { glbScene } = await import('./glb');
    const root = glbScene(this.recipe as Recipe, this.cup, this.placed, this.formOf);
    return exportGlb(root);
  }
  dispose(): void {
    for (const g of [this.solids, this.clears, this.cupGlass, this.backScene, this.desk])
      this.empty(g);
    this.empty(this.tops, false);
    if (this.sauce) this.empty(this.sauce);
    if (this.propGroup) this.empty(this.propGroup);
    for (const f of this.forms.values())
      for (const p of f.parts) {
        p.geo.dispose();
        p.map?.dispose();
      }
    this.envMap?.dispose();
    this.pmrem.dispose();
    this.cube.dispose();
    this.target.dispose();
    this.view.dispose();
  }
}

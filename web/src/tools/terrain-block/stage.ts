/**
 * 3D 畫面（規格 3.5～3.9）：地形、水、東西、天氣、地名都在這裡。React 只呼叫這裡的方法。
 *
 * - 地形的格點是 0～1，畫面上一邊是 WORLD；高度的一層是 stepY。
 * - update(doc) 只重做有變的部分；雕刻中直接改高度，放開才寫進文件，兩邊算出來的結果相同。
 * - 俯視地圖用同一個鏡頭：視角縮到 1°、放得很遠，幾乎沒有遠近，格線才對得準。
 */
import {
  AmbientLight,
  type BufferGeometry,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Float32BufferAttribute,
  BufferGeometry as Geometry,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PlaneGeometry,
  Points,
  Quaternion,
  Sprite,
  SpriteMaterial,
  type Texture,
  Vector3,
} from 'three';
import { createOrbitView, disposeObject, exportGlb, type OrbitView } from '@/core/three';
import { createRandom } from '@/core/timeline';
import { linear, paintGround, strataColors } from './ground';
import {
  applyStroke,
  type BrushState,
  brushState,
  CELLS,
  type Dirty,
  dab,
  freshLand,
  generateHeight,
  insideMask,
  joinDirty,
  type Land,
  outlineMask,
  SHAPES_LAND,
  SIDE,
  type Stroke,
  sampleGrid,
} from './land';
import {
  FALL_LOOK,
  fallMaterial,
  landMaterial,
  propMaterial,
  setWater,
  waterMaterial,
} from './materials';
import {
  baseLayers,
  type Label,
  type Plant,
  seaHeight,
  seaLayer,
  type TerrainDoc,
  type Thing,
  type Time,
} from './model';
import { type Scattered, type Spot, scatter, type TreeShape } from './scatter';
import { FLOATS, houseGeometry, rockGeometry, thingGeometry, treeGeometry } from './shapes';
import { cloudTexture, type LabelArt, labelArt, shadowTexture } from './sky';
import { buildChunk, CHUNK, CHUNKS, SEA_REST, type SlabInput } from './slab';
import { solidStl } from './stl';

export const WORLD = 10;
const FOV = 24;
const MAP_FOV = 1;
const RAD = Math.PI / 180;
const HOUSE = 0.3;
const TREE = 0.36;
const THING = 0.44;

export interface Look {
  /** 度；0 是從正前方看 */
  yaw: number;
  /** 度；90 是正上方 */
  pitch: number;
  /** 1 剛好裝得下 */
  zoom: number;
  /** 看著的點離中心多遠（世界座標） */
  x: number;
  y: number;
  z: number;
}
export const HOME: Look = { yaw: 45, pitch: 33, zoom: 1, x: 0, y: 0, z: 0 };

interface Daylight {
  sun: string;
  power: number;
  /** 太陽多高（度） */
  high: number;
  sky: string;
  ground: string;
  fill: number;
  cloud: string;
  glow: number;
}
const DAYLIGHT: Record<Time, Daylight> = {
  dawn: {
    sun: '#ffd2a8',
    power: 2.7,
    high: 27,
    sky: '#cfd6f2',
    ground: '#a98d86',
    fill: 1.75,
    cloud: '#ffe6da',
    glow: 0.35,
  },
  day: {
    sun: '#fff1da',
    power: 3.1,
    high: 47,
    sky: '#dfeaf6',
    ground: '#a3957f',
    fill: 1.75,
    cloud: '#ffffff',
    glow: 0,
  },
  dusk: {
    sun: '#ff9a5c',
    power: 2.9,
    high: 19,
    sky: '#a99bc9',
    ground: '#8a5f5a',
    fill: 1.5,
    cloud: '#ffc9ae',
    glow: 0.9,
  },
  night: {
    sun: '#9db8ff',
    power: 1.15,
    high: 42,
    sky: '#6478b4',
    ground: '#2c3555',
    fill: 1.5,
    cloud: '#6f7ea8',
    glow: 1.7,
  },
};

const key = (...v: unknown[]) => JSON.stringify(v);
type Tinted = { matrix: Matrix4; tint: Color };

export type StageHit = { x: number; z: number; y: number };

export class TerrainStage {
  readonly view: OrbitView;
  private readonly root = new Group();
  private readonly ground = new Group();
  private readonly props = new Group();
  private readonly sky = new Group();
  private readonly names = new Group();
  private readonly marks = new Group();
  private readonly landMat = landMaterial();
  private readonly water = waterMaterial();
  private readonly prop = propMaterial();
  private readonly sun = new DirectionalLight();
  private readonly fill = new HemisphereLight();
  private readonly shade: Mesh;
  private readonly ring: LineLoop;
  private readonly ringBack: LineLoop;
  private readonly grid: LineSegments;
  private readonly chunks: { land: Mesh; water: Mesh }[] = [];
  private readonly shapes = new Map<string, BufferGeometry>();
  private readonly cloudArt: Texture[];
  private readonly mistArt: Texture[];

  private doc: TerrainDoc | null = null;
  private base: Float32Array = new Float32Array(SIDE * SIDE);
  private land: Land = freshLand(this.base);
  private applied: readonly Stroke[] = [];
  private mask: Float32Array | null = null;
  private paint: Float32Array = new Float32Array(0);
  private seen: Record<string, string> = {};
  private dirty: Dirty | null = null;
  private rebuildAll = true;
  private scattered: Scattered = { trees: [], rocks: [], houses: [] };
  private highest = 0;
  /** 由內到外每一圈最高在第幾層 */
  private peaks: number[] = [0];
  private drifting: { sprite: Sprite; x: number; sway: number; shift: number }[] = [];
  private fallen: Points | null = null;
  private art = new Map<string, LabelArt>();
  private labelSprites: { sprite: Sprite; art: LabelArt; size: number }[] = [];
  private stroke: { stroke: Stroke; state: BrushState } | null = null;
  private phase = 0;
  private playing: number | null = null;
  private aspect = 4 / 3;
  private asMap = false;
  private look: Look = { ...HOME };
  private placing = false;
  onLook: ((look: Look) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.view = createOrbitView(canvas, {
      width: 960,
      height: 720,
      fov: FOV,
      near: 1,
      far: 200,
      logarithmicDepth: false,
    });
    const { renderer, scene, controls } = this.view;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    controls.rotateSpeed = 0.7;
    controls.maxPolarAngle = 88 * RAD;
    controls.addEventListener('change', () => {
      if (!this.placing && !this.asMap && this.playing === null) {
        this.look = this.readLook();
        this.onLook?.(this.look);
      }
      this.fitDepth();
    });

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, {
      left: -8,
      right: 8,
      top: 8,
      bottom: -8,
      near: 1,
      far: 50,
    });
    this.sun.shadow.normalBias = 0.022;
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.radius = 2.2;
    scene.add(this.sun, this.sun.target, this.fill, new AmbientLight('#ffffff', 0.12));

    for (let i = 0; i < CHUNKS * CHUNKS; i++) {
      const land = new Mesh(new Geometry(), this.landMat);
      land.castShadow = true;
      land.receiveShadow = true;
      const water = new Mesh(new Geometry(), this.water.material);
      water.receiveShadow = true;
      water.renderOrder = 1;
      this.chunks.push({ land, water });
      this.ground.add(land, water);
    }
    this.shade = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
    );
    this.shade.rotation.x = -Math.PI / 2;
    this.shade.renderOrder = -1;
    const loop = (color: string, opacity: number, order: number) => {
      const g = new Geometry();
      const a = new Float32BufferAttribute(new Float32Array(73 * 3), 3);
      a.setUsage(DynamicDrawUsage);
      g.setAttribute('position', a);
      const l = new LineLoop(
        g,
        new LineBasicMaterial({ color, transparent: true, opacity, depthTest: false }),
      );
      l.renderOrder = order;
      l.frustumCulled = false;
      l.visible = false;
      return l;
    };
    this.ringBack = loop('#000000', 0.5, 20);
    this.ring = loop('#ffffff', 1, 21);
    this.grid = new LineSegments(
      new Geometry(),
      new LineBasicMaterial({ transparent: true, opacity: 0.6, depthTest: false }),
    );
    this.grid.renderOrder = 9;
    this.grid.visible = false;
    this.marks.add(this.ringBack, this.ring, this.grid);
    this.cloudArt = [3, 14, 25, 36].map((s) => cloudTexture(s, 0));
    this.mistArt = [47, 58].map((s) => cloudTexture(s, 1));
    this.root.add(this.shade, this.ground, this.props, this.sky, this.names, this.marks);
    scene.add(this.root);
    this.view.onFrame((dt) => this.tick(dt));
  }

  /* ---------- 文件 → 畫面 ---------- */

  /** 沒有變就不做；回傳這次有沒有動到地形 */
  update(d: TerrainDoc): void {
    this.doc = d;
    const changed = (name: string, ...v: unknown[]): boolean => {
      const k = key(...v);
      if (this.seen[name] === k) return false;
      this.seen[name] = k;
      return true;
    };
    let shaped = false;
    if (changed('land', d.form, d.seed, d.relief, d.rough, d.erosion)) {
      this.base = generateHeight(d);
      this.land = freshLand(this.base);
      this.applied = [];
      this.rebuildAll = true;
      shaped = true;
    }
    if (d.strokes !== this.applied) {
      const keep =
        this.applied.length <= d.strokes.length && this.applied.every((s, i) => s === d.strokes[i]);
      if (!keep) {
        this.land = freshLand(this.base);
        this.rebuildAll = true;
      }
      for (const s of keep ? d.strokes.slice(this.applied.length) : d.strokes)
        this.dirty = joinDirty(this.dirty, applyStroke(this.land, s));
      this.applied = d.strokes;
      shaped = true;
    }
    const outlined = changed('outline', d.outline, d.outline === 'floating' ? d.seed : 0);
    if (outlined) this.mask = outlineMask(d.outline, d.seed);
    const sliced = changed(
      'slab',
      d.layers,
      baseLayers(d),
      seaLayer(d),
      d.outline === 'floating' ? d.tall : 0,
    );
    const painted = changed('paint', d.colors, seaHeight(d), d.cover, d.snow);
    if (outlined || sliced || painted) this.rebuildAll = true;
    const lifted = changed('tall', d.tall, d.layers);
    if (changed('water', d.liquid, d.colors.water, d.foam))
      setWater(this.water.uniforms, d.liquid, d.colors.water, d.foam);
    this.flush();
    if (shaped || outlined || lifted) {
      let top = 0;
      for (let i = 0; i < this.land.height.length; i++)
        if (!this.mask || this.mask[i] > 0) top = Math.max(top, this.land.height[i]);
      this.highest = Math.floor(top * d.layers) * this.stepY;
      this.peaks = this.measure(d);
    }
    const lit = changed('light', d.time, d.sun);
    if (lit) this.setLight(d);
    const again = shaped || outlined || sliced || lifted;
    if (
      changed(
        'scatter',
        d.plant,
        d.plants,
        d.plantSize,
        d.rocks,
        d.town,
        d.people,
        d.townSize,
        d.things,
        d.colors,
        d.snow,
        d.liquid,
      ) ||
      again
    )
      this.setProps(d);
    if (changed('sky', d.clouds, d.mist, d.fall, d.falling, d.time, d.seed) || lifted || shaped)
      this.setSky(d);
    if (changed('names', d.labels, d.labelSize, d.labelFont, d.things) || again) this.setNames(d);
    this.shade.visible = !this.asMap && d.outline !== 'floating';
    this.shade.scale.setScalar(WORLD * (d.outline === 'square' ? 1.62 : 1.42));
    this.shade.position.set(0.25, -baseLayers(d) * this.stepY - 0.02, 0.25);
    this.view.controls.maxPolarAngle = (d.outline === 'floating' ? 104 : 88) * RAD;
    this.view.invalidate();
  }

  /** 字型載好了：地名重畫 */
  redrawNames(): void {
    for (const a of this.art.values()) a.texture.dispose();
    this.art.clear();
    if (this.doc) this.setNames(this.doc);
    this.view.invalidate();
  }

  private get stepY(): number {
    const d = this.doc;
    return d ? ((d.tall / 100) * WORLD) / d.layers : 0.1;
  }

  private measure(d: TerrainDoc): number[] {
    const rings = 8;
    const out = new Array<number>(rings).fill(0);
    const far = d.outline === 'square' ? Math.SQRT2 : 1;
    for (let i = 0; i < this.land.height.length; i += 3) {
      if (this.mask && this.mask[i] <= 0) continue;
      const r = Math.hypot((i % SIDE) / CELLS - 0.5, Math.floor(i / SIDE) / CELLS - 0.5) * 2;
      const k = Math.min(rings - 1, Math.floor((r / far) * rings));
      out[k] = Math.max(out[k], Math.floor(this.land.height[i] * d.layers));
    }
    return out;
  }

  private slab(solid = false): SlabInput {
    const d = this.doc as TerrainDoc;
    const base = baseLayers(d);
    let under: Float32Array | null = null;
    if (d.outline === 'floating' && this.mask) {
      /* 底下像倒過來的山：中間最深 */
      const deep = (0.34 * WORLD) / this.stepY;
      const rough = createRandom(d.seed + 3);
      const a = rough.range(3, 5);
      const b = rough.range(6, 9);
      under = this.mask.map((m, i) => {
        if (m <= 0) return 0;
        const x = (i % SIDE) / CELLS;
        const z = Math.floor(i / SIDE) / CELLS;
        const bump =
          Math.abs(Math.sin(x * a * 2.3 + z * 4.1 + d.seed)) * 0.4 +
          Math.abs(Math.sin(z * b * 1.7 - x * 5.3)) * 0.35 +
          Math.abs(Math.sin((x + z) * b * 3.1)) * 0.2;
        return Math.min(1, m) ** 0.85 * deep * (0.55 + bump);
      });
    }
    return {
      height: this.land.height,
      ground: this.paint,
      mask: this.mask,
      layers: d.layers,
      strata: strataColors(d.colors, d.layers, d.seed),
      baseColor: linear(d.colors.base),
      base,
      sea: seaLayer(d),
      under,
      solid,
    };
  }

  /** 把動過的地方重做 */
  private flush(): void {
    const d = this.doc;
    if (!d || (!this.rebuildAll && !this.dirty)) return;
    const look = {
      colors: d.colors,
      sea: seaHeight(d),
      cover: d.cover,
      snow: d.snow,
      seed: d.seed,
    };
    /* 顏色看得到附近 11 格的高低 */
    const near = 12;
    const edge = (v: number) => Math.min(CELLS, Math.max(0, v));
    const part =
      this.rebuildAll || !this.dirty
        ? null
        : {
            x0: edge(this.dirty.x0 - near),
            z0: edge(this.dirty.z0 - near),
            x1: edge(this.dirty.x1 + near),
            z1: edge(this.dirty.z1 + near),
          };
    this.paint = part
      ? paintGround(this.land, look, this.paint, part)
      : paintGround(this.land, look);
    const input = this.slab();
    const at = (v: number) => Math.min(CHUNKS - 1, Math.floor(v / CHUNK));
    const box = part
      ? { x0: at(part.x0), z0: at(part.z0), x1: at(part.x1), z1: at(part.z1) }
      : { x0: 0, z0: 0, x1: CHUNKS - 1, z1: CHUNKS - 1 };
    for (let cz = box.z0; cz <= box.z1; cz++)
      for (let cx = box.x0; cx <= box.x1; cx++) {
        const made = buildChunk(input, cx, cz);
        const { land, water } = this.chunks[cz * CHUNKS + cx];
        const g = new Geometry();
        g.setAttribute('position', new Float32BufferAttribute(made.land.position, 3));
        g.setAttribute('normal', new Float32BufferAttribute(made.land.normal, 3));
        g.setAttribute('color', new Float32BufferAttribute(made.land.color, 3));
        g.setAttribute('info', new Float32BufferAttribute(made.land.info, 3));
        land.geometry.dispose();
        land.geometry = g;
        land.visible = made.land.position.length > 0;
        const w = new Geometry();
        w.setAttribute('position', new Float32BufferAttribute(made.water.position, 3));
        w.setAttribute('normal', new Float32BufferAttribute(made.water.normal, 3));
        w.setAttribute('shore', new Float32BufferAttribute(made.water.shore, 3));
        water.geometry.dispose();
        water.geometry = w;
        water.visible = made.water.position.length > 0;
      }
    this.ground.scale.set(WORLD, this.stepY, WORLD);
    this.ground.position.set(-WORLD / 2, 0, -WORLD / 2);
    this.rebuildAll = false;
    this.dirty = null;
    this.view.renderer.shadowMap.needsUpdate = true;
  }

  private setLight(d: TerrainDoc): void {
    const l = DAYLIGHT[d.time];
    this.sun.color.set(l.sun);
    this.sun.intensity = l.power;
    const a = d.sun * RAD;
    const h = l.high * RAD;
    this.sun.position
      .set(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h))
      .multiplyScalar(24);
    this.fill.color.set(l.sky);
    this.fill.groundColor.set(l.ground);
    this.fill.intensity = l.fill;
    this.prop.glow.value = l.glow;
    this.view.renderer.shadowMap.needsUpdate = true;
  }

  /* ---------- 東西 ---------- */

  private shape(id: string, make: () => BufferGeometry): BufferGeometry {
    const g = this.shapes.get(id) ?? make();
    this.shapes.set(id, g);
    return g;
  }

  private instanced(g: BufferGeometry, list: readonly Tinted[], name: string): InstancedMesh {
    const own = new Geometry();
    for (const [k, a] of Object.entries(g.attributes)) own.setAttribute(k, a);
    own.setAttribute(
      'tint',
      new InstancedBufferAttribute(new Float32Array(list.flatMap((v) => v.tint.toArray())), 3),
    );
    const m = new InstancedMesh(own, this.prop.material, list.length);
    for (const [i, v] of list.entries()) m.setMatrixAt(i, v.matrix);
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.name = name;
    return m;
  }

  private place(s: Spot, unit: number, sink = 0): Matrix4 {
    return new Matrix4().compose(
      new Vector3((s.x - 0.5) * WORLD, s.level * this.stepY - sink, (s.z - 0.5) * WORLD),
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), s.turn),
      new Vector3().setScalar(unit * s.size),
    );
  }

  /** 地面在第幾層；外形外面是 0 */
  private levelAt(x: number, z: number): number {
    const d = this.doc as TerrainDoc;
    return Math.floor(sampleGrid(this.land.height, x, z) * d.layers);
  }

  /** 這個東西站在多高（世界座標） */
  private thingY(t: Pick<Thing, 'kind' | 'x' | 'z' | 'size' | 'turn' | 'raise'>): number {
    const d = this.doc as TerrainDoc;
    const sea = seaLayer(d);
    const lift = (t.raise / 100) * WORLD;
    if (FLOATS.has(t.kind) && this.levelAt(t.x, t.z) <= sea)
      return (sea + SEA_REST) * this.stepY - 0.02 + lift;
    if (t.kind === 'bridge') {
      const half = (1.45 * THING * (t.size / 100)) / WORLD;
      const a = t.turn * RAD;
      const ends = [-1, 1].map((s) =>
        this.levelAt(t.x + Math.cos(a) * half * s, t.z - Math.sin(a) * half * s),
      );
      return Math.max((ends[0] + ends[1]) / 2, sea + 1) * this.stepY + lift;
    }
    return this.levelAt(t.x, t.z) * this.stepY + lift;
  }

  private setProps(d: TerrainDoc): void {
    this.props.traverse((o) => {
      if (o instanceof InstancedMesh) {
        o.geometry.dispose();
        o.dispose();
      }
    });
    this.props.clear();
    this.scattered = scatter(
      this.land,
      this.mask,
      d,
      d.things.map((t) => ({ x: t.x, z: t.z, r: (0.8 * THING * (t.size / 100)) / WORLD })),
    );
    const { trees, rocks, houses } = this.scattered;
    const leaf = new Color(d.colors.tree);
    const snowy = new Color(d.colors.snow);
    const byShape = new Map<TreeShape, Tinted[]>();
    for (const t of trees) {
      const tint = leaf.clone();
      const hsl = { h: 0, s: 0, l: 0 };
      tint.getHSL(hsl);
      tint.setHSL(
        (hsl.h + t.tone * 0.028 + 1) % 1,
        hsl.s,
        Math.min(
          0.92,
          hsl.l * (t.shape === 'conifer' ? 0.92 : 1.08) * (1 + t.tone * (hsl.l > 0.6 ? 0.1 : 0.18)),
        ),
      );
      if (d.snow > 0) {
        const cold = (t.level / d.layers - (1.12 - (d.snow / 100) * 1.3) + 0.06) * 6;
        if (cold > 0) tint.lerp(snowy, Math.min(0.7, cold * 0.7));
      }
      const list = byShape.get(t.shape) ?? [];
      list.push({ matrix: this.place(t, TREE), tint });
      byShape.set(t.shape, list);
    }
    for (const [shape, list] of byShape)
      this.props.add(
        this.instanced(
          this.shape(shape, () => treeGeometry(shape as Exclude<Plant, 'mixed'>)),
          list,
          'tree',
        ),
      );
    if (rocks.length) {
      const rock = new Color(d.colors.rock);
      this.props.add(
        this.instanced(
          this.shape('rock', rockGeometry),
          rocks.map((r) => ({
            matrix: this.place(r, HOUSE),
            tint: rock.clone().multiplyScalar(0.9 + r.tone * 0.2),
          })),
          'rock',
        ),
      );
    }
    const roofs: Record<string, readonly string[]> = {
      village: ['#b4513a', '#c26a3f', '#8f4436', '#a8583f', '#7a5a48'],
      desert: ['#3f8f9a', '#c0703c', '#d9b25a'],
      stone: ['#5a6a80', '#7a4a42'],
      camp: ['#d8c49a', '#c98a5a', '#8fa07a', '#e6dcc4'],
    };
    const byHouse = new Map<string, Tinted[]>();
    for (const h of houses) {
      const id = `${h.town}:${h.model}`;
      const palette = roofs[h.town] ?? ['#ffffff'];
      const list = byHouse.get(id) ?? [];
      list.push({
        matrix: this.place(h, HOUSE),
        tint: new Color(palette[Math.floor(((h.tone + 1) / 2) * palette.length * 0.999)]),
      });
      byHouse.set(id, list);
    }
    for (const [id, list] of byHouse) {
      const [town, model] = id.split(':');
      this.props.add(
        this.instanced(
          this.shape(id, () =>
            houseGeometry(town as (typeof houses)[number]['town'], Number(model)),
          ),
          list,
          'house',
        ),
      );
    }
    const byThing = new Map<Thing['kind'], Tinted[]>();
    for (const t of d.things) {
      const list = byThing.get(t.kind) ?? [];
      list.push({
        matrix: new Matrix4().compose(
          new Vector3((t.x - 0.5) * WORLD, this.thingY(t), (t.z - 0.5) * WORLD),
          new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), t.turn * RAD),
          new Vector3().setScalar(THING * (t.size / 100)),
        ),
        tint: new Color(t.color),
      });
      byThing.set(t.kind, list);
    }
    for (const [kind, list] of byThing)
      this.props.add(
        this.instanced(
          this.shape(`thing:${kind}`, () => thingGeometry(kind)),
          list,
          'thing',
        ),
      );
    this.view.renderer.shadowMap.needsUpdate = true;
  }

  /** 測試與說明用：現在有幾棵樹、幾顆石頭、幾間房子 */
  counts(): { trees: number; rocks: number; houses: number } {
    const { trees, rocks, houses } = this.scattered;
    return { trees: trees.length, rocks: rocks.length, houses: houses.length };
  }

  /* ---------- 天氣 ---------- */

  private setSky(d: TerrainDoc): void {
    for (const o of this.sky.children) {
      if (o instanceof Sprite) o.material.dispose();
      if (o instanceof Points) {
        o.geometry.dispose();
        (o.material as { dispose(): void }).dispose();
      }
    }
    this.sky.clear();
    this.drifting = [];
    this.fallen = null;
    const random = createRandom(d.seed + 555);
    const tint = DAYLIGHT[d.time].cloud;
    const puff = (
      art: Texture,
      alpha: number,
      at: [number, number, number],
      w: number,
      h: number,
      sway: number,
    ) => {
      const sprite = new Sprite(
        new SpriteMaterial({
          map: art,
          color: tint,
          transparent: true,
          opacity: alpha,
          depthWrite: false,
        }),
      );
      sprite.position.set(...at);
      sprite.scale.set(w, h, 1);
      sprite.renderOrder = 3;
      this.sky.add(sprite);
      this.drifting.push({ sprite, x: at[0], sway, shift: random.next() });
    };
    const clouds = Math.round(d.clouds * 0.15);
    for (let i = 0; i < clouds; i++) {
      const a = random.next() * Math.PI * 2;
      /* 不擋住正中間；浮空島的雲繞在旁邊 */
      const floating = d.outline === 'floating';
      const r = WORLD * (floating ? random.range(0.5, 0.64) : random.range(0.26, 0.58));
      const y = floating
        ? random.range(-1.6, this.highest + 0.6)
        : this.highest + random.range(0.35, 1.3);
      const w = random.range(1.7, 3.6);
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      puff(random.pick(this.cloudArt), 0.95, [x, y, z], w, w * random.range(0.42, 0.56), 0.22);
      if (random.next() < 0.6)
        puff(
          random.pick(this.cloudArt),
          0.9,
          [x + w * 0.34, y - 0.12, z + 0.2],
          w * 0.62,
          w * 0.3,
          0.22,
        );
    }
    const mist = Math.round(d.mist * 0.42);
    const sea = Math.max(0, seaLayer(d) + 1) * this.stepY;
    for (let i = 0; i < mist; i++) {
      const x = random.range(0.04, 0.96);
      const z = random.range(0.04, 0.96);
      if (insideMask(this.mask, x, z) < 0.02) continue;
      const y = Math.max(sea, this.levelAt(x, z) * this.stepY) + random.range(0.05, 0.35);
      if (y > this.highest * 0.72 + 0.3) continue;
      const w = random.range(2, 4.2);
      puff(
        random.pick(this.mistArt),
        0.62,
        [(x - 0.5) * WORLD, y, (z - 0.5) * WORLD],
        w,
        w * 0.34,
        0.3,
      );
    }
    if (d.fall !== 'none') {
      const f = FALL_LOOK[d.fall];
      const n = Math.max(8, Math.round((f.count * d.falling) / 100));
      const g = new Geometry();
      g.setAttribute('position', new Float32BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute(
        'seed',
        new Float32BufferAttribute(
          Float32Array.from({ length: n * 4 }, () => random.next()),
          4,
        ),
      );
      const m = fallMaterial();
      const u = m.uniforms;
      u.uFloor.value = 0;
      u.uBox.value.set(WORLD * 1.02, this.highest + 1.9, WORLD * 1.02);
      u.uSize.value = f.size;
      u.uLong.value = f.long;
      u.uSpeed.value = f.speed;
      u.uSway.value = f.sway;
      u.uUp.value = f.up ? 1 : 0;
      u.uAlpha.value = f.alpha;
      u.uColor.value.set(f.color);
      u.uRain.value = d.fall === 'rain' ? 1 : 0;
      this.fallen = new Points(g, m);
      this.fallen.frustumCulled = false;
      this.fallen.renderOrder = 4;
      this.sky.add(this.fallen);
    }
    this.applyPhase();
  }

  /* ---------- 地名 ---------- */

  private setNames(d: TerrainDoc): void {
    for (const o of this.names.children) (o as Sprite).material.dispose();
    this.names.clear();
    this.labelSprites = [];
    const used = new Set<string>();
    for (const l of d.labels) {
      if (!l.text.trim()) continue;
      const id = key(l.text, l.look, l.color, d.labelFont);
      used.add(id);
      const art = this.art.get(id) ?? labelArt(l, d.labelFont);
      this.art.set(id, art);
      const sprite = new Sprite(
        new SpriteMaterial({
          map: art.texture,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          sizeAttenuation: false,
        }),
      );
      sprite.center.set(...art.anchor);
      sprite.position.set((l.x - 0.5) * WORLD, this.labelY(l), (l.z - 0.5) * WORLD);
      sprite.renderOrder = 10;
      this.names.add(sprite);
      this.labelSprites.push({ sprite, art, size: d.labelSize / 100 });
    }
    for (const [id, a] of this.art)
      if (!used.has(id)) {
        a.texture.dispose();
        this.art.delete(id);
      }
    this.sizeNames();
  }

  /** 地名插在地上；剛好在一個地標上時插在它的頂端 */
  private labelY(l: Label): number {
    const d = this.doc as TerrainDoc;
    let y = Math.max(this.levelAt(l.x, l.z), seaLayer(d) + SEA_REST) * this.stepY;
    for (const t of d.things) {
      const s = THING * (t.size / 100);
      if (Math.hypot(t.x - l.x, t.z - l.z) * WORLD > 0.55 * s + 0.08) continue;
      const g = this.shape(`thing:${t.kind}`, () => thingGeometry(t.kind));
      if (!g.boundingBox) g.computeBoundingBox();
      y = Math.max(y, this.thingY(t) + (g.boundingBox?.max.y ?? 1) * s);
    }
    return y;
  }

  /** 字的大小照畫面算，拉近拉遠都一樣大 */
  private sizeNames(): void {
    const { camera } = this.view;
    const full = 2 * Math.tan((camera.fov * RAD) / 2);
    const k = this.asMap ? 0.026 : 0.031 * Math.min(1, Math.max(0.6, this.aspect));
    for (const { sprite, art, size } of this.labelSprites) {
      const h = full * k * size * art.tall;
      sprite.scale.set((h * art.ratio * 1) / 1, h, 1);
    }
  }

  /* ---------- 鏡頭 ---------- */

  /** 這個俯角下，轉一整圈都裝得下的距離，與讓上下留白一樣多的高度 */
  private frame(pitch: number, aspect: number): { distance: number; y: number } {
    const d = this.doc;
    const edge = (WORLD / 2) * (d?.outline === 'square' ? Math.SQRT2 : 1);
    const low = d ? -baseLayers(d) * this.stepY : -1;
    const air = d && d.clouds > 0 ? 0.45 : 0.25;
    /* 每一圈的最高處、底的邊，浮空島再加倒過來的山尖 */
    const rings: [number, number][] = this.peaks.map((h, i) => [
      h * this.stepY + air,
      ((i + 1) / this.peaks.length) * edge,
    ]);
    rings.push([low, edge]);
    if (d?.outline === 'floating') rings.push([low - WORLD * 0.3, edge * 0.3]);
    const p = pitch * RAD;
    const [c, s] = [Math.cos(p), Math.sin(p)];
    const tanY = Math.tan((FOV * RAD) / 2);
    const tanX = tanY * aspect;
    let y = 0;
    let distance = 40;
    for (let round = 0; round < 7; round++) {
      let top = -Infinity;
      let bottom = Infinity;
      let need = 1;
      for (const [h, r] of rings) {
        const v = h - y;
        for (const z of [-r, r]) {
          const up = v * c - z * s;
          const front = z * c + v * s;
          top = Math.max(top, up / (distance - front));
          bottom = Math.min(bottom, up / (distance - front));
          need = Math.max(need, front + Math.abs(up) / (tanY * 0.92));
        }
        need = Math.max(need, v * s + r / (tanX * 0.94));
      }
      y += (((top + bottom) / 2) * distance) / Math.max(0.35, c);
      distance = need;
      /* 從正上方看時，上下移動看不出來 */
      if (c < 0.2) y = 0;
    }
    return { distance, y };
  }

  private readLook(): Look {
    const { camera, controls } = this.view;
    const pitch = 90 - controls.getPolarAngle() / RAD;
    const f = this.frame(pitch, this.aspect);
    return {
      yaw: controls.getAzimuthalAngle() / RAD,
      pitch,
      zoom: f.distance / camera.position.distanceTo(controls.target),
      x: controls.target.x,
      y: controls.target.y - f.y,
      z: controls.target.z,
    };
  }

  private fitDepth(): void {
    const { camera, controls } = this.view;
    const dist = camera.position.distanceTo(controls.target);
    const near = Math.max(0.1, dist - 14);
    const far = dist + 22;
    if (Math.abs(camera.near - near) > 0.05 || Math.abs(camera.far - far) > 0.05) {
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
  }

  private aim(look: Look): void {
    const { camera, controls } = this.view;
    const pitch = Math.min(89.9, look.pitch);
    const f = this.frame(pitch, this.aspect);
    const dist = f.distance / look.zoom;
    this.placing = true;
    controls.enableDamping = false;
    controls.minDistance = 0;
    controls.maxDistance = Infinity;
    controls.minPolarAngle = 0;
    controls.update();
    camera.fov = FOV;
    controls.target.set(look.x, f.y + look.y, look.z);
    const a = look.yaw * RAD;
    const b = pitch * RAD;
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
    this.fitDepth();
    this.sizeNames();
    this.view.invalidate();
  }

  setLook(look: Look): void {
    this.look = { ...look };
    if (!this.asMap) this.aim(this.look);
  }
  getLook(): Look {
    return this.look;
  }

  /** 畫面的比例與繪圖緩衝區的大小 */
  resize(width: number, height: number): void {
    const changed = Math.abs(this.aspect - width / height) > 1e-3;
    this.view.setSize(width, height);
    this.aspect = width / height;
    if (changed) {
      if (this.asMap) this.aimMap();
      else this.aim(this.look);
    }
  }

  /** 換成俯視地圖（剛好是地形的正方形），或換回來 */
  setMap(on: boolean): void {
    if (this.asMap === on) return;
    this.asMap = on;
    this.view.controls.enabled = !on;
    this.sky.visible = !on;
    this.shade.visible = !on && this.doc?.outline !== 'floating';
    if (on) this.aimMap();
    else this.aim(this.look);
    this.showGrid();
  }
  get map(): boolean {
    return this.asMap;
  }
  private aimMap(): void {
    const { camera, controls } = this.view;
    this.placing = true;
    controls.enableDamping = false;
    controls.minDistance = 0;
    controls.maxDistance = Infinity;
    controls.minPolarAngle = 0;
    controls.update();
    camera.fov = MAP_FOV;
    const dist = WORLD / 2 / Math.tan((MAP_FOV * RAD) / 2);
    controls.target.set(0, 0, 0);
    camera.position.set(0, dist, 0.001);
    camera.updateProjectionMatrix();
    controls.update();
    this.placing = false;
    this.fitDepth();
    this.sizeNames();
    this.view.invalidate();
  }

  private gridWanted: { cells: number; color: string } | null = null;
  setGrid(grid: { cells: number; color: string } | null): void {
    this.gridWanted = grid;
    this.showGrid();
  }
  private showGrid(): void {
    const g = this.gridWanted;
    this.grid.visible = this.asMap && !!g;
    if (g) {
      const p: number[] = [];
      const y = this.highest + 1;
      for (let i = 0; i <= g.cells; i++) {
        const v = (i / g.cells - 0.5) * WORLD * 0.9995;
        p.push(v, y, -WORLD / 2, v, y, WORLD / 2, -WORLD / 2, y, v, WORLD / 2, y, v);
      }
      this.grid.geometry.dispose();
      this.grid.geometry = new Geometry();
      this.grid.geometry.setAttribute('position', new Float32BufferAttribute(p, 3));
      (this.grid.material as LineBasicMaterial).color.set(g.color);
    }
    this.view.invalidate();
  }
  showNames(on: boolean): void {
    this.names.visible = on;
    this.view.invalidate();
  }

  /* ---------- 動畫 ---------- */

  /** 0～1 的一輪：水、雲、落下物；頭尾接得起來 */
  setPhase(p: number): void {
    this.phase = ((p % 1) + 1) % 1;
    this.applyPhase();
    this.view.invalidate();
  }
  private applyPhase(): void {
    this.water.uniforms.uTime.value = this.phase;
    for (const c of this.drifting)
      c.sprite.position.x = c.x + Math.sin((this.phase + c.shift) * Math.PI * 2) * c.sway;
    if (this.fallen) {
      const u = (this.fallen.material as unknown as { uniforms: Record<string, { value: number }> })
        .uniforms;
      u.uTime.value = this.phase;
    }
  }
  /** 播放：一輪幾秒；null＝停在現在 */
  play(seconds: number | null): void {
    this.playing = seconds;
    this.view.invalidate();
  }
  private tick(dt: number): boolean {
    if (this.fallen)
      (
        this.fallen.material as unknown as { uniforms: Record<string, { value: number }> }
      ).uniforms.uPixels.value =
        this.view.size.height * (this.asMap ? 1 : Math.min(3, this.look.zoom));
    let changed = false;
    if (this.stroke && this.dirty) {
      this.flush();
      changed = true;
    }
    if (this.playing) {
      this.phase = (this.phase + dt / this.playing) % 1;
      this.applyPhase();
      changed = true;
    }
    return changed;
  }

  /* ---------- 雕刻與點選 ---------- */

  /** 開始一筆；(x, z) 是 0～1 */
  beginStroke(stroke: Stroke, x: number, z: number): void {
    this.stroke = { stroke, state: brushState(this.land, x, z) };
    this.addDab(x, z);
  }
  addDab(x: number, z: number): void {
    if (!this.stroke) return;
    const { stroke, state } = this.stroke;
    this.dirty = joinDirty(this.dirty, dab(this.land, stroke, x, z, state));
    this.view.invalidate();
  }
  /** 放開：commit 把筆畫寫進文件並回傳文件裡的清單；畫面已經是最新的，不用重算 */
  endStroke(commit: () => readonly Stroke[]): void {
    const s = this.stroke;
    this.stroke = null;
    if (!s) return;
    this.flush();
    this.applied = commit();
    if (this.doc) {
      this.seen.scatter = '';
      this.seen.sky = SHAPES_LAND.has(s.stroke.brush) ? '' : this.seen.sky;
      this.seen.names = '';
      this.update({ ...this.doc, strokes: this.applied as Stroke[] });
    }
  }

  /** 不要這一筆：從文件裡的筆畫重做 */
  cancelStroke(): void {
    if (!this.stroke || !this.doc) return;
    this.stroke = null;
    this.land = freshLand(this.base);
    this.applied = [];
    this.rebuildAll = true;
    this.update(this.doc);
  }

  private toNdc(clientX: number, clientY: number): [number, number] {
    const r = this.view.canvas.getBoundingClientRect();
    return [((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2];
  }

  /** 畫面上的一點打到地形（或水面）的哪裡；沒打到是 null */
  pick(clientX: number, clientY: number): StageHit | null {
    const d = this.doc;
    if (!d) return null;
    const { camera } = this.view;
    const [nx, ny] = this.toNdc(clientX, clientY);
    const from = new Vector3(nx, ny, -1).unproject(camera);
    const to = new Vector3(nx, ny, 1).unproject(camera);
    const dir = to.sub(from).normalize();
    const step = this.stepY;
    const seaY = seaLayer(d) < 0 ? -Infinity : (seaLayer(d) + SEA_REST) * step;
    const at = (t: number) => {
      const p = from.clone().addScaledVector(dir, t);
      const x = p.x / WORLD + 0.5;
      const z = p.z / WORLD + 0.5;
      const inside = x >= 0 && x <= 1 && z >= 0 && z <= 1 && insideMask(this.mask, x, z) >= 0;
      const y = inside ? Math.max(seaY, this.levelAt(x, z) * step) : -Infinity;
      return { x, z, y, under: p.y <= y };
    };
    /* 從最高的平面往下走，碰到就停 */
    const top = this.highest + step;
    if (dir.y > -1e-4) return null;
    let t = Math.max(0, (top - from.y) / dir.y);
    const end = (-baseLayers(d) * step - from.y) / dir.y;
    const stride = 0.045;
    for (; t < end; t += stride) {
      if (!at(t).under) continue;
      let a = Math.max(0, t - stride);
      let b = t;
      for (let i = 0; i < 9; i++) {
        const m = (a + b) / 2;
        if (at(m).under) b = m;
        else a = m;
      }
      const hit = at(b);
      return { x: hit.x, z: hit.z, y: hit.y };
    }
    return null;
  }

  /** 世界座標在畫布上的位置（CSS px，從畫布左上角） */
  private onScreen(p: Vector3): { x: number; y: number } {
    const r = this.view.canvas.getBoundingClientRect();
    const v = p.project(this.view.camera);
    return { x: ((v.x + 1) / 2) * r.width, y: ((1 - v.y) / 2) * r.height };
  }
  /** 點到哪一個地標；沒有是 null */
  pickThing(clientX: number, clientY: number): string | null {
    const d = this.doc;
    if (!d) return null;
    const r = this.view.canvas.getBoundingClientRect();
    let best: { id: string; far: number } | null = null;
    for (const t of d.things) {
      const s = THING * (t.size / 100);
      const g = this.shape(`thing:${t.kind}`, () => thingGeometry(t.kind));
      if (!g.boundingBox) g.computeBoundingBox();
      const tall = (g.boundingBox?.max.y ?? 1) * s;
      const y = this.thingY(t);
      const foot = this.onScreen(new Vector3((t.x - 0.5) * WORLD, y, (t.z - 0.5) * WORLD));
      const head = this.onScreen(new Vector3((t.x - 0.5) * WORLD, y + tall, (t.z - 0.5) * WORLD));
      const px = clientX - r.left;
      const py = clientY - r.top;
      const mid = { x: (foot.x + head.x) / 2, y: (foot.y + head.y) / 2 };
      const reach = Math.max(14, Math.hypot(foot.x - head.x, foot.y - head.y) * 0.62);
      const far = Math.hypot(px - mid.x, py - mid.y);
      if (far < reach && (!best || far < best.far)) best = { id: t.id, far };
    }
    return best?.id ?? null;
  }
  pickLabel(clientX: number, clientY: number): string | null {
    const d = this.doc;
    if (!d) return null;
    const r = this.view.canvas.getBoundingClientRect();
    const px = clientX - r.left;
    const py = clientY - r.top;
    const shown = d.labels.filter((l) => l.text.trim());
    for (let i = shown.length - 1; i >= 0; i--) {
      const { sprite, art } = this.labelSprites[i] ?? {};
      if (!sprite || !art) continue;
      const at = this.onScreen(sprite.position.clone());
      const h = (sprite.scale.y / (2 * Math.tan((this.view.camera.fov * RAD) / 2))) * r.height;
      const w = h * art.ratio;
      const left = at.x - w * art.anchor[0];
      if (px >= left && px <= left + w && py <= at.y + 4 && py >= at.y - h) return shown[i].id;
    }
    return null;
  }

  /** 筆刷的圈、選到的東西的圈；null＝不顯示 */
  setRing(c: { x: number; z: number; r: number } | null): void {
    const show = !!c && !this.asMap;
    if (this.ring.visible !== show) this.view.invalidate();
    this.ring.visible = show;
    this.ringBack.visible = show;
    if (!c || !this.doc) return;
    const sea = seaLayer(this.doc);
    for (const [line, lift, grow] of [
      [this.ring, 0.03, 1],
      [this.ringBack, 0.02, 1.012],
    ] as const) {
      const a = line.geometry.getAttribute('position');
      for (let i = 0; i < a.count; i++) {
        const t = (i / a.count) * Math.PI * 2;
        const x = c.x + Math.cos(t) * c.r * grow;
        const z = c.z + Math.sin(t) * c.r * grow;
        const inside = insideMask(
          this.mask,
          Math.min(1, Math.max(0, x)),
          Math.min(1, Math.max(0, z)),
        );
        const y = inside < 0 ? 0 : Math.max(this.levelAt(x, z), sea + SEA_REST) * this.stepY;
        a.setXYZ(i, (x - 0.5) * WORLD, y + lift, (z - 0.5) * WORLD);
      }
      a.needsUpdate = true;
    }
    this.view.invalidate();
  }
  /** 一個地標佔多大（0～1） */
  static reach(size: number): number {
    return (0.8 * THING * (size / 100)) / WORLD;
  }

  /* ---------- 輸出 ---------- */

  private kept: {
    width: number;
    height: number;
    phase: number;
    playing: number | null;
    map: boolean;
    names: boolean;
  } | null = null;
  /** 開始連續擷取：停住預覽、收起圈圈 */
  beginShots(): void {
    this.kept = {
      ...this.view.size,
      phase: this.phase,
      playing: this.playing,
      map: this.asMap,
      names: this.names.visible,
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
    this.names.visible = k.names;
    this.showGrid();
    this.resize(k.width, k.height);
    if (k.map) this.aimMap();
    else this.aim(this.look);
    this.playing = k.playing;
    this.setPhase(k.phase);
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
  /** 俯視地圖：剛好是地形的正方形 */
  shootMap(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    size: number,
    names: boolean,
  ): void {
    this.setMap(true);
    this.grid.visible = false;
    this.names.visible = names;
    const k = size <= 2048 ? 2 : 1;
    this.resize(size * k, size * k);
    this.aimMap();
    this.drawTo(ctx, size, size);
  }
  private drawTo(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    width: number,
    height: number,
  ): void {
    this.tick(0);
    this.view.render();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.view.canvas, 0, 0, width, height);
    ctx.restore();
  }

  /** 列印用的 STL：地形本身（沒有樹和房子），水面填平 */
  stl(mm: number): Uint8Array<ArrayBuffer> {
    const d = this.doc as TerrainDoc;
    const sea = seaLayer(d);
    const input = this.slab(true);
    if (sea >= 0) {
      /* 水面以下填到水面那一層，印出來是平的 */
      const floor = (sea + 0.5) / d.layers;
      input.height = this.land.height.map((h) => Math.max(h, floor));
    }
    return solidStl({ ...input, sea: -1 }, mm, this.stepY / WORLD);
  }

  /** GLB：整個模型（地形、水、樹、房子、地標），y 往上、單位公尺 */
  async glb(mm: number): Promise<Uint8Array> {
    const d = this.doc as TerrainDoc;
    const k = mm / 1000 / WORLD;
    const out = new Group();
    out.scale.setScalar(k);
    const base = baseLayers(d) * this.stepY;
    const lift = new Group();
    lift.position.y = base;
    out.add(lift);
    const collect = (
      list: { g: BufferGeometry; m: Matrix4; tint?: Color; color?: Color }[],
      name: string,
      material: MeshStandardMaterial,
    ) => {
      let n = 0;
      for (const v of list) n += v.g.getAttribute('position').count;
      if (!n) {
        material.dispose();
        return;
      }
      const position = new Float32Array(n * 3);
      const normal = new Float32Array(n * 3);
      const color = new Float32Array(n * 3);
      let o = 0;
      const p = new Vector3();
      for (const v of list) {
        const pa = v.g.getAttribute('position');
        const na = v.g.getAttribute('normal');
        const ca = v.g.getAttribute('color');
        const part = v.g.getAttribute('part');
        const info = v.g.getAttribute('info');
        const turn = v.m.clone().invert().transpose();
        for (let i = 0; i < pa.count; i++, o += 3) {
          p.fromBufferAttribute(pa, i).applyMatrix4(v.m).toArray(position, o);
          p.fromBufferAttribute(na, i).transformDirection(turn).toArray(normal, o);
          const own = part && part.getX(i) > 0.5 && part.getX(i) < 1.5 ? v.tint : undefined;
          const dark = info ? info.getZ(i) : 1;
          color[o] = (v.color?.r ?? ca.getX(i)) * (own?.r ?? 1) * dark;
          color[o + 1] = (v.color?.g ?? ca.getY(i)) * (own?.g ?? 1) * dark;
          color[o + 2] = (v.color?.b ?? ca.getZ(i)) * (own?.b ?? 1) * dark;
        }
      }
      const g = new Geometry();
      g.setAttribute('position', new Float32BufferAttribute(position, 3));
      g.setAttribute('normal', new Float32BufferAttribute(normal, 3));
      g.setAttribute('color', new Float32BufferAttribute(color, 3));
      const mesh = new Mesh(g, material);
      mesh.name = name;
      lift.add(mesh);
    };
    const plain = () =>
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    this.root.updateMatrixWorld(true);
    /* 地形做成封閉的（有底面） */
    const input = this.slab(true);
    const landList: { g: BufferGeometry; m: Matrix4 }[] = [];
    for (let i = 0; i < this.chunks.length; i++) {
      const made = buildChunk(input, i % CHUNKS, Math.floor(i / CHUNKS)).land;
      const g = new Geometry();
      g.setAttribute('position', new Float32BufferAttribute(made.position, 3));
      g.setAttribute('normal', new Float32BufferAttribute(made.normal, 3));
      g.setAttribute('color', new Float32BufferAttribute(made.color, 3));
      g.setAttribute('info', new Float32BufferAttribute(made.info, 3));
      landList.push({ g, m: this.ground.matrixWorld });
    }
    collect(landList, 'land', plain());
    for (const v of landList) v.g.dispose();
    if (d.liquid !== 'none') {
      const u = this.water.uniforms;
      const c = u.uShallow.value.clone().lerp(u.uDeep.value, 0.45);
      collect(
        this.chunks
          .filter((v) => v.water.visible)
          .map((v) => ({ g: v.water.geometry, m: this.ground.matrixWorld, color: c })),
        'water',
        new MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.25,
          metalness: 0,
          transparent: d.liquid !== 'lava',
          opacity: d.liquid === 'lava' ? 1 : 0.86,
        }),
      );
    }
    const list: { g: BufferGeometry; m: Matrix4; tint: Color }[] = [];
    for (const o of this.props.children)
      if (o instanceof InstancedMesh)
        for (let i = 0; i < o.count; i++) {
          const m = new Matrix4();
          o.getMatrixAt(i, m);
          list.push({
            g: o.geometry,
            m,
            tint: new Color().fromBufferAttribute(
              o.geometry.getAttribute('tint') as InstancedBufferAttribute,
              i,
            ),
          });
        }
    collect(list, 'props', plain());
    try {
      return await exportGlb(out);
    } finally {
      disposeObject(out);
    }
  }

  dispose(): void {
    this.onLook = null;
    for (const a of this.art.values()) a.texture.dispose();
    for (const g of this.shapes.values()) g.dispose();
    for (const t of [...this.cloudArt, ...this.mistArt]) t.dispose();
    disposeObject(this.root);
    this.view.dispose();
  }
}

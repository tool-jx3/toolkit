/**
 * DAZ 的角色站到畫面上（規格 3.3）：骨架、體型滑桿、衣服跟著體型、手肘膝蓋彎起來的形狀修正。
 *
 * 裡面的單位都是公分，最外層縮成公尺。體型改了就把整個形狀重算一次（骨頭的大小也直接算進形狀裡）；
 * 擺姿勢時只加「看骨頭角度」的那幾個修正，其餘交給顯示卡。
 */
import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Euler,
  Group,
  type Material,
  Matrix4,
  Mesh,
  type MeshPhysicalMaterial,
  type Object3D,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Vector3,
} from 'three';
import type { Body, Dial, Part, Shelf } from '../body';
import { findHuman } from '../names';
import type { DazApi } from './api';
import {
  buildMesh,
  carry,
  edgesOf,
  keepOut,
  type Near,
  nearest,
  normalsOf,
  smooth,
  topWeights,
} from './build';
import { type DazMorph, type DazNode, keyFor, type Offsets, type Order, type Vec3 } from './dson';
import { Graph } from './formula';
import type { DazPose, Loaded, Piece } from './pack';
import type { Surface, SurfaceChange } from './surface';

const RAD = Math.PI / 180;
const AXES = ['x', 'y', 'z'] as const;
/** DAZ 的「XYZ」是先轉 X；three 的「XYZ」是先轉 Z，剛好相反 */
const flip = (o: Order): Euler['order'] => [...o].reverse().join('') as Euler['order'];
const orientOf = ([x, y, z]: Vec3): Quaternion =>
  new Quaternion().setFromEuler(new Euler(x * RAD, y * RAD, z * RAD, 'ZYX'));
/** 骨頭自己的座標軸上轉幾度 → 相對父節點怎麼轉 */
export const turnOf = (deg: readonly number[], order: Order, orient: Quaternion): Quaternion =>
  orient
    .clone()
    .multiply(
      new Quaternion().setFromEuler(
        new Euler(deg[0]! * RAD, deg[1]! * RAD, deg[2]! * RAD, flip(order)),
      ),
    )
    .multiply(orient.clone().invert());
/** 反過來：相對父節點怎麼轉 → 三個軸幾度 */
export const degreesOf = (q: Quaternion, order: Order, orient: Quaternion): Vec3 => {
  const e = new Euler().setFromQuaternion(
    orient.clone().invert().multiply(q).multiply(orient),
    flip(order),
  );
  return [e.x / RAD, e.y / RAD, e.z / RAD];
};

/** 材質由外面做（要載入貼圖）；這裡只負責放上去 */
export interface Looks {
  make(s: Surface, dual: boolean): MeshPhysicalMaterial;
  dress(m: MeshPhysicalMaterial, s: Surface): void;
  change(m: MeshPhysicalMaterial, c: SurfaceChange): void;
}

interface Joint {
  node: DazNode;
  bone: Object3D;
  up: Joint | null;
  /** 現在的體型下在哪裡 */
  at: Vector3;
  orient: Quaternion;
  scale: Matrix4;
  own: Matrix4;
  /** 站著的時候就有往旁邊移（鞋跟、體型的位移） */
  moved: boolean;
}
interface Shape {
  morph: DazMorph;
  offsets: Offsets | null | undefined;
}
interface Skinned {
  part: Part;
  piece: Piece;
  mesh: SkinnedMesh;
  materials: MeshPhysicalMaterial[];
  src: Uint32Array;
  graph: Graph;
  shapes: Map<string, Shape>;
  /** 要看骨頭角度的形狀 */
  moving: string[];
  /** 上一次加了多少 */
  used: string;
  weights: { at: Uint16Array; weight: Float32Array };
  joints: Joint[];
  /** 體型算好的樣子（還沒彎） */
  rest: Float32Array;
  /** 彎起來多移動多少（原本的點） */
  live: Float32Array;
  normals: Float32Array;
  near: Near | null;
  edges: Uint32Array | null;
}

export class DazBody implements Body {
  readonly source = 'daz' as const;
  readonly scene = new Group();
  readonly name: string;
  readonly nodes: Object3D[] = [];
  readonly human = new Map<string, Object3D>();
  readonly twist = new Map<string, Object3D>();
  readonly parts: Part[] = [];
  readonly clips = [];
  dials: Dial[] = [];
  /** 同一個檔裡沒有放上來的人 */
  readonly left: string[] = [];
  /** 衣服往外放鬆幾公分 */
  loose = 0;
  /** 形狀改了：外面要重新量身高、頭髮重新綁 */
  onReshape: () => void = () => undefined;

  private readonly frame = new Group();
  private readonly joints = new Map<string, Joint>();
  private readonly skins: Skinned[] = [];
  private readonly graph = new Graph();
  /** 被算式帶著轉的骨頭（Genesis 9 的扭轉骨） */
  private driven = new Map<string, Joint>();
  private readTurns: Joint[] = [];
  private dead = false;

  constructor(
    private readonly api: Pick<DazApi, 'offsets' | 'morphFiles' | 'morphs'>,
    private readonly looks: Looks,
    loaded: Loaded,
  ) {
    this.name = loaded.label;
    this.scene.name = loaded.label;
    this.scene.scale.setScalar(0.01);
    this.scene.add(this.frame);
    const main = loaded.pieces.find((p) => p.shelf === 'figure' && p.skin && !p.follows);
    if (main) {
      for (const n of main.nodes) this.addJoint(n, n.parent, this.graph);
      const found = findHuman(
        main.nodes.map((n) => ({
          name: n.name,
          parent: main.nodes.findIndex((p) => p.id === n.parent),
        })),
      );
      for (const [k, i] of found.human) this.human.set(k, this.joints.get(main.nodes[i]!.id)!.bone);
      for (const [k, i] of found.twist) this.twist.set(k, this.joints.get(main.nodes[i]!.id)!.bone);
      this.addPiece(main);
    }
    for (const p of loaded.pieces) {
      if (p === main) continue;
      /* 一次看一個人：第二個人的骨頭名字一樣，會疊在一起 */
      if (main && p.shelf === 'figure' && p.skin && !p.follows) this.left.push(p.label);
      else this.addPiece(p);
    }
  }
  get isFigure(): boolean {
    return this.joints.size > 0;
  }

  /* ---------- 骨架 ---------- */

  private addJoint(n: DazNode, parent: string | null, graph: Graph): Joint {
    const up = (parent && this.joints.get(parent)) || null;
    const bone = new Bone();
    bone.name = n.name;
    (up?.bone ?? this.frame).add(bone);
    const j: Joint = {
      node: n,
      bone,
      up,
      at: new Vector3(...n.center),
      orient: orientOf(n.orient),
      scale: new Matrix4(),
      own: new Matrix4(),
      moved: false,
    };
    this.joints.set(n.id, j);
    this.nodes.push(bone);
    AXES.forEach((a, i) => {
      graph.define(keyFor(n.id, `center_point/${a}`), n.center[i]!);
      graph.define(keyFor(n.id, `end_point/${a}`), n.end[i]!);
      graph.define(keyFor(n.id, `orientation/${a}`), n.orient[i]!);
      graph.define(keyFor(n.id, `rotation/${a}`), 0);
      graph.define(keyFor(n.id, `translation/${a}`), 0);
      graph.define(keyFor(n.id, `scale/${a}`), n.scale[i]!);
    });
    graph.define(keyFor(n.id, 'scale/general'), n.scale[3]);
    graph.add(n.formulas);
    return j;
  }
  /** 體型改了：每根骨頭現在在哪裡、多大 */
  private placeJoints(): void {
    const g = this.graph.value;
    const three = (id: string, what: string): Vec3 =>
      AXES.map((a) => g(keyFor(id, `${what}/${a}`))) as Vec3;
    const local = new Matrix4();
    for (const j of this.joints.values()) {
      const { id } = j.node;
      const center = new Vector3(...three(id, 'center_point'));
      j.orient = orientOf(three(id, 'orientation'));
      const s = new Vector3(...three(id, 'scale')).multiplyScalar(g(keyFor(id, 'scale/general')));
      const o = new Matrix4().makeRotationFromQuaternion(j.orient);
      j.own = o
        .clone()
        .multiply(local.makeScale(s.x, s.y, s.z))
        .multiply(o.clone().transpose());
      const move = new Vector3(...three(id, 'translation'));
      j.moved = move.lengthSq() > 1e-8 || !!j.up?.moved || (!!j.up && !isPlain(j.up));
      if (!j.up) {
        j.at.copy(center).add(move);
        j.scale.copy(j.own);
        j.bone.position.copy(j.at);
        continue;
      }
      const upCenter = new Vector3(...three(j.up.node.id, 'center_point'));
      const step = center.clone().sub(upCenter).add(move).applyMatrix4(j.up.scale);
      j.at.copy(j.up.at).add(step);
      j.bone.position.copy(step);
      const inherits = j.node.inheritsScale ?? !(j.node.bone && j.up.node.bone);
      j.scale.copy(j.up.scale);
      if (!inherits && Math.abs(j.up.own.determinant()) > 1e-9)
        j.scale.multiply(j.up.own.clone().invert());
      j.scale.multiply(j.own);
    }
    this.restAt.clear();
    for (const j of this.joints.values()) this.restAt.set(j.bone, j.bone.position.clone());
  }
  private readonly restAt = new Map<Object3D, Vector3>();
  toRest(): void {
    for (const j of this.joints.values()) {
      j.bone.quaternion.identity();
      const at = this.restAt.get(j.bone);
      if (at) j.bone.position.copy(at);
    }
    this.turnDriven();
  }

  /* ---------- 一件一件放上來 ---------- */

  /** 穿上衣服、放上頭髮；回傳新的那幾件 */
  add(loaded: Loaded): Part[] {
    const before = this.parts.length;
    for (const p of loaded.pieces) if (!(p.shelf === 'figure' && !p.follows)) this.addPiece(p);
    return this.parts.slice(before);
  }
  remove(id: string): void {
    const at = this.parts.findIndex((p) => p.id === id);
    if (at < 0) return;
    const [part] = this.parts.splice(at, 1);
    part!.object.removeFromParent();
    for (const m of part!.meshes) {
      m.geometry.dispose();
      for (const x of [m.material].flat()) x.dispose();
      if (m instanceof SkinnedMesh) m.skeleton.dispose();
    }
    const s = this.skins.findIndex((k) => k.part === part);
    if (s >= 0) this.skins.splice(s, 1);
    if (part!.shelf === 'figure') this.rebuildHidden();
  }
  private freeId(id: string): string {
    let out = id;
    for (let i = 2; this.parts.some((p) => p.id === out); i++) out = `${id} ${i}`;
    return out;
  }
  private addPiece(piece: Piece): void {
    const skinned = !!piece.skin && this.isFigure;
    const main = skinned && !piece.follows && !this.skins.length;
    const materials = piece.surfaces.map((s) => {
      const m = this.looks.make(s, skinned && piece.skin!.mode === 'dual');
      this.looks.dress(m, s);
      return m;
    });
    const built = buildMesh(piece.mesh, piece.uvs, piece.uvOfMat);
    const geometry = new BufferGeometry();
    const count = built.src.length;
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('uv', new BufferAttribute(built.uv, 2));
    geometry.setIndex(new BufferAttribute(built.index, 1));
    /* 半透明的排在最後畫 */
    const late = (m: number) => (piece.surfaces[m]?.kind === 'glass' ? 1 : 0);
    for (const g of [...built.groups].sort((a, b) => late(a.mat) - late(b.mat)))
      geometry.addGroup(g.start, g.count, g.mat);
    const part: Part = {
      id: this.freeId(piece.id),
      label: piece.label,
      shelf: piece.shelf as Shelf,
      loose: !main,
      object: new Group(),
      meshes: [],
    };
    const n = piece.mesh.points.length / 3;
    if (!skinned) {
      const normals = new Float32Array(n * 3);
      normalsOf(piece.mesh.points, piece.mesh.faces, normals);
      const mesh = new Mesh(geometry, materials);
      spread(geometry, built.src, piece.mesh.points, normals);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.hang(piece, mesh, part);
      part.meshes.push(mesh);
      this.parts.push(part);
      return;
    }
    const graph = main ? this.graph : new Graph(this.graph);
    /* 衣服自己多出來的骨頭（裙襬、領帶） */
    if (!main)
      for (const node of piece.nodes)
        if (node.bone && !this.joints.has(node.id)) {
          const j = this.addJoint(node, node.parent, this.graph);
          this.restAt.set(j.bone, j.bone.position.clone());
        }
    const joints: Joint[] = [];
    const order = new Map<string, number>();
    const root = this.joints.values().next().value!;
    const weights = topWeights(piece.skin!, n, (id) => {
      let i = order.get(id);
      if (i === undefined) {
        i = joints.push(this.joints.get(id) ?? root) - 1;
        order.set(id, i);
      }
      return i;
    });
    const skinIndex = new Uint16Array(count * 4);
    const skinWeight = new Float32Array(count * 4);
    built.src.forEach((v, i) => {
      for (let k = 0; k < 4; k++) {
        skinIndex[i * 4 + k] = weights.at[v * 4 + k]!;
        skinWeight[i * 4 + k] = weights.weight[v * 4 + k]!;
      }
    });
    geometry.setAttribute('skinIndex', new BufferAttribute(skinIndex, 4));
    geometry.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4));
    const mesh = new SkinnedMesh(geometry, materials);
    mesh.name = piece.label;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.bind(new Skeleton(joints.map((j) => j.bone as Bone)), new Matrix4());
    part.object = mesh;
    part.meshes.push(mesh);
    this.frame.add(mesh);
    const body = this.skins[0];
    const s: Skinned = {
      part,
      piece,
      mesh,
      materials,
      src: built.src,
      graph,
      shapes: new Map(),
      moving: [],
      used: '',
      weights,
      joints,
      rest: piece.mesh.points.slice(),
      live: new Float32Array(n * 3),
      normals: new Float32Array(n * 3),
      near: main || !body ? null : nearest(piece.mesh.points, body.piece.mesh.points),
      edges: main || !body ? null : edgesOf(piece.mesh.faces),
    };
    this.parts.push(part);
    this.skins.push(s);
    for (const [id, v] of piece.dials) graph.define(keyFor(id, 'value'), v);
    this.learn(s, piece.morphs);
    if (piece.mesh.graft) this.rebuildHidden();
  }
  /** 硬的東西：跟著一根骨頭 */
  private hang(piece: Piece, mesh: Mesh, part: Part): void {
    const own = piece.nodes[0]!;
    const byName = (id: string) =>
      this.joints.get(id) ?? [...this.joints.values()].find((j) => j.node.name === id);
    const human = (bone: string) =>
      [...this.joints.values()].find((j) => j.bone === this.human.get(bone));
    const to =
      piece.hangs === null && this.isFigure && piece.shelf === 'prop'
        ? undefined
        : piece.hangs
          ? byName(piece.hangs)
          : human(piece.shelf === 'hair' ? 'head' : 'hips');
    const center = new Vector3(...own.center);
    const holder = part.object;
    holder.name = piece.label;
    holder.position.copy(center).add(new Vector3(...piece.place.move));
    if (to) holder.position.sub(new Vector3(...to.node.center));
    holder.quaternion.copy(turnOf(piece.place.turn, own.order, orientOf(own.orient)));
    holder.scale.set(...piece.place.scale);
    mesh.position.copy(center).negate();
    holder.add(mesh);
    (to?.bone ?? this.frame).add(holder);
  }
  /** 蓋掉身體幾個面的零件（尾巴、獸耳那種接在身上的） */
  private rebuildHidden(): void {
    const body = this.skins[0];
    if (!body) return;
    const hidden = new Set<number>();
    for (const s of this.skins)
      if (s !== body && s.piece.mesh.graft?.points === body.piece.mesh.points.length / 3)
        for (const f of s.piece.mesh.graft.hidden) hidden.add(f);
    const { piece, mesh } = body;
    const now = buildMesh(piece.mesh, piece.uvs, piece.uvOfMat, hidden);
    if (now.src.length > body.src.length) return;
    /* 點不變、只少幾個面：重做索引，點的編號照原本的找回來 */
    const full = buildMesh(piece.mesh, piece.uvs, piece.uvOfMat);
    const at = new Map<string, number>();
    full.src.forEach((v, i) => {
      at.set(`${v}|${full.uv[i * 2]}|${full.uv[i * 2 + 1]}`, i);
    });
    const back = Array.from(
      now.src,
      (v, i) => at.get(`${v}|${now.uv[i * 2]}|${now.uv[i * 2 + 1]}`) ?? 0,
    );
    const g = mesh.geometry;
    g.setIndex(
      new BufferAttribute(
        now.index.map((i) => back[i]!),
        1,
      ),
    );
    g.clearGroups();
    const late = (m: number) => (piece.surfaces[m]?.kind === 'glass' ? 1 : 0);
    for (const x of now.groups.sort((a, b) => late(a.mat) - late(b.mat)))
      g.addGroup(x.start, x.count, x.mat);
  }

  /* ---------- 滑桿 ---------- */

  /** 認識幾個變形：滑桿、算式；形狀等用到再讀 */
  private learn(s: Skinned, morphs: readonly DazMorph[]): void {
    const points = s.piece.mesh.points.length / 3;
    const main = s === this.skins[0];
    for (const m of morphs) {
      if (s.shapes.has(m.id)) continue;
      const fits = m.shape && (m.points < 0 || m.points === points);
      s.shapes.set(m.id, { morph: m, offsets: fits ? undefined : null });
      const key = keyFor(m.id, 'value');
      s.graph.define(
        key,
        s.graph.raw(key) ?? m.value,
        m.clamped ? { min: m.min, max: m.max } : null,
      );
      /* 衣服附的算式只管自己；身體已經有的骨頭位置不能再改一次 */
      s.graph.add(
        main
          ? m.formulas
          : m.formulas.filter((f) => f.out.endsWith('?value') || !this.graph.has(f.out)),
      );
    }
  }
  /** 找資料夾裡全部的變形；一次讀幾個，有進度 */
  async scan(onProgress: (done: number, all: number) => void): Promise<void> {
    const done = new Set<Skinned>();
    for (;;) {
      const s = this.skins.find((k) => !done.has(k) && !this.scanned.has(k));
      if (!s || this.dead) return;
      done.add(s);
      const files = await this.api.morphFiles(s.piece.morphFolder);
      const main = s === this.skins[0];
      for (let i = 0; i < files.length; i += 40) {
        const got = await this.api.morphs(files.slice(i, i + 40));
        if (this.dead) return;
        if (!this.skins.includes(s)) break;
        this.learn(s, got);
        if (main) onProgress(Math.min(files.length, i + 40), files.length);
      }
      this.scanned.add(s);
      if (main) this.listDials(s);
      await this.reshape();
    }
  }
  private readonly scanned = new WeakSet<Skinned>();
  private listDials(s: Skinned): void {
    const from = new Map(s.piece.dials);
    for (const [id, x] of s.shapes) this.start.set(id, from.get(id) ?? x.morph.value);
    this.dials = [...s.shapes.values()]
      .map((x) => x.morph)
      .filter(
        (m) =>
          m.visible &&
          (m.shape || m.formulas.length > 0) &&
          !/^[pef]?_?(?:body_)?(?:JCM|CBS|MCM|FLEX)/i.test(m.id) &&
          !/hidden|corrective|\bjcm\b/i.test(m.group),
      )
      .map((m) => ({
        id: m.id,
        label: m.label,
        group: m.group.replace(/^\/+|\/+$/g, '').replace(/\/+/g, ' / ') || '其他',
        min: Math.max(-2, m.min),
        max: Math.min(2, Math.max(m.max, m.min + 0.01)),
      }));
  }
  private readonly start = new Map<string, number>();
  first(id: string): number {
    return this.start.get(id) ?? 0;
  }
  setDial(id: string, value: number): void {
    if (this.graph.raw(keyFor(id, 'value')) === value) return;
    this.graph.set(keyFor(id, 'value'), value);
    this.soon();
  }
  private waiting: Promise<void> | null = null;
  private again = false;
  /** 連續拖滑桿：算完一次再算下一次 */
  private soon(): void {
    if (this.waiting) {
      this.again = true;
      return;
    }
    this.waiting = this.reshape().finally(() => {
      this.waiting = null;
      if (this.again && !this.dead) {
        this.again = false;
        this.soon();
      }
    });
  }

  /* ---------- 形狀 ---------- */

  private amount(s: Skinned, id: string): number {
    const key = keyFor(id, 'value');
    /* 衣服和身體有同名的滑桿：照身體的 */
    return (s !== this.skins[0] && this.graph.has(key) ? this.graph : s.graph).value(key);
  }
  private async need(s: Skinned, ids: readonly string[]): Promise<void> {
    await Promise.all(
      ids.map(async (id) => {
        const x = s.shapes.get(id);
        if (x?.offsets === undefined && x) {
          x.offsets = await this.api.offsets(x.morph.file, x.morph.id);
        }
      }),
    );
  }
  /** 重新算整個形狀。姿勢先回到站好，算完再由外面擺回去 */
  async reshape(): Promise<void> {
    const body = this.skins[0];
    if (!body) return;
    for (const k of this.graph.targets('?rotation/')) this.graph.define(k, 0);
    this.moves = null;
    const used = new Map<Skinned, string[]>();
    for (const s of this.skins) {
      if (s !== body) s.graph.refresh();
      const moving = s.graph.moving();
      s.moving = [...s.shapes.keys()].filter((id) => {
        const key = keyFor(id, 'value');
        return (
          s.shapes.get(id)!.offsets !== null &&
          (moving.has(key) || (s !== body && this.graph.has(key) && this.movingOf().has(key)))
        );
      });
      const live = new Set(s.moving);
      used.set(
        s,
        [...s.shapes.keys()].filter(
          (id) =>
            !live.has(id) &&
            s.shapes.get(id)!.offsets !== null &&
            Math.abs(this.amount(s, id)) > 1e-4,
        ),
      );
    }
    await Promise.all([...used].map(([s, ids]) => this.need(s, ids)));
    if (this.dead) return;
    this.placeJoints();
    /* 身體先做，衣服照著身體移動 */
    const moved = new Map<string, number>();
    for (const [s, ids] of used) {
      if (!this.skins.includes(s)) continue;
      const base = s.piece.mesh.points;
      const field = new Float32Array(base.length);
      if (s !== body && s.near) {
        const carried = new Float32Array(body.piece.mesh.points.length);
        for (const [id, v] of moved)
          if (!s.shapes.get(id)?.morph.shape) spill(carried, body.shapes.get(id)?.offsets, v);
        carry(s.near, carried, field);
        smooth(field, s.edges!, 2);
      }
      for (const id of ids) {
        const v = this.amount(s, id);
        if (s === body) moved.set(id, v);
        spill(field, s.shapes.get(id)!.offsets, v);
      }
      for (let i = 0; i < base.length; i++) field[i]! += base[i]!;
      this.bake(s, field);
    }
    const g = this.graph;
    const watched = new Set(this.skins.flatMap((k) => [...k.graph.turnsUsed()]));
    this.readTurns = [...this.joints.values()].filter((j) =>
      AXES.some((a) => watched.has(keyFor(j.node.id, `rotation/${a}`))),
    );
    this.driven = new Map();
    for (const k of g.targets('?rotation/')) {
      const j = this.joints.get(k.slice(0, k.indexOf('?')));
      if (j && ![...this.human.values(), ...this.twist.values()].includes(j.bone))
        this.driven.set(j.node.id, j);
    }
    for (const s of this.skins) {
      s.mesh.skeleton.boneInverses.forEach((m, i) => {
        const { at } = s.joints[i]!;
        m.makeTranslation(-at.x, -at.y, -at.z);
      });
      s.used = '?';
    }
    this.toRest();
    this.stand();
    this.settle();
    this.onReshape();
    /* 修正形狀先在背景讀好，彎的時候才不會慢一步 */
    for (const s of [...this.skins]) void this.need(s, s.moving).then(() => (s.used = '?'));
  }
  private moves: Set<string> | null = null;
  private movingOf(): Set<string> {
    this.moves ??= this.graph.moving();
    return this.moves;
  }
  /** 骨頭的大小算進形狀，衣服推到身體外面，算法線 */
  private bake(s: Skinned, field: Float32Array): void {
    const n = field.length / 3;
    const v = new Vector3();
    const sum = new Vector3();
    /* 沒有改大小、沒有移動的骨頭不用算 */
    const same = s.joints.every((j) => isPlain(j));
    if (!same) {
      const g = this.graph.value;
      const center = s.joints.map(
        (j) => new Vector3(...(AXES.map((a) => g(keyFor(j.node.id, `center_point/${a}`))) as Vec3)),
      );
      for (let i = 0; i < n; i++) {
        sum.set(0, 0, 0);
        for (let k = 0; k < 4; k++) {
          const w = s.weights.weight[i * 4 + k]!;
          if (!w) continue;
          const b = s.weights.at[i * 4 + k]!;
          const j = s.joints[b]!;
          v.fromArray(field, i * 3)
            .sub(center[b]!)
            .applyMatrix4(j.scale)
            .add(j.at);
          sum.addScaledVector(v, w);
        }
        sum.toArray(field, i * 3);
      }
    }
    const body = this.skins[0]!;
    s.rest = field;
    normalsOf(field, s.piece.mesh.faces, s.normals);
    if (s !== body && s.near && s.part.shelf === 'wear') {
      if (this.loose)
        for (let i = 0; i < field.length; i++) field[i]! += s.normals[i]! * this.loose;
      keepOut(field, s.near, body.rest, body.normals, 0.12);
    }
    const graft = s.piece.mesh.graft;
    if (s !== body && graft?.points === body.rest.length / 3)
      for (const [a, b] of graft.pairs)
        if (a * 3 < field.length)
          for (let k = 0; k < 3; k++) field[a * 3 + k] = body.rest[b * 3 + k]!;
  }
  /** 腳底（或鞋底）放到地面 */
  private stand(): void {
    let low = Number.POSITIVE_INFINITY;
    for (const s of this.skins)
      if (s.part.shelf !== 'hair')
        for (let i = 1; i < s.rest.length; i += 3) low = Math.min(low, s.rest[i]!);
    this.frame.position.y = Number.isFinite(low) ? -low : 0;
  }
  /** 沒有骨架的東西：放在地上 */
  ground(): void {
    if (this.isFigure) return;
    let low = Number.POSITIVE_INFINITY;
    this.scene.updateMatrixWorld(true);
    const v = new Vector3();
    for (const p of this.parts)
      for (const m of p.meshes) {
        const at = m.geometry.attributes.position!;
        for (let i = 0; i < at.count; i++)
          low = Math.min(low, v.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).y);
      }
    if (Number.isFinite(low)) this.frame.position.y -= low * 100;
  }

  /* ---------- 每一格 ---------- */

  private turnDriven(): void {
    for (const j of this.driven.values()) {
      const deg = AXES.map((a) => this.graph.value(keyFor(j.node.id, `rotation/${a}`)));
      j.bone.quaternion.copy(turnOf(deg, j.node.order, j.orient));
    }
  }
  settle(): void {
    if (!this.skins.length) return;
    for (const j of this.readTurns) {
      if (this.driven.has(j.node.id)) continue;
      const deg = degreesOf(j.bone.quaternion, j.node.order, j.orient);
      AXES.forEach((a, i) => {
        this.graph.set(keyFor(j.node.id, `rotation/${a}`), Math.round(deg[i]! * 20) / 20);
      });
    }
    this.turnDriven();
    const body = this.skins[0]!;
    let bodyMoved = false;
    for (const s of this.skins) {
      if (s !== body) s.graph.refresh();
      const now: [string, number][] = [];
      for (const id of s.moving) {
        const v = this.amount(s, id);
        if (Math.abs(v) > 0.002) now.push([id, v]);
      }
      const used = now.map(([id, v]) => `${id}${v.toFixed(3)}`).join();
      if (s === body) bodyMoved = used !== s.used;
      else if (used === s.used && !bodyMoved) continue;
      if (s === body && !bodyMoved) continue;
      const carried = s.live;
      carried.fill(0);
      if (s !== body && s.near) {
        const from = new Float32Array(body.live.length);
        for (const id of body.moving)
          if (!s.shapes.get(id)?.morph.shape) {
            const v = this.amount(body, id);
            if (Math.abs(v) > 0.002) spill(from, body.shapes.get(id)!.offsets, v);
          }
        carry(s.near, from, carried);
        smooth(carried, s.edges!, 1);
      }
      for (const [id, v] of now) spill(carried, s.shapes.get(id)!.offsets, v);
      s.used = used;
      const at = s.rest.slice();
      for (let i = 0; i < at.length; i++) at[i]! += carried[i]!;
      normalsOf(at, s.piece.mesh.faces, s.normals);
      spread(s.mesh.geometry, s.src, at, s.normals);
    }
  }
  /** DAZ 的姿勢檔 */
  applyDazPose(pose: DazPose): number {
    this.toRest();
    let hits = 0;
    const byName = new Map(
      [...this.joints.values()].flatMap((j) => [
        [j.node.name, j] as const,
        [j.node.id, j] as const,
      ]),
    );
    for (const [name, row] of pose.nodes) {
      const j = byName.get(name);
      if (!j) continue;
      hits++;
      const deg = row.slice(0, 3).map((x) => x ?? 0);
      j.bone.quaternion.copy(turnOf(deg, j.node.order, j.orient));
      const move = row.slice(3).map((x) => x ?? 0) as Vec3;
      j.bone.position.add(new Vector3(...move));
    }
    this.settle();
    return hits;
  }

  /* ---------- 材質 ---------- */

  /** 套用材質檔；回傳換了幾塊 */
  applyLook(changes: readonly SurfaceChange[]): number {
    /* 材質的名字最合的那一件 */
    let best: { hits: number; part: Part } | null = null;
    for (const part of this.parts) {
      const names = new Set(this.materialsOf(part).map((m) => m.name));
      const hits = changes.filter((c) => names.has(c.name)).length;
      if (hits > (best?.hits ?? 0)) best = { hits, part };
    }
    if (!best) return 0;
    for (const m of this.materialsOf(best.part)) {
      const c = changes.find((x) => x.name === m.name);
      if (c) this.looks.change(m, c);
    }
    return best.hits;
  }
  private materialsOf(p: Part): MeshPhysicalMaterial[] {
    return p.meshes.flatMap((m) => [m.material as Material | Material[]].flat()) as never;
  }
  dispose(): void {
    this.dead = true;
    for (const p of [...this.parts]) {
      for (const m of p.meshes) {
        m.geometry.dispose();
        for (const x of [m.material].flat()) x.dispose();
        if (m instanceof SkinnedMesh) m.skeleton.dispose();
      }
    }
    this.scene.removeFromParent();
  }
}
const isPlain = (j: Joint): boolean => {
  const e = j.scale.elements;
  return (
    [0, 5, 10].every((i) => Math.abs(e[i]! - 1) < 1e-5) &&
    [1, 2, 4, 6, 8, 9].every((i) => Math.abs(e[i]!) < 1e-5) &&
    /* 有往旁邊移（例如鞋跟）就要算 */
    !j.moved
  );
};
/** 變形加上去 */
function spill(field: Float32Array, o: Offsets | null | undefined, v: number): void {
  if (!o) return;
  for (let i = 0; i < o.at.length; i++) {
    const at = o.at[i]! * 3;
    if (at >= field.length) continue;
    field[at]! += o.by[i * 3]! * v;
    field[at + 1]! += o.by[i * 3 + 1]! * v;
    field[at + 2]! += o.by[i * 3 + 2]! * v;
  }
}
/** 原本的點 → 畫面上的點 */
function spread(
  g: BufferGeometry,
  src: Uint32Array,
  points: Float32Array,
  normals: Float32Array,
): void {
  const p = g.attributes.position!.array as Float32Array;
  const q = g.attributes.normal!.array as Float32Array;
  for (let i = 0; i < src.length; i++) {
    const v = src[i]! * 3;
    for (let k = 0; k < 3; k++) {
      p[i * 3 + k] = points[v + k]!;
      q[i * 3 + k] = normals[v + k]!;
    }
  }
  g.attributes.position!.needsUpdate = true;
  g.attributes.normal!.needsUpdate = true;
  g.boundingSphere = null;
  g.boundingBox = null;
}

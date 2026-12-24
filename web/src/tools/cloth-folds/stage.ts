/**
 * 布料皺褶的畫面（規格 3.5）：在人偶的畫面（`@/core/doll/stage`）上加衣服、練習場景的東西。
 * 布的位置由模擬給，這裡只負責切細、上色與畫。
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Matrix4,
  type Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { computeNormals, type Finer, finer, POSE_SIZE } from '@/core/cloth';
import type { Figure } from '@/core/doll/doc';
import { standing } from '@/core/doll/figures';
import { JOINTS, type Joint, type Placement } from '@/core/doll/skeleton';
import {
  type Crop,
  DollStage,
  type Dot,
  fitLook,
  type Look,
  type PaintKind,
  type PaintOptions,
  type Tagged,
} from '@/core/doll/stage';
import type { Shown } from './host';
import type { ClothDoc } from './model';
import type { Sheet } from './play';
import { sceneOf } from './scenes';

export const CLOTH_KINDS = ['doll', 'steps', 'line', 'normal', 'depth', 'strain'] as const;
export type ClothKind = (typeof CLOTH_KINDS)[number];

interface Skin {
  sheet: Sheet;
  fine: Finer;
  /** 主色、配色、腰帶：同一份點，各自的三角形 */
  meshes: { mesh: Tagged; tone: number }[];
  position: BufferAttribute;
  normal: BufferAttribute;
  color: BufferAttribute;
  /** 布上每個點拉長多少 */
  pull: Float32Array;
  degree: Uint8Array;
}
/** 畫布上的一張：live＝現在這一場（不是縮圖） */
export type ClothPaint = PaintOptions & { live?: ClothDoc };

const SOLID = '#b9b2a8';
/** 身體往裡面縮一點點（公分），貼身的布才不會破 */
const TUCK = 0.5;

export class ClothStage extends DollStage {
  private readonly wrap = new Group();
  private readonly solids = new Group();
  private skins: Skin[] = [];
  private rods: { mesh: Tagged; bone: number }[] = [];
  private shown: Shown | null = null;
  private who: Figure | null = null;
  private live: ClothDoc | null = null;
  private guest = false;
  private heat = false;

  constructor(canvas: HTMLCanvasElement) {
    super(canvas);
    this.view.scene.add(this.wrap, this.solids);
  }

  /* ---------- 模擬給的東西 ---------- */

  load(sheets: readonly Sheet[], d: ClothDoc): void {
    this.clearCloth();
    this.skins = sheets.map((sheet, k) => {
      const fine = finer(sheet.count, sheet.tris);
      const position = new BufferAttribute(new Float32Array(fine.count * 3), 3);
      const normal = new BufferAttribute(new Float32Array(fine.count * 3), 3);
      const color = new BufferAttribute(new Float32Array(fine.count * 3), 3);
      const tones = [...new Set(sheet.tone)].sort();
      const degree = new Uint8Array(sheet.count);
      for (const i of sheet.edges) degree[i]!++;
      return {
        sheet,
        fine,
        position,
        normal,
        color,
        degree,
        pull: new Float32Array(sheet.count * 3),
        meshes: tones.map((tone) => {
          const g = new BufferGeometry();
          g.setAttribute('position', position);
          g.setAttribute('normal', normal);
          g.setAttribute('color', color);
          const index: number[] = [];
          sheet.tone.forEach((v, t) => {
            if (v !== tone) return;
            for (let i = t * 12; i < t * 12 + 12; i++) index.push(fine.tris[i]!);
          });
          g.setIndex(new BufferAttribute(new Uint32Array(index), 1));
          /* 編號：同一件是一組（外框），配色是另一塊（中間有線） */
          const mesh = this.tagged(g, 190 + k * 8 + tone * 2, 60 + k * 6, 'cloth');
          this.wrap.add(mesh);
          return { mesh, tone };
        }),
      };
    });
    if (d.mode === 'scene') {
      const built = sceneOf(d.scene.id)?.build(30, 1);
      this.rods = (built?.solids ?? []).map(({ geometry, bone, shape }, i) => {
        /* 布的三角形跨過稜角時會切過去一點，有稜角的要縮多一點 */
        const mesh = this.tagged(
          shrink(geometry, shape === 'block' ? 1 : 0.4),
          120 + i,
          185 + i * 3,
          'thing',
        );
        this.solids.add(mesh);
        return { mesh, bone };
      });
    }
    this.shown = null;
  }
  private clearCloth(): void {
    for (const s of this.skins) for (const { mesh } of s.meshes) this.drop([mesh], mesh);
    for (const { mesh } of this.rods) this.drop([mesh], mesh);
    this.skins = [];
    this.rods = [];
  }
  /** 模擬算好一格 */
  show(f: Shown): void {
    this.shown = f;
    for (const s of this.skins) {
      const { from, count } = s.sheet;
      const raw = f.x.subarray(from * 3, (from + count) * 3);
      s.fine.spread(raw, s.position.array as Float32Array, 3);
      computeNormals(s.position.array as Float32Array, s.fine.tris, s.normal.array as Float32Array);
      s.position.needsUpdate = s.normal.needsUpdate = true;
      if (this.heat) this.warm(s);
    }
    for (const { mesh, bone } of this.rods) {
      const q = bone * POSE_SIZE;
      const p = f.pose;
      mesh.quaternion.set(p[q]!, p[q + 1]!, p[q + 2]!, p[q + 3]!);
      mesh.position.set(p[q + 4]!, p[q + 5]!, p[q + 6]!);
    }
    for (const d of this.dolls) d.seen = null;
    this.view.invalidate();
  }
  setLive(d: ClothDoc, kind: PaintKind): void {
    this.live = d;
    this.who = d.mode === 'figure' ? d.figures[0]! : null;
    this.setScene(d, kind, null);
  }
  get held(): Shown['held'] {
    return this.shown?.held ?? [];
  }
  /** 拉扯圖：藍＝鬆的、白＝剛好、紅＝拉得很緊 */
  private warm(s: Skin): void {
    const { edges, length } = s.sheet;
    const x = this.shown!.x;
    const o = s.sheet.from * 3;
    s.pull.fill(0);
    for (let e = 0; e < length.length; e++) {
      const i = edges[e * 2]! * 3;
      const j = edges[e * 2 + 1]! * 3;
      const l = Math.hypot(
        x[o + i]! - x[o + j]!,
        x[o + i + 1]! - x[o + j + 1]!,
        x[o + i + 2]! - x[o + j + 2]!,
      );
      const k = l / length[e]! - 1;
      s.pull[i]! += k;
      s.pull[j]! += k;
    }
    for (let i = 0; i < s.degree.length; i++) {
      const v = Math.max(-1, Math.min(1, (s.pull[i * 3]! / (s.degree[i] || 1)) * 14));
      const [r, g, b] = v > 0 ? [1, 1 - v * 0.8, 1 - v * 0.88] : [1 + v * 0.75, 1 + v * 0.42, 1];
      s.pull[i * 3] = r!;
      s.pull[i * 3 + 1] = g!;
      s.pull[i * 3 + 2] = b!;
    }
    s.fine.spread(s.pull, s.color.array as Float32Array, 3);
    s.color.needsUpdate = true;
  }

  /* ---------- 接在人偶的畫面上 ---------- */

  override paint(o: ClothPaint): void {
    this.guest = !o.live;
    const d = o.live;
    this.wrap.visible = this.solids.visible = !!d;
    if (d) {
      const f = d.mode === 'figure' ? d.figures[0]! : null;
      const m = f ? standing(f).matrix : new Matrix4();
      m.decompose(this.wrap.position, this.wrap.quaternion, this.wrap.scale);
      const heat = o.kind === 'strain';
      if (heat !== this.heat) {
        this.heat = heat;
        for (const s of this.skins) {
          for (const { mesh } of s.meshes) {
            mesh.look.vertexColors = heat;
            mesh.look.needsUpdate = true;
          }
          if (heat && this.shown) this.warm(s);
        }
      }
      super.paint({
        ...o,
        figures: f ? [f] : [],
        doc: { ...o.doc, things: f ? o.doc.things : [], shade: 'clay' },
      });
      return;
    }
    super.paint(o);
  }
  protected override draw(): void {
    const d = this.live;
    if (!d) return;
    const { width, height } = this.view.size;
    this.paint({
      kind: this.kind,
      doc: d,
      figures: [],
      look: this.getLook(),
      width,
      height,
      target: null,
      live: d,
    });
    const r = this.pixel;
    this.view.renderer.setRenderTarget(null);
    this.flatten(
      width,
      height,
      this.held.flatMap(({ to }) => {
        const p = this.toScreen(this.toStage(to), width, height);
        return p
          ? [
              { x: p[0], y: p[1], rx: 7.5 * r, ry: 7.5 * r, color: [255, 255, 255] as const },
              { x: p[0], y: p[1], rx: 5.5 * r, ry: 5.5 * r, color: [214, 84, 28] as const },
            ]
          : [];
      }),
    );
  }
  protected override extras(): readonly Tagged[] {
    return this.guest
      ? []
      : [
          ...this.skins.flatMap((s) => s.meshes.map((v) => v.mesh)),
          ...this.rods.map((v) => v.mesh),
        ];
  }
  protected override shaped(g: BufferGeometry): BufferGeometry {
    return shrink(g, TUCK);
  }
  protected override shows(v: Tagged, props: boolean): boolean {
    if (v.role === 'body' && !this.guest) return !!this.live?.body;
    return super.shows(v, props);
  }
  protected override placed(f: Figure): ReturnType<typeof standing> {
    const base = standing(f);
    const pose = this.shown?.pose;
    if (this.guest || !pose || pose.length !== JOINTS.length * POSE_SIZE || f !== this.liveFigure)
      return base;
    const place = {} as Placement;
    JOINTS.forEach((j: Joint, i) => {
      const q = i * POSE_SIZE;
      place[j] = {
        p: new Vector3(pose[q + 4], pose[q + 5], pose[q + 6]),
        q: new Quaternion(pose[q], pose[q + 1], pose[q + 2], pose[q + 3]),
      };
    });
    return { ...base, place };
  }
  private get liveFigure(): Figure | null {
    return this.who;
  }
  protected override recolor(o: ClothPaint): void {
    const d = o.live;
    if (!d) return;
    const plain = o.kind === 'steps' || o.kind === 'strain';
    for (const s of this.skins)
      for (const { mesh, tone } of s.meshes) {
        const w = s.sheet.slot === 'cloth' ? null : d.wear[s.sheet.slot];
        mesh.look.color.set(plain ? '#ffffff' : w ? (tone ? w.trim : w.color) : d.scene.color);
      }
    for (const { mesh } of this.rods) mesh.look.color.set(plain ? '#e6e6e6' : SOLID);
    if (plain)
      for (const v of this.dolls) {
        for (const mesh of v.meshes) mesh.look.color.set('#e6e6e6');
        v.seen = null;
      }
  }
  protected override compose(u: Record<string, { value: unknown }>, o: ClothPaint): void {
    const d = o.live;
    const deep = o.kind === 'doll' ? 0.95 : o.kind === 'steps' ? 0.6 : 0;
    u.uFold!.value = d?.folds ? 0.9 - (d.folds / 100) * 0.8 : 0;
    u.uFocal!.value = this.tagTarget.height / 2 / Math.tan((o.look.fov * Math.PI) / 360) || 1;
    u.uDeep!.value = d ? (d.deep / 100) * deep : 0;
    u.uSteps!.value = d && o.kind === 'steps' ? d.steps : 0;
  }

  /* ---------- 取景、抓布 ---------- */

  private sample(every = 23): Dot[] {
    const out: Dot[] = [];
    const x = this.shown?.x;
    if (!x) return out;
    const m = this.toStageMatrix();
    for (let i = 0; i < x.length; i += 3 * every)
      out.push({ p: new Vector3(x[i], x[i + 1], x[i + 2]).applyMatrix4(m), r: 1.2 });
    return out;
  }
  protected override spots(figures: readonly Figure[]): Dot[] {
    if (this.guest) return super.spots(figures);
    const out = [...super.spots(figures), ...this.sample()];
    for (const { mesh } of this.rods) {
      const g = mesh.geometry;
      g.computeBoundingSphere();
      if (!g.boundingBox) g.computeBoundingBox();
      const b = g.boundingBox!;
      for (const p of [b.min, b.max]) {
        /* 圓的東西只看中軸的兩端，不然會多留很多空白 */
        const v = new Vector3(0, p.y, 0).applyQuaternion(mesh.quaternion).add(mesh.position);
        out.push({ p: v, r: Math.min(8, (b.max.x - b.min.x) / 2) });
      }
    }
    return out.length ? out : [{ p: new Vector3(0, 60, 0), r: 60 }];
  }
  /** 照範圍取景（衣服也算進去） */
  fitLive(
    d: ClothDoc,
    angle: Pick<Look, 'yaw' | 'pitch' | 'fov'>,
    aspect: number,
    crop: Crop = 'full',
  ): Look {
    this.guest = false;
    const f = d.mode === 'figure' ? [d.figures[0]!] : [];
    if (f.length && crop !== 'full') return fitLook(this.dots(f, crop), angle, aspect);
    /* 布還在動的時候先照身體，留寬一點 */
    const still = !!this.shown?.still;
    if (f.length && !still) return fitLook(this.dots(f), angle, aspect, 0.11);
    return fitLook([...(f.length ? this.dots(f) : []), ...this.spots(f)], angle, aspect);
  }
  private toStageMatrix(): Matrix4 {
    const f = this.who;
    return f ? standing(f).matrix : new Matrix4();
  }
  private toStage(p: readonly [number, number, number]): Vector3 {
    return new Vector3(...p).applyMatrix4(this.toStageMatrix());
  }
  /** 游標底下的布：第幾個點、在舞台的哪裡 */
  pickCloth(clientX: number, clientY: number): { i: number; at: Vector3 } | null {
    if (!this.shown) return null;
    const ray = this.rayAt(clientX, clientY).ray;
    const m = this.toStageMatrix();
    const local = ray.clone().applyMatrix4(m.clone().invert());
    const { x } = this.shown;
    const [a, b, c, hit] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    let near = Infinity;
    let best: { i: number; at: Vector3 } | null = null;
    for (const { sheet } of this.skins)
      for (let t = 0; t < sheet.tris.length; t += 3) {
        const ids = [0, 1, 2].map((k) => sheet.tris[t + k]! + sheet.from);
        for (const [k, v] of [a, b, c].entries())
          v.set(x[ids[k]! * 3]!, x[ids[k]! * 3 + 1]!, x[ids[k]! * 3 + 2]!);
        if (!local.intersectTriangle(a, b, c, false, hit)) continue;
        const d = hit.distanceTo(local.origin);
        if (d >= near) continue;
        near = d;
        const l = [a, b, c].map((v) => v.distanceTo(hit));
        const k = l.indexOf(Math.min(...l));
        best = { i: ids[k]!, at: [a, b, c][k]!.clone().applyMatrix4(m) };
      }
    return best;
  }
  /** 游標底下釘著的點 */
  pickHeld(clientX: number, clientY: number, reach = 14): string | null {
    const r = this.view.canvas.getBoundingClientRect();
    const { width, height } = this.view.size;
    let best: string | null = null;
    let near = reach;
    for (const { id, to } of this.held) {
      const p = this.toScreen(this.toStage(to), width, height);
      if (!p) continue;
      const d = Math.hypot(
        r.left + (p[0] / width) * r.width - clientX,
        r.top + (p[1] / height) * r.height - clientY,
      );
      if (d < near) {
        near = d;
        best = id;
      }
    }
    return best;
  }
  heldAt(id: string): Vector3 | null {
    const h = this.held.find((v) => v.id === id);
    return h ? this.toStage(h.to) : null;
  }
  /** 舞台的點 → 模擬的座標 */
  toSim(p: Vector3): [number, number, number] {
    const v = p.clone().applyMatrix4(this.toStageMatrix().invert());
    return [v.x, v.y, v.z];
  }

  /** 3D 檔用：布（與人偶、東西）的模型，單位公尺 */
  model(d: ClothDoc): Group {
    const out = new Group();
    this.paint({
      kind: 'doll',
      doc: d,
      figures: [],
      look: this.getLook(),
      width: 8,
      height: 8,
      target: this.colorTarget,
      live: d,
    });
    this.view.scene.updateMatrixWorld(true);
    const dolls = d.mode === 'figure' ? this.dolls.flatMap((v) => v.meshes) : [];
    const things = d.mode === 'figure' ? this.items.flatMap((v) => v.meshes) : [];
    for (const v of [...this.extras(), ...dolls, ...things]) {
      if (!v.visible) continue;
      const mesh = (v as unknown as Mesh).clone() as Mesh;
      const g = v.geometry.clone();
      g.deleteAttribute('color');
      mesh.geometry = g.applyMatrix4(v.matrixWorld).scale(0.01, 0.01, 0.01);
      mesh.material = new MeshStandardMaterial({
        color: new Color(v.look.color),
        roughness: 0.85,
        side: v.look.side,
      });
      mesh.position.set(0, 0, 0);
      mesh.quaternion.identity();
      mesh.scale.set(1, 1, 1);
      out.add(mesh);
    }
    return out;
  }
  override dispose(): void {
    this.clearCloth();
    super.dispose();
  }
}

/** 沿著表面往裡面縮。有稜角的地方，同一個角上每一面都要往裡走，角才不會裂開 */
function shrink(g: BufferGeometry, by: number): BufferGeometry {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  if (!n) return g;
  const corners = new Map<string, Vector3[]>();
  const keys = Array.from({ length: p.count }, (_, i) =>
    [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 100)).join(),
  );
  keys.forEach((key, i) => {
    const face = new Vector3().fromBufferAttribute(n, i);
    const faces = corners.get(key);
    if (!faces) corners.set(key, [face]);
    else if (!faces.some((f) => f.dot(face) > 0.6)) faces.push(face);
  });
  keys.forEach((key, i) => {
    for (const f of corners.get(key)!)
      p.setXYZ(i, p.getX(i) - f.x * by, p.getY(i) - f.y * by, p.getZ(i) - f.z * by);
  });
  p.needsUpdate = true;
  return g;
}

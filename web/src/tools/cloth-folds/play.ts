/**
 * 一場模擬（規格 3.4）：穿上衣服 → 動到想要的姿勢 → 靜下來；或放一塊布。
 * 每叫一次 `frame()` 前進 1/60 秒。純計算，在 Worker 與測試裡都能跑。
 */
import { Quaternion, Vector3 } from 'three';
import {
  type Block,
  type Cloth,
  FABRICS,
  type FabricId,
  POSE_SIZE,
  Solver,
  type Wind,
} from '@/core/cloth';
import type { Figure, Thing } from '@/core/doll/doc';
import { mirrored } from '@/core/doll/edit';
import { castEntry, poseOf } from '@/core/doll/library';
import { JOINTS } from '@/core/doll/skeleton';
import { type Made, tailorOf } from './cut';
import {
  between,
  blocksOf,
  dressing,
  placeStance,
  type Rig,
  rigOf,
  type Stance,
  stanceOf,
  writePose,
} from './rig';
import { type Scene, sceneOf, solidsOf, writeSpots } from './scenes';
import { dressDown, garmentOf, type Slot, sewGarment } from './wardrobe';

export const MOTIONS = ['none', 'spin', 'sway', 'walk', 'run', 'squat', 'jump'] as const;
export type Motion = (typeof MOTIONS)[number];

export interface Wearing {
  slot: Slot;
  garment: string;
  fabric: FabricId;
  /** 鬆緊、長短（1＝照版） */
  loose: number;
  long: number;
}
export type Job =
  | {
      kind: 'figure';
      figure: Figure;
      things: readonly Thing[];
      wear: readonly Wearing[];
      /** 上衣紮進去 */
      tuck: boolean;
      cell: number;
    }
  | { kind: 'scene'; scene: string; fabric: FabricId; size: number; cell: number };

/** 畫面要的一件衣服 */
export interface Sheet {
  /** 這一件從第幾個點開始、有幾個點 */
  from: number;
  count: number;
  slot: Slot | 'cloth';
  tris: Uint32Array;
  tone: Uint8Array;
  edges: Uint32Array;
  length: Float32Array;
}
export interface Frame {
  x: Float32Array;
  /** 每一節在哪裡（POSE_SIZE 個數一節） */
  pose: Float32Array;
  /** 靜下來了：再叫也不會動 */
  still: boolean;
}

/** 拿著布不動幾格、動多久、家具什麼時候過來（格＝1/60 秒） */
const WAIT = 24;
const MOVE = 72;
const COME = [0.8, 1.6] as const;
const REST = 45;
const CALM = 50;
const UP = new Vector3(0, 1, 0);

export class Play {
  readonly solver: Solver;
  readonly sheets: Sheet[];
  private readonly pose: Float32Array;
  private readonly rig: Rig | null = null;
  private readonly scene: Scene | null = null;
  private from: Stance | null = null;
  private to: Stance | null = null;
  private now: Stance | null = null;
  private motion: Motion = 'none';
  private motionAt = 0;
  private cycle: Stance[] = [];
  private figure: Figure | null = null;
  private wind: Wind = { x: 0, y: 0, z: 0, gust: 0 };
  private clock = 0;
  private quiet = 0;
  private wait = 0;
  private hasBlocks = false;

  constructor(job: Job) {
    if (job.kind === 'scene') {
      const scene = sceneOf(job.scene) ?? sceneOf('pipe')!;
      this.scene = scene;
      const b = scene.build(job.cell, job.size);
      const { movers, blocks } = solidsOf(scene, b.solids);
      const bones = scene.bones(0).length;
      this.pose = new Float32Array(bones * POSE_SIZE);
      this.solver = new Solver(
        [{ cloth: b.cloth, fabric: FABRICS[job.fabric], layer: 0, pins: b.pins }],
        { step: job.cell, movers, blocks, bones, floor: b.floor },
      );
      this.sheets = [sheetOf(b.cloth, 0, 'cloth')];
      return;
    }
    const f = job.figure;
    const rig = rigOf(f);
    this.rig = rig;
    this.figure = f;
    const wear = job.wear.flatMap((w) => {
      const g = garmentOf(w.garment);
      return g ? [{ ...w, g }] : [];
    });
    const down = dressDown(wear.map((w) => w.g));
    const start = stanceOf(dressing(f, down));
    this.from = this.now = start;
    this.to = stanceOf(f);
    const layers: Record<Slot, number> = job.tuck
      ? { top: 0, bottom: 1, outer: 2.2, neck: 3 }
      : { bottom: 0, top: 1, outer: 2.2, neck: 3 };
    const made: (Made & { fabric: FabricId; slot: Slot })[] = wear.map((w) => ({
      ...sewGarment(tailorOf(rig, f, down, job.cell, w.loose), w.g, layers[w.slot], w.long),
      fabric: w.fabric,
      slot: w.slot,
    }));
    this.pose = new Float32Array(JOINTS.length * POSE_SIZE);
    this.wait = WAIT;
    const blocks = blocksOf(job.things, f, placeStance(rig.m, this.to));
    this.hasBlocks = blocks.length > 0;
    this.solver = new Solver(
      made.map((m) => ({
        cloth: m.cloth,
        fabric: FABRICS[m.fabric],
        layer: (i) => m.layer[i]!,
        pins: m.pins,
        gap: m.gap,
      })),
      { step: job.cell, movers: rig.movers, bones: JOINTS.length, blocks },
    );
    this.sheets = made.map((m, i) => sheetOf(m.cloth, this.solver.starts[i]!, m.slot));
  }

  /** 換姿勢、換家具：衣服不脫，從現在的樣子動過去 */
  moveTo(figure: Figure, things: readonly Thing[]): void {
    if (!this.rig) return;
    this.figure = figure;
    this.from = this.now;
    this.to = stanceOf(figure);
    this.clock = 0;
    this.wait = 0;
    const blocks: Block[] = blocksOf(things, figure, placeStance(this.rig.m, this.to));
    this.hasBlocks = blocks.length > 0;
    this.solver.blocks = blocks;
    this.wake();
    if (this.motion !== 'none') this.setMotion(this.motion);
  }
  setWind(w: Wind): void {
    this.wind = w;
    this.wake();
  }
  setMotion(m: Motion): void {
    if (this.motion !== m || m === 'none') {
      /* 停下來：從現在的樣子回到擺好的姿勢 */
      if (m === 'none' && this.motion !== 'none') {
        this.hasBlocks = false;
        this.from = this.now;
        this.clock = 0;
        this.wait = 0;
      }
      this.motionAt = this.solver.time;
    }
    this.motion = m;
    this.wake();
    if (!this.figure || !this.to) return;
    const cast = (id: string): Figure[] => {
      const e = poseOf(id);
      const f = e && castEntry(e, [this.figure!])[0];
      return f ? [f] : [];
    };
    const sides = (id: string) => cast(id).flatMap((f) => [f, mirrored(f)]);
    const [a, b] = m === 'walk' ? sides('walk') : m === 'run' ? sides('run') : [];
    const mid = stanceOf(cast('natural')[0] ?? this.figure);
    if (a && b)
      this.cycle = m === 'walk' ? [stanceOf(a), mid, stanceOf(b), mid] : [stanceOf(a), stanceOf(b)];
    else if (m === 'squat') this.cycle = [this.to, ...cast('squat').map(stanceOf)];
    else if (m === 'jump')
      this.cycle = [this.to, ...cast('squat').map(stanceOf), ...cast('jump').map(stanceOf)];
    else this.cycle = [];
  }
  /** 又有事情要做了 */
  wake(): void {
    this.quiet = 0;
    this.solver.calm = 0;
  }

  frame(): Frame {
    const s = this.solver;
    const windy = this.wind.x !== 0 || this.wind.y !== 0 || this.wind.z !== 0;
    const moving = this.advance();
    if (moving || windy || this.motion !== 'none') {
      this.quiet = 0;
      s.calm = 0;
    } else this.quiet++;
    const still = this.quiet > REST + CALM + 30 || (this.quiet > REST && s.speed < 1);
    if (!still) {
      s.calm = Math.min(1, Math.max(0, (this.quiet - REST) / CALM));
      s.sorting = this.clock < this.wait;
      s.wind = this.breeze();
      s.setPose(this.pose);
      s.advance();
    }
    return { x: s.x, pose: this.pose, still };
  }
  private breeze(): Wind {
    /* 走路、跑步是原地動，風從前面來 */
    const z = this.motion === 'walk' ? -130 : this.motion === 'run' ? -380 : 0;
    return z ? { ...this.wind, z: this.wind.z + z } : this.wind;
  }
  /** 身體走到哪裡；回傳還在動沒有 */
  private advance(): boolean {
    this.clock++;
    if (this.scene) {
      const t = this.clock / 60;
      const before = this.pose.slice();
      writeSpots(this.scene.bones(t), this.pose);
      return this.clock < 3 || before.some((v, i) => Math.abs(v - this.pose[i]!) > 1e-5);
    }
    const t = this.clock - this.wait;
    const k = Math.min(1, Math.max(0, t / MOVE));
    let now = between(this.from!, this.to!, smooth(k));
    if (this.hasBlocks) {
      const r = Math.min(1, Math.max(0, (t / MOVE - COME[0]) / (COME[1] - COME[0])));
      this.solver.slide = 1 - smooth(r);
    } else this.solver.slide = 0;
    const m = this.motion;
    if (m !== 'none') {
      /* 走路、跑步：風先把披風吹到後面，手再開始擺，才不會擺到披風外面 */
      const at = this.solver.time - this.motionAt - (m === 'run' || m === 'walk' ? 0.7 : 0);
      if (at > 0) now = this.act(now, m, at);
      /* 一開始慢慢加進來 */
      if (at < 0.8) now = between(this.now!, now, smooth(Math.max(0, at) / 0.8) * 0.3 + 0.01);
    }
    this.now = now;
    writePose(placeStance(this.rig!.m, now), this.pose);
    return t < MOVE * (this.hasBlocks ? COME[1] : 1);
  }
  private act(base: Stance, m: Motion, t: number): Stance {
    const c = this.cycle;
    if (m === 'spin') {
      /* 越轉越快，最快一秒一圈多一點 */
      const a = Math.min(t, 1.4) ** 2 * 2.6 + Math.max(0, t - 1.4) * 7.3;
      const q = new Quaternion().setFromAxisAngle(UP, a);
      const at = base.at.clone().applyQuaternion(q);
      return { at, turn: { ...base.turn, hips: q.multiply(base.turn.hips) } };
    }
    if (m === 'sway') {
      const q = (deg: number) =>
        new Quaternion().setFromAxisAngle(UP, (Math.sin(t * 3.4) * deg * Math.PI) / 180);
      return {
        at: base.at.clone(),
        turn: {
          ...base.turn,
          hips: q(26).multiply(base.turn.hips),
          waist: base.turn.waist.clone().multiply(q(16)),
          chest: base.turn.chest.clone().multiply(q(16)),
        },
      };
    }
    if (c.length < 2) return base;
    const beat = { walk: 0.27, run: 0.34, squat: 0.95, jump: 0.55, none: 1, spin: 1, sway: 1 }[m];
    const f = t / beat;
    const i = Math.floor(f);
    return between(c[i % c.length]!, c[(i + 1) % c.length]!, smooth(f - i));
  }
}
const smooth = (k: number): number => k * k * (3 - 2 * k);
const sheetOf = (c: Cloth, from: number, slot: Sheet['slot']): Sheet => ({
  from,
  count: c.rest.length / 3,
  slot,
  tris: c.tris,
  tone: c.tone,
  edges: c.edges,
  length: c.length,
});

/**
 * 把設定變成畫面：讀模型 → 長髮絲 → 造型 → 晃動、髮片，每一步只在自己用到的設定變了才重做。
 * 計算在 Worker；長到一半又改設定就丟掉重來。
 */
import { canUseWorker, proxy, type WorkerHandle, wrapWorker } from '@/core/worker';
import { desk, type Grown } from './desk';
import type { Fibers } from './finish';
import type { HairApi } from './hair.worker';
import { type Loaded, ModelError, mergeParts, type Role, readModel } from './load';
import { assets, growOptions, type HairDoc, motionOf, styleOf } from './model';
import type { Baked } from './motion';
import type { Model } from './sampleMesh';
import { box } from './session';
import type { Shell } from './shell';
import type { Progress } from './solve/groom';
import { intoFrame } from './solve/groom';
import type { RawMesh } from './solve/surface';

export type Trouble = 'gone' | 'bad' | 'empty' | 'big' | 'nohair' | 'failed';
export interface Status {
  phase: 'load' | 'grow' | 'ready' | 'error';
  /** 0～1 */
  part: number;
  step: Parameters<Progress>[1];
  trouble: Trouble | null;
}
export const statusBox = box<Status>({ phase: 'load', part: 0, step: 'surface', trouble: null });
/** 自己的檔案讀出來的每一塊 */
export const loadedBox = box<Loaded | null>(null);
export interface Hair extends Grown {
  /** 換過座標的原本模型 */
  source: RawMesh;
  key: string;
}
export const hairBox = box<Hair | null>(null);
export const fibersBox = box<{ hair: Hair; fibers: Fibers } | null>(null);
export const bakedBox = box<Baked | null>(null);
export const shellBox = box<{ shell: Shell; hair: Hair; fibers: Fibers; made: string } | null>(
  null,
);

type Desk = ReturnType<typeof desk>;
let worker: WorkerHandle<HairApi> | null = null;
let local: Desk | null = null;
/** 換一個 Worker 之後，舊的還沒回來的結果都不算 */
let shift = 0;
function hands() {
  if (!worker && !local) {
    if (canUseWorker())
      try {
        worker = wrapWorker<HairApi>(
          new Worker(new URL('./hair.worker.ts', import.meta.url), {
            type: 'module',
            name: '髮絲',
          }),
        );
      } catch {
        worker = null;
      }
    if (!worker) local = desk();
  }
  return worker ? worker.api : (local as Desk);
}
function drop(): void {
  shift++;
  worker?.terminate();
  worker = null;
}
export function disposeEngine(): void {
  drop();
  local = null;
  keys = { load: '', grow: '' };
  models.clear();
  window.clearTimeout(timer);
}

const say = (s: Partial<Status>) => statusBox.set({ ...statusBox.get(), ...s });
let keys = { load: '', grow: '' };
let timer = 0;
let growing = false;
const models = new Map<string, Model>();

export const rolesOf = (d: HairDoc, l: Loaded): Role[] =>
  d.roles.length === l.parts.length ? d.roles : l.parts.map((p) => p.role);

async function modelOf(d: HairDoc): Promise<Model & { front: HairDoc['front'] }> {
  if (!d.file) {
    const hit = models.get(d.sample) ?? ((await hands().sample(d.sample)) as Model);
    models.set(d.sample, hit);
    return { ...hit, front: 'z' };
  }
  const l = loadedBox.get();
  if (!l) throw new ModelError('gone');
  const roles = rolesOf(d, l);
  const hair = mergeParts(l.parts, roles, 'hair', d.up);
  if (!hair) throw new ModelError('nohair');
  return {
    hair,
    head: mergeParts(l.parts, roles, 'head', d.up),
    front: d.front === 'auto' ? l.front : d.front,
  };
}
const troubleOf = (e: unknown): Trouble => {
  const m = (e as Error)?.message;
  return m === 'gone' || m === 'bad' || m === 'empty' || m === 'big' || m === 'nohair'
    ? m
    : 'failed';
};

/** 做不出來：前一個模型的畫面也收掉 */
function fail(e: unknown): void {
  for (const b of [hairBox, fibersBox, bakedBox, shellBox]) b.set(null);
  say({ phase: 'error', trouble: troubleOf(e) });
}

async function startGrow(d: HairDoc, key: string): Promise<void> {
  /* 上一次還沒算完：整個 Worker 換掉，不等它 */
  if (growing) drop();
  const mine = shift;
  growing = true;
  say({ phase: 'grow', part: 0, step: 'surface', trouble: null });
  try {
    const model = await modelOf(d);
    if (mine !== shift || keys.grow !== key) return;
    const tell: Progress = (part, step) => {
      if (mine === shift && keys.grow === key) say({ part, step });
    };
    const input = { hair: model.hair, head: model.head };
    const made = (await hands().grow(
      input,
      { ...growOptions(d), front: model.front },
      worker ? proxy(tell) : tell,
    )) as Grown;
    if (mine !== shift || keys.grow !== key) return;
    const source = { ...model.hair, pos: intoFrame(model.hair.pos.slice(), made.strands.frame) };
    hairBox.set({ ...made, source, key });
    say({ phase: 'ready', part: 1 });
  } catch (e) {
    if (mine !== shift || keys.grow !== key) return;
    fail(e);
  } finally {
    if (mine === shift) growing = false;
  }
}

/** 讀檔與長髮絲；slow＝還在拖滑桿，等停下來再算 */
export async function want(d: HairDoc): Promise<void> {
  const load = d.file?.id ?? '';
  if (load && keys.load !== load) {
    keys.load = load;
    keys.grow = '';
    loadedBox.set(null);
    say({ phase: 'load', part: 0, trouble: null });
    try {
      const blob = await assets.get(load);
      if (!blob) throw new ModelError('gone');
      const l = await readModel(new Uint8Array(await blob.arrayBuffer()));
      if (keys.load !== load) return;
      loadedBox.set(l);
    } catch (e) {
      if (keys.load !== load) return;
      fail(e);
      return;
    }
  } else if (load && !loadedBox.get()) return;
  if (!load) keys.load = '';
}
export function wantGrow(d: HairDoc): void {
  if (d.file && !loadedBox.get()) return;
  const l = d.file ? loadedBox.get() : null;
  const key = JSON.stringify([
    d.file?.id ?? d.sample,
    l ? rolesOf(d, l) : null,
    d.file ? [d.up, d.front] : null,
    { ...growOptions(d), front: null, length: d.kind === 'beard' ? d.length : null },
  ]);
  if (key === keys.grow) return;
  const first = !keys.grow;
  keys.grow = key;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void startGrow(d, key), first ? 0 : 350);
}

/** 一直變的時候只做最新的那一次 */
function latest<A, R>(run: (a: A) => Promise<R>, done: (a: A, r: R) => void) {
  let next: { a: A } | null = null;
  let busy = false;
  return async (a: A) => {
    next = { a };
    if (busy) return;
    busy = true;
    try {
      while (next) {
        const now: { a: A } = next;
        next = null;
        const mine = shift;
        try {
          const r = await run(now.a);
          if (mine === shift) done(now.a, r);
        } catch {
          /* 換了 Worker 或模型：後面會再叫一次 */
        }
      }
    } finally {
      busy = false;
    }
  };
}
export const wantFinish = latest(
  async ({ d }: { hair: Hair; d: HairDoc }) => (await hands().finish(styleOf(d), d.seed)) as Fibers,
  ({ hair }, fibers) => {
    if (hairBox.get() === hair) fibersBox.set({ hair, fibers });
  },
);
export const wantBake = latest(
  async ({ d }: { hair: Hair; d: HairDoc }) => (await hands().bake(motionOf(d))) as Baked | null,
  ({ hair }, b) => {
    if (hairBox.get() === hair) bakedBox.set(b);
  },
);
export const shellOptions = (d: HairDoc) => ({ kind: d.shell, count: d.cards, rows: d.rows });
export const wantShell = latest(
  async ({ d }: { hair: Hair; fibers: Fibers; d: HairDoc }) =>
    (await hands().shell(shellOptions(d))) as Shell,
  ({ hair, fibers, d }, shell) => {
    if (fibersBox.get()?.fibers === fibers)
      shellBox.set({ shell, hair, fibers, made: JSON.stringify(shellOptions(d)) });
  },
);

/**
 * 讓模擬一直往前走（規格 3.4）：一格算好才要下一格；靜下來、暫停、分頁看不到時就停著。
 * 設定變了：衣服、體型、布的粗細要重新穿；姿勢、家具、風、動作接著算。
 */
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import { createHost, type Shown } from './host';
import { type ClothDoc, dressKey, figureOfDoc, jobOf, moveKey, windOf } from './model';
import type { Sheet } from './play';
import { getStage, heldBox, phaseBox, playingBox } from './session';
import type { SimApi } from './sim.worker';

type Api = {
  [K in keyof SimApi]: (...a: Parameters<SimApi[K]>) => Promise<Awaited<ReturnType<SimApi[K]>>>;
};

function spawn(): WorkerHandle<SimApi> | null {
  if (!canUseWorker()) return null;
  try {
    return wrapWorker<SimApi>(
      new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module', name: '布料皺褶' }),
    );
  } catch {
    return null;
  }
}
/** 不能用 Worker 時在主執行緒算，用法一樣 */
function local(): Api {
  const host = createHost();
  const wrap =
    <A extends unknown[], R>(fn: (...a: A) => R) =>
    async (...a: A) =>
      fn(...a);
  return Object.fromEntries(
    Object.entries(host).map(([k, fn]) => [k, wrap(fn as (...a: unknown[]) => unknown)]),
  ) as unknown as Api;
}

let handle: WorkerHandle<SimApi> | null = null;
let api: Api | null = null;
let turn = 0;
let busy = false;
let raf = 0;
let recording = false;
/** 上一次要一格是什麼時候：畫面慢的時候一次多算幾格 */
let tick = 0;
let last: ClothDoc | null = null;
const waiting = new Set<() => void>();

const fail = (e: unknown) => {
  /* 換成新的一場時，舊的 Worker 被結束也會走到這裡 */
  console.warn('布料模擬出錯', e);
  phaseBox.set('failed');
  handle?.terminate();
  handle = null;
  api = null;
};
function begin(): Api {
  if (!api) {
    handle = spawn();
    api = handle ? (handle.api as unknown as Api) : local();
  }
  return api;
}
export function stop(): void {
  turn++;
  cancelAnimationFrame(raf);
  raf = 0;
  handle?.terminate();
  handle = null;
  api = null;
  last = null;
  busy = false;
}

function show(f: Shown | null): void {
  if (!f) return;
  getStage()?.show(f);
  heldBox.set(f.held.length);
  if (phaseBox.get() !== 'failed') phaseBox.set(f.still ? 'still' : 'moving');
  if (f.still) {
    for (const w of waiting) w();
    waiting.clear();
  }
}
function loop(): void {
  if (raf) return;
  raf = requestAnimationFrame(async () => {
    raf = 0;
    if (!last || busy || recording || !api || phaseBox.get() === 'failed') return;
    if (!playingBox.get() || phaseBox.get() === 'still' || phaseBox.get() === 'making') return;
    const mine = turn;
    busy = true;
    try {
      /* 只是在垂下來的時候可以算快一點；有動作、有風時照真的速度 */
      const real = last.motion !== 'none' || last.wind.power > 0 || last.mode === 'scene';
      const now = performance.now();
      const gap = Math.min(250, now - tick || 16);
      tick = now;
      const beats = Math.max(1, Math.round((gap / 1000) * 60));
      const f = await api.frame(real || heldBox.get() ? beats : beats * 3, Math.max(15, gap * 0.6));
      if (mine === turn) show(f);
    } catch (e) {
      if (mine === turn) fail(e);
    } finally {
      busy = false;
    }
    loop();
  });
}

let dressing: Promise<void> = Promise.resolve();
async function dress(d: ClothDoc): Promise<void> {
  const mine = ++turn;
  phaseBox.set('making');
  heldBox.set(0);
  try {
    const sheets: Sheet[] = (await begin().load(jobOf(d), windOf(d), d.motion)) as Sheet[];
    if (mine !== turn) return;
    getStage()?.load(sheets, d);
    const f = await begin().frame(1, 0);
    if (mine !== turn) return;
    phaseBox.set('moving');
    show(f);
  } catch (e) {
    if (mine === turn) fail(e);
  }
  loop();
}
/** 資料變了（或畫面剛準備好） */
export function sync(d: ClothDoc): void {
  const old = last;
  last = d;
  if (!old || dressKey(old) !== dressKey(d)) {
    playingBox.set(true);
    dressing = dress(d);
    return;
  }
  const send = (p: Promise<unknown>) => {
    p.catch(fail);
    if (phaseBox.get() === 'still') phaseBox.set('moving');
  };
  if (moveKey(old) !== moveKey(d)) {
    playingBox.set(true);
    send(begin().moveTo(figureOfDoc(d), d.things));
  }
  if (JSON.stringify(old.wind) !== JSON.stringify(d.wind)) send(begin().setWind(windOf(d)));
  if (old.motion !== d.motion) send(begin().setMotion(d.motion));
  loop();
}
export function again(): void {
  if (!last) return;
  playingBox.set(true);
  dressing = dress(last);
}
export function setPlaying(on: boolean): void {
  playingBox.set(on);
  loop();
}
/** 暫停時往前一格 */
export async function step(): Promise<void> {
  if (busy || !api) return;
  busy = true;
  try {
    show(await api.frame(1, 0));
  } catch (e) {
    fail(e);
  } finally {
    busy = false;
  }
}
const poke = (p: Promise<unknown>) => {
  p.catch(fail);
  if (phaseBox.get() === 'still') phaseBox.set('moving');
  loop();
};
export function grab(id: string, i: number): void {
  if (!playingBox.get()) playingBox.set(true);
  poke(begin().grab(id, i));
}
export const dragTo = (id: string, to: [number, number, number]) => poke(begin().drag(id, to));
export const release = (id?: string) => poke(begin().release(id));

/** 等布靜下來（匯出、測試用）；有風、有動作時不會靜，最多等 ms */
export async function settled(ms = 20000): Promise<void> {
  await dressing;
  if (phaseBox.get() !== 'moving' || !playingBox.get()) return;
  await new Promise<void>((ok) => {
    const t = window.setTimeout(ok, ms);
    waiting.add(() => {
      window.clearTimeout(t);
      ok();
    });
  });
}
/** 接著往下錄：一秒 fps 張、錄幾張 */
export async function record(
  frames: number,
  fps: number,
  check: () => void,
  progress: (k: number) => void,
): Promise<Shown[]> {
  await dressing;
  if (!api) throw new Error('模擬還沒準備好，請再試一次。');
  recording = true;
  while (busy) await new Promise((r) => setTimeout(r, 5));
  const out: Shown[] = [];
  let due = 0;
  try {
    for (let i = 0; i < frames; i++) {
      check();
      due += 60 / fps;
      let f: Shown | null = null;
      while (due >= 0.5) {
        f = await api.frame(1, 0);
        due--;
      }
      out.push(f ?? out.at(-1)!);
      progress((i + 1) / frames);
    }
  } finally {
    recording = false;
    loop();
  }
  return out;
}

/**
 * 數位攝影在 Worker 裡算（2026-12-09，規格 F114、D55）：主執行緒這一端。一個 DigitalCamera 開一個 Worker（預覽一個、每次匯出一個）。
 * - request(攝影機, 要的格)：快取裡沒有的才送給 Worker；新的要求取代舊的（Worker 在格與格之間停下舊的，算好的留在編碼器裡接著算）。
 *   ahead：播放中多要後面幾格（Worker 先算起來）；正在算的那一次已經包含要的格時不再送。
 * - 算好的格放進快取（Shot；上限 cap bytes，最久沒用的先丟；目前要的、正在等的不丟）：要的格，與往最後一格算的途中的最後幾格
 *   （大約半個快取：停在間隔後段之後往回拉，不必從關鍵影格重算）。
 * - frame／nearest 查快取（nearest：同一台攝影機最近的一格，沒有就是最後收到的一格；播放中、操作中先用它畫）；
 *   wait／fetch：等到都有（匯出用；可以取消）。subscribe：收到格、算完、出錯時通知。
 * - Worker 開不了或出錯：broken＝true，正在等的以 WorkerFailedError 結束；呼叫端改在主執行緒算（同一段程式，結果相同）。
 */
import { abortError } from '@/core/encode/cancel';
import {
  canUseWorker,
  proxy,
  transfer,
  WorkerFailedError,
  type WorkerHandle,
  wrapWorker,
} from '@/core/worker';
import type { CameraRef, Shot } from './camera';
import type { DigitalEvent, DigitalJob, DigitalWorkerApi, JobStatus } from './digitalEngine';

/** 快取的上限（bytes）：擷取寬 720、4:3 一格約 1.56 MB（約 41 格），240 寬約 0.17 MB（約 370 格） */
export const CACHE_BYTES = 64e6;

/** 送給 Worker 與收事件的那一層（測試換成同一個執行緒裡的 createDigitalEngine） */
export interface DigitalBackend {
  run(job: DigitalJob, transfer: Transferable[]): Promise<JobStatus>;
  close(): void;
}

/** 開一個數位攝影的 Worker（不能用時 null） */
export function workerBackend(onEvent: (e: DigitalEvent) => void): DigitalBackend | null {
  if (!canUseWorker()) return null;
  let h: WorkerHandle<DigitalWorkerApi>;
  try {
    h = wrapWorker<DigitalWorkerApi>(
      new Worker(new URL('./digital.worker.ts', import.meta.url), {
        type: 'module',
        name: '數位攝影',
      }),
    );
  } catch {
    return null;
  }
  void h.api.listen(proxy(onEvent)).catch(() => undefined);
  return {
    run: (job, list) => h.api.run(transfer(job, list)),
    close: () => h.terminate(),
  };
}

interface Entry {
  key: string;
  n: number;
  shot: Shot;
}

interface Waiter {
  key: string;
  ns: number[];
  ids: Set<string>;
  resolve: (shots: Map<number, Shot>) => void;
  reject: (e: unknown) => void;
}

interface Job {
  id: number;
  cam: CameraRef;
  targets: number[];
  set: Set<number>;
  keep: number;
  open: boolean;
}

const idOf = (key: string, n: number) => `${n}#${key}`;

export class DigitalCamera {
  /** Worker 開不了或出錯：呼叫端改在主執行緒算 */
  broken = false;
  /** 目前這一次要求算到哪裡（「處理中」的提示）：這一段的第 done／total 格；沒有在算時 null */
  progress: { done: number; total: number } | null = null;
  private backend: DigitalBackend | null;
  private readonly cap: number;
  private readonly cache = new Map<string, Entry>();
  private bytes = 0;
  private pinned = new Set<string>();
  private readonly waiters = new Set<Waiter>();
  private readonly listeners = new Set<() => void>();
  private job: Job | null = null;
  private seq = 0;
  /** Worker 手上的擷取（grabKey） */
  private workerGrab: string | null = null;
  private lastShot: Entry | null = null;

  constructor(
    make: (onEvent: (e: DigitalEvent) => void) => DigitalBackend | null = workerBackend,
    cap = CACHE_BYTES,
  ) {
    this.cap = cap;
    this.backend = make((e) => this.onEvent(e));
    if (!this.backend) this.broken = true;
  }

  /** 正在算（有一次要求還沒結束） */
  get working(): boolean {
    return !!this.job?.open;
  }

  /** 快取裡的格數與 bytes（測試、量測用） */
  get size(): { frames: number; bytes: number } {
    return { frames: this.cache.size, bytes: this.bytes };
  }

  has(key: string, n: number): boolean {
    return this.cache.has(idOf(key, n));
  }

  /** 快取裡的第 n 格（用到的排到最後：最久沒用的先丟） */
  frame(key: string, n: number): Shot | undefined {
    const id = idOf(key, n);
    const e = this.cache.get(id);
    if (!e) return undefined;
    this.cache.delete(id);
    this.cache.set(id, e);
    return e.shot;
  }

  /** 同一台攝影機離第 n 格最近的一格（前面的優先），沒有就是最後收到的一格（別台攝影機的也可以：拖曳中先有東西看） */
  nearest(key: string, n: number): Shot | undefined {
    let below: Entry | null = null;
    let above: Entry | null = null;
    for (const e of this.cache.values()) {
      if (e.key !== key) continue;
      if (e.n <= n) {
        if (!below || e.n > below.n) below = e;
      } else if (!above || e.n < above.n) above = e;
    }
    return (below ?? above ?? this.lastShot)?.shot;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /**
   * 要這幾格：快取裡都有時回傳 true（不送）；否則送給 Worker（正在算的那一次已經包含時不送）、回傳 false。
   * pin（預設 true）：這幾格在下一次 request 之前不會被丟掉（預覽目前要的）。
   * ahead：最後一格之後再多要幾格（播放中）；keep：途中的格送回來幾格（不給＝大約半個快取）。
   */
  request(
    cam: CameraRef,
    targets: readonly number[],
    opts: { ahead?: number; pin?: boolean; keep?: number } = {},
  ): boolean {
    const ns = [...new Set(targets)].sort((a, b) => a - b);
    if (opts.pin !== false) this.pinned = new Set(ns.map((n) => idOf(cam.key, n)));
    const missing = ns.filter((n) => !this.has(cam.key, n));
    const top = ns[ns.length - 1] ?? 0;
    const ahead = Math.max(0, opts.ahead ?? 0);
    const extra: number[] = [];
    for (let n = top + 1; n <= top + ahead; n++) if (!this.has(cam.key, n)) extra.push(n);
    if (!missing.length && !extra.length) return true;
    if (this.broken || !this.backend) return !missing.length;
    const j = this.job;
    if (
      j?.open &&
      j.cam.key === cam.key &&
      missing.every((n) => j.set.has(n)) &&
      (!extra.length || j.targets[j.targets.length - 1] >= top + Math.ceil(ahead / 2))
    )
      return !missing.length;
    const keep = opts.keep ?? Math.floor(this.cap / Math.max(1, cam.w * cam.h * 4) / 2);
    this.send(cam, [...missing, ...extra], keep);
    return !missing.length;
  }

  /** 等到這幾格都在快取裡（不會自己送出要求：先 request，或用 fetch）；取消、Worker 出錯時以錯誤結束 */
  wait(
    cam: CameraRef,
    targets: readonly number[],
    signal?: AbortSignal,
  ): Promise<Map<number, Shot>> {
    const ns = [...new Set(targets)];
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(abortError());
        return;
      }
      const w: Waiter = {
        key: cam.key,
        ns,
        ids: new Set(ns.map((n) => idOf(cam.key, n))),
        resolve: (shots) => {
          signal?.removeEventListener('abort', onAbort);
          resolve(shots);
        },
        reject: (e) => {
          signal?.removeEventListener('abort', onAbort);
          reject(e);
        },
      };
      const onAbort = () => {
        this.waiters.delete(w);
        w.reject(abortError());
      };
      signal?.addEventListener('abort', onAbort, { once: true });
      if (this.done(w)) return;
      if (this.broken) {
        w.reject(new WorkerFailedError());
        return;
      }
      this.waiters.add(w);
    });
  }

  /** request（不釘住、不送途中的格）＋ wait：匯出用 */
  fetch(
    cam: CameraRef,
    targets: readonly number[],
    signal?: AbortSignal,
  ): Promise<Map<number, Shot>> {
    this.request(cam, targets, { pin: false, keep: 0 });
    return this.wait(cam, targets, signal);
  }

  /** 結束 Worker；正在等的以取消結束 */
  close(): void {
    this.backend?.close();
    this.backend = null;
    this.broken = true;
    this.job = null;
    this.progress = null;
    for (const w of [...this.waiters]) w.reject(abortError());
    this.waiters.clear();
    this.cache.clear();
    this.bytes = 0;
    this.lastShot = null;
    this.listeners.clear();
  }

  /* ---------- 內部 ---------- */

  private send(cam: CameraRef, targets: number[], keep: number): void {
    const backend = this.backend;
    if (!backend) return;
    const id = ++this.seq;
    const grab = this.workerGrab === cam.grabKey ? null : cam.grab();
    this.workerGrab = cam.grabKey;
    this.job = { id, cam, targets, set: new Set(targets), keep, open: true };
    this.progress = null;
    const job: DigitalJob = {
      id,
      key: cam.key,
      grabKey: cam.grabKey,
      grab,
      d: cam.d,
      targets,
      keep,
    };
    const list = grab
      ? [grab.smooth, grab.sharp, grab.thirds].flatMap((a) => (a ? [a.buffer as ArrayBuffer] : []))
      : [];
    backend.run(job, list).then(
      (status) => {
        /* Worker 手上沒有這個擷取（不應該發生）：連同擷取再送一次 */
        if (status === 'nograb' && this.job?.id === id) {
          this.workerGrab = null;
          this.send(cam, targets, keep);
        }
      },
      (e) => this.fail(e),
    );
    this.emit();
  }

  private onEvent(e: DigitalEvent): void {
    if (!this.backend) return;
    if (e.type === 'frame') {
      if (e.shot) this.put(e.key, e.n, e.shot);
      if (this.job && e.job === this.job.id)
        this.progress = { done: e.n - e.from + 1, total: e.target - e.from + 1 };
    } else if (this.job && e.job === this.job.id) {
      this.job.open = false;
      this.progress = null;
    }
    for (const w of [...this.waiters]) if (this.done(w)) this.waiters.delete(w);
    this.emit();
  }

  private put(key: string, n: number, shot: Shot): void {
    const id = idOf(key, n);
    const old = this.cache.get(id);
    if (old) {
      this.cache.delete(id);
      this.bytes -= old.shot.data.byteLength;
    }
    const e: Entry = { key, n, shot };
    this.cache.set(id, e);
    this.bytes += shot.data.byteLength;
    this.lastShot = e;
    if (this.bytes <= this.cap) return;
    for (const [k, v] of this.cache) {
      if (this.bytes <= this.cap) break;
      if (v === e || this.pinned.has(k) || [...this.waiters].some((w) => w.ids.has(k))) continue;
      this.cache.delete(k);
      this.bytes -= v.shot.data.byteLength;
    }
  }

  /** 這個等待的格都有了就結束它（回傳 true） */
  private done(w: Waiter): boolean {
    const shots = new Map<number, Shot>();
    for (const n of w.ns) {
      const s = this.cache.get(idOf(w.key, n))?.shot;
      if (!s) return false;
      shots.set(n, s);
    }
    w.resolve(shots);
    return true;
  }

  private fail(e: unknown): void {
    if (this.broken) return;
    this.broken = true;
    this.job = null;
    this.progress = null;
    this.backend?.close();
    this.backend = null;
    const err = e instanceof WorkerFailedError ? e : new WorkerFailedError();
    for (const w of [...this.waiters]) w.reject(err);
    this.waiters.clear();
    this.emit();
  }

  private emit(): void {
    for (const fn of [...this.listeners]) fn();
  }
}

/** 開一台（Worker 開不了時 broken＝true：呼叫端改在主執行緒算） */
export const openDigitalCamera = (cap?: number): DigitalCamera =>
  new DigitalCamera(workerBackend, cap);

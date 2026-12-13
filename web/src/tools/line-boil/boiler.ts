/**
 * 畫每一張的排程（規格 4、D7）：環境支援就在 Worker 裡畫，不能用時在主執行緒一張一張畫（每張之間讓出主執行緒）。
 *
 * - 一張的內容只跟「作業圖、固定筆刷、抖動的參數（張數與每秒張數除外）、種子、第幾張」有關（contentKey＋#張），
 *   所以只改張數時只畫多出來的那幾張、只改每秒張數時不必重畫。
 * - 一次只畫一張、畫完再看最新的要求：拖滑桿時不會排一長串舊的工作，最多晚一張。
 *   先畫畫面上正在看的那一張，再往後畫。
 * - 留著目前的內容與前一組內容的畫面：新的還沒畫好的那幾張先顯示前一組的（不會閃一下空白）。
 */
import { abortError } from '@/core/encode/cancel';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import { type Analysis, analyze } from './analysis';
import type { BoilWorkerApi, FrameJob, FrameResult } from './boil.worker';
import { renderFrame } from './frame';
import type { BoilParams } from './model';
import type { WorkImage } from './work';

export interface BoilTarget {
  workKey: string;
  maskKey: string;
  params: BoilParams;
  seed: number;
}

/** 一組內容的 key（張數、每秒張數不算） */
export function contentKeyOf(t: BoilTarget): string {
  const { frames: _f, fps: _r, ...rest } = t.params;
  return `${t.workKey}|${t.maskKey}|${t.seed}|${JSON.stringify(rest)}`;
}

export interface BoiledFrame {
  rgba: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
  /** 畫好的畫布（顯示用） */
  canvas: HTMLCanvasElement;
}

export interface BoilerStatus {
  /** 目前的內容還有幾張沒畫好 */
  pending: number;
  /** 最近一組畫完所有張數的時間（毫秒，含排程；沒有時 null） */
  lastMs: number | null;
  /** 最近一張的時間 */
  frameMs: number | null;
  /** 最近一次分析作業圖的時間 */
  analyzeMs: number | null;
  /** 在 Worker 裡畫 */
  worker: boolean;
  /** 出錯（畫不出來） */
  error: string | null;
}

type Listener = () => void;

function spawn(): WorkerHandle<BoilWorkerApi> | null {
  try {
    const w = new Worker(new URL('./boil.worker.ts', import.meta.url), {
      type: 'module',
      name: '線條抖動',
    });
    return wrapWorker<BoilWorkerApi>(w);
  } catch {
    return null;
  }
}

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

function toCanvas(rgba: Uint8ClampedArray<ArrayBuffer>, width: number, height: number) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  ctx?.putImageData(new ImageData(rgba, width, height), 0, 0);
  return c;
}

export class Boiler {
  private handle: WorkerHandle<BoilWorkerApi> | null = null;
  private useWorker = canUseWorker();
  /** 主執行緒畫的時候的分析 */
  private local: { key: string; analysis: Analysis } | null = null;
  private localMask: { key: string; data: Uint8Array | null } = { key: '', data: null };
  private work: { key: string; image: WorkImage } | null = null;
  private workSent = '';
  private mask: { key: string; data: Uint8Array | null } = { key: '', data: null };
  private maskSent = '';
  private target: (BoilTarget & { count: number; content: string }) | null = null;
  /** 優先畫的張 */
  private focusFrame = 0;
  private frames = new Map<string, BoiledFrame>();
  /** 目前與前一組內容 */
  private content = '';
  private previous = '';
  private running = false;
  private startedAt = 0;
  private listeners = new Set<Listener>();
  private waiters: {
    content: string;
    count: number;
    resolve: () => void;
    reject: (e: unknown) => void;
  }[] = [];
  status: BoilerStatus = {
    pending: 0,
    lastMs: null,
    frameMs: null,
    analyzeMs: null,
    worker: false,
    error: null,
  };

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(patch: Partial<BoilerStatus> = {}) {
    this.status = { ...this.status, ...patch };
    for (const l of [...this.listeners]) l();
  }

  /** 換作業圖（key：原圖的 id＋長邊上限） */
  setWork(key: string, image: WorkImage | null): void {
    const changed = this.work?.key !== key;
    this.work = image ? { key, image } : null;
    if (!image) this.target = null;
    /* 換了圖：前一張圖畫好的不能拿來暫時顯示 */
    if (changed || !image) this.clearFrames();
  }

  setMask(key: string, data: Uint8Array | null): void {
    this.mask = { key, data };
  }

  /** 要畫這一組（count 張）；focus＝畫面上正在看的那一張，先畫 */
  want(t: BoilTarget, count: number, focus = 0): void {
    const content = contentKeyOf(t);
    if (content !== this.content) {
      if (this.content) this.previous = this.content;
      this.content = content;
      this.startedAt = performance.now();
      /* 只留目前與前一組 */
      for (const k of [...this.frames.keys()]) {
        const c = k.slice(0, k.lastIndexOf('#'));
        if (c !== this.content && c !== this.previous) this.frames.delete(k);
      }
    }
    this.target = { ...t, count, content };
    this.focusFrame = focus;
    this.emit({ pending: this.missing().length });
    void this.run();
  }

  /** 第 i 張（目前的內容；還沒畫好時用前一組的，都沒有時 null） */
  frame(i: number): { frame: BoiledFrame; stale: boolean } | null {
    const now = this.frames.get(`${this.content}#${i}`);
    if (now) return { frame: now, stale: false };
    const old = this.frames.get(`${this.previous}#${i}`);
    return old ? { frame: old, stale: true } : null;
  }

  /** 目前的內容全部畫好時回傳每一張（匯出用）；signal 取消時丟 AbortError */
  async complete(signal?: AbortSignal): Promise<BoiledFrame[]> {
    const t = this.target;
    if (!t) throw new Error('no image');
    if (this.missing().length) {
      await new Promise<void>((resolve, reject) => {
        const w = { content: t.content, count: t.count, resolve, reject };
        this.waiters.push(w);
        signal?.addEventListener(
          'abort',
          () => {
            this.waiters = this.waiters.filter((x) => x !== w);
            reject(abortError());
          },
          { once: true },
        );
        void this.run();
      });
    }
    if (signal?.aborted) throw abortError();
    const out: BoiledFrame[] = [];
    for (let i = 0; i < t.count; i++) {
      const f = this.frames.get(`${t.content}#${i}`);
      if (!f) throw new Error(this.status.error ?? 'frame missing');
      out.push(f);
    }
    return out;
  }

  dispose(): void {
    this.handle?.terminate();
    this.handle = null;
    this.target = null;
    this.clearFrames();
    this.listeners.clear();
  }

  private clearFrames() {
    this.frames.clear();
    this.content = '';
    this.previous = '';
    this.emit({ pending: 0 });
  }

  private missing(): number[] {
    const t = this.target;
    if (!t) return [];
    const out: number[] = [];
    for (let k = 0; k < t.count; k++) {
      const i = (this.focusFrame + k) % t.count;
      if (!this.frames.has(`${t.content}#${i}`)) out.push(i);
    }
    return out;
  }

  private settleWaiters() {
    const t = this.target;
    this.waiters = this.waiters.filter((w) => {
      if (!t || w.content !== t.content) {
        w.reject(abortError());
        return false;
      }
      for (let i = 0; i < w.count; i++) if (!this.frames.has(`${w.content}#${i}`)) return true;
      w.resolve();
      return false;
    });
  }

  private async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      for (;;) {
        const t = this.target;
        const todo = this.missing();
        /* 作業圖或遮罩還沒換成這一組的（呼叫端接著會再 want）：先停 */
        if (!t || !todo.length || this.work?.key !== t.workKey || this.mask.key !== t.maskKey)
          break;
        const job: FrameJob = {
          workKey: t.workKey,
          maskKey: t.maskKey,
          params: t.params,
          seed: t.seed,
          frame: todo[0],
        };
        let res: FrameResult | null;
        try {
          res = await this.renderOne(job);
        } catch (e) {
          this.emit({ error: e instanceof Error ? e.message : String(e) });
          for (const w of this.waiters) w.reject(e);
          this.waiters = [];
          break;
        }
        if (!res) continue;
        const image = this.work?.image;
        if (!image || this.work?.key !== job.workKey) continue;
        const key = `${contentKeyOf(job)}#${job.frame}`;
        this.frames.set(key, {
          rgba: res.rgba,
          width: image.width,
          height: image.height,
          canvas: toCanvas(res.rgba, image.width, image.height),
        });
        const left = this.missing().length;
        this.emit({
          pending: left,
          frameMs: res.ms,
          error: null,
          ...(left === 0 && key.startsWith(`${this.content}#`)
            ? { lastMs: performance.now() - this.startedAt }
            : {}),
        });
        this.settleWaiters();
        if (!this.status.worker) await tick();
      }
    } finally {
      this.running = false;
      this.settleWaiters();
    }
  }

  /** 畫一張：Worker 能用就在 Worker 裡畫，出錯時改在主執行緒 */
  private async renderOne(job: FrameJob): Promise<FrameResult | null> {
    const work = this.work;
    if (!work) return null;
    if (this.useWorker) {
      this.handle ??= spawn();
      const h = this.handle;
      if (h) {
        try {
          if (this.workSent !== work.key) {
            const copy = work.image.rgba.slice();
            const ms = await h.api.load(work.key, work.image.width, work.image.height, copy);
            this.workSent = work.key;
            this.emit({ analyzeMs: ms, worker: true });
          }
          if (this.maskSent !== this.mask.key) {
            await h.api.setMask(this.mask.key, this.mask.data);
            this.maskSent = this.mask.key;
          }
          if (job.maskKey !== this.mask.key) return null;
          return await h.api.render(job);
        } catch {
          if (h !== this.handle) return null;
          /* Worker 不能用：之後都在主執行緒畫 */
          h.terminate();
          this.handle = null;
          this.useWorker = false;
          this.workSent = '';
          this.maskSent = '';
        }
      } else this.useWorker = false;
    }
    if (!this.local || this.local.key !== work.key) {
      const t0 = performance.now();
      this.local = { key: work.key, analysis: analyze(work.image) };
      this.emit({ analyzeMs: performance.now() - t0, worker: false });
      await tick();
    }
    this.localMask = this.mask;
    if (job.maskKey !== this.localMask.key) return null;
    const t0 = performance.now();
    const rgba = renderFrame(this.local.analysis, job.params, job.seed, job.frame, {
      mask: this.localMask.data,
    });
    return { frame: job.frame, rgba, ms: performance.now() - t0 };
  }
}

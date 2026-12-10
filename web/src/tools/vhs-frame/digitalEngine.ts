/**
 * 數位攝影在 Worker 裡算（2026-12-09，規格 F114、D55）：Worker 這一端的做法。
 * 收到一次「要哪幾格」（DigitalJob）就往那裡一格一格算（編碼器的 walk），每算好一格送回主執行緒；
 * 每一格之間讓出執行緒，新的要求來了，舊的就在這裡停下來（編碼器停在算好的那一格，下次接著算）。
 * - 擷取依 grabKey 留著：只改壓縮、相機的設定時，主執行緒不必再擷取一次；
 * - 編碼器依攝影機的鍵留著：同一台攝影機往後要的格接著算；
 * - 最近送出的格留一份複本（RECENT_BYTES 以內）：主執行緒還沒收到就又要、或已經丟掉又要時，不必從關鍵影格重算。
 * 不碰 DOM：digital.worker.ts 把它接到 Worker 的訊息上，單元測試直接呼叫。
 */
import { buildCodec, type CameraGrab, planesToRgba, type Shot } from './camera';
import type { FrameCodec } from './digital';
import type { Digital } from './look';

export interface DigitalJob {
  /** 第幾次要求（越後面越新；新的一來，舊的就停） */
  id: number;
  /** 攝影機的鍵、擷取的鍵（camera.ts 的 cameraKeys） */
  key: string;
  grabKey: string;
  /** 擷取：Worker 還沒有這個 grabKey 的擷取時才給 */
  grab: CameraGrab | null;
  d: Digital;
  /** 要的格（由小到大） */
  targets: number[];
  /** 往最後一個要的格算的途中，最後幾格也送回來（主執行緒放進快取）；更前面的只回報進度 */
  keep: number;
}

/** done＝要的都送了；superseded＝有新的要求，停在中間；nograb＝沒有這個擷取（主執行緒再送一次擷取） */
export type JobStatus = 'done' | 'superseded' | 'nograb';

export type DigitalEvent =
  | {
      type: 'frame';
      job: number;
      key: string;
      /** 算好的是第幾格；往哪一格算（target）、這一段從第幾格開始算（from）：進度＝(n − from ＋ 1) ÷ (target − from ＋ 1) */
      n: number;
      target: number;
      from: number;
      /** 要的格、或在 keep 以內的格才有畫面 */
      shot: Shot | null;
    }
  | { type: 'end'; job: number; status: JobStatus };

/** Worker 公開的函式（core/worker 的 exposeApi） */
export interface DigitalWorkerApi {
  /** 收算好的格與結束的通知（主執行緒以 proxy 傳進來，只呼叫一次） */
  listen(cb: (e: DigitalEvent) => void): void;
  run(job: DigitalJob): Promise<JobStatus>;
}

/** 最近送出的格留複本的上限（bytes；擷取寬 720、4:3 一格約 1.56 MB） */
export const RECENT_BYTES = 16e6;

/**
 * send：把事件送回主執行緒（transfer＝要轉移的緩衝區）；pause：讓出執行緒（之後才看得到新的要求）。
 */
export function createDigitalEngine(
  send: (e: DigitalEvent, transfer: Transferable[]) => void,
  pause: () => Promise<void>,
): { run: (job: DigitalJob) => Promise<JobStatus> } {
  let grab: { key: string; data: CameraGrab } | null = null;
  let cam: { key: string; codec: FrameCodec; w: number; h: number } | null = null;
  let latest = 0;
  const recent = new Map<number, Uint8ClampedArray<ArrayBuffer>>();
  let recentBytes = 0;

  const remember = (n: number, rgba: Uint8ClampedArray<ArrayBuffer>) => {
    const old = recent.get(n);
    if (old) {
      recent.delete(n);
      recentBytes -= old.byteLength;
    }
    recent.set(n, rgba.slice());
    recentBytes += rgba.byteLength;
    for (const [k, v] of recent) {
      if (recentBytes <= RECENT_BYTES || recent.size <= 1) break;
      recent.delete(k);
      recentBytes -= v.byteLength;
    }
  };

  async function run(job: DigitalJob): Promise<JobStatus> {
    latest = job.id;
    const end = (status: JobStatus): JobStatus => {
      send({ type: 'end', job: job.id, status }, []);
      return status;
    };
    if (job.grab) grab = { key: job.grabKey, data: job.grab };
    if (!grab || grab.key !== job.grabKey) return end('nograb');
    if (!cam || cam.key !== job.key) {
      cam = { key: job.key, codec: buildCodec(grab.data, job.d), w: grab.data.w, h: grab.data.h };
      recent.clear();
      recentBytes = 0;
    }
    const c = cam;
    const post = (
      n: number,
      target: number,
      from: number,
      rgba: Uint8ClampedArray<ArrayBuffer> | null,
    ) =>
      send(
        {
          type: 'frame',
          job: job.id,
          key: job.key,
          n,
          target,
          from,
          shot: rgba ? { width: c.w, height: c.h, data: rgba } : null,
        },
        rgba ? [rgba.buffer] : [],
      );
    const wanted = new Set(job.targets);
    const last = job.targets[job.targets.length - 1] ?? 0;
    for (const target of job.targets) {
      const kept = recent.get(target);
      if (kept) {
        post(target, target, target, kept.slice());
        continue;
      }
      let from = -1;
      for (const [m, planes] of c.codec.walk(target)) {
        if (from < 0) from = m;
        let rgba: Uint8ClampedArray<ArrayBuffer> | null = null;
        if (wanted.has(m) || m >= last - job.keep) {
          rgba = planesToRgba(c.codec.output(planes), c.w, c.h);
          remember(m, rgba);
        }
        post(m, target, from, rgba);
        /* 讓出執行緒：新的要求（取代這一次）在這裡收到，編碼器停在算好的這一格 */
        await pause();
        if (latest !== job.id) return end('superseded');
      }
    }
    return end('done');
  }

  return { run };
}

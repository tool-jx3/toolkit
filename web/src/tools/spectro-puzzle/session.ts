/** 計算（Worker）、播放、蓋在上面的音檔：不存檔、不列入復原的部分 */
import { create } from 'zustand';
import {
  type AudioPlayer,
  createAudioPlayer,
  decodeAudio,
  type PcmAudio,
  resampleAudio,
} from '@/core/audio';
import { canUseWorker, transfer, wrapWorker } from '@/core/worker';
import { RATE } from './dsp';
import type { JobInput, JobResult } from './job';
import { assets, MAX_COVER } from './model';
import type { SpectroWorkerApi } from './spectro.worker';

interface Session {
  result: { pcm: PcmAudio; image: ImageData; clarity: number; seconds: number } | null;
  busy: boolean;
  error: string | null;
}
export const useSession = create<Session>(() => ({ result: null, busy: true, error: null }));
const set = useSession.setState;
export const player: AudioPlayer = createAudioPlayer();

/* ---------- 自己的音檔 ---------- */

/** 單聲道 44.1 kHz，只留前 3 分鐘 */
async function decodeCover(blob: Blob): Promise<Float32Array<ArrayBuffer>> {
  const raw = await decodeAudio(blob);
  const n = Math.min(raw.channels[0]?.length ?? 0, Math.round(MAX_COVER * raw.sampleRate));
  const mono = new Float32Array(n);
  for (const c of raw.channels)
    for (let i = 0; i < n; i++)
      mono[i] = (mono[i] as number) + (c[i] as number) / raw.channels.length;
  const at = await resampleAudio({ sampleRate: raw.sampleRate, channels: [mono] }, RATE);
  return at.channels[0] as Float32Array<ArrayBuffer>;
}

let held: { id: string; pcm: Float32Array<ArrayBuffer> } | null = null;
/** 讀出音檔；找不到或讀不了回傳 null */
async function coverPcm(id: string): Promise<Float32Array<ArrayBuffer> | null> {
  if (held?.id === id) return held.pcm;
  const blob = await assets.get(id);
  if (!blob) return null;
  const pcm = await decodeCover(blob).catch(() => null);
  if (pcm) held = { id, pcm };
  return pcm;
}
export async function addCover(file: File): Promise<{ id: string; persisted: boolean }> {
  const pcm = await decodeCover(file);
  if (pcm.length < RATE * 0.2) throw new Error('聲音太短了。');
  const { id, persisted } = await assets.add(file);
  held = { id, pcm };
  return { id, persisted };
}

/* ---------- 計算 ---------- */

type Run = (p: JobInput) => Promise<JobResult>;
let runner: Run | null = null;
async function getRunner(): Promise<Run> {
  if (runner) return runner;
  if (canUseWorker())
    try {
      const { api } = wrapWorker<SpectroWorkerApi>(
        new Worker(new URL('./spectro.worker.ts', import.meta.url), {
          type: 'module',
          name: '聲音頻譜謎題',
        }),
      );
      runner = async (p) => {
        const mine = p.cover instanceof Float32Array ? { ...p, cover: p.cover.slice() } : p;
        const list = mine.cover instanceof Float32Array ? [mine.cover.buffer] : [];
        return (await api.run(transfer(mine, list))) as JobResult;
      };
      return runner;
    } catch {
      /* 開不起來就在主執行緒算（結果一樣，畫面會停一下） */
    }
  const [{ job }, { renderAmbience }] = await Promise.all([
    import('./job'),
    import('@/core/audio/ambience'),
  ]);
  runner = async (p) => job(p, renderAmbience);
  return runner;
}

export type Request = Omit<JobInput, 'cover'> & { ambience: string | null; file: string | null };

let pending: Request | null = null;
let working = false;
/** 一次只算一個；算的途中又改了，只算最後一個 */
async function pump(): Promise<void> {
  if (working) return;
  working = true;
  set({ busy: true, error: null });
  try {
    while (pending) {
      const { ambience, file, ...p } = pending;
      pending = null;
      const own = file ? await coverPcm(file) : null;
      const run = await getRunner();
      const r = await run({ ...p, cover: own ?? ambience });
      if (pending) continue;
      const image = new ImageData(r.image, r.image.length / 4 / 480, 480);
      const pcm: PcmAudio = { sampleRate: RATE, channels: [r.pcm] };
      set({
        result: { pcm, image, clarity: r.clarity, seconds: r.pcm.length / RATE },
        error: file && !own ? '這個瀏覽器找不到蓋在上面的音檔，請重新放一次。' : null,
      });
      const was = player.playing;
      const t = player.time();
      const b = new AudioBuffer({ length: r.pcm.length, sampleRate: RATE, numberOfChannels: 1 });
      b.copyToChannel(r.pcm, 0);
      player.use(b);
      if (was) void player.play(t < player.duration - 0.05 ? t : 0);
    }
  } catch (e) {
    console.warn('聲音頻譜謎題：產生失敗', e);
    set({ error: '產生失敗，請重新整理頁面再試一次。' });
  } finally {
    working = false;
    set({ busy: false });
  }
}

let timer = 0;
export function request(p: Request): void {
  pending = p;
  set({ busy: true });
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void pump(), 200);
}

/** 匯出用：等目前的設定算完 */
export async function finished(): Promise<PcmAudio> {
  window.clearTimeout(timer);
  await pump();
  while (working || pending) await new Promise((r) => setTimeout(r, 40));
  const { result } = useSession.getState();
  if (!result) throw new Error('還沒有聲音。');
  return result.pcm;
}

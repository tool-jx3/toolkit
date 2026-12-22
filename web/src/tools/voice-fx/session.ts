/** 讀檔、錄音、處理（Worker）與播放：不存檔、不列入復原的部分 */
import { create } from 'zustand';
import {
  type AudioPlayer,
  createAudioPlayer,
  decodeAudio,
  type PcmAudio,
  pcmDuration,
  resampleAudio,
  waveformPeaks,
} from '@/core/audio';
import { canUseWorker, transfer, type WorkerHandle, wrapWorker } from '@/core/worker';
import { RATE } from './dsp';
import { assets, MAX_SECONDS, tool } from './model';
import { sampleVoice } from './sample';
import type { RenderDoc, VoiceWorkerApi } from './voice.worker';

export const PEAKS = 600;

interface Session {
  /** 原本的聲音 */
  source: { key: string; seconds: number; peaks: Float32Array } | null;
  missing: boolean;
  loading: boolean;
  /** 處理好的 */
  result: PcmAudio | null;
  peaks: Float32Array | null;
  /** 目前播放器裡是哪一個 */
  playing: 'source' | 'result';
  rendering: boolean;
  error: string | null;
  recording: { seconds: number; level: number } | null;
}

export const useSession = create<Session>(() => ({
  source: null,
  missing: false,
  loading: true,
  result: null,
  peaks: null,
  playing: 'result',
  rendering: false,
  error: null,
  recording: null,
}));
const set = useSession.setState;

export const player: AudioPlayer = createAudioPlayer();

const mono = (channels: readonly Float32Array[]): Float32Array => {
  const first = channels[0] ?? new Float32Array(1);
  if (channels.length < 2) return first;
  const out = new Float32Array(first.length);
  for (const c of channels)
    for (let i = 0; i < out.length; i++)
      out[i] = (out[i] as number) + (c[i] as number) / channels.length;
  return out;
};
const pcmOf = (x: Float32Array): PcmAudio => ({ sampleRate: RATE, channels: [x] });
function audioBuffer(x: Float32Array): AudioBuffer {
  const b = new AudioBuffer({ length: x.length, sampleRate: RATE, numberOfChannels: 1 });
  b.copyToChannel(x as Float32Array<ArrayBuffer>, 0);
  return b;
}

/** 解碼成單聲道 44.1 kHz，太長的只留前 3 分鐘 */
async function decode(blob: Blob): Promise<{ pcm: Float32Array; cut: boolean }> {
  const raw = await decodeAudio(blob);
  const max = Math.round(MAX_SECONDS * raw.sampleRate);
  const x = mono(raw.channels);
  const cut = x.length > max;
  const at = await resampleAudio(
    { sampleRate: raw.sampleRate, channels: [cut ? x.slice(0, max) : x] },
    RATE,
  );
  return { pcm: at.channels[0] as Float32Array, cut };
}

/* ---------- 處理 ---------- */

interface Runner {
  setSource(x: Float32Array): Promise<void>;
  render(d: RenderDoc): Promise<Float32Array>;
}
let runner: Runner | null = null;

/** Worker 開不起來時在主執行緒做（結果一樣，畫面會停一下） */
async function localRunner(): Promise<Runner> {
  const [{ renderVoice }, { renderAmbience }] = await Promise.all([
    import('./dsp'),
    import('@/core/audio/ambience'),
  ]);
  let source = new Float32Array(1);
  return {
    async setSource(x) {
      source = x as Float32Array<ArrayBuffer>;
    },
    async render(d) {
      const bed = d.ambience
        ? mono(renderAmbience(d.ambience, {}, { duration: 24, sampleRate: RATE, seed: 1 }).channels)
        : null;
      return renderVoice({ ...d, source, ambience: bed });
    },
  };
}

async function getRunner(): Promise<Runner> {
  if (runner) return runner;
  let handle: WorkerHandle<VoiceWorkerApi> | null = null;
  if (canUseWorker())
    try {
      handle = wrapWorker<VoiceWorkerApi>(
        new Worker(new URL('./voice.worker.ts', import.meta.url), {
          type: 'module',
          name: '錄音道具',
        }),
      );
    } catch {
      handle = null;
    }
  if (!handle) {
    runner = await localRunner();
    return runner;
  }
  const { api } = handle;
  runner = {
    setSource: async (x) => {
      const copy = x.slice();
      await api.setSource(transfer(copy, [copy.buffer]));
    },
    render: async (d) => (await api.render(d)) as Float32Array,
  };
  return runner;
}

let pending: RenderDoc | null = null;
let working = false;
let sourcePcm: Float32Array | null = null;
let sent = '';

/** 一次只算一個；算的途中又改了，只算最後一個 */
async function pump(): Promise<void> {
  if (working) return;
  working = true;
  set({ rendering: true, error: null });
  try {
    while (pending) {
      const d = pending;
      const src = useSession.getState().source;
      if (!src || !sourcePcm) break;
      pending = null;
      const r = await getRunner();
      if (sent !== src.key) {
        await r.setSource(sourcePcm);
        sent = src.key;
      }
      const out = await r.render(d);
      if (pending || useSession.getState().source?.key !== src.key) continue;
      const pcm = pcmOf(out);
      set({ result: pcm, peaks: waveformPeaks(pcm, PEAKS) });
      if (useSession.getState().playing === 'result') load('result', true);
    }
  } catch (e) {
    console.warn('錄音道具：處理失敗', e);
    set({ error: '處理失敗，請重新整理頁面再試一次。' });
  } finally {
    working = false;
    set({ rendering: false });
  }
}

let timer = 0;
export function requestRender(d: RenderDoc): void {
  pending = {
    fx: d.fx,
    trim: d.trim,
    regions: d.regions,
    ambience: d.ambience,
    ambienceLevel: d.ambienceLevel,
  };
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void pump(), 180);
}

/** 匯出用：等目前的設定算完 */
export async function finished(): Promise<PcmAudio> {
  window.clearTimeout(timer);
  await pump();
  while (working || pending) await new Promise((r) => setTimeout(r, 40));
  const { result, error } = useSession.getState();
  if (error || !result) throw new Error(error ?? '還沒有聲音。');
  return result;
}

/* ---------- 播放 ---------- */

/** 換成原本的或處理好的；keep：處理完換新的一版，播放中就接著播 */
export function load(which: 'source' | 'result', keep = false): void {
  const s = useSession.getState();
  const pcm = which === 'result' ? s.result?.channels[0] : sourcePcm;
  if (!pcm) return;
  const was = player.playing;
  const t = player.time();
  set({ playing: which });
  player.use(audioBuffer(pcm));
  if (keep && was) void player.play(t < player.duration - 0.05 ? t : 0);
}

export async function playRange(from: number, to: number): Promise<void> {
  if (!sourcePcm) return;
  const part = sourcePcm.slice(Math.round(from * RATE), Math.max(1, Math.round(to * RATE)));
  if (part.length < 100) return;
  set({ playing: 'source' });
  player.use(audioBuffer(part));
  await player.play(0);
}

/* ---------- 原本的聲音 ---------- */

let loadingKey = '';
function adoptSource(key: string, pcm: Float32Array): void {
  sourcePcm = pcm;
  const wave = pcmOf(pcm);
  set({
    source: { key, seconds: pcmDuration(wave), peaks: waveformPeaks(wave, PEAKS) },
    loading: false,
    missing: false,
    playing: 'result',
  });
}

/** 照文件裡的來源載入（開頁、復原、開專案檔） */
export async function syncSource(): Promise<void> {
  const want = tool.now().source;
  const key = want?.id ?? 'sample';
  if (useSession.getState().source?.key === key) {
    set({ loading: false, missing: false });
    return;
  }
  if (loadingKey === key) return;
  loadingKey = key;
  set({ loading: true, missing: false });
  try {
    if (!want) adoptSource('sample', sampleVoice());
    else {
      const blob = await assets.get(want.id);
      const pcm = blob ? (await decode(blob)).pcm : null;
      if ((tool.now().source?.id ?? 'sample') !== key) return;
      if (pcm) adoptSource(key, pcm);
      else set({ loading: false, missing: true });
    }
  } catch {
    set({ loading: false, missing: true });
  } finally {
    if (loadingKey === key) loadingKey = '';
    if ((tool.now().source?.id ?? 'sample') !== key) void syncSource();
  }
}

/** 換成這個檔（錄音或上傳）；回傳要不要提醒 */
export async function takeBlob(
  blob: Blob,
  name: string,
): Promise<{ cut: boolean; persisted: boolean }> {
  set({ loading: true });
  try {
    const { pcm, cut } = await decode(blob);
    if (pcm.length < RATE * 0.1) throw new Error('聲音太短了。');
    const { id, persisted } = await assets.add(blob);
    adoptSource(id, pcm);
    tool.edit((d) => {
      d.source = { id, name: name.slice(0, 120), seconds: pcm.length / RATE };
      d.trim = { from: 0, to: 0 };
      d.regions = [];
    });
    return { cut, persisted };
  } finally {
    set({ loading: false });
  }
}

/* ---------- 錄音 ---------- */

let stopRecording: (() => void) | null = null;

export const canRecord = (): boolean =>
  typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

/** 開始錄；錄完（按停止或滿 3 分鐘）回傳錄音 */
export async function record(): Promise<Blob> {
  player.pause();
  /* 效果要自己加，瀏覽器的降噪與自動音量會把聲音弄怪；回音消除照開（可能開著喇叭） */
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true },
  });
  const close = () => {
    for (const t of stream.getTracks()) t.stop();
  };
  try {
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) =>
      MediaRecorder.isTypeSupported(t),
    );
    const rec = new MediaRecorder(
      stream,
      type ? { mimeType: type, audioBitsPerSecond: 128000 } : undefined,
    );
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const ctx = new AudioContext();
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    const t0 = performance.now();
    set({ recording: { seconds: 0, level: 0 } });
    const tick = window.setInterval(() => {
      an.getFloatTimeDomainData(buf);
      let p = 0;
      for (const v of buf) p = Math.max(p, Math.abs(v));
      const seconds = (performance.now() - t0) / 1000;
      set({ recording: { seconds, level: Math.min(1, p * 1.6) } });
      if (seconds >= MAX_SECONDS) stopRecording?.();
    }, 100);
    try {
      return await new Promise<Blob>((resolve, reject) => {
        rec.onstop = () =>
          resolve(new Blob(chunks, { type: rec.mimeType || type || 'audio/webm' }));
        rec.onerror = () => reject(new Error('錄音中斷了。'));
        stopRecording = () => {
          if (rec.state !== 'inactive') rec.stop();
        };
        rec.start(500);
      });
    } finally {
      window.clearInterval(tick);
      void ctx.close();
    }
  } finally {
    stopRecording = null;
    close();
    set({ recording: null });
  }
}
export const stopRecord = (): void => stopRecording?.();

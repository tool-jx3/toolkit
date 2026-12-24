/** 讀檔、分析、混音（Worker）與播放：不存檔、不列入復原的部分 */
import { create } from 'zustand';
import {
  type AudioPlayer,
  createAudioPlayer,
  decodeAudio,
  type PcmAudio,
  resampleAudio,
} from '@/core/audio';
import { type Recording, startRecording } from '@/core/audio/recorder';
import { openVideo } from '@/core/video';
import { canUseWorker, proxy, transfer, type WorkerHandle, wrapWorker } from '@/core/worker';
import { fitSections, type Section } from './arrange';
import type { Facts, Plan, PlanAsk, Progress, RenderAsk, Song } from './engine';
import type { HarmonyWorkerApi } from './harmony.worker';
import type { Kind, MixSettings, Score } from './mixdown';
import { assets, type HarmonyDoc, MAX_SECONDS, type MediaRef, rangeOf, tool } from './model';
import { sampleVoice } from './sample';
import { RATE } from './signal';

/** 預覽聽哪一個：加了和聲的、原本的、只有和聲 */
export const LISTEN = ['mix', 'lead', 'harmony'] as const;
export type Listen = (typeof LISTEN)[number];
export type Stage = 'read' | 'analyze' | 'mix';

/** 目前的歌聲（裁好範圍的） */
export interface Take {
  key: string;
  mono: Float32Array;
  seconds: number;
  /** 整個檔案幾秒、從第幾秒開始取 */
  whole: number;
  from: number;
  facts: Facts;
}
interface Session {
  take: Take | null;
  plan: Plan | null;
  sound: { which: Listen; pcm: PcmAudio } | null;
  listen: Listen;
  stage: Stage | null;
  progress: number;
  error: string | null;
  missing: boolean;
  recording: { seconds: number; level: number } | null;
}
export const useSession = create<Session>(() => ({
  take: null,
  plan: null,
  sound: null,
  listen: 'mix',
  stage: 'read',
  progress: 0,
  error: null,
  missing: false,
  recording: null,
}));
const set = useSession.setState;

export const player: AudioPlayer = createAudioPlayer();

/* ---------- 文件＋分析 → 要唱什麼 ---------- */

/** 自動配的和聲加上手動改的 */
export function scoreOf(plan: Plan, d: Pick<HarmonyDoc, 'edits'>): Score {
  const change = new Map(d.edits.map((e) => [`${e.part}${e.at}`, e.midi]));
  const apply = (part: 'up' | 'lo') =>
    plan[part].map((midi, i) => {
      const edit = change.get(`${part}${plan.notes[i]?.start}`);
      return edit === undefined ? midi : edit;
    });
  return { notes: plan.notes, up: apply('up'), lo: apply('lo') };
}
export const sectionsOf = (
  plan: Plan,
  d: Pick<HarmonyDoc, 'sections'>,
  seconds: number,
): Section[] => (d.sections ? fitSections(d.sections, seconds) : plan.sections);

const settingsOf = (d: HarmonyDoc, plan: Plan, take: Take): MixSettings => ({
  sections: sectionsOf(plan, d, take.seconds),
  use: { up: d.up, lo: d.lo },
  mellow: d.mellow / 100,
  width: d.width / 100,
  leadGain: d.leadGain / 100,
  harmonyGain: d.harmonyGain / 100,
  instGain: d.instGain / 100,
  room: d.room / 100,
  instDelay: delayOf(d),
  fx: d.fx,
});

/* ---------- 讀檔 ---------- */

/** 解碼成 48 kHz、最多兩個聲道，只留 [from, to) 秒 */
async function read(
  blob: Blob,
  cut: (seconds: number) => readonly [number, number],
): Promise<{ channels: Float32Array[]; whole: number }> {
  const raw = await decodeAudio(blob);
  const { sampleRate } = raw;
  const whole = (raw.channels[0]?.length ?? 0) / sampleRate;
  const [from, to] = cut(whole).map((t) => Math.round(t * sampleRate)) as [number, number];
  const part = raw.channels.slice(0, 2).map((c) => c.slice(from, to));
  const { channels } = await resampleAudio({ sampleRate, channels: part }, RATE);
  return { channels: [...channels], whole };
}
const monoOf = (channels: readonly Float32Array[]): Float32Array => {
  const out = Float32Array.from(channels[0] ?? []);
  const other = channels[1];
  if (other)
    for (let i = 0; i < out.length; i++) out[i] = ((out[i] as number) + (other[i] as number)) / 2;
  return out;
};
async function blobOf(ref: MediaRef): Promise<Blob> {
  const blob = await assets.get(ref.id);
  if (!blob) throw new MissingFile();
  return blob;
}
class MissingFile extends Error {}

/** 伴奏在範圍前後多留幾秒，調整對齊時才有東西可以放 */
const PAD = 5;
const instFrom = (from: number) => Math.max(0, from - PAD);
/** 裁過的伴奏晚幾秒 */
const delayOf = (d: HarmonyDoc): number => {
  const from = useSession.getState().take?.from ?? 0;
  return d.inst ? d.instDelay / 1000 - (from - instFrom(from)) : 0;
};

const sourceKey = (d: HarmonyDoc) => JSON.stringify([d.voice?.id, d.inst?.id, d.from, d.to]);

async function readSong(d: HarmonyDoc): Promise<{ song: Song; whole: number; from: number }> {
  let whole = 0;
  let from = 0;
  let to = 0;
  let lead: Float32Array[];
  if (d.voice) {
    const got = await read(await blobOf(d.voice), (seconds) => {
      [from, to] = rangeOf(d, seconds);
      return [from, to];
    });
    lead = got.channels;
    whole = got.whole;
  } else {
    const x = sampleVoice();
    whole = x.length / RATE;
    [from, to] = rangeOf(d, whole);
    lead = [x.slice(Math.round(from * RATE), Math.round(to * RATE))];
  }
  const inst = d.inst
    ? (
        await read(await blobOf(d.inst), (seconds) => [
          Math.min(seconds, instFrom(from)),
          Math.min(seconds, to + PAD * 2),
        ])
      ).channels
    : null;
  /* 空的聲道會讓分析沒東西可看 */
  return {
    song: { mono: monoOf(lead), lead, inst: inst?.[0]?.length ? inst : null },
    whole,
    from,
  };
}

/* ---------- 運算 ---------- */

interface Runner {
  load(song: Song, onProgress: Progress): Promise<Facts>;
  plan(ask: PlanAsk): Promise<Plan>;
  render(ask: RenderAsk): Promise<PcmAudio>;
  close(): void;
}
let runner: Promise<Runner> | null = null;

/** Worker 開不起來時在主執行緒做（結果一樣，畫面會停一下） */
async function openRunner(): Promise<Runner> {
  let handle: WorkerHandle<HarmonyWorkerApi> | null = null;
  if (canUseWorker())
    try {
      handle = wrapWorker<HarmonyWorkerApi>(
        new Worker(new URL('./harmony.worker.ts', import.meta.url), {
          type: 'module',
          name: '歌聲和聲',
        }),
      );
    } catch {
      handle = null;
    }
  if (!handle) {
    const engine = (await import('./engine')).createEngine();
    return {
      load: async (song, onProgress) => engine.load(song, onProgress),
      plan: async (ask) => engine.plan(ask),
      render: async (ask) => engine.render(ask),
      close: () => undefined,
    };
  }
  const { api, terminate } = handle;
  return {
    close: terminate,
    load: async (song, onProgress) => {
      /* mono 畫面也要用，傳一份過去；其他的直接交給 Worker */
      const mono = song.mono.slice();
      const all = [mono, ...song.lead, ...(song.inst ?? [])];
      return (await api.load(
        transfer(
          { ...song, mono },
          all.map((c) => c.buffer as ArrayBuffer),
        ),
        proxy(onProgress),
      )) as Facts;
    },
    plan: async (ask) => (await api.plan(ask)) as Plan,
    render: async (ask) => (await api.render(ask)) as PcmAudio,
  };
}
const getRunner = (): Promise<Runner> => {
  runner ??= openRunner();
  return runner;
};

let want: HarmonyDoc | null = null;
let running: Promise<void> | null = null;
let planned = '';
/** 目前這組設定算好的幾種聲音 */
let ready: { tag: string; sounds: Partial<Record<Listen, PcmAudio>> } = { tag: '', sounds: {} };

/** 一次只做一件；做的途中設定又改了，就從改到的地方重來，只算最後一份 */
async function work(): Promise<void> {
  try {
    while (want) {
      const d = want;
      want = null;
      const key = sourceKey(d);
      const run = await getRunner();
      if (useSession.getState().take?.key !== key) {
        planned = '';
        set({ stage: 'read', progress: 0, missing: false });
        const { song, whole, from } = await readSong(d);
        if (want) continue;
        set({ stage: 'analyze' });
        const { mono } = song;
        const facts = await run.load(song, (progress) => set({ progress }));
        const take: Take = { key, mono, seconds: mono.length / RATE, whole, from, facts };
        ready = { tag: '', sounds: {} };
        set({ take, plan: null, sound: null });
        if (want) continue;
      }
      const { take } = useSession.getState();
      if (!take) break;
      const ask: PlanAsk = { key: d.key, endOnTonic: d.endOnTonic, instDelay: delayOf(d) };
      const tag = JSON.stringify([key, ask.key, ask.endOnTonic, d.inst ? ask.instDelay : 0]);
      if (planned !== tag) {
        set({ stage: 'analyze', progress: 1 });
        const plan = await run.plan(ask);
        planned = tag;
        set({ plan });
        if (want) continue;
      }
      const { plan, listen } = useSession.getState();
      if (!plan) break;
      if (!plan.notes.length) {
        set({ error: '這段聲音裡找不到旋律。請換一段只有一個人唱、沒有伴奏的歌聲。' });
        continue;
      }
      const settings = settingsOf(d, plan, take);
      const score = scoreOf(plan, d);
      const made = JSON.stringify([tag, settings, d.edits]);
      if (ready.tag !== made) ready = { tag: made, sounds: {} };
      if (!ready.sounds[listen]) {
        set({ stage: 'mix', progress: 0 });
        const pcm = await run.render({
          kind: listen,
          score,
          settings,
          options: { solo: listen === 'harmony', raw: listen === 'lead' },
        });
        if (ready.tag === made) ready.sounds[listen] = pcm;
        if (want) continue;
      }
      const pcm = ready.sounds[listen];
      if (pcm) put(listen, pcm);
      set({ error: null });
    }
  } catch (e) {
    if (e instanceof MissingFile) set({ missing: true });
    else {
      console.warn('歌聲和聲：處理失敗', e);
      /* 下次從頭開始，換一個新的 Worker */
      void runner?.then((r) => r.close()).catch(() => undefined);
      runner = null;
      set({ take: null, plan: null });
      set({ error: '處理失敗。檔案可能壞了，或歌太長、記憶體不夠，可以把範圍縮短再試。' });
    }
  } finally {
    set({ stage: null });
  }
}
function start(): void {
  running ??= work().finally(() => {
    running = null;
    /* 收尾的時候又有新的 */
    if (want) start();
  });
}

let timer = 0;
/** 設定改了：等停手再算 */
export function update(d: HarmonyDoc, wait = 200): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    want = d;
    start();
  }, wait);
}
export function listenTo(listen: Listen): void {
  set({ listen });
  update(tool.now(), 0);
}

/** 換上新的聲音；正在播就從同一個地方接著播 */
function put(which: Listen, pcm: PcmAudio): void {
  if (useSession.getState().sound?.pcm === pcm) return;
  const { playing } = player;
  const t = player.buffer ? player.time() : null;
  const buffer = new AudioBuffer({
    length: pcm.channels[0]?.length ?? 1,
    sampleRate: pcm.sampleRate,
    numberOfChannels: pcm.channels.length,
  });
  pcm.channels.forEach((c, i) => {
    buffer.copyToChannel(c as Float32Array<ArrayBuffer>, i);
  });
  set({ sound: { which, pcm } });
  player.use(buffer);
  if (t !== null) player.seek(Math.min(t, player.duration));
  if (playing) void player.play();
}

/** 等目前的設定都算完（匯出用） */
async function settled(): Promise<void> {
  window.clearTimeout(timer);
  want = tool.now();
  start();
  while (running) await running;
  const { error, missing } = useSession.getState();
  if (missing) throw new Error('找不到音檔，請再放一次。');
  if (error) throw new Error(error);
}
/** 匯出用：照現在的設定算一種聲音 */
export async function soundOf(
  kind: Kind,
  { plain = false, backing = true }: { plain?: boolean; backing?: boolean } = {},
): Promise<PcmAudio> {
  await settled();
  const { take, plan } = useSession.getState();
  if (!take || !plan) throw new Error('還沒有聲音。');
  const d = tool.now();
  const settings = settingsOf(d, plan, take);
  return (await getRunner()).render({
    kind,
    score: scoreOf(plan, d),
    settings: backing ? settings : { ...settings, instGain: 0 },
    options: { plain },
  });
}

/* ---------- 換歌 ---------- */

/** 影片檔的寬高；不是影片（或讀不到畫面）就沒有 */
async function frameSize(blob: Blob): Promise<MediaRef['video']> {
  if (!blob.type.startsWith('video/')) return undefined;
  try {
    const v = await openVideo(blob, { timeoutMs: 8000 });
    v.close();
    return { width: v.width, height: v.height };
  } catch {
    return undefined;
  }
}

/** 放進歌聲或伴奏；回傳要不要提醒 */
export async function takeFile(
  slot: 'voice' | 'inst',
  blob: Blob,
  name: string,
): Promise<{ cut: boolean; persisted: boolean }> {
  const raw = await decodeAudio(blob);
  const seconds = (raw.channels[0]?.length ?? 0) / raw.sampleRate;
  if (seconds < 0.6) throw new Error('聲音太短了。');
  const video = slot === 'voice' ? await frameSize(blob) : undefined;
  const { id, persisted } = await assets.add(blob);
  const ref: MediaRef = { id, name: name.slice(0, 200), seconds, ...(video ? { video } : {}) };
  tool.edit((d) => {
    d[slot] = ref;
    if (slot === 'inst') {
      d.instDelay = 0;
      return;
    }
    d.from = 0;
    d.to = 0;
    fresh(d);
  });
  return { cut: slot === 'voice' && seconds > MAX_SECONDS, persisted };
}
/** 換了歌或範圍：原本手動改的都對不上了 */
export function fresh(d: HarmonyDoc): void {
  d.key = null;
  d.edits = [];
  d.sections = null;
}

/* ---------- 錄音 ---------- */

let mic: Recording | null = null;

/** 開始錄；錄完（按停止或滿時間）回傳錄音。withBand＝一邊放伴奏（要戴耳機） */
export async function record(withBand: boolean): Promise<Blob> {
  player.pause();
  const { inst } = tool.now();
  const band = withBand && inst ? new Audio(URL.createObjectURL(await blobOf(inst))) : null;
  try {
    mic = await startRecording({
      maxSeconds: MAX_SECONDS,
      echoCancellation: false,
      autoGainControl: false,
      onTick: (now) => set({ recording: now }),
      onStart: () => void band?.play().catch(() => undefined),
    });
    set({ recording: { seconds: 0, level: 0 } });
    return await mic.done;
  } finally {
    mic = null;
    if (band) {
      band.pause();
      URL.revokeObjectURL(band.src);
    }
    set({ recording: null });
  }
}
export const stopRecord = (): void => mic?.stop();

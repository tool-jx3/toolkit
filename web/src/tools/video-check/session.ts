/** 這次開頁放進來的影片、看過的數字，和一支一支排隊看影片的工作。都不存檔。 */
import { create } from 'zustand';
import { filesInMemory } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { analyse } from './analyse';
import { type Clip, openClip, sampleClip, takeFrames } from './clip';
import { type Finding, findingId, lookAtPicture, lookAtSound, type SoundData } from './findings';
import { frameAt, type Measures, rateOf } from './measure';
import {
  assets,
  isSample,
  MAX_NOTES,
  MAX_SHOTS,
  MAX_VIDEOS,
  type Note,
  newId,
  type Shot,
  tool,
  type Video,
  videoOf,
} from './model';
import { SAMPLE_ID, SAMPLE_NAME } from './sampleInfo';
import { findCuts, guessScenes, middleOf, statsOf } from './shots';

export interface Job {
  /** 看影片、做縮圖 */
  phase: 'wait' | 'look' | 'thumbs';
  ratio: number;
}
interface Session {
  clips: Readonly<Record<string, Clip>>;
  measures: Readonly<Record<string, Measures>>;
  sounds: Readonly<Record<string, SoundData>>;
  jobs: Readonly<Record<string, Job>>;
  errors: Readonly<Record<string, string>>;
}
export const useSession = create<Session>(() => ({
  clips: {},
  measures: {},
  sounds: {},
  jobs: {},
  errors: {},
}));
const { getState, setState } = useSession;
const put = <K extends keyof Session>(key: K, id: string, value: Session[K][string] | null) =>
  setState((s) => {
    const next = { ...s[key] } as Record<string, unknown>;
    if (value === null) delete next[id];
    else next[id] = value;
    return { [key]: next } as Partial<Session>;
  });

/* ---------- 排隊 ---------- */

/** full：重新切鏡頭、挑問題；again：同一個檔再放一次，只把數字補回來，紀錄不動 */
type Mode = 'full' | 'again';
const queue: { id: string; mode: Mode }[] = [];
let running: { id: string; stop: AbortController } | null = null;

function enqueue(id: string, mode: Mode): void {
  cancelJob(id);
  put('errors', id, null);
  put('jobs', id, { phase: 'wait', ratio: 0 });
  queue.push({ id, mode });
  void next();
}
export function cancelJob(id: string): void {
  const i = queue.findIndex((q) => q.id === id);
  if (i >= 0) queue.splice(i, 1);
  if (running?.id === id) running.stop.abort();
  put('jobs', id, null);
}
async function next(): Promise<void> {
  if (running) return;
  const job = queue.shift();
  if (!job) return;
  const { id, mode } = job;
  const clip = getState().clips[id];
  const stop = new AbortController();
  running = { id, stop };
  try {
    if (clip) await look(id, clip, mode, stop.signal);
  } catch (e) {
    if (!stop.signal.aborted)
      put('errors', id, e instanceof Error ? e.message : '看這支影片時出錯了。');
  } finally {
    running = null;
    /* 被取消後又重新排隊的，留著它自己的狀態 */
    if (!queue.some((q) => q.id === id)) put('jobs', id, null);
    void next();
  }
}

async function look(id: string, clip: Clip, mode: Mode, signal: AbortSignal): Promise<void> {
  let shown = 0;
  const { measures, sound, codec, soundCodec } = await analyse(
    clip,
    (ratio) => {
      const now = performance.now();
      if (now - shown < 120 || signal.aborted) return;
      shown = now;
      put('jobs', id, { phase: 'look', ratio });
    },
    signal,
  );
  signal.throwIfAborted();
  put('measures', id, measures);
  put('sounds', id, sound);
  if (mode === 'again') return;
  const cuts = findCuts(measures, tool.now().sense).slice(0, MAX_SHOTS);
  const { shots, findings } = await build(id, clip, measures, sound, cuts, null, signal);
  const { fps, even } = rateOf(measures);
  tool.edit((d) => {
    const v = videoOf(d, id);
    if (!v) return;
    v.info = {
      width: clip.width,
      height: clip.height,
      seconds: Math.max(clip.seconds, measures.end),
      fps: measures.rough ? 0 : Math.round(fps * 1000) / 1000,
      even,
      codec,
      sound: soundCodec,
      loop: Math.round(measures.loop * 1000) / 1000,
      clear: Math.round(measures.clear * 1000) / 1000,
      rough: measures.rough,
    };
    v.loud = sound && {
      lufs: Math.round(sound.lufs * 10) / 10,
      peak: Math.round(sound.peak * 10) / 10,
    };
    v.shots = shots;
    v.findings = findings;
  });
}

const STRIP_SIDE = 288;
/** 照切點做出每個鏡頭與問題清單；沒動到的鏡頭沿用舊的縮圖、場次與打勾 */
async function build(
  id: string,
  clip: Clip,
  m: Measures,
  sound: SoundData | null,
  cuts: readonly number[],
  old: Video | null,
  signal?: AbortSignal,
): Promise<{ shots: Shot[]; findings: Finding[] }> {
  const at = (i: number) => (i < m.count ? m.times[i]! : m.end);
  const guessed = guessScenes(m, cuts);
  const round = (v: number, k = 100) => Math.round(v * k) / k;
  const shots = cuts.map((from, i): Shot => {
    const to = cuts[i + 1] ?? m.count;
    const [start, end] = [at(from), at(to)];
    const s = statsOf(m, from, to);
    const same = old?.shots.find(
      (q) => Math.abs(q.start - start) < 0.01 && Math.abs(q.end - end) < 0.01,
    );
    const inside = old?.shots.find((q) => start >= q.start - 0.01 && start < q.end - 0.01);
    return {
      id: same?.id ?? newId('s'),
      start,
      end,
      scene: same?.scene ?? inside?.scene ?? guessed[i]!,
      ok: same?.ok ?? false,
      strip: same?.strip ?? null,
      luma: round(s.luma),
      cb: round(s.cb),
      cr: round(s.cr),
      bright: round(s.bright, 1000),
      dark: round(s.dark, 1000),
    };
  });
  const todo = shots.flatMap((s, i) =>
    s.strip ? [] : [{ s, from: cuts[i]!, to: cuts[i + 1] ?? m.count }],
  );
  const times = todo.flatMap(({ from, to }) => [
    at(from),
    at(middleOf(m, from, to)),
    at(Math.max(from, to - 1)),
  ]);
  let strip: CanvasRenderingContext2D | null = null;
  await takeFrames(
    clip,
    times,
    STRIP_SIDE,
    async (frame, i) => {
      const k = i % 3;
      if (!strip) {
        const c = document.createElement('canvas');
        c.width = frame.width * 3;
        c.height = frame.height;
        strip = c.getContext('2d')!;
      }
      strip.drawImage(frame, k * frame.width, 0);
      if (k < 2) return;
      const blob = await canvasToBlob(strip.canvas, 'image/jpeg', 0.8);
      todo[(i - 2) / 3]!.s.strip = (await assets.add(blob)).id;
      strip = null;
      if (signal) put('jobs', id, { phase: 'thumbs', ratio: (i + 1) / times.length });
    },
    signal,
  );
  return { shots, findings: findAll(m, sound, shots, old?.findings ?? []) };
}
/** 所有問題；以前按過「沒關係」的照舊 */
function findAll(
  m: Measures,
  sound: SoundData | null,
  shots: readonly Shot[],
  old: readonly Finding[],
): Finding[] {
  const inputs = shots.map((s, i) => ({
    ...s,
    from: frameAt(m.times, s.start),
    to: shots[i + 1] ? frameAt(m.times, shots[i + 1]!.start) : m.count,
  }));
  const hidden = new Set(old.filter((f) => f.hidden).map((f) => f.id));
  const seen = new Set<string>();
  return [
    ...lookAtPicture(m, inputs, tool.now().sense),
    ...(sound ? lookAtSound(sound, m.end) : []),
  ]
    .map((f) => {
      const id = findingId(f);
      return { ...f, id, hidden: hidden.has(id) };
    })
    .filter((f) => !seen.has(f.id) && seen.add(f.id))
    .sort((a, b) => a.start - b.start)
    .slice(0, 1000);
}

/* ---------- 放影片 ---------- */

const blank = (id: string, name: string, size: number): Video => ({
  id,
  name,
  size,
  version: 1,
  info: null,
  loud: null,
  shots: [],
  findings: [],
  notes: [],
  checks: {},
});

export interface AddResult {
  added: number;
  /** 同一個檔又放了一次 */
  again: string[];
  /** 同名、內容不同：當成新的一版 */
  newer: { name: string; version: number }[];
  failed: { name: string; reason: string }[];
}
export async function addFiles(files: readonly File[]): Promise<AddResult> {
  const out: AddResult = { added: 0, again: [], newer: [], failed: [] };
  /* 手機選的檔案之後可能讀不到，小的先讀進記憶體；大的照原樣，不然記憶體會爆 */
  const small = files.reduce((a, f) => a + f.size, 0) < 300e6;
  for (const file of small ? await filesInMemory([...files]) : files) {
    try {
      const old = tool.now().videos.find((v) => v.name === file.name && !isSample(v));
      if (!old && tool.now().videos.length >= MAX_VIDEOS)
        throw new Error(`一次最多放 ${MAX_VIDEOS} 支。`);
      const clip = await openClip(file);
      if (old && old.size === file.size && old.info) {
        setClip(old.id, clip);
        enqueue(old.id, 'again');
        out.again.push(file.name);
      } else if (old) {
        out.newer.push({ name: file.name, version: takeVersion(old.id, file, clip) });
      } else {
        const v = blank(newId('v'), file.name, file.size);
        setClip(v.id, clip);
        tool.edit((d) => {
          /* 放了自己的影片，範例就拿掉 */
          d.videos = d.videos.filter((x) => !isSample(x));
          d.videos.push(v);
          if (!videoOf(d, d.current)) d.current = v.id;
        });
        enqueue(v.id, 'full');
        out.added++;
      }
    } catch (e) {
      out.failed.push({ name: file.name, reason: e instanceof Error ? e.message : '讀不了。' });
    }
  }
  return out;
}
/** 換成改過的影片：要改的清單留著，其他重新看 */
export async function newVersion(id: string, file: File): Promise<number> {
  return takeVersion(id, file, await openClip(file));
}
function takeVersion(id: string, file: File, clip: Clip): number {
  setClip(id, clip);
  tool.edit((d) => {
    const v = videoOf(d, id);
    if (!v) return;
    v.name = file.name;
    v.size = file.size;
    if (v.info) v.version++;
    v.info = null;
    v.loud = null;
    v.shots = [];
    v.findings = [];
    v.checks = {};
  });
  enqueue(id, 'full');
  return videoOf(tool.now(), id)?.version ?? 1;
}
function setClip(id: string, clip: Clip): void {
  put('clips', id, clip);
  put('measures', id, null);
  put('sounds', id, null);
}
export function openSample(): void {
  setClip(SAMPLE_ID, sampleClip());
  tool.edit((d) => {
    d.videos = [blank(SAMPLE_ID, SAMPLE_NAME, 0), ...d.videos.filter((v) => !isSample(v))];
    d.current = SAMPLE_ID;
  });
  enqueue(SAMPLE_ID, 'full');
}
/** 重新整理後範例可以自己接回來 */
export function restoreSample(): void {
  const v = tool.now().videos.find(isSample);
  if (!v || getState().clips[v.id]) return;
  setClip(v.id, sampleClip());
  enqueue(v.id, v.info ? 'again' : 'full');
}
export function removeVideo(id: string): void {
  cancelJob(id);
  tool.edit((d) => {
    const i = d.videos.findIndex((v) => v.id === id);
    if (i < 0) return;
    d.videos.splice(i, 1);
    if (d.current === id) d.current = (d.videos[i] ?? d.videos[i - 1])?.id ?? '';
  });
}

/* ---------- 改切點 ---------- */

/** 做縮圖要一點時間：改切點一個一個來，後面的從前一個做完的樣子開始 */
let line: Promise<unknown> = Promise.resolve();
const inLine = <T>(job: () => Promise<T>): Promise<T> => {
  const p = line.then(job);
  line = p.catch(() => undefined);
  return p;
};
async function recut(id: string, cuts: readonly number[]): Promise<void> {
  const v = videoOf(tool.now(), id);
  const { clips, measures, sounds } = getState();
  const [clip, m] = [clips[id], measures[id]];
  if (!v || !clip || !m) return;
  const next = await build(id, clip, m, sounds[id] ?? null, cuts, v);
  /* 做縮圖的時候改過的場次、打勾照新的 */
  const now = videoOf(tool.now(), id);
  if (!now || now.version !== v.version) return;
  const shots = next.shots.map((s) => {
    const same = now.shots.find((q) => q.id === s.id);
    return same ? { ...s, scene: same.scene, ok: same.ok } : s;
  });
  const findings = findAll(m, sounds[id] ?? null, shots, now.findings);
  tool.edit((d) => {
    const to = videoOf(d, id);
    if (to) Object.assign(to, { shots, findings });
  });
}
const cutsOf = (v: Video, m: Measures): number[] =>
  v.shots.map((s, i) => (i ? frameAt(m.times, s.start) : 0));

/** 在這個時間切開；已經是切點時不做事 */
export const splitAt = (id: string, time: number): Promise<boolean> =>
  inLine(async () => {
    const v = videoOf(tool.now(), id);
    const m = getState().measures[id];
    if (!v || !m || v.shots.length >= MAX_SHOTS) return false;
    const cuts = cutsOf(v, m);
    const i = frameAt(m.times, time);
    if (cuts.includes(i)) return false;
    await recut(
      id,
      [...cuts, i].sort((a, b) => a - b),
    );
    return true;
  });
/** 和前一個鏡頭接成一個 */
export async function joinShot(id: string, index: number): Promise<void> {
  /* 記的是哪一個切點：排到的時候，第幾個可能已經不一樣了 */
  const start = videoOf(tool.now(), id)?.shots[index]?.start;
  if (index < 1 || start === undefined) return;
  await inLine(async () => {
    const v = videoOf(tool.now(), id);
    const m = getState().measures[id];
    if (!v || !m) return;
    const cuts = cutsOf(v, m);
    const left = cuts.filter((c, i) => i === 0 || c !== frameAt(m.times, start));
    if (left.length < cuts.length) await recut(id, left);
  });
}
/** 照目前的敏感度重新切 */
export const cutAgain = (id: string): Promise<void> =>
  inLine(async () => {
    const m = getState().measures[id];
    if (m) await recut(id, findCuts(m, tool.now().sense).slice(0, MAX_SHOTS));
  });
/** 改了場次：顏色要重新比 */
export function setScene(id: string, shotId: string, scene: number): void {
  tool.edit((d) => {
    const v = videoOf(d, id);
    const s = v?.shots.find((x) => x.id === shotId);
    if (s) s.scene = scene;
  });
  const v = videoOf(tool.now(), id);
  const m = getState().measures[id];
  if (!v || !m) return;
  const findings = findAll(m, getState().sounds[id] ?? null, v.shots, v.findings);
  tool.edit((d) => {
    const now = videoOf(d, id);
    if (now) now.findings = findings;
  });
}

/* ---------- 要改的 ---------- */

const NOTE_SIDE = 960;
export async function addNote(
  id: string,
  time: number,
  patch: Partial<Pick<Note, 'item' | 'text' | 'must'>> = {},
): Promise<string | null> {
  const v = videoOf(tool.now(), id);
  if (!v || v.notes.length >= MAX_NOTES) return null;
  const clip = getState().clips[id];
  let frame: string | null = null;
  if (clip)
    await takeFrames(clip, [time], NOTE_SIDE, async (c) => {
      frame = (await assets.add(await canvasToBlob(c, 'image/jpeg', 0.86))).id;
    }).catch(() => undefined);
  const note: Note = {
    id: newId('n'),
    time,
    item: '',
    text: '',
    must: true,
    done: false,
    box: null,
    frame,
    version: v.version,
    ...patch,
  };
  tool.edit((d) => {
    const now = videoOf(d, id);
    if (!now) return;
    now.notes.push(note);
    now.notes.sort((a, b) => a.time - b.time);
  });
  return note.id;
}

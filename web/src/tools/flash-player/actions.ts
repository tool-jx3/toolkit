/** 使用者的操作：開檔、播放、錄製、剪輯。播放器由 Player.tsx 建立後登記在這裡。 */
import { downloadBlob, safeFileName, unzipFiles, zipUncompressedSize } from '@/core/files';
import type { ToastOptions } from '@/ui';
import {
  type Box,
  ClipReader,
  ClipRecorder,
  type Cut,
  findLoopEnd,
  fitBox,
  middleBox,
} from './clip';
import type { AudioChunk } from './engine/audio';
import type { FileRequest } from './engine/files';
import type { MovieFile, PlayerHost } from './engine/host';
import { type SampleId, sampleSwf } from './samples';
import { type Movie, type PanelTab, type Session, useSession, useSettings } from './store';
import { S, SAMPLE_TEXT } from './strings';
import { readSwfHeader, unwrapSwf } from './swf/parse';

/* ---------- 通知與播放器 ---------- */

let toaster: ((o: ToastOptions) => void) | null = null;
export const setToaster = (fn: typeof toaster) => {
  toaster = fn;
};
export const notify = (o: ToastOptions) => toaster?.({ duration: 4000, ...o });

let host: PlayerHost | null = null;
export const setHost = (h: PlayerHost | null) => {
  host = h;
};
export const getHost = () => host;

let reader: ClipReader | null = null;
/** 目前這一段的畫面 */
export function getReader(): ClipReader | null {
  const { clip } = useSession.getState();
  if (reader?.clip !== clip) {
    reader?.close();
    reader = clip ? new ClipReader(clip) : null;
  }
  return reader;
}

const busy = () => {
  const s = useSession.getState();
  return !!s.recording || s.exporting;
};

/* ---------- 開檔 ---------- */

const MAX_UNZIPPED = 1024 ** 3;
const isZip = (d: Uint8Array) => d[0] === 0x50 && d[1] === 0x4b && d[2] === 3 && d[3] === 4;

async function readFiles(files: readonly File[]): Promise<MovieFile[]> {
  const out: MovieFile[] = [];
  for (const f of files) {
    const data = new Uint8Array(await f.arrayBuffer());
    if (!isZip(data)) {
      out.push({ name: f.name, data });
      continue;
    }
    if (zipUncompressedSize(data) > MAX_UNZIPPED) throw new Error(S.toast.tooBig);
    for (const e of unzipFiles(data))
      if (!/(^|\/)(__MACOSX|\.DS_Store)/.test(e.name))
        out.push({ name: e.name, data: e.data as Uint8Array<ArrayBuffer> });
  }
  return out;
}

const depth = (name: string) => name.split('/').length;
/** 可以播的動畫：資料夾最外層的優先，再來是大的（其他多半是它要讀的零件） */
export function movieChoices(files: readonly MovieFile[]): MovieFile[] {
  return files
    .flatMap((f) => {
      const data = unwrapSwf(f.data);
      return data ? [{ name: f.name, data }] : [];
    })
    .sort((a, b) => depth(a.name) - depth(b.name) || b.data.length - a.data.length);
}

let movieId = 0;
/** 換動畫時清掉的東西 */
const freshSession = (): Partial<Session> => ({
  meta: null,
  status: 'loading',
  playing: false,
  missing: [],
  clip: null,
  cut: null,
  backdrop: null,
});

function show(file: MovieFile, files: readonly MovieFile[], choices: readonly MovieFile[]): void {
  const movie: Movie = {
    id: ++movieId,
    file,
    files,
    choices,
    packing: readSwfHeader(file.data)?.packing ?? 'none',
  };
  useSession.setState((s) => ({
    ...freshSession(),
    tab: s.tab === 'trim' ? 'record' : s.tab,
    movie,
  }));
}

export async function openFiles(files: readonly File[]): Promise<void> {
  if (!files.length || busy()) return;
  useSession.setState({ opening: true });
  try {
    const list = await readFiles(files);
    const choices = movieChoices(list);
    if (choices[0]) show(choices[0], list, choices);
    else notify({ title: S.toast.notFlash, description: S.toast.notFlashHint, tone: 'danger' });
  } catch (e) {
    notify({
      title: e instanceof Error && e.message === S.toast.tooBig ? e.message : S.toast.badZip,
      tone: 'danger',
    });
  } finally {
    useSession.setState({ opening: false });
  }
}

export function openSample(id: SampleId): void {
  if (busy()) return;
  const file = { name: `${SAMPLE_TEXT[id].name}.swf`, data: sampleSwf(id) };
  show(file, [file], [file]);
}

export function chooseMovie(name: string): void {
  const { movie } = useSession.getState();
  const file = movie?.choices.find((c) => c.name === name);
  if (movie && file && !busy()) show(file, movie.files, movie.choices);
}

/** 補上動畫找不到的檔案，從頭播放 */
export async function addFiles(files: readonly File[]): Promise<void> {
  const { movie } = useSession.getState();
  if (!movie || !files.length || busy()) return;
  try {
    const more = await readFiles(files);
    show(movie.file, [...more, ...movie.files], movie.choices);
  } catch {
    notify({ title: S.toast.badZip, tone: 'danger' });
  }
}

export function noteMissing(request: FileRequest): void {
  useSession.setState((s) =>
    s.missing.some((m) => m.name === request.name) || s.missing.length >= 200
      ? s
      : { missing: [...s.missing, request] },
  );
}

/* ---------- 播放 ---------- */

/** 從頭放（重播、改了背景或線條、錄製前） */
export async function reload(play = true): Promise<boolean> {
  const { movie } = useSession.getState();
  if (!host || !movie) return false;
  const { transparent, quality } = useSettings.getState().data;
  const h = host;
  const current = () => host === h && useSession.getState().movie?.id === movie.id;
  try {
    const meta = await h.load(movie.file, movie.files, { transparent, quality }, { play });
    if (!current()) return false;
    useSession.setState({ meta, status: 'ready' });
    return true;
  } catch (e) {
    if (current())
      useSession.setState({
        status: e && typeof e === 'object' && 'problem' in e ? (e.problem as 'broken') : 'broken',
      });
    return false;
  }
}

export function togglePlay(): void {
  const s = useSession.getState();
  if (s.recording) return;
  if (s.status === 'ready') host?.setPlaying(!s.playing);
}
export function nextFrame(): void {
  const { meta, recording } = useSession.getState();
  if (meta && !recording) host?.nudge(1000 / (meta.frameRate || 24));
}

const baseName = () => {
  const name = useSession.getState().movie?.file.name ?? S.name;
  return safeFileName(name.replace(/^.*\//, '').replace(/\.[^.]+$/, ''), { fallback: 'flash' });
};

export async function saveStill(): Promise<void> {
  const canvas = host?.snapshot(useSettings.getState().data.scale);
  const blob = canvas && (await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png')));
  if (!blob) {
    notify({ title: S.toast.canvas, tone: 'danger' });
    return;
  }
  downloadBlob(blob, `${baseName()}.png`);
  notify({ title: S.toast.saved, tone: 'success' });
}

/* ---------- 錄製 ---------- */

/** 動畫的每秒格數取整數（錄出來的每一格一樣長） */
export const movieFps = (rate: number): number => Math.max(1, Math.min(60, Math.round(rate) || 24));
export const recordFps = (): number =>
  useSettings.getState().data.fps || movieFps(useSession.getState().meta?.frameRate ?? 24);

let stopper: AbortController | null = null;
let finishLive: (() => void) | null = null;

async function keep(
  recorder: ClipRecorder,
  fps: number,
  sound: { audio: AudioChunk[]; rate: number },
) {
  if (!recorder.count) {
    notify({ title: S.toast.empty, tone: 'warning' });
    return;
  }
  const clip = await recorder.finish({
    name: baseName(),
    fps,
    chunks: sound.audio,
    rate: sound.rate,
  });
  const cut: Cut = { from: 0, to: clip.frames.length, crop: 'none', own: middleBox(clip) };
  useSession.setState({ clip, cut, tab: 'trim' });
  notify({ title: S.toast.recorded, tone: 'success' });
}

const failed = (e: unknown) => {
  if ((e as { name?: string } | null)?.name === 'AbortError') return;
  notify({
    title: S.toast.recordFailed,
    description:
      e && typeof e === 'object' && 'problem' in e ? S.problems[e.problem as 'broken'] : undefined,
    tone: 'danger',
  });
};

export async function recordSteps(frames: number): Promise<void> {
  if (busy() || !host) return;
  const { start, skip, scale } = useSettings.getState().data;
  const fps = recordFps();
  const h = host;
  stopper = new AbortController();
  const { signal } = stopper;
  useSession.setState({ recording: { mode: 'steps', progress: 0 }, tab: 'record' });
  const recorder = new ClipRecorder();
  try {
    if (start === 'begin' && !(await reload(false))) return;
    let shown = 0;
    const sound = await h.capture({
      fps,
      frames,
      ratio: scale,
      skip: start === 'begin' ? skip : 0,
      signal,
      sink: async (canvas, i) => {
        await recorder.add(canvas);
        const now = performance.now();
        if (now - shown > 100) {
          shown = now;
          useSession.setState({ recording: { mode: 'steps', progress: (i + 1) / frames } });
        }
      },
    });
    await keep(recorder, fps, sound);
  } catch (e) {
    failed(e);
  } finally {
    stopper = null;
    useSession.setState({ recording: null });
  }
}

export function recordLive(maxFrames: number): void {
  if (busy() || !host) return;
  const fps = recordFps();
  const recorder = new ClipRecorder();
  let problem: unknown = null;
  const stop = host.startLive({
    fps,
    ratio: useSettings.getState().data.scale,
    sink: (canvas) => {
      if (problem || recorder.count >= maxFrames) return;
      try {
        void recorder.add(canvas);
      } catch (e) {
        problem = e;
      }
      if (recorder.count >= maxFrames) queueMicrotask(() => finishLive?.());
    },
  });
  useSession.setState({ recording: { mode: 'live', progress: null }, tab: 'record' });
  finishLive = () => {
    finishLive = null;
    const sound = stop();
    host?.setPlaying(false);
    void (async () => {
      try {
        if (problem) throw problem;
        await keep(recorder, fps, sound);
      } catch (e) {
        failed(e);
      } finally {
        useSession.setState({ recording: null });
      }
    })();
  };
  host.focus();
}

export function stopRecording(): void {
  stopper?.abort(new DOMException('已取消', 'AbortError'));
  finishLive?.();
}

/* ---------- 剪輯 ---------- */

export function patchCut(p: Partial<Cut>): void {
  useSession.setState((s) => {
    if (!s.cut || !s.clip || s.exporting) return s;
    const n = s.clip.frames.length;
    const next = { ...s.cut, ...p };
    const from = Math.max(0, Math.min(n - 1, Math.round(next.from)));
    const to = Math.max(from + 1, Math.min(n, Math.round(next.to)));
    return { cut: { ...next, from, to } };
  });
}
export const setOwnCrop = (box: Box) => {
  const { clip } = useSession.getState();
  if (clip) patchCut({ own: fitBox(box, clip.width, clip.height) });
};
export function snapLoop(): void {
  const { clip, cut } = useSession.getState();
  if (!clip || !cut) return;
  const to = findLoopEnd(clip, cut.from);
  if (to === null) {
    notify({ title: S.loopNone, tone: 'warning' });
    return;
  }
  patchCut({ to });
  notify({ title: S.loopFound(to), tone: 'success' });
}

/** 換分頁；看錄好的一段時動畫先停下來 */
export function setTab(tab: PanelTab): void {
  if (busy()) return;
  if (tab === 'trim') host?.setPlaying(false);
  useSession.setState({ tab });
}

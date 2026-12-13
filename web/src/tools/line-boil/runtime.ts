/**
 * 執行中的狀態（不存檔）：作業圖、固定筆刷的遮罩、畫每一張的排程（Boiler）。
 *
 * 跟著設定走：換圖或長邊上限 → 重做作業圖（讀資產庫的原圖、縮放、留白）；筆畫或作業圖換了 → 重畫遮罩；
 * 參數、種子、遮罩換了 → 請 Boiler 畫新的一組。顯示與匯出都從 Boiler 拿畫好的張。
 */
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { Boiler, type BoilerStatus, type BoilTarget } from './boiler';
import type { FixStroke, Settings } from './model';
import { assets, settingsNow, useSettings } from './store';
import { prepareWork, strokesToMask, type WorkGeometry, type WorkImage } from './work';

export const boiler = new Boiler();

export type WorkStatus = 'none' | 'loading' | 'ready' | 'missing' | 'failed';

export interface WorkState {
  status: WorkStatus;
  /** 作業圖的 key（原圖 id＋長邊上限） */
  key: string;
  geometry: WorkGeometry | null;
  /** 作業圖（按住看原圖用） */
  canvas: HTMLCanvasElement | null;
  /** 目前的遮罩（顯示固定範圍用；筆畫中是畫到一半的那份） */
  mask: Uint8Array | null;
  /** 遮罩每改一次加 1（重畫疊在預覽上的藍色） */
  maskVersion: number;
}

export const useWork = create<WorkState>(() => ({
  status: 'none',
  key: '',
  geometry: null,
  canvas: null,
  mask: null,
  maskVersion: 0,
}));

export const workNow = (): WorkState => useWork.getState();

/** 遮罩的 key：作業圖＋這一組筆畫（同一個陣列同一個號碼；復原回到舊的陣列時沿用） */
const strokeIds = new WeakMap<readonly FixStroke[], number>();
let strokeSeq = 0;
function strokesId(strokes: readonly FixStroke[]): number {
  if (!strokes.length) return 0;
  let id = strokeIds.get(strokes);
  if (id === undefined) {
    id = ++strokeSeq;
    strokeIds.set(strokes, id);
  }
  return id;
}

/** 畫完一筆時先算好的遮罩（同一組筆畫就不必重畫） */
const readyMasks = new WeakMap<readonly FixStroke[], { key: string; mask: Uint8Array }>();

export function rememberMask(strokes: readonly FixStroke[], mask: Uint8Array): void {
  readyMasks.set(strokes, { key: workNow().key, mask });
}

let loadSeq = 0;
/** 目前的作業圖（含像素；測試與對等驗證用） */
let currentWork: WorkImage | null = null;
export const workImageNow = (): WorkImage | null => currentWork;

async function loadWork(s: Settings): Promise<void> {
  const seq = ++loadSeq;
  const image = s.image;
  if (!image) {
    currentWork = null;
    boiler.setWork('', null);
    useWork.setState({ status: 'none', key: '', geometry: null, canvas: null, mask: null });
    return;
  }
  const key = `${image.id}|${s.maxSide}`;
  if (workNow().key === key && workNow().status === 'ready') return;
  useWork.setState({ status: 'loading' });
  let work: WorkImage;
  try {
    const bmp = await assets.bitmap(image.id);
    if (seq !== loadSeq) return;
    if (!bmp) {
      boiler.setWork('', null);
      useWork.setState({ status: 'missing', key: '', geometry: null, canvas: null, mask: null });
      return;
    }
    work = prepareWork(bmp, s.maxSide);
  } catch {
    if (seq !== loadSeq) return;
    boiler.setWork('', null);
    useWork.setState({ status: 'failed', key: '', geometry: null, canvas: null, mask: null });
    return;
  }
  if (seq !== loadSeq) return;
  const canvas = document.createElement('canvas');
  canvas.width = work.width;
  canvas.height = work.height;
  canvas.getContext('2d')?.putImageData(new ImageData(work.rgba, work.width, work.height), 0, 0);
  const { rgba: _rgba, ...geometry } = work;
  currentWork = work;
  boiler.setWork(key, work);
  useWork.setState({ status: 'ready', key, geometry, canvas });
  syncMask(settingsNow(), true);
  want(settingsNow());
}

let maskKey = '';

/** 筆畫或作業圖換了：重畫遮罩 */
function syncMask(s: Settings, force = false): void {
  const w = workNow();
  if (w.status !== 'ready' || !w.geometry) return;
  const key = `${w.key}|m${strokesId(s.strokes)}`;
  if (!force && key === maskKey) return;
  maskKey = key;
  const ready = readyMasks.get(s.strokes);
  const mask = ready && ready.key === w.key ? ready.mask : strokesToMask(s.strokes, w.geometry);
  boiler.setMask(key, mask);
  useWork.setState((st) => ({ mask, maskVersion: st.maskVersion + 1 }));
}

/** 目前要畫的一組 */
export function targetOf(s: Settings): BoilTarget | null {
  const w = workNow();
  if (w.status !== 'ready' || !maskKey) return null;
  return { workKey: w.key, maskKey, params: s.params, seed: s.seed };
}

let focusFrame = 0;

/** 畫面上正在看的那一張（暫停時先畫它） */
export function setFocusFrame(i: number): void {
  if (i === focusFrame) return;
  focusFrame = i;
  want(settingsNow());
}

function want(s: Settings): void {
  const t = targetOf(s);
  if (t) boiler.want(t, s.params.frames, Math.min(focusFrame, s.params.frames - 1));
}

/** 跟著設定走（App 掛上時呼叫；回傳停止的函式） */
export function startRuntime(): () => void {
  let prev = settingsNow();
  void loadWork(prev);
  let queued = false;
  const unsub = useSettings.subscribe((st) => {
    if (queued) return;
    queued = true;
    /* 等這一輪變更做完（畫完一筆時先記下算好的遮罩） */
    queueMicrotask(() => {
      queued = false;
      const s = st.data === settingsNow() ? st.data : settingsNow();
      const imageChanged = s.image?.id !== prev.image?.id || s.maxSide !== prev.maxSide;
      prev = s;
      if (imageChanged) {
        void loadWork(s);
        return;
      }
      syncMask(s);
      want(s);
    });
  });
  return () => {
    unsub();
    loadSeq++;
  };
}

export function useBoilerStatus(): BoilerStatus {
  return useSyncExternalStore(
    (fn) => boiler.subscribe(fn),
    () => boiler.status,
  );
}

/** 筆畫中：直接改遮罩的複本、通知預覽重畫藍色 */
export function setLiveMask(mask: Uint8Array | null): void {
  useWork.setState((st) => ({ mask, maskVersion: st.maskVersion + 1 }));
}

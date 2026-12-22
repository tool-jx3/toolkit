/**
 * 目前這張地圖的畫布：工作用的圖、遮罩（1＝揭開）、兩張「遮罩大小」的畫布（揭開的透明度、蓋著的黑幕）。
 *
 * - 作業（store）裡的 `fog` 文字是存檔與復原的依據；這裡是把它攤開、塗的時候直接改，放開才壓成文字寫回去。
 *   復原、別的分頁改了、換地圖時照新的文字更新（只重算不一樣的範圍）。
 * - 改到的範圍通知出去：GM 的畫面重畫，玩家視窗（host.ts）重做那幾塊。
 */
import { create } from 'zustand';
import { makeCanvas } from '@/core/image';
import type { Cell, PlacedGrid } from './cells';
import { type AnyCanvas, alphaImage, context } from './compose';
import {
  type Area,
  alphaOf,
  decodeFog,
  diffArea,
  encodeFog,
  growArea,
  joinArea,
  type Mask,
  type MaskSize,
  maskSizeOf,
  type P2,
  paintLoops,
  paintRect,
  paintStroke,
  revealedRatio,
  softPx,
} from './fog';
import type { MapDoc, MapRoom, XY } from './model';
import { roomShown } from './rooms';
import { workSizeOf } from './scene';
import { currentMap, docNow, mapAssets, useDoc, useView } from './store';
import { settleStroke, strokeUnsure } from './touchHold';

export interface EngineState {
  /** 目前畫布上的是哪一張地圖 */
  map: string;
  status: 'empty' | 'loading' | 'ready' | 'missing';
  /** 揭開了幾成 */
  ratio: number;
  /** 每次內容改變加 1（房間清單的「已揭開」用） */
  rev: number;
}
export const useEngine = create<EngineState>(() => ({
  map: '',
  status: 'empty',
  ratio: 0,
  rev: 0,
}));

export interface Surface {
  map: string;
  /** 原圖的大小（座標系） */
  width: number;
  height: number;
  image: ImageBitmap;
  size: MaskSize;
  mask: Mask;
  /** alpha＝揭開的透明度 */
  alpha: AnyCanvas;
  /** 黑，alpha＝蓋著的程度（GM 的畫面蓋在圖上） */
  veil: AnyCanvas;
}

let surface: Surface | null = null;
/** 目前的 mask 對應的文字（和作業裡的一樣時不必攤開） */
let text = '';
/** 目前的柔化（遮罩的 px） */
let soft = 1;
let token = 0;

export const surfaceNow = (): Surface | null => surface;

/** 改到的範圍（遮罩的 px）；null＝整張都換了。`unsure`：還沒確定的那一筆塗的（touchHold.ts），取消時會變回原樣 */
type Listener = (area: Area | null, unsure: boolean) => void;
const listeners = new Set<Listener>();
export function onSurface(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const tell = (area: Area | null, unsure = false) => {
  for (const fn of [...listeners]) fn(area, unsure);
};

/** 這張地圖的柔化寬度（格 → 遮罩的 px） */
const softOf = (s: Surface, map: MapDoc) =>
  docNow().play.soft * map.grid.size * ((s.size.kx + s.size.ky) / 2);

/** 照遮罩重算透明度（area 往裡外都要多算柔化的寬度），回傳真的會變的範圍 */
function refresh(area: Area | null): Area | null {
  const s = surface;
  if (!s) return null;
  const { width: w, height: h } = s.size;
  const grown = area
    ? growArea(area, Math.ceil(softPx(soft)) + 2, w, h)
    : { x0: 0, y0: 0, x1: w, y1: h };
  if (!grown) return null;
  const a = alphaOf(s.mask, w, h, grown, soft);
  const gw = grown.x1 - grown.x0;
  const gh = grown.y1 - grown.y0;
  context(s.alpha).putImageData(alphaImage(a, gw, gh), grown.x0, grown.y0);
  context(s.veil).putImageData(alphaImage(a, gw, gh, true), grown.x0, grown.y0);
  return grown;
}

/** 解碼成工作用的大小（大圖直接解成縮小的，不留原本的大小在記憶體裡） */
async function decodeWork(blob: Blob, width: number, height: number): Promise<ImageBitmap> {
  const full = await createImageBitmap(blob);
  if (full.width === width && full.height === height) return full;
  try {
    return await createImageBitmap(full, {
      resizeWidth: width,
      resizeHeight: height,
      resizeQuality: 'high',
    });
  } finally {
    full.close();
  }
}

function setStatus(status: EngineState['status'], map: string) {
  useEngine.setState((s) => ({
    status,
    map,
    ratio: surface ? revealedRatio(surface.mask) : 0,
    rev: s.rev + 1,
  }));
}

async function load(map: MapDoc) {
  const my = ++token;
  surface?.image.close();
  surface = null;
  setStatus('loading', map.id);
  tell(null);
  const blob = await mapAssets.get(map.image.id).catch(() => undefined);
  const { width, height } = map.image;
  let image: ImageBitmap | null = null;
  if (blob) {
    const work = workSizeOf(width, height);
    image = await decodeWork(blob, work.width, work.height).catch(() => null);
  }
  if (my !== token) {
    image?.close();
    return;
  }
  if (!image) {
    setStatus('missing', map.id);
    return;
  }
  const size = maskSizeOf(width, height);
  /* 讀圖的期間作業可能又變了：用現在的 */
  const now = docNow().maps.find((m) => m.id === map.id) ?? map;
  text = now.fog;
  surface = {
    map: map.id,
    width,
    height,
    image,
    size,
    mask: decodeFog(text, size.width, size.height) ?? new Uint8Array(size.width * size.height),
    alpha: makeCanvas(size.width, size.height),
    veil: makeCanvas(size.width, size.height),
  };
  soft = softOf(surface, now);
  refresh(null);
  setStatus('ready', map.id);
  tell(null);
}

/** 作業或目前的地圖變了：換地圖、復原、別的分頁改了、柔化改了 */
function sync() {
  const map = currentMap();
  if (!map) {
    if (surface || useEngine.getState().status !== 'empty') {
      token++;
      surface?.image.close();
      surface = null;
      setStatus('empty', '');
      tell(null);
    }
    return;
  }
  const st = useEngine.getState();
  if (st.map !== map.id) {
    void load(map);
    return;
  }
  const s = surface;
  if (!s) return;
  let area: Area | null = null;
  if (map.fog !== text) {
    const next = decodeFog(map.fog, s.size.width, s.size.height);
    text = map.fog;
    if (next) {
      area = diffArea(s.mask, next, s.size.width, s.size.height);
      s.mask = next;
    }
  }
  const want = softOf(s, map);
  if (softPx(want) !== softPx(soft)) {
    soft = want;
    refresh(null);
    useEngine.setState((e) => ({ rev: e.rev + 1 }));
    tell({ x0: 0, y0: 0, x1: s.size.width, y1: s.size.height });
    return;
  }
  if (!area) return;
  const done = refresh(area);
  setStatus('ready', map.id);
  if (done) tell(done);
}

let running = false;
/** 開始跟著作業（App 掛上時） */
export function startEngine(): () => void {
  if (running) return () => {};
  running = true;
  const offs = [
    useDoc.subscribe((s, prev) => {
      if (s.data !== prev.data) sync();
    }),
    useView.subscribe((s, prev) => {
      if (s.data.map !== prev.data.map) sync();
    }),
  ];
  sync();
  return () => {
    running = false;
    for (const off of offs) off();
  };
}

/** 圖片讀不到之後又放回來時重讀 */
export function reloadSurface(): void {
  const map = currentMap();
  if (map) void load(map);
}

/* ---------- 塗 ---------- */

function touched(area: Area | null): void {
  if (!area) return;
  const done = refresh(area);
  if (done) tell(done, strokeUnsure());
}

const toMask = (s: Surface, p: XY): P2 => [p.x * s.size.kx, p.y * s.size.ky];

/** 圓刷的一段（圖的座標；radius 是圖的 px） */
export function brushTo(from: XY, to: XY, radius: number, show: boolean): void {
  const s = surface;
  if (!s) return;
  const { width: w, height: h, kx, ky } = s.size;
  const r = Math.max(0.5, (radius * (kx + ky)) / 2);
  touched(paintStroke(s.mask, w, h, toMask(s, from), toMask(s, to), r, show ? 1 : 0));
}

export function fillCells(grid: PlacedGrid, cells: readonly Cell[], show: boolean): void {
  const s = surface;
  if (!s) return;
  const { width: w, height: h, kx, ky } = s.size;
  let area: Area | null = null;
  for (const c of cells) {
    const loop = grid.corners(c).map(([x, y]) => [x * kx, y * ky] as const);
    area = joinArea(area, paintLoops(s.mask, w, h, [loop], show ? 1 : 0));
  }
  touched(area);
}

export function fillPolygon(pts: readonly P2[], show: boolean): void {
  const s = surface;
  if (!s) return;
  const { width: w, height: h, kx, ky } = s.size;
  const loop = pts.map(([x, y]) => [x * kx, y * ky] as const);
  touched(paintLoops(s.mask, w, h, [loop], show ? 1 : 0));
}

export function fillBox(
  box: { x: number; y: number; width: number; height: number },
  show: boolean,
): void {
  const s = surface;
  if (!s) return;
  const { width: w, height: h, kx, ky } = s.size;
  const r = { x: box.x * kx, y: box.y * ky, width: box.width * kx, height: box.height * ky };
  touched(paintRect(s.mask, w, h, r, show ? 1 : 0));
}

export function fillAll(show: boolean): void {
  const s = surface;
  if (!s) return;
  s.mask.fill(show ? 1 : 0);
  touched({ x0: 0, y0: 0, x1: s.size.width, y1: s.size.height });
}

/** 目前塗成的樣子 → 文字（寫進作業用）；之後作業裡是同樣的文字時不必再攤開 */
export function bakeFog(): string | null {
  const s = surface;
  if (!s) return null;
  text = encodeFog(s.mask);
  setStatus('ready', s.map);
  /* 寫進作業的就是確定的（塗到一半時別的動作寫了也算：之後取消也不會收回） */
  settleStroke(true);
  return text;
}

/** 塗到一半取消：回到作業裡的樣子 */
export function cancelPaint(): void {
  const s = surface;
  if (!s) return;
  const old = decodeFog(text, s.size.width, s.size.height);
  if (!old) return;
  const area = diffArea(s.mask, old, s.size.width, s.size.height);
  s.mask = old;
  touched(area);
}

/** 圖上的這一點揭開了沒有 */
export function isShown(p: XY): boolean {
  const s = surface;
  if (!s) return false;
  const x = Math.min(s.size.width - 1, Math.max(0, Math.floor(p.x * s.size.kx)));
  const y = Math.min(s.size.height - 1, Math.max(0, Math.floor(p.y * s.size.ky)));
  return s.mask[y * s.size.width + x] === 1;
}

export function isRoomShown(r: MapRoom): boolean {
  return !!surface && roomShown(r, surface.mask, surface.size);
}

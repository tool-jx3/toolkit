/** 匯出：每個元素各一張、每位角色各一張卡、六種判定、CCFOLIA 房間 ZIP */
import {
  type CcfoliaScene,
  createEffect,
  createItem,
  createRoom,
  createRoomData,
  createScene,
  newRoomEntityId,
} from '@/ccfolia/room';
import { buildRoomZip, checkRoomZip, packRoomImage, type RoomImageFile } from '@/ccfolia/roomZip';
import { CCFOLIA_IMAGE_MAX_BYTES, EXPORT_TARGETS } from '@/ccfolia/targets';
import { supportsWebpEncoding } from '@/core/encode';
import { safeFileName, zipFiles } from '@/core/files';
import {
  canvasToBlob,
  cropImage,
  type DrawableImage,
  imageOpaqueBounds,
  makeCanvas,
} from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { clipSource, type PictureClip } from '@/ui/PictureMotion';
import type { Ctx, Layer } from './draw/base';
import { boardClip, shownEls } from './draw/board';
import { isMoving, panelBoxes, placeEl, sprite } from './draw/paint';
import { BOARD_SIZE, type BoardId, type El, el, type SetDoc } from './model';
import { KIND_LABEL, LAYER_LABEL, STYLE_LABEL } from './strings';

export type Bitmaps = ReadonlyMap<string, DrawableImage>;
export interface Progress {
  signal?: AbortSignal;
  onProgress?: (ratio: number, label: string) => void;
}
const pause = () => new Promise<void>((ok) => setTimeout(ok));
const bytesOf = async (b: Blob) => new Uint8Array(await b.arrayBuffer());
const stop = (signal?: AbortSignal) => {
  if (signal?.aborted) throw new DOMException('已取消', 'AbortError');
};

/** 停住的一張（k＝倍率） */
export function stillCanvas(clip: PictureClip, k = 1, t = 0): Layer {
  const canvas = makeCanvas(Math.round(clip.width * k), Math.round(clip.height * k));
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  ctx.scale(k, k);
  clip.render?.(ctx, t);
  return canvas;
}

/** 一塊可以單獨用的東西，與它在版面上的位置（左上角、px） */
export interface Piece {
  name: string;
  canvas: Layer;
  x: number;
  y: number;
}
const label = (e: El) =>
  `${LAYER_LABEL[e.layer]}-${KIND_LABEL[e.kind]}-${STYLE_LABEL[e.kind][e.style] ?? ''}`;
/** 一個元素畫成剛好的一張；全部在畫面外或什麼都沒畫時是 null */
function pieceOf(d: SetDoc, bitmaps: Bitmaps, e: El, name: string, k: number): Piece | null {
  const env = { d, colors: d.colors, bitmaps, stamp: 'export' };
  const s = sprite(env, e, 0, 1, k);
  /* 轉過的、透明度、陰影都要畫進去：擺在剛好包住的畫布中間 */
  const r = (Math.abs(e.turn) * Math.PI) / 180;
  const w0 = e.w + s.pad * 2;
  const h0 = e.h + s.pad * 2;
  const W = w0 * Math.abs(Math.cos(r)) + h0 * Math.abs(Math.sin(r)) + 40;
  const H = w0 * Math.abs(Math.sin(r)) + h0 * Math.abs(Math.cos(r)) + 40;
  const canvas = makeCanvas(Math.ceil(W * k), Math.ceil(H * k));
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) return null;
  ctx.scale(k, k);
  placeEl(ctx, { ...e, x: W / 2, y: H / 2, move: 'none', blend: 'normal' }, 0, 1, k, (c) => {
    c.imageSmoothingQuality = 'high';
    c.drawImage(s.canvas as CanvasImageSource, -s.pad, -s.pad, w0, h0);
  });
  const b = imageOpaqueBounds(canvas, 4);
  if (!b?.width || !b.height) return null;
  return {
    name,
    canvas: cropImage(canvas, b),
    x: e.x - W / 2 + b.x / k,
    y: e.y - H / 2 + b.y / k,
  };
}
/** 角色框拆成一人一個（位置照原本的排法） */
export function splitPanels(d: SetDoc, e: El): { e: El; name: string }[] {
  if (e.kind !== 'panels') return [];
  const r = (e.turn * Math.PI) / 180;
  return panelBoxes(e).map((b, i) => {
    const dx = b.x + b.w / 2 - e.w / 2;
    const dy = b.y + b.h / 2 - e.h / 2;
    const one = el({ kind: 'person', style: e.style });
    return {
      name: d.cast[i]?.name || `${i + 1}`,
      e: {
        ...e,
        ...one,
        id: `${e.id}-${i}`,
        layer: e.layer,
        opacity: e.opacity,
        shadow: e.shadow,
        x: e.x + dx * Math.cos(r) - dy * Math.sin(r),
        y: e.y + dx * Math.sin(r) + dy * Math.cos(r),
        w: b.w,
        h: b.h,
        turn: e.turn + b.turn,
        a: e.a,
        b: e.b,
        c: e.c,
        mask: e.mask,
        line: e.line,
        look: e.look,
        pose: e.pose,
        seed: e.seed + i,
        /* 右半邊的梯形朝另一邊斜 */
        flip: false,
        who: i + 1,
      },
    };
  });
}

/** 每個元素各一張透明 PNG */
export async function piecesZip(
  d: SetDoc,
  bitmaps: Bitmaps,
  board: BoardId,
  p: Progress = {},
): Promise<Uint8Array> {
  const els = shownEls(d, board, 'all');
  const jobs = els.flatMap((e, i) => {
    const no = String(i + 1).padStart(2, '0');
    return [
      { e, name: `${no}-${label(e)}` },
      ...splitPanels(d, e).map((q) => ({ e: q.e, name: `${no}-${label(e)}/${q.name}` })),
    ];
  });
  const entries = [];
  const used = new Set<string>();
  for (const [i, j] of jobs.entries()) {
    stop(p.signal);
    p.onProgress?.(i / jobs.length, `第 ${i + 1}／${jobs.length} 個`);
    await pause();
    const got = pieceOf(d, bitmaps, j.e, j.name, 1);
    if (!got) continue;
    let name = j.name
      .split('/')
      .map((s) => safeFileName(s))
      .join('/');
    while (used.has(name)) name += '_';
    used.add(name);
    entries.push({
      name: `${name}.png`,
      data: await bytesOf(await canvasToBlob(got.canvas)),
      level: 0 as const,
    });
  }
  return zipFiles(entries);
}
/** 立繪卡、SD 卡：每位角色各一張 PNG */
export async function castZip(
  d: SetDoc,
  bitmaps: Bitmaps,
  board: 'stand' | 'mini',
  p: Progress = {},
): Promise<Uint8Array> {
  const entries = [];
  for (const [i, c] of d.cast.entries()) {
    stop(p.signal);
    p.onProgress?.(i / d.cast.length, c.name);
    await pause();
    const canvas = stillCanvas(boardClip({ ...d, who: i }, bitmaps, { board, still: true }));
    entries.push({
      name: `${safeFileName(`${i + 1}-${c.name || '角色'}`)}.png`,
      data: await bytesOf(await canvasToBlob(canvas)),
      level: 0 as const,
    });
  }
  return zipFiles(entries);
}

/* ---------- 判定 cut-in ---------- */

export type CutinFormat = 'webp' | 'apng' | 'gif';
/** 超過 CCFOLIA 的 1 MB 時依序再試的大小與影格率 */
const TRIES = [
  { scale: 0.5, fps: 15 },
  { scale: 0.5, fps: 10 },
  { scale: 0.4, fps: 10 },
  { scale: 0.3, fps: 10 },
] as const;
export const CUTIN_MAX = EXPORT_TARGETS['ccfolia-cutin'].maxBytes;
export interface CutinFile {
  title: string;
  blob: Blob;
  ext: string;
  width: number;
  height: number;
  fits: boolean;
}
export async function cutinFile(
  d: SetDoc,
  bitmaps: Bitmaps,
  i: number,
  format: CutinFormat,
  p: Progress = {},
): Promise<CutinFile> {
  const clip = boardClip({ ...d, verdict: i }, bitmaps, { board: 'cutin' });
  const title = d.verdicts[i]!.title || `判定 ${i + 1}`;
  let best: CutinFile | null = null;
  for (const t of TRIES) {
    const r = await exportAnimation(clipSource(clip), {
      format,
      fps: t.fps,
      scale: t.scale,
      plays: 1,
      ...(format === 'apng' ? { colors: 256 } : {}),
      webpQuality: 0.82,
      fileName: safeFileName(title),
      signal: p.signal,
      onProgress: p.onProgress,
    });
    const file = {
      title,
      blob: r.blob,
      ext: format === 'apng' ? 'png' : format,
      width: r.width,
      height: r.height,
      fits: r.blob.size <= CUTIN_MAX,
    };
    if (!best || file.blob.size < best.blob.size) best = file;
    if (file.fits) break;
  }
  return best!;
}
export async function cutinFiles(
  d: SetDoc,
  bitmaps: Bitmaps,
  format: CutinFormat,
  p: Progress = {},
): Promise<CutinFile[]> {
  const out: CutinFile[] = [];
  const n = d.verdicts.length;
  for (let i = 0; i < n; i++) {
    out.push(
      await cutinFile(d, bitmaps, i, format, {
        signal: p.signal,
        onProgress: (r) =>
          p.onProgress?.(
            (i + Math.min(1, r)) / n,
            `cut-in ${i + 1}／${n}：${d.verdicts[i]!.title}`,
          ),
      }),
    );
  }
  return out;
}
export async function cutinZip(files: readonly CutinFile[]): Promise<Uint8Array> {
  const entries = [];
  for (const [i, f] of files.entries())
    entries.push({
      name: `${i + 1}-${safeFileName(f.title)}.${f.ext}`,
      data: await bytesOf(f.blob),
      level: 0 as const,
    });
  return zipFiles(entries);
}

/* ---------- CCFOLIA 房間 ---------- */

/** 1 格＝24 px：1920 × 1080 是 80 × 45 格，橫長的 2592 × 1080 是 108 × 45 格 */
export const ROOM_CELL = 24;
export type RoomBoard = 'scene' | 'wide';
export interface RoomOptions {
  /** 用哪一張當房間的場景 */
  board: RoomBoard;
  /** 前景的飄落、煙霧做成會動的面板 */
  moving: boolean;
  /** 放六種判定的 cut-in */
  cutins: boolean;
}
/** 前景分成：各自一個面板的，和合成一張動畫的（整個畫面在飄的東西） */
export function roomPlan(d: SetDoc, board: RoomBoard = 'scene'): { solo: El[]; motion: El[] } {
  const front = shownEls(d, board, 'front');
  return { solo: front.filter((e) => !isMoving(e)), motion: front.filter(isMoving) };
}
export class RoomCheckError extends Error {}

export async function roomZip(
  d: SetDoc,
  bitmaps: Bitmaps,
  o: RoomOptions,
  p: Progress = {},
): Promise<Uint8Array> {
  const webp = await supportsWebpEncoding();
  const images: RoomImageFile[] = [];
  const add = async (blob: Blob): Promise<string> => {
    const f = await packRoomImage(await bytesOf(blob), blob.type);
    if (!images.some((x) => x.name === f.name)) images.push(f);
    return f.name;
  };
  /** 5 MB 以內的一張 */
  const pack = async (canvas: Layer, opaque: boolean): Promise<string> => {
    const type = webp ? 'image/webp' : opaque ? 'image/jpeg' : 'image/png';
    let blob = await canvasToBlob(canvas, type, 0.9);
    if (blob.size > CCFOLIA_IMAGE_MAX_BYTES) {
      const small = makeCanvas(Math.round(canvas.width * 0.6), Math.round(canvas.height * 0.6));
      const ctx = small.getContext('2d') as Ctx;
      ctx.drawImage(canvas as CanvasImageSource, 0, 0, small.width, small.height);
      blob = await canvasToBlob(small, type, 0.85);
    }
    return add(blob);
  };
  const steps = 3 + d.cast.length + (o.moving ? 3 : 0) + (o.cutins ? 6 : 0);
  let done = 0;
  const step = async (name: string) => {
    stop(p.signal);
    p.onProgress?.(done / steps, name);
    done += 1;
    await pause();
  };

  await step('場景');
  const still = (board: BoardId, view: 'all' | 'back' | 'base', who = d.who) =>
    stillCanvas(boardClip({ ...d, who }, bitmaps, { board, view, still: true }));
  const main = await pack(still(o.board, 'back'), !d.bare);
  const back = d.bare ? main : await pack(still(o.board, 'base'), true);
  const field = (b: BoardId) =>
    ({
      fieldObjectFit: 'fill',
      fieldWidth: BOARD_SIZE[b][0] / ROOM_CELL,
      fieldHeight: BOARD_SIZE[b][1] / ROOM_CELL,
      displayGrid: false,
    }) as const;
  const scenes: Record<string, CcfoliaScene> = {};
  const ids: string[] = [];
  const scene = (name: string, board: BoardId, fg: string, bg: string) => {
    const id = newRoomEntityId();
    ids.push(id);
    scenes[id] = createScene({
      name,
      order: ids.length,
      foregroundUrl: fg,
      backgroundUrl: bg,
      ...field(board),
    });
  };
  scene('場景', o.board, main, back);
  await step('團務卡');
  const card = await pack(still('card', 'all'), !d.bare);
  scene('團務卡', 'card', card, card);
  for (const [i, c] of d.cast.entries()) {
    await step(`立繪卡：${c.name}`);
    const f = await pack(still('stand', 'all', i), !d.bare);
    scene(`立繪卡 ${c.name}`, 'stand', f, f);
  }

  await step('前景');
  const items: Record<string, ReturnType<typeof createItem>> = {};
  let z = 10;
  const [W, H] = BOARD_SIZE[o.board];
  const panel = (memo: string, file: string, x: number, y: number, w: number, h: number) => {
    z += 1;
    items[newRoomEntityId()] = createItem({
      memo,
      imageUrl: file,
      x: (x - W / 2) / ROOM_CELL,
      y: (y - H / 2) / ROOM_CELL,
      width: Math.max(1, Math.round(w / ROOM_CELL)),
      height: Math.max(1, Math.round(h / ROOM_CELL)),
      z,
      order: z - 10,
      locked: true,
      freezed: true,
    });
  };
  const { solo, motion } = roomPlan(d, o.board);
  for (const e of solo) {
    const clip = boardClip(d, bitmaps, { board: o.board, els: [e], still: true, paper: false });
    const whole = stillCanvas(clip);
    const b = imageOpaqueBounds(whole, 3);
    if (!b?.width || !b.height) continue;
    /* 面板的大小是整數格：範圍往外擴到格線上，才不會變形 */
    const x = Math.floor(b.x / ROOM_CELL) * ROOM_CELL;
    const y = Math.floor(b.y / ROOM_CELL) * ROOM_CELL;
    const w = Math.min(W - x, Math.ceil((b.x + b.width - x) / ROOM_CELL) * ROOM_CELL);
    const h = Math.min(H - y, Math.ceil((b.y + b.height - y) / ROOM_CELL) * ROOM_CELL);
    panel(
      `前景：${KIND_LABEL[e.kind]}`,
      await pack(cropImage(whole, { x, y, width: w, height: h }), false),
      x,
      y,
      w,
      h,
    );
  }
  if (o.moving && motion.length) {
    const clip = boardClip(d, bitmaps, { board: o.board, els: motion, paper: false });
    let small: Blob | null = null;
    for (const scale of [0.5, 0.35, 0.25]) {
      const r = await exportAnimation(clipSource(clip), {
        format: webp ? 'webp' : 'apng',
        fps: 10,
        scale,
        plays: 0,
        ...(webp ? { webpQuality: 0.7 } : { colors: 64 }),
        fileName: 'front',
        signal: p.signal,
        onProgress: (v) => p.onProgress?.((done + v * 3) / steps, '會動的前景'),
      });
      small = r.blob;
      if (small.size <= CCFOLIA_IMAGE_MAX_BYTES) break;
    }
    if (small && small.size <= CCFOLIA_IMAGE_MAX_BYTES)
      panel('前景：飄落的東西', await add(small), 0, 0, W, H);
    done += 3;
  } else if (motion.length) {
    const clip = boardClip(d, bitmaps, { board: o.board, els: motion, paper: false, still: true });
    panel('前景：飄落的東西', await pack(stillCanvas(clip), false), 0, 0, W, H);
  }

  const effects: Record<string, ReturnType<typeof createEffect>> = {};
  if (o.cutins) {
    const files = await cutinFiles(d, bitmaps, webp ? 'webp' : 'apng', {
      signal: p.signal,
      onProgress: (v, name) => p.onProgress?.((done + v * 6) / steps, name),
    });
    for (const [i, f] of files.entries())
      effects[newRoomEntityId()] = createEffect({
        name: f.title,
        order: i + 1,
        imageUrl: await add(f.blob),
      });
  }
  const room = createRoom({
    ...field(o.board),
    backgroundUrl: back,
    foregroundUrl: main,
    sceneId: ids[0]!,
    backgroundColor: d.colors[0],
  });
  const built = buildRoomZip(createRoomData({ room, scenes, items, effects }), images, {
    level: 0,
  });
  const check = await checkRoomZip(built.bytes);
  if (!check.ok || built.missing.length)
    throw new RoomCheckError('房間檔自我檢查沒過，請再試一次。');
  p.onProgress?.(1, '完成');
  return built.bytes;
}

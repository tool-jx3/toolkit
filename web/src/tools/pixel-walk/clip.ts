/** 一格一格的圖：零件畫的、自己的連續圖都從這裡拿；動畫、連續圖、走來走去的網頁共用 */
import type { Picture } from '@/core/vector';
import type { PictureClip } from '@/ui/PictureMotion';
import { type FrameOptions, frame } from './art/compose';
import { H, OY, type Sprite, W } from './art/pen';
import { HOLD, SECONDS } from './art/rig';
import type { Char, Facing, WalkDoc } from './model';
import type { ActionId, Look } from './parts';

export type Bitmaps = ReadonlyMap<string, ImageBitmap | HTMLImageElement | HTMLCanvasElement>;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** 一格的範圍：寬、高（點）。腳底在下面往上數第 5 列、左右置中 */
export interface Box {
  w: number;
  h: number;
}
/** 腳底到格子底邊幾點 */
export const FOOT = 4;
export const MAX_SHEET = 8192;

export const optionsOf = (d: Pick<WalkDoc, 'rim' | 'edge' | 'edgeColor' | 'fx'>): FrameOptions => ({
  rim: d.rim === 'none' ? '' : d.rim === 'soft' ? 'soft' : '#0b0710',
  edge: d.edge,
  edgeColor: d.edgeColor,
  plain: !d.fx,
});

const sprites = new Map<string, Sprite>();
export function spriteOf(
  look: Look,
  action: ActionId,
  i: number,
  n: number,
  o: FrameOptions,
): Sprite {
  const key = JSON.stringify([look, action, i % n, n, o]);
  let s = sprites.get(key);
  if (!s) {
    s = frame(look, action, i % n, n, o);
    if (sprites.size > 700) sprites.clear();
    sprites.set(key, s);
  }
  return s;
}
const canvases = new WeakMap<Sprite, HTMLCanvasElement>();
export function canvasOf(s: Sprite): HTMLCanvasElement {
  let c = canvases.get(s);
  if (!c) {
    c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    c.getContext('2d')?.putImageData(
      new ImageData(new Uint8ClampedArray(s.data.slice().buffer), W, H),
      0,
      0,
    );
    canvases.set(s, c);
  }
  return c;
}

/** 這個角色做得到的動作：自己的圖只有走路與站著 */
export const actionOf = (c: Char, a: ActionId): ActionId =>
  c.own ? (a === 'walk' || a === 'run' ? 'walk' : 'idle') : a;
const ownRef = (c: Char, a: ActionId) =>
  c.own ? (a === 'idle' ? (c.own.idle ?? c.own.walk) : (c.own.walk ?? c.own.idle)) : null;
/** 一輪幾格 */
export const framesOf = (d: Pick<WalkDoc, 'frames'>, c: Char): number => c.own?.cols ?? d.frames;
/** 每一格停多久（秒）；頭尾接不起來的動作，最後一格停久一點 */
export function timing(d: Pick<WalkDoc, 'frames' | 'speed'>, c: Char, action: ActionId): number[] {
  const a = actionOf(c, action);
  const n = framesOf(d, c);
  const raw = c.own ? (a === 'walk' ? 0.18 : 0.22) : SECONDS[a] / n;
  /* 每秒剛好整數格，存成動圖時每一格才會一樣長 */
  const each = 1 / Math.max(2, Math.min(30, Math.round(d.speed / 100 / raw)));
  const hold = c.own ? 0 : Math.round(((HOLD[a] ?? 0) * 100) / d.speed / each) * each;
  return Array.from({ length: n }, (_, i) => each + (i === n - 1 ? hold : 0));
}
export const total = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
export function frameAt(list: readonly number[], t: number): number {
  let left = ((t % total(list)) + total(list)) % total(list);
  for (let i = 0; i < list.length; i++) {
    left -= list[i]!;
    if (left < -1e-6) return i;
  }
  return list.length - 1;
}

const up8 = (v: number) => Math.ceil(v / 8) * 8;
/** 剛好放得下這些動作的格子（最小 64 × 64，一次加 8 點） */
export function boxOf(
  d: WalkDoc,
  chars: readonly Char[],
  actions: (c: Char) => readonly ActionId[],
  images: Bitmaps,
): Box {
  if (d.cell !== 'auto' && chars.every((c) => !c.own)) {
    const w = Number(d.cell);
    return { w, h: Math.min(H, w) };
  }
  const o = optionsOf(d);
  let half = 32;
  let tall = 64;
  for (const c of chars) {
    if (c.own) {
      for (const a of ['walk', 'idle'] as const) {
        const cell = ownCell(c, a, images);
        if (!cell) continue;
        half = Math.max(half, up8(cell.w) / 2);
        tall = Math.max(tall, up8(cell.h));
      }
      continue;
    }
    for (const a of actions(c)) {
      for (let i = 0; i < d.frames; i++) {
        const b = extent(spriteOf(c.look, a, i, d.frames, o));
        half = Math.max(half, b.half);
        tall = Math.max(tall, b.tall);
      }
    }
  }
  return { w: up8(half * 2), h: up8(tall) };
}
const extents = new WeakMap<Sprite, { half: number; tall: number }>();
function extent(s: Sprite): { half: number; tall: number } {
  let hit = extents.get(s);
  if (!hit) {
    let half = 0;
    let top = H;
    for (let i = 0; i < s.data.length; i++) {
      if (!(s.data[i]! >>> 24)) continue;
      const x = i % W;
      half = Math.max(half, x < W / 2 ? W / 2 - x : x + 1 - W / 2);
      top = Math.min(top, Math.floor(i / W));
    }
    hit = { half, tall: 64 + OY - top };
    extents.set(s, hit);
  }
  return hit;
}
function ownCell(c: Char, a: ActionId, images: Bitmaps) {
  const ref = ownRef(c, a);
  const image = ref ? images.get(ref.id) : undefined;
  if (!c.own || !image) return null;
  const w = Math.max(1, Math.floor(image.width / c.own.cols));
  const h = Math.max(1, Math.floor(image.height / c.own.rows));
  /* 只有一列的待機圖也收 */
  const row = Math.min(c.own.row - 1, Math.floor(image.height / h) - 1);
  return { image, w, h, row };
}

/** 畫一格：box 的左上角在 (x, y)，一點 k 個像素 */
export function drawCell(
  ctx: Ctx,
  d: WalkDoc,
  c: Char,
  action: ActionId,
  i: number,
  facing: Facing,
  box: Box,
  images: Bitmaps,
  x = 0,
  y = 0,
  k = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, box.w * k, box.h * k);
  ctx.clip();
  const a = actionOf(c, action);
  const own = c.own ? ownCell(c, a, images) : null;
  const mirror = facing !== (c.own?.faces ?? 'right');
  if (mirror) {
    ctx.translate(box.w * k, 0);
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingEnabled = false;
  if (own)
    ctx.drawImage(
      own.image,
      (i % c.own!.cols) * own.w,
      own.row * own.h,
      own.w,
      own.h,
      ((box.w - own.w) / 2) * k,
      (box.h - own.h) * k,
      own.w * k,
      own.h * k,
    );
  else if (!c.own) {
    const s = canvasOf(spriteOf(c.look, a, i, d.frames, optionsOf(d)));
    ctx.drawImage(s, ((box.w - W) / 2) * k, (box.h - 64 - OY) * k, W * k, H * k);
  }
  ctx.restore();
}

const image = (canvas: HTMLCanvasElement): Picture => ({
  width: canvas.width,
  height: canvas.height,
  items: [{ type: 'image', source: canvas, x: 0, y: 0, w: canvas.width, h: canvas.height }],
});
export function makePage(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}

/** 動畫：選到的那個人，或全部排成一排 */
export function walkClip(d: WalkDoc, picked: number, images: Bitmaps): PictureClip {
  const chars = d.together ? d.chars : [d.chars[picked] ?? d.chars[0]!];
  const box = boxOf(d, chars, (c) => [c.action], images);
  /* 排成一排時靠近一點 */
  const step = chars.length > 1 ? Math.max(40, box.w - 20) : box.w;
  const k = d.zoom;
  const width = (step * (chars.length - 1) + box.w) * k;
  const height = box.h * k;
  const times = chars.map((c) => timing(d, c, c.action));
  /* 每個人都照自己的步調；一起播的長度取最長的一輪的整數倍，其他人四捨五入到剛好幾輪 */
  const long = Math.max(...times.map(total));
  const rate = times.map((t) => (Math.max(1, Math.round(long / total(t))) * total(t)) / long);
  const render = (ctx: Ctx, t: number) => {
    if (d.backdrop) {
      ctx.fillStyle = d.back;
      ctx.fillRect(0, 0, width, height);
    }
    chars.forEach((c, i) => {
      drawCell(
        ctx,
        d,
        c,
        c.action,
        frameAt(times[i]!, t * rate[i]!),
        d.facing,
        box,
        images,
        i * step * k,
        0,
        k,
      );
    });
  };
  return {
    width,
    height,
    duration: long,
    loop: true,
    frame: () => ({ width, height, items: [] }),
    render,
  };
}
/** 動畫存成動圖時每秒幾格：剛好蓋得住每一格 */
export function fpsOf(d: WalkDoc, chars: readonly Char[]): number {
  const all = new Set(chars.map((c) => Math.round(1 / timing(d, c, c.action)[0]!)));
  const most = Math.max(...all);
  return all.size > 1 ? Math.min(30, most * 2) : most;
}

export interface SheetPlan {
  rows: { action: ActionId; facing: Facing }[];
  frames: number;
  box: Box;
  zoom: number;
  width: number;
  height: number;
}
export function sheetPlan(d: WalkDoc, c: Char, images: Bitmaps): SheetPlan {
  const all = d.sheet === 'all' || d.sheet === 'allBoth';
  const list: ActionId[] = all
    ? c.own
      ? [...new Set(d.sheetActions.map((a) => actionOf(c, a)))]
      : d.sheetActions
    : [actionOf(c, c.action)];
  const both = d.sheet === 'both' || d.sheet === 'allBoth';
  const other: Facing = d.facing === 'right' ? 'left' : 'right';
  const rows = list.flatMap((action) =>
    both
      ? [
          { action, facing: d.facing },
          { action, facing: other },
        ]
      : [{ action, facing: d.facing }],
  );
  const frames = framesOf(d, c);
  const box = boxOf(d, [c], () => list, images);
  const most = Math.floor(MAX_SHEET / Math.max(box.w * frames, box.h * rows.length));
  const zoom = Math.max(1, Math.min(d.sheetZoom, most));
  return {
    rows,
    frames,
    box,
    zoom,
    width: box.w * frames * zoom,
    height: box.h * rows.length * zoom,
  };
}
export function sheetCanvas(
  d: WalkDoc,
  c: Char,
  images: Bitmaps,
  plan = sheetPlan(d, c, images),
): HTMLCanvasElement {
  const { canvas, ctx } = makePage(plan.width, plan.height);
  if (d.backdrop) {
    ctx.fillStyle = d.back;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  plan.rows.forEach((r, y) => {
    for (let i = 0; i < plan.frames; i++)
      drawCell(
        ctx,
        d,
        c,
        r.action,
        i,
        r.facing,
        plan.box,
        images,
        i * plan.box.w * plan.zoom,
        y * plan.box.h * plan.zoom,
        plan.zoom,
      );
  });
  return canvas;
}
export const sheetPicture = (d: WalkDoc, c: Char, images: Bitmaps): Picture =>
  image(sheetCanvas(d, c, images));
/** 給遊戲引擎讀的說明 */
export function sheetInfo(d: WalkDoc, c: Char, plan: SheetPlan, file: string) {
  return {
    image: file,
    frameWidth: plan.box.w * plan.zoom,
    frameHeight: plan.box.h * plan.zoom,
    columns: plan.frames,
    rows: plan.rows.map((r, i) => ({
      row: i,
      action: r.action,
      facing: r.facing,
      frameMs: timing(d, c, r.action).map((v) => Math.round(v * 1000)),
    })),
    /** 腳底的位置（一格裡面） */
    foot: { x: (plan.box.w / 2) * plan.zoom, y: (plan.box.h - FOOT) * plan.zoom },
  };
}

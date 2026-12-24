/** 把 PSD、圖檔變成部位與零件：疊好每個零件、裁掉空白、存進圖片庫 */
import { type AssetStore, ImageLoadError } from '@/core/assets';
import type { PsdDocument, PsdLayerInfo } from '@/core/decode';
import { unzipFiles, zipNameFixes } from '@/core/files';
import { canvasToBlob, imageOpaqueBounds, loadImage, makeCanvas } from '@/core/image';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import {
  type Item,
  MAX,
  menuOrder,
  newItem,
  newPart,
  newPiece,
  type Part,
  type PickerDoc,
  type Piece,
  tidy,
} from './model';
import { backOf, needByName, type PlanItem, type PlanLayer, planFiles, planPsd } from './outline';
import type { PsdApi } from './psd.worker';

/** 存進來的圖最長邊；再大的 PSD 縮小 */
export const IMPORT_SIDE = 2000;
export interface Imported {
  width: number;
  height: number;
  parts: Part[];
  /** 沒有全部放進來的原因 */
  notes: string[];
}
type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const ctxOf = (c: Canvas): Ctx => c.getContext('2d') as Ctx;
const breathe = () => new Promise((r) => setTimeout(r));

let worker: WorkerHandle<PsdApi> | null = null;
export async function readPsd(file: Blob): Promise<PsdDocument> {
  const bytes = await file.arrayBuffer();
  if (!canUseWorker()) return (await import('@/core/decode')).readPsdLayers(bytes);
  worker ??= wrapWorker<PsdApi>(
    new Worker(new URL('./psd.worker.ts', import.meta.url), { type: 'module' }),
  );
  return (await worker.api.read(bytes)) as PsdDocument;
}

/** 一個圖層（含遮色片）畫成一張 */
function layerCanvas(l: PsdLayerInfo): Canvas {
  const c = makeCanvas(l.width, l.height);
  const img = new ImageData(l.rgba, l.width, l.height);
  const m = l.mask;
  if (m && !m.disabled)
    for (let y = 0; y < l.height; y++)
      for (let x = 0; x < l.width; x++) {
        const mx = x + l.left - m.left;
        const my = y + l.top - m.top;
        const v =
          mx >= 0 && my >= 0 && mx < m.width && my < m.height
            ? m.values[my * m.width + mx]!
            : m.defaultColor;
        const i = (y * l.width + x) * 4 + 3;
        img.data[i] = (img.data[i]! * v) / 255;
      }
  ctxOf(c).putImageData(img, 0, 0);
  return c;
}

/** 裁掉四周的空白、存起來；整張透明的回傳 null */
async function keep(store: AssetStore, c: Canvas, name: string, lost: { n: number }) {
  const box = imageOpaqueBounds(c);
  if (!box) return null;
  const cut = makeCanvas(box.width, box.height);
  ctxOf(cut).drawImage(c, -box.x, -box.y);
  const added = await store.add(await canvasToBlob(cut, 'image/png'));
  if (!added.persisted) lost.n++;
  return {
    image: { id: added.id, name, width: box.width, height: box.height },
    x: box.x,
    y: box.y,
    w: box.width,
    h: box.height,
  };
}

/** 一個零件的圖層疊起來。換色與不換色的分開；要和下面的部位一起算的疊法（色彩增值的影子…）自己一張 */
export async function mergeItem(
  store: AssetStore,
  plan: PlanItem,
  size: { width: number; height: number; scale: number },
  draw: (l: PlanLayer) => { source: Canvas; x: number; y: number },
  lost: { n: number },
): Promise<Piece[]> {
  const W = Math.max(1, Math.round(size.width * size.scale));
  const H = Math.max(1, Math.round(size.height * size.scale));
  const runs: { canvas: Canvas; tint: boolean; blend: Piece['blend'] }[] = [];
  const solid = new Map<number, Canvas>();
  const clipped = new Set(plan.layers.map((l) => l.clip));
  const paint = (l: PlanLayer, opacity: number): Canvas => {
    const c = makeCanvas(W, H);
    const g = ctxOf(c);
    const { source, x, y } = draw(l);
    g.globalAlpha = opacity;
    g.scale(size.scale, size.scale);
    g.drawImage(source, x, y);
    return c;
  };
  for (const [i, l] of plan.layers.entries()) {
    const c = paint(l, l.opacity);
    if (clipped.has(i)) solid.set(i, l.opacity === 1 ? c : paint(l, 1));
    const mold = solid.get(l.clip);
    if (mold) {
      const g = ctxOf(c);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(mold, 0, 0);
    }
    const run = runs[runs.length - 1];
    /* 剪裁到下面那一層的，只會影響自己的零件，可以直接疊進去 */
    const inside = l.blend === 'source-over' || !!mold;
    if (run && run.tint === l.tint && run.blend === 'source-over' && inside) {
      const g = ctxOf(run.canvas);
      g.globalCompositeOperation = l.blend;
      g.drawImage(c, 0, 0);
      g.globalCompositeOperation = 'source-over';
    } else runs.push({ canvas: c, tint: l.tint, blend: l.blend });
  }
  const out: Piece[] = [];
  for (const r of runs.slice(0, MAX.pieces)) {
    const k = await keep(store, r.canvas, plan.name, lost);
    if (k) out.push(newPiece({ ...k, tint: r.tint, blend: r.blend }));
  }
  return out;
}

/** 部位多了的收尾：名字像身體的一定要選、「帽子後」跟著「帽子」 */
function finish(parts: Part[], fixed: ReadonlySet<Part>, shown: ReadonlySet<string>): void {
  const names = parts.map((p) => p.name);
  parts.forEach((p, n) => {
    const on = p.items.filter((i) => shown.has(i.id)).map((i) => i.id);
    p.start = on.slice(-1);
    p.need = fixed.has(p) || needByName(p.name);
    p.shown = !fixed.has(p);
    if (fixed.has(p)) p.start = p.items.slice(0, 1).map((i) => i.id);
    const lead = backOf(names, n);
    if (lead >= 0) {
      p.follow = parts[lead]!.id;
      p.colorFrom = parts[lead]!.id;
      p.shown = false;
    }
  });
}

export async function importPsd(
  store: AssetStore,
  psd: PsdDocument,
  progress: (done: number, all: number) => void,
): Promise<Imported> {
  const plan = planPsd(psd.layers);
  const notes: string[] = [];
  const lost = { n: 0 };
  const scale = Math.min(1, IMPORT_SIDE / Math.max(psd.width, psd.height));
  if (scale < 1) notes.push(`圖太大，縮小成 ${Math.round(scale * 100)}%。`);
  if (plan.length > MAX.parts) notes.push(`部位超過 ${MAX.parts} 個，後面的沒有放進來。`);
  const all = plan.reduce((n, p) => n + p.items.length, 0);
  const parts: Part[] = [];
  const fixed = new Set<Part>();
  const shown = new Set<string>();
  let done = 0;
  for (const p of plan.slice(0, MAX.parts)) {
    const part = newPart(p.name.slice(0, 30));
    if (p.fixed) fixed.add(part);
    if (p.items.length > MAX.items)
      notes.push(`「${p.name}」的零件超過 ${MAX.items} 個，後面的沒有放進來。`);
    for (const i of p.items.slice(0, MAX.items)) {
      const pieces = await mergeItem(
        store,
        i,
        { width: psd.width, height: psd.height, scale },
        (l) => {
          const src = psd.layers[l.index]!;
          return { source: layerCanvas(src), x: src.left, y: src.top };
        },
        lost,
      );
      progress(++done, all);
      await breathe();
      if (!pieces.length) continue;
      const item: Item = newItem(i.name, pieces);
      if (i.shown) shown.add(item.id);
      part.items.push(item);
    }
    if (part.items.length) parts.push(part);
  }
  finish(parts, fixed, shown);
  if (lost.n) notes.push('有些圖沒有存進瀏覽器，重新整理後會不見；請先存成專案檔。');
  return {
    width: Math.max(16, Math.round(psd.width * scale)),
    height: Math.max(16, Math.round(psd.height * scale)),
    parts,
    notes,
  };
}

interface Loaded {
  name: string;
  bitmap: ImageBitmap;
}
/** ZIP 打開、不是圖的跳過 */
export async function openFiles(files: readonly File[]): Promise<{ path: string; file: Blob }[]> {
  const out: { path: string; file: Blob }[] = [];
  for (const f of files) {
    if (!/\.zip$/i.test(f.name)) {
      out.push({ path: f.webkitRelativePath || f.name, file: f });
      continue;
    }
    const bytes = new Uint8Array(await f.arrayBuffer());
    const names = zipNameFixes(bytes);
    for (const e of unzipFiles(bytes))
      if (/\.(png|webp|gif|avif|jpe?g)$/i.test(e.name) && !/(^|\/)(__MACOSX|\.)/.test(e.name))
        out.push({ path: names.get(e.name) ?? e.name, file: new Blob([e.data as BlobPart]) });
  }
  return out;
}
/** 每張圖一個零件；大小不一樣的對齊正中間 */
export async function importFiles(
  store: AssetStore,
  files: readonly { path: string; file: Blob }[],
  progress: (done: number, all: number) => void,
  canvas?: { width: number; height: number },
): Promise<Imported> {
  const notes: string[] = [];
  const lost = { n: 0 };
  const loaded = new Map<Blob, Loaded>();
  const failed: string[] = [];
  for (const f of files) {
    try {
      loaded.set(f.file, { name: f.path, bitmap: await loadImage(f.file) });
    } catch {
      failed.push(f.path);
    }
  }
  if (failed.length) notes.push(`讀不了：${failed.slice(0, 5).join('、')}`);
  if (!loaded.size) throw new ImageLoadError(failed[0] ?? '');
  const sizes = [...loaded.values()].map((l) => l.bitmap);
  const W = canvas?.width ?? Math.max(...sizes.map((b) => b.width));
  const H = canvas?.height ?? Math.max(...sizes.map((b) => b.height));
  const zoomOf = (b: ImageBitmap) =>
    /* 加進現有的畫布：比例一樣的整張放滿 */
    canvas && Math.abs(b.width / b.height - W / H) < 0.01 ? W / b.width : 1;
  const scale = canvas ? 1 : Math.min(1, IMPORT_SIDE / Math.max(W, H));
  if (scale < 1) notes.push(`圖太大，縮小成 ${Math.round(scale * 100)}%。`);
  if (sizes.some((b) => zoomOf(b) === 1 && (b.width !== W || b.height !== H)))
    notes.push('圖的大小不一樣，小的放在正中間。');
  const parts: Part[] = [];
  const shown = new Set<string>();
  let done = 0;
  for (const g of planFiles(files.filter((f) => loaded.has(f.file))).slice(0, MAX.parts)) {
    const part = newPart(g.part.slice(0, 30));
    for (const i of g.items.slice(0, MAX.items)) {
      const b = loaded.get(i.file)!.bitmap;
      const k = zoomOf(b) * scale;
      const c = makeCanvas(Math.max(1, Math.round(W * scale)), Math.max(1, Math.round(H * scale)));
      const [w, h] = [b.width * k, b.height * k];
      ctxOf(c).drawImage(b, (W * scale - w) / 2, (H * scale - h) / 2, w, h);
      const kept = await keep(store, c, i.name, lost);
      progress(++done, loaded.size);
      await breathe();
      if (kept) part.items.push(newItem(i.name, [newPiece(kept)]));
    }
    if (!part.items.length) continue;
    if (needByName(part.name)) shown.add(part.items[0]!.id);
    parts.push(part);
  }
  for (const l of loaded.values()) l.bitmap.close?.();
  finish(parts, new Set(), shown);
  if (lost.n) notes.push('有些圖沒有存進瀏覽器，重新整理後會不見；請先存成專案檔。');
  return {
    width: Math.max(16, Math.round(W * scale)),
    height: Math.max(16, Math.round(H * scale)),
    parts,
    notes,
  };
}

/** 換掉整份的部位（網頁的設定留著）。名字一樣的部位、零件沿用以前的設定，重新匯入改過的 PSD 不用重設 */
export function replaceParts(d: PickerDoc, got: Imported): void {
  const old = new Map(d.parts.map((p) => [p.name, p]));
  const nameOf = new Map(d.parts.map((p) => [p.id, p.name]));
  const idOf = new Map(got.parts.map((p) => [p.name, p.id]));
  const moved = (id: string) => idOf.get(nameOf.get(id) ?? '') ?? '';
  const wasSample = d.parts.some((p) => p.items.some((i) => i.pieces.some((x) => x.sample)));
  const order = d.menu.map(moved).filter(Boolean);
  if (!wasSample)
    for (const p of got.parts) {
      const o = old.get(p.name);
      if (!o) continue;
      const { need, multi, shown, colors, free, color } = o;
      Object.assign(p, { need, multi, shown, colors: [...colors], free, color });
      p.follow = moved(o.follow);
      p.colorFrom = moved(o.colorFrom);
      const names = o.items.filter((i) => o.start.includes(i.id)).map((i) => i.name);
      const start = p.items.filter((i) => names.includes(i.name)).map((i) => i.id);
      if (start.length || !o.start.length) p.start = start;
      for (const i of p.items) {
        const was = o.items.find((x) => x.name === i.name);
        if (!was) continue;
        i.hides = was.hides.map(moved).filter(Boolean);
        if (was.pieces.length === i.pieces.length)
          i.pieces.forEach((x, n) => {
            x.tint = was.pieces[n]!.tint;
          });
      }
    }
  d.width = got.width;
  d.height = got.height;
  d.parts = got.parts;
  /* 第一次匯入：選單從最上面的圖層排起，最常挑的（瀏海、帽子）在前面 */
  d.menu = wasSample || !order.length ? [...got.parts].reverse().map((p) => p.id) : order;
  d.menu = menuOrder(d);
  tidy(d);
}

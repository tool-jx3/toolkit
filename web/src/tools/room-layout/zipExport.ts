/**
 * 房間 ZIP 的製作（規格 F100～F112、3.13）：照 zipPlan 的配置把每張圖畫好、壓到 1 MB 以下，
 * 用 @/ccfolia 的 packRoomImage（SHA-256 檔名）、buildRoomZip 打包，最後用 checkRoomZip 讀回來自我檢查。
 * `.token` 照本站慣例是亂數（newRoomToken），不是 __data.json 真正的 SHA-256。
 */
import {
  buildRoomZip,
  type CcfoliaRoomData,
  checkRoomZip,
  newRoomEntityId,
  packRoomImage,
  type RoomImageFile,
  type RoomZipCheck,
} from '@/ccfolia';
import { loadAssetBitmaps } from '@/core/assets';
import { applyFilterToCanvas, canvasToBlob, makeCanvas } from '@/core/image';
import { type DrawEnv, drawContain, drawCover, drawItem } from './draw/items';
import { ensureDocFonts } from './fonts';
import { assets } from './images';
import { type Doc, docAssetIds, type Item } from './model';
import { S } from './strings';
import { activePalette } from './themes';
import { bandOps } from './timeBands';
import {
  BG_PHOTO_SIZE,
  CELL_PX_HI,
  type ImageJob,
  type Placement,
  planRoomZip,
  roomDataFrom,
  SOLID_BG_PX,
  type ZipOptions,
  type ZipPlan,
} from './zipPlan';

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 壓縮的目標：小於這個位元組數（1 MB＝10⁶，留 5% 的餘裕） */
export const ZIP_IMAGE_TARGET = 950_000;
/** 到這個大小就在檢查表標出來 */
export const ZIP_IMAGE_WARN = 1_000_000;

/**
 * 壓縮的步驟（數值照原作）：每一輪依序試 quality（PNG 沒有 quality，只試一次），
 * 都不夠小就把長寬乘 shrink（取 snap 的倍數，至少 min）再來一輪。
 */
interface Ladder {
  qualities: readonly number[];
  rounds: number;
  shrink: number;
  snap: number;
  min: number;
}
const PHOTO_LADDER: Ladder = {
  qualities: [0.9, 0.82, 0.74, 0.65, 0.55],
  rounds: 3,
  shrink: 0.75,
  snap: 24,
  min: 240,
};
const BAND_LADDER: Ladder = { ...PHOTO_LADDER, qualities: [0.88, 0.8, 0.72, 0.62, 0.52] };
const MAP_LADDER: Ladder = { ...PHOTO_LADDER, shrink: 0.78, snap: 1 };
/** 一般部件：只輸出一次 */
const PART_ONCE: Ladder = { qualities: [0.9], rounds: 1, shrink: 1, snap: 1, min: 1 };
/** 放了圖的地圖窗、大圖的圖片部件：WebP 降品質，PNG 縮小 */
const PART_FIT_WEBP: Ladder = { ...PART_ONCE, qualities: [0.9, 0.82, 0.74, 0.64, 0.54] };
const PART_FIT_PNG: Ladder = { qualities: [0.9], rounds: 3, shrink: 0.75, snap: 24, min: 24 };
const SOLID_ONCE: Ladder = { ...PART_ONCE, qualities: [0.92] };

interface Squeezed {
  blob: Blob;
  width: number;
  height: number;
  quality: number | null;
  shrunk: boolean;
}

const nextSide = (v: number, l: Ladder) =>
  Math.max(l.min, Math.round((v * l.shrink) / l.snap) * l.snap);

/** 照 ladder 壓：draw(w, h) 畫出那個大小的圖（縮小時重畫，不從縮過的圖再縮） */
async function squeeze(
  draw: (w: number, h: number) => Canvas,
  width: number,
  height: number,
  mime: string,
  ladder: Ladder,
): Promise<Squeezed> {
  let w = width;
  let h = height;
  let last: Squeezed | null = null;
  for (let round = 0; round < ladder.rounds; round++) {
    const canvas = draw(w, h);
    const tries = mime === 'image/png' ? [null] : ladder.qualities;
    for (const q of tries) {
      const blob = await canvasToBlob(canvas, mime, q ?? undefined);
      last = { blob, width: canvas.width, height: canvas.height, quality: q, shrunk: round > 0 };
      if (blob.size < ZIP_IMAGE_TARGET) return last;
    }
    w = nextSide(w, ladder);
    h = nextSide(h, ladder);
  }
  return last as Squeezed;
}

const ctxOf = (c: Canvas) => c.getContext('2d') as Ctx2D;

/** 把 src 縮放到 w × h（部件的 PNG 縮小用） */
function scaled(src: Canvas, w: number, h: number): Canvas {
  if (w === src.width && h === src.height) return src;
  const c = makeCanvas(w, h);
  const ctx = ctxOf(c);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

/** 檢查表的一列（一張圖） */
export interface ZipRow {
  key: string;
  role: string;
  /** ZIP 裡的檔名 */
  file: string;
  mime: string;
  width: number;
  height: number;
  bytes: number;
  /** 和前面的某張圖內容相同（共用一個檔） */
  shared: boolean;
  over: boolean;
  notes: string[];
}

export interface ZipResult {
  bytes: Uint8Array<ArrayBuffer>;
  data: CcfoliaRoomData;
  plan: ZipPlan;
  rows: ZipRow[];
  check: RoomZipCheck;
  /** 實際用了 WebP（瀏覽器不能輸出時是 false） */
  webp: boolean;
  /** 選的是 WebP */
  webpRequested: boolean;
  /** 一開始的場景的名稱（沒有場景時 null） */
  startName: string | null;
  counts: { panels: number; markers: number; scenes: number; images: number };
}

export class ZipImageMissing extends Error {
  constructor(readonly names: string[]) {
    super(names.join('、'));
  }
}

/** 實際要畫的圖（挖過洞的圖片部件只要挖過的那張） */
function neededImages(d: Doc, plan: ZipPlan): string[] {
  const ids = new Set<string>();
  const byId = new Map(d.items.map((it) => [it.id, it]));
  for (const job of plan.jobs.values()) {
    if (job.kind === 'bgPhoto' || job.kind === 'fg' || job.kind === 'map') ids.add(job.image.id);
    if (job.kind !== 'part') continue;
    const it = byId.get(job.itemId);
    if (it?.kind === 'image') ids.add((it.edited ?? it.image).id);
    else if ((it?.kind === 'mapSlot' || it?.kind === 'polaroid') && it.image) ids.add(it.image.id);
  }
  return [...ids];
}

async function canEncodeWebp(): Promise<boolean> {
  try {
    const blob = await canvasToBlob(makeCanvas(2, 2), 'image/webp', 0.9);
    return blob.type === 'image/webp';
  } catch {
    return false;
  }
}

/** 部件裡用到的圖（檢查表的名稱用） */
function imageNameOf(d: Doc, id: string): string {
  if (d.room.bgPhoto?.id === id) return d.room.bgPhoto.name;
  if (d.room.fgPhoto?.id === id) return d.room.fgPhoto.name;
  if (d.mapScene.image?.id === id) return d.mapScene.image.name;
  for (const it of d.items) {
    if (it.kind === 'image') {
      if (it.image.id === id) return it.image.name;
      if (it.edited?.id === id) return it.edited.name;
    } else if ((it.kind === 'mapSlot' || it.kind === 'polaroid') && it.image?.id === id) {
      return it.image.name;
    }
  }
  return id;
}

export async function buildLayoutZip(
  d: Doc,
  o: ZipOptions,
  newId: () => string = newRoomEntityId,
): Promise<ZipResult> {
  const plan = planRoomZip(d, o);
  await ensureDocFonts(d);
  const bitmaps = await loadAssetBitmaps(assets, docAssetIds(d));
  const missing = neededImages(d, plan).filter((id) => !bitmaps.get(id));
  if (missing.length) throw new ZipImageMissing(missing.map((id) => imageNameOf(d, id)));
  const bitmap = (id: string) => bitmaps.get(id) as ImageBitmap;
  const env: DrawEnv = {
    palette: activePalette(d),
    room: d.room,
    image: (id) => bitmaps.get(id),
    editor: false,
  };
  const webp = o.format === 'webp' && (await canEncodeWebp());
  const photoMime = webp ? 'image/webp' : 'image/jpeg';
  const partMime = webp ? 'image/webp' : 'image/png';
  const items = new Map<string, Item>(d.items.map((it) => [it.id, it]));
  /* 規則帶畫一次，每一項從這張裁出來 */
  const whole = new Map<string, Canvas>();
  const drawPart = (it: Item, k: number): Canvas => {
    const key = `${it.id}@${k}`;
    let c = whole.get(key);
    if (!c) {
      c = makeCanvas(it.width * k, it.height * k);
      const ctx = ctxOf(c);
      ctx.imageSmoothingQuality = 'high';
      drawItem(ctx, it, k, env);
      whole.set(key, c);
    }
    return c;
  };

  const encode = async (
    job: ImageJob,
  ): Promise<{ blob: Blob; notes: string[]; w: number; h: number }> => {
    const notes: string[] = [];
    const done = (r: Squeezed) => {
      if (r.quality !== null && r.blob.type !== 'image/png') notes.push(S.zip.quality(r.quality));
      if (r.shrunk) notes.push(S.zip.shrunk);
      return { blob: r.blob, notes, w: r.width, h: r.height };
    };
    switch (job.kind) {
      case 'solid': {
        const draw = (w: number, h: number) => {
          const c = makeCanvas(w, h);
          const ctx = ctxOf(c);
          ctx.fillStyle = job.color;
          ctx.fillRect(0, 0, w, h);
          return c;
        };
        return done(await squeeze(draw, SOLID_BG_PX, SOLID_BG_PX, partMime, SOLID_ONCE));
      }
      case 'bgPhoto':
      case 'fg': {
        const img = bitmap(job.image.id);
        const band = job.kind === 'fg' ? job.band : null;
        const draw = (w: number, h: number) => {
          const c = makeCanvas(w, h);
          const ctx = ctxOf(c);
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          ctx.imageSmoothingQuality = 'high';
          drawCover(ctx, img, 0, 0, w, h);
          if (band) applyFilterToCanvas(ctx, bandOps(band), { frame: 0 });
          return c;
        };
        const size = job.kind === 'fg' ? job : BG_PHOTO_SIZE;
        const ladder = band ? BAND_LADDER : PHOTO_LADDER;
        return done(await squeeze(draw, size.width, size.height, photoMime, ladder));
      }
      case 'map': {
        const img = bitmap(job.image.id);
        const draw = (w: number, h: number) => {
          const c = makeCanvas(w, h);
          const ctx = ctxOf(c);
          /* JPEG 沒有透明：四周補房間的背景色 */
          if (photoMime === 'image/jpeg') {
            ctx.fillStyle = d.room.bgColor;
            ctx.fillRect(0, 0, w, h);
          }
          ctx.imageSmoothingQuality = 'high';
          drawContain(ctx, img, 0, 0, w, h);
          return c;
        };
        notes.push(S.zip.padded);
        return done(await squeeze(draw, job.width, job.height, photoMime, MAP_LADDER));
      }
      case 'part': {
        const it = items.get(job.itemId) as Item;
        const k = job.cellPx;
        const full = drawPart(it, k);
        let src: Canvas = full;
        if (job.cell) {
          const cell = job.cell;
          src = makeCanvas(cell.width * k, cell.height * k);
          ctxOf(src).drawImage(full, -cell.x * k, -cell.y * k);
        }
        const fit =
          (it.kind === 'mapSlot' && it.image !== null) || (it.kind === 'image' && k === CELL_PX_HI);
        const ladder = !fit ? PART_ONCE : webp ? PART_FIT_WEBP : PART_FIT_PNG;
        notes.push(S.zip.scaleNote(k));
        const r = await squeeze(
          (w, h) => scaled(src, w, h),
          src.width,
          src.height,
          partMime,
          ladder,
        );
        return done(r);
      }
      case 'raw': {
        const blob = await assets.get(job.image.id);
        if (!blob) throw new ZipImageMissing([job.image.name]);
        notes.push(S.zip.raw);
        return {
          blob: new Blob([await blob.arrayBuffer()], { type: 'image/png' }),
          notes,
          w: job.image.width,
          h: job.image.height,
        };
      }
      case 'clear': {
        const blob = await canvasToBlob(makeCanvas(1, 1), 'image/png');
        return { blob, notes, w: 1, h: 1 };
      }
    }
  };

  /* 每張圖：畫好、壓縮、算檔名（同內容共用一個檔） */
  const files = new Map<string, string>();
  const images: RoomImageFile[] = [];
  const seen = new Set<string>();
  const rows: ZipRow[] = [];
  const placements = new Map<string, Set<Placement>>();
  for (const p of plan.panels) {
    const set = placements.get(p.job) ?? new Set<Placement>();
    set.add(p.placement);
    placements.set(p.job, set);
  }
  for (const [key, job] of plan.jobs) {
    const out = await encode(job);
    const file = await packRoomImage(new Uint8Array(await out.blob.arrayBuffer()), out.blob.type);
    files.set(key, file.name);
    const shared = seen.has(file.name);
    if (!shared) {
      seen.add(file.name);
      images.push(file);
    }
    const where = [...(placements.get(key) ?? [])].map((p) => S.zip.placements[p]);
    rows.push({
      key,
      role: plan.roles.get(key) ?? key,
      file: file.name,
      mime: file.type,
      width: out.w,
      height: out.h,
      bytes: file.data.length,
      shared,
      over: file.data.length >= ZIP_IMAGE_WARN,
      notes: [...out.notes, ...where, ...(shared ? [S.zip.shared] : [])],
    });
  }

  const fileOf = (job: string) => files.get(job) as string;
  const data = roomDataFrom(d, plan, fileOf, newId);
  const built = buildRoomZip(data, images);
  const check = await checkRoomZip(built.bytes);
  const start = plan.scenes.find((s) => s.key === plan.start);
  return {
    bytes: built.bytes,
    data: built.data,
    plan,
    rows,
    check,
    webp,
    webpRequested: o.format === 'webp',
    startName: plan.scenes.length ? (start?.name ?? null) : null,
    counts: {
      panels: Object.keys(built.data.entities.items).length,
      markers: plan.panels.filter((p) => p.placement !== 'all').length,
      scenes: Object.keys(built.data.entities.scenes).length,
      images: Object.keys(built.data.resources).length,
    },
  };
}

/** 檔名：房間版面_YYYYMMDD.zip */
export function zipFileName(now = new Date()): string {
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${S.zip.fileWord}_${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}.zip`;
}

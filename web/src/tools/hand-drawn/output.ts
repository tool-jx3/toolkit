/** 手繪素材組的匯出：要打包哪些圖、會動的版本、CCFOLIA 房間 ZIP */
import {
  createItem,
  createRoom,
  createRoomData,
  createScene,
  newRoomEntityId,
} from '@/ccfolia/room';
import { buildRoomZip, checkRoomZip, packRoomImage, type RoomImageFile } from '@/ccfolia/roomZip';
import { CCFOLIA_IMAGE_MAX_BYTES } from '@/ccfolia/targets';
import { supportsWebpEncoding } from '@/core/encode';
import {
  PIECE_IDS,
  pieceName,
  piecesOf,
  STYLE_IDS,
  STYLES,
  setName,
  setOf,
} from '@/core/handdrawn';
import { canvasToBlob, makeCanvas } from '@/core/image';
import { drawPicture, type Shape } from '@/core/vector';
import type { Bitmap } from '@/core/vector/kit';
import type { NamedPicture } from '@/ui/DocToolShell';
import type { PictureClip } from '@/ui/PictureMotion';
import { docPicture, type Env, paintDoc, sizeOf } from './art';
import { LAYOUT_DRAW, ROOM_PARTS, ROOM_SIDE, roomBoard } from './layouts';
import { type DrawnDoc, PALETTES } from './model';

type Canvas = HTMLCanvasElement | OffscreenCanvas;

/** 打包整批圖案時，一張的長邊最多多少（太大會占滿記憶體） */
export const MANY_SIDE = 600;

export function packPictures(d: DrawnDoc, image?: Bitmap): NamedPicture[] {
  const one = (name: string, over: Partial<DrawnDoc>): NamedPicture => ({
    name,
    ...docPicture({ ...d, ...over }, LAYOUT_DRAW, image),
  });
  const no = (i: number) => String(i + 1).padStart(2, '0');
  const pieces = (ids: readonly string[], side: number) =>
    ids.map((id) =>
      one(`${setName(setOf(id))}-${pieceName(id)}`, { mode: 'piece', piece: id, side }),
    );
  switch (d.pack) {
    case 'set':
      return pieces(piecesOf(setOf(d.piece)), d.side);
    case 'all':
      return pieces(PIECE_IDS, Math.min(d.side, MANY_SIDE));
    case 'colors':
      return PALETTES.map(([name, c], i) => one(`${no(i)}-${name}`, c));
    case 'styles':
      return STYLE_IDS.map((style, i) => one(`${no(i)}-${STYLES[style]}`, { style }));
    case 'numbers':
      return Array.from({ length: 12 }, (_, i) =>
        one(`數字-${no(i)}`, { mode: 'layout', layout: 'number', number: String(i + 1) }),
      );
  }
}

/** 抖動的影格數與速度 */
export const WIGGLES = 4;
export const WIGGLE_FPS = 8;
/** 手繪動畫的抖動：每一張用不同的手抖重畫，輪流播 */
export function wiggleClip(d: DrawnDoc, image?: Bitmap): PictureClip {
  const full = sizeOf(d);
  /* 動畫的長邊最多 1200：再大檔案會很大 */
  const k = Math.min(1, 1200 / Math.max(full.width, full.height));
  const width = Math.max(1, Math.round(full.width * k));
  const height = Math.max(1, Math.round(full.height * k));
  const frames = new Map<string, Canvas>();
  return {
    width,
    height,
    duration: WIGGLES / WIGGLE_FPS,
    loop: true,
    frame: () => ({ width, height, items: [] }),
    render(ctx, t) {
      const i = Math.floor(t * WIGGLE_FPS + 1e-6) % WIGGLES;
      const scale = ctx.getTransform().a;
      const [w, h] = [
        Math.max(1, Math.round(width * scale)),
        Math.max(1, Math.round(height * scale)),
      ];
      const key = `${i}-${w}`;
      let c = frames.get(key);
      if (!c) {
        /* 換了輸出大小：舊的不留 */
        for (const old of frames.keys()) if (!old.endsWith(`-${w}`)) frames.delete(old);
        c = makeCanvas(w, h);
        const g = c.getContext('2d') as CanvasRenderingContext2D | null;
        if (!g) return;
        paintDoc(g, d, LAYOUT_DRAW, image, i);
        frames.set(key, c);
      }
      ctx.drawImage(c as CanvasImageSource, 0, 0, width, height);
    },
  };
}

/* ---------- CCFOLIA 房間 ---------- */

export const ROOM_CELL = 24;
export async function roomZip(d: DrawnDoc): Promise<Uint8Array> {
  const webp = await supportsWebpEncoding();
  const images: RoomImageFile[] = [];
  const pack = async (w: number, h: number, draw: (env: Env) => readonly Shape[]) => {
    const k = 2;
    const canvas = makeCanvas(w * k, h * k);
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
    if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
    drawPicture(ctx, { width: w, height: h, items: draw({ d, k, wiggle: 0 }) }, k);
    const type = webp ? 'image/webp' : 'image/png';
    let blob = await canvasToBlob(canvas, type, 0.92);
    if (blob.size > CCFOLIA_IMAGE_MAX_BYTES) {
      const small = makeCanvas(w, h);
      small.getContext('2d')?.drawImage(canvas as CanvasImageSource, 0, 0, w, h);
      blob = await canvasToBlob(small, type, 0.9);
    }
    const file = await packRoomImage(new Uint8Array(await blob.arrayBuffer()), blob.type);
    if (!images.some((x) => x.name === file.name)) images.push(file);
    return file.name;
  };
  const cells = ROOM_SIDE / ROOM_CELL;
  const board = await pack(ROOM_SIDE, ROOM_SIDE, roomBoard);
  const items: Record<string, ReturnType<typeof createItem>> = {};
  for (const [i, p] of ROOM_PARTS.entries())
    items[newRoomEntityId()] = createItem({
      memo: p.name,
      imageUrl: await pack(p.w, p.h, p.items),
      x: p.x / ROOM_CELL - cells / 2,
      y: p.y / ROOM_CELL - cells / 2,
      width: p.w / ROOM_CELL,
      height: p.h / ROOM_CELL,
      z: 10 + i,
      order: i + 1,
    });
  const base = {
    backgroundUrl: board,
    foregroundUrl: board,
    fieldObjectFit: 'fill',
    fieldWidth: cells,
    fieldHeight: cells,
    displayGrid: false,
  } as const;
  const id = newRoomEntityId();
  const built = buildRoomZip(
    createRoomData({
      room: createRoom({ ...base, sceneId: id, backgroundColor: d.back }),
      scenes: { [id]: createScene({ name: d.title || '房間', order: 1, ...base }) },
      items,
    }),
    images,
    { level: 0 },
  );
  const check = await checkRoomZip(built.bytes);
  if (!check.ok || built.missing.length) throw new Error('房間檔自我檢查沒過，請再試一次。');
  return built.bytes;
}

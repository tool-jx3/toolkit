/** 匯出：每張卡的正反面、送去列印的 PNG、把盤面變成 CCFOLIA 的房間 ZIP */
import {
  type CcfoliaItem,
  createAppendRoomData,
  createItem,
  createRoom,
  createRoomData,
  createScene,
  newRoomEntityId,
} from '@/ccfolia/room';
import { buildRoomZip, checkRoomZip, packRoomImage, type RoomImageFile } from '@/ccfolia/roomZip';
import { CCFOLIA_IMAGE_MAX_BYTES } from '@/ccfolia/targets';
import { supportsWebpEncoding } from '@/core/encode';
import { ensureFonts } from '@/core/fonts';
import type { SentCard } from '@/core/handoff/cards';
import { canvasToBlob, makeCanvas } from '@/core/image';
import { type Picture, type PictureFinish, pictureBlob } from '@/core/vector';
import type { NamedPicture } from '@/ui/DocToolShell';
import type { ZipProgress, ZipResult } from '@/ui/useZipJob';
import { boardFinish } from './board';
import { backFace, frontFace, type Photos } from './face';
import { lookOf, sizeOf } from './look';
import { type Card, type CardsDoc, cardText, cardTitle, type Item } from './model';
import { S } from './strings';

/** 盤面一格 24 px */
export const CELL = 24;
/** 每張卡用到的字型 */
export function fontsOf(
  cards: readonly Card[],
): { family: string; weight: number; text: string }[] {
  const out = new Map<string, { family: string; weight: number; text: string }>();
  for (const c of cards) {
    const look = lookOf(c.design);
    const all = cardText(c);
    for (const [family, weight] of [
      [look.title.family, look.title.weight],
      [look.body.family, look.body.weight],
      [look.body.family, Math.max(700, look.body.weight)],
    ] as const) {
      const key = `${family}-${weight}`;
      const old = out.get(key);
      out.set(key, { family, weight, text: (old?.text ?? '') + all });
    }
  }
  return [...out.values()].map((v) => ({ ...v, text: [...new Set(v.text)].sort().join('') }));
}
export const readyFonts = (d: CardsDoc): Promise<unknown> => ensureFonts(fontsOf(d.cards));

/** 檔名：編號＋標題，同名的不會互相蓋掉 */
const fileName = (c: Card, i: number): string =>
  `${String(i + 1).padStart(2, '0')}-${cardTitle(c)}`;
export function allFaces(d: CardsDoc, photos: Photos): NamedPicture[] {
  return d.cards.flatMap((c, i) => {
    const back = backFace(c, photos);
    return [
      { name: `${fileName(c, i)}-正面`, picture: frontFace(c, photos).picture },
      ...(back ? [{ name: `${fileName(c, i)}-背面`, picture: back.picture }] : []),
    ];
  });
}
export async function sentCards(
  d: CardsDoc,
  photos: Photos,
  finish: (p: Picture) => PictureFinish | undefined,
): Promise<SentCard[]> {
  await readyFonts(d);
  const out: SentCard[] = [];
  const shot = async (p: Picture) => (await pictureBlob(p, 'png', 1.5, finish(p))).blob;
  for (const [i, c] of d.cards.entries()) {
    const back = backFace(c, photos);
    out.push({
      name: fileName(c, i),
      front: await shot(frontFace(c, photos).picture),
      ...(back ? { back: await shot(back.picture) } : {}),
    });
  }
  return out;
}

/** 接近原本的大小裡，長寬比最準的整數格 */
export function cellsOf(w: number, h: number, cell = CELL): [number, number] {
  let best: [number, number] = [1, 1];
  let miss = Number.POSITIVE_INFINITY;
  const near = Math.round(w / cell);
  for (let a = Math.max(1, near - 2); a <= near + 2; a++) {
    const b = Math.max(1, Math.round((a * h) / w));
    const off = Math.abs((a / b) * (h / w) - 1) + Math.abs(a - near) * 0.004;
    if (off < miss) {
      miss = off;
      best = [a, b];
    }
  }
  return best;
}
/** 盤面上的東西 → 螢幕面板的格數（中心是 0，x、y 是左上角） */
export function panelBox(
  i: Pick<Item, 'x' | 'y' | 'w' | 'h'>,
  b: { w: number; h: number },
): { x: number; y: number; width: number; height: number } {
  const [width, height] = cellsOf(i.w, i.h);
  return {
    x: Math.round((i.x - b.w / 2) / CELL - width / 2),
    y: Math.round((i.y - b.h / 2) / CELL - height / 2),
    width,
    height,
  };
}
const stop = (signal?: AbortSignal) => {
  if (signal?.aborted) throw new DOMException('已取消', 'AbortError');
};
/** 存成 CCFOLIA 放得下的大小：先 WebP，太大就縮小 */
async function roomImage(
  w: number,
  h: number,
  webp: boolean,
  paint: (ctx: CanvasRenderingContext2D, k: number) => void,
): Promise<RoomImageFile> {
  let k = 1;
  for (let i = 0; ; i++) {
    const canvas = makeCanvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
    if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
    paint(ctx, k);
    const blob = await canvasToBlob(canvas, webp ? 'image/webp' : 'image/png', 0.92);
    if (blob.size <= CCFOLIA_IMAGE_MAX_BYTES || i > 5) return packRoomImage(blob);
    k *= 0.8;
  }
}
/**
 * 盤面 → 房間 ZIP。卡片是螢幕面板：正面是圖、背面是封面（在 CCFOLIA 裡可以翻面）；withGround 時連底圖一起變成場景。
 */
export async function roomZip(
  d: CardsDoc,
  photos: Photos,
  withGround: boolean,
  p: ZipProgress,
): Promise<ZipResult> {
  p.onProgress(0, '準備字型');
  await readyFonts(d);
  const webp = await supportsWebpEncoding();
  const b = d.board;
  const images = new Map<string, RoomImageFile>();
  const keep = (f: RoomImageFile): string => {
    images.set(f.name, f);
    return f.name;
  };
  const made = new Map<string, string>();
  /* 同一張卡放了好幾次，圖只存一份；放大 1.5 倍，拉近看也清楚 */
  const shot = async (
    key: string,
    w: number,
    h: number,
    paint: (ctx: CanvasRenderingContext2D, k: number) => void,
  ) => {
    const old = made.get(key);
    if (old) return old;
    const name = keep(await roomImage(w, h, webp, paint));
    made.set(key, name);
    return name;
  };
  /* 字型剛載好，不用預覽時留著的那一份 */
  const fresh = -Date.now();
  const items: Record<string, CcfoliaItem> = {};
  const order = Math.floor(Date.now() / 1000);
  let blended = 0;
  for (const [n, i] of b.items.entries()) {
    stop(p.signal);
    p.onProgress(n / (b.items.length + 1), `第 ${n + 1}／${b.items.length} 個`);
    const card = i.kind === 'card' ? d.cards.find((c) => c.id === i.card) : undefined;
    if (i.kind === 'card' && !card) continue;
    if (i.blend !== 'normal') blended++;
    const alone = (back: boolean): CardsDoc => ({
      ...d,
      board: {
        ...b,
        items: [{ ...i, back, x: i.w / 2, y: i.h / 2, rotate: 0, shadow: false, blend: 'normal' }],
      },
    });
    const face = (back: boolean) =>
      shot(
        `${i.kind}-${i.card || i.image?.id || i.id}-${back}-${Math.round(i.w)}x${Math.round(i.h)}-${i.opacity}`,
        i.w * 1.5,
        i.h * 1.5,
        (ctx, k) => boardFinish(alone(back), photos, fresh, 'items')(ctx, 1.5 * k),
      );
    const front = await face(false);
    const cover = card && card.back !== 'none' ? await face(true) : null;
    items[newRoomEntityId()] = createItem({
      ...panelBox(i, b),
      z: 20 + n,
      angle: Math.round(i.rotate),
      locked: i.locked,
      closed: !!cover && i.back,
      imageUrl: front,
      coverImageUrl: cover,
      memo: card ? cardTitle(card) : i.kind === 'text' ? i.text : (i.image?.name ?? ''),
      order: order + n,
    });
  }
  let data: Parameters<typeof buildRoomZip>[0] = createAppendRoomData({ items });
  if (withGround) {
    p.onProgress(0.95, '底圖');
    const foregroundUrl = keep(
      await roomImage(b.w, b.h, webp, (ctx, k) =>
        boardFinish({ ...d, board: { ...b, items: [] } }, photos, fresh)(ctx, k),
      ),
    );
    const field = {
      fieldObjectFit: 'fill',
      fieldWidth: Math.round(b.w / CELL),
      fieldHeight: Math.round(b.h / CELL),
      displayGrid: false,
    } as const;
    const id = newRoomEntityId();
    data = createRoomData({
      room: createRoom({ ...field, foregroundUrl, backgroundUrl: foregroundUrl, sceneId: id }),
      scenes: {
        [id]: createScene({
          ...field,
          name: d.title.trim() || S.name,
          foregroundUrl,
          backgroundUrl: foregroundUrl,
        }),
      },
      items,
    });
  }
  const built = buildRoomZip(data, [...images.values()]);
  const check = await checkRoomZip(built.bytes);
  if (!check.ok || built.missing.length) throw new Error('房間 ZIP 的自我檢查沒有通過，沒有下載。');
  return {
    bytes: built.bytes,
    name: `${d.title.trim() || S.name}-CCFOLIA房間`,
    note: blended
      ? `${blended} 個東西用了混合模式，CCFOLIA 沒有這個功能，會照一般的樣子放。`
      : undefined,
  };
}
/** 全部卡片排成一張總覽 */
export function overview(d: CardsDoc, photos: Photos): Picture {
  const cell = 480;
  const gap = 28;
  const n = d.cards.length;
  const cols = Math.max(1, Math.ceil(Math.sqrt(n)));
  const items: Picture['items'][number][] = [];
  let y = gap;
  let width = 0;
  for (let from = 0; from < n; from += cols) {
    const row = d.cards.slice(from, from + cols);
    /* 一排一樣高 */
    const high = Math.min(
      480,
      ...row.map((c) => {
        const [w, h] = sizeOf(c.design);
        return (cell * h) / w;
      }),
    );
    let x = gap;
    for (const c of row) {
      const face = frontFace(c, photos).picture;
      const k = high / face.height;
      items.push({ type: 'group', items: face.items, x, y, scale: k });
      x += face.width * k + gap;
    }
    width = Math.max(width, x);
    y += high + gap;
  }
  return { width: Math.round(width), height: Math.round(y), background: '#e9e6e0', items };
}

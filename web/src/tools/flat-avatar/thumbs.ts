/** 選單裡的縮圖：現在這個人換上那一個零件的樣子（不畫網點，擺正） */
import { drawPicture } from '@/core/vector';
import { avatarPicture } from './art';
import { type Avatar, type Frame, HAIR_KEYS, makeFrame, makeHand, SIZE, type Style } from './model';
import type { Look } from './parts';
import { type StickerArt, stickerShapes } from './stickers';

export const THUMB = 132;
const PLAIN: Style = { shape: 'none', ring: 0, edge: 14, dots: false, clear: false };
/** 哪一種零件要看哪裡 */
export const VIEW = {
  face: { zoom: 150, y: 430 },
  eyes: { zoom: 190, y: 380 },
  mouth: { zoom: 250, y: 130 },
  head: { zoom: 118, y: 480 },
  tall: { zoom: 84, y: 560 },
  long: { zoom: 86, y: 400 },
  body: { zoom: 104, y: 240 },
  wide: { zoom: 70, y: 430 },
} as const satisfies Record<string, Partial<Frame>>;
export type ViewId = keyof typeof VIEW;

export function drawPart(
  ctx: CanvasRenderingContext2D,
  a: Avatar,
  view: ViewId,
  over: Partial<Look>,
): void {
  /* 選頭髮時先把帽子拿掉，不然看不到 */
  const bare: Partial<Look> = HAIR_KEYS.some((k) => k in over)
    ? { hat: 'none', gear: 'none', wear: 'none' }
    : {};
  drawPicture(
    ctx,
    avatarPicture(
      {
        ...a,
        look: { ...a.look, ...bare, ...over },
        frame: makeFrame({ ...VIEW[view], eyeSize: a.frame.eyeSize }),
        hand: makeHand(),
        stickers: [],
      },
      PLAIN,
    ),
    THUMB / SIZE,
  );
}
/** 整張頭像 */
export const drawWhole = (ctx: CanvasRenderingContext2D, a: Avatar, style: Style): void =>
  drawPicture(ctx, avatarPicture(a, { ...style, dots: false }), THUMB / SIZE);
export const drawSticker = (ctx: CanvasRenderingContext2D, s: StickerArt): void =>
  drawPicture(
    ctx,
    {
      width: THUMB,
      height: THUMB,
      items: [{ type: 'group', x: THUMB / 2, y: THUMB / 2, items: stickerShapes(s) }],
    },
    1,
  );

/** 選單的縮圖 */

import { group } from '@/core/chibi/brush';
import { drawPicture } from '@/core/vector';
import { actPicture, type Bitmaps } from './art';
import { ITEM_COLOR, item } from './items';
import { type Act, baseActs, H, type PetDoc, W } from './model';
import type { ItemId } from './parts';

export const TW = 144;
export const TH = 112;
/** 左右各切掉一點，人物才不會太小 */
const K = TH / H;
const SIDE = (W - TW / K) / 2;
const [REST, LEFT] = baseActs() as [Act, Act, Act];

export { LEFT, REST };
export const drawAct = (
  ctx: CanvasRenderingContext2D,
  d: PetDoc,
  act: Act,
  bitmaps: Bitmaps,
): void => {
  drawPicture(
    ctx,
    {
      width: TW / K,
      height: H,
      items: [group([...actPicture(d, act, bitmaps).items], { x: -SIDE })],
    },
    K,
  );
};
/** 只看桌面：放大下半張 */
export const drawDesk = (
  ctx: CanvasRenderingContext2D,
  d: PetDoc,
  act: Act,
  bitmaps: Bitmaps,
): void => {
  const zoom = 1.4;
  drawPicture(
    ctx,
    {
      width: TW / K,
      height: H,
      items: [
        group([...actPicture(d, act, bitmaps).items], {
          x: (W * (1 - zoom)) / 2 - SIDE,
          y: H * (1 - zoom),
          scale: zoom,
        }),
      ],
    },
    K,
  );
};
export const drawItem = (ctx: CanvasRenderingContext2D, d: PetDoc, kind: ItemId): void =>
  drawPicture(
    ctx,
    {
      width: 150,
      height: 150,
      items: [
        group(item({ c: d.colors, o: d.style.line * 0.55 }, kind, ITEM_COLOR[kind]), {
          x: 75,
          y: 86,
          scale: 0.94,
        }),
      ],
    },
    132 / 150,
  );

/** 一份設定的全部格子：看到哪一格才畫，畫過的留著（預覽、縮圖、展示圖、匯出共用） */
import { type Card, FRAMES, renderFrame, type Scene } from './compose';
import { type CursorDoc, isMoving, sceneOf } from './model';
import { isSizeRole, type Role } from './parts';
import type { Pix } from './pix';
import { type Bitmap, bitmapOf } from './raster';
import type { Spot } from './symbols';

/** 變成像素的圖：figure 放在小人的位置、center 放在縮放游標的正中間 */
export type Pixelated = ReadonlyMap<string, { figure: Pix; center: Pix }>;
export interface FrameSet {
  /** 會不會動 */
  moving: (role: Role) => boolean;
  frame: (role: Role, t: number) => { pix: Pix; hot: Spot };
  bitmap: (role: Role, t: number, size: number) => Bitmap;
}
export function frameSet(d: CursorDoc, images: Pixelated): FrameSet {
  const scene: Scene = sceneOf(d);
  const made = new Map<string, { pix: Pix; hot: Spot }>();
  const cardOf = (role: Role): Card => d.cards[role];
  const imageOf = (role: Role): Pix | null => {
    const id =
      cardOf(role).image ?? (d.source === 'image' && !isSizeRole(role) ? d.image?.id : null);
    const p = id ? images.get(id) : undefined;
    return p ? (isSizeRole(role) ? p.center : p.figure) : null;
  };
  const at = (role: Role, t: number) => (isMoving(d, role) ? t % FRAMES : 0);
  return {
    moving: (role) => isMoving(d, role),
    frame(role, t) {
      const i = at(role, t);
      const key = `${role}${i}`;
      let f = made.get(key);
      if (!f) {
        f = renderFrame(scene, role, cardOf(role), i, imageOf(role));
        made.set(key, f);
      }
      return f;
    },
    bitmap: (role, t, size) =>
      bitmapOf(scene, role, cardOf(role), at(role, t), size, imageOf(role)),
  };
}

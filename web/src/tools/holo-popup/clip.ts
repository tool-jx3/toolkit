/** 一張 → 一段動畫 */
import type { PictureClip } from '@/ui/PictureMotion';
import { paintPopup, sceneOf } from './fx';
import type { Page, PopupDoc } from './model';
import { type Bitmaps, stillOf } from './panel';
import { restTime } from './timeline';

export type PopupClip = PictureClip & {
  /** 停住看成品的時間點 */
  rest: number;
};
export function popupClip(d: PopupDoc, page: Page, bitmaps: Bitmaps): PopupClip {
  const still = stillOf(d, page, bitmaps);
  const scene = sceneOf(d, still);
  return {
    width: still.W,
    height: still.H,
    duration: scene.plan.total,
    loop: d.repeat,
    rest: restTime(scene.plan),
    frame: () => ({ width: still.W, height: still.H, items: [] }),
    render: (ctx, t) => paintPopup(ctx, scene, t),
  };
}

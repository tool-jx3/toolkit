/** 把印面的畫布變成成品（印泥或火漆） */
import type { PictureFinish } from '@/core/vector';
import { inkPixels } from './ink';
import type { SealDoc } from './model';
import { waxPixels } from './wax';

export const finishSeal =
  (d: SealDoc, seed = d.seed): PictureFinish =>
  (ctx, scale) => {
    const { width: w, height: h } = ctx.canvas;
    const img = ctx.getImageData(0, 0, w, h);
    if (d.kind === 'wax')
      waxPixels(img.data, w, h, scale, {
        color: d.color,
        edge: d.waxEdge,
        sunk: d.waxSunk,
        gloss: d.waxGloss,
        shadow: d.waxShadow,
        seed,
      });
    else inkPixels(img.data, w, h, scale, { ...d, seed });
    ctx.putImageData(img, 0, 0);
  };

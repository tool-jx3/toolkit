/** Y2K 裝飾素材的匯出：要打包哪些圖、會動的版本 */
import { drawShape } from '@/core/vector';
import {
  FINISH_IDS,
  FINISHES,
  lookFrom,
  PIECE_IDS,
  pieceName,
  piecesOf,
  setName,
  setOf,
} from '@/core/y2k';
import type { NamedPicture } from '@/ui/DocToolShell';
import type { PictureClip } from '@/ui/PictureMotion';
import { type Assets, docItems, docPicture, sizeOf } from './art';
import { LAYOUT_DRAW } from './layouts';
import { applyLayout, applyStyle, LAYOUT_IDS, LAYOUTS, STYLE_NAMES, type Y2kDoc } from './model';

/** 打包整批圖案時，一張的長邊最多多少（太大會占滿記憶體） */
export const MANY_SIDE = 600;

export function packPictures(d: Y2kDoc, more: Assets): NamedPicture[] {
  const one = (name: string, over: Partial<Y2kDoc>): NamedPicture => ({
    name,
    ...docPicture({ ...d, ...over }, LAYOUT_DRAW, more),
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
    case 'finishes':
      return FINISH_IDS.map((finish, i) =>
        one(`${no(i)}-${FINISHES[finish]}`, {
          look:
            finish === d.look.finish
              ? d.look
              : {
                  ...lookFrom(finish, d.look.main, d.look.sub, d.look.accent),
                  tone: d.look.tone,
                  corner: d.look.corner,
                },
        }),
      );
    case 'styles':
      return STYLE_NAMES.map((name, i) => {
        const v = structuredClone(d);
        applyStyle(v, name);
        return one(`${no(i)}-${name}`, v);
      });
    case 'layouts':
      return LAYOUT_IDS.map((id, i) => {
        const v = structuredClone(d);
        applyLayout(v, id);
        v.mode = 'layout';
        return one(`${no(i)}-${LAYOUTS[id][0]}`, v);
      });
  }
}

/** 動畫的長邊最多多少：再大檔案會很大 */
export const CLIP_SIDE = 1000;
export function motionClip(d: Y2kDoc, more: Assets): PictureClip {
  const full = sizeOf(d, true);
  const s = Math.min(1, CLIP_SIDE / Math.max(full.width, full.height));
  const width = Math.max(1, Math.round(full.width * s));
  const height = Math.max(1, Math.round(full.height * s));
  return {
    width,
    height,
    duration: d.loop,
    loop: true,
    heavy: true,
    frame: () => ({ width, height, items: [] }),
    render(ctx, time) {
      const k = ctx.getTransform().a * s;
      const t = (((time / d.loop) % 1) + 1) % 1;
      ctx.save();
      ctx.scale(s, s);
      for (const item of docItems({ d, k, t, ...more }, LAYOUT_DRAW)) drawShape(ctx, item);
      ctx.restore();
    },
  };
}

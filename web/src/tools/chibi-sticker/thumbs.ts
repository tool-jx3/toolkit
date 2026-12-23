/** 整張貼圖的縮圖（零件與表情的縮圖在 `@/core/chibi/thumbs`） */
import type { Who } from '@/core/chibi/figure';
import { THUMB, type ThumbBase } from '@/core/chibi/thumbs';
import { drawPicture } from '@/core/vector';
import { cardPicture } from './art';
import { type Card, initialDoc, makeCard, SIZE, type Style } from './model';
import type { Template } from './presets';

/** 範本的縮圖一律透明底、沒有白邊，線粗照使用者的 */
const PLAIN: Style = initialDoc().style;
export const drawCard = (ctx: CanvasRenderingContext2D, who: Who, card: Card, style: Style): void =>
  drawPicture(ctx, cardPicture(who, card, style), THUMB / SIZE);
export const drawTemplate = (ctx: CanvasRenderingContext2D, a: ThumbBase, t: Template): void =>
  drawCard(ctx, a, makeCard(t, 't'), { ...PLAIN, line: a.line });

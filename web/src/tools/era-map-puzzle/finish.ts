/**
 * 紙質與老化（規格 F110～F113、3.16）：畫法用共用的 `@/core/paperTexture`、`@/core/paperAging`（從 handout-maker 搬來的）。
 * - 紙質：原色、羊皮紙、和紙、高級紙、老舊雜訊、方格紙；整張紙畫一次，地圖範圍（內建平面圖或自己的圖）上面再疊一次（F113）。
 * - 日曬傷損：周圍燒黃（焦邊）＋整張淡淡的暖黃；污漬：咖啡色的水漬與小黃斑；摺痕：對折、十字折、捲過（捲曲的陰影）。
 * 老化疊在地點牌上面（紙整張舊了，牌也一起舊）；跨時代的記號與痕跡在老化下面。
 *
 * 兩個共用模組的形狀以「線索道具的畫面 px」決定；地圖整張 1440 × 1656，所以在一半的座標（720 × 828，FINISH_UNIT 倍）畫，
 * 方格、污漬、焦邊的大小和一張線索道具上看起來相近。
 */
import { type PaperAging, type PaperCache, paintPaperAging } from '@/core/paperAging';
import { paintPaperTexture } from '@/core/paperTexture';
import { MAP_BOX, SHEET_H, SHEET_W, type SheetFinish } from './model';
import type { Ctx } from './render';
import type { SheetColors } from './themes';

/** 紙質與老化用的座標倍率（畫在 720 × 828 的座標裡） */
export const FINISH_UNIT = 2;
const UW = SHEET_W / FINISH_UNIT;
const UH = SHEET_H / FINISH_UNIT;

/** 有沒有老化（日曬、污漬、摺痕） */
export const finishAged = (f: SheetFinish): boolean =>
  f.sun > 0 || f.stain > 0 || f.fold !== 'none';

/** 紙質：整張（where＝'sheet'）或只在地圖範圍裡（'map'，疊在圖上） */
export function drawFinishTexture(
  ctx: Ctx,
  f: SheetFinish,
  c: SheetColors,
  where: 'sheet' | 'map',
): void {
  if (f.texture === 'none') return;
  ctx.save();
  if (where === 'map') {
    ctx.beginPath();
    ctx.rect(MAP_BOX.x, MAP_BOX.y, MAP_BOX.w, MAP_BOX.h);
    ctx.clip();
  }
  ctx.scale(FINISH_UNIT, FINISH_UNIT);
  paintPaperTexture(ctx, f.texture, UW, UH, c.ink);
  ctx.restore();
}

/** 本工具的老化 → 共用模組的參數（墨水剝落、邊緣破損不用：地圖的字要讀得到、紙不挖洞） */
export const agingOf = (f: SheetFinish): PaperAging => ({
  burn: f.sun,
  stains: f.stain,
  edges: 0,
  wear: 0,
  curl: f.fold === 'curl' ? 70 : 0,
  fold: f.fold === 'half' || f.fold === 'cross' ? f.fold : 'none',
  seed: f.seed,
});

/** 老化：日曬的暖黃 → 共用的老化（污漬 → 捲曲 → 摺痕 → 焦邊） */
export function drawFinishAging(ctx: Ctx, f: SheetFinish, cache?: PaperCache): void {
  if (!finishAged(f)) return;
  ctx.save();
  ctx.scale(FINISH_UNIT, FINISH_UNIT);
  if (f.sun > 0) {
    ctx.fillStyle = `rgba(206, 160, 70, ${Math.round(f.sun * 1.2) / 1000})`;
    ctx.fillRect(0, 0, UW, UH);
  }
  paintPaperAging(ctx, agingOf(f), UW, UH, '#000000', cache);
  ctx.restore();
}

/**
 * 後製質感：整個畫面畫好之後再疊光、顏色、鏡頭與底片感（光暈、放射光線、橫向耀光、彩色雜訊、漏光、浮塵、
 * 波紋、色差、離焦、暗角、顆粒）。做法參考 After Effects 的合成流程（規格 docs/refactor/specs/polish.md），程式自己寫。
 *
 * - 同樣的設定與時間一定畫出同樣的圖；飄動的東西一輪剛好繞整數圈，循環的動畫接得起來。
 * - 透明的圖：光會照到透明的地方，其他效果只在有畫的地方。
 */
import type { PictureFinish } from '@/core/vector';
import { type PolishMoment, PolishRenderer } from './renderer';
import { type Polish, polishShows } from './settings';

export * from './presets';
export type { PolishMoment } from './renderer';
export * from './settings';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

let shared: PolishRenderer | null | undefined;
function renderer(): PolishRenderer | null {
  if (shared?.lost) shared = undefined;
  if (shared === undefined) {
    try {
      shared = new PolishRenderer();
    } catch {
      shared = null;
    }
  }
  return shared;
}
/** 這個瀏覽器能不能用（要 WebGL2） */
export const canPolish = (): boolean => renderer() !== null;

export const STILL: PolishMoment = { time: 0, duration: 8 };

/** 把 ctx 的整張畫布加上後製；不能用 WebGL2 時原樣不動、回傳 false */
export function applyPolish(
  ctx: Ctx,
  polish: Polish | undefined,
  now: PolishMoment = STILL,
): boolean {
  if (!polishShows(polish)) return true;
  const r = renderer();
  const { width, height } = ctx.canvas;
  if (!r || width < 1 || height < 1) return false;
  if (Math.max(width, height) > r.maxSide)
    throw new Error(`加了後製的圖單邊最多 ${r.maxSide} px，請降低倍率。`);
  r.run(ctx.canvas, width, height, polish, now);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(r.canvas, 0, 0);
  ctx.restore();
  return true;
}

/** 停住的圖用的加工（PictureStage、pictureBlob 的 finish）；before 先做 */
export function polishFinish(
  polish: Polish | undefined,
  before?: PictureFinish,
): PictureFinish | undefined {
  if (!polishShows(polish)) return before;
  return (ctx, scale) => {
    before?.(ctx, scale);
    applyPolish(ctx, polish);
  };
}

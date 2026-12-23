/** 把好幾個特效疊起來畫到一般的畫布上 */
import { isLoop, isWipe } from './kinds';
import { compose, pictureKey, type Recipe } from './recipe';
import { sakugaRenderer } from './renderer';

/** 疊在一起的其中一個 */
export interface Cel {
  recipe: Recipe;
  /** 第幾格開始 */
  start: number;
  /** 位置：畫面的一半高是 1，往上是正 */
  x: number;
  y: number;
  scale: number;
  /** 循環的特效重複幾輪 */
  laps: number;
}
export const celFrames = (c: Cel): number =>
  c.recipe.frames * (isLoop(c.recipe.effect) ? c.laps : 1);
/** 最長 10 秒 */
export const MAX_TOTAL = 240;
export const totalFrames = (cels: readonly Cel[]): number =>
  Math.min(MAX_TOTAL, Math.max(1, ...cels.map((c) => c.start + celFrames(c))));
/** 整段可以循環：只有一個、而且那一個本來就會循環 */
export const loops = (cels: readonly Cel[]): boolean =>
  cels.length === 1 && cels[0]!.start === 0 && isLoop(cels[0]!.recipe.effect);

/** 循環的特效疊在別的上面時，頭尾各四格漸漸變大、變小，不會突然冒出來 */
const easeIn = (c: Cel, frame: number, together: boolean): number => {
  if (!together || !isLoop(c.recipe.effect) || c.recipe.effect === 'lines') return 1;
  const edge = Math.min(frame - c.start, c.start + celFrames(c) - 1 - frame);
  return Math.min(1, 0.35 + (edge >> 1) * 0.33);
};
/** 這一格看得到的是哪些圖；兩格的字串一樣就不用重畫 */
export const celsKey = (cels: readonly Cel[], frame: number): string =>
  cels
    .map((c) => {
      const f = frame - c.start;
      if (f < 0 || f >= celFrames(c) || frame >= MAX_TOTAL) return '-';
      return `${pictureKey(c.recipe, f % c.recipe.frames)}:${easeIn(c, frame, cels.length > 1)}`;
    })
    .join();

/**
 * 畫第 frame 格，範圍是 ctx 目前座標的 (0, 0, width, height)。照 ctx 的縮放決定實際畫多大，所以縮小的預覽比較快。
 * 不能用 WebGL2 時回傳 false。給 only 就只畫第幾個（從 0 算）、不塗底色：每一層分開存，疊起來要和一起畫的一樣。
 */
export function paintCels(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  cels: readonly Cel[],
  frame: number,
  width: number,
  height: number,
  only?: number,
): boolean {
  const renderer = sakugaRenderer();
  if (!renderer) return false;
  const k = ctx.getTransform().a || 1;
  const w = Math.max(1, Math.round(width * k));
  const h = Math.max(1, Math.round(height * k));
  const duo = cels[0]?.recipe.duo;
  if (duo?.fill && only === undefined) {
    ctx.fillStyle = duo.back;
    ctx.fillRect(0, 0, width, height);
  }
  for (const [i, c] of cels.entries()) {
    if (only !== undefined && i !== only) continue;
    const f = frame - c.start;
    if (f < 0 || f >= celFrames(c) || frame >= MAX_TOTAL) continue;
    const place = isWipe(c.recipe.effect)
      ? undefined
      : { x: c.x, y: c.y, scale: c.scale * easeIn(c, frame, cels.length > 1) };
    /* 底色已經塗好了，每一層只畫圖形，才不會蓋掉下面的 */
    const recipe = c.recipe.duo ? { ...c.recipe, duo: { ...c.recipe.duo, fill: false } } : c.recipe;
    ctx.drawImage(
      renderer.render(compose(recipe, f % recipe.frames, w / h, place), w, h),
      0,
      0,
      width,
      height,
    );
  }
  return true;
}

/** 同一格、同樣大小時沿用上一次畫好的圖：播放時一張圖會停好幾格，不必一直重算 */
export function celPainter(cels: readonly Cel[], width: number, height: number, only?: number) {
  const canvas = document.createElement('canvas');
  let last = '';
  return (
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    frame: number,
  ): void => {
    const k = ctx.getTransform().a || 1;
    const w = Math.max(1, Math.round(width * k));
    const h = Math.max(1, Math.round(height * k));
    const key = `${w}x${h} ${celsKey(cels, frame)}`;
    if (key !== last) {
      canvas.width = w;
      canvas.height = h;
      const own = canvas.getContext('2d')!;
      own.scale(k, k);
      if (!paintCels(own, cels, frame, width, height, only)) return;
      last = key;
    }
    ctx.drawImage(canvas, 0, 0, width, height);
  };
}

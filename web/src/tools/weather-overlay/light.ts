/** 彩光粒子畫到畫布上：小圖算一次就留著，每一格只要貼上去 */
import { type Form, type Glint, glints, poseAt, RECIPES } from './glints';
import { FLIPS, lightTint, type Sprite, spriteOf, VARIANTS } from './lightSprites';
import type { Light, WeatherDoc } from './model';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 翻面分幾格（中間的用前後兩格混合） */
const FACES = 9;
/** 糊的程度分幾級，單位是粒子的半徑 */
const BLURS = [0, 0.06, 0.14, 0.28, 0.5, 0.85];
const TINY_BLURS = [0, 0.3];
/** 亮度分幾級 */
const POWERS = [0.12, 0.22, 0.38, 0.62, 1, 1.6, 2.5, 4];
const TINY_POWERS = [0.5, 1, 2, 4];
const HUES = 2;
/** 很小的顆粒看不出細微的差別：少分幾級，要存的小圖才不會太多 */
const TINY = 12;
/** 一個半徑用幾個像素：跟著畫出來的大小與糊的程度 */
function resOf(size: number, blur: number, form: Form): number {
  if (form === 'dot') return 9;
  const need = size < 9 ? 14 : size < 22 ? 28 : size < 60 ? 52 : 80;
  return Math.min(need, blur < 0.08 ? 80 : blur < 0.2 ? 40 : 22);
}
const nearest = (list: readonly number[], v: number): number =>
  list.reduce((best, x) => (Math.abs(x - v) < Math.abs(best - v) ? x : best));

/** solid：底是不透明的，用濾色疊；透明的底把光加起來 */
export function lightPainter(
  d: WeatherDoc,
  kind: Light,
  solid: boolean,
): (ctx: Ctx, t: number) => void {
  const list = glints(d, kind);
  const T = d.seconds;
  const all = d.alpha / 100;
  const chroma = (d.chroma / 100) * RECIPES[kind].chroma;
  const looks = list.map((g: Glint) => {
    const tiny = g.size < TINY;
    const hues = tiny ? 1 : HUES;
    const blur = nearest(tiny ? TINY_BLURS : BLURS, g.blur / g.size);
    const base = {
      form: g.form,
      variant: Math.floor(g.variant * VARIANTS[g.form]),
      blur,
      res: resOf(g.size, blur, g.form),
      power: nearest(tiny ? TINY_POWERS : POWERS, g.power),
      tint: lightTint(
        g.second ? d.second : d.color,
        (Math.round(g.hue * hues) / hues) * RECIPES[kind].hue,
      ),
      chroma,
    };
    const faces: Sprite[] = [];
    return (n: number): Sprite => (faces[n] ??= spriteOf({ ...base, face: n / FACES }));
  });
  return (ctx, t) => {
    ctx.save();
    ctx.globalCompositeOperation = solid ? 'screen' : 'lighter';
    for (const [i, g] of list.entries())
      for (let j = 0; j < g.copies; j++) {
        const p = poseAt(g, j, t, T);
        const reach = g.size * 2.2;
        if (p.alpha < 0.004) continue;
        if (p.x < -reach || p.y < -reach || p.x > d.width + reach || p.y > d.height + reach)
          continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.turn);
        const stamp = (n: number, a: number) => {
          if (a < 0.004) return;
          const s = looks[i]!(n);
          ctx.globalAlpha = a * all;
          ctx.drawImage(
            s.image,
            -s.rx * g.size,
            -s.ry * g.size,
            s.rx * 2 * g.size,
            s.ry * 2 * g.size,
          );
        };
        if (FLIPS.has(g.form)) {
          const f = p.face * FACES;
          const low = Math.min(FACES - 1, Math.floor(f));
          stamp(low, p.alpha * (1 - (f - low)));
          stamp(low + 1, p.alpha * (f - low));
        } else stamp(FACES, p.alpha);
        ctx.restore();
      }
    ctx.restore();
  };
}

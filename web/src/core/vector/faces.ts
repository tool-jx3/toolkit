/** `@/core/vector` 的圖案怎麼用替換的字型（替換表與載入在 `@/core/fonts/faces`） */
import { faceKey, facesLoaded, hasSwaps, needFace, swappedFace } from '../fonts/faces';
import type { Picture, Shape } from './index';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type TextShape = Extract<Shape, { type: 'text' }>;

function eachText(items: readonly Shape[], visit: (s: TextShape) => void): void {
  for (const s of items) {
    if (s.type === 'text') visit(s);
    else if (s.type === 'group') eachText(s.items, visit);
  }
}

/** 這些圖要用的字都載好（沒有替換時馬上回來）；圖由函式給，沒有替換時不用畫 */
export async function facesReady(pictures: () => Iterable<Picture>): Promise<void> {
  if (!hasSwaps()) return;
  for (const p of pictures())
    eachText(p.items, (s) => {
      const face = swappedFace(s.family);
      if (face) needFace(face, face.weight(s.weight ?? 400), s.text);
    });
  await facesLoaded();
}

/** 圖上用到哪幾種字型，字佔得最多的排前面（只有符號、空白的不算） */
export function pictureFaces(pictures: readonly Picture[]): string[] {
  const area = new Map<string, number>();
  for (const p of pictures)
    eachText(p.items, (s) => {
      const letters = s.text.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
      if (!letters) return;
      const key = faceKey(s.family);
      area.set(key, (area.get(key) ?? 0) + letters * s.size ** 2);
    });
  return [...area].sort((a, b) => b[1] - a[1]).map(([key]) => key);
}

/* ---------- 畫的時候 ---------- */

let ruler: Ctx | null | undefined;
function rulerCtx(): Ctx | null {
  if (ruler === undefined)
    ruler =
      typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1).getContext('2d') : null;
  return ruler;
}

/** 這段字實際要用的字型；沒有替換時是原本的 */
export function textFace(
  s: TextShape,
  fallback: string,
  ctx: Ctx | null = rulerCtx(),
): { family: string; weight: number; size: number } {
  const family = s.family ?? fallback;
  const weight = s.weight ?? 400;
  const face = swappedFace(s.family);
  if (!face) return { family, weight, size: s.size };
  const w = face.weight(weight);
  needFace(face, w, s.text);
  let size = s.size;
  if (ctx && s.size > 0 && s.text) {
    ctx.font = `${weight} ${s.size}px ${family}`;
    const was = ctx.measureText(s.text).width;
    ctx.font = `${w} ${s.size}px ${face.css}`;
    const now = ctx.measureText(s.text).width;
    if (was > 0 && now > was * 1.01) size = (s.size * was) / now;
  }
  return { family: face.css, weight: w, size };
}

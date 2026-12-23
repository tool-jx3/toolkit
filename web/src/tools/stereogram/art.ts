/** 謎圖與解答圖（要用畫布，只在瀏覽器） */
import type { Picture, Shape } from '@/core/vector';
import { circle, rect, text } from '@/core/vector/kit';
import { pictureDark, pixelsCanvas, secretPicture } from '@/core/vector/secret';
import { optionsOf, type StereoDoc, soften } from './model';
import { stereogram } from './render';

type Bitmaps = ReadonlyMap<string, ImageBitmap>;

const foot = (d: StereoDoc): number => (d.caption.trim() ? 60 : 0);

/** answer：解答（看得出藏了什麼） */
export function stereoPicture(d: StereoDoc, images: Bitmaps, answer = false): Picture {
  const o = optionsOf(d);
  const { width: w, height: h, period } = o;
  const secret = secretPicture(d.secret, w, h, d.image ? images.get(d.image.id) : undefined, 0.17);
  const items: Shape[] = [];
  const add = (source: CanvasImageSource) =>
    items.push({ type: 'image', source, x: 0, y: 0, w, h });
  if (answer) items.push(...secret.items);
  else {
    const dark = pictureDark(secret);
    const depth = soften(dark, w, h, Math.round((d.bevel / 100) * 24));
    add(pixelsCanvas(stereogram(depth, o), w, h));
    if (d.guide)
      for (const s of [-1, 1])
        items.push(
          circle(w / 2 + (s * period) / 2, 34, 11, { fill: '#ffffff' }),
          circle(w / 2 + (s * period) / 2, 34, 7, { fill: '#111111' }),
        );
  }
  if (foot(d))
    items.push(
      rect(0, h, w, foot(d), { fill: '#ffffff' }),
      text(d.caption.trim(), w / 2, h + foot(d) / 2, 26, {
        anchor: 'middle',
        fill: '#222222',
        weight: 500,
      }),
    );
  return { width: w, height: h + foot(d), background: '#ffffff', items };
}

/** 差分、留下來的人、分層 PSD */

import { figureLayers, figurePicture, placer, underLayers, type ViewId } from '@/core/figure/art';
import { EXPRESSIONS, type ExpressionId } from '@/core/figure/presets';
import { safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import { drawPicture, pictureBlob, type Shape } from '@/core/vector';
import type { NamedPicture } from '@/ui/DocToolShell';
import type { Character, FigureDoc, Style } from './model';
import { S } from './strings';

/** 換成那一種表情；沒列到的（臉上的疤、雀斑）留著 */
export function withFace(c: Character, id: ExpressionId): Character {
  const e = EXPRESSIONS.find((x) => x.id === id);
  if (!e) return c;
  const { marks, ...rest } = e.face as { marks?: Character['look']['marks'] };
  return {
    ...c,
    look: {
      ...c.look,
      ...rest,
      marks: marks ? [...new Set([...c.look.marks, ...marks])] : c.look.marks,
    },
  };
}
/** 每一種表情一張：檔名是「名字_表情」 */
export const faceSet = (
  d: Pick<FigureDoc, 'now' | 'style' | 'faces'>,
  view: ViewId,
): NamedPicture[] =>
  EXPRESSIONS.filter((e) => d.faces.includes(e.id)).map((e) => ({
    name: `${d.now.name || S.name}_${e.name}`,
    picture: figurePicture(withFace(d.now, e.id), view, d.style, d.style),
  }));

export async function keptZip(
  kept: readonly Character[],
  style: Style,
  view: ViewId,
): Promise<Blob> {
  const out: ZipEntry[] = [];
  for (const [i, c] of kept.entries()) {
    const { blob } = await pictureBlob(figurePicture(c, view, style, style), 'png', 1);
    out.push({
      name: `${i + 1}-${safeFileName(c.name || S.name)}.png`,
      data: new Uint8Array(await blob.arrayBuffer()),
      level: 0,
    });
  }
  return new Blob([zipFiles(out)], { type: 'application/zip' });
}

/** 一層裡有東西的範圍；整層空的是 null */
export function contentBox(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { x: number; y: number; w: number; h: number } | null {
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        y1 = y;
      }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
/** PSD 有哪幾層（由下往上）；有兩層同名時加號碼 */
export function psdLayers(c: Character, style: Style): { name: string; items: Shape[] }[] {
  const layers = figureLayers(c);
  const all = [
    ...underLayers(
      c,
      layers.flatMap((l) => l.items),
      style,
    ),
    ...layers,
  ];
  const seen = new Map<string, number>();
  return all.map((l) => {
    const n = (seen.get(l.name) ?? 0) + 1;
    seen.set(l.name, n);
    return { name: n > 1 ? `${l.name} ${n}` : l.name, items: l.items };
  });
}
export async function toPsd(
  c: Character,
  style: Style,
  view: ViewId,
  scale: number,
): Promise<Blob> {
  const { width, height, put } = placer(view, c.wear.body, style);
  const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('這個瀏覽器畫不出這麼大的圖。');
  const { loadAgPsd } = await import('@/core/decode');
  const { writePsdUint8Array } = await loadAgPsd();
  const children = [];
  const paint = (items: readonly Shape[], background?: string): ImageData => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawPicture(ctx, { width, height, background, items: [put(items)] }, scale);
    return ctx.getImageData(0, 0, w, h);
  };
  if (!style.clear)
    children.push({ name: '底色', left: 0, top: 0, imageData: paint([], style.back) });
  const layers = psdLayers(c, style);
  for (const l of layers) {
    const box = contentBox(paint(l.items).data, w, h);
    if (!box) continue;
    children.push({
      name: l.name,
      left: box.x,
      top: box.y,
      imageData: ctx.getImageData(box.x, box.y, box.w, box.h),
    });
  }
  const flat = paint(
    layers.flatMap((l) => l.items),
    style.clear ? undefined : style.back,
  );
  const bytes = writePsdUint8Array(
    { width: w, height: h, imageData: flat, children },
    { generateThumbnail: false },
  );
  return new Blob([bytes as BlobPart], { type: 'image/vnd.adobe.photoshop' });
}

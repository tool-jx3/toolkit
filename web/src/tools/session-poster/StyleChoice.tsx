/** 風格的縮圖：每一張都是「現在的海報套上那種風格」。畫一次要十幾毫秒，所以一格畫一張、畫好的留著 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { drawPicture } from '@/core/vector';
import type { Bitmap } from '@/core/vector/kit';
import { ThumbChoice } from '@/ui';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { charsOf, posterPicture } from './art';
import { W } from './kit';
import { chooseStyle, type PosterDoc, tool } from './model';
import { GROUP_LABEL } from './strings';
import { POSTER_STYLES } from './styles';

const THUMB = 216;
const HEIGHT = 1350;
/** 停手多久才重畫縮圖 */
const WAIT = 500;
const OPTIONS = POSTER_STYLES.map((s) => ({ value: s.id, label: s.name, description: s.note }));
const META = new Map(POSTER_STYLES.map((s) => [s.id, GROUP_LABEL[s.group]]));
const FONTS = [
  ...new Map(POSTER_STYLES.flatMap((s) => s.fonts).map((f) => [f.join('/'), f])).values(),
];

export function StyleChoice({ doc, image }: { doc: PosterDoc; image: Bitmap | null }) {
  const value = tool.use((d) => d.style);
  const fonts = usePictureFonts(FONTS, charsOf(doc));
  /* 縮圖不看現在的風格與顏色：換風格不用重畫 */
  const key = JSON.stringify([doc.title, doc.english, doc.tagline, doc.info, doc.credit]);
  const { emblem, focusX, focusY, zoom } = doc;
  const small = useMemo(() => image && shrink(image), [image]);
  const [done, setDone] = useState<ReadonlyMap<string, HTMLCanvasElement>>(new Map());
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在字、圖案、圖與字型變了才重畫
  useEffect(() => {
    let timer = 0;
    let i = 0;
    const next = () => {
      const style = POSTER_STYLES[i++];
      if (!style) return;
      const canvas = document.createElement('canvas');
      canvas.width = THUMB;
      canvas.height = Math.round((THUMB * HEIGHT) / W);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const look = { ...doc, style: style.id, colors: style.palettes[0]! };
        drawPicture(ctx, posterPicture(look, HEIGHT, small, style), THUMB / W);
      }
      setDone((m) => new Map(m).set(style.id, canvas));
      timer = window.setTimeout(next, 16);
    };
    timer = window.setTimeout(next, done.size ? WAIT : 0);
    return () => window.clearTimeout(timer);
  }, [key, emblem, focusX, focusY, zoom, small, fonts]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) => {
      const made = done.get(id);
      if (made) ctx.drawImage(made, 0, 0);
    },
    [done],
  );
  return (
    <ThumbChoice
      aria-label="風格"
      options={OPTIONS}
      value={value}
      onValueChange={(v) => tool.edit((d) => chooseStyle(d, v))}
      draw={draw}
      thumbWidth={THUMB}
      thumbHeight={Math.round((THUMB * HEIGHT) / W)}
      renderMeta={(o) => META.get(o.value)}
    />
  );
}
function shrink(image: Bitmap): Bitmap {
  const k = Math.min(1, 320 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * k));
  canvas.height = Math.max(1, Math.round(image.height * k));
  const ctx = canvas.getContext('2d');
  if (!ctx) return image;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image.source, 0, 0, canvas.width, canvas.height);
  return { source: canvas, width: canvas.width, height: canvas.height };
}

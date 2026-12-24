/** 零件的縮圖選單。縮圖是事先拍好的（thumbs/<種類>-<編號>.webp），換了零件的形狀要重拍（規格第 4 節）。 */

import { useCallback } from 'react';
import { ThumbChoice } from '@/ui';

const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const thumbUrl = (kind: string, id: string): string | undefined =>
  THUMBS[`./thumbs/${kind}-${id}.webp`];

const loaded = new Map<string, Promise<HTMLImageElement>>();
const imageOf = (src: string): Promise<HTMLImageElement> => {
  const hit = loaded.get(src);
  if (hit) return hit;
  const made = new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });
  loaded.set(src, made);
  return made;
};
export const THUMB = 120;

export function PartGrid<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: readonly { value: V; label: string; image?: string }[];
  onChange: (v: V) => void;
}) {
  const key = options.map((o) => o.image ?? '').join('|');
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 就是全部的縮圖
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: V) => {
      const src = options.find((o) => o.value === v)?.image;
      if (!src) {
        /* 沒有 */
        ctx.strokeStyle = 'rgba(140,150,170,.7)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(THUMB / 2, THUMB / 2, 24, 0, Math.PI * 2);
        ctx.moveTo(THUMB / 2 - 17, THUMB / 2 + 17);
        ctx.lineTo(THUMB / 2 + 17, THUMB / 2 - 17);
        ctx.stroke();
        return;
      }
      void imageOf(src)
        .then((i) => {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, THUMB, THUMB);
          ctx.drawImage(i, 0, 0, THUMB, THUMB);
        })
        .catch(() => undefined);
    },
    [key],
  );
  return (
    <ThumbChoice
      aria-label={label}
      value={value}
      onValueChange={onChange}
      draw={draw}
      thumbWidth={THUMB}
      thumbHeight={THUMB}
      minItemWidth={76}
      options={options.map((o) => ({ value: o.value, label: o.label }))}
    />
  );
}

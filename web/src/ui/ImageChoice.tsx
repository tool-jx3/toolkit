/** 用事先拍好的圖挑一個（棋子的零件、衣服）：`image` 沒給的畫一個「沒有」的圈。 */

import { useCallback } from 'react';
import { ThumbChoice } from './ThumbChoice';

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
const THUMB = 120;

export function ImageChoice<V extends string>({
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

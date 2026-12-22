/** 剪影的小圖：只有要的圖案，或和做出來的樣子疊在一起（一樣的、缺的、多出來的）。 */
import { useEffect, useRef } from 'react';
import { cn } from '@/ui';

export function MaskThumb({
  mask,
  shadow,
  className,
}: {
  mask: Uint8Array | null;
  /** 實際看到的剪影；給了就畫比對 */
  shadow?: Uint8Array | null;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const n = mask ? Math.round(Math.sqrt(mask.length)) : 1;
    canvas.width = n;
    canvas.height = n;
    if (!mask) return;
    const css = getComputedStyle(canvas);
    const paint = (name: string) => {
      ctx.fillStyle = css.getPropertyValue(name).trim() || '#888';
    };
    const cells = (test: (i: number) => boolean) => {
      for (let i = 0; i < mask.length; i++)
        if (test(i)) ctx.fillRect(i % n, Math.floor(i / n), 1, 1);
    };
    paint('--text');
    cells((i) => !!mask[i] && (!shadow || !!shadow[i]));
    if (!shadow) return;
    paint('--danger');
    cells((i) => !!mask[i] && !shadow[i]);
    paint('--warning');
    cells((i) => !mask[i] && !!shadow[i]);
  }, [mask, shadow]);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={cn('block aspect-square w-full [image-rendering:pixelated]', className)}
    />
  );
}

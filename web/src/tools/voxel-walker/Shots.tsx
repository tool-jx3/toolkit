/** 把像素圖放到畫面上：預覽、縮圖、走路圖。 */
import { useEffect, useRef } from 'react';
import { drawSheet, sheetSize } from './exporting';
import type { Look } from './look';
import type { Char, WalkerDoc } from './model';
import { initialDoc } from './model';
import type { Action } from './rig';
import { type Bounds, boundsOf, type Shot, shoot, shotSize } from './scene';

let small: HTMLCanvasElement | null = null;
/** 像素圖等比放進 ctx 的畫布，靠下置中 */
function place(ctx: CanvasRenderingContext2D, s: Shot): void {
  small ??= document.createElement('canvas');
  small.width = s.width;
  small.height = s.height;
  small.getContext('2d')?.putImageData(new ImageData(s.pixels, s.width, s.height), 0, 0);
  const { width: w, height: h } = ctx.canvas;
  const k = Math.min(w / s.width, h / s.height);
  ctx.imageSmoothingEnabled = k < 1;
  ctx.drawImage(small, (w - s.width * k) / 2, (h - s.height * k) / 2, s.width * k, s.height * k);
}
/** 選項的縮圖：一個人，朝斜前方，t 是動作做到哪裡 */
export function drawChar(
  ctx: CanvasRenderingContext2D,
  look: Look,
  action: Action,
  t: number,
  { heading = 28, zoom }: { heading?: number; zoom?: 'head' | 'feet' } = {},
): void {
  const d: WalkerDoc = {
    ...initialDoc(),
    chars: [{ id: 'x', name: '', look, action }],
    turn: 'still',
    heading,
    inner: false,
    grain: 3,
    shadow: 0,
  };
  let r = boundsOf(d);
  const mid = (r.left + r.right) / 2;
  if (zoom === 'head') r = { left: mid - 12, right: mid + 12, top: r.top, bottom: r.top + 24 };
  if (zoom === 'feet') r = { left: mid - 9, right: mid + 9, top: r.bottom - 18, bottom: r.bottom };
  place(ctx, shoot(d, 0, r, 0, (heading * Math.PI) / 180, false, t));
}
export function drawScene(ctx: CanvasRenderingContext2D, d: WalkerDoc, t: number): void {
  place(ctx, shoot(d, t, boundsOf(d)));
}

export function paintScene(el: HTMLCanvasElement, d: WalkerDoc, t: number, r: Bounds): void {
  const { width, height } = shotSize(d, r);
  if (el.width !== width) el.width = width;
  if (el.height !== height) el.height = height;
  const g = el.getContext('2d');
  if (!g) return;
  g.putImageData(new ImageData(shoot(d, t, r).pixels, width, height), 0, 0);
}

export function SheetCanvas({ doc, char }: { doc: WalkerDoc; char: Char }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const size = sheetSize(doc, char);
  useEffect(() => {
    const el = ref.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const d = { ...doc, sheetZoom: 1 };
    const s = sheetSize(d, char);
    el.width = s.width;
    el.height = s.height;
    drawSheet(g, d, char);
  }, [doc, char]);
  return (
    <div className="relative size-full">
      <canvas
        ref={ref}
        role="img"
        aria-label={`走路圖，${size.cols} 格 × ${size.rows} 列`}
        data-testid="voxel-walker-sheet"
        className="block size-full [image-rendering:pixelated]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--border-strong) 1px, transparent 1px), linear-gradient(to bottom, var(--border-strong) 1px, transparent 1px)',
          backgroundSize: `${100 / size.cols}% ${100 / size.rows}%`,
        }}
      />
    </div>
  );
}

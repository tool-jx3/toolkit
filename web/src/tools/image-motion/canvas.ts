/** 逐格畫的時候用的暫存畫布：同一個名字重複用同一張，不必每格重新配置 */
import { makeCanvas } from '@/core/image';
import { canvasFilterSupported } from '@/core/scene';
import type { Layer } from '@/core/vector/stage';
import { blurred } from '@/core/vector/stage';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type { Layer };
export const ctxOf = (c: Layer): Ctx => {
  const ctx = c.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return ctx;
};

export class Pool {
  private readonly map = new Map<string, Layer>();
  /** 一張空的畫布（內容、設定都清掉） */
  get(name: string, w: number, h: number): Layer {
    const W = Math.max(1, Math.ceil(w));
    const H = Math.max(1, Math.ceil(h));
    let c = this.map.get(name);
    if (!c) {
      c = makeCanvas(W, H);
      this.map.set(name, c);
    } else {
      /* 設寬高會連設定一起清掉 */
      c.width = W;
      c.height = H;
    }
    return c;
  }
}

/** 整張的複本 */
export function copyOf(pool: Pool, name: string, src: Layer): Layer {
  const c = pool.get(name, src.width, src.height);
  ctxOf(c).drawImage(src, 0, 0);
  return c;
}
/** 剪影：形狀照舊、整片塗成一個顏色 */
export function shapeOf(pool: Pool, name: string, src: Layer, color: string): Layer {
  const c = copyOf(pool, name, src);
  const x = ctxOf(c);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}
/** 模糊的一張（sigma 是像素）。大的模糊先縮小再做，快很多 */
export function blurOf(pool: Pool, name: string, src: Layer, sigma: number): Layer {
  if (sigma < 0.3) return copyOf(pool, name, src);
  if (!canvasFilterSupported()) return blurred(src, Math.max(1.01, sigma * 1.6));
  const f = sigma >= 8 ? 4 : sigma >= 3 ? 2 : 1;
  const c = pool.get(name, src.width / f, src.height / f);
  const x = ctxOf(c);
  x.imageSmoothingQuality = 'high';
  x.filter = `blur(${(sigma / f).toFixed(2)}px)`;
  x.drawImage(src, 0, 0, c.width, c.height);
  x.filter = 'none';
  return c;
}
/** 在 layer 的形狀裡疊一層（paint 畫在同樣大小的畫布上，超出形狀的切掉） */
export function inside(
  pool: Pool,
  name: string,
  layer: Layer,
  mode: GlobalCompositeOperation,
  alpha: number,
  paint: (x: Ctx, w: number, h: number) => void,
): void {
  if (alpha <= 0) return;
  const c = pool.get(name, layer.width, layer.height);
  const x = ctxOf(c);
  paint(x, c.width, c.height);
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(layer, 0, 0);
  const l = ctxOf(layer);
  l.save();
  l.globalAlpha = Math.min(1, alpha);
  l.globalCompositeOperation = mode;
  l.drawImage(c, 0, 0);
  l.restore();
}
/** 畫在 layer 的後面 */
export function behind(layer: Layer, src: Layer, alpha: number, dx = 0, dy = 0): void {
  if (alpha <= 0) return;
  const l = ctxOf(layer);
  l.save();
  l.globalAlpha = Math.min(1, alpha);
  l.globalCompositeOperation = 'destination-over';
  l.imageSmoothingQuality = 'high';
  l.drawImage(src, dx, dy, layer.width, layer.height);
  l.restore();
}
/** 只留下 mask 有顏色的地方（mask 拉到一樣大） */
export function keep(layer: Layer, mask: Layer): void {
  const l = ctxOf(layer);
  l.save();
  l.globalCompositeOperation = 'destination-in';
  l.imageSmoothingQuality = 'high';
  l.drawImage(mask, 0, 0, layer.width, layer.height);
  l.restore();
}
/** 整張換掉 */
export function put(layer: Layer, paint: (x: Ctx) => void): void {
  const l = ctxOf(layer);
  l.save();
  l.clearRect(0, 0, layer.width, layer.height);
  paint(l);
  l.restore();
}

/** 印在巧克力、旗子、餅乾上的字與圖（2D 畫布）。 */
export interface Face {
  family: string;
  weight: number;
}
export interface Art {
  canvas: HTMLCanvasElement;
  /** 寬 ÷ 高 */
  ratio: number;
}
const page = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
};
/** 字放到最大、置中；可以分行（換行，或太長自動分成兩行） */
export function textCanvas(
  text: string,
  color: string,
  face: Face,
  wide: number,
  back?: string,
): Art {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4);
  /* 字少的時候片子窄一點、字多寬一點 */
  const long = Math.max(1, ...lines.map((l) => [...l].length));
  const ratio =
    wide >= 2.4
      ? Math.min(2.6, Math.max(0.9, (long * 0.95 + 0.6) / (lines.length * 1.25 || 1)))
      : wide;
  const h = 384;
  const w = Math.round(h * ratio);
  const { canvas, ctx } = page(w, h);
  if (back) {
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, w, h);
  }
  if (!lines.length) return { canvas, ratio };
  const font = (px: number) =>
    `${face.weight} ${px}px "${face.family}", "Noto Sans TC", sans-serif`;
  let size = Math.min(230, (h * 0.86) / (lines.length * 1.18));
  ctx.font = font(size);
  const most = Math.max(...lines.map((l) => ctx.measureText(l).width));
  size *= Math.min(1, (w * 0.86) / most);
  ctx.font = font(size);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => {
    ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.18 + size * 0.04);
  });
  return { canvas, ratio };
}
/** 圖片：給了比例就裁滿，沒給照原本的比例 */
export function imageCanvas(image: ImageBitmap | HTMLCanvasElement, crop?: number): Art {
  const own = image.width / image.height;
  const ratio = crop ?? Math.min(2.2, Math.max(0.5, own));
  const h = Math.min(768, Math.round(768 / Math.max(1, ratio)));
  const w = Math.round(h * ratio);
  const { canvas, ctx } = page(w, h);
  const k = Math.max(w / image.width, h / image.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    (w - image.width * k) / 2,
    (h - image.height * k) / 2,
    image.width * k,
    image.height * k,
  );
  return { canvas, ratio };
}

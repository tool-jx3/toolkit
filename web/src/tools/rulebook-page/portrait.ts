/** 立繪的加工：灰階、單色，去背的圖加白邊與外面的影子。只在瀏覽器跑 */
import { type DrawableImage, imageSize, makeCanvas } from '@/core/image';
import type { Look } from './model';

export interface Portrait {
  source: CanvasImageSource;
  /** 原圖的大小；加工後的畫布四邊各多 pad */
  width: number;
  height: number;
  pad: number;
  /** 沒有去背（四角都不透明） */
  opaque: boolean;
  /** 下緣是切掉的（半身像）：不是站著的全身 */
  cut: boolean;
}
type Ctx = CanvasRenderingContext2D;
const canvas = (w: number, h: number): [HTMLCanvasElement | OffscreenCanvas, Ctx] => {
  const c = makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  return [c, c.getContext('2d', { willReadFrequently: true }) as Ctx];
};
const rgb = (hex: string) => [1, 3, 5].map((k) => Number.parseInt(hex.slice(k, k + 2), 16));

/** 要重做的條件（同樣的條件直接用上一次的） */
export const portraitKey = (id: string, look: Look): string =>
  JSON.stringify([
    id,
    look.tint,
    look.halo,
    look.glow,
    look.halo || look.glow || look.tint === 'duo'
      ? [look.colors.paper, look.colors.ink, look.colors.main]
      : 0,
  ]);

export function makePortrait(img: DrawableImage, look: Look): Portrait {
  const { width, height } = imageSize(img);
  const { colors: c, tint } = look;
  const [body, ctx] = canvas(width, height);
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, width, height);
  const { data } = px;
  const corner = (x: number, y: number) => (data[(y * width + x) * 4 + 3] ?? 0) > 200;
  const opaque =
    corner(0, 0) && corner(width - 1, 0) && corner(0, height - 1) && corner(width - 1, height - 1);
  let foot = 0;
  for (let x = 0; x < width; x++) if (corner(x, height - 1)) foot++;
  const cut = foot > width * 0.12;
  if (tint !== 'color') {
    /* 單色：亮的靠紙色與暗的靠主色；深色的紙反過來 */
    const [paper, main] = [rgb(c.paper), rgb(c.main)];
    const light = (v: number[]) => (v[0] ?? 0) * 0.299 + (v[1] ?? 0) * 0.587 + (v[2] ?? 0) * 0.114;
    const flip = light(paper) < light(main);
    const [lo, hi] = flip ? [paper.map((v) => v * 0.7), main] : [main, paper];
    for (let i = 0; i < data.length; i += 4) {
      const y = (data[i] ?? 0) * 0.299 + (data[i + 1] ?? 0) * 0.587 + (data[i + 2] ?? 0) * 0.114;
      if (tint === 'gray') {
        data[i] = y;
        data[i + 1] = y;
        data[i + 2] = y;
      } else
        for (let k = 0; k < 3; k++)
          data[i + k] = (lo[k] ?? 0) + ((hi[k] ?? 0) - (lo[k] ?? 0)) * (y / 255);
    }
    ctx.putImageData(px, 0, 0);
  }
  if (opaque || (!look.halo && !look.glow))
    return { source: body as CanvasImageSource, width, height, pad: 0, opaque, cut };
  const halo = (height * look.halo) / 1000;
  const glow = (height * look.glow) / 1000;
  const pad = Math.ceil(halo + glow * 2.2 + 2);
  const [w, h] = [width + pad * 2, height + pad * 2];
  /* 剪影往外長一圈 */
  const [shape, sc] = canvas(width, height);
  sc.drawImage(body as CanvasImageSource, 0, 0);
  sc.globalCompositeOperation = 'source-in';
  const grown = (color: string, by: number) => {
    sc.fillStyle = color;
    sc.fillRect(0, 0, width, height);
    const [o, oc] = canvas(w, h);
    const n = by > 0 ? 28 : 1;
    for (const q of by > 6 ? [1, 0.55] : [1])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const d = by * q;
        oc.drawImage(shape as CanvasImageSource, pad + Math.cos(a) * d, pad + Math.sin(a) * d);
      }
    return o as CanvasImageSource;
  };
  const [out, oc] = canvas(w, h);
  if (glow > 0) {
    const base = grown(c.ink, halo + glow * 0.35);
    oc.save();
    oc.shadowColor = c.ink;
    oc.shadowBlur = glow * 1.8;
    oc.globalAlpha = 0.62;
    /* 只要影子：本體畫到畫面外 */
    oc.shadowOffsetX = w * 2;
    oc.drawImage(base, -w * 2, 0);
    oc.restore();
  }
  if (halo > 0) oc.drawImage(grown(c.paper, halo), 0, 0);
  oc.drawImage(body as CanvasImageSource, pad, pad);
  /* 切掉的那一邊不要有白邊與影子，看起來才像被下面的東西擋住 */
  if (cut) oc.clearRect(0, pad + height, w, pad);
  return { source: out as CanvasImageSource, width, height, pad, opaque, cut };
}

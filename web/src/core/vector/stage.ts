/**
 * 畫布上的舞台效果（2026-12-23，變身演出、必殺技演出共用）：柔光、閃光、象徵、標題字、人物（立繪或內建的小人）。
 * 逐格畫的動畫用；靜態的圖用 `@/core/vector` 的圖元。
 */
import { makeCanvas } from '@/core/image';
import { type CharmId, charmPath, twinklePath } from './charms';
import { textFace } from './faces';
import { HEROINE_BOX, type HeroineLook, heroine } from './heroine';
import { drawPicture, type Picture } from './index';
import { alpha, mix } from './kit';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Layer = HTMLCanvasElement | OffscreenCanvas;

/** 離屏的畫布 */
export const layer = (w: number, h: number, paint: (ctx: Ctx) => void): Layer => {
  const c = makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const ctx = c.getContext('2d') as Ctx | null;
  if (ctx) paint(ctx);
  return c;
};
/** 縮得很小再放大：不靠濾鏡的柔光 */
export function blurred(src: Layer, by: number): Layer {
  const step = (from: Layer, k: number) =>
    layer(from.width * k, from.height * k, (c) => {
      c.imageSmoothingQuality = 'high';
      c.drawImage(from, 0, 0, Math.round(from.width * k), Math.round(from.height * k));
    });
  let s = src;
  for (let k = by; k > 1; k /= 2) s = step(s, 0.5);
  /* 一次放大一倍，邊緣才不會一格一格 */
  for (let k = by; k > 4; k /= 2) s = step(s, 2);
  return s;
}

/** 人物：立繪或內建的小人。圖裡 foot 是腳底、head 是頭頂（圖高的比例），mid 是身體中間（圖寬的比例） */
export interface Actor {
  body: Layer;
  shape: Layer;
  glow: Layer;
  w: number;
  h: number;
  mid: number;
  top: number;
}
export function actor(
  d: { scale: number; main: string; sub: string },
  image: ImageBitmap | null,
  H: number,
  look: HeroineLook,
): Actor {
  const tall = H * 0.84 * (d.scale / 100);
  let pic: { w: number; h: number; mid: number; top: number; paint: (c: Ctx) => void };
  if (image) {
    const k = tall / image.height;
    pic = {
      w: image.width * k,
      h: tall,
      mid: 0.5,
      top: 0,
      paint: (c) => {
        c.imageSmoothingQuality = 'high';
        c.drawImage(image, 0, 0, image.width * k, tall);
      },
    };
  } else {
    const b = HEROINE_BOX;
    /* 武器舉得比頭高：只用身體算大小 */
    const k = tall / 690;
    const [w, h] = [(b.right - b.left) * k, (b.bottom - b.top) * k];
    const p: Picture = {
      width: b.right - b.left,
      height: b.bottom - b.top,
      items: [
        {
          type: 'group',
          x: -b.left,
          y: -b.top,
          items: heroine(look),
        },
      ],
    };
    pic = {
      w,
      h,
      mid: -b.left / (b.right - b.left),
      top: (b.bottom - b.top - 655) / (b.bottom - b.top),
      paint: (c) => drawPicture(c, p, k),
    };
  }
  /* 四周留一點，光暈才不會被切掉 */
  const pad = H * 0.09;
  const [w, h] = [pic.w + pad * 2, pic.h + pad * 2];
  const plain = layer(pic.w, pic.h, pic.paint);
  const body = layer(w, h, (c) => c.drawImage(plain, pad, pad));
  const shape = layer(w, h, (c) => {
    c.drawImage(body, 0, 0);
    c.globalCompositeOperation = 'source-in';
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, mix(d.main, '#ffffff', 0.72));
    g.addColorStop(1, mix(d.sub, '#ffffff', 0.55));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  return {
    body,
    shape,
    glow: blurred(shape, 16),
    w,
    h,
    mid: (pad + pic.w * pic.mid) / w,
    top: (pad + pic.h * pic.top) / h,
  };
}

/** 一團光：中間 o、邊緣透明 */
export const light = (ctx: Ctx, x: number, y: number, s: number, color: string, o: number) => {
  if (o <= 0.004) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, s);
  g.addColorStop(0, alpha(color, o));
  g.addColorStop(0.35, alpha(color, o * 0.5));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - s, y - s, s * 2, s * 2);
};

/** 閃光（star）與象徵（emblem，可以描邊） */
export function brushes(id: CharmId) {
  const mark = new Path2D(charmPath(id));
  const spark = new Path2D(twinklePath(0, 0, 1, 0.13));
  const star = (ctx: Ctx, x: number, y: number, s: number, color: string, o: number) => {
    if (o <= 0.01 || s <= 0.1) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, o);
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.fill(spark);
    ctx.restore();
  };
  const emblem = (
    ctx: Ctx,
    x: number,
    y: number,
    s: number,
    turn: number,
    fill: string,
    o: number,
    edge?: string,
  ) => {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, Math.max(0, o));
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(s / 100, s / 100);
    if (edge) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = 12;
      ctx.strokeStyle = edge;
      ctx.stroke(mark);
    }
    ctx.fillStyle = fill;
    ctx.fill(mark);
    ctx.restore();
  };
  return { star, emblem };
}

/** 標題字：好幾層描邊，太寬就縮小 */
export const titleWriter =
  (font: string) =>
  (
    ctx: Ctx,
    t: string,
    x: number,
    y: number,
    size: number,
    fill: string | CanvasGradient,
    edges: readonly [string, number][],
    max: number,
  ) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    /* 換了字型也照 max 縮，不用再對齊原本的寬度 */
    const face = textFace(
      { type: 'text', x, y, text: t, size, weight: 700, family: font },
      font,
      null,
    );
    ctx.font = `${face.weight} ${size}px ${face.family}`;
    const w = ctx.measureText(t).width;
    const k = Math.min(1, max / Math.max(1, w));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    for (const [c, e] of edges) {
      ctx.strokeStyle = c;
      ctx.lineWidth = e;
      ctx.strokeText(t, 0, 0);
    }
    ctx.fillStyle = fill;
    ctx.fillText(t, 0, 0);
    ctx.restore();
  };

/** 自己畫的動畫（clip.render）給「圖上的字型」看的字：frame 回傳這個，不會真的畫出來 */
export const titleFrame = (
  width: number,
  height: number,
  font: string,
  texts: readonly string[],
): Picture => ({
  width,
  height,
  items: texts.map((text) => ({
    type: 'text' as const,
    x: 0,
    y: 0,
    text,
    size: 40,
    weight: 700,
    family: font,
  })),
});

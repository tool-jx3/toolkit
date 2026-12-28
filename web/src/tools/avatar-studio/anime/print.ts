/**
 * 載入的人體存成 3D 檔時的圖：別的軟體沒有這裡的上色算式，所以膚色、眼睛的顏色、鼻頭的光先畫進貼圖裡。
 * 做法參考 anime-body 的 body_convert（Apache-2.0）。
 */
import type { Texture } from 'three';
import { rgb } from '../color';
import type { Geo } from '../mesh';
import type { Paint } from '../toon';
import { type AnimeLook, type AnimePaint, type SkinPart, tintOf } from './skin';

type Canvas = HTMLCanvasElement;
/** 貼圖是上下顛倒讀進來的：轉回來 */
function upright(t: Texture, most = 4096): { canvas: Canvas; pen: CanvasRenderingContext2D } {
  const image = t.image as ImageBitmap;
  const k = Math.min(1, most / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * k);
  canvas.height = Math.round(image.height * k);
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) throw new Error('這個瀏覽器沒辦法建立畫布。');
  pen.setTransform(1, 0, 0, -1, 0, canvas.height);
  pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  pen.setTransform(1, 0, 0, 1, 0, 0);
  return { canvas, pen };
}
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 五官換顏色：在貼圖上把每個三角形重畫一次（同一個點的高度決定用上面還是下面的顏色） */
function dyed(px: ImageData, geo: Geo, p: AnimePaint): void {
  if (!p.dye || !geo.shade) return;
  const { width: w, height: h, data } = px;
  const was = data.slice();
  const [top, low] = [rgb(p.dye[0]), rgb(p.dye[1])];
  const level = p.level ?? 0.5;
  const RIM = 2;
  for (let t = 0; t < geo.index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const i = geo.index[t + k] as number;
      return [
        (geo.uv[i * 2] as number) * w - 0.5,
        (1 - (geo.uv[i * 2 + 1] as number)) * h - 0.5,
        geo.shade?.[i * 4] as number,
      ] as const;
    }) as [
      readonly [number, number, number],
      readonly [number, number, number],
      readonly [number, number, number],
    ];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (!area) continue;
    const from = (k: 0 | 1) => Math.max(0, Math.ceil(Math.min(a[k], b[k], c[k]) - RIM));
    const to = (k: 0 | 1, n: number) =>
      Math.min(n - 1, Math.floor(Math.max(a[k], b[k], c[k]) + RIM));
    for (let y = from(1); y <= to(1, h); y++)
      for (let x = from(0); x <= to(0, w); x++) {
        const side = (m: readonly number[], n: readonly number[]) =>
          (((m[0] as number) - x) * ((n[1] as number) - y) -
            ((n[0] as number) - x) * ((m[1] as number) - y)) /
          area;
        const u = [side(b, c), side(c, a), side(a, b)] as [number, number, number];
        /* 多塗一點邊，貼圖縮小時才不會露出原本的顏色 */
        if (Math.min(...u) < -0.6) continue;
        const height = u[0] * a[2] + u[1] * b[2] + u[2] * c[2];
        const o = (y * w + x) * 4;
        const bright = Math.max(was[o] as number, was[o + 1] as number, was[o + 2] as number) / 255;
        const mix = smooth(-0.7, 0.5, height);
        const k = bright / level;
        for (let i = 0; i < 3; i++) {
          const want = (low[i] as number) + ((top[i] as number) - (low[i] as number)) * mix;
          const v =
            k < 1 ? want * k : want + (1 - want) * Math.min(1, ((k - 1) * level) / (1.001 - level));
          data[o + i] = Math.round(v * 255);
        }
      }
  }
}
/** 皮膚：膚色與鼻頭的光 */
function skinned(px: ImageData, look: AnimeLook, part: SkinPart, tint: string): void {
  const { data, width, height } = px;
  const by = tintOf(tint).toArray();
  const shine =
    part === 'body'
      ? null
      : (() => {
          const { canvas, pen } = upright(look.textures.light);
          const big = document.createElement('canvas');
          big.width = width;
          big.height = height;
          const g = big.getContext('2d', { willReadFrequently: true });
          g?.drawImage(canvas, 0, 0, width, height);
          return (g ?? pen).getImageData(0, 0, width, height).data;
        })();
  const lit = look.colours[3].toArray();
  for (let o = 0; o < data.length; o += 4) {
    const cloth = part === 'body' ? 1 - smooth(0.86, 0.95, (data[o] as number) / 255) : 0;
    const share = shine ? (shine[o] as number) / 255 : 0;
    for (let i = 0; i < 3; i++) {
      const v = (data[o + i] as number) / 255;
      const seen = v + ((lit[i] as number) - v) * share;
      const k = part === 'mouth' ? 1 : (by[i] as number) + (1 - (by[i] as number)) * cloth;
      data[o + i] = Math.min(255, Math.round(seen * k * 255));
    }
  }
}

/** 圖案球的平均顏色（線性）：別的軟體不能把它乘上去，就乘在整張貼圖上 */
function averageBall(t: Texture): number[] {
  const { canvas, pen } = upright(t, 64);
  const { data, width: w, height: h } = pen.getImageData(0, 0, canvas.width, canvas.height);
  const sum = [0, 0, 0];
  let n = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (((x + 0.5) / w - 0.5) ** 2 + ((y + 0.5) / h - 0.5) ** 2 > 0.25) continue;
      n++;
      for (let i = 0; i < 3; i++)
        sum[i] = (sum[i] as number) + ((data[(y * w + x) * 4 + i] as number) / 255) ** 2.2;
    }
  return sum.map((v) => v / n);
}

export interface Print {
  /** 同一張圖只存一次 */
  key: string;
  picture: Canvas;
  bumps: Canvas | null;
  /** 整張圖乘上這個（線性） */
  base: number[];
  /** 影子的顏色（sRGB），乘在圖上 */
  shade: number[];
  /** 影子的位置與柔和 */
  border: number;
  blur: number;
}
/** 一次匯出用一個：畫過的圖留著給同一張圖的別的零件 */
export class Prints {
  private readonly made = new Map<string, Canvas>();
  private ball: number[] | null = null;
  constructor(
    private readonly look: AnimeLook,
    /** 全部的五官（顏色畫在同一張圖上） */
    private readonly features: readonly { geo: Geo; paint: Paint }[],
  ) {}
  private once(key: string, make: () => Canvas): Canvas {
    const hit = this.made.get(key) ?? make();
    this.made.set(key, hit);
    return hit;
  }
  of(p: AnimePaint): Print {
    const { look } = this;
    const { part, tint } = p;
    const key = part === 'eye' || part === 'body' ? part : tint ? part : 'head';
    const picture = this.once(key, () => {
      const from = {
        body: 'colour_body',
        head: 'colour_head',
        mouth: 'colour_head',
        eye: 'colour_parts',
      };
      const { canvas, pen } = upright(look.textures[from[part] as 'colour_body']);
      const px = pen.getImageData(0, 0, canvas.width, canvas.height);
      if (part === 'eye')
        for (const f of this.features) {
          if (f.paint.anime?.part === 'eye') dyed(px, f.geo, f.paint.anime);
        }
      else skinned(px, look, part, tint);
      pen.putImageData(px, 0, 0);
      return canvas;
    });
    const [border, blur] = look.numbers as unknown as [number, number];
    this.ball ??= averageBall(look.textures.matcap);
    return {
      key,
      picture,
      /* 臉的影子照平滑的方向算，不用凹凸 */
      bumps:
        part === 'body'
          ? this.once('bumps', () => upright(look.textures.normal_body_70k, 1024).canvas)
          : null,
      base: part === 'eye' ? [1, 1, 1] : this.ball,
      shade: look.colours[0].toArray(),
      border,
      blur,
    };
  }
}

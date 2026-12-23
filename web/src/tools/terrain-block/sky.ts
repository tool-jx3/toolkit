/** 雲與霧的貼圖、地名的牌子：畫在畫布上給 Sprite 用。 */
import { CanvasTexture, SRGBColorSpace } from 'three';
import { readableTextColor } from '@/core/color';
import { fontCss } from '@/core/fonts';
import type { Label, TerrainDoc } from './model';
import { gradientNoise, layered, smooth } from './noise';

/** 一朵雲（白色，照雜訊挖出邊緣）；soft 越大越像霧 */
export function cloudTexture(seed: number, soft: number): CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  const img = ctx.createImageData(w, h);
  const noise = gradientNoise(seed);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x / w) * 2 - 1;
      const v = (y / h) * 2 - 1;
      /* 底比較平、上面鼓起來 */
      const r = Math.hypot(u, v > 0 ? v * 1.5 : v * 1.05);
      const n = layered(noise, u * 2.6 + 9, v * 1.5, 5, 0.55);
      const body = 0.72 - r + n * (0.62 - soft * 0.2);
      const a =
        smooth(0, 0.16 + soft * 0.6, body) *
        (1 - smooth(0.82, 1, Math.max(Math.abs(u), Math.abs(v))));
      const shade = 1 - smooth(-0.2, 0.8, v + n * 0.5) * 0.16 * (1 - soft);
      const i = (y * w + x) * 4;
      img.data[i] = 255 * shade;
      img.data[i + 1] = 255 * shade;
      img.data[i + 2] = 255 * (shade + (1 - shade) * 0.35);
      img.data[i + 3] = 255 * a * (0.94 - soft * 0.35);
    }
  ctx.putImageData(img, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** 地上的影子：柔的黑色橢圓 */
export function shadowTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 64);
  g.addColorStop(0, 'rgba(30,18,24,.5)');
  g.addColorStop(0.55, 'rgba(30,18,24,.22)');
  g.addColorStop(1, 'rgba(30,18,24,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export interface LabelArt {
  texture: CanvasTexture;
  /** 寬 ÷ 高 */
  ratio: number;
  /** 牌子的高度是字的幾倍（決定畫多大） */
  tall: number;
  /** 指著地面的那一點在圖的哪裡（0～1，從左、從下） */
  anchor: [number, number];
}
const EM = 64;

export function labelArt(l: Label, font: TerrainDoc['labelFont']): LabelArt {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  const text = l.text.trim() || '　';
  const css = fontCss(font, EM);
  ctx.font = css;
  const tw = Math.max(EM * 0.6, ctx.measureText(text).width);
  const pin = l.look === 'pin';
  const pole = l.look === 'plain' ? 0 : l.look === 'flag' ? EM * 2 : EM * 0.95;
  const padX = l.look === 'plain' ? EM * 0.2 : EM * 0.42;
  const bodyH = EM * 1.5;
  const headR = EM * 0.42;
  const w = Math.ceil(tw + padX * 2 + (l.look === 'flag' ? EM * 0.5 : 0)) + 12;
  const h = Math.ceil(bodyH + (pin ? headR * 2 + EM * 0.75 : pole)) + 12;
  c.width = w;
  c.height = h;
  ctx.font = css;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  const ink = readableTextColor(l.color);
  const line = 'rgba(28,24,30,.85)';
  ctx.translate(6, 6);
  const bw = w - 12;
  const cx = l.look === 'flag' ? EM * 0.16 : bw / 2;
  const bottom = h - 12;
  const word = (x: number, y: number, fill: string, edge: string | null) => {
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = EM * 0.2;
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  };
  ctx.strokeStyle = line;
  ctx.lineWidth = EM * 0.06;
  if (l.look === 'plain') {
    word(
      bw / 2,
      bodyH / 2,
      l.color,
      ink === '#000000' ? 'rgba(20,18,26,.88)' : 'rgba(255,255,255,.92)',
    );
  } else if (pin) {
    word(
      bw / 2,
      bodyH / 2,
      l.color,
      ink === '#000000' ? 'rgba(20,18,26,.88)' : 'rgba(255,255,255,.92)',
    );
    const y = bodyH + headR;
    ctx.beginPath();
    ctx.moveTo(bw / 2, bottom);
    ctx.bezierCurveTo(
      bw / 2 - headR * 0.4,
      y + headR * 1.3,
      bw / 2 - headR,
      y + headR * 0.8,
      bw / 2 - headR,
      y,
    );
    ctx.arc(bw / 2, y, headR, Math.PI, 0);
    ctx.bezierCurveTo(
      bw / 2 + headR,
      y + headR * 0.8,
      bw / 2 + headR * 0.4,
      y + headR * 1.3,
      bw / 2,
      bottom,
    );
    ctx.fillStyle = l.color;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bw / 2, y, headR * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = ink === '#000000' ? '#2b2630' : '#ffffff';
    ctx.fill();
  } else {
    /* 桿子 */
    ctx.beginPath();
    ctx.moveTo(cx, l.look === 'flag' ? 0 : bodyH);
    ctx.lineTo(cx, bottom);
    ctx.lineWidth = EM * 0.15;
    ctx.stroke();
    ctx.lineWidth = EM * 0.06;
    ctx.beginPath();
    if (l.look === 'flag') {
      const x0 = cx + EM * 0.06;
      ctx.moveTo(x0, 2);
      ctx.lineTo(bw, 2);
      ctx.lineTo(bw - EM * 0.36, bodyH / 2);
      ctx.lineTo(bw, bodyH - 2);
      ctx.lineTo(x0, bodyH - 2);
      ctx.closePath();
    } else ctx.roundRect(2, 2, bw - 4, bodyH - 4, EM * 0.28);
    ctx.fillStyle = l.color;
    ctx.fill();
    ctx.stroke();
    word(
      l.look === 'flag' ? (cx + bw - EM * 0.3) / 2 : bw / 2,
      bodyH / 2,
      ink === '#000000' ? '#221d28' : '#ffffff',
      null,
    );
  }
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return {
    texture,
    ratio: w / h,
    tall: h / EM,
    anchor: [(cx + 6) / w, 6 / h],
  };
}

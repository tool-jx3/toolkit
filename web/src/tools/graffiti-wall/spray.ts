/** 把一個字或圖案噴成一張透明的圖 */

import { fontCss } from '@/core/fonts';
import { faceFont } from '@/core/fonts/faces';
import { drawPicture } from '@/core/vector';
import { emblemShapes } from '@/core/vector/emblems';
import { createRandom, mix, type Random } from '@/core/vector/kit';
import type { DoodleId, FontId, Mark, StyleId } from './model';

type C2 = CanvasRenderingContext2D;
export interface Sprayed {
  canvas: HTMLCanvasElement;
  /** 每個字的中心與大小（從圖的中心算，px） */
  letters: { x: number; y: number; r: number }[];
  /** 真正有東西的範圍 */
  w: number;
  h: number;
}
const sheet = (w: number, h: number): [HTMLCanvasElement, C2] => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  /* 滴流與顆粒要讀像素 */
  return [c, c.getContext('2d', { willReadFrequently: true })!];
};
const ASCII = /^[\x20-\x7e]*$/;
export function fontOf(
  style: StyleId,
  font: FontId,
  text: string,
): { family: string; weight: number } {
  const latin = ASCII.test(text);
  const family =
    font !== 'auto'
      ? font
      : {
          block: latin ? 'Dela Gothic One' : 'Noto Sans TC',
          bubble: latin ? 'Mochiy Pop One' : 'Huninn',
          tag: latin ? 'Permanent Marker' : 'Iansui',
          spray: latin ? 'Permanent Marker' : 'Iansui',
          drip: latin ? 'Yusei Magic' : 'LXGW WenKai TC',
          stencil: 'Noto Sans TC',
          scratch: 'Iansui',
          poster: 'Noto Sans TC',
        }[style];
  const weight = family === 'Noto Sans TC' ? 900 : family === 'LXGW WenKai TC' ? 700 : 400;
  return { family, weight };
}
interface Glyph {
  char: string;
  x: number;
  y: number;
  turn: number;
  scale: number;
  w: number;
}
/** 往下流的漆：從字的底邊開始 */
function drip(
  ctx: C2,
  amount: number,
  size: number,
  color: string,
  r: Random,
  top: number,
  bottom: number,
) {
  if (!amount) return;
  const { width: W, height: H } = ctx.canvas;
  const data = ctx.getImageData(0, 0, W, H).data;
  const n = Math.round((W / size) * 5 * (amount / 100));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = Math.round(r.range(0.04, 0.96) * W);
    let y = -1;
    for (let k = Math.min(H - 1, Math.round(bottom)); k > top; k--)
      if (data[(k * W + x) * 4 + 3]! > 210) {
        y = k;
        break;
      }
    if (y < 0) continue;
    const len = size * r.range(0.12, 0.75) * (0.4 + amount / 110);
    const rr = size * r.range(0.009, 0.02);
    ctx.beginPath();
    ctx.moveTo(x - rr * 1.9, y - rr * 2);
    ctx.quadraticCurveTo(x - rr * 0.7, y + rr * 2, x - rr * 0.6, y + len);
    ctx.arc(x, y + len, rr * 1.05, Math.PI, 0, true);
    ctx.quadraticCurveTo(x + rr * 0.7, y + rr * 2, x + rr * 1.9, y - rr * 2);
    ctx.fill();
  }
  ctx.restore();
}
/** 噴漆的顆粒：邊緣外面一圈細點 */
function speckle(ctx: C2, size: number, color: string, r: Random, amount: number) {
  const { width: W, height: H } = ctx.canvas;
  const data = ctx.getImageData(0, 0, W, H).data;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = color;
  const reach = size * 0.16;
  for (let i = 0; i < amount; i++) {
    const [x, y] = [r.range(0, W), r.range(0, H)];
    const a = r.range(0, 6.283);
    const d = r.range(0.2, 1) * reach;
    const [px, py] = [Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d)];
    if (px < 0 || py < 0 || px >= W || py >= H || data[(py * W + px) * 4 + 3]! < 128) continue;
    ctx.globalAlpha = r.range(0.25, 0.8) * (1 - (d / reach) * 0.6);
    ctx.beginPath();
    ctx.arc(x, y, r.range(0.5, 1) * Math.max(0.8, size * 0.006), 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
export function sprayWord(m: Mark, seed: number, tint: ReadonlyMap<number, string>): Sprayed {
  const r = createRandom(`word-${seed}-${m.id}-${m.text}-${m.style}`);
  const text = m.text || ' ';
  const { size, style } = m;
  const [main, second, edge] = m.colors;
  const font = fontOf(style, m.font, text);
  const [, probe] = sheet(4, 4);
  probe.font = faceFont(fontCss(font, size));
  const fat = style === 'bubble' ? size * 0.2 : style === 'block' ? size * 0.05 : 0;
  const tight = {
    bubble: -0.05,
    block: -0.03,
    tag: -0.04,
    spray: 0,
    drip: 0.02,
    stencil: 0.06,
    scratch: 0,
    poster: 0.05,
  }[style];
  const jump = {
    bubble: 0.09,
    block: 0.06,
    tag: 0.07,
    spray: 0.06,
    drip: 0.03,
    stencil: 0,
    scratch: 0.12,
    poster: 0,
  }[style];
  let at = 0;
  const glyphs: Glyph[] = Array.from(text).map((char) => {
    const w = probe.measureText(char).width;
    const g = {
      char,
      x: at + w / 2,
      y: r.range(-jump, jump) * size,
      turn: r.range(-jump, jump) * 1.6,
      scale: 1 + r.range(-jump, jump) * 1.3,
      w,
    };
    at += w + (tight + fat / size) * size;
    return g;
  });
  const wide = at;
  const pad = size * (style === 'poster' ? 0.55 : 0.5) + fat;
  const low = size * (style === 'poster' ? 0.6 : 0.25) + (m.drips / 100) * size * 0.9;
  const W = wide + pad * 2;
  const H = size * 1.15 + pad * 2 + low;
  const [canvas, ctx] = sheet(W, H);
  const cy = pad + size * 0.575;
  const place = (c: C2, g: Glyph, paint: () => void) => {
    c.save();
    c.translate(pad + g.x, cy + g.y);
    c.rotate(g.turn);
    c.scale(g.scale, g.scale);
    paint();
    c.restore();
  };
  const setup = (c: C2) => {
    c.font = faceFont(fontCss(font, size));
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.lineCap = 'round';
  };
  setup(ctx);
  const base = size * 0.37;
  const colorOf = (i: number, f: string) => tint.get(i) ?? f;
  switch (style) {
    case 'bubble': {
      const out = size * 0.055;
      /* 最外圈的光邊 */
      ctx.strokeStyle = second;
      ctx.lineWidth = fat + out * 4.6;
      for (const g of glyphs) place(ctx, g, () => ctx.strokeText(g.char, 0, base));
      ctx.strokeStyle = edge;
      glyphs.forEach((g, i) => {
        /* 一個字一個字疊：後面的字壓住前面的 */
        const [one, o] = sheet(W, H);
        setup(o);
        place(o, g, () => {
          o.strokeStyle = '#000';
          o.lineWidth = fat;
          o.strokeText(g.char, 0, base);
          o.fillText(g.char, 0, base);
        });
        place(ctx, g, () => {
          ctx.lineWidth = fat + out * 2;
          ctx.strokeText(g.char, 0, base);
        });
        const [paint, p] = sheet(W, H);
        p.drawImage(one, 0, 0);
        p.globalCompositeOperation = 'source-in';
        const c = colorOf(i, main);
        const gr = p.createLinearGradient(0, cy - size * 0.6, 0, cy + size * 0.6);
        gr.addColorStop(0, mix(c, '#ffffff', 0.3));
        gr.addColorStop(0.5, c);
        gr.addColorStop(1, mix(c, second, 0.6));
        p.fillStyle = gr;
        p.fillRect(0, 0, W, H);
        ctx.drawImage(paint, 0, 0);
        /* 字本來的筆畫畫成裡面的線 */
        place(ctx, g, () => {
          ctx.lineWidth = Math.max(1.5, size * 0.018);
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = mix(c, edge, 0.82);
          ctx.fillText(g.char, 0, base);
          ctx.globalAlpha = 1;
        });
        /* 反光：左上邊的一彎 */
        const [hi, x] = sheet(W, H);
        setup(x);
        place(x, g, () => {
          x.lineWidth = fat * 0.72;
          x.strokeText(g.char, 0, base);
          x.globalCompositeOperation = 'destination-out';
          x.lineWidth = fat * 0.72;
          x.translate(size * 0.022, size * 0.026);
          x.strokeText(g.char, 0, base);
          x.fillText(g.char, 0, base);
        });
        x.globalCompositeOperation = 'source-in';
        x.fillStyle = '#ffffff';
        x.fillRect(0, 0, W, H);
        ctx.globalAlpha = 0.85;
        ctx.drawImage(hi, 0, 0);
        ctx.globalAlpha = 1;
      });
      drip(ctx, m.drips * 0.6, size, edge, r, cy, H - low * 0.8);
      break;
    }
    case 'block': {
      const n = Math.round(size * 0.12);
      const [dx, dy] = [0.8, 1];
      const out = size * 0.045;
      /* 外圈的力場 */
      ctx.strokeStyle = second;
      ctx.lineWidth = fat + out * 5;
      for (let i = 0; i <= n; i += 3)
        for (const g of glyphs) place(ctx, g, () => ctx.strokeText(g.char, i * dx, base + i * dy));
      /* 厚度：從後面疊到前面 */
      ctx.strokeStyle = edge;
      ctx.fillStyle = edge;
      ctx.lineWidth = fat + out * 2;
      for (let i = n; i >= 0; i--)
        for (const g of glyphs)
          place(ctx, g, () => {
            ctx.strokeText(g.char, i * dx, base + i * dy);
            if (i === n || i === 0) ctx.fillText(g.char, i * dx, base + i * dy);
          });
      ctx.strokeStyle = mix(second, edge, 0.35);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = fat;
      for (let i = n; i > 0; i--)
        for (const g of glyphs)
          place(ctx, g, () => {
            ctx.strokeText(g.char, i * dx, base + i * dy);
            ctx.fillText(g.char, i * dx, base + i * dy);
          });
      ctx.strokeStyle = edge;
      ctx.lineWidth = fat + out * 1.4;
      for (const g of glyphs) place(ctx, g, () => ctx.strokeText(g.char, 0, base));
      glyphs.forEach((g, i) => {
        const [face, f] = sheet(W, H);
        setup(f);
        place(f, g, () => {
          f.lineWidth = fat;
          f.strokeText(g.char, 0, base);
          f.fillText(g.char, 0, base);
        });
        f.globalCompositeOperation = 'source-atop';
        const c = colorOf(i, main);
        const gr = f.createLinearGradient(0, cy - size * 0.55, size * 0.2, cy + size * 0.5);
        gr.addColorStop(0, mix(c, '#ffffff', 0.45));
        gr.addColorStop(0.42, c);
        gr.addColorStop(0.58, tint.has(i) ? c : mix(c, second, 0.75));
        gr.addColorStop(1, tint.has(i) ? c : second);
        f.fillStyle = gr;
        f.fillRect(0, 0, W, H);
        /* 裡面的泡泡與斜光 */
        for (let k = 0; k < 9; k++) {
          const [x, y] = [pad + g.x + r.range(-0.5, 0.5) * g.w, cy + r.range(-0.1, 0.5) * size];
          f.globalAlpha = r.range(0.3, 0.7);
          f.fillStyle = mix(c, '#ffffff', 0.6);
          f.beginPath();
          f.arc(x, y, size * r.range(0.01, 0.04), 0, 7);
          f.fill();
        }
        f.globalAlpha = 0.5;
        f.fillStyle = '#ffffff';
        f.beginPath();
        const sx = pad + g.x - g.w * 0.4;
        f.moveTo(sx, cy - size * 0.1);
        f.lineTo(sx + g.w, cy - size * 0.34);
        f.lineTo(sx + g.w, cy - size * 0.29);
        f.lineTo(sx, cy - size * 0.02);
        f.fill();
        f.globalAlpha = 1;
        ctx.drawImage(face, 0, 0);
      });
      drip(ctx, m.drips * 0.7, size, edge, r, cy, H - low * 0.8);
      break;
    }
    case 'poster': {
      const [pw, ph] = [wide + pad * 1.1, size * 1.9];
      const [px, py] = [(W - pw) / 2, cy - ph * 0.56];
      const paper = mix(main, '#efe4c8', 0.72);
      const jag = (n: number, v: number) =>
        Array.from({ length: n + 1 }, (_, i) => [i / n, r.range(-v, v)] as const);
      ctx.fillStyle = paper;
      ctx.shadowColor = '#00000088';
      ctx.shadowBlur = size * 0.05;
      ctx.shadowOffsetY = size * 0.02;
      ctx.beginPath();
      for (const [u, v] of jag(9, size * 0.012)) ctx.lineTo(px + u * pw, py + v);
      for (const [u, v] of jag(9, size * 0.012)) ctx.lineTo(px + pw + v, py + u * ph);
      for (const [u, v] of jag(12, size * 0.05)) ctx.lineTo(px + pw - u * pw, py + ph + v);
      for (const [u, v] of jag(9, size * 0.012)) ctx.lineTo(px + v, py + ph - u * ph);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 9; i++) {
        /* 糨糊的皺摺 */
        ctx.strokeStyle = i % 2 ? '#ffffff55' : '#5a401c2e';
        ctx.lineWidth = size * r.range(0.01, 0.03);
        ctx.beginPath();
        const y = py + r.range(0, ph);
        ctx.moveTo(px, y);
        ctx.quadraticCurveTo(
          px + pw / 2,
          y + r.range(-1, 1) * size * 0.4,
          px + pw,
          y + r.range(-0.4, 0.4) * size,
        );
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      for (const [i, g] of glyphs.entries())
        place(ctx, g, () => {
          ctx.fillStyle = colorOf(i, mix(edge, '#1a120c', 0.5));
          ctx.fillText(g.char, 0, base);
        });
      ctx.fillStyle = mix(edge, paper, 0.35);
      for (let i = 0; i < 4; i++)
        ctx.fillRect(
          px + pw * 0.1,
          cy + size * (0.62 + i * 0.13),
          pw * (i === 3 ? 0.45 : 0.8),
          size * 0.05,
        );
      break;
    }
    case 'stencil': {
      for (const [i, g] of glyphs.entries())
        place(ctx, g, () => {
          ctx.fillStyle = colorOf(i, main);
          ctx.fillText(g.char, 0, base);
          /* 模板的橋：筆畫要斷開才不會掉下來 */
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillRect(-size * 0.018, -size, size * 0.036, size * 2);
        });
      const c = canvas;
      const [soft, s] = sheet(W, H);
      s.shadowColor = main;
      s.shadowBlur = size * 0.09;
      s.globalAlpha = 0.8;
      s.drawImage(c, 0, 0);
      ctx.globalCompositeOperation = 'destination-over';
      ctx.globalAlpha = 0.45;
      ctx.drawImage(soft, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      drip(ctx, m.drips * 0.5, size, main, r, cy, H - low * 0.8);
      break;
    }
    case 'scratch': {
      for (let k = 0; k < 7; k++)
        for (const [i, g] of glyphs.entries())
          place(ctx, g, () => {
            ctx.strokeStyle = k % 3 === 2 ? edge : colorOf(i, main);
            ctx.globalAlpha = r.range(0.45, 0.95);
            ctx.lineWidth = Math.max(1, size * r.range(0.006, 0.02));
            ctx.setLineDash([size * r.range(0.1, 0.5), size * r.range(0.01, 0.06)]);
            ctx.strokeText(
              g.char,
              r.range(-1, 1) * size * 0.018,
              base + r.range(-1, 1) * size * 0.018,
            );
          });
      break;
    }
    default: {
      /* tag、spray、drip：一筆寫成的字 */
      const line = style === 'spray' ? size * 0.05 : style === 'drip' ? size * 0.045 : size * 0.022;
      const slant = style === 'tag' ? -0.16 : 0;
      for (const [i, g] of glyphs.entries())
        place(ctx, g, () => {
          const c = colorOf(i, main);
          ctx.transform(1, 0, slant, 1, 0, 0);
          ctx.fillStyle = c;
          ctx.strokeStyle = c;
          if (style === 'spray') {
            ctx.shadowColor = c;
            ctx.shadowBlur = size * 0.07;
            ctx.globalAlpha = 0.9;
          }
          ctx.lineWidth = line;
          ctx.strokeText(g.char, 0, base);
          ctx.fillText(g.char, 0, base);
        });
      if (style === 'tag') {
        /* 簽名底下的一撇 */
        ctx.strokeStyle = main;
        ctx.lineCap = 'round';
        const y = cy + size * 0.56;
        for (let k = 0; k <= 40; k++) {
          const u = k / 40;
          const v = (k + 1) / 40;
          ctx.lineWidth = size * (0.02 + 0.05 * Math.sin(Math.min(1, u * 1.1) * Math.PI));
          ctx.beginPath();
          const at2 = (t: number): [number, number] => [
            pad + wide * (1.02 - t * 1.05),
            y + Math.sin(t * 5) * size * 0.05 - t * size * 0.02,
          ];
          ctx.moveTo(...at2(u));
          ctx.lineTo(...at2(v));
          ctx.stroke();
        }
      }
      drip(ctx, m.drips, size, main, r, cy - size * 0.4, H - low * 0.8);
      if (style === 'spray') speckle(ctx, size, main, r, Math.round((W * H) / 260));
    }
  }
  return {
    canvas,
    letters: glyphs.map((g) => ({
      x: pad + g.x - W / 2,
      y: cy + g.y - H / 2,
      r: Math.max(g.w, size * 0.7) * 0.62,
    })),
    w: wide + fat,
    h: size * (style === 'poster' ? 1.9 : 1.2),
  };
}

type P = [number, number];
/** 手繪的圖案：一筆一筆的點，-50～50 */
const DOODLE: Record<DoodleId, P[][]> = {
  crown: [
    [
      [-42, 26],
      [-46, -18],
      [-22, 6],
      [0, -36],
      [22, 6],
      [46, -18],
      [42, 26],
      [-44, 28],
    ],
    [
      [-38, 40],
      [40, 38],
    ],
  ],
  heart: [
    [
      [0, 40],
      [-34, 8],
      [-44, -16],
      [-28, -34],
      [-8, -28],
      [0, -10],
      [10, -30],
      [30, -34],
      [44, -14],
      [32, 10],
      [0, 41],
    ],
  ],
  star: [
    [
      [-28, 42],
      [0, -44],
      [28, 42],
      [-44, -12],
      [44, -12],
      [-30, 42],
    ],
  ],
  arrow: [
    [
      [-46, 22],
      [-14, -6],
      [2, 16],
      [44, -28],
    ],
    [
      [16, -32],
      [46, -30],
      [40, 0],
    ],
  ],
  smile: [
    Array.from(
      { length: 25 },
      (_, i): P => [Math.cos((i / 24) * 6.4) * 44, Math.sin((i / 24) * 6.4) * 44],
    ),
    [
      [-24, -20],
      [-10, -6],
    ],
    [
      [-10, -20],
      [-24, -6],
    ],
    [
      [10, -20],
      [24, -6],
    ],
    [
      [24, -20],
      [10, -6],
    ],
    [
      [-26, 12],
      [-12, 26],
      [8, 28],
      [26, 12],
    ],
  ],
  eye: [
    [
      [-48, 0],
      [-22, -24],
      [6, -28],
      [30, -16],
      [48, 2],
      [26, 20],
      [0, 26],
      [-26, 18],
      [-48, 0],
    ],
    Array.from(
      { length: 17 },
      (_, i): P => [Math.cos((i / 16) * 6.4) * 15, Math.sin((i / 16) * 6.4) * 15],
    ),
    [
      [-2, 0],
      [2, 1],
    ],
    [
      [-34, -24],
      [-42, -38],
    ],
    [
      [-8, -34],
      [-10, -48],
    ],
    [
      [20, -30],
      [26, -44],
    ],
  ],
  cross: [
    [
      [-42, -40],
      [-10, -10],
      [42, 42],
    ],
    [
      [40, -44],
      [6, -4],
      [-42, 40],
    ],
  ],
  bolt: [
    [
      [12, -48],
      [-24, 6],
      [2, 4],
      [-14, 48],
      [28, -10],
      [2, -8],
      [14, -48],
    ],
  ],
  spiral: [
    Array.from(
      { length: 60 },
      (_, i): P => [Math.cos(i * 0.36) * i * 0.78, Math.sin(i * 0.36) * i * 0.78],
    ),
  ],
  target: [
    ...[44, 27, 10].map((r) =>
      Array.from(
        { length: 25 },
        (_, i): P => [Math.cos((i / 24) * 6.4) * r, Math.sin((i / 24) * 6.4) * r],
      ),
    ),
    [
      [-52, 0],
      [52, 0],
    ],
    [
      [0, -52],
      [0, 52],
    ],
  ],
  tally: [
    [
      [-36, -34],
      [-38, 36],
    ],
    [
      [-16, -36],
      [-15, 34],
    ],
    [
      [4, -33],
      [2, 37],
    ],
    [
      [24, -36],
      [25, 34],
    ],
    [
      [-48, 26],
      [42, -26],
    ],
  ],
  ghost: [
    [
      [-32, 42],
      [-34, -10],
      [-20, -38],
      [2, -44],
      [24, -36],
      [34, -8],
      [34, 42],
      [20, 28],
      [10, 42],
      [-2, 28],
      [-14, 42],
      [-24, 28],
      [-33, 43],
    ],
    [
      [-13, -14],
      [-12, -6],
    ],
    [
      [11, -14],
      [12, -6],
    ],
    [
      [-8, 8],
      [0, 14],
      [10, 7],
    ],
  ],
  splat: [],
};
export function sprayDoodle(m: Mark, seed: number): Sprayed {
  const r = createRandom(`doodle-${seed}-${m.id}`);
  const s = m.size;
  const low = (m.drips / 100) * s * 0.6;
  const pad = s * 0.25;
  const [canvas, ctx] = sheet(s + pad * 2, s + pad * 2 + low);
  const c = pad + s / 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = m.colors[0];
  ctx.fillStyle = m.colors[0];
  if (m.doodle === 'splat') {
    /* 潑上去的漆 */
    for (let i = 0; i < 70; i++) {
      const a = r.range(0, 6.283);
      const d = r.next() ** 1.6 * s * 0.52;
      ctx.beginPath();
      ctx.arc(
        c + Math.cos(a) * d,
        c + Math.sin(a) * d,
        s * r.range(0.012, 0.13) * (1 - d / s),
        0,
        7,
      );
      ctx.fill();
    }
  } else {
    ctx.shadowColor = m.colors[0];
    ctx.shadowBlur = s * 0.03;
    const w = s * 0.075;
    for (const stroke of DOODLE[m.doodle]) {
      /* 手抖：每一點偏一點，用平滑曲線連 */
      const pts = stroke.map(
        ([x, y]): P => [c + ((x + r.range(-2, 2)) / 100) * s, c + ((y + r.range(-2, 2)) / 100) * s],
      );
      ctx.lineWidth = w * r.range(0.85, 1.1);
      ctx.beginPath();
      ctx.moveTo(...pts[0]!);
      const round = stroke.length > 14;
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[i + 1]];
        if (round && b) ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        else ctx.lineTo(...a);
      }
      ctx.stroke();
    }
    ctx.shadowColor = 'transparent';
  }
  drip(ctx, m.drips, s, m.colors[0], r, c, canvas.height - low);
  speckle(ctx, s, m.colors[0], r, Math.round(s * s * 0.004));
  return { canvas, letters: [], w: s, h: s };
}
export function sprayEmblem(m: Mark, seed: number): Sprayed {
  const r = createRandom(`emblem-${seed}-${m.id}`);
  const s = m.size;
  const low = (m.drips / 100) * s * 0.5;
  const pad = s * 0.18;
  const [body, b] = sheet(s + pad * 2, s + pad * 2 + low);
  const c = pad + s / 2;
  drawPicture(b, {
    width: body.width,
    height: body.height,
    items: [
      {
        type: 'group',
        x: c,
        y: c,
        scale: s / 100,
        items: emblemShapes(m.emblem, { fill: m.colors[0] }),
      },
    ],
  });
  b.setTransform(1, 0, 0, 1, 0, 0);
  const [canvas, ctx] = sheet(body.width, body.height);
  ctx.shadowColor = m.colors[0];
  ctx.shadowBlur = s * 0.05;
  ctx.globalAlpha = 0.95;
  ctx.drawImage(body, 0, 0);
  ctx.shadowColor = 'transparent';
  ctx.globalAlpha = 1;
  drip(ctx, m.drips, s * 0.7, m.colors[0], r, c, canvas.height - low);
  speckle(ctx, s * 0.6, m.colors[0], r, Math.round(s * s * 0.003));
  return { canvas, letters: [], w: s, h: s };
}

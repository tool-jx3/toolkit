/** 畫面 → 格子 → 字。同樣的時間一定畫出同樣的圖 */
import { faceFont, facesVersion } from '@/core/fonts/faces';
import {
  drawPicture,
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_MONO,
  type Picture,
} from '@/core/vector';
import { emblemShapes } from '@/core/vector/emblems';
import type { PictureClip } from '@/ui/PictureMotion';
import { emptyField, paintScene } from './fields';
import { BRAILLE_BIT, bayer, braille, byDensity, CHARSETS, isWide } from './glyphs';
import type { GlyphDoc } from './model';
import { applyMotion, rand } from './motion';

/** 讀好的圖：一格一格縮小過的畫布，delays 是每一格的毫秒 */
export interface Footage {
  frames: HTMLCanvasElement[];
  delays: number[];
  width: number;
  height: number;
}
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const sheet = (
  w: number,
  h: number,
  read = false,
): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d', { willReadFrequently: read })!];
};
const rgb = (c: string) =>
  [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export interface Grid {
  /** 字的格數 */
  cols: number;
  rows: number;
  /** 每一格再分成幾個點（點字 2 × 4、方塊 1 × 2） */
  fx: number;
  fy: number;
  /** 格子的寬 ÷ 高 */
  ratio: number;
}
const RATIO: Record<GlyphDoc['ratio'], number> = {
  '16:9': 16 / 9,
  '4:3': 4 / 3,
  '1:1': 1,
  '3:4': 3 / 4,
  '9:16': 9 / 16,
  '3:1': 3,
};
export const charsOf = (d: Pick<GlyphDoc, 'charset' | 'chars'>): string =>
  d.charset === 'custom' ? d.chars.replace(/\s/g, '') || '#' : CHARSETS[d.charset].chars;
export function gridOf(d: GlyphDoc, footage: Footage | null): Grid {
  const ratio =
    d.look === 'blocks' ? 0.5 : d.look === 'braille' ? 0.5 : isWide(charsOf(d)) ? 1 : 0.55;
  const shape = d.source === 'image' && footage ? footage.width / footage.height : RATIO[d.ratio];
  const rows = Math.max(4, Math.min(200, Math.round((d.cols * ratio) / shape)));
  return {
    cols: d.cols,
    rows,
    ratio,
    fx: d.look === 'braille' ? 2 : 1,
    fy: d.look === 'braille' ? 4 : d.look === 'blocks' ? 2 : 1,
  };
}
/** 標誌與文字：畫成白的 */
function drawn(d: GlyphDoc, w: number, h: number, squash: number): HTMLCanvasElement {
  const [c, ctx] = sheet(w, h, true);
  /* w × h 是格子數，格子不是正方形：左右先壓扁 */
  const real = w * squash;
  if (d.source === 'emblem') {
    const k = (Math.min(real, h) * 0.92) / 100;
    const [big, b] = sheet(real * 4, h * 4);
    drawPicture(b, {
      width: real * 4,
      height: h * 4,
      items: [
        {
          type: 'group',
          x: real * 2,
          y: h * 2,
          scale: k * 4,
          items: emblemShapes(d.emblem, { fill: '#ffffff', line: '#202020', lineWidth: 3 }),
        },
      ],
    });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(big, 0, 0, w, h);
    return c;
  }
  const lines = (d.text.trim() || '字').split('\n').slice(0, 4);
  const size = Math.min(
    (h * 0.86) / lines.length / 1.12,
    ...lines.map((l) => (real * 0.94) / Math.max(0.5, estimateTextWidth(l, 1))),
  );
  ctx.scale(1 / squash, 1);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = faceFont(`900 ${size}px ${PICTURE_FONT}`, d.text);
  for (const [i, l] of lines.entries())
    ctx.fillText(
      l,
      real / 2,
      h / 2 + (i - (lines.length - 1) / 2) * size * 1.12 + size * 0.04,
      real * 0.98,
    );
  return c;
}

interface Glyphs {
  list: string[];
  atlas: HTMLCanvasElement;
  /** 圖集裡一格的寬高（px） */
  w: number;
  h: number;
}
const atlases = new Map<string, Glyphs>();
function glyphs(d: GlyphDoc, g: Grid, k: number): Glyphs {
  const h = Math.max(4, Math.round(d.cell * k));
  const w = Math.max(2, Math.round(d.cell * k * g.ratio));
  const chars = charsOf(d);
  const key = JSON.stringify([chars, w, h, d.bold, facesVersion()]);
  let hit = atlases.get(key);
  if (hit) return hit;
  const wide = g.ratio === 1;
  const font = (px: number) =>
    faceFont(`${d.bold ? 700 : 400} ${px}px ${wide ? PICTURE_FONT : PICTURE_MONO}`, chars);
  const px = wide ? h * 0.96 : Math.min(h * 0.98, w / 0.6);
  /* 量每個字蓋住多少，照真正的濃淡排 */
  const [, m] = sheet(48, 48, true);
  m.font = font(32);
  m.textAlign = 'center';
  m.textBaseline = 'middle';
  const list = byDensity(chars, (c) => {
    m.clearRect(0, 0, 48, 48);
    m.fillText(c, 24, 25);
    const px2 = m.getImageData(0, 0, 48, 48).data;
    let sum = 0;
    for (let i = 3; i < px2.length; i += 4) sum += px2[i]!;
    return sum;
  });
  const [atlas, a] = sheet(w * list.length, h);
  a.font = font(px);
  a.textAlign = 'center';
  a.textBaseline = 'middle';
  a.fillStyle = '#ffffff';
  list.forEach((c, i) => {
    a.save();
    a.beginPath();
    a.rect(i * w, 0, w, h);
    a.clip();
    a.fillText(c, (i + 0.5) * w, h * 0.53);
    a.restore();
  });
  hit = { list, atlas, w, h };
  if (atlases.size > 12) atlases.clear();
  atlases.set(key, hit);
  return hit;
}
export interface Anime {
  clip: PictureClip;
  grid: Grid;
  /** 這個時間的純文字 */
  textAt: (t: number) => string;
}
export function anime(d: GlyphDoc, footage: Footage | null): Anime {
  const g = gridOf(d, footage);
  const [W, H] = [g.cols * g.fx, g.rows * g.fy];
  const cellRatio = (g.ratio * g.fy) / g.fx;
  const total =
    footage && footage.frames.length > 1 ? footage.delays.reduce((a, v) => a + v, 0) / 1000 : 0;
  const film = d.source === 'image' && total > 0;
  const duration = film ? Math.max(0.2, total) : d.seconds;
  const raw = emptyField(W, H);
  const out = { ...emptyField(W, H), source: new Int32Array(W * H), jump: new Float32Array(W * H) };
  const paint = new Uint8ClampedArray(W * H * 4);
  const [, take] = sheet(W, H, true);
  let loaded = -1;
  const tune = (v: number) => {
    const x = clamp((v - 0.5) * (d.contrast / 100) + 0.5 + d.bright / 100);
    return d.invert ? 1 - x : x;
  };
  /** 讀第幾格的圖：亮度、顏色 */
  const read = (n: number) => {
    if (loaded === n) return;
    loaded = n;
    const src = d.source === 'image' ? footage?.frames[n] : drawn(d, W, H, cellRatio);
    take.clearRect(0, 0, W, H);
    take.imageSmoothingQuality = 'high';
    if (src) take.drawImage(src, 0, 0, W, H);
    const px = take.getImageData(0, 0, W, H).data;
    for (let i = 0; i < W * H; i++) {
      const a = px[i * 4 + 3]! / 255;
      const l = ((px[i * 4]! * 0.299 + px[i * 4 + 1]! * 0.587 + px[i * 4 + 2]! * 0.114) / 255) * a;
      /* 去背圖的空白不畫；顏色反過來時也一樣 */
      raw.light[i] = a < 0.06 ? 0 : tune(l);
      raw.tone[i] = d.source === 'image' ? 1 - l : Math.floor(i / W) / H;
      paint.set(px.subarray(i * 4, i * 4 + 3), i * 4);
    }
  };
  const compute = (time: number) => {
    const t = (((time / duration) % 1) + 1) % 1 || 0;
    if (d.source === 'scene') {
      paintScene(d.scene, raw, t, cellRatio);
      for (let i = 0; i < raw.light.length; i++)
        if (raw.light[i]! > 0.004 || d.invert) raw.light[i] = tune(raw.light[i]!);
    } else {
      let n = 0;
      if (film && footage) {
        let left = t * total * 1000;
        while (n < footage.delays.length - 1 && left >= footage.delays[n]!)
          left -= footage.delays[n++]!;
      }
      read(n);
    }
    applyMotion(d.motion, t, d.power / 100, raw, out);
    const k = d.dither / 100;
    if (k)
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          if (out.light[i]! > 0.01)
            out.light[i] = clamp(out.light[i]! + (bayer(x, y) - 0.5) * k * 0.5);
        }
    return t;
  };
  const [c1, c2] = [rgb(d.color), rgb(d.color2)];
  const colorOf = (i: number, light: number): [number, number, number, number] => {
    const a = 1 - (d.shade / 100) * (1 - light) * 0.85;
    if (d.ink === 'original' && d.source === 'image') {
      const j = out.source[i]! * 4;
      /* 太暗的顏色在深色底上看不見：提亮一點 */
      return [paint[j]! * 0.85 + 38, paint[j + 1]! * 0.85 + 38, paint[j + 2]! * 0.85 + 38, a * 255];
    }
    if (d.ink !== 'gradient') return [...c1, a * 255];
    const u = clamp(out.tone[i]!);
    return [
      c1[0] + (c2[0] - c1[0]) * u,
      c1[1] + (c2[1] - c1[1]) * u,
      c1[2] + (c2[2] - c1[2]) * u,
      a * 255,
    ];
  };
  /** 點亮的門檻：抖動關著的時候也要看得出形狀 */
  const DOT = 0.36;
  const indexAt = (i: number, n: number, step: number) => {
    const v = out.light[i]!;
    if (v < 0.02) return 0;
    if (out.jump[i]! > 0 && rand(i, step, 4) < out.jump[i]!)
      return 1 + Math.floor(rand(i, step, 5) * (n - 1));
    return Math.min(n - 1, Math.max(0, Math.round(v * (n - 1))));
  };
  const width = Math.round(g.cols * d.cell * g.ratio);
  const height = g.rows * d.cell;
  const [tint, tc] = sheet(W, H);
  const image = tc.createImageData(W, H);
  let layer: CanvasRenderingContext2D | null = null;
  const render = (ctx: Ctx, time: number) => {
    const k = ctx.getTransform().a || 1;
    const t = compute(time);
    const step = Math.floor(t * duration * 10);
    const [pw, ph] = [Math.round(width * k), Math.round(height * k)];
    if (!layer || layer.canvas.width !== pw || layer.canvas.height !== ph) layer = sheet(pw, ph)[1];
    const L = layer;
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = 'source-over';
    L.clearRect(0, 0, pw, ph);
    for (let i = 0; i < W * H; i++) {
      const on = out.light[i]!;
      const c = colorOf(i, on);
      image.data.set(c, i * 4);
      if (d.look === 'blocks')
        image.data[i * 4 + 3] = on < 0.02 ? 0 : 255 * (d.ink === 'original' ? 1 : on);
    }
    tc.putImageData(image, 0, 0);
    if (d.look === 'chars') {
      const a = glyphs(d, g, k);
      for (let r = 0; r < g.rows; r++)
        for (let c = 0; c < g.cols; c++) {
          const n = indexAt(r * W + c, a.list.length, step);
          if (n)
            L.drawImage(
              a.atlas,
              n * a.w,
              0,
              a.w,
              a.h,
              (c * pw) / g.cols,
              (r * ph) / g.rows,
              a.w,
              a.h,
            );
        }
    } else if (d.look === 'braille') {
      const [sx, sy] = [pw / W, ph / H];
      const rr = Math.min(sx, sy) * (d.bold ? 0.46 : 0.36);
      L.fillStyle = '#ffffff';
      L.beginPath();
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (out.light[y * W + x]! > DOT) {
            const [px, py] = [(x + 0.5) * sx, (y + 0.5) * sy];
            L.moveTo(px + rr, py);
            L.arc(px, py, rr, 0, 7);
          }
      L.fill();
    }
    L.imageSmoothingEnabled = false;
    if (d.look !== 'blocks') L.globalCompositeOperation = 'source-in';
    L.drawImage(tint, 0, 0, pw, ph);
    L.globalCompositeOperation = 'source-over';

    ctx.save();
    if (!d.clear) {
      ctx.fillStyle = d.back;
      ctx.fillRect(0, 0, width, height);
    }
    if (d.glow) {
      ctx.shadowColor = d.ink === 'original' ? '#ffffff66' : d.color;
      ctx.shadowBlur = d.cell * 0.9 * (d.glow / 50) * k;
      ctx.globalAlpha = Math.min(1, d.glow / 70);
      ctx.drawImage(L.canvas, 0, 0, width, height);
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(L.canvas, 0, 0, width, height);
    if (d.crt && !d.clear) {
      const p = d.crt / 100;
      ctx.fillStyle = `rgba(0,0,0,${0.42 * p})`;
      for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1.6);
      const v = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.35,
        width / 2,
        height / 2,
        Math.hypot(width, height) * 0.56,
      );
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, `rgba(0,0,0,${0.72 * p})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  };
  const textAt = (time: number): string => {
    const t = compute(time);
    const step = Math.floor(t * duration * 10);
    const list = d.look === 'chars' ? glyphs(d, g, 1).list : [];
    const lines: string[] = [];
    for (let r = 0; r < g.rows; r++) {
      let s = '';
      for (let c = 0; c < g.cols; c++) {
        if (d.look === 'chars') s += list[indexAt(r * W + c, list.length, step)];
        else if (d.look === 'braille') {
          let bits = 0;
          for (let y = 0; y < 4; y++)
            for (let x = 0; x < 2; x++)
              if (out.light[(r * 4 + y) * W + c * 2 + x]! > DOT) bits |= BRAILLE_BIT[y]![x]!;
          s += braille(bits);
        } else {
          const [a, b] = [out.light[r * 2 * W + c]! > DOT, out.light[(r * 2 + 1) * W + c]! > DOT];
          s += a ? (b ? '█' : '▀') : b ? '▄' : ' ';
        }
      }
      lines.push(d.look === 'braille' ? s : s.replace(/[\s　]+$/, ''));
    }
    return lines.join('\n');
  };
  return {
    clip: { width, height, duration, loop: true, frame: () => NO_FRAME, render },
    grid: g,
    textAt,
  };
}
const NO_FRAME: Picture = { width: 1, height: 1, items: [] };

/**
 * 把 `anatomy.ts` 的步驟畫成一張圖：先疊出「哪裡多暗」（半張大小的陣列）和「線條」（一層畫布，被蓋住的會擦掉），
 * 再照畫法輸出。模糊自己算，不用 `ctx.filter`（Safari 沒有）。
 */
import { drawPicture, type Shape } from '@/core/vector';
import { createRandom, type Random } from '@/core/vector/kit';
import { type Anatomy, anatomyOf } from './anatomy';
import { FACE_H, FACE_W, type Line } from './geometry';
import type { Face, Style } from './model';

type Ctx = CanvasRenderingContext2D;
/** 明暗陣列是原圖的一半 */
const HALF = 2;
const TW = FACE_W / HALF;
const TH = FACE_H / HALF;
const sheet = (w: number, h: number, read = false): Ctx => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: read });
  if (!ctx) throw new Error('這個瀏覽器畫不出來');
  return ctx;
};
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/* ---------- 明暗 ---------- */
/** 左右、上下各抹三次＝接近高斯模糊 */
function blurMask(a: Float32Array, radius: number): void {
  const r = Math.max(1, Math.round(radius));
  const tmp = new Float32Array(Math.max(TW, TH));
  const pass = (from: number, step: number, n: number) => {
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += a[from + Math.min(n - 1, Math.max(0, i)) * step]!;
    for (let i = 0; i < n; i++) {
      tmp[i] = sum / (r * 2 + 1);
      sum += a[from + Math.min(n - 1, i + r + 1) * step]! - a[from + Math.max(0, i - r) * step]!;
    }
    for (let i = 0; i < n; i++) a[from + i * step] = tmp[i]!;
  };
  for (let k = 0; k < 2; k++) {
    for (let y = 0; y < TH; y++) pass(y * TW, 1, TW);
    for (let x = 0; x < TW; x++) pass(x, TW, TH);
  }
}
interface Layers {
  tone: Float32Array;
  lines: HTMLCanvasElement;
  anatomy: Anatomy;
}
interface Pen {
  /** 線的粗細倍率、最深多深 */
  width: number;
  alpha: number;
  /** 手抖 */
  shake: number;
  /** 同一條畫幾次 */
  times: number;
}
const PEN: Record<Style, Pen> = {
  pencil: { width: 0.95, alpha: 0.92, shake: 1.3, times: 2 },
  charcoal: { width: 1.75, alpha: 0.86, shake: 1.6, times: 1 },
  ink: { width: 0.95, alpha: 1, shake: 0.6, times: 1 },
  computer: { width: 1.15, alpha: 0.62, shake: 0, times: 1 },
  strips: { width: 1.2, alpha: 0.66, shake: 0, times: 1 },
};
function drawLine(ctx: Ctx, l: Line, pen: Pen, r: Random): void {
  const w = l.w * pen.width;
  for (let k = 0; k < pen.times; k++) {
    const [ox, oy] = [r.signed() * pen.shake, r.signed() * pen.shake];
    ctx.globalAlpha = Math.min(1, l.d * pen.alpha * (k ? 0.55 : 1));
    if (l.taper && l.pts.length > 2) {
      /* 中間粗、兩頭細 */
      const n = l.pts.length - 1;
      const left: [number, number][] = [];
      const right: [number, number][] = [];
      l.pts.forEach(([x, y], i) => {
        const [ax, ay] = l.pts[Math.max(0, i - 1)]!;
        const [bx, by] = l.pts[Math.min(n, i + 1)]!;
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const t = (w * 0.55 * Math.sin(Math.PI * (0.12 + (i / n) * 0.86)) ** 0.7 + 0.12) as number;
        const [nx, ny] = [(-(by - ay) / len) * t, ((bx - ax) / len) * t];
        left.push([x + nx + ox, y + ny + oy]);
        right.push([x - nx + ox, y - ny + oy]);
      });
      ctx.beginPath();
      for (const [x, y] of left) ctx.lineTo(x, y);
      for (const [x, y] of right.reverse()) ctx.lineTo(x, y);
      ctx.fill();
    } else {
      ctx.lineWidth = Math.max(0.6, w);
      ctx.beginPath();
      l.pts.forEach(([x, y], i) => {
        const j = i === 0 || i === l.pts.length - 1 ? 1.6 : 0.5;
        ctx.lineTo(
          x + ox + r.signed() * pen.shake * 0.3 * j,
          y + oy + r.signed() * pen.shake * 0.3 * j,
        );
      });
      ctx.stroke();
    }
  }
}
function layersOf(face: Face, seed: number, pen: Pen): Layers {
  const anatomy = anatomyOf(face, seed);
  const r = createRandom(`pen-${seed}`);
  const tone = new Float32Array(TW * TH);
  const mask = sheet(TW, TH, true);
  const lines = sheet(FACE_W, FACE_H);
  lines.lineCap = 'round';
  lines.lineJoin = 'round';
  const read = (shapes: readonly Shape[]): Float32Array => {
    drawPicture(mask, { width: FACE_W, height: FACE_H, items: shapes }, 1 / HALF);
    const px = mask.getImageData(0, 0, TW, TH).data;
    const out = new Float32Array(TW * TH);
    for (let i = 0; i < out.length; i++) out[i] = px[i * 4 + 3]! / 255;
    return out;
  };
  const clips = new Map<string, Float32Array>();
  const clipOf = (d: string) => {
    const got = clips.get(d);
    if (got) return got;
    const made = read([{ type: 'path', d, fill: '#000000' }]);
    clips.set(d, made);
    return made;
  };
  for (const o of anatomy.ops) {
    if (o.op === 'lines') {
      lines.save();
      if (o.inside) lines.clip(new Path2D(o.inside));
      for (const l of o.lines) drawLine(lines, l, pen, r);
      lines.restore();
      continue;
    }
    const m = read(o.shapes);
    if (o.op === 'set') {
      for (let i = 0; i < m.length; i++) if (m[i]) tone[i] = tone[i]! + (o.tone - tone[i]!) * m[i]!;
      lines.save();
      lines.globalCompositeOperation = 'destination-out';
      lines.globalAlpha = 1;
      for (const s of o.shapes) {
        if (s.type === 'path') lines.fill(new Path2D(s.d));
        else if (s.type === 'circle') {
          lines.beginPath();
          lines.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          lines.fill();
        }
      }
      lines.restore();
      continue;
    }
    if (o.blur > 1.5) blurMask(m, o.blur / HALF);
    const clip = o.inside ? clipOf(o.inside) : null;
    for (let i = 0; i < m.length; i++) {
      const a = clip ? m[i]! * clip[i]! : m[i]!;
      if (!a) continue;
      tone[i] = o.op === 'dark' ? tone[i]! + (1 - tone[i]!) * a : tone[i]! * (1 - a);
    }
  }
  return { tone, lines: lines.canvas, anatomy };
}
/** 某一點多暗（原圖座標） */
const toneAt = (t: Float32Array, x: number, y: number): number => {
  const [i, j] = [Math.round(x / HALF), Math.round(y / HALF)];
  return i < 0 || j < 0 || i >= TW || j >= TH ? 0 : t[j * TW + i]!;
};

/* ---------- 畫法 ---------- */
/** 紙的顆粒 0～1（炭筆、鉛筆會卡在上面） */
function grainOf(seed: number): (x: number, y: number) => number {
  const r = createRandom(`grain-${seed}`);
  const N = 256;
  const a = new Float32Array(N * N);
  for (let i = 0; i < a.length; i++) a[i] = r.next();
  /* 稍微抹一下，顆粒才不會是單點 */
  const b = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const at = (dx: number, dy: number) => a[((y + dy) & 255) * N + ((x + dx) & 255)]!;
      b[y * N + x] = at(0, 0) * 0.4 + (at(1, 0) + at(0, 1) + at(-1, 0) + at(0, -1)) * 0.15;
    }
  return (x, y) => clamp((b[(y & 255) * N + (x & 255)]! - 0.5) * 2.2 + 0.5);
}
/** 一塊排線：短線一格一格排，只畫在夠暗的地方 */
function hatch(
  ctx: Ctx,
  tone: Float32Array,
  r: Random,
  o: {
    angle: number;
    gap: number;
    len: number;
    from: number;
    width: number;
    /** 暗到這裡就畫滿 */
    full: number;
    alpha: number;
    wobble: number;
  },
): void {
  const [c, s] = [Math.cos(o.angle), Math.sin(o.angle)];
  const R = Math.hypot(FACE_W, FACE_H) / 2;
  const step = 7;
  for (let v = -R; v < R; v += o.gap) {
    let u = -R + r.next() * o.len;
    while (u < R) {
      const len = o.len * r.range(0.7, 1.35);
      const off = v + r.signed() * o.wobble;
      const lean = r.signed() * o.wobble;
      let on = false;
      let deep = 0;
      let count = 0;
      const flush = () => {
        if (!on) return;
        on = false;
        const k = clamp((deep / count - o.from) / (o.full - o.from));
        ctx.globalAlpha = o.alpha * (o.alpha === 1 ? 1 : 0.35 + k * 0.65);
        ctx.lineWidth = o.width * (0.55 + k * 0.75);
        ctx.stroke();
      };
      for (let q = 0; q <= len; q += step) {
        const w = off + (lean * q) / len;
        const [x, y] = [FACE_W / 2 + (u + q) * c - w * s, FACE_H / 2 + (u + q) * s + w * c];
        const t = toneAt(tone, x, y);
        if (t > o.from) {
          if (!on) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            on = true;
            deep = 0;
            count = 0;
          } else ctx.lineTo(x, y);
          deep += t;
          count++;
        } else flush();
      }
      flush();
      u += len + r.range(1, 6);
    }
  }
}
/** 整張明暗照公式變成顏色，貼上去（半張放大會自然糊一點，剛好當底色） */
function wash(
  ctx: Ctx,
  tone: Float32Array,
  rgb: readonly [number, number, number],
  alpha: (t: number) => number,
) {
  const c = sheet(TW, TH);
  const img = c.createImageData(TW, TH);
  for (let i = 0; i < tone.length; i++) {
    img.data[i * 4] = rgb[0];
    img.data[i * 4 + 1] = rgb[1];
    img.data[i * 4 + 2] = rgb[2];
    img.data[i * 4 + 3] = alpha(tone[i]!) * 255;
  }
  c.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c.canvas, 0, 0, FACE_W, FACE_H);
  ctx.restore();
}
const PAPER: Record<Style, string> = {
  pencil: '#f3efe4',
  charcoal: '#e9e2d2',
  ink: '#f8f5ec',
  computer: '#c9ccce',
  strips: '#d8d9d6',
};
export const paperOf = (s: Style): string => PAPER[s];
/** 紙紋：每個點亮一點或暗一點 */
function speckle(ctx: Ctx, grain: (x: number, y: number) => number, power: number): void {
  const img = ctx.getImageData(0, 0, FACE_W, FACE_H);
  const d = img.data;
  for (let y = 0, i = 0; y < FACE_H; y++)
    for (let x = 0; x < FACE_W; x++, i += 4) {
      const g = (grain(x, y) - 0.5) * power;
      d[i] = d[i]! + g;
      d[i + 1] = d[i + 1]! + g;
      d[i + 2] = d[i + 2]! + g;
    }
  ctx.putImageData(img, 0, 0);
}
function pencil(ctx: Ctx, l: Layers, seed: number): void {
  const r = createRandom(`hatch-${seed}`);
  const { at } = l.anatomy;
  ctx.strokeStyle = '#3b3a3d';
  ctx.lineCap = 'round';
  /* 打草稿的線：中線、眼睛、鼻子、嘴巴，畫得很淡 */
  ctx.globalAlpha = 0.13;
  ctx.lineWidth = 1.4;
  for (const [x1, y1, x2, y2] of [
    [FACE_W / 2 + 2, 66, FACE_W / 2 - 3, 1040],
    [150, at.eye + 4, 752, at.eye - 3],
    [268, at.nose + 8, 640, at.nose + 5],
    [300, at.mouth, 604, at.mouth + 3],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  /* 用手指抹開的底色，再一層一層排線 */
  wash(ctx, l.tone, [62, 60, 64], (t) => clamp(t * 0.74 + Math.max(0, t - 0.55) * 0.5));
  const base = { len: 46, width: 1.5, full: 1, wobble: 2 };
  hatch(ctx, l.tone, r, { ...base, angle: -0.86, gap: 5, from: 0.12, alpha: 0.6 });
  hatch(ctx, l.tone, r, { ...base, angle: -0.6, gap: 5, from: 0.34, alpha: 0.62 });
  hatch(ctx, l.tone, r, { ...base, angle: -1.2, gap: 4.4, from: 0.56, alpha: 0.7 });
  ctx.globalAlpha = 0.94;
  ctx.drawImage(tinted(l.lines, '#29282b'), 0, 0);
  ctx.globalAlpha = 1;
  speckle(ctx, grainOf(seed), 12);
}
/** 把黑色的線換成別的顏色 */
function tinted(lines: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = sheet(FACE_W, FACE_H);
  c.drawImage(lines, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, FACE_W, FACE_H);
  return c.canvas;
}
function charcoal(ctx: Ctx, l: Layers, seed: number): void {
  const grain = grainOf(seed);
  const soft = sheet(FACE_W, FACE_H, true);
  wash(soft, l.tone, [0, 0, 0], (t) => t);
  const a = soft.getImageData(0, 0, FACE_W, FACE_H).data;
  soft.clearRect(0, 0, FACE_W, FACE_H);
  soft.drawImage(l.lines, 0, 0);
  const b = soft.getImageData(0, 0, FACE_W, FACE_H).data;
  const img = ctx.getImageData(0, 0, FACE_W, FACE_H);
  const d = img.data;
  const ink = [34, 31, 30];
  for (let y = 0, i = 0; y < FACE_H; y++)
    for (let x = 0; x < FACE_W; x++, i += 4) {
      const g = grain(x, y);
      const [t, n] = [a[i + 3]! / 255, b[i + 3]! / 255];
      /* 顆粒高的地方先沾到炭粉，越用力越填滿 */
      const rough = clamp((t * 1.28 - g * 0.72) * 2.4 + 0.12 * t);
      const smear = t * 0.42;
      const stroke = clamp((n * 1.5 - g * 0.55) * 1.5);
      const k = 1 - (1 - Math.max(rough * 0.84, smear)) * (1 - stroke * 0.94);
      for (let c = 0; c < 3; c++) d[i + c] = d[i + c]! + (ink[c]! - d[i + c]!) * k + (g - 0.5) * 10;
    }
  ctx.putImageData(img, 0, 0);
}
function inkPen(ctx: Ctx, l: Layers, seed: number): void {
  const r = createRandom(`ink-${seed}`);
  ctx.strokeStyle = '#17181d';
  ctx.lineCap = 'round';
  const base = { len: 70, width: 1.7, alpha: 1, wobble: 1 };
  hatch(ctx, l.tone, r, { ...base, angle: -0.8, gap: 7.5, from: 0.27, full: 0.75 });
  hatch(ctx, l.tone, r, { ...base, angle: 0.72, gap: 7.5, from: 0.46, full: 0.9 });
  hatch(ctx, l.tone, r, { ...base, angle: 0.02, gap: 6.5, from: 0.62, full: 1 });
  hatch(ctx, l.tone, r, { ...base, angle: -1.5, gap: 4.5, from: 0.76, full: 1 });
  ctx.globalAlpha = 1;
  /* 線條疊兩次：淡的地方也變成實線 */
  const lines = tinted(l.lines, '#17181d');
  ctx.drawImage(lines, 0, 0);
  ctx.drawImage(lines, 0, 0);
}
function computer(ctx: Ctx, l: Layers, light = 0): void {
  /* 證件照的背景：中間亮、旁邊暗 */
  const g = ctx.createRadialGradient(FACE_W / 2, 460, 60, FACE_W / 2, 520, 760);
  g.addColorStop(0, '#d9dcdd');
  g.addColorStop(1, '#979c9f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FACE_W, FACE_H);
  /* 人的範圍先鋪一層亮的膚色，再依明暗壓暗 */
  const c = sheet(TW, TH);
  const img = c.createImageData(TW, TH);
  for (let i = 0; i < l.tone.length; i++) {
    const t = l.tone[i]!;
    const v = (232 - t * 206 + light) | 0;
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v + 2;
    img.data[i * 4 + 3] = clamp(t * 40) * 255;
  }
  c.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c.canvas, 0, 0, FACE_W, FACE_H);
  ctx.globalAlpha = 0.8;
  /* 縮小再放大，讓線條變柔 */
  const soft = sheet(TW, TH);
  soft.imageSmoothingQuality = 'high';
  soft.drawImage(l.lines, 0, 0, TW, TH);
  ctx.drawImage(soft.canvas, 0, 0, FACE_W, FACE_H);
  ctx.restore();
}
/** 條狀拼臉：額頭、眼睛、鼻子、嘴巴、下巴各來自一張「照片」，切成橫條疊在一起 */
function strips(ctx: Ctx, face: Face, seed: number): void {
  const r = createRandom(`strips-${seed}`);
  const main = anatomyOf(face, seed).cuts;
  const to = [0, ...main, FACE_H];
  ctx.fillStyle = '#4d4a44';
  ctx.fillRect(0, 0, FACE_W, FACE_H);
  for (let i = 0; i < to.length - 1; i++) {
    const near = (v: number, by: number) =>
      Math.min(100, Math.max(0, Math.round(v + r.signed() * by)));
    const other: Face = {
      ...face,
      faceW: near(face.faceW, 22),
      jaw: near(face.jaw, 16),
      skin: near(face.skin, 15),
      hairTone: near(face.hairTone, 14),
      age: near(face.age, 12),
    };
    const l = layersOf(other, seed + i, PEN.strips);
    const c = sheet(FACE_W, FACE_H);
    computer(c, l, r.signed() * 16);
    const from = [0, ...l.anatomy.cuts, FACE_H];
    const [y0, y1] = [to[i]!, to[i + 1]!];
    const pad = i ? 7 : 0;
    const [dx, tilt] = [r.signed() * 15, r.signed() * 0.007];
    ctx.save();
    ctx.translate(FACE_W / 2 + dx, (y0 + y1) / 2);
    ctx.rotate(tilt);
    const h = y1 - y0 + pad;
    const w = FACE_W - 74;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(-w / 2 + 3, -h / 2 - pad / 2 + 4, w, h);
    ctx.drawImage(
      c.canvas,
      37,
      from[i]! - pad,
      w,
      from[i + 1]! - from[i]! + pad,
      -w / 2,
      -h / 2 - pad / 2,
      w,
      h,
    );
    ctx.fillStyle = '#f1efe8';
    ctx.fillRect(-w / 2, -h / 2 - pad / 2, w, 3.5);
    /* 右邊的分類標籤 */
    ctx.fillStyle = '#f1efe8';
    ctx.fillRect(w / 2 - 74, -h / 2 + 12, 66, 26);
    ctx.fillStyle = '#26282b';
    ctx.font = '600 17px "Cascadia Mono", Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${'HENMC'[i]}-${String(r.int(1, 99)).padStart(2, '0')}`, w / 2 - 41, -h / 2 + 26);
    ctx.restore();
  }
  speckle(ctx, grainOf(seed), 12);
}
/** 畫一張臉；同樣的內容不重畫 */
const kept = new Map<string, HTMLCanvasElement>();
export function portrait(face: Face, style: Style, seed: number): HTMLCanvasElement {
  const key = JSON.stringify([face, style, seed]);
  const got = kept.get(key);
  if (got) return got;
  const ctx = sheet(FACE_W, FACE_H, style !== 'computer');
  ctx.fillStyle = PAPER[style];
  ctx.fillRect(0, 0, FACE_W, FACE_H);
  if (style === 'strips') strips(ctx, face, seed);
  else {
    const l = layersOf(face, seed, PEN[style]);
    if (style === 'pencil') pencil(ctx, l, seed);
    else if (style === 'charcoal') charcoal(ctx, l, seed);
    else if (style === 'ink') inkPen(ctx, l, seed);
    else computer(ctx, l);
  }
  if (kept.size >= 8) kept.delete(kept.keys().next().value as string);
  kept.set(key, ctx.canvas);
  return ctx.canvas;
}

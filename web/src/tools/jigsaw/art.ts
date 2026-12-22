/** 拼圖的底圖與輸出的圖（畫布）：範例的海圖（本站自己畫的）、一段文字、自己的圖；切線、編號、單片 */
import { canvasToBlob, makeCanvas } from '@/core/image';
import {
  drawPicture,
  PICTURE_FONT,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import type { Cut } from './cut';
import type { JigsawDoc } from './model';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Cv = HTMLCanvasElement | OffscreenCanvas;

const FAMILY = { serif: PICTURE_SERIF, sans: PICTURE_FONT, mono: PICTURE_MONO } as const;

/** 範例：手繪風的海圖 */
export function sampleChart(): Picture {
  const ink = '#4a3622';
  const items: Shape[] = [];
  const p = (d: string, extra: Partial<Shape> = {}) =>
    items.push({
      type: 'path',
      d,
      stroke: ink,
      width: 4,
      join: 'round',
      cap: 'round',
      ...extra,
    } as Shape);
  for (let i = 1; i < 12; i++) p(`M${i * 100} 40V860`, { width: 1, opacity: 0.25 });
  for (let i = 1; i < 9; i++) p(`M40 ${i * 100}H1160`, { width: 1, opacity: 0.25 });
  p('M40 330C130 300 170 220 260 240S400 160 430 90 520 60 560 40H40Z', { fill: '#d9c08a' });
  p('M760 860C740 780 820 740 800 660S900 560 960 600 1090 560 1160 590V860Z', { fill: '#d9c08a' });
  p('M560 420C600 380 680 390 700 440S640 530 580 510 520 460 560 420Z', { fill: '#e0c993' });
  p('M620 400V340M608 340H632L628 318H612ZM620 318V300', { width: 6 });
  p('M590 330L540 312M650 330L700 312', { width: 3 });
  for (const [x, y] of [
    [430, 470],
    [455, 500],
    [410, 510],
    [440, 535],
  ] as const)
    p(`M${x} ${y}l10 -22l12 22Z`, { fill: '#8d7a5b', width: 3 });
  p('M900 640C820 560 760 600 720 560S560 580 470 505', {
    dash: [18, 14],
    stroke: '#a3261f',
    width: 5,
  });
  p('M404 440L456 492M456 440L404 492', { stroke: '#a3261f', width: 11 });
  for (const [x, y] of [
    [150, 560],
    [230, 640],
    [880, 180],
    [1000, 260],
    [330, 760],
    [760, 250],
  ] as const)
    p(`M${x} ${y}q14 -14 28 0t28 0t28 0`, { width: 3, opacity: 0.6 });
  /* 羅盤 */
  p('M1040 120L1056 190L1040 260L1024 190ZM970 190L1040 176L1110 190L1040 204Z', {
    fill: '#b89a5e',
    width: 3,
  });
  items.push({ type: 'circle', x: 1040, y: 190, r: 84, stroke: ink, width: 3 });
  const t = (x: number, y: number, text: string, size: number, rotate = 0, fill = ink) =>
    items.push({
      type: 'text',
      x,
      y,
      text,
      size,
      weight: 700,
      anchor: 'middle',
      family: PICTURE_SERIF,
      rotate,
      fill,
    });
  t(1040, 88, '北', 26);
  t(225, 130, '舊港鎮', 40, -8);
  t(1000, 740, '霧之岬', 44, 6);
  t(625, 466, '燈塔島', 28);
  t(430, 580, '沉船礁', 28, 0, '#a3261f');
  t(215, 720, '死 水 灣', 46, 12);
  t(840, 390, '夜裡別點燈', 30, -14, '#a3261f');
  items.push({ type: 'rect', x: 40, y: 40, w: 1120, h: 820, stroke: ink, width: 6 });
  items.push({ type: 'rect', x: 26, y: 26, w: 1148, h: 848, stroke: ink, width: 2 });
  return { width: 1200, height: 900, background: '#e9d6a6', items };
}

/** 一段文字：置中排在紙上，放不下時自動縮小 */
export function textPicture(
  d: Pick<JigsawDoc, 'text' | 'textSize' | 'font' | 'paper' | 'ink'>,
): Picture {
  const W = 1200;
  const H = 900;
  let size = d.textSize;
  let lines = wrapEstimated(d.text.trim() || ' ', size, W - 180);
  while (size > 16 && lines.length * size * 1.5 > H - 140) {
    size -= 2;
    lines = wrapEstimated(d.text.trim(), size, W - 180);
  }
  const y0 = H / 2 - ((lines.length - 1) * size * 1.5) / 2;
  return {
    width: W,
    height: H,
    background: d.paper,
    items: [
      { type: 'rect', x: 24, y: 24, w: W - 48, h: H - 48, stroke: d.ink, width: 2, opacity: 0.35 },
      ...lines.map(
        (text, i): Shape => ({
          type: 'text',
          x: W / 2,
          y: y0 + i * size * 1.5,
          text,
          size,
          anchor: 'middle',
          family: FAMILY[d.font],
          fill: d.ink,
        }),
      ),
    ],
  };
}

export function artSize(d: JigsawDoc): { width: number; height: number } {
  return d.source === 'image' && d.image
    ? { width: d.image.width, height: d.image.height }
    : { width: 1200, height: 900 };
}

/** 底圖的畫布（自己的圖還沒讀好時 null） */
export function drawArt(d: JigsawDoc, bitmap: ImageBitmap | null): Cv | null {
  if (d.source === 'image') {
    if (!bitmap) return null;
    const c = makeCanvas(bitmap.width, bitmap.height);
    (c.getContext('2d') as Ctx).drawImage(bitmap, 0, 0);
    return c;
  }
  const pic = d.source === 'text' ? textPicture(d) : sampleChart();
  const c = makeCanvas(pic.width, pic.height);
  drawPicture(c.getContext('2d') as Ctx, pic);
  return c;
}

/** 玩家 HTML 內嵌的圖：JPEG（透明的地方鋪紙色） */
export async function embedImage(art: Cv, paper: string): Promise<Blob> {
  const c = makeCanvas(art.width, art.height);
  const ctx = c.getContext('2d') as Ctx;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(art as CanvasImageSource, 0, 0);
  return canvasToBlob(c, 'image/jpeg', 0.9);
}

export interface OverlayStyle {
  names: boolean;
  missing: ReadonlySet<string>;
}
/** 切線與編號（預覽與主持人的對照圖） */
export function drawOverlay(ctx: Ctx, cut: Cut, o: OverlayStyle): void {
  const k = Math.sqrt((cut.width * cut.height) / cut.pieces.length) / 200;
  for (const p of cut.pieces) {
    if (!o.missing.has(p.name)) continue;
    ctx.fillStyle = 'rgb(20 22 26 / 0.72)';
    ctx.fill(new Path2D(p.d));
  }
  const lines = new Path2D(cut.lines);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgb(255 255 255 / 0.85)';
  ctx.lineWidth = 6 * k;
  ctx.stroke(lines);
  ctx.strokeStyle = '#1a1c20';
  ctx.lineWidth = 2.4 * k;
  ctx.stroke(lines);
  if (!o.names) return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${34 * k}px ${PICTURE_FONT}`;
  ctx.lineWidth = 7 * k;
  for (const p of cut.pieces) {
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText(p.name, p.cx, p.cy);
    ctx.fillStyle = '#1a1c20';
    ctx.fillText(p.name, p.cx, p.cy);
  }
}

/** 單片：透明背景，外圍留 2 px */
export function pieceCanvas(art: Cv, cut: Cut, i: number, outline: boolean): Cv {
  const p = cut.pieces[i];
  if (!p) throw new Error('沒有這一片');
  const pad = 2;
  const c = makeCanvas(p.w + pad * 2, p.h + pad * 2);
  const ctx = c.getContext('2d') as Ctx;
  ctx.translate(pad - p.x, pad - p.y);
  const path = new Path2D(p.d);
  ctx.save();
  ctx.clip(path);
  ctx.drawImage(art as CanvasImageSource, 0, 0);
  ctx.restore();
  if (outline) {
    ctx.strokeStyle = 'rgb(0 0 0 / 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke(path);
  }
  return c;
}

/** 切線 SVG：實際大小（公分），外框也畫，給裁切機、雷射切割或印出來剪 */
export function cutSvg(cut: Cut, printWidth: number): string {
  const h = Math.round((printWidth * 10 * cut.height) / cut.width) / 10;
  const sw = Math.round((cut.width / (printWidth * 10)) * 0.2 * 100) / 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${printWidth}cm" height="${h}cm" viewBox="0 0 ${cut.width} ${cut.height}"><g fill="none" stroke="#ff0000" stroke-width="${sw}"><path d="M0 0H${cut.width}V${cut.height}H0Z"/><path d="${cut.lines}"/></g></svg>`;
}

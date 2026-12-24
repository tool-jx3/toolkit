/** 會動的畫面、連續圖、資料卡 */
import {
  PICTURE_FONT,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { alpha, fitSize, line, mix, rect, text } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import { type Facts, factsOf } from './facts';
import { KIND } from './kinds';
import { colorsOf, type PlanetDoc, specOf } from './model';
import { createPlanet, type Planet, type PlanetSpec } from './render';

/** 一顆星球＋一張小畫布：每一格畫進去，再放大貼上（不抹平） */
export class PlanetSheet {
  readonly planet: Planet;
  readonly canvas = document.createElement('canvas');
  constructor(spec: PlanetSpec) {
    this.planet = createPlanet(spec);
    this.canvas.width = this.planet.width;
    this.canvas.height = this.planet.height;
  }
  draw(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    t: number,
    x: number,
    y: number,
    dot: number,
  ): void {
    const { width, height } = this.planet;
    const px = this.planet.frame(t);
    this.canvas
      .getContext('2d')
      ?.putImageData(
        new ImageData(new Uint8ClampedArray(px.buffer as ArrayBuffer), width, height),
        0,
        0,
      );
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.canvas, x, y, width * dot, height * dot);
  }
  /** 放大好的一格 */
  still(t: number, dot: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.planet.width * dot;
    c.height = this.planet.height * dot;
    const ctx = c.getContext('2d');
    if (ctx) this.draw(ctx, t, 0, 0, dot);
    return c;
  }
}
/** 第幾秒 → 第幾圈；照影格率一格一格跳，才像像素動畫 */
export const turnAt = (d: Pick<PlanetDoc, 'seconds' | 'fps' | 'reverse'>, t: number): number => {
  const frames = d.seconds * d.fps;
  const k = (Math.floor(t * d.fps + 1e-6) % frames) / frames;
  return d.reverse ? 1 - k : k;
};
export function planetClip(
  sheet: PlanetSheet,
  d: Pick<PlanetDoc, 'seconds' | 'fps' | 'reverse' | 'dot'>,
): PictureClip {
  const width = sheet.planet.width * d.dot;
  const height = sheet.planet.height * d.dot;
  return {
    width,
    height,
    duration: d.seconds,
    loop: true,
    frame: () => ({ width, height, items: [] }),
    render: (ctx, t) => sheet.draw(ctx, turnAt(d, t), 0, 0, d.dot),
  };
}
/** 連續圖最長的一邊（瀏覽器的畫布有上限） */
export const MAX_SHEET = 8192;
/** 太大時一格少畫幾個像素 */
export function sheetDot(planet: Pick<Planet, 'width' | 'height'>, d: PlanetDoc): number {
  const cols = Math.min(d.columns, d.shots);
  const rows = Math.ceil(d.shots / cols);
  const most = Math.floor(MAX_SHEET / Math.max(planet.width * cols, planet.height * rows));
  return Math.max(1, Math.min(d.dot, most));
}
export function sheetPicture(sheet: PlanetSheet, d: PlanetDoc): Picture {
  const cols = Math.min(d.columns, d.shots);
  const rows = Math.ceil(d.shots / cols);
  const dot = sheetDot(sheet.planet, d);
  const [w, h] = [sheet.planet.width * dot, sheet.planet.height * dot];
  const c = document.createElement('canvas');
  c.width = w * cols;
  c.height = h * rows;
  const ctx = c.getContext('2d');
  if (ctx)
    for (let i = 0; i < d.shots; i++)
      sheet.draw(
        ctx,
        d.reverse ? 1 - i / d.shots : i / d.shots,
        (i % cols) * w,
        Math.floor(i / cols) * h,
        dot,
      );
  return {
    width: c.width,
    height: c.height,
    items: [{ type: 'image', source: c, x: 0, y: 0, w: c.width, h: c.height }],
  };
}
export const CARD = { w: 1200, h: 720 };
export function cardPicture(d: PlanetDoc): Picture {
  const f = factsOf(d);
  /* 卡片上的星球自己畫一顆：背景透明、大小固定 */
  const sheet = new PlanetSheet({
    ...specOf(d),
    size: Math.min(110, d.size),
    back: 'clear',
    frame: 'fit',
  });
  const room =
    d.card === 'console' ? { x: 60, y: 150, w: 520, h: 470 } : { x: 70, y: 120, w: 500, h: 480 };
  const dot = Math.max(
    1,
    Math.floor(Math.min(room.w / sheet.planet.width, room.h / sheet.planet.height)),
  );
  const img = sheet.still(0.12, dot);
  const planet: Shape = {
    type: 'image',
    source: img,
    x: Math.round(room.x + (room.w - img.width) / 2),
    y: Math.round(room.y + (room.h - img.height) / 2),
    w: img.width,
    h: img.height,
  };
  return d.card === 'console' ? consoleCard(d, f, planet) : paperCard(d, f, planet);
}
function rowsOf(
  f: Facts,
  x: number,
  y: number,
  w: number,
  o: { label: string; value: string; rule: string; family: string; pitch: number },
): Shape[] {
  return f.rows.slice(0, 9).flatMap(([a, b], i): Shape[] => {
    const yy = y + i * o.pitch;
    const left = a ? 150 : 0;
    return [
      ...(a ? [text(a, x, yy, fitSize(a, 21, 140), { fill: o.label, family: o.family })] : []),
      text(b, x + left, yy, fitSize(b, 23, w - left, 11), {
        fill: o.value,
        weight: 600,
        family: o.family,
      }),
      line(x, yy + o.pitch / 2, x + w, yy + o.pitch / 2, { stroke: o.rule, width: 1.2 }),
    ];
  });
}
function noteOf(
  t: string,
  x: number,
  y: number,
  w: number,
  color: string,
  family: string,
): Shape[] {
  return wrapEstimated(t, 22, w)
    .slice(0, 4)
    .map((r, i) => text(r, x, y + i * 34, 22, { fill: color, family }));
}
function consoleCard(d: PlanetDoc, f: Facts, planet: Shape): Picture {
  const { w, h } = CARD;
  const glow = mix(colorsOf(d)[1] ?? '#7fd4ff', '#bff4ff', 0.55);
  const grid: Shape[] = [];
  for (let x = 60; x <= 580; x += 52)
    grid.push(line(x, 150, x, 620, { stroke: alpha(glow, 0.1), width: 1 }));
  for (let y = 150; y <= 620; y += 47)
    grid.push(line(60, y, 580, y, { stroke: alpha(glow, 0.1), width: 1 }));
  const corner = (x: number, y: number, a: number, b: number): Shape[] => [
    line(x, y, x + 34 * a, y, { stroke: glow, width: 3 }),
    line(x, y, x, y + 34 * b, { stroke: glow, width: 3 }),
  ];
  const pitch = Math.min(50, 360 / Math.max(1, f.rows.length));
  return {
    width: w,
    height: h,
    background: '#090d18',
    items: [
      rect(24, 24, w - 48, h - 48, { stroke: alpha(glow, 0.35), width: 2 }),
      ...grid,
      ...corner(52, 142, 1, 1),
      ...corner(588, 142, -1, 1),
      ...corner(52, 628, 1, -1),
      ...corner(588, 628, -1, -1),
      planet,
      text(f.name, 60, 88, fitSize(f.name, 50, 520, 18), {
        fill: '#f2fbff',
        weight: 800,
        family: PICTURE_FONT,
      }),
      text(KIND[d.kind].label, 640, 88, 24, { fill: glow, weight: 600 }),
      text(`#${String(d.seed).padStart(5, '0')}`, w - 60, 88, 24, {
        anchor: 'end',
        fill: alpha(glow, 0.75),
        family: PICTURE_MONO,
      }),
      line(640, 118, w - 60, 118, { stroke: alpha(glow, 0.5), width: 2 }),
      ...rowsOf(f, 640, 168, w - 700, {
        label: alpha(glow, 0.8),
        value: '#f2fbff',
        rule: alpha(glow, 0.16),
        family: PICTURE_FONT,
        pitch,
      }),
      ...noteOf(f.note, 640, 168 + f.rows.length * pitch + 26, w - 700, '#c4d4e4', PICTURE_FONT),
    ],
  };
}
function paperCard(d: PlanetDoc, f: Facts, planet: Shape): Picture {
  const { w, h } = CARD;
  const ink = '#2c2a33';
  const pitch = Math.min(48, 350 / Math.max(1, f.rows.length));
  return {
    width: w,
    height: h,
    background: '#f3eee2',
    items: [
      rect(40, 40, 560, h - 80, { fill: '#1b1a2c' }),
      planet,
      text(String(d.seed).padStart(5, '0'), 64, h - 68, 20, {
        fill: '#f3eee2',
        family: PICTURE_MONO,
        opacity: 0.7,
      }),
      text(f.name, 650, 110, fitSize(f.name, 58, w - 710, 18), {
        fill: ink,
        weight: 800,
        family: PICTURE_SERIF,
      }),
      line(650, 158, w - 60, 158, { stroke: ink, width: 3 }),
      ...rowsOf(f, 650, 200, w - 710, {
        label: '#7a7268',
        value: ink,
        rule: '#d6cdb8',
        family: PICTURE_SERIF,
        pitch,
      }),
      ...noteOf(f.note, 650, 200 + f.rows.length * pitch + 28, w - 710, '#4a4650', PICTURE_SERIF),
    ],
  };
}

/** 把一個判定的一格畫出來，與「六種排在一起」的整張 */
import { hashUnit } from '@/core/timeline/random';
import type { PictureClip } from '@/ui/PictureMotion';
import { type CutinDoc, type OpeningId, SIZES, type Verdict } from '../model';
import { acts, clamp01, easeInOut, easeOut, restTime, span } from '../timeline';
import { type Bitmaps, type Ctx, type Layer, layer, type Scene, TAU, tint } from './base';
import { BODY } from './bodies';
import {
  beams,
  burst,
  comets,
  cracks,
  drips,
  flickerAt,
  glints,
  glitch,
  glitchAt,
  has,
  orbits,
  shakeAt,
  shock,
} from './fx';
import { drawArcs, drawBig, drawMotto, drawTitle } from './letters';
import { surfaceLayer } from './surface';

/** 還沒整個亮起來時只看得到這個範圍；p：0～1 */
export function openingPath(kind: OpeningId, p: number, R: number): Path2D {
  const path = new Path2D();
  const r = R * 1.02;
  switch (kind) {
    case 'crescent': {
      /* 左邊的半圓固定，右邊的明暗界線從左緣掃到右緣 */
      const x = Math.cos(Math.PI * p);
      path.arc(0, 0, r, Math.PI / 2, (Math.PI * 3) / 2);
      path.ellipse(0, 0, Math.abs(x) * r, r, 0, -Math.PI / 2, Math.PI / 2, x > 0);
      break;
    }
    case 'ring':
      path.arc(0, 0, r, 0, TAU);
      if (p < 1) path.arc(0, 0, r * (1 - p) ** 0.5, 0, TAU, true);
      break;
    case 'slit': {
      const h = r * 1.4 * p;
      path.moveTo(-r, 0);
      path.quadraticCurveTo(0, -h * 1.45, r, 0);
      path.quadraticCurveTo(0, h * 1.45, -r, 0);
      break;
    }
    case 'rise':
      path.rect(-r, r - r * 2 * p, r * 2, r * 2 * p + 1);
      break;
    case 'iris':
      path.arc(0, 0, r * p ** 0.5, 0, TAU);
      break;
    case 'blinds':
      for (let i = 0; i < 9; i++)
        path.rect(-r, -r + (i / 9) * r * 2, r * 2, (r * 2 * Math.min(1, p * 1.05)) / 9);
      break;
  }
  return path;
}
/** 劇本名那一段先亮多少 */
const REST: Record<OpeningId, number> = {
  crescent: 0.23,
  ring: 0.16,
  slit: 0.1,
  rise: 0.2,
  iris: 0.24,
  blinds: 0.16,
};

export interface OneOptions {
  /** 正方形的邊長（原點在左上角） */
  side: number;
  bitmaps: Bitmaps;
}
/** 畫一個判定；ctx 的左上角是正方形的左上角 */
export function drawOne(ctx: Ctx, d: CutinDoc, v: Verdict, t: number, o: OneOptions): void {
  const m = ctx.getTransform();
  const k = Math.max(0.05, Math.hypot(m.a, m.b));
  const a = acts(d);
  const R = o.side * 0.335;
  const turn = easeOut(span(t, ...a.turn));
  const leave = span(t, ...a.exit);
  if (leave >= 1) return;
  const s: Scene = {
    d,
    v,
    tint: tint(v.tone, d.colors),
    bitmaps: o.bitmaps,
    t,
    a,
    R,
    k,
    turn,
    land: easeOut(span(t, ...a.land)),
    spin: t * 0.8 * (d.spin / 100),
    seed: d.seed * 131 + 7,
  };
  const body = BODY[d.body];
  const pixels = Math.ceil(o.side * k);
  const center = (c: Ctx) => {
    c.setTransform(k, 0, 0, k, pixels / 2, pixels / 2);
  };

  /* 形狀：表面＋細節，照外形裁好 */
  const { canvas: bodyLayer, ctx: b } = layer('body', pixels, pixels);
  center(b);
  const outline = body.outline(s);
  b.save();
  b.clip(outline);
  b.save();
  b.rotate((d.tilt * Math.PI) / 180 + (1 - turn) * -0.7);
  const wide = R * body.reach * 1.01;
  const flow = (d.flow / 100) * t;
  const surface = surfaceLayer({
    surface: d.surface,
    seed: d.seed,
    map: body.map,
    reach: body.reach * 1.01,
    size: wide * 2 * k,
    tint: s.tint,
    steps: d.steps,
    fill: Math.min(1, (d.fill / 100) * (body.fill ?? 1)),
    rim: body.rim,
    zoom: d.grain / 100,
    /* 變成整個形狀時快快轉半圈再慢下來 */
    du: flow * 0.045 + turn * 0.3,
    dv: flow * 0.018 + 0.37,
  });
  b.imageSmoothingQuality = 'high';
  b.drawImage(surface as CanvasImageSource, -wide, -wide, wide * 2, wide * 2);
  b.restore();
  body.over?.(b, s);
  b.restore();
  if (has(s, 'crack')) {
    b.save();
    b.clip(outline);
    cracks(b, s);
    b.restore();
  }

  /* 整張：後面的光 → 形狀 → 字 → 前面的特效 */
  const { canvas: page, ctx: c } = layer('page', pixels, pixels);
  center(c);
  const [sx, sy] = has(s, 'shake') ? shakeAt(s) : [0, 0];
  c.translate(sx, sy);
  const out = easeInOut(leave);
  const pop = 1 + 0.13 * Math.sin(Math.PI * clamp01(span(t, a.turn[0], a.land[1])));
  const zoom = pop * (d.exit === 'shrink' ? 1 - out : d.exit === 'burst' ? 1 + 0.25 * out : 1);
  c.scale(Math.max(0.001, zoom), Math.max(0.001, zoom));
  if (d.exit === 'shrink') c.rotate(out * 0.8);
  const dim = has(s, 'flicker') ? flickerAt(s) : 1;
  const veil = d.exit === 'close' || d.exit === 'shrink' || d.exit === 'burst' ? 1 : 1 - out;

  if (has(s, 'beams')) beams(c, s);
  if (turn > 0 && body.under) {
    c.save();
    c.globalAlpha = turn * turn * (1 - out) * dim;
    /* 有些形狀後面的東西會自己設透明度，先畫在另一張再疊上來 */
    const { canvas: back, ctx: u } = layer('back', pixels, pixels);
    center(u);
    body.under(u, s);
    c.drawImage(back as CanvasImageSource, -o.side / 2, -o.side / 2, pixels / k, pixels / k);
    c.restore();
  }
  if (has(s, 'orbit')) comets(c, s, false);

  c.save();
  const light = easeInOut(span(t, 0, a.light)) * REST[d.opening];
  const shut = d.exit === 'close' ? out : 0;
  const p = (light + (1 - light) * easeInOut(span(t, ...a.turn))) * (1 - shut);
  c.globalAlpha = Math.min(1, t / 0.12 + (t <= 0 ? 0 : 0.05)) * veil * dim;
  if (p < 0.999) {
    c.rotate(-0.42);
    c.clip(openingPath(d.opening, p, R * body.reach));
    c.rotate(0.42);
  }
  c.drawImage(bodyLayer as CanvasImageSource, -o.side / 2, -o.side / 2, pixels / k, pixels / k);
  c.restore();

  if (has(s, 'drip')) drips(c, s);
  if (has(s, 'shock')) shock(c, s);
  if (d.orbit) orbits(c, s);
  drawTitle(c, s);
  if (dim < 1) c.globalAlpha = 0.4 + 0.6 * dim;
  drawMotto(c, s, body.motto?.[0] ?? Math.max(1.14, body.reach + 0.09), body.motto?.[1]);
  drawArcs(c, s);
  drawBig(c, s);
  c.globalAlpha = 1;
  if (has(s, 'burst')) burst(c, s);
  if (has(s, 'orbit')) comets(c, s, true);
  if (has(s, 'glint')) glints(c, s);

  let done: Layer = page;
  const power = has(s, 'glitch') ? glitchAt(s) : 0;
  if (power > 0) {
    const g = layer('glitch', pixels, pixels);
    glitch(page, g.ctx, s, power);
    done = g.canvas;
  }
  if (d.exit === 'burst' && out > 0) {
    const g = layer('scatter', pixels, pixels);
    scatter(done, g.ctx, out, s.seed);
    done = g.canvas;
  }
  ctx.drawImage(done as CanvasImageSource, 0, 0, pixels / k, pixels / k);
}
/** 退場：整張碎成小方塊，外圈的先飛走 */
function scatter(from: Layer, ctx: Ctx, p: number, seed: number): void {
  const W = from.width;
  const n = 26;
  const u = W / n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n - 0.5;
      const y = (j + 0.5) / n - 0.5;
      const q = clamp01(p * 1.9 - 0.9 * hashUnit(seed, i, j));
      if (q >= 1) continue;
      const size = u * (1 - q);
      ctx.globalAlpha = 1 - q * 0.6;
      ctx.drawImage(
        from as CanvasImageSource,
        i * u,
        j * u,
        u,
        u,
        (i + 0.5) * u + x * W * 0.35 * q - size / 2,
        (j + 0.5) * u + y * W * 0.35 * q - W * 0.06 * q * q - size / 2,
        /* 還沒動的多畫半個像素，才不會有縫 */
        size + (q ? 0 : 0.5),
        size + (q ? 0 : 0.5),
      );
    }
  ctx.globalAlpha = 1;
}

/** 一個判定的動畫 */
export function cutinClip(d: CutinDoc, v: Verdict, bitmaps: Bitmaps): PictureClip {
  const [width, height] = SIZES[d.canvas];
  const side = Math.min(width, height);
  return {
    width,
    height,
    duration: d.seconds / 10,
    loop: false,
    frame: () => ({ width, height, items: [] }),
    render: (ctx, t) => {
      ctx.save();
      ctx.translate((width - side) / 2, (height - side) / 2);
      drawOne(ctx, d, v, t, { side, bitmaps });
      ctx.restore();
    },
  };
}
export const SHEET_CELL = 360;
/** 全部排在一起時每一格的左上角；最後一列不滿就置中 */
export function sheetGrid(n: number): { width: number; height: number; cells: [number, number][] } {
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4;
  const rows = Math.ceil(n / cols);
  return {
    width: cols * SHEET_CELL,
    height: rows * SHEET_CELL,
    cells: Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / cols);
      const inRow = row === rows - 1 ? n - cols * row : cols;
      return [((i % cols) + (cols - inRow) / 2) * SHEET_CELL, row * SHEET_CELL];
    }),
  };
}
/** 全部排在一起一次看：配布時的展示圖也用這張 */
export function sheetClip(d: CutinDoc, bitmaps: Bitmaps): PictureClip {
  const { width, height, cells } = sheetGrid(d.verdicts.length);
  return {
    width,
    height,
    duration: d.seconds / 10,
    loop: false,
    heavy: true,
    frame: () => ({ width, height, items: [] }),
    render: (ctx, t) => {
      for (const [i, v] of d.verdicts.entries()) {
        ctx.save();
        ctx.translate(...cells[i]!);
        drawOne(ctx, d, v, t, { side: SHEET_CELL, bitmaps });
        ctx.restore();
      }
    },
  };
}
export const clipOf = (d: CutinDoc, bitmaps: Bitmaps): PictureClip =>
  d.sheet ? sheetClip(d, bitmaps) : cutinClip(d, d.verdicts[d.current] ?? d.verdicts[0]!, bitmaps);
export const restOf = (d: CutinDoc): number => restTime(acts(d));

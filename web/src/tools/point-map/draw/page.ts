/**
 * 畫一頁（規格 F30、F60）：底 → 背景圖 → 路線 → 地點 → 小牌與標示 → 符號 → 塗鴉 → 標題。
 * 只吃 Edition 做出來的 PagePlan，不判斷「要不要給玩家看」；secret 的東西只會出現在 GM 版，畫成虛線加「未公開」。
 * 座標是紙上的 px，呼叫端先用 ctx.scale 換算，`k` 是倍率（陰影要自己乘）。
 */
import { contrastRatio, formatHex, hexRgba, parseColor } from '@/core/color';
import { fontCss } from '@/core/fonts';
import type { DrawableImage } from '@/core/image';
import { cumulativeLengths, type Point, pathLength, pointAtLength } from '@/core/path';
import {
  type Box,
  boxOf,
  centerOf,
  contains,
  doodlePoints,
  grow,
  markBox,
  outlineOf,
} from '../geometry';
import type { Doodle, InkId, Look, Mark, Place, Pt, Route, StyleId } from '../model';
import type { RouteLine } from '../routing';
import { S } from '../strings';
import { type Colors, colorsOf, nameFontOf, paletteOf, STYLE_SPECS, textFontOf } from '../themes';
import { drawGround } from './ground';
import {
  type Ctx,
  grainColor,
  hatch,
  jitter,
  offsetPath,
  trace,
  traceRounded,
  traceSmooth,
} from './pen';
import {
  BADGE_SIZE,
  CHIP_SIZE,
  GLYPH_MIN,
  glyphSize,
  HIDDEN_SIZE,
  hasGlyph,
  LABEL_SIZE,
  type Measure,
  nameLineHeight,
  type PagePlan,
  type PlacePlan,
} from './plan';
import { SYMBOL_PARTS } from './symbols';

export interface DrawOptions {
  /** 一個單位是幾個裝置像素 */
  k: number;
  /** 畫底（false＝透明；背景圖照畫） */
  ground: boolean;
  images: ReadonlyMap<string, DrawableImage>;
}

/** 畫圖時一直帶著的東西 */
interface Desk {
  ctx: Ctx;
  k: number;
  style: StyleId;
  c: Colors;
  look: Look;
  /** 手抖的風格 */
  rough: boolean;
  /** 這一頁的地點（塗鴉、符號畫在地點上時顏色不同） */
  places: readonly Place[];
}

/** 用畫布量字寬（和畫的時候同一個字型設定） */
export function canvasMeasurer(ctx: Ctx, look: Look): Measure {
  const name = nameFontOf(look);
  const text = textFontOf(look);
  const memo = new Map<string, number>();
  return (t, size, face) => {
    const key = `${face}${size}|${t}`;
    let w = memo.get(key);
    if (w === undefined) {
      ctx.font = fontCss(face === 'name' ? name : text, size);
      w = ctx.measureText(t).width;
      memo.set(key, w);
    }
    return w;
  };
}

/** 在 bg 上看不清楚（對比不到 3）的顏色往 toward 的方向調亮或調暗 */
function visibleOn(color: string, bg: string, toward: string): string {
  const from = parseColor(color);
  const to = parseColor(toward);
  if (!from || !to) return color;
  for (let t = 0; t <= 1; t += 0.15) {
    const mix = (a: number, b: number) => a + (b - a) * t;
    const out = { r: mix(from.r, to.r), g: mix(from.g, to.g), b: mix(from.b, to.b), a: 1 };
    if (contrastRatio(out, bg) >= 3) return formatHex(out);
  }
  return toward;
}

/** 塗鴉、符號的顏色：畫在地點上用地點的字色，畫在底上用底上的字色 */
function inkOf(d: Desk, ink: InkId, at: Pt): string {
  const { c } = d;
  const place = d.places.find((p) => contains(p, at));
  const bg =
    !place || d.style === 'chalk' ? c.ground : d.style === 'metro' ? c.tag : c.fills[place.tone];
  const base = place ? c.ink : c.onGround;
  if (ink === 'ink') return base;
  return visibleOn(ink === 'accent' ? c.accent : c.soft, bg, base);
}

/** 線的顏色：黑板是有顆粒的粉筆 */
const strokeOf = (d: Desk, color: string) =>
  d.style === 'chalk' ? grainColor(d.ctx, color, 0.75) : color;

function shadow(d: Desk, y: number, blur: number, alpha: number): void {
  d.ctx.shadowColor = `rgba(0,0,0,${alpha})`;
  d.ctx.shadowBlur = blur * d.k;
  d.ctx.shadowOffsetX = 0;
  d.ctx.shadowOffsetY = y * d.k;
}

function roundBox(ctx: Ctx, b: Box, r: number): void {
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, Math.min(r, b.w / 2, b.h / 2));
}

/** 置中的一行字（垂直置中用字級算，不同字型看起來才一致） */
function centerText(
  d: Desk,
  text: string,
  x: number,
  y: number,
  size: number,
  face: 'name' | 'text',
) {
  const { ctx } = d;
  ctx.font = fontCss(face === 'name' ? nameFontOf(d.look) : textFontOf(d.look), size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y + size * 0.355);
}

/* ---------- 路線 ---------- */

/** 兩端往地點底下延伸一點（地點畫在上面，不會露出縫） */
function extend(pts: readonly Point[], by: number): Point[] {
  if (pts.length < 2) return [...pts];
  const out = pts.map((p) => ({ ...p }));
  for (const [i, j] of [
    [0, 1],
    [out.length - 1, out.length - 2],
  ]) {
    const L = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) || 1;
    out[i].x += ((pts[i].x - pts[j].x) / L) * by;
    out[i].y += ((pts[i].y - pts[j].y) / L) * by;
  }
  return out;
}

/** 沿路每隔 every 一根橫線（樓梯） */
function rungs(ctx: Ctx, pts: readonly Point[], half: number, every: number): void {
  const cum = cumulativeLengths(pts);
  const L = cum[cum.length - 1];
  ctx.beginPath();
  for (let s = every * 0.6; s < L; s += every) {
    const p = pointAtLength(pts, s, { lengths: cum });
    ctx.moveTo(p.x - p.ty * half, p.y + p.tx * half);
    ctx.lineTo(p.x + p.ty * half, p.y - p.tx * half);
  }
  ctx.stroke();
}

/** 單向的箭頭：尖端在路的 s 處 */
function arrowHead(ctx: Ctx, line: RouteLine, s: number, size: number, back: boolean): void {
  const p = pointAtLength(line.pts, s);
  const dir = back ? -1 : 1;
  const [tx, ty] = [p.tx * dir, p.ty * dir];
  const at = (a: number, b: number) => ({ x: p.x - tx * a - ty * b, y: p.y - ty * a + tx * b });
  ctx.beginPath();
  trace(ctx, [at(0, 0), at(size, size * 0.62), at(size * 0.68, 0), at(size, -size * 0.62)], true);
  ctx.fill();
}

function drawRoute(d: Desk, route: Route, line: RouteLine): void {
  if (line.touching) return;
  const { ctx, c, style } = d;
  const w = STYLE_SPECS[style].routeWidth * d.look.weight;
  const color = c.lines?.[route.kind] ?? c.route;
  const strip = style === 'cutout' || style === 'metro';
  const pts = extend(line.pts, 10);
  const body = d.rough ? jitter(pts, false, 1.1, 24, route.id) : pts;
  const draw = (list: readonly Point[]) => {
    ctx.beginPath();
    if (d.rough) traceSmooth(ctx, list);
    else traceRounded(ctx, list, style === 'metro' ? 26 : 14);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  const dashed = route.kind === 'secret';
  if (strip) {
    if (style === 'metro') {
      /* 外面一圈底色：交叉的路線分得開 */
      ctx.strokeStyle = c.ground;
      ctx.lineWidth = w + 6;
      draw(body);
    }
    if (dashed) ctx.setLineDash([w * 0.9, w * 0.55]);
    ctx.save();
    if (style === 'cutout') shadow(d, 3, 6, 0.35);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    draw(body);
    ctx.restore();
    ctx.setLineDash([]);
    ctx.strokeStyle = style === 'metro' ? c.ground : hexRgba(c.routeInk, 0.55);
    if (route.kind === 'stairs') {
      ctx.lineWidth = Math.max(1.5, w * 0.16);
      rungs(ctx, line.pts, w / 2, w * 0.62);
    } else if (route.kind === 'ride') {
      ctx.lineWidth = Math.max(1.5, w * 0.14);
      ctx.setLineDash([w * 0.8, w * 0.6]);
      draw(body);
      ctx.setLineDash([]);
    }
  } else {
    ctx.strokeStyle = strokeOf(d, color);
    ctx.lineWidth = w;
    if (dashed) {
      ctx.lineCap = 'round';
      ctx.setLineDash([w * 0.4, w * 2.6]);
      ctx.lineWidth = w * 1.15;
      draw(body);
    } else if (route.kind === 'ride' || route.kind === 'stairs') {
      const half = w * 0.9 + 4;
      ctx.lineWidth = w * 0.62;
      for (const side of [-half, half])
        draw(
          d.rough
            ? jitter(offsetPath(pts, side), false, 0.9, 24, `${route.id}${side}`)
            : offsetPath(pts, side),
        );
      if (route.kind === 'stairs') rungs(ctx, line.pts, half, half * 1.05);
      else {
        ctx.setLineDash([w * 2.4, w * 2]);
        draw(body);
      }
      ctx.setLineDash([]);
    } else {
      draw(body);
      /* 手繪的筆會描第二次 */
      if (style === 'notebook') {
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = w * 0.5;
        draw(jitter(pts, false, 2, 30, `${route.id}b`));
        ctx.globalAlpha = 1;
      }
    }
  }
  if (route.way !== 'both') {
    const back = route.way === 'back';
    const size = Math.min(strip ? w * 0.95 : 13 + w * 1.4, line.length * 0.6);
    ctx.fillStyle = strip ? c.routeInk : strokeOf(d, color);
    if (style === 'metro') ctx.fillStyle = c.ground;
    const inset = strip ? Math.min(5, line.length * 0.1) : 1;
    arrowHead(ctx, line, back ? inset : line.length - inset, size, back);
    /* 長的路在起點那一側再放一個（終點那個可能被編號蓋住） */
    if (line.length > 150) arrowHead(ctx, line, line.length * (back ? 0.75 : 0.25), size, back);
  }
  ctx.restore();
}

/** 種類的記號（門、鎖、密、樓梯、車）：一塊小圓牌 */
function drawGlyph(d: Desk, route: Route, line: RouteLine): void {
  if (!hasGlyph(route)) return;
  const size = glyphSize(line);
  if (size < GLYPH_MIN) return;
  const { ctx, c } = d;
  const { x, y } = line.joint;
  const r = size / 2;
  const color = c.lines?.[route.kind] ?? c.routeInk;
  ctx.save();
  if (d.style === 'cutout') shadow(d, 2, 4, 0.35);
  ctx.fillStyle = c.tag;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = strokeOf(d, color);
  ctx.lineWidth = Math.max(1.2, size * 0.075);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.scale(r, r);
  ctx.lineWidth = 0.15;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  switch (route.kind) {
    case 'door':
      ctx.strokeRect(-0.32, -0.55, 0.64, 1.1);
      ctx.beginPath();
      ctx.arc(0.14, 0.06, 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'locked':
      ctx.beginPath();
      ctx.arc(0, -0.16, 0.26, Math.PI, 0);
      ctx.lineTo(0.26, 0);
      ctx.moveTo(-0.26, -0.16);
      ctx.lineTo(-0.26, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-0.44, -0.06, 0.88, 0.62, 0.1);
      ctx.fill();
      break;
    case 'stairs':
      ctx.beginPath();
      trace(
        ctx,
        [
          [-0.56, 0.42],
          [-0.2, 0.42],
          [-0.2, 0.06],
          [0.14, 0.06],
          [0.14, -0.3],
          [0.5, -0.3],
          [0.5, -0.5],
        ].map(([px, py]) => ({ x: px, y: py })),
      );
      ctx.stroke();
      break;
    case 'ride':
      ctx.beginPath();
      trace(
        ctx,
        [
          [-0.6, 0.22],
          [-0.6, -0.04],
          [-0.36, -0.1],
          [-0.2, -0.38],
          [0.22, -0.38],
          [0.4, -0.08],
          [0.6, 0],
          [0.6, 0.22],
        ].map(([px, py]) => ({ x: px, y: py })),
        true,
      );
      ctx.fill();
      for (const wx of [-0.32, 0.34]) {
        ctx.beginPath();
        ctx.arc(wx, 0.26, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'secret':
      ctx.scale(1 / r, 1 / r);
      centerText(d, S.sheet.secretMark, 0, 0, size * 0.56, 'text');
      break;
  }
  ctx.restore();
}

/* ---------- 地點 ---------- */

function drawPlace(d: Desk, plan: PlacePlan): void {
  const { ctx, c, style } = d;
  const p = plan.place;
  const fill = c.fills[p.tone] ?? c.fills[0];
  const base = outlineOf(p);
  const edge =
    style === 'cutout'
      ? jitter(base, true, 1.3, 30, p.id)
      : d.rough
        ? jitter(base, true, 1.2, 26, p.id)
        : base;
  const path = (pts: readonly Point[]) => {
    ctx.beginPath();
    trace(ctx, pts, true);
  };
  ctx.save();
  ctx.lineJoin = 'round';
  const dash = p.secret ? [9, 7] : [];
  if (style === 'cutout') {
    if (p.secret) {
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = fill;
      path(edge);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.onGround;
      ctx.lineWidth = 2.5;
      ctx.setLineDash(dash);
      ctx.stroke();
    } else {
      ctx.save();
      shadow(d, 5, 11, 0.42);
      ctx.fillStyle = fill;
      path(edge);
      ctx.fill();
      ctx.restore();
      /* 紙的厚度：裡面一圈亮邊 */
      ctx.save();
      path(edge);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = hexRgba(c.ink, 0.16);
      ctx.lineWidth = 1;
      path(edge);
      ctx.stroke();
    }
  } else if (style === 'metro') {
    ctx.fillStyle = c.tag;
    path(edge);
    ctx.fill();
    ctx.strokeStyle = fill;
    ctx.lineWidth = 5;
    ctx.setLineDash(dash);
    ctx.stroke();
  } else if (style === 'line') {
    ctx.fillStyle = fill;
    path(edge);
    ctx.fill();
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 2.2;
    ctx.setLineDash(dash);
    ctx.stroke();
  } else {
    /* 手繪、黑板：先蓋掉後面的路線，再塗色、描兩次邊 */
    const box = boxOf(p);
    ctx.save();
    path(edge);
    ctx.fillStyle = style === 'notebook' ? c.fills[0] : c.ground;
    ctx.fill();
    ctx.clip();
    if (style === 'chalk') {
      ctx.strokeStyle = strokeOf(d, fill);
      hatchChalk(d, box, fill, p.id);
    } else if (p.tone > 0) hatch(ctx, box, fill, 0.62, 13, p.id);
    ctx.restore();
    ctx.strokeStyle = strokeOf(d, style === 'chalk' ? fill : c.ink);
    ctx.lineWidth = style === 'chalk' ? 4 : 2.6;
    ctx.setLineDash(dash);
    path(edge);
    ctx.stroke();
    if (!p.secret) {
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = style === 'chalk' ? 2.4 : 1.4;
      path(jitter(base, true, 2.4, 34, `${p.id}b`));
      ctx.stroke();
    }
  }
  ctx.restore();

  /* 名字 */
  ctx.save();
  ctx.fillStyle = c.ink;
  const step = nameLineHeight(plan.size);
  plan.lines.forEach((ln, i) => {
    centerText(
      d,
      ln,
      plan.center.x,
      plan.center.y + (i - (plan.lines.length - 1) / 2) * step,
      plan.size,
      'name',
    );
  });
  ctx.restore();
}

/** 粉筆側著塗：淡淡的一層顆粒 */
function hatchChalk(d: Desk, box: Box, color: string, seed: string): void {
  d.ctx.save();
  d.ctx.globalAlpha = 0.2;
  d.ctx.fillStyle = grainColor(d.ctx, color, 0.95);
  d.ctx.fillRect(box.x, box.y, box.w, box.h);
  d.ctx.restore();
  hatch(d.ctx, box, color, 0.07, 10, seed);
}

function drawNumber(d: Desk, plan: PlacePlan): void {
  if (!plan.no) return;
  const { ctx, c, style } = d;
  const { x, y } = plan.noAt;
  const size = plan.noSize;
  const box = plan.noBox;
  const h = box.h;
  const tone = c.fills[plan.place.tone] ?? c.fills[0];
  ctx.save();
  ctx.save();
  if (style === 'cutout') shadow(d, 2, 5, 0.4);
  const solid = style === 'cutout' || style === 'metro' || style === 'line';
  ctx.fillStyle =
    style === 'metro' ? tone : solid ? c.accent : style === 'chalk' ? c.ground : c.tag;
  roundBox(ctx, box, h / 2);
  ctx.fill();
  ctx.restore();
  if (!solid) {
    ctx.strokeStyle = strokeOf(d, style === 'chalk' ? tone : c.ink);
    ctx.lineWidth = 2.4;
    roundBox(ctx, box, h / 2);
    ctx.stroke();
  } else if (style === 'metro') {
    ctx.strokeStyle = c.tag;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = style === 'metro' ? c.tag : solid ? c.onAccent : c.ink;
  centerText(d, plan.no, x, y, size, 'text');
  ctx.restore();
}

/** 小牌上的字：放不下時縮小 */
function plaque(
  d: Desk,
  box: Box,
  text: string,
  size: number,
  look: {
    fill: string;
    ink: string;
    line?: string;
    dash?: boolean;
    radius?: number;
    lift?: boolean;
  },
): void {
  const { ctx } = d;
  ctx.save();
  ctx.save();
  if (look.lift) shadow(d, 2, 4, 0.32);
  ctx.fillStyle = look.fill;
  roundBox(ctx, box, look.radius ?? box.h / 2);
  ctx.fill();
  ctx.restore();
  if (look.line) {
    ctx.strokeStyle = look.line;
    ctx.lineWidth = 1.5;
    if (look.dash) ctx.setLineDash([5, 4]);
    roundBox(ctx, box, look.radius ?? box.h / 2);
    ctx.stroke();
  }
  ctx.fillStyle = look.ink;
  centerText(d, text, box.x + box.w / 2, box.y + box.h / 2, size, 'text');
  ctx.restore();
}

function drawChips(d: Desk, plan: PlacePlan): void {
  const { ctx, c } = d;
  for (const chip of plan.chips) {
    if (chip.kind === 'tag') {
      plaque(d, chip.box, chip.text, CHIP_SIZE, {
        fill: c.tag,
        ink: c.tagInk,
        line: hexRgba(c.tagInk, 0.55),
        radius: 5,
        lift: d.style === 'cutout',
      });
      continue;
    }
    /* 出沒：左邊一個小人頭 */
    const b = chip.box;
    plaque(d, b, '', CHIP_SIZE, { fill: c.accent, ink: c.onAccent, lift: d.style === 'cutout' });
    ctx.save();
    ctx.fillStyle = c.onAccent;
    ctx.beginPath();
    ctx.arc(b.x + 13, b.y + b.h / 2 - 3.4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x + 13, b.y + b.h / 2 + 6.4, 5.6, Math.PI, 0);
    ctx.fill();
    centerText(d, chip.text, b.x + 23 + (b.w - 32) / 2, b.y + b.h / 2, CHIP_SIZE, 'text');
    ctx.restore();
  }
}

/** 「未公開」的小牌 */
function drawHidden(d: Desk, plan: PlacePlan): void {
  if (!plan.hidden) return;
  plaque(d, plan.hidden, S.sheet.hidden, HIDDEN_SIZE, {
    fill: d.c.tag,
    ink: d.c.tagInk,
    line: d.c.accent,
    dash: true,
    radius: 4,
  });
}

/* ---------- 符號與塗鴉 ---------- */

export function drawMark(d: Desk, m: Mark): void {
  const { ctx, c, style } = d;
  const color = inkOf(d, m.ink, m);
  const paint = strokeOf(d, color);
  const u = m.size / 2;
  /* 色塊上挖空的顏色：下面是什麼就是什麼 */
  const on = d.places.find((p) => contains(p, m));
  const back = !on || style === 'chalk' ? c.ground : style === 'metro' ? c.tag : c.fills[on.tone];
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate((m.turn * Math.PI) / 180);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  SYMBOL_PARTS[m.symbol].forEach((part, i) => {
    const flat = part.pts.map((q) => ({ x: q.x * u, y: q.y * u }));
    const pts = d.rough
      ? jitter(flat, !!part.closed, Math.min(1.1, m.size * 0.01), 16, `${m.id}${i}`)
      : flat;
    ctx.beginPath();
    trace(ctx, pts, part.closed);
    if (part.solid || part.blank) {
      ctx.fillStyle = part.blank ? back : paint;
      if (part.closed) ctx.fill();
    }
    ctx.strokeStyle = part.blank ? back : paint;
    ctx.lineWidth = Math.max(1.4, m.size * 0.052) * (part.w ?? 1);
    if (!part.blank || !part.closed) ctx.stroke();
  });
  ctx.restore();
}

/** hidden：GM 版裡未公開的，畫成淡一點的虛線 */
export function drawDoodle(d: Desk, s: Doodle, hidden = false): void {
  const { ctx } = d;
  const pts = doodlePoints(s);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = strokeOf(d, inkOf(d, s.ink, pts[pts.length >> 1]));
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = s.width;
  if (hidden) {
    ctx.globalAlpha = 0.6;
    ctx.setLineDash([s.width + 6, s.width * 2 + 5]);
  }
  ctx.beginPath();
  if (pts.length === 1 || pathLength(pts) < 0.5) {
    ctx.arc(pts[0].x, pts[0].y, s.width / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    traceSmooth(ctx, pts);
    ctx.stroke();
  }
  ctx.restore();
}

/** 未公開的符號（GM 版）：外面一圈虛線 */
function ringHidden(d: Desk, b: Box): void {
  const { ctx } = d;
  ctx.save();
  ctx.strokeStyle = inkOf(d, 'accent', centerOf(b));
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  roundBox(ctx, b, 8);
  ctx.stroke();
  ctx.restore();
}

/* ---------- 整頁 ---------- */

export const deskOf = (ctx: Ctx, look: Look, k: number, places: readonly Place[] = []): Desk => ({
  ctx,
  k,
  style: look.style,
  c: colorsOf(look),
  look,
  rough: look.style === 'notebook' || look.style === 'chalk',
  places,
});

/** 紙（底）：編輯畫面自己快取，匯出時直接畫 */
export function drawSheet(ctx: Ctx, look: Look, w: number, h: number, k: number): void {
  drawGround(ctx, look.style, { ...colorsOf(look), grid: paletteOf(look).grid }, w, h, k);
}

export function drawPage(ctx: Ctx, look: Look, plan: PagePlan, o: DrawOptions): void {
  const d = deskOf(ctx, look, o.k, plan.page.places);
  const { page } = plan;
  if (o.ground) drawSheet(ctx, look, page.w, page.h, o.k);
  const b = page.backdrop;
  const img = b && o.images.get(b.image.id);
  if (b && img) {
    ctx.save();
    ctx.globalAlpha = b.opacity;
    ctx.beginPath();
    ctx.rect(0, 0, page.w, page.h);
    ctx.clip();
    ctx.drawImage(img, b.x, b.y, b.image.width * b.scale, b.image.height * b.scale);
    ctx.restore();
  }
  for (const r of plan.routes) drawRoute(d, r, plan.lines.get(r.id) as RouteLine);
  /* 重疊的地點之間沒有路，記號要畫在地點上面 */
  for (const r of plan.routes) {
    const line = plan.lines.get(r.id) as RouteLine;
    if (!line.touching) drawGlyph(d, r, line);
  }
  for (const p of plan.places) drawPlace(d, p);
  for (const p of plan.places) {
    drawChips(d, p);
    drawNumber(d, p);
    drawHidden(d, p);
  }
  for (const r of plan.routes) {
    const line = plan.lines.get(r.id) as RouteLine;
    if (line.touching) drawGlyph(d, r, line);
  }
  const c = d.c;
  for (const l of plan.labels)
    plaque(d, l.box, l.text, LABEL_SIZE, {
      fill: d.style === 'cutout' || d.style === 'metro' ? c.tag : hexRgba(c.tag, 0.94),
      ink: c.tagInk,
      line: d.style === 'metro' ? hexRgba(c.tagInk, 0.35) : undefined,
      radius: d.style === 'cutout' ? 3 : 6,
      lift: d.style === 'cutout',
    });
  for (const g of plan.badges)
    plaque(d, g.box, g.text, BADGE_SIZE, {
      fill: g.secret ? c.tag : c.accent,
      ink: g.secret ? c.tagInk : c.onAccent,
      line: g.secret ? c.accent : undefined,
      dash: g.secret,
      radius: 6,
      lift: d.style === 'cutout',
    });
  for (const m of page.marks) {
    drawMark(d, m);
    if (plan.hidden.has(m.id)) ringHidden(d, grow(markBox(m), 5));
  }
  for (const s of page.doodles) drawDoodle(d, s, plan.hidden.has(s.id));
  ctx.save();
  ctx.fillStyle = c.onGround;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (const t of plan.title) {
    ctx.font = fontCss(nameFontOf(look), t.size);
    ctx.fillText(t.text, t.at.x, t.at.y + t.size * 0.9);
  }
  ctx.restore();
}

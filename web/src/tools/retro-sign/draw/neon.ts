/**
 * 霓虹：玻璃管沿著字的中心線彎（筆畫很粗的字型改成沿著字的邊），從一筆接到下一筆的地方塗黑，
 * 兩頭彎進去、套黑色的膠套，每隔一段有固定座。底板是烤漆的鐵板，或只有角鐵焊的架子。
 * 不亮的時候是乳白帶一點顏色的玻璃管；亮的時候中間最白、外面是顏色。
 */
import { makeCanvas } from '@/core/image';
import { MITER } from '@/core/lettering';
import {
  type Bitmap,
  centreLines,
  erode,
  inkWidth,
  type Pt,
  rimOf,
  type Stroke,
} from '@/core/lettering/skeleton';
import { ICONS, pathLines } from '../icons';
import { letterCount } from '../model';
import {
  drawText,
  faceCss,
  type Letter,
  type Letters,
  layRows,
  type TextBlock,
  writeLetter,
} from '../text';
import { layFace } from './face';
import type { Job, Lit, Piece } from './job';
import {
  type Box,
  type Ctx,
  context,
  fillBox,
  halo,
  hexRgb,
  inset,
  linear,
  mixRgb,
  type Rgb,
  rgbCss,
  type Sheet,
  sameSheet,
  shadowOf,
  sheet,
  spread,
  stamp,
  strokeBox,
  type Work,
} from './kit';
import { drawBolt, type Spot, weatherMetal } from './metal';
import { rand } from './noise';

/* ---------- 字 → 管子 ---------- */

const EM = 200;
const PAD = 24;

export interface Bend {
  /** 以字身中心為原點、字身高 1 */
  strokes: Stroke[];
  /** 線的總長（字身的倍數）：越長表示筆畫越密，管子要細一點 */
  length: number;
  /** 筆畫多粗（字身的倍數） */
  thick: number;
}

const bends = new Map<string, Bend>();

/** 筆畫比這個粗（字身的倍數）就改成沿著字的邊 */
const FAT = 0.195;

/** 點陣（字身 em 像素、置中）→ 管子：rim＝沿著字的邊走 */
export function bendOf(bmp: Bitmap, em: number, rim: boolean): Bend {
  const lines = centreLines(rim ? rimOf(bmp, Math.round(em * 0.04)) : bmp);
  let length = 0;
  const strokes = lines.map((s): Stroke => {
    const points = s.points.map(
      ([x, y]): Pt => [(x + 0.5 - bmp.w / 2) / em, (y + 0.5 - bmp.h / 2) / em],
    );
    for (let i = 1; i < points.length; i++)
      length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    return { points, closed: s.closed, free: s.free };
  });
  return { strokes, length, thick: inkWidth(bmp, erode(bmp)) / em };
}

/** 一個字的中心線；同一個字型的同一個字只算一次 */
export function bendLetter(l: Pick<Letter, 'ch' | 'face' | 'adv' | 'mid'>, rim: boolean): Bend {
  const key = `${faceCss(l.face, 1)}\n${l.ch}\n${rim}`;
  const old = bends.get(key);
  if (old) return old;
  const w = Math.ceil(Math.max(1, l.adv) * EM) + PAD * 2;
  const h = Math.ceil(EM * 1.3) + PAD * 2;
  const c = makeCanvas(w, h);
  const ctx = context(c, true);
  ctx.font = faceCss(l.face, EM);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(l.ch, w / 2 - (l.adv * EM) / 2, h / 2 + l.mid * EM);
  const { data } = ctx.getImageData(0, 0, w, h);
  const bits = new Uint8Array(w * h);
  for (let i = 0; i < bits.length; i++) bits[i] = data[i * 4 + 3] > 127 ? 1 : 0;
  const out = bendOf({ data: bits, w, h }, EM, rim);
  bends.set(key, out);
  if (bends.size > 600) bends.delete(bends.keys().next().value as string);
  return out;
}

/**
 * 這一塊字要不要沿著字的邊走：筆畫簡單的字量得出字型多粗，密的字量不出來，所以看最粗的那一個；
 * Dela Gothic One 一律沿著邊（密的字用中心線會糊在一起）。
 */
const isFat = (b: Pick<TextBlock, 'letters'>): boolean =>
  b.letters.some((l) => l.face.family === 'Dela Gothic One' || bendLetter(l, false).thick > FAT);

/** 沿著邊走時，一個字的管子最長幾個字身：再長，內外兩條就黏在一起 */
const RIM_MOST = 7.2;
/** 走中心線時，墨最多佔字身的幾成：再滿，筆畫已經連成一塊，削不出原來的樣子 */
const INK_MOST = 0.62;

/** 這個字彎出來會不會糊：b 是中心線或（rim）沿著邊走的管子 */
export const muddled = (b: Bend, rim: boolean): boolean =>
  rim ? b.length > RIM_MOST : b.length * b.thick > INK_MOST;

/** 這幾行字用這個字型彎不成讀得出來的管子（要換筆畫細的字型來彎） */
export function tooDense(rows: readonly string[], l: Letters): boolean {
  const { letters } = layRows(rows, l);
  const rim = isFat({ letters });
  return letters.some((q) => muddled(bendLetter(q, rim), rim));
}

/** 一組管子：同一盞燈（一個字、圖案、外框…）的全部線段（單位座標） */
interface Tube {
  lamp: number;
  color: Rgb;
  width: number;
  /** 字身（圖案是一半的寬）：接段多長以它為準 */
  size: number;
  strokes: Stroke[];
}

function letterTubes(
  b: TextBlock,
  color: Rgb,
  width: number,
  lampOf: (i: number) => number,
): Tube[] {
  /* 鐵皮字：燈管走在每一筆的正中間，兩頭縮在鐵皮裡面 */
  if (b.letters.some((l) => l.pen))
    return b.letters.map((l) => {
      const w = writeLetter(l, l.pen?.bold ?? 0);
      return {
        lamp: lampOf(l.index),
        color,
        width: Math.min(width, w.weight * 0.36),
        size: Math.sqrt(l.sx * l.sy),
        strokes: w.strokes.map((s) => shorten(s, w.weight * 0.45)),
      };
    });
  const rim = isFat(b);
  return b.letters.map((l) => {
    const cos = Math.cos(l.turn);
    const sin = Math.sin(l.turn);
    const { strokes } = bendLetter(l, rim);
    return {
      lamp: lampOf(l.index),
      color,
      width,
      size: Math.sqrt(l.sx * l.sy),
      strokes: strokes.map((s) => ({
        closed: s.closed,
        free: s.free,
        points: s.points.map(([x, y]): Pt => {
          const u = x * l.sx;
          const v = y * l.sy;
          return [l.x + u * cos - v * sin, l.y + u * sin + v * cos];
        }),
      })),
    };
  });
}

/** 自己的盡頭各縮短 by（太短的一筆至少留三分之一） */
function shorten(s: Stroke, by: number): Stroke {
  if (s.closed) return s;
  let points = s.points;
  let total = 0;
  for (let i = 1; i < points.length; i++)
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  const cut = Math.min(by, total / 3);
  for (const n of [0, 1]) {
    if (!s.free || s.free[n]) {
      const p = [...points];
      let left = cut;
      while (p.length > 1) {
        const d = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
        if (d > left) {
          const t = left / d;
          p[0] = [p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] + (p[1][1] - p[0][1]) * t];
          break;
        }
        left -= d;
        p.shift();
      }
      points = p;
    }
    points = [...points].reverse();
  }
  return { ...s, points };
}

/** 燈管後面的鐵皮字：深一點的燈管色，邊緣一圈亮邊 */
function drawPlates(ctx: Ctx, b: TextBlock, color: Rgb): void {
  const all = b.letters.map((l) => writeLetter(l, l.pen?.bold ?? 0));
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.miterLimit = MITER;
  const body = rgbCss(mixRgb(color, [28, 18, 22], 0.42));
  const layers: [number, number, string][] = [
    [5, 7, 'rgba(0,0,0,.42)'],
    [0, 0, rgbCss(mixRgb(color, [255, 244, 224], 0.72))],
  ];
  for (const [dx, dy, css] of layers) {
    ctx.save();
    ctx.translate(dx, dy);
    for (const w of all) strokeAll(ctx, w.strokes, w.weight, css);
    ctx.restore();
  }
  for (const w of all)
    strokeAll(
      ctx,
      w.strokes.map((s) => shorten(s, w.weight * 0.09)),
      w.weight * 0.82,
      body,
    );
  ctx.restore();
}

/** 管子的粗細：照最密的字（線越長、線與線越近） */
function tubeWidth(b: TextBlock): number {
  if (!b.letters.length) return 9;
  if (b.letters.some((l) => l.pen)) return Math.sqrt(b.letters[0].sx * b.letters[0].sy) * 0.044;
  const size = Math.sqrt(b.letters[0].sx * b.letters[0].sy);
  const rim = isFat(b);
  const worst = b.letters.map((l) => bendLetter(l, rim).length).sort((p, q) => q - p)[
    Math.floor(b.letters.length * 0.15)
  ];
  return Math.min(0.056, Math.max(0.024, 0.36 / Math.max(1, worst))) * size;
}

/* ---------- 畫管子 ---------- */

function trace(ctx: Ctx, s: Stroke): void {
  s.points.forEach(([x, y], i) => {
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  if (s.closed) ctx.closePath();
}

function strokeAll(ctx: Ctx, list: readonly Stroke[], width: number, color: string): void {
  ctx.beginPath();
  for (const s of list) trace(ctx, s);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

interface End {
  at: Pt;
  /** 往管子外面的方向 */
  dir: Pt;
}

const endsOf = (s: Stroke): End[] => {
  if (s.closed || s.points.length < 2) return [];
  const p = s.points;
  const out = (a: Pt, b: Pt): End => {
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    return { at: a, dir: [(a[0] - b[0]) / d, (a[1] - b[1]) / d] };
  };
  return [out(p[0], p[1]), out(p[p.length - 1], p[p.length - 2])];
};

/** 接段最長幾個字身：再遠，兩筆就各自是一根管子，盡頭彎進底板 */
const LINK_MOST = 0.24;

/** 兩段線有沒有交叉（端點碰到不算） */
function crosses(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const side = (p: Pt, q: Pt, r: Pt) =>
    (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/**
 * 塗黑的接段：一筆的盡頭順著方向接到很近的下一筆（髮的點、三點水），從後面繞過去。
 * 只接「看起來是同一根管子繼續走」的：兩頭都是筆畫自己的盡頭、離得近、方向順、中間沒有別的筆畫；
 * 不然白天看起來像多出來的筆畫（「山」多一條斜線）。size 是字身。
 */
export function linksOf(strokes: readonly Stroke[], size: number): Pt[][] {
  const ends = strokes.flatMap((s, i) =>
    endsOf(s).flatMap((e, n) => (s.free && !s.free[n] ? [] : [{ ...e, stroke: i, id: i * 2 + n }])),
  );
  const pairs: { a: (typeof ends)[number]; b: (typeof ends)[number]; d: number }[] = [];
  for (const [i, a] of ends.entries())
    for (const b of ends.slice(i + 1)) {
      if (a.stroke === b.stroke) continue;
      const dx = b.at[0] - a.at[0];
      const dy = b.at[1] - a.at[1];
      const d = Math.hypot(dx, dy);
      if (d > size * LINK_MOST || d < size * 0.03) continue;
      /* 兩頭都朝著對方（偏 50 度以內） */
      if ((a.dir[0] * dx + a.dir[1] * dy) / d < 0.64) continue;
      if ((b.dir[0] * dx + b.dir[1] * dy) / d > -0.64) continue;
      const blocked = strokes.some((s) =>
        s.points.some((p, n) => n > 0 && crosses(a.at, b.at, s.points[n - 1], p)),
      );
      if (!blocked) pairs.push({ a, b, d });
    }
  pairs.sort((p, q) => p.d - q.d);
  const used = new Set<number>();
  const out: Pt[][] = [];
  for (const { a, b, d } of pairs) {
    if (used.has(a.id) || used.has(b.id)) continue;
    used.add(a.id);
    used.add(b.id);
    const push = d * 0.36;
    out.push([
      a.at,
      [a.at[0] + a.dir[0] * push, a.at[1] + a.dir[1] * push],
      [b.at[0] + b.dir[0] * push, b.at[1] + b.dir[1] * push],
      b.at,
    ]);
  }
  return out;
}

/** 沿線每隔 every 放一個固定座 */
function clips(s: Stroke, every: number, from: number): { at: Pt; a: number }[] {
  const out: { at: Pt; a: number }[] = [];
  const p = s.closed ? [...s.points, s.points[0]] : s.points;
  let next = from;
  let walked = 0;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1];
    const [bx, by] = p[i];
    const d = Math.hypot(bx - ax, by - ay);
    while (walked + d >= next && d > 0) {
      const t = (next - walked) / d;
      out.push({ at: [ax + (bx - ax) * t, ay + (by - ay) * t], a: Math.atan2(by - ay, bx - ax) });
      next += every;
    }
    walked += d;
  }
  return out;
}

const WHITE: Rgb = [255, 252, 246];

/** 沒有亮的管子：玻璃裡面塗了螢光粉，乳白帶一點顏色，左上一條反光 */
function drawCold(s: Sheet, t: Tube): void {
  const { ctx } = s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const w = t.width;
  const body = mixRgb([206, 202, 194], t.color, 0.24);
  /* 接段在後面 */
  ctx.lineCap = 'butt';
  for (const l of linksOf(t.strokes, t.size)) {
    const [a, b, c, d] = l;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.bezierCurveTo(b[0], b[1], c[0], c[1], d[0], d[1]);
    };
    path();
    ctx.lineWidth = w * 0.52;
    ctx.strokeStyle = 'rgba(10,9,11,.86)';
    ctx.stroke();
  }
  ctx.lineCap = 'round';
  strokeAll(ctx, t.strokes, w, rgbCss(mixRgb(body, [60, 56, 60], 0.52)));
  strokeAll(ctx, t.strokes, w * 0.72, rgbCss(body));
  ctx.save();
  ctx.translate(-w * 0.14, -w * 0.17);
  strokeAll(ctx, t.strokes, w * 0.2, 'rgba(255,255,255,.78)');
  ctx.restore();
}

/** 固定座與兩頭的膠套（在管子上面，亮的時候也看得到） */
function drawFittings(s: Sheet, t: Tube, seed: number): void {
  const { ctx } = s;
  const w = t.width;
  t.strokes.forEach((stroke, i) => {
    for (const c of clips(stroke, w * 13, w * (4 + 5 * rand(seed, 301, i + t.lamp * 40)))) {
      ctx.save();
      ctx.translate(c.at[0], c.at[1]);
      ctx.rotate(c.a);
      ctx.fillStyle = 'rgba(30,28,30,.9)';
      ctx.fillRect(-w * 0.17, -w * 0.72, w * 0.34, w * 1.44);
      ctx.fillStyle = 'rgba(190,188,184,.55)';
      ctx.fillRect(-w * 0.17, -w * 0.72, w * 0.1, w * 1.44);
      ctx.restore();
    }
    endsOf(stroke).forEach((e, n) => {
      /* 接在別的筆畫上的那一頭往後彎進去，看不到膠套 */
      if (stroke.free && !stroke.free[n]) return;
      const [dx, dy] = e.dir;
      ctx.lineCap = 'butt';
      ctx.strokeStyle = '#161417';
      ctx.lineWidth = w * 1.1;
      ctx.beginPath();
      ctx.moveTo(e.at[0] + dx * w * 0.05, e.at[1] + dy * w * 0.05);
      ctx.lineTo(e.at[0] + dx * w * 0.62, e.at[1] + dy * w * 0.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(e.at[0] + dx * w * 0.6, e.at[1] + dy * w * 0.6, w * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = '#161417';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(e.at[0] + dx * w * 0.6 - w * 0.16, e.at[1] + dy * w * 0.6 - w * 0.18, w * 0.13, 0, 7);
      ctx.fillStyle = 'rgba(176,178,188,.5)';
      ctx.fill();
    });
  });
}

/** 亮著的管子：外面是顏色，中間接近白 */
function drawHot(s: Sheet, t: Tube): void {
  const { ctx } = s;
  const w = t.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [f, a] of [
    [2.5, 0.1],
    [1.9, 0.16],
    [1.45, 0.3],
  ])
    strokeAll(ctx, t.strokes, w * f, rgbCss(t.color, a));
  strokeAll(ctx, t.strokes, w * 1.06, rgbCss(mixRgb(t.color, WHITE, 0.08)));
  strokeAll(ctx, t.strokes, w * 0.78, rgbCss(mixRgb(t.color, WHITE, 0.38)));
  strokeAll(ctx, t.strokes, w * 0.5, rgbCss(mixRgb(t.color, WHITE, 0.72)));
  strokeAll(ctx, t.strokes, w * 0.24, rgbCss(mixRgb(t.color, WHITE, 0.93)));
}

/** 破掉的管子：中間少一截 */
function smash(t: Tube, seed: number): Tube {
  const strokes: Stroke[] = [];
  t.strokes.forEach((s, i) => {
    const p = s.closed ? [...s.points, s.points[0]] : s.points;
    if (p.length < 2 || rand(seed, 311, t.lamp * 50 + i) < 0.35) {
      strokes.push(s);
      return;
    }
    let total = 0;
    for (let j = 1; j < p.length; j++)
      total += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]);
    const a = total * (0.2 + 0.4 * rand(seed, 312, t.lamp * 50 + i));
    const b = a + Math.max(t.width * 2.4, total * (0.12 + 0.2 * rand(seed, 313, i)));
    let walked = 0;
    let piece: Pt[] = [p[0]];
    for (let j = 1; j < p.length; j++) {
      const [ax, ay] = p[j - 1];
      const [bx, by] = p[j];
      const d = Math.hypot(bx - ax, by - ay);
      for (const cut of [a, b])
        if (cut > walked && cut <= walked + d) {
          const q: Pt = [
            ax + ((bx - ax) * (cut - walked)) / d,
            ay + ((by - ay) * (cut - walked)) / d,
          ];
          if (cut === a) {
            piece.push(q);
            strokes.push({ points: piece, closed: false });
            piece = [];
          } else piece = [q];
        }
      walked += d;
      if (walked < a || walked > b) piece.push(p[j]);
    }
    if (piece.length > 1) strokes.push({ points: piece, closed: false });
  });
  return { ...t, strokes };
}

/* ---------- 招牌 ---------- */

/** 外框的管子：圓角的長方形，下面留一個缺口讓兩頭彎進去 */
function borderTube(b: Box, r: number, gap: number): Stroke {
  const pts: Pt[] = [];
  const arc = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 8; i++) {
      const a = ((from + (i * 90) / 8) * Math.PI) / 180;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  const mid = b.x + b.w * 0.5;
  pts.push([mid - gap / 2, b.y + b.h]);
  arc(b.x + r, b.y + b.h - r, 90);
  arc(b.x + r, b.y + r, 180);
  arc(b.x + b.w - r, b.y + r, 270);
  arc(b.x + b.w - r, b.y + b.h - r, 0);
  pts.push([mid + gap / 2, b.y + b.h]);
  return { points: pts, closed: false };
}

export function neon(job: Job): Piece {
  const look = job.doc.looks.neon;
  const { vertical, back } = look;
  const pad = look.border ? 84 : 62;
  const face = layFace(job.text, job.name, job.small, {
    vertical,
    pad,
    subH: 76,
    noteH: 36,
    noteAir: 10,
    gap: 34,
    tracking: 0.08,
  });
  const box: Box = { x: 0, y: 0, w: face.w, h: face.h };
  const reach = 300;
  return {
    bounds: box,
    reach,
    stand: 36,
    *make() {
      const ink = hexRgb(look.colors.ink);
      const trim = hexRgb(look.colors.trim);
      const width = tubeWidth(face.name);
      const count = letterCount(job.text.name);
      const tubes: Tube[] = letterTubes(face.name, ink, width, (i) => i);
      if (face.icon && job.text.icon !== 'none') {
        const i = face.icon;
        const q = i.w / 100;
        tubes.push({
          lamp: count,
          color: trim,
          width: Math.max(width, i.w * 0.034),
          size: i.w * 0.5,
          strokes: pathLines(ICONS[job.text.icon].line).map((l) => ({
            closed: l.closed,
            points: l.points.map(([x, y]): Pt => [i.x + x * q, i.y + y * q]),
          })),
        });
      }
      if (face.sub)
        for (const t of letterTubes(face.sub, trim, tubeWidth(face.sub), () => count + 1))
          tubes.push(t);
      if (look.border)
        tubes.push({
          lamp: count + 1,
          color: trim,
          width: Math.max(8, width * 0.95),
          size: 0,
          strokes: [borderTube(inset(box, 36), 30, 62)],
        });
      const broken = job.wear('crack') > 0.12;
      const cold = tubes.map((t) =>
        broken && job.doc.lamps[t.lamp] === 'dead' ? smash(t, job.seed) : t,
      );

      const tubeSheet = sheet(inset(box, -8), job.k);
      for (const t of cold) drawCold(tubeSheet, t);
      for (const t of cold) drawFittings(tubeSheet, t, job.seed);
      const plates = (ctx: Ctx) => {
        if (face.name.letters.some((l) => l.pen)) drawPlates(ctx, face.name, ink);
      };
      const base =
        back === 'board'
          ? yield* drawBoard(job, box, look.colors.ground, plates)
          : yield* drawLattice(job, box, face, plates);
      const { ctx } = base;
      ctx.save();
      ctx.translate(box.x, box.y);
      if (face.noteBox) {
        if (back === 'frame') {
          fillBox(ctx, face.noteBox, 3, '#1d1c1f');
          strokeBox(ctx, inset(face.noteBox, 2), 2, 2, 'rgba(214,206,188,.5)');
        }
        ctx.fillStyle = 'rgb(226,218,198)';
        for (const n of face.notes) drawText(ctx, n);
      }
      ctx.restore();
      /* 管子離底板三公分左右：影子落在板子（或架子）上 */
      const drop = sameSheet(base);
      spread(drop, shadowOf(tubeSheet, 5, 8, 12, 0.62));
      stamp(drop, base, 'destination-in');
      stamp(base, drop);
      return {
        parts: [
          back === 'board' ? { art: base, lift: 14, thick: 14 } : { art: base, lift: 22 },
          { art: tubeSheet, lift: back === 'board' ? 0 : 34, out: 36 },
        ],
        *light(circuits) {
          const area = inset(box, -reach);
          const lits: Lit[] = [];
          const halos: Lit[] = [];
          for (const c of circuits) {
            const mine = tubes.filter((t) => c.has(t.lamp));
            if (!mine.length) continue;
            const hot = sheet(inset(box, -20), job.k);
            for (const t of mine) drawHot(hot, t);
            const plain = sheet(inset(box, -20), Math.min(job.k, 0.5));
            plain.ctx.lineCap = 'round';
            plain.ctx.lineJoin = 'round';
            for (const t of mine) strokeAll(plain.ctx, t.strokes, t.width * 1.2, rgbCss(t.color));
            halos.push({
              circuit: c.id,
              art: yield* halo(
                [plain],
                area,
                [
                  { r: 9, gain: 0.6 },
                  { r: 34, gain: 1.3 },
                  { r: 90, gain: 2 },
                  { r: 170, gain: 2.9 },
                ],
                job.k,
              ),
            });
            /* 膠套和固定座在發光的管子前面 */
            for (const t of mine) drawFittings(hot, t, job.seed);
            lits.push({ circuit: c.id, art: hot });
          }
          /* 底板上的漆字被旁邊的管子照亮：外框（沒有的話，第一個字）亮著時才有 */
          const by = look.border || face.sub ? count + 1 : 0;
          const near = circuits.find((c) => c.has(by) && tubes.some((t) => t.lamp === by));
          const signs: Lit[] = [];
          if (face.notes.length && near) {
            const s = sameSheet(base);
            s.ctx.fillStyle = rgbCss(
              mixRgb(look.border || face.sub ? trim : ink, WHITE, 0.62),
              0.5,
            );
            for (const n of face.notes) drawText(s.ctx, n);
            signs.push({ circuit: near.id, art: s });
          }
          return {
            over: [
              { part: 0, lits: signs },
              { part: 1, lits },
            ],
            halos,
          };
        },
      };
    },
  };
}

/** 烤漆的鐵底板，四邊折起來 */
function* drawBoard(job: Job, b: Box, ground: string, plates: (ctx: Ctx) => void): Work<Sheet> {
  const s = sheet(b, job.k);
  const { ctx } = s;
  const c = hexRgb(ground);
  const tone = (f: number) => rgbCss(c.map((v) => Math.min(255, v * f)));
  fillBox(
    ctx,
    b,
    12,
    linear(ctx, b.x, b.y, b.x + b.w * 0.3, b.y + b.h, [
      [0, tone(1.18)],
      [0.5, tone(1)],
      [1, tone(0.86)],
    ]),
  );
  strokeBox(ctx, inset(b, 3.5), 9, 7, tone(1.42));
  strokeBox(ctx, inset(b, 7.5), 7, 2, 'rgba(0,0,0,.5)');
  plates(ctx);
  const holes: Spot[] = [
    [17, 17],
    [b.w - 17, 17],
    [b.w - 17, b.h - 17],
    [17, b.h - 17],
  ].map(([x, y]) => ({ x: b.x + x, y: b.y + y, r: 5.5 }));
  yield* weatherMetal(s, {
    box: b,
    radius: 12,
    holes,
    seed: job.seed + 23,
    chip: job.wear('chip') * 0.92,
    rust: job.wear('rust'),
    fade: job.wear('stain') * 0.4,
    stain: job.wear('stain'),
    coat: 'paint',
  });
  for (const h of holes) drawBolt(s, h, 'rivet', job.wear('rust'), job.seed);
  return s;
}

/** 只有架子：角鐵焊的外框，字後面幾根橫桿，字與字之間幾根直桿 */
function* drawLattice(
  job: Job,
  b: Box,
  face: { nameBox: Box; name: TextBlock },
  plates: (ctx: Ctx) => void,
): Work<Sheet> {
  const s = sheet(b, job.k);
  const { ctx } = s;
  const bar = (x: number, y: number, w: number, h: number) => {
    const flat = w > h;
    ctx.fillStyle = linear(ctx, x, y, flat ? x : x + w, flat ? y + h : y, [
      [0, '#6a6c70'],
      [0.35, '#4a4c50'],
      [1, '#26272b'],
    ]);
    ctx.fillRect(x, y, w, h);
  };
  const t = 9;
  const n = face.nameBox;
  for (const y of [n.y + n.h * 0.22, n.y + n.h * 0.78]) bar(b.x + 6, y - t / 2, b.w - 12, t);
  const cols = Math.max(2, Math.round(b.w / 260));
  for (let i = 1; i < cols; i++) bar(b.x + (b.w * i) / cols - t / 2, b.y + 6, t, b.h - 12);
  if (b.h > b.w * 1.4) {
    const rows = Math.round(b.h / 240);
    for (let i = 1; i < rows; i++) bar(b.x + 6, b.y + (b.h * i) / rows - t / 2, b.w - 12, t);
  }
  const e = 14;
  bar(b.x, b.y, b.w, e);
  bar(b.x, b.y + b.h - e, b.w, e);
  bar(b.x, b.y, e, b.h);
  bar(b.x + b.w - e, b.y, e, b.h);
  plates(ctx);
  const holes: Spot[] = [
    [7, 7],
    [b.w - 7, 7],
    [b.w - 7, b.h - 7],
    [7, b.h - 7],
  ].map(([x, y]) => ({ x: b.x + x, y: b.y + y, r: 4.6 }));
  yield* weatherMetal(s, {
    box: b,
    radius: 0,
    holes,
    seed: job.seed + 29,
    chip: Math.max(job.wear('chip'), job.wear('rust')),
    rust: job.wear('rust'),
    fade: 0,
    stain: job.wear('stain') * 0.5,
    coat: 'paint',
  });
  for (const h of holes) drawBolt(s, h, 'rivet', job.wear('rust'), job.seed);
  return s;
}

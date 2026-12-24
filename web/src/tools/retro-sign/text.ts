/**
 * 招牌上的字怎麼排：一段文字排成一塊，再配合板子的大小——先放大到填滿，太長時壓窄（昭和的招牌常把字壓扁或拉長），
 * 還放不下才分成兩行。直書、標點、長音的規則用共用的 core/typeset。
 */
import { makeCanvas } from '@/core/image';
import {
  BOLD,
  evenBold,
  type GlyphSource,
  glyphLines,
  MITER,
  penGlyph,
  type Stroke,
  tooHeavy,
} from '@/core/lettering';
import { type GlyphMetrics, layoutGroup, type MeasureFn, Meter } from '@/core/typeset';

export interface Face {
  family: string;
  weight: number;
  /** 後備的通用字族 */
  generic: 'serif' | 'sans-serif';
}

/** 一種字（店名或小字）用的字型：每個字各自決定（字型沒有的字換成後備字型） */
export interface Letters {
  face: Face;
  /** 字型沒有的字 → 用哪個字型；null＝哪個字型都沒有，不畫 */
  swap: ReadonlyMap<string, Face | null>;
  /** 平頭粗線：照字型的中心線重新寫；不寫＝照字型 */
  pen?: Pen;
  /** 字身的寬是高的幾倍（預設 1） */
  wide?: number;
}

export interface Pen {
  /** 筆畫中間挖一條細線 */
  hollow: boolean;
  /** 筆畫幾個字身（整個店名一樣粗，用 evenPen 算） */
  bold: number;
}

/** 介面上的 0～100 → 筆畫最粗幾個字身（50＝預設） */
export const boldOf = (v: number): number =>
  v < 50
    ? BOLD.min + ((BOLD.normal - BOLD.min) * v) / 50
    : BOLD.normal + ((BOLD.max - BOLD.normal) * (v - 50)) / 50;

export const faceOf = (l: Letters, ch: string): Face | null =>
  l.swap.has(ch) ? (l.swap.get(ch) as Face | null) : l.face;

export const faceCss = (f: Face, px: number): string =>
  `${f.weight} ${px}px "${f.family.replace(/["\\]/g, '')}", ${f.generic}`;

/** 排好的一個字：(x, y) 是字的中心；sx、sy 是字身的寬與高（單位） */
export interface Letter {
  ch: string;
  x: number;
  y: number;
  sx: number;
  sy: number;
  /** 順時針轉幾弧度 */
  turn: number;
  face: Face;
  /** 第幾個看得見的字（從 0 起） */
  index: number;
  /** 量到的字寬、字身中心在基線上方多少（字級的倍數） */
  adv: number;
  mid: number;
  pen?: Pen;
}

export interface TextBlock {
  letters: Letter[];
  w: number;
  h: number;
  lines: number;
}

/** 量字用的大小（之後照比例縮放） */
const EM = 100;
const meters = new Map<string, Meter>();
let measurer: MeasureFn | undefined;

/** 測試時換成假的量測 */
export function setMeasure(m: MeasureFn | undefined): void {
  measurer = m;
  meters.clear();
}

/** 字型載好之後，以前量的寬度不能再用 */
export const forgetMetrics = (): void => meters.clear();

function meterOf(f: Face): Meter {
  const css = faceCss(f, EM);
  let m = meters.get(css);
  if (!m) {
    m = new Meter(css, EM, '永', measurer);
    meters.set(css, m);
  }
  return m;
}

/** 依每個字自己的字型量（layoutGroup 只認得一個 Meter） */
function mixedMeter(l: Letters): Meter {
  const main = meterOf(l.face);
  return {
    css: main.css,
    size: EM,
    central: main.central,
    get: (ch: string): GlyphMetrics => meterOf(faceOf(l, ch) ?? l.face).get(ch),
  } as unknown as Meter;
}

export interface LayOptions {
  vertical?: boolean;
  /** 字距、行距（字級的倍數） */
  tracking?: number;
  leading?: number;
}

/** 照字級 100 排好（行與行置中），之後用 place 放進框裡 */
export function layRows(rows: readonly string[], l: Letters, o: LayOptions = {}): TextBlock {
  const vertical = !!o.vertical;
  const g = layoutGroup(
    rows.map((r) => Array.from(r)),
    {
      S: EM,
      meter: mixedMeter(l),
      vertical,
      latinUpright: true,
      punctCenter: false,
      tracking: o.tracking ?? 0,
      leading: o.leading ?? 1.12,
    },
  );
  const along = Math.max(1, g.extentAlong);
  const across = g.extentAcross;
  const letters: Letter[] = [];
  let index = 0;
  /* 寬的字：橫書往旁邊拉，直書改成壓扁（行的方向變短），字高（或行寬）不變 */
  const wide = l.wide ?? 1;
  const [fx, fy] = vertical ? [1, 1 / wide] : [wide, 1];
  for (const it of g.glyphs) {
    if (it.space) continue;
    const face = faceOf(l, it.ch);
    const mine = index++;
    if (!face) continue;
    const a = it.along + (along - g.lineInfo[it.line].len) / 2;
    const lying = Math.abs(Math.sin(it.rot0)) > 0.5;
    letters.push({
      ch: it.ch,
      x: ((vertical ? across - it.across : a) + it.shiftX) * fx,
      y: ((vertical ? a : it.across) + it.shiftY) * fy,
      sx: EM * (lying ? fy : fx),
      sy: EM * (lying ? fx : fy),
      turn: it.rot0,
      face,
      index: mine,
      adv: it.m.w / EM,
      mid: meterOf(face).central / EM,
      ...(l.pen ? { pen: l.pen } : {}),
    });
  }
  return {
    letters,
    w: (vertical ? across : along) * fx,
    h: (vertical ? along : across) * fy,
    lines: rows.length,
  };
}

export interface Fit {
  vertical?: boolean;
  tracking?: number;
  leading?: number;
  /** 最多壓窄到幾倍、拉寬到幾倍 */
  squeeze?: number;
  stretch?: number;
  /** 字很少時最多拉開幾個字寬的字距 */
  air?: number;
  /** 自己沒有換行時，最多分幾行 */
  rows?: number;
}

/** 平均分成 n 行（英文單字不切開；空白優先） */
export function splitRows(text: string, n: number): string[] {
  const chars = Array.from(text);
  if (n <= 1 || chars.length < 2) return [text];
  const out: string[] = [];
  let from = 0;
  for (let i = 1; i < n; i++) {
    const want = from + (chars.length - from) / (n - i + 1);
    let best = -1;
    let score = Number.POSITIVE_INFINITY;
    for (let c = from + 1; c < chars.length; c++) {
      if (/[A-Za-z0-9'’-]/.test(chars[c]) && /[A-Za-z0-9'’-]/.test(chars[c - 1])) continue;
      if (/[ー、。，．・」』）！？ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/.test(chars[c])) continue;
      const gap = chars[c - 1] === ' ' || chars[c - 1] === '　' ? -1.2 : 0;
      const s = Math.abs(c - want) + gap;
      if (s < score) {
        score = s;
        best = c;
      }
    }
    if (best < 0) break;
    out.push(chars.slice(from, best).join('').trim());
    from = best;
  }
  out.push(chars.slice(from).join('').trim());
  return out.filter(Boolean);
}

/** 使用者自己換行的照使用者的 */
export const typedRows = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((r) => r.trim())
    .filter(Boolean);

function scaled(b: TextBlock, kx: number, ky: number, vertical: boolean, air: number): TextBlock {
  /* 拉開的字距加在行的方向，字本身不變形 */
  const along = vertical ? b.h * ky : b.w * kx;
  const grow = along > 0 ? (along + air) / along : 1;
  const gx = kx * (vertical ? 1 : grow);
  const gy = ky * (vertical ? grow : 1);
  return {
    letters: b.letters.map((l) => {
      const across = Math.abs(Math.sin(l.turn)) > 0.5;
      return {
        ...l,
        x: l.x * gx,
        y: l.y * gy,
        sx: l.sx * (across ? ky : kx),
        sy: l.sy * (across ? kx : ky),
      };
    }),
    w: b.w * gx,
    h: b.h * gy,
    lines: b.lines,
  };
}

/** 把一段字排進 w × h 的框：回傳的位置以框的左上角為原點，置中 */
export function fitText(text: string, l: Letters, w: number, h: number, o: Fit = {}): TextBlock {
  const typed = typedRows(text);
  if (!typed.length || w <= 0 || h <= 0) return { letters: [], w: 0, h: 0, lines: 0 };
  const vertical = !!o.vertical;
  const squeeze = o.squeeze ?? 0.7;
  const stretch = o.stretch ?? 1.12;
  const tries =
    typed.length > 1
      ? [typed]
      : Array.from({ length: Math.max(1, o.rows ?? 2) }, (_, i) => splitRows(typed[0], i + 1));
  let best: { b: TextBlock; kx: number; ky: number; size: number } | null = null;
  for (const rows of tries) {
    const b = layRows(rows, l, o);
    let kx = w / b.w;
    let ky = h / b.h;
    if (vertical) {
      /* 直書：行的方向是高 */
      if (ky < kx * squeeze) kx = ky / squeeze;
      else if (ky > kx * stretch) ky = kx * stretch;
      if (kx < ky * 0.8) ky = kx / 0.8;
    } else {
      if (kx < ky * squeeze) ky = kx / squeeze;
      else if (kx > ky * stretch) kx = ky * stretch;
      if (ky < kx * 0.8) kx = ky / 0.8;
    }
    const size = Math.sqrt(kx * ky);
    /* 分行要明顯比較大才分 */
    if (!best || size > best.size * 1.12) best = { b, kx, ky, size };
  }
  if (!best) return { letters: [], w: 0, h: 0, lines: 0 };
  const { b, kx, ky } = best;
  const count = Math.max(1, ...countPerRow(b, vertical));
  const room = vertical ? h - b.h * ky : w - b.w * kx;
  const em = EM * (vertical ? ky : kx);
  const air = count > 1 ? Math.min(room * 0.7, (count - 1) * em * (o.air ?? 0.5)) : 0;
  const out = scaled(b, kx, ky, vertical, Math.max(0, air));
  /* 拉開之後照新的大小置中；第一個與最後一個字的外側不用留字距 */
  const dx = (w - out.w) / 2;
  const dy = (h - out.h) / 2;
  for (const it of out.letters) {
    it.x += dx;
    it.y += dy;
  }
  return out;
}

function countPerRow(b: TextBlock, vertical: boolean): number[] {
  const rows = new Map<number, number>();
  for (const l of b.letters) {
    const key = Math.round((vertical ? l.x : l.y) / (EM * 0.7));
    rows.set(key, (rows.get(key) ?? 0) + 1);
  }
  return [...rows.values()];
}

/** 小的字最多壓窄到幾倍 */
export const SMALL_SQUEEZE = 0.62;

/**
 * 副標排成一塊：寬 w 的地方，字高 h。壓到 62% 還放不下就分行（最多 most 行，空白的地方優先斷開），再不夠才縮小。
 * 回傳的位置從左上角算，h 是整塊的高（一行時就是 h）。
 */
export function wrapSmall(
  text: string,
  l: Letters,
  w: number,
  h: number,
  o: { air?: number; most?: number } = {},
): { block: TextBlock; h: number; lines: number } {
  const need = emLength(text, l) * h * SMALL_SQUEEZE;
  const lines = Math.max(1, Math.min(o.most ?? 3, Math.ceil(need / w - 1e-6)));
  const rows = splitRows(text, lines);
  const tall = h * (rows.length + (rows.length - 1) * 0.14);
  return {
    block: fitText(rows.join('\n'), l, w, tall, {
      rows: 1,
      squeeze: SMALL_SQUEEZE,
      air: rows.length > 1 ? 0.12 : (o.air ?? 0.5),
      leading: 1.14,
    }),
    h: tall,
    lines: rows.length,
  };
}

export const shift = (b: TextBlock, dx: number, dy: number): TextBlock => ({
  ...b,
  letters: b.letters.map((l) => ({ ...l, x: l.x + dx, y: l.y + dy })),
});

/** 文字有幾個字寬（半形照實際的寬度）：決定板子的長度 */
export function emLength(text: string, l: Letters, vertical = false): number {
  const rows = typedRows(text);
  if (!rows.length) return 0;
  const b = layRows(rows, l, { vertical });
  return (vertical ? b.h : b.w) / EM;
}

type AnyCtx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 畫一個字（目前的 fillStyle） */
function drawLetter(ctx: AnyCtx, l: Letter): void {
  ctx.save();
  ctx.translate(l.x, l.y);
  if (l.turn) ctx.rotate(l.turn);
  ctx.scale(l.sx / EM, l.sy / EM);
  ctx.font = faceCss(l.face, EM);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(l.ch, (-l.adv * EM) / 2, l.mid * EM);
  ctx.restore();
}

export const sourceOf = (l: Pick<Letter, 'ch' | 'face' | 'adv' | 'mid'>): GlyphSource => ({
  ch: l.ch,
  css: (px) => faceCss(l.face, px),
  adv: l.adv,
  mid: l.mid,
});

/** 這幾行字用這個字型削得出乾淨的中心線嗎（太粗的字型不行） */
export const canWrite = (rows: readonly string[], l: Letters): boolean =>
  !layRows(rows, l).letters.some((q) => tooHeavy(glyphLines(sourceOf(q))));

/** 整個店名用同一種粗細：筆畫密的字放不下時，全部一起變細 */
export const evenPen = (rows: readonly string[], l: Letters, bold: number): number =>
  evenBold(layRows(rows, l).letters.map(sourceOf), bold);

/** 一個用平頭粗線寫的字，座標和這塊字相同；筆畫的粗細不跟著字的寬窄變形 */
export interface Written {
  strokes: Stroke[];
  weight: number;
  cuts: Stroke[];
  cut: number;
}

export function writeLetter(l: Letter, bold: number): Written {
  const g = penGlyph(sourceOf(l), bold);
  const cos = Math.cos(l.turn);
  const sin = Math.sin(l.turn);
  const place = (s: Stroke): Stroke => ({
    ...s,
    points: s.points.map(([x, y]) => {
      const [u, v] = [x * l.sx, y * l.sy];
      return [l.x + u * cos - v * sin, l.y + u * sin + v * cos];
    }),
  });
  /* 壓得很窄（或拉得很寬）時，照窄的那一邊算粗細，筆畫才不會黏在一起 */
  const size = Math.min(Math.sqrt(l.sx * l.sy), Math.min(l.sx, l.sy) * 1.12);
  return {
    strokes: g.strokes.map(place),
    weight: g.weight * size,
    cuts: g.cuts.map(place),
    cut: g.cut * size,
  };
}

function strokeLines(ctx: AnyCtx, list: readonly Stroke[], width: number): void {
  ctx.beginPath();
  for (const s of list) {
    s.points.forEach(([x, y], i) => {
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    if (s.closed) ctx.closePath();
  }
  ctx.lineWidth = width;
  ctx.stroke();
}

/** 平頭粗線：先在自己的小畫布上寫好、挖空，再疊上去（挖空的地方透出底下的板子） */
function drawWritten(ctx: AnyCtx, letters: readonly Letter[]): void {
  const all = letters.map((l) => ({ ...writeLetter(l, (l.pen as Pen).bold), pen: l.pen as Pen }));
  const { a, b, c, d, e, f } = ctx.getTransform();
  let [x0, y0, x1, y1] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, 0, 0];
  for (const w of all)
    for (const s of w.strokes)
      for (const [x, y] of s.points) {
        const px = a * x + c * y + e;
        const py = b * x + d * y + f;
        const r = w.weight * MITER * Math.max(Math.hypot(a, b), Math.hypot(c, d)) + 1;
        x0 = Math.min(x0, px - r);
        y0 = Math.min(y0, py - r);
        x1 = Math.max(x1, px + r);
        y1 = Math.max(y1, py + r);
      }
  x0 = Math.max(0, Math.floor(x0));
  y0 = Math.max(0, Math.floor(y0));
  x1 = Math.min(ctx.canvas.width, Math.ceil(x1));
  y1 = Math.min(ctx.canvas.height, Math.ceil(y1));
  if (x1 <= x0 || y1 <= y0) return;
  const sheet = makeCanvas(x1 - x0, y1 - y0);
  const pen = sheet.getContext('2d') as AnyCtx | null;
  if (!pen) return;
  pen.setTransform(a, b, c, d, e - x0, f - y0);
  pen.lineJoin = 'miter';
  pen.miterLimit = MITER;
  pen.lineCap = 'butt';
  pen.strokeStyle = ctx.fillStyle;
  for (const w of all) strokeLines(pen, w.strokes, w.weight);
  pen.globalCompositeOperation = 'destination-out';
  pen.strokeStyle = '#000';
  for (const w of all) if (w.pen.hollow) strokeLines(pen, w.cuts, w.cut);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(sheet, x0, y0);
  ctx.restore();
}

export function drawText(ctx: AnyCtx, b: TextBlock): void {
  const written = b.letters.filter((l) => l.pen);
  if (written.length) drawWritten(ctx, written);
  for (const l of b.letters) if (!l.pen) drawLetter(ctx, l);
}

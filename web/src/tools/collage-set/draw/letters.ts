/** 字：撐滿框的大標題（裁切、錯位、填圖…）與一般的字（自動換行、直排） */

import { rng } from '@/core/artlib/photo/plate';
import type { El } from '../model';
import { blend, type Ctx, grainOver, type Layer, layer, rgba } from './base';

export interface TypeSpec {
  text: string;
  /** CSS 的字型清單 */
  family: string;
  weight: number;
  a: string;
  b: string;
  c: string;
  /** 登場的進度 0～1（1＝已經就位） */
  p: number;
  enter: El['enter'];
}
interface Glyph {
  ch: string;
  x: number;
  y: number;
}
const S = 200;
const fontOf = (o: TypeSpec, size: number, italic: boolean) =>
  `${italic ? 'italic ' : ''}${o.weight} ${size}px ${o.family}`;
/** 直排時要轉 90 度的字（英數、括號、破折號） */
const TURN = /[A-Za-z0-9「」『』（）()《》〈〉【】—…～\-–:：]/;
const ease = (t: number) => 1 - (1 - t) ** 3;

/** 把字排在 200 px 的單位裡，回傳每個字的位置（基線）與緊貼筆畫的框 */
function glyphs(
  ctx: Ctx,
  o: TypeSpec,
  e: El,
): { list: Glyph[]; x: number; y: number; w: number; h: number } {
  ctx.font = fontOf(o, S, e.italic);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const lines = o.text.split('\n').map((l) => [...l]);
  const gap = (e.track / 100) * S;
  const list: Glyph[] = [];
  if (e.vertical) {
    const step = S * 1.04 + gap;
    const wide = S * 1.12;
    let long = 1;
    lines.forEach((l, i) => {
      long = Math.max(long, l.length);
      l.forEach((ch, j) => {
        const q = ctx.measureText(ch).width;
        list.push({ ch, x: (lines.length - 1 - i) * wide + (S - q) / 2, y: j * step + S * 0.86 });
      });
    });
    return { list, x: 0, y: 0, w: (lines.length - 1) * wide + S, h: long * step - gap };
  }
  let top = 0;
  let bottom = 0;
  let width = 1;
  const wide = lines.map((l) => {
    const q = ctx.measureText(l.join('')).width + gap * Math.max(0, l.length - 1);
    width = Math.max(width, q);
    return q;
  });
  lines.forEach((l, i) => {
    const text = l.join('');
    const m = ctx.measureText(text || ' ');
    const y = i * S * 1.02;
    if (!i) top = -m.actualBoundingBoxAscent;
    if (i === lines.length - 1) bottom = y + m.actualBoundingBoxDescent;
    const x0 =
      e.align === 'left' ? 0 : e.align === 'right' ? width - wide[i]! : (width - wide[i]!) / 2;
    let before = '';
    l.forEach((ch, j) => {
      list.push({ ch, x: x0 + ctx.measureText(before).width + j * gap, y });
      before += ch;
    });
  });
  return { list, x: 0, y: top, w: width, h: Math.max(1, bottom - top) };
}

/** 標題：字撐滿 w × h；picture＝「填圖」用的圖 */
export function drawTitle(ctx: Ctx, e: El, o: TypeSpec, k: number, picture: Layer | null): void {
  if (!o.text.trim()) return;
  const { w, h } = e;
  const g = glyphs(ctx, o, e);
  const keep = 1 - Math.abs(e.crop) / 100;
  let sy = h / (g.h * keep);
  let sx = w / g.w;
  if (!e.stretch) {
    const s = Math.min(sx, sy);
    sx = s;
    sy = s;
  }
  /* 錯開登場的字會跑到框外 */
  const pad = Math.max(e.line * 2, 20, h * (o.p < 1 && o.enter !== 'type' ? 0.7 : 0.18));
  const { canvas, ctx: c } = layer(w + pad * 2, h + pad * 2, k);
  const seen = g.h * sy * keep;
  const ox =
    pad +
    (e.vertical || e.align === 'center'
      ? (w - g.w * sx) / 2
      : e.align === 'right'
        ? w - g.w * sx
        : 0);
  const oy = pad + (h - seen) / 2 - (e.crop < 0 ? g.h * sy * (1 - keep) : 0);
  c.save();
  if (e.crop) {
    c.beginPath();
    c.rect(0, pad + (h - seen) / 2, w + pad * 2, seen);
    c.clip();
  }
  const n = g.list.length;
  const rand = rng(e.seed + 9);
  const offs = g.list.map(() => [rand() - 0.5, rand() - 0.5] as const);
  /** 照登場的進度畫每個字 */
  const each = (fn: (c: Ctx, ch: string) => void) => {
    c.save();
    c.translate(ox, oy);
    c.scale(sx, sy);
    c.translate(-g.x, -g.y);
    c.font = fontOf(o, S, e.italic);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    g.list.forEach((q, i) => {
      let { x, y } = q;
      let show = 1;
      if (o.p < 1) {
        if (o.enter === 'type') show = o.p * (n + 1) > i + 1 ? 1 : 0;
        else if (o.enter === 'letters' || o.enter === 'slice') {
          const t = ease(Math.min(1, Math.max(0, o.p * (1 + n * 0.12) - i * 0.12)));
          show = Math.min(1, t * 1.6);
          /* 先錯開，再歸位 */
          x += (1 - t) * offs[i]![0] * S * (o.enter === 'slice' ? 2.2 : 0.5);
          y +=
            (1 - t) * (o.enter === 'slice' ? offs[i]![1] * S * 0.5 : (i % 2 ? 1 : -1) * S * 0.55);
        }
      }
      if (show <= 0) return;
      c.save();
      c.globalAlpha *= show;
      c.translate(x, y);
      if (e.vertical && TURN.test(q.ch)) {
        c.translate(S * 0.12, -S * 0.72);
        c.rotate(Math.PI / 2);
        c.translate(0, S * 0.02);
      }
      fn(c, q.ch);
      c.restore();
    });
    c.restore();
  };
  const unit = 1 / Math.min(sx, sy);
  const fill = (color: string) =>
    each((q, ch) => {
      q.fillStyle = color;
      q.fillText(ch, 0, 0);
    });
  const line = (color: string, width: number) =>
    each((q, ch) => {
      q.strokeStyle = color;
      q.lineWidth = width * unit;
      q.strokeText(ch, 0, 0);
    });
  const shift = (x: number, y: number, fn: () => void) => {
    c.save();
    c.translate(x, y);
    fn();
    c.restore();
  };
  const u = h * 0.045;
  switch (e.style) {
    case 'outline':
      line(o.a, Math.max(1.5, e.line || h * 0.014));
      break;
    case 'double':
      shift(u, u, () => line(o.c, Math.max(1.5, h * 0.012)));
      fill(o.a);
      break;
    case 'shadow':
      for (let i = 10; i > 0; i--) shift((u * i) / 5, (u * i) / 5, () => fill(o.c));
      fill(o.a);
      break;
    case 'glow':
      c.shadowColor = o.a;
      c.shadowBlur = h * 0.16 * k;
      fill(o.a);
      c.shadowBlur = h * 0.05 * k;
      fill(blend(o.a, '#ffffff', 0.72));
      break;
    case 'slice': {
      /* 斜斜切一刀，上下錯開 */
      const d = (w * 0.05 * (e.amount + 10)) / 100;
      const y = pad + h * 0.52;
      for (const s of [-1, 1]) {
        c.save();
        c.beginPath();
        const tilt = h * 0.09;
        if (s < 0) {
          c.moveTo(0, 0);
          c.lineTo(w + pad * 2, 0);
          c.lineTo(w + pad * 2, y - tilt - 2);
          c.lineTo(0, y + tilt - 2);
        } else {
          c.moveTo(0, h + pad * 2);
          c.lineTo(w + pad * 2, h + pad * 2);
          c.lineTo(w + pad * 2, y - tilt + 2);
          c.lineTo(0, y + tilt + 2);
        }
        c.clip();
        shift((s * d) / 2, 0, () => fill(o.a));
        c.restore();
      }
      break;
    }
    case 'duo':
      fill(o.a);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = o.c;
      c.fillRect(0, pad + h * (1 - e.amount / 100), w + pad * 2, h + pad);
      c.globalCompositeOperation = 'source-over';
      break;
    case 'photo':
      fill(o.a);
      if (picture) {
        c.globalCompositeOperation = 'source-atop';
        c.drawImage(picture as CanvasImageSource, pad, pad, w, h);
        c.globalCompositeOperation = 'source-over';
      }
      break;
    case 'grain': {
      fill(o.a);
      c.globalCompositeOperation = 'destination-out';
      const r = rng(e.seed);
      c.fillStyle = '#000';
      const count = Math.round((w * h) / 90 + e.amount * 20);
      for (let i = 0; i < Math.min(count, 9000); i++) {
        const q = (r() ** 6 * h) / 22 + 0.7;
        c.fillRect(pad + r() * w, pad + r() * h, q * (1 + r()), q * 0.7);
      }
      c.globalCompositeOperation = 'source-over';
      break;
    }
    default:
      fill(o.a);
  }
  if (e.line && e.style !== 'outline') {
    c.globalCompositeOperation = 'destination-over';
    line(o.b, e.line * 2);
    c.globalCompositeOperation = 'source-over';
  }
  c.restore();
  grainOver(c, w + pad * 2, h + pad * 2, e.grain / 100);
  ctx.drawImage(canvas as CanvasImageSource, -pad, -pad, w + pad * 2, h + pad * 2);
}

const WORD = /[A-Za-z0-9'’.,:;!?%&/@#+_-]/;
/** 依寬度換行：英文整個字一起換，行首不放標點 */
export function wrap(ctx: Ctx, text: string, width: number, gap: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const units: string[] = [];
    for (const ch of para) {
      const last = units[units.length - 1];
      if (last && WORD.test(ch) && WORD.test(last[last.length - 1]!))
        units[units.length - 1] = last + ch;
      else units.push(ch);
    }
    let line = '';
    for (const u of units) {
      const next = line + u;
      const long = ctx.measureText(next).width + gap * [...next].length > width;
      if (long && line && !/^[，。、！？；：」』）》…]/.test(u)) {
        out.push(line.trimEnd());
        line = u.trimStart();
      } else line = next;
    }
    out.push(line);
  }
  return out;
}
/** 一般的字：size 是字的大小，框的寬決定換行 */
export function drawText(ctx: Ctx, e: El, o: TypeSpec): void {
  const { w, h, size } = e;
  if (!o.text.trim()) return;
  const gap = (e.track / 100) * size;
  ctx.save();
  ctx.font = fontOf(o, size, e.italic);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const step = size * 1.5;
  const inset = e.style === 'box' ? size * 0.6 : e.style === 'rule' ? size * 0.8 : 0;
  const total = [...o.text].length;
  const shown = o.enter === 'type' || o.enter === 'letters' ? Math.ceil(total * o.p) : total;
  let used = 0;
  const put = (ch: string, x: number, y: number) => {
    used += 1;
    if (used > shown) return;
    if (e.style === 'outline') {
      ctx.strokeStyle = o.b;
      ctx.lineWidth = e.line * 2;
      ctx.lineJoin = 'round';
      ctx.strokeText(ch, x, y);
    }
    ctx.fillText(ch, x, y);
  };
  if (e.vertical) {
    const per = Math.max(1, Math.floor((h - inset * 2) / (size * 1.08 + gap)));
    const cols = o.text.split('\n').flatMap((l) => {
      const c = [...l];
      const out: string[][] = [];
      do out.push(c.splice(0, per));
      while (c.length);
      return out;
    });
    const wide = cols.length * step;
    if (e.style === 'box' || e.style === 'strip') {
      ctx.fillStyle = o.c;
      if (e.style === 'box') ctx.fillRect(0, 0, w, h);
      else
        cols.forEach((c, i) => {
          ctx.fillRect(
            (w + wide) / 2 - (i + 1) * step + size * 0.12,
            0,
            size * 1.26,
            c.length * (size * 1.08 + gap) + size * 0.3,
          );
        });
    }
    if (e.style === 'rule') {
      ctx.fillStyle = o.c;
      ctx.fillRect(w - e.line, 0, e.line, h);
    }
    ctx.fillStyle = o.a;
    ctx.textAlign = 'center';
    const left = e.align === 'left' ? wide : e.align === 'right' ? w - inset : (w + wide) / 2;
    cols.forEach((c, i) => {
      const x = left - (i + 0.5) * step;
      c.forEach((ch, j) => {
        const y = inset + size * 0.7 + j * (size * 1.08 + gap);
        if (TURN.test(ch)) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.PI / 2);
          put(ch, 0, 0);
          ctx.restore();
        } else put(ch, x, y);
      });
    });
    ctx.restore();
    return;
  }
  const lines = wrap(ctx, o.text, w - inset * 2, gap);
  const tall = lines.length * step;
  const y0 = Math.max(inset, (h - tall) / 2);
  if (e.style === 'box') {
    ctx.fillStyle = o.c;
    ctx.fillRect(0, 0, w, Math.max(h, tall + inset * 2));
  }
  if (e.style === 'rule') {
    ctx.fillStyle = o.c;
    ctx.fillRect(0, 0, e.line, Math.max(h, tall));
  }
  lines.forEach((l, i) => {
    const chars = [...l];
    const q = ctx.measureText(l).width + gap * Math.max(0, chars.length - 1);
    const x = e.align === 'left' ? inset : e.align === 'right' ? w - inset - q : (w - q) / 2;
    const y = y0 + (i + 0.5) * step;
    if (e.style === 'strip' && l) {
      ctx.fillStyle = o.c;
      ctx.fillRect(x - size * 0.3, y - size * 0.66, q + size * 0.6, size * 1.32);
    }
    ctx.fillStyle = o.a;
    if (!gap && shown >= total && e.style !== 'outline') {
      ctx.fillText(l, x, y);
      used += chars.length;
    } else {
      let before = '';
      chars.forEach((ch, j) => {
        put(ch, x + ctx.measureText(before).width + j * gap, y);
        before += ch;
      });
    }
  });
  ctx.restore();
}
/** 名牌的小字用 */
export const softInk = (c: string): string => rgba(c, 0.72);

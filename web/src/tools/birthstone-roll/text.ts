/** 紙上的字：寶石停好之後浮出來。左右兩邊是直書，上下是橫書，中間是大大的壓在寶石底下。 */
import { fontFamilyCss } from '@/core/fonts';
import type { RollDoc } from './doc';

type C = CanvasRenderingContext2D;
type Words = RollDoc['text'];

/** 一行橫的字，字距照字級的幾倍；回傳寬度 */
const gapped = (c: C, text: string, gap: number, draw?: (ch: string, x: number) => void) => {
  let x = 0;
  for (const ch of text) {
    draw?.(ch, x);
    x += c.measureText(ch).width + gap;
  }
  return Math.max(0, x - gap);
};

/** 畫滿一張透明的圖；沒有字就回傳 null */
export function paintInk(
  w: number,
  h: number,
  t: Words,
  /** 字的周圍淡淡蓋一層這個顏色（紙的顏色），壓到花紋也看得清楚 */
  halo?: string,
): HTMLCanvasElement | null {
  const main = t.main.trim();
  const sub = t.sub.trim();
  if (!t.on || (!main && !sub)) return null;
  const el = document.createElement('canvas');
  el.width = Math.max(2, Math.round(w));
  el.height = Math.max(2, Math.round(h));
  const c = el.getContext('2d');
  if (!c) return null;
  const s = Math.min(el.width, el.height);
  const family = fontFamilyCss(t.font.family);
  const font = (px: number) => `${t.font.weight} ${px}px ${family}`;
  const upright = t.place === 'left' || t.place === 'right';
  const room = (upright ? el.height : el.width) * 0.84;
  const wish = (s * t.size) / 100;
  c.fillStyle = t.color;
  c.strokeStyle = t.color;
  c.textBaseline = 'middle';
  if (halo) {
    c.shadowColor = halo;
    c.shadowBlur = s * 0.022;
  }
  c.textAlign = 'left';
  /* 太長就縮小 */
  const shrink = (text: string, size: number, gap: number): number => {
    c.font = font(size);
    const long = gapped(c, text, size * gap);
    return long > room ? size * (room / long) : size;
  };

  if (upright) {
    const chars = [...main];
    const big = Math.min(wish * 0.088, room / Math.max(1, chars.length * 1.18));
    const small = sub ? shrink(sub, wish * 0.034, 0.24) : 0;
    const edge = s * 0.075;
    const x = t.place === 'right' ? el.width - edge - big / 2 : edge + big / 2;
    const step = big * 1.18;
    const top = (el.height - step * chars.length) / 2 + step / 2;
    c.font = font(big);
    c.textAlign = 'center';
    chars.forEach((ch, i) => {
      const y = top + i * step;
      /* 直書時橫線、括號要跟著轉 */
      if (/[ー〜～—…－\-「」『』（）()《》〈〉【】]/.test(ch)) {
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI / 2);
        c.fillText(ch, 0, 0);
        c.restore();
      } else if (/[，。、．]/.test(ch)) c.fillText(ch, x + big * 0.55, y - big * 0.55);
      else c.fillText(ch, x, y);
    });
    const inward = t.place === 'right' ? -1 : 1;
    const next = x + inward * (big * 0.72 + small * 0.7);
    if (sub) {
      c.font = font(small);
      c.textAlign = 'left';
      const long = gapped(c, sub, small * 0.24);
      c.save();
      c.globalAlpha = 0.9;
      c.translate(next, el.height / 2);
      c.rotate(Math.PI / 2);
      gapped(c, sub, small * 0.24, (ch, at) => c.fillText(ch, at - long / 2, 0));
      c.restore();
    }
    if (t.line && main && sub) {
      c.globalAlpha = 0.45;
      c.lineWidth = Math.max(1, s * 0.0016);
      const lx = x + inward * big * 0.66;
      c.beginPath();
      c.moveTo(lx, el.height / 2 - room * 0.3);
      c.lineTo(lx, el.height / 2 + room * 0.3);
      c.stroke();
    }
    return el;
  }

  const middle = t.place === 'center';
  const big = main ? shrink(main, wish * (middle ? 0.24 : 0.078), middle ? 0.06 : 0.14) : 0;
  const small = sub ? shrink(sub, wish * (middle ? 0.045 : 0.034), 0.3) : 0;
  const space = main && sub ? s * (t.line ? 0.045 : 0.026) : 0;
  const tall = big + space + small;
  const y0 = middle
    ? (el.height - tall) / 2
    : t.place === 'top'
      ? s * 0.075
      : el.height - s * 0.075 - tall;
  const row = (text: string, size: number, gap: number, y: number, alpha: number) => {
    c.font = font(size);
    const left = (el.width - gapped(c, text, size * gap)) / 2;
    c.globalAlpha = alpha;
    gapped(c, text, size * gap, (ch, at) => c.fillText(ch, left + at, y));
    return left;
  };
  if (main) row(main, big, middle ? 0.06 : 0.14, y0 + big / 2, middle ? 0.9 : 1);
  if (sub) {
    const y = y0 + big + space + small / 2;
    row(sub, small, 0.3, y, 0.92);
  }
  if (t.line && main && sub) {
    /* 中間一顆小菱形，兩邊各一條線 */
    const y = y0 + big + space * 0.5;
    const r = s * 0.0055;
    const long = Math.min(el.width * 0.3, s * 0.2);
    c.globalAlpha = 0.6;
    c.lineWidth = Math.max(1, s * 0.0016);
    c.beginPath();
    for (const k of [-1, 1]) {
      c.moveTo(el.width / 2 + k * r * 2.6, y);
      c.lineTo(el.width / 2 + k * long, y);
    }
    c.stroke();
    c.beginPath();
    c.moveTo(el.width / 2, y - r);
    c.lineTo(el.width / 2 + r, y);
    c.lineTo(el.width / 2, y + r);
    c.lineTo(el.width / 2 - r, y);
    c.closePath();
    c.fill();
  }
  return el;
}

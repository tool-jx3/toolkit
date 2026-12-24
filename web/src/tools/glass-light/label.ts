/** 標籤：畫在 1024 × 1024 的畫布上，由引擎貼到玻璃外面。紙以外的三種（蝕刻、燙金、印色）只留線條和字。 */
import { fontFamilyCss } from '@/core/fonts';
import { drawShape } from '@/core/vector';
import { type EmblemId, emblem } from '@/core/vector/emblems';
import type { LabelDoc, LabelId } from './doc';

const Z = 1024;
const M = Z / 2;
type C = CanvasRenderingContext2D;
interface Pen {
  c: C;
  d: LabelDoc;
  /** 字與線的顏色、紙的顏色、有沒有紙 */
  ink: string;
  paper: string;
  solid: boolean;
  /** 置中的一行字；太長就縮小 */
  say(
    text: string,
    y: number,
    size: number,
    wide: number,
    o?: { weight?: number; color?: string; gap?: number },
  ): void;
  mark(id: EmblemId, x: number, y: number, size: number, color?: string): void;
  line(x0: number, y0: number, x1: number, y1: number, w: number): void;
}
const cut = (c: C, x: number, y: number, w: number, h: number, r: number) => {
  /* 四個角往內挖的框 */
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
  c.lineTo(x + w, y + h - r);
  c.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true);
  c.lineTo(x + r, y + h);
  c.arc(x, y + h, r, 0, -Math.PI / 2, true);
  c.lineTo(x, y + r);
  c.arc(x, y, r, Math.PI / 2, 0, true);
  c.closePath();
};
const box = (c: C, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};
/** 紙的顏色、一點點舊舊的邊 */
const sheet = (p: Pen, path: () => void) => {
  if (!p.solid) return;
  const { c } = p;
  c.save();
  path();
  c.fillStyle = p.paper;
  c.fill();
  c.clip();
  const g = c.createRadialGradient(M, M, Z * 0.25, M, M, Z * 0.68);
  g.addColorStop(0, 'rgba(90,50,10,0)');
  g.addColorStop(1, 'rgba(90,50,10,.28)');
  c.fillStyle = g;
  c.fillRect(0, 0, Z, Z);
  c.restore();
};
const lines = (text: string, most: number) =>
  text
    .split(/\n/)
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, most);

const DRAW: Record<Exclude<LabelId, 'none' | 'image'>, (p: Pen) => void> = {
  apothecary: (p) => {
    const { c, d } = p;
    const path = () => cut(c, 70, 170, 884, 684, 70);
    sheet(p, path);
    c.lineWidth = 9;
    cut(c, 98, 198, 828, 628, 66);
    c.stroke();
    c.lineWidth = 3;
    cut(c, 120, 220, 784, 584, 62);
    c.stroke();
    p.say(d.sub, 316, 58, 600);
    if (d.sub) p.line(300, 356, 724, 356, 3);
    p.say(d.title, 520, 190, 740);
    p.line(200, 640, M - 70, 640, 4);
    p.line(M + 70, 640, 824, 640, 4);
    p.mark(d.mark || 'star5', M, 640, 76);
    lines(d.note, 2).forEach((v, i) => {
      p.say(v, 722 + i * 52, 44, 700);
    });
  },
  spirit: (p) => {
    const { c, d } = p;
    sheet(p, () => box(c, 130, 90, 764, 844, 14));
    c.lineWidth = 8;
    box(c, 160, 120, 704, 784, 6);
    c.stroke();
    c.lineWidth = 3;
    box(c, 178, 138, 668, 748, 4);
    c.stroke();
    p.mark(d.mark || 'crown', M, 246, 130);
    p.say(d.sub, 364, 46, 560, { gap: 0.18 });
    p.line(230, 404, 794, 404, 3);
    p.say(d.title, 540, 200, 600);
    p.line(230, 680, 794, 680, 3);
    lines(d.note, 3).forEach((v, i) => {
      p.say(v, 740 + i * 54, 44, 580);
    });
  },
  crest: (p) => {
    const { c, d } = p;
    const path = () => {
      c.beginPath();
      c.moveTo(160, 120);
      c.quadraticCurveTo(M, 190, 864, 120);
      c.lineTo(864, 560);
      c.quadraticCurveTo(840, 800, M, 940);
      c.quadraticCurveTo(184, 800, 160, 560);
      c.closePath();
    };
    sheet(p, path);
    c.lineWidth = 12;
    path();
    c.stroke();
    p.mark(d.mark || 'lion', M, 360, 270);
    p.say(d.title, 610, 130, 600);
    p.say(d.sub, 706, 50, 460);
    p.say(lines(d.note, 1)[0] ?? '', 776, 38, 340);
  },
  round: (p) => {
    const { c, d } = p;
    sheet(p, () => {
      c.beginPath();
      c.arc(M, M, 440, 0, 7);
    });
    for (const [r, w] of [
      [420, 12],
      [392, 4],
      [300, 4],
    ]) {
      c.lineWidth = w;
      c.beginPath();
      c.arc(M, M, r, 0, 7);
      c.stroke();
    }
    p.mark(d.mark || 'crescent', M, 400, 190);
    p.say(d.title, 590, 110, 520);
    /* 繞著圓圈的小字 */
    const ring = `${d.sub || d.title}・`
      .repeat(12)
      .slice(0, d.sub ? Math.max(16, d.sub.length * 3 + 3) : 22);
    const chars = [...ring];
    chars.forEach((ch, i) => {
      c.save();
      c.translate(M, M);
      c.rotate((i / chars.length) * Math.PI * 2);
      c.font = c.font.replace(/[\d.]+px/, '54px');
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(ch, 0, -346);
      c.restore();
    });
    p.say(lines(d.note, 1)[0] ?? '', 690, 42, 420);
  },
  tag: (p) => {
    const { c, d } = p;
    const path = () => {
      c.beginPath();
      c.moveTo(M - 120, 90);
      c.lineTo(M + 120, 90);
      c.lineTo(740, 250);
      c.lineTo(740, 930);
      c.lineTo(284, 930);
      c.lineTo(284, 250);
      c.closePath();
    };
    sheet(p, path);
    c.lineWidth = 7;
    path();
    c.stroke();
    c.beginPath();
    c.arc(M, 180, 30, 0, 7);
    c.stroke();
    if (d.mark) p.mark(d.mark, M, 330, 150);
    p.say(d.title, d.mark ? 500 : 420, 130, 390);
    p.line(330, 600, 694, 600, 4);
    p.say(d.sub, 660, 50, 370);
    lines(d.note, 4).forEach((v, i) => {
      p.say(v, 736 + i * 50, 40, 380);
    });
  },
  poison: (p) => {
    const { c, d } = p;
    sheet(p, () => box(c, 110, 130, 804, 764, 10));
    c.lineWidth = 26;
    box(c, 140, 160, 744, 704, 4);
    c.stroke();
    p.mark(d.mark || 'skull', M, 390, 330);
    c.fillStyle = p.ink;
    c.fillRect(153, 600, 718, 160);
    p.say(d.title, 682, 130, 640, { color: p.solid ? p.paper : 'cut' });
    p.say(d.sub || lines(d.note, 1)[0] || '', 806, 48, 620);
  },
  modern: (p) => {
    const { c, d } = p;
    sheet(p, () => box(c, 200, 200, 624, 624, 0));
    p.say(d.title, 480, 170, 540);
    p.line(M - 60, 590, M + 60, 590, 8);
    p.say(d.sub, 664, 52, 520, { gap: 0.2 });
    p.say(lines(d.note, 1)[0] ?? '', 744, 38, 520);
  },
  ribbon: (p) => {
    const { c, d } = p;
    if (d.mark) p.mark(d.mark, M, 270, 220);
    const y = 420;
    const path = () => {
      c.beginPath();
      c.moveTo(60, y + 70);
      c.lineTo(230, y + 40);
      c.lineTo(230, y);
      c.quadraticCurveTo(M, y + 56, 794, y);
      c.lineTo(794, y + 40);
      c.lineTo(964, y + 70);
      c.lineTo(900, y + 140);
      c.lineTo(964, y + 230);
      c.lineTo(794, y + 206);
      c.lineTo(794, y + 180);
      c.quadraticCurveTo(M, y + 236, 230, y + 180);
      c.lineTo(230, y + 206);
      c.lineTo(60, y + 230);
      c.lineTo(124, y + 140);
      c.closePath();
    };
    sheet(p, path);
    c.lineWidth = 9;
    path();
    c.stroke();
    p.say(d.title, y + 122, 124, 520);
    p.say(d.sub, y + 296, 56, 600);
  },
  text: (p) => {
    const { d } = p;
    if (d.mark) p.mark(d.mark, M, 300, 240);
    p.say(d.title, d.mark ? 540 : 480, 200, 900);
    p.say(d.sub, d.mark ? 676 : 630, 66, 800, { gap: 0.12 });
    lines(d.note, 2).forEach((v, i) => {
      p.say(v, (d.mark ? 756 : 716) + i * 56, 46, 800);
    });
  },
};

export function paintLabel(d: LabelDoc, image: CanvasImageSource | null): HTMLCanvasElement | null {
  if (d.style === 'none' || (d.style === 'image' && !image)) return null;
  const canvas = document.createElement('canvas');
  canvas.width = Z;
  canvas.height = Z;
  const c = canvas.getContext('2d');
  if (!c) return null;
  if (d.style === 'image' && image && d.image) {
    const k = Math.min(Z / d.image.width, Z / d.image.height);
    const w = d.image.width * k;
    const h = d.image.height * k;
    c.drawImage(image, (Z - w) / 2, (Z - h) / 2, w, h);
    if (d.ink !== 'paper') {
      /* 只留形狀，換成選的顏色 */
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = d.color;
      c.fillRect(0, 0, Z, Z);
    }
    return canvas;
  }
  const solid = d.ink === 'paper';
  const family = fontFamilyCss(d.font.family);
  c.strokeStyle = d.color;
  c.fillStyle = d.color;
  c.lineJoin = 'round';
  c.font = `${d.font.weight} 60px ${family}`;
  const pen: Pen = {
    c,
    d,
    ink: d.color,
    paper: d.paper,
    solid,
    say: (text, y, size, wide, o = {}) => {
      if (!text) return;
      c.save();
      c.font = `${d.font.weight} ${size}px ${family}`;
      const gap = size * (o.gap ?? 0.04);
      const chars = [...text];
      const total =
        chars.reduce((n, ch) => n + c.measureText(ch).width, 0) + gap * (chars.length - 1);
      const k = Math.min(1, wide / Math.max(1, total));
      if (o.color === 'cut') c.globalCompositeOperation = 'destination-out';
      else c.fillStyle = o.color ?? d.color;
      c.translate(M, y);
      c.scale(k, k);
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      let x = -total / 2;
      for (const ch of chars) {
        c.fillText(ch, x, 0);
        x += c.measureText(ch).width + gap;
      }
      c.restore();
    },
    mark: (id, x, y, size, color) => {
      drawShape(c, emblem(id, x, y, size, { fill: color ?? d.color }));
    },
    line: (x0, y0, x1, y1, w) => {
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    },
  };
  DRAW[d.style as keyof typeof DRAW](pen);
  return canvas;
}
/** 標籤上用到的字（載字型用） */
export const labelWords = (d: LabelDoc): string => `${d.title}${d.sub}${d.note}・`;

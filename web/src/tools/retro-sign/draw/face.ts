/**
 * 招牌面的排法（琺瑯、燈箱、側掛、霓虹、木招牌共用）：圖案、副標、店名、小字各放在哪裡，板子要多大。
 * 店名的字高固定 200 單位，板子跟著字數變長；太長時字先壓窄，再不行才分兩行。
 */

import { makeCanvas } from '@/core/image';
import { ICONS, type IconId, type Mark } from '../icons';
import {
  emLength,
  fitText,
  type Letters,
  shift,
  splitRows,
  type TextBlock,
  typedRows,
  wrapSmall,
} from '../text';
import { type Box, type Ctx, context } from './kit';

export interface FaceText {
  name: string;
  sub: string;
  notes: string;
  icon: IconId | 'none';
}

export interface FaceLayout {
  w: number;
  h: number;
  name: TextBlock;
  nameBox: Box;
  sub: TextBlock | null;
  subBox: Box | null;
  notes: TextBlock[];
  /** 小字整塊的範圍 */
  noteBox: Box | null;
  icon: Box | null;
}

export interface FaceOptions {
  vertical: boolean;
  /** 內容到板子邊緣 */
  pad: number;
  /** 店名最長幾單位 */
  long?: number;
  /** 副標、小字的高 */
  subH?: number;
  noteH?: number;
  gap?: number;
  /** 小字的上下留白（小字有自己的底色時） */
  noteAir?: number;
  tracking?: number;
  /** 小字獨佔最下面一整條（圖案不蓋到它） */
  wideNotes?: boolean;
}

export const SIZE = 200;

export function layFace(t: FaceText, name: Letters, small: Letters, o: FaceOptions): FaceLayout {
  const { vertical, pad } = o;
  const long = o.long ?? 1500;
  const gap = o.gap ?? 24;
  const noteAir = o.noteAir ?? 0;
  const sub = t.sub.trim();
  const typedNotes = typedRows(t.notes).slice(0, 3);
  /* 直的板子窄：太長的小字分成兩三行，不要擠成一條線 */
  const notes = vertical
    ? typedNotes.flatMap((n) => splitRows(n, Math.min(3, Math.ceil(emLength(n, small) / 8))))
    : typedNotes;
  const named = typedRows(t.name).length > 0;
  /* 沒有店名：圖案放在店名的位置；圖案也沒有、只有副標或小字時，店名的位置收掉；什麼都沒有就是一塊空的板子 */
  const instead = !named && t.icon !== 'none';
  const icon = named && t.icon !== 'none';
  const hollow = !named && !instead && (!!sub || notes.length > 0);
  const typed = Math.max(1, typedRows(t.name).length);
  const em = Math.max(1, emLength(t.name || '　', name, vertical));
  /* 壓到 0.72 還放不下就分兩行 */
  const rows = typed > 1 ? typed : em * SIZE * 0.72 > long ? 2 : 1;
  const perRow = typed > 1 ? em : em / rows;
  const across = SIZE * (rows === 1 ? 1 : rows * (rows > 2 ? 0.7 : 0.82));
  const along = Math.min(long, Math.max(SIZE * (em < 1.5 ? 1.05 : 1), perRow * SIZE * 1.03));
  const fit = { vertical, rows: Math.max(rows, 1), squeeze: 0.62, tracking: o.tracking };
  const inPlace = (b: Box): Box | null => {
    if (!instead) return null;
    const s = Math.min(b.w, b.h);
    return { x: b.x + (b.w - s) / 2, y: b.y + (b.h - s) / 2, w: s, h: s };
  };

  if (vertical) {
    const wide = Math.max(across, sub || notes.length ? 236 : across);
    const w = wide + pad * 2;
    const high = hollow ? 0 : along;
    let y = pad;
    let iconBox: Box | null = null;
    if (icon) {
      const s = Math.min(wide * 0.78, 170);
      iconBox = { x: (w - s) / 2, y, w: s, h: s };
      y += s + gap;
    }
    const top = sub ? laySub(sub, small, { x: pad, y, w: wide, h: o.subH ?? 58 }) : null;
    if (top) y += top.box.h + (hollow ? 0 : gap);
    const nameBox: Box = { x: (w - across) / 2, y, w: across, h: high };
    y += high;
    let noteBox: Box | null = null;
    const lines: TextBlock[] = [];
    if (notes.length) {
      if (y > pad) y += gap;
      const h = o.noteH ?? 40;
      noteBox = { x: pad, y, w: wide, h: notes.length * h * 1.22 - h * 0.22 + noteAir * 2 };
      notes.forEach((n, i) => {
        const b = fitText(n, small, wide - noteAir, h, { squeeze: 0.66, rows: 1, air: 0.4 });
        lines.push(shift(b, pad + noteAir / 2, y + noteAir + i * h * 1.22));
      });
      y += noteBox.h;
    }
    return {
      w,
      h: y + pad,
      name: shift(fitText(t.name, name, nameBox.w, nameBox.h, fit), nameBox.x, nameBox.y),
      nameBox,
      sub: top?.text ?? null,
      subBox: top?.box ?? null,
      notes: lines,
      noteBox,
      icon: iconBox ?? inPlace(nameBox),
    };
  }

  /* 橫書：圖案在左，右邊由上往下是副標、店名、小字 */
  const right = Math.max(along, sub || notes.length ? 330 : along);
  const high = hollow ? 0 : across;
  const top = sub ? laySub(sub, small, { x: 0, y: 0, w: right, h: o.subH ?? 60 }) : null;
  const subH = top ? top.box.h : 0;
  const noteH = o.noteH ?? 42;
  const notesH = notes.length ? notes.length * noteH * 1.22 - noteH * 0.22 + noteAir * 2 : 0;
  const wide = !!o.wideNotes;
  const mainH = high + subH + (top && high ? gap : 0);
  const contentH = mainH + (notes.length && !wide ? notesH + (mainH ? gap : 0) : 0);
  const iconS = icon ? Math.min(contentH, 250) : 0;
  const x = pad + (icon ? iconS + gap * 1.5 : 0);
  const w = x + right + pad;
  let y = pad + mainH - high;
  const nameBox: Box = { x: x + (right - along) / 2, y, w: along, h: high };
  y += high;
  let noteBox: Box | null = null;
  const lines: TextBlock[] = [];
  if (notes.length) {
    if (y > pad) y += gap;
    noteBox = wide ? { x: pad, y, w: w - pad * 2, h: notesH } : { x, y, w: right, h: notesH };
    const { x: nx, w: nw } = noteBox;
    const first = y + noteAir;
    notes.forEach((n, i) => {
      const b = fitText(n, small, nw - noteAir * 2, noteH, { squeeze: 0.66, rows: 1, air: 0.5 });
      lines.push(shift(b, nx + noteAir, first + i * noteH * 1.22));
    });
    y += notesH;
  }
  return {
    w,
    h: y + pad,
    name: shift(fitText(t.name, name, nameBox.w, nameBox.h, fit), nameBox.x, nameBox.y),
    nameBox,
    sub: top && shift(top.text, x, pad),
    subBox: top && { ...top.box, x, y: pad },
    notes: lines,
    noteBox,
    icon: icon ? { x: pad, y: pad + (contentH - iconS) / 2, w: iconS, h: iconS } : inPlace(nameBox),
  };
}

/** 副標：b 是一行時的框（字高是框的八成），太長分行時框跟著變高 */
function laySub(text: string, l: Letters, b: Box): { text: TextBlock; box: Box } {
  const h = b.h * 0.8;
  const edge = (b.h - h) / 2;
  const inner = b.w - edge * 4;
  const r = wrapSmall(text, l, inner, h, { air: 0.9 });
  return {
    text: shift(r.block, b.x + edge * 2, b.y + edge),
    box: { ...b, h: r.h + edge * 2 },
  };
}

/* ---------- 圖案 ---------- */

function paintMarks(ctx: Ctx, marks: readonly Mark[], color: string): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const m of marks) {
    ctx.globalCompositeOperation = m.x ? 'destination-out' : 'source-over';
    if (m.f) {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(m.f));
    }
    if (m.s) {
      ctx.strokeStyle = color;
      ctx.lineWidth = m.w ?? 6;
      ctx.stroke(new Path2D(m.s));
    }
  }
}

/** 畫圖案：挖空的地方要透出底下的顏色，所以先畫在自己的小畫布上 */
export function drawIcon(ctx: Ctx, id: IconId, b: Box, color: string, k: number): void {
  const px = Math.max(8, Math.round(b.w * k));
  const c = makeCanvas(px, px);
  const x = context(c);
  x.scale(px / 100, px / 100);
  paintMarks(x, ICONS[id].solid, color);
  ctx.drawImage(c, b.x, b.y, b.w, b.h);
}

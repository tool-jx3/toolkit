/** 畫像單（警方協尋、懸賞、尋人啟事）與三個目擊者並排 */
import {
  PICTURE_FONT,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { fitSize, line, rect, text } from '@/core/vector/kit';
import { HAND_FONT, paperSheet, signature, squareSeal } from '@/core/vector/paper';
import { FACE_H, FACE_W } from './geometry';
import type { Face, FitDoc } from './model';
import { remember } from './model';
import { paperOf, portrait } from './render';
import { MOOD_LABEL, SHEET_HEADING } from './strings';
import { testimony } from './words';

export const seenBy = (d: FitDoc, i: number): Face =>
  remember(d.face, d.witnesses[i]!, d.seed * 10 + i);
export const wordsOf = (d: FitDoc, i: number): string => {
  const w = d.witnesses[i]!;
  return w.words.trim() || testimony(seenBy(d, i), w.mood, d.seed * 10 + i);
};
export const nameOf = (d: FitDoc, i: number): string =>
  d.witnesses[i]!.name.trim() || `目擊者 ${'甲乙丙'[i]}`;

const face = (f: Face, d: FitDoc, seed: number, x: number, y: number, w: number): Shape => ({
  type: 'image',
  source: portrait(f, d.style, seed),
  x,
  y,
  w,
  h: (w * FACE_H) / FACE_W,
});
export const facePicture = (d: FitDoc): Picture => ({
  width: FACE_W,
  height: FACE_H,
  background: paperOf(d.style),
  items: [face(d.face, d, d.seed, 0, 0, FACE_W)],
});

const W = 1000;
const H = 1414;
const INK = '#23211f';
const rowsOf = (d: FitDoc): [string, string][] =>
  d.info
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 9)
    .map((l) => {
      const at = l.search(/[:：]/);
      return at > 0 ? [l.slice(0, at).trim(), l.slice(at + 1).trim()] : ['', l];
    });
const paragraph = (
  t: string,
  x: number,
  y: number,
  o: {
    size: number;
    width: number;
    gap: number;
    max: number;
    anchor?: 'middle';
    family?: string;
    color?: string;
    weight?: number;
  },
): Shape[] =>
  wrapEstimated(t.trim(), o.size, o.width)
    .slice(0, o.max)
    .map((r, i) =>
      text(r, x, y + i * o.gap, o.size, {
        fill: o.color ?? INK,
        anchor: o.anchor,
        family: o.family,
        weight: o.weight,
      }),
    );
function police(d: FitDoc, title: string): Shape[] {
  const rows = rowsOf(d);
  const [bw, bx, by] = [560, 60, 200];
  const bh = (bw * FACE_H) / FACE_W;
  const rx = bx + bw + 34;
  const rw = W - 60 - rx;
  const pitch = Math.min(118, 560 / Math.max(1, rows.length));
  return [
    rect(60, 56, W - 120, 96, { fill: INK }),
    text(title, 90, 104, fitSize(title, 52, 560, 16), { fill: '#f6f3ea', weight: 800 }),
    text(d.caseNo, W - 90, 104, fitSize(d.caseNo, 30, 250, 10), {
      anchor: 'end',
      fill: '#f6f3ea',
      family: PICTURE_MONO,
    }),
    face(d.face, d, d.seed, bx, by, bw),
    rect(bx, by, bw, bh, { stroke: INK, width: 3 }),
    /* 右邊的欄位 */
    text('對象', rx, by + 14, 20, { fill: '#6d675d' }),
    ...paragraph(d.who || '身分不明', rx, by + 58, {
      size: 32,
      width: rw,
      gap: 42,
      max: 2,
      weight: 800,
    }),
    line(rx, by + 138, W - 60, by + 138, { stroke: INK, width: 3 }),
    ...rows.flatMap(([a, b], i): Shape[] => {
      const y = by + 172 + i * pitch;
      return [
        ...(a ? [text(a, rx, y, fitSize(a, 22, rw), { fill: '#6d675d' })] : []),
        text(
          b,
          rx,
          y + (a ? Math.min(42, pitch * 0.42) : 8),
          fitSize(b, Math.min(30, pitch * 0.4), rw, 9),
          {
            fill: INK,
            weight: 600,
          },
        ),
        line(rx, y + pitch - 26, W - 60, y + pitch - 26, { stroke: '#a39c8e', width: 1.2 }),
      ];
    }),
    text('備註', 60, by + bh + 56, 22, { fill: '#6d675d' }),
    line(60, by + bh + 80, W - 60, by + bh + 80, { stroke: INK, width: 2 }),
    ...paragraph(d.note, 60, by + bh + 120, { size: 30, width: W - 130, gap: 50, max: 4 }),
    ...[0, 1, 2, 3].map((i) =>
      line(60, by + bh + 146 + i * 50, W - 60, by + bh + 146 + i * 50, {
        stroke: '#a39c8e',
        width: 1,
      }),
    ),
    ...signature(d.sign, 260, H - 92, 46, '#22355e', d.seed),
    ...(d.stamp ? squareSeal('協尋專用', W - 160, H - 130, 130, '#b3281e', -7) : []),
  ];
}
function wanted(d: FitDoc, title: string): Shape[] {
  const rows = rowsOf(d);
  const bw = 600;
  const bh = (bw * FACE_H) / FACE_W;
  const by = 262;
  const low = by + bh;
  const mid = W / 2;
  const big = fitSize(title, 176, W - 160, 20);
  const chars = [...title];
  /* 兩三個字就撐開到整排 */
  const spread = chars.length <= 4 && chars.length > 1;
  return [
    rect(46, 46, W - 92, H - 92, { stroke: '#4a3218', width: 5 }),
    rect(60, 60, W - 120, H - 120, { stroke: '#4a3218', width: 1.5 }),
    ...(spread
      ? chars.map((c, i) =>
          text(
            c,
            mid + (i - (chars.length - 1) / 2) * Math.min(330, 760 / (chars.length - 1 || 1)),
            158,
            158,
            {
              anchor: 'middle',
              weight: 900,
              fill: '#33200e',
              family: PICTURE_SERIF,
            },
          ),
        )
      : [
          text(title, mid, 158, big, {
            anchor: 'middle',
            weight: 900,
            fill: '#33200e',
            family: PICTURE_SERIF,
          }),
        ]),
    face(d.face, d, d.seed, mid - bw / 2, by, bw),
    rect(mid - bw / 2, by, bw, bh, { stroke: '#33200e', width: 6 }),
    text(d.who || '身分不明', mid, low + 62, fitSize(d.who || '身分不明', 60, W - 190, 16), {
      anchor: 'middle',
      weight: 900,
      fill: '#33200e',
      family: PICTURE_SERIF,
    }),
    line(120, low + 106, W - 120, low + 106, { stroke: '#4a3218', width: 2 }),
    ...rows.slice(0, 6).map(([a, b], i): Shape => {
      const t = a ? `${a}　${b}` : b;
      return text(
        t,
        i % 2 ? mid + 24 : 120,
        low + 142 + Math.floor(i / 2) * 40,
        fitSize(t, 26, mid - 150, 8),
        {
          fill: '#3b2712',
          family: PICTURE_SERIF,
          weight: 600,
        },
      );
    }),
    ...paragraph(d.note, mid, low + 158 + Math.ceil(Math.min(6, rows.length) / 2) * 40, {
      size: 25,
      width: W - 260,
      gap: 36,
      max: 2,
      anchor: 'middle',
      family: PICTURE_SERIF,
      color: '#3b2712',
    }),
    ...(d.stamp ? squareSeal('懸賞之印', W - 168, low - 62, 128, '#a02a1c', 8) : []),
    text(d.caseNo, 84, H - 84, 20, { fill: '#6b4f2c', family: PICTURE_MONO }),
    text(d.sign, W - 84, H - 84, fitSize(d.sign, 22, 360), {
      anchor: 'end',
      fill: '#6b4f2c',
      family: PICTURE_SERIF,
    }),
  ];
}
function missing(d: FitDoc, title: string): Shape[] {
  const rows = rowsOf(d);
  const bw = 480;
  const bh = (bw * FACE_H) / FACE_W;
  const by = 220;
  const rx = 60 + bw + 40;
  const rw = W - 60 - rx;
  const tabs = 9;
  const top = H - 230;
  const tw = W / tabs;
  const gone = (i: number) => d.worn && (d.seed * 7 + i * 5) % 11 < 3;
  const tag = d.sign.trim() || d.caseNo;
  return [
    rect(0, 0, W, 168, { fill: '#c3271b' }),
    text(title, W / 2, 86, fitSize(title, 104, W - 120, 20), {
      anchor: 'middle',
      weight: 900,
      fill: '#ffffff',
    }),
    face(d.face, d, d.seed, 60, by, bw),
    rect(60, by, bw, bh, { stroke: INK, width: 2 }),
    ...paragraph(d.who || '身分不明', rx, by + 34, {
      size: 44,
      width: rw,
      gap: 58,
      max: 2,
      weight: 900,
    }),
    ...rows.slice(0, 8).flatMap(([a, b], i): Shape[] => {
      const y = by + 170 + i * Math.min(62, 420 / rows.length);
      const t = a ? `${a}：${b}` : b;
      return [text(t, rx, y, fitSize(t, 28, rw, 9), { fill: INK, weight: 600 })];
    }),
    ...paragraph(d.note, W / 2, by + bh + 74, {
      size: 38,
      width: W - 150,
      gap: 56,
      max: 5,
      anchor: 'middle',
      weight: 700,
    }),
    text(d.caseNo, 60, top - 40, 20, { fill: '#6d675d', family: PICTURE_MONO }),
    line(0, top, W, top, { stroke: '#8d867a', width: 1.5, dash: [8, 7] }),
    /* 下面一條一條可以撕走 */
    ...Array.from({ length: tabs }, (_, i): Shape[] => {
      const x = i * tw;
      if (gone(i)) return [rect(x, top + 6, tw, 240, { fill: '#5d5a55' })];
      return [
        ...(i ? [line(x, top, x, H, { stroke: '#8d867a', width: 1.5, dash: [8, 7] })] : []),
        text(tag, x + tw / 2, top + 115, fitSize(tag, 30, 190, 8), {
          anchor: 'middle',
          rotate: 90,
          weight: 700,
          fill: INK,
        }),
      ];
    }).flat(),
  ];
}
const SHEET_PAPER = { police: '#f7f4ea', wanted: '#e3c792', missing: '#fbfaf6' } as const;
export function sheetPicture(d: FitDoc): Picture {
  const title = d.heading.trim() || SHEET_HEADING[d.sheet];
  const body = { police, wanted, missing }[d.sheet](d, title);
  const wear = d.worn ? { police: 34, wanted: 66, missing: 18 }[d.sheet] : 0;
  return {
    width: W,
    height: H,
    background: d.worn ? undefined : SHEET_PAPER[d.sheet],
    items: d.worn
      ? paperSheet(
          W,
          H,
          { color: SHEET_PAPER[d.sheet], wear, seed: d.seed, folds: d.sheet !== 'wanted' },
          body,
        )
      : body,
  };
}

const CW = 520;
/** 三個人各自記得的臉，下面是證詞 */
export function lineupPicture(d: FitDoc): Picture {
  const pad = 36;
  const fw = CW - 40;
  const fh = (fw * FACE_H) / FACE_W;
  const n = d.witnesses.length;
  const wrapped = d.witnesses.map((_, i) => wrapEstimated(`「${wordsOf(d, i)}」`, 25, CW - 60));
  const rows = Math.min(9, Math.max(4, ...wrapped.map((l) => l.length)));
  /** 照片下面留多高：名字＋最長的那一段證詞 */
  const low = 210 + rows * 37;
  return {
    width: CW * n + pad * (n + 1),
    height: fh + low,
    background: '#5b4a38',
    items: d.witnesses.flatMap((w, i): Shape[] => {
      const x = pad + i * (CW + pad);
      const name = nameOf(d, i);
      const lines = wrapped[i]!;
      return [
        rect(x + 6, pad + 8, CW, fh + low - pad * 2, { fill: '#000000', opacity: 0.25 }),
        rect(x, pad, CW, fh + low - pad * 2, { fill: '#f6f2e7' }),
        face(seenBy(d, i), d, d.seed * 10 + i, x + 20, pad + 20, fw),
        rect(x + 20, pad + 20, fw, fh, { stroke: INK, width: 1.5, opacity: 0.6 }),
        text(name, x + 26, pad + fh + 58, fitSize(name, 32, CW - 190, 10), {
          fill: INK,
          weight: 800,
          family: PICTURE_FONT,
        }),
        ...(w.mood === 'plain'
          ? []
          : [
              text(MOOD_LABEL[w.mood], x + CW - 26, pad + fh + 58, 22, {
                anchor: 'end',
                fill: '#8a3b28',
                weight: 600,
              }),
            ]),
        line(x + 26, pad + fh + 88, x + CW - 26, pad + fh + 88, { stroke: INK, width: 1.5 }),
        ...lines.slice(0, 9).map((r, k) =>
          text(
            k === 8 && lines.length > 9 ? `${r.slice(0, -1)}…` : r,
            x + 28,
            pad + fh + 124 + k * 37,
            25,
            {
              fill: '#33302b',
              family: `"${HAND_FONT}", ${PICTURE_SERIF}`,
            },
          ),
        ),
      ];
    }),
  };
}

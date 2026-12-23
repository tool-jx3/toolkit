import type { Picture, Shape } from '@/core/vector';
import { PICTURE_SERIF } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import { circle, line, paperGrain, path, rect, text } from '@/core/vector/kit';
import type { MelodyDoc, Paper, Score } from './model';
import { KEY_INFO, type Note, parseMelody, staffOf } from './rules';
import { SYMBOLS } from './strings';

const LOOK: Record<Paper, { bg: string; ink: string; soft: string }> = {
  plain: { bg: '#ffffff', ink: '#1d1d20', soft: '#6b6b70' },
  old: { bg: '#ecdcb6', ink: '#37260f', soft: '#80673c' },
  dark: { bg: '#17181c', ink: '#efe9d8', soft: '#a19a86' },
};
const W = 1200;
const EDGE = 70;
/** 五線譜一格的高度 */
const G = 14;

/** 高音譜號：(x, y) 是第二線（G） */
function clef(x: number, y: number, ink: string): Shape {
  const p = { stroke: ink, cap: 'round', join: 'round' } as const;
  return {
    type: 'group',
    x,
    y,
    scale: G,
    items: [
      path(
        'M0.05 0.42C-0.5 0.32 -0.55 -0.42 0.05 -0.6C0.75 -0.78 1.15 0.05 0.75 0.6C0.35 1.15 -0.6 1.1 -1.05 0.5C-1.6 -0.35 -1 -1.35 -0.2 -2.05C0.5 -2.7 0.85 -3.5 0.6 -4.2C0.42 -4.6 0.1 -4.3 -0.1 -3.7C-0.3 -3 -0.12 -2.3 0 -1.6L0.5 1.6C0.62 2.4 0.1 2.75 -0.4 2.5',
        { ...p, width: 0.17 },
      ),
      path('M0.8 -0.1C0.95 0.45 0.4 1.02 -0.15 0.95', { ...p, width: 0.32 }),
      path('M-1.2 -0.3C-1.1 -1 -0.5 -1.7 0 -2.15', { ...p, width: 0.3 }),
      path('M0.55 -3.1C0.7 -3.5 0.72 -3.9 0.55 -4.25', { ...p, width: 0.28 }),
      circle(-0.42, 2.18, 0.32, { fill: ink }),
    ],
  };
}
/** 升、還原、降（中心在 (x, y)） */
function sign(kind: -1 | 0 | 1, x: number, y: number, s: number, ink: string): Shape {
  const pen = { stroke: ink, width: 0.13 } as const;
  const bar = { stroke: ink, width: 0.3 } as const;
  const items =
    kind > 0
      ? [
          path('M-0.22 -1.25V1.35M0.22 -1.35V1.25', pen),
          path('M-0.5 -0.3L0.5 -0.58M-0.5 0.56L0.5 0.28', bar),
        ]
      : kind === 0
        ? [
            path('M-0.3 -1.4V0.72M0.3 -0.72V1.4', pen),
            path('M-0.3 -0.32L0.3 -0.52M-0.3 0.56L0.3 0.36', bar),
          ]
        : [
            path('M-0.32 -1.75V0.72C0.15 0.4 0.5 0.1 0.46 -0.2C0.42 -0.55 -0.05 -0.5 -0.32 -0.1', {
              ...pen,
              width: 0.17,
              join: 'round',
            }),
          ];
  return { type: 'group', x, y, scale: s, items };
}
const headed = (d: MelodyDoc, sub: string): { items: Shape[]; top: number } => {
  const L = LOOK[d.paper];
  const title = d.title.trim();
  const note = d.note.trim();
  return {
    items: [
      ...(title
        ? [
            text(title, W / 2, 74, 40, {
              anchor: 'middle',
              weight: 700,
              fill: L.ink,
              family: PICTURE_SERIF,
            }),
          ]
        : []),
      ...(note
        ? [
            text(note, W - EDGE, title ? 122 : 60, 21, {
              anchor: 'end',
              fill: L.soft,
              family: PICTURE_SERIF,
            }),
          ]
        : []),
      ...(sub
        ? [text(sub, EDGE, title ? 122 : 60, 22, { fill: L.soft, family: PICTURE_SERIF })]
        : []),
    ],
    top: title ? 150 : note || sub ? 90 : 50,
  };
};
const wrapBars = (bars: Note[][], width: (n: Note) => number, max: number): Note[][][] => {
  const rows: Note[][][] = [[]];
  let used = 0;
  for (const bar of bars) {
    const w = bar.reduce((a, n) => a + width(n), 24);
    if (used && used + w > max) {
      rows.push([]);
      used = 0;
    }
    rows.at(-1)!.push(bar);
    used += w;
  }
  return rows;
};
const finish = (d: MelodyDoc, items: Shape[], height: number): Picture => {
  const L = LOOK[d.paper];
  return {
    width: W,
    height,
    background: L.bg,
    items: [...(d.paper === 'old' ? paperGrain(W, height, 'melody') : []), ...items],
  };
};
/** 一種長度怎麼畫：符頭空不空、有沒有桿、幾條符尾、附點 */
const look = (beats: number) => {
  const dot = [0.375, 0.75, 1.5, 3, 6].includes(beats);
  const base = dot ? beats / 1.5 : beats;
  return { open: base >= 2, stem: base < 4, flags: base >= 1 ? 0 : base >= 0.5 ? 1 : 2, dot };
};
function rest(x: number, mid: number, beats: number, ink: string): Shape[] {
  const p = { stroke: ink, width: 3.4, cap: 'round', join: 'round' } as const;
  const { flags, dot } = look(beats);
  return [
    ...(beats >= 4
      ? [rect(x - 10, mid - G, 20, G / 2, { fill: ink })]
      : beats >= 2
        ? [rect(x - 10, mid - G / 2, 20, G / 2, { fill: ink })]
        : flags
          ? Array.from({ length: flags }, (_, i): Shape[] => [
              circle(x - 6, mid - 8 + i * G, 4, { fill: ink }),
              path(
                `M${x - 6} ${mid - 6 + i * G}Q${x + 3} ${mid - 3 + i * G} ${x + 8} ${mid - 11 + i * G}${i ? '' : `L${x - 1} ${mid + 18}`}`,
                { ...p, width: 2.6 },
              ),
            ]).flat()
          : [
              path(
                `M${x - 5} ${mid - 20}L${x + 6} ${mid - 6}Q${x - 6} ${mid} ${x + 6} ${mid + 10}Q${x - 9} ${mid + 5} ${x + 1} ${mid + 20}`,
                p,
              ),
            ]),
    ...(dot ? [circle(x + 16, mid - 5, 3, { fill: ink })] : []),
  ];
}
function staffPicture(d: MelodyDoc): Picture {
  const L = LOOK[d.paper];
  const { bars } = parseMelody(d.score);
  const info = KEY_INFO[d.key];
  const signs = Math.abs(info.sharps);
  const lead = 78 + signs * 17;
  const wide = (n: Note) => 40 + Math.min(3, n.beats) * 15 + (n.acc ? 14 : 0);
  const rows = wrapBars(bars, wide, W - EDGE * 2 - lead);
  const head = headed(d, `♩＝${d.bpm}`);
  const items = [...head.items];
  const all = bars
    .flat()
    .filter((n) => n.degree)
    .map((n) => staffOf(n, d.key).step);
  const above = Math.max(0, Math.max(8, ...all) - 8) * (G / 2);
  const below = Math.max(0, -Math.min(0, ...all)) * (G / 2);
  const pitch = G * 4 + 78 + above + below;
  rows.forEach((row, i) => {
    /* 最下面那條線 */
    const y0 = head.top + 46 + above + G * 4 + i * pitch;
    const last = i === rows.length - 1;
    const used = row.reduce((a, b) => a + b.reduce((c, n) => c + wide(n), 24), 0);
    const room = W - EDGE * 2 - lead;
    const k = last && used < room * 0.7 ? 1 : room / used;
    const end = EDGE + lead + used * k;
    for (let j = 0; j < 5; j++)
      items.push(line(EDGE, y0 - j * G, end, y0 - j * G, { stroke: L.ink, width: 1.6 }));
    items.push(clef(EDGE + 30, y0 - G, L.ink));
    for (let j = 0; j < signs; j++) {
      const step = info.sharps > 0 ? [8, 5][j]! : [4, 7][j]!;
      items.push(sign(info.sharps > 0 ? 1 : -1, EDGE + 66 + j * 17, y0 - (step * G) / 2, G, L.ink));
    }
    let x = EDGE + lead;
    row.forEach((bar, b) => {
      for (const n of bar) {
        const w = wide(n) * k;
        const cx = x + 14 + (n.acc ? 14 : 0);
        x += w;
        if (!n.degree) {
          items.push(...rest(cx, y0 - 2 * G, n.beats, L.ink));
          continue;
        }
        const { step, sign: acc } = staffOf(n, d.key);
        const y = y0 - (step * G) / 2;
        const { open, stem, flags, dot } = look(n.beats);
        for (let s = -2; s >= step; s -= 2)
          items.push(
            line(cx - 15, y0 - (s * G) / 2, cx + 15, y0 - (s * G) / 2, {
              stroke: L.ink,
              width: 1.8,
            }),
          );
        for (let s = 10; s <= step; s += 2)
          items.push(
            line(cx - 15, y0 - (s * G) / 2, cx + 15, y0 - (s * G) / 2, {
              stroke: L.ink,
              width: 1.8,
            }),
          );
        if (acc !== null) items.push(sign(acc, cx - 21, y, G, L.ink));
        items.push({
          type: 'group',
          x: cx,
          y,
          rotate: stem ? -20 : 0,
          items: [
            path(
              'M-9.5 0A9.5 6.4 0 1 0 9.5 0A9.5 6.4 0 1 0 -9.5 0Z',
              open ? { stroke: L.ink, width: 3 } : { fill: L.ink },
            ),
          ],
        });
        if (stem) {
          const up = step < 4;
          const sx = cx + (up ? 9 : -9);
          const tip = y + (up ? -1 : 1) * (G * 3.4 + (flags > 1 ? 8 : 0));
          items.push(line(sx, y + (up ? -2 : 2), sx, tip, { stroke: L.ink, width: 2.2 }));
          for (let f = 0; f < flags; f++) {
            const fy = tip + (up ? 1 : -1) * f * 12;
            const s = up ? 1 : -1;
            items.push(
              path(
                `M${sx} ${fy}C${sx + 2} ${fy + 12 * s} ${sx + 18} ${fy + 14 * s} ${sx + 11} ${fy + 34 * s}C${sx + 13} ${fy + 20 * s} ${sx + 4} ${fy + 17 * s} ${sx} ${fy + 14 * s}Z`,
                { fill: L.ink },
              ),
            );
          }
        }
        if (dot) items.push(circle(cx + 18, y - (step % 2 ? 0 : G / 2), 3, { fill: L.ink }));
        /* 比 4 拍長的、2.5 拍這種寫不出來的：旁邊註記 */
        if (![0.25, 0.5, 1, 2, 4, 0.375, 0.75, 1.5, 3, 6].includes(n.beats))
          items.push(text(`${n.beats} 拍`, cx, y0 + 26, 14, { anchor: 'middle', fill: L.soft }));
      }
      x += 24 * k;
      const bx = Math.min(end, x - 12 * k);
      if (last && b === row.length - 1) {
        items.push(
          line(end - 9, y0, end - 9, y0 - 4 * G, { stroke: L.ink, width: 1.8 }),
          line(end - 2.5, y0, end - 2.5, y0 - 4 * G, { stroke: L.ink, width: 5 }),
        );
      } else
        items.push(
          line(b === row.length - 1 ? end : bx, y0, b === row.length - 1 ? end : bx, y0 - 4 * G, {
            stroke: L.ink,
            width: 1.8,
          }),
        );
    });
  });
  return finish(d, items, head.top + 60 + rows.length * pitch);
}
/** 簡譜與符號譜：一個音一個字（或符號），下面畫減半線、右邊畫延長 */
function gridPicture(d: MelodyDoc, symbol: boolean): Picture {
  const L = LOOK[d.paper];
  const { bars } = parseMelody(d.score);
  const size = symbol ? 58 : 44;
  const wide = (n: Note) =>
    (symbol ? 84 : 58) +
    Math.max(0, Math.ceil(n.beats) - 1) * (symbol ? 34 : 44) +
    (n.acc ? 14 : 0);
  const rows = wrapBars(bars, wide, W - EDGE * 2);
  const head = headed(d, symbol ? '' : `1＝${d.key === 'Bb' ? '♭B' : d.key}　♩＝${d.bpm}`);
  const items = [...head.items];
  const pitch = symbol ? 150 : 128;
  rows.forEach((row, i) => {
    const y = head.top + 66 + i * pitch;
    const used = row.reduce((a, b) => a + b.reduce((c, n) => c + wide(n), 24), 0);
    const k = i === rows.length - 1 && used < (W - EDGE * 2) * 0.7 ? 1 : (W - EDGE * 2) / used;
    let x = EDGE;
    row.forEach((bar, b) => {
      for (const n of bar) {
        const cx = x + size / 2 + (n.acc ? 14 : 0);
        const at = x;
        x += wide(n) * k;
        if (n.acc)
          items.push(sign(n.acc > 0 ? 1 : -1, cx - size * 0.52, y - 8, symbol ? 12 : 10, L.ink));
        if (!symbol)
          items.push(
            text(String(n.degree), cx, y, size, {
              anchor: 'middle',
              weight: 700,
              fill: L.ink,
              family: PICTURE_SERIF,
            }),
          );
        else if (n.degree)
          items.push(emblem(SYMBOLS[d.symbols][n.degree - 1]!, cx, y, size, { fill: L.ink }));
        else items.push(circle(cx, y, 9, { stroke: L.ink, width: 3 }));
        for (let o = 0; o < Math.abs(n.oct); o++)
          items.push(
            circle(
              cx,
              y +
                (n.oct > 0 ? -1 : 1) * (size * 0.68 + o * 12) +
                (n.oct < 0 && n.beats < 1 ? 14 : 0),
              4.2,
              { fill: L.ink },
            ),
          );
        const base = look(n.beats);
        for (let f = 0; f < base.flags; f++)
          items.push(
            line(
              cx - size * 0.4,
              y + size * 0.62 + f * 8,
              cx + size * 0.4,
              y + size * 0.62 + f * 8,
              { stroke: L.ink, width: 3 },
            ),
          );
        const more = n.beats >= 2 ? Math.round(n.beats) - 1 : 0;
        for (let m = 0; m < more; m++) {
          const mx = at + (symbol ? 92 : 66) * k + m * (symbol ? 34 : 44) * k;
          items.push(
            line(mx, y, mx + (symbol ? 18 : 22), y, { stroke: L.ink, width: 4, cap: 'round' }),
          );
        }
        if (base.dot && n.beats < 2) items.push(circle(cx + size * 0.5, y + 6, 4, { fill: L.ink }));
      }
      x += 24 * k;
      const end = i === rows.length - 1 && b === row.length - 1;
      const bx = x - 12 * k;
      items.push(line(bx, y - 32, bx, y + 32, { stroke: L.ink, width: end ? 6 : 2 }));
      if (end) items.push(line(bx - 8, y - 32, bx - 8, y + 32, { stroke: L.ink, width: 2 }));
    });
  });
  return finish(d, items, head.top + 20 + rows.length * pitch);
}
export const scorePicture = (d: MelodyDoc, kind: Score): Picture =>
  kind === 'staff' ? staffPicture(d) : gridPicture(d, kind === 'symbol');
/** 符號對照表：符號、簡譜、唱名 */
export function legendPicture(d: MelodyDoc): Picture {
  const L = LOOK[d.paper];
  const cell = (W - EDGE * 2) / 7;
  const items: Shape[] = [
    text('符號對照表', W / 2, 62, 34, {
      anchor: 'middle',
      weight: 700,
      fill: L.ink,
      family: PICTURE_SERIF,
    }),
    rect(EDGE, 106, W - EDGE * 2, 244, { stroke: L.ink, width: 3 }),
    line(EDGE, 236, W - EDGE, 236, { stroke: L.ink, width: 1.6 }),
  ];
  SYMBOLS[d.symbols].forEach((id, i) => {
    const cx = EDGE + (i + 0.5) * cell;
    if (i)
      items.push(line(EDGE + i * cell, 106, EDGE + i * cell, 350, { stroke: L.ink, width: 1.6 }));
    items.push(
      emblem(id, cx, 171, 84, { fill: L.ink }),
      text(String(i + 1), cx, 276, 38, {
        anchor: 'middle',
        weight: 700,
        fill: L.ink,
        family: PICTURE_SERIF,
      }),
      text(['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'][i]!, cx, 322, 24, {
        anchor: 'middle',
        fill: L.soft,
        family: PICTURE_SERIF,
      }),
    );
  });
  items.push(
    text(
      '上面有點：高一個八度　下面有點：低一個八度　下面有線：短一半　後面有橫線：多一拍　圓圈：停一拍',
      W / 2,
      392,
      19,
      { anchor: 'middle', fill: L.soft, family: PICTURE_SERIF },
    ),
  );
  return finish(d, items, 430);
}

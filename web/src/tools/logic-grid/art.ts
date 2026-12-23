import {
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { fitSize, line, paperGrain, rect, text } from '@/core/vector/kit';
import { type LogicDoc, sayItem, sayPlace } from './model';
import type { Clue, Item, Puzzle } from './solve';

export function clueText(d: LogicDoc, c: Clue): string {
  const say = (x: Item) => {
    const k = d.categories[x[0]]!;
    return sayItem(k, k.items[x[1]]!);
  };
  const a = say(c.a);
  const at = (i: number) => sayPlace(d, i);
  switch (c.kind) {
    case 'at':
      return `${a}在${at(c.pos)}。`;
    case 'notAt':
      return `${a}不在${at(c.pos)}。`;
    case 'edge':
      return `${a}在最旁邊。`;
    case 'same':
      return `${a}就是${say(c.b)}。`;
    case 'notSame':
      return `${a}不是${say(c.b)}。`;
    case 'left':
      return `${a}在${say(c.b)}的左邊，而且緊緊相鄰。`;
    case 'leftOf':
      return `${a}在${say(c.b)}的左邊（不一定相鄰）。`;
    case 'beside':
      return `${a}和${say(c.b)}相鄰。`;
    case 'between':
      return `${a}和${say(c.b)}中間隔著一個位置。`;
    case 'end':
      return `${a}和${say(c.b)}在相反的兩端。`;
  }
}

export function puzzleText(d: LogicDoc, p: Puzzle): string {
  const cats = d.categories.map((c) => `【${c.name}】${c.items.slice(0, d.size).join('、')}`);
  return [
    d.title.trim(),
    d.intro.trim(),
    '',
    `位置由左到右是${sayPlace(d, 0)}到${sayPlace(d, d.size - 1)}。`,
    ...cats,
    '',
    ...p.clues.map((c, i) => `${i + 1}. ${clueText(d, c)}`),
    '',
    d.question.trim(),
  ]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** answer[位置][第幾類] = 名字 */
export const answerTable = (d: LogicDoc, p: Puzzle): string[][] =>
  Array.from({ length: d.size }, (_, pos) =>
    d.categories.map((c, k) => c.items[p.solution[k]!.indexOf(pos)]!),
  );
export function answerText(d: LogicDoc, p: Puzzle): string {
  return answerTable(d, p)
    .map((row, i) => `${sayPlace(d, i)}：${row.join('、')}`)
    .join('\n');
}

const LOOK = {
  paper: {
    bg: '#efe6cf',
    ink: '#33291c',
    soft: '#7b6a50',
    line: '#a8957a',
    fill: '#e3d6b8',
    accent: '#9b2f26',
  },
  plain: {
    bg: '#ffffff',
    ink: '#1b1b1f',
    soft: '#61616b',
    line: '#b9b9c4',
    fill: '#f1f1f5',
    accent: '#5b3fc4',
  },
  dark: {
    bg: '#17171d',
    ink: '#efedf5',
    soft: '#a7a3b5',
    line: '#4a4757',
    fill: '#24232d',
    accent: '#c3a6ff',
  },
} as const;
const W = 1200;
const PAD = 72;

export function logicPicture(d: LogicDoc, p: Puzzle, answer: boolean): Picture {
  const C = LOOK[d.theme];
  const items: Shape[] = [];
  const inner = W - PAD * 2;
  let y = PAD + 14;
  const para = (t: string, size: number, fill: string, gap = 1.6) => {
    for (const row of wrapEstimated(t.trim(), size, inner)) {
      items.push(text(row, PAD, y, size, { fill, family: PICTURE_FONT }));
      y += size * gap;
    }
  };
  const title = `${d.title.trim() || '推理題'}${answer ? '（解答）' : ''}`;
  items.push(
    text(title, PAD, y + 6, fitSize(title, 46, inner), {
      fill: C.ink,
      weight: 700,
      family: PICTURE_SERIF,
    }),
  );
  y += 52;
  items.push(line(PAD, y, W - PAD, y, { stroke: C.accent, width: 4 }));
  y += 36;
  if (!answer && d.intro.trim()) {
    para(d.intro, 23, C.soft);
    y += 12;
  }
  if (answer) y = answerRows(d, p, y, C, items) + 34;
  else {
    /* 每一類有哪些 */
    for (const c of d.categories) {
      const label = c.name.trim();
      const list = c.items.slice(0, d.size).join('、');
      items.push(text(label, PAD, y, fitSize(label, 22, 150), { fill: C.accent, weight: 700 }));
      items.push(text(list, PAD + 168, y, fitSize(list, 22, inner - 168), { fill: C.ink }));
      y += 35;
    }
    y += 16;
  }
  for (const [i, c] of p.clues.entries()) {
    const size = answer ? 20 : 25;
    items.push(
      text(String(i + 1), PAD + 30, y, size, { fill: C.accent, weight: 700, anchor: 'end' }),
    );
    for (const row of wrapEstimated(clueText(d, c), size, inner - 54)) {
      items.push(text(row, PAD + 54, y, size, { fill: answer ? C.soft : C.ink }));
      y += size * 1.5;
    }
    y += answer ? 2 : 6;
  }
  if (!answer && d.question.trim()) {
    y += 14;
    const rows = wrapEstimated(d.question.trim(), 27, inner - 56);
    const h = rows.length * 42 + 34;
    items.push(rect(PAD, y - 6, inner, h, { fill: C.fill, stroke: C.accent, width: 2, radius: 8 }));
    y += 34;
    for (const row of rows) {
      items.push(text(row, PAD + 28, y, 27, { fill: C.ink, weight: 700 }));
      y += 42;
    }
    y += 18;
  }
  if (!answer && d.grid) y = crossGrid(d, y + 20, C, items);
  const height = Math.round(y + PAD - 24);
  return {
    width: W,
    height,
    background: C.bg,
    items: d.theme === 'paper' ? [...paperGrain(W, height, d.seed), ...items] : items,
  };
}

type Look = (typeof LOOK)[keyof typeof LOOK];

function answerRows(d: LogicDoc, p: Puzzle, y: number, C: Look, items: Shape[]): number {
  const rows = answerTable(d, p);
  const cols = d.categories.length + 1;
  const cw = (W - PAD * 2) / cols;
  const rh = 58;
  const cell = (t: string, r: number, c: number, head: boolean) => {
    const x = PAD + c * cw;
    items.push(
      rect(x, y + r * rh, cw, rh, { fill: head ? C.fill : C.bg, stroke: C.line, width: 1.5 }),
      text(t, x + cw / 2, y + r * rh + rh / 2, fitSize(t, 23, cw - 18), {
        anchor: 'middle',
        fill: head ? C.soft : C.ink,
        weight: head ? 400 : 700,
      }),
    );
  };
  ['位置', ...d.categories.map((c) => c.name)].forEach((t, c) => {
    cell(t, 0, c, true);
  });
  rows.forEach((row, r) => {
    [sayPlace(d, r), ...row].forEach((t, c) => {
      cell(t, r + 1, c, c === 0);
    });
  });
  return y + (rows.length + 1) * rh;
}

/** 刪去表：橫的是「位置＋後面幾類」、直的是每一類，已經比過的組合不重複 */
function crossGrid(d: LogicDoc, top: number, C: Look, items: Shape[]): number {
  const n = d.size;
  const cats = d.categories;
  const groups = [
    { name: '位置', labels: Array.from({ length: n }, (_, i) => String(i + 1)) },
    ...cats
      .slice(1)
      .reverse()
      .map((c) => ({ name: c.name, labels: c.items.slice(0, n) })),
  ];
  const headW = 150;
  const headH = 132;
  const s = Math.min(46, (W - PAD * 2 - headW) / (groups.length * n));
  const x0 = PAD + headW;
  const y0 = top + headH;
  groups.forEach((g, gi) => {
    const x = x0 + gi * n * s;
    items.push(
      text(g.name, x + (n * s) / 2, top + 10, fitSize(g.name, 18, n * s - 6), {
        anchor: 'middle',
        fill: C.accent,
        weight: 700,
      }),
    );
    g.labels.forEach((t, i) => {
      items.push(
        text(t, x + i * s + s / 2, y0 - 10, fitSize(t, 17, headH - 44), {
          fill: C.ink,
          rotate: -90,
        }),
      );
    });
  });
  cats.forEach((c, ci) => {
    const y = y0 + ci * n * s;
    c.items.slice(0, n).forEach((t, i) => {
      items.push(
        text(t, x0 - 10, y + i * s + s / 2, fitSize(t, 18, headW - 22), {
          anchor: 'end',
          fill: C.ink,
        }),
      );
    });
    const blocks = groups.length - ci;
    let d1 = '';
    for (let g = 0; g < blocks; g++) {
      const x = x0 + g * n * s;
      for (let i = 1; i < n; i++) d1 += `M${x} ${y + i * s}h${n * s}M${x + i * s} ${y}v${n * s}`;
      items.push(rect(x, y, n * s, n * s, { stroke: C.ink, width: 2.2 }));
    }
    items.push({ type: 'path', d: d1, stroke: C.line, width: 1 });
  });
  return y0 + cats.length * n * s + 10;
}

import { PICTURE_SERIF, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  arcText,
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  num,
  path,
  polygon,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import { paperSheet, signature } from '@/core/vector/paper';
import { waxShapes } from '@/core/vector/post';
import { type House, houseName, type SchoolDoc } from './model';
import { percent } from './strings';

export const LETTER_W = 1000;
export const LETTER_H = 1414;
const serif = { family: PICTURE_SERIF };
/** 玩家的 HTML 也照這些位置寫字 */
export const SLOT = {
  name: { x: 110, y: 470, size: 38, max: 620 },
  code: { x: 890, y: 470, size: 22 },
  talent: { x: 270, y: 1090, w: 560, h: 16, step: 48 },
} as const;
interface Ink {
  ink: string;
  soft: string;
  gold: string;
}
export function inkOf(d: Pick<SchoolDoc, 'paper' | 'accent'>): Ink {
  if (d.paper === 'night')
    return { ink: '#f3ecd8', soft: '#b9b8cf', gold: mix(d.accent, '#ffffff', 0.45) };
  return { ink: '#2b2219', soft: '#75654f', gold: d.accent };
}
function sheet(d: SchoolDoc, content: Shape[], w: number, h: number): Shape[] {
  if (d.paper === 'parchment')
    return paperSheet(w, h, { color: '#eedfba', wear: 34, seed: d.school, folds: false }, content);
  if (d.paper === 'plain') return [rect(0, 0, w, h, { fill: '#fffdf8' }), ...content];
  const r = createRandom(`sky-${d.school}`);
  let dots = '';
  for (let i = 0; i < 150; i++) {
    const s = r.range(1, 3.4);
    dots += `M${num(r.range(0, w))} ${num(r.range(0, h))}h${num(s)}v${num(s)}h${num(-s)}z`;
  }
  return [
    rect(0, 0, w, h, {
      fill: linear(0, 0, w * 0.4, h, [0, '#141a3a'], [0.6, '#232252'], [1, '#3a2858']),
    }),
    path(dots, { fill: '#ffffff', opacity: 0.6 }),
    ...Array.from({ length: 9 }, () => {
      const [x, y, s] = [r.range(20, w - 20), r.range(20, h - 20), r.range(6, 13)];
      return path(polygon(star(x, y, s, 4, 0.18)), { fill: '#fff4cf', opacity: 0.8 });
    }),
    ...content,
  ];
}
/** 學院徽章，中心 (x, y)、高大約 s */
export function badge(h: House, x: number, y: number, s: number, ribbon = true): Shape {
  const k = s / 300;
  const shield =
    'M-104-130Q-52-112 0-138Q52-112 104-130V6C104 78 50 124 0 150C-50 124-104 78-104 6Z';
  const half = 'M0-138Q52-112 104-130V6C104 78 50 124 0 150Z';
  const dark = mix(h.color, '#000000', 0.35);
  const name = h.name.trim();
  return {
    type: 'group',
    x,
    y,
    scale: k,
    items: [
      path(shield, { fill: '#000000', opacity: 0.18, stroke: '#000000', width: 6 }),
      path(shield, { fill: h.color }),
      path(half, { fill: mix(h.color, '#000000', 0.16) }),
      path(shield, { stroke: h.sub, width: 9, join: 'round' }),
      path(shield, { stroke: dark, width: 3, join: 'round' }),
      emblem(h.emblem, 0, -8, 150, { fill: h.sub, outline: dark, outlineWidth: 2 }),
      ...(ribbon && name
        ? [
            path('M-150 104L-118 92V136L-150 148L-136 126ZM150 104L118 92V136L150 148L136 126Z', {
              fill: dark,
            }),
            path('M-126 92Q0 122 126 92V134Q0 164-126 134Z', {
              fill: h.sub,
              stroke: dark,
              width: 3,
            }),
            text(name, 0, 128, fitSize(name, 32, 200), {
              anchor: 'middle',
              weight: 900,
              fill: lightness(h.sub) > 0.5 ? mix(h.color, '#000000', 0.45) : '#ffffff',
              ...serif,
            }),
          ]
        : []),
    ],
  };
}
/** 名字換成學號：同一個名字永遠一樣 */
export const studentCode = (name: string): string => {
  let n = 7;
  for (const c of name) n = (n * 31 + c.codePointAt(0)!) % 9973;
  return `No. ${String(n + 1).padStart(4, '0')}`;
};
export interface Person {
  name: string;
  talents: readonly number[];
}
/** 錄取通知書；person 不給就把那些地方空著（玩家的 HTML 自己寫上去） */
export function letterPicture(d: SchoolDoc, at: number, person: Person | null): Picture {
  const h = d.houses[at] ?? d.houses[0]!;
  const { ink, soft, gold } = inkOf(d);
  const [W, H] = [LETTER_W, LETTER_H];
  const tint = d.paper === 'night' ? mix(h.color, '#ffffff', 0.5) : h.color;
  const out: Shape[] = [
    rect(44, 44, W - 88, H - 88, { stroke: gold, width: 5 }),
    rect(58, 58, W - 116, H - 116, { stroke: gold, width: 1.5 }),
    ...[
      [44, 44],
      [W - 44, 44],
      [44, H - 44],
      [W - 44, H - 44],
    ].flatMap(([x, y]) => [
      circle(x!, y!, 17, {
        fill: d.paper === 'night' ? '#1c1f45' : '#f3e8cc',
        stroke: gold,
        width: 4,
      }),
      path(polygon(star(x!, y!, 12, 4, 0.35)), { fill: gold }),
    ]),
    /* 校徽與校名 */
    circle(W / 2, 178, 74, { stroke: gold, width: 3 }),
    circle(W / 2, 178, 66, { stroke: gold, width: 1.2 }),
    emblem(d.emblem, W / 2, 178, 84, { fill: gold }),
    ...arcText('✦　　✦', W / 2, 178, 96, 16, { at: -90, span: 130, fill: gold }),
    text(d.school, W / 2, 298, fitSize(d.school, 56, 780), {
      anchor: 'middle',
      weight: 900,
      fill: ink,
      ...serif,
    }),
    text(d.motto, W / 2, 350, fitSize(d.motto, 22, 760), {
      anchor: 'middle',
      fill: soft,
      ...serif,
    }),
    line(110, 386, W / 2 - 110, 386, { stroke: gold, width: 1.5 }),
    line(W / 2 + 110, 386, W - 110, 386, { stroke: gold, width: 1.5 }),
    text('錄 取 通 知 書', W / 2, 386, 24, { anchor: 'middle', weight: 700, fill: gold, ...serif }),
    line(110, 500, SLOT.name.x + SLOT.name.max, 500, { stroke: soft, width: 1.2, opacity: 0.6 }),
  ];
  let y = 548;
  for (const l of wrapEstimated(d.greeting.trim(), 25, 770).slice(0, 4)) {
    out.push(text(l, 110, y, 25, { fill: ink, ...serif }));
    y += 42;
  }
  /* 學院 */
  const by = Math.max(y + 118, 790);
  out.push(
    badge(h, 230, by, 250),
    text(houseName(d, d.houses.indexOf(h)), 400, by - 62, fitSize(h.name, 66, 480), {
      weight: 900,
      fill: tint,
      ...serif,
    }),
    text(h.trait, 404, by - 2, fitSize(h.trait, 26, 480), { fill: ink, ...serif }),
    ...(h.motto.trim()
      ? [
          text(`「${h.motto.trim()}」`, 396, by + 44, fitSize(h.motto, 26, 440), {
            fill: soft,
            weight: 700,
            ...serif,
          }),
        ]
      : []),
  );
  y = by + 168;
  for (const l of wrapEstimated(h.letter.trim(), 23, 770).slice(0, 4)) {
    out.push(text(l, 110, y, 23, { fill: ink, ...serif }));
    y += 38;
  }
  /* 資質 */
  const s = SLOT.talent;
  d.talents.forEach((t, i) => {
    const ty = s.y + i * s.step;
    out.push(
      text(t, 110, ty, fitSize(t, 24, 130), { weight: 700, fill: ink, ...serif }),
      rect(s.x, ty - s.h / 2, s.w, s.h, { fill: ink, opacity: 0.12, radius: s.h / 2 }),
    );
    if (person)
      out.push(
        rect(s.x, ty - s.h / 2, Math.max(s.h, (s.w * (person.talents[i] ?? 0)) / 100), s.h, {
          fill: tint,
          radius: s.h / 2,
        }),
        text(String(person.talents[i] ?? 0), s.x + s.w + 20, ty, 24, {
          weight: 700,
          fill: ink,
          ...serif,
        }),
      );
  });
  y = 1226;
  for (const l of wrapEstimated(d.closing.trim(), 21, 540).slice(0, 3)) {
    out.push(text(l, 110, y, 21, { fill: soft, ...serif }));
    y += 34;
  }
  out.push(
    text(d.term, 110, 1338, fitSize(d.term, 20, 320), { fill: soft, ...serif }),
    ...signature(d.headmaster, 790, 1252, 38, ink),
    line(690, 1290, 890, 1290, { stroke: soft, width: 1.2 }),
    text('校長', 790, 1312, 18, { anchor: 'middle', fill: soft, ...serif }),
    ...waxShapes(560, 1322, 38, h.color, h.emblem),
  );
  if (person) {
    const name = person.name.trim() || '新生';
    const n = SLOT.name;
    out.push(
      text(`致　${name}`, n.x, n.y, fitSize(`致　${name}`, n.size, n.max), {
        weight: 700,
        fill: ink,
        ...serif,
      }),
      text(studentCode(name), SLOT.code.x, SLOT.code.y, SLOT.code.size, {
        anchor: 'end',
        fill: soft,
        ...serif,
      }),
    );
  }
  return { width: W, height: H, items: sheet(d, out, W, H) };
}
/** 全部的徽章與一句話 */
export function badgesPicture(d: SchoolDoc): Picture {
  const cols = d.houses.length > 4 ? 3 : 2;
  const [cw, ch] = [560, 640];
  const rows = Math.ceil(d.houses.length / cols);
  const { ink, soft, gold } = inkOf(d);
  const W = cols * cw + 80;
  const H = rows * ch + 210;
  const out: Shape[] = [
    text(d.school, W / 2, 92, fitSize(d.school, 58, W - 200), {
      anchor: 'middle',
      weight: 900,
      fill: ink,
      ...serif,
    }),
    text(d.motto, W / 2, 146, 24, { anchor: 'middle', fill: soft, ...serif }),
    ...d.houses.flatMap((h, i): Shape[] => {
      const [x, y] = [40 + (i % cols) * cw + cw / 2, 190 + Math.floor(i / cols) * ch];
      return [
        rect(x - cw / 2 + 14, y, cw - 28, ch - 28, { stroke: gold, width: 2, radius: 12 }),
        badge(h, x, y + 210, 340),
        text(h.trait, x, y + 442, fitSize(h.trait, 30, cw - 80), {
          anchor: 'middle',
          weight: 700,
          fill: ink,
          ...serif,
        }),
        ...(h.motto.trim()
          ? [
              text(`「${h.motto.trim()}」`, x, y + 492, fitSize(h.motto, 26, cw - 120), {
                anchor: 'middle',
                fill: soft,
                ...serif,
              }),
            ]
          : []),
        ...wrapEstimated(h.letter.trim(), 17, cw - 80)
          .slice(0, 4)
          .map((l, j) =>
            text(l, x, y + 526 + j * 25, 17, { anchor: 'middle', fill: soft, ...serif }),
          ),
      ];
    }),
  ];
  return { width: W, height: H, items: sheet(d, out, W, H) };
}
const INK = '#26221d';
/** 印出來寫的題目卷 */
export function quizPicture(d: SchoolDoc): Picture {
  const [W, L] = [1240, 90];
  const out: Shape[] = [
    text(`${d.school}　入學測驗`, W / 2, 96, fitSize(`${d.school}　入學測驗`, 50, W - 200), {
      anchor: 'middle',
      weight: 900,
      fill: INK,
      ...serif,
    }),
    line(L, 146, W - L, 146, { stroke: INK, width: 3 }),
  ];
  let y = 192;
  for (const l of wrapEstimated(d.intro.trim(), 24, W - L * 2)) {
    out.push(text(l, L, y, 24, { fill: INK, ...serif }));
    y += 40;
  }
  out.push(
    text('姓名：', L, y + 22, 28, { fill: INK, weight: 700, ...serif }),
    line(L + 90, y + 42, L + 560, y + 42, { stroke: INK, width: 2 }),
  );
  y += 96;
  d.questions.forEach((q, i) => {
    for (const [j, l] of wrapEstimated(q.text || '（沒有題目）', 28, W - L * 2 - 60).entries()) {
      if (!j) out.push(text(`${i + 1}.`, L, y, 30, { weight: 900, fill: INK, ...serif }));
      out.push(text(l, L + 54, y, 28, { weight: 700, fill: INK, ...serif }));
      y += 44;
    }
    q.options.forEach((o, j) => {
      out.push(
        circle(L + 76, y + 4, 17, { stroke: INK, width: 2 }),
        text('ABCDE'[j]!, L + 76, y + 4, 19, { anchor: 'middle', fill: INK, weight: 700 }),
        text(o.text, L + 112, y + 4, fitSize(o.text, 26, W - L * 2 - 120), { fill: INK, ...serif }),
      );
      y += 46;
    });
    y += 26;
  });
  return { width: W, height: Math.round(y + 40), background: '#ffffff', items: out };
}
/** 主持人用的計分表 */
export function scorePicture(d: SchoolDoc, share: readonly number[]): Picture {
  const [W, L, row] = [1400, 60, 46];
  const out: Shape[] = [
    text('計分表（主持人）', L, 76, 44, { weight: 900, fill: INK, ...serif }),
    text('主要的學院加 2 分，順便的加 1 分；同分時先被選到的優先。', L, 128, 22, {
      fill: '#6f665a',
    }),
  ];
  const cols = [L, L + 60, L + 700, L + 870, L + 1040] as const;
  let y = 170;
  out.push(rect(L, y, W - L * 2, row, { fill: INK }));
  for (const [i, t] of ['題', '答案', '主要 +2', '順便 +1', d.talents.join('／')].entries())
    out.push(
      text(t, cols[i]! + 14, y + row / 2, fitSize(t, 21, i === 4 ? 210 : 150), {
        fill: '#ffffff',
        weight: 700,
      }),
    );
  y += row;
  d.questions.forEach((q, i) => {
    q.options.forEach((o, j) => {
      if (i % 2) out.push(rect(L, y, W - L * 2, row, { fill: '#f1ece1' }));
      const chip = (k: number, x: number) => {
        const h = d.houses[k];
        if (!h) return [];
        const t = houseName(d, k);
        return [
          rect(x + 8, y + 8, 150, row - 16, { fill: h.color, radius: 6 }),
          text(t, x + 83, y + row / 2, fitSize(t, 20, 136), {
            anchor: 'middle',
            weight: 700,
            fill: lightness(h.color) > 0.6 ? INK : '#ffffff',
          }),
        ];
      };
      out.push(
        ...(j
          ? []
          : [text(String(i + 1), cols[0] + 14, y + row / 2, 26, { weight: 900, fill: INK })]),
        text(`${'ABCDE'[j]}. ${o.text}`, cols[1] + 14, y + row / 2, fitSize(o.text, 21, 600), {
          fill: INK,
        }),
        ...chip(o.main, cols[2]),
        ...chip(o.side, cols[3]),
        text(o.gain.map((v) => (v ? `+${v}` : '·')).join('　'), cols[4] + 14, y + row / 2, 21, {
          fill: INK,
          weight: 700,
        }),
      );
      y += row;
    });
    out.push(line(L, y, W - L, y, { stroke: '#b9b0a0', width: 1.5 }));
  });
  y += 46;
  out.push(text('隨便作答時分到的機會', L, y, 26, { weight: 900, fill: INK, ...serif }));
  y += 34;
  d.houses.forEach((h, i) => {
    const w = 900 * (share[i] ?? 0);
    out.push(
      text(houseName(d, i), L, y + 18, fitSize(houseName(d, i), 22, 170), {
        fill: INK,
        weight: 700,
      }),
      rect(L + 190, y + 4, Math.max(2, w), 28, { fill: h.color, radius: 5 }),
      text(percent(share[i] ?? 0), L + 204 + Math.max(2, w), y + 18, 22, { fill: INK }),
    );
    y += 42;
  });
  return { width: W, height: Math.round(y + 40), background: '#fffdf8', items: out };
}

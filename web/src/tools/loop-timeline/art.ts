import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, num, wrapEstimated } from '@/core/vector';
import { twinkle } from '@/core/vector/charms';
import {
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  type Pt,
  paperGrain,
  path,
  polygon,
  rect,
  smooth,
  star,
  text,
} from '@/core/vector/kit';
import { fitted, type Loop, type LoopDoc, type Result, stagesOf } from './model';
import { HIDDEN, loopName, RESULT_LABEL } from './strings';

export const ROUND_FONT = 'Huninn';
const ROUND = `"${ROUND_FONT}", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;
const TAU = Math.PI * 2;

interface Tone {
  paper: string;
  ink: string;
  soft: string;
  faint: string;
  /** 節點中間的顏色 */
  hole: string;
}
const TONE: Record<LoopDoc['style'], Tone> = {
  night: { paper: '#130f26', ink: '#f4effc', soft: '#a79cc8', faint: '#3a3158', hole: '#130f26' },
  paper: { paper: '#f6eeda', ink: '#3a2f28', soft: '#8a7a66', faint: '#dccfb2', hole: '#fffaf0' },
  clean: { paper: '#ffffff', ink: '#2b2734', soft: '#857d95', faint: '#e6e2ee', hole: '#ffffff' },
};
const toneOf = (d: LoopDoc, i: number): string =>
  mix(d.sub, d.main, d.loops.length > 1 ? i / (d.loops.length - 1) : 1);
const RESULT_COLOR: Record<Result, string | null> = {
  reset: null,
  dead: '#d23b4e',
  bad: '#d9772f',
  good: '#e0b13a',
  now: null,
};
/** 一輪的盡頭：每種結局一個記號 */
function mark(x: number, y: number, r: number, result: Result, color: string, t: Tone): Shape[] {
  const c = RESULT_COLOR[result] ?? color;
  const disc = circle(x, y, r, { fill: c, stroke: t.paper, width: 5 });
  const w = { stroke: '#ffffff', width: r * 0.22, cap: 'round', join: 'round' } as const;
  const k = r * 0.38;
  switch (result) {
    case 'dead':
      return [
        disc,
        path(
          `M${num(x - k)} ${num(y - k)}L${num(x + k)} ${num(y + k)}M${num(x + k)} ${num(y - k)}L${num(x - k)} ${num(y + k)}`,
          w,
        ),
      ];
    case 'bad':
      return [
        disc,
        path(
          `M${num(x)} ${num(y - k * 1.2)}V${num(y + k * 0.25)}M${num(x)} ${num(y + k * 1.15)}V${num(y + k * 1.2)}`,
          w,
        ),
      ];
    case 'good':
      return [disc, path(polygon(star(x, y + r * 0.03, r * 0.66, 5, 0.46)), { fill: '#ffffff' })];
    case 'now':
      return [
        circle(x, y, r, { fill: t.hole, stroke: c, width: 6 }),
        ...[-1, 0, 1].map((i) => circle(x + i * r * 0.42, y, r * 0.13, { fill: c })),
      ];
    case 'reset':
      return [
        disc,
        path(
          `M${num(x + k * 0.9)} ${num(y - k * 0.75)}A${num(k * 1.18)} ${num(k * 1.18)} 0 1 0 ${num(x + k * 1.15)} ${num(y + k * 0.3)}`,
          w,
        ),
        path(
          `M${num(x + k * 1.35)} ${num(y - k * 1.35)}V${num(y - k * 0.4)}H${num(x + k * 0.4)}Z`,
          { fill: '#ffffff' },
        ),
      ];
  }
}
/** 底：夜空的星星、筆記的格線 */
function ground(d: LoopDoc, W: number, H: number): Shape[] {
  if (d.style === 'night') {
    const r = createRandom('loop-sky');
    return [
      rect(0, 0, W, H, {
        fill: linear(
          0,
          0,
          W,
          H,
          [0, mix(d.sub, '#0e0a1e', 0.72)],
          [0.5, '#130f26'],
          [1, mix(d.main, '#0e0a1e', 0.82)],
        ),
      }),
      ...Array.from({ length: Math.round((W * H) / 16000) }, () =>
        circle(r.range(0, W), r.range(0, H), r.range(0.6, 2), {
          fill: '#ffffff',
          opacity: r.range(0.15, 0.7),
        }),
      ),
      ...Array.from({ length: 12 }, () =>
        twinkle(r.range(0, W), r.range(0, H), r.range(5, 13), '#ffffff', r.range(0.2, 0.5)),
      ),
    ];
  }
  if (d.style === 'paper') return paperGrain(W, H, 'loop', { amount: 0.7 });
  return [];
}
const shown = (player: boolean, e: Loop['events'][number]): string =>
  player && e.secret ? HIDDEN : e.text.trim();

export function linesPicture(d: LoopDoc, player = d.player): Picture {
  const t = TONE[d.style];
  const stages = stagesOf(d);
  const n = stages.length;
  const cw = Math.max(200, Math.min(260, 1500 / n));
  const [L, X0, side] = [60, 260, 380];
  const W = Math.round(X0 + cw * n + side);
  const xAt = (i: number) => X0 + cw * (i + 0.5);
  const top = 232;
  const items: Shape[] = [];
  let y = top;
  const rows = d.loops.map((raw, i) => {
    const l = fitted(raw, n);
    const notes = Array.from({ length: n }, (_, s) =>
      l.events
        .filter((e) => e.at === s && e.text.trim())
        .flatMap((e) =>
          wrapEstimated(shown(player, e), 22, cw - 26)
            .slice(0, 4)
            .map((q, j) => ({ q, first: j === 0, secret: player && e.secret })),
        ),
    );
    const end = wrapEstimated(l.ending.trim(), 22, side - 90).slice(0, 3);
    const keep = wrapEstimated(l.keeps.trim(), 20, side - 160).slice(0, 2);
    const h = Math.max(
      150,
      84 + Math.max(0, ...notes.map((q) => q.length)) * 30 + 40,
      64 + end.length * 30 + keep.length * 27 + 46,
    );
    const row = { l, notes, end, keep, y, h, color: toneOf(d, i), i };
    y += h;
    return row;
  });
  const H = Math.round(y + 40);
  items.push(...ground(d, W, H));
  /* 階段：上面的名字與往下的細線 */
  stages.forEach((s, i) => {
    const x = xAt(i);
    items.push(
      line(x, 200, x, H - 40, { stroke: t.faint, width: 2, dash: [2, 9], cap: 'round' }),
      rect(x - cw / 2 + 8, 146, cw - 16, 46, {
        fill: d.style === 'night' ? mix(d.sub, '#130f26', 0.62) : mix(d.sub, '#ffffff', 0.84),
        radius: 23,
      }),
      text(s, x, 170, fitSize(s, 24, cw - 44), {
        anchor: 'middle',
        fill: d.style === 'night' ? '#ffffff' : mix(d.sub, '#1c1230', 0.4),
        weight: 700,
        family: ROUND,
      }),
    );
  });
  items.push(
    text(d.title.trim() || '？？？', L, 78, fitSize(d.title.trim(), 58, W - 420), {
      fill: t.ink,
      weight: 700,
      family: ROUND,
    }),
    text(`一共 ${d.loops.length} 輪`, W - 60, 82, 28, {
      anchor: 'end',
      fill: t.soft,
      family: ROUND,
    }),
  );
  /* 回到下一輪的虛線 */
  rows.forEach((r, i) => {
    const next = rows[i + 1];
    if (!next) return;
    const [x1, y1] = [xAt(r.l.to), r.y + 46];
    const [x2, y2] = [xAt(next.l.from), next.y + 46];
    const low = r.y + r.h - 8;
    const right = x1 + cw * 0.5;
    const left = x2 - cw * 0.5;
    items.push(
      path(
        `M${num(x1)} ${num(y1)}H${num(right - 26)}Q${num(right)} ${num(y1)} ${num(right)} ${num(y1 + 26)}V${num(low - 26)}Q${num(right)} ${num(low)} ${num(right - 26)} ${num(low)}H${num(left + 26)}Q${num(left)} ${num(low)} ${num(left)} ${num(low + 22)}V${num(y2 - 24)}Q${num(left)} ${num(y2)} ${num(left + 24)} ${num(y2)}H${num(x2 - 26)}`,
        {
          stroke: mix(r.color, next.color, 0.5),
          width: 4,
          dash: [3, 11],
          cap: 'round',
          opacity: 0.85,
        },
      ),
      path(`M${num(x2 - 18)} ${num(y2)}l-16 -10v20Z`, { fill: next.color }),
    );
  });
  for (const r of rows) {
    const yy = r.y + 46;
    const { l, color } = r;
    const [a, b] = [xAt(l.from), xAt(l.to)];
    const hue = d.style === 'night' ? mix(color, '#ffffff', 0.12) : color;
    /* 左邊：第幾輪 */
    const name = loopName(l, r.i);
    items.push(
      rect(L, yy - 26, 150, 52, { fill: hue, radius: 26 }),
      text(name, L + 75, yy + 1, fitSize(name, 26, 128), {
        anchor: 'middle',
        fill: '#ffffff',
        weight: 700,
        family: ROUND,
      }),
      line(a, yy, b, yy, { stroke: hue, width: 10, cap: 'round' }),
    );
    for (let s = l.from; s <= l.to; s++) {
      const x = xAt(s);
      const has = r.notes[s]!.length > 0;
      if (s === l.fork)
        items.push(
          path(polygon(star(x, yy, 26, 4)), {
            fill: t.hole,
            stroke: d.main,
            width: 6,
            join: 'round',
          }),
          circle(x, yy, 7, { fill: d.main }),
          text('岔開', x + 34, yy - 22, 19, { fill: d.main, weight: 700, family: ROUND }),
        );
      else if (s < l.to || s === l.from)
        items.push(circle(x, yy, has ? 14 : 8, { fill: t.hole, stroke: hue, width: has ? 6 : 5 }));
      r.notes[s]!.forEach((q, j) => {
        items.push(
          text(q.q, x, yy + 52 + j * 30, 22, {
            anchor: 'middle',
            fill: q.secret ? t.soft : t.ink,
            weight: q.secret ? 700 : 500,
          }),
        );
      });
    }
    items.push(...mark(b, yy, l.fork === l.to ? 18 : 24, l.result, hue, t));
    /* 右邊：結局與誰記得 */
    const x = W - side + 44;
    const c = RESULT_COLOR[l.result] ?? hue;
    items.push(
      text(RESULT_LABEL[l.result], x, yy, 25, {
        fill: d.style === 'night' ? mix(c, '#ffffff', 0.3) : c,
        weight: 700,
        family: ROUND,
      }),
      ...r.end.map((q, j) => text(q, x, yy + 40 + j * 30, 22, { fill: t.ink })),
    );
    if (r.keep.length) {
      const ky = yy + 46 + r.end.length * 30;
      items.push(
        text('記得', x, ky, 20, { fill: t.soft, weight: 700, family: ROUND }),
        ...r.keep.map((q, j) => text(q, x + 54, ky + j * 27, 20, { fill: t.soft })),
      );
    }
  }
  return { width: W, height: H, background: t.paper, items };
}

/** 懷錶：一輪一圈，由裡到外 */
export function clockPicture(d: LoopDoc, player = d.player): Picture {
  const t = TONE[d.style];
  const stages = stagesOf(d);
  const n = stages.length;
  const [cx, cy, R] = [560, 590, 420];
  const loops = d.loops.map((l) => fitted(l, n));
  const inner = 120;
  const gap = Math.min(64, (R - 46 - inner) / Math.max(1, loops.length - 1 || 1));
  const angle = (s: number) => -TAU / 4 + (TAU * s) / n;
  const at = (a: number, r: number): Pt => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const gold = '#d9ab4a';
  const goldDeep = '#8a5f1c';
  const goldPale = '#fbe6a6';
  const face = d.style === 'night' ? '#1d1738' : '#fffaf0';
  const items: Shape[] = [];
  /* 錶殼 */
  const metal = linear(
    cx - R,
    cy - R,
    cx + R,
    cy + R,
    [0, goldPale],
    [0.35, gold],
    [0.55, goldPale],
    [0.8, gold],
    [1, goldDeep],
  );
  items.push(
    path(
      `M${cx} ${cy - R - 96}C${cx - 90} ${cy - R - 160} ${cx - 300} ${cy - R - 110} ${cx - 560} ${cy - R - 190}`,
      { stroke: goldDeep, width: 15, cap: 'round' },
    ),
    path(
      `M${cx} ${cy - R - 96}C${cx - 90} ${cy - R - 160} ${cx - 300} ${cy - R - 110} ${cx - 560} ${cy - R - 190}`,
      { stroke: goldPale, width: 8, cap: 'round', dash: [3, 16] },
    ),
    circle(cx, cy - R - 88, 32, { stroke: goldDeep, width: 18 }),
    circle(cx, cy - R - 88, 32, { stroke: gold, width: 10 }),
    rect(cx - 24, cy - R - 66, 48, 50, { fill: metal, stroke: goldDeep, width: 4, radius: 8 }),
    circle(cx, cy, R + 34, { fill: metal, stroke: goldDeep, width: 5 }),
    circle(cx, cy, R + 6, { fill: face, stroke: goldDeep, width: 5 }),
  );
  /* 階段：外圈的刻度與名字 */
  stages.forEach((s, i) => {
    const a = angle(i);
    const [x0, y0] = at(a, inner - 40);
    const [x1, y1] = at(a, R - 34);
    const [tx, ty] = at(a, R - 16);
    const size = fitSize(s, 23, (TAU * (R - 16)) / n - 30, 13);
    const turn = (a * 180) / Math.PI + 90;
    const flip = Math.sin(a) > 0.1;
    items.push(
      line(x0, y0, x1, y1, { stroke: t.faint, width: 2, dash: [2, 9], cap: 'round' }),
      text(s, tx, ty, size, {
        anchor: 'middle',
        rotate: flip ? turn + 180 : turn,
        fill: d.style === 'night' ? '#f4effc' : '#3a2f28',
        weight: 700,
        family: ROUND,
      }),
    );
  });
  /* 每一輪 */
  const legend: { k: number; color: string; head?: string; text?: string; secret?: boolean }[] = [];
  let k = 0;
  loops.forEach((l, i) => {
    const r = inner + gap * i;
    const color = d.style === 'night' ? mix(toneOf(d, i), '#ffffff', 0.15) : toneOf(d, i);
    const [a, b] = [angle(l.from), angle(l.to)];
    const N = Math.max(2, Math.round((b - a) * 24));
    const arc: Pt[] = Array.from({ length: N + 1 }, (_, j) => at(a + ((b - a) * j) / N, r));
    const next = loops[i + 1];
    if (next) {
      /* 從盡頭繼續往前轉，轉到下一圈的起點 */
      const c = angle(next.from) + (angle(next.from) <= b ? TAU : 0);
      const M = Math.max(4, Math.round((c - b) * 14));
      const back: Pt[] = Array.from({ length: M + 1 }, (_, j) =>
        at(b + ((c - b) * j) / M, r + (gap * j) / M),
      );
      items.push(
        path(smooth(back), {
          stroke: color,
          width: 3.5,
          dash: [2, 10],
          cap: 'round',
          opacity: 0.8,
        }),
      );
    }
    if (l.to > l.from)
      items.push(
        path(smooth(arc), { stroke: color, width: Math.min(12, gap * 0.24), cap: 'round' }),
      );
    legend.push({ k: 0, color, head: `${loopName(l, i)}　${RESULT_LABEL[l.result]}` });
    const size = Math.min(15, gap * 0.34);
    const [sx, sy] = at(a, r);
    items.push(circle(sx, sy, size * 0.6, { fill: face, stroke: color, width: 4 }));
    for (let s = l.from; s <= l.to; s++) {
      const list = l.events.filter((e) => e.at === s && e.text.trim());
      list.forEach((e, j) => {
        k += 1;
        /* 盡頭的那個點留給結局的記號，事件往回靠一點 */
        const nudge =
          (s === l.to && l.to > l.from ? -(size * 2.5) / r : 0) +
          (j - (list.length - 1) / 2) * ((size * 2.2) / r);
        const [x, y] = at(angle(s) + nudge, r);
        items.push(
          circle(x, y, size, { fill: color, stroke: face, width: 3 }),
          text(String(k), x, y + 0.5, size * 1.1, {
            anchor: 'middle',
            fill: '#ffffff',
            weight: 700,
          }),
        );
        legend.push({ k, color, text: shown(player, e), secret: player && e.secret });
      });
    }
    const [ex, ey] = at(b, r);
    items.push(
      ...mark(ex, ey, Math.min(19, gap * 0.4), l.result, color, { ...t, paper: face, hole: face }),
    );
    if (l.ending.trim()) legend.push({ k: -1, color, text: l.ending.trim() });
  });
  /* 指針指著現在 */
  const last = loops.at(-1)!;
  const hand = (angle(last.to) * 180) / Math.PI + 90;
  items.push(
    {
      type: 'group',
      x: cx,
      y: cy,
      rotate: hand,
      items: [
        path(`M-7 22L-10 -52L0 -92L10 -52L7 22Z`, { fill: goldDeep }),
        path('M0 22L0 -84', { stroke: goldPale, width: 2.5 }),
      ],
    },
    circle(cx, cy, 15, { fill: gold, stroke: goldDeep, width: 4 }),
  );
  /* 右邊的說明 */
  const X = cx + R + 110;
  const wide = 620;
  const W = X + wide + 60;
  const lines = legend.flatMap((q) =>
    q.head
      ? [{ ...q, s: q.head, first: true }]
      : wrapEstimated(q.text ?? '', 24, wide - 52)
          .slice(0, 2)
          .map((s, j) => ({ ...q, s, first: j === 0 })),
  );
  const heads = legend.filter((q) => q.head).length;
  const space = lines.length + heads * 0.55;
  const step = Math.min(38, 980 / Math.max(1, space));
  const H = 1100;
  let y = 158;
  const list: Shape[] = [];
  lines.forEach((q, i) => {
    if (q.head && i) y += step * 0.55;
    const size = Math.min(24, step * 0.66);
    if (q.head)
      list.push(
        rect(X, y - step * 0.42, estimateTextWidth(q.s, size) + 34, step * 0.84, {
          fill: q.color,
          radius: step * 0.42,
        }),
        text(q.s, X + 17, y, size, { fill: '#ffffff', weight: 700, family: ROUND }),
      );
    else {
      if (q.first && q.k > 0)
        list.push(
          circle(X + 17, y, size * 0.58, { fill: q.color }),
          text(String(q.k), X + 17, y + 0.5, size * 0.66, {
            anchor: 'middle',
            fill: '#ffffff',
            weight: 700,
          }),
        );
      if (q.first && q.k < 0)
        list.push(line(X + 8, y, X + 26, y, { stroke: q.color, width: 4, cap: 'round' }));
      list.push(text(q.s, X + 42, y, size, { fill: q.k < 0 || q.secret ? t.soft : t.ink }));
    }
    y += step;
  });
  return {
    width: W,
    height: H,
    background: t.paper,
    items: [
      ...ground(d, W, H),
      ...items,
      text(d.title.trim() || '？？？', X, 86, fitSize(d.title.trim(), 52, wide), {
        fill: t.ink,
        weight: 700,
        family: ROUND,
      }),
      ...list,
    ],
  };
}

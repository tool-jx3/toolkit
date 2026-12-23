import { PICTURE_MONO, PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import {
  circle,
  createRandom,
  fitSize,
  mix,
  num,
  path,
  polygon,
  rect,
  shuffled,
  star,
  text,
} from '@/core/vector/kit';
import { type Core, type CrestDoc, type Frame, listOf } from './model';
import { type Fold, fieldOf, lookalikes, type Pt, STEP, toDigits, walk } from './walk';

/** 一格多大；紋章畫在以 0,0 為中心、半徑 500 的範圍 */
const CELL = 74;
const at = ([x, y]: Pt): Pt => [x * CELL, y * CELL];
const near = (a: Pt, b: Pt, r: number): Pt => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [a[0] + ((b[0] - a[0]) * r) / l, a[1] + ((b[1] - a[1]) * r) / l];
};
const P = ([x, y]: Pt) => `${num(x)} ${num(y)}`;
/** 轉角磨圓的折線 */
export function roundLine(pts: readonly Pt[], r: number): string {
  let d = `M${P(pts[0]!)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1]!, pts[i]!, pts[i + 1]!];
    const back = a[0] === c[0] && a[1] === c[1];
    d += back ? `L${P(b)}` : `L${P(near(b, a, r))}Q${P(b)} ${P(near(b, c, r))}`;
  }
  return `${d}L${P(pts.at(-1)!)}`;
}
interface Pen {
  ink: string;
  paper: string;
  weight: number;
  round: number;
  style: CrestDoc['style'];
}
/** 走的那一塊；shown：畫到第幾個數字（動畫用，可以有小數） */
function unit(digits: string, fold: Fold, pen: Pen, shown = Number.POSITIVE_INFINITY): Shape[] {
  const whole = Math.floor(shown);
  const w = walk(digits.slice(0, whole), fold);
  const strokes = w.strokes.map((s) => s.map(at));
  const segs = w.segments.map((s) => ({ a: at(s.a), b: at(s.b), pass: s.pass }));
  let end = at(w.end);
  if (shown < digits.length) {
    /* 正在走的那一步 */
    const full = walk(digits.slice(0, whole + 1), fold);
    const last = full.segments.length > w.segments.length ? full.segments.at(-1) : undefined;
    if (last) {
      const [a, b] = [at(last.a), at(last.b)];
      const t = shown - whole;
      end = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      segs.push({ a, b: end, pass: last.pass });
      if (!strokes.length || segs.length === 1 || full.strokes.length > w.strokes.length)
        strokes.push([a, end]);
      else strokes.at(-1)!.push(end);
    }
  }
  const { ink, paper, weight, style } = pen;
  const r = (CELL / 2) * (pen.round / 100);
  const join = pen.round > 10 ? 'round' : 'miter';
  const cap = 'round';
  const d = strokes.map((s) => roundLine(s, r)).join('');
  const twice = segs.filter((s) => s.pass > 1);
  const again = twice.map((s) => `M${P(s.a)}L${P(s.b)}`).join('');
  const out: Shape[] = [];
  if (style === 'petal') {
    /* 每一筆圍起來的地方淡淡塗滿 */
    for (const s of strokes)
      if (s.length > 2) out.push(path(`${roundLine(s, r)}Z`, { fill: ink, opacity: 0.22 }));
    out.push(path(d, { stroke: ink, width: weight * 0.42, join, cap }));
    if (again) out.push(path(again, { stroke: ink, width: weight * 0.8, cap }));
  } else if (style === 'bead') {
    out.push(path(d, { stroke: ink, width: weight * 0.14, join, cap }));
    segs.forEach((s) => {
      const n = Math.max(
        1,
        Math.round(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / (weight * 0.74)),
      );
      for (let i = 0; i <= n; i++)
        out.push(
          circle(
            s.a[0] + ((s.b[0] - s.a[0]) * i) / n,
            s.a[1] + ((s.b[1] - s.a[1]) * i) / n,
            weight * (s.pass > 1 ? 0.42 : 0.3),
            { fill: ink },
          ),
        );
    });
  } else {
    out.push(path(d, { stroke: ink, width: weight, join, cap }));
    if (again) out.push(path(again, { stroke: ink, width: weight * 1.5, cap }));
    if (style === 'ribbon') out.push(path(d, { stroke: paper, width: weight * 0.34, join, cap }));
  }
  for (const p of w.dots) {
    const [x, y] = at(p);
    out.push(circle(x, y, weight * 0.86, { fill: ink }));
    if (style === 'ribbon') out.push(circle(x, y, weight * 0.3, { fill: paper }));
  }
  for (const p of w.rings) {
    const [x, y] = at(p);
    out.push(circle(x, y, weight * 0.8, { fill: paper, stroke: ink, width: weight * 0.36 }));
  }
  const tip = weight * 0.95;
  out.push(
    path(polygon(star(end[0], end[1], tip, 4)), { fill: ink, stroke: paper, width: weight * 0.16 }),
  );
  return out;
}
/** 翻面或旋轉成整個紋章 */
function spread(fold: Fold, items: readonly Shape[]): Shape[] {
  const put = (o: Partial<Extract<Shape, { type: 'group' }>>): Shape => ({
    type: 'group',
    items,
    ...o,
  });
  if (fold === 'mirror') return [put({}), put({ mirror: true })];
  if (fold === 'quad')
    return [
      put({}),
      put({ mirror: true }),
      put({ rotate: 180 }),
      put({ rotate: 180, mirror: true }),
    ];
  const n = Number(fold.slice(1));
  const turn = Array.from({ length: n }, (_, i) => (360 / n) * i);
  return fold[0] === 's'
    ? turn.map((rotate) => put({ rotate }))
    : turn.flatMap((rotate) => [put({ rotate }), put({ rotate, mirror: true })]);
}
/** 走到的地方離中心最遠多少（縮放到剛好放進外框用） */
function reach(digits: string, fold: Fold): number {
  const w = walk(digits, fold);
  const all = [...w.strokes.flat(), ...w.dots, ...w.rings, w.end];
  return Math.max(2, ...all.map(([x, y]) => Math.hypot(x, y)));
}
/** 正中間的圖案 */
function coreShapes(c: Core, fold: Fold, ink: string, paper: string): Shape[] {
  const n = fold === 'mirror' || fold === 'quad' ? 4 : Number(fold.slice(1));
  if (c === 'none') return [];
  if (c === 'dot') return [circle(0, 0, 40, { fill: ink })];
  if (c === 'ring')
    return [circle(0, 0, 40, { stroke: ink, width: 15 }), circle(0, 0, 13, { fill: ink })];
  if (c === 'star')
    return [
      path(polygon(star(0, 0, 60, Math.max(4, n), 0.42)), { fill: ink }),
      circle(0, 0, 13, { fill: paper }),
    ];
  const k = Math.max(5, n);
  const r = 25;
  return [
    ...Array.from({ length: k }, (_, i) => {
      const a = ((i * 360) / k - 90) * (Math.PI / 180);
      return circle(
        Math.cos(a) * 34,
        Math.sin(a) * 34,
        Math.min(r, 34 * Math.sin(Math.PI / k) * 1.08),
        { fill: ink },
      );
    }),
    circle(0, 0, 24, { fill: ink }),
    circle(0, 0, 13, { fill: paper }),
  ];
}

export function frameShapes(f: Frame, ink: string, paper: string, solid: boolean): Shape[] {
  const o = (width: number) => ({ stroke: ink, width, join: 'miter' as const });
  const back = (d: string) => path(d, { fill: solid ? ink : paper });
  const ring = (r: number) => `M${-r} 0a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
  const poly = (n: number, r: number, turn: number) => polygon(star(0, 0, r, n, undefined, turn));
  if (f === 'none') return [];
  if (f === 'ring') return [back(ring(480)), path(ring(480), o(22))];
  if (f === 'double') return [back(ring(484)), path(ring(486), o(12)), path(ring(456), o(12))];
  if (f === 'thick') return [back(ring(470)), path(ring(462), o(56))];
  if (f === 'snow') {
    /* 雪輪：外圍六個凹口的圓 */
    let d = '';
    for (let i = 0; i < 6; i++) {
      const a0 = ((i * 60 - 90 + 9) * Math.PI) / 180;
      const a1 = ((i * 60 - 90 + 51) * Math.PI) / 180;
      const p = (a: number, r: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];
      const mid = ((i * 60 + 60 - 90) * Math.PI) / 180;
      d += `${i ? 'L' : 'M'}${P(p(a0, 482))}A482 482 0 0 1 ${P(p(a1, 482))}A44 44 0 0 0 ${P(p(mid, 424))}`;
      d += `A44 44 0 0 0 ${P(p(((i * 60 + 60 - 90 + 9) * Math.PI) / 180, 482))}`;
    }
    return [back(`${d}Z`), path(`${d}Z`, o(20))];
  }
  if (f === 'hex')
    return [back(poly(6, 494, -90)), path(poly(6, 484, -90), o(18)), path(poly(6, 450, -90), o(7))];
  if (f === 'octagon') return [back(poly(8, 494, -67.5)), path(poly(8, 484, -67.5), o(22))];
  if (f === 'diamond')
    return [back(poly(4, 494, -90)), path(poly(4, 484, -90), o(20)), path(poly(4, 436, -90), o(7))];
  if (f === 'square')
    return [
      back('M-460-460H460V460H-460Z'),
      path('M-450-450H450V450H-450Z', o(22)),
      path('M-418-418H418V418H-418Z', o(6)),
    ];
  if (f === 'rope')
    return [
      back(ring(470)),
      path(ring(438), o(8)),
      ...Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        return circle(Math.cos(a) * 470, Math.sin(a) * 470, 21, { fill: ink });
      }),
    ];
  const shield = 'M-420-470H420V40C420 270 230 420 0 496C-230 420-420 270-420 40Z';
  return [
    back(shield),
    path(shield, o(24)),
    path('M-384-434H384V36C384 246 212 386 0 456C-212 386-384 246-384 36Z', o(7)),
  ];
}
/** 外框裡面放得下的半徑 */
const ROOM: Record<Frame, number> = {
  none: 490,
  ring: 440,
  double: 420,
  thick: 405,
  snow: 392,
  hex: 372,
  octagon: 412,
  diamond: 300,
  square: 440,
  rope: 408,
  shield: 372,
};
/** 整個紋章（中心 0,0、半徑 500） */
export function crest(
  digits: string,
  d: Pick<
    CrestDoc,
    'fold' | 'style' | 'frame' | 'core' | 'weight' | 'round' | 'ink' | 'paper' | 'invert'
  >,
  shown?: number,
): Shape[] {
  const flip = d.invert && d.frame !== 'none';
  const pen: Pen = {
    ink: flip ? d.paper : d.ink,
    paper: flip ? d.ink : d.paper,
    weight: d.weight,
    round: d.round,
    style: d.style,
  };
  const scale = ROOM[d.frame] / (reach(digits, d.fold) * CELL + d.weight * 1.4);
  return [
    ...frameShapes(d.frame, d.ink, d.paper, flip),
    {
      type: 'group',
      scale,
      y: d.frame === 'shield' ? -40 : 0,
      items: digits
        ? [
            ...coreShapes(d.core, d.fold, pen.ink, pen.paper),
            ...spread(d.fold, unit(digits, d.fold, pen, shown)),
          ]
        : [],
    },
  ];
}
const put = (items: readonly Shape[], x: number, y: number, size: number): Shape => ({
  type: 'group',
  x,
  y,
  scale: size / 1000,
  items,
});
const same = (raw: string, digits: string) =>
  raw.replace(/\D/g, '') === digits && /^[\d\s-]+$/.test(raw);
const captionOf = (raw: string) => {
  const g = toDigits(raw);
  return same(raw, g) ? g : `${raw}＝${g}`;
};

export function crestPicture(d: CrestDoc, shown?: number): Picture {
  const g = toDigits(d.number);
  const extra = d.caption ? 130 : 0;
  const items = [put(crest(g, d, shown), 600, 600, 1080)];
  if (extra) {
    const t = captionOf(d.number.trim());
    items.push(
      text(t, 600, 1206, fitSize(t, 58, 1080), {
        anchor: 'middle',
        fill: d.clear ? '#777777' : d.ink,
        weight: 700,
        family: PICTURE_MONO,
      }),
    );
  }
  return {
    width: 1200,
    height: 1200 + extra,
    ...(d.clear ? {} : { background: d.paper }),
    items,
  };
}
export function crestClip(d: CrestDoc) {
  const n = Math.max(1, toDigits(d.number).length);
  const each = Math.max(0.22, Math.min(0.5, 6 / n));
  return {
    width: 1200,
    height: d.caption ? 1330 : 1200,
    duration: n * each + 1.8,
    loop: false,
    frame: (t: number) => crestPicture(d, Math.min(n, Math.max(0, (t - 0.3) / each))),
  };
}
export function listPicture(d: CrestDoc): Picture {
  const list = listOf(d);
  const cols = Math.min(5, Math.max(1, Math.ceil(Math.sqrt(list.length || 1))));
  const rows = Math.max(1, Math.ceil(list.length / cols));
  const [cw, ch] = [320, d.caption ? 370 : 320];
  const items = list.flatMap((raw, i): Shape[] => {
    const [x, y] = [40 + (i % cols) * cw + cw / 2, 40 + Math.floor(i / cols) * ch + cw / 2];
    const t = captionOf(raw);
    return [
      put(crest(toDigits(raw), d), x, y, 284),
      ...(d.caption
        ? [
            text(t, x, y + 172, fitSize(t, 28, 290), {
              anchor: 'middle',
              fill: d.ink,
              weight: 700,
              family: PICTURE_MONO,
            }),
          ]
        : []),
    ];
  });
  return {
    width: cols * cw + 80,
    height: rows * ch + 80,
    ...(d.clear ? {} : { background: d.paper }),
    items,
  };
}

const FOLD_TEXT: Record<Fold, string> = {
  mirror: '走完之後，把右半邊翻到左半邊。',
  quad: '走完之後，把右上角那一塊往左、往下各翻一次。',
  d3: '走完之後，左右翻面成一瓣，繞著中心排三瓣。',
  d4: '走完之後，左右翻面成一瓣，繞著中心排四瓣。',
  d5: '走完之後，左右翻面成一瓣，繞著中心排五瓣。',
  d6: '走完之後，左右翻面成一瓣，繞著中心排六瓣。',
  d8: '走完之後，左右翻面成一瓣，繞著中心排八瓣。',
  s3: '走完之後，繞著中心轉三次，每次 120 度。',
  s6: '走完之後，繞著中心轉六次，每次 60 度。',
};
const INK = '#26231f';
/** 格點與起點 */
function lattice(fold: Fold, k: number): Shape[] {
  const f = fieldOf(fold);
  const out: Shape[] = [
    rect((f.x0 - 0.5) * k, (f.y0 - 0.5) * k, (f.x1 - f.x0 + 1) * k, (f.y1 - f.y0 + 1) * k, {
      fill: '#ffffff',
      stroke: '#cfc7b6',
      width: 2,
      radius: 10,
    }),
  ];
  for (let y = f.y0; y <= f.y1; y++)
    for (let x = f.x0; x <= f.x1; x++) out.push(circle(x * k, y * k, 4, { fill: '#b9b09c' }));
  out.push(circle(f.start[0] * k, f.start[1] * k, 15, { stroke: '#b3392c', width: 5 }));
  return out;
}
/** 走法：線與每一步的編號 */
function route(digits: string, fold: Fold, k: number): Shape[] {
  const w = walk(digits, fold);
  const seen = new Map<string, number>();
  const spot = (p: Pt, i: number): Shape[] => {
    const key = p.join();
    const n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    const a = n * 0.9 - 0.8;
    const [x, y] = [p[0] * k + Math.cos(a) * (n ? 30 : 0), p[1] * k + Math.sin(a) * (n ? 30 : 0)];
    return [
      circle(x, y, 15, { fill: '#b3392c' }),
      text(String(i + 1), x, y, 17, { anchor: 'middle', weight: 700, fill: '#ffffff' }),
    ];
  };
  return [
    ...w.segments.map((s) =>
      path(`M${num(s.a[0] * k)} ${num(s.a[1] * k)}L${num(s.b[0] * k)} ${num(s.b[1] * k)}`, {
        stroke: '#26406b',
        width: 8 + (s.pass - 1) * 7,
        cap: 'round',
        opacity: s.pass > 1 ? 0.6 : 1,
      }),
    ),
    ...w.rings.map((p) => circle(p[0] * k, p[1] * k, 26, { stroke: '#26406b', width: 6 })),
    ...w.dots.map((p) => circle(p[0] * k, p[1] * k, 23, { fill: '#26406b' })),
    ...[...digits].flatMap((_, i) => spot(w.at[i]!, i)),
  ];
}
/** 給玩家的規則 */
export function rulePicture(d: CrestDoc): Picture {
  const W = 1500;
  const t = (s: string, x: number, y: number, size: number, o: Parameters<typeof text>[4] = {}) =>
    text(s, x, y, size, { fill: INK, ...o });
  const items: Shape[] = [
    t('數字變成紋章的規則', 70, 90, 54, { weight: 900, family: PICTURE_SERIF }),
    path('M70 134H1430', { stroke: INK, width: 3 }),
  ];
  /* 數字鍵盤 */
  const [px, py, s] = [260, 340, 118];
  ['7', '8', '9', '4', '5', '6', '1', '2', '3'].forEach((n, i) => {
    const [x, y] = [px + ((i % 3) - 1) * s, py + (Math.floor(i / 3) - 1) * s];
    items.push(
      rect(x - s / 2 + 5, y - s / 2 + 5, s - 10, s - 10, {
        fill: '#ffffff',
        stroke: INK,
        width: 3,
        radius: 12,
      }),
    );
    const v = STEP[n];
    items.push(t(n, x, y + (v ? 24 : 0), 34, { anchor: 'middle', weight: 900 }));
    if (v) {
      const l = Math.hypot(...v);
      const [ux, uy] = [v[0] / l, v[1] / l];
      const [cx, cy] = [x, y - 16];
      items.push(
        path(
          `M${num(cx - ux * 17)} ${num(cy - uy * 17)}L${num(cx + ux * 17)} ${num(cy + uy * 17)}`,
          { stroke: '#b3392c', width: 5, cap: 'round' },
        ),
        path(
          polygon([
            [cx + ux * 24, cy + uy * 24],
            [cx + ux * 9 - uy * 10, cy + uy * 9 + ux * 10],
            [cx + ux * 9 + uy * 10, cy + uy * 9 - ux * 10],
          ]),
          { fill: '#b3392c' },
        ),
      );
    }
  });
  const rules = [
    '一、從紅圈出發，一次看一個數字。',
    '二、照數字鍵盤的方向走一格，畫一條線。',
    '三、會走出格子的時候，那個方向反過來走。',
    '四、5 不走，在原地畫一個實心的點。',
    '五、0 在原地畫一個空心的圈，回到紅圈重新開始。',
    '六、走過第二次的線要畫粗。最後停下來的地方畫菱形。',
    `七、${FOLD_TEXT[d.fold]}`,
  ];
  rules.forEach((r, i) => {
    items.push(t(r, 500, 190 + i * 52, 30));
  });
  /* 例子 */
  const demo = '369718';
  const k = 76;
  const f = fieldOf(d.fold);
  const mid = [((f.x0 + f.x1) / 2) * k, ((f.y0 + f.y1) / 2) * k] as const;
  items.push(
    t(`例：${demo}`, 70, 610, 34, { weight: 900 }),
    {
      type: 'group',
      x: 330 - mid[0],
      y: 850 - mid[1],
      items: [...lattice(d.fold, k), ...route(demo, d.fold, k)],
    },
    path('M640 850h110m-26-24l26 24l-26 24', {
      stroke: INK,
      width: 7,
      cap: 'round',
      join: 'round',
    }),
    put(crest(demo, { ...d, ink: INK, paper: '#fbf7ee', invert: false }), 1060, 850, 440),
  );
  return { width: W, height: 1120, background: '#fbf7ee', items };
}
/** 主持人看的走法 */
export function routePicture(d: CrestDoc): Picture {
  const g = toDigits(d.number);
  const k = 100;
  const f = fieldOf(d.fold);
  const [w, h] = [(f.x1 - f.x0 + 1) * k, (f.y1 - f.y0 + 1) * k];
  const W = w + 760;
  const H = Math.max(760, h + 240);
  const title = `走法：${captionOf(d.number.trim())}`;
  return {
    width: W,
    height: H,
    background: '#fbf7ee',
    items: [
      text(title, 60, 80, fitSize(title, 46, W - 120), { weight: 900, fill: INK }),
      {
        type: 'group',
        x: 80 - (f.x0 - 0.5) * k,
        y: 150 + (H - 200 - h) / 2 - (f.y0 - 0.5) * k,
        items: [...lattice(d.fold, k), ...route(g, d.fold, k)],
      },
      put(
        crest(g, { ...d, ink: INK, paper: '#fbf7ee', invert: false }),
        w + 430,
        150 + (H - 200) / 2,
        560,
      ),
    ],
  };
}
export interface Question {
  answer: string;
  options: string[];
}
export function questionsOf(d: CrestDoc): Question[] {
  const r = createRandom(`crest-quiz-${d.seed}`);
  const pool = listOf(d).map(toDigits);
  return Array.from({ length: d.questions }, (_, i) => {
    const answer = pool[i] ?? Array.from({ length: 4 }, () => String(r.int(0, 9))).join('');
    return { answer, options: shuffled([answer, ...lookalikes(answer, 3, () => r.next())], r) };
  });
}
export function quizPicture(d: CrestDoc, solved: boolean): Picture {
  const list = questionsOf(d);
  const [W, row] = [1500, 330];
  const items: Shape[] = [
    text(solved ? '紋章測驗（解答）' : '紋章測驗：這個紋章是哪一個數字？', 70, 84, 46, {
      weight: 900,
      family: PICTURE_SERIF,
      fill: INK,
    }),
    path('M70 128H1430', { stroke: INK, width: 3 }),
  ];
  list.forEach((q, i) => {
    const y = 160 + i * row;
    items.push(
      text(`${i + 1}.`, 80, y + 50, 40, { weight: 900, fill: INK }),
      put(crest(q.answer, { ...d, ink: INK, paper: '#ffffff', invert: false }), 320, y + 155, 290),
    );
    q.options.forEach((o, j) => {
      const [x, oy] = [560 + (j % 2) * 430, y + 90 + Math.floor(j / 2) * 110];
      const hit = solved && o === q.answer;
      items.push(
        circle(x, oy, 26, {
          fill: hit ? '#b3392c' : '#ffffff',
          stroke: hit ? '#b3392c' : INK,
          width: 3,
        }),
        text('ABCD'[j]!, x, oy, 28, { anchor: 'middle', weight: 900, fill: hit ? '#ffffff' : INK }),
        text(o, x + 50, oy, fitSize(o, 46, 340), {
          weight: 700,
          fill: hit ? '#b3392c' : INK,
          family: PICTURE_MONO,
        }),
      );
    });
    if (i) items.push(path(`M70 ${y - 6}H1430`, { stroke: mix(INK, '#ffffff', 0.75), width: 2 }));
  });
  return { width: W, height: 200 + list.length * row, background: '#ffffff', items };
}

import { PICTURE_FONT, PICTURE_MONO, type Picture, type Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  paperGrain,
  path,
  rect,
  text,
} from '@/core/vector/kit';
import { type ForensicDoc, suspectName } from './model';
import {
  type Band,
  bulletPlan,
  dnaPlan,
  fingerprint,
  MARKS,
  PATTERN_LABEL,
  type Pattern,
  PH,
  type PrintLook,
  PW,
  printPixels,
  printPlan,
} from './samples';
import { EVIDENCE_LABEL } from './strings';

export const HAND = `"LXGW WenKai TC", ${PICTURE_FONT}`;
const W = 1400;
const M = 70;
const INK = '#23303a';
const SOFT = '#5f6b74';
const RED = '#c22a20';

/** 指紋算一次要幾十毫秒：同樣的紋型與種子只算一次 */
const fields = new Map<string, Float32Array>();
const field = (pattern: Pattern, seed: string) => {
  const key = `${pattern}|${seed}`;
  let f = fields.get(key);
  if (!f) {
    f = fingerprint(pattern, seed);
    fields.set(key, f);
    if (fields.size > 40) fields.delete(fields.keys().next().value!);
  }
  return f;
};
const images = new Map<string, HTMLCanvasElement>();
function printImage(
  p: { pattern: Pattern; seed: string },
  look: PrintLook,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = JSON.stringify([p, look]);
  const old = images.get(key);
  if (old) return old;
  const px = printPixels(field(p.pattern, p.seed), look);
  const c = document.createElement('canvas');
  c.width = px.width;
  c.height = px.height;
  c.getContext('2d')?.putImageData(new ImageData(px.data, px.width, px.height), 0, 0);
  images.set(key, c);
  if (images.size > 40) images.delete(images.keys().next().value!);
  return c;
}
const printShape = (c: HTMLCanvasElement | null, w: number): Shape[] => {
  const h = (w * PH) / PW;
  return c ? [{ type: 'image', source: c, x: -w / 2, y: -h / 2, w, h }] : [];
};

const card = (x: number, y: number, w: number, h: number): Shape[] => [
  rect(x, y, w, h, { fill: '#fdfcf6', stroke: '#9aa5ad', width: 2, radius: 6 }),
];
/** 圈出犯人 */
const ring = (x: number, y: number, w: number, h: number): Shape[] => {
  const k = 0.5523;
  const [a, b] = [w / 2, h / 2];
  return [
    {
      type: 'group',
      x,
      y,
      rotate: -3,
      items: [
        path(
          `M${-a} 6C${-a} ${-b * k} ${-a * k} ${-b} 0 ${-b}C${a * k} ${-b} ${a} ${-b * k} ${a} 0C${a} ${b * k} ${a * k} ${b} 0 ${b}C${-a * k} ${b} ${-a - 6} ${b * k} ${-a + 5} -16`,
          { stroke: RED, width: 9, cap: 'round' },
        ),
      ],
    },
  ];
};

function head(d: ForensicDoc, answer: boolean): Shape[] {
  const title = d.title.trim();
  return [
    ...(title ? [text(title, M, 84, fitSize(title, 46, 760), { fill: INK, weight: 900 })] : []),
    text(d.caseNo.trim(), W - M, 84, fitSize(d.caseNo.trim(), 28, 420), {
      fill: SOFT,
      anchor: 'end',
      family: PICTURE_MONO,
    }),
    line(M, 122, W - M, 122, { stroke: INK, width: 4 }),
    ...(answer
      ? [
          rect(W / 2 - 170, 24, 340, 40, { fill: RED, radius: 6 }),
          text('主持人的解答', W / 2, 45, 25, { fill: '#ffffff', weight: 700, anchor: 'middle' }),
        ]
      : []),
  ];
}

export function forensicPicture(d: ForensicDoc, answer: boolean): Picture {
  const who = d.suspects.findIndex((s) => s.id === d.culprit);
  const body = d.kind === 'dna' ? gel(d, answer, who) : cards(d, answer, who);
  const verdict =
    who < 0
      ? '答案：都不是，現場的證據屬於另外一個人'
      : `答案：${suspectName(d.suspects[who]!, who)}`;
  const height = body.height + (answer ? 90 : 0) + 50;
  return {
    width: W,
    height,
    items: [
      rect(0, 0, W, height, { fill: '#eceadf' }),
      ...paperGrain(W, height, 'forensic', { color: '#5a6066', amount: 0.6 }),
      ...head(d, answer),
      ...body.items,
      ...(answer
        ? [
            text(verdict, W / 2, body.height + 60, fitSize(verdict, 40, W - M * 2), {
              anchor: 'middle',
              fill: RED,
              weight: 900,
            }),
          ]
        : []),
    ],
  };
}

const nameTag = (d: ForensicDoc, i: number, cx: number, y: number, w: number): Shape[] => {
  const s = d.suspects[i]!;
  const name = `${String.fromCharCode(65 + i)}　${suspectName(s, i)}`;
  return [
    text(name, cx, y, fitSize(name, 28, w), { anchor: 'middle', fill: INK, weight: 700 }),
    ...(s.note.trim()
      ? [
          text(s.note.trim(), cx, y + 34, fitSize(s.note.trim(), 20, w), {
            anchor: 'middle',
            fill: SOFT,
            family: HAND,
          }),
        ]
      : []),
  ];
};

/** 指紋與彈頭：上面是證據，下面一人一張 */
function cards(d: ForensicDoc, answer: boolean, who: number): { items: Shape[]; height: number } {
  const items: Shape[] = [];
  const print = d.kind === 'print';
  const y0 = 150;
  const r = createRandom(`evidence-${d.seed}`);
  const tilt = (r.next() < 0.5 ? -1 : 1) * d.tilt;
  const evH = print ? 500 : 330;
  const plan = print ? printPlan(d) : null;
  const bullets = print ? null : bulletPlan(d);
  /* 證據 */
  const evW = print ? 470 : W - M * 2;
  items.push(...card(M, y0, print ? W - M * 2 : evW, evH));
  const info = (x: number, y: number) =>
    items.push(
      text(EVIDENCE_LABEL[d.kind], x, y, 36, { fill: INK, weight: 900 }),
      text(d.evidence.trim(), x, y + 52, fitSize(d.evidence.trim(), 26, 620), {
        fill: SOFT,
        family: HAND,
      }),
    );
  if (plan) {
    const cx = M + 260;
    const cy = y0 + evH / 2;
    items.push(
      {
        type: 'group',
        x: cx,
        y: cy,
        items: [
          rect(-215, -225, 430, 450, { fill: '#e3e0d3', stroke: '#b9b5a5', width: 2 }),
          {
            type: 'group',
            x: 0,
            y: 0,
            rotate: tilt,
            items: printShape(
              printImage(plan.evidence, {
                seed: `e${d.seed}`,
                loss: d.loss / 100,
                dirt: d.dirt / 100,
                color: [38, 40, 46],
              }),
              330,
            ),
          },
        ],
      },
      /* 比例尺 */
      line(cx - 200, cy + 205, cx - 100, cy + 205, { stroke: INK, width: 3 }),
      path(
        Array.from(
          { length: 6 },
          (_, i) => `M${cx - 200 + i * 20} ${cy + 205}v-${i % 5 ? 7 : 13}`,
        ).join(''),
        { stroke: INK, width: 2 },
      ),
    );
    info(M + 540, y0 + 90);
    [
      '看紋路的走向：中間是彎回去、轉圈，還是只是拱起來。',
      '找分岔和斷掉的地方，再和下面的樣本對照。',
      '現場的指紋可能歪著，也可能只有一部分。',
    ].forEach((t, i) => {
      items.push(
        circle(M + 552, y0 + 228 + i * 58, 6, { fill: SOFT }),
        text(t, M + 576, y0 + 228 + i * 58, 24, { fill: INK }),
      );
    });
  } else if (bullets) {
    info(M + 36, y0 + 48);
    items.push(
      ...striae(bullets.evidence, M + 36, y0 + 130, W - M * 2 - 72, 170, d, `b${d.seed}`, true),
    );
  }
  /* 樣本 */
  const n = d.suspects.length;
  const cols = print ? (n <= 4 ? n : Math.ceil(n / 2)) : n <= 3 ? 1 : 2;
  const gap = 24;
  const cw = (W - M * 2 - gap * (cols - 1)) / cols;
  const pw = print ? Math.min(cw - 50, 262) : 0;
  const ch = print ? (pw * PH) / PW + 124 : 240;
  const top = y0 + evH + 30;
  d.suspects.forEach((_, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    const x0 = M + ((cols - inRow) * (cw + gap)) / 2;
    const x = x0 + (i % cols) * (cw + gap);
    const y = top + row * (ch + gap);
    items.push(...card(x, y, cw, ch));
    if (plan) {
      const p = plan.suspects[i]!;
      items.push(
        {
          type: 'group',
          x: x + cw / 2,
          y: y + 22 + (pw * PH) / PW / 2,
          items: printShape(
            printImage(p, { seed: `s${d.seed}-${i}`, loss: 0, dirt: 0.06, color: [28, 34, 58] }),
            pw,
          ),
        },
        ...nameTag(d, i, x + cw / 2, y + ch - 66, cw - 24),
      );
      if (answer)
        items.push(
          text(PATTERN_LABEL[p.pattern], x + cw - 14, y + 26, 20, {
            anchor: 'end',
            fill: RED,
            weight: 700,
          }),
        );
      if (answer && i === who) items.push(...ring(x + cw / 2, y + ch / 2, cw + 14, ch + 20));
    } else if (bullets) {
      items.push(
        ...striae(bullets.suspects[i]!, x + 24, y + 22, cw - 48, 120, d, `s${d.seed}-${i}`, false),
        ...nameTag(d, i, x + cw / 2, y + ch - 66, cw - 24),
      );
      if (answer && i === who) items.push(...ring(x + cw / 2, y + ch / 2, cw + 10, ch + 24));
    }
  });
  return { items, height: top + Math.ceil(n / cols) * (ch + gap) - gap };
}

/** 刮痕：每一種深淺合成一條路徑 */
function striae(
  v: readonly number[],
  x: number,
  y: number,
  w: number,
  h: number,
  d: ForensicDoc,
  seed: string,
  evidence: boolean,
): Shape[] {
  const r = createRandom(`striae-${seed}`);
  const bar = w / MARKS;
  const levels = 10;
  const paths = new Array<string>(levels).fill('');
  const slant = evidence ? Math.tan((d.tilt * 0.4 * Math.PI) / 180) * h : 0;
  v.forEach((k, i) => {
    const l = Math.min(levels - 1, Math.floor(k * levels));
    const a = x + i * bar;
    paths[l] +=
      `M${a.toFixed(1)} ${y}h${(bar + 0.6).toFixed(1)}l${slant.toFixed(1)} ${h}h${(-bar - 0.6).toFixed(1)}z`;
  });
  const items: Shape[] = [
    rect(x, y, w, h, { fill: '#8d8f8e' }),
    ...paths.flatMap((p, i) => {
      const g = Math.round(58 + (i / (levels - 1)) * 160);
      return p
        ? [path(p, { fill: `rgb(${g},${Math.round(g * 0.97)},${Math.round(g * 0.88)})` })]
        : [];
    }),
    /* 圓柱的反光 */
    rect(x, y, w, h, {
      fill: linear(
        x,
        y,
        x,
        y + h,
        [0, 'rgba(0,0,0,0.5)'],
        [0.3, 'rgba(255,255,255,0.22)'],
        [0.62, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,0.55)'],
      ),
    }),
  ];
  if (evidence) {
    /* 殘缺：變形磨平的地方；髒污：擦痕 */
    let left = (d.loss / 100) * w * 0.75;
    while (left > 20) {
      const s = Math.min(left, r.range(w * 0.06, w * 0.16));
      left -= s;
      const at = x + r.range(0, w - s);
      items.push(
        path(`M${at} ${y}h${s}l${r.signed() * 24} ${h}h${-s}z`, {
          fill: linear(
            at,
            0,
            at + s,
            0,
            [0, 'rgba(120,118,110,0)'],
            [0.25, 'rgba(120,118,110,0.95)'],
            [0.75, 'rgba(120,118,110,0.95)'],
            [1, 'rgba(120,118,110,0)'],
          ),
        }),
      );
    }
    let scratch = '';
    for (let i = 0; i < d.dirt * 1.2; i++)
      scratch += `M${x + r.range(0, w)} ${y + r.range(0, h)}l${r.signed() * 90} ${r.signed() * 26}`;
    if (scratch) items.push(path(scratch, { stroke: '#e6e3d8', width: 1.4, opacity: 0.5 }));
  }
  return [
    { type: 'group', clip: `M${x} ${y}h${w}v${h}h${-w}z`, items },
    rect(x, y, w, h, { stroke: INK, width: 2 }),
  ];
}

/** DNA：全部跑在同一片膠上 */
function gel(d: ForensicDoc, answer: boolean, who: number): { items: Shape[]; height: number } {
  const plan = dnaPlan(d);
  const y0 = 150;
  const n = d.suspects.length;
  const items: Shape[] = [
    ...card(M, y0, W - M * 2, 96),
    text(EVIDENCE_LABEL.dna, M + 30, y0 + 50, 34, { fill: INK, weight: 900 }),
    text(d.evidence.trim(), M + 230, y0 + 50, fitSize(d.evidence.trim(), 26, W - M * 2 - 270), {
      fill: SOFT,
      family: HAND,
    }),
  ];
  const gx = M;
  const gy = y0 + 120;
  const gw = W - M * 2;
  const gh = 700;
  const lane = gw / (n + 1.6);
  const r = createRandom(`gel-${d.seed}`);
  items.push(
    rect(gx, gy, gw, gh, {
      fill: linear(gx, gy, gx + gw, gy + gh, [0, '#d9dde0'], [0.5, '#e8eaea'], [1, '#cdd2d6']),
    }),
  );
  const draw = (bands: readonly Band[], cx: number, evidence: boolean) => {
    const w = Math.min(112, lane * 0.68);
    const top = gy + 60;
    const h = gh - 90;
    items.push(rect(cx - w / 2, gy + 26, w, 12, { fill: '#7d868d' }));
    const dirt = evidence ? d.dirt / 100 : 0.04;
    /* 髒污：整條糊糊的底色 */
    items.push(
      rect(cx - w / 2, top, w, h, {
        fill: linear(
          cx,
          top,
          cx,
          top + h,
          [0, 'rgba(40,46,54,0.05)'],
          [0.35, `rgba(40,46,54,${(0.05 + dirt * 0.34).toFixed(3)})`],
          [0.7, `rgba(40,46,54,${(0.03 + dirt * 0.22).toFixed(3)})`],
          [1, 'rgba(40,46,54,0.02)'],
        ),
      }),
    );
    const lean = evidence ? Math.tan((d.tilt * 0.2 * Math.PI) / 180) * w : 0;
    for (const b of bands) {
      const y = top + b.y * h;
      const t = 5 + b.v * 6;
      const j = r.signed() * 1.5;
      for (const [k, o] of [
        [2.1, 0.22],
        [1.4, 0.35],
        [0.8, 0.9],
      ] as const)
        items.push(
          path(
            `M${cx - w / 2} ${y - t * k + j - lean / 2}Q${cx} ${y - t * k + 5 + j} ${cx + w / 2} ${y - t * k + j + lean / 2}v${t * k * 2}Q${cx} ${y + t * k + 5 + j} ${cx - w / 2} ${y + t * k + j - lean / 2}z`,
            { fill: alpha('#20262e', o * b.v) },
          ),
        );
    }
  };
  const ex = gx + lane * 0.8;
  items.push(rect(ex - lane * 0.62, gy, lane * 1.24, gh, { fill: 'rgba(194,42,32,0.09)' }));
  draw(plan.evidence, ex, true);
  const at = (i: number) => gx + lane * (i + 2);
  plan.suspects.forEach((b, i) => {
    draw(b, at(i), false);
  });
  /* 對位置用的細線 */
  for (let i = 1; i < 8; i++)
    items.push(
      line(gx, gy + (gh * i) / 8, gx + gw, gy + (gh * i) / 8, {
        stroke: '#5f6b74',
        width: 1,
        opacity: 0.3,
        dash: [3, 7],
      }),
    );
  items.push(
    rect(gx, gy, gw, gh, { stroke: INK, width: 3 }),
    text('現場', ex, gy + gh + 36, 30, { anchor: 'middle', fill: RED, weight: 900 }),
  );
  d.suspects.forEach((_, i) => {
    items.push(...nameTag(d, i, at(i), gy + gh + 36, lane - 12));
  });
  if (answer && who >= 0)
    items.push(...ring(at(who), gy + gh / 2 + 30, Math.min(lane * 1.05, 230), gh + 150));
  return { items, height: gy + gh + 90 };
}

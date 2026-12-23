import { PICTURE_FONT, PICTURE_MONO, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  coverImage,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  num,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import { type Played, type ShiftDoc, specOf } from './model';
import { percent, rateBand, shiftOdds } from './rules';
import { BANDS, GRADES, nameOf } from './strings';

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
export const W = 1280;
export const H = 720;
const INK = '#eef0ee';
const SOFT = '#a9b2b3';
export const GRADE_COLOR = ['#d4493f', '#d6b13c', '#4fae72'] as const;
const at = { family: PICTURE_FONT, fill: INK };
const bold = { ...at, weight: 900 };
const mid = { ...bold, anchor: 'middle' as const };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (v: number) => 1 - (1 - clamp(v)) ** 3;

/* 收容室的窗 */
const CELL = { x: 44, y: 118, w: 560, h: 556 };
export function cell(
  d: ShiftDoc,
  images: Images,
  x: number,
  y: number,
  w: number,
  h: number,
  rage: number,
  t: number,
): Shape[] {
  const im = d.image && images.get(d.image.id);
  const [cx, cy] = [x + w / 2, y + h * 0.5];
  const glow = rage ? '#e0352b' : d.color;
  const k = 1 + rage * 0.22 + Math.sin(t * 2.2) * 0.012;
  const shake = rage ? Math.sin(t * 47) * 7 * rage : 0;
  const inner: Shape[] = im
    ? [
        {
          type: 'group',
          x: cx + shake,
          y: cy,
          scale: k,
          items: [
            coverImage({ source: im, width: im.width, height: im.height }, -w / 2, -h / 2, w, h),
          ],
        },
        ...(rage ? [rect(x, y, w, h, { fill: '#c0201a', opacity: 0.3 * rage })] : []),
      ]
    : [
        rect(x, y, w, h, {
          fill: linear(x, y, x, y + h, [0, mix('#10161a', glow, 0.16)], [1, '#0a0d0f']),
        }),
        path(
          polygon([
            [x, y + h],
            [x + w * 0.2, y + h * 0.8],
            [x + w * 0.8, y + h * 0.8],
            [x + w, y + h],
          ]),
          { fill: '#1a2226' },
        ),
        circle(cx, cy, w * 0.5, {
          fill: radial(cx, cy, w * 0.5, [0, alpha(glow, 0.55)], [1, alpha(glow, 0)]),
        }),
        {
          type: 'group',
          x: cx + shake,
          y: cy,
          scale: k,
          items: [
            emblem(d.emblem, 0, 0, Math.min(w, h) * 0.5, { fill: mix(glow, '#fff2e0', 0.35) }),
          ],
        },
      ];
  if (rage) {
    /* 裂開的玻璃 */
    const r = createRandom('crack');
    let cracks = '';
    for (let i = 0; i < 11; i++) {
      let [px, py] = [cx + w * 0.12, cy - h * 0.14];
      let a = (i / 11) * Math.PI * 2 + r.signed() * 0.2;
      cracks += `M${num(px)} ${num(py)}`;
      for (let s = 0; s < 6; s++) {
        a += r.signed() * 0.4;
        px += Math.cos(a) * w * 0.12 * rage;
        py += Math.sin(a) * w * 0.12 * rage;
        cracks += `L${num(px)} ${num(py)}`;
      }
    }
    inner.push(path(cracks, { stroke: '#f3fbff', width: 3, opacity: 0.85 }));
  } else
    inner.push(
      path(
        polygon([
          [x + w * 0.08, y],
          [x + w * 0.24, y],
          [x - w * 0.06, y + h],
          [x - w * 0.22, y + h],
        ]),
        { fill: '#ffffff', opacity: 0.05 },
      ),
      path(
        polygon([
          [x + w * 0.9, y],
          [x + w * 0.96, y],
          [x + w * 0.66, y + h],
          [x + w * 0.6, y + h],
        ]),
        { fill: '#ffffff', opacity: 0.06 },
      ),
    );
  return [
    { type: 'group', clip: `M${x} ${y}h${w}v${h}h${-w}Z`, items: inner },
    rect(x, y, w, h, { stroke: '#4d5a5f', width: 14 }),
    rect(x, y, w, h, { stroke: rage ? '#e0352b' : '#20282b', width: 4 }),
    ...[
      [x, y],
      [x + w, y],
      [x, y + h],
      [x + w, y + h],
    ].map(([a, b]) => circle(a!, b!, 6, { fill: '#9aa8ad', stroke: '#20282b', width: 2 })),
  ];
}
function room(rage: number, t: number): Shape[] {
  const lamp = rage ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
  let stripes = '';
  for (let x = -20; x < W + 40; x += 48) stripes += `M${x} 0h24l-14 14h-24Z`;
  return [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, H, [0, '#262e31'], [1, '#161b1d']) }),
    path(
      [240, 480].map((y) => `M0 ${y}H${W}`).join('') +
        [320, 640, 960].map((x) => `M${x} 14V${H}`).join(''),
      {
        stroke: '#11161788',
        width: 3,
      },
    ),
    rect(0, 0, W, 14, { fill: '#1b1c1a' }),
    path(stripes, { fill: rage ? '#d63a2e' : '#d3a72c' }),
    ...(rage ? [rect(0, 0, W, H, { fill: '#d31d12', opacity: 0.12 + lamp * 0.2 })] : []),
  ];
}
function title(d: ShiftDoc): Shape[] {
  const code = d.code.trim();
  const name = d.name.trim();
  return [
    text(code, 44, 66, fitSize(code, 38, 330), {
      ...bold,
      family: PICTURE_MONO,
      fill: mix(d.color, '#ffffff', 0.35),
    }),
    text(name, 604, 68, fitSize(name, 32, 300), { ...bold, anchor: 'end' }),
  ];
}
/** 計數器：一格一格的燈 */
function counter(d: ShiftDoc, n: number, x: number, y: number): Shape[] {
  return [
    text('計數器', x, y, 24, { ...bold, fill: SOFT }),
    ...Array.from({ length: d.counter }, (_, i) => {
      const on = i < n;
      return path(polygon(star(x + 118 + i * 50, y, 20, 6)), {
        fill: on ? mix(d.color, '#ffffff', 0.15) : '#12181a',
        stroke: on ? '#f2e6d2' : '#59666a',
        width: 3,
      });
    }),
  ];
}
/* ---------- 時間表 ---------- */
const INTRO = 0.8;
const BOX = 0.2;
const RESULT = 0.5;
const END = 2.4;
export const shiftSeconds = (p: Played | undefined): number =>
  p ? INTRO + p.shift.boxes.length * BOX + RESULT + END + (p.after <= 0 ? 1.4 : 0) : 2;

const PX = 648;
const PW = W - PX - 44;
/** 待命（沒有 p）、或第 t 秒 */
export function shiftPicture(
  d: ShiftDoc,
  p: Played | undefined,
  images: Images,
  t: number,
  full = false,
): Picture {
  const now = p && full ? shiftSeconds(p) : t;
  const done = p ? INTRO + p.shift.boxes.length * BOX + RESULT : Number.POSITIVE_INFINITY;
  const ended = now >= done;
  const rage = p && p.after <= 0 && ended ? out((now - done - 0.4) / 0.5) : 0;
  const items: Shape[] = [
    ...room(rage, now),
    ...title(d),
    ...cell(d, images, CELL.x, CELL.y, CELL.w, CELL.h, rage, now),
  ];
  const note = d.note.trim();
  if (note && !rage) {
    const rows = wrapEstimated(note, 21, CELL.w - 60).slice(0, 3);
    const h = rows.length * 30 + 20;
    items.push(
      rect(CELL.x + 14, CELL.y + CELL.h - h - 14, CELL.w - 28, h, { fill: '#0b0f11cc' }),
      ...rows.map((r, i) => text(r, CELL.x + 30, CELL.y + CELL.h - h + 11 + i * 30, 21, at)),
    );
  }
  items.push(...counter(d, p ? (ended ? p.after : p.before) : d.counter, PX, 68));
  if (!p) {
    items.push(text('可以做的作業', PX, 146, 26, { ...bold, fill: SOFT }));
    d.works.forEach((w, i) => {
      const y = 180 + i * 124;
      const word = `成功率 ${BANDS[rateBand(w.rate)]}`;
      items.push(
        rect(PX, y, PW, 106, {
          fill: '#1d2528',
          stroke: mix(w.color, '#1d2528', 0.4),
          width: 2,
          radius: 10,
        }),
        rect(PX, y, 12, 106, { fill: w.color, radius: 4 }),
        circle(PX + 74, y + 53, 38, { fill: mix(w.color, '#101517', 0.55) }),
        emblem(w.emblem, PX + 74, y + 53, 50, { fill: mix(w.color, '#ffffff', 0.45) }),
        text(w.name, PX + 136, y + 53, fitSize(w.name, 38, 230), bold),
        ...(d.showRate
          ? [text(word, PX + PW - 26, y + 53, 25, { ...at, anchor: 'end', fill: SOFT })]
          : []),
      );
    });
    return { width: W, height: H, items };
  }
  const { shift } = p;
  const w = d.works[p.run.work]!;
  const n = shift.boxes.length;
  const open = Math.min(n, Math.max(0, Math.floor((now - INTRO) / BOX)));
  const enter = out(now / 0.5);
  const who = p.run.who.trim();
  items.push({
    type: 'group',
    x: (1 - enter) * 120,
    opacity: enter,
    items: [
      rect(PX, 118, PW, 92, { fill: mix(w.color, '#14191b', 0.6), radius: 10 }),
      rect(PX, 118, 12, 92, { fill: w.color, radius: 4 }),
      emblem(w.emblem, PX + 62, 164, 56, { fill: mix(w.color, '#ffffff', 0.5) }),
      text(w.name, PX + 114, 164, fitSize(w.name, 38, 220), bold),
      text(who, PX + PW - 24, 164, fitSize(who, 27, 190), { ...at, anchor: 'end' }),
    ],
  });
  /* 格子：由下往上疊，一排 10 格 */
  const cols = 10;
  const size = 50;
  const gap = (PW - cols * size) / (cols - 1);
  const rows = Math.ceil(n / cols);
  const top = 250;
  for (let i = 0; i < n; i++) {
    const x = PX + (i % cols) * (size + gap);
    const y = top + Math.floor(i / cols) * (size + 12);
    const shown = i < open;
    const ok = shift.boxes[i]!;
    const fresh = shown ? clamp(1 - (now - INTRO - (i + 1) * BOX) / 0.25) : 0;
    const grow = 1 + fresh * 0.3;
    const color = ok ? w.color : '#5b2320';
    items.push({
      type: 'group',
      x: x + size / 2,
      y: y + size / 2,
      scale: grow,
      items: [
        rect(-size / 2, -size / 2, size, size, {
          fill: shown ? color : '#12181a',
          stroke: shown ? (ok ? mix(w.color, '#ffffff', 0.5) : '#c5483d') : '#4a565a',
          width: 3,
          radius: 7,
        }),
        ...(shown
          ? [
              ok
                ? path('M-13 1L-4 11L14 -11', {
                    stroke: '#ffffff',
                    width: 7,
                    cap: 'round',
                    join: 'round',
                  })
                : path('M-10 -10L10 10M10 -10L-10 10', {
                    stroke: '#ff9a8d',
                    width: 6,
                    cap: 'round',
                  }),
            ]
          : []),
      ],
    });
    const hurt = shift.hurts[i]!;
    const rise = (now - INTRO - (i + 1) * BOX) / 0.7;
    if (hurt && rise > 0 && rise < 1)
      items.push(
        text(`-${hurt}`, CELL.x + 120 + ((i * 97) % 330), CELL.y + 300 - rise * 90, 54, {
          ...mid,
          fill: '#ff6b5b',
          stroke: '#1a0504',
          width: 7,
          opacity: 1 - rise * rise,
        }),
      );
  }
  const got = shift.boxes.slice(0, open).filter(Boolean).length;
  const hurt = shift.hurts.slice(0, open).reduce((a, b) => a + b, 0);
  const y = top + rows * (size + 12) + 38;
  items.push(
    text(`${got}`, PX, y + 8, 62, bold),
    text(`／${n} 格`, PX + (got > 9 ? 78 : 42), y + 18, 28, { ...at, fill: SOFT }),
    text(
      `${d.hurtName.trim() || '傷害'} ${hurt}${d.limit ? `／${d.limit}` : ''}`,
      PX + PW,
      y + 14,
      28,
      {
        ...bold,
        anchor: 'end',
        fill: hurt ? '#ff8d7f' : SOFT,
      },
    ),
  );
  if (ended) {
    const q = out((now - done) / 0.3);
    const word = GRADES[p.grade];
    const color = GRADE_COLOR[p.grade];
    items.push({
      type: 'group',
      x: PX + PW / 2,
      y: Math.min(618, y + 114),
      scale: 1.5 - q * 0.5,
      opacity: q,
      items: [
        rect(-PW / 2, -50, PW, 100, { fill: '#0c1011', stroke: color, width: 5, radius: 10 }),
        text(shift.down >= 0 ? `${word}　作業的人倒下了` : word, 0, 0, shift.down >= 0 ? 36 : 52, {
          ...mid,
          fill: mix(color, '#ffffff', 0.2),
        }),
      ],
    });
  }
  if (rage) {
    const words = d.breach.trim();
    const lines = words ? wrapEstimated(words, 27, 1000).slice(0, 3) : [];
    const h = 150 + lines.length * 42;
    items.push({
      type: 'group',
      opacity: rage,
      items: [
        rect(0, H / 2 - h / 2, W, h, { fill: '#140403e6' }),
        rect(0, H / 2 - h / 2, W, 6, { fill: '#e0352b' }),
        rect(0, H / 2 + h / 2 - 6, W, 6, { fill: '#e0352b' }),
        text(
          `${nameOf(d)}　暴走`,
          W / 2,
          H / 2 - h / 2 + 72,
          fitSize(`${nameOf(d)}　暴走`, 66, 1120),
          {
            ...mid,
            fill: '#ff5546',
          },
        ),
        ...lines.map((l, i) =>
          text(l, W / 2, H / 2 - h / 2 + 136 + i * 42, 27, { ...at, anchor: 'middle' }),
        ),
      ],
    });
  }
  return { width: W, height: H, items };
}
export const shiftClip = (d: ShiftDoc, p: Played | undefined, images: Images) => ({
  width: W,
  height: H,
  duration: Math.round((shiftSeconds(p) / d.pace) * 100) / 100,
  loop: false,
  frame: (t: number) => shiftPicture(d, p, images, t * d.pace),
});
/** 主持人：四種作業各得到什麼結果的機率 */
export function oddsPicture(d: ShiftDoc): Picture {
  const [ink, soft, rule] = ['#202629', '#59646a', '#d5d8d3'];
  const p = { family: PICTURE_FONT, fill: ink };
  const name = `${d.code.trim()}　${d.name.trim()}`.trim();
  const items: Shape[] = [
    text(name, 60, 62, fitSize(name, 40, 1160), { ...p, weight: 900 }),
    text(
      `一次 ${d.boxes} 格，${d.good} 格以上${GRADES[2]}、${d.fair} 格以上${GRADES[1]}；計數器 ${d.counter}，${GRADES[2]} ${sign(d.onGood)}、${GRADES[1]} ${sign(d.onFair)}、${GRADES[0]} ${sign(d.onBad)}`,
      60,
      112,
      22,
      { ...p, fill: soft },
    ),
  ];
  d.works.forEach((w, i) => {
    const y = 158 + i * 136;
    const o = shiftOdds(specOf(d, i), d.good, d.fair);
    items.push(
      rect(60, y, 10, 104, { fill: w.color, radius: 3 }),
      text(w.name, 90, y + 26, fitSize(w.name, 32, 210), { ...p, weight: 900 }),
      text(`每格 ${w.rate}%`, 90, y + 66, 22, { ...p, fill: soft }),
      text(
        `平均成功 ${Math.round(o.got * 10) / 10} 格，${d.hurtName.trim() || '傷害'} ${Math.round(o.hurt * 10) / 10}${d.limit ? `，倒下 ${percent(o.down)}` : ''}`,
        320,
        y + 88,
        21,
        { ...p, fill: soft },
      ),
    );
    let x = 320;
    const bar = W - 60 - x;
    [2, 1, 0].forEach((g) => {
      const q = o.grade[g]!;
      const bw = q * bar;
      if (bw <= 0) return;
      const color = GRADE_COLOR[g]!;
      items.push(rect(x, y + 6, bw, 52, { fill: color }));
      const label = `${GRADES[g]} ${percent(q)}`;
      if (bw > 60)
        items.push(
          text(label, x + bw / 2, y + 32, fitSize(label, 23, bw - 12), {
            ...p,
            weight: 700,
            anchor: 'middle',
            fill: g === 1 ? ink : '#ffffff',
          }),
        );
      x += bw;
    });
    items.push(line(60, y + 120, W - 60, y + 120, { stroke: rule, width: 1.5 }));
  });
  return { width: W, height: H, background: '#f5f6f2', items };
}
const sign = (v: number) => (v > 0 ? `＋${v}` : v < 0 ? `−${-v}` : '不變');

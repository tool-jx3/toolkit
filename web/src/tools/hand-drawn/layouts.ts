/** 手繪素材組的版面：入場券、唱片房規卡、播放列、數字棋、郵票、圓章標籤、立繪框、網格底板、房間樣板。版型都是自己排的。 */
import { estimateTextWidth, type Shape } from '@/core/vector';
import { twinklePath } from '@/core/vector/charms';
import {
  arcText,
  circle,
  coverImage,
  createRandom,
  fitSize,
  lightness,
  line,
  mix,
  num,
  type Pt,
  path,
  polygon,
  rect,
  shadow,
  smooth,
  text,
} from '@/core/vector/kit';
import { bloom, type Env, inks, type LayoutTable, piece } from './art';
import { type DrawnDoc, FONTS, LAYOUTS, TEXTS, type WindowId } from './model';

/** 疊在 bg 上看得清楚的字色 */
const on = (d: DrawnDoc, bg: string): string => (lightness(bg) < 0.5 ? d.paper : d.ink);
const SCRIPT = '"Caveat", "LXGW WenKai TC", cursive';
const SMALL = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const face = (d: DrawnDoc) => `${FONTS[d.font][1]}, serif`;
const weightOf = (d: DrawnDoc) => (d.font === 'serif' || d.font === 'roman' ? 700 : 400);
const group = (
  items: readonly Shape[],
  p: Partial<Extract<Shape, { type: 'group' }>> = {},
): Shape => ({
  type: 'group',
  items,
  ...p,
});
/** 標題：放不下就縮小 */
const title = (
  d: DrawnDoc,
  t: string,
  x: number,
  y: number,
  size: number,
  max: number,
  fill: string,
  anchor: 'start' | 'middle' | 'end' = 'middle',
): Shape =>
  text(t, x, y, fitSize(t, size, max, 12), { fill, family: face(d), weight: weightOf(d), anchor });
const script = (
  t: string,
  x: number,
  y: number,
  size: number,
  max: number,
  fill: string,
  rotate = -6,
  anchor: 'start' | 'middle' | 'end' = 'middle',
): Shape =>
  text(t, x, y, fitSize(t, size, max * 1.35, 12), {
    fill,
    family: SCRIPT,
    weight: 700,
    anchor,
    rotate,
  });
const small = (
  t: string,
  x: number,
  y: number,
  size: number,
  max: number,
  fill: string,
  anchor: 'start' | 'middle' | 'end' = 'middle',
): Shape => text(t, x, y, fitSize(t, size, max, 8), { fill, family: SMALL, weight: 500, anchor });
const lines = (t: string, max: number) =>
  t
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);
const twinkle = (x: number, y: number, r: number, fill: string): Shape =>
  path(twinklePath(x, y, r), { fill });

/** 裝飾用的條碼：由文字決定粗細，不是真的條碼 */
function bars(x: number, y: number, w: number, h: number, seed: string, fill: string): Shape {
  const r = createRandom(`bars-${seed}`);
  let d = '';
  let at = 0;
  while (at < w) {
    const b = Math.min(w - at, r.pick([2, 2, 3, 4, 6]) * (w / 160));
    d += `M${num(x + at)} ${num(y)}h${num(b)}v${num(h)}h${num(-b)}z`;
    at += b + r.pick([2, 3, 3, 5]) * (w / 160);
  }
  return path(d, { fill });
}

/** 窗的外框，左上角 (x, y) */
export function windowPath(id: WindowId, x: number, y: number, w: number, h: number): string {
  const [r, b] = [x + w, y + h];
  const cx = x + w / 2;
  switch (id) {
    case 'arch':
      return `M${num(x)} ${num(b)}V${num(y + w / 2)}A${num(w / 2)} ${num(w / 2)} 0 0 1 ${num(r)} ${num(y + w / 2)}V${num(b)}Z`;
    case 'oval':
      return `M${num(cx)} ${num(y)}A${num(w / 2)} ${num(h / 2)} 0 0 1 ${num(cx)} ${num(b)}A${num(w / 2)} ${num(h / 2)} 0 0 1 ${num(cx)} ${num(y)}Z`;
    case 'octagon': {
      const c = w * 0.22;
      return polygon([
        [x + c, y],
        [r - c, y],
        [r, y + c],
        [r, b - c],
        [r - c, b],
        [x + c, b],
        [x, b - c],
        [x, y + c],
      ]);
    }
    case 'star':
      return `M${num(x)} ${num(b)}V${num(y + w * 0.78)}C${num(x)} ${num(y + w * 0.36)} ${num(cx - w * 0.1)} ${num(y + w * 0.3)} ${num(cx)} ${num(y)}C${num(cx + w * 0.1)} ${num(y + w * 0.3)} ${num(r)} ${num(y + w * 0.36)} ${num(r)} ${num(y + w * 0.78)}V${num(b)}Z`;
    case 'lobed': {
      /* 四個角往內咬，上下各一個小圓拱 */
      const c = w * 0.12;
      const a = w * 0.2;
      return `M${num(x)} ${num(y + a + c)}A${num(c)} ${num(c)} 0 0 0 ${num(x + c)} ${num(y + a)}H${num(cx - a)}A${num(a)} ${num(a)} 0 0 1 ${num(cx + a)} ${num(y + a)}H${num(r - c)}A${num(c)} ${num(c)} 0 0 0 ${num(r)} ${num(y + a + c)}V${num(b - c)}A${num(c)} ${num(c)} 0 0 0 ${num(r - c)} ${num(b)}H${num(x + c)}A${num(c)} ${num(c)} 0 0 0 ${num(x)} ${num(b - c)}Z`;
    }
  }
}
/** 四邊有半圓缺口的紙（郵票） */
function perforated(w: number, h: number, r: number): string {
  const side = (len: number) => Math.max(3, Math.round(len / (r * 3.1)));
  const [n, m] = [side(w), side(h)];
  const run = (k: number, len: number, dx: number, dy: number) => {
    const s = len / k;
    let d = '';
    for (let i = 0; i < k; i++) {
      const lead = i ? s - r * 2 : s / 2 - r;
      d += `l${num(dx * lead)} ${num(dy * lead)}a${num(r)} ${num(r)} 0 0 0 ${num(dx * r * 2)} ${num(dy * r * 2)}`;
    }
    return `${d}l${num(dx * (s / 2 - r))} ${num(dy * (s / 2 - r))}`;
  };
  return `M0 0${run(n, w, 1, 0)}${run(m, h, 0, 1)}${run(n, w, -1, 0)}${run(m, h, 0, -1)}Z`;
}
/** 從一點放射的細線 */
const rays = (cx: number, cy: number, r: number, n: number, color: string, width = 2): Shape => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    d += `M${num(cx + Math.cos(a) * r * 0.1)} ${num(cy + Math.sin(a) * r * 0.1)}L${num(cx + Math.cos(a) * r)} ${num(cy + Math.sin(a) * r)}`;
  }
  return path(d, { stroke: color, width });
};
/** 起伏的網格 */
export function mesh(
  w: number,
  h: number,
  step: number,
  color: string,
  seed: number,
  amp = 0.55,
): Shape {
  const r = createRandom(`mesh-${seed}`);
  const [p, q, s] = [r.range(0, 6), r.range(0, 6), r.range(0.8, 1.3)];
  const at = (u: number, v: number): Pt => [
    u + Math.sin((v / h) * 5.2 * s + p) * step * amp * 1.4 + Math.sin((u / w) * 6 + q) * step * amp,
    v + Math.sin((u / w) * 5.6 * s + q) * step * amp * 1.5 + Math.cos((v / h) * 4 + p) * step * amp,
  ];
  let d = '';
  for (let u = -step * 2; u <= w + step * 2; u += step)
    d += smooth(Array.from({ length: 16 }, (_, i) => at(u, -step * 2 + ((h + step * 4) * i) / 15)));
  for (let v = -step * 2; v <= h + step * 2; v += step)
    d += smooth(Array.from({ length: 16 }, (_, i) => at(-step * 2 + ((w + step * 4) * i) / 15, v)));
  return path(d, { stroke: color, width: Math.max(1, step / 34) });
}
/** 花紋（蓋滿 w × h） */
function pattern(d: DrawnDoc, w: number, h: number, base: string, over: string): Shape[] {
  const r = createRandom(`pattern-${d.seed}`);
  const out: Shape[] = [rect(0, 0, w, h, { fill: base })];
  switch (d.pattern) {
    case 'plain':
      return out;
    case 'dots': {
      const g = w / 11;
      let dots = '';
      for (let y = 0; y < h + g; y += g / 2)
        for (let x = (Math.round(y / (g / 2)) % 2) * (g / 2); x < w + g; x += g)
          dots += `M${num(x - g * 0.12)} ${num(y)}a${num(g * 0.12)} ${num(g * 0.12)} 0 1 0 ${num(g * 0.24)} 0a${num(g * 0.12)} ${num(g * 0.12)} 0 1 0 ${num(-g * 0.24)} 0z`;
      return [...out, path(dots, { fill: over, opacity: 0.55 })];
    }
    case 'stripes': {
      const g = w / 9;
      let s = '';
      for (let x = -h; x < w; x += g) s += `M${num(x)} ${num(h)}l${num(h)} ${num(-h)}`;
      return [...out, path(s, { stroke: over, width: g * 0.36, opacity: 0.4 })];
    }
    case 'mesh':
      return [...out, mesh(w, h, w / 9, mix(base, over, 0.6), d.seed)];
    case 'marble': {
      /* 順著同一個方向流動、互相推擠的線 */
      const tilt = r.range(-0.5, 0.5);
      const [a, b] = [r.range(0, 6), r.range(0, 6)];
      for (let i = 0; i < 34; i++) {
        const v = (i / 33) * 1.8 - 0.4;
        const pts = Array.from({ length: 15 }, (_, j): Pt => {
          const u = -0.15 + (j / 14) * 1.3;
          const y =
            v +
            u * tilt +
            Math.sin(u * 5 + a + v * 4) * 0.075 +
            Math.sin(u * 11 + b - v * 7) * 0.028;
          return [u * w, y * h];
        });
        out.push(
          path(smooth(pts), {
            stroke: over,
            width: (w / 100) * r.pick([0.3, 0.5, 0.5, 1, 1.8, 4]),
            opacity: r.range(0.18, 0.8),
            cap: 'round',
          }),
        );
      }
      return out;
    }
  }
}
/** 主圖：圖案、花束或自己的圖，放進方框 */
function subject(env: Env, x: number, y: number, w: number, h: number, seed = 0): Shape {
  const { d, image } = env;
  if (d.art === 'image' && image) {
    const k = Math.min(w / image.width, h / image.height);
    return {
      type: 'image',
      source: image.source,
      x: x + (w - image.width * k) / 2,
      y: y + h - image.height * k,
      w: image.width * k,
      h: image.height * k,
    };
  }
  return d.art === 'piece'
    ? piece(env, d.piece, { x, y, w, h, seed })
    : bloom(env, {}, { x, y, w, h, seed });
}
/** 窗裡的主圖：自己的圖填滿，手繪的留一點邊 */
function inWindow(env: Env, clip: string, x: number, y: number, w: number, h: number): Shape {
  const { d, image } = env;
  return group(
    [
      d.art === 'image' && image
        ? coverImage(image, x, y, w, h)
        : subject(env, x - w * 0.02, y + h * 0.13, w * 1.04, h * 0.8),
    ],
    { clip },
  );
}

/* ---------- 入場券 ---------- */

function ticket(env: Env): Shape[] {
  const { d } = env;
  const [, W, H] = LAYOUTS.ticket;
  const { sheet, pen, soft, mid } = inks(d);
  const m = 24;
  const cut = 1270;
  const bite = 26;
  const body = `M${m} ${m}H${W - m}V${cut - bite}A${bite} ${bite} 0 0 0 ${W - m} ${cut + bite}V${H - m}H${m}V${cut + bite}A${bite} ${bite} 0 0 0 ${m} ${cut - bite}Z`;
  const win = windowPath(d.window, 96, 150, W - 192, 880);
  const rim = windowPath(d.window, 80, 134, W - 160, 912);
  const gold = d.accent;
  const stub = mix(d.back, d.paper, 0.12);
  const ink = on(d, stub);
  return [
    path(body, { fill: mix(d.paper, d.accent, 0.1) }),
    group([rays(W / 2, 600, 1500, 88, mix(d.paper, d.accent, 0.42))], { clip: body }),
    group([rect(0, cut, W, H - cut, { fill: stub })], { clip: body }),
    path(body, { stroke: d.ink, width: 5 }),
    path(`M${m + 16} ${m + 16}H${W - m - 16}V${cut - 52}H${m + 16}Z`, { stroke: gold, width: 5 }),
    /* 角落的階梯 */
    ...(
      [
        [1, 1, 40, 40],
        [-1, 1, W - 40, 40],
        [1, -1, 40, cut - 52],
        [-1, -1, W - 40, cut - 52],
      ] as const
    ).map(([sx, sy, x, y]) =>
      path(
        `M${x} ${y}h${sx * 84}v${sy * 16}h${-sx * 44}v${sy * 24}h${-sx * 24}v${sy * 44}h${-sx * 16}Z`,
        { fill: gold, stroke: d.ink, width: 3, join: 'round' },
      ),
    ),
    path(rim, { fill: gold, stroke: d.ink, width: 4 }),
    path(win, { fill: sheet, stroke: d.ink, width: 4 }),
    group(
      [
        rays(W / 2, 620, 760, 60, soft),
        ...[
          [170, 300, 13],
          [590, 340, 17],
          [200, 760, 9],
          [570, 820, 12],
          [300, 240, 8],
          [470, 260, 9],
        ].map(([x, y, r]) => twinkle(x!, y!, r!, mid)),
      ],
      { clip: win },
    ),
    inWindow(env, win, 96, 150, W - 192, 880),
    path(win, { stroke: d.ink, width: 4 }),
    /* 窗下的牌子 */
    path(
      polygon([
        [124, 1096],
        [150, 1060],
        [W - 150, 1060],
        [W - 124, 1096],
        [W - 150, 1132],
        [150, 1132],
      ]),
      { fill: sheet, stroke: gold, width: 5 },
    ),
    small(d.small, W / 2, 1097, 34, W - 320, pen),
    ...Array.from({ length: 17 }, (_, i) => circle(92 + i * 36, cut, 6.5, { fill: d.ink })),
    /* 票根 */
    small(d.body, 100, 1345, 32, 230, ink, 'start'),
    line(96, 1376, 430, 1376, { stroke: ink, width: 3 }),
    title(d, d.title, 96, 1440, 82, 370, ink, 'start'),
    script(d.script, 100, 1530, 72, 400, d.hue1, -4, 'start'),
    bars(96, 1586, 330, 48, d.title + d.number, ink),
    title(d, d.number, 596, 1442, 150, 200, d.hue1),
    circle(596, 1442, 104, { stroke: ink, width: 3, dash: [3, 9], cap: 'round' }),
    twinkle(596, 1590, 24, gold),
    twinkle(550, 1600, 12, gold),
    twinkle(642, 1600, 12, gold),
  ];
}

/* ---------- 唱片房規卡 ---------- */

function recordCard(env: Env): Shape[] {
  const { d } = env;
  const { sheet, pen, mid } = inks({ ...d, dark: !d.dark });
  const list = lines(d.body, 7);
  const step = Math.min(66, 330 / Math.max(1, list.length));
  return [
    piece(env, 'vinyl', { x: 470, y: 90, w: 890, h: 890 }),
    ...shadow(60, 90, 830, 890, { size: 16, dy: 10, radius: 6 }),
    rect(60, 90, 830, 890, { fill: sheet, radius: 6 }),
    group(
      [
        rect(60, 90, 830, 330, { fill: d.back }),
        group(pattern(d, 830, 330, mix(d.back, d.paper, 0.2), d.hue1), {
          x: 60,
          y: 90,
          opacity: 0.55,
        }),
      ],
      { clip: 'M60 96a6 6 0 0 1 6 -6h818a6 6 0 0 1 6 6v324h-830z' },
    ),
    rect(60, 90, 830, 890, { stroke: d.ink, width: 5, radius: 6 }),
    rect(60, 90, 34, 890, { fill: d.ink, opacity: 0.12 }),
    subject(env, 440, 60, 480, 480),
    title(d, d.title, 130, 280, 190, 380, on(d, mix(d.back, d.paper, 0.2)), 'start'),
    script(d.script, 150, 400, 130, 520, d.hue1, -7, 'start'),
    line(136, 548, 820, 548, { stroke: pen, width: 3 }),
    ...list.flatMap((t, i) => [
      twinkle(150, 604 + i * step, 14, d.hue1),
      small(t, 184, 604 + i * step, Math.min(38, step * 0.62), 630, pen, 'start'),
    ]),
    small(d.small, 136, 936, 28, 300, mid, 'start'),
    bars(650, 914, 170, 40, d.title, pen),
    ...[0, 1, 2].map((i) => circle(560 + i * 28, 936, 7, { fill: pen })),
  ];
}

/* ---------- 播放列 ---------- */

function player(env: Env): Shape[] {
  const { d } = env;
  const [, W, H] = LAYOUTS.player;
  const { sheet, pen, mid } = inks(d);
  const r = createRandom(`player-${d.seed}`);
  const [now, all] = d.body.split(/[／/]/).map((s) => s.trim());
  const sec = (t = '') => t.split(':').reduce((a, v) => a * 60 + (Number.parseInt(v, 10) || 0), 0);
  const at = sec(all) > 0 ? Math.min(1, sec(now) / sec(all)) : 0.38;
  const [x0, x1] = [430, W - 90];
  return [
    rect(20, 40, W - 40, H - 80, { fill: sheet, radius: 40 }),
    rect(20, 40, W - 40, H - 80, { stroke: mix(sheet, pen, 0.25), width: 4, radius: 40 }),
    rect(56, 76, 268, 268, { fill: d.back, radius: 26 }),
    group(pattern(d, 268, 268, mix(d.back, d.paper, 0.15), d.hue1), {
      x: 56,
      y: 76,
      clip: 'M26 0H242A26 26 0 0 1 268 26V242A26 26 0 0 1 242 268H26A26 26 0 0 1 0 242V26A26 26 0 0 1 26 0Z',
      opacity: 0.6,
    }),
    subject(env, 60, 70, 262, 280),
    small(d.small, 380, 104, 30, 300, mid, 'start'),
    title(d, d.title, 380, 166, 76, 620, pen, 'start'),
    script(d.script, W - 100, 118, 76, 420, d.hue1, -5, 'end'),
    piece(env, 'transport', {
      x: W - 470,
      y: 158,
      w: 380,
      h: 104,
      o: { palette: { hues: [d.hue1], accent: d.accent, leaf: d.leaf, ink: pen, paper: d.paper } },
    }),
    /* 聲音的長條，已播過的上主色 */
    ...Array.from({ length: 84 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / 83;
      const v = 8 + 34 * Math.abs(Math.sin(i * 0.42) * 0.55 + r.signed() * 0.45);
      return line(x, 300 - v / 2, x, 300 + v / 2, {
        stroke: i / 83 <= at ? d.hue1 : mix(sheet, pen, 0.35),
        width: 6,
        cap: 'round',
      });
    }),
    circle(x0 + (x1 - x0) * at, 300, 17, { fill: pen, stroke: d.hue1, width: 7 }),
    small(now ?? '', x0 - 14, 300, 26, 90, mid, 'end'),
    small(all ?? '', x1, 345, 24, 90, mid, 'end'),
  ];
}

/* ---------- 數字棋 ---------- */

export function tokenPath(d: Pick<DrawnDoc, 'token'>): string {
  /* 八瓣：花瓣是圓的，瓣與瓣之間凹進去 */
  const petals = (n: number, a: number, b: number) =>
    smooth(
      Array.from({ length: n * 10 }, (_, i): Pt => {
        const t = (i / (n * 10)) * Math.PI * 2;
        const k = a + b * Math.sqrt(Math.abs(Math.cos((t * n) / 2)));
        return [300 + Math.sin(t) * k, 300 - Math.cos(t) * k];
      }),
      true,
    );
  switch (d.token) {
    case 'petal':
      return petals(8, 206, 54);
    case 'cloud':
      return smooth(
        [
          [120, 402],
          [52, 330],
          [92, 238],
          [182, 222],
          [236, 126],
          [346, 126],
          [398, 208],
          [494, 208],
          [552, 296],
          [508, 394],
          [408, 420],
          [300, 432],
          [196, 424],
        ],
        true,
      );
    case 'round':
      return 'M300 60a240 240 0 1 1 -0.1 0Z';
    case 'gem':
      return polygon([
        [186, 62],
        [414, 62],
        [538, 186],
        [538, 414],
        [414, 538],
        [186, 538],
        [62, 414],
        [62, 186],
      ]);
    case 'drop':
      return 'M300 44C360 150 498 236 498 372A198 184 0 0 1 102 372C102 236 240 150 300 44Z';
    case 'twin':
      return 'M200 420A160 160 0 1 1 330 190A150 150 0 1 1 400 480A150 150 0 0 1 290 432A160 160 0 0 1 200 420Z';
  }
}
function number(env: Env): Shape[] {
  const { d } = env;
  const { sheet, pen } = inks(d);
  const p = tokenPath(d);
  const n = d.number.trim();
  const wide = estimateTextWidth(n, 100) / 100;
  return [
    group(pattern(d, 600, 600, sheet, d.pattern === 'marble' ? mix(sheet, pen, 0.85) : d.hue1), {
      clip: p,
    }),
    path(p, { stroke: d.dark ? d.paper : d.ink, width: 11, join: 'round' }),
    group([group([path(p, { stroke: d.hue1, width: 7, join: 'round' })], { x: -300, y: -300 })], {
      x: 300,
      y: 300,
      scale: 0.9,
    }),
    circle(300, 300, 124, { fill: sheet }),
    circle(300, 300, 124, { stroke: d.hue1, width: 5 }),
    title(d, n, 300, 304, Math.min(170, 190 / Math.max(0.6, wide)), 210, pen),
    d.art === 'bloom'
      ? bloom(
          env,
          { shape: 'crescent', bow: false, amount: 45 },
          { x: 330, y: 330, w: 236, h: 236, turn: -45 },
        )
      : subject(env, 356, 350, 214, 214),
  ];
}

/* ---------- 郵票 ---------- */

function stamp(env: Env): Shape[] {
  const { d } = env;
  const [, W, H] = LAYOUTS.stamp;
  const { sheet, pen, soft, mid } = inks(d);
  const [w, h] = [W - 60, H - 60];
  const inner = `M52 52H${w - 52}V${h - 52}H52Z`;
  return [
    group(
      [
        path(perforated(w, h, 15), {
          fill: d.dark ? mix(d.back, d.paper, 0.35) : d.paper,
          stroke: mix(d.back, d.ink, 0.35),
          width: 2.5,
        }),
        path(inner, { fill: sheet }),
        group(
          [
            circle(w / 2, h * 0.5, 268, { fill: mix(sheet, d.hue1, 0.22) }),
            rays(w / 2, h * 0.5, 620, 52, soft),
          ],
          { clip: inner },
        ),
        subject(env, 96, 150, w - 192, h - 330),
        title(d, d.number, w - 82, 112, 96, 200, pen, 'end'),
        small(d.body, 84, 96, 28, 330, pen, 'start'),
        line(84, 122, 240, 122, { stroke: d.accent, width: 4 }),
        script(
          d.script,
          w / 2,
          h - 178,
          158,
          w - 170,
          mix(d.hue1, d.dark ? '#ffffff' : '#000000', 0.12),
          -8,
        ),
        title(d, d.title, w / 2, h - 96, 44, w - 190, pen),
        small(d.small, w / 2, h - 66, 18, w - 190, mid),
        path(inner, { stroke: d.accent, width: 3 }),
      ],
      { x: 30, y: 30 },
    ),
  ];
}

/* ---------- 圓章標籤 ---------- */

function badge(env: Env): Shape[] {
  const { d } = env;
  const { sheet, pen } = inks(d);
  const edge = smooth(
    Array.from({ length: 96 }, (_, i): Pt => {
      const t = (i / 96) * Math.PI * 2;
      const k = 322 + 13 * Math.cos(t * 24);
      return [360 + Math.sin(t) * k, 360 - Math.cos(t) * k];
    }),
    true,
  );
  return [
    path(edge, { fill: sheet }),
    circle(360, 360, 290, { stroke: d.accent, width: 4 }),
    circle(360, 360, 212, { fill: d.back }),
    circle(360, 360, 212, { stroke: d.accent, width: 4 }),
    ...arcText(d.body, 360, 360, 252, 42, {
      fill: pen,
      family: face(d),
      weight: weightOf(d),
      span: 250,
    }),
    ...[-34, 0, 34].map((a) => {
      const t = ((90 + a) * Math.PI) / 180;
      return twinkle(360 + Math.cos(t) * 252, 360 + Math.sin(t) * 252, a ? 12 : 20, d.accent);
    }),
    subject(env, 200, 158, 320, 330),
    script(d.script, 360, 474, 116, 360, on(d, d.back), -6),
    path(
      polygon([
        [96, 532],
        [140, 500],
        [580, 500],
        [624, 532],
        [580, 588],
        [140, 588],
      ]),
      { fill: d.hue1, stroke: d.paper, width: 6, join: 'round' },
    ),
    title(d, d.title, 360, 545, 54, 420, d.paper),
  ];
}

/* ---------- 立繪框 ---------- */

function portrait(env: Env): Shape[] {
  const { d, image } = env;
  const [, W, H] = LAYOUTS.frame;
  const { sheet, pen } = inks(d);
  const p = windowPath(d.window, 100, 110, W - 200, 1080);
  const inside = windowPath(d.window, 128, 138, W - 256, 1024);
  const half = Math.round(d.amount * 0.7);
  return [
    path(p, { fill: d.accent }),
    group([group(pattern(d, W, H, mix(d.back, d.paper, 0.1), mix(d.hue1, d.back, 0.45)))], {
      clip: inside,
    }),
    path(inside, { stroke: d.ink, width: 4 }),
    path(p, { stroke: d.ink, width: 5 }),
    ...(d.art === 'image' && image
      ? [group([coverImage(image, 128, 138, W - 256, 1024)], { clip: inside })]
      : d.art === 'piece'
        ? [group([subject(env, 210, 330, W - 420, 620)], { clip: inside })]
        : []),
    bloom(env, { shape: 'corner', bow: d.bow, amount: half }, { x: 20, y: 40, w: 470, h: 470 }),
    bloom(
      env,
      { shape: 'corner', bow: false, amount: half, seed: d.seed + 3 },
      { x: W - 460, y: 780, w: 440, h: 440, turn: 180, seed: 3 },
    ),
    path(
      polygon([
        [120, 1240],
        [176, 1180],
        [W - 176, 1180],
        [W - 120, 1240],
        [W - 176, 1300],
        [176, 1300],
      ]),
      { fill: sheet, stroke: d.accent, width: 7 },
    ),
    title(d, d.title, W / 2, 1241, 74, W - 420, pen),
    script(d.script, 236, 1184, 86, 380, d.hue1, -6, 'start'),
    ...(d.small.trim()
      ? [
          rect(W / 2 - 330, 1318, 660, 56, { fill: sheet, radius: 28 }),
          small(d.small, W / 2, 1346, 30, 600, pen),
        ]
      : []),
  ];
}

/* ---------- 網格底板 ---------- */

function meshCard(env: Env): Shape[] {
  const { d } = env;
  const [, W, H] = LAYOUTS.mesh;
  const { sheet, pen, mid } = inks(d);
  const list = lines(d.body, 5);
  const all = `M0 0H${W}V${H}H0Z`;
  return [
    rect(0, 0, W, H, { fill: sheet }),
    group([mesh(W, H, 62, mix(sheet, d.hue1, 0.5), d.seed, 0.8)], { clip: all }),
    line(56, 40, 56, H - 40, { stroke: pen, width: 3 }),
    title(d, d.number, W - 50, 150, 300, 420, d.hue1, 'end'),
    subject(env, 90, 250, 640, 760),
    script(d.script, 110, 120, 96, 560, d.hue2, -4, 'start'),
    title(d, d.title, 100, 1070, 104, 620, pen, 'start'),
    small(d.small, 104, 1140, 30, 620, mid, 'start'),
    ...list.flatMap((t, i) => {
      const y = H - 80 - (list.length - i) * 138;
      return [
        rect(W - 390, y, 330, 108, { fill: mix(sheet, d.hue1, 0.24), stroke: d.hue1, width: 4 }),
        title(d, t, W - 366, y + 55, 44, 280, pen, 'start'),
        circle(W - 96, y + 54, 10, { fill: d.accent }),
      ];
    }),
    bars(W - 230, H - 62, 170, 28, d.title + d.small, pen),
  ];
}

/* ---------- 房間樣板 ---------- */

export const ROOM_SIDE = 1440;
/** 房間裡的一塊；寬高是 24 的倍數（CCFOLIA 的一格） */
export interface RoomPart {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  items: (env: Env) => readonly Shape[];
}
/** 底板：底色與起伏的白板 */
export function roomBoard(env: Env): Shape[] {
  const { d } = env;
  const r = createRandom(`board-${d.seed}`);
  const [p, q] = [r.range(0, 6), r.range(0, 6)];
  const pts = Array.from({ length: 40 }, (_, i): Pt => {
    const t = (i / 40) * Math.PI * 2;
    const k = 1 + 0.06 * Math.sin(t * 3 + p) + 0.05 * Math.sin(t * 5 + q);
    const box = Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))) ** 0.72;
    return [720 + ((Math.cos(t) * 590) / box) * k, 735 + ((Math.sin(t) * 560) / box) * k];
  });
  const shape = smooth(pts, true);
  const night = inks(d);
  const sheet = d.dark ? night.sheet : d.paper;
  return [
    rect(0, 0, ROOM_SIDE, ROOM_SIDE, { fill: d.back }),
    path(shape, { fill: sheet }),
    group([mesh(ROOM_SIDE, ROOM_SIDE, 104, mix(sheet, night.pen, 0.13), d.seed + 2, 0.5)], {
      clip: shape,
    }),
    path(shape, { stroke: d.hue1, width: 7 }),
    group([path(shape, { stroke: d.hue1, width: 3, opacity: 0.5 })], { x: 10, y: 14 }),
  ];
}
/** 擺在底板上、可以分開搬動的東西 */
export const ROOM_PARTS: readonly RoomPart[] = [
  {
    name: '標題',
    x: 430,
    y: 150,
    w: 864,
    h: 264,
    items: ({ d }) => [
      title(d, d.title, 0, 176, 140, 800, inks(d).pen, 'start'),
      script(d.script, 330, 78, 130, 480, d.hue1, -7, 'start'),
    ],
  },
  {
    name: '入場券',
    x: 120,
    y: 230,
    w: 312,
    h: 696,
    items: (env) => [
      group(ticket({ ...env, k: (env.k * 312) / 760, d: { ...env.d, ...pickTicket(env.d) } }), {
        scale: 312 / 760,
      }),
    ],
  },
  {
    name: '唱片',
    x: 446,
    y: 560,
    w: 504,
    h: 408,
    items: (env) => [
      group(
        recordCard({
          ...env,
          k: (env.k * 504) / 1400,
          d: {
            ...env.d,
            title: '房規',
            script: 'House Rule',
            body: TEXTS.record.body,
            small: 'SIDE A',
            art: env.d.art === 'image' ? 'bloom' : env.d.art,
          },
        }),
        { scale: 504 / 1400 },
      ),
    ],
  },
  {
    name: '選單',
    x: 990,
    y: 440,
    w: 360,
    h: 432,
    items: ({ d }) => {
      const list = lines(d.body, 6);
      const step = Math.min(92, 400 / Math.max(1, list.length));
      return list.flatMap((t, i) => [
        twinkle(28, 50 + i * step, 22, d.hue1),
        title(d, t, 72, 50 + i * step, 52, 270, inks(d).pen, 'start'),
      ]);
    },
  },
  {
    name: '播放列',
    x: 210,
    y: 1020,
    w: 792,
    h: 216,
    items: (env) => [
      group(
        player({
          ...env,
          k: (env.k * 792) / 1600,
          d: {
            ...env.d,
            title: env.d.small,
            script: 'Now Playing',
            small: '第一幕',
            body: '1:24／3:45',
            dark: !env.d.dark,
            art: env.d.art === 'image' ? 'bloom' : env.d.art,
          },
        }),
        { scale: 792 / 1600 },
      ),
    ],
  },
  {
    name: '花',
    x: 1010,
    y: 800,
    w: 384,
    h: 528,
    items: (env) => [
      bloom(
        env,
        { shape: 'bouquet', amount: 40 },
        { x: 0, y: 0, w: 384, h: 528, turn: 12, seed: 11 },
      ),
    ],
  },
  {
    name: '角落的花',
    x: 40,
    y: 40,
    w: 360,
    h: 360,
    items: (env) => [
      bloom(
        env,
        { shape: 'corner', bow: false, amount: 45, seed: env.d.seed + 5 },
        { x: 0, y: 0, w: 360, h: 360, seed: 5 },
      ),
    ],
  },
];
const pickTicket = (d: DrawnDoc): Partial<DrawnDoc> => ({
  title: d.small,
  script: 'Welcome',
  body: '入場券',
  small: d.title,
  dark: true,
});
const room = (env: Env): Shape[] => [
  ...roomBoard(env),
  ...ROOM_PARTS.map((p) => group(p.items(env), { x: p.x, y: p.y })),
];

export const LAYOUT_DRAW: LayoutTable = {
  ticket,
  record: recordCard,
  player,
  number,
  stamp,
  badge,
  frame: portrait,
  mesh: meshCard,
  room,
};

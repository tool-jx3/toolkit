import { PICTURE_FONT, type Picture, type Shape, wrapEstimated } from '@/core/vector';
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
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import { type Page, type PageDoc, SIDES } from './model';
import { type Duel, type Kind, type PageOdds, percent, type Side, type Step } from './rules';
import { KIND_LABEL, rangeText, stepText, whoOf } from './strings';

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
export const W = 1280;
export const H = 720;
const MID = W / 2;
const INK = '#f3efe4';
const at = { family: PICTURE_FONT, fill: INK };
const bold = { ...at, weight: 900 };
const mid = { ...bold, anchor: 'middle' as const };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (v: number) => 1 - (1 - clamp(v)) ** 3;
export const KIND_COLOR: Record<Kind, string> = {
  slash: '#d2483c',
  pierce: '#d9992b',
  blunt: '#a5673f',
  block: '#3f83c0',
  evade: '#3da285',
};
/** 骰子的種類圖示（中心 0,0，約 40 × 40） */
const GLYPH: Record<Kind, Shape[]> = {
  slash: [
    path('M-17 13Q8 10 16 -17Q21 14 -17 13Z', { fill: '#ffffff' }),
    line(-14, -3, -3, -14, { stroke: '#ffffff', width: 4, cap: 'round' }),
  ],
  pierce: [
    path('M17 -17L-3 -11L3 -5L-16 14L-14 16L5 -3L11 3Z', {
      fill: '#ffffff',
      stroke: '#ffffff',
      width: 2,
      join: 'round',
    }),
  ],
  blunt: [
    path('M-14 -13H10V3H-14Z', { fill: '#ffffff' }),
    rect(-6, 3, 8, 16, { fill: '#ffffff' }),
    path('M13 -14L18 -17M14 -5H20M13 4L18 7', { stroke: '#ffffff', width: 3, cap: 'round' }),
  ],
  block: [path('M0 -18L15 -12V1Q15 13 0 19Q-15 13 -15 1V-12Z', { fill: '#ffffff' })],
  evade: [
    path('M-13 -13L-1 0L-13 13M3 -13L15 0L3 13', {
      stroke: '#ffffff',
      width: 6,
      cap: 'round',
      join: 'round',
    }),
  ],
};
const badge = (k: Kind, x: number, y: number, size: number, dim = false): Shape => ({
  type: 'group',
  x,
  y,
  scale: size / 60,
  opacity: dim ? 0.32 : 1,
  items: [
    path(polygon(star(0, 0, 34, 6)), {
      fill: mix(KIND_COLOR[k], '#000000', 0.35),
      stroke: mix(KIND_COLOR[k], '#ffffff', 0.45),
      width: 3,
      join: 'round',
    }),
    path(polygon(star(0, 0, 27, 6)), { fill: KIND_COLOR[k] }),
    { type: 'group', scale: 0.82, items: GLYPH[k] },
  ],
});

/* ---------- 書頁 ---------- */
export const PAGE_W = 480;
export const PAGE_H = 720;
/** used：已經用掉的骰子變暗；now：正在用的那顆 */
export function pageShapes(d: PageDoc, s: Side, images: Images, now = -1, used = 0): Shape[] {
  const p: Page = d[s];
  const im = p.image && images.get(p.image.id);
  const c = p.color;
  const [ix, iy, iw, ih] = [26, 88, PAGE_W - 52, 214];
  const name = p.name.trim() || '沒有名字';
  const items: Shape[] = [
    rect(0, 0, PAGE_W, PAGE_H, {
      fill: linear(
        0,
        0,
        PAGE_W,
        PAGE_H,
        [0, mix(c, '#ffffff', 0.4)],
        [0.5, c],
        [1, mix(c, '#000000', 0.45)],
      ),
      radius: 18,
    }),
    rect(8, 8, PAGE_W - 16, PAGE_H - 16, { fill: '#17171b', radius: 12 }),
    rect(8, 8, PAGE_W - 16, PAGE_H - 16, {
      fill: linear(
        0,
        0,
        0,
        PAGE_H,
        [0, alpha(c, 0.32)],
        [0.5, alpha(c, 0.04)],
        [1, alpha(c, 0.14)],
      ),
      radius: 12,
    }),
    {
      type: 'group',
      clip: `M${ix} ${iy}h${iw}v${ih}h${-iw}Z`,
      items: im
        ? [coverImage({ source: im, width: im.width, height: im.height }, ix, iy, iw, ih)]
        : [
            rect(ix, iy, iw, ih, {
              fill: linear(ix, iy, ix + iw, iy + ih, [0, mix(c, '#17171b', 0.45)], [1, '#121216']),
            }),
            path(
              Array.from(
                { length: 9 },
                (_, i) => `M${ix + i * 60 - 40} ${iy + ih}L${ix + i * 60 + 70} ${iy}`,
              ).join(''),
              { stroke: alpha(c, 0.28), width: 10 },
            ),
            circle(PAGE_W / 2, iy + ih / 2, 104, {
              fill: radial(PAGE_W / 2, iy + ih / 2, 104, [0, alpha(c, 0.7)], [1, alpha(c, 0)]),
            }),
            emblem(p.emblem, PAGE_W / 2, iy + ih / 2, 164, { fill: mix(c, '#fff6e2', 0.55) }),
          ],
    },
    rect(ix, iy, iw, ih, { stroke: mix(c, '#ffffff', 0.3), width: 3 }),
    /* 費用：書籤 */
    path('M30 0H92V72L61 56L30 72Z', {
      fill: mix(c, '#000000', 0.15),
      stroke: mix(c, '#ffffff', 0.5),
      width: 3,
      join: 'round',
    }),
    text(String(p.cost), 61, 32, 42, mid),
    text(name, 112, 48, fitSize(name, 34, PAGE_W - 140), bold),
  ];
  const rank = p.rank.trim();
  if (rank) {
    const w = 26 + rank.length * 20;
    items.push(
      rect(PAGE_W - 26 - w, iy + ih - 34, w, 34, { fill: '#0d0d10d8' }),
      text(rank, PAGE_W - 26 - w / 2, iy + ih - 17, 19, {
        ...mid,
        weight: 700,
        fill: mix(c, '#ffffff', 0.5),
      }),
    );
  }
  let y = iy + ih + 14;
  const rows = p.text.trim() ? wrapEstimated(p.text.trim(), 20, iw - 8).slice(0, 3) : [];
  for (const r of rows) {
    items.push(text(r, ix + 4, y + 16, 20, { ...at, fill: '#dcd6c6' }));
    y += 28;
  }
  if (rows.length) {
    y += 8;
    items.push(line(ix, y, ix + iw, y, { stroke: alpha(c, 0.7), width: 2 }));
    y += 8;
  }
  const n = p.dice.length;
  const step = Math.min(92, (PAGE_H - 24 - y) / Math.max(1, n));
  p.dice.forEach((x, i) => {
    const cy = y + step * (i + 0.5);
    const gone = i < used && i !== now;
    const note = x.note.trim();
    const lines = note ? wrapEstimated(note, 18, iw - 214).slice(0, step > 62 ? 3 : 2) : [];
    if (i === now)
      items.push(
        rect(ix - 8, cy - step / 2 + 3, iw + 16, step - 6, {
          fill: alpha(KIND_COLOR[x.kind], 0.35),
          stroke: mix(KIND_COLOR[x.kind], '#ffffff', 0.3),
          width: 3,
          radius: 10,
        }),
      );
    items.push(badge(x.kind, ix + 30, cy, Math.min(56, step - 8), gone), {
      type: 'group',
      opacity: gone ? 0.32 : 1,
      items: [
        text(rangeText(x), ix + 72, cy, 32, {
          ...bold,
          fill: mix(KIND_COLOR[x.kind], '#ffffff', 0.55),
        }),
        ...(lines.length
          ? lines.map((l, k) =>
              text(l, ix + 204, cy + (k - (lines.length - 1) / 2) * 23, 18, {
                ...at,
                fill: '#dcd6c6',
              }),
            )
          : [text(KIND_LABEL[x.kind], ix + 204, cy, 20, { ...at, fill: '#a7a296' })]),
      ],
    });
  });
  if (!n) items.push(text('沒有骰子', PAGE_W / 2, y + 40, 24, { ...mid, fill: '#a7a296' }));
  return items;
}
export const pagePicture = (d: PageDoc, s: Side, images: Images): Picture => ({
  width: PAGE_W,
  height: PAGE_H,
  items: pageShapes(d, s, images),
});

/* ---------- 動畫 ---------- */
const INTRO = 0.9;
const ROLL = 0.55;
const SHOW = 0.95;
const END = 2.4;
export const duelSeconds = (r: Duel): number => INTRO + r.steps.length * (ROLL + SHOW) + END;
export function duelPicture(d: PageDoc, r: Duel, images: Images, t: number): Picture {
  const span = ROLL + SHOW;
  const k = Math.floor((t - INTRO) / span);
  const over = t >= INTRO + r.steps.length * span;
  const step: Step | undefined = t >= INTRO && !over ? r.steps[k] : undefined;
  const local = step ? t - INTRO - k * span : 0;
  const landed = local >= ROLL;
  const finished = over ? r.steps.length : Math.max(0, k) + (step && landed ? 1 : 0);
  const gone = r.steps.slice(0, finished);
  const hurt = (s: Side) => gone.reduce((v, x) => v + x.hit.hurt[s], 0);
  const push = (s: Side) => gone.reduce((v, x) => v + x.hit.push[s], 0);
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#0f0f13' }),
    ...SIDES.map((s) =>
      rect(s === 'a' ? 0 : MID, 0, MID, H, {
        fill: linear(
          s === 'a' ? 0 : W,
          0,
          MID,
          0,
          [0, mix(d[s].color, '#0f0f13', 0.45)],
          [1, '#0f0f13'],
        ),
      }),
    ),
  ];
  const r0 = createRandom('page-dust');
  for (let i = 0; i < 26; i++) {
    const x = r0.range(0, W);
    const y = (r0.range(0, H) + t * r0.range(-26, -8) + H * 4) % H;
    const a = r0.range(0, 360) + t * 20;
    items.push({
      type: 'group',
      x,
      y,
      rotate: a,
      opacity: 0.16,
      items: [rect(-9, -13, 18, 26, { fill: '#e9dfc6' })],
    });
  }
  for (const s of SIDES) {
    const left = s === 'a';
    const enter = out(t / 0.7);
    const index = step ? (left ? step.i : step.j) : -1;
    /* 用掉的：走過的步驟裡最大的那顆（留著的不算） */
    const used = gone.reduce((v, x) => {
      const i = left ? x.i : x.j;
      return i >= 0 && x.hit.keep !== s ? Math.max(v, i + 1) : v;
    }, 0);
    const hit = step && landed && step.hit.hurt[s] ? 1 - clamp((local - ROLL) / 0.4) : 0;
    const scale = 0.86;
    const x = left ? 28 - (1 - enter) * 500 : W - 28 - PAGE_W * scale + (1 - enter) * 500;
    items.push({
      type: 'group',
      x: x + Math.sin(t * 80) * 10 * hit,
      y: 22,
      scale,
      items: [
        ...pageShapes(d, s, images, index, over ? 99 : used),
        ...(hit
          ? [rect(0, 0, PAGE_W, PAGE_H, { fill: '#ff3b2e', opacity: hit * 0.4, radius: 18 })]
          : []),
      ],
    });
    const cx = left ? 28 + (PAGE_W * scale) / 2 : W - 28 - (PAGE_W * scale) / 2;
    const who = whoOf(d, s);
    items.push(text(who, cx, 676, fitSize(who, 30, 380), mid));
  }
  /* 中間：這一步的兩顆骰子 */
  if (step) {
    for (const s of SIDES) {
      const left = s === 'a';
      const x = MID + (left ? -92 : 92);
      const die = d[s].dice[left ? step.i : step.j];
      if (!die) {
        items.push(text('—', x, 300, 60, { ...mid, fill: '#76736b' }));
        continue;
      }
      const real = left ? step.x : step.y;
      const [lo, hi] = [Math.min(die.min, die.max), Math.max(die.min, die.max)];
      const spin = lo + ((Math.floor(t * 26) * 7 + (left ? 0 : 3)) % (hi - lo + 1));
      const lost =
        landed && step.hit.winner !== s && step.hit.winner !== null && step.hit.winner !== 'tie';
      const won = landed && step.hit.winner === s;
      const pop = won ? 1 + (1 - clamp((local - ROLL) / 0.35)) * 0.35 : 1;
      const lunge = landed ? 0 : -(1 - local / ROLL) * 26;
      const c = KIND_COLOR[die.kind];
      items.push({
        type: 'group',
        x: x + (left ? lunge : -lunge),
        y: 300,
        scale: pop,
        opacity: lost ? 0.45 : 1,
        items: [
          path(polygon(star(0, 0, 84, 6)), {
            fill: mix(c, '#000000', 0.45),
            stroke: mix(c, '#ffffff', 0.5),
            width: 6,
            join: 'round',
          }),
          text(String(landed ? real : spin), 0, 2, 74, { ...mid, stroke: '#0c0c0f', width: 10 }),
          text(String(landed ? real : spin), 0, 2, 74, mid),
        ],
      });
      items.push(badge(die.kind, x, 180, 58, lost));
    }
    if (landed) {
      const q = clamp((local - ROLL) / 0.3);
      if (q < 1)
        items.push({
          type: 'group',
          x: MID,
          y: 300,
          scale: 0.5 + q,
          opacity: 1 - q,
          items: [path(polygon(star(0, 0, 120, 8, 0.25, 10)), { fill: '#fff1c4' })],
        });
      const say = stepText(d, step);
      const rows = wrapEstimated(say, 25, 360).slice(0, 3);
      rows.forEach((l, i) => {
        items.push(text(l, MID, 430 + i * 36, 25, { ...mid, opacity: q }));
      });
    }
    items.push(text(`第 ${k + 1} 回`, MID, 88, 28, { ...mid, fill: '#cbbf9f' }));
  } else if (!over) items.push(text('對', MID, 300, 90, { ...mid, opacity: out((t - 0.3) / 0.4) }));
  /* 傷害的總計 */
  const tally = (s: Side, y: number) => {
    const x = MID + (s === 'a' ? -92 : 92);
    return [
      text(`${hurt(s)}`, x, y, 50, { ...mid, fill: hurt(s) ? '#ff7a68' : '#8d897f' }),
      text(`震退 ${push(s)}`, x, y + 42, 21, {
        ...mid,
        weight: 700,
        fill: push(s) ? '#8fc3f0' : '#8d897f',
      }),
    ];
  };
  items.push(
    text('受到的傷害', MID, 556, 22, { ...mid, weight: 700, fill: '#b8b2a4' }),
    ...tally('a', 600),
    ...tally('b', 600),
  );
  if (over) {
    const q = out((t - INTRO - r.steps.length * span) / 0.4);
    const w = r.winner;
    const say = w ? `${whoOf(d, w)}打得比較多` : '兩邊一樣';
    items.push({
      type: 'group',
      opacity: q,
      items: [
        rect(0, 262, W, 104, {
          fill: linear(
            0,
            0,
            W,
            0,
            [0, '#00000000'],
            [0.3, '#000000e8'],
            [0.7, '#000000e8'],
            [1, '#00000000'],
          ),
        }),
        rect(MID - 300, 262, 600, 4, { fill: w ? d[w].color : '#8d897f' }),
        rect(MID - 300, 362, 600, 4, { fill: w ? d[w].color : '#8d897f' }),
        text(say, MID, 314, fitSize(say, 50, 640), mid),
      ],
    });
  }
  return { width: W, height: H, items };
}
export const duelClip = (d: PageDoc, r: Duel, images: Images) => ({
  width: W,
  height: H,
  duration: Math.round((duelSeconds(r) / d.pace) * 100) / 100,
  loop: false,
  frame: (t: number) => duelPicture(d, r, images, t * d.pace),
});

/* ---------- 勝負表 ---------- */
export function oddsPicture(d: PageDoc, o: PageOdds): Picture {
  const [ink, soft, rule] = ['#25231f', '#66615a', '#d9d2c2'];
  const p = { family: PICTURE_FONT, fill: ink };
  const items: Shape[] = [];
  const title = d.title.trim();
  if (title)
    items.push(
      text(title, MID, 52, fitSize(title, 36, 1100), { ...p, weight: 900, anchor: 'middle' }),
    );
  for (const s of SIDES) {
    const left = s === 'a';
    const x = left ? 60 : W - 60;
    const anchor = left ? ('start' as const) : ('end' as const);
    const page = `「${d[s].name.trim() || '沒有名字'}」`;
    const deal = left ? o.hurt.b : o.hurt.a;
    const shove = left ? o.push.b : o.push.a;
    items.push(
      text(whoOf(d, s), x, 106, fitSize(whoOf(d, s), 30, 500), { ...p, weight: 900, anchor }),
      text(page, x, 142, fitSize(page, 23, 500), { ...p, fill: soft, anchor }),
      text(percent(left ? o.a : o.b), x, 200, 62, { ...p, weight: 900, anchor }),
      text(
        `平均打出 ${Math.round(deal * 10) / 10} 點傷害、${Math.round(shove * 10) / 10} 點震退`,
        x,
        322,
        22,
        { ...p, anchor },
      ),
    );
  }
  items.push(text('打出的傷害比較多的機率', MID, 212, 21, { ...p, fill: soft, anchor: 'middle' }));
  const bar = W - 120;
  let x = 60;
  for (const [v, c] of [
    [o.a, d.a.color],
    [o.even, '#b3aea3'],
    [o.b, d.b.color],
  ] as const) {
    if (v > 0) items.push(rect(x, 246, v * bar, 36, { fill: c }));
    x += v * bar;
  }
  items.push(rect(60, 246, bar, 36, { stroke: ink, width: 2 }));
  if (o.even > 0.06)
    items.push(
      text(
        `一樣 ${percent(o.even)}`,
        60 + (o.a + o.even / 2) * bar,
        264,
        fitSize(`一樣 ${percent(o.even)}`, 19, o.even * bar - 8),
        { ...p, anchor: 'middle' },
      ),
    );
  let y = 374;
  items.push(
    text('骰子對骰子', 60, y, 24, { ...p, weight: 900 }),
    text('會輪到', 640, y, 19, { ...p, fill: soft, anchor: 'end' }),
    text('左邊贏　／　平手　／　右邊贏', W - 60, y, 19, { ...p, fill: soft, anchor: 'end' }),
  );
  y += 40;
  const list = [...o.pairs]
    .filter((v) => v.reach > 0.005)
    .sort((m, n) => m.i + m.j - n.i - n.j || m.i - n.i);
  if (!list.length) items.push(text('有一邊沒有骰子。', 60, y, 22, p));
  for (const v of list) {
    const [m, n] = [d.a.dice[v.i]!, d.b.dice[v.j]!];
    items.push(
      badge(m.kind, 80, y, 34),
      text(`${KIND_LABEL[m.kind]} ${rangeText(m)}`, 108, y, 22, { ...p, weight: 700 }),
      text('對', 290, y, 19, { ...p, fill: soft, anchor: 'middle' }),
      badge(n.kind, 336, y, 34),
      text(`${KIND_LABEL[n.kind]} ${rangeText(n)}`, 364, y, 22, { ...p, weight: 700 }),
      text(percent(v.reach), 640, y, 21, { ...p, anchor: 'end' }),
    );
    let bx = 680;
    const w = W - 60 - bx;
    for (const [q, c, dark] of [
      [v.a, d.a.color, true],
      [v.tie, '#cfcabd', false],
      [v.b, d.b.color, true],
    ] as const) {
      const bw = q * w;
      if (bw > 0) {
        items.push(rect(bx, y - 15, bw, 30, { fill: c }));
        if (bw > 44)
          items.push(
            text(percent(q), bx + bw / 2, y, fitSize(percent(q), 18, bw - 8), {
              ...p,
              weight: 700,
              anchor: 'middle',
              fill: dark ? '#ffffff' : ink,
              ...(dark ? { stroke: '#00000088', width: 3 } : {}),
            }),
          );
      }
      bx += bw;
    }
    items.push(line(60, y + 23, W - 60, y + 23, { stroke: rule, width: 1.5 }));
    y += 46;
  }
  return { width: W, height: Math.max(560, Math.round(y + 10)), background: '#f8f4ea', items };
}

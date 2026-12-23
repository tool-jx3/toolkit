import { PICTURE_FONT, type Picture, type Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  text as middleText,
  mix,
  path,
  polygon,
  radial,
  rect,
  star,
} from '@/core/vector/kit';
import { type ClashDoc, SIDES } from './model';
import {
  type Clash,
  type ClashOdds,
  headsChance,
  percent,
  powerOf,
  type Round,
  type Side,
} from './rules';
import { SIDE_LABEL } from './strings';

/** y 是字的底線（`text` 的 y 是字的中線） */
const text: typeof middleText = (t, x, y, size, p) => middleText(t, x, y - size * 0.36, size, p);

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
export const W = 1280;
export const H = 720;
const MID = W / 2;
const COIN = 27;
const COIN_Y = 494;
const INK = '#f6f2e8';
const bold = { weight: 900, family: PICTURE_FONT, anchor: 'middle' as const };

/* ---------- 時間表 ---------- */
const INTRO = 0.9;
const STEP = 0.14;
const FLIP = 0.26;
const HIT = 0.55;
const REST = 0.4;
const BLOW = 0.32;
const END = 2.4;
interface Beat {
  round: Round;
  at: number;
  /** 硬幣都翻完的時間 */
  settle: number;
  end: number;
}
export interface Show {
  clash: Clash;
  beats: Beat[];
  /** 勝負出來的時間 */
  won: number;
  hits: number[];
  duration: number;
}
/** 平手太多次時不演平手的 */
export function schedule(clash: Clash, attack: boolean): Show {
  const list =
    clash.rounds.length > 14
      ? clash.rounds.filter((r) => r.winner !== 'tie').slice(-19)
      : clash.rounds;
  let t = INTRO;
  const beats = list.map((round) => {
    const n = Math.max(round.a.coins.length, round.b.coins.length);
    const settle = t + (n - 1) * STEP + FLIP;
    const b = { round, at: t, settle, end: settle + HIT + REST };
    t = b.end;
    return b;
  });
  const hits = attack && clash.winner ? clash.hits : [];
  return { clash, beats, won: t, hits, duration: t + hits.length * BLOW + END };
}

/* ---------- 零件 ---------- */
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (v: number) => 1 - (1 - clamp(v)) ** 3;
/** 從中間往外數第幾枚；最後一枚在最中間，輸了先碎 */
const coinX = (side: Side, i: number, total: number, k: number) => {
  const d = (46 + (total - 1 - i) * 58) * k;
  return side === 'a' ? MID - d : MID + d;
};
function coin(
  x: number,
  y: number,
  face: 'heads' | 'tails' | 'idle',
  id: ClashDoc['a']['emblem'],
  k: number,
) {
  const gold = face === 'heads';
  const [hi, mid, low] = gold
    ? ['#fff0b8', '#e9b43c', '#8a5a12']
    : ['#8b919c', '#4b505a', '#1f2228'];
  const items: Shape[] = [
    circle(0, 0, COIN, { fill: low }),
    circle(0, 0, COIN - 3, {
      fill: linear(-COIN, -COIN, COIN, COIN, [0, hi!], [0.5, mid!], [1, low!]),
    }),
    circle(0, 0, COIN - 8, { stroke: gold ? '#8a5a12' : '#23262c', width: 1.6 }),
  ];
  if (gold) items.push(emblem(id, 0, 0, 30, { fill: '#6b430a' }));
  else items.push(line(-8, 0, 8, 0, { stroke: '#23262c', width: 4, cap: 'round' }));
  if (gold)
    items.unshift(
      circle(0, 0, COIN * 2, {
        fill: radial(0, 0, COIN * 2, [0, '#ffd76a88'], [1, '#ffd76a00']),
      }),
    );
  return (stretch: number): Shape => ({ type: 'group', x, y, scale: k, stretch, items });
}
/** 碎掉：六片往外飛 */
function shards(x: number, y: number, p: number, gold: boolean, k: number): Shape[] {
  const r = createRandom(`shard-${Math.round(x)}`);
  return Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const b = a + (Math.PI * 2) / 7;
    const go = out(p) * (50 + r.next() * 60);
    const m = (a + b) / 2;
    return {
      type: 'group',
      x: x + Math.cos(m) * go,
      y: y + Math.sin(m) * go + p * p * 70,
      rotate: p * (r.next() * 400 - 200),
      scale: k,
      opacity: 1 - p ** 2,
      items: [
        path(
          polygon([
            [0, 0],
            [Math.cos(a) * COIN, Math.sin(a) * COIN],
            [Math.cos(m) * COIN * 1.05, Math.sin(m) * COIN * 1.05],
            [Math.cos(b) * COIN, Math.sin(b) * COIN],
          ]),
          { fill: gold ? '#e9b43c' : '#6b717c', stroke: '#17181b', width: 1.5 },
        ),
      ],
    } satisfies Shape;
  });
}
function stage(d: ClashDoc): Shape[] {
  if (d.clear) return [];
  const [a, b] = SIDES.map((s) => mix('#0c0d12', d[s].color, 0.34)) as [string, string];
  return [
    rect(0, 0, W, H, { fill: '#0c0d12' }),
    path(
      polygon([
        [0, 0],
        [MID + 70, 0],
        [MID - 70, H],
        [0, H],
      ]),
      {
        fill: linear(0, 0, MID, H, [0, a], [1, '#101117']),
      },
    ),
    path(
      polygon([
        [MID + 70, 0],
        [W, 0],
        [W, H],
        [MID - 70, H],
      ]),
      {
        fill: linear(W, 0, MID, H, [0, b], [1, '#101117']),
      },
    ),
    line(MID + 70, 0, MID - 70, H, { stroke: alpha(INK, 0.35), width: 3 }),
  ];
}
/** 立繪（沒有圖時是大紋樣）；輸了變暗 */
function figure(d: ClashDoc, s: Side, images: Images, enter: number, lost: number): Shape[] {
  const c = d[s];
  const dir = s === 'a' ? -1 : 1;
  const cx = MID + dir * 400;
  const shift = dir * (1 - out(enter)) * 260;
  const im = c.image && images.get(c.image.id);
  const items: Shape[] = [];
  if (im) {
    const k = Math.min(620 / im.height, 470 / im.width);
    const [w, h] = [im.width * k, im.height * k];
    items.push({ type: 'image', source: im, x: cx - w / 2, y: H - h, w, h });
  } else
    items.push(
      circle(cx, 250, 190, {
        fill: radial(cx, 250, 190, [0, alpha(c.color, 0.42)], [1, alpha(c.color, 0)]),
      }),
      emblem(c.emblem, cx, 240, 290, { fill: mix(c.color, '#14161b', 0.25) }),
    );
  return [{ type: 'group', x: shift, opacity: clamp(enter * 1.5) * (1 - lost * 0.65), items }];
}
function plates(d: ClashDoc): Shape[] {
  return SIDES.flatMap((s) => {
    const c = d[s];
    const left = s === 'a';
    const x = left ? 48 : W - 48;
    const anchor = left ? ('start' as const) : ('end' as const);
    const name = c.name.trim() || SIDE_LABEL[s];
    const skill = c.skill.trim();
    const sign = c.sanity > 0 ? '+' : '';
    const sum = `基礎 ${c.base}　硬幣 ${c.op}${c.coin}　理智 ${sign}${c.sanity}`;
    return [
      rect(left ? 0 : MID + 40, 560, MID - 40, 160, {
        fill: linear(
          left ? 0 : W,
          0,
          left ? MID - 40 : MID + 40,
          0,
          [0, '#000000c8'],
          [1, '#00000000'],
        ),
      }),
      rect(left ? 0 : W - 10, 560, 10, 160, { fill: c.color }),
      text(name, x, 604, fitSize(name, 38, 520), { ...bold, anchor, fill: INK }),
      text(skill, x, 641, fitSize(skill, 25, 520), {
        ...bold,
        weight: 700,
        anchor,
        fill: mix(c.color, '#ffffff', 0.45),
      }),
      text(sum, x, 674, 20, { family: PICTURE_FONT, anchor, fill: '#d5d3cc' }),
    ];
  });
}
/** 威力的大數字 */
function score(d: ClashDoc, s: Side, value: number, pop: number, dim: number): Shape {
  const x = s === 'a' ? MID - 170 : MID + 170;
  const t = String(value);
  const at = { ...bold, fill: mix(INK, d[s].color, 0.12) };
  return {
    type: 'group',
    x,
    y: 318,
    scale: 1 + pop * 0.32,
    opacity: 1 - dim * 0.7,
    items: [
      text(t, 0, 50, 150, {
        ...bold,
        stroke: '#0b0c10',
        width: 16,
        fill: '#0b0c10',
        join: 'round',
      }),
      text(t, 0, 50, 150, at),
    ],
  };
}
const banner = (t: string, color: string, p: number): Shape[] => [
  {
    type: 'group',
    opacity: clamp(p * 4),
    items: [
      rect(0, 80, W, 104, {
        fill: linear(0, 0, W, 0, [0, '#00000000'], [0.5, '#000000d8'], [1, '#00000000']),
      }),
      rect(MID - 260, 80, 520, 4, { fill: color }),
      rect(MID - 260, 180, 520, 4, { fill: color }),
      text(t, MID, 152, fitSize(t, 58, 900), { ...bold, fill: INK }),
    ],
  },
];

/** 第 t 秒的畫面 */
export function clashPicture(d: ClashDoc, show: Show, images: Images, t: number): Picture {
  const { beats, won, hits, clash } = show;
  const over = t >= won;
  const beat = over ? undefined : beats.find((b) => t < b.end);
  const last = beats[beats.length - 1];
  const now = beat ?? last;
  const after = over ? t - won : -1;
  const loser = clash.winner ? (clash.winner === 'a' ? 'b' : 'a') : null;
  const blow = hits.length && over ? Math.min(hits.length, Math.floor(after / BLOW)) : 0;
  const striking = over && after < hits.length * BLOW;
  const items: Shape[] = [...stage(d)];
  for (const s of SIDES) {
    const lost = over && s === loser ? clamp(after / 0.4) : 0;
    const shake =
      striking && s === loser ? Math.sin(after * 60) * 9 * (1 - (after % BLOW) / BLOW) : 0;
    items.push({ type: 'group', x: shake, items: figure(d, s, images, t / 0.6, lost) });
  }
  items.push(...plates(d));
  if (now && t >= INTRO * 0.6) {
    const hit = beat ? clamp((t - beat.settle) / HIT) : 1;
    const landed = !beat || t >= beat.settle;
    /* 硬幣少的時候畫大一點 */
    const k = Math.min(1.5, Math.max(1, 9.6 / Math.max(d.a.coins, d.b.coins)));
    for (const s of SIDES) {
      const c = d[s];
      const cast = now.round[s];
      const lostNow = now.round.winner !== 'tie' && now.round.winner !== s;
      let heads = 0;
      for (let i = 0; i < c.coins; i++) {
        const x = coinX(s, i, c.coins, k);
        const face = cast.coins[i];
        if (face === undefined || (over && lostNow && i === cast.coins.length - 1)) {
          items.push(
            circle(x, COIN_Y, (COIN - 6) * k, { stroke: '#ffffff30', width: 2, dash: [5, 6] }),
          );
          continue;
        }
        const p = beat ? (t - beat.at - i * STEP) / FLIP : 1;
        const up = face && p >= 0.5;
        if (face && p >= 1) heads++;
        if (landed && lostNow && i === cast.coins.length - 1 && hit > 0.25) {
          items.push(...shards(x, COIN_Y, clamp((hit - 0.25) / 0.75), !!face, k));
          continue;
        }
        const lift = p > 0 && p < 1 ? Math.sin(p * Math.PI) * 46 : 0;
        const squash = p > 0 && p < 1 ? Math.max(0.06, Math.abs(Math.cos(p * Math.PI * 3))) : 1;
        const kind = p < 0.5 ? 'idle' : up ? 'heads' : 'tails';
        items.push(coin(x, COIN_Y - lift, kind, c.emblem, k)(squash));
      }
      if (!over && beat && t >= beat.at) {
        const pop = landed ? (lostNow || now.round.winner === 'tie' ? 0 : 1 - hit) : 0;
        items.push(score(d, s, powerOf(c, heads), pop, landed && lostNow ? clamp(hit * 2) : 0));
      }
    }
    if (beat && landed) {
      const tie = beat.round.winner === 'tie';
      const flash = Math.sin(clamp(hit * 1.4) * Math.PI);
      if (flash > 0.01)
        items.push({
          type: 'group',
          x: MID,
          y: 318,
          scale: 0.4 + hit * 1.2,
          opacity: flash,
          items: [
            path(polygon(star(0, 0, 110, 9, 0.24, 12)), { fill: tie ? '#cfd3da' : '#ffe08a' }),
            circle(0, 0, 30, { fill: '#ffffff' }),
          ],
        });
      if (tie)
        items.push(text('平手', MID, 240, 40, { ...bold, fill: INK, opacity: clamp(hit * 3) }));
    }
    if (beat && t >= beat.at) {
      const n = clash.rounds.indexOf(beat.round) + 1;
      items.push(
        rect(MID - 90, 32, 180, 48, { fill: '#0b0c10cc', radius: 24 }),
        text(`第 ${n} 回合`, MID, 66, 28, { ...bold, weight: 700, fill: '#e9e5da' }),
      );
    }
  }
  if (over && last) {
    const w = clash.winner;
    const name = w ? d[w].name.trim() || SIDE_LABEL[w] : '';
    items.push(
      ...banner(w ? `${name}　拼點勝利` : '分不出勝負', w ? d[w].color : '#9aa0aa', after),
    );
    if (w && hits.length) {
      const x = loser === 'a' ? MID - 330 : MID + 330;
      const sum = hits.slice(0, striking ? blow + 1 : hits.length).reduce((p, q) => p + q, 0);
      const pop = striking ? 1 - (after % BLOW) / BLOW : 0;
      items.push({
        type: 'group',
        x,
        y: 300,
        scale: 1 + pop * 0.4,
        items: [
          path(polygon(star(0, 0, 130, 11, 0.66, pop * 20)), { fill: '#b3202cdd' }),
          text(String(sum), 0, 28, fitSize(String(sum), 84, 150), { ...bold, fill: '#fff6e0' }),
        ],
      });
    }
  }
  return { width: W, height: H, items };
}
export const clashClip = (d: ClashDoc, show: Show, images: Images) => ({
  width: W,
  height: H,
  duration: Math.round((show.duration / d.pace) * 100) / 100,
  loop: false,
  frame: (t: number) => clashPicture(d, show, images, t * d.pace),
});

/* ---------- 勝率表 ---------- */
export function oddsPicture(d: ClashDoc, o: ClashOdds): Picture {
  const [bg, ink, soft, rule] = ['#f7f3e9', '#1f2127', '#5d5f66', '#d8d1c0'];
  const color = { a: d.a.color, b: d.b.color };
  const name = (s: Side) => d[s].name.trim() || SIDE_LABEL[s];
  const at = { family: PICTURE_FONT, fill: ink };
  const items: Shape[] = [];
  const title = d.title.trim();
  if (title) items.push(text(title, MID, 62, fitSize(title, 38, 1100), { ...bold, fill: ink }));
  for (const s of SIDES) {
    const left = s === 'a';
    const x = left ? 60 : W - 60;
    const anchor = left ? ('start' as const) : ('end' as const);
    const c = d[s];
    items.push(
      text(name(s), x, 124, fitSize(name(s), 32, 520), { ...at, weight: 900, anchor }),
      text(
        `${c.skill.trim() ? `${c.skill.trim()}　` : ''}${c.base}${c.op}${c.coin} × ${c.coins} 枚　正面 ${percent(headsChance(c.sanity))}`,
        x,
        156,
        20,
        { ...at, fill: soft, anchor },
      ),
      text(percent(left ? o.a : o.b), x, 230, 62, { ...at, weight: 900, anchor }),
    );
  }
  /* 勝率條 */
  const bar = { x: 60, y: 252, w: W - 120, h: 34 };
  const wa = bar.w * o.a;
  const ws = bar.w * o.stuck;
  items.push(
    rect(bar.x, bar.y, bar.w, bar.h, { fill: color.b, radius: 6 }),
    rect(bar.x, bar.y, Math.max(0.01, wa + ws), bar.h, { fill: '#a9acb3', radius: 6 }),
    rect(bar.x, bar.y, Math.max(0.01, wa), bar.h, { fill: color.a, radius: 6 }),
    rect(bar.x, bar.y, bar.w, bar.h, { stroke: ink, width: 2, radius: 6 }),
  );
  if (o.stuck > 1e-9)
    items.push(
      text(`分不出勝負 ${percent(o.stuck)}`, MID, 226, 22, { ...at, fill: soft, anchor: 'middle' }),
    );
  /* 剩幾枚 */
  items.push(text('拼完剩幾枚硬幣', 60, 336, 24, { ...at, weight: 700 }));
  SIDES.forEach((s) => {
    const list = s === 'a' ? o.leftA : o.leftB;
    const x0 = s === 'a' ? 60 : MID + 20;
    const width = MID - 80;
    const gap = Math.min(84, width / Math.max(1, list.length - 1));
    const top = Math.max(0.0001, ...o.leftA, ...o.leftB);
    list.slice(1).forEach((p, i) => {
      const h = (p / top) * 108;
      const x = x0 + i * gap;
      items.push(
        rect(x, 500 - h, gap - 8, Math.max(1, h), { fill: color[s], radius: 3 }),
        text(percent(p), x + (gap - 8) / 2, 492 - h, Math.min(18, gap / 3.4), {
          ...at,
          anchor: 'middle',
        }),
        text(`${i + 1} 枚`, x + (gap - 8) / 2, 524, Math.min(19, gap / 2.8), {
          ...at,
          anchor: 'middle',
          fill: soft,
        }),
      );
    });
    items.push(line(x0, 501, x0 + width, 501, { stroke: rule, width: 2 }));
  });
  /* 三個數字 */
  const cells: [string, string][] = [
    [
      '第一回合',
      `${name('a')} ${percent(o.first.a)}　平手 ${percent(o.first.tie)}　${name('b')} ${percent(o.first.b)}`,
    ],
    ['平均回合數', o.rounds === null ? '有可能永遠平手' : `${Math.round(o.rounds * 10) / 10} 回合`],
    [
      '贏了之後平均打出',
      `${name('a')} ${Math.round(o.damageA * 10) / 10}　${name('b')} ${Math.round(o.damageB * 10) / 10}`,
    ],
  ];
  cells.forEach(([k, v], i) => {
    const y = 582 + i * 42;
    items.push(
      text(k, 60, y, 22, { ...at, fill: soft }),
      text(v, 300, y, fitSize(v, 24, W - 360), { ...at, weight: 700 }),
      line(60, y + 13, W - 60, y + 13, { stroke: rule, width: 1.5 }),
    );
  });
  return { width: W, height: H, background: bg, items };
}

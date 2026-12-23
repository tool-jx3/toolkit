import { PICTURE_FONT, type Picture, type Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  fitSize,
  line,
  linear,
  mix,
  path,
  polygon,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { Board, ChainDoc, Skill } from './model';
import { canPay, RESONATE } from './rules';
import { memberName, resonanceList, S } from './strings';

export const W = 1280;
export const H = 720;
const INK = '#f3efe6';
const SOFT = '#a9a59b';
const at = { family: PICTURE_FONT, fill: INK };
const mid = { ...at, weight: 900, anchor: 'middle' as const };
export const TILE = 138;
/** 第 i 個人、第 k 招（0 在下、1 在上）的中心 */
export function tileAt(i: number, n: number, k: number): { x: number; y: number } {
  const gap = Math.min(190, (W - 80) / Math.max(1, n));
  return { x: W / 2 + (i - (n - 1) / 2) * gap, y: k ? 170 : 358 };
}
/** 屬性的底：七種各一個形狀，不靠顏色也分得出來 */
const SHAPE = [
  polygon(star(0, 0, 66, 6)),
  polygon(star(0, 0, 66, 8)),
  'M-50 -58H50Q60 -58 60 -48V48Q60 58 50 58H-50Q-60 58 -60 48V-48Q-60 -58 -50 -58Z',
  polygon(star(0, 0, 68, 5)),
  'M-62 0A62 62 0 1 1 62 0A62 62 0 1 1 -62 0Z',
  polygon(star(0, 0, 70, 4)),
  polygon(star(0, 0, 66, 6, undefined, 0)),
];
function tile(d: ChainDoc, s: Skill | undefined, x: number, y: number, on: boolean): Shape[] {
  if (!s)
    return [
      circle(x, y, 52, { stroke: '#5a5750', width: 3, dash: [6, 8] }),
      text('沒有招', x, y, 20, { ...mid, fill: SOFT }),
    ];
  const sin = d.sins[s.sin]!;
  const c = sin.color;
  const name = s.name.trim() || '沒有名字';
  const power = s.power.trim();
  return [
    {
      type: 'group',
      x,
      y: y - 12,
      opacity: on ? 1 : 0.42,
      items: [
        ...(on
          ? [path(SHAPE[s.sin]!, { stroke: '#ffe6a3', width: 16, join: 'round' as const })]
          : []),
        path(SHAPE[s.sin]!, {
          fill: linear(-60, -60, 60, 60, [0, mix(c, '#ffffff', 0.25)], [1, mix(c, '#000000', 0.4)]),
          stroke: mix(c, '#ffffff', 0.45),
          width: 4,
          join: 'round',
        }),
        emblem(sin.emblem, 0, power ? -12 : 0, 62, { fill: alpha('#ffffff', 0.92) }),
        ...(power
          ? [
              text(power, 0, 33, fitSize(power, 25, 84), { ...mid, stroke: '#14120f', width: 6 }),
              text(power, 0, 33, fitSize(power, 25, 84), mid),
            ]
          : []),
      ],
    },
    text(name, x, y + 80, fitSize(name, 20, 150), { ...mid, weight: 700, fill: on ? INK : SOFT }),
  ];
}
export function turnPicture(d: ChainDoc, b: Board): Picture {
  const n = b.rows.length;
  const title = d.title.trim();
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, H, [0, '#221f1b'], [1, '#100f0d']) }),
    path(Array.from({ length: 22 }, (_, i) => `M${i * 64 - 80} ${H}L${i * 64 + 60} 0`).join(''), {
      stroke: '#ffffff',
      width: 1,
      opacity: 0.05,
    }),
    text(title, 44, 48, fitSize(title, 32, 800), { ...at, weight: 900 }),
    text(`第 ${d.past.length + 1} 回合`, W - 44, 48, 30, {
      ...at,
      weight: 900,
      anchor: 'end',
      fill: '#e8c56e',
    }),
  ];
  /* 串起來的線：同一種屬性連著的地方發亮 */
  b.rows.forEach((r, i) => {
    const next = b.rows[i + 1];
    if (!next) return;
    const p = tileAt(i, n, r.pick === 1 ? 1 : 0);
    const q = tileAt(i + 1, n, next.pick === 1 ? 1 : 0);
    const same = r.used && next.used && r.used.sin === next.used.sin;
    const c = same ? d.sins[r.used!.sin]!.color : '#6d685e';
    if (same)
      items.push(
        line(p.x, p.y - 12, q.x, q.y - 12, { stroke: alpha(c, 0.45), width: 34, cap: 'round' }),
      );
    items.push(
      line(p.x, p.y - 12, q.x, q.y - 12, {
        stroke: same ? mix(c, '#ffffff', 0.4) : c,
        width: same ? 10 : 6,
        cap: 'round',
      }),
    );
  });
  b.rows.forEach((r, i) => {
    for (const k of [1, 0] as const) {
      const p = tileAt(i, n, k);
      items.push(...tile(d, r.member.skills[r.hand.now[k]], p.x, p.y, r.pick === k));
    }
    const { x } = tileAt(i, n, 0);
    if (r.pick === 2)
      items.push(
        path(
          `M${x} 292L${x + 46} 310V350Q${x + 46} 392 ${x} 410Q${x - 46} 392 ${x - 46} 350V310Z`,
          { fill: '#e9e3d2', stroke: '#14120f', width: 6 },
        ),
        text(S.guard, x, 348, 26, { ...mid, fill: '#2b2822' }),
      );
    const name = memberName(r);
    items.push(
      circle(x, 484, 27, { fill: '#37332c', stroke: '#8b8474', width: 3 }),
      emblem(r.member.emblem, x, 484, 34, { fill: '#efe6cf' }),
      text(name, x, 530, fitSize(name, 22, 160), mid),
      text(`牌堆剩 ${r.hand.left}`, x, 556, 17, { ...at, anchor: 'middle', fill: SOFT }),
    );
  });
  if (!n) items.push(text('還沒有隊員', W / 2, 300, 32, mid));
  /* 共鳴 */
  items.push(
    rect(0, 584, W, H - 584, { fill: '#00000066' }),
    line(0, 584, W, 584, { stroke: '#5f5a4f', width: 2 }),
  );
  d.sins.forEach((s, i) => {
    const x = 60 + i * 94;
    const c = b.res.counts[i]!;
    const lit = c >= RESONATE;
    items.push(
      {
        type: 'group',
        x: x + 18,
        y: 634,
        scale: lit ? 0.52 : 0.42,
        opacity: c ? 1 : 0.35,
        items: [
          path(SHAPE[i]!, {
            fill: s.color,
            stroke: lit ? '#ffe6a3' : mix(s.color, '#ffffff', 0.4),
            width: lit ? 9 : 5,
            join: 'round',
          }),
          emblem(s.emblem, 0, 0, 64, { fill: '#ffffff' }),
        ],
      },
      text(s.name, x + 18, 690, fitSize(s.name, 18, 86), {
        ...at,
        anchor: 'middle',
        fill: c ? INK : SOFT,
      }),
      text(`${c}`, x + (lit ? 70 : 60), 634, lit ? 34 : 26, {
        ...mid,
        fill: lit ? '#ffe6a3' : c ? INK : SOFT,
      }),
    );
  });
  const list = resonanceList(d, b);
  const says = list.length ? list.slice(0, 2) : ['沒有共鳴'];
  says.forEach((t, i) => {
    items.push(
      text(t, W - 44, 652 + (i - (says.length - 1) / 2) * 46, fitSize(t, 32, 480), {
        ...at,
        weight: 900,
        anchor: 'end',
        fill: list.length ? '#ffe6a3' : SOFT,
      }),
    );
  });
  return { width: W, height: H, items };
}
/** 資源與大招 */
export function poolPicture(d: ChainDoc): Picture {
  const P = { family: PICTURE_FONT, fill: '#26241f' };
  const soft = '#6b665c';
  const items: Shape[] = [
    text('資源', 48, 54, 34, { ...P, weight: 900 }),
    text(`第 ${d.past.length + 1} 回合`, W - 48, 54, 26, {
      ...P,
      weight: 700,
      anchor: 'end',
      fill: soft,
    }),
  ];
  d.sins.forEach((s, i) => {
    const x = 48 + i * 170;
    items.push(
      rect(x, 90, 158, 110, {
        fill: '#ffffff',
        stroke: mix(s.color, '#ffffff', 0.4),
        width: 2,
        radius: 10,
      }),
      {
        type: 'group',
        x: x + 46,
        y: 134,
        scale: 0.52,
        items: [
          path(SHAPE[i]!, { fill: s.color }),
          emblem(s.emblem, 0, 0, 66, { fill: '#ffffff' }),
        ],
      },
      text(String(d.pool[i]), x + 112, 134, 46, { ...P, weight: 900, anchor: 'middle' }),
      text(s.name, x + 79, 182, fitSize(s.name, 19, 140), {
        ...P,
        anchor: 'middle',
        fill: mix(s.color, '#000000', 0.3),
        weight: 700,
      }),
    );
  });
  items.push(text('大招', 48, 246, 30, { ...P, weight: 900 }));
  let y = 276;
  for (const u of d.ults) {
    const ok = canPay(d.pool, u.cost);
    const name = u.name.trim() || '沒有名字';
    const who = u.who.trim();
    items.push(
      rect(48, y, W - 96, 66, {
        fill: ok ? '#fff8e2' : '#ebe8df',
        stroke: ok ? '#d8a63a' : '#d3cec1',
        width: ok ? 3 : 2,
        radius: 10,
      }),
      text(name, 72, y + 33, fitSize(name, 27, 280), {
        ...P,
        weight: 900,
        fill: ok ? P.fill : soft,
      }),
      text(who, 370, y + 33, fitSize(who, 20, 170), { ...P, fill: soft }),
      text(ok ? '可以用' : '不夠', W - 72, y + 33, 24, {
        ...P,
        weight: 900,
        anchor: 'end',
        fill: ok ? '#8a5f00' : soft,
      }),
    );
    let x = 560;
    u.cost.forEach((c, i) => {
      if (!c) return;
      const s = d.sins[i]!;
      const enough = d.pool[i]! >= c;
      items.push(
        {
          type: 'group',
          x: x + 18,
          y: y + 33,
          scale: 0.32,
          items: [
            path(SHAPE[i]!, { fill: s.color }),
            emblem(s.emblem, 0, 0, 66, { fill: '#ffffff' }),
          ],
        },
        text(`${c}`, x + 46, y + 33, 25, { ...P, weight: 900, fill: enough ? P.fill : '#b3261e' }),
      );
      x += 84;
    });
    y += 78;
  }
  if (!d.ults.length) {
    items.push(text('還沒有大招。', 48, y + 16, 22, { ...P, fill: soft }));
    y += 44;
  }
  return { width: W, height: y + 24, background: '#f4f1e8', items };
}

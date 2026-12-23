import type { Picture, Shape } from '@/core/vector';
import { circle, fitSize, line, rect, text } from '@/core/vector/kit';
import {
  type BagDoc,
  type BagItem,
  bySize,
  heldBy,
  money,
  personName,
  purseOf,
  weightOf,
  worthOf,
} from './model';
import { S } from './strings';

const COIN = ['#e0b13e', '#c3cad1', '#c17d4a', '#8fb2c9', '#a98bc2', '#9dbb83'];
/** 一人一欄的清單 */
export function bagPicture(d: BagDoc): Picture {
  const groups = [
    ...d.people.map((p, i) => ({ name: personName(d, i), list: heldBy(d, p.id), cap: p.capacity })),
    { name: S.pool, list: heldBy(d, null), cap: 0 },
  ];
  const cols = Math.min(3, groups.length);
  const CW = 380;
  const pad = 36;
  const W = Math.max(860, pad * 2 + cols * CW + (cols - 1) * 20);
  const w = (W - pad * 2 - (cols - 1) * 20) / cols;
  const ink = '#2c2a26';
  const unit = d.unit.trim();
  const coins = bySize(d.coins);
  const items: Shape[] = [
    text(d.title.trim() || S.name, pad, 58, fitSize(d.title.trim() || S.name, 40, W * 0.55), {
      weight: 900,
      fill: ink,
    }),
  ];
  let cx = W - pad;
  for (const [i, c] of [...coins.entries()].reverse()) {
    const t = `${c.count}`;
    cx -= [...t].length * 15;
    items.push(text(t, cx, 58, 26, { weight: 700, fill: ink }));
    cx -= 32;
    items.push(
      circle(cx + 13, 57, 13, { fill: COIN[i % COIN.length], stroke: '#00000055', width: 2 }),
      text([...(c.name.trim() || '枚')][0]!, cx + 13, 58, 13, {
        anchor: 'middle',
        weight: 700,
        fill: '#2c2a26',
      }),
    );
    cx -= 20;
  }
  const height = (g: { list: BagItem[]; cap: number }) =>
    96 + Math.max(1, g.list.length) * 36 + g.list.filter((i) => i.note.trim()).length * 21 + 16;
  /* 每次放進目前最短的一欄 */
  const ys = new Array<number>(cols).fill(104);
  for (const g of groups) {
    const col = ys.indexOf(Math.min(...ys));
    const x = pad + col * (w + 20);
    const y = ys[col]!;
    const h = height(g);
    const weight = weightOf(g.list);
    const over = !!g.cap && weight > g.cap;
    const load = `${weight}${g.cap ? ` / ${g.cap}` : ''} ${unit}`;
    items.push(
      rect(x, y, w, h, {
        fill: '#fffdf7',
        stroke: over ? '#b3402f' : '#d8cfba',
        width: over ? 3 : 1.5,
        radius: 10,
      }),
      text(g.name, x + 18, y + 32, fitSize(g.name, 26, w - 190), { weight: 900, fill: ink }),
      text(load, x + w - 18, y + 32, fitSize(load, 19, 160), {
        anchor: 'end',
        weight: 700,
        fill: over ? '#b3402f' : '#6b665a',
      }),
      rect(x + 18, y + 54, w - 36, 9, { fill: '#e8e0cd', radius: 4.5 }),
      ...(g.cap && weight
        ? [
            rect(x + 18, y + 54, Math.max(9, (w - 36) * Math.min(1, weight / g.cap)), 9, {
              fill: over ? '#b3402f' : '#6f8f5b',
              radius: 4.5,
            }),
          ]
        : []),
    );
    let at = y + 92;
    if (!g.list.length) items.push(text('沒有東西', x + 18, at, 19, { fill: '#9a9484' }));
    for (const i of g.list) {
      const name = i.name.trim() || '（沒有名字）';
      items.push(
        text(name, x + 18, at, fitSize(name, 21, w - 150), { fill: ink }),
        text(`×${i.qty}`, x + w - 92, at, 19, { anchor: 'end', weight: 700, fill: ink }),
        text(
          i.weight ? String(Math.round(i.qty * i.weight * 100) / 100) : '—',
          x + w - 18,
          at,
          18,
          { anchor: 'end', fill: '#6b665a' },
        ),
      );
      if (i.note.trim()) {
        at += 23;
        items.push(
          text(i.note.trim(), x + 34, at - 2, fitSize(i.note.trim(), 15, w - 60), {
            fill: '#8a6f3a',
          }),
        );
        at -= 2;
      }
      items.push(line(x + 18, at + 18, x + w - 18, at + 18, { stroke: '#ece5d4', width: 1 }));
      at += 36;
    }
    ys[col] = y + h + 18;
  }
  const H = Math.max(...ys) + 40;
  const sum = `公費 ${money(purseOf(d.coins), d.coins)}，東西值 ${money(worthOf(d.items), d.coins)}`;
  items.push(
    text(sum, W - pad, H - 30, fitSize(sum, 18, W - pad * 2), { anchor: 'end', fill: '#6b665a' }),
  );
  return { width: W, height: H, background: '#efe7d5', items };
}

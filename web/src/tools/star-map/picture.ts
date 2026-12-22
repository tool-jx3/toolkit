/** 星域圖的圖：星圖（主持人版、玩家版）、一個星系的檔案頁，以及主持人手冊的文字 */

import { hashUnit } from '@/core/timeline/random';
import {
  estimateTextWidth,
  num,
  PICTURE_MONO,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import type { Route, System, World } from './generate';
import { type Cell, centre, coord, corner, mapSize, neighbor, R, shortest } from './hex';
import { laneDays, lanes, type StarDoc, THEMES, territory, type View, visible } from './model';
import { LEVELS, PEOPLE, STARS, type StarId, WORLDS } from './words';

export const VIEW_NAME: Record<View, string> = { gm: '主持人版', pl: '玩家版' };
const M = 40;
type Theme = (typeof THEMES)[keyof typeof THEMES];

const hexPath = (c: Cell, r: number): string =>
  `${Array.from({ length: 6 }, (_, i) => {
    const p = corner(c, i, r);
    return `${i ? 'L' : 'M'}${num(p.x)} ${num(p.y)}`;
  }).join('')}Z`;

/** 一顆星（中心在 0,0） */
export function starShapes(star: StarId, r: number, paper: boolean): Shape[] {
  const { color, size } = STARS[star];
  const k = r * size;
  const edge = paper ? { stroke: '#1c1f24', width: 1.5 } : {};
  const glow: Shape[] = paper
    ? []
    : [
        { type: 'circle', x: 0, y: 0, r: k * 1.75, fill: color, opacity: 0.12 },
        { type: 'circle', x: 0, y: 0, r: k * 1.35, fill: color, opacity: 0.2 },
      ];
  if (star === 'hole')
    return [
      { type: 'circle', x: 0, y: 0, r: k * 1.25, stroke: '#ffb36b', width: k * 0.28 },
      {
        type: 'circle',
        x: 0,
        y: 0,
        r: k * 0.95,
        fill: '#05050a',
        stroke: '#ffe2bd',
        width: k * 0.1,
      },
    ];
  if (star === 'twin')
    return [
      ...glow,
      { type: 'circle', x: -k * 0.42, y: k * 0.12, r: k * 0.72, fill: color, ...edge },
      { type: 'circle', x: k * 0.62, y: -k * 0.3, r: k * 0.46, fill: '#ff9166', ...edge },
    ];
  if (star === 'neutron')
    return [
      ...glow,
      {
        type: 'path',
        d: `M0 ${num(-k * 2.6)}V${num(k * 2.6)}`,
        stroke: color,
        width: k * 0.3,
        cap: 'round',
      },
      { type: 'circle', x: 0, y: 0, r: k, fill: color, ...edge },
    ];
  return [...glow, { type: 'circle', x: 0, y: 0, r: k, fill: color, ...edge }];
}

/** 勢力的底色與邊界 */
function territoryShapes(d: StarDoc, view: View): Shape[] {
  const own = territory(d, view);
  const items: Shape[] = [];
  for (const f of d.factions) {
    let fill = '';
    let edge = '';
    for (const [key, id] of own) {
      if (id !== f.id) continue;
      const [x, y] = key.split(',').map(Number) as [number, number];
      const c = { x, y };
      fill += hexPath(c, R);
      for (let i = 0; i < 6; i++) {
        const n = neighbor(c, i);
        if (own.get(`${n.x},${n.y}`) === f.id) continue;
        const p = corner(c, i, R - 3);
        const q = corner(c, i + 1, R - 3);
        edge += `M${num(p.x)} ${num(p.y)}L${num(q.x)} ${num(q.y)}`;
      }
    }
    if (fill)
      items.push(
        { type: 'path', d: fill, fill: f.color, opacity: 0.16 },
        { type: 'path', d: edge, stroke: f.color, width: 3, cap: 'round', opacity: 0.8 },
      );
  }
  return items;
}

function laneShapes(d: StarDoc, r: Route, t: Theme, paper: boolean): Shape[] {
  const a = d.systems.find((s) => s.id === r.a);
  const b = d.systems.find((s) => s.id === r.b);
  if (!a || !b) return [];
  const p = centre(a);
  const q = centre(b);
  const l = Math.hypot(q.x - p.x, q.y - p.y);
  const gap = R * 0.42;
  const at = (v: number) => ({
    x: p.x + ((q.x - p.x) * v) / l,
    y: p.y + ((q.y - p.y) * v) / l,
  });
  const s = at(gap);
  const e = at(l - gap);
  const color = r.kind === 'secret' ? t.secret : t.lane;
  const out: Shape[] = [
    {
      type: 'path',
      d: `M${num(s.x)} ${num(s.y)}L${num(e.x)} ${num(e.y)}`,
      stroke: color,
      width: r.kind === 'main' ? 6 : 3,
      cap: 'round',
      dash: r.kind === 'secret' ? [3, 8] : [],
      opacity: r.kind === 'normal' ? 0.75 : 0.95,
    },
  ];
  if (r.kind === 'main')
    out.push({
      type: 'path',
      d: `M${num(s.x)} ${num(s.y)}L${num(e.x)} ${num(e.y)}`,
      stroke: paper ? '#ffffff' : t.bg,
      width: 2,
    });
  if (d.days) {
    /* 上下相鄰的兩個星系：中間是名字，天數往旁邊移 */
    const m = at(l / 2);
    const mid = Math.abs(p.x - q.x) < 1 && l < R * 2 ? { x: m.x + R * 0.62, y: m.y - 4 } : m;
    const text = String(laneDays(d, r));
    const w = estimateTextWidth(text, 13) + 10;
    out.push(
      {
        type: 'rect',
        x: mid.x - w / 2,
        y: mid.y - 9,
        w,
        h: 18,
        radius: 9,
        fill: t.bg,
        stroke: color,
        width: 1,
      },
      {
        type: 'text',
        x: mid.x,
        y: mid.y,
        text,
        size: 13,
        weight: 700,
        anchor: 'middle',
        fill: t.text,
      },
    );
  }
  return out;
}

function systemShapes(d: StarDoc, s: System, view: View, t: Theme): Shape[] {
  const p = centre(s);
  const paper = d.theme === 'paper';
  const known = view === 'gm' || s.seen === 'full';
  const items: Shape[] = [];
  if (!known) {
    items.push(
      { type: 'circle', x: 0, y: 0, r: 7, fill: t.dim },
      {
        type: 'text',
        x: 0,
        y: 36,
        text: '未探勘',
        size: 14,
        anchor: 'middle',
        fill: t.dim,
        stroke: t.bg,
        width: 4,
      },
    );
    return [{ type: 'group', x: p.x, y: p.y, items }];
  }
  const f = d.factions.find((v) => v.id === s.faction);
  items.push(...starShapes(s.star, 12, paper));
  if (d.dots && s.worlds.length)
    s.worlds.forEach((w, i) => {
      const x = (i - (s.worlds.length - 1) / 2) * 11;
      items.push({
        type: 'circle',
        x,
        y: -30,
        r: 4,
        fill: WORLDS[w.kind].color,
        stroke: w.people ? t.text : t.bg,
        width: w.people ? 1.5 : 1,
      });
    });
  const size = estimateTextWidth(s.name, 18) > R * 1.55 ? 14 : 18;
  items.push({
    type: 'text',
    x: 0,
    y: 35,
    text: s.name,
    size,
    weight: 700,
    anchor: 'middle',
    fill: t.text,
    stroke: t.bg,
    width: 5,
  });
  if (f) items.push({ type: 'rect', x: -14, y: 46, w: 28, h: 4, radius: 2, fill: f.color });
  /* 主持人版：玩家還不知道的星系 */
  if (view === 'gm' && s.seen !== 'full')
    items.push(
      { type: 'circle', x: 30, y: -14, r: 9, fill: t.secret },
      {
        type: 'text',
        x: 30,
        y: -14,
        text: s.seen === 'none' ? '密' : '？',
        size: 12,
        weight: 700,
        anchor: 'middle',
        fill: paper ? '#ffffff' : '#15101f',
      },
    );
  return [{ type: 'group', x: p.x, y: p.y, items }];
}

/** 一排排圖例，回傳高度 */
function legendShapes(
  d: StarDoc,
  view: View,
  t: Theme,
  width: number,
  top: number,
): { items: Shape[]; height: number } {
  const v = visible(d, view);
  const paper = d.theme === 'paper';
  const entries: { icon: Shape[]; text: string }[] = [];
  const line = (kind: Route['kind']): Shape[] => [
    {
      type: 'path',
      d: 'M-15 0H15',
      stroke: kind === 'secret' ? t.secret : t.lane,
      width: kind === 'main' ? 6 : 3,
      cap: 'round',
      dash: kind === 'secret' ? [3, 8] : [],
    },
    ...(kind === 'main' ? [{ type: 'path', d: 'M-15 0H15', stroke: t.bg, width: 2 } as const] : []),
  ];
  for (const f of d.factions)
    if (v.systems.some((s) => s.faction === f.id && (view === 'gm' || s.seen === 'full')))
      entries.push({
        icon: [{ type: 'rect', x: -11, y: -8, w: 22, h: 16, radius: 3, fill: f.color }],
        text: f.name || '沒有名字的勢力',
      });
  if (d.lanes)
    for (const [kind, text] of [
      ['main', '主要航線'],
      ['normal', '航線'],
      ['secret', '秘密航線'],
    ] as const)
      if (v.routes.some((r) => r.kind === kind)) entries.push({ icon: line(kind), text });
  if (d.lanes && d.days && v.routes.length)
    entries.push({
      icon: [
        { type: 'rect', x: -13, y: -9, w: 26, h: 18, radius: 9, stroke: t.lane, width: 1 },
        {
          type: 'text',
          x: 0,
          y: 0,
          text: '3',
          size: 13,
          weight: 700,
          anchor: 'middle',
          fill: t.text,
        },
      ],
      text: `要走幾${d.unit}`,
    });
  const kinds = new Set(
    v.systems.filter((s) => view === 'gm' || s.seen === 'full').map((s) => s.star),
  );
  for (const k of Object.keys(STARS) as StarId[])
    if (kinds.has(k)) entries.push({ icon: starShapes(k, 8, paper), text: STARS[k].label });
  const items: Shape[] = [];
  let x = M;
  let y = top + 14;
  for (const e of entries) {
    const w = 44 + estimateTextWidth(e.text, 16) + 22;
    if (x + w > width - M + 22 && x > M) {
      x = M;
      y += 32;
    }
    items.push(
      { type: 'group', x: x + 16, y, items: e.icon },
      { type: 'text', x: x + 40, y, text: e.text, size: 16, fill: t.text },
    );
    x += w;
  }
  return { items, height: entries.length ? y - top + 18 : 0 };
}

/** 星圖；path：標出來的走法 */
export function mapPicture(
  d: StarDoc,
  view: View,
  path?: readonly string[],
): { picture: Picture; origin: Cell } {
  const t = THEMES[d.theme];
  const paper = d.theme === 'paper';
  const size = mapSize(d.options.cols, d.options.rows);
  const width = Math.max(size.width + M * 2, 560);
  const head = (d.title.trim() ? 44 : 0) + (d.subtitle.trim() ? 26 : 0);
  const top = M + head + (head ? 10 : 0);
  const origin = { x: (width - size.width) / 2, y: top };
  const items: Shape[] = [];
  if (d.title.trim())
    items.push({
      type: 'text',
      x: M,
      y: M + 14,
      text: d.title.trim(),
      size: 34,
      weight: 700,
      fill: t.text,
    });
  if (d.subtitle.trim())
    items.push({
      type: 'text',
      x: M,
      y: M + head - 12,
      text: d.subtitle.trim(),
      size: 18,
      fill: t.dim,
    });
  const v = visible(d, view);
  const map: Shape[] = [];
  if (d.territory) map.push(...territoryShapes(d, view));
  let grid = '';
  for (let x = 0; x < d.options.cols; x++)
    for (let y = 0; y < d.options.rows; y++) {
      grid += hexPath({ x, y }, R);
      if (d.coords) {
        const c = centre({ x, y });
        map.push({
          type: 'text',
          x: c.x,
          y: c.y - R * 0.74,
          text: coord({ x, y }),
          size: 11,
          anchor: 'middle',
          family: PICTURE_MONO,
          fill: t.dim,
        });
      }
    }
  map.unshift({ type: 'path', d: grid, stroke: t.grid, width: 1.5 });
  if (d.lanes) for (const r of v.routes) map.push(...laneShapes(d, r, t, paper));
  if (path && path.length > 1) {
    const pts = path.flatMap((id) => {
      const s = v.systems.find((o) => o.id === id);
      return s ? [centre(s)] : [];
    });
    map.push({
      type: 'path',
      d: pts.map((p, i) => `${i ? 'L' : 'M'}${num(p.x)} ${num(p.y)}`).join(''),
      stroke: '#ffcf4a',
      width: 12,
      cap: 'round',
      join: 'round',
      opacity: 0.6,
    });
  }
  for (const s of v.systems) map.push(...systemShapes(d, s, view, t));
  const bottom = origin.y + size.height + 24;
  const legend = d.legend ? legendShapes(d, view, t, width, bottom) : { items: [], height: 0 };
  const height = Math.ceil(bottom + legend.height + (legend.height ? 14 : 12));
  if (t.specks) {
    const n = Math.round((width * height) / 5000);
    const specks: Shape[] = Array.from({ length: n }, (_, i) => ({
      type: 'circle',
      x: Math.round(hashUnit(d.options.seed, i, 1) * width),
      y: Math.round(hashUnit(d.options.seed, i, 2) * height),
      r: num1(0.5 + hashUnit(d.options.seed, i, 3) * 0.9),
      fill: '#ffffff',
      opacity: num1(0.1 + hashUnit(d.options.seed, i, 4) * 0.4),
    }));
    items.unshift(...specks);
  }
  items.push({ type: 'group', x: origin.x, y: origin.y, items: map }, ...legend.items);
  return { picture: { width: Math.ceil(width), height, background: t.bg, items }, origin };
}
const num1 = (v: number): number => Math.round(v * 100) / 100;

/* ---------- 一個星系的檔案頁 ---------- */

const worldLine = (w: World): string =>
  `${WORLDS[w.kind].label}，${w.people ? `${PEOPLE[w.people]}，${LEVELS[w.level]}` : '沒有人住'}`;

export function cardPicture(d: StarDoc, id: string, view: View): Picture {
  const t = THEMES[d.theme];
  const paper = d.theme === 'paper';
  const s = visible(d, view).systems.find((v) => v.id === id);
  const W = 1000;
  const known = !!s && (view === 'gm' || s.seen === 'full');
  if (!s || !known) {
    return {
      width: W,
      height: 300,
      background: t.bg,
      items: [
        {
          type: 'text',
          x: W / 2,
          y: 130,
          text: s ? `${coord(s)}　未探勘` : '沒有紀錄',
          size: 40,
          weight: 700,
          anchor: 'middle',
          fill: t.dim,
        },
        {
          type: 'text',
          x: W / 2,
          y: 185,
          text: '玩家還不知道這個星系的資料。',
          size: 20,
          anchor: 'middle',
          fill: t.dim,
        },
      ],
    };
  }
  const f = d.factions.find((v) => v.id === s.faction);
  const accent = f?.color ?? t.lane;
  const items: Shape[] = [
    { type: 'rect', x: 0, y: 0, w: 12, h: 9999, fill: accent },
    { type: 'text', x: 48, y: 60, text: s.name || '未命名', size: 44, weight: 700, fill: t.text },
    {
      type: 'text',
      x: W - 40,
      y: 56,
      text: coord(s),
      size: 30,
      weight: 700,
      anchor: 'end',
      family: PICTURE_MONO,
      fill: t.dim,
    },
    {
      type: 'text',
      x: 48,
      y: 104,
      text: [STARS[s.star].label, f?.name || (f ? '沒有名字的勢力' : '不屬於任何勢力')].join('　'),
      size: 20,
      fill: t.dim,
    },
  ];
  /* 軌道圖：星在左邊，行星照順序往右 */
  const cy = 220;
  items.push({ type: 'group', x: 110, y: cy, items: starShapes(s.star, 34, paper) });
  const step = Math.min(150, 760 / Math.max(1, s.worlds.length));
  items.push({
    type: 'path',
    d: `M180 ${cy}H${num(200 + step * s.worlds.length)}`,
    stroke: t.grid,
    width: 2,
    dash: [2, 7],
    cap: 'round',
  });
  s.worlds.forEach((w, i) => {
    const x = 200 + step * (i + 0.5);
    items.push({ type: 'group', x, y: cy, items: worldShapes(w, paper ? '#1c1f24' : t.bg) });
    items.push({
      type: 'text',
      x,
      y: cy + 58,
      text: w.name || '未命名',
      size: 17,
      weight: 700,
      anchor: 'middle',
      fill: t.text,
    });
  });
  let y = 330;
  const para = (text: string, size: number, fill: string, x = 48, weight = 400) => {
    for (const line of wrapEstimated(text, size, W - x - 44)) {
      items.push({ type: 'text', x, y, text: line, size, fill, weight });
      y += size * 1.5;
    }
  };
  if (s.note.trim()) {
    para(s.note.trim(), 20, t.text);
    y += 10;
  }
  for (const w of s.worlds) {
    items.push({ type: 'circle', x: 58, y, r: 7, fill: WORLDS[w.kind].color });
    items.push({
      type: 'text',
      x: 78,
      y,
      text: w.name || '未命名',
      size: 20,
      weight: 700,
      fill: t.text,
    });
    items.push({ type: 'text', x: 260, y, text: worldLine(w), size: 18, fill: t.text });
    y += 30;
    if (view === 'gm' && w.hook.trim()) para(w.hook.trim(), 17, t.secret, 78);
    y += 8;
  }
  const near = visible(d, view).routes.flatMap((r) => {
    const o = r.a === s.id ? r.b : r.b === s.id ? r.a : null;
    const to = d.systems.find((v) => v.id === o);
    if (!to) return [];
    const name = view === 'gm' || to.seen === 'full' ? to.name || '未命名' : `${coord(to)} 未探勘`;
    return [`${name}（${laneDays(d, r)} ${d.unit}${r.kind === 'secret' ? '，秘密' : ''}）`];
  });
  y += 6;
  para(near.length ? `航線：${near.join('、')}` : '沒有航線到這裡。', 18, t.dim);
  if (view === 'gm' && s.gm.trim()) {
    y += 8;
    para(`主持人：${s.gm.trim()}`, 18, t.secret);
  }
  return { width: W, height: Math.ceil(y + 24), background: t.bg, items };
}

function worldShapes(w: World, edge: string): Shape[] {
  const { color } = WORLDS[w.kind];
  if (w.kind === 'belt')
    return Array.from({ length: 14 }, (_, i): Shape => {
      const a = hashUnit(i, 5) * Math.PI * 2;
      const r = 8 + hashUnit(i, 6) * 20;
      return {
        type: 'circle',
        x: num1(Math.cos(a) * r * 0.55),
        y: num1(Math.sin(a) * r),
        r: num1(2 + hashUnit(i, 7) * 3.4),
        fill: color,
      };
    });
  if (w.kind === 'station' || w.kind === 'wreck')
    return [
      {
        type: 'circle',
        x: 0,
        y: 0,
        r: 22,
        stroke: color,
        width: 7,
        dash: w.kind === 'wreck' ? [18, 9] : [],
      },
      {
        type: 'path',
        d: w.kind === 'wreck' ? 'M-20 0H4M0 -20V-6' : 'M-20 0H20M0 -20V20',
        stroke: color,
        width: 5,
      },
      { type: 'circle', x: 0, y: 0, r: 7, fill: color },
    ];
  const r = w.kind === 'gas' ? 33 : w.kind === 'rock' ? 16 : 23;
  const items: Shape[] = [{ type: 'circle', x: 0, y: 0, r, fill: color, stroke: edge, width: 1.5 }];
  if (w.kind === 'gas')
    items.push(
      {
        type: 'path',
        d: 'M-29 -11H29M-32 3H32M-28 16H28',
        stroke: '#8f5f45',
        width: 4,
        opacity: 0.55,
      },
      {
        type: 'path',
        d: 'M-50 11C-30 -3 30 -17 50 -13',
        stroke: color,
        width: 4,
        opacity: 0.8,
        cap: 'round',
      },
    );
  /* 背光的一半 */ else
    items.push({
      type: 'path',
      d: `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${num(r * 0.55)} ${r} 0 0 0 0 ${-r}Z`,
      fill: '#000000',
      opacity: w.kind === 'locked' ? 0.6 : 0.28,
    });
  return items;
}

/* ---------- 文字 ---------- */

export function findPath(d: StarDoc, view: View, from: string, to: string) {
  const ids = new Set(visible(d, view).systems.map((s) => s.id));
  return ids.has(from) && ids.has(to) ? shortest(lanes(d, view), from, to) : null;
}

export function handbook(d: StarDoc): string {
  const name = (id: string) => d.systems.find((s) => s.id === id)?.name || '未命名';
  const out = [`${d.title.trim() || '星域'}　主持人手冊`];
  if (d.subtitle.trim()) out.push(d.subtitle.trim());
  out.push(
    '',
    `共 ${d.systems.length} 個星系、${d.routes.length} 條航線。走一格要 ${d.perHex} ${d.unit}。`,
  );
  if (d.factions.length) {
    out.push('', '【勢力】');
    for (const f of d.factions) {
      const own = d.systems.filter((s) => s.faction === f.id);
      out.push(
        `${f.name || '沒有名字的勢力'}：${own.length ? own.map((s) => s.name || coord(s)).join('、') : '沒有星系'}`,
      );
    }
  }
  for (const s of d.systems) {
    const f = d.factions.find((v) => v.id === s.faction);
    out.push(
      '',
      `【${coord(s)} ${s.name || '未命名'}】${STARS[s.star].label}，${f ? f.name || '沒有名字的勢力' : '不屬於任何勢力'}`,
    );
    if (s.seen !== 'full')
      out.push(s.seen === 'none' ? '玩家不知道這個星系。' : '玩家只知道這裡有一顆星。');
    if (s.note.trim()) out.push(`玩家看得到：${s.note.trim()}`);
    for (const w of s.worlds) {
      out.push(`・${w.name || '未命名'}：${worldLine(w)}。`);
      if (w.hook.trim()) out.push(`　傳聞：${w.hook.trim()}`);
    }
    const near = d.routes.filter((r) => r.a === s.id || r.b === s.id);
    if (near.length)
      out.push(
        `航線：${near.map((r) => `${name(r.a === s.id ? r.b : r.a)} ${laneDays(d, r)} ${d.unit}${r.kind === 'secret' ? '（秘密）' : ''}`).join('、')}`,
      );
    if (s.gm.trim()) out.push(`主持人：${s.gm.trim()}`);
  }
  return `${out.join('\r\n')}\r\n`;
}

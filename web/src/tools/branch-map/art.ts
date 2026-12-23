import { PICTURE_FONT, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { type EmblemId, emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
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
import { paperSheet } from '@/core/vector/paper';
import type { BranchDoc, Look, Spot } from './model';
import { KINDS, type NodeKind, reachable } from './rules';

export const ICON: Record<NodeKind, EmblemId> = {
  start: 'gate',
  battle: 'swords',
  elite: 'skull',
  event: 'eye',
  shop: 'scales',
  rest: 'flame',
  treasure: 'key',
  boss: 'crown',
};
export const KIND_COLOR: Record<NodeKind, string> = {
  start: '#8a93a3',
  battle: '#c9584a',
  elite: '#a04bb0',
  event: '#3f87c4',
  shop: '#c99a2e',
  rest: '#3f9d72',
  treasure: '#d97a2b',
  boss: '#b01f34',
};
interface Skin {
  bg: string;
  ink: string;
  soft: string;
  road: string;
  walked: string;
  face: string;
  hidden: string;
}
export const SKIN: Record<Look, Skin> = {
  mirror: {
    bg: '#10131c',
    ink: '#eef2fb',
    soft: '#9aa6bd',
    road: '#4d5a75',
    walked: '#9fe0ff',
    face: '#1b2130',
    hidden: '#3a445a',
  },
  steel: {
    bg: '#1c1a18',
    ink: '#f3ece0',
    soft: '#b0a596',
    road: '#5e564c',
    walked: '#f0a93c',
    face: '#2a2622',
    hidden: '#4c453d',
  },
  parchment: {
    bg: '#ecdcb6',
    ink: '#33261a',
    soft: '#7c6647',
    road: '#a58a5e',
    walked: '#a02c22',
    face: '#f8efd6',
    hidden: '#b9a57e',
  },
};
/** 格子之間的距離、上面標題與下面圖例的高度 */
const STEP = 168;
const LANE = 178;
const EDGE = 110;
const HEAD = 112;
const FOOT = 104;
export const R = 44;

export interface Layout {
  width: number;
  height: number;
  at: Map<string, { x: number; y: number; r: number }>;
}
/** 每一格的位置（稍微錯開，不像表格） */
export function layoutOf(d: BranchDoc, spots: readonly Spot[]): Layout {
  const along = (d.layers + 1) * STEP + EDGE * 2;
  const across = Math.max(2, d.lanes - 1) * LANE + 150;
  const width = Math.max(d.upright ? across + 120 : along, 860);
  const height = (d.upright ? along : across) + HEAD + FOOT;
  const at: Layout['at'] = new Map();
  const r = createRandom(`spot-${d.seed}`);
  for (const s of spots) {
    const end = s.kind === 'start' || s.layer > d.layers;
    const [jx, jy] = end ? [0, 0] : [r.signed() * 9, r.signed() * 11];
    const a = EDGE + s.layer * STEP + jx;
    const b = (s.lane - (d.lanes - 1) / 2) * LANE + jy;
    at.set(s.id, {
      x: d.upright ? width / 2 + b : a + (width - along) / 2,
      y: d.upright ? height - FOOT - a : HEAD + across / 2 + b,
      r: s.layer > d.layers ? R * 1.4 : R,
    });
  }
  return { width, height, at };
}

function backdrop(d: BranchDoc, w: number, h: number): Shape[] {
  const P = SKIN[d.look];
  if (d.look === 'parchment') return [];
  const r = createRandom(`back-${d.seed}`);
  if (d.look === 'steel') {
    const out: Shape[] = [rect(0, 0, w, h, { fill: P.bg })];
    for (let x = 0; x < w; x += 120)
      out.push(
        line(x, 0, x, h, { stroke: '#00000055', width: 3 }),
        line(x + 3, 0, x + 3, h, { stroke: '#ffffff0a', width: 2 }),
      );
    for (let y = 60; y < h; y += 240)
      for (let x = 20; x < w; x += 120)
        out.push(
          circle(x, y, 5, { fill: '#00000066' }),
          circle(x - 1, y - 1, 3, { fill: '#ffffff1f' }),
        );
    out.push(
      rect(0, 0, w, h, {
        fill: radial(w / 2, h / 2, Math.max(w, h) * 0.6, [0, '#e07b2a22'], [1, '#000000aa']),
      }),
    );
    return out;
  }
  /* 鏡子的裂片 */
  const out: Shape[] = [
    rect(0, 0, w, h, { fill: linear(0, 0, w, h, [0, '#182036'], [0.5, P.bg], [1, '#231a36']) }),
  ];
  for (let i = 0; i < 26; i++) {
    const [x, y] = [r.range(0, w), r.range(0, h)];
    const s = r.range(60, 230);
    const pts = star(x, y, s, r.int(3, 5), undefined, r.range(0, 360)).map(
      ([a, b]) => [a + r.signed() * s * 0.4, b + r.signed() * s * 0.4] as const,
    );
    out.push(
      path(polygon(pts), {
        fill: linear(x - s, y - s, x + s, y + s, [0, '#bcd6ff1c'], [1, '#bcd6ff03']),
        stroke: '#bcd6ff26',
        width: 1.5,
      }),
    );
  }
  return out;
}
export interface MapView {
  /** 走過的（含起點） */
  walk: readonly string[];
  /** 主持人看的：全部打開，寫上內容 */
  host: boolean;
}
/** 看得到這一格是什麼嗎 */
export const knows = (
  d: Pick<BranchDoc, 'fog'>,
  s: Spot,
  walk: readonly string[],
  next: readonly string[],
) =>
  s.kind === 'start' ||
  s.kind === 'boss' ||
  walk.includes(s.id) ||
  d.fog === 'all' ||
  (d.fog === 'next' && next.includes(s.id));

export function mapPicture(d: BranchDoc, spots: readonly Spot[], view: MapView): Picture {
  const P = SKIN[d.look];
  const { width: w, height: h, at } = layoutOf(d, spots);
  const { walk, host } = view;
  const here = walk[walk.length - 1]!;
  const next = spots.find((s) => s.id === here)?.next ?? [];
  const ahead = reachable(spots, here);
  const font = { family: PICTURE_FONT, fill: P.ink };
  const items: Shape[] = [];
  const title = d.title.trim();
  if (title) items.push(text(title, 56, 60, fitSize(title, 44, w - 380), { ...font, weight: 900 }));
  items.push(
    text(host ? '主持人用' : `第 ${walk.length - 1}／${d.layers + 1} 層`, w - 56, 60, 26, {
      ...font,
      fill: P.soft,
      anchor: 'end',
    }),
  );
  /* 路 */
  for (const s of spots)
    for (const id of s.next) {
      const [a, b] = [at.get(s.id)!, at.get(id)!];
      const i = walk.indexOf(s.id);
      const walked = i >= 0 && walk[i + 1] === id;
      const live = host || walked || s.id === here || (ahead.has(s.id) && ahead.has(id));
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const [ux, uy] = [(b.x - a.x) / len, (b.y - a.y) / len];
      items.push(
        line(
          a.x + ux * (a.r + 7),
          a.y + uy * (a.r + 7),
          b.x - ux * (b.r + 7),
          b.y - uy * (b.r + 7),
          {
            stroke: walked ? P.walked : P.road,
            width: walked ? 9 : 5,
            cap: 'round',
            dash: walked ? undefined : [2, 13],
            opacity: live ? 1 : 0.35,
          },
        ),
      );
    }
  /* 格子 */
  for (const s of spots) {
    const { x, y, r } = at.get(s.id)!;
    const been = walk.includes(s.id);
    const seen = host || knows(d, s, walk, next);
    const lost = !host && !been && !ahead.has(s.id);
    const color = seen ? KIND_COLOR[s.kind] : P.hidden;
    const on: Shape[] = [];
    if (!host && (s.id === here || next.includes(s.id)))
      on.push(
        circle(0, 0, r * 1.75, {
          fill: radial(
            0,
            0,
            r * 1.75,
            [0.4, alpha(P.walked, s.id === here ? 0.6 : 0.3)],
            [1, alpha(P.walked, 0)],
          ),
        }),
      );
    if (s.kind === 'boss') on.push(path(polygon(star(0, 0, r * 1.18, 12, 0.86)), { fill: color }));
    else on.push(circle(0, 0, r, { fill: color }));
    on.push(circle(0, 0, r - 7, { fill: P.face }));
    if (seen)
      on.push(
        emblem(ICON[s.kind], 0, 0, r * 1.12, {
          fill: mix(color, d.look === 'parchment' ? '#000000' : '#ffffff', 0.3),
        }),
      );
    else
      on.push(text('？', 0, 0, r * 0.95, { ...font, weight: 900, fill: P.soft, anchor: 'middle' }));
    if (been) on.push(circle(0, 0, r + 6, { stroke: P.walked, width: s.id === here ? 7 : 4 }));
    items.push({ type: 'group', x, y, opacity: lost ? 0.32 : 1, items: on });
    /* 下面的字：主持人看內容，玩家只看走過的 */
    if (s.kind !== 'start' && (host || been) && s.text) {
      const rows = wrapEstimated(s.text, 15, STEP - 26);
      const cut = rows.length > 2 ? [rows[0]!, `${rows[1]!.slice(0, -1)}…`] : rows;
      cut.forEach((t, i) => {
        items.push(
          text(t, x, y + r + 18 + i * 19, 15, {
            ...font,
            weight: 700,
            anchor: 'middle',
            fill: P.bg,
            stroke: P.bg,
            width: 5,
          }),
          text(t, x, y + r + 18 + i * 19, 15, { ...font, weight: 700, anchor: 'middle' }),
        );
      });
    }
  }
  /* 圖例 */
  const used = KINDS.filter((k) => spots.some((s) => s.kind === k));
  const gap = Math.min(150, (w - 100) / used.length);
  used.forEach((k, i) => {
    const x = 78 + i * gap;
    const y = h - 48;
    items.push(
      circle(x, y, 19, { fill: KIND_COLOR[k] }),
      emblem(ICON[k], x, y, 25, { fill: '#ffffff' }),
      text(d.names[k].trim(), x + 28, y, fitSize(d.names[k].trim(), 21, gap - 56), {
        ...font,
        fill: P.soft,
      }),
    );
  });
  if (d.look === 'parchment')
    return {
      width: w,
      height: h,
      items: paperSheet(w, h, { color: P.bg, wear: 42, seed: d.seed, folds: true }, items),
    };
  return { width: w, height: h, items: [...backdrop(d, w, h), ...items] };
}

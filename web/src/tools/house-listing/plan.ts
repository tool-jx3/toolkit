/** 格局圖：每種格局一份手寫的房間、門、窗（單位大約 90 公分），照坪數標大小，可以左右、上下翻面。 */
import { PICTURE_FONT, type Picture, type Shape } from '@/core/vector';
import { createRandom, fitSize, num, type Pt, path, rect, smooth, text } from '@/core/vector/kit';

export const LAYOUTS = ['share', 'studio', 'one', 'two', 'three', 'old'] as const;
export type Layout = (typeof LAYOUTS)[number];
export const LAYOUT_LABEL: Record<Layout, string> = {
  share: '雅房',
  studio: '套房',
  one: '1 房 1 廳 1 衛',
  two: '2 房 1 廳 1 衛',
  three: '3 房 2 廳 2 衛',
  old: '2 和室 1 廳 1 衛',
};
export const ODDS = ['sealed', 'nowhere', 'stain', 'talisman', 'blind'] as const;
export type Odd = (typeof ODDS)[number];
type Kind =
  | 'room'
  | 'tatami'
  | 'living'
  | 'kitchen'
  | 'bath'
  | 'toilet'
  | 'entry'
  | 'hall'
  | 'closet'
  | 'store'
  | 'balcony';
interface Room {
  name: string;
  kind: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Gap {
  kind: 'swing' | 'slide' | 'open' | 'entry' | 'window';
  x: number;
  y: number;
  /** 沿著水平或垂直的牆 */
  dir: 'h' | 'v';
  len: number;
  /** 往哪一邊開（v：+1 往右；h：+1 往下） */
  into: 1 | -1;
}
interface Template {
  rooms: Room[];
  gaps: Gap[];
  /** 開在外牆上、外面什麼都沒有的門 */
  nowhere: Gap;
}
const room = (name: string, kind: Kind, x: number, y: number, w: number, h: number): Room => ({
  name,
  kind,
  x,
  y,
  w,
  h,
});
const door = (x: number, y: number, dir: 'h' | 'v', into: 1 | -1 = 1): Gap => ({
  kind: 'swing',
  x,
  y,
  dir,
  len: 0.85,
  into,
});
const entry = (x: number, y: number, dir: 'h' | 'v', into: 1 | -1 = 1): Gap => ({
  ...door(x, y, dir, into),
  kind: 'entry',
  len: 1,
});
const gap = (
  kind: 'slide' | 'open' | 'window',
  x: number,
  y: number,
  dir: 'h' | 'v',
  len: number,
): Gap => ({
  kind,
  x,
  y,
  dir,
  len,
  into: 1,
});
export const TEMPLATES: Record<Layout, Template> = {
  share: {
    rooms: [
      room('房間', 'room', 0, 0, 4.5, 4),
      room('衣櫃', 'closet', 4.5, 0, 1, 2.6),
      room('', 'store', 4.5, 2.6, 1, 1.4),
      room('走廊（共用）', 'hall', 0, 4, 5.5, 1.2),
    ],
    gaps: [
      door(0.4, 4, 'h', -1),
      gap('slide', 4.5, 0.4, 'v', 1.8),
      door(4.6, 4, 'h', -1),
      gap('window', 0, 1, 'v', 2),
    ],
    nowhere: door(2, 0, 'h', -1),
  },
  studio: {
    rooms: [
      room('玄關', 'entry', 0, 0, 1.5, 1.5),
      room('廚房', 'kitchen', 1.5, 0, 1.9, 1.5),
      room('衛浴', 'bath', 0, 1.5, 2.3, 2.7),
      room('收納', 'store', 2.3, 1.5, 1.1, 1.1),
      room('衣櫃', 'closet', 2.3, 2.6, 1.1, 1.6),
      room('房間', 'room', 3.4, 0, 4.6, 4.2),
      room('陽台', 'balcony', 8, 0, 1.2, 4.2),
    ],
    gaps: [
      entry(0, 0.2, 'v'),
      gap('open', 1.5, 0.1, 'v', 1.3),
      door(0.4, 1.5, 'h'),
      gap('open', 3.4, 0.2, 'v', 1.1),
      door(3.4, 1.6, 'v', 1),
      gap('slide', 3.4, 2.7, 'v', 1.4),
      gap('slide', 8, 1, 'v', 2.2),
    ],
    nowhere: door(5.5, 4.2, 'h'),
  },
  one: {
    rooms: [
      room('玄關', 'entry', 0, 0, 1.6, 2),
      room('衛浴', 'bath', 1.6, 0, 2.6, 2),
      room('廚房・餐廳', 'kitchen', 0, 2, 4.2, 4),
      room('臥室', 'room', 4.2, 0, 3.6, 3),
      room('儲藏室', 'store', 7.8, 0, 1.2, 1.4),
      room('衣櫃', 'closet', 7.8, 1.4, 1.2, 1.6),
      room('客廳', 'living', 4.2, 3, 4.8, 3),
      room('陽台', 'balcony', 9, 3, 1.3, 3),
    ],
    gaps: [
      entry(0, 0.5, 'v'),
      door(1.6, 0.9, 'v'),
      gap('open', 0.2, 2, 'h', 1.2),
      gap('open', 4.2, 3.2, 'v', 2.6),
      door(4.6, 3, 'h', -1),
      door(7.8, 0.3, 'v', 1),
      gap('slide', 7.8, 1.5, 'v', 1.4),
      gap('slide', 9, 3.5, 'v', 2),
      gap('window', 5, 0, 'h', 1.8),
      gap('window', 1, 6, 'h', 2),
    ],
    nowhere: door(6, 6, 'h'),
  },
  two: {
    rooms: [
      room('臥室 1', 'room', 0, 0, 4, 3),
      room('玄關', 'entry', 4, 0, 1.8, 1.5),
      room('走廊', 'hall', 4, 1.5, 1.8, 1.5),
      room('衛浴', 'bath', 5.8, 0, 2.2, 3),
      room('廚房', 'kitchen', 8, 0, 2.4, 3),
      room('衣櫃', 'closet', 0, 3, 2.6, 1),
      room('儲藏室', 'store', 2.6, 3, 1.4, 1),
      room('臥室 2', 'room', 0, 4, 4, 3.2),
      room('客廳・餐廳', 'living', 4, 3, 6.4, 4.2),
      room('陽台', 'balcony', 0, 7.2, 10.4, 1.3),
    ],
    gaps: [
      entry(4.4, 0, 'h'),
      gap('open', 4.1, 1.5, 'h', 1.6),
      door(4, 1.8, 'v', -1),
      door(5.8, 1.8, 'v'),
      door(4.5, 3, 'h'),
      gap('open', 8.2, 3, 'h', 2),
      gap('slide', 0.3, 4, 'h', 2),
      door(4, 3.1, 'v', -1),
      door(4, 5, 'v', -1),
      gap('window', 0, 0.8, 'v', 1.5),
      gap('window', 10.4, 0.9, 'v', 1.1),
      gap('slide', 1, 7.2, 'h', 2),
      gap('slide', 5.6, 7.2, 'h', 3.2),
    ],
    nowhere: door(10.4, 4.6, 'v'),
  },
  three: {
    rooms: [
      room('臥室 2', 'room', 0, 0, 3.6, 3.4),
      room('衛浴', 'bath', 3.6, 0, 1.9, 3.4),
      room('儲藏室', 'store', 5.5, 0, 1.6, 1.4),
      room('廁所', 'toilet', 5.5, 1.4, 1.6, 2),
      room('廚房', 'kitchen', 7.1, 0, 3.5, 2.4),
      room('玄關', 'entry', 10.6, 0, 2.4, 2.4),
      room('衣櫃', 'closet', 0, 3.4, 2.5, 1.1),
      room('走廊', 'hall', 2.5, 3.4, 4.6, 1.1),
      room('臥室 3', 'room', 0, 4.5, 3.6, 3.7),
      room('主臥室', 'room', 3.6, 4.5, 3.5, 3.7),
      room('客廳・餐廳', 'living', 7.1, 2.4, 5.9, 5.8),
      room('陽台', 'balcony', 3.6, 8.2, 9.4, 1.3),
    ],
    gaps: [
      entry(11.2, 0, 'h'),
      gap('open', 11, 2.4, 'h', 1.6),
      gap('open', 7.5, 2.4, 'h', 2.4),
      gap('open', 7.1, 3.5, 'v', 0.9),
      door(2.6, 3.4, 'h', -1),
      door(4, 3.4, 'h', -1),
      door(5.8, 3.4, 'h', -1),
      door(7.1, 0.3, 'v', -1),
      door(2.6, 4.5, 'h'),
      door(4.6, 4.5, 'h'),
      gap('slide', 0.4, 4.5, 'h', 1.7),
      gap('window', 0, 0.9, 'v', 1.6),
      gap('window', 0, 5.6, 'v', 1.6),
      gap('window', 13, 4, 'v', 2),
      gap('slide', 4.3, 8.2, 'h', 2),
      gap('slide', 8.2, 8.2, 'h', 3.6),
    ],
    nowhere: door(8, 0, 'h', -1),
  },
  old: {
    rooms: [
      room('佛堂', 'tatami', 0, 0, 4, 4),
      room('和室', 'tatami', 0, 4, 4, 4),
      room('儲藏室', 'store', 4, 0, 1.8, 2.4),
      room('走廊', 'hall', 4, 2.4, 1.8, 3.6),
      room('玄關', 'entry', 4, 6, 1.8, 2),
      room('廚房・餐廳', 'kitchen', 5.8, 0, 4.2, 3.5),
      room('浴室', 'bath', 5.8, 3.5, 2.4, 2.2),
      room('廁所', 'toilet', 8.2, 3.5, 1.8, 2.2),
      room('客廳', 'living', 5.8, 5.7, 4.2, 2.3),
      room('簷廊', 'balcony', -1.2, 0, 1.2, 8),
    ],
    gaps: [
      entry(4.4, 8, 'h', -1),
      gap('open', 4.1, 6, 'h', 1.6),
      gap('slide', 4, 2.6, 'v', 1.3),
      gap('slide', 4, 4.4, 'v', 1.4),
      gap('slide', 0.6, 4, 'h', 2.8),
      door(4.5, 2.4, 'h', -1),
      door(5.8, 2.5, 'v'),
      door(5.8, 4, 'v'),
      door(5.8, 6.4, 'v'),
      door(8.5, 5.7, 'h', -1),
      gap('slide', 0, 0.8, 'v', 2.4),
      gap('slide', 0, 4.8, 'v', 2.4),
      gap('window', 7, 0, 'h', 2),
      gap('window', 10, 6.2, 'v', 1.3),
    ],
    nowhere: door(1.6, 8, 'h'),
  },
};

export interface PlanSpec {
  layout: Layout;
  /** 坪 */
  area: number;
  flipX: boolean;
  flipY: boolean;
  odd: readonly Odd[];
  seed: number;
}
const FILL: Record<Kind, string> = {
  room: '#f4e3c3',
  tatami: '#dbe3b6',
  living: '#f7ead0',
  kitchen: '#f3dfd0',
  bath: '#cfe4ee',
  toilet: '#d9e6ee',
  entry: '#d8d4cc',
  hall: '#efe6d6',
  closet: '#e7ddcb',
  store: '#e1d8c6',
  balcony: '#e9ece8',
};
/** 陽台、簷廊不算坪數 */
export function roomSizes(s: Pick<PlanSpec, 'layout' | 'area'>): { room: Room; ping: number }[] {
  const { rooms } = TEMPLATES[s.layout];
  const all = rooms.reduce((t, r) => t + (r.kind === 'balcony' ? 0 : r.w * r.h), 0);
  return rooms.map((r) => ({ room: r, ping: (s.area * r.w * r.h) / all }));
}
const WALL = '#2d2a26';

export function planPicture(s: PlanSpec, W = 1400, H = 1000, background = '#ffffff'): Picture {
  const t = TEMPLATES[s.layout];
  const x0 = Math.min(...t.rooms.map((r) => r.x));
  const y0 = Math.min(...t.rooms.map((r) => r.y));
  const x1 = Math.max(...t.rooms.map((r) => r.x + r.w));
  const y1 = Math.max(...t.rooms.map((r) => r.y + r.h));
  const pad = 90;
  const k = Math.min((W - pad * 2) / (x1 - x0), (H - pad * 2) / (y1 - y0));
  const [ox, oy] = [(W - (x1 - x0) * k) / 2, (H - (y1 - y0) * k) / 2];
  const X = (v: number) => ox + (s.flipX ? x1 - v : v - x0) * k;
  const Y = (v: number) => oy + (s.flipY ? y1 - v : v - y0) * k;
  const box = (r: { x: number; y: number; w: number; h: number }) => ({
    x: Math.min(X(r.x), X(r.x + r.w)),
    y: Math.min(Y(r.y), Y(r.y + r.h)),
    w: r.w * k,
    h: r.h * k,
  });
  const wall = Math.max(7, k * 0.13);
  const items: Shape[] = [];
  const sizes = roomSizes(s);
  const has = (o: Odd) => s.odd.includes(o);
  const store = t.rooms.find((r) => r.kind === 'store');
  /* 封死的房間：沒有門、不寫名字 */
  const sealed = has('sealed') ? store : undefined;
  const near = (g: Gap, r: Room) => {
    const m: Pt = g.dir === 'h' ? [g.x + g.len / 2, g.y] : [g.x, g.y + g.len / 2];
    const e = 0.05;
    return m[0] >= r.x - e && m[0] <= r.x + r.w + e && m[1] >= r.y - e && m[1] <= r.y + r.h + e;
  };
  for (const { room: r } of sizes) {
    const b = box(r);
    items.push(rect(b.x, b.y, b.w, b.h, { fill: sealed === r ? '#cfc9bd' : FILL[r.kind] }));
    items.push(...fittings(r, b, k));
  }
  /* 牆 */
  let walls = '';
  let rail = '';
  for (const r of t.rooms) {
    const b = box(r);
    const d = `M${num(b.x)} ${num(b.y)}h${num(b.w)}v${num(b.h)}h${num(-b.w)}Z`;
    if (r.kind === 'balcony') rail += d;
    else walls += d;
  }
  items.push(
    path(rail, { stroke: '#8a857b', width: wall * 0.45 }),
    path(walls, { stroke: WALL, width: wall, join: 'miter' }),
  );
  const gaps = t.gaps.filter((g) => {
    if (sealed && near(g, sealed)) return false;
    return !(has('blind') && (g.kind === 'window' || (g.kind === 'slide' && edge(g, t))));
  });
  for (const g of [...gaps, ...(has('nowhere') ? [t.nowhere] : [])])
    items.push(...opening(g, X, Y, k, wall, t));
  if (has('stain')) {
    const r = createRandom(`stain-${s.seed}`);
    const at = t.rooms.filter((q) => ['room', 'tatami', 'living'].includes(q.kind));
    const b = box(at[r.int(0, at.length - 1)]!);
    const [cx, cy] = [b.x + b.w * r.range(0.3, 0.7), b.y + b.h * r.range(0.62, 0.78)];
    const R = k * 0.55;
    items.push(
      path(
        smooth(
          Array.from({ length: 11 }, (_, i): Pt => {
            const a = (i / 11) * Math.PI * 2;
            const q = R * r.range(0.6, 1.15);
            return [cx + Math.cos(a) * q * 1.3, cy + Math.sin(a) * q * 0.8];
          }),
          true,
        ),
        { fill: '#7c2f22', opacity: 0.42 },
      ),
    );
  }
  if (has('talisman')) {
    /* 貼在門上的符紙 */
    const g = gaps.filter((q) => q.kind === 'swing')[
      s.seed % Math.max(1, gaps.filter((q) => q.kind === 'swing').length)
    ];
    if (g) {
      const [x, y] = [
        X(g.x + (g.dir === 'h' ? g.len / 2 : 0)),
        Y(g.y + (g.dir === 'v' ? g.len / 2 : 0)),
      ];
      items.push({
        type: 'group',
        x,
        y,
        rotate: 8,
        items: [
          rect(-k * 0.13, -k * 0.27, k * 0.26, k * 0.54, {
            fill: '#f2d77b',
            stroke: '#9c2b1f',
            width: 2,
          }),
          path(
            `M0 ${num(-k * 0.2)}V${num(k * 0.2)}M${num(-k * 0.08)} ${num(-k * 0.1)}H${num(k * 0.08)}M${num(-k * 0.07)} ${num(k * 0.02)}L${num(k * 0.07)} ${num(k * 0.1)}`,
            { stroke: '#9c2b1f', width: 2.4 },
          ),
        ],
      });
    }
  }
  for (const { room: r, ping } of sizes) {
    if (!r.name || r === sealed) continue;
    const b = box(r);
    const tall = b.h > b.w * 1.5 && b.w < k * 1.8;
    const big = ['room', 'tatami', 'living', 'kitchen'].includes(r.kind);
    const size = Math.max(11, fitSize(r.name, k * (big ? 0.32 : 0.23), (tall ? b.h : b.w) * 0.8));
    const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
    const o = { anchor: 'middle' as const, fill: '#3a352f', family: PICTURE_FONT };
    if (tall && r.kind === 'balcony')
      items.push(text(r.name, cx, cy, size, { ...o, rotate: 90, weight: 500 }));
    else {
      const two = big;
      const ty = cy - (two ? size * 0.55 : 0);
      /* 字下面墊一圈底色，疊到衛浴設備、廚具時才讀得到 */
      if (r.kind !== 'tatami')
        items.push(
          text(r.name, cx, ty, size, {
            ...o,
            weight: 700,
            fill: FILL[r.kind],
            stroke: FILL[r.kind],
            width: size * 0.3,
            join: 'round',
          }),
        );
      items.push(text(r.name, cx, ty, size, { ...o, weight: 700 }));
      if (two)
        items.push(
          text(`約 ${ping.toFixed(1)} 坪`, cx, cy + size * 0.7, size * 0.78, {
            ...o,
            opacity: 0.75,
          }),
        );
    }
  }
  /* 指北針 */
  const [nx, ny, nr] = [W - 74, 74, 34];
  items.push(
    path(`M${nx} ${ny - nr}L${nx + nr * 0.42} ${ny + nr * 0.6}L${nx} ${ny + nr * 0.3}Z`, {
      fill: WALL,
    }),
    path(`M${nx} ${ny - nr}L${nx - nr * 0.42} ${ny + nr * 0.6}L${nx} ${ny + nr * 0.3}Z`, {
      stroke: WALL,
      width: 2,
    }),
    text('N', nx, ny - nr - 16, 24, { anchor: 'middle', weight: 700, fill: WALL }),
  );
  return { width: W, height: H, background, items };
}
/** 這個開口是不是開在外牆上（另一邊是陽台或外面） */
function edge(g: Gap, t: Template): boolean {
  const [x, y] = g.dir === 'h' ? [g.x + g.len / 2, g.y] : [g.x, g.y + g.len / 2];
  const at = (px: number, py: number) =>
    t.rooms.some(
      (r) => r.kind !== 'balcony' && px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h,
    );
  return g.dir === 'h' ? at(x, y - 0.1) !== at(x, y + 0.1) : at(x - 0.1, y) !== at(x + 0.1, y);
}

function opening(
  g: Gap,
  X: (v: number) => number,
  Y: (v: number) => number,
  k: number,
  wall: number,
  t: Template,
): Shape[] {
  const [ax, ay] = [X(g.x), Y(g.y)];
  const [bx, by] = g.dir === 'h' ? [X(g.x + g.len), ay] : [ax, Y(g.y + g.len)];
  const cut = path(`M${num(ax)} ${num(ay)}L${num(bx)} ${num(by)}`, {
    stroke: g.kind === 'window' || (g.kind === 'slide' && edge(g, t)) ? '#ffffff' : '#f3e8d2',
    width: wall + 1.5,
  });
  const n = g.dir === 'h' ? ([0, 1] as const) : ([1, 0] as const);
  const lineAt = (from: number, to: number, off: number) => {
    const px = ax + (bx - ax) * from + n[0] * off;
    const py = ay + (by - ay) * from + n[1] * off;
    return `M${num(px)} ${num(py)}L${num(ax + (bx - ax) * to + n[0] * off)} ${num(ay + (by - ay) * to + n[1] * off)}`;
  };
  if (g.kind === 'open')
    return [cut, path(lineAt(0, 1, 0), { stroke: '#a59b88', width: 2, dash: [8, 7] })];
  if (g.kind === 'window')
    return [
      cut,
      path(`${lineAt(0, 1, -wall / 2)}${lineAt(0, 1, 0)}${lineAt(0, 1, wall / 2)}`, {
        stroke: '#4b7fa3',
        width: 2.4,
      }),
    ];
  if (g.kind === 'slide')
    return [
      cut,
      path(`${lineAt(0, 0.55, -wall * 0.24)}${lineAt(0.45, 1, wall * 0.24)}`, {
        stroke: edge(g, t) ? '#4b7fa3' : WALL,
        width: wall * 0.3,
      }),
    ];
  /* 門：門板垂直打開＋四分之一圓 */
  const r = g.len * k;
  const side =
    g.dir === 'h' ? Math.sign(Y(g.y + g.into) - Y(g.y)) : Math.sign(X(g.x + g.into) - X(g.x));
  const [tx, ty] = [ax + n[0] * side * r, ay + n[1] * side * r];
  const cross = (bx - ax) * (ty - ay) - (by - ay) * (tx - ax);
  return [
    cut,
    path(
      `M${num(bx)} ${num(by)}A${num(r)} ${num(r)} 0 0 ${cross > 0 ? 1 : 0} ${num(tx)} ${num(ty)}`,
      {
        stroke: '#8a8172',
        width: 1.8,
      },
    ),
    path(`M${num(ax)} ${num(ay)}L${num(tx)} ${num(ty)}`, {
      stroke: g.kind === 'entry' ? '#8a3b22' : WALL,
      width: g.kind === 'entry' ? 6 : 3.5,
    }),
  ];
}

/** 房間裡的東西 */
function fittings(r: Room, b: { x: number; y: number; w: number; h: number }, k: number): Shape[] {
  const ink = { stroke: '#8f8675', width: 2 };
  const { x, y, w, h } = b;
  const m = k * 0.14;
  if (r.kind === 'bath') {
    const tub = Math.min(w, h) < k * 2.1 ? 0.62 : 0.55;
    const wide = w >= h;
    const [tw, th] = wide ? [w * 0.42, h - m * 2] : [w - m * 2, h * 0.36];
    const [tx, ty] = wide ? [x + w - tw - m, y + m] : [x + m, y + h - th - m];
    const cx = wide ? x + w * 0.4 : x + w * 0.62;
    const cy = wide ? y + h * 0.7 : y + h * 0.42;
    return [
      rect(tx, ty, tw, th, { fill: '#ffffff', ...ink, radius: 8 }),
      rect(tx + 7, ty + 7, tw - 14, th - 14, { fill: '#e6f3f8', ...ink, radius: k * 0.24 * tub }),
      rect(cx - k * 0.2, cy - k * 0.36, k * 0.4, k * 0.18, { fill: '#ffffff', ...ink, radius: 3 }),
      path(ellipse(cx, cy + k * 0.06, k * 0.18, k * 0.25), { fill: '#ffffff', ...ink }),
      rect(x + m, y + m, k * 0.6, k * 0.42, { fill: '#ffffff', ...ink, radius: 4 }),
      path(ellipse(x + m + k * 0.3, y + m + k * 0.21, k * 0.2, k * 0.12), {
        fill: '#e6f3f8',
        ...ink,
      }),
    ];
  }
  if (r.kind === 'toilet') {
    const [cx, cy] = [x + w / 2, y + h * 0.24];
    return [
      rect(cx - k * 0.24, y + m, k * 0.48, k * 0.18, { fill: '#ffffff', ...ink, radius: 3 }),
      path(ellipse(cx, cy + k * 0.16, k * 0.2, k * 0.28), { fill: '#ffffff', ...ink }),
    ];
  }
  if (r.kind === 'kitchen') {
    const cw = Math.min(w - m * 2, k * 2.4);
    const [cx, cy, ch] = [x + w - cw - m, y + m, k * 0.55];
    return [
      rect(cx, cy, cw, ch, { fill: '#ffffff', ...ink }),
      rect(cx + cw * 0.08, cy + ch * 0.2, cw * 0.3, ch * 0.6, {
        fill: '#dfe7ea',
        ...ink,
        radius: 4,
      }),
      ...[0.68, 0.86].map((q) =>
        path(ellipse(cx + cw * q, cy + ch / 2, ch * 0.24, ch * 0.24), ink),
      ),
    ];
  }
  if (r.kind === 'closet') {
    const wide = w >= h;
    let d = wide ? `M${x} ${num(y + h / 2)}h${num(w)}` : `M${num(x + w / 2)} ${y}v${num(h)}`;
    for (let i = 1; i < 6; i++)
      d += wide
        ? `M${num(x + (w * i) / 6 - 5)} ${num(y + h * 0.25)}l10 ${num(h * 0.5)}`
        : `M${num(x + w * 0.25)} ${num(y + (h * i) / 6 - 5)}l${num(w * 0.5)} 10`;
    return [path(d, { stroke: '#b3a892', width: 1.6 })];
  }
  if (r.kind === 'tatami') {
    /* 榻榻米：直的橫的交錯 */
    let d = '';
    const [hw, hh] = [w / 4, h / 4];
    d += `M${x} ${num(y + hh)}h${num(w)}M${x} ${num(y + hh * 3)}h${num(w)}M${num(x + w / 2)} ${y}v${num(hh)}M${num(x + w / 2)} ${num(y + hh * 3)}v${num(hh)}`;
    d += `M${num(x + hw)} ${num(y + hh)}v${num(hh * 2)}M${num(x + hw * 3)} ${num(y + hh)}v${num(hh * 2)}M${num(x + hw)} ${num(y + hh * 2)}h${num(hw * 2)}`;
    return [path(d, { stroke: '#8ea06a', width: 3 })];
  }
  if (r.kind === 'entry') {
    let d = '';
    const s = k * 0.38;
    for (let i = 1; i * s < w; i++) d += `M${num(x + i * s)} ${y}v${num(h)}`;
    for (let i = 1; i * s < h; i++) d += `M${x} ${num(y + i * s)}h${num(w)}`;
    return [path(d, { stroke: '#bcb6aa', width: 1.4 })];
  }
  if (r.kind === 'balcony') {
    let d = '';
    const wide = w >= h;
    const s = k * 0.3;
    for (let i = 1; i * s < (wide ? w : h); i++)
      d += wide ? `M${num(x + i * s)} ${y}v${num(h)}` : `M${x} ${num(y + i * s)}h${num(w)}`;
    return [path(d, { stroke: '#cdd3cc', width: 1.4 })];
  }
  return [];
}
const ellipse = (x: number, y: number, a: number, b: number) =>
  `M${num(x - a)} ${num(y)}a${num(a)} ${num(b)} 0 1 0 ${num(a * 2)} 0a${num(a)} ${num(b)} 0 1 0 ${num(-a * 2)} 0Z`;

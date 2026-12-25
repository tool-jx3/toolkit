/** 地圖（段落接到哪裡）與印出來的書頁 */
import {
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  type Bitmap,
  fitSize,
  line,
  mix,
  num,
  type Pt,
  paperGrain,
  path,
  polygon,
  rect,
  text,
} from '@/core/vector/kit';
import { checkBook, isSerious, type Report } from './check';
import { SKIN, type Skin } from './exportHtml';
import { type BookDoc, type Part, partName } from './model';
import { choiceLine, effectLines, numbersOf, puzzleLine, zeroText } from './numbering';
import { ENDING_LABEL } from './strings';

/* ---------- 地圖 ---------- */
const BOX_W = 190;
const BOX_H = 64;
type RoadKind = 'go' | 'fail' | 'zero';
export interface MapLayout {
  width: number;
  height: number;
  at: Map<string, { x: number; y: number }>;
  /** 每一條線經過的點（第一點是起點的底邊、最後一點是終點的頂邊）；back＝繞回上面 */
  roads: { kind: RoadKind; points: Pt[]; back: boolean }[];
}
/** 這一段連出去的線 */
function roadsOf(d: BookDoc, p: Part): { to: string; kind: RoadKind }[] {
  const out: { to: string; kind: RoadKind }[] = [];
  const add = (to: string, kind: RoadKind) => {
    if (to && to !== p.id && !out.some((x) => x.to === to)) out.push({ to, kind });
  };
  if (!p.ending)
    for (const c of p.choices) {
      add(c.to, 'go');
      if (c.roll !== 'none') add(c.fail, 'fail');
    }
  for (const s of d.stats) if ((p.change[s.id] ?? 0) < 0) add(s.zero, 'zero');
  return out;
}
/** 每一段排在第幾層：盡量讓線都往下走（繞回來的線不算），走不到的沒有 */
function columnsOf(d: BookDoc): Map<string, number> {
  const by = new Map(d.parts.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const open = new Set<string>();
  const next = new Map<string, string[]>();
  const order: string[] = [];
  /* 深度優先，自己記堆疊（段落很多時也不會太深） */
  const stack: { id: string; list: string[] }[] = [];
  const visit = (id: string) => {
    seen.add(id);
    open.add(id);
    const p = by.get(id)!;
    stack.push({
      id,
      list: roadsOf(d, p)
        .map((x) => x.to)
        .filter((x) => by.has(x)),
    });
    next.set(id, []);
  };
  visit(d.parts[0]!.id);
  while (stack.length) {
    const top = stack[stack.length - 1]!;
    const to = top.list.shift();
    if (to === undefined) {
      stack.pop();
      open.delete(top.id);
      order.unshift(top.id);
    } else if (!open.has(to)) {
      next.get(top.id)!.push(to);
      if (!seen.has(to)) visit(to);
    }
  }
  const out = new Map([[d.parts[0]!.id, 0]]);
  for (const id of order)
    for (const to of next.get(id)!) out.set(to, Math.max(out.get(to) ?? 0, (out.get(id) ?? 0) + 1));
  return out;
}
/**
 * 一層一層由上往下排。跨過好幾層的線在中間每一層都佔一個窄窄的位置，才不會穿過格子；
 * 同一層照上下兩層的位置來回排幾次，線比較不會交叉。走不到的放最下面。
 */
export function mapLayout(d: BookDoc): MapLayout {
  const row = columnsOf(d);
  const rows: { id: string; w: number }[][] = [];
  const put = (y: number, id: string, w: number) => {
    rows[y] ??= [];
    if (!rows[y].some((x) => x.id === id)) rows[y].push({ id, w });
  };
  for (const p of d.parts) if (row.has(p.id)) put(row.get(p.id)!, p.id, BOX_W);
  const links: [string, string][] = [];
  const lines: { from: string; to: string; kind: RoadKind; via: string[] }[] = [];
  for (const p of d.parts)
    for (const { to, kind } of roadsOf(d, p)) {
      const [a, b] = [row.get(p.id), row.get(to)];
      const via: string[] = [];
      /* 往同一段去的線走同一條路 */
      if (a !== undefined && b !== undefined)
        for (let y = a + 1; y < b; y++) {
          put(y, `${to}@${y}`, 24);
          via.push(`${to}@${y}`);
        }
      if (a !== undefined && b !== undefined && b > a)
        [p.id, ...via, to].reduce((x, y) => {
          links.push([x, y]);
          return y;
        });
      lines.push({ from: p.id, to, kind, via });
    }
  const spot = new Map<string, number>();
  const place = (list: { id: string; w: number }[]) => {
    const total = list.reduce((n, x) => n + x.w + 34, -34);
    let x = -total / 2;
    for (const one of list) {
      spot.set(one.id, x + one.w / 2);
      x += one.w + 34;
    }
    return total;
  };
  rows.forEach(place);
  for (let turn = 0; turn < 8; turn++) {
    const down = turn % 2 === 0;
    for (const list of down ? rows : [...rows].reverse()) {
      const key = new Map(
        list.map(({ id }) => {
          const near = links.flatMap(([a, b]) =>
            down ? (b === id ? [spot.get(a)!] : []) : a === id ? [spot.get(b)!] : [],
          );
          return [
            id,
            near.length ? near.reduce((a, b) => a + b, 0) / near.length : spot.get(id)!,
          ] as const;
        }),
      );
      list.sort((a, b) => key.get(a.id)! - key.get(b.id)!);
      place(list);
    }
  }
  const lost = d.parts.filter((p) => !row.has(p.id));
  const across = Math.max(3, Math.round(Math.max(...rows.map(place)) / (BOX_W + 34)));
  for (let i = 0; i < lost.length; i += across) {
    const list = lost.slice(i, i + across).map((p) => ({ id: p.id, w: BOX_W }));
    rows.push(list);
    place(list);
  }
  const [left, top, gy] = [40, 36, BOX_H + 58];
  const width = Math.max(560, ...rows.map(place)) + left * 2;
  const at = new Map<string, { x: number; y: number }>();
  rows.forEach((list, y) => {
    for (const { id } of list)
      at.set(id, { x: width / 2 + spot.get(id)!, y: top + BOX_H / 2 + y * gy });
  });
  const roads = lines.flatMap((l): MapLayout['roads'] => {
    const [a, b] = [at.get(l.from), at.get(l.to)];
    if (!a || !b) return [];
    const mid = l.via.map((id) => at.get(id)!);
    if (b.y > a.y) {
      const lean = (to: number, of: number) => of + Math.max(-60, Math.min(60, (to - of) * 0.25));
      const first = mid[0] ?? b;
      const last = mid[mid.length - 1] ?? a;
      return [
        {
          kind: l.kind,
          back: false,
          points: [
            [lean(first.x, a.x), a.y + BOX_H / 2],
            ...mid.map((m): Pt => [m.x, m.y]),
            [lean(last.x, b.x), b.y - BOX_H / 2],
          ],
        },
      ];
    }
    const side = b.x > a.x ? 1 : -1;
    return [
      {
        kind: l.kind,
        back: true,
        points: [
          [a.x + (BOX_W / 2) * side, a.y],
          [b.x + (BOX_W / 2) * (b.x > a.x ? -1 : 1), b.y],
        ],
      },
    ];
  });
  return { width, height: top * 2 + BOX_H + (rows.length - 1) * gy, at, roads };
}
export const BOX = { w: BOX_W, h: BOX_H };
const END_COLOR = { good: '#2f8f5b', normal: '#4a6fa5', bad: '#a83a3a' } as const;
const ROAD_COLOR = { go: '#7d8894', fail: '#c0503f', zero: '#8a5fb0' } as const;
export function mapPicture(d: BookDoc, r: Report = checkBook(d)): Picture {
  const { width, height, at, roads: lines } = mapLayout(d);
  const no = numbersOf(d);
  const bad = new Set(r.problems.filter(isSerious).flatMap((p) => ('part' in p ? [p.part] : [])));
  const roads: Shape[] = [];
  const heads: Shape[] = [];
  for (const { kind, points, back } of lines) {
    const color = ROAD_COLOR[kind];
    const [x, y] = points[points.length - 1]!;
    const n = points.length;
    let c = `M${num(points[0]![0])} ${num(points[0]![1])}`;
    /* 進去的方向：由上往下，或從左右側 */
    const into = back ? (points[0]![0] < x ? 1 : -1) : 0;
    if (back) {
      const out = x > points[0]![0] ? 1 : -1;
      c += `C${num(points[0]![0] + 60 * out)} ${num(points[0]![1])} ${num(x - 60 * into)} ${num(y)} ${num(x - 7 * into)} ${num(y)}`;
    } else
      for (let i = 1; i < n; i++) {
        const [a, b] = [points[i - 1]!, points[i]!];
        const half = (b[1] - a[1]) / 2;
        c += `C${num(a[0])} ${num(a[1] + half)} ${num(b[0])} ${num(b[1] - half)} ${num(b[0])} ${num(b[1] - (i === n - 1 ? 7 : 0))}`;
      }
    roads.push(path(c, { stroke: color, width: 2.2, dash: kind === 'go' ? undefined : [7, 6] }));
    heads.push(
      path(
        polygon(
          back
            ? [
                [x, y],
                [x - 11 * into, y - 6],
                [x - 11 * into, y + 6],
              ]
            : [
                [x, y],
                [x - 6, y - 11],
                [x + 6, y - 11],
              ],
        ),
        { fill: color },
      ),
    );
  }
  const boxes = d.parts.flatMap((p, i): Shape[] => {
    const { x, y } = at.get(p.id)!;
    const [l, t] = [x - BOX_W / 2, y - BOX_H / 2];
    const end = p.ending ? END_COLOR[p.ending] : null;
    const off = !r.depth.has(p.id);
    const name = partName(p, i);
    const size = fitSize(name, 17, BOX_W - 62, 11);
    return [
      rect(l, t, BOX_W, BOX_H, {
        fill: end ? mix(end, '#ffffff', 0.84) : i ? '#ffffff' : '#fff3cf',
        stroke: bad.has(p.id) ? '#d0362b' : (end ?? (i ? '#8f99a5' : '#b98a1d')),
        width: bad.has(p.id) ? 3.5 : 2,
        dash: off ? [6, 5] : undefined,
        radius: 9,
      }),
      text(String(no.get(p.id)), l + 25, y, 19, {
        anchor: 'middle',
        weight: 700,
        fill: end ?? '#5b6672',
      }),
      line(l + 46, t + 12, l + 46, t + BOX_H - 12, { stroke: '#c9ced4', width: 1.4 }),
      text(cutTo(name, BOX_W - 62, size), l + 56, p.ending ? y - 10 : y, size, {
        weight: 600,
        fill: '#20262d',
      }),
      ...(p.ending
        ? [text(ENDING_LABEL[p.ending], l + 56, y + 14, 12, { fill: end!, weight: 700 })]
        : []),
    ];
  });
  return { width, height, background: '#f4f5f6', items: [...roads, ...heads, ...boxes] };
}
function cutTo(t: string, max: number, size: number): string {
  if (estimateTextWidth(t, size) <= max) return t;
  let out = t;
  while (out.length > 1 && estimateTextWidth(`${out}…`, size) > max) out = out.slice(0, -1);
  return `${out}…`;
}

/* ---------- 印出來的書（A5 直式，148 × 210 公釐） ---------- */
export const PAGE = { w: 740, h: 1050, mm: { width: 148, height: 210 } };
const MARGIN = { x: 74, top: 78, bottom: 86 };
const BODY = 19;
const LEAD = 32;
type Line = { h: number; draw: (y: number) => Shape[]; stay?: boolean };
/** 一段一段排進頁面；標題不會單獨留在頁尾 */
export function bookPages(d: BookDoc, images: ReadonlyMap<string, Bitmap> = new Map()): Picture[] {
  const P = SKIN[d.look];
  const family = P.font === 'mono' ? PICTURE_MONO : PICTURE_SERIF;
  const no = numbersOf(d);
  const W = PAGE.w - MARGIN.x * 2;
  const lines: Line[] = [];
  const say = (
    t: string,
    o: { size?: number; color?: string; indent?: number; bold?: boolean } = {},
  ) => {
    const size = o.size ?? BODY;
    const x = MARGIN.x + (o.indent ?? 0);
    for (const row of wrapEstimated(t, size, W - (o.indent ?? 0)))
      lines.push({
        h: size * (LEAD / BODY),
        draw: (y) => [
          text(row, x, y, size, { family, fill: o.color ?? P.ink, weight: o.bold ? 700 : 400 }),
        ],
      });
  };
  const gap = (h: number) => lines.push({ h, draw: () => [] });
  const heading = (t: string) =>
    lines.push({
      h: 58,
      stay: true,
      draw: (y) => [
        text(t, PAGE.w / 2, y, 30, { anchor: 'middle', weight: 700, fill: P.mark, family }),
        line(PAGE.w / 2 - 120, y, PAGE.w / 2 - 44, y, { stroke: P.mark, width: 1.2, opacity: 0.6 }),
        line(PAGE.w / 2 + 44, y, PAGE.w / 2 + 120, y, { stroke: P.mark, width: 1.2, opacity: 0.6 }),
      ],
    });
  /* 規則頁 */
  if (d.intro.trim()) {
    for (const t of d.intro.trim().split('\n')) say(t);
    gap(22);
  }
  say('怎麼玩', { size: 23, color: P.mark, bold: true });
  gap(4);
  say('從第 1 段開始讀，照選項寫的號碼翻到下一段，不要照順序往下看。讀到結局就結束。');
  if (d.stats.length || d.bag.trim()) {
    gap(12);
    say('開始之前先在紙上寫下：');
    for (const s of d.stats)
      say(`${s.name}：${Math.min(s.start, s.max)}（最多 ${s.max}）${zeroText(d, no, s)}`, {
        indent: 18,
      });
    if (d.bag.trim()) say(`身上的東西：${d.bag.trim()}`, { indent: 18 });
  }
  gap(26);
  for (const p of [...d.parts].sort((a, b) => no.get(a.id)! - no.get(b.id)!)) {
    heading(String(no.get(p.id)));
    const img = p.image && images.get(p.image.id);
    if (img) {
      const k = Math.min(W / img.width, 420 / img.height);
      const [w, h] = [img.width * k, img.height * k];
      lines.push({
        h: h + 14,
        stay: true,
        draw: (y) => [
          {
            type: 'image',
            source: img.source,
            x: (PAGE.w - w) / 2,
            y: y - (h + 14) / 2,
            w,
            h,
          },
        ],
      });
    }
    for (const t of p.text.trim().split('\n')) {
      if (t.trim()) say(t);
      else gap(LEAD * 0.5);
    }
    if (p.puzzle) {
      gap(8);
      say(puzzleLine(p), { size: 17, color: P.mark });
    }
    const fx = effectLines(d, p);
    if (fx.length) {
      gap(8);
      say(fx.join('　'), { size: 17, color: P.mark });
    }
    gap(8);
    if (p.ending)
      say(`── ${ENDING_LABEL[p.ending]} ──`, { color: P.mark, bold: true, indent: 160 });
    else for (const c of p.choices) say(`・${choiceLine(d, no, c)}`, { indent: 10 });
    gap(26);
  }
  const room = PAGE.h - MARGIN.top - MARGIN.bottom;
  const pages: Shape[][] = [];
  let items: Shape[] = [];
  let y = 0;
  lines.forEach((l, i) => {
    /* 標題、圖和後面兩行放在同一頁 */
    let want = l.h;
    if (l.stay) for (let j = i + 1; j < Math.min(lines.length, i + 3); j++) want += lines[j]!.h;
    if (y > 0 && y + Math.min(want, room) > room) {
      pages.push(items);
      items = [];
      y = 0;
    }
    const s = l.draw(MARGIN.top + y + l.h / 2);
    if (!s.length && y === 0) return;
    items.push(...s);
    y += l.h;
  });
  if (items.length) pages.push(items);
  return [
    coverPage(d, P, family),
    ...pages.map(
      (body, i): Picture => ({
        width: PAGE.w,
        height: PAGE.h,
        background: P.paper,
        items: [
          ...(d.look === 'parchment' ? paperGrain(PAGE.w, PAGE.h, i, { amount: 0.5 }) : []),
          ...body,
          text(String(i + 1), PAGE.w / 2, PAGE.h - 44, 14, {
            anchor: 'middle',
            fill: P.ink,
            family: PICTURE_FONT,
            opacity: 0.6,
          }),
        ],
      }),
    ),
  ];
}
function coverPage(d: BookDoc, P: Skin, family: string): Picture {
  const title = d.title.trim() || '遊戲書';
  const [w, h] = [PAGE.w, PAGE.h];
  const size = Math.max(40, Math.min(76, ((w - 170) * 20) / estimateTextWidth(title, 20)));
  const rows = wrapEstimated(title, size, w - 170);
  const top = h * 0.36 - ((rows.length - 1) * size * 1.35) / 2;
  /* 分岔的路：從下面的一點分成幾條往上，剩一條走到標題底下 */
  const roads: Shape[] = [];
  const tree = (x: number, y: number, n: number, on: boolean) => {
    if (n > 3) {
      roads.push({
        type: 'circle',
        x,
        y,
        r: on ? 9 : 6,
        fill: on ? P.accent : P.bg,
        stroke: on ? P.accent : P.soft,
        width: 2,
      });
      return;
    }
    const s = [170, 92, 48, 25][n]!;
    for (const k of [-1, 1]) {
      const lit = on && k === [1, -1, 1, 1][n];
      const [bx, by] = [x + s * k, y - 78];
      roads.push(
        path(
          `M${num(x)} ${num(y)}C${num(x)} ${num(y - 42)} ${num(bx)} ${num(y - 34)} ${num(bx)} ${num(by)}`,
          {
            stroke: lit ? P.accent : P.soft,
            width: lit ? 4 : 1.6,
            opacity: lit ? 1 : 0.55,
          },
        ),
      );
      tree(bx, by, n + 1, lit);
    }
  };
  tree(w / 2, h - 118, 0, true);
  return {
    width: w,
    height: h,
    background: P.bg,
    items: [
      rect(34, 34, w - 68, h - 68, { stroke: P.line, width: 2 }),
      rect(44, 44, w - 88, h - 88, { stroke: P.line, width: 1 }),
      ...rows.map((t, i) =>
        text(t, w / 2, top + i * size * 1.35, size, {
          anchor: 'middle',
          weight: 800,
          fill: P.fg,
          family,
        }),
      ),
      ...(d.author.trim()
        ? [
            text(
              d.author.trim(),
              w / 2,
              top + rows.length * size * 1.35 + 6,
              fitSize(d.author.trim(), 22, w - 170),
              {
                anchor: 'middle',
                fill: P.soft,
                family,
              },
            ),
          ]
        : []),
      ...roads,
      { type: 'circle', x: w / 2, y: h - 118, r: 10, fill: P.accent },
    ],
  };
}

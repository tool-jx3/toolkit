/** 機關房的地圖（起始、解答、空房間）與主持人筆記 */
import { estimateTextWidth, num, type Picture, type Shape } from '@/core/vector';
import {
  type Dir,
  DX,
  DY,
  GLASS,
  type Mirror,
  mirrorGrid,
  PILLAR,
  PIT,
  type Puzzle,
  replay,
  type Spot,
  trace,
  WALL,
} from './core';
import { type BeamDoc, THEMES } from './model';

export const CELL = 60;
const EDGE = 40;
export const DIR_NAME = ['右', '下', '左', '上'] as const;

/** 欄的字母：A…Z */
export const colName = (x: number): string => String.fromCharCode(65 + x);
export const spotName = (s: Spot): string => `${colName(s.x)}${s.y + 1}`;

export type Version = 'start' | 'solution' | 'room';
export const VERSION_NAME: Record<Version, string> = {
  start: '起始圖',
  solution: '解答圖',
  room: '空房間',
};

const text = (
  x: number,
  y: number,
  t: string,
  size: number,
  fill: string,
  more: Partial<Extract<Shape, { type: 'text' }>> = {},
): Shape => ({ type: 'text', x, y, text: t, size, fill, anchor: 'middle', ...more });

type Theme = (typeof THEMES)[keyof typeof THEMES];

/** 一面鏡子（中心在 0,0） */
export function mirrorShapes(m: Pick<Mirror, 'o' | 'kind'>, label: string): Shape[] {
  const s = CELL;
  const items: Shape[] = [];
  const base = '#8b8f97';
  const dark = '#33373e';
  if (m.kind === 'turn' || m.kind === 'fixed')
    items.push({ type: 'circle', x: 0, y: 0, r: s * 0.42, fill: base, stroke: dark, width: 2.5 });
  else
    items.push({
      type: 'rect',
      x: -s * 0.41,
      y: -s * 0.41,
      w: s * 0.82,
      h: s * 0.82,
      radius: 6,
      fill: '#a8804f',
      stroke: dark,
      width: 2.5,
    });
  if (m.kind === 'free')
    items.push({ type: 'circle', x: 0, y: 0, r: s * 0.33, fill: base, stroke: dark, width: 2 });
  const k = s * 0.3;
  const d =
    m.o === 0
      ? `M${num(-k)} ${num(k)}L${num(k)} ${num(-k)}`
      : `M${num(-k)} ${num(-k)}L${num(k)} ${num(k)}`;
  items.push(
    { type: 'path', d, stroke: dark, width: 11, cap: 'round' },
    { type: 'path', d, stroke: '#e4f4fb', width: 6, cap: 'round' },
  );
  if (label)
    items.push(
      {
        type: 'circle',
        x: s * 0.31,
        y: s * (m.o === 0 ? 0.31 : -0.31),
        r: 11,
        fill: '#ffffff',
        stroke: dark,
        width: 2,
      },
      text(s * 0.31, s * (m.o === 0 ? 0.31 : -0.31) + 0.5, label, 15, '#1d2025', { weight: 700 }),
    );
  return items;
}

/** 牆上的東西（中心在 0,0） */
function crystal(fill: string, stroke: string): Shape[] {
  const r = CELL * 0.36;
  return [
    {
      type: 'path',
      d: `M0 ${num(-r)}L${num(r * 0.7)} ${num(-r * 0.2)}L${num(r * 0.42)} ${num(r)}L${num(-r * 0.42)} ${num(r)}L${num(-r * 0.7)} ${num(-r * 0.2)}Z`,
      fill,
      stroke,
      width: 2.5,
      join: 'round',
    },
    {
      type: 'path',
      d: `M${num(-r * 0.7)} ${num(-r * 0.2)}H${num(r * 0.7)}M0 ${num(-r)}V${num(r)}`,
      stroke,
      width: 1.2,
    },
  ];
}
const trapMark = (): Shape[] => [
  ...crystal('#d9414e', '#3d0b10'),
  { type: 'path', d: 'M-6 -4L6 10M6 -4L-6 10', stroke: '#ffffff', width: 3.5, cap: 'round' },
];
function door(p: Puzzle, s: Spot, fill: string): Shape[] {
  /* 門板順著牆 */
  const flat = s.y === 0 || s.y === p.rows - 1;
  const w = flat ? CELL * 0.86 : CELL * 0.44;
  const h = flat ? CELL * 0.44 : CELL * 0.86;
  return [
    { type: 'rect', x: -w / 2, y: -h / 2, w, h, radius: 3, fill, stroke: '#22252b', width: 2.5 },
    { type: 'circle', x: flat ? w * 0.3 : 0, y: flat ? 0 : h * 0.3, r: 3.5, fill: '#22252b' },
  ];
}
function emitterMark(color: string): Shape[] {
  return [
    { type: 'circle', x: 0, y: 0, r: CELL * 0.38, fill: '#8b8f97', stroke: '#22252b', width: 2.5 },
    { type: 'circle', x: -7, y: -7, r: 3.5, fill: '#22252b' },
    { type: 'circle', x: -7, y: 7, r: 3.5, fill: '#22252b' },
    {
      type: 'circle',
      x: CELL * 0.2,
      y: 0,
      r: CELL * 0.14,
      fill: color,
      stroke: '#22252b',
      width: 2,
    },
  ];
}
const pit = (): Shape[] => [
  { type: 'rect', x: -CELL / 2, y: -CELL / 2, w: CELL, h: CELL, fill: '#0d0e11' },
  {
    type: 'rect',
    x: -CELL / 2 + 7,
    y: -CELL / 2 + 7,
    w: CELL - 14,
    h: CELL - 14,
    stroke: '#565b64',
    width: 2,
    dash: [6, 5],
  },
];
const glass = (): Shape[] => [
  {
    type: 'rect',
    x: -CELL / 2 + 3,
    y: -CELL / 2 + 3,
    w: CELL - 6,
    h: CELL - 6,
    fill: '#a9dcee',
    stroke: '#33708a',
    width: 2.5,
    opacity: 0.8,
  },
  {
    type: 'path',
    d: `M${-CELL * 0.25} ${CELL * 0.05}L${CELL * 0.05} ${-CELL * 0.25}M${-CELL * 0.1} ${CELL * 0.25}L${CELL * 0.25} ${-CELL * 0.1}`,
    stroke: '#ffffff',
    width: 3,
  },
];
const pillar = (t: Theme): Shape[] => [
  { type: 'circle', x: 0, y: 0, r: CELL * 0.44, fill: t.wall, stroke: t.line, width: 3 },
  { type: 'circle', x: 0, y: 0, r: CELL * 0.27, stroke: t.line, width: 2 },
];

const put = (s: Spot, items: Shape[], rotate = 0): Shape => ({
  type: 'group',
  x: (s.x + 0.5) * CELL,
  y: (s.y + 0.5) * CELL,
  rotate: rotate || undefined,
  items,
});

/** 光束的路徑（格子中心；起點與終點在牆的邊上） */
export function beamPath(points: readonly Spot[]): string {
  const at = points.map((s) => ({ x: (s.x + 0.5) * CELL, y: (s.y + 0.5) * CELL }));
  const pull = (i: number, j: number, k: number) => {
    const a = at[i];
    const b = at[j];
    if (!a || !b) return;
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    a.x += ((b.x - a.x) / l) * CELL * k;
    a.y += ((b.y - a.y) / l) * CELL * k;
  };
  pull(0, 1, 0.3);
  pull(at.length - 1, at.length - 2, 0.3);
  return at.map((q, i) => `${i ? 'L' : 'M'}${num(q.x)} ${num(q.y)}`).join('');
}

const beamShapes = (d: BeamDoc, points: readonly Spot[]): Shape[] => {
  const path = beamPath(points);
  return [
    {
      type: 'path',
      d: path,
      stroke: d.beamColor,
      width: 16,
      opacity: 0.35,
      join: 'round',
      cap: 'round',
    },
    { type: 'path', d: path, stroke: d.beamColor, width: 7, join: 'round', cap: 'round' },
    { type: 'path', d: path, stroke: '#ffffff', width: 2, opacity: 0.8, join: 'round' },
  ];
};

export interface RoomPicture {
  picture: Picture;
  /** 格子 (0,0) 的左上角 */
  origin: Spot;
}

export function roomPicture(d: BeamDoc, version: Version, { bare = false } = {}): RoomPicture {
  const p = d.puzzle;
  const t = THEMES[d.theme];
  const { cols, rows } = p;
  const m = d.labels ? EDGE : 0;
  const origin = { x: m, y: m };
  const items: Shape[] = [
    { type: 'rect', x: 0, y: 0, w: cols * CELL, h: rows * CELL, fill: t.floor },
  ];
  let grid = '';
  for (let x = 1; x < cols; x++) grid += `M${x * CELL} 0V${rows * CELL}`;
  for (let y = 1; y < rows; y++) grid += `M0 ${y * CELL}H${cols * CELL}`;
  items.push({ type: 'path', d: grid, stroke: t.line, width: 1.5 });
  let walls = '';
  [...p.cells].forEach((c, i) => {
    const s = { x: i % cols, y: Math.floor(i / cols) };
    if (c === WALL) walls += `M${s.x * CELL} ${s.y * CELL}h${CELL}v${CELL}h${-CELL}Z`;
    else if (c === PILLAR) items.push(put(s, pillar(t)));
    else if (c === PIT) items.push(put(s, pit()));
    else if (c === GLASS) items.push(put(s, glass()));
  });
  items.push({ type: 'path', d: walls, fill: t.wall, stroke: t.wall, width: 1 });

  const mirrors = version === 'solution' ? p.solved : p.start;
  const beam = trace(p, mirrorGrid(p, mirrors));
  if (!bare && version !== 'room' && (version === 'solution' || d.startBeam))
    items.push(...beamShapes(d, beam.points));
  items.push(
    put(p.emitter, emitterMark(d.beamColor), p.emitter.dir * 90),
    put(p.target, crystal(version === 'solution' && !bare ? '#ffe27a' : '#9fd8e8', '#20424d')),
    ...p.traps.map((s) => put(s, trapMark())),
    put(p.entry, door(p, p.entry, '#b98b52')),
    put(p.exit, door(p, p.exit, '#d9b13b')),
  );
  if (!bare && version !== 'room') {
    if (version === 'solution')
      p.start.forEach((s, i) => {
        const g = p.solved[i] as Mirror;
        if (s.x === g.x && s.y === g.y) return;
        /* 原本的位置：虛線框＋號碼 */
        items.push(
          put(s, [
            {
              type: 'rect',
              x: -CELL * 0.38,
              y: -CELL * 0.38,
              w: CELL * 0.76,
              h: CELL * 0.76,
              radius: 6,
              stroke: t.ink,
              width: 2.5,
              dash: [6, 5],
            },
            text(0, 1, String(i + 1), 20, t.ink, { weight: 700 }),
          ]),
        );
      });
    items.push(...mirrors.map((s, i) => put(s, mirrorShapes(s, String(i + 1)))));
  }

  const out: Shape[] = [{ type: 'group', x: origin.x, y: origin.y, items }];
  if (d.labels) {
    for (let x = 0; x < cols; x++) {
      const px = m + (x + 0.5) * CELL;
      out.push(
        text(px, m / 2, colName(x), 20, t.ink),
        text(px, m * 1.5 + rows * CELL, colName(x), 20, t.ink),
      );
    }
    for (let y = 0; y < rows; y++) {
      const py = m + (y + 0.5) * CELL;
      out.push(
        text(m / 2, py, String(y + 1), 20, t.ink),
        text(m * 1.5 + cols * CELL, py, String(y + 1), 20, t.ink),
      );
    }
  }
  const width = cols * CELL + m * 2;
  let height = rows * CELL + m * 2;
  if (d.legend && !bare && version !== 'room') {
    const list: [string, Shape[]][] = [
      [`${d.beamName || '光'}的源頭`, emitterMark(d.beamColor)],
      ['水晶（打到就開門）', crystal('#9fd8e8', '#20424d')],
    ];
    if (p.traps.length) list.push(['陷阱水晶', trapMark()]);
    const kinds = new Set(mirrors.map((x) => x.kind));
    if (kinds.has('turn')) list.push(['只能轉的鏡子', mirrorShapes({ o: 0, kind: 'turn' }, '')]);
    if (kinds.has('push')) list.push(['只能推的鏡子', mirrorShapes({ o: 0, kind: 'push' }, '')]);
    if (kinds.has('free'))
      list.push(['能推也能轉的鏡子', mirrorShapes({ o: 0, kind: 'free' }, '')]);
    if (p.cells.includes(PILLAR)) list.push(['柱子', pillar(t)]);
    if (p.cells.includes(PIT)) list.push(['坑（光過得去）', pit()]);
    if (p.cells.includes(GLASS)) list.push(['玻璃（光過得去）', glass()]);
    list.push(
      ['入口', door(p, { x: 1, y: 0 }, '#b98b52')],
      ['打開的門', door(p, { x: 1, y: 0 }, '#d9b13b')],
    );
    let x = 24;
    let y = height + 22;
    for (const [label, icon] of list) {
      const w = 44 + estimateTextWidth(label, 20) + 26;
      if (x + w > width - 10 && x > 24) {
        x = 24;
        y += 46;
      }
      out.push(
        { type: 'group', x: x + 18, y, scale: 0.6, items: icon },
        text(x + 44, y, label, 20, t.ink, { anchor: 'start' }),
      );
      x += w;
    }
    height = y + 34;
  }
  return { picture: { width, height, background: t.paper, items: out }, origin };
}

/* ---------- 主持人筆記 ---------- */

export interface StepNote {
  text: string;
  warn: string | null;
}

export function stepNotes(d: BeamDoc): StepNote[] {
  const p = d.puzzle;
  const beam = d.beamName || '光';
  let mirrors = p.start;
  return replay(p).map((s, i) => {
    const mv = p.moves[i] as Puzzle['moves'][number];
    const from = mirrors[mv.m] as Mirror;
    const to = s.mirrors[mv.m] as Mirror;
    mirrors = s.mirrors;
    const name = `鏡子 ${mv.m + 1}`;
    const text =
      mv.type === 'turn'
        ? `${name}（${spotName(from)}）轉成「${to.o === 0 ? '／' : '＼'}」`
        : `${name}（${spotName(from)}）往${DIR_NAME[mv.dir as Dir]}推 ${mv.n} 格，到 ${spotName(to)}`;
    const warn = [
      s.trap >= 0 ? `途中${beam}會打到 ${spotName(p.traps[s.trap] as Spot)} 的陷阱水晶` : '',
      s.crosses ? `要穿過${beam}，或推的時候會被掃到` : '',
    ].filter(Boolean);
    return { text, warn: warn.length ? warn.join('；') : null };
  });
}

/** 起始時光束經過的格子（連續的合成一段） */
export function beamSquares(p: Puzzle, mirrors: readonly Mirror[]): string {
  const b = trace(p, mirrorGrid(p, mirrors));
  const out: string[] = [];
  for (let i = 0; i + 1 < b.points.length; i++) {
    const a = b.points[i] as Spot;
    const z = b.points[i + 1] as Spot;
    const dx = Math.sign(z.x - a.x);
    const dy = Math.sign(z.y - a.y);
    /* 頭尾的牆不算 */
    const s = i === 0 ? { x: a.x + dx, y: a.y + dy } : a;
    const e = i + 2 === b.points.length ? { x: z.x - dx, y: z.y - dy } : z;
    if ((e.x - s.x) * dx < 0 || (e.y - s.y) * dy < 0) continue;
    out.push(s.x === e.x && s.y === e.y ? spotName(s) : `${spotName(s)}～${spotName(e)}`);
  }
  return out.join('，');
}

/** 改動一面鏡子就會打到的陷阱（主持人先知道哪裡危險） */
export function riskyMoves(p: Puzzle): string[] {
  const out: string[] = [];
  p.start.forEach((m, i) => {
    const say = (what: string, next: Mirror) => {
      const b = trace(
        p,
        mirrorGrid(
          p,
          p.start.map((v, k) => (k === i ? next : v)),
        ),
      );
      const t = p.traps.findIndex((s) => s.x === b.end.x && s.y === b.end.y);
      if (t >= 0)
        out.push(`一開始就把鏡子 ${i + 1} ${what}，會打到 ${spotName(p.traps[t] as Spot)} 的陷阱`);
    };
    if (m.kind === 'turn' || m.kind === 'free') say('轉過去', { ...m, o: m.o === 0 ? 1 : 0 });
    if (m.kind === 'push' || m.kind === 'free')
      for (const dir of [0, 1, 2, 3] as const) {
        const x = m.x + DX[dir];
        const y = m.y + DY[dir];
        const back = p.cells[(m.y - DY[dir]) * p.cols + m.x - DX[dir]];
        if (
          p.cells[y * p.cols + x] !== '.' ||
          back !== '.' ||
          p.start.some((v) => v.x === x && v.y === y)
        )
          continue;
        say(`往${DIR_NAME[dir]}推一格`, { ...m, x, y });
      }
  });
  return out;
}

export function gmText(d: BeamDoc): string {
  const p = d.puzzle;
  const beam = d.beamName || '光';
  const notes = stepNotes(d);
  const risky = riskyMoves(p);
  return [
    `${d.title || '光束機關'}：主持人筆記`,
    '',
    d.intro,
    '',
    `房間 ${p.cols} × ${p.rows} 格。${beam}從 ${spotName(p.emitter)} 往${DIR_NAME[p.emitter.dir]}射出。水晶在 ${spotName(p.target)}，打開的門在 ${spotName(p.exit)}，入口在 ${spotName(p.entry)}。`,
    `起始時${beam}經過：${beamSquares(p, p.start)}。`,
    `最少要動 ${p.least} 面鏡子。`,
    '',
    `一種解法（${notes.length} 步${p.unsafe ? '；找不到完全不碰陷阱的順序' : '；照這個順序不會碰到陷阱'}）：`,
    ...notes.map((s, i) => `${i + 1}. ${s.text}${s.warn ? `（注意：${s.warn}）` : ''}`),
    '',
    ...(risky.length ? ['危險的動作：', ...risky.map((r) => `- ${r}`), ''] : []),
    '規則：',
    `- ${beam}一直都在。鏡子兩面都會反射，轉 90 度。`,
    '- 方的底座推得動，圓的底座轉得動；推的人要站在鏡子的另一邊，前面那格要是空的地板。',
    '- 牆與柱子擋光也擋人。坑與玻璃光過得去，人與鏡子過不去。',
    '- 可能還有別的解法，照玩家的做法判斷就好。',
  ].join('\n');
}

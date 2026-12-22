/**
 * 範例地圖「廢棄修道院的地下」：全部用程式畫（本站自己設計的格局），32 × 24 格、每格 50 px。
 * 附房間的範圍、幾個地點標記與隊伍的起點，開了就能試每一種揭開的方式。
 */
import { canvasToBlob, makeCanvas } from '@/core/image';
import { createRandom } from '@/core/timeline/random';
import { context } from './compose';
import type { Ctx } from './draw';
import type { GridSettings, MapRoom, Mark, XY } from './model';

export interface SampleMap {
  blob: Blob;
  grid: GridSettings;
  rooms: MapRoom[];
  marks: Mark[];
  start: XY;
}

const CELL = 50;
const COLS = 32;
const ROWS = 24;

type Floor = 'stone' | 'tile' | 'earth' | 'wood';
interface Space {
  name: string;
  /** 格 */
  x: number;
  y: number;
  w: number;
  h: number;
  floor: Floor;
  gm?: boolean;
  /** 走廊：不列進房間清單 */
  hall?: boolean;
}

const SPACES: readonly Space[] = [
  { name: '下樓的石階', x: 2, y: 10, w: 4, h: 4, floor: 'stone' },
  { name: '', x: 6, y: 11, w: 5, h: 2, floor: 'stone', hall: true },
  { name: '集會廳', x: 11, y: 7, w: 9, h: 10, floor: 'tile' },
  { name: '', x: 15, y: 3, w: 2, h: 4, floor: 'stone', hall: true },
  { name: '藏書室', x: 12, y: 1, w: 10, h: 3, floor: 'wood' },
  { name: '', x: 20, y: 11, w: 4, h: 2, floor: 'stone', hall: true },
  { name: '地下水池', x: 24, y: 8, w: 7, h: 8, floor: 'stone' },
  { name: '', x: 15, y: 17, w: 2, h: 2, floor: 'earth', hall: true },
  { name: '墓室', x: 9, y: 19, w: 12, h: 4, floor: 'earth' },
  { name: '修士的寢室', x: 2, y: 2, w: 7, h: 5, floor: 'wood' },
  { name: '', x: 7, y: 7, w: 2, h: 4, floor: 'stone', hall: true },
  { name: '密室', x: 24, y: 18, w: 5, h: 4, floor: 'tile', gm: true },
  { name: '', x: 21, y: 20, w: 3, h: 1, floor: 'earth', hall: true, gm: true },
];

const FLOOR: Record<Floor, { base: string; line: string; tones: readonly string[] }> = {
  stone: { base: '#a29a8c', line: '#857d70', tones: ['#aaa294', '#9b9385', '#a59d90', '#938b7d'] },
  tile: { base: '#b9a98a', line: '#94866a', tones: ['#c1b293', '#ae9e7f', '#b8a98c', '#c7b99b'] },
  earth: { base: '#8f7b62', line: '#7a6851', tones: ['#957f66', '#87735b', '#8d7961', '#9a866d'] },
  wood: { base: '#a37c54', line: '#7c5c3b', tones: ['#aa845c', '#9a744d', '#a57f58', '#93704a'] },
};
const ROCK = '#3c3836';
const WALL = '#26221f';

const box = (s: Space) => [s.x * CELL, s.y * CELL, s.w * CELL, s.h * CELL] as const;

/** 地板：每一格一點色差；木地板是橫的長條 */
function floor(ctx: Ctx, s: Space, rnd: () => number) {
  const f = FLOOR[s.floor];
  const [x0, y0, w, h] = box(s);
  ctx.fillStyle = f.base;
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = f.line;
  ctx.lineWidth = 1.2;
  if (s.floor === 'wood') {
    for (let y = y0; y < y0 + h; y += CELL / 4) {
      let x = x0 - rnd() * CELL * 2;
      while (x < x0 + w) {
        const len = CELL * (1.6 + rnd() * 1.6);
        const a = Math.max(x0, x);
        const b = Math.min(x0 + w, x + len);
        if (b > a) {
          ctx.fillStyle = f.tones[Math.floor(rnd() * f.tones.length)];
          ctx.fillRect(a, y, b - a, CELL / 4);
          ctx.strokeRect(a, y, b - a, CELL / 4);
        }
        x += len;
      }
    }
    return;
  }
  const n = s.floor === 'tile' ? 2 : 1;
  const step = CELL / n;
  for (let y = y0; y < y0 + h; y += step)
    for (let x = x0; x < x0 + w; x += step) {
      ctx.fillStyle = f.tones[Math.floor(rnd() * f.tones.length)];
      ctx.fillRect(x, y, step, step);
      if (s.floor !== 'earth') ctx.strokeRect(x, y, step, step);
    }
  /* 裂痕與碎石 */
  for (let i = 0; i < s.w * s.h * 1.4; i++) {
    const x = x0 + rnd() * w;
    const y = y0 + rnd() * h;
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,248,230,.14)' : 'rgba(30,22,14,.16)';
    ctx.beginPath();
    ctx.ellipse(x, y, 1.5 + rnd() * 5, 1 + rnd() * 3, rnd() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 岩壁：底色上斜的短刻線 */
function rock(ctx: Ctx, rnd: () => number) {
  const W = COLS * CELL;
  const H = ROWS * CELL;
  ctx.fillStyle = ROCK;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const len = 6 + rnd() * 16;
    ctx.strokeStyle = rnd() < 0.5 ? 'rgba(255,240,220,.05)' : 'rgba(0,0,0,.2)';
    ctx.lineWidth = 1 + rnd() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * 0.8, y - len * 0.6);
    ctx.stroke();
  }
}

/** 牆：兩個空間都不佔的那一側畫粗線（走廊接房間的地方自然是開口） */
function walls(ctx: Ctx) {
  const open = new Set<string>();
  for (const s of SPACES)
    for (let y = s.y; y < s.y + s.h; y++)
      for (let x = s.x; x < s.x + s.w; x++) open.add(`${x},${y}`);
  ctx.strokeStyle = WALL;
  ctx.lineWidth = 9;
  ctx.lineCap = 'square';
  ctx.beginPath();
  for (const key of open) {
    const [x, y] = key.split(',').map(Number);
    const X = x * CELL;
    const Y = y * CELL;
    const line = (dx: number, dy: number, ax: number, ay: number, bx: number, by: number) => {
      if (open.has(`${x + dx},${y + dy}`)) return;
      ctx.moveTo(X + ax * CELL, Y + ay * CELL);
      ctx.lineTo(X + bx * CELL, Y + by * CELL);
    };
    line(0, -1, 0, 0, 1, 0);
    line(0, 1, 0, 1, 1, 1);
    line(-1, 0, 0, 0, 0, 1);
    line(1, 0, 1, 0, 1, 1);
  }
  /* 暗門：從墓室這邊看是牆 */
  ctx.moveTo(21 * CELL, 20 * CELL);
  ctx.lineTo(21 * CELL, 21 * CELL);
  ctx.stroke();
}

const at = (x: number, y: number): [number, number] => [x * CELL, y * CELL];

function plate(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, r = 4) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,14,8,.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function furniture(ctx: Ctx, rnd: () => number) {
  /* 石階 */
  for (let i = 0; i < 6; i++) {
    const [x, y] = at(2, 10.5);
    ctx.fillStyle = `rgba(20,16,12,${0.5 - i * 0.075})`;
    ctx.fillRect(x + 6 + i * 20, y, 20, CELL * 3);
    ctx.strokeStyle = 'rgba(20,16,12,.6)';
    ctx.strokeRect(x + 6 + i * 20, y, 20, CELL * 3);
  }
  /* 集會廳：柱子、祭壇、長椅 */
  for (const [cx, cy] of [
    [12.5, 8.5],
    [18.5, 8.5],
    [12.5, 15.5],
    [18.5, 15.5],
  ]) {
    const [x, y] = at(cx, cy);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath();
    ctx.arc(x + 4, y + 5, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ded5c1';
    ctx.strokeStyle = '#5b5344';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  plate(ctx, ...at(14.5, 8), CELL * 2, CELL, '#7e2f33');
  plate(ctx, ...at(14.8, 8.2), CELL * 1.4, CELL * 0.6, '#d8c48a');
  for (let r = 0; r < 4; r++)
    for (const x of [13, 16.3])
      plate(ctx, ...at(x, 10.3 + r * 1.2), CELL * 1.8, CELL * 0.45, '#6d4a2c');
  /* 藏書室：書架 */
  for (let i = 0; i < 7; i++) {
    if (i === 2) continue;
    const [x, y] = at(12.3 + i * 1.4, 1.15);
    plate(ctx, x, y, CELL * 1.2, CELL * 0.5, '#593a20');
    for (let b = 0; b < 8; b++) {
      ctx.fillStyle = ['#8c3b32', '#3f5d6b', '#74803c', '#b28b45', '#5a4169'][
        Math.floor(rnd() * 5)
      ];
      ctx.fillRect(x + 4 + b * 6.6, y + 4, 5, CELL * 0.5 - 8);
    }
  }
  plate(ctx, ...at(18.5, 2.4), CELL * 1.8, CELL, '#7a5431');
  /* 水池 */
  {
    const [x, y] = at(25.2, 9.2);
    const w = CELL * 4.6;
    const h = CELL * 5.6;
    plate(ctx, x - 12, y - 12, w + 24, h + 24, '#c3baa6', 26);
    const water = ctx.createRadialGradient(
      x + w / 2,
      y + h / 2,
      20,
      x + w / 2,
      y + h / 2,
      h * 0.62,
    );
    water.addColorStop(0, '#1d4d5c');
    water.addColorStop(1, '#3f8a92');
    ctx.fillStyle = water;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(214,240,238,.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const rx = x + 30 + rnd() * (w - 60);
      const ry = y + 24 + rnd() * (h - 48);
      ctx.beginPath();
      ctx.ellipse(rx, ry, 12 + rnd() * 16, 4 + rnd() * 4, 0, 0.2, 2.8);
      ctx.stroke();
    }
  }
  /* 墓室：石棺 */
  for (let i = 0; i < 4; i++) {
    const [x, y] = at(10 + i * 2.7, 19.7);
    plate(ctx, x, y, CELL * 1.1, CELL * 2.3, '#b9b2a3', 10);
    ctx.strokeStyle = 'rgba(60,54,44,.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + CELL * 0.55, y + 20);
    ctx.lineTo(x + CELL * 0.55, y + 74);
    ctx.moveTo(x + CELL * 0.28, y + 38);
    ctx.lineTo(x + CELL * 0.82, y + 38);
    ctx.stroke();
  }
  /* 寢室：床與箱子 */
  for (let i = 0; i < 3; i++) {
    const [x, y] = at(2.4 + i * 2.2, 2.3);
    plate(ctx, x, y, CELL * 1.2, CELL * 2.1, '#5d4027');
    plate(ctx, x + 5, y + 6, CELL * 1.2 - 10, CELL * 0.45, '#ebe3cf');
    plate(ctx, x + 5, y + 34, CELL * 1.2 - 10, CELL * 1.25, i === 1 ? '#5f6f52' : '#7b5a4b');
  }
  plate(ctx, ...at(2.5, 5.6), CELL * 1.4, CELL * 0.8, '#8a5f33');
  /* 密室：魔法陣 */
  {
    const [x, y] = at(26.5, 20);
    ctx.strokeStyle = '#8f2430';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 78, 0, Math.PI * 2);
    ctx.moveTo(x + 62, y);
    ctx.arc(x, y, 62, 0, Math.PI * 2);
    for (let i = 0; i <= 5; i++) {
      const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
      const px = x + Math.cos(a) * 62;
      const py = y + Math.sin(a) * 62;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
}

const MARKS: readonly Omit<Mark, 'id'>[] = [
  {
    x: 15.5 * CELL,
    y: 8.5 * CELL,
    icon: 'clue',
    name: '祭壇',
    note: '底下壓著一頁日記：「水退下去的時候，門就會出現。」',
    show: 'name',
  },
  {
    x: 27.5 * CELL,
    y: 12.5 * CELL,
    icon: 'danger',
    name: '水裡的影子',
    note: '有人靠近水邊時出現。逃到集會廳就不會追過來。',
    show: 'icon',
  },
  {
    x: 21.5 * CELL,
    y: 20.5 * CELL,
    icon: 'door',
    name: '暗門',
    note: '第四具石棺後面，推開棺蓋才找得到。',
    show: 'gm',
  },
];

const START: XY = { x: 4.5 * CELL, y: 11.5 * CELL };

export async function drawSample(): Promise<SampleMap> {
  const c = makeCanvas(COLS * CELL, ROWS * CELL);
  const ctx = context(c);
  const { next: rnd } = createRandom(20261222);
  rock(ctx, rnd);
  for (const s of SPACES) floor(ctx, s, rnd);
  /* 牆邊的陰影 */
  for (const s of SPACES) {
    const [x, y, w] = box(s);
    if (s.hall) continue;
    const g = ctx.createLinearGradient(0, y, 0, y + 26);
    g.addColorStop(0, 'rgba(10,8,6,.42)');
    g.addColorStop(1, 'rgba(10,8,6,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, 26);
  }
  furniture(ctx, rnd);
  walls(ctx);
  return {
    blob: await canvasToBlob(c, 'image/png'),
    grid: { kind: 'square', size: CELL, x: 0, y: 0 },
    rooms: SPACES.filter((s) => !s.hall).map((s, i) => {
      const [x, y, w, h] = box(s);
      return {
        id: `room${i + 1}`,
        name: s.name,
        gm: !!s.gm,
        pts: [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ] as [number, number][],
      };
    }),
    marks: MARKS.map((m, i) => ({ ...m, id: `mark${i + 1}` })),
    start: { ...START },
  };
}

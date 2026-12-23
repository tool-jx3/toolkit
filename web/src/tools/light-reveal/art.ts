import type { Picture, Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  createRandom,
  line,
  linear,
  mix,
  type Pt,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
  text,
} from '@/core/vector/kit';
import { H, type LightDoc, type Mark, W } from './model';

type Bitmaps = ReadonlyMap<string, ImageBitmap>;
export const HAND = 'LXGW WenKai TC';

const stains = (seed: string, n: number, color: string, a = 0.22): Shape[] => {
  const r = createRandom(`stain-${seed}`);
  return Array.from({ length: n }, () => {
    const [x, y, s] = [r.range(0, W), r.range(0, H), r.range(60, 260)];
    return circle(x, y, s, { fill: radial(x, y, s, [0, alpha(color, a)], [1, alpha(color, 0)]) });
  });
};
const crack = (seed: string, x: number, y: number, len: number, turn: number): Shape => {
  const r = createRandom(`crack-${seed}`);
  const pts: Pt[] = [[x, y]];
  let a = turn;
  for (let i = 0; i < len; i++) {
    a += r.signed() * 0.7;
    const [px, py] = pts.at(-1)!;
    pts.push([px + Math.cos(a) * r.range(14, 36), py + Math.sin(a) * r.range(14, 36)]);
  }
  return path(polygon(pts, false), { stroke: '#2b2320', width: 2.4, opacity: 0.6, join: 'round' });
};

function room(seed: number): Shape[] {
  const out: Shape[] = [rect(0, 0, W, H, { fill: '#8c8f78' })];
  /* 直條壁紙 */
  for (let x = 0; x < W; x += 64) {
    out.push(rect(x, 0, 32, 560, { fill: '#83866f' }));
    for (let y = 40; y < 540; y += 96)
      out.push(
        path(`M${x + 48} ${y}q10 12 0 26q-10 -14 0 -26zM${x + 48} ${y + 26}v14`, {
          fill: '#6e7360',
          stroke: '#6e7360',
          width: 2,
        }),
      );
  }
  out.push(...stains(`room${seed}`, 9, '#4a3a22'));
  /* 踢腳板與木地板 */
  out.push(
    rect(0, 545, W, 34, { fill: '#5b4531' }),
    line(0, 548, W, 548, { stroke: '#7a6048', width: 3 }),
    rect(0, 579, W, H - 579, { fill: '#6b5038' }),
  );
  const r = createRandom(`floor-${seed}`);
  for (let y = 579, k = 0; y < H; y += 44, k++) {
    out.push(line(0, y, W, y, { stroke: '#3f2d1e', width: 3 }));
    for (let x = r.range(40, 260); x < W; x += r.range(220, 380))
      out.push(line(x, y, x, y + 44, { stroke: '#3f2d1e', width: 3 }));
    out.push(rect(0, y + 2, W, 40, { fill: k % 2 ? '#725740' : '#65492f', opacity: 0.35 }));
  }
  /* 畫框、鏡子、櫃子 */
  out.push(
    rect(558, 110, 190, 240, { fill: '#4d3520', radius: 6 }),
    rect(574, 126, 158, 208, { fill: linear(574, 126, 732, 334, [0, '#7f8f95'], [1, '#4c585d']) }),
    line(600, 300, 700, 160, { stroke: '#a7b7bd', width: 8, opacity: 0.5 }),
    rect(110, 380, 250, 230, { fill: '#5a3f29', radius: 4 }),
    rect(100, 366, 270, 22, { fill: '#6d4e34', radius: 3 }),
    rect(126, 404, 218, 86, { fill: '#6a4b32', stroke: '#3f2a19', width: 3 }),
    rect(126, 504, 218, 86, { fill: '#6a4b32', stroke: '#3f2a19', width: 3 }),
    circle(235, 447, 8, { fill: '#c2a25a' }),
    circle(235, 547, 8, { fill: '#c2a25a' }),
  );
  return out;
}
function cellar(seed: number): Shape[] {
  const r = createRandom(`cellar-${seed}`);
  const out: Shape[] = [rect(0, 0, W, H, { fill: '#3e3f42' })];
  for (let y = 0, k = 0; y < H; y += 80, k++)
    for (let x = k % 2 ? -70 : 0; x < W; ) {
      const w = r.range(110, 190);
      out.push(
        rect(x + 3, y + 3, w - 6, 74, {
          fill: mix('#6c6c69', '#84827a', r.next()),
          radius: 10,
        }),
        path(`M${x + 14} ${y + 10}h${w - 40}`, { stroke: '#a19f94', width: 3, opacity: 0.35 }),
      );
      x += w;
    }
  out.push(...stains(`cellar${seed}`, 12, '#1b2417', 0.4), crack(`c${seed}`, 820, 60, 12, 1.4));
  /* 鐵環與鎖鏈 */
  out.push(circle(980, 250, 26, { stroke: '#2a2622', width: 10 }));
  for (let i = 0; i < 9; i++)
    out.push(
      rect(971 - (i % 2 ? 4 : 0), 276 + i * 30, i % 2 ? 26 : 16, 36, {
        stroke: '#2a2622',
        width: 7,
        radius: 12,
      }),
    );
  return out;
}
function plaster(seed: number): Shape[] {
  const r = createRandom(`plaster-${seed}`);
  const out: Shape[] = [
    rect(0, 0, W, H, { fill: '#c6bfae' }),
    ...stains(`plaster${seed}`, 14, '#7a6a4a', 0.28),
    ...paperGrain(W, H, seed, { amount: 1.6 }),
  ];
  for (let i = 0; i < 5; i++) {
    const [x, y] = [r.range(80, W - 80), r.range(60, H - 60)];
    const pts = Array.from({ length: 10 }, (_, k): Pt => {
      const a = (k / 10) * Math.PI * 2;
      const s = r.range(30, 95);
      return [x + Math.cos(a) * s * 1.4, y + Math.sin(a) * s];
    });
    out.push(path(smooth(pts, true), { fill: '#8f5a43', stroke: '#e2dccd', width: 5 }));
    for (let k = -2; k < 3; k++)
      out.push(
        line(x - 34, y + k * 13, x + 34, y + k * 13, { stroke: '#6b3f2e', width: 2, opacity: 0.6 }),
      );
  }
  for (let i = 0; i < 4; i++)
    out.push(crack(`p${seed}-${i}`, r.range(100, W - 100), r.range(0, 300), 14, 1.3));
  return out;
}
/** 亮著燈的底圖 */
export function scenePicture(d: LightDoc, images: Bitmaps): Picture {
  const img = d.image ? images.get(d.image.id) : undefined;
  let items: Shape[];
  if (d.scene === 'image' && img) {
    const k = Math.max(W / img.width, H / img.height);
    const [w, h] = [W / k, H / k];
    items = [
      {
        type: 'image',
        source: img,
        crop: { x: (img.width - w) / 2, y: (img.height - h) / 2, w, h },
        x: 0,
        y: 0,
        w: W,
        h: H,
      },
    ];
  } else
    items =
      d.scene === 'cellar' ? cellar(d.seed) : d.scene === 'room' ? room(d.seed) : plaster(d.seed);
  return { width: W, height: H, background: '#77746a', items };
}

/** 一個痕跡（中心在自己的位置）；glow：會發光 */
function markShape(m: Mark, glow: boolean): Shape {
  const inside: Shape[] = [];
  if (m.kind === 'text') {
    const lines = m.text.split('\n');
    lines.forEach((l, i) => {
      const y = (i - (lines.length - 1) / 2) * m.size * 1.15;
      const p = { anchor: 'middle', family: HAND, weight: 700 } as const;
      if (glow)
        inside.push(
          text(l, 0, y, m.size, {
            ...p,
            fill: m.color,
            stroke: alpha(m.color, 0.22),
            width: m.size * 0.24,
          }),
        );
      inside.push(
        text(l, 0, y, m.size, { ...p, fill: glow ? mix(m.color, '#ffffff', 0.35) : m.color }),
      );
    });
  } else if (m.kind === 'emblem') {
    if (glow)
      inside.push(
        circle(0, 0, m.size * 0.75, {
          fill: radial(0, 0, m.size * 0.75, [0, alpha(m.color, 0.35)], [1, alpha(m.color, 0)]),
        }),
      );
    inside.push(
      emblem(m.emblem, 0, 0, m.size, { fill: glow ? mix(m.color, '#ffffff', 0.25) : m.color }),
    );
  } else {
    /* 六個腳印，往上走 */
    const k = m.size / 100;
    for (let i = 0; i < 6; i++) {
      const [x, y] = [(i % 2 ? 17 : -17) * k, (2.5 - i) * 46 * k];
      inside.push({
        type: 'group',
        x,
        y,
        scale: k * 0.42,
        rotate: i % 2 ? 8 : -8,
        mirror: i % 2 === 0,
        opacity: 0.95 - i * 0.09,
        items: [
          path(
            'M-14 -40C6 -58 26 -40 24 -12C22 12 10 18 10 38C8 58 -18 58 -20 36C-22 14 -30 -22 -14 -40Z',
            { fill: m.color },
          ),
          ...[
            [-16, -56, 6],
            [-3, -64, 7],
            [11, -63, 7],
            [24, -55, 8],
          ].map(([a, b, c]) => circle(a!, b!, c!, { fill: m.color })),
          circle(-26, -44, 5, { fill: m.color }),
        ],
      });
    }
  }
  return {
    type: 'group',
    x: m.x,
    y: m.y,
    rotate: m.rotate,
    items: inside,
    opacity: glow ? 1 : 0.88,
  };
}
/** 只有痕跡（透明） */
export const marksPicture = (d: LightDoc): Picture => ({
  width: W,
  height: H,
  items: d.marks.map((m) => markShape(m, d.light === 'uv')),
});
/** 痕跡佔多大（拖曳的框、判斷有沒有照到） */
export function markBox(m: Mark): [number, number] {
  const lines = m.text.split('\n');
  const [w, h] =
    m.kind === 'text'
      ? [Math.max(1, ...lines.map((l) => [...l].length)) * m.size, lines.length * m.size * 1.2]
      : m.kind === 'emblem'
        ? [m.size, m.size]
        : [m.size * 0.8, m.size * 3];
  const a = (m.rotate * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
  return [w * c + h * s, w * s + h * c];
}
/** 光的顏色：蓋在照亮的地方 */
export const TINT = {
  torch: 'rgba(255,244,214,0.12)',
  uv: 'rgba(70,30,190,0.42)',
  candle: 'rgba(255,150,50,0.22)',
} as const;
/** lit：全部照亮（解答）；不然是沒開燈的樣子 */
export function wholePicture(d: LightDoc, images: Bitmaps, lit: boolean): Picture {
  const base = scenePicture(d, images);
  const items: Shape[] = [...base.items];
  if (lit) {
    if (d.light !== 'torch') items.push(rect(0, 0, W, H, { fill: TINT[d.light] }));
    items.push(...marksPicture(d).items);
  } else items.push(rect(0, 0, W, H, { fill: '#050509', opacity: 1 - d.dim / 100 }));
  return { ...base, items };
}

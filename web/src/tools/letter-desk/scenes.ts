/** 會動的背景：14 種，全部自己畫（1600 × 1000；主角放在左邊，信紙擋不到） */
import type { Shape } from '@/core/vector';
import { twinklePath } from '@/core/vector/charms';
import {
  circle,
  createRandom,
  line,
  linear,
  mix,
  num,
  type Pt,
  path,
  polygon,
  type Random,
  radial,
  rect,
  smooth,
} from '@/core/vector/kit';
import { scenery } from '@/core/vector/scenery';
import type { Fx } from './fx';
import type { SceneId } from './model';

export const SW = 1600;
export const SH = 1000;
export interface Scene {
  items: Shape[];
  fx: Fx[];
}

const sky = (...stops: [number, string][]): Shape =>
  rect(0, 0, SW, SH, { fill: linear(0, 0, 0, SH, ...stops) });
const halo = (x: number, y: number, r: number, color: string, a = 'b0'): Shape =>
  circle(x, y, r, {
    fill: radial(x, y, r, [0, `${color}${a}`], [0.35, `${color}48`], [1, `${color}00`]),
  });
const blob = (x: number, y: number, r: number): string =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 1 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 1 ${num(-r * 2)} 0Z`;
/** 起伏的地面：左右兩邊的高度與中間的點 */
const hill = (pts: readonly Pt[]): string =>
  `${smooth(pts)}L${num(pts.at(-1)![0])} ${SH + 10}L${num(pts[0]![0])} ${SH + 10}Z`;
/** 紙上的粉彩筆觸：一叢斜斜的短線 */
function strokes(
  r: Random,
  n: number,
  box: readonly [number, number, number, number],
  color: string,
  { len = 90, width = 5, lean = -0.35, opacity = 0.18 } = {},
): Shape {
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = box[0] + r.next() * box[2];
    const y = box[1] + r.next() * box[3];
    const l = len * r.range(0.4, 1.3);
    d += `M${num(x)} ${num(y)}q${num(l * 0.5)} ${num(l * lean * 0.5 - 6)} ${num(l)} ${num(l * lean)}`;
  }
  return path(d, { stroke: color, width, cap: 'round', opacity });
}
const stars = (r: Random, n: number, h: number, color = '#ffffff'): Shape[] => {
  const d = ['', '', ''];
  for (let i = 0; i < n; i++) {
    const [x, y] = [r.range(0, SW), r.next() ** 1.3 * h];
    if (i % 9 === 0) d[2] += twinklePath(x, y, r.range(5, 13), 0.12);
    else d[i % 2] += blob(x, y, r.range(0.7, 2.4));
  }
  return [
    path(d[0]!, { fill: color, opacity: 0.55 }),
    path(d[1]!, { fill: color, opacity: 0.9 }),
    path(d[2]!, { fill: color, opacity: 0.95 }),
  ];
};
/** 五角星（圓角、立體） */
function bigStar(x: number, y: number, r: number, turn: number, color = '#ffd34d'): Shape[] {
  const pts: Pt[] = Array.from({ length: 10 }, (_, i) => {
    const a = ((turn - 90 + i * 36) * Math.PI) / 180;
    const q = i % 2 ? r * 0.54 : r;
    return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  });
  const lit: string[] = [];
  for (let i = 0; i < 10; i += 2) {
    const a = pts[i]!;
    const b = pts[(i + 1) % 10]!;
    lit.push(polygon([[x, y], a, b]));
  }
  return [
    halo(x, y, r * 3, color, '78'),
    path(polygon(pts), {
      fill: color,
      stroke: mix(color, '#ffffff', 0.35),
      width: r * 0.2,
      join: 'round',
    }),
    path(lit.join(''), { fill: mix(color, '#e08a1e', 0.42), opacity: 0.6 }),
  ];
}
/** 一層一層的針葉樹；snow 是雪的顏色 */
function fir(
  x: number,
  y: number,
  h: number,
  color: string,
  snow: string | null,
  r: Random,
): Shape[] {
  const n = 7;
  const w = h * 0.27;
  const body: string[] = [];
  const cap: string[] = [];
  const shade: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const t = (i + 1) / n;
    const top = y - h + (h * 0.9 * i) / n;
    const bot = y - h + h * 0.94 * t + h * 0.02;
    const half = w * t ** 0.9;
    const k = 5;
    const edge: Pt[] = [];
    for (let j = 0; j <= k * 2; j++) {
      const u = j / (k * 2);
      edge.push([
        x - half + half * 2 * u,
        bot +
          (j % 2 ? -h * 0.028 : h * 0.012) -
          Math.sin(u * Math.PI) * h * -0.022 +
          r.signed() * h * 0.006,
      ]);
    }
    body.push(
      `M${num(x)} ${num(top - h * 0.02)}L${edge.map(([a, b]) => `${num(a)} ${num(b)}`).join('L')}Z`,
    );
    shade.push(
      `M${num(x)} ${num(top)}L${edge
        .slice(k)
        .map(([a, b]) => `${num(a)} ${num(b)}`)
        .join('L')}Z`,
    );
    if (snow) {
      const s: Pt[] = [
        [x, top - h * 0.018],
        [x - half * 0.42, top + (bot - top) * 0.52],
        [x - half * 0.9, bot - h * 0.026],
        [x - half * 0.56, bot - h * 0.032],
        [x - half * 0.34, bot - h * 0.052],
        [x - half * 0.06, top + (bot - top) * 0.58],
        [x + half * 0.2, top + (bot - top) * 0.62],
        [x + half * 0.24, top + (bot - top) * 0.36],
      ];
      cap.push(smooth(s, true));
    }
  }
  return [
    path(
      `M${num(x - h * 0.022)} ${num(y - h * 0.08)}h${num(h * 0.044)}V${num(y + h * 0.03)}h${num(-h * 0.044)}Z`,
      {
        fill: mix(color, '#3a2316', 0.7),
      },
    ),
    path(body.join(''), { fill: color }),
    path(shade.join(''), { fill: '#04101c', opacity: 0.18 }),
    ...(snow ? [path(cap.join(''), { fill: snow, opacity: 0.94 })] : []),
  ];
}
/** 坐著的貓（背影），腳在 (x, y)，h 是高 */
function cat(x: number, y: number, h: number, color: string, tail: 1 | -1 = 1): Shape[] {
  const k = h / 100;
  return [
    {
      type: 'group',
      x,
      y,
      scale: k,
      mirror: tail < 0,
      items: [
        path(
          'M-26 0C-36 -26 -26 -50 -13 -62C-24 -72 -24 -86 -19 -100L-8 -89C-3 -91 3 -91 8 -89L19 -100C24 -86 24 -72 13 -62C26 -50 36 -26 26 0Z',
          { fill: color },
        ),
        path('M22 -5C44 -2 54 -14 48 -28', { stroke: color, width: 9, cap: 'round' }),
      ],
    },
  ];
}
/** 掛著的燈串：回傳形狀與每顆燈的位置 */
function garland(
  from: Pt,
  to: Pt,
  sag: number,
  n: number,
  wire: string,
): { items: Shape[]; at: [number, number, number][] } {
  const at: [number, number, number][] = [];
  const q = (u: number): Pt => [
    from[0] + (to[0] - from[0]) * u,
    from[1] + (to[1] - from[1]) * u + Math.sin(u * Math.PI) * sag,
  ];
  const line1 = smooth(Array.from({ length: 13 }, (_, i) => q(i / 12)));
  const line2 = smooth(
    Array.from({ length: 13 }, (_, i): Pt => {
      const [x, y] = q(i / 12);
      return [x, y + Math.sin(i * 1.9) * 5 + 3];
    }),
  );
  const bulbs: Shape[] = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = q((i + 0.5) / n);
    const r = i % 2 ? 13 : 16;
    at.push([x, y + r + 9, r * 6]);
    bulbs.push(
      rect(x - 5, y, 10, 11, { fill: '#3a2a1c', radius: 3 }),
      circle(x, y + r + 9, r, {
        fill: radial(
          x - r * 0.3,
          y + r + 5,
          r * 1.3,
          [0, '#fffbe2'],
          [0.55, '#ffd878'],
          [1, '#e79a2e'],
        ),
      }),
    );
  }
  return {
    items: [path(line1 + line2, { stroke: wire, width: 3.4, cap: 'round' }), ...bulbs],
    at,
  };
}
/** 冬青花圈與蝴蝶結 */
function wreath(x: number, y: number, r: number, rnd: Random): Shape[] {
  const leaf = ['', ''];
  for (let i = 0; i < 74; i++) {
    const a = rnd.range(0, Math.PI * 2);
    const q = r * rnd.range(0.76, 1.12);
    const [cx, cy] = [x + Math.cos(a) * q, y + Math.sin(a) * q];
    const b = a + rnd.range(0.8, 2.2);
    const l = r * rnd.range(0.2, 0.34);
    const [dx, dy] = [Math.cos(b) * l, Math.sin(b) * l];
    leaf[i % 2] +=
      `M${num(cx - dx)} ${num(cy - dy)}Q${num(cx - dy * 0.5)} ${num(cy + dx * 0.5)} ${num(cx + dx)} ${num(cy + dy)}Q${num(cx + dy * 0.5)} ${num(cy - dx * 0.5)} ${num(cx - dx)} ${num(cy - dy)}Z`;
  }
  let berry = '';
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 + rnd.range(-0.15, 0.15);
    const q = r * rnd.range(0.85, 1.05);
    berry += blob(x + Math.cos(a) * q, y + Math.sin(a) * q, r * 0.066);
  }
  const by = y + r * 0.92;
  const s = r * 0.5;
  return [
    path(leaf[0]!, { fill: '#1d4a2c' }),
    path(leaf[1]!, { fill: '#3b7a46' }),
    path(berry, { fill: '#e5362c' }),
    path(
      `M${num(x)} ${num(by)}C${num(x - s * 0.4)} ${num(by + s * 0.5)} ${num(x - s * 0.7)} ${num(by + s * 1.1)} ${num(x - s * 0.95)} ${num(by + s * 1.5)}L${num(x - s * 0.45)} ${num(by + s * 1.45)}L${num(x)} ${num(by + s * 0.3)}L${num(x + s * 0.45)} ${num(by + s * 1.45)}L${num(x + s * 0.95)} ${num(by + s * 1.5)}C${num(x + s * 0.7)} ${num(by + s * 1.1)} ${num(x + s * 0.4)} ${num(by + s * 0.5)} ${num(x)} ${num(by)}Z`,
      { fill: '#b01f22' },
    ),
    path(
      `M${num(x)} ${num(by)}C${num(x - s * 0.5)} ${num(by - s * 0.9)} ${num(x - s * 1.5)} ${num(by - s * 0.7)} ${num(x - s * 1.35)} ${num(by)}C${num(x - s * 1.5)} ${num(by + s * 0.6)} ${num(x - s * 0.5)} ${num(by + s * 0.5)} ${num(x)} ${num(by)}C${num(x + s * 0.5)} ${num(by - s * 0.9)} ${num(x + s * 1.5)} ${num(by - s * 0.7)} ${num(x + s * 1.35)} ${num(by)}C${num(x + s * 1.5)} ${num(by + s * 0.6)} ${num(x + s * 0.5)} ${num(by + s * 0.5)} ${num(x)} ${num(by)}Z`,
      { fill: '#d6312e', stroke: '#8f1519', width: 2 },
    ),
    circle(x, by, s * 0.24, { fill: '#a51a1e' }),
  ];
}

const SCENE: Record<SceneId, () => Scene> = {
  postbox() {
    const r = createRandom('postbox');
    const lights = garland([330, 40], [1640, 96], 70, 13, '#6b4a2b');
    const [x, w, top, base] = [72, 236, 372, 866];
    const red = linear(
      x,
      0,
      x + w,
      0,
      [0, '#7e1215'],
      [0.28, '#d8322b'],
      [0.6, '#c02622'],
      [1, '#6d0f13'],
    );
    const snow = (pts: readonly Pt[]) => path(smooth(pts, true), { fill: '#f4f7fb' });
    return {
      items: [
        sky([0, '#0a2c26'], [0.55, '#15503f'], [0.8, '#2c6d5a'], [1, '#7fa79c']),
        halo(1180, 640, 760, '#6fc7a0', '40'),
        strokes(r, 420, [0, 0, SW, 720], '#4f9a7c', { opacity: 0.1, width: 7 }),
        ...[460, 640, 830, 1010, 1190, 1370, 1550].flatMap((a, i) =>
          fir(
            a,
            812 + (i % 3) * 12,
            250 + ((i * 97) % 160),
            i % 2 ? '#123f35' : '#0f352e',
            null,
            r,
          ),
        ),
        path(
          hill([
            [-20, 800],
            [300, 776],
            [700, 808],
            [1100, 786],
            [1620, 812],
          ]),
          {
            fill: linear(0, 770, 0, SH, [0, '#d7e6ea'], [0.5, '#a9c4cf'], [1, '#6f93a5']),
          },
        ),
        ...fir(250, 850, 620, '#134434', '#e9f2f6', r).map((s) => ({ ...s })),
        ...fir(-14, 900, 1010, '#0f3a2c', '#eef5f8', r),
        ellipse(x + w / 2 + 20, base + 16, 210, 26, '#2b4a58', 0.5),
        rect(x - 8, base - 58, w + 16, 66, { fill: '#241a1a', radius: 8 }),
        rect(x, top + 30, w, base - top - 80, { fill: red, radius: 10 }),
        rect(x - 13, top + 14, w + 26, 44, { fill: red, radius: 12 }),
        path(
          `M${x - 6} ${top + 16}C${x - 6} ${top - 66} ${x + w + 6} ${top - 66} ${x + w + 6} ${top + 16}Z`,
          { fill: red },
        ),
        rect(x + 30, top + 92, w - 60, 40, { fill: '#5e0c10', radius: 8 }),
        rect(x + 38, top + 102, w - 76, 16, { fill: '#160405', radius: 6 }),
        rect(x + 58, top + 158, w - 116, 62, { fill: '#f1e8d2', radius: 5 }),
        line(x + 72, top + 178, x + w - 72, top + 178, { stroke: '#8b7a5c', width: 4 }),
        line(x + 72, top + 194, x + w - 84, top + 194, { stroke: '#8b7a5c', width: 4 }),
        rect(x + 16, top + 66, 9, base - top - 130, { fill: '#ffffff', opacity: 0.16, radius: 5 }),
        ...wreath(x + w / 2, top + 312, 74, r),
        snow([
          [x - 22, top + 12],
          [x + 10, top - 50],
          [x + w * 0.4, top - 82],
          [x + w * 0.76, top - 64],
          [x + w + 24, top + 8],
          [x + w * 0.88, top + 26],
          [x + w * 0.68, top + 8],
          [x + w * 0.46, top + 24],
          [x + w * 0.24, top + 6],
        ]),
        ...robin(x + 148, top - 72, 1.1),
        path(
          hill([
            [-20, 872],
            [70, 846],
            [210, 882],
            [340, 862],
            [560, 916],
            [900, 900],
            [1620, 940],
          ]),
          {
            fill: linear(0, 840, 0, SH, [0, '#f7fafc'], [1, '#a6c1cf']),
          },
        ),
        ...lights.items,
      ],
      fx: [
        { k: 'glow', at: lights.at, color: '#ffc85a', speed: 1.4, low: 0.45 },
        {
          k: 'fall',
          n: 150,
          size: [1.6, 6.5],
          vy: 62,
          vx: -14,
          sway: 26,
          color: '#ffffff',
          shape: 'dot',
        },
      ],
    };
  },
  cabin() {
    const r = createRandom('cabin');
    const trail: [number, number, number, number][] = [
      [74, 500, 112, -14],
      [236, 412, 40, 20],
      [350, 372, 25, 5],
      [452, 300, 46, -10],
      [570, 262, 28, 18],
      [676, 194, 62, 8],
      [812, 176, 24, -8],
      [900, 120, 34, 15],
      [1010, 136, 26, 0],
      [1130, 74, 52, -12],
      [1262, 88, 26, 10],
      [1390, 40, 34, 4],
    ];
    return {
      items: [
        sky([0, '#070b4a'], [0.45, '#1420a0'], [0.72, '#2c4fd0'], [1, '#5b7de0']),
        strokes(r, 620, [0, 0, SW, 760], '#3a55e8', { opacity: 0.16, width: 9, len: 130 }),
        strokes(r, 300, [0, 0, SW, 560], '#8a5fd8', { opacity: 0.1, width: 12, len: 160 }),
        ...stars(r, 210, 640, '#ffe7a0'),
        ...[430, 560, 1180, 1290, 1420, 1540].flatMap((x, i) =>
          fir(x, 738 + (i % 2) * 16, 130 + i * 11, '#1a2a86', null, r),
        ),
        path(
          hill([
            [-20, 742],
            [420, 700],
            [860, 752],
            [1240, 706],
            [1620, 736],
          ]),
          {
            fill: linear(0, 700, 0, SH, [0, '#6b86ec'], [1, '#2438a6']),
          },
        ),
        path(
          hill([
            [-20, 830],
            [420, 800],
            [900, 848],
            [1620, 806],
          ]),
          {
            fill: linear(0, 800, 0, SH, [0, '#8aa2f4'], [1, '#3046b8']),
          },
        ),
        /* 屋子 */
        rect(-40, 706, 330, 170, { fill: '#1c1230' }),
        ...Array.from({ length: 7 }, (_, i) =>
          line(-40, 724 + i * 23, 290, 724 + i * 23, { stroke: '#3b2450', width: 3 }),
        ),
        halo(150, 790, 220, '#ff7a3a', '90'),
        rect(104, 748, 88, 92, { fill: linear(0, 748, 0, 840, [0, '#ffb35a'], [1, '#ef4f35']) }),
        path('M104 794H192M148 748V840', { stroke: '#2a1430', width: 6 }),
        rect(104, 748, 88, 92, { stroke: '#2a1430', width: 8 }),
        ...cat(158, 838, 54, '#150b22'),
        path(
          'M-60 716L120 584C140 572 158 574 178 588L346 716C318 738 280 722 250 734C200 746 160 724 110 738C60 748 0 726 -60 742Z',
          {
            fill: linear(0, 580, 0, 740, [0, '#e6ecff'], [1, '#8ea2ee']),
          },
        ),
        path('M236 640V566H278V674Z', { fill: '#24163c' }),
        path('M226 570Q256 548 288 570Q286 582 256 580Q230 582 226 570Z', { fill: '#e6ecff' }),
        ...trail.flatMap(([x, y, s, a]) => bigStar(x, y, s, a)),
        path(
          hill([
            [-20, 872],
            [200, 850],
            [440, 902],
            [760, 880],
            [1200, 930],
            [1620, 896],
          ]),
          {
            fill: linear(0, 850, 0, SH, [0, '#b9c8ff'], [1, '#5168d2']),
          },
        ),
        strokes(r, 200, [0, 880, SW, 130], '#eef2ff', { opacity: 0.22, width: 5, lean: 0.08 }),
      ],
      fx: [
        {
          k: 'glow',
          at: trail.map(([x, y, s]) => [x, y, s * 2.1] as const),
          color: '#c98a1e',
          speed: 1.1,
          low: 0.05,
        },
        { k: 'glow', at: [[148, 794, 170]], color: '#ff8a3a', speed: 2.2, low: 0.4 },
        { k: 'meteor', every: 3.4, area: [100, 20, 1100, 260], color: '#ffe08a' },
        {
          k: 'fall',
          n: 46,
          size: [1.4, 3.6],
          vy: 34,
          vx: 8,
          sway: 16,
          color: '#ffe9a8',
          shape: 'dot',
        },
      ],
    };
  },
  climb() {
    const r = createRandom('climb');
    const ridge: Pt[] = [
      [-60, 330],
      [120, 276],
      [270, 222],
      [420, 190],
      [560, 122],
      [700, 88],
      [860, 40],
      [1000, -30],
    ];
    return {
      items: [
        sky([0, '#8fb6f0'], [0.35, '#c2c9f4'], [0.62, '#f2cfe0'], [1, '#ffe0c8']),
        strokes(r, 420, [0, 0, SW, 620], '#ffffff', {
          opacity: 0.2,
          width: 14,
          len: 190,
          lean: -0.24,
        }),
        strokes(r, 180, [0, 60, SW, 420], '#f6a8c4', {
          opacity: 0.16,
          width: 12,
          len: 170,
          lean: -0.24,
        }),
        halo(1240, 250, 520, '#fff2c4', 'a0'),
        path(
          polygon([
            [860, 620],
            [1010, 360],
            [1080, 420],
            [1220, 214],
            [1330, 372],
            [1420, 318],
            [1680, 620],
          ]),
          {
            fill: linear(0, 220, 0, 640, [0, '#a9aee8'], [1, '#e8cfe4']),
          },
        ),
        path(
          polygon([
            [1220, 214],
            [1330, 372],
            [1282, 356],
            [1300, 470],
            [1226, 372],
            [1190, 430],
            [1180, 300],
          ]),
          {
            fill: '#f3ecfb',
            opacity: 0.85,
          },
        ),
        path(
          polygon([
            [1010, 360],
            [1080, 420],
            [1040, 500],
            [1000, 430],
            [960, 460],
          ]),
          { fill: '#f3ecfb', opacity: 0.8 },
        ),
        path(
          hill([
            [600, 640],
            [900, 560],
            [1200, 610],
            [1640, 560],
          ]),
          { fill: linear(0, 560, 0, SH, [0, '#cfd3f6'], [1, '#8fa3e2']) },
        ),
        path(`${smooth(ridge)}L1000 -40L1620 460L1620 1010L-60 1010Z`, {
          fill: linear(200, 100, 700, SH, [0, '#fbf4fb'], [0.45, '#c9d3f8'], [1, '#7d95dd']),
        }),
        /* 背光的面 */
        path(
          'M-60 520C120 470 180 560 330 520C480 480 520 620 700 600C900 580 1000 720 1240 700C1400 690 1500 780 1620 770L1620 1010L-60 1010Z',
          {
            fill: linear(0, 480, 0, SH, [0, '#9fb0ee'], [1, '#5f79cc']),
            opacity: 0.62,
          },
        ),
        path(
          'M270 222C250 330 340 380 300 470C400 430 420 350 520 330C470 280 500 200 560 122C470 160 330 190 270 222Z',
          { fill: '#aebaf0', opacity: 0.5 },
        ),
        path('M700 88C690 200 790 260 780 380C880 330 960 380 1060 360C980 260 900 180 860 40Z', {
          fill: '#b7c1f3',
          opacity: 0.5,
        }),
        strokes(r, 620, [-60, 330, 1700, 680], '#ffffff', {
          opacity: 0.2,
          width: 8,
          len: 130,
          lean: 0.42,
        }),
        strokes(r, 200, [-60, 420, 1700, 580], '#f4a9c2', {
          opacity: 0.17,
          width: 9,
          len: 140,
          lean: 0.42,
        }),
        ...fir(66, 960, 280, '#3b57a8', '#f4f0fb', r),
        ...fir(196, 1000, 210, '#456ab8', '#f4f0fb', r),
      ],
      fx: [
        {
          k: 'walk',
          path: ridge,
          at: [0, 0.12, 0.24],
          seconds: 46,
          size: 74,
          colors: ['#e8573f', '#e9a53a', '#4d6bd0'],
          rope: '#5b4a6a',
        },
        { k: 'mist', y: 420, h: 420, color: '#ffffff', speed: 34 },
        {
          k: 'fall',
          n: 90,
          size: [1.4, 5],
          vy: 40,
          vx: 120,
          sway: 24,
          color: '#ffffff',
          shape: 'dot',
        },
      ],
    };
  },
  tree() {
    const r = createRandom('tree');
    const [x, y, h] = [196, 850, 560];
    const lamps: [number, number, number][] = [];
    const bulbs: Shape[] = [];
    for (let i = 0; i < 34; i++) {
      const u = (i + 0.7) / 34;
      const half = h * 0.23 * u ** 0.9;
      const [bx, by] = [x + Math.sin(i * 2.1) * half * 0.9, y - h * 0.94 + u * h * 0.88];
      const c = ['#ffd773', '#ff9d6b', '#fff2c4', '#8fd6e8'][i % 4]!;
      lamps.push([bx, by, 30]);
      bulbs.push(circle(bx, by, 5.6, { fill: c }));
    }
    return {
      items: [
        sky([0, '#5f7d96'], [0.4, '#8ba3b0'], [0.7, '#b8bfbb'], [1, '#d9cdbf']),
        strokes(r, 460, [0, 0, SW, 700], '#f3e6cd', {
          opacity: 0.2,
          width: 12,
          len: 210,
          lean: -0.2,
        }),
        strokes(r, 200, [0, 0, SW, 420], '#40617e', {
          opacity: 0.16,
          width: 12,
          len: 190,
          lean: -0.2,
        }),
        ...stars(r, 60, 460, '#fff3cf'),
        path('M690 96A64 64 0 1 0 760 190A52 52 0 1 1 690 96Z', { fill: '#fff4d2' }),
        halo(710, 160, 190, '#fff1c4', '70'),
        ...[980, 1100, 1240, 1330, 1480, 1580].flatMap((a, i) =>
          fir(a, 742 + (i % 2) * 14, 120 + ((i * 53) % 90), '#6f8794', null, r),
        ),
        path(
          hill([
            [-20, 760],
            [420, 716],
            [900, 754],
            [1620, 716],
          ]),
          { fill: linear(0, 700, 0, SH, [0, '#dfe5e3'], [1, '#9db1ba']) },
        ),
        ...fir(x, y, h, '#2f5a55', '#eef2ef', r),
        ...bulbs,
        ...bigStar(x, y - h - 26, 36, 6),
        path(
          hill([
            [-20, 856],
            [240, 826],
            [560, 880],
            [1000, 850],
            [1620, 896],
          ]),
          {
            fill: linear(0, 830, 0, SH, [0, '#f4f5f1'], [1, '#aebfc4']),
          },
        ),
        ellipse(382, 884, 96, 10, '#5a7482', 0.35),
        ...cat(352, 884, 82, '#c98a45', -1),
        ...cat(420, 886, 72, '#3c4650'),
        strokes(r, 130, [0, 880, SW, 120], '#ffffff', { opacity: 0.4, width: 5, lean: 0.06 }),
      ],
      fx: [
        { k: 'glow', at: lamps, color: '#ffc861', speed: 1.8, low: 0.2 },
        { k: 'glow', at: [[x, y - h - 26, 110]], color: '#c98f2a', speed: 1, low: 0.55 },
        {
          k: 'fall',
          n: 130,
          size: [1.6, 6],
          vy: 48,
          vx: 12,
          sway: 28,
          color: '#ffffff',
          shape: 'dot',
        },
      ],
    };
  },
  aurora() {
    const r = createRandom('aurora');
    return {
      items: [
        sky([0, '#050b20'], [0.5, '#0c2540'], [0.75, '#1b4a5c'], [1, '#2d6a72']),
        ...stars(r, 260, 640),
        path(
          polygon([
            [-20, 760],
            [120, 560],
            [210, 640],
            [360, 440],
            [470, 580],
            [560, 520],
            [760, 700],
            [980, 560],
            [1120, 660],
            [1310, 500],
            [1470, 640],
            [1620, 560],
            [1620, 1010],
            [-20, 1010],
          ]),
          {
            fill: linear(0, 440, 0, 860, [0, '#1b3c58'], [1, '#0d2036']),
          },
        ),
        path(
          `${polygon([
            [360, 440],
            [470, 580],
            [410, 560],
            [400, 640],
            [350, 560],
            [310, 600],
            [320, 500],
          ])}${polygon([
            [1310, 500],
            [1400, 580],
            [1340, 570],
            [1320, 640],
            [1270, 570],
            [1230, 590],
          ])}${polygon([
            [120, 560],
            [170, 610],
            [130, 610],
            [110, 660],
            [70, 630],
          ])}`,
          { fill: '#7fb0c4', opacity: 0.5 },
        ),
        path(
          hill([
            [-20, 812],
            [400, 780],
            [900, 826],
            [1620, 780],
          ]),
          { fill: linear(0, 780, 0, SH, [0, '#8fc0c8'], [1, '#2f5f78']) },
        ),
        ...[300, 388, 1210, 1300, 1420, 1520].flatMap((a, i) =>
          fir(a, 826 + (i % 3) * 12, 190 + ((i * 71) % 130), '#0d2434', '#7fa9b6', r),
        ),
        ...fir(70, 900, 520, '#0a1d2b', '#8db8c2', r),
        /* 帳篷 */
        halo(250, 880, 190, '#ffb04a', '88'),
        path('M150 908L252 778L356 908Z', {
          fill: linear(150, 780, 350, 908, [0, '#ffcf72'], [1, '#c9622a']),
        }),
        path('M252 778L228 908H280Z', { fill: '#6d2f1c' }),
        path('M252 778L356 908L330 908Z', { fill: '#8a3f1f', opacity: 0.6 }),
        path(
          hill([
            [-20, 906],
            [260, 892],
            [620, 930],
            [1620, 902],
          ]),
          { fill: linear(0, 890, 0, SH, [0, '#b9dde0'], [1, '#4b8296']) },
        ),
      ],
      fx: [
        { k: 'curtain', y: 70, h: 430, colors: ['#4dffb0', '#46d6ff', '#b86bff'] },
        { k: 'glow', at: [[252, 868, 210]], color: '#ff9f3c', speed: 2, low: 0.45 },
        {
          k: 'fall',
          n: 70,
          size: [1.2, 4],
          vy: 36,
          vx: -10,
          sway: 20,
          color: '#e6fbff',
          shape: 'dot',
        },
      ],
    };
  },
  hearth() {
    const r = createRandom('hearth');
    let brick = '';
    for (let j = 0; j < 22; j++)
      for (let i = -1; i < 9; i++) {
        const bw = 74;
        brick += `M${i * bw + (j % 2) * 37 + 3} ${190 + j * 34}h${bw - 6}v28h${-(bw - 6)}Z`;
      }
    const books: Shape[] = [];
    for (const [sx, sy, w] of [
      [760, 246, 780],
      [760, 486, 780],
      [760, 726, 780],
    ] as const) {
      let bx = sx + 10;
      while (bx < sx + w - 60) {
        const bw = r.range(18, 44);
        const bh = r.range(120, 178);
        const c = ['#5b2a26', '#2f4a45', '#6b4a24', '#31314f', '#7a5a3a', '#4a2438', '#38462a'][
          r.int(0, 6)
        ]!;
        const lean = r.next() < 0.08 ? 9 : 0;
        books.push({
          type: 'group',
          x: bx,
          y: sy,
          rotate: lean,
          items: [
            rect(0, -bh, bw, bh, {
              fill: linear(
                0,
                0,
                bw,
                0,
                [0, mix(c, '#000000', 0.35)],
                [0.3, c],
                [1, mix(c, '#000000', 0.45)],
              ),
              radius: 2,
            }),
            rect(0, -bh * 0.84, bw, 5, { fill: '#c9a05a', opacity: 0.6 }),
            rect(0, -bh * 0.22, bw, 4, { fill: '#c9a05a', opacity: 0.5 }),
          ],
        });
        bx += bw + (lean ? 26 : r.range(0, 3));
      }
      books.push(
        rect(sx - 20, sy, w + 60, 20, { fill: '#2a160c' }),
        rect(sx - 20, sy, w + 60, 5, { fill: '#6a3f20' }),
      );
    }
    return {
      items: [
        sky([0, '#1d100b'], [0.6, '#38200f'], [1, '#1c0f09']),
        rect(720, 40, 900, 900, { fill: '#170c07' }),
        ...books,
        rect(-20, 0, 660, SH, { fill: '#2c1610' }),
        path(brick, { fill: '#6d3626' }),
        path(brick, {
          fill: linear(0, 200, 560, 900, [0, '#00000000'], [0.6, '#00000030'], [1, '#000000a0']),
        }),
        rect(-20, 300, 640, 46, { fill: linear(0, 300, 0, 346, [0, '#9a6335'], [1, '#4a2912']) }),
        rect(-20, 344, 620, 16, { fill: '#2a1509' }),
        path('M70 930V560C70 430 510 430 510 560V930Z', { fill: '#0a0504' }),
        path('M70 930V560C70 430 510 430 510 560V930', { stroke: '#8a5238', width: 24 }),
        halo(290, 800, 520, '#ff7a24', '90'),
        /* 木柴 */
        ...[
          [150, 842, 8],
          [178, 820, -9],
          [214, 846, 4],
        ].map(
          ([a, b, c]): Shape => ({
            type: 'group',
            x: a!,
            y: b!,
            rotate: c!,
            items: [
              rect(0, 0, 230, 34, {
                fill: linear(0, 0, 0, 34, [0, '#7a4522'], [1, '#2a1308']),
                radius: 15,
              }),
              circle(228, 17, 16, { fill: '#c08a4e' }),
              circle(228, 17, 8, { stroke: '#7a4a22', width: 3 }),
            ],
          }),
        ),
        /* 壁爐上：蠟燭、時鐘、畫框 */
        rect(66, 236, 24, 64, { fill: '#efe2c4', radius: 4 }),
        rect(104, 256, 22, 44, { fill: '#e6d5b0', radius: 4 }),
        rect(438, 222, 24, 78, { fill: '#efe2c4', radius: 4 }),
        circle(272, 232, 60, { fill: '#4a2814', stroke: '#b88746', width: 8 }),
        circle(272, 232, 46, { fill: '#efe3c6' }),
        path('M272 232V200M272 232L294 244', { stroke: '#2a1a10', width: 5, cap: 'round' }),
        path('M196 300C196 266 220 270 224 282H320C324 270 348 266 348 300Z', { fill: '#4a2814' }),
        rect(150, 40, 250, 116, { fill: '#241109', stroke: '#a87b3c', width: 12 }),
        path('M156 150L230 86L282 126L330 76L394 150Z', { fill: '#4b5a4a' }),
        rect(-20, 924, SW + 40, 90, {
          fill: linear(0, 924, 0, SH, [0, '#5a3218'], [1, '#2a150a']),
        }),
        ...cat(560, 938, 92, '#1a0e0a', -1),
      ],
      fx: [
        { k: 'fire', x: 290, y: 846, w: 190, h: 230 },
        { k: 'glow', at: [[290, 760, 620]], color: '#c2521a', speed: 5, low: 0.55 },
        {
          k: 'glow',
          at: [
            [78, 220, 62],
            [115, 240, 54],
            [450, 206, 62],
          ],
          color: '#ffc25a',
          speed: 6,
          low: 0.55,
        },
        {
          k: 'fall',
          n: 30,
          size: [1.4, 3.4],
          vy: -150,
          vx: 14,
          sway: 26,
          color: '#ffb13b',
          shape: 'ember',
          area: [150, 420, 290, 400],
        },
      ],
    };
  },
  window() {
    const r = createRandom('window');
    const bokeh: Shape[] = [];
    for (let i = 0; i < 90; i++) {
      const [x, y, q] = [r.range(0, SW), r.range(250, 800), r.range(12, 46)];
      const c = ['#ffb35c', '#ff7a5c', '#7ac7ff', '#ffe08a', '#c58bff'][r.int(0, 4)]!;
      bokeh.push(circle(x, y, q, { fill: c, opacity: r.range(0.12, 0.4) }));
    }
    const wood = '#3a2a2e';
    const PANES = [
      [140, 26, 373, 346],
      [547, 26, 502, 346],
      [1083, 26, 377, 346],
      [140, 400, 373, 446],
      [547, 400, 502, 446],
      [1083, 400, 377, 446],
    ] as const;
    return {
      items: [
        sky([0, '#101a33'], [0.5, '#233a5c'], [0.8, '#3c5272'], [1, '#2a3146']),
        ...scenery(SW, SH, {
          scene: 'city',
          time: 'night',
          seed: 7,
          mist: 60,
          layers: 4,
          light: null,
          clouds: 10,
          front: false,
          details: false,
        }).map((s): Shape => ({ type: 'group', opacity: 0.55, items: [s] })),
        ...bokeh,
        rect(0, 0, SW, SH, { fill: '#1a2a4a', opacity: 0.34 }),
        /* 窗框 */
        ...[0, 530, 1066].map((x) =>
          rect(x - 17, 0, 34, SH, {
            fill: linear(x - 17, 0, x + 17, 0, [0, '#1f1618'], [0.4, wood], [1, '#181012']),
          }),
        ),
        rect(0, -10, SW, 36, { fill: wood }),
        rect(0, 372, SW, 28, { fill: linear(0, 372, 0, 400, [0, wood], [1, '#181012']) }),
        rect(-10, 846, SW + 20, 40, {
          fill: linear(0, 846, 0, 886, [0, '#6a4c48'], [1, '#33211f']),
        }),
        rect(-10, 884, SW + 20, 130, {
          fill: linear(0, 884, 0, SH, [0, '#241719'], [1, '#120b0d']),
        }),
        /* 窗簾 */
        ...[0, 1].map(
          (side): Shape => ({
            type: 'group',
            x: side ? SW : 0,
            mirror: !!side,
            items: [0, 1, 2, 3].map((i) =>
              path(
                `M${-20 + i * 34} -10C${10 + i * 34} 300 ${-30 + i * 36} 560 ${-10 + i * 30} 900H${40 + i * 30}C${20 + i * 38} 560 ${60 + i * 36} 300 ${30 + i * 36} -10Z`,
                {
                  fill: linear(
                    -20 + i * 34,
                    0,
                    34 + i * 34,
                    0,
                    [0, '#5a2338'],
                    [0.5, '#8a3a52'],
                    [1, '#3d1526'],
                  ),
                },
              ),
            ),
          }),
        ),
        /* 盆栽與馬克杯 */
        path('M196 846L186 772H282L272 846Z', {
          fill: linear(186, 0, 282, 0, [0, '#c27a4e'], [1, '#7a4228']),
        }),
        path(leaves(234, 772, 13, 118, r), { fill: '#2f5a44' }),
        path(leaves(234, 772, 9, 92, r), { fill: '#4f8060' }),
        rect(368, 780, 74, 68, {
          fill: linear(368, 0, 442, 0, [0, '#e9e2d4'], [1, '#a59b8c']),
          radius: 9,
        }),
        path('M442 796C474 792 474 834 442 830', { stroke: '#b9ae9d', width: 9 }),
      ],
      fx: [
        {
          k: 'glow',
          at: [
            [330, 660, 120],
            [440, 560, 90],
            [760, 610, 130],
            [1240, 560, 120],
            [1420, 690, 110],
          ],
          color: '#ffb35c',
          speed: 0.7,
          low: 0.05,
        },
        { k: 'rain', n: 110, lean: 0.12, len: 62, color: '#bcd3ff', panes: PANES },
        { k: 'drops', n: 80, area: [150, 30, 1300, 806], color: '#cfe0ff', panes: PANES },
        { k: 'mist', y: 742, h: 20, color: '#ffffff', speed: 10 },
      ],
    };
  },
  forest() {
    const r = createRandom('forest');
    const caps: Shape[] = [];
    for (const [x, y, s, c] of [
      [96, 900, 1.5, '#7fe0d0'],
      [168, 918, 1, '#b58bff'],
      [250, 930, 1.25, '#7fe0d0'],
      [330, 944, 0.8, '#ff9ad0'],
      [40, 940, 1, '#b58bff'],
      [1420, 930, 1.1, '#7fe0d0'],
      [1500, 950, 1.5, '#b58bff'],
    ] as const)
      caps.push(
        halo(x, y - 60 * s, 110 * s, c, '70'),
        path(
          `M${x - 8 * s} ${y}C${x - 4 * s} ${y - 30 * s} ${x - 7 * s} ${y - 50 * s} ${x - 6 * s} ${y - 62 * s}H${x + 6 * s}C${x + 5 * s} ${y - 40 * s} ${x + 6 * s} ${y - 20 * s} ${x + 9 * s} ${y}Z`,
          { fill: '#e6e0cf' },
        ),
        path(
          `M${x - 40 * s} ${y - 56 * s}C${x - 36 * s} ${y - 104 * s} ${x + 36 * s} ${y - 104 * s} ${x + 40 * s} ${y - 56 * s}Q${x} ${y - 44 * s} ${x - 40 * s} ${y - 56 * s}Z`,
          {
            fill: linear(
              0,
              y - 96 * s,
              0,
              y - 50 * s,
              [0, mix(c, '#ffffff', 0.4)],
              [1, mix(c, '#20305a', 0.35)],
            ),
          },
        ),
        path(
          blob(x - 16 * s, y - 72 * s, 5 * s) +
            blob(x + 10 * s, y - 80 * s, 6 * s) +
            blob(x + 24 * s, y - 66 * s, 4 * s),
          { fill: '#ffffff', opacity: 0.75 },
        ),
      );
    const trunk = (x: number, w: number, c: string): Shape =>
      path(
        `M${x - w * 0.9} 1010C${x - w * 0.5} 860 ${x - w * 0.42} 500 ${x - w * 0.55} -10H${x + w * 0.5}C${x + w * 0.36} 500 ${x + w * 0.5} 860 ${x + w * 1.1} 1010Z`,
        { fill: c },
      );
    return {
      items: [
        sky([0, '#06141c'], [0.45, '#0f3236'], [0.75, '#1f5a4c'], [1, '#123428']),
        halo(980, 470, 620, '#8be0b0', '66'),
        circle(1000, 250, 74, { fill: '#e9f6d8', opacity: 0.9 }),
        halo(1000, 250, 300, '#dff5cf', '80'),
        ...[520, 640, 770, 900, 1100, 1230, 1350, 1480].map((x, i) =>
          trunk(x, 26 + (i % 3) * 9, i % 2 ? '#1b4a44' : '#17413d'),
        ),
        path(
          hill([
            [-20, 800],
            [500, 760],
            [1000, 800],
            [1620, 750],
          ]),
          { fill: '#143a30' },
        ),
        ...[360, 1290, 1560].map((x) => trunk(x, 54, '#0c2826')),
        trunk(60, 120, '#071a18'),
        /* 發光的樹洞與小門 */
        halo(52, 690, 150, '#ffc65a', '90'),
        path('M14 790V690C14 630 92 630 92 690V790Z', {
          fill: linear(0, 640, 0, 790, [0, '#ffe39a'], [1, '#e8913a']),
        }),
        path('M53 646V790M14 716H92', { stroke: '#3a1f10', width: 6 }),
        path('M14 790V690C14 630 92 630 92 690V790', { stroke: '#2a1608', width: 9 }),
        path(leaves(-20, -30, 60, 340, r, 0.2, 1.4), { fill: '#0a2620' }),
        path(leaves(1620, -30, 60, 340, r, 1.7, 3), { fill: '#0a2620' }),
        path(
          hill([
            [-20, 880],
            [260, 912],
            [700, 880],
            [1200, 924],
            [1620, 888],
          ]),
          { fill: linear(0, 870, 0, SH, [0, '#1c4a38'], [1, '#07180f']) },
        ),
        ...caps,
        path(leaves(20, 1010, 40, 130, r, 3.6, 5.8), { fill: '#0a2418' }),
        path(leaves(1560, 1010, 40, 140, r, 3.6, 5.8), { fill: '#0a2418' }),
      ],
      fx: [
        { k: 'mist', y: 560, h: 260, color: '#9fe8c8', speed: 14 },
        { k: 'fly', n: 46, area: [20, 260, 1560, 640], color: '#d8ff7a' },
        {
          k: 'glow',
          at: [
            [96, 810, 130],
            [250, 856, 110],
            [1500, 860, 130],
            [52, 720, 150],
          ],
          color: '#8be8d0',
          speed: 0.9,
          low: 0.15,
        },
      ],
    };
  },
  lighthouse() {
    const r = createRandom('lighthouse');
    const x = 214;
    return {
      items: [
        ...scenery(SW, SH, {
          scene: 'sea',
          time: 'night',
          seed: 21,
          mist: 24,
          layers: 3,
          light: { x: 0.8, y: 0.16 },
          clouds: 62,
          front: false,
          details: false,
        }),
        path(
          'M-20 1010V700C60 650 150 690 210 676C300 664 350 730 430 760C500 790 520 860 610 900C660 930 690 980 720 1010Z',
          {
            fill: linear(0, 670, 0, SH, [0, '#26334a'], [1, '#070b16']),
          },
        ),
        path('M20 720C80 690 150 700 190 694L240 760L150 780L200 850L90 830L40 900Z', {
          fill: '#3d4f6d',
          opacity: 0.5,
        }),
        /* 塔身 */
        path(`M${x - 58} 700L${x - 38} 300H${x + 38}L${x + 58} 700Z`, {
          fill: linear(x - 58, 0, x + 58, 0, [0, '#8f97a8'], [0.35, '#eef0ee'], [1, '#5a6278']),
        }),
        ...[340, 460, 580].map((y) => {
          const k = (v: number) => 38 + ((v - 300) / 400) * 20;
          return path(
            `M${x - k(y)} ${y}L${x - k(y + 60)} ${y + 60}H${x + k(y + 60)}L${x + k(y)} ${y}Z`,
            {
              fill: linear(x - 58, 0, x + 58, 0, [0, '#5a1720'], [0.35, '#c0392f'], [1, '#3d0f18']),
            },
          );
        }),
        rect(x - 10, 424, 20, 28, { fill: '#ffd27a', radius: 9 }),
        rect(x - 11, 542, 22, 30, { fill: '#ffd27a', radius: 10 }),
        path(`M${x - 18} 700V654C${x - 18} 630 ${x + 18} 630 ${x + 18} 654V700Z`, {
          fill: '#2a1a1c',
        }),
        rect(x - 58, 288, 116, 14, { fill: '#1c2333', radius: 3 }),
        path(
          Array.from({ length: 9 }, (_, i) => `M${x - 52 + i * 13} 288V262`).join('') +
            `M${x - 54} 262H${x + 54}`,
          { stroke: '#39435a', width: 4 },
        ),
        rect(x - 30, 214, 60, 74, { fill: '#fff0b8' }),
        path(`M${x - 30} 214V288M${x - 10} 214V288M${x + 10} 214V288M${x + 30} 214V288`, {
          stroke: '#1c2333',
          width: 5,
        }),
        path(`M${x - 40} 216C${x - 30} 176 ${x + 30} 176 ${x + 40} 216Z`, { fill: '#7d1f26' }),
        circle(x, 176, 8, { fill: '#c9a05a' }),
        /* 小屋 */
        path('M330 760V690L390 650L450 690V770Z', { fill: '#131a2a' }),
        path('M318 696L390 644L462 696L454 706L390 660L326 706Z', { fill: '#4a2028' }),
        rect(376, 700, 28, 28, { fill: '#ffcf70' }),
        strokes(r, 90, [0, 760, 640, 230], '#5a6d90', { opacity: 0.2, width: 5, lean: 0.4 }),
      ],
      fx: [
        { k: 'beam', x, y: 250, len: 1500, color: '#fff0b0', speed: 0.55 },
        { k: 'glint', area: [420, 640, 1180, 350], n: 130, color: '#cfe0ff' },
        {
          k: 'glow',
          at: [
            [390, 714, 90],
            [x, 438, 60],
            [x, 557, 60],
          ],
          color: '#ffc35a',
          speed: 1.4,
          low: 0.4,
        },
        { k: 'mist', y: 610, h: 160, color: '#8aa4cc', speed: 22 },
      ],
    };
  },
  sakura() {
    const r = createRandom('sakura');
    const puff = (cx: number, cy: number, w: number, h: number, n: number): Shape[] => {
      const d = ['', '', ''];
      for (let i = 0; i < n; i++) {
        const a = r.range(0, Math.PI * 2);
        const q = Math.sqrt(r.next());
        d[i % 3] += blob(cx + Math.cos(a) * q * w, cy + Math.sin(a) * q * h, r.range(12, 34));
      }
      return [
        path(d[0]!, { fill: '#e58fae' }),
        path(d[1]!, { fill: '#f6b9cd' }),
        path(d[2]!, { fill: '#fde3ea' }),
      ];
    };
    return {
      items: [
        sky([0, '#a9d3ee'], [0.5, '#dcecf0'], [0.72, '#fdeee6'], [1, '#f6d8d8']),
        strokes(r, 240, [0, 0, SW, 520], '#ffffff', {
          opacity: 0.3,
          width: 16,
          len: 220,
          lean: -0.1,
        }),
        path(
          hill([
            [-20, 600],
            [400, 520],
            [820, 580],
            [1200, 500],
            [1620, 570],
          ]),
          { fill: '#b4cfd6' },
        ),
        path(
          hill([
            [-20, 660],
            [500, 610],
            [1000, 652],
            [1620, 600],
          ]),
          { fill: '#a3c4a8' },
        ),
        ...[520, 660, 800, 960, 1110, 1260, 1400, 1540].flatMap((x, i) => [
          rect(x - 5, 620, 10, 60, { fill: '#6a4a44' }),
          ...puff(x, 608 - (i % 3) * 8, 78, 46, 40),
        ]),
        path(
          hill([
            [-20, 712],
            [600, 680],
            [1620, 690],
          ]),
          { fill: linear(0, 680, 0, 800, [0, '#8fb878'], [1, '#6f9c62']) },
        ),
        path('M360 1010C620 900 560 800 900 764C1200 736 1400 744 1620 728V1010Z', {
          fill: linear(0, 730, 0, SH, [0, '#cfe6ee'], [1, '#6fa9c4']),
        }),
        path('M-20 760C160 740 420 760 560 800C520 880 420 940 330 1010H-20Z', {
          fill: linear(0, 740, 0, SH, [0, '#9cc27e'], [1, '#5f8c55']),
        }),
        /* 近的櫻花樹 */
        path(
          'M66 1000C96 860 70 700 104 560C120 480 200 430 300 372L312 388C230 440 176 500 168 570C250 520 330 520 420 470L426 486C340 548 240 560 170 640C160 760 176 880 214 1000Z',
          {
            fill: linear(60, 0, 220, 0, [0, '#3c2724'], [0.5, '#6b4a42'], [1, '#33201e']),
          },
        ),
        path('M104 560C80 470 20 440 -30 420V400C50 414 108 440 140 520Z', { fill: '#4a302c' }),
        ...puff(80, 330, 230, 150, 150),
        ...puff(330, 320, 190, 120, 120),
        ...puff(470, 440, 110, 70, 60),
        ...puff(200, 190, 240, 110, 130),
        /* 長椅 */
        path('M270 900H470M270 872H470M270 844H470', {
          stroke: '#8a5a3a',
          width: 13,
          cap: 'round',
        }),
        path('M292 836V950M448 836V950', { stroke: '#3c4046', width: 8, cap: 'round' }),
      ],
      fx: [
        { k: 'glint', area: [620, 760, 980, 240], n: 80, color: '#ffffff' },
        {
          k: 'fall',
          n: 95,
          size: [5, 13],
          vy: 58,
          vx: 62,
          sway: 46,
          color: '#f7b3c8',
          shape: 'petal',
        },
        {
          k: 'fall',
          n: 40,
          size: [5, 10],
          vy: 48,
          vx: 48,
          sway: 40,
          color: '#fdeaf0',
          shape: 'petal',
        },
      ],
    };
  },
  city() {
    const r = createRandom('city');
    const lit: [number, number, number][] = [];
    const panes: Shape[] = [];
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        const on = r.next() < 0.36;
        const [x, y] = [44 + i * 72, 236 + j * 84];
        panes.push(
          rect(x, y, 44, 56, {
            fill: on ? linear(0, y, 0, y + 56, [0, '#ffdf96'], [1, '#e9974a']) : '#1a2140',
            stroke: '#0c1024',
            width: 4,
          }),
        );
        if (on) lit.push([x + 22, y + 28, 66]);
      }
    return {
      items: [
        ...scenery(SW, SH, {
          scene: 'city',
          time: 'night',
          seed: 14,
          mist: 46,
          layers: 5,
          light: { x: 0.66, y: 0.2 },
          clouds: 40,
          front: false,
          details: true,
        }),
        rect(-20, 190, 380, 830, { fill: linear(0, 0, 360, 0, [0, '#0d1128'], [1, '#1b2142']) }),
        rect(-20, 176, 398, 22, { fill: '#252c52' }),
        ...panes,
        path('M88 176V96H176V176M96 96L132 62L168 96M104 176V130M160 176V130', {
          stroke: '#0c1024',
          width: 9,
        }),
        rect(88, 92, 88, 62, { fill: '#141936' }),
        path('M284 176V70M262 92H306M270 112H298', { stroke: '#141936', width: 5 }),
        ...cat(222, 178, 50, '#05070f'),
        /* 招牌 */
        halo(396, 420, 170, '#ff5a8a', '70'),
        rect(370, 330, 52, 190, { fill: '#160d22', stroke: '#ff5a8a', width: 5, radius: 8 }),
        path(
          'M384 356H408M384 372H408M396 350V384M384 408C396 398 408 408 396 418C384 428 396 438 408 428M384 462L396 450L408 462L396 474ZM384 494H408',
          { stroke: '#ffd0e0', width: 5, cap: 'round', join: 'round' },
        ),
        rect(-20, 940, SW + 40, 80, { fill: '#070a18' }),
      ],
      fx: [
        { k: 'glow', at: lit, color: '#ffb75a', speed: 0.6, low: 0.25 },
        { k: 'glow', at: [[396, 425, 190]], color: '#ff4f86', speed: 5.5, low: 0.62 },
        { k: 'rain', n: 60, lean: 0.06, len: 46, color: '#9fb6e8' },
        { k: 'mist', y: 780, h: 140, color: '#8a93c8', speed: 18 },
      ],
    };
  },
  ruins() {
    const r = createRandom('ruins');
    const stone = linear(20, 0, 380, 0, [0, '#1a0a0e'], [0.5, '#4a1c20'], [1, '#14070a']);
    return {
      items: [
        ...scenery(SW, SH, {
          scene: 'ruins',
          time: 'blood',
          seed: 5,
          mist: 58,
          layers: 4,
          light: { x: 0.62, y: 0.24 },
          clouds: 58,
          front: false,
          details: true,
        }),
        /* 近的拱門 */
        path(
          'M10 1010V360L40 330L70 350L120 250C190 170 300 190 352 280L372 270L392 1010H312V460C312 340 112 340 104 470V1010Z',
          { fill: stone },
        ),
        path('M104 470C112 340 312 340 312 460', { stroke: '#7a2f2e', width: 7, opacity: 0.7 }),
        path(
          'M10 520H104M10 660H104M10 800H104M312 560H388M312 700H390M312 840H392M58 520V660M340 560V700M50 800V900',
          { stroke: '#0c0406', width: 5, opacity: 0.7 },
        ),
        path(leaves(120, 262, 20, 90, r, 0.6, 2.4), { fill: '#1c0b0c' }),
        path(leaves(380, 300, 16, 80, r, 0.9, 2.2), { fill: '#1c0b0c' }),
        /* 插在地上的劍 */
        path('M206 930L198 742H222L214 930Z', {
          fill: linear(198, 0, 222, 0, [0, '#c98a86'], [0.5, '#f0cfc4'], [1, '#6a3a3c']),
        }),
        rect(170, 728, 80, 14, { fill: '#8a5a34', radius: 6 }),
        rect(203, 676, 14, 54, { fill: '#3a1a16', radius: 5 }),
        circle(210, 668, 12, { fill: '#b8863c' }),
        path(
          hill([
            [-20, 916],
            [200, 896],
            [460, 936],
            [900, 910],
            [1620, 946],
          ]),
          { fill: linear(0, 890, 0, SH, [0, '#2a0e11'], [1, '#080204']) },
        ),
        path(leaves(60, 1006, 26, 90, r, 3.8, 5.6), { fill: '#0a0304' }),
        path(leaves(430, 1010, 20, 80, r, 3.8, 5.6), { fill: '#0a0304' }),
      ],
      fx: [
        { k: 'mist', y: 640, h: 260, color: '#c23a30', speed: 20 },
        {
          k: 'fall',
          n: 70,
          size: [1.4, 4.4],
          vy: -46,
          vx: 26,
          sway: 32,
          color: '#ff7a3c',
          shape: 'ember',
        },
        {
          k: 'fall',
          n: 50,
          size: [1.6, 4.6],
          vy: 30,
          vx: 22,
          sway: 30,
          color: '#8a6a66',
          shape: 'dot',
        },
        { k: 'glow', at: [[992, 240, 420]], color: '#c22a1c', speed: 0.5, low: 0.35 },
      ],
    };
  },
  abyss() {
    const r = createRandom('abyss');
    const weed = (x: number, h: number, c: string, w: number): Shape => {
      const pts: Pt[] = Array.from({ length: 8 }, (_, i) => [
        x + Math.sin(i * 1.3 + x) * 20,
        SH + 10 - (h * i) / 7,
      ]);
      return path(smooth(pts), { stroke: c, width: w, cap: 'round' });
    };
    return {
      items: [
        sky([0, '#1c7c8c'], [0.3, '#0f5266'], [0.65, '#082c42'], [1, '#030f1c']),
        ...[180, 460, 720, 1010, 1290].map((x, i) =>
          path(
            polygon([
              [x, -10],
              [x + 90 + i * 8, -10],
              [x - 160 + i * 20, 900],
              [x - 420 + i * 20, 900],
            ]),
            {
              fill: linear(0, 0, 0, 860, [0, '#9ff0ec50'], [1, '#9ff0ec00']),
              opacity: 0.6,
            },
          ),
        ),
        /* 遠方的巨大影子 */
        path(
          'M900 640C980 470 1180 420 1330 470C1450 430 1540 480 1620 470V900H760C840 840 860 740 900 640Z',
          { fill: '#0a3850', opacity: 0.75 },
        ),
        path('M1080 560C1110 540 1150 540 1176 562C1150 582 1108 582 1080 560Z', {
          fill: '#b7f7df',
          opacity: 0.75,
        }),
        circle(1128, 561, 9, { fill: '#062a3c' }),
        /* 沉船 */
        path(
          'M-20 700L60 690L120 610L150 616L128 690L300 706C380 712 430 690 470 660C470 760 420 860 330 930H-20Z',
          { fill: linear(0, 620, 0, 930, [0, '#1d4a54'], [1, '#07202c']) },
        ),
        path(
          'M-20 760C160 780 320 776 450 736M-20 812C140 836 290 830 416 796M-20 866C120 886 260 880 372 852',
          { stroke: '#2f6a70', width: 5, opacity: 0.6 },
        ),
        path('M190 700L236 330L250 332L222 704ZM120 486L352 520L350 532L118 498Z', {
          fill: '#123a46',
        }),
        path('M236 500C280 540 320 548 344 536C330 600 300 640 262 650C270 600 262 550 236 500Z', {
          fill: '#4a7f80',
          opacity: 0.45,
        }),
        ...[70, 150, 232].flatMap((x) => [
          circle(x, 744, 17, { fill: '#04121c', stroke: '#4a8a88', width: 5 }),
        ]),
        halo(150, 744, 80, '#a8ffd8', '70'),
        circle(150, 744, 12, { fill: '#c6ffe6', opacity: 0.85 }),
        path(
          hill([
            [-20, 912],
            [300, 940],
            [700, 896],
            [1150, 946],
            [1620, 900],
          ]),
          { fill: linear(0, 890, 0, SH, [0, '#0f4452'], [1, '#04141f']) },
        ),
        ...Array.from({ length: 13 }, (_, i) =>
          weed(20 + i * 34 + (i % 3) * 9, r.range(90, 260), i % 2 ? '#1b6a5c' : '#0f4a48', 11),
        ),
        ...Array.from({ length: 10 }, (_, i) =>
          weed(1210 + i * 42, r.range(110, 300), i % 2 ? '#1b6a5c' : '#0f4a48', 12),
        ),
      ],
      fx: [
        {
          k: 'fall',
          n: 60,
          size: [3, 13],
          vy: -78,
          vx: 0,
          sway: 22,
          color: '#bff5f2',
          shape: 'ring',
        },
        { k: 'fly', n: 22, area: [40, 300, 1500, 600], color: '#6affe0' },
        {
          k: 'glow',
          at: [
            [150, 744, 130],
            [1128, 561, 120],
          ],
          color: '#9affd8',
          speed: 0.55,
          low: 0,
        },
      ],
    };
  },
  desk() {
    const r = createRandom('desk');
    const planks: Shape[] = [];
    for (let i = 0; i < 6; i++) {
      const y = i * 172 - 10;
      const c = mix('#6b4226', '#3f2413', r.next() * 0.7);
      planks.push(
        rect(0, y, SW, 170, {
          fill: linear(
            0,
            y,
            0,
            y + 170,
            [0, mix(c, '#ffffff', 0.05)],
            [1, mix(c, '#000000', 0.16)],
          ),
        }),
      );
      let d = '';
      for (let j = 0; j < 13; j++) {
        const yy = y + r.range(8, 162);
        d += `M0 ${num(yy)}C${num(r.range(200, 500))} ${num(yy + r.signed() * 14)} ${num(r.range(800, 1200))} ${num(yy + r.signed() * 14)} ${SW} ${num(yy + r.signed() * 8)}`;
      }
      planks.push(
        path(d, { stroke: '#2a1409', width: 2.4, opacity: 0.32 }),
        rect(0, y + 168, SW, 5, { fill: '#1a0c05', opacity: 0.8 }),
      );
    }
    return {
      items: [
        ...planks,
        rect(0, 0, SW, SH, {
          fill: radial(230, 330, 1500, [0, '#ffb25000'], [0.35, '#1a0a0460'], [1, '#080301d8']),
        }),
        halo(210, 330, 520, '#ffb14a', '88'),
        /* 燭台：由上往下看有一點斜 */
        ellipse(228, 490, 132, 42, '#000000', 0.42),
        path('M84 470C84 520 336 520 336 470C336 440 84 440 84 470Z', {
          fill: linear(84, 0, 336, 0, [0, '#6a4a1c'], [0.4, '#e0b45a'], [1, '#5a3c14']),
        }),
        path('M104 464C104 496 316 496 316 464C316 444 104 444 104 464Z', { fill: '#7a5620' }),
        path('M336 470C392 462 392 516 338 506', { stroke: '#b88a3e', width: 13 }),
        path('M170 466V268C170 254 250 250 250 268V466C250 482 170 482 170 466Z', {
          fill: linear(170, 0, 250, 0, [0, '#cdb98a'], [0.35, '#fff3d2'], [1, '#b89f6c']),
        }),
        path(
          'M170 268C166 300 176 330 172 362C186 368 188 320 192 300C200 340 206 330 208 290C216 300 220 380 232 372C240 364 236 310 250 268Z',
          { fill: '#fff6dc' },
        ),
        line(210, 262, 210, 240, { stroke: '#2a1a10', width: 5 }),
        /* 墨水瓶與羽毛筆 */
        ellipse(196, 800, 96, 24, '#000000', 0.42),
        path(
          'M120 790V716C120 694 142 690 158 690V668H216V690C232 690 254 694 254 716V790C254 812 120 812 120 790Z',
          {
            fill: linear(
              120,
              0,
              254,
              0,
              [0, '#1a2436'],
              [0.3, '#5a7190'],
              [0.5, '#22304a'],
              [1, '#0c1220'],
            ),
          },
        ),
        rect(152, 656, 70, 20, { fill: '#141b2a', radius: 7 }),
        path(
          'M190 668C250 560 330 470 452 400C430 470 400 500 372 522L390 526C350 566 316 584 286 590L300 598C262 624 230 636 206 662Z',
          { fill: linear(190, 660, 452, 400, [0, '#d8cdb4'], [0.5, '#ffffff'], [1, '#8a9bb0']) },
        ),
        path('M190 670C250 580 330 490 440 412', { stroke: '#8a7a5c', width: 4 }),
        /* 封蠟印章與信封 */
        ellipse(420, 914, 60, 16, '#000000', 0.4),
        path(
          'M382 906C382 884 396 878 400 852C386 820 396 790 420 790C444 790 454 820 440 852C444 878 458 884 458 906C458 922 382 922 382 906Z',
          { fill: linear(382, 0, 458, 0, [0, '#4a2412'], [0.4, '#b0703a'], [1, '#3a1a0a']) },
        ),
        rect(384, 896, 74, 18, { fill: '#c9a24e', radius: 6 }),
        circle(300, 926, 24, { fill: '#9c1f22' }),
        circle(300, 926, 16, { stroke: '#6d1013', width: 3 }),
      ],
      fx: [
        { k: 'fire', x: 210, y: 252, w: 26, h: 78 },
        { k: 'glow', at: [[210, 230, 420]], color: '#c9732a', speed: 4.6, low: 0.62 },
        { k: 'fly', n: 14, area: [40, 80, 900, 700], color: '#8a6a3a' },
      ],
    };
  },
};

function ellipse(
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  opacity: number,
): Shape {
  return path(
    `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(rx * 2)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-rx * 2)} 0Z`,
    { fill, opacity },
  );
}
/** 從一點散開的葉子（角度 a0～a1） */
function leaves(
  x: number,
  y: number,
  n: number,
  len: number,
  r: Random,
  a0 = 3.5,
  a1 = 5.9,
): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = r.range(a0, a1);
    const l = len * r.range(0.45, 1.1);
    const [ex, ey] = [x + Math.cos(a) * l, y + Math.sin(a) * l];
    const w = len * 0.11;
    const [nx, ny] = [-Math.sin(a) * w, Math.cos(a) * w];
    const [mx, my] = [x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6];
    d += `M${num(x)} ${num(y)}Q${num(mx + nx)} ${num(my + ny)} ${num(ex)} ${num(ey)}Q${num(mx - nx)} ${num(my - ny)} ${num(x)} ${num(y)}Z`;
  }
  return d;
}
/** 知更鳥，腳在 (x, y) */
function robin(x: number, y: number, k: number): Shape[] {
  return [
    {
      type: 'group',
      x,
      y,
      scale: k,
      items: [
        path('M-8 0V-14M6 0V-14', { stroke: '#5a3a22', width: 3.4 }),
        path('M-34 -34L-74 -18L-70 -30Z', { fill: '#4a3626' }),
        path(
          'M-44 -36C-40 -66 -8 -74 8 -78C14 -94 44 -92 46 -70C48 -40 30 -10 0 -10C-24 -10 -40 -20 -44 -36Z',
          { fill: '#7a5a3c' },
        ),
        path('M10 -78C20 -90 44 -88 46 -68C46 -40 30 -16 8 -14C-2 -34 2 -60 10 -78Z', {
          fill: '#e8622a',
        }),
        path('M8 -14C-8 -10 -20 -14 -28 -22C-12 -24 0 -30 6 -40C12 -30 12 -20 8 -14Z', {
          fill: '#f3ead8',
        }),
        path('M-44 -36C-30 -58 -10 -58 0 -46C-8 -30 -28 -26 -44 -36Z', { fill: '#553d29' }),
        path('M45 -74L60 -68L45 -64Z', { fill: '#d9a03a' }),
        circle(32, -74, 4.4, { fill: '#150d08' }),
        circle(33.4, -75.4, 1.4, { fill: '#ffffff' }),
      ],
    },
  ];
}

const cache = new Map<SceneId, Scene>();
/** 同一種背景只算一次 */
export function sceneOf(id: SceneId): Scene {
  let s = cache.get(id);
  if (!s) {
    s = SCENE[id]();
    cache.set(id, s);
  }
  return s;
}
/** 自己的背景圖上飄一點雪花般的光點 */
export const PHOTO_FX: readonly Fx[] = [
  { k: 'fly', n: 18, area: [20, 80, 1560, 860], color: '#ffe9b0' },
];

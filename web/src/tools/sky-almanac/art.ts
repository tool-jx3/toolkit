import { monthGrid, WEEK, weekday } from '@/core/civilDate';
import type { Picture, Shape } from '@/core/vector';
import { PICTURE_SERIF } from '@/core/vector';
import {
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  type Pt,
  path,
  radial,
  rect,
  smooth,
  text,
} from '@/core/vector/kit';
import type { SkyDoc } from './model';
import {
  clock,
  type Day,
  direction,
  type Moment,
  momentOf,
  PHASES,
  phaseIndex,
  whereOf,
} from './sky';
import { dateText, lunarText, moonLine, offsetText, sunLine } from './strings';

const mid = { anchor: 'middle' } as const;
/** 太陽的高度 → 天頂與地平線的顏色 */
const SKY: readonly (readonly [number, string, string])[] = [
  [-18, '#060a18', '#0f1832'],
  [-12, '#0a1128', '#1c2a50'],
  [-6, '#16244c', '#59507a'],
  [-1, '#2b4a80', '#ee8a52'],
  [6, '#4b8ac8', '#f6d9a4'],
  [18, '#3c86cf', '#bfe0f3'],
  [90, '#2f7ac6', '#b6dcf2'],
];
export function skyColors(altitude: number): [string, string] {
  if (altitude <= SKY[0]![0]) return [SKY[0]![1], SKY[0]![2]];
  const i = Math.max(
    1,
    SKY.findIndex((s) => altitude <= s[0]),
  );
  const [a, b] = [SKY[i - 1]!, SKY[i]!];
  const t = (altitude - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
}
/** 月亮：亮的那一側先畫在右邊，再順時針轉 turn 度（右邊是 0） */
export function moonDisc(
  x: number,
  y: number,
  r: number,
  fraction: number,
  turn: number,
  dark = '#2b3350',
): Shape {
  const rx = Math.abs(1 - 2 * fraction) * r;
  const lit = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx.toFixed(2)} ${r} 0 0 ${fraction > 0.5 ? 1 : 0} 0 ${-r}Z`;
  return {
    type: 'group',
    x,
    y,
    rotate: turn,
    items: [
      circle(0, 0, r, { fill: dark }),
      ...(fraction < 0.004
        ? []
        : [
            {
              type: 'group',
              clip:
                fraction > 0.996 ? `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z` : lit,
              items: [
                circle(0, 0, r, { fill: '#f6f0dc' }),
                ...(
                  [
                    [-0.32, -0.28, 0.27],
                    [0.12, -0.42, 0.17],
                    [0.3, -0.08, 0.22],
                    [-0.38, 0.2, 0.2],
                    [0.06, 0.34, 0.13],
                    [0.42, 0.36, 0.1],
                  ] as const
                ).map(([a, b, c]) =>
                  circle(a * r, b * r, c * r, { fill: '#cfc6ab', opacity: 0.55 }),
                ),
              ],
            } as Shape,
          ]),
      circle(0, 0, r, { stroke: '#ffffff', width: Math.max(0.8, r * 0.02), opacity: 0.25 }),
    ],
  };
}
const [W, SKY_H] = [1400, 600];
const HORIZON = 540;
export function dayPicture(d: SkyDoc, day: Day, now: Moment): Picture {
  const where = whereOf(d);
  /* 北半球面向南，南半球面向北 */
  const center = where.lat >= 0 ? 180 : 0;
  const px = (az: number) => ((((az - center + 180) % 360) + 360) % 360) * (W / 360);
  const py = (alt: number) => HORIZON - (alt / 90) * (HORIZON - 46);
  const [top, low] = skyColors(now.sun.altitude);
  const night = Math.min(1, Math.max(0, (-now.sun.altitude - 5) / 9));
  const r = createRandom('sky-stars');
  const ground = mix('#05070d', '#3c4a44', Math.min(1, Math.max(0, (now.sun.altitude + 8) / 22)));
  const hills = (y: number, amp: number, seed: string): string => {
    const q = createRandom(seed);
    const pts = Array.from({ length: 15 }, (_, i): Pt => [(i * W) / 14, y + q.signed() * amp]);
    return `${smooth(pts)}L${W} ${SKY_H}L0 ${SKY_H}Z`;
  };
  const [sx, sy, mx, my] = [
    px(now.sun.azimuth),
    py(now.sun.altitude),
    px(now.moon.azimuth),
    py(now.moon.altitude),
  ];
  const moonGlow = now.fraction * night;
  /* 一天 24 小時的明暗；每 10 分鐘一格 */
  const X0 = 70;
  const BW = W - 140;
  const tx = (m: number) => X0 + (m / 1440) * BW;
  const slots = Array.from({ length: 144 }, (_, i) => momentOf(d, day.start, i * 10 + 5));
  const barY = 690;
  const marks = (
    [
      ['天亮', day.dawn],
      ['日出', day.sunrise],
      ['日落', day.sunset],
      ['天黑', day.dusk],
    ] as const
  ).filter((m) => m[1] !== null);
  const fact = (label: string, value: string, x: number, y: number): Shape[] => [
    text(label, x, y, 25, { fill: '#8e99b8' }),
    text(value, x + 128, y, fitSize(value, 29, 300), { fill: '#f2f4fb', weight: 700 }),
  ];
  const title = `${dateText(d)}　星期${WEEK[weekday(d.year, d.month, d.day)]}`;
  const sub = [where.name, d.lunar ? lunarText(d) : '', offsetText(day.offset)]
    .filter(Boolean)
    .join('　');
  const ink = now.sun.altitude > 8 ? '#12304f' : '#ffffff';
  return {
    width: W,
    height: 1070,
    background: '#10162a',
    items: [
      {
        type: 'group',
        clip: `M0 0H${W}V${SKY_H}H0Z`,
        items: [
          rect(0, 0, W, SKY_H, { fill: linear(0, 0, 0, HORIZON, [0, top], [1, low]) }),
          ...(night > 0
            ? Array.from({ length: 190 }, () =>
                circle(r.range(0, W), r.next() ** 1.3 * HORIZON, r.range(0.7, 2.1), {
                  fill: '#ffffff',
                  opacity: night * r.range(0.25, 0.95) * (1 - moonGlow * 0.45),
                }),
              )
            : []),
          ...(now.sun.altitude > -9
            ? [
                circle(sx, Math.min(sy, HORIZON + 20), 330, {
                  fill: radial(
                    sx,
                    Math.min(sy, HORIZON + 20),
                    330,
                    [0, now.sun.altitude > 10 ? 'rgba(255,250,220,0.55)' : 'rgba(255,190,110,0.6)'],
                    [1, now.sun.altitude > 10 ? 'rgba(255,250,220,0)' : 'rgba(255,190,110,0)'],
                  ),
                }),
              ]
            : []),
          ...(now.sun.altitude > -2.5
            ? [circle(sx, sy, 34, { fill: now.sun.altitude > 10 ? '#fffbe6' : '#ffd58a' })]
            : []),
          ...(now.moon.altitude > -3
            ? [
                circle(mx, my, 190, {
                  fill: radial(
                    mx,
                    my,
                    190,
                    [0, `rgba(246,240,220,${(0.42 * moonGlow).toFixed(3)})`],
                    [1, 'rgba(246,240,220,0)'],
                  ),
                }),
                {
                  type: 'group',
                  opacity: now.sun.altitude > 0 ? 0.6 : 1,
                  items: [
                    moonDisc(mx, my, 46, now.fraction, now.tilt - 90, mix(top, '#ffffff', 0.09)),
                  ],
                } as Shape,
              ]
            : []),
          path(hills(HORIZON - 16, 20, 'far'), { fill: mix(ground, low, 0.42) }),
          path(hills(HORIZON + 14, 9, 'near'), { fill: ground }),
          ...Array.from({ length: 9 }, (_, i) => i * 45).flatMap((az) => {
            const x = px(az + center - 180 + 0.001) || 0;
            const at = az === 360 ? W - 34 : Math.min(W - 34, Math.max(34, x));
            return [
              text(direction(az + center + 180), at, SKY_H - 24, 25, {
                ...mid,
                fill: '#ffffff',
                opacity: 0.85,
                weight: 700,
              }),
            ];
          }),
        ],
      },
      text(title, 54, 62, 42, { fill: ink, weight: 700, family: PICTURE_SERIF }),
      text(sub, 54, 116, 28, { fill: ink, opacity: 0.85 }),
      text(clock(d.minute), W - 54, 72, 66, { anchor: 'end', fill: ink, weight: 700 }),
      /* 時間軸 */
      ...slots.map((s, i) =>
        rect(tx(i * 10) - 0.4, barY, BW / 144 + 0.8, 54, {
          fill:
            skyColors(s.sun.altitude)[1] === '#0f1832'
              ? '#131c38'
              : mix(...skyColors(s.sun.altitude), 0.45),
        }),
      ),
      ...slots.flatMap((s, i) =>
        s.moon.altitude > 0
          ? [
              rect(tx(i * 10) - 0.3, barY + 60, BW / 144 + 0.6, 9, {
                fill: mix('#3a4058', '#efe6c4', 0.2 + 0.8 * day.fraction),
              }),
            ]
          : [],
      ),
      ...[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) =>
        text(String(h), tx(h * 60), barY + 94, 22, { ...mid, fill: '#8e99b8' }),
      ),
      ...marks.flatMap(([label, m], i) => {
        const x = tx(m!);
        const left = i % 2 === 0;
        return [
          line(x, barY - 8, x, barY + 54, { stroke: '#ffffff', width: 2, opacity: 0.75 }),
          text(`${label} ${clock(m)}`, x + (left ? 4 : -4), barY - 26, 23, {
            anchor: left ? 'end' : 'start',
            fill: '#e6eaf6',
          }),
        ];
      }),
      ...(marks.length
        ? []
        : [text(sunLine(day), W / 2, barY - 26, 26, { ...mid, fill: '#e6eaf6' })]),
      path(`M${tx(d.minute)} ${barY + 58}l-11 -14v-50h22v50z`, {
        fill: '#ff6b5a',
        stroke: '#ffffff',
        width: 2,
      }),
      line(54, 820, W - 54, 820, { stroke: '#2b3557', width: 2 }),
      /* 月亮 */
      moonDisc(190, 945, 86, day.fraction, day.waxing === where.lat >= 0 ? 0 : 180),
      text(PHASES[phaseIndex(day.phase)]!, 316, 892, 52, {
        fill: '#ffffff',
        weight: 700,
        family: PICTURE_SERIF,
      }),
      text(`亮 ${Math.round(day.fraction * 100)}%`, 316, 950, 30, { fill: '#c9d1ea' }),
      text(moonLine(day), 316, 1000, 27, { fill: '#c9d1ea' }),
      ...fact('天亮', clock(day.dawn), 830, 878),
      ...fact('日出', clock(day.sunrise), 830, 928),
      ...fact('正午', clock(day.noon), 830, 978),
      ...fact(
        '白天',
        day.sun === 'up'
          ? '24 小時'
          : day.sunrise === null || day.sunset === null
            ? day.sun === 'down'
              ? '沒有'
              : '—'
            : `${Math.floor(((day.sunset - day.sunrise + 1440) % 1440) / 60)} 小時 ${((day.sunset - day.sunrise + 1440) % 1440) % 60} 分`,
        830,
        1028,
      ),
      ...fact('日落', clock(day.sunset), 1100, 878),
      ...fact('天黑', clock(day.dusk), 1100, 928),
      ...fact('全黑', clock(day.night), 1100, 978),
    ],
  };
}
export const MONTH = { width: 1400, top: 170, cell: 186, left: 49 };
export function monthPicture(d: SkyDoc, days: readonly Day[]): Picture {
  const rows = monthGrid(d.year, d.month, 0);
  const south = whereOf(d).lat < 0;
  const { width, top, cell, left } = MONTH;
  return {
    width,
    height: top + rows.length * cell + 50,
    background: '#10162a',
    items: [
      text(`${d.year} 年 ${d.month} 月`, 54, 66, 54, {
        fill: '#ffffff',
        weight: 700,
        family: PICTURE_SERIF,
      }),
      text(whereOf(d).name, width - 54, 66, 34, { anchor: 'end', fill: '#c9d1ea' }),
      ...WEEK.map((w, i) =>
        text(w, left + (i + 0.5) * cell, 138, 26, {
          ...mid,
          fill: i === 0 ? '#ff9a8a' : '#8e99b8',
          weight: 700,
        }),
      ),
      ...rows.flatMap((row, r) =>
        row.flatMap((n, c): Shape[] => {
          if (!n) return [];
          const v = days[n - 1]!;
          const [x, y] = [left + c * cell, top + r * cell];
          const p = phaseIndex(v.phase);
          const main = p % 2 === 0;
          /* 同一個主要月相連著兩天時只標最準的那天 */
          const off = (k: number) => {
            const q = days[k]?.phase;
            return q === undefined ? 9 : Math.abs(q * 4 - Math.round(q * 4));
          };
          const peak = main && off(n - 1) <= off(n - 2) && off(n - 1) <= off(n);
          return [
            rect(x + 4, y + 4, cell - 8, cell - 8, {
              fill: n === d.day ? '#2c3a68' : '#19213c',
              radius: 12,
              stroke: n === d.day ? '#ffd27a' : undefined,
              width: 3,
            }),
            text(String(n), x + 20, y + 32, 28, {
              fill: c === 0 ? '#ff9a8a' : '#ffffff',
              weight: 700,
            }),
            ...(peak
              ? [
                  text(PHASES[p]!, x + cell - 18, y + 32, 20, {
                    anchor: 'end',
                    fill: '#ffd27a',
                    weight: 700,
                  }),
                ]
              : []),
            moonDisc(x + cell / 2, y + 88, 36, v.fraction, v.waxing !== south ? 0 : 180, '#2b3350'),
            text(
              v.sun === 'up'
                ? '整天有太陽'
                : v.sun === 'down'
                  ? '整天沒太陽'
                  : `${clock(v.sunrise)}－${clock(v.sunset)}`,
              x + cell / 2,
              y + 152,
              20,
              { ...mid, fill: '#b4bedb' },
            ),
          ];
        }),
      ),
    ],
  };
}

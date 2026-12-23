/** 書皮、書頁與魔法陣（平的圖；打開與翻頁在 scene.ts） */
import { PICTURE_SERIF, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { bow, CHARM_IDS, charm } from '@/core/vector/charms';
import { emblem } from '@/core/vector/emblems';
import {
  arcText,
  type Bitmap,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  num,
  type Pt,
  path,
  polygon,
  radial,
  rect,
  smooth,
  star,
  text,
} from '@/core/vector/kit';
import type { BookDoc } from './model';

/** 一頁的大小；書皮四邊多 LIP */
export const PW = 440;
export const PH = 590;
export const LIP = 14;
export const BW = PW + LIP;
export const BH = PH + LIP * 2;
const serif = { family: PICTURE_SERIF };
const corners: readonly Pt[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const spin = (r: number, a: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];

/** 封面（書脊在左邊） */
export function coverShapes(d: BookDoc): Shape[] {
  const { leather: c, metal: m } = d;
  const [dark, pale] = [mix(c, '#000000', 0.42), mix(c, '#ffffff', 0.18)];
  const [cx, cy] = [BW / 2 + 12, BH / 2];
  const r = createRandom(`cover-${d.seed}`);
  const gold = linear(
    0,
    0,
    BW,
    BH,
    [0, mix(m, '#ffffff', 0.5)],
    [0.45, m],
    [0.6, mix(m, '#ffffff', 0.35)],
    [1, mix(m, '#3a2408', 0.35)],
  );
  const frame = (inset: number, width: number): Shape =>
    path(`M${40 + inset} ${inset}H${BW - inset}V${BH - inset}H${40 + inset}Z`, {
      stroke: m,
      width,
      join: 'round',
    });
  const out: Shape[] = [
    rect(0, 0, BW, BH, { fill: linear(0, 0, BW, BH, [0, pale], [0.5, c], [1, dark]), radius: 8 }),
    /* 皮的紋路 */
    ...Array.from({ length: 34 }, () => {
      const [x, y] = [r.range(30, BW), r.range(0, BH)];
      return line(x, y, x + r.signed() * 46, y + r.signed() * 30, {
        stroke: r.next() < 0.5 ? pale : dark,
        width: 1.4,
        opacity: 0.4,
      });
    }),
    rect(0, 0, 30, BH, { fill: dark, opacity: 0.55 }),
    line(34, 0, 34, BH, { stroke: dark, width: 3 }),
  ];
  const plate = (y: number, w = 290): Shape[] =>
    d.book.trim()
      ? [
          text(d.book.trim(), cx, y, fitSize(d.book.trim(), 36, w), {
            anchor: 'middle',
            weight: 900,
            fill: m,
            ...serif,
          }),
        ]
      : [];
  const mark = (y: number, size: number): Shape => emblem(d.mark, cx, y, size, { fill: m });
  switch (d.cover) {
    case 'leather':
      out.push(frame(22, 3), mark(cy - 40, 150), ...plate(BH - 120));
      break;
    case 'royal': {
      out.push(frame(26, 5), frame(38, 1.5));
      for (const [i, [x, y]] of corners.entries())
        out.push({
          type: 'group',
          x: x ? BW : 34,
          y: y ? BH : 0,
          rotate: i * 90,
          items: [
            path('M0 0H112C84 8 74 26 48 26C54 42 42 54 26 48C26 74 8 84 0 112Z', {
              fill: gold,
              stroke: dark,
              width: 3,
            }),
            circle(24, 24, 9, { fill: d.light, stroke: dark, width: 3 }),
          ],
        });
      out.push(
        circle(cx, cy - 30, 118, { fill: dark, stroke: m, width: 9 }),
        circle(cx, cy - 30, 101, { stroke: m, width: 2 }),
        ...Array.from({ length: 8 }, (_, i) => {
          const [x, y] = spin(118, (i / 8) * Math.PI * 2);
          return circle(cx + x, cy - 30 + y, 10, {
            fill: i % 2 ? m : d.light,
            stroke: dark,
            width: 3,
          });
        }),
        mark(cy - 30, 122),
        ...plate(BH - 100, 250),
      );
      break;
    }
    case 'night':
      out.push(
        ...Array.from({ length: 70 }, () =>
          circle(r.range(44, BW - 10), r.range(10, BH - 10), r.range(0.8, 3), {
            fill: m,
            opacity: r.range(0.4, 1),
          }),
        ),
        circle(cx, cy - 40, 128, { stroke: m, width: 3 }),
        circle(cx, cy - 40, 158, { stroke: m, width: 1.5, dash: [4, 9] }),
        ...Array.from({ length: 12 }, (_, i) => {
          const [x, y] = spin(143, (i / 12) * Math.PI * 2);
          return path(polygon(star(cx + x, cy - 40 + y, i % 3 ? 7 : 13, 4, 0.3)), { fill: m });
        }),
        mark(cy - 40, 160),
        ...plate(BH - 92),
        frame(16, 2),
      );
      break;
    case 'vine': {
      for (const side of [0, 1]) {
        const x = side ? BW - 44 : 82;
        const stem: Pt[] = Array.from({ length: 9 }, (_, i) => [
          x + Math.sin(i * 1.5 + side) * 17,
          24 + (i * (BH - 48)) / 8,
        ]);
        out.push(path(smooth(stem), { stroke: m, width: 5, cap: 'round' }));
        for (const [i, [sx, sy]] of stem.entries())
          for (const s of [-1, 1])
            out.push({
              type: 'group',
              x: sx,
              y: sy + s * 9,
              rotate: s * 62 + (i % 3) * 14,
              items: [
                path('M0 0C12 -12 12 -30 0 -42C-12 -30 -12 -12 0 0Z', {
                  fill: i % 2 ? m : mix(m, c, 0.35),
                }),
              ],
            });
      }
      out.push(
        circle(cx, cy - 40, 96, { fill: dark, stroke: m, width: 6 }),
        mark(cy - 40, 118),
        ...plate(BH - 110, 230),
      );
      break;
    }
    case 'chain': {
      out.push(frame(20, 3), ...plate(96, 260));
      const chain = (y0: number, y1: number) => {
        const n = 13;
        for (let i = 0; i < n; i++) {
          const k = (i + 0.5) / n;
          const deg = (Math.atan2(y1 - y0, BW) * 180) / Math.PI;
          out.push({
            type: 'group',
            x: BW * k,
            y: y0 + (y1 - y0) * k,
            rotate: deg,
            items:
              i % 2
                ? [rect(-20, -6, 40, 12, { fill: gold, stroke: dark, width: 3, radius: 6 })]
                : [
                    path('M-12 -13H12A13 13 0 0 1 12 13H-12A13 13 0 0 1 -12 -13Z', {
                      stroke: dark,
                      width: 13,
                    }),
                    path('M-12 -13H12A13 13 0 0 1 12 13H-12A13 13 0 0 1 -12 -13Z', {
                      stroke: m,
                      width: 7,
                    }),
                  ],
          });
        }
      };
      chain(150, BH - 90);
      chain(BH - 90, 150);
      const ly = BH / 2 + 30;
      out.push(
        path(
          `M${BW / 2 - 42} ${ly - 50}V${ly - 88}A42 42 0 0 1 ${BW / 2 + 42} ${ly - 88}V${ly - 50}`,
          { stroke: dark, width: 26 },
        ),
        path(
          `M${BW / 2 - 42} ${ly - 50}V${ly - 88}A42 42 0 0 1 ${BW / 2 + 42} ${ly - 88}V${ly - 50}`,
          { stroke: mix(m, '#ffffff', 0.3), width: 16 },
        ),
        rect(BW / 2 - 72, ly - 56, 144, 122, { fill: gold, stroke: dark, width: 5, radius: 14 }),
        emblem(d.mark, BW / 2, ly + 5, 82, { fill: dark }),
      );
      break;
    }
    default:
      out.push(
        frame(20, 3),
        ...Array.from({ length: 22 }, (_, i) =>
          path(
            polygon(star(56 + ((i * 97) % (BW - 80)), 40 + ((i * 173) % (BH - 80)), 9, 5, 0.5)),
            { fill: m, opacity: 0.55 },
          ),
        ),
        mark(cy - 90, 140),
        rect(0, cy + 70, BW, 54, { fill: d.light, stroke: dark, width: 3 }),
        rect(0, cy + 80, BW, 4, { fill: '#ffffff', opacity: 0.6 }),
        rect(0, cy + 110, BW, 4, { fill: '#ffffff', opacity: 0.6 }),
        bow(cx, cy + 97, 230, d.light, { tails: 90 }),
        ...plate(64, 280),
      );
  }
  return out;
}
/** 封面的裡面 */
export const insideShapes = (d: BookDoc): Shape[] => [
  rect(0, 0, BW, BH, { fill: mix(d.leather, '#000000', 0.2), radius: 8 }),
  rect(LIP, LIP, BW - LIP, BH - LIP * 2, { fill: mix(d.leather, d.paper, 0.45) }),
];
/** 一張紙：side 是書脊在哪邊；lines 是上面有沒有看不懂的字 */
export function pageShapes(d: BookDoc, side: 'left' | 'right', lines: number | null): Shape[] {
  const dark = mix(d.paper, '#6b4a26', 0.5);
  /* 右頁的書脊在左邊 */
  const spine = side === 'right' ? 0 : PW;
  const out: Shape[] = [
    rect(0, 0, PW, PH, { fill: d.paper }),
    rect(0, 0, PW, PH, {
      fill: radial(PW / 2, PH / 2, 420, [0, `${dark}00`], [0.7, `${dark}18`], [1, `${dark}66`]),
    }),
    rect(0, 0, PW, PH, {
      fill: linear(
        spine,
        0,
        PW - spine,
        0,
        [0, `${mix(dark, '#000000', 0.35)}99`],
        [0.07, `${dark}55`],
        [0.2, `${dark}00`],
        [1, `${dark}00`],
      ),
    }),
  ];
  if (lines !== null) {
    const r = createRandom(`page-${d.seed}-${lines}`);
    const x0 = side === 'right' ? 62 : 44;
    const w = PW - 106;
    const figure = r.next() < 0.6 ? r.int(0, 2) : -1;
    for (let i = 0; i < 17; i++) {
      const y = 66 + i * 29;
      if (figure >= 0 && i >= 3 + figure * 3 && i < 9 + figure * 3) continue;
      let p = '';
      for (let x = 0; x < w * (i % 6 === 5 ? 0.55 : 1); ) {
        const n = r.range(16, 54);
        p += `M${num(x0 + x)} ${num(y + r.signed() * 1.5)}q${num(n / 4)} ${num(r.signed() * 11)} ${num(n / 2)} 0t${num(n / 2)} ${num(r.signed() * 3)}`;
        x += n + r.range(8, 16);
      }
      out.push(path(p, { stroke: d.ink, width: 2.6, cap: 'round', opacity: 0.55 }));
    }
    if (figure >= 0) {
      const y = 66 + (5.6 + figure * 3) * 29;
      const x = x0 + w / 2;
      out.push(
        circle(x, y, 72, { stroke: d.ink, width: 2.6, opacity: 0.6 }),
        path(polygon(star(x, y, 70, r.int(5, 8), 0.5)), {
          stroke: d.ink,
          width: 2.2,
          opacity: 0.6,
          join: 'round',
        }),
        charm(r.pick(CHARM_IDS), x, y, 42, { fill: d.ink, opacity: 0.6 }),
      );
    }
  }
  return out;
}
/** 魔法陣，中心 (0, 0)、半徑 170 */
export function circleShapes(d: BookDoc, color: string): Shape[] {
  const R = 170;
  const n = d.points;
  const words = (d.sub.trim() || d.name.trim() || '✦').toUpperCase();
  const room = Math.PI * 2 * 146;
  const one = `${words} ✦ `;
  const rep = Math.max(1, Math.round(room / Math.max(40, one.length * 14)));
  const step = n > 4 ? 2 : 1;
  const inner = 124;
  const pts: Pt[] = Array.from({ length: n }, (_, i) =>
    spin(inner, (i / n) * Math.PI * 2 - Math.PI / 2),
  );
  let web = '';
  for (let i = 0; i < n; i++) {
    const [a, b] = [pts[i]!, pts[(i + step) % n]!];
    web += `M${num(a[0])} ${num(a[1])}L${num(b[0])} ${num(b[1])}`;
  }
  return [
    circle(0, 0, R, { stroke: color, width: 5 }),
    circle(0, 0, R - 8, { stroke: color, width: 1.6 }),
    circle(0, 0, 130, { stroke: color, width: 3 }),
    ...arcText(one.repeat(rep).trimEnd(), 0, 0, 146, fitArc(one.repeat(rep), room), {
      fill: color,
      weight: 700,
      ...serif,
    }),
    path(web, { stroke: color, width: 3, join: 'round' }),
    path(polygon(pts), { stroke: color, width: 1.6, join: 'round' }),
    ...pts.map(([x, y]) => circle(x, y, 9, { fill: color })),
    circle(0, 0, 58, { stroke: color, width: 2.4 }),
    circle(0, 0, 52, { stroke: color, width: 1.2, dash: [3, 5] }),
    emblem(d.mark, 0, 0, 72, { fill: color }),
  ];
}
const fitArc = (t: string, room: number): number => Math.min(21, fitSize(t, 21, room * 0.96, 8));
/** 中間的圖（魔法陣、圖案、自己的圖），中心 (0, 0)、大約 340 見方 */
export function markShapes(d: BookDoc, img: Bitmap | null, color: string): Shape[] {
  if (d.show === 'none') return [];
  if (d.show === 'image' && img) {
    const k = Math.min(350 / img.width, 400 / img.height);
    const [w, h] = [img.width * k, img.height * k];
    return [{ type: 'image', source: img.source, x: -w / 2, y: -h / 2, w, h }];
  }
  if (d.show === 'emblem') return [emblem(d.mark, 0, 0, 290, { fill: color })];
  return circleShapes(d, color);
}
/** 右頁的咒文 */
export function spellShapes(d: BookDoc, part: 'name' | 'rest'): Shape[] {
  const [x, w] = [66, PW - 112];
  const cx = x + w / 2;
  const name = d.name.trim();
  if (part === 'name')
    return [
      text(name, cx, 104, fitSize(name, 58, w), {
        anchor: 'middle',
        weight: 900,
        fill: d.ink,
        ...serif,
      }),
    ];
  const out: Shape[] = [];
  if (d.sub.trim())
    out.push(
      text(d.sub.trim(), cx, 158, fitSize(d.sub.trim(), 22, w), {
        anchor: 'middle',
        fill: d.ink,
        opacity: 0.75,
        ...serif,
      }),
    );
  out.push(
    path(`M${x} 188H${cx - 22}M${cx + 22} 188H${x + w}`, { stroke: d.ink, width: 2 }),
    path(polygon(star(cx, 188, 11, 4, 0.36)), { fill: d.ink }),
  );
  let y = 226;
  for (const f of d.facts
    .split('\n')
    .filter((l) => l.trim())
    .slice(0, 4)) {
    out.push(
      text(f.trim(), x, y, fitSize(f.trim(), 20, w), { weight: 700, fill: d.ink, ...serif }),
    );
    y += 31;
  }
  if (y > 226) y += 14;
  const room = PH - 40 - y;
  /* 字多就小一點 */
  let size = 22;
  let rows: string[] = [];
  for (; size >= 13; size--) {
    rows = d.text.split('\n').flatMap((l) => (l.trim() ? wrapEstimated(l.trim(), size, w) : ['']));
    if (rows.length * size * 1.65 <= room) break;
  }
  rows.forEach((l, i) => {
    out.push(text(l, x, y + (i + 0.5) * size * 1.65, size, { fill: d.ink, ...serif }));
  });
  return out;
}
/** 攤平的兩頁 */
export function flatPicture(d: BookDoc, img: Bitmap | null): Picture {
  const [w, h] = [PW * 2 + 80, PH + 80];
  return {
    width: w,
    height: h,
    items: [
      rect(40 - LIP, 40 - LIP, PW * 2 + LIP * 2, PH + LIP * 2, { fill: d.leather, radius: 10 }),
      {
        type: 'group',
        x: 40,
        y: 40,
        items: [
          ...pageShapes(d, 'left', null),
          { type: 'group', x: PW / 2 - 8, y: PH / 2, items: markShapes(d, img, d.ink) },
        ],
      },
      {
        type: 'group',
        x: 40 + PW,
        y: 40,
        items: [
          ...pageShapes(d, 'right', null),
          ...spellShapes(d, 'name'),
          ...spellShapes(d, 'rest'),
        ],
      },
    ],
  };
}

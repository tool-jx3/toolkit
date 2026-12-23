import type { Picture, Shape } from '@/core/vector';
import {
  type Bitmap,
  circle,
  coverImage,
  createRandom,
  linear,
  mix,
  num,
  type Pt,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
} from '@/core/vector/kit';
import { paperSheet } from '@/core/vector/paper';
import { type Ground, H, type Trail, type TrailDoc, W } from './model';
import { PRINTS, printShapes } from './prints';
import { curve, type Step, steps } from './rules';

/** 同一個形狀上色（線的部分只換線色） */
const tint = (items: readonly Shape[], c: string): Shape[] =>
  items.map((s): Shape => {
    if (s.type === 'group') return { ...s, items: tint(s.items, c) };
    if (s.type === 'image' || s.type === 'text') return s;
    return s.stroke ? { ...s, stroke: c } : { ...s, fill: c };
  });
export const walkOf = (t: Trail): Step[] => steps(t.points, t);
const fadeAt = (t: Trail, at: number) => (t.fade ? Math.max(0.07, (1 - at) ** 1.35) : 1);

function printAt(t: Trail, s: Step, n: number): Shape[] {
  const k = t.size / 100;
  const base = printShapes(t.print, s.hind);
  const r = createRandom(`print-${t.seed}-${n}`);
  const opacity = (t.alpha / 100) * fadeAt(t, s.at) * (t.look === 'flat' ? 1 : r.range(0.82, 1));
  const g = (items: Shape[], dx = 0, dy = 0, a = opacity): Shape => ({
    type: 'group',
    x: s.x + dx,
    y: s.y + dy,
    rotate: s.turn,
    scale: k,
    mirror: !s.left,
    opacity: a,
    items,
  });
  if (t.look === 'snow') {
    const e = Math.max(1.4, t.size * 0.045);
    return [
      g(tint(base, '#ffffff'), e, e, opacity * 0.9),
      g(tint(base, t.color), 0, 0, opacity * 0.72),
      g(tint(base, mix(t.color, '#1c2a40', 0.45)), -e * 0.5, -e * 0.5, opacity * 0.22),
    ];
  }
  if (t.look === 'mud' || t.look === 'blood') {
    const drops = Array.from({ length: r.int(1, t.look === 'blood' ? 4 : 3) }, () => {
      const a = r.range(0, 6.28);
      const q = r.range(34, 78);
      return circle(Math.cos(a) * q, Math.sin(a) * q, r.range(1, 4.4), { fill: t.color });
    });
    return [
      g([
        ...tint(base, t.color),
        ...drops,
        /* 沒印到的地方 */
        ...Array.from({ length: 7 }, () =>
          circle(r.range(-22, 22), r.range(-44, 44), r.range(1.4, 4.4), {
            fill: mix(t.color, '#ffffff', 0.42),
            opacity: 0.4,
          }),
        ),
      ]),
    ];
  }
  return [g(tint(base, t.color))];
}
/** 拖著的那一腳：兩個腳印之間的拖痕 */
function dragMarks(t: Trail, list: readonly Step[]): Shape[] {
  if (!t.drag) return [];
  const weak = list.filter((s) => !s.left && !s.hind);
  const r = createRandom(`drag-${t.seed}`);
  return weak.slice(1).flatMap((b, i): Shape[] => {
    const a = weak[i]!;
    const mid: Pt = [
      (a.x + b.x) / 2 + r.signed() * t.size * 0.14,
      (a.y + b.y) / 2 + r.signed() * t.size * 0.14,
    ];
    return [
      path(smooth([[a.x, a.y], mid, [b.x, b.y]]), {
        stroke: t.color,
        width: t.size * 0.17,
        cap: 'round',
        opacity: (t.alpha / 100) * fadeAt(t, b.at) * (t.look === 'snow' ? 0.3 : 0.36),
      }),
    ];
  });
}
/** 觸手、蛇：一整條痕跡 */
function crawl(t: Trail): Shape[] {
  const line = curve(t.points);
  const r = createRandom(`crawl-${t.seed}`);
  const side: Pt[] = [];
  const back: Pt[] = [];
  let dist = 0;
  const marks: Shape[] = [];
  const snake = t.print === 'snake';
  const wave = t.size * (snake ? 1.1 : 0.4) * (0.4 + t.sway / 60);
  const long = t.size * (snake ? 5.2 : 6.5);
  const mids: { p: Pt; a: number; at: number }[] = [];
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1]!, line[i]!];
    const seg = Math.hypot(q[0] - p[0], q[1] - p[1]);
    dist += seg;
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const off = Math.sin((dist / long) * Math.PI * 2) * wave;
    mids.push({ p: [q[0] - Math.sin(a) * off, q[1] + Math.cos(a) * off], a, at: i / line.length });
  }
  mids.forEach((m, i) => {
    const w = t.size * (snake ? 0.22 : 0.36) * (0.8 + r.next() * 0.34) * (i < 3 ? 0.5 : 1);
    side.push([m.p[0] - Math.sin(m.a) * w, m.p[1] + Math.cos(m.a) * w]);
    back.unshift([m.p[0] + Math.sin(m.a) * w, m.p[1] - Math.cos(m.a) * w]);
  });
  const body = polygon([...side, ...back]);
  const a0 = t.alpha / 100;
  if (t.look === 'snow')
    marks.push({
      type: 'group',
      x: 3,
      y: 3,
      items: [path(body, { fill: '#ffffff', opacity: a0 * 0.9 })],
    });
  marks.push(path(body, { fill: t.color, opacity: a0 * (t.look === 'snow' ? 0.5 : 0.62) }));
  if (snake)
    marks.push(
      ...mids
        .filter((_, i) => i % 2 === 0)
        .map((m) => {
          const w = t.size * 0.2;
          return path(
            `M${num(m.p[0] - Math.sin(m.a) * w)} ${num(m.p[1] + Math.cos(m.a) * w)}L${num(m.p[0] + Math.sin(m.a) * w)} ${num(m.p[1] - Math.cos(m.a) * w)}`,
            { stroke: mix(t.color, '#000000', 0.4), width: t.size * 0.03, opacity: a0 * 0.4 },
          );
        }),
    );
  /* 吸盤 */ else
    marks.push(
      ...mids
        .filter((_, i) => i % 3 === 1)
        .flatMap((m, i) => {
          const w = t.size * 0.17 * (i % 2 ? 1 : -1);
          const s = t.size * r.range(0.09, 0.15);
          return [
            circle(m.p[0] - Math.sin(m.a) * w, m.p[1] + Math.cos(m.a) * w, s, {
              stroke: mix(t.color, '#000000', 0.45),
              width: s * 0.42,
              opacity: a0 * 0.75,
            }),
          ];
        }),
    );
  return marks;
}
export const trailShapes = (t: Trail): Shape[] => {
  if (PRINTS[t.print].trail) return crawl(t);
  const list = walkOf(t);
  return [...dragMarks(t, list), ...list.flatMap((s, i) => printAt(t, s, i))];
};

function groundShapes(g: Ground): Shape[] {
  const r = createRandom(`ground-${g}`);
  if (g === 'none') return [];
  if (g === 'snow' || g === 'sand') {
    const c = g === 'snow' ? '#e8eff7' : '#d9b981';
    const d = g === 'snow' ? '#b9cbe0' : '#b48c51';
    return [
      rect(0, 0, W, H, { fill: linear(0, 0, W, H, [0, mix(c, '#ffffff', 0.35)], [1, c]) }),
      ...Array.from({ length: 26 }, () => {
        const [x, y, a] = [r.range(0, W), r.range(0, H), r.range(90, 330)];
        return circle(x, y, a, {
          fill: radial(x, y, a, [0, `${r.next() < 0.5 ? d : '#ffffff'}3a`], [1, `${d}00`]),
        });
      }),
      ...(g === 'sand'
        ? Array.from({ length: 22 }, (_, i) => {
            const y = (i + r.next()) * (H / 22);
            return path(
              `M-10 ${num(y)}q${W / 4} ${num(r.signed() * 26)} ${W / 2} 0t${W / 2 + 20} ${num(r.signed() * 20)}`,
              {
                stroke: d,
                width: 5,
                opacity: 0.22,
              },
            );
          })
        : []),
      ...paperGrain(W, H, g, { color: g === 'snow' ? '#7f9cc0' : '#7a5526', amount: 2.2 }),
    ];
  }
  if (g === 'wood') {
    const h = 125;
    return Array.from({ length: H / h }, (_, i): Shape[] => {
      const tone = mix('#a9794a', r.next() < 0.5 ? '#ffffff' : '#000000', r.range(0, 0.1));
      const cut = r.range(200, W - 200);
      return [
        rect(0, i * h, W, h, { fill: tone }),
        ...Array.from({ length: 6 }, () => {
          const y = i * h + r.range(8, h - 8);
          return path(
            `M0 ${num(y)}q${W / 4} ${num(r.signed() * 14)} ${W / 2} 0t${W / 2} ${num(r.signed() * 10)}`,
            {
              stroke: '#5a3718',
              width: r.range(1, 3),
              opacity: 0.22,
            },
          );
        }),
        rect(0, i * h + h - 4, W, 4, { fill: '#2c180a', opacity: 0.6 }),
        rect(cut, i * h, 4, h, { fill: '#2c180a', opacity: 0.6 }),
        circle(cut - 16, i * h + 24, 4, { fill: '#2c180a', opacity: 0.5 }),
        circle(cut + 20, i * h + 24, 4, { fill: '#2c180a', opacity: 0.5 }),
      ];
    }).flat();
  }
  if (g === 'stone') {
    const s = 200;
    const out: Shape[] = [rect(0, 0, W, H, { fill: '#4d5057' })];
    for (let y = 0; y < H; y += s)
      for (let x = (y / s) % 2 ? -s / 2 : 0; x < W; x += s)
        out.push(
          rect(x + 4, y + 4, s - 8, s - 8, {
            fill: mix('#80848c', r.next() < 0.5 ? '#ffffff' : '#000000', r.range(0, 0.14)),
            radius: 9,
          }),
        );
    return [...out, ...paperGrain(W, H, g, { color: '#23252b', amount: 1.8 })];
  }
  return paperSheet(W, H, { color: '#ead8b0', wear: 45, seed: 'trail', folds: true }, []);
}
/** 編輯時一定看得到地面；匯出照「連底圖一起」 */
export function trailPicture(d: TrailDoc, img: Bitmap | null, ground = d.withGround): Picture {
  return {
    width: W,
    height: H,
    items: [
      ...(ground ? (img ? [coverImage(img, 0, 0, W, H)] : groundShapes(d.ground)) : []),
      ...d.trails.flatMap(trailShapes),
    ],
  };
}

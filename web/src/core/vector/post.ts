/** 郵件的零件（2026-12-23，祕密信件、明信片與電報共用）：封蠟、郵票、郵戳 */
import { type EmblemId, emblem } from './emblems';
import { PICTURE_SERIF, type Shape } from './index';
import {
  arcText,
  circle,
  createRandom,
  fitSize,
  linear,
  mix,
  num,
  path,
  radial,
  rect,
  smooth,
  text,
} from './kit';

/** 封蠟，中心在 (x, y) */
export function waxShapes(x: number, y: number, r: number, color: string, id: EmblemId): Shape[] {
  const rnd = createRandom(`wax-${id}`);
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const k = r * rnd.range(0.98, 1.16);
    return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const;
  });
  const dark = mix(color, '#000000', 0.42);
  return [
    path(
      smooth(
        pts.map(([a, b]) => [a + 2, b + 5] as const),
        true,
      ),
      { fill: '#000000', opacity: 0.28 },
    ),
    path(smooth(pts, true), {
      fill: radial(
        x - r * 0.35,
        y - r * 0.4,
        r * 1.7,
        [0, mix(color, '#ffffff', 0.28)],
        [0.5, color],
        [1, dark],
      ),
    }),
    circle(x, y, r * 0.78, {
      fill: mix(color, '#000000', 0.16),
      stroke: mix(color, '#ffffff', 0.25),
      width: r * 0.05,
    }),
    emblem(id, x + 1.5, y + 2.5, r * 1.14, { fill: mix(color, '#ffffff', 0.34) }),
    emblem(id, x, y, r * 1.14, { fill: dark }),
  ];
}
/** 一張郵票，左上角在 (0, 0)，寬 w；鋸齒邊 */
export function stampShapes(
  w: number,
  o: { emblem: EmblemId; land: string; price: string; color: string },
): Shape[] {
  const h = w * 1.24;
  const n = 11;
  const t = w / n;
  const m = Math.round(h / t);
  const v = h / m;
  let d = 'M0 0';
  const r = t * 0.3;
  for (let i = 0; i < n; i++)
    d += `H${num(i * t + t / 2 - r)}a${num(r)} ${num(r)} 0 0 0 ${num(r * 2)} 0`;
  d += `H${num(w)}`;
  for (let i = 0; i < m; i++)
    d += `V${num(i * v + v / 2 - r)}a${num(r)} ${num(r)} 0 0 0 0 ${num(r * 2)}`;
  d += `V${num(h)}`;
  for (let i = n - 1; i >= 0; i--)
    d += `H${num(i * t + t / 2 + r)}a${num(r)} ${num(r)} 0 0 0 ${num(-r * 2)} 0`;
  d += 'H0';
  for (let i = m - 1; i >= 0; i--)
    d += `V${num(i * v + v / 2 + r)}a${num(r)} ${num(r)} 0 0 0 0 ${num(-r * 2)}`;
  const b = w * 0.1;
  const [iw, ih] = [w - b * 2, h - b * 2];
  const pale = mix(o.color, '#ffffff', 0.86);
  return [
    path(`${d}Z`, { fill: '#fbf8ee', stroke: '#00000022', width: 1 }),
    rect(b, b, iw, ih, {
      fill: linear(
        0,
        b,
        0,
        b + ih,
        [0, mix(o.color, '#ffffff', 0.12)],
        [1, mix(o.color, '#000000', 0.22)],
      ),
    }),
    circle(w / 2, b + ih * 0.5, iw * 0.39, { fill: pale }),
    circle(w / 2, b + ih * 0.5, iw * 0.43, { stroke: pale, width: w * 0.012 }),
    emblem(o.emblem, w / 2, b + ih * 0.5, iw * 0.56, { fill: mix(o.color, '#000000', 0.2) }),
    text(o.land, w / 2, b + ih * 0.085, fitSize(o.land, w * 0.115, iw * 0.92), {
      anchor: 'middle',
      weight: 700,
      fill: pale,
      family: PICTURE_SERIF,
    }),
    text(o.price, w / 2, b + ih * 0.905, fitSize(o.price, w * 0.15, iw * 0.9), {
      anchor: 'middle',
      weight: 700,
      fill: pale,
      family: PICTURE_SERIF,
    }),
  ];
}
/** 郵戳：圓圈裡是地點與日期，後面拖著波浪線。(x, y) 是圓心 */
export function postmarkShapes(
  x: number,
  y: number,
  r: number,
  o: { place: string; date: string; color: string; seed: string | number; waves?: number },
): Shape[] {
  if (!o.place.trim() && !o.date.trim()) return [];
  const rnd = createRandom(`postmark-${o.seed}`);
  const waves = o.waves ?? 5;
  let d = '';
  for (let i = 0; i < waves; i++) {
    const yy = (i - (waves - 1) / 2) * r * 0.32;
    d += `M${num(r * 1.06)} ${num(yy)}q${num(r * 0.3)} ${num(-r * 0.22)} ${num(r * 0.6)} 0t${num(r * 0.6)} 0t${num(r * 0.6)} 0t${num(r * 0.6)} 0`;
  }
  return [
    {
      type: 'group',
      x,
      y,
      rotate: rnd.range(-14, 6),
      opacity: 0.74,
      items: [
        circle(0, 0, r, { stroke: o.color, width: r * 0.055 }),
        circle(0, 0, r * 0.62, { stroke: o.color, width: r * 0.03 }),
        ...arcText(o.place.trim(), 0, 0, r * 0.8, r * 0.25, {
          fill: o.color,
          weight: 700,
          span: 190,
        }),
        ...arcText('★', 0, 0, r * 0.8, r * 0.2, { fill: o.color, at: 90 }),
        text(o.date.trim(), 0, 0, fitSize(o.date.trim(), r * 0.32, r * 1.12), {
          anchor: 'middle',
          weight: 700,
          fill: o.color,
        }),
        ...(d ? [path(d, { stroke: o.color, width: r * 0.05 })] : []),
      ],
    },
  ];
}

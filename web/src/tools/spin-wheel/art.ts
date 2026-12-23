import { type Picture, type Shape, wrapEstimated } from '@/core/vector';
import {
  circle,
  fitSize,
  lightness,
  linear,
  mix,
  path,
  radial,
  rect,
  text,
} from '@/core/vector/kit';
import { ease, landing, onWheel, PALETTE, slices, type Theme, under, type WheelDoc } from './model';

const BACK: Record<Theme, string> = { carnival: '#20364f', occult: '#0f0c17', plain: '#f3f0e8' };
export const W = 900;
export const H = 1000;
export const colorOf = (theme: Theme, i: number, n: number): string => {
  const list = PALETTE[theme];
  /* 最後一格和第一格不要同色 */
  return list[n > 1 && i === n - 1 && i % list.length === 0 ? 2 : i % list.length]!;
};
/** turn：轉了幾度；result：下面那條字（空的就不寫） */
export function wheelPicture(d: WheelDoc, turn: number, result = ''): Picture {
  const list = onWheel(d);
  const parts = slices(list, d.even);
  const [cx, cy, R] = [W / 2, 500, 350];
  const bg = BACK[d.theme];
  const ink = lightness(bg) > 0.5 ? '#26282d' : '#f5f0e2';
  const at = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  };
  const wheel: Shape[] = [];
  parts.forEach((p, i) => {
    const deg = p.to - p.from;
    if (deg <= 0) return;
    const fill = colorOf(d.theme, i, list.length);
    wheel.push(
      deg > 359.9
        ? circle(0, 0, R, { fill })
        : path(`M0 0L${at(p.from, R)}A${R} ${R} 0 ${deg > 180 ? 1 : 0} 1 ${at(p.to, R)}Z`, {
            fill,
            stroke: d.accent,
            width: 3,
            join: 'round',
          }),
    );
    /* 字從外往內寫；窄的格子字小一點 */
    const room = 2 * 250 * Math.sin((Math.min(90, deg) * Math.PI) / 360);
    const word = list[i]!.text;
    let size = Math.min(34, Math.max(11, room * 0.62));
    let lines = wrapEstimated(word, size, 232).slice(0, 3);
    while (size > 11 && lines.length * size * 1.15 > room) {
      size -= 1;
      lines = wrapEstimated(word, size, 232).slice(0, 3);
    }
    wheel.push({
      type: 'group',
      rotate: (p.from + p.to) / 2 - 90,
      items: lines.map((t, k) =>
        text(t, R - 26, (k - (lines.length - 1) / 2) * size * 1.15, fitSize(t, size, 236), {
          anchor: 'end',
          weight: 700,
          fill: lightness(fill) > 0.55 ? '#23252a' : '#fff8e6',
        }),
      ),
    });
  });
  /* 看不到的（權重 0、一樣大沒開）不佔格子，但外圈的釘子照畫 */
  const pegs = Array.from({ length: 24 }, (_, i) => {
    const [x, y] = at(i * 15 + 7.5, R + 21)
      .split(' ')
      .map(Number) as [number, number];
    return circle(x, y, 7, {
      fill: d.theme === 'carnival' ? '#fff3c4' : mix(d.accent, '#ffffff', 0.35),
    });
  });
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: bg }),
    ...(d.title.trim()
      ? [
          text(d.title.trim(), cx, 44, fitSize(d.title.trim(), 42, W - 80), {
            anchor: 'middle' as const,
            weight: 900,
            fill: ink,
          }),
        ]
      : []),
    circle(cx, cy + 10, R + 42, { fill: '#000000', opacity: 0.25 }),
    circle(cx, cy, R + 40, {
      fill: linear(
        cx - R,
        cy - R,
        cx + R,
        cy + R,
        [0, mix(d.accent, '#ffffff', 0.4)],
        [0.5, d.accent],
        [1, mix(d.accent, '#000000', 0.45)],
      ),
    }),
    circle(cx, cy, R + 4, { fill: mix(d.accent, '#000000', 0.55) }),
    { type: 'group', x: cx, y: cy, rotate: turn % 360, items: [...wheel, ...pegs] },
    circle(cx, cy, 62, {
      fill: radial(
        cx - 16,
        cy - 18,
        90,
        [0, mix(d.accent, '#ffffff', 0.65)],
        [1, mix(d.accent, '#000000', 0.3)],
      ),
      stroke: mix(d.accent, '#000000', 0.5),
      width: 4,
    }),
    circle(cx, cy, 15, { fill: mix(d.accent, '#000000', 0.5) }),
    path(`M${cx - 30} ${cy - R - 62}H${cx + 30}L${cx} ${cy - R + 26}Z`, {
      fill: d.theme === 'occult' ? '#c23b3b' : '#c8372d',
      stroke: '#ffffff',
      width: 5,
      join: 'round',
    }),
  ];
  if (!list.length)
    items.push(text('沒有選項', cx, cy - 150, 40, { anchor: 'middle', weight: 700, fill: ink }));
  if (result)
    items.push(
      rect(90, H - 92, W - 180, 70, { fill: ink, radius: 35 }),
      text(result, cx, H - 56, fitSize(result, 36, W - 260), {
        anchor: 'middle',
        weight: 900,
        fill: bg,
      }),
    );
  return { width: W, height: H, items };
}
/** GIF：轉完停 2 秒 */
export const HOLD = 2;
export function gifPicture(d: WheelDoc, t: number): Picture {
  const list = onWheel(d);
  const parts = slices(list, d.even);
  if (!list.length) return wheelPicture(d, 0);
  let i = Math.min(d.land, list.length - 1);
  if (parts[i]!.to <= parts[i]!.from) i = under(parts, 0);
  const end = landing(parts, i, 0, Math.max(3, Math.round(d.seconds * 1.1)), 0.62);
  const p = t / d.seconds;
  return wheelPicture(d, end * ease(p), p >= 1 ? list[i]!.text : '');
}

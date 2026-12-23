/** 圖上的台詞：白邊加黑框、對話框、直書 */
import { estimateTextWidth, num, type Shape } from '@/core/vector';
import { vertical } from '@/core/vector/kit';
import { group, WHITE } from './brush';
import type { Caption } from './character';

export const ROUND_FONT = 'Huninn';
const ROUND = `"${ROUND_FONT}", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;

export function captionShapes(p: Caption, line: string): Shape[] {
  const rows = p.text.split('\n').filter((r) => r.trim());
  if (!rows.length) return [];
  const base = { family: ROUND, weight: 400, anchor: 'middle' as const };
  const put = (paint: { fill: string; stroke?: string; width?: number }): Shape[] =>
    p.vertical
      ? rows.flatMap((r, i) => {
          const h = [...r].length * p.size * 1.06;
          return vertical(
            r,
            ((rows.length - 1) / 2 - i) * p.size * 1.2,
            -h / 2 + p.size * 0.53,
            p.size,
            { ...paint, family: ROUND, weight: 400, pitch: p.size * 1.06 },
          );
        })
      : rows.map(
          (r, i): Shape => ({
            type: 'text',
            x: 0,
            y: (i - (rows.length - 1) / 2) * p.size * 1.16,
            text: r,
            size: p.size,
            ...base,
            ...paint,
          }),
        );
  const long = Math.max(
    ...rows.map((r) => (p.vertical ? [...r].length * p.size * 1.06 : estimateTextWidth(r, p.size))),
  );
  const [w, h] = p.vertical
    ? [rows.length * p.size * 1.2, long]
    : [long, rows.length * p.size * 1.16];
  const layers: Shape[] = [];
  /* 字本身描一圈同色的細線＝加粗 */
  const fat = p.size * 0.05;
  if (p.style === 'bubble') {
    const [x, y] = [w / 2 + p.size * 0.5, h / 2 + p.size * 0.34];
    const r = Math.min(x, y, p.size * 0.7);
    layers.push({
      type: 'path',
      d: `M${num(-x + r)} ${num(-y)}H${num(x - r)}Q${num(x)} ${num(-y)} ${num(x)} ${num(-y + r)}V${num(y - r)}Q${num(x)} ${num(y)} ${num(x - r)} ${num(y)}H${num(p.size * 0.3)}L${num(-p.size * 0.1)} ${num(y + p.size * 0.42)}L${num(-p.size * 0.24)} ${num(y)}H${num(-x + r)}Q${num(-x)} ${num(y)} ${num(-x)} ${num(y - r)}V${num(-y + r)}Q${num(-x)} ${num(-y)} ${num(-x + r)} ${num(-y)}Z`,
      fill: WHITE,
      stroke: line,
      width: Math.max(4, p.size * 0.11),
      join: 'round',
    });
  } else if (p.style === 'double') {
    layers.push(
      ...put({ fill: line, stroke: line, width: p.size * 0.44 }),
      ...put({ fill: WHITE, stroke: WHITE, width: p.size * 0.26 }),
    );
  } else if (p.style === 'outline')
    layers.push(...put({ fill: line, stroke: line, width: p.size * 0.32 }));
  layers.push(...put({ fill: p.color, stroke: p.color, width: fat }));
  return [group(layers, { x: p.x, y: p.y, rotate: p.rotate })];
}

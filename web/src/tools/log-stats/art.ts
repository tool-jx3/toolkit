/** 戰績圖：一張表，成功率用橫條；另一張是 1D100 的分布 */
import type { Picture, Shape } from '@/core/vector';
import { circle, fitSize, line, path, rect, text } from '@/core/vector/kit';
import { type PersonStats, rate, signed, totalOf } from './stats';

const INK = '#191919';
const SOFT = '#666666';
const GRID = '#e7e7e7';
const BAR = '#257de0';
const TRACK = '#e3ebf5';
const W = 1200;
const ROW = 74;
/** 最多畫幾個人 */
export const MAX_ROWS = 20;

const COLS = [
  { x: 40, label: '' },
  { x: 372, label: '擲骰', end: true },
  { x: 410, label: '成功率' },
  { x: 800, label: '大成功', end: true },
  { x: 910, label: '大失敗', end: true },
  { x: 1030, label: '平均骰值', end: true },
  { x: 1160, label: '骰運', end: true },
] as const;

const top = <K extends 'luck' | 'fumble' | 'critical' | 'rate'>(
  list: readonly PersonStats[],
  key: K,
  sign = 1,
) => {
  const f = (s: PersonStats) =>
    (key === 'rate' ? (s.checks >= 3 ? s.success / s.checks : -1) : s[key as 'luck']) * sign;
  return [...list].sort((a, b) => f(b) - f(a))[0];
};
/** 幾個稱號：沒有發生的就不頒 */
export function awards(
  list: readonly PersonStats[],
): [title: string, name: string, note: string][] {
  const out: [string, string, string][] = [];
  if (list.length < 2) return out;
  const lucky = top(list, 'luck')!;
  const poor = top(list, 'luck', -1)!;
  if (lucky.luck >= 0.5)
    out.push(['最幸運', lucky.name, `比預期多成功 ${lucky.luck.toFixed(1)} 次`]);
  if (poor.luck <= -0.5)
    out.push(['最倒楣', poor.name, `比預期少成功 ${(-poor.luck).toFixed(1)} 次`]);
  const crit = top(list, 'critical')!;
  if (crit.critical) out.push(['大成功最多', crit.name, `${crit.critical} 次`]);
  const fum = top(list, 'fumble')!;
  if (fum.fumble) out.push(['大失敗最多', fum.name, `${fum.fumble} 次`]);
  return out;
}

export function recordPicture(title: string, all: readonly PersonStats[]): Picture {
  const list = all.slice(0, MAX_ROWS);
  const t = totalOf(all);
  const prizes = awards(all);
  const y0 = 190;
  const y1 = y0 + 34 + list.length * ROW;
  const H = y1 + (prizes.length ? 170 : 40);
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#ffffff' }),
    text(
      title.trim() || '今晚的擲骰戰績',
      40,
      62,
      fitSize(title.trim() || '今晚的擲骰戰績', 42, W - 80),
      { fill: INK, weight: 900 },
    ),
    text(
      `${all.length} 個人，一共擲了 ${t.count} 次骰子；檢定 ${t.checks} 次，成功 ${t.success} 次（${rate(t)}）`,
      40,
      116,
      24,
      { fill: SOFT },
    ),
    ...COLS.map((c) =>
      text(c.label, c.x, y0, 20, { anchor: 'end' in c ? 'end' : 'start', fill: SOFT }),
    ),
    line(40, y0 + 24, W - 40, y0 + 24, { stroke: '#c2c2c2', width: 1 }),
  ];
  list.forEach((s, i) => {
    const y = y0 + 34 + i * ROW + ROW / 2;
    const v = (x: number, value: string, strong = false) =>
      text(value, x, y, 26, {
        anchor: 'end',
        fill: strong ? INK : SOFT,
        weight: strong ? 700 : 400,
      });
    const bw = 220;
    const w = s.checks ? (s.success / s.checks) * bw : 0;
    items.push(
      circle(52, y, 9, { fill: s.color, stroke: '#c2c2c2', width: 1 }),
      text(s.name, 76, y, fitSize(s.name, 27, 226), { fill: INK, weight: 700 }),
      v(372, String(s.count), true),
      rect(410, y - 10, bw, 20, { fill: TRACK, radius: 4 }),
    );
    if (w > 1)
      items.push(
        path(
          `M410 ${y - 10}H${410 + w - Math.min(4, w / 2)}q${Math.min(4, w / 2)} 0 ${Math.min(4, w / 2)} 4v12q0 4 ${-Math.min(4, w / 2)} 4H410Z`,
          { fill: BAR },
        ),
      );
    items.push(
      text(s.checks ? rate(s) : '沒有檢定', 410 + bw + 14, y, s.checks ? 26 : 20, {
        fill: INK,
        weight: 700,
      }),
      v(800, String(s.critical), s.critical > 0),
      v(910, String(s.fumble), s.fumble > 0),
      v(1030, s.average === null ? '－' : s.average.toFixed(1), s.average !== null),
      v(1160, s.d100 ? signed(s.luck) : '－', s.d100 > 0),
      line(40, y + ROW / 2, W - 40, y + ROW / 2, { stroke: GRID, width: 1 }),
    );
  });
  const cw = (W - 80 + 16) / Math.max(1, prizes.length);
  prizes.forEach(([label, name, note], i) => {
    const x = 40 + i * cw;
    const w = cw - 16;
    items.push(
      rect(x, y1 + 26, w, 110, { fill: '#f5f5f3', radius: 10 }),
      text(label, x + 18, y1 + 50, 19, { fill: SOFT }),
      text(name, x + 18, y1 + 82, fitSize(name, 27, w - 36), { fill: INK, weight: 700 }),
      text(note, x + 18, y1 + 114, fitSize(note, 19, w - 36), { fill: SOFT }),
    );
  });
  return { width: W, height: H, items };
}

/** 1D100 的分布：每 10 點一根柱子，虛線是平均每格應該有的比例 */
export function spreadPicture(
  name: string,
  s: { bins: readonly number[]; d100: number; average: number | null },
): Picture {
  const H = 620;
  const [x0, y0, w, h] = [90, 150, 1070, 370];
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#ffffff' }),
    text(`${name}骰出的 1D100`, 40, 52, fitSize(`${name}骰出的 1D100`, 32, W - 80), {
      fill: INK,
      weight: 700,
    }),
    text(
      s.d100
        ? `${s.d100} 次，平均 ${s.average?.toFixed(1)}（骰子公平時是 50.5）`
        : '沒有 1D100 的擲骰',
      40,
      98,
      21,
      { fill: SOFT },
    ),
  ];
  if (!s.d100) return { width: W, height: H, items };
  const peak = Math.max(...s.bins, s.d100 / 10);
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((v) => v * 5 >= peak) ?? 1000;
  const max = Math.ceil(peak / step) * step;
  const yOf = (v: number) => y0 + h * (1 - v / max);
  for (let v = 0; v <= max; v += step)
    items.push(
      line(x0, yOf(v), x0 + w, yOf(v), { stroke: v ? GRID : '#c2c2c2', width: 1 }),
      text(String(v), x0 - 12, yOf(v), 18, { anchor: 'end', fill: SOFT }),
    );
  /* 參考線在柱子後面，不擋數字 */
  const e = yOf(s.d100 / 10);
  items.push(
    line(x0, e, x0 + w, e, { stroke: SOFT, width: 1.5, dash: [6, 5] }),
    text(`平均分配時每格 ${(s.d100 / 10).toFixed(1)} 次`, x0 + w, 124, 18, {
      anchor: 'end',
      fill: SOFT,
    }),
  );
  const slot = w / 10;
  s.bins.forEach((n, i) => {
    const x = x0 + slot * (i + 0.5);
    items.push(
      text(`${i * 10 + 1}～${i * 10 + 10}`, x, y0 + h + 26, 18, { anchor: 'middle', fill: SOFT }),
    );
    if (!n) return;
    const y = yOf(n);
    items.push(
      path(`M${x - 24} ${y0 + h}V${y + 4}q0 -4 4 -4h40q4 0 4 4V${y0 + h}Z`, { fill: BAR }),
      text(String(n), x, y - 14, 19, { anchor: 'middle', fill: INK, weight: 700 }),
    );
  });
  return { width: W, height: H, items };
}

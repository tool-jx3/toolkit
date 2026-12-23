import type { Picture, Shape } from '@/core/vector';
import { circle, fitSize, line, mix, path, rect, text } from '@/core/vector/kit';
import type { PollDoc } from './model';
import { dateLabel, isWeekend, type Mark, type Score } from './rules';
import { scoreNote, slotLabel, slotName } from './strings';

const mid = { anchor: 'middle' } as const;
const INK = '#1f2a2e';
const SOFT = '#6a767b';
const W = 1000;
const nameOf = (n: string) => n.trim() || '（沒有名字）';
/** 可以＝實心圓、也許＝三角、不行＝叉（不只靠顏色分） */
function sign(m: Mark, x: number, y: number, r: number, color: string, no = '#b9c0c2'): Shape {
  if (m === 2) return circle(x, y, r, { fill: color });
  if (m === 1) return path(`M${x} ${y - r}L${x + r} ${y + r * 0.8}H${x - r}Z`, { fill: '#e0a030' });
  const k = r * 0.68;
  return path(`M${x - k} ${y - k}L${x + k} ${y + k}M${x + k} ${y - k}L${x - k} ${y + k}`, {
    stroke: no,
    width: r * 0.42,
    cap: 'round',
  });
}
const heading = (d: PollDoc, note: string): Shape[] => [
  rect(0, 0, W, 10, { fill: d.color }),
  text(d.title.trim() || '約團時段', 48, 66, fitSize(d.title, 42, W - 96), {
    weight: 700,
    fill: INK,
  }),
  text(note, 48, 112, fitSize(note, 22, W - 96), { fill: SOFT }),
];
const empty = (d: PollDoc, t: string): Picture => ({
  width: W,
  height: 420,
  background: '#ffffff',
  items: [
    ...heading(d, t),
    text('先在左邊的月曆上點幾天。', W / 2, 270, 30, { ...mid, fill: SOFT }),
  ],
});
/** 熱度表：橫的是時段、直的是日期，越深越多人能來 */
export function heatPicture(d: PollDoc, list: readonly Score[], best: readonly Score[]): Picture {
  if (!d.dates.length) return empty(d, '還沒有日期');
  const total = d.people.length;
  const top = new Set(best.slice(0, 3).map((s) => s.key));
  const [x0, y0, left] = [48, 196, 172];
  const cw = (W - x0 * 2 - left) / d.slots.length;
  const many = d.dates.length > 24;
  const ch = many ? 50 : 74;
  const items = heading(d, total ? `${total} 人回覆了；顏色越深，能來的人越多` : '還沒有人回覆');
  d.slots.forEach((s, i) => {
    const name = slotName(s.name, i);
    items.push(
      text(name, x0 + left + cw * (i + 0.5), y0 - 28, fitSize(name, 26, cw - 14), {
        ...mid,
        weight: 700,
        fill: INK,
      }),
    );
  });
  d.dates.forEach((date, r) => {
    const y = y0 + r * ch;
    const prev = d.dates[r - 1];
    /* 不連續的日子中間畫一條線 */
    if (prev && Date.parse(date) - Date.parse(prev) > 86_400_000)
      items.push(line(x0, y, W - x0, y, { stroke: '#9aa5a9', width: 2 }));
    items.push(
      text(dateLabel(date), x0 + 4, y + ch / 2, many ? 23 : 27, {
        weight: isWeekend(date) ? 700 : 400,
        fill: isWeekend(date) ? '#b3401f' : INK,
      }),
    );
    d.slots.forEach((_, i) => {
      const s = list[r * d.slots.length + i]!;
      const x = x0 + left + i * cw;
      const v = total ? (s.can.length + s.maybe.length * 0.5) / total : 0;
      const fill = s.ok ? mix('#eef2f2', d.color, v ** 1.4 * 0.92) : '#f2f0ee';
      const dark = s.ok && v ** 1.4 > 0.5;
      items.push(rect(x + 3, y + 3, cw - 6, ch - 6, { fill, radius: 8 }));
      if (top.has(s.key))
        items.push(
          rect(x + 5, y + 5, cw - 10, ch - 10, { stroke: '#e0a030', width: 5, radius: 7 }),
        );
      if (!total) return;
      const wide = cw > 210;
      items.push(
        text(
          `${s.can.length}${s.maybe.length ? `＋${s.maybe.length}` : ''}`,
          wide ? x + 62 : x + cw / 2,
          y + ch / 2,
          many ? 24 : 32,
          { ...mid, weight: 700, fill: s.ok ? (dark ? '#ffffff' : INK) : '#b5aea8' },
        ),
      );
      if (wide) {
        /* 每個人一個記號，順序和名單一樣 */
        const step = Math.min(30, (cw - 140) / total);
        d.people.forEach((p, k) => {
          const px = x + 118 + (k + 0.5) * step;
          const m = p.marks[s.key] ?? 0;
          items.push(
            sign(
              m,
              px,
              y + ch / 2,
              step * 0.3,
              dark && m === 2 ? '#ffffff' : d.color,
              dark ? '#ffffffaa' : s.ok ? '#7f8d92' : '#b9c0c2',
            ),
          );
        });
      }
      if (!s.ok)
        items.push(
          line(x + 14, y + ch / 2, x + cw - 14, y + ch / 2, { stroke: '#b5aea8', width: 2.5 }),
        );
    });
  });
  const y = y0 + d.dates.length * ch + 40;
  const legend: Shape[] = total
    ? [
        rect(x0 + 2, y - 12, 34, 24, { stroke: '#e0a030', width: 5, radius: 6 }),
        text('人最齊的三個', x0 + 48, y, 21, { fill: SOFT }),
        text('3＋1：三個人可以，一個人也許', x0 + 210, y, 21, { fill: SOFT }),
        ...(d.people.some((p) => p.must)
          ? [
              line(x0 + 556, y, x0 + 592, y, { stroke: '#b5aea8', width: 2.5 }),
              text('一定要到的人不行', x0 + 604, y, 21, { fill: SOFT }),
            ]
          : []),
      ]
    : [];
  return { width: W, height: y + 40, background: '#ffffff', items: [...items, ...legend] };
}
/** 誰什麼時候可以：一列一個人，欄位是最好的幾個時段 */
export function peoplePicture(d: PollDoc, best: readonly Score[]): Picture {
  if (!d.people.length || !best.length) return empty(d, '還沒有人回覆');
  const cols = [...best.slice(0, 6)].sort((a, b) => (a.key < b.key ? -1 : 1));
  const [x0, y0, left] = [48, 236, 240];
  const cw = (W - x0 * 2 - left) / Math.max(3, cols.length);
  const items = heading(d, '人最齊的幾個時段，誰可以、誰不行');
  const size = Math.min(...cols.map((s) => fitSize(dateLabel(s.date), 24, cw - 12)));
  cols.forEach((s, i) => {
    const x = x0 + left + cw * (i + 0.5);
    const first = s.key === best[0]!.key;
    items.push(
      ...(first
        ? [
            rect(x - cw / 2 + 4, y0 - 82, cw - 8, 92 + d.people.length * 58, {
              fill: mix(d.color, '#ffffff', 0.86),
              radius: 10,
            }),
          ]
        : []),
      text(dateLabel(s.date), x, y0 - 56, size, {
        ...mid,
        weight: 700,
        fill: INK,
      }),
      text(s.slot.name, x, y0 - 24, fitSize(s.slot.name, 19, cw - 12), { ...mid, fill: SOFT }),
    );
  });
  d.people.forEach((p, r) => {
    const y = y0 + r * 58 + 29;
    const name = `${nameOf(p.name)}${p.must ? '（必到）' : ''}`;
    items.push(
      line(x0, y - 29, W - x0, y - 29, { stroke: '#d5dbdd', width: 1.4 }),
      text(name, x0 + 4, y, fitSize(name, 26, left - 16), {
        weight: p.must ? 700 : 400,
        fill: INK,
      }),
      ...cols.map((s, i) => sign(p.marks[s.key] ?? 0, x0 + left + cw * (i + 0.5), y, 13, d.color)),
    );
  });
  let y = y0 + d.people.length * 58 + 54;
  const one = best[0]!;
  items.push(
    line(x0, y - 54, W - x0, y - 54, { stroke: '#d5dbdd', width: 1.4 }),
    text(`最齊的是 ${slotLabel(one)}`, x0, y, 30, { weight: 700, fill: d.color }),
    text(scoreNote(one), x0, y + 42, fitSize(scoreNote(one), 22, W - x0 * 2), { fill: SOFT }),
  );
  y += 42;
  for (const p of d.people.filter((v) => v.note.trim())) {
    y += 36;
    const t = `${nameOf(p.name)}：${p.note.trim()}`;
    items.push(text(t, x0, y, fitSize(t, 22, W - x0 * 2), { fill: INK }));
  }
  return { width: W, height: y + 48, background: '#ffffff', items };
}

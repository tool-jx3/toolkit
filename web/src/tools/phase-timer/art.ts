import { type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { fitSize, lightness, rect, text } from '@/core/vector/kit';
import { schedule, type TimerDoc, totalMinutes } from './model';

/** 時程表的圖。host：連備忘一起畫 */
export function schedulePicture(d: TimerDoc, host: boolean): Picture {
  const W = 900;
  const times = schedule(d);
  const items: Shape[] = [
    text(d.title.trim() || '時程表', 40, 56, fitSize(d.title.trim() || '時程表', 38, W - 320), {
      weight: 900,
      fill: '#22252b',
    }),
    text(`${d.phases.length} 段，共 ${totalMinutes(d)} 分鐘`, W - 40, 58, 21, {
      anchor: 'end',
      fill: '#6a6d74',
    }),
  ];
  let y = 100;
  d.phases.forEach((p, i) => {
    const note = p.note.trim() ? wrapEstimated(p.note.trim(), 19, W - 330) : [];
    const memo = host && p.memo.trim() ? wrapEstimated(`備忘：${p.memo.trim()}`, 18, W - 330) : [];
    const h = Math.max(74, 50 + (note.length + memo.length) * 26 + 12);
    items.push(
      rect(40, y, W - 80, h, { fill: '#ffffff', radius: 10 }),
      rect(40, y, 176, h, { fill: p.color, radius: 10 }),
      rect(200, y, 16, h, { fill: p.color }),
      text(`${times[i]!.from} – ${times[i]!.to}`, 128, y + h / 2 - 12, 23, {
        anchor: 'middle',
        weight: 700,
        fill: lightness(p.color) > 0.6 ? '#1d1f24' : '#ffffff',
      }),
      text(`${p.minutes} 分鐘`, 128, y + h / 2 + 17, 18, {
        anchor: 'middle',
        fill: lightness(p.color) > 0.6 ? '#1d1f24' : '#ffffff',
        opacity: 0.9,
      }),
      text(
        p.name.trim() || `第 ${i + 1} 段`,
        240,
        y + (h === 74 && !note.length && !memo.length ? 38 : 30),
        fitSize(p.name.trim(), 27, W - 320),
        { weight: 700, fill: '#22252b' },
      ),
    );
    note.forEach((t, k) => {
      items.push(text(t, 240, y + 62 + k * 26, 19, { fill: '#44474e' }));
    });
    memo.forEach((t, k) => {
      items.push(text(t, 240, y + 62 + (note.length + k) * 26, 18, { fill: '#a0452f' }));
    });
    y += h + 10;
  });
  return { width: W, height: y + 26, background: '#edeae1', items };
}

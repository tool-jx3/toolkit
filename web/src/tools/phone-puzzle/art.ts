import {
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { fitSize, line, linear, paperGrain, rect, text } from '@/core/vector/kit';
import { bookRows, menuOf, type PhoneDoc } from './model';
import { KIND_LABEL } from './strings';

const INK = '#26221b';

/** 玩家的電話簿：撕下來的一頁 */
export function bookPicture(d: PhoneDoc): Picture {
  const rows = bookRows(d);
  const W = 900;
  const per = Math.max(8, Math.ceil(rows.length / 2));
  const pitch = 44;
  const top = 168;
  const H = top + per * pitch + 90;
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#efe3b6' }),
    rect(0, 0, 70, H, {
      fill: linear(0, 0, 70, 0, [0, 'rgba(70,50,10,0.35)'], [1, 'rgba(70,50,10,0)']),
    }),
    ...paperGrain(W, H, d.seed, { amount: 1.2 }),
    text(d.book.trim(), 60, 66, fitSize(d.book.trim(), 38, W - 260), {
      weight: 900,
      family: PICTURE_SERIF,
      fill: INK,
    }),
    text(`第 ${((d.seed * 37) % 180) + 12} 頁`, W - 60, 68, 22, {
      anchor: 'end',
      family: PICTURE_SERIF,
      fill: INK,
    }),
    line(60, 104, W - 60, 104, { stroke: INK, width: 4 }),
    line(60, 112, W - 60, 112, { stroke: INK, width: 1.2 }),
    line(W / 2, 128, W / 2, H - 60, { stroke: INK, width: 1.2 }),
  ];
  rows.forEach((r, i) => {
    const col = Math.floor(i / per);
    const x = col ? W / 2 + 26 : 60;
    const right = col ? W - 60 : W / 2 - 26;
    const y = top + (i % per) * pitch;
    const w = right - x;
    const size = fitSize(r.name, 23, w - 150, 12);
    const nameEnd = x + Math.min(w - 150, [...r.name].length * size) + 10;
    items.push(
      text(r.name, x, y, size, { family: PICTURE_SERIF, weight: 600, fill: INK }),
      line(nameEnd, y + 7, right - 118, y + 7, { stroke: INK, width: 1.6, dash: [1.6, 7] }),
      text(r.number, right, y, fitSize(r.number, 22, 112, 11), {
        anchor: 'end',
        family: PICTURE_MONO,
        weight: 600,
        fill: INK,
      }),
    );
  });
  items.push(
    line(60, H - 52, W - 60, H - 52, { stroke: INK, width: 1.2 }),
    text('火警、救護請先撥給接線生，說明地點與電話。', W / 2, H - 28, 17, {
      anchor: 'middle',
      family: PICTURE_SERIF,
      fill: INK,
    }),
  );
  return { width: W, height: H, items };
}

/** 主持人的號碼表 */
export function hostPicture(d: PhoneDoc): Picture {
  const W = 1000;
  const items: Shape[] = [
    text(`${d.title.trim() || '電話謎題'}：號碼表`, 50, 58, 34, { weight: 700, fill: INK }),
    text('主持人用', W - 50, 60, 20, { anchor: 'end', fill: '#8a1c1c', weight: 700 }),
  ];
  let y = 104;
  for (const l of d.lines) {
    const says = [
      ...l.text.split('\n').filter((t) => t.trim()),
      ...menuOf(l.menu).map((m) => `按 ${m.key}：${m.text}`),
    ].flatMap((t) => wrapEstimated(t, 19, 560));
    const h = Math.max(74, says.length * 27 + 26);
    items.push(
      rect(40, y, W - 80, h, { fill: '#ffffff', stroke: '#d5cfbf', width: 1.5, radius: 8 }),
      text(l.number.trim() || '（沒有號碼）', 60, y + 28, fitSize(l.number, 25, 300), {
        family: PICTURE_MONO,
        weight: 700,
        fill: INK,
      }),
      text(l.name.trim() || '（沒寫名字）', 60, y + 55, fitSize(l.name, 17, 300), {
        fill: '#5d584d',
      }),
      text(`${KIND_LABEL[l.kind]}${l.listed ? '' : '・不在電話簿'}`, W - 56, y + 20, 14, {
        anchor: 'end',
        fill: '#8a7a55',
      }),
    );
    says.forEach((t, i) => {
      items.push(text(t, 380, y + (says.length < 2 ? h / 2 : 26 + i * 27), 19, { fill: INK }));
    });
    y += h + 12;
  }
  items.push(
    text(`打錯：${d.wrong.trim() || '（沒有寫）'}`, 60, y + 20, fitSize(d.wrong, 19, 860), {
      fill: '#5d584d',
    }),
  );
  return { width: W, height: y + 56, background: '#f6f2e6', items };
}

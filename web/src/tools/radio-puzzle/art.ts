/** 主持人的頻率表 */
import { PICTURE_MONO, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { fitSize, line, rect, text } from '@/core/vector/kit';
import { BANDS, freqText, type RadioDoc } from './model';
import { digitsOf, morseText, TUNES } from './sound';
import { BAND_LABEL, KIND_LABEL, MELODY_LABEL } from './strings';

const W = 1240;
const M = 90;
const INK = '#26241f';
const SOFT = '#6a6457';
const RED = '#b3271e';

export function tablePicture(d: RadioDoc): Picture {
  const b = BANDS[d.band];
  const items: Shape[] = [];
  const list = [...d.stations].sort((x, y) => x.freq - y.freq);
  const title = d.title.trim() || '收音機';
  items.push(
    rect(0, 0, W, 110, { fill: INK }),
    text('主持人的頻率表（不要給玩家）', M, 57, 32, { fill: '#ffffff', weight: 700 }),
    text(title, M, 190, fitSize(title, 54, W - M * 2), { fill: INK, weight: 900 }),
    text(`${BAND_LABEL[d.band]}　一開始停在 ${freqText(d.band, d.start)}`, M, 256, 26, {
      fill: SOFT,
    }),
  );
  const X = (f: number) => M + ((f - b.min) / (b.max - b.min)) * (W - M * 2);
  const y0 = 392;
  items.push(line(M, y0, W - M, y0, { stroke: INK, width: 3 }));
  for (let i = Math.ceil(b.min / b.major); i * b.major <= b.max; i++) {
    const f = i * b.major;
    items.push(
      line(X(f), y0, X(f), y0 + 16, { stroke: INK, width: 2 }),
      text(String(f), X(f), y0 + 38, 20, { anchor: 'middle', fill: SOFT, family: PICTURE_MONO }),
    );
  }
  for (const [i, s] of list.entries()) {
    const up = i % 2 ? 66 : 34;
    items.push(
      line(X(s.freq), y0 - up + 14, X(s.freq), y0, { stroke: RED, width: 3 }),
      text(s.freq.toFixed(b.digits), X(s.freq), y0 - up, 22, {
        anchor: 'middle',
        fill: RED,
        weight: 700,
        family: PICTURE_MONO,
      }),
    );
  }
  let y = 490;
  for (const s of list) {
    items.push(
      line(M, y, W - M, y, { stroke: '#cfc9ba', width: 2 }),
      text(freqText(d.band, s.freq), M, y + 46, 32, {
        fill: RED,
        weight: 900,
        family: PICTURE_MONO,
      }),
      text(s.name.trim() || '（沒有名字）', M + 270, y + 46, 30, { fill: INK, weight: 700 }),
      text(`${KIND_LABEL[s.kind]}${s.caption ? '' : '・沒有字幕'}`, W - M, y + 46, 24, {
        fill: SOFT,
        anchor: 'end',
      }),
    );
    y += 90;
    const say = [
      s.kind === 'morse'
        ? `${s.text.trim()}　${morseText(s.text)}`
        : s.kind === 'numbers'
          ? `每個數字嗶幾聲：${digitsOf(s.text).join('、')}`
          : s.text.trim(),
      s.kind === 'melody'
        ? `${MELODY_LABEL[s.melody]}：${s.melody === 'custom' ? s.notes.trim() : TUNES[s.melody]}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
    for (const r of say.split('\n').flatMap((t) => wrapEstimated(t, 26, W - M * 2 - 270))) {
      items.push(text(r, M + 270, y, 26, { fill: INK }));
      y += 42;
    }
    y += 14;
  }
  const height = Math.max(860, y + 60);
  return { width: W, height, background: '#ffffff', items };
}

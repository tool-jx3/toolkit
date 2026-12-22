/** 手冊與主持人的解答（A4 比例的圖） */
import { PICTURE_FONT, PICTURE_MONO, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { emblem, emblemName } from '@/core/vector/emblems';
import { circle, fitSize, line, paperGrain, path, rect, text } from '@/core/vector/kit';
import { type BombDoc, type Built, pagesOf } from './model';
import {
  COLORS,
  colorOf,
  cutText,
  type Module,
  type ModuleKind,
  SWITCHES,
  testText,
} from './rules';
import { KIND_LABEL } from './strings';

const W = 1240;
const H = 1754;
const M = 110;
const INK = '#26241f';
const SOFT = '#6a6457';
const RED = '#b3271e';

function page(d: BombDoc, title: string, foot: string, seed: string): Shape[] {
  const head = `拆彈手冊　第 ${d.manual} 號`;
  return [
    rect(0, 0, W, H, { fill: '#f3eedf' }),
    ...paperGrain(W, H, seed, { amount: 0.8 }),
    rect(44, 44, W - 88, H - 88, { stroke: INK, width: 3 }),
    path(Array.from({ length: 24 }, (_, i) => `M${44 + i * 48 + 24} 44h24l-24 28h-24z`).join(''), {
      fill: RED,
    }),
    text(head, M, 124, 24, { fill: SOFT, family: PICTURE_FONT }),
    text(title, M, 196, 64, { fill: INK, weight: 900 }),
    line(M, 250, W - M, 250, { stroke: INK, width: 4 }),
    text(foot, W / 2, H - 82, 22, { fill: SOFT, anchor: 'middle' }),
  ];
}
const lines = (
  t: string,
  x: number,
  y: number,
  size: number,
  max: number,
  p = {},
): [Shape[], number] => {
  const rows = t.split('\n').flatMap((r) => wrapEstimated(r, size, max));
  return [
    rows.map((r, i) => text(r, x, y + i * size * 1.6, size, { fill: INK, ...p })),
    y + rows.length * size * 1.6,
  ];
};
const dot = (x: number, y: number, hex: string, r = 15) =>
  circle(x, y, r, { fill: hex, stroke: INK, width: 2 });

export function manualPicture(d: BombDoc, b: Built, kind: ModuleKind): Picture {
  const { manual: m } = b;
  const pages = pagesOf(d);
  const foot = `${pages.indexOf(kind) + 1} / ${pages.length}`;
  const items = page(d, KIND_LABEL[kind], foot, `bomb-manual-${kind}`);
  const lead = (t: string) => {
    const [s, y] = lines(t, M, 306, 30, W - M * 2);
    items.push(...s);
    return y + 24;
  };
  if (kind === 'wires') {
    let y = lead(
      '炸彈上有四到六條線，從上面數下來是第一條。\n由上往下讀這張表，照第一個符合的規則剪，只剪一條。',
    );
    for (const [i, r] of m.wires.entries()) {
      const h = 132;
      items.push(
        rect(M, y, W - M * 2, h, { fill: i % 2 ? '#e8e0c9' : '#fbf8ee', stroke: INK, width: 2 }),
        text(String(i + 1), M + 48, y + h / 2, 44, {
          anchor: 'middle',
          weight: 900,
          fill: RED,
          family: PICTURE_MONO,
        }),
        text(testText(r.test), M + 100, y + h / 2, 33, { fill: INK }),
        path(`M${M + 580} ${y + h / 2}h50m-14 -13l14 13l-14 13`, { stroke: INK, width: 4 }),
        text(cutText(r.cut, r.test?.kind === 'one'), M + 664, y + h / 2, 33, {
          fill: INK,
          weight: 700,
        }),
      );
      if (r.test && 'color' in r.test)
        items.push(dot(M + 534, y + h / 2, colorOf(r.test.color).hex));
      y += h;
    }
    const [s] = lines(
      '序號和電池在炸彈的最上面。剪錯了線也會斷，還是要剪對的那一條。',
      M,
      y + 56,
      27,
      W - M * 2,
      { fill: SOFT },
    );
    items.push(...s);
  } else if (kind === 'symbols') {
    const up = m.oddUp ? ['由小到大', '由大到小'] : ['由大到小', '由小到大'];
    const y0 = lead('每個符號有一個數字。照數字的順序把四個鍵按完；按錯就要從頭按。');
    items.push(
      rect(M, y0, W - M * 2, 150, { fill: '#fbf8ee', stroke: INK, width: 2 }),
      text('序號最後一碼是奇數', M + 40, y0 + 48, 30, { fill: INK }),
      text(`${up[0]}按`, M + 480, y0 + 48, 32, { fill: RED, weight: 900 }),
      text('序號最後一碼是偶數', M + 40, y0 + 104, 30, { fill: INK }),
      text(`${up[1]}按`, M + 480, y0 + 104, 32, { fill: RED, weight: 900 }),
    );
    const cols = 4;
    const cw = (W - M * 2) / cols;
    const ch = 178;
    for (const [i, s] of m.symbols.entries()) {
      const x = M + (i % cols) * cw;
      const y = y0 + 180 + Math.floor(i / cols) * ch;
      items.push(
        rect(x, y, cw, ch, { stroke: INK, width: 2 }),
        emblem(s.id, x + 80, y + 78, 104, { fill: INK, line: '#f3eedf', lineWidth: 3 }),
        text(String(s.n), x + 188, y + 78, 54, {
          anchor: 'middle',
          weight: 900,
          family: PICTURE_MONO,
          fill: RED,
        }),
        text(emblemName(s.id), x + 80, y + 152, 21, { anchor: 'middle', fill: SOFT }),
      );
    }
  } else if (kind === 'letters') {
    const y0 = lead(
      '五個轉輪各有幾個字母。請看炸彈的人把每個轉輪的字母都唸出來，\n下面的單字只有一個拼得出來。拼好再按確認。',
    );
    const cols = 3;
    const cw = (W - M * 2) / cols;
    const rows = Math.ceil(m.words.length / cols);
    for (const [i, w] of m.words.entries()) {
      const x = M + Math.floor(i / rows) * cw;
      const y = y0 + (i % rows) * 98;
      items.push(
        rect(x, y, cw, 98, { fill: i % 2 ? '#e8e0c9' : '#fbf8ee', stroke: INK, width: 2 }),
        ...[...w].map((c, k) =>
          text(c, x + 62 + k * 54, y + 50, 46, {
            anchor: 'middle',
            weight: 700,
            family: PICTURE_MONO,
            fill: INK,
          }),
        ),
      );
    }
  } else {
    let y = lead(
      '炸彈上會亮兩盞燈。找出這兩種顏色的那兩列：\n只有一列打勾的開關往上撥；兩列都打勾、或都沒打勾的往下撥。',
    );
    const cw = (W - M * 2 - 220) / SWITCHES;
    items.push(rect(M, y, W - M * 2, 90, { fill: INK }));
    for (let i = 0; i < SWITCHES; i++)
      items.push(
        text(`${i + 1}`, M + 220 + cw * (i + 0.5), y + 47, 40, {
          anchor: 'middle',
          fill: '#f3eedf',
          weight: 900,
          family: PICTURE_MONO,
        }),
      );
    items.push(text('開關', M + 110, y + 47, 30, { anchor: 'middle', fill: '#f3eedf' }));
    y += 90;
    for (const [k, c] of COLORS.entries()) {
      const h = 132;
      items.push(
        rect(M, y, W - M * 2, h, { fill: k % 2 ? '#e8e0c9' : '#fbf8ee', stroke: INK, width: 2 }),
        dot(M + 68, y + h / 2, c.hex, 28),
        text(c.name, M + 150, y + h / 2, 38, { anchor: 'middle', fill: INK, weight: 700 }),
      );
      for (let i = 0; i < SWITCHES; i++) {
        const x = M + 220 + cw * i;
        items.push(line(x, y, x, y + h, { stroke: INK, width: 1.5 }));
        if (m.lamps[c.id][i])
          items.push(
            path(`M${x + cw / 2 - 28} ${y + h / 2}l20 24l38 -50`, {
              stroke: RED,
              width: 10,
              cap: 'round',
              join: 'round',
            }),
          );
      }
      y += h;
    }
    const [s] = lines('一號開關在最左邊。撥好之後按確認，才會算對錯。', M, y + 56, 27, W - M * 2, {
      fill: SOFT,
    });
    items.push(...s);
  }
  return { width: W, height: H, items };
}

/** 一個機關的解答 */
export function moduleAnswer(m: Module): string {
  if (m.kind === 'wires')
    return `剪第 ${m.cut + 1} 條（${colorOf(m.wires[m.cut]!).name}色），用到第 ${m.rule + 1} 條規則`;
  if (m.kind === 'symbols')
    return m.order.map((i) => `${emblemName(m.keys[i]!.id)}（${m.keys[i]!.n}）`).join(' → ');
  if (m.kind === 'letters') return m.word;
  return m.up.map((v, i) => `${i + 1} ${v ? '上' : '下'}`).join('　');
}
export function moduleFace(m: Module): string {
  if (m.kind === 'wires') return `線：${m.wires.map((c) => colorOf(c).name).join('、')}`;
  if (m.kind === 'symbols') return `鍵：${m.keys.map((k) => emblemName(k.id)).join('、')}`;
  if (m.kind === 'letters') return `轉輪：${m.wheels.join(' / ')}`;
  return `燈：${m.lamps.map((c) => colorOf(c).name).join('、')}`;
}

export function answerPicture(d: BombDoc, b: Built): Picture {
  const row = 146;
  const height = Math.max(900, 420 + b.modules.length * row + 90);
  const items: Shape[] = [
    rect(0, 0, W, height, { fill: '#ffffff' }),
    rect(0, 0, W, 110, { fill: INK }),
    text('主持人的解答（不要給玩家）', M, 57, 32, { fill: '#ffffff', weight: 700 }),
    text(d.title.trim() || '拆彈', M, 190, fitSize(d.title.trim(), 54, W - M * 2), {
      fill: INK,
      weight: 900,
    }),
    text(
      `炸彈 ${d.bomb} 號　手冊 ${d.manual} 號　時間 ${d.minutes} 分 ${d.seconds} 秒　失誤 ${d.strikes} 次就爆炸`,
      M,
      262,
      26,
      { fill: SOFT },
    ),
    text(`序號 ${b.bomb.serial}　電池 ${b.bomb.batteries} 顆`, M, 318, 32, {
      fill: INK,
      weight: 700,
    }),
  ];
  for (const [i, m] of b.modules.entries()) {
    const y = 380 + i * row;
    const ans = moduleAnswer(m);
    items.push(
      line(M, y, W - M, y, { stroke: '#cfc9ba', width: 2 }),
      text(`${i + 1}`, M + 24, y + row / 2, 40, {
        anchor: 'middle',
        fill: RED,
        weight: 900,
        family: PICTURE_MONO,
      }),
      text(KIND_LABEL[m.kind], M + 70, y + 44, 28, { fill: INK, weight: 700 }),
      text(moduleFace(m), M + 230, y + 44, fitSize(moduleFace(m), 24, W - M * 2 - 230), {
        fill: SOFT,
      }),
      text(ans, M + 70, y + 98, fitSize(ans, 34, W - M * 2 - 70), { fill: RED, weight: 700 }),
    );
  }
  return { width: W, height, items };
}

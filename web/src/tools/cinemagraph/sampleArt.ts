/** 四張範例圖（1200 × 800），都是程式畫的 */
import { createRandom, type Random } from '@/core/timeline';
import type { Layer } from '@/core/vector/stage';
import { type Ctx, ctxOf, sheet } from './area';
import { TAU } from './rules';
import {
  SAMPLE_H as H,
  LAKE,
  ROOM,
  type SampleId,
  STREET,
  TAVERN,
  SAMPLE_W as W,
} from './samplePlans';

const box = (x: Ctx, c: string, l: number, t: number, w: number, h: number, r = 0) => {
  x.fillStyle = c;
  x.beginPath();
  if (r) x.roundRect(l, t, w, h, r);
  else x.rect(l, t, w, h);
  x.fill();
};
const poly = (x: Ctx, c: string, ...p: number[]) => {
  x.fillStyle = c;
  x.beginPath();
  for (let i = 0; i < p.length; i += 2) x.lineTo(p[i]!, p[i + 1]!);
  x.closePath();
  x.fill();
};
const disc = (x: Ctx, c: string, a: number, b: number, rx: number, ry = rx, turn = 0) => {
  x.fillStyle = c;
  x.beginPath();
  x.ellipse(a, b, rx, ry, turn, 0, TAU);
  x.fill();
};
const down = (x: Ctx, t: number, b: number, ...stops: string[]) => {
  const g = x.createLinearGradient(0, t, 0, b);
  for (const [i, c] of stops.entries()) g.addColorStop(i / (stops.length - 1), c);
  return g;
};
/** 一團光（screen 疊上去） */
const glow = (x: Ctx, c: string, a: number, b: number, r: number, o = 1) => {
  x.save();
  x.globalCompositeOperation = 'screen';
  x.globalAlpha = o;
  const g = x.createRadialGradient(a, b, 0, a, b, r);
  g.addColorStop(0, c);
  g.addColorStop(0.35, `${c}66`);
  g.addColorStop(1, `${c}00`);
  x.fillStyle = g;
  x.fillRect(a - r, b - r, r * 2, r * 2);
  x.restore();
};
const line = (x: Ctx, c: string, w: number, ...p: number[]) => {
  x.strokeStyle = c;
  x.lineWidth = w;
  x.beginPath();
  for (let i = 0; i < p.length; i += 2) x.lineTo(p[i]!, p[i + 1]!);
  x.stroke();
};
/** 有窗戶亮著的大樓 */
function tower(
  x: Ctx,
  r: Random,
  c: string,
  l: number,
  t: number,
  w: number,
  b: number,
  lit: number,
  tones: readonly string[],
) {
  box(x, c, l, t, w, b - t);
  const [gw, gh] = [11, 14];
  for (let i = l + 7; i < l + w - 9; i += gw)
    for (let j = t + 10; j < b - 8; j += gh)
      if (r.next() < lit) box(x, tones[Math.floor(r.next() * tones.length)]!, i, j, 5, 7);
}

function room(x: Ctx): void {
  const r = createRandom('room');
  /* 牆 */
  x.fillStyle = down(x, 0, 600, '#4a3230', '#5d3d35', '#46302f');
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < W; i += 46) box(x, 'rgba(255,220,190,0.025)', i, 0, 22, 590);
  /* 窗外 */
  const [l, t, rr, b] = ROOM.window;
  x.save();
  x.beginPath();
  x.rect(l, t, rr - l, b - t);
  x.clip();
  x.fillStyle = down(x, t, b, '#0b1226', '#1b2746', '#394267');
  x.fillRect(l, t, rr - l, b - t);
  const warm = ['#ffd98a', '#ffc46a', '#fff0c4', '#9fd4ff'];
  for (let i = l - 10; i < rr; i += 48 + r.next() * 22)
    tower(x, r, '#1c2542', i, 235 + r.next() * 120, 52 + r.next() * 24, b, 0.22, warm);
  for (let i = l - 30; i < rr; i += 86 + r.next() * 40)
    tower(x, r, '#0e152b', i, 330 + r.next() * 90, 74 + r.next() * 40, b, 0.3, warm);
  glow(x, '#ff8a5c', 760, 430, 60, 0.7);
  disc(x, '#ff7a6a', 760, 430, 4);
  glow(x, '#8ad0ff', 1010, 395, 80, 0.6);
  x.restore();
  /* 窗框、窗台 */
  x.strokeStyle = '#2b1c1c';
  x.lineWidth = 16;
  x.strokeRect(l, t, rr - l, b - t);
  line(x, '#2b1c1c', 12, 860, t, 860, b);
  line(x, '#6b483d', 2, l + 9, t + 9, rr - 9, t + 9);
  box(x, '#6e483a', l - 34, b + 2, rr - l + 68, 22, 3);
  box(x, '#3a2523', l - 34, b + 20, rr - l + 68, 8, 3);
  /* 窗簾 */
  for (const [at, dir] of [
    [l - 30, 1],
    [rr + 30, -1],
  ] as const) {
    for (let i = 0; i < 5; i++) {
      const q = at + dir * i * 15;
      x.fillStyle = i % 2 ? '#7a2f38' : '#93404a';
      x.beginPath();
      x.moveTo(q - dir * 20, 40);
      x.bezierCurveTo(q - dir * 14, 240, q - dir * 26, 420, q - dir * 24, 640);
      x.lineTo(q + dir * 2, 640);
      x.bezierCurveTo(q + dir * 4, 420, q + dir * 16, 240, q + dir * 4, 40);
      x.fill();
    }
  }
  box(x, '#2a1a19', l - 80, 30, rr - l + 160, 12, 6);
  /* 地板、桌子 */
  x.fillStyle = down(x, 590, H, '#2c1b1b', '#1a1012');
  x.fillRect(0, 590, W, H - 590);
  /* 電視櫃與電視 */
  poly(x, '#3a2624', 40, 540, 500, 540, 500, 640, 40, 660);
  poly(x, '#583a32', 30, 528, 510, 528, 510, 546, 30, 546);
  poly(x, '#15110f', 104, 246, 446, 272, 446, 492, 104, 516);
  const tv = ROOM.tv.flat() as number[];
  poly(x, '#0a1410', ...tv);
  poly(x, '#15110f', 236, 500, 316, 496, 336, 530, 216, 530);
  /* 書架上的書 */
  box(x, '#3a2523', 60, 170, 330, 12, 2);
  let at = 74;
  for (let i = 0; i < 17 && at < 370; i++) {
    const w = 10 + r.next() * 12;
    const h = 52 + r.next() * 34;
    box(
      x,
      ['#b5543f', '#d79a4a', '#5b7a6b', '#7d6a99', '#c9b18a', '#40607a'][i % 6]!,
      at,
      170 - h,
      w,
      h,
      1.5,
    );
    box(x, 'rgba(255,240,210,0.35)', at + 2, 170 - h + 9, w - 4, 3);
    at += w + 2;
  }
  /* 檯燈 */
  const [lx, ly] = ROOM.lamp;
  glow(x, '#ffb765', lx, ly + 24, 330, 0.75);
  box(x, '#8f6b3a', lx - 4, ly + 40, 8, 160);
  disc(x, '#6b4d2a', lx, ly + 204, 34, 9);
  poly(x, '#ffd796', lx - 34, ly - 34, lx + 34, ly - 34, lx + 60, ly + 42, lx - 60, ly + 42);
  poly(
    x,
    'rgba(255,255,255,0.4)',
    lx - 20,
    ly - 34,
    lx + 2,
    ly - 34,
    lx + 6,
    ly + 42,
    lx - 34,
    ly + 42,
  );
  /* 前面的矮桌 */
  x.fillStyle = down(x, 640, 740, '#a9693f', '#7d4a30');
  x.beginPath();
  x.ellipse(620, 712, 380, 74, 0, 0, TAU);
  x.fill();
  x.fillStyle = '#4b2b22';
  x.beginPath();
  x.ellipse(620, 730, 380, 74, 0, 0, Math.PI);
  x.lineTo(240, 712);
  x.ellipse(620, 712, 380, 74, 0, Math.PI, 0, true);
  x.fill();
  /* 書與馬克杯 */
  poly(x, '#e9dcc0', 690, 690, 800, 676, 826, 712, 704, 728);
  poly(x, '#d7c5a0', 800, 676, 905, 690, 924, 724, 826, 712);
  for (let i = 0; i < 5; i++) {
    line(x, 'rgba(90,60,50,0.4)', 1.6, 706 + i * 3, 697 + i * 5, 790 + i * 5, 686 + i * 5);
    line(x, 'rgba(90,60,50,0.4)', 1.6, 816 + i * 4, 686 + i * 5.5, 896 + i * 4, 697 + i * 5.5);
  }
  const [mx, my] = ROOM.mug;
  disc(x, 'rgba(40,16,10,0.4)', mx + 8, my + 58, 66, 13);
  x.strokeStyle = '#e8ece8';
  x.lineWidth = 11;
  x.beginPath();
  x.ellipse(mx + 48, my + 8, 21, 24, 0, 0, TAU);
  x.stroke();
  x.fillStyle = down(x, my - 34, my + 56, '#f6f5ee', '#c4c7cb');
  x.beginPath();
  x.moveTo(mx - 46, my - 32);
  x.lineTo(mx + 46, my - 32);
  x.lineTo(mx + 40, my + 46);
  x.quadraticCurveTo(mx, my + 66, mx - 40, my + 46);
  x.fill();
  disc(x, '#fdfcf6', mx, my - 32, 46, 11);
  disc(x, '#5a2f20', mx, my - 31, 39, 8);
  disc(x, '#5b86a8', mx - 6, my + 12, 9);
  /* 貓 */
  const [cx, cy] = ROOM.cat;
  const fur = '#2c2a3a';
  x.strokeStyle = fur;
  x.lineWidth = 15;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(cx + 40, cy - 12);
  x.bezierCurveTo(cx + 82, cy - 6, cx + 88, cy + 30, cx + 82, cy + 62);
  x.bezierCurveTo(cx + 78, cy + 88, cx + 90, cy + 98, cx + 104, cy + 92);
  x.stroke();
  x.lineCap = 'butt';
  x.fillStyle = fur;
  x.beginPath();
  x.moveTo(cx - 58, cy + 2);
  x.bezierCurveTo(cx - 70, cy - 60, cx - 56, cy - 84, cx - 28, cy - 90);
  x.bezierCurveTo(cx + 30, cy - 90, cx + 66, cy - 40, cx + 58, cy + 2);
  x.fill();
  disc(x, fur, cx - 29, cy - 104, 40, 34);
  poly(x, fur, cx - 66, cy - 112, cx - 62, cy - 156, cx - 34, cy - 132);
  poly(x, fur, cx + 8, cy - 112, cx + 6, cy - 156, cx - 24, cy - 132);
  poly(x, '#6b4a5c', cx - 60, cy - 122, cx - 58, cy - 144, cx - 42, cy - 131);
  poly(x, '#6b4a5c', cx + 3, cy - 122, cx + 1, cy - 144, cx - 15, cy - 131);
  for (const e of [cx - 47, cx - 11]) {
    disc(x, '#ffd45e', e, cy - 107, 10, 9.5);
    disc(x, '#14121c', e, cy - 107, 4.2, 8.5);
    disc(x, '#ffffff', e - 3, cy - 111, 2.2);
  }
  poly(x, '#d98a94', cx - 33, cy - 93, cx - 25, cy - 93, cx - 29, cy - 88);
  line(x, 'rgba(230,225,240,0.6)', 1.3, cx - 40, cy - 88, cx - 78, cy - 92);
  line(x, 'rgba(230,225,240,0.6)', 1.3, cx - 40, cy - 85, cx - 76, cy - 80);
  line(x, 'rgba(230,225,240,0.6)', 1.3, cx - 18, cy - 88, cx + 20, cy - 92);
  line(x, 'rgba(230,225,240,0.6)', 1.3, cx - 18, cy - 85, cx + 18, cy - 80);
  disc(x, '#3b394c', cx - 36, cy - 2, 16, 8);
  disc(x, '#3b394c', cx - 6, cy - 2, 16, 8);
  glow(x, '#ffb765', lx + 120, 700, 420, 0.28);
}

function lake(x: Ctx): void {
  const r = createRandom('lake');
  const y = LAKE.horizon;
  const [sx, sy] = LAKE.sun;
  x.fillStyle = down(x, 0, y, '#1b2350', '#5a4585', '#e07a7c', '#ffc27a');
  x.fillRect(0, 0, W, y);
  for (let i = 0; i < 90; i++) {
    const v = r.next() ** 2 * 190;
    disc(
      x,
      `rgba(255,250,235,${(1 - v / 230).toFixed(2)})`,
      r.next() * W,
      v + 4,
      0.9 + r.next() * 1.5,
    );
  }
  glow(x, '#ffd48a', sx, sy, 330, 0.95);
  disc(x, '#fff3cf', sx, sy, 34);
  for (let i = 0; i < 15; i++) {
    const [cx, cy] = [r.next() * (W + 200) - 100, 130 + r.next() * 150];
    const w = 70 + r.next() * 130;
    const c = cy < 200 ? '#b56b93' : '#f2a088';
    x.globalAlpha = 0.34;
    for (let k = 0; k < 8; k++)
      disc(
        x,
        c,
        cx + (r.next() - 0.5) * w * 1.7,
        cy + (r.next() - 0.5) * 12,
        w * (0.25 + r.next() * 0.4),
        6 + r.next() * 11,
      );
    x.globalAlpha = 0.5;
    for (let k = 0; k < 4; k++)
      disc(x, '#ffd7ac', cx + (r.next() - 0.4) * w * 1.3, cy + 7 + r.next() * 4, w * 0.35, 2.6);
    x.globalAlpha = 1;
  }
  const ridge = (c: string, base: number, tall: number, seed: number, step: number) => {
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(0, y);
    for (let i = 0; i <= W + step; i += step)
      x.lineTo(
        i,
        base -
          tall *
            (0.5 +
              0.35 * Math.sin(i * 0.006 + seed) +
              0.2 * Math.sin(i * 0.017 + seed * 3) +
              r.next() * 0.06),
      );
    x.lineTo(W + step, y);
    x.fill();
  };
  ridge('#8a5a86', y, 125, 1, 14);
  ridge('#523a68', y, 74, 4, 12);
  /* 對岸的樹與小屋 */
  for (let i = 0; i < W; i += 9 + r.next() * 9) {
    const h = 16 + r.next() * 26;
    poly(x, '#2a2145', i - 9, y + 1, i, y - h, i + 9, y + 1);
  }
  box(x, '#211a36', 330, y - 24, 46, 26);
  poly(x, '#211a36', 322, y - 24, 353, y - 46, 384, y - 24);
  box(x, '#ffd070', 344, y - 17, 8, 9);
  box(x, '#ffd070', 358, y - 17, 8, 9);
  /* 水：倒影 */
  x.save();
  x.translate(0, y * 2);
  x.scale(1, -1);
  x.drawImage(x.canvas as CanvasImageSource, 0, 60, W, y - 60, 0, 0 + y - (H - y), W, H - y);
  x.restore();
  x.fillStyle = down(x, y, H, 'rgba(60,40,90,0.25)', 'rgba(24,24,66,0.72)');
  x.fillRect(0, y, W, H - y);
  for (let i = 0; i < 190; i++) {
    const v = r.next() ** 1.5;
    const py = y + 4 + v * (H - y);
    const near = Math.abs(r.signed()) * (40 + v * 190) * (r.next() < 0.5 ? -1 : 1);
    x.globalAlpha = 0.5 - v * 0.25;
    disc(x, '#ffdf9e', sx + near, py, 6 + v * 44, 0.8 + v * 2.4);
  }
  for (let i = 0; i < 120; i++) {
    const v = r.next() ** 1.4;
    x.globalAlpha = 0.16;
    disc(
      x,
      r.next() < 0.5 ? '#ffffff' : '#1a1440',
      r.next() * W,
      y + 6 + v * (H - y),
      14 + v * 80,
      0.8 + v * 2,
    );
  }
  x.globalAlpha = 1;
  /* 小船 */
  poly(x, '#1c1530', 850, 548, 1010, 548, 986, 578, 874, 578);
  line(x, '#1c1530', 5, 930, 548, 930, 470);
  poly(x, '#e9c9a8', 934, 474, 934, 536, 976, 536);
  x.globalAlpha = 0.4;
  disc(x, '#120d28', 930, 586, 78, 7);
  x.globalAlpha = 1;
  /* 蘆葦 */
  x.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const at = -10 + r.next() ** 1.4 * 235;
    const top = 455 + r.next() * 190;
    const lean = 12 + r.next() * 34;
    x.strokeStyle = i % 3 ? '#17122b' : '#2b2146';
    x.lineWidth = 3 + r.next() * 3.4;
    x.beginPath();
    x.moveTo(at, H + 6);
    x.quadraticCurveTo(at + 4, (top + H) / 2, at + lean, top);
    x.stroke();
    if (i % 4 === 0) disc(x, '#5a3a3c', at + lean + 1, top - 12, 6, 23, 0.16);
  }
  x.lineCap = 'butt';
}

function tavern(x: Ctx): void {
  const r = createRandom('tavern');
  x.fillStyle = down(x, 0, 640, '#2b1a14', '#4a2d1f', '#3a2219');
  x.fillRect(0, 0, W, H);
  /* 木牆與樑 */
  for (let i = 0; i < W; i += 74) {
    box(x, r.next() < 0.5 ? 'rgba(255,190,120,0.035)' : 'rgba(0,0,0,0.12)', i, 0, 72, 620);
    box(x, 'rgba(0,0,0,0.35)', i, 0, 2.5, 620);
  }
  box(x, '#1f120d', 0, 0, W, 46);
  box(x, '#3b241a', 0, 38, W, 8);
  /* 地板 */
  x.fillStyle = down(x, 612, H, '#3a2418', '#1d110c');
  x.fillRect(0, 612, W, H);
  for (let i = -6; i < 20; i++)
    line(x, 'rgba(0,0,0,0.35)', 3, 600 + (i - 7) * 90, 612, 600 + (i - 7) * 190, H);
  /* 壁爐 */
  const [fx, fy] = TAVERN.fire;
  const stone = ['#6d625b', '#5b514c', '#7c7067', '#665a53'];
  box(x, '#3b332f', fx - 205, 200, 410, 420, 6);
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 6; i++)
      box(
        x,
        stone[Math.floor(r.next() * 4)]!,
        fx - 200 + i * 68 + (j % 2 ? -6 : 0) + 3,
        205 + j * 46,
        62 + r.next() * 5,
        41,
        8,
      );
  box(x, '#4b2f20', fx - 235, 178, 470, 34, 4);
  box(x, '#6b452c', fx - 235, 176, 470, 9, 4);
  x.fillStyle = '#120a08';
  x.beginPath();
  x.moveTo(fx - 125, fy + 40);
  x.lineTo(fx - 125, fy - 150);
  x.quadraticCurveTo(fx, fy - 280, fx + 125, fy - 150);
  x.lineTo(fx + 125, fy + 40);
  x.fill();
  glow(x, '#ff7a2a', fx, fy - 60, 300, 0.85);
  x.save();
  const flame = (c: string, w: number, h: number, dx: number, base = fy + 6) => {
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(fx + dx - w, base);
    x.bezierCurveTo(
      fx + dx - w * 1.35,
      base - h * 0.45,
      fx + dx - w * 0.2,
      base - h * 0.55,
      fx + dx - w * 0.1,
      base - h,
    );
    x.bezierCurveTo(
      fx + dx + w * 0.3,
      base - h * 0.75,
      fx + dx + w * 1.45,
      base - h * 0.5,
      fx + dx + w,
      base,
    );
    x.fill();
  };
  x.shadowColor = '#ff7a1a';
  x.shadowBlur = 26;
  flame('#e2481a', 78, 176, 0);
  flame('#d9430f', 40, 116, -48);
  flame('#d9430f', 42, 124, 46);
  x.shadowBlur = 0;
  flame('#ff8a24', 58, 138, 2);
  flame('#ff8a24', 27, 84, -42);
  flame('#ff8a24', 28, 88, 42);
  flame('#ffc648', 40, 98, 2);
  flame('#fff2b8', 20, 56, 2);
  x.restore();
  for (const [a, b, turn] of [
    [fx - 30, fy + 14, 0.12],
    [fx + 34, fy + 14, -0.14],
    [fx, fy + 4, 0.02],
  ] as const) {
    x.save();
    x.translate(a, b);
    x.rotate(turn);
    box(x, '#3a2015', -72, -11, 144, 22, 11);
    box(x, '#ff8a3a', -60, 4, 118, 4, 2);
    disc(x, '#7a4a2c', 70, 0, 7, 11);
    x.restore();
  }
  /* 櫃上的瓶子 */
  for (let i = 0; i < 8; i++) {
    const px = fx - 200 + i * 54;
    const c = ['#4f7a5c', '#8a3b35', '#3d5a80', '#b88a3a'][i % 4]!;
    box(x, c, px, 134, 22, 43, 5);
    box(x, c, px + 7, 116, 8, 22, 2);
    box(x, 'rgba(255,240,200,0.45)', px + 4, 142, 3.5, 24, 2);
  }
  /* 窗與月光 */
  box(x, '#1f120d', 70, 120, 190, 220, 6);
  x.fillStyle = down(x, 130, 330, '#131a38', '#31406b');
  x.fillRect(82, 132, 166, 196);
  disc(x, '#f6f1d8', 204, 176, 17);
  glow(x, '#aebfff', 204, 176, 90, 0.5);
  box(x, '#1f120d', 160, 130, 9, 200);
  box(x, '#1f120d', 80, 226, 170, 9);
  /* 吊燈 */
  const [hx, hy] = TAVERN.lamp;
  glow(x, '#ffb861', hx, hy + 40, 260, 0.8);
  line(x, '#15100c', 5, hx, 44, hx, hy);
  poly(x, '#2a1d14', hx - 26, hy, hx + 26, hy, hx + 38, hy + 14, hx - 38, hy + 14);
  x.fillStyle = down(x, hy + 14, hy + 78, '#fff1bd', '#ffb648');
  x.beginPath();
  x.roundRect(hx - 30, hy + 14, 60, 62, 12);
  x.fill();
  line(x, '#2a1d14', 4, hx - 30, hy + 14, hx - 30, hy + 76);
  line(x, '#2a1d14', 4, hx + 30, hy + 14, hx + 30, hy + 76);
  line(x, '#2a1d14', 3, hx, hy + 14, hx, hy + 76);
  box(x, '#2a1d14', hx - 38, hy + 74, 76, 10, 4);
  /* 桌子、燉湯、麵包、蠟燭 */
  x.fillStyle = down(x, 610, 700, '#9b6238', '#6d4025');
  x.beginPath();
  x.ellipse(330, 670, 330, 66, 0, 0, TAU);
  x.fill();
  box(x, '#3e2316', 250, 716, 150, 90);
  x.fillStyle = '#4b2b1a';
  x.beginPath();
  x.ellipse(330, 684, 330, 66, 0, 0, Math.PI);
  x.ellipse(330, 670, 330, 66, 0, Math.PI, 0, true);
  x.fill();
  const [bx, by] = TAVERN.bowl;
  disc(x, 'rgba(30,12,6,0.45)', bx + 6, by + 50, 82, 14);
  x.fillStyle = down(x, by - 28, by + 48, '#8a5a3a', '#5a3722');
  x.beginPath();
  x.moveTo(bx - 76, by - 22);
  x.quadraticCurveTo(bx - 60, by + 50, bx, by + 50);
  x.quadraticCurveTo(bx + 60, by + 50, bx + 76, by - 22);
  x.fill();
  disc(x, '#a9714a', bx, by - 22, 76, 17);
  disc(x, '#c9652a', bx, by - 21, 66, 13);
  for (const [a, b, c] of [
    [-34, -24, '#e8a04a'],
    [8, -18, '#7da04a'],
    [30, -25, '#e8a04a'],
    [-8, -27, '#f0d9a0'],
  ] as const)
    disc(x, c, bx + a, by + b, 9, 4.5);
  disc(x, '#c98a48', 508, 652, 50, 25, -0.08);
  disc(x, '#e2ab66', 504, 644, 42, 17, -0.08);
  for (const i of [-20, 0, 20]) line(x, '#a86a34', 3.5, 498 + i, 636, 510 + i, 652);
  const [ax, ay] = TAVERN.candle;
  glow(x, '#ffb861', ax, ay - 60, 150, 0.9);
  box(x, '#e9dcc0', ax - 13, ay - 30, 26, 88, 4);
  box(x, '#fff7e0', ax - 9, ay - 28, 5, 60, 2);
  disc(x, '#6b4a2a', ax, ay + 60, 34, 9);
  line(x, '#241812', 2.6, ax, ay - 30, ax, ay - 42);
  for (const [c, w, h] of [
    ['#ff8a2a', 9.5, 41],
    ['#ffd65a', 6.8, 31],
    ['#fffbe0', 3.6, 18],
  ] as const) {
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(ax, ay - 40 - h);
    x.bezierCurveTo(ax + w * 0.5, ay - 40 - h * 0.6, ax + w * 1.3, ay - 38, ax, ay - 36);
    x.bezierCurveTo(ax - w * 1.3, ay - 38, ax - w * 0.5, ay - 40 - h * 0.6, ax, ay - 40 - h);
    x.fill();
  }
  /* 右邊的桶子 */
  for (const [px, py, k] of [
    [960, 520, 1],
    [1090, 545, 1.12],
  ] as const) {
    x.save();
    x.translate(px, py);
    x.scale(k, k);
    x.fillStyle = '#6b4128';
    x.beginPath();
    x.moveTo(-50, -80);
    x.quadraticCurveTo(-72, 10, -50, 100);
    x.lineTo(50, 100);
    x.quadraticCurveTo(72, 10, 50, -80);
    x.fill();
    for (const i of [-30, -10, 10, 30])
      line(x, 'rgba(30,14,8,0.5)', 2, i, -80, i * 1.35, 10, i, 100);
    for (const j of [-54, 60]) box(x, '#2a2422', -61, j, 122, 11, 2);
    disc(x, '#85563a', 0, -80, 50, 12);
    x.restore();
  }
  glow(x, '#ff9a4a', fx, 660, 420, 0.35);
}

function street(x: Ctx): void {
  const r = createRandom('street');
  const g = STREET.ground;
  x.fillStyle = down(x, 0, g, '#0b0a20', '#251848', '#5b2a68');
  x.fillRect(0, 0, W, H);
  const cool = ['#ffd98a', '#8ad6ff', '#ff9ad0', '#fff1c4'];
  for (let i = 400; i < 800; i += 44 + r.next() * 18)
    tower(x, r, '#1e1740', i, 130 + r.next() * 170, 50 + r.next() * 20, g, 0.2, cool);
  for (let i = 410; i < 790; i += 74 + r.next() * 24)
    tower(x, r, '#130f2c', i, 280 + r.next() * 130, 66 + r.next() * 20, g, 0.28, cool);
  glow(x, '#d05cff', 600, g - 30, 320, 0.5);
  /* 兩邊的房子 */
  poly(x, '#17122a', 0, 0, 430, 60, 430, g - 6, 0, g + 80);
  poly(x, '#1a1430', W, 0, 780, 70, 780, g - 6, W, g + 80);
  for (let i = 0; i < 9; i++) {
    line(x, 'rgba(160,130,220,0.08)', 2, 0, i * 82, 430, 60 + i * 62);
    line(x, 'rgba(160,130,220,0.08)', 2, W, i * 82, 780, 70 + i * 62);
  }
  /* 左邊的櫥窗 */
  poly(x, '#2d2148', 276, 250, 424, 268, 424, 560, 276, 600);
  poly(x, '#3a6a86', 288, 264, 416, 280, 416, 460, 288, 468);
  poly(x, 'rgba(255,255,255,0.12)', 288, 264, 330, 269, 300, 467, 288, 468);
  poly(x, '#0c0b16', 310, 290, 412, 310, 412, 406, 310, 400);
  poly(x, '#9aa4b8', ...(STREET.tv.flat() as number[]));
  poly(x, '#221a3a', 288, 420, 416, 416, 416, 430, 288, 438);
  /* 遮雨棚 */
  for (let i = 0; i < 6; i++)
    poly(
      x,
      i % 2 ? '#e8e2f2' : '#d6336c',
      262 + i * 28,
      236 + i * 4,
      290 + i * 28,
      240 + i * 4,
      286 + i * 28,
      282 + i * 2,
      256 + i * 28,
      280 + i * 2,
    );
  /* 招牌 */
  const neon = (c: string, w: number, draw: () => void) => {
    x.save();
    x.strokeStyle = c;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.shadowColor = c;
    x.shadowBlur = 26;
    x.lineWidth = w;
    draw();
    draw();
    x.shadowBlur = 8;
    x.strokeStyle = '#ffffff';
    x.lineWidth = w * 0.36;
    draw();
    x.restore();
  };
  const [[al, at, aw, ah], [bl, bt, bw, bh], [cl, ct, cw]] = STREET.signs;
  glow(x, '#ff4fa3', al + aw / 2, at + ah / 2, 240, 0.7);
  box(x, '#160d20', al, at, aw, ah, 8);
  neon('#ff4fa3', 6, () => {
    x.beginPath();
    x.roundRect(al + 9, at + 9, aw - 18, ah - 18, 6);
    x.stroke();
  });
  neon('#7df9ff', 6, () => {
    /* 酒杯 */
    const [a, b] = [al + aw / 2, at + 62];
    x.beginPath();
    x.moveTo(a - 24, b - 24);
    x.lineTo(a + 24, b - 24);
    x.lineTo(a, b + 8);
    x.closePath();
    x.moveTo(a, b + 8);
    x.lineTo(a, b + 36);
    x.moveTo(a - 14, b + 36);
    x.lineTo(a + 14, b + 36);
    x.stroke();
  });
  neon('#ffe066', 6, () => {
    /* 往下的箭頭 */
    const a = al + aw / 2;
    x.beginPath();
    for (const b of [at + 138, at + 170, at + 202]) {
      x.moveTo(a - 18, b - 10);
      x.lineTo(a, b + 6);
      x.lineTo(a + 18, b - 10);
    }
    x.stroke();
  });
  glow(x, '#ffb03a', bl + bw / 2, bt + bh / 2, 210, 0.6);
  box(x, '#1b0f1c', bl, bt, bw, bh, 8);
  neon('#ffb03a', 6, () => {
    x.beginPath();
    x.roundRect(bl + 8, bt + 8, bw - 16, bh - 16, 6);
    x.stroke();
  });
  neon('#ff5c5c', 7, () => {
    /* 一碗麵 */
    const [a, b] = [bl + bw / 2, bt + 38];
    x.beginPath();
    x.arc(a, b, 24, 0, Math.PI);
    x.closePath();
    x.moveTo(a - 12, b - 8);
    x.lineTo(a + 24, b - 20);
    x.moveTo(a - 66, b + 2);
    x.lineTo(a - 44, b + 2);
    x.moveTo(a + 44, b + 2);
    x.lineTo(a + 66, b + 2);
    x.stroke();
  });
  const [ma, mb] = [cl + cw / 2, ct + cw / 2];
  glow(x, '#5de0ff', ma, mb, 190, 0.7);
  neon('#5de0ff', 7, () => {
    x.beginPath();
    x.arc(ma, mb, 46, 0, TAU);
    x.stroke();
  });
  neon('#c79bff', 6, () => {
    x.beginPath();
    x.arc(ma, mb, 25, 0.9, 5);
    x.arc(ma + 14, mb - 4, 20, 4.4, 1.3, true);
    x.closePath();
    x.stroke();
  });
  /* 右邊的門與燈籠 */
  poly(x, '#e2a24a', 850, 430, 920, 424, 920, 632, 850, 606);
  poly(x, '#a8662a', 858, 440, 912, 435, 912, 620, 858, 600);
  glow(x, '#ff7a3a', 885, 520, 170, 0.55);
  for (const [a, b] of [
    [820, 420],
    [952, 412],
  ] as const) {
    glow(x, '#ff6a4a', a, b, 90, 0.8);
    disc(x, '#ff6a4a', a, b, 18, 23);
    disc(x, '#ffd0a0', a, b, 8, 15);
    box(x, '#241018', a - 9, b - 27, 18, 5);
    box(x, '#241018', a - 9, b + 21, 18, 5);
  }
  /* 電線 */
  x.strokeStyle = '#0a0816';
  x.lineWidth = 3;
  for (const [a, b, c] of [
    [70, 95, 190],
    [120, 130, 210],
    [30, 60, 120],
  ] as const) {
    x.beginPath();
    x.moveTo(0, a);
    x.quadraticCurveTo(600, c, W, b);
    x.stroke();
  }
  /* 地面：濕的倒影 */
  x.save();
  x.beginPath();
  x.moveTo(430, g - 6);
  x.lineTo(780, g - 6);
  x.lineTo(W, g + 80);
  x.lineTo(W, H);
  x.lineTo(0, H);
  x.lineTo(0, g + 80);
  x.clip();
  x.fillStyle = '#120e24';
  x.fillRect(0, g - 10, W, H);
  x.globalAlpha = 0.55;
  x.translate(0, g * 2 + 10);
  x.scale(1, -1);
  x.drawImage(x.canvas as CanvasImageSource, 0, 0, W, g, 0, 0, W, g);
  x.restore();
  x.fillStyle = down(x, g, H, 'rgba(18,14,36,0.1)', 'rgba(12,9,26,0.72)');
  x.fillRect(0, g + 74, W, H);
  for (let i = 0; i < 70; i++) {
    x.globalAlpha = 0.1 + r.next() * 0.12;
    disc(
      x,
      ['#ff4fa3', '#5de0ff', '#ffb03a', '#ffffff'][i % 4]!,
      r.next() * W,
      g + 40 + r.next() ** 0.8 * 150,
      20 + r.next() * 50,
      1.4,
    );
  }
  x.globalAlpha = 1;
  /* 人孔蓋、撐傘的人 */
  disc(x, '#0a0816', 800, 694, 58, 14);
  disc(x, '#2f2748', 800, 691, 52, 11);
  for (const i of [-24, -8, 8, 24]) box(x, '#0a0816', 797 + i, 685, 6, 12, 3);
  const [ux, uy] = [560, 640];
  x.globalAlpha = 0.5;
  disc(x, '#05040c', ux, uy + 6, 40, 8);
  x.globalAlpha = 1;
  poly(x, '#0d0a18', ux - 17, uy - 100, ux + 17, uy - 100, ux + 25, uy - 26, ux - 25, uy - 26);
  box(x, '#0d0a18', ux - 14, uy - 30, 10, 36, 3);
  box(x, '#0d0a18', ux + 4, uy - 30, 10, 36, 3);
  disc(x, '#0d0a18', ux, uy - 112, 14, 15);
  line(x, '#0d0a18', 4, ux + 12, uy - 80, ux + 12, uy - 172);
  x.fillStyle = '#c02f5a';
  x.beginPath();
  x.moveTo(ux - 66, uy - 132);
  x.quadraticCurveTo(ux + 8, uy - 216, ux + 84, uy - 132);
  for (let i = 0; i < 4; i++)
    x.quadraticCurveTo(ux + 84 - i * 37.5 - 19, uy - 148, ux + 84 - (i + 1) * 37.5, uy - 132);
  x.fill();
  line(x, 'rgba(255,190,215,0.8)', 2.5, ux - 52, uy - 146, ux - 14, uy - 172, ux + 8, uy - 176);
}

const DRAW: Record<SampleId, (x: Ctx) => void> = { room, lake, tavern, street };
const made = new Map<SampleId, Layer>();
export function sampleArt(id: SampleId): Layer {
  let c = made.get(id);
  if (!c) {
    c = sheet(W, H);
    DRAW[id](ctxOf(c));
    made.set(id, c);
  }
  return c;
}

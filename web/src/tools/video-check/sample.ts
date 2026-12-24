/**
 * 範例影片（本站自己畫）：17 秒、24 fps、八個鏡頭，故意放了幾個交件前該抓出來的錯：
 * 同一條街顏色突然變黃、走到一半停住、燈光整片死白、門前閃一格、一閃而過的鏡頭、黑了五格、最後畫面跳一下。
 */
import { SAMPLE } from './sampleInfo';

type Ctx = CanvasRenderingContext2D;
const { width: W, height: H } = SAMPLE;
/** 每個鏡頭從第幾格開始 */
export const SAMPLE_CUTS = [0, 72, 132, 204, 252, 318, 324, 329] as const;

const box = (
  c: Ctx,
  color: string | CanvasGradient,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const dot = (c: Ctx, color: string | CanvasGradient, x: number, y: number, r: number, ry = r) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  c.fill();
};
const shape = (c: Ctx, color: string | CanvasGradient, pts: readonly number[]) => {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i]!, pts[i + 1]!);
  c.closePath();
  c.fill();
};
const fall = (c: Ctx, y0: number, y1: number, ...colors: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [i, v] of colors.entries()) g.addColorStop(i / (colors.length - 1), v);
  return g;
};
const glow = (c: Ctx, x: number, y: number, r: number, inner: string, outer: string) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  return g;
};

/** 戴帽子、穿風衣的偵探；step 是走路的相位 */
function detective(c: Ctx, x: number, y: number, k: number, step: number) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  const s = Math.sin(step);
  c.lineCap = 'round';
  c.lineWidth = 15;
  c.strokeStyle = '#10131c';
  for (const side of [1, -1]) {
    c.beginPath();
    c.moveTo(0, -70);
    c.lineTo(side * s * 24, -2);
    c.stroke();
  }
  shape(c, '#2b3247', [-24, -168, 24, -168, 36 + s * 6, -52, -34 + s * 6, -52]);
  shape(c, '#3a435e', [-24, -168, -2, -168, -8, -52, -34 + s * 6, -52]);
  c.strokeStyle = '#262c40';
  c.lineWidth = 13;
  c.beginPath();
  c.moveTo(14, -156);
  c.lineTo(20 - s * 20, -104);
  c.stroke();
  dot(c, '#e4bd9b', 4, -184, 15, 17);
  shape(
    c,
    '#171b27',
    [-26, -192, 34, -192, 34, -198, 18, -200, 14, -220, -10, -220, -14, -200, -26, -198],
  );
  shape(c, '#b3423a', [-18, -168, 20, -168, 22, -158, -20, -158]);
  c.restore();
}
function street(c: Ctx, t: number, x: number) {
  const pan = t * 10;
  box(c, fall(c, 0, H, '#0d1830', '#22365a', '#3a4d6e'), 0, 0, W, H);
  dot(c, '#dfe8f5', 770, 90, 34);
  for (let i = 0; i < 9; i++) {
    const bx = i * 140 - (pan % 140) - 40;
    const n = (i + Math.floor(pan / 140)) % 5;
    const top = 130 + ((n * 53) % 110);
    box(c, '#16223c', bx, top, 128, H - top);
    for (let r = 0; r < 5; r++)
      for (let q = 0; q < 3; q++)
        if ((n * 7 + r * 3 + q * 5) % 4 === 0)
          box(c, '#e9b765', bx + 18 + q * 36, top + 24 + r * 44, 18, 24);
  }
  box(c, fall(c, 430, H, '#2a3650', '#182033'), 0, 430, W, H - 430);
  const lamp = 620 - pan * 1.4;
  box(c, '#0c111c', lamp - 4, 190, 8, 250);
  dot(c, glow(c, lamp, 190, 190, 'rgba(255,214,140,0.75)', 'rgba(255,214,140,0)'), lamp, 190, 190);
  dot(c, '#fff0cc', lamp, 190, 15);
  dot(c, 'rgba(0,0,0,0.35)', x, 470, 48, 8);
  detective(c, x, 470, 1.15, t * 7);
  for (let i = 0; i < 5; i++) {
    const fx = ((i * 260 + t * 26) % (W + 400)) - 200;
    dot(c, 'rgba(180,200,225,0.10)', fx, 440 + i * 14, 240, 34);
  }
}
function face(c: Ctx, t: number) {
  box(c, fall(c, 0, H, '#152440', '#2c4164'), 0, 0, W, H);
  dot(c, glow(c, 150, 170, 330, 'rgba(255,205,130,0.55)', 'rgba(255,205,130,0)'), 150, 170, 330);
  c.save();
  c.translate(480 + t * 9, 300 + Math.sin(t * 2) * 5);
  shape(c, '#2b3247', [-250, 260, -170, 150, 170, 150, 250, 260]);
  shape(c, '#b3423a', [-112, 134, 112, 134, 92, 186, -92, 186]);
  dot(c, '#e4bd9b', 0, 24, 112, 134);
  shape(c, '#c99c7c', [40, -80, 112, -40, 108, 70, 60, 140, 20, 156]);
  dot(c, '#e4bd9b', -8, 22, 100, 126);
  const blink = t % 1.9 > 1.78 ? 0.12 : 1;
  for (const s of [-42, 42]) {
    dot(c, '#f7f2ea', s, 6, 18, 11 * blink);
    dot(c, '#26364f', s + 4, 6, 9, 10 * blink);
  }
  c.strokeStyle = '#3a2a22';
  c.lineWidth = 6;
  c.lineCap = 'round';
  for (const s of [-42, 42]) {
    c.beginPath();
    c.moveTo(s - 20, -22);
    c.lineTo(s + 20, -26);
    c.stroke();
  }
  dot(c, '#7c2f2b', 0, 88, 22, 3 + Math.abs(Math.sin(t * 9)) * 13);
  shape(
    c,
    '#171b27',
    [-190, -62, 190, -62, 176, -88, 112, -92, 92, -190, -92, -190, -112, -92, -176, -88],
  );
  box(c, '#b3423a', -108, -112, 216, 20);
  c.restore();
}
function lantern(c: Ctx, t: number) {
  const x = 480 + Math.sin(t * 2.4) * 50;
  box(c, '#ffe9b8', 0, 0, W, H);
  dot(c, glow(c, x, 270, 520, '#ffffff', 'rgba(255,255,255,0)'), x, 270, 640);
  dot(c, '#ffffff', x, 270, 330, 300);
  box(c, '#8a6230', x - 70, 60, 140, 20);
  box(c, '#8a6230', x - 80, 430, 160, 24);
  for (const s of [-74, 66]) box(c, '#b48a4c', x + s, 80, 8, 350);
}
function door(c: Ctx, t: number) {
  box(c, fall(c, 0, H, '#1b2f2e', '#30524c'), 0, 0, W, H);
  for (let i = 0; i < 12; i++) box(c, 'rgba(0,0,0,0.12)', i * 86 - ((t * 8) % 86), 0, 3, H);
  box(c, '#132120', 330, 60, 300, 480);
  const open = 40 + t * 46;
  box(c, fall(c, 80, H, '#f1c069', '#9a5f2c'), 350, 80, 260, 460);
  shape(c, '#5d3a24', [350 + open, 80, 610, 80, 610, 540, 350 + open, 540]);
  dot(c, '#e8c879', 380 + open, 320, 10);
  detective(c, 200 + t * 26, 520, 1.55, t * 5);
}
function hand(c: Ctx, t: number) {
  box(c, '#4a1f2a', 0, 0, W, H);
  shape(c, '#e4bd9b', [0, 420, 380 + t * 300, 250, 480 + t * 300, 280, 420 + t * 300, 340, 0, 540]);
  dot(c, '#d9b45b', 640, 270, 60);
}
function title(c: Ctx, t: number, jolt: number) {
  box(c, fall(c, 0, H, '#0b1220', '#1d2f4c'), 0, 0, W, H);
  c.save();
  c.translate(jolt, jolt * 0.4);
  for (let i = 0; i < 26; i++)
    dot(c, 'rgba(220,232,250,0.8)', (i * 173 + t * 22) % W, (i * 97) % 300, 1.5 + (i % 3));
  for (let i = 0; i < 7; i++) {
    const x = i * 170 - 60 - t * 12;
    box(c, '#0a0f1a', x, 330 + ((i * 41) % 70), 150, 260);
  }
  c.fillStyle = '#f2ead8';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '700 84px "Noto Serif TC", "Noto Serif CJK TC", "PMingLiU", serif';
  c.fillText('霧港夜行', W / 2, 210 + Math.sin(t) * 4);
  c.font = '400 28px "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';
  c.fillText('第一話　沒有回來的船', W / 2, 290 + Math.sin(t) * 4);
  c.restore();
}

export function drawSample(c: Ctx, frame: number): void {
  const t = (n: number) => (frame - n) / SAMPLE.fps;
  if (frame < 72) street(c, t(0), 180 + t(0) * 90);
  else if (frame < 132) face(c, t(72));
  else if (frame < 204) {
    /* 走到一半停住 0.7 秒；顏色也和第一個鏡頭不一樣 */
    const f = frame >= 158 && frame < 175 ? 158 : frame;
    const s = (f - 132) / SAMPLE.fps;
    street(c, 3 + s, 420 + s * 90);
    box(c, 'rgba(255,150,40,0.34)', 0, 0, W, H);
  } else if (frame < 252) lantern(c, t(204));
  else if (frame < 318) {
    if (frame === 285) {
      box(c, '#c8322b', 0, 0, W, H);
      dot(c, '#ffe27a', 480, 270, 210);
    } else door(c, t(252));
  } else if (frame < 324) hand(c, t(318));
  else if (frame < 329) box(c, '#000000', 0, 0, W, H);
  else title(c, t(329), frame >= 372 ? 64 : 0);
}

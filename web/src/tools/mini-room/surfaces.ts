/** 地板與牆面的花紋：每一種畫一塊可以接續的圖（兩個顏色），貼上去時照公尺重複。 */
import { createRandom } from '@/core/timeline/random';
import { tone } from './geo';

export const FLOORS = [
  'planks',
  'herring',
  'checker',
  'tile',
  'stone',
  'tatami',
  'carpet',
  'marble',
  'hex',
  'metal',
  'dirt',
  'grass',
] as const;
export type Floor = (typeof FLOORS)[number];
export const WALLS = [
  'plain',
  'plaster',
  'stripe',
  'damask',
  'flower',
  'dots',
  'panel',
  'brick',
  'stone',
  'tile',
  'logs',
  'metal',
] as const;
export type Wall = (typeof WALLS)[number];

/** 一塊圖是幾公尺 */
export const SPAN: Record<Floor | Wall, number> = {
  planks: 2.4,
  herring: 1.6,
  checker: 1.6,
  tile: 1.2,
  stone: 2.4,
  tatami: 3.64,
  carpet: 1.4,
  marble: 2.4,
  hex: 1.2,
  metal: 2,
  dirt: 3,
  grass: 3,
  plain: 2,
  plaster: 2.6,
  stripe: 1.2,
  damask: 1.2,
  flower: 1.4,
  dots: 0.9,
  panel: 1.6,
  brick: 1.6,
  logs: 1.8,
};
const SIZE = 512;
type Ctx = CanvasRenderingContext2D;
type Rand = () => number;

/** 碰到邊就在對面再畫一次，接起來才看不出縫 */
function wrapped(draw: (dx: number, dy: number) => void): void {
  for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) draw(dx, dy);
}
function speckle(g: Ctx, r: Rand, n: number, size: number, dark: string, light: string, a: number) {
  for (let i = 0; i < n; i++) {
    const [x, y, s] = [r() * SIZE, r() * SIZE, size * (0.3 + r() * 0.7)];
    g.globalAlpha = a * (0.4 + r() * 0.6);
    g.fillStyle = r() < 0.5 ? dark : light;
    wrapped((dx, dy) => {
      if (x + dx < -s || x + dx > SIZE + s || y + dy < -s || y + dy > SIZE + s) return;
      g.beginPath();
      g.arc(x + dx, y + dy, s, 0, 7);
      g.fill();
    });
  }
  g.globalAlpha = 1;
}
function grain(g: Ctx, r: Rand, c: string, x: number, y: number, w: number, h: number) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = tone(c, (r() - 0.5) * 0.24);
  g.fillRect(x, y, w, h);
  const long = w >= h;
  for (let i = 0; i < 14; i++) {
    g.globalAlpha = 0.06 + r() * 0.12;
    g.fillStyle = tone(c, r() < 0.6 ? -0.5 : 0.4);
    if (long) g.fillRect(x, y + r() * h, w, 1 + r() * 2);
    else g.fillRect(x + r() * w, y, 1 + r() * 2, h);
  }
  g.restore();
  g.strokeStyle = tone(c, -0.6);
  g.lineWidth = 2;
  g.strokeRect(x, y, w, h);
}
function planks(g: Ctx, r: Rand, c: string, rows: number) {
  const h = SIZE / rows;
  for (let i = 0; i < rows; i++) {
    const cut = Math.floor(r() * 4) * 64 + 32;
    grain(g, r, c, cut - SIZE, i * h, SIZE, h);
    grain(g, r, c, cut, i * h, SIZE, h);
  }
}
function herring(g: Ctx, r: Rand, c: string) {
  const w = 32;
  const long = 128;
  g.fillStyle = tone(c, -0.4);
  g.fillRect(0, 0, SIZE, SIZE);
  for (let j = -4; j < 20; j++)
    for (let i = -2; i < 4; i++) {
      const x = j * w + i * long * 2;
      const y = j * w - i * 0;
      wrapped((dx, dy) => {
        const seedless = createRandom((((j % 16) + 16) % 16) * 31 + (((i % 2) + 2) % 2) * 7).next;
        if (Math.abs(x + dx) > SIZE * 1.3 || Math.abs(y + dy) > SIZE * 1.3) return;
        grain(g, seedless, c, x + dx, y + dy, long, w);
        grain(g, seedless, c, x + dx + long, y + dy, w, long);
      });
    }
  void r;
}
function blocks(
  g: Ctx,
  r: Rand,
  c: string,
  joint: string,
  cols: number,
  rows: number,
  gap: number,
  shift = 0.5,
  rough = 0.22,
) {
  g.fillStyle = joint;
  g.fillRect(0, 0, SIZE, SIZE);
  const w = SIZE / cols;
  const h = SIZE / rows;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const px = x * w + (y % 2 ? w * shift : 0);
      const col = tone(c, (r() - 0.5) * rough);
      for (const dx of px + w > SIZE + 1 ? [0, -SIZE] : [0]) {
        g.fillStyle = col;
        g.beginPath();
        g.roundRect(px + dx + gap / 2, y * h + gap / 2, w - gap, h - gap, gap * 0.8);
        g.fill();
        g.fillStyle = tone(col, 0.18);
        g.fillRect(px + dx + gap, y * h + gap / 2, w - gap * 2, 2);
        g.fillStyle = tone(col, -0.22);
        g.fillRect(px + dx + gap, (y + 1) * h - gap / 2 - 2, w - gap * 2, 2);
      }
    }
}
function petals(g: Ctx, x: number, y: number, r: number, c: string, mid: string, turn = 0) {
  g.fillStyle = c;
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.36, a, 0, 7);
    g.fill();
  }
  g.fillStyle = mid;
  g.beginPath();
  g.arc(x, y, r * 0.25, 0, 7);
  g.fill();
}
/** 大馬士革紋的一個花：尖拱的外框、對稱的葉子、中間一朵 */
function crest(g: Ctx, x: number, y: number, s: number, c: string) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = c;
  g.strokeStyle = c;
  g.lineWidth = 0.035;
  g.lineCap = 'round';
  for (const k of [-1, 1]) {
    /* 外框：從下面的尖端繞上去，在上面捲回來 */
    g.beginPath();
    g.moveTo(0, 0.56);
    g.bezierCurveTo(k * 0.5, 0.3, k * 0.52, -0.12, k * 0.2, -0.3);
    g.bezierCurveTo(k * 0.08, -0.37, k * 0.06, -0.48, 0, -0.6);
    g.stroke();
    g.beginPath();
    g.arc(k * 0.24, -0.02, 0.075, k > 0 ? 0 : Math.PI, k > 0 ? 4.6 : Math.PI - 4.6, k < 0);
    g.stroke();
    /* 葉子：沿著外框往外翹 */
    for (const [px, py, a, l] of [
      [0.33, 0.22, 0.55, 0.2],
      [0.42, 0.02, 0.05, 0.19],
      [0.33, -0.2, -0.6, 0.17],
      [0.15, 0.43, 1, 0.15],
    ]) {
      g.save();
      g.translate(k * px, py);
      g.scale(k, 1);
      g.rotate(a);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(l * 0.45, -l * 0.5, l, 0);
      g.quadraticCurveTo(l * 0.45, l * 0.28, 0, 0);
      g.fill();
      g.restore();
    }
  }
  petals(g, 0, 0.1, 0.17, c, c);
  g.beginPath();
  g.ellipse(0, -0.2, 0.05, 0.14, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(0, 0.36, 0.035, 0.1, 0, 0, 7);
  g.fill();
  g.restore();
}

function paint(g: Ctx, kind: Floor | Wall, a: string, b: string): void {
  const r = createRandom(kind).next;
  g.fillStyle = a;
  g.fillRect(0, 0, SIZE, SIZE);
  switch (kind) {
    case 'planks':
      planks(g, r, a, 8);
      break;
    case 'herring':
      herring(g, r, a);
      break;
    case 'checker': {
      const s = SIZE / 4;
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          g.fillStyle = tone((x + y) % 2 ? a : b, (r() - 0.5) * 0.08);
          g.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
        }
      break;
    }
    case 'tile':
      blocks(g, r, a, b, 4, 4, 7, 0, 0.08);
      break;
    case 'stone':
      blocks(g, r, a, b, 4, 6, 9, 0.5, 0.34);
      speckle(g, r, 240, 9, '#000000', '#ffffff', 0.08);
      break;
    case 'brick':
      blocks(g, r, a, b, 6, 16, 6, 0.5, 0.3);
      speckle(g, r, 160, 5, '#000000', '#ffffff', 0.07);
      break;
    case 'tatami': {
      /* 六疊的鋪法：直的橫的交錯 */
      const h = SIZE / 2;
      const mats = [
        [0, 0, h * 2, h],
        [0, h, h, h * 2],
        [h, h, h, h * 2],
      ];
      for (const [x, y, w, t] of mats)
        for (const dy of [0, -SIZE]) {
          const wide = w > t;
          g.fillStyle = a;
          g.fillRect(x, y + dy, w, t);
          for (let i = 0; i < (wide ? w : t); i += 3) {
            g.globalAlpha = 0.1 + r() * 0.1;
            g.fillStyle = i % 2 ? tone(a, -0.4) : tone(a, 0.5);
            if (wide) g.fillRect(x + i, y + dy, 1.4, t);
            else g.fillRect(x, y + dy + i, w, 1.4);
          }
          g.globalAlpha = 1;
          g.fillStyle = b;
          if (wide) {
            g.fillRect(x, y + dy, w, 9);
            g.fillRect(x, y + dy + t - 9, w, 9);
          } else {
            g.fillRect(x, y + dy, 9, t);
            g.fillRect(x + w - 9, y + dy, 9, t);
          }
        }
      break;
    }
    case 'carpet':
      speckle(g, r, 5200, 3, tone(a, -0.35), tone(b, 0.1), 0.3);
      break;
    case 'marble': {
      const s = SIZE / 2;
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < 2; x++) {
          g.save();
          g.beginPath();
          g.rect(x * s, y * s, s, s);
          g.clip();
          g.fillStyle = tone(a, (r() - 0.5) * 0.07);
          g.fillRect(x * s, y * s, s, s);
          for (let i = 0; i < 9; i++) {
            g.strokeStyle = b;
            g.globalAlpha = 0.1 + r() * 0.25;
            g.lineWidth = 0.8 + r() * 3;
            g.beginPath();
            let [px, py] = [x * s + r() * s, y * s - 10];
            g.moveTo(px, py);
            while (py < (y + 1) * s + 10) {
              px += (r() - 0.42) * 60;
              py += 14 + r() * 26;
              g.lineTo(px, py);
            }
            g.stroke();
          }
          g.restore();
          g.strokeStyle = tone(a, -0.3);
          g.lineWidth = 2;
          g.strokeRect(x * s, y * s, s, s);
        }
      break;
    }
    case 'hex': {
      const w = SIZE / 6;
      const h = SIZE / 8;
      g.fillStyle = tone(a, -0.45);
      g.fillRect(0, 0, SIZE, SIZE);
      for (let y = 0; y <= 8; y++)
        for (let x = 0; x <= 6; x++) {
          const cx = x * w + (y % 2 ? w / 2 : 0);
          const cy = y * h;
          g.fillStyle = ((x % 6) + (y % 8) * 2) % 5 === 0 ? b : a;
          g.beginPath();
          for (let i = 0; i < 6; i++) {
            const t = (i / 6) * Math.PI * 2 + Math.PI / 6;
            g.lineTo(cx + Math.cos(t) * (w / 1.732 - 2), cy + Math.sin(t) * (h / 1.5 - 2));
          }
          g.fill();
        }
      break;
    }
    case 'metal': {
      const s = SIZE / 2;
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < 2; x++) {
          g.fillStyle = tone(a, (r() - 0.5) * 0.12);
          g.fillRect(x * s, y * s, s, s);
          g.fillStyle = tone(a, 0.2);
          g.fillRect(x * s, y * s, s, 3);
          g.fillStyle = tone(a, -0.5);
          g.fillRect(x * s, (y + 1) * s - 4, s, 4);
          g.fillRect((x + 1) * s - 4, y * s, 4, s);
          g.fillStyle = b;
          for (const [dx, dy] of [
            [18, 18],
            [s - 22, 18],
            [18, s - 22],
            [s - 22, s - 22],
          ]) {
            g.beginPath();
            g.arc(x * s + dx, y * s + dy, 5, 0, 7);
            g.fill();
          }
        }
      break;
    }
    case 'dirt':
      speckle(g, r, 700, 26, tone(a, -0.35), b, 0.12);
      speckle(g, r, 260, 5, tone(a, -0.5), tone(b, 0.2), 0.35);
      break;
    case 'grass':
      speckle(g, r, 260, 40, tone(a, -0.3), b, 0.14);
      for (let i = 0; i < 2600; i++) {
        const [x, y] = [r() * SIZE, r() * SIZE];
        g.strokeStyle = r() < 0.5 ? b : tone(a, -0.3);
        g.globalAlpha = 0.3;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 6, y - 4 - r() * 8);
        g.stroke();
      }
      break;
    case 'plain':
      break;
    case 'plaster':
      speckle(g, r, 420, 46, tone(a, -0.22), b, 0.07);
      break;
    case 'stripe':
      g.fillStyle = b;
      for (let i = 0; i < 4; i++) {
        g.fillRect(i * 128, 0, 60, SIZE);
        g.fillRect(i * 128 + 68, 0, 3, SIZE);
        g.fillRect(i * 128 - 11, 0, 3, SIZE);
      }
      break;
    case 'damask':
      for (const [x, y] of [
        [128, 128],
        [384, 384],
      ])
        wrapped((dx, dy) => crest(g, x + dx, y + dy, 225, b));
      for (const [x, y] of [
        [384, 128],
        [128, 384],
      ])
        wrapped((dx, dy) => crest(g, x + dx, y + dy, 120, b));
      break;
    case 'flower':
      for (let i = 0; i < 20; i++) {
        const x = ((i % 5) + 0.5 + (Math.floor(i / 5) % 2 ? 0.5 : 0)) * (SIZE / 5);
        const y = (Math.floor(i / 5) + 0.5) * (SIZE / 4);
        const s = 22 + r() * 12;
        const turn = r() * 6;
        const leaf = r() * 6;
        wrapped((dx, dy) => {
          g.fillStyle = tone(b, -0.35);
          g.beginPath();
          g.ellipse(
            x + dx + Math.cos(leaf) * s * 1.1,
            y + dy + Math.sin(leaf) * s * 1.1,
            s * 0.5,
            s * 0.2,
            leaf,
            0,
            7,
          );
          g.fill();
          petals(g, x + dx, y + dy, s, b, tone(b, 0.6), turn);
        });
      }
      break;
    case 'dots':
      g.fillStyle = b;
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          if ((x + y) % 2) continue;
          g.beginPath();
          g.arc(x * 64 + 32, y * 64 + 32, 13, 0, 7);
          g.fill();
        }
      break;
    case 'panel':
      for (let i = 0; i < 8; i++) grain(g, r, a, i * 64, -4, 64, SIZE + 8);
      break;
    case 'logs':
      for (let i = 0; i < 6; i++) {
        const h = SIZE / 6;
        const c = tone(a, (r() - 0.5) * 0.16);
        const f = g.createLinearGradient(0, i * h, 0, (i + 1) * h);
        f.addColorStop(0, tone(c, -0.45));
        f.addColorStop(0.4, tone(c, 0.12));
        f.addColorStop(1, tone(c, -0.55));
        g.fillStyle = f;
        g.fillRect(0, i * h, SIZE, h);
        for (let j = 0; j < 9; j++) {
          g.globalAlpha = 0.12;
          g.fillStyle = tone(b, -0.3);
          g.fillRect(0, i * h + 8 + r() * (h - 16), SIZE, 1.5);
          g.globalAlpha = 1;
        }
      }
      break;
  }
}

export function surfaceCanvas(kind: Floor | Wall, a: string, b: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext('2d');
  if (g) paint(g, kind, a, b);
  return canvas;
}

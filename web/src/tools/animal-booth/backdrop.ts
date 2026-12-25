/** 背景：顏色、漸層、花樣、小場景、自己的圖。全部畫在 2D 畫布上，玩偶疊在前面。 */
import type { Back } from './types';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const { PI, sin, cos, min, max } = Math;
/** 照編號產生的亂數（每次都一樣） */
function rng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const tint = (hex: string, by: number): string => {
  const n = Number.parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(by > 0 ? v + (255 - v) * by : v * (1 + by));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
export function star(c: Ctx, x: number, y: number, r: number, n = 5, k = 0.45, turn = 0): void {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = turn + (i * PI) / n;
    const d = i % 2 ? r * k : r;
    c.lineTo(x + sin(a) * d, y - cos(a) * d);
  }
  c.closePath();
}
export function heart(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  c.moveTo(x, y + r * 0.95);
  c.bezierCurveTo(x - r * 1.7, y - r * 0.15, x - r * 0.85, y - r * 1.25, x, y - r * 0.42);
  c.bezierCurveTo(x + r * 0.85, y - r * 1.25, x + r * 1.7, y - r * 0.15, x, y + r * 0.95);
}
export function flower(c: Ctx, x: number, y: number, r: number, petal: string, core: string): void {
  c.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2;
    c.beginPath();
    c.arc(x + sin(a) * r * 0.55, y - cos(a) * r * 0.55, r * 0.45, 0, PI * 2);
    c.fill();
  }
  c.fillStyle = core;
  c.beginPath();
  c.arc(x, y, r * 0.3, 0, PI * 2);
  c.fill();
}
const cloud = (c: Ctx, x: number, y: number, r: number) => {
  c.beginPath();
  for (const [a, b, q] of [
    [-1.1, 0.12, 0.55],
    [-0.4, -0.25, 0.75],
    [0.45, -0.1, 0.65],
    [1.1, 0.15, 0.5],
  ] as const) {
    c.moveTo(x + a * r + q * r, y + b * r);
    c.arc(x + a * r, y + b * r, q * r, 0, PI * 2);
  }
  c.rect(x - 1.1 * r, y, 2.2 * r, 0.65 * r);
  c.fill();
};
const fill = (c: Ctx, w: number, h: number, s: string | CanvasGradient) => {
  c.fillStyle = s;
  c.fillRect(0, 0, w, h);
};
const down = (c: Ctx, h: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [i, s] of stops.entries()) g.addColorStop(i / (stops.length - 1), s);
  return g;
};
const glow = (c: Ctx, x: number, y: number, r: number, color: string, a = 1) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.globalAlpha = a;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.globalAlpha = 1;
};
/** 一格一格鋪 */
function tile(
  w: number,
  h: number,
  step: number,
  draw: (x: number, y: number, i: number, j: number) => void,
) {
  for (let j = -1; j * step < h + step; j++)
    for (let i = -1; i * step < w + step; i++)
      draw(i * step + (j % 2 ? step / 2 : 0), j * step, i, j);
}
/** 地板與牆：地平線在 at */
function room(c: Ctx, w: number, h: number, wall: string, floor: string, at = 0.76) {
  fill(c, w, h, wall);
  c.fillStyle = floor;
  c.fillRect(0, h * at, w, h);
  c.fillStyle = 'rgba(80,50,40,.10)';
  c.fillRect(0, h * at, w, h * 0.012);
}
type Draw = (c: Ctx, w: number, h: number, a: string, b: string) => void;
interface Scene {
  label: string;
  a: string;
  b: string;
  draw: Draw;
  /** plain 單色花樣、scene 場景 */
  kind: 'plain' | 'pattern' | 'scene';
}
const S = (label: string, kind: Scene['kind'], a: string, b: string, draw: Draw): Scene => ({
  label,
  kind,
  a,
  b,
  draw,
});
/** 布幕的皺褶 */
const curtain: Draw = (c, w, h, a, b) => {
  fill(c, w, h, a);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const g = c.createLinearGradient((i / n) * w, 0, ((i + 1) / n) * w, 0);
    g.addColorStop(0, tint(a, -0.18));
    g.addColorStop(0.35, tint(a, 0.12));
    g.addColorStop(0.7, a);
    g.addColorStop(1, tint(a, -0.18));
    c.fillStyle = g;
    c.fillRect((i / n) * w - 0.5, 0, w / n + 1, h);
  }
  c.fillStyle = b;
  c.fillRect(0, 0, w, h * 0.045);
};

export const BACK_LIST = {
  plain: S('單色', 'plain', '#cfe3f4', '#ffffff', (c, w, h, a) => fill(c, w, h, a)),
  fade: S('漸層', 'plain', '#ffd7e2', '#fff4df', (c, w, h, a, b) =>
    fill(c, w, h, down(c, h, a, b)),
  ),
  spot: S('中間打光', 'plain', '#b9a7e8', '#f1eaff', (c, w, h, a, b) => {
    const g = c.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, max(w, h) * 0.7);
    g.addColorStop(0, b);
    g.addColorStop(1, a);
    fill(c, w, h, g);
  }),
  split: S('兩色對半', 'plain', '#ffb3c4', '#a9d4f5', (c, w, h, a, b) => {
    fill(c, w, h, a);
    c.fillStyle = b;
    c.beginPath();
    c.moveTo(w * 0.58, 0);
    c.lineTo(w, 0);
    c.lineTo(w, h);
    c.lineTo(w * 0.42, h);
    c.fill();
  }),
  curtain: S('布幕', 'plain', '#b9384a', '#8e2536', curtain),
  dots: S('圓點', 'pattern', '#ffdfe7', '#ffffff', (c, w, h, a, b) => {
    fill(c, w, h, a);
    c.fillStyle = b;
    tile(w, h, w * 0.13, (x, y) => {
      c.beginPath();
      c.arc(x, y, w * 0.022, 0, PI * 2);
      c.fill();
    });
  }),
  check: S('格子布', 'pattern', '#ffffff', '#8fc0ee', (c, w, h, a, b) => {
    fill(c, w, h, a);
    c.fillStyle = b;
    const s = w / 9;
    c.globalAlpha = 0.45;
    for (let i = 0; i * s < w; i += 2) c.fillRect(i * s, 0, s, h);
    for (let j = 0; j * s < h; j += 2) c.fillRect(0, j * s, w, s);
    c.globalAlpha = 1;
  }),
  checker: S('棋盤格', 'pattern', '#fff6ea', '#f7b9c5', (c, w, h, a, b) => {
    fill(c, w, h, a);
    c.fillStyle = b;
    const s = w / 8;
    for (let j = 0; j * s < h; j++)
      for (let i = j % 2; i * s < w; i += 2) c.fillRect(i * s, j * s, s, s);
  }),
  stripes: S('直條紋', 'pattern', '#fff3c9', '#ffd873', (c, w, h, a, b) => {
    fill(c, w, h, a);
    c.fillStyle = b;
    for (let i = 0; i < 12; i += 2) c.fillRect((i * w) / 12, 0, w / 12, h);
  }),
  rays: S('放射線', 'pattern', '#ffe08a', '#ffc94d', (c, w, h, a, b) => {
    fill(c, w, h, a);
    c.fillStyle = b;
    const r = w + h;
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * PI * 2;
      c.beginPath();
      c.moveTo(w / 2, h * 0.55);
      c.lineTo(w / 2 + cos(t) * r, h * 0.55 + sin(t) * r);
      c.lineTo(w / 2 + cos(t + PI / 16) * r, h * 0.55 + sin(t + PI / 16) * r);
      c.fill();
    }
  }),
  hearts: S('愛心', 'pattern', '#ffc4d2', '#fff0f4', (c, w, h, a, b) => {
    fill(c, w, h, a);
    c.fillStyle = b;
    tile(w, h, w * 0.17, (x, y) => {
      heart(c, x, y, w * 0.032);
      c.fill();
    });
  }),
  stars: S('星星', 'pattern', '#5c6bb5', '#ffe9a3', (c, w, h, a, b) => {
    fill(c, w, h, a);
    c.fillStyle = b;
    const r = rng(7);
    tile(w, h, w * 0.17, (x, y) => {
      star(
        c,
        x + (r() - 0.5) * w * 0.05,
        y + (r() - 0.5) * w * 0.05,
        w * (0.018 + r() * 0.022),
        5,
        0.5,
        r(),
      );
      c.fill();
    });
  }),
  flowers: S('小花', 'pattern', '#cfe9d2', '#ffffff', (c, w, h, a, b) => {
    fill(c, w, h, a);
    tile(w, h, w * 0.2, (x, y) => flower(c, x, y, w * 0.045, b, '#ffd45e'));
  }),
  paws: S('腳印', 'pattern', '#f7e3c8', '#e6bd8d', (c, w, h, a, b) => {
    fill(c, w, h, a);
    c.fillStyle = b;
    tile(w, h, w * 0.2, (x, y, i) => {
      c.save();
      c.translate(x, y);
      c.rotate(i % 2 ? 0.4 : -0.3);
      const s = w * 0.03;
      c.beginPath();
      c.ellipse(0, s * 0.5, s * 0.9, s * 0.72, 0, 0, PI * 2);
      for (const [u, v] of [
        [-1.05, -0.35],
        [-0.4, -1.0],
        [0.4, -1.0],
        [1.05, -0.35],
      ] as const) {
        c.moveTo(u * s + s * 0.3, v * s);
        c.arc(u * s, v * s, s * 0.32, 0, PI * 2);
      }
      c.fill();
      c.restore();
    });
  }),
  confetti: S('彩色紙片', 'pattern', '#fffaf0', '#ff8fa8', (c, w, h, a, b) => {
    fill(c, w, h, a);
    const r = rng(11);
    const colors = [b, '#ffd45e', '#8fc4f5', '#9ad8a6', '#c7a8f0'];
    for (let i = 0; i < 90; i++) {
      c.save();
      c.translate(r() * w, r() * h);
      c.rotate(r() * PI);
      c.fillStyle = colors[i % 5] as string;
      const s = w * (0.012 + r() * 0.014);
      if (i % 3) c.fillRect(-s, -s * 0.45, s * 2, s * 0.9);
      else {
        c.beginPath();
        c.arc(0, 0, s * 0.8, 0, PI * 2);
        c.fill();
      }
      c.restore();
    }
  }),
  sky: S('藍天白雲', 'scene', '#9fd3f7', '#ffffff', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h, tint(a, -0.08), a, tint(a, 0.6)));
    c.fillStyle = b;
    for (const [x, y, r] of [
      [0.16, 0.18, 0.1],
      [0.82, 0.12, 0.13],
      [0.94, 0.5, 0.08],
      [0.05, 0.55, 0.09],
      [0.5, 0.06, 0.07],
    ] as const)
      cloud(c, x * w, y * h, r * w);
  }),
  meadow: S('草地', 'scene', '#aee0f7', '#9ed27a', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h * 0.8, a, tint(a, 0.6)));
    c.fillStyle = '#ffffff';
    cloud(c, w * 0.18, h * 0.16, w * 0.09);
    cloud(c, w * 0.84, h * 0.22, w * 0.11);
    for (const [y, k, s] of [
      [0.62, -0.12, 2.1],
      [0.68, 0.05, 1.3],
      [0.75, 0.16, 0.6],
    ] as const) {
      c.fillStyle = tint(b, -k);
      c.beginPath();
      c.moveTo(0, h);
      for (let i = 0; i <= 20; i++)
        c.lineTo((i / 20) * w, h * (y + 0.04 * sin((i / 20) * PI * s + s)));
      c.lineTo(w, h);
      c.fill();
    }
    const r = rng(3);
    for (let i = 0; i < 26; i++)
      flower(
        c,
        r() * w,
        h * (0.8 + r() * 0.19),
        w * (0.012 + r() * 0.012),
        i % 3 ? '#fff' : '#ffb7c8',
        '#ffd45e',
      );
  }),
  sea: S('海邊', 'scene', '#8fd3f0', '#f7e3b5', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h * 0.55, tint(a, 0.2), tint(a, 0.7)));
    glow(c, w * 0.8, h * 0.16, w * 0.3, '#fff3c0');
    c.fillStyle = tint(a, -0.22);
    c.fillRect(0, h * 0.5, w, h * 0.2);
    c.strokeStyle = 'rgba(255,255,255,.7)';
    c.lineWidth = h * 0.006;
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      for (let i = 0; i <= 40; i++)
        c.lineTo((i / 40) * w, h * (0.54 + j * 0.04 + 0.005 * sin(i * 0.9 + j * 2)));
      c.stroke();
    }
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(0, h);
    for (let i = 0; i <= 30; i++) c.lineTo((i / 30) * w, h * (0.695 + 0.012 * sin(i * 0.8)));
    c.lineTo(w, h);
    c.fill();
    c.fillStyle = b;
    c.beginPath();
    c.moveTo(0, h);
    for (let i = 0; i <= 30; i++) c.lineTo((i / 30) * w, h * (0.715 + 0.012 * sin(i * 0.8)));
    c.lineTo(w, h);
    c.fill();
    c.fillStyle = '#ff9f80';
    star(c, w * 0.12, h * 0.86, w * 0.035, 5, 0.5, 0.3);
    c.fill();
  }),
  night: S('星空', 'scene', '#27315f', '#6b5aa8', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h, a, b, tint(b, 0.35)));
    const r = rng(5);
    for (let i = 0; i < 110; i++) {
      c.globalAlpha = 0.4 + r() * 0.6;
      c.fillStyle = i % 4 ? '#fff' : '#ffe9a3';
      c.beginPath();
      c.arc(r() * w, r() * h * 0.85, w * (0.0015 + r() * 0.004), 0, PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    glow(c, w * 0.82, h * 0.17, w * 0.22, '#fff3c0', 0.6);
    c.fillStyle = '#fff3c0';
    c.beginPath();
    c.arc(w * 0.82, h * 0.17, w * 0.075, 0.4, 0.4 + PI * 2);
    c.fill();
    c.fillStyle = tint(a, 0.12);
    c.beginPath();
    c.arc(w * 0.855, h * 0.15, w * 0.065, 0, PI * 2);
    c.fill();
  }),
  sunset: S('夕陽', 'scene', '#ff9a76', '#6a4c93', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h * 0.8, b, a, '#ffe1a8'));
    c.fillStyle = '#fff0c2';
    c.beginPath();
    c.arc(w * 0.5, h * 0.64, w * 0.17, 0, PI * 2);
    c.fill();
    c.fillStyle = tint(b, -0.35);
    c.beginPath();
    c.moveTo(0, h);
    for (let i = 0; i <= 24; i++)
      c.lineTo((i / 24) * w, h * (0.74 - 0.05 * Math.abs(sin(i * 0.55))));
    c.lineTo(w, h);
    c.fill();
  }),
  snow: S('雪地', 'scene', '#b9d3ec', '#ffffff', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h * 0.8, a, tint(a, 0.6)));
    for (const [x, y, s] of [
      [0.1, 0.74, 0.3],
      [0.27, 0.72, 0.2],
      [0.88, 0.74, 0.34],
      [0.72, 0.71, 0.18],
    ] as const)
      for (let k = 0; k < 3; k++) {
        c.fillStyle = tint('#6fa08c', 0.12 * k);
        c.beginPath();
        c.moveTo(x * w, (y - s * (0.55 + k * 0.24)) * h);
        c.lineTo((x + s * (0.3 - k * 0.07)) * w, (y - s * k * 0.24) * h);
        c.lineTo((x - s * (0.3 - k * 0.07)) * w, (y - s * k * 0.24) * h);
        c.fill();
      }
    c.fillStyle = b;
    c.beginPath();
    c.moveTo(0, h);
    for (let i = 0; i <= 20; i++) c.lineTo((i / 20) * w, h * (0.73 + 0.02 * sin(i * 0.6)));
    c.lineTo(w, h);
    c.fill();
    const r = rng(9);
    for (let i = 0; i < 70; i++) {
      c.beginPath();
      c.arc(r() * w, r() * h, w * (0.003 + r() * 0.007), 0, PI * 2);
      c.fill();
    }
  }),
  sakura: S('櫻花', 'scene', '#ffd9e4', '#ff9db6', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h, tint(a, 0.35), a));
    const r = rng(13);
    c.strokeStyle = '#8a5f56';
    c.lineCap = 'round';
    for (const [x0, y0, x1, y1, t] of [
      [-0.02, 0.1, 0.42, 0.2, 0.022],
      [0.2, 0.15, 0.34, 0.04, 0.012],
      [1.02, 0.02, 0.66, 0.16, 0.018],
    ] as const) {
      c.lineWidth = w * t;
      c.beginPath();
      c.moveTo(x0 * w, y0 * h);
      c.quadraticCurveTo(((x0 + x1) / 2) * w, (y0 + 0.03) * h, x1 * w, y1 * h);
      c.stroke();
      for (let i = 0; i < 16; i++) {
        const k = r();
        flower(
          c,
          (x0 + (x1 - x0) * k + (r() - 0.5) * 0.09) * w,
          (y0 + (y1 - y0) * k + (r() - 0.5) * 0.09) * h,
          w * (0.02 + r() * 0.014),
          i % 2 ? b : tint(b, 0.45),
          '#fff3c0',
        );
      }
    }
    c.fillStyle = b;
    for (let i = 0; i < 34; i++) {
      c.save();
      c.translate(r() * w, r() * h);
      c.rotate(r() * 6);
      c.globalAlpha = 0.5 + r() * 0.4;
      c.beginPath();
      c.ellipse(0, 0, w * 0.011, w * 0.006, 0, 0, PI * 2);
      c.fill();
      c.restore();
    }
  }),
  bedroom: S('房間', 'scene', '#f9e2d2', '#c99b72', (c, w, h, a, b) => {
    room(c, w, h, a, b, 0.75);
    c.fillStyle = 'rgba(255,255,255,.45)';
    for (let i = 0; i < 14; i += 2) c.fillRect((i / 14) * w, 0, w / 14, h * 0.75);
    c.fillStyle = '#fff';
    c.fillRect(w * 0.66, h * 0.1, w * 0.26, h * 0.32);
    c.fillStyle = '#a9dcf7';
    c.fillRect(w * 0.68, h * 0.115, w * 0.105, h * 0.29);
    c.fillRect(w * 0.795, h * 0.115, w * 0.105, h * 0.29);
    c.fillStyle = '#f4a9b4';
    for (const x of [0.62, 0.9]) {
      c.beginPath();
      c.moveTo(x * w, h * 0.08);
      c.lineTo((x + 0.075) * w, h * 0.08);
      c.quadraticCurveTo((x + 0.05) * w, h * 0.28, (x + 0.075) * w, h * 0.46);
      c.lineTo((x - 0.005) * w, h * 0.46);
      c.fill();
    }
    c.fillStyle = '#fff';
    for (const [x, y, s] of [
      [0.1, 0.14, 0.12],
      [0.28, 0.22, 0.09],
    ] as const) {
      c.fillStyle = '#fff';
      c.fillRect(x * w, y * h, s * w, s * w * 1.15);
      c.fillStyle = '#9ad0c0';
      c.fillRect((x + 0.012) * w, y * h + 0.012 * w, (s - 0.024) * w, s * w * 1.15 - 0.024 * w);
      c.fillStyle = '#ffd45e';
      heart(c, (x + s / 2) * w, y * h + s * w * 0.55, s * w * 0.18);
      c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.beginPath();
    c.ellipse(w / 2, h * 0.93, w * 0.42, h * 0.075, 0, 0, PI * 2);
    c.fill();
  }),
  party: S('生日派對', 'scene', '#fff0d6', '#ff9fb4', (c, w, h, a, b) => {
    room(c, w, h, a, tint(a, -0.16), 0.78);
    const colors = [b, '#8fc4f5', '#ffd45e', '#9ad8a6', '#c7a8f0'];
    for (const [y, d] of [
      [0.03, 0.1],
      [0.1, 0.08],
    ] as const)
      for (let i = 0; i < 11; i++) {
        const u = (i + 0.5) / 11;
        const yy = (y + d * (1 - (2 * u - 1) ** 2)) * h;
        c.fillStyle = colors[(i + (y > 0.05 ? 2 : 0)) % 5] as string;
        c.beginPath();
        c.moveTo((u - 0.038) * w, yy);
        c.lineTo((u + 0.038) * w, yy);
        c.lineTo(u * w, yy + w * 0.075);
        c.fill();
      }
    for (const [i, [x, y]] of (
      [
        [0.08, 0.36],
        [0.17, 0.27],
        [0.92, 0.34],
        [0.83, 0.25],
        [0.95, 0.48],
        [0.04, 0.5],
      ] as const
    ).entries()) {
      c.strokeStyle = 'rgba(120,90,80,.45)';
      c.lineWidth = w * 0.003;
      c.beginPath();
      c.moveTo(x * w, y * h);
      c.quadraticCurveTo(x * w + w * 0.02, (y + 0.15) * h, x * w, (y + 0.36) * h);
      c.stroke();
      c.fillStyle = colors[i % 5] as string;
      c.beginPath();
      c.ellipse(x * w, y * h, w * 0.055, w * 0.066, 0, 0, PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)';
      c.beginPath();
      c.ellipse(x * w - w * 0.02, y * h - w * 0.025, w * 0.011, w * 0.018, 0.5, 0, PI * 2);
      c.fill();
    }
  }),
  xmas: S('聖誕夜', 'scene', '#7f2f36', '#3f6b4c', (c, w, h, a, b) => {
    room(c, w, h, a, tint(a, -0.35), 0.78);
    const x = w * 0.83;
    for (let k = 0; k < 4; k++) {
      c.fillStyle = tint(b, k % 2 ? 0.08 : 0);
      c.beginPath();
      c.moveTo(x, h * (0.12 + k * 0.13));
      c.lineTo(x + w * (0.11 + k * 0.045), h * (0.32 + k * 0.15));
      c.lineTo(x - w * (0.11 + k * 0.045), h * (0.32 + k * 0.15));
      c.fill();
    }
    c.fillStyle = '#ffd45e';
    star(c, x, h * 0.11, w * 0.045);
    c.fill();
    const r = rng(4);
    for (let i = 0; i < 26; i++) {
      const y = 0.22 + r() * 0.5;
      const q = (y - 0.12) * 0.36;
      c.fillStyle = ['#ffd45e', '#ff8f8f', '#8fc4f5', '#fff'][i % 4] as string;
      c.beginPath();
      c.arc(x + (r() - 0.5) * 2 * q * w, y * h, w * 0.011, 0, PI * 2);
      c.fill();
    }
    for (let i = 0; i < 15; i++) {
      const u = i / 14;
      const y = (0.05 + 0.07 * Math.abs(sin(u * PI * 3))) * h;
      const col = ['#ffe08a', '#ff9f9f', '#a8dcff', '#b9f0b0'][i % 4] as string;
      glow(c, u * w, y, w * 0.05, col, 0.8);
      c.fillStyle = col;
      c.beginPath();
      c.arc(u * w, y, w * 0.009, 0, PI * 2);
      c.fill();
    }
  }),
  halloween: S('萬聖夜', 'scene', '#4a3470', '#f0913d', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h * 0.9, tint(a, -0.3), a, b));
    c.fillStyle = '#ffe9b0';
    c.beginPath();
    c.arc(w * 0.2, h * 0.2, w * 0.1, 0, PI * 2);
    c.fill();
    c.fillStyle = tint(a, -0.62);
    for (const [x, y, s] of [
      [0.72, 0.16, 0.05],
      [0.86, 0.26, 0.035],
      [0.4, 0.1, 0.035],
    ] as const) {
      c.beginPath();
      c.moveTo(x * w, (y + 0.01) * h);
      c.quadraticCurveTo((x - s) * w, (y - 0.03) * h, (x - s * 1.7) * w, (y + 0.01) * h);
      c.quadraticCurveTo((x - s * 0.8) * w, y * h, x * w, (y + 0.03) * h);
      c.quadraticCurveTo((x + s * 0.8) * w, y * h, (x + s * 1.7) * w, (y + 0.01) * h);
      c.quadraticCurveTo((x + s) * w, (y - 0.03) * h, x * w, (y + 0.01) * h);
      c.fill();
    }
    c.fillRect(0, h * 0.78, w, h);
    c.beginPath();
    c.moveTo(w * 0.72, h * 0.8);
    for (const [x, y] of [
      [0.72, 0.52],
      [0.7, 0.52],
      [0.775, 0.4],
      [0.84, 0.52],
      [0.84, 0.44],
      [0.91, 0.32],
      [0.98, 0.44],
      [0.98, 0.8],
    ] as const)
      c.lineTo(x * w, y * h);
    c.fill();
    c.fillStyle = '#ffd45e';
    for (const [x, y] of [
      [0.765, 0.56],
      [0.9, 0.5],
      [0.9, 0.64],
    ] as const)
      c.fillRect(x * w, y * h, w * 0.03, h * 0.05);
  }),
  library: S('舊書房', 'scene', '#6b4a36', '#8b5e3c', (c, w, h, a, b) => {
    room(c, w, h, a, tint(b, -0.2), 0.8);
    const r = rng(21);
    const colors = ['#b5524a', '#4f7a6a', '#d0a24c', '#5a6b9c', '#8a5a7a', '#c9b48a', '#3f5a4a'];
    for (let j = 0; j < 4; j++) {
      const y0 = (0.02 + j * 0.195) * h;
      c.fillStyle = tint(a, -0.42);
      c.fillRect(w * 0.02, y0, w * 0.96, h * 0.175);
      let x = w * 0.03;
      while (x < w * 0.95) {
        const t = w * (0.018 + r() * 0.022);
        const q = h * (0.1 + r() * 0.055);
        if (r() < 0.07) x += t * 1.4;
        c.fillStyle = tint(colors[Math.floor(r() * 7)] as string, -0.12);
        c.fillRect(x, y0 + h * 0.175 - q, t * 0.92, q);
        c.fillStyle = 'rgba(255,230,170,.4)';
        c.fillRect(x, y0 + h * 0.175 - q * 0.82, t * 0.92, q * 0.05);
        x += t;
      }
      c.fillStyle = tint(b, 0.05);
      c.fillRect(0, y0 + h * 0.175, w, h * 0.02);
    }
    glow(c, w * 0.5, h * 0.3, w * 0.7, 'rgba(255,196,110,.55)', 0.7);
  }),
  castle: S('古堡大廳', 'scene', '#5c6480', '#3f4560', (c, w, h, a, b) => {
    room(c, w, h, a, b, 0.78);
    c.strokeStyle = 'rgba(20,24,44,.22)';
    c.lineWidth = w * 0.004;
    const s = h * 0.078;
    for (let j = 0; j < 10; j++)
      for (let i = -1; i < 8; i++) c.strokeRect((i + (j % 2) / 2) * s * 1.9, j * s, s * 1.9, s);
    for (const x of [0.16, 0.84]) {
      c.fillStyle = '#26305a';
      c.beginPath();
      c.moveTo((x - 0.075) * w, h * 0.5);
      c.lineTo((x - 0.075) * w, h * 0.22);
      c.quadraticCurveTo((x - 0.07) * w, h * 0.11, x * w, h * 0.08);
      c.quadraticCurveTo((x + 0.07) * w, h * 0.11, (x + 0.075) * w, h * 0.22);
      c.lineTo((x + 0.075) * w, h * 0.5);
      c.fill();
      const g = ['#e2574c', '#ffd45e', '#5fb0e8', '#8fd08a'];
      for (let k = 0; k < 8; k++) {
        c.fillStyle = g[(k * 3 + (x > 0.5 ? 1 : 0)) % 4] as string;
        c.globalAlpha = 0.75;
        c.fillRect(
          (x - 0.062 + (k % 2) * 0.066) * w,
          h * (0.2 + Math.floor(k / 2) * 0.073),
          w * 0.057,
          h * 0.064,
        );
      }
      c.globalAlpha = 1;
    }
    c.fillStyle = '#a3313d';
    c.fillRect(w * 0.42, 0, w * 0.16, h * 0.46);
    c.beginPath();
    c.moveTo(w * 0.42, h * 0.459);
    c.lineTo(w * 0.5, h * 0.53);
    c.lineTo(w * 0.58, h * 0.459);
    c.fill();
    c.fillStyle = '#f0c65a';
    star(c, w * 0.5, h * 0.26, w * 0.05);
    c.fill();
    c.fillStyle = 'rgba(163,49,61,.75)';
    c.beginPath();
    c.moveTo(w * 0.34, h * 0.78);
    c.lineTo(w * 0.66, h * 0.78);
    c.lineTo(w * 0.84, h);
    c.lineTo(w * 0.16, h);
    c.fill();
  }),
  stage: S('舞台', 'scene', '#3a2a6b', '#ff7fb5', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h, tint(a, -0.35), a));
    for (const [x, t, col] of [
      [0.12, 0.22, b],
      [0.5, 0, '#fff3c0'],
      [0.88, -0.22, '#7fd0ff'],
    ] as const) {
      const g = c.createLinearGradient(0, 0, 0, h * 0.9);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = 0.5;
      c.fillStyle = g;
      c.beginPath();
      c.moveTo((x - 0.02) * w, 0);
      c.lineTo((x + 0.02) * w, 0);
      c.lineTo((x + t + 0.2) * w, h * 0.9);
      c.lineTo((x + t - 0.2) * w, h * 0.9);
      c.fill();
      c.globalAlpha = 1;
    }
    c.fillStyle = tint(a, 0.16);
    c.fillRect(0, h * 0.82, w, h);
    for (let i = 0; i < 9; i++) {
      glow(c, ((i + 0.5) / 9) * w, h * 0.835, w * 0.05, '#fff0b0', 0.9);
      c.fillStyle = '#fff6d6';
      c.beginPath();
      c.arc(((i + 0.5) / 9) * w, h * 0.835, w * 0.011, 0, PI * 2);
      c.fill();
    }
  }),
  neon: S('霓虹街', 'scene', '#241c44', '#ff5fa8', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h, a, tint(a, 0.1)));
    const line = (col: string, t: number, path: () => void) => {
      c.strokeStyle = col;
      c.lineWidth = w * t;
      c.shadowColor = col;
      c.shadowBlur = w * 0.045;
      c.beginPath();
      path();
      c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = '#fff';
      c.lineWidth = w * t * 0.35;
      c.stroke();
    };
    line(b, 0.014, () => c.rect(w * 0.06, h * 0.07, w * 0.88, h * 0.6));
    line('#5fe0ff', 0.012, () => {
      c.moveTo(w * 0.12, h * 0.36);
      c.lineTo(w * 0.2, h * 0.2);
      c.lineTo(w * 0.17, h * 0.33);
      c.lineTo(w * 0.24, h * 0.31);
      c.lineTo(w * 0.15, h * 0.5);
      c.lineTo(w * 0.18, h * 0.37);
      c.closePath();
    });
    heart(c, w * 0.83, h * 0.24, w * 0.055);
    c.shadowColor = '#ffe06b';
    c.shadowBlur = w * 0.045;
    c.strokeStyle = '#ffe06b';
    c.lineWidth = w * 0.013;
    c.stroke();
    c.shadowBlur = 0;
    c.fillStyle = tint(a, -0.35);
    c.fillRect(0, h * 0.8, w, h);
    const g = c.createLinearGradient(0, h * 0.8, 0, h);
    g.addColorStop(0, b);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = 0.35;
    c.fillStyle = g;
    c.fillRect(0, h * 0.8, w, h);
    c.globalAlpha = 1;
  }),
  cafe: S('咖啡店', 'scene', '#f3e6d3', '#a8765a', (c, w, h, a, b) => {
    room(c, w, h, a, b, 0.78);
    c.fillStyle = tint(b, -0.25);
    c.fillRect(0, h * 0.52, w, h * 0.26);
    c.fillStyle = tint(b, 0.1);
    c.fillRect(0, h * 0.5, w, h * 0.03);
    c.fillStyle = '#4f5a50';
    c.fillRect(w * 0.08, h * 0.08, w * 0.36, h * 0.3);
    c.strokeStyle = '#f3e6d3';
    c.lineWidth = w * 0.005;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(w * 0.12, h * (0.14 + i * 0.048));
      c.lineTo(w * (0.28 + (i % 3) * 0.04), h * (0.14 + i * 0.048));
      c.stroke();
    }
    for (const x of [0.6, 0.76, 0.92]) {
      c.strokeStyle = '#5a4438';
      c.lineWidth = w * 0.006;
      c.beginPath();
      c.moveTo(x * w, 0);
      c.lineTo(x * w, h * 0.13);
      c.stroke();
      glow(c, x * w, h * 0.19, w * 0.13, '#ffe2a0', 0.8);
      c.fillStyle = '#d9a04c';
      c.beginPath();
      c.arc(x * w, h * 0.185, w * 0.052, PI, 0);
      c.fill();
    }
  }),
  onsen: S('溫泉', 'scene', '#cfe6d8', '#8fc7d8', (c, w, h, a, b) => {
    fill(c, w, h, down(c, h, tint(a, 0.3), a));
    const r = rng(31);
    for (let i = 0; i < 9; i++) {
      const x = (i / 9 + 0.03) * w;
      c.fillStyle = tint('#7fae7f', (r() - 0.5) * 0.3);
      c.fillRect(x, 0, w * 0.022, h * 0.62);
      c.fillStyle = 'rgba(60,90,60,.3)';
      for (let k = 0; k < 6; k++)
        c.fillRect(x, h * (0.04 + k * 0.1 + r() * 0.02), w * 0.022, h * 0.005);
    }
    c.fillStyle = '#8c8f98';
    for (let i = 0; i < 9; i++) {
      c.fillStyle = tint('#8c8f98', (r() - 0.5) * 0.3);
      c.beginPath();
      c.ellipse((i / 8) * w, h * 0.66, w * 0.085, h * (0.04 + r() * 0.03), 0, 0, PI * 2);
      c.fill();
    }
    c.fillStyle = b;
    c.fillRect(0, h * 0.68, w, h);
    c.strokeStyle = 'rgba(255,255,255,.6)';
    c.lineWidth = h * 0.005;
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      c.ellipse(w * (0.2 + r() * 0.6), h * (0.75 + j * 0.05), w * 0.1, h * 0.008, 0, 0, PI * 2);
      c.stroke();
    }
    for (let i = 0; i < 10; i++)
      glow(c, r() * w, h * (0.35 + r() * 0.35), w * 0.18, 'rgba(255,255,255,.9)', 0.45);
  }),
} as const satisfies Record<string, Scene>;
export type BackId = keyof typeof BACK_LIST;
export const BACKS = Object.keys(BACK_LIST) as BackId[];

export type Picture = CanvasImageSource & { width: number; height: number };
export function drawBack(c: Ctx, w: number, h: number, back: Back, image: Picture | null): void {
  if (back.id === 'image' && image) {
    const k = max(w / image.width, h / image.height);
    const [iw, ih] = [image.width * k, image.height * k];
    const blur = (back.blur * min(w, h)) / 100;
    const g = blur * 2;
    const at = [(w - iw) / 2 - g, (h - ih) / 2 - g, iw + g * 2, ih + g * 2] as const;
    if (blur < 1) c.drawImage(image, ...at);
    else if ('filter' in c) {
      c.filter = `blur(${blur}px)`;
      c.drawImage(image, ...at);
      c.filter = 'none';
    } else {
      /* Safari 沒有 filter：縮小再放大 */
      const small = document.createElement('canvas');
      small.width = max(2, Math.round((at[2] / blur) * 0.8));
      small.height = max(2, Math.round((at[3] / blur) * 0.8));
      const s = small.getContext('2d');
      if (!s) return;
      s.imageSmoothingQuality = 'high';
      s.drawImage(image, 0, 0, small.width, small.height);
      (c as Ctx).imageSmoothingQuality = 'high';
      (c as Ctx).drawImage(small, ...at);
    }
    return;
  }
  const s = (BACK_LIST as Record<string, Scene>)[back.id] ?? BACK_LIST.plain;
  c.save();
  s.draw(c, w, h, back.a, back.b);
  c.restore();
}

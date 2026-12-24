/**
 * 內建的地圖底：沒有準備圖也能馬上開始。程式畫的（雜訊、色塊），每次畫出來都一樣，所以只傳名字、不用傳圖。
 */
const W = 1440;
const H = 960;
type Rgb = readonly [number, number, number];

interface Ground {
  label: string;
  paint: (g: CanvasRenderingContext2D, r: () => number) => void;
}

function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 平滑的雜訊（好幾層大小的格點內插）：照 0～1 的值在兩個顏色之間變化 */
function noise(
  g: CanvasRenderingContext2D,
  r: () => number,
  low: Rgb,
  high: Rgb,
  { size = 6, layers = 5, sharp = 1, grain = 0.05 } = {},
): void {
  const w = W / 3;
  const h = H / 3;
  const field = new Float32Array(w * h);
  let sum = 0;
  for (let k = 0; k < layers; k++) {
    const n = size * 2 ** k;
    const cols = n + 2;
    const rows = Math.ceil((n * h) / w) + 2;
    const grid = Float32Array.from({ length: cols * rows }, r);
    const amp = 0.55 ** k;
    sum += amp;
    for (let y = 0; y < h; y++) {
      const fy = (y / w) * n;
      const iy = Math.floor(fy);
      const ty = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
      for (let x = 0; x < w; x++) {
        const fx = (x / w) * n;
        const ix = Math.floor(fx);
        const tx = (fx - ix) ** 2 * (3 - 2 * (fx - ix));
        const at = iy * cols + ix;
        const a = grid[at]! + (grid[at + 1]! - grid[at]!) * tx;
        const b = grid[at + cols]! + (grid[at + cols + 1]! - grid[at + cols]!) * tx;
        field[y * w + x]! += (a + (b - a) * ty) * amp;
      }
    }
  }
  const img = g.createImageData(w, h);
  for (let i = 0; i < field.length; i++) {
    let t = field[i]! / sum;
    t = Math.min(1, Math.max(0, (t - 0.5) * 2.2 * sharp + 0.5));
    const n = 1 + (r() - 0.5) * 2 * grain;
    for (let c = 0; c < 3; c++) img.data[i * 4 + c] = (low[c]! + (high[c]! - low[c]!) * t) * n;
    img.data[i * 4 + 3] = 255;
  }
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  small.getContext('2d')!.putImageData(img, 0, 0);
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, 0, 0, W, H);
}
const spots = (
  _g: CanvasRenderingContext2D,
  r: () => number,
  count: number,
  draw: (x: number, y: number, r: () => number) => void,
) => {
  for (let i = 0; i < count; i++) draw(r() * W, r() * H, r);
};
function blob(g: CanvasRenderingContext2D, x: number, y: number, size: number, r: () => number) {
  g.beginPath();
  for (let i = 0; i <= 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const d = size * (0.78 + (i === 9 ? 0.2 : r() * 0.35));
    if (i === 0) g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    else
      g.quadraticCurveTo(
        x + Math.cos(a - 0.35) * d * 1.12,
        y + Math.sin(a - 0.35) * d * 1.12,
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
      );
  }
  g.closePath();
  g.fill();
}
/** 石板：一塊一塊深淺不同，縫是暗的 */
function slabs(
  g: CanvasRenderingContext2D,
  r: () => number,
  cell: number,
  dark: string,
  tone: Rgb,
) {
  g.fillStyle = dark;
  g.globalAlpha = 0.85;
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
  for (let y = 0; y < H; y += cell)
    for (let x = 0; x < W; ) {
      const w = cell * (r() < 0.25 ? 2 : 1);
      const l = 0.78 + r() * 0.4;
      g.fillStyle = `rgb(${tone.map((c) => Math.min(255, c * l)).join(' ')} / .82)`;
      g.beginPath();
      g.roundRect(x + 2, y + 2, w - 4, cell - 4, 5);
      g.fill();
      g.strokeStyle = 'rgb(255 255 255 / .09)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + 5, y + 4);
      g.lineTo(x + w - 5, y + 4);
      g.stroke();
      if (r() < 0.14) {
        g.strokeStyle = 'rgb(0 0 0 / .3)';
        g.lineWidth = 1.5;
        g.beginPath();
        let cx = x + r() * w;
        let cy = y + 4;
        g.moveTo(cx, cy);
        for (let i = 0; i < 5; i++) {
          cx += (r() - 0.5) * cell * 0.4;
          cy += cell / 6;
          g.lineTo(Math.min(x + w - 4, Math.max(x + 4, cx)), cy);
        }
        g.stroke();
      }
      x += w;
    }
}

export const GROUNDS: Record<string, Ground> = {
  meadow: {
    label: '草地',
    paint: (g, r) => {
      noise(g, r, [74, 118, 52], [140, 178, 82], { size: 5, sharp: 0.9 });
      spots(g, r, 5200, (x, y) => {
        g.strokeStyle = r() < 0.5 ? 'rgb(58 98 40 / .45)' : 'rgb(196 218 128 / .4)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + r() * 3, y - 5, x + (r() - 0.5) * 8, y - 6 - r() * 6);
        g.stroke();
      });
      spots(g, r, 170, (x, y) => {
        g.fillStyle = ['#fff7d6', '#f6c9d4', '#f8e27a', '#dfe7ff'][Math.floor(r() * 4)]!;
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.arc(x + Math.cos(i * 1.257) * 2.6, y + Math.sin(i * 1.257) * 2.6, 1.8, 0, 7);
          g.fill();
        }
      });
    },
  },
  forest: {
    label: '林間小路',
    paint: (g, r) => {
      noise(g, r, [62, 98, 48], [118, 152, 72], { size: 6 });
      const path = (width: number, color: string) => {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-60, H * 0.72);
        g.bezierCurveTo(W * 0.3, H * 0.86, W * 0.42, H * 0.3, W * 0.66, H * 0.44);
        g.bezierCurveTo(W * 0.8, H * 0.52, W * 0.86, H * 0.24, W + 60, H * 0.2);
        g.stroke();
      };
      path(150, 'rgb(94 82 48 / .35)');
      path(124, '#a98a5a');
      path(92, '#bd9d6a');
      spots(g, r, 900, (x, y) => {
        g.fillStyle = `rgb(70 50 24 / ${r() * 0.18})`;
        g.beginPath();
        g.arc(x, y, 1 + r() * 2.4, 0, 7);
        g.fill();
      });
      const tree = (x: number, y: number, s: number) => {
        g.fillStyle = 'rgb(16 34 18 / .38)';
        blob(g, x + s * 0.18, y + s * 0.24, s, r);
        for (const [d, c] of [
          [1, '#2f5a30'],
          [0.8, '#3f7238'],
          [0.52, '#568b42'],
          [0.28, '#76a852'],
        ] as const) {
          g.fillStyle = c;
          blob(g, x - s * (1 - d) * 0.22, y - s * (1 - d) * 0.28, s * d, r);
        }
      };
      const near = (x: number, y: number) => {
        const t = x / W;
        const mid =
          t < 0.4 ? 0.74 - t * 0.35 : t < 0.7 ? 0.5 - (t - 0.4) * 0.3 : 0.46 - (t - 0.7) * 0.9;
        return Math.abs(y / H - mid) < 0.2;
      };
      for (let i = 0; i < 100; i++) {
        const x = r() * W;
        const y = (i / 100) * H * 1.05;
        if (!near(x, y)) tree(x, y, 34 + r() * 40);
      }
    },
  },
  dungeon: {
    label: '石板地',
    paint: (g, r) => {
      noise(g, r, [66, 68, 74], [104, 104, 108]);
      slabs(g, r, 60, '#26272c', [112, 112, 116]);
    },
  },
  temple: {
    label: '白石神殿',
    paint: (g, r) => {
      noise(g, r, [186, 180, 166], [232, 226, 212]);
      slabs(g, r, 120, '#8d8574', [216, 209, 194]);
    },
  },
  wood: {
    label: '木地板',
    paint: (g, r) => {
      const h = 40;
      for (let y = 0; y < H; y += h)
        for (let x = -r() * 300; x < W; ) {
          const w = 240 + r() * 260;
          const l = 0.82 + r() * 0.32;
          g.fillStyle = `rgb(${150 * l} ${104 * l} ${64 * l})`;
          g.fillRect(x, y, w, h);
          g.strokeStyle = 'rgb(66 38 18 / .22)';
          g.lineWidth = 1.2;
          for (let k = 0; k < 6; k++) {
            const at = y + 4 + r() * (h - 8);
            g.beginPath();
            g.moveTo(x, at);
            g.bezierCurveTo(
              x + w * 0.3,
              at + (r() - 0.5) * 8,
              x + w * 0.7,
              at + (r() - 0.5) * 8,
              x + w,
              at,
            );
            g.stroke();
          }
          g.fillStyle = 'rgb(38 20 8 / .6)';
          g.fillRect(x, y, 2, h);
          g.fillRect(x, y + h - 2, w, 2);
          x += w;
        }
    },
  },
  desert: {
    label: '沙漠',
    paint: (g, r) => {
      noise(g, r, [204, 168, 108], [236, 208, 150], { size: 3 });
      g.lineWidth = 2;
      for (let i = 0; i < 90; i++) {
        const y = i * 12 + r() * 6;
        g.strokeStyle = `rgb(150 112 60 / ${0.08 + r() * 0.12})`;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= W; x += 60) g.lineTo(x, y + Math.sin(x / 130 + i * 0.35) * 14);
        g.stroke();
      }
    },
  },
  snow: {
    label: '雪地',
    paint: (g, r) => {
      noise(g, r, [204, 218, 234], [250, 252, 255], { size: 4, grain: 0.015 });
      spots(g, r, 60, (x, y) => {
        g.fillStyle = 'rgb(150 172 202 / .28)';
        blob(g, x + 3, y + 5, 10 + r() * 16, r);
        g.fillStyle = '#fbfdff';
        blob(g, x, y, 9 + r() * 14, r);
      });
    },
  },
  sea: {
    label: '海面',
    paint: (g, r) => {
      noise(g, r, [22, 78, 118], [54, 138, 168], { size: 5, grain: 0.02 });
      spots(g, r, 520, (x, y) => {
        g.strokeStyle = `rgb(214 240 246 / ${0.12 + r() * 0.3})`;
        g.lineWidth = 1 + r() * 1.6;
        g.beginPath();
        g.moveTo(x - 16, y);
        g.quadraticCurveTo(x - 6, y - 6 - r() * 4, x, y);
        g.quadraticCurveTo(x + 8, y - 5, x + 18, y + 1);
        g.stroke();
      });
    },
  },
  cave: {
    label: '洞窟',
    paint: (g, r) => {
      noise(g, r, [46, 40, 38], [112, 96, 82], { size: 7, sharp: 1.3 });
      spots(g, r, 260, (x, y) => {
        const s = 4 + r() * 14;
        g.fillStyle = 'rgb(0 0 0 / .4)';
        blob(g, x + 2, y + 3, s, r);
        g.fillStyle = `rgb(${110 + r() * 40} ${96 + r() * 34} ${82 + r() * 30})`;
        blob(g, x, y, s * 0.9, r);
      });
    },
  },
  parchment: {
    label: '羊皮紙',
    paint: (g, r) => {
      noise(g, r, [206, 180, 134], [238, 220, 182], { size: 4 });
      const edge = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.62);
      edge.addColorStop(0, 'rgb(120 82 36 / 0)');
      edge.addColorStop(1, 'rgb(96 60 22 / .5)');
      g.fillStyle = edge;
      g.fillRect(0, 0, W, H);
    },
  },
  night: {
    label: '夜空',
    paint: (g, r) => {
      noise(g, r, [12, 14, 34], [48, 44, 92], { size: 3, grain: 0.02 });
      spots(g, r, 700, (x, y) => {
        g.fillStyle = `rgb(255 255 255 / ${0.2 + r() * 0.8})`;
        g.beginPath();
        g.arc(x, y, 0.5 + r() ** 5 * 3, 0, 7);
        g.fill();
      });
    },
  },
};

const made = new Map<string, Promise<string>>();
export function mapUrl(ref: string): Promise<string> {
  const id = ref.slice(4);
  const ground = Object.hasOwn(GROUNDS, id) ? GROUNDS[id] : undefined;
  if (!ground) return Promise.resolve('');
  let p = made.get(id);
  if (!p) {
    p = new Promise((resolve) => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      ground.paint(c.getContext('2d')!, random(id.length * 7919 + id.charCodeAt(0) * 104729));
      c.toBlob((b) => resolve(b ? URL.createObjectURL(b) : ''), 'image/jpeg', 0.9);
    });
    made.set(id, p);
  }
  return p;
}

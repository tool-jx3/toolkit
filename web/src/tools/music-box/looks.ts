/** 盒子的材質、金屬、布料，和用畫布畫的木紋、蓋子裡面的圖。 */
import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { createRandom, type Random } from '@/core/timeline/random';
import { mix as mixHex } from '@/core/vector/kit';
import type { LidId, MetalId, WoodId } from './model';

export type Ctx = CanvasRenderingContext2D;
export function sheet(w: number, h: number, draw: (g: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
  draw(g);
  return c;
}
export function textureOf(c: HTMLCanvasElement, repeat = 0): Texture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(repeat, repeat);
  }
  return t;
}

/* ---------- 木紋 ---------- */

/** 可以上下左右接起來的木紋 */
function grain(g: Ctx, light: string, dark: string, r: Random, strong = 1) {
  const S = 512;
  g.fillStyle = light;
  g.fillRect(0, 0, S, S);
  const wave = (y: number, x: number, k: number) =>
    y + Math.sin((x / S) * Math.PI * 2 + k) * 7 + Math.sin((x / S) * Math.PI * 4 + k * 2.3) * 3;
  for (let i = 0; i < 150; i++) {
    const y = r.range(0, S);
    const k = r.range(0, 6.28);
    g.strokeStyle = mixHex(light, dark, r.range(0.25, 1));
    g.globalAlpha = r.range(0.06, 0.3) * strong;
    g.lineWidth = r.range(0.6, 5);
    for (const off of [-S, 0, S]) {
      g.beginPath();
      for (let x = 0; x <= S; x += 16) g.lineTo(x, wave(y + off, x, k));
      g.stroke();
    }
  }
  g.globalAlpha = 0.2 * strong;
  g.fillStyle = dark;
  for (let i = 0; i < 700; i++) g.fillRect(r.range(0, S), r.range(0, S), r.range(3, 16), 0.8);
  g.globalAlpha = 1;
}
interface Wood {
  light: string;
  dark?: string;
  rough: number;
  coat: number;
  metal?: number;
  kind: 'grain' | 'paint' | 'stars' | 'char' | 'glass' | 'hammer';
  /** 蓋子與正面的描金 */
  lines: string | null;
}
export const WOOD: Record<WoodId, Wood> = {
  walnut: {
    light: '#7a4b2c',
    dark: '#331a0d',
    rough: 0.42,
    coat: 0.55,
    kind: 'grain',
    lines: '#e2b867',
  },
  cherry: {
    light: '#a4532f',
    dark: '#5a2212',
    rough: 0.36,
    coat: 0.7,
    kind: 'grain',
    lines: '#f0c987',
  },
  ebony: { light: '#1b1614', rough: 0.16, coat: 1, kind: 'paint', lines: '#e8bd62' },
  white: { light: '#f4ece1', rough: 0.3, coat: 0.7, kind: 'paint', lines: '#c99a5b' },
  navy: { light: '#1a2a5c', rough: 0.24, coat: 0.9, kind: 'stars', lines: '#f0d48a' },
  red: { light: '#9c1a1e', rough: 0.2, coat: 1, kind: 'paint', lines: '#f0c260' },
  mint: { light: '#9bd2c1', rough: 0.34, coat: 0.6, metal: 0.15, kind: 'paint', lines: '#ffffff' },
  silver: { light: '#d8dbe0', rough: 0.3, coat: 0, metal: 1, kind: 'hammer', lines: '#6d7480' },
  glass: { light: '#e8f4f6', rough: 0.06, coat: 1, kind: 'glass', lines: null },
  burnt: {
    light: '#40342c',
    dark: '#0d0a08',
    rough: 0.92,
    coat: 0,
    kind: 'char',
    lines: '#7d6440',
  },
};
export function woodMaterial(id: WoodId): MeshPhysicalMaterial {
  const w = WOOD[id];
  const m = new MeshPhysicalMaterial({
    color: w.light,
    roughness: w.rough,
    metalness: w.metal ?? 0,
    clearcoat: w.coat,
    clearcoatRoughness: 0.18,
  });
  if (w.kind === 'glass') {
    m.transparent = true;
    m.opacity = 0.2;
    m.side = DoubleSide;
    m.depthWrite = false;
    m.envMapIntensity = 1.6;
    return m;
  }
  if (w.kind === 'paint') return m;
  const r = createRandom(`wood:${id}`);
  const c = sheet(512, 512, (g) => {
    if (w.kind === 'grain') grain(g, w.light, w.dark ?? '#000000', r);
    if (w.kind === 'char') {
      grain(g, w.light, w.dark ?? '#000000', r, 2.4);
      g.strokeStyle = '#050403';
      for (let i = 0; i < 70; i++) {
        let [x, y] = [r.range(0, 512), r.range(0, 512)];
        g.lineWidth = r.range(0.8, 3.2);
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 6; k++) {
          x += r.signed() * 34;
          y += r.signed() * 12;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    }
    if (w.kind === 'stars') {
      g.fillStyle = w.light;
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = r.next() > 0.3 ? '#f6e4ae' : '#ffffff';
        g.globalAlpha = r.range(0.3, 1);
        g.beginPath();
        g.arc(r.range(4, 508), r.range(4, 508), r.range(0.8, 2.6), 0, 7);
        g.fill();
      }
    }
    if (w.kind === 'hammer') {
      g.fillStyle = w.light;
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) {
        const [x, y, q] = [r.range(0, 512), r.range(0, 512), r.range(12, 34)];
        const f = g.createRadialGradient(x - q / 3, y - q / 3, 1, x, y, q);
        f.addColorStop(0, 'rgba(255,255,255,.5)');
        f.addColorStop(0.7, 'rgba(120,126,140,.16)');
        f.addColorStop(1, 'rgba(120,126,140,0)');
        g.fillStyle = f;
        g.fillRect(x - q, y - q, q * 2, q * 2);
      }
    }
  });
  m.color = new Color('#ffffff');
  m.map = textureOf(c, 0.34);
  return m;
}

export const METAL: Record<MetalId, { color: string; rough: number }> = {
  gold: { color: '#e3b45c', rough: 0.24 },
  silver: { color: '#dfe3e8', rough: 0.22 },
  rose: { color: '#e3a48e', rough: 0.25 },
  bronze: { color: '#8f6a43', rough: 0.42 },
};
export const metalMaterial = (id: MetalId, more = 0): MeshStandardMaterial =>
  new MeshStandardMaterial({
    color: METAL[id].color,
    metalness: 1,
    roughness: Math.min(1, METAL[id].rough + more),
  });

/* ---------- 描金 ---------- */

/** 捲草紋：一枝往外捲的線加上小葉子 */
function scroll(g: Ctx, x: number, y: number, size: number, flipX: number, flipY: number) {
  g.save();
  g.translate(x, y);
  g.scale(flipX * size, flipY * size);
  g.lineWidth = 0.035;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(0.5, -0.05, 1.1, 0.1, 1.15, 0.45);
  g.bezierCurveTo(1.15, 0.75, 0.75, 0.78, 0.72, 0.52);
  g.bezierCurveTo(0.72, 0.38, 0.92, 0.36, 0.94, 0.5);
  g.moveTo(0.35, 0);
  g.bezierCurveTo(0.3, 0.32, 0.12, 0.5, 0.08, 0.32);
  g.moveTo(0.8, 0.1);
  g.bezierCurveTo(1.1, -0.1, 1.45, -0.02, 1.6, 0.16);
  g.stroke();
  for (const [a, b, t] of [
    [0.2, -0.08, -0.5],
    [0.55, -0.06, -0.3],
    [1.28, 0.34, 0.6],
    [1.66, 0.2, 0.3],
    [0.02, 0.24, 1.6],
  ] as const) {
    g.save();
    g.translate(a, b);
    g.rotate(t);
    g.beginPath();
    g.ellipse(0, 0, 0.11, 0.045, 0, 0, 7);
    g.fill();
    g.restore();
  }
  g.restore();
}
function star(g: Ctx, x: number, y: number, r: number, points = 8) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const q = i % 2 ? r * 0.36 : r;
    const a = (i * Math.PI) / points - Math.PI / 2;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
}
/** 正面的描金（橫的） */
export const frontLines = (color: string) =>
  sheet(1024, 256, (g) => {
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineCap = 'round';
    for (const [fx, x] of [
      [1, 560],
      [-1, 464],
    ] as const)
      for (const fy of [1, -1]) {
        scroll(g, x, 128, 120, fx, fy);
        scroll(g, x + fx * 210, 128, 80, fx, fy);
      }
    star(g, 512, 128, 40);
    g.lineWidth = 3;
    g.strokeRect(14, 14, 996, 228);
  });
/** 蓋子上面的描金（方的，照形狀裁） */
export const topLines = (color: string) =>
  sheet(1024, 1024, (g) => {
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineCap = 'round';
    g.translate(512, 512);
    star(g, 0, 0, 96, 8);
    g.lineWidth = 5;
    for (const r of [128, 140]) {
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.stroke();
    }
    for (let i = 0; i < 4; i++) {
      g.save();
      g.rotate((i * Math.PI) / 2);
      for (const f of [1, -1]) {
        g.save();
        g.rotate((f * Math.PI) / 4);
        scroll(g, 160, 0, 130, 1, f);
        g.restore();
      }
      star(g, 210, 0, 22, 4);
      g.restore();
    }
  });

/* ---------- 蓋子裡面 ---------- */

export function lidArt(o: {
  lid: LidId;
  velvet: string;
  text: string;
  font: string;
  image: ImageBitmap | null;
  /** 寬 ÷ 高 */
  ratio: number;
}): HTMLCanvasElement {
  const W = 1024;
  const H = Math.round(W / o.ratio);
  const r = createRandom(`lid:${o.lid}`);
  const gold = '#edcb86';
  return sheet(W, H, (g) => {
    const base = o.lid === 'stars' ? '#121b40' : o.lid === 'mirror' ? '#c9d6dc' : o.velvet;
    const f = g.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H * 0.55, W * 0.7);
    f.addColorStop(0, mixHex(base, '#ffffff', o.lid === 'mirror' ? 0.7 : 0.14));
    f.addColorStop(1, mixHex(base, '#000000', o.lid === 'mirror' ? 0.12 : 0.34));
    g.fillStyle = f;
    g.fillRect(0, 0, W, H);
    if (o.lid === 'velvet' || o.lid === 'roses') {
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r.next() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)';
        g.fillRect(r.range(0, W), r.range(0, H), 2, 2);
      }
    }
    if (o.lid === 'stars') {
      const pts = Array.from({ length: 260 }, () => [r.range(30, W - 30), r.range(30, H - 30)]);
      for (const [x = 0, y = 0] of pts) {
        g.globalAlpha = r.range(0.25, 1);
        g.fillStyle = r.next() > 0.3 ? '#fff6dc' : '#a9c4ff';
        g.beginPath();
        g.arc(x, y, r.range(0.8, 2.8), 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      g.strokeStyle = 'rgba(237,203,134,.75)';
      g.lineWidth = 2.5;
      for (const [cx, cy, n] of [
        [0.24, 0.32, 6],
        [0.74, 0.28, 7],
        [0.3, 0.74, 5],
        [0.76, 0.72, 6],
      ] as const) {
        const line = Array.from({ length: n }, (_, i) => [
          W * cx + (i - n / 2) * 44 + r.signed() * 16,
          H * cy + r.signed() * H * 0.09,
        ]);
        g.beginPath();
        for (const [x = 0, y = 0] of line) g.lineTo(x, y);
        g.stroke();
        g.fillStyle = gold;
        for (const [x = 0, y = 0] of line) star(g, x, y, r.range(9, 16), 4);
      }
    }
    if (o.lid === 'mirror') {
      g.fillStyle = 'rgba(255,255,255,.5)';
      for (const [a, b] of [
        [0.18, 0.09],
        [0.32, 0.03],
      ] as const) {
        g.beginPath();
        g.moveTo(W * a, 0);
        g.lineTo(W * (a + b), 0);
        g.lineTo(W * (a + b - 0.16), H);
        g.lineTo(W * (a - 0.16), H);
        g.fill();
      }
    }
    if (o.lid === 'roses') {
      const flower = (x: number, y: number, q: number, color: string) => {
        for (let k = 0; k < 5; k++) {
          const n = 7 - k;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + k * 0.7;
            const d = q * (0.72 - k * 0.16);
            g.fillStyle = mixHex(color, k % 2 ? '#ffffff' : '#5a0d22', 0.1 + 0.05 * k);
            g.beginPath();
            g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, q * 0.42, q * 0.32, a, 0, 7);
            g.fill();
          }
        }
        g.fillStyle = mixHex(color, '#3a0614', 0.45);
        g.beginPath();
        g.arc(x, y, q * 0.13, 0, 7);
        g.fill();
      };
      const leaf = (x: number, y: number, q: number, a: number) => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.fillStyle = r.pick(['#4e7a52', '#6a9466', '#3a5f46']);
        g.beginPath();
        g.ellipse(q * 0.8, 0, q * 0.8, q * 0.3, 0, 0, 7);
        g.fill();
        g.restore();
      };
      for (const [sx, sy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const) {
        const at = (dx: number, dy: number): [number, number] => [
          sx ? W - dx : dx,
          sy ? H - dy : dy,
        ];
        for (let i = 0; i < 12; i++)
          leaf(...at(r.range(60, 300), r.range(50, 190)), r.range(30, 54), r.range(0, 6.28));
        flower(...at(115, 105), 66, '#d9566f');
        flower(...at(225, 82), 46, '#f0a5ad');
        flower(...at(88, 210), 42, '#f7d3c4');
      }
    }
    if (o.lid === 'own' && o.image) {
      const k = Math.max(W / o.image.width, H / o.image.height);
      const [w, h] = [o.image.width * k, o.image.height * k];
      g.drawImage(o.image, (W - w) / 2, (H - h) / 2, w, h);
    }
    if (o.lid === 'velvet') {
      g.strokeStyle = gold;
      g.fillStyle = gold;
      g.globalAlpha = 0.85;
      const [x, y] = [W * 0.09, H * 0.13];
      for (const [cx, cy, fx, fy] of [
        [x, y, 1, 1],
        [W - x, y, -1, 1],
        [x, H - y, 1, -1],
        [W - x, H - y, -1, -1],
      ] as const)
        scroll(g, cx, cy, Math.min(150, H * 0.2), fx, fy);
      g.globalAlpha = 1;
    }
    const lines = o.text
      .split('\n')
      .slice(0, 3)
      .filter((s) => s.trim());
    if (lines.length) {
      const most = Math.max(...lines.map((s) => [...s].length), 4);
      const size = Math.min(H * 0.2, (W * 0.7) / most);
      g.font = `600 ${size}px ${o.font}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = o.lid === 'mirror' ? '#4b5a66' : gold;
      g.shadowColor = o.lid === 'mirror' ? 'rgba(255,255,255,.8)' : 'rgba(0,0,0,.55)';
      g.shadowBlur = 8;
      lines.forEach((s, i) => {
        g.fillText(s, W / 2, H * 0.5 + (i - (lines.length - 1) / 2) * size * 1.3, W * 0.8);
      });
    }
  });
}

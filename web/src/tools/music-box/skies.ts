/** 盒子後面的背景（平面的圖）與對應的燈光、桌面。 */
import { createRandom, type Random } from '@/core/timeline/random';
import { mix } from '@/core/vector/kit';
import type { Ctx } from './looks';
import type { BackId } from './model';

export interface Mood3 {
  /** 主要的光：顏色、亮度、方向（右、上、前） */
  key: string;
  power: number;
  from: readonly [number, number, number];
  /** 天光、地面反光、亮度 */
  sky: string;
  ground: string;
  fill: number;
  /** 反射用的房間：上、中、下，和燈箱的顏色、亮度 */
  room: readonly [string, string, string];
  lamp: string;
  lampPower: number;
  /** 桌面顏色；null 是沒有桌面，只有影子 */
  table: string | null;
  tableRough: number;
  /** 空中飄的東西 */
  air: 'none' | 'twinkle' | 'snow' | 'ember' | 'dust';
}
export const MOOD: Record<BackId, Mood3> = {
  night: {
    key: '#dfe6ff',
    power: 2.5,
    from: [-3, 6, 5],
    sky: '#7d8fd6',
    ground: '#2b2440',
    fill: 0.75,
    room: ['#33407a', '#2b2f58', '#120f20'],
    lamp: '#fff0d2',
    lampPower: 9,
    table: '#1d2142',
    tableRough: 0.5,
    air: 'twinkle',
  },
  snow: {
    key: '#f0f4ff',
    power: 2.4,
    from: [3, 7, 4],
    sky: '#b6c9ec',
    ground: '#6d7ea6',
    fill: 1.1,
    room: ['#5c739f', '#8397bd', '#c7d4e8'],
    lamp: '#ffe9c6',
    lampPower: 7,
    table: '#dfe8f5',
    tableRough: 0.95,
    air: 'snow',
  },
  dusk: {
    key: '#ffd3a8',
    power: 2.9,
    from: [-5, 4, 4],
    sky: '#c79ad6',
    ground: '#6b3f52',
    fill: 0.85,
    room: ['#5a4a8c', '#e08a72', '#4a2b3f'],
    lamp: '#ffdcae',
    lampPower: 9,
    table: '#5b3a4a',
    tableRough: 0.55,
    air: 'dust',
  },
  forest: {
    key: '#d8f0d2',
    power: 2.2,
    from: [2, 7, 4],
    sky: '#7fae95',
    ground: '#22372c',
    fill: 0.85,
    room: ['#4f7d68', '#29483a', '#111d17'],
    lamp: '#f0ffd8',
    lampPower: 8,
    table: '#26402f',
    tableRough: 0.95,
    air: 'ember',
  },
  room: {
    key: '#ffd9a4',
    power: 3,
    from: [4, 5, 5],
    sky: '#b98a62',
    ground: '#4b2c1c',
    fill: 0.75,
    room: ['#4e3527', '#7a5236', '#2d1b12'],
    lamp: '#ffd7a0',
    lampPower: 12,
    table: '#5a3521',
    tableRough: 0.45,
    air: 'dust',
  },
  attic: {
    key: '#c9d6e6',
    power: 2.3,
    from: [-5, 6, 1],
    sky: '#5f6b7a',
    ground: '#1c1815',
    fill: 0.42,
    room: ['#39424e', '#1f2329', '#0d0b0a'],
    lamp: '#dbe7f5',
    lampPower: 8,
    table: '#2e2620',
    tableRough: 0.9,
    air: 'dust',
  },
  plain: {
    key: '#fff6e8',
    power: 2.6,
    from: [-3, 7, 5],
    sky: '#ffffff',
    ground: '#c9bfb2',
    fill: 1.15,
    room: ['#ffffff', '#e4e0da', '#b8afa4'],
    lamp: '#ffffff',
    lampPower: 5,
    table: null,
    tableRough: 1,
    air: 'none',
  },
  clear: {
    key: '#fff6e8',
    power: 2.6,
    from: [-3, 7, 5],
    sky: '#ffffff',
    ground: '#c9bfb2',
    fill: 1.15,
    room: ['#ffffff', '#e4e0da', '#b8afa4'],
    lamp: '#ffffff',
    lampPower: 5,
    table: null,
    tableRough: 1,
    air: 'none',
  },
};

const fade = (g: Ctx, w: number, h: number, stops: readonly (readonly [number, string])[]) => {
  const f = g.createLinearGradient(0, 0, 0, h);
  for (const [at, c] of stops) f.addColorStop(at, c);
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
};
const glow = (g: Ctx, x: number, y: number, r: number, c: string, a: number) => {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, c);
  f.addColorStop(1, `${c}00`);
  g.globalAlpha = a;
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.globalAlpha = 1;
};
const hills = (g: Ctx, w: number, h: number, y: number, high: number, c: string, r: Random) => {
  const k = [r.range(0, 6), r.range(0, 6), r.range(0, 6)];
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(0, h);
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const v =
      Math.sin(u * 5 + k[0]!) * 0.5 +
      Math.sin(u * 11 + k[1]!) * 0.3 +
      Math.sin(u * 23 + k[2]!) * 0.12;
    g.lineTo(u * w, h * (y - v * high));
  }
  g.lineTo(w, h);
  g.fill();
};
const fir = (g: Ctx, x: number, y: number, s: number) => {
  g.beginPath();
  g.moveTo(x, y - s);
  for (let i = 1; i <= 5; i++) {
    const q = s * 0.09 * i;
    g.lineTo(x + q * 1.25, y - s + (s * i) / 5.4);
    g.lineTo(x + q * 0.6, y - s + (s * i) / 5.4 - s * 0.02);
  }
  g.lineTo(x + s * 0.05, y);
  g.lineTo(x - s * 0.05, y);
  for (let i = 5; i >= 1; i--) {
    const q = s * 0.09 * i;
    g.lineTo(x - q * 0.6, y - s + (s * i) / 5.4 - s * 0.02);
    g.lineTo(x - q * 1.25, y - s + (s * i) / 5.4);
  }
  g.fill();
};
const stars = (g: Ctx, w: number, h: number, n: number, low: number, r: Random) => {
  for (let i = 0; i < n; i++) {
    const [x, y] = [r.range(0, w), r.range(0, h * low)];
    const q = (r.next() ** 4 * 1.7 + 0.45) * (Math.min(w, h) / 620);
    g.globalAlpha = r.range(0.25, 0.95) * (1 - (y / (h * low)) ** 3 * 0.8);
    g.fillStyle = r.pick(['#ffffff', '#ffffff', '#ffe9c4', '#bcd0ff']);
    g.beginPath();
    g.arc(x, y, q, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
};

/** 整張背景；看得到地平線的大約在 0.62 高 */
export function paintSky(g: Ctx, w: number, h: number, id: BackId, plain: string): void {
  if (id === 'clear') return;
  const r = createRandom(`music-box:sky:${id}`);
  const s = Math.min(w, h);
  if (id === 'plain') {
    const f = g.createRadialGradient(
      w / 2,
      h * 0.45,
      s * 0.1,
      w / 2,
      h * 0.5,
      Math.max(w, h) * 0.75,
    );
    f.addColorStop(0, mix(plain, '#ffffff', 0.22));
    f.addColorStop(1, mix(plain, '#000000', 0.14));
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    return;
  }
  if (id === 'night') {
    fade(g, w, h, [
      [0, '#070b22'],
      [0.4, '#151d4a'],
      [0.68, '#3a3a78'],
      [1, '#1a1838'],
    ]);
    /* 銀河 */
    g.save();
    g.translate(w * 0.52, h * 0.24);
    g.rotate(-0.42);
    for (let i = 0; i < 60; i++)
      glow(
        g,
        r.signed() * w * 0.62,
        r.signed() * h * 0.07,
        s * r.range(0.06, 0.2),
        r.pick(['#8c9cff', '#d5b8ff', '#ffffff', '#7fb7ff']),
        0.055,
      );
    g.restore();
    stars(g, w, h, 420, 0.7, r);
    hills(g, w, h, 0.66, 0.035, '#232652', r);
    hills(g, w, h, 0.71, 0.03, '#191a3c', r);
  }
  if (id === 'snow') {
    fade(g, w, h, [
      [0, '#1c2b52'],
      [0.45, '#4b6497'],
      [0.7, '#a9bcdb'],
      [1, '#dbe6f4'],
    ]);
    stars(g, w, h, 120, 0.4, r);
    hills(g, w, h, 0.6, 0.04, '#8ba2c8', r);
    for (const [y, c, n, z] of [
      [0.66, '#5f7aa4', 26, 0.12],
      [0.71, '#3f5a84', 18, 0.2],
    ] as const) {
      g.fillStyle = c;
      for (let i = 0; i < n; i++)
        fir(
          g,
          (i + r.range(0.1, 0.9)) * (w / n),
          h * (y + r.range(0, 0.015)),
          h * z * r.range(0.65, 1.15),
        );
    }
    hills(g, w, h, 0.71, 0.014, '#e3ecf7', r);
    for (const x of [0.13, 0.86]) {
      g.fillStyle = '#33405e';
      g.fillRect(w * x - s * 0.035, h * 0.665, s * 0.07, s * 0.05);
      g.fillStyle = '#eef4fb';
      g.beginPath();
      g.moveTo(w * x - s * 0.05, h * 0.668);
      g.lineTo(w * x, h * 0.668 - s * 0.045);
      g.lineTo(w * x + s * 0.05, h * 0.668);
      g.fill();
      g.fillStyle = '#ffd98a';
      g.fillRect(w * x - s * 0.01, h * 0.665 + s * 0.013, s * 0.02, s * 0.022);
      glow(g, w * x, h * 0.665 + s * 0.02, s * 0.09, '#ffd27a', 0.45);
    }
  }
  if (id === 'dusk') {
    fade(g, w, h, [
      [0, '#3d3a7c'],
      [0.3, '#93599a'],
      [0.5, '#ee8d78'],
      [0.66, '#ffd08a'],
      [1, '#7a4a58'],
    ]);
    glow(g, w * 0.3, h * 0.6, s * 0.75, '#ffe6a8', 0.75);
    g.fillStyle = '#fff3cf';
    g.beginPath();
    g.arc(w * 0.3, h * 0.59, s * 0.05, 0, 7);
    g.fill();
    for (let i = 0; i < 11; i++) {
      const [x, y, q] = [r.range(0, w), h * r.range(0.12, 0.5), s * r.range(0.1, 0.3)];
      g.fillStyle = r.pick(['#ffb79a', '#c9789a', '#ffd9b0']);
      g.globalAlpha = 0.28;
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.ellipse(x + (k - 2) * q * 0.36, y + r.signed() * q * 0.04, q * 0.42, q * 0.055, 0, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    hills(g, w, h, 0.66, 0.03, '#a0596e', r);
    hills(g, w, h, 0.71, 0.025, '#653f56', r);
  }
  if (id === 'forest') {
    fade(g, w, h, [
      [0, '#0f221d'],
      [0.4, '#2c5546'],
      [0.66, '#7ea98a'],
      [1, '#1d3327'],
    ]);
    glow(g, w * 0.55, h * 0.42, s * 0.7, '#dcf5c2', 0.42);
    for (const [c, n, wide] of [
      ['#47705c', 16, 0.018],
      ['#2a4c3e', 11, 0.03],
      ['#132821', 7, 0.055],
    ] as const)
      for (let i = 0; i < n; i++) {
        const x = ((i + r.range(0.1, 0.9)) / n) * w;
        /* 最前面的樹靠兩邊，中間留給盒子 */
        if (wide > 0.05 && Math.abs(x / w - 0.5) < 0.3) continue;
        const q = s * wide * r.range(0.6, 1.2);
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x - q * 0.5, 0);
        g.lineTo(x + q * 0.5, 0);
        g.quadraticCurveTo(x + q * 0.55, h * 0.6, x + q * 1.1, h * 0.74);
        g.lineTo(x - q * 1.1, h * 0.74);
        g.quadraticCurveTo(x - q * 0.55, h * 0.6, x - q * 0.5, 0);
        g.fill();
      }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = r.pick(['#0e211b', '#17332a', '#1f4335']);
      g.globalAlpha = 0.85;
      g.beginPath();
      g.ellipse(r.range(0, w), h * r.range(-0.03, 0.1), s * 0.09, s * 0.04, r.signed(), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    hills(g, w, h, 0.71, 0.015, '#1b3227', r);
  }
  if (id === 'room') {
    fade(g, w, h, [
      [0, '#2a1a13'],
      [0.6, '#5b3a27'],
      [1, '#2c1a11'],
    ]);
    /* 壁紙 */
    g.fillStyle = '#ffdca8';
    g.globalAlpha = 0.05;
    const step = s * 0.12;
    for (let y = 0; y * step * 0.5 < h; y++)
      for (let x = -1; x * step < w; x++) {
        const [cx, cy] = [(x + (y % 2) / 2) * step + step / 2, y * step * 0.5];
        for (let k = 0; k < 4; k++) {
          g.beginPath();
          g.ellipse(
            cx + Math.cos(k * 1.57) * step * 0.09,
            cy + Math.sin(k * 1.57) * step * 0.09,
            step * 0.09,
            step * 0.045,
            k * 1.57,
            0,
            7,
          );
          g.fill();
        }
      }
    g.globalAlpha = 1;
    /* 遠遠的燭光，失焦 */
    for (let i = 0; i < 16; i++) {
      const [x, y] = [r.range(0, w), h * r.range(0.12, 0.6)];
      if (Math.abs(x / w - 0.5) < 0.12) continue;
      glow(
        g,
        x,
        y,
        s * r.range(0.05, 0.13),
        r.pick(['#ffc978', '#ffb05a', '#ffe2b0']),
        r.range(0.18, 0.5),
      );
    }
    glow(g, w * 0.9, h * 0.35, s * 0.8, '#ffb765', 0.35);
  }
  if (id === 'attic') {
    fade(g, w, h, [
      [0, '#0b0c0f'],
      [0.6, '#24282d'],
      [1, '#0f0d0c'],
    ]);
    /* 斜屋頂的板子 */
    g.strokeStyle = '#07080a';
    for (let i = 0; i < 22; i++) {
      g.lineWidth = s * r.range(0.002, 0.006);
      g.beginPath();
      g.moveTo((w * i) / 21 + r.signed() * 4, 0);
      g.lineTo(w * 0.5 + w * (i / 21 - 0.5) * 1.12, h * 0.72);
      g.stroke();
    }
    /* 小窗與照進來的光 */
    const [x, y, q] = [w * 0.2, h * 0.2, s * 0.13];
    glow(g, x, y, s * 0.5, '#a9c2dc', 0.4);
    g.fillStyle = '#c7d9ea';
    g.fillRect(x - q / 2, y - q * 0.65, q, q * 1.3);
    g.strokeStyle = '#14161a';
    g.lineWidth = s * 0.012;
    g.strokeRect(x - q / 2, y - q * 0.65, q, q * 1.3);
    g.lineWidth = s * 0.006;
    g.beginPath();
    g.moveTo(x, y - q * 0.65);
    g.lineTo(x, y + q * 0.65);
    g.moveTo(x - q / 2, y);
    g.lineTo(x + q / 2, y);
    g.stroke();
    const beam = g.createLinearGradient(x, y, w * 0.62, h * 0.85);
    beam.addColorStop(0, 'rgba(190,212,235,.34)');
    beam.addColorStop(1, 'rgba(190,212,235,0)');
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(x - q / 2, y - q * 0.65);
    g.lineTo(x + q / 2, y - q * 0.65);
    g.lineTo(w * 0.86, h);
    g.lineTo(w * 0.3, h);
    g.fill();
    /* 蜘蛛網 */
    g.strokeStyle = 'rgba(210,220,230,.16)';
    g.lineWidth = Math.max(0.6, s * 0.0014);
    for (let i = 0; i <= 5; i++) {
      const a = Math.PI / 2 + (i / 5) * (Math.PI / 2);
      g.beginPath();
      g.moveTo(w, 0);
      g.lineTo(w + Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42);
      g.stroke();
    }
    for (let k = 1; k <= 6; k++) {
      g.beginPath();
      for (let i = 0; i <= 20; i++) {
        const a = Math.PI / 2 + (i / 20) * (Math.PI / 2);
        const d = s * 0.068 * k * (1 - 0.08 * Math.abs(Math.sin(i * 0.785)));
        g.lineTo(w + Math.cos(a) * d, Math.sin(a) * d);
      }
      g.stroke();
    }
  }
}

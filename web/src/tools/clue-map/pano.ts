/**
 * 360 度場景（F98～F101）：等距柱狀圖（equirectangular，寬：高＝2：1）的座標換算，與內建的「地下室」。
 * 東西都不跨過圖的左右接縫（背後的正中央），熱點才框得完整。
 * 地下室是本站自己畫的：四面牆、地板、天花板各畫一張平面圖，再從房間中央往每個方向看出去取色，攤成一張全景圖。
 * 參考 mpetroff/pannellum（MIT）的投影方式；遊玩畫面的 WebGL 在 engine.ts（要能原樣放進互動 HTML）。
 */
import { makeCanvas } from '@/core/image';
import { type PctBox, round2 } from './model';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Cv = HTMLCanvasElement | OffscreenCanvas;

/** 房間：6 × 6 公尺、高 3 公尺，眼睛高 1.6 公尺，站在正中央 */
const HALF = 3;
const TOP = 1.4;
const BOTTOM = -1.6;
/** 牆的平面圖 1024 × 512 px（一公尺約 170.7 px）；地板與天花板 1024 × 1024 */
const PX = 1024 / 6;

export type Face = 'n' | 'e' | 's' | 'w' | 'floor' | 'ceil';
const FACES: readonly Face[] = ['n', 'e', 's', 'w', 'floor', 'ceil'];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 地下室裡各物件在平面圖上的位置（px）；範例的熱點用同一份 */
export const CELLAR = {
  door: { face: 'n', x: 400, y: 130, w: 210, h: 382 },
  sign: { face: 'n', x: 700, y: 150, w: 190, h: 190 },
  shelf: { face: 'e', x: 200, y: 110, w: 600, h: 402 },
  desk: { face: 's', x: 530, y: 290, w: 460, h: 222 },
  map: { face: 's', x: 600, y: 80, w: 300, h: 180 },
  window: { face: 'w', x: 380, y: 50, w: 250, h: 130 },
  chains: { face: 'w', x: 720, y: 170, w: 170, h: 230 },
  hatch: { face: 'floor', x: 640, y: 660, w: 200, h: 200 },
} as const satisfies Record<string, Rect & { face: Face }>;

/** 平面圖上的一點 → 從房間中央看過去的方向（x 右、y 上、z 前；前方＝門那面牆） */
export function facePoint(face: Face, px: number, py: number): [number, number, number] {
  const a = px / PX - HALF;
  const up = TOP - py / PX;
  switch (face) {
    case 'n':
      return [a, up, HALF];
    case 'e':
      return [HALF, up, -a];
    case 's':
      return [-a, up, -HALF];
    case 'w':
      return [-HALF, up, a];
    case 'floor':
      return [a, BOTTOM, HALF - py / PX];
    case 'ceil':
      return [a, TOP, py / PX - HALF];
  }
}

/** 方向 → 全景圖上的位置（%） */
export function dirToPct([x, y, z]: readonly [number, number, number]): { x: number; y: number } {
  return {
    x: (Math.atan2(x, z) / (Math.PI * 2) + 0.5) * 100,
    y: (0.5 - Math.atan2(y, Math.hypot(x, z)) / Math.PI) * 100,
  };
}

/** 平面圖上的範圍 → 全景圖上包住它的方框（%）；跨過圖的左右接縫時取比較大的那一半 */
export function faceBox(r: Rect & { face: Face }): PctBox {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= 8; i++)
    for (const [u, v] of [
      [i / 8, 0],
      [i / 8, 1],
      [0, i / 8],
      [1, i / 8],
    ] as const)
      pts.push(dirToPct(facePoint(r.face, r.x + r.w * u, r.y + r.h * v)));
  const xs = pts.map((p) => p.x);
  let list = pts;
  if (Math.max(...xs) - Math.min(...xs) > 50) {
    const left = pts.filter((p) => p.x < 50);
    const right = pts.filter((p) => p.x >= 50);
    list = left.length > right.length ? left : right;
  }
  const x0 = Math.min(...list.map((p) => p.x));
  const x1 = Math.max(...list.map((p) => p.x));
  const y0 = Math.min(...list.map((p) => p.y));
  const y1 = Math.max(...list.map((p) => p.y));
  return { x: round2(x0), y: round2(y0), w: round2(x1 - x0), h: round2(y1 - y0) };
}

/* ---------- 地下室 ---------- */

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

function stones(ctx: Ctx, w: number, h: number, seed: number, base: [number, number, number]) {
  const r = rng(seed);
  ctx.fillStyle = `rgb(${base.map((c) => Math.round(c * 0.45)).join(' ')})`;
  ctx.fillRect(0, 0, w, h);
  const rowH = 46;
  for (let y = 0, row = 0; y < h; y += rowH, row++)
    for (let x = -r() * 60 - (row % 2) * 40; x < w; ) {
      const bw = 70 + r() * 60;
      const k = 0.8 + r() * 0.4;
      ctx.fillStyle = `rgb(${base.map((c) => Math.round(c * k)).join(' ')})`;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, bw - 4, rowH - 4, 7);
      ctx.fill();
      ctx.fillStyle = 'rgb(255 255 255 / 0.06)';
      ctx.fillRect(x + 7, y + 4, bw - 14, 3);
      x += bw;
    }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = r() < 0.6 ? 'rgb(0 0 0 / 0.12)' : 'rgb(255 255 255 / 0.05)';
    ctx.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3);
  }
}

function planks(ctx: Ctx, r: Rect, n: number, color: string, vertical: boolean) {
  ctx.fillStyle = color;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = 'rgb(0 0 0 / 0.45)';
  for (let i = 1; i < n; i++)
    if (vertical) ctx.fillRect(r.x + (r.w * i) / n - 1.5, r.y, 3, r.h);
    else ctx.fillRect(r.x, r.y + (r.h * i) / n - 1.5, r.w, 3);
}

function eyeSign(ctx: Ctx, cx: number, cy: number, s: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.06;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.48, 0, Math.PI * 2);
  ctx.moveTo(cx - s * 0.34, cy);
  ctx.quadraticCurveTo(cx, cy - s * 0.32, cx + s * 0.34, cy);
  ctx.quadraticCurveTo(cx, cy + s * 0.32, cx - s * 0.34, cy);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.moveTo(cx + Math.cos(a) * s * 0.5, cy + Math.sin(a) * s * 0.5);
    ctx.lineTo(cx + Math.cos(a) * s * 0.62, cy + Math.sin(a) * s * 0.62);
  }
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

const WALL: [number, number, number] = [112, 104, 96];

const PAINT: Record<Face, (ctx: Ctx) => void> = {
  n(ctx) {
    stones(ctx, 1024, 512, 11, WALL);
    const d = CELLAR.door;
    ctx.fillStyle = '#2b2623';
    ctx.fillRect(d.x - 22, d.y - 22, d.w + 44, d.h + 22);
    planks(ctx, d, 5, '#6b4526', true);
    ctx.fillStyle = '#231f1d';
    for (const y of [40, 180, 320]) ctx.fillRect(d.x, d.y + y, d.w * 0.82, 16);
    ctx.fillStyle = '#c9a24a';
    ctx.beginPath();
    ctx.arc(d.x + d.w - 28, d.y + 206, 11, 0, Math.PI * 2);
    ctx.fill();
    eyeSign(ctx, CELLAR.sign.x + 95, CELLAR.sign.y + 95, 150, '#9c1f1a');
    planks(ctx, { x: 110, y: 372, w: 170, h: 140 }, 4, '#7a5a34', false);
    ctx.strokeStyle = '#3f2d18';
    ctx.lineWidth = 10;
    ctx.strokeRect(115, 377, 160, 130);
  },
  e(ctx) {
    stones(ctx, 1024, 512, 23, WALL);
    const s = CELLAR.shelf;
    ctx.fillStyle = '#2e1f12';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    const r = rng(77);
    const glass = ['#4f7a5a', '#8a6b2e', '#5a6b86', '#7d3b35', '#6d6d48'];
    for (let row = 0; row < 4; row++) {
      const y = s.y + 14 + row * 97;
      ctx.fillStyle = '#19110a';
      ctx.fillRect(s.x + 14, y, s.w - 28, 84);
      for (let x = s.x + 26; x < s.x + s.w - 60; ) {
        const w = 26 + r() * 26;
        const h = 40 + r() * 36;
        ctx.fillStyle = glass[Math.floor(r() * glass.length)] as string;
        ctx.beginPath();
        ctx.roundRect(x, y + 84 - h, w, h, 6);
        ctx.fill();
        ctx.fillStyle = '#c8b98f';
        ctx.fillRect(x + 3, y + 84 - h * 0.62, w - 6, h * 0.28);
        ctx.fillStyle = '#3c2a18';
        ctx.fillRect(x + w * 0.2, y + 84 - h - 7, w * 0.6, 9);
        x += w + 8 + r() * 16;
      }
      ctx.fillStyle = '#5b3d22';
      ctx.fillRect(s.x, y + 84, s.w, 13);
    }
  },
  s(ctx) {
    stones(ctx, 1024, 512, 37, WALL);
    const m = CELLAR.map;
    ctx.fillStyle = '#d9c79c';
    ctx.fillRect(m.x, m.y, m.w, m.h);
    ctx.strokeStyle = '#6a5531';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(m.x + 20, m.y + 120);
    ctx.bezierCurveTo(m.x + 90, m.y + 40, m.x + 180, m.y + 160, m.x + 280, m.y + 50);
    ctx.moveTo(m.x + 60, m.y + 20);
    ctx.bezierCurveTo(m.x + 120, m.y + 80, m.x + 70, m.y + 130, m.x + 150, m.y + 165);
    ctx.stroke();
    ctx.strokeStyle = '#a3201a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(m.x + 200, m.y + 78);
    ctx.lineTo(m.x + 226, m.y + 104);
    ctx.moveTo(m.x + 226, m.y + 78);
    ctx.lineTo(m.x + 200, m.y + 104);
    ctx.stroke();
    const d = CELLAR.desk;
    ctx.fillStyle = '#19110a';
    ctx.fillRect(d.x + 24, d.y + 70, d.w - 48, d.h - 70);
    planks(ctx, { x: d.x, y: d.y + 44, w: d.w, h: 32 }, 1, '#7d5631', false);
    planks(ctx, { x: d.x + 14, y: d.y + 76, w: 150, h: d.h - 76 }, 3, '#654524', false);
    ctx.fillStyle = '#5a3c1e';
    ctx.fillRect(d.x + d.w - 40, d.y + 76, 26, d.h - 76);
    ctx.fillStyle = '#e6dcc0';
    ctx.fillRect(d.x + 200, d.y + 34, 120, 10);
    ctx.fillRect(d.x + 214, d.y + 27, 96, 8);
    ctx.fillStyle = '#efe7d2';
    ctx.fillRect(d.x + 410, d.y + 6, 18, 38);
    ctx.fillStyle = '#ffd36b';
    ctx.beginPath();
    ctx.ellipse(d.x + 419, d.y - 8, 7, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  w(ctx) {
    stones(ctx, 1024, 512, 53, WALL);
    const g = CELLAR.window;
    ctx.fillStyle = '#24201e';
    ctx.fillRect(g.x - 16, g.y - 16, g.w + 32, g.h + 32);
    ctx.fillStyle = '#7f9cc4';
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath();
    ctx.arc(g.x + 180, g.y + 46, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1817';
    for (let i = 1; i < 6; i++) ctx.fillRect(g.x + (g.w * i) / 6 - 5, g.y, 10, g.h);
    const c = CELLAR.chains;
    ctx.strokeStyle = '#3a3735';
    ctx.lineWidth = 7;
    for (const [x, n] of [
      [c.x + 40, 8],
      [c.x + 130, 5],
    ] as const) {
      for (let i = 0; i < n; i++) {
        ctx.beginPath();
        ctx.ellipse(x, c.y + 14 + i * 24, i % 2 ? 5 : 10, 15, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, c.y + 28 + n * 24, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  },
  floor(ctx) {
    stones(ctx, 1024, 1024, 71, [92, 84, 74]);
    eyeSign(ctx, 512, 512, 330, 'rgb(232 226 208 / 0.75)');
    const h = CELLAR.hatch;
    ctx.fillStyle = '#1b1612';
    ctx.fillRect(h.x, h.y, h.w, h.h);
    planks(ctx, { x: h.x + 10, y: h.y + 10, w: h.w - 20, h: h.h - 20 }, 5, '#5f4324', true);
    ctx.strokeStyle = '#17120e';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(h.x + h.w / 2, h.y + h.h / 2, 20, 0, Math.PI * 2);
    ctx.stroke();
  },
  ceil(ctx) {
    stones(ctx, 1024, 1024, 89, [70, 62, 54]);
    for (const y of [120, 370, 620, 870])
      planks(ctx, { x: 0, y, w: 1024, h: 62 }, 1, '#4b3018', false);
    const g = ctx.createRadialGradient(512, 512, 0, 512, 512, 150);
    g.addColorStop(0, '#fff3cf');
    g.addColorStop(0.35, '#ffcf73');
    g.addColorStop(1, 'rgb(255 180 70 / 0)');
    ctx.fillStyle = g;
    ctx.fillRect(362, 362, 300, 300);
  },
};

/** 攤成全景圖：每個像素往外看，撞到哪一面就取那裡的顏色，再依離燈的距離變暗 */
export function drawCellar(ctx: Ctx, W: number, H: number): void {
  const tex = FACES.map((f) => {
    const side = f === 'floor' || f === 'ceil' ? 1024 : 512;
    const c: Cv = makeCanvas(1024, side);
    const k = c.getContext('2d', { willReadFrequently: true }) as Ctx;
    PAINT[f](k);
    return k.getImageData(0, 0, 1024, side).data;
  });
  const out = ctx.createImageData(W, H);
  const o = out.data;
  const sin = new Float64Array(W);
  const cos = new Float64Array(W);
  for (let x = 0; x < W; x++) {
    const a = ((x + 0.5) / W - 0.5) * Math.PI * 2;
    sin[x] = Math.sin(a);
    cos[x] = Math.cos(a);
  }
  for (let y = 0; y < H; y++) {
    const lat = (0.5 - (y + 0.5) / H) * Math.PI;
    const dy = Math.sin(lat);
    const flat = Math.cos(lat);
    for (let x = 0; x < W; x++) {
      const dx = (sin[x] as number) * flat;
      const dz = (cos[x] as number) * flat;
      const tw = HALF / Math.max(Math.abs(dx), Math.abs(dz), 1e-9);
      const tv = dy > 0 ? TOP / dy : BOTTOM / Math.min(dy, -1e-9);
      const t = Math.min(tw, tv);
      const px = dx * t;
      const py = dy * t;
      const pz = dz * t;
      let f: number;
      let u: number;
      let v: number;
      if (tv < tw) {
        f = dy > 0 ? 5 : 4;
        u = px + HALF;
        v = dy > 0 ? pz + HALF : HALF - pz;
      } else {
        v = TOP - py;
        if (Math.abs(dx) > Math.abs(dz)) {
          f = dx > 0 ? 1 : 3;
          u = dx > 0 ? HALF - pz : pz + HALF;
        } else {
          f = dz > 0 ? 0 : 2;
          u = dz > 0 ? px + HALF : HALF - px;
        }
      }
      const side = f > 3 ? 1024 : 512;
      const fx = Math.min(1022.99, Math.max(0, u * PX - 0.5));
      const fy = Math.min(side - 1.01, Math.max(0, v * PX - 0.5));
      const ix = fx | 0;
      const iy = fy | 0;
      const ax = fx - ix;
      const ay = fy - iy;
      const i = (iy * 1024 + ix) * 4;
      const src = tex[f] as Uint8ClampedArray;
      const d2 = px * px + (TOP - 0.3 - py) ** 2 + pz * pz;
      /* 牆角壓暗一點，看得出空間 */
      const corner = Math.min(HALF - Math.abs(px), 0.7) + Math.min(HALF - Math.abs(pz), 0.7);
      const lamp =
        f === 5 && d2 < 1
          ? 1.1
          : (0.28 + 1.05 / (1 + d2 * 0.12)) * (0.72 + 0.4 * Math.min(1, corner));
      const p = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) {
        const a =
          (src[i + c] as number) * (1 - ax) * (1 - ay) +
          (src[i + 4 + c] as number) * ax * (1 - ay) +
          (src[i + 4096 + c] as number) * (1 - ax) * ay +
          (src[i + 4100 + c] as number) * ax * ay;
        o[p + c] = a * lamp * (c === 0 ? 1.08 : c === 2 ? 0.86 : 1);
      }
      o[p + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
}

/**
 * 牆：木板、磁磚、灰泥、磚、鐵捲門、浪板。每一種都逐像素算（花樣＋縫的凹凸＋髒與舊），
 * 尺寸照招牌的單位（店名一個字高 200 單位，大約 30～40 公分）。
 */

import type { Doc, Wall } from '../model';
import type { ScenePlan } from '../scene';
import {
  type Box,
  clamp01,
  linear,
  type PixelRow,
  ramp,
  type Sheet,
  shade,
  sheet,
  type Work,
} from './kit';
import { SKY } from './light';
import { rustColor } from './metal';
import { grain, rand } from './noise';

interface WallJob {
  s: Sheet;
  seed: number;
  /** 舊的程度 0～1 */
  age: number;
  top: number;
  bottom: number;
}

type Pattern = (j: WallJob) => (r: PixelRow) => void;

const put = (r: PixelRow, i: number, R: number, G: number, B: number): void => {
  const p = r.at + i * 4;
  r.data[p] = R;
  r.data[p + 1] = G;
  r.data[p + 2] = B;
  r.data[p + 3] = 255;
};

/** 橫的木板（下見板）：每一片的下緣壓著下一片，露出一條影子 */
const boards: Pattern = ({ s, seed, age }) => {
  const H = 116;
  const wood = grain(seed, 101, { size: 26, sx: 26 });
  const fine = grain(seed, 102, { size: 6, sx: 40 });
  const blot = grain(seed, 103, { size: 420, sx: 2.6 });
  const [a, b, c] = [0, 1, 2].map(() => new Float32Array(s.w));
  return (r) => {
    const row = Math.floor(r.y / H);
    const v = r.y / H - row;
    const shiftX = rand(seed, 104, row) * 900;
    /* 每一片長短不一，接縫錯開 */
    const len = 900 + 260 * rand(seed, 106, row);
    wood(a, r.n, r.x + shiftX, r.y + row * 37, r.step);
    fine(b, r.n, r.x + shiftX, r.y + row * 91, r.step);
    blot(c, r.n, r.x, r.y, r.step);
    const lap = v > 0.93 ? 0.42 - 0.3 * ((v - 0.93) / 0.07) : 1;
    const under = v < 0.1 ? 0.62 + 0.38 * ramp(v, 0, 0.1) : 1;
    const lip = v > 0.885 && v <= 0.93 ? 1.16 : 1;
    const f0 = lap * under * lip * (0.97 + 0.08 * v);
    for (let i = 0; i < r.n; i++) {
      const x = r.x + i * r.step + shiftX;
      const n = Math.floor(x / len);
      const u = x / len - n;
      const tone = rand(seed, 105, row * 131 + n);
      const seam = Math.min(u, 1 - u) * len;
      let f = f0 * (0.84 + 0.2 * tone) * (0.86 + 0.2 * a[i]) * (0.9 + 0.17 * b[i]);
      if (seam < 2.2) f *= 0.42;
      /* 釘子 */
      const nx = seam - 15;
      const ny = (v - 0.74) * H;
      const nail = nx * nx + ny * ny;
      let R = 124 * f;
      let G = 92 * f;
      let B = 64 * f;
      /* 曬舊的木頭發灰 */
      const grey = age * (0.35 + 0.5 * c[i]) * (0.6 + 0.5 * a[i]);
      const g = (R + G + B) / 3;
      R += (g * 1.08 - R) * grey;
      G += (g * 1.05 - G) * grey;
      B += (g * 1.0 - B) * grey;
      const dirt = 1 - age * 0.26 * ramp(c[i], 0.3, 1);
      if (nail < 9) {
        const q = nail < 5 ? 0.5 : 0.72;
        R = R * q + 14 * age;
        G *= q;
        B *= q;
      } else if (age > 0.1 && Math.abs(nx) < 3 && ny > 0) {
        const t = age * 0.5 * (1 - ny / 32);
        if (t > 0) {
          R *= 1 - t * 0.35;
          G *= 1 - t * 0.55;
          B *= 1 - t * 0.6;
        }
      }
      put(r, i, R * dirt, G * dirt, B * dirt);
    }
  };
};

/** 方磁磚：每一塊的顏色、亮度不一樣，邊緣微微鼓起 */
const tile: Pattern = ({ s, seed, age, top, bottom }) => {
  const T = 74;
  const gap = 4.2;
  const blot = grain(seed, 111, { size: 190 });
  const fine = grain(seed, 112, { size: 12 });
  const run = grain(seed, 113, { size: 44, sy: 14 });
  const [a, b, c] = [0, 1, 2].map(() => new Float32Array(s.w));
  return (r) => {
    blot(a, r.n, r.x, r.y, r.step);
    fine(b, r.n, r.x, r.y, r.step);
    run(c, r.n, r.x, r.y, r.step);
    const row = Math.floor(r.y / T);
    const y = r.y - row * T;
    const down = clamp01((r.y - top) / (bottom - top));
    for (let i = 0; i < r.n; i++) {
      const px = r.x + i * r.step;
      const col = Math.floor(px / T);
      const x = px - col * T;
      const e = Math.min(x, y, T - x, T - y);
      const id = row * 977 + col;
      let R: number;
      let G: number;
      let B: number;
      if (e < gap / 2) {
        const f = (0.86 + 0.24 * b[i]) * (1 - age * (0.25 + 0.4 * a[i]));
        R = 176 * f;
        G = 166 * f;
        B = 146 * f;
      } else {
        const t = rand(seed, 114, id);
        const broken = age > 0.35 && rand(seed, 115, id) < (age - 0.35) * 0.08;
        const f = 0.93 + 0.13 * t + 0.03 * b[i];
        /* 鼓起的邊：左上亮、右下暗 */
        const d = e - gap / 2;
        let edge = 1;
        if (d < 5) {
          const lit = Math.min(x, y) < Math.min(T - x, T - y);
          edge = 1 + (lit ? 0.16 : -0.22) * (1 - d / 5);
        }
        /* 釉面的反光：每一塊的左上角 */
        const q = clamp01(1 - Math.hypot(x - T * 0.3, y - T * 0.26) / (T * 0.34));
        R = (118 + 12 * (rand(seed, 116, id) - 0.5)) * f * edge + 34 * q * q * (1 - 0.7 * age);
        G = (163 + 8 * (t - 0.5)) * f * edge + 34 * q * q * (1 - 0.7 * age);
        B = (152 + 10 * (t - 0.5)) * f * edge + 34 * q * q * (1 - 0.7 * age);
        if (broken) {
          const k = 0.72 + 0.5 * b[i];
          R = 142 * k;
          G = 132 * k;
          B = 116 * k;
        }
      }
      const dirt =
        age * (0.5 * ramp(c[i], 0.5, 1) * (0.3 + 0.7 * down) + 0.45 * down * down * a[i]);
      put(r, i, R + (74 - R) * dirt, G + (66 - G) * dirt, B + (52 - B) * dirt);
    }
  };
};

/** 灰泥：抹刀的痕跡、細裂、雨水的痕跡；很舊時剝落露出底下的粗泥 */
const plaster: Pattern = ({ s, seed, age, top, bottom }) => {
  const low = grain(seed, 121, { size: 420 });
  const mid = grain(seed, 122, { size: 64, sx: 1.7 });
  const fine = grain(seed, 123, { size: 7 });
  const crack = grain(seed, 124, { size: 310 });
  const run = grain(seed, 125, { size: 60, sy: 16 });
  const peel = grain(seed, 126, { size: 170 });
  const [a, b, c, d, e, f, g] = Array.from({ length: 7 }, () => new Float32Array(s.w));
  return (r) => {
    low(a, r.n, r.x, r.y, r.step);
    mid(b, r.n, r.x, r.y, r.step);
    mid(g, r.n, r.x + 2.2, r.y + 2.2, r.step);
    fine(c, r.n, r.x, r.y, r.step);
    crack(d, r.n, r.x, r.y, r.step);
    run(e, r.n, r.x, r.y, r.step);
    peel(f, r.n, r.x, r.y, r.step);
    const down = clamp01((r.y - top) / (bottom - top));
    for (let i = 0; i < r.n; i++) {
      const rough = 0.93 + 0.09 * a[i] + 0.07 * (c[i] - 0.5) + 0.62 * (g[i] - b[i]);
      let R = 205 * rough;
      let G = 194 * rough;
      let B = 168 * rough;
      /* 剝落 */
      const off =
        age > 0.42 ? ramp(f[i] + (c[i] - 0.5) * 0.07, 1.16 - 0.46 * age, 1.17 - 0.46 * age) : 0;
      if (off > 0) {
        const m = 0.72 + 0.2 * c[i] + 0.22 * b[i];
        R += (146 * m - R) * off;
        G += (127 * m - G) * off;
        B += (100 * m - B) * off;
        if (off < 0.95) {
          R *= 0.62;
          G *= 0.6;
          B *= 0.58;
        }
      }
      /* 裂縫：雜訊的等高線，只留一部分 */
      const line = Math.abs(d[i] - 0.5) * 310;
      if (line < 1.6 && a[i] > 0.92 - age * 0.62) {
        const t = (1 - line / 1.6) * 0.62;
        R *= 1 - t;
        G *= 1 - t;
        B *= 1 - t;
      }
      const dirt =
        age * (0.42 * ramp(e[i], 0.42, 1) * (0.9 - 0.4 * down) + 0.5 * down * down * (0.3 + a[i]));
      put(r, i, R + (88 - R) * dirt, G + (80 - G) * dirt, B + (64 - B) * dirt);
    }
  };
};

/** 磚：一順一丁錯開，每一塊的顏色不一樣 */
const brick: Pattern = ({ s, seed, age, top, bottom }) => {
  const W = 128;
  const H = 42;
  const gap = 6;
  const mid = grain(seed, 131, { size: 22 });
  const fine = grain(seed, 132, { size: 5 });
  const blot = grain(seed, 133, { size: 240 });
  const wob = grain(seed, 134, { size: 26 });
  const run = grain(seed, 135, { size: 60, sy: 12 });
  const [a, b, c, d, e] = Array.from({ length: 5 }, () => new Float32Array(s.w));
  return (r) => {
    mid(a, r.n, r.x, r.y, r.step);
    fine(b, r.n, r.x, r.y, r.step);
    blot(c, r.n, r.x, r.y, r.step);
    wob(d, r.n, r.x, r.y, r.step);
    run(e, r.n, r.x, r.y, r.step);
    const down = clamp01((r.y - top) / (bottom - top));
    for (let i = 0; i < r.n; i++) {
      /* 邊緣不完全直 */
      const wy = r.y + (d[i] - 0.5) * 3.4;
      const row = Math.floor(wy / H);
      const px = r.x + i * r.step + (row & 1 ? W / 2 : 0) + (d[i] - 0.5) * 3.4;
      const col = Math.floor(px / W);
      const x = px - col * W;
      const y = wy - row * H;
      const edge = Math.min(x, y, W - x, H - y) - gap / 2;
      let R: number;
      let G: number;
      let B: number;
      if (edge < 0) {
        const f = 0.78 + 0.34 * b[i];
        /* 灰縫凹進去：上面磚頭的影子 */
        const sh = y < gap / 2 || x < gap / 2 ? 1 : 0.76;
        R = 158 * f * sh;
        G = 148 * f * sh;
        B = 132 * f * sh;
      } else {
        const id = row * 773 + col;
        const t = rand(seed, 136, id);
        const dark = rand(seed, 137, id) < 0.16 ? 0.7 : 1;
        const f = (0.76 + 0.34 * t) * dark * (0.8 + 0.26 * a[i] + 0.16 * b[i]);
        const lit = edge < 3 ? (Math.min(x, y) < Math.min(W - x, H - y) ? 1.12 : 0.78) : 1;
        R = 158 * f * lit;
        G = (80 + 14 * rand(seed, 138, id)) * f * lit;
        B = 60 * f * lit;
      }
      /* 白華與黑垢 */
      const salt = age * 0.34 * ramp(c[i], 0.66, 1) * b[i];
      R += (205 - R) * salt;
      G += (198 - G) * salt;
      B += (184 - B) * salt;
      const dirt = age * (0.42 * ramp(e[i], 0.5, 1) + 0.5 * down * down * (0.3 + 0.7 * c[i]));
      put(r, i, R + (42 - R) * dirt, G + (38 - G) * dirt, B + (33 - B) * dirt);
    }
  };
};

/** 鐵捲門：一片一片的橫條，中間鼓、交界是暗的溝 */
const shutter: Pattern = ({ s, seed, age, top, bottom }) => {
  const H = 38;
  const mid = grain(seed, 141, { size: 60 });
  const fine = grain(seed, 142, { size: 9 });
  const blot = grain(seed, 143, { size: 220 });
  const run = grain(seed, 144, { size: 38, sy: 20 });
  const [a, b, c, d] = Array.from({ length: 4 }, () => new Float32Array(s.w));
  return (r) => {
    mid(a, r.n, r.x, r.y, r.step);
    fine(b, r.n, r.x, r.y, r.step);
    blot(c, r.n, r.x, r.y, r.step);
    run(d, r.n, r.x, r.y, r.step);
    const row = Math.floor(r.y / H);
    const v = r.y / H - row;
    /* 圓弧的片：上半亮、下半暗 */
    const bend = v < 0.86 ? 1.13 - 0.5 * v * v : 0.34 + 1.6 * Math.abs(v - 0.93);
    const slat = 0.96 + 0.07 * rand(seed, 145, row);
    const down = clamp01((r.y - top) / (bottom - top));
    for (let i = 0; i < r.n; i++) {
      const f = bend * slat * (0.95 + 0.05 * b[i]);
      let R = 146 * f;
      let G = 156 * f;
      let B = 152 * f;
      const chalk = age * 0.4 * a[i];
      R += (168 * f - R) * chalk;
      G += (166 * f - G) * chalk;
      B += (156 * f - B) * chalk;
      /* 鏽：下緣與交界的地方多 */
      const lip = v > 0.74 ? 0.17 : 0;
      const p = 0.55 * c[i] + 0.35 * a[i] + 0.22 * b[i] + lip + 0.16 * down;
      const rust = ramp(p, 1.2 - 0.52 * age, 1.32 - 0.52 * age);
      if (rust > 0 && age > 0.04) {
        const k = rustColor(0.2 + 0.55 * b[i]);
        const g = 0.65 + 0.4 * bend;
        R += (k[0] * g - R) * rust;
        G += (k[1] * g - G) * rust;
        B += (k[2] * g - B) * rust;
      }
      const dirt = age * (0.4 * ramp(d[i], 0.5, 1) + 0.35 * down * down);
      put(r, i, R + (70 - R) * dirt, G + (56 - G) * dirt, B + (42 - B) * dirt);
    }
  };
};

/** 浪板：直的波浪，釘在橫木上，鏽從釘子往下流 */
const corrugated: Pattern = ({ s, seed, age, top }) => {
  const W = 46;
  const lap = 520;
  const mid = grain(seed, 151, { size: 56, sy: 2.4 });
  const fine = grain(seed, 152, { size: 9, sy: 2 });
  const blot = grain(seed, 153, { size: 260 });
  const run = grain(seed, 154, { size: 24, sy: 26 });
  const [a, b, c, d] = Array.from({ length: 4 }, () => new Float32Array(s.w));
  return (r) => {
    mid(a, r.n, r.x, r.y, r.step);
    fine(b, r.n, r.x, r.y, r.step);
    blot(c, r.n, r.x, r.y, r.step);
    run(d, r.n, r.x, r.y, r.step);
    const yy = r.y - top + lap * 0.4;
    const row = Math.floor(yy / lap);
    const v = yy - row * lap;
    for (let i = 0; i < r.n; i++) {
      const x = (r.x + i * r.step) / W;
      const col = Math.floor(x);
      const w = Math.cos((x - col) * Math.PI * 2 + 0.7);
      let f = 0.8 + 0.28 * w + 0.03 * (b[i] - 0.5);
      f *= 0.96 + 0.08 * rand(seed, 155, Math.floor(col / 14) + row * 31);
      /* 上面那一張壓著下面那一張 */
      if (v < 16) f *= 0.55 + 0.45 * (v / 16);
      if (v > lap - 3) f *= 1.12;
      let R = 132 * f;
      let G = 146 * f;
      let B = 148 * f;
      const nail = col % 4 === 0 ? 1 : 0;
      const ny = v - 46;
      const nx = ((x - col - 0.89 + 1.5) % 1) - 0.5;
      let near = 0;
      if (nail && ny > -10) near = Math.max(0, 1 - Math.abs(nx) * 5) / (1 + Math.max(0, ny) / 70);
      const edge = v > lap - 60 ? ((v - lap + 60) / 60) * 0.24 : v < 40 ? 0.12 : 0;
      const p = 0.5 * c[i] + 0.3 * a[i] + 0.3 * d[i] + edge + near * 0.42 + 0.04 * (1 - w);
      const rust = ramp(p, 1.16 - 0.58 * age, 1.34 - 0.58 * age);
      if (rust > 0 && age > 0.04) {
        const k = rustColor(0.16 + 0.5 * b[i] + 0.2 * a[i]);
        const g = 0.62 + 0.5 * f;
        R += (k[0] * g - R) * rust;
        G += (k[1] * g - G) * rust;
        B += (k[2] * g - B) * rust;
      }
      if (nail && Math.hypot(nx * W, ny) < 5) {
        const q = Math.hypot(nx * W + 1.4, ny + 1.6) < 2.4 ? 1.3 : 0.62;
        R = 120 * q;
        G = 116 * q;
        B = 108 * q;
      }
      put(r, i, R, G, B);
    }
  };
};

const PATTERNS: Record<Exclude<Wall, 'none'>, Pattern> = {
  boards,
  tile,
  plaster,
  brick,
  shutter,
  corrugated,
};

/** 牆的舊：跟著招牌，全新的招牌掛的牆也不是全新的 */
export const wallAge = (d: Doc): number => 0.12 + (d.age / 100) * 0.88;

/** 側掛時，牆那一條的寬度（單位） */
export const STRIP = 210;
/** 牆斜著看，左右壓成幾分之一 */
const TILT = 2.6;

function* pattern(doc: Doc, s: Sheet, area: Box): Work<void> {
  const kind = doc.wall === 'none' ? 'plaster' : doc.wall;
  yield* shade(
    s,
    PATTERNS[kind]({
      s,
      seed: doc.seed + 900,
      age: wallAge(doc),
      top: area.y,
      bottom: area.y + area.h,
    }),
  );
}

export function* drawWall(plan: ScenePlan, k: number): Work<Sheet> {
  const { doc, area, piece } = plan;
  const s = sheet(area, k);
  if (!piece.side) {
    yield* pattern(doc, s, area);
    return s;
  }
  /* 側掛：旁邊一條斜著看的牆，其他地方透明（看到街上的天色） */
  const left = piece.side.toward === 'right';
  const x = left ? area.x : piece.side.x;
  const w = left ? piece.side.x - area.x : area.x + area.w - piece.side.x;
  const flat: Box = { x: 0, y: area.y, w: w * TILT, h: area.h };
  const face = sheet(flat, k);
  yield* pattern(doc, face, area);
  const { ctx } = s;
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(face.canvas, x, face.py / k, w, face.h / k);
  /* 越靠近轉角越暗，轉角一條受光的邊 */
  const edge = piece.side.x;
  const away = left ? area.x : area.x + area.w;
  ctx.fillStyle = linear(ctx, away, 0, edge, 0, [
    [0, 'rgba(12,10,14,.12)'],
    [0.7, 'rgba(12,10,14,.3)'],
    [1, 'rgba(12,10,14,.46)'],
  ]);
  ctx.fillRect(x, area.y - 2, w, area.h + 4);
  ctx.fillStyle = 'rgba(255,246,226,.3)';
  ctx.fillRect(left ? edge - 3 : edge, area.y - 2, 3, area.h + 4);
  ctx.restore();
  return s;
}

/** 側掛的背景：天色從上到下的漸層，幾條電線 */
export function drawSky(plan: ScenePlan, k: number): Sheet {
  const { doc, area } = plan;
  const s = sheet(area, k, false);
  const { ctx } = s;
  const [top, mid, low] = SKY[doc.time];
  ctx.fillStyle = linear(ctx, 0, area.y, 0, area.y + area.h, [
    [0, top],
    [0.6, mid],
    [1, low],
  ]);
  ctx.fillRect(area.x - 2, area.y - 2, area.w + 4, area.h + 4);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(28,26,34,.62)';
  for (let i = 0; i < 4; i++) {
    const y0 = area.y + area.h * (0.05 + 0.2 * rand(doc.seed, 161, i));
    const y1 = area.y + area.h * (0.12 + 0.3 * rand(doc.seed, 162, i));
    ctx.lineWidth = 2 + 1.6 * rand(doc.seed, 163, i);
    ctx.beginPath();
    ctx.moveTo(area.x - 10, y0);
    ctx.quadraticCurveTo(
      area.x + area.w * 0.5,
      Math.max(y0, y1) + area.h * (0.03 + 0.05 * rand(doc.seed, 164, i)),
      area.x + area.w + 10,
      y1,
    );
    ctx.stroke();
  }
  return s;
}

/** 疊在圖上的動作：雨、飄的東西、熱氣、燈光、光點 */
import { blurCanvas } from '@/core/scene';
import { createRandom } from '@/core/timeline';
import type { Layer } from '@/core/vector/stage';
import {
  type Area,
  type Ctx,
  ctxOf,
  halo,
  type Plate,
  rgbOf,
  sheet,
  stamp,
  steamWidth,
  wipe,
} from './area';
import type { Spot } from './model';
import {
  clamp,
  curveAt,
  cycles,
  DEG,
  ease,
  findSparks,
  fract,
  type Pt,
  TAU,
  wobble,
} from './rules';
import type { Paint } from './warp';

const rgba = (c: readonly number[], o: number) =>
  `rgba(${Math.round(c[0]!)},${Math.round(c[1]!)},${Math.round(c[2]!)},${o})`;

/* ---------- 下雨 ---------- */

/** 玻璃上的一顆水滴：上暗下亮，看得到倒過來的景色 */
function bead(x: Ctx, back: Layer, px: number, py: number, r: number, tall: number): void {
  x.save();
  x.beginPath();
  x.ellipse(px, py, r, r * tall, 0, 0, TAU);
  x.save();
  x.clip();
  const view = r * 7;
  x.translate(px, py);
  x.scale(1, -1);
  x.globalAlpha *= 0.85;
  x.drawImage(back, px - view, py - view, view * 2, view * 2, -r * 1.2, -r * 1.7, r * 2.4, r * 3.4);
  x.restore();
  const g = x.createLinearGradient(0, py - r * tall, 0, py + r * tall);
  g.addColorStop(0, 'rgba(0,0,10,0.42)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.05)');
  g.addColorStop(1, 'rgba(235,244,255,0.5)');
  x.fillStyle = g;
  x.fill();
  if (r > 1.6) {
    x.fillStyle = 'rgba(255,255,255,0.75)';
    x.beginPath();
    x.arc(px - r * 0.3, py - r * tall * 0.42, Math.max(0.5, r * 0.18), 0, TAU);
    x.fill();
  }
  x.restore();
}

export function rain(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { U } = plate;
  const { amount, speed, size, angle, drops, blur, bloom } = s.n as Record<string, number>;
  const glass = s.style === 'glass';
  const r = createRandom(`rain${s.seed}`);
  const slant = Math.tan(angle! * DEG);
  const color = rgbOf(s.color);
  const room = Math.sqrt((a.w * a.h) / (U * U));

  /* 不動的底：起霧的玻璃與暈開的燈 */
  let still: Layer | null = null;
  if (glass && (blur! > 0 || bloom! > 0)) {
    const sigma = U * 0.00007 * blur!;
    const pad = Math.ceil(sigma * 3) + 2;
    still = sheet(a.w, a.h);
    const x = ctxOf(still);
    const soft = plate.crop(a, pad);
    blurCanvas(soft, sigma);
    x.drawImage(soft, -pad, -pad);
    if (bloom! > 0) {
      const wide = U * 0.007;
      const far = Math.ceil(wide * 3);
      const lights = plate.crop(a, far);
      const lx = ctxOf(lights, true);
      const img = lx.getImageData(0, 0, lights.width, lights.height);
      for (let i = 0; i < img.data.length; i += 4) {
        const k = clamp(
          (Math.max(img.data[i]!, img.data[i + 1]!, img.data[i + 2]!) - 120) / 110,
          0,
          1,
        );
        for (let c = 0; c < 3; c++) img.data[i + c] = img.data[i + c]! * k;
      }
      lx.putImageData(img, 0, 0);
      blurCanvas(lights, wide);
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = (bloom! / 100) * 1.3 > 1 ? 1 : (bloom! / 100) * 1.3;
      x.drawImage(lights, -far, -far);
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
    }
    /* 只有燈光、不起霧時也要是完整的底 */
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(a.mask, 0, 0);
    x.globalCompositeOperation = 'source-over';
  }

  /* 三層雨絲：遠的短、細、慢 */
  const sheets = [0, 1, 2].map((z) => {
    const len = U * (0.018 + 0.016 * z) * (0.7 + speed! / 140);
    const tall = a.h + len;
    const wide = a.w + Math.abs(slant) * tall;
    const count = Math.round((amount! / 100) * (150 - 35 * z) * room * (glass ? 1 : 1.5));
    const pace = (0.55 + 0.4 * z) * (0.5 + speed! / 55) * (U / tall);
    return {
      z,
      len,
      tall,
      line: Math.max(0.5, U * (0.0004 + 0.00045 * z) * (0.5 + size! / 60)),
      alpha: [0.24, 0.34, 0.5][z]!,
      list: Array.from({ length: count }, () => ({
        x: r.next() * wide - (slant > 0 ? slant * tall : 0),
        y: r.next(),
        n: cycles(pace * (0.85 + 0.3 * r.next()), T),
        k: 0.6 + 0.6 * r.next(),
      })),
    };
  });

  /* 停在玻璃上的小水滴：分三批，各自慢慢出現又消失 */
  const batches: Layer[] = [];
  const runners: { x: number; r: number; n: number; at: number; w: number }[] = [];
  const back = glass && drops! > 0 ? plate.crop(a) : null;
  if (back) {
    const count = Math.round((drops! / 100) * 320 * room * room * 2.4);
    for (let g = 0; g < 3; g++) {
      const c = sheet(a.w, a.h);
      const x = ctxOf(c);
      for (let i = 0; i < count / 3; i++) {
        const big = r.next() ** 3;
        bead(
          x,
          back,
          r.next() * a.w,
          r.next() * a.h,
          U * (0.0011 + 0.0038 * big),
          1.05 + 0.25 * r.next(),
        );
      }
      batches.push(c);
    }
    const run = Math.max(1, Math.round((drops! / 100) * 16 * room));
    for (let i = 0; i < run; i++)
      runners.push({
        x: r.next() * a.w,
        r: U * (0.0022 + 0.0022 * r.next()),
        n: cycles(0.08 + 0.12 * r.next(), T),
        at: r.next(),
        w: r.next(),
      });
  }

  const layer = sheet(a.w, a.h);
  return (out, t) => {
    if (still) out.drawImage(still, a.x, a.y);
    const x = wipe(layer);
    for (const v of sheets) {
      x.strokeStyle = rgba(color, v.alpha);
      x.lineWidth = v.line;
      x.lineCap = 'round';
      x.beginPath();
      for (const d of v.list) {
        const y = fract(d.y + (t / T) * d.n) * v.tall;
        const px = d.x + slant * y;
        const len = v.len * d.k;
        x.moveTo(px - slant * len, y - len);
        x.lineTo(px, y);
      }
      x.stroke();
    }
    if (back) {
      for (const [g, c] of batches.entries()) {
        const p = fract(t / T + g / 3);
        x.globalAlpha = 0.25 + 0.75 * ease(Math.sin(p * Math.PI) * 1.5);
        x.drawImage(c, 0, 0);
      }
      x.globalAlpha = 1;
      const tall = a.h * 1.25;
      const slip = (p: number) => p + 0.055 * Math.sin(p * TAU * 3) + 0.02 * Math.sin(p * TAU * 7);
      for (const v of runners) {
        const p = fract((t / T) * v.n + v.at);
        const y = slip(p) * tall - a.h * 0.08;
        const px = (q: number) => v.x + Math.sin(q * 9 + v.w * 20) * v.r * 1.4;
        const from = Math.max(-v.r, y - a.h * 0.34);
        const g = x.createLinearGradient(0, from, 0, y);
        g.addColorStop(0, 'rgba(225,238,255,0)');
        g.addColorStop(1, 'rgba(225,238,255,0.3)');
        x.strokeStyle = g;
        x.lineWidth = v.r * 1.1;
        x.beginPath();
        for (let i = 0; i <= 10; i++) {
          const q = from + ((y - from) * i) / 10;
          if (i) x.lineTo(px(q / a.h), q);
          else x.moveTo(px(q / a.h), q);
        }
        x.stroke();
        bead(x, back, px(y / a.h), y, v.r * 1.25, 1.35);
      }
    }
    stamp(out, layer, a);
  };
}

/* ---------- 飄的東西 ---------- */

const FALL_COLOR: Record<string, string> = {
  snow: '#ffffff',
  petal: '#ffc4d6',
  leaf: '#d98a3a',
  dust: '#fff0c8',
  firefly: '#d8ff7a',
  ember: '#ff9a3c',
  bubble: '#dff4ff',
};
/** 半徑 1 的一個，中心在原點 */
function piece(x: Ctx, style: string, c: readonly number[], v: number): void {
  if (style === 'petal') {
    x.fillStyle = rgba(c, 0.95);
    x.beginPath();
    x.moveTo(0, 1);
    x.bezierCurveTo(-0.95, 0.35, -0.75, -0.85, -0.16, -0.95);
    x.lineTo(0, -0.7);
    x.lineTo(0.16, -0.95);
    x.bezierCurveTo(0.75, -0.85, 0.95, 0.35, 0, 1);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,0.35)';
    x.beginPath();
    x.ellipse(-0.2, -0.15, 0.2, 0.55, 0.2, 0, TAU);
    x.fill();
  } else if (style === 'leaf') {
    const k = 0.75 + 0.5 * v;
    x.fillStyle = rgba(
      [c[0]! * k, c[1]! * k * (0.8 + 0.4 * v), c[2]! * k].map((q) => Math.min(255, q)),
      0.95,
    );
    x.beginPath();
    x.moveTo(0, -1.1);
    x.quadraticCurveTo(0.8, -0.3, 0, 0.9);
    x.quadraticCurveTo(-0.8, -0.3, 0, -1.1);
    x.fill();
    x.strokeStyle = 'rgba(60,25,5,0.5)';
    x.lineWidth = 0.09;
    x.beginPath();
    x.moveTo(0, -0.8);
    x.lineTo(0, 1.25);
    x.stroke();
  } else if (style === 'bubble') {
    const g = x.createRadialGradient(0, 0, 0.55, 0, 0, 1);
    g.addColorStop(0, rgba(c, 0));
    g.addColorStop(0.85, rgba(c, 0.28));
    g.addColorStop(1, rgba(c, 0.75));
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 1, 0, TAU);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,0.9)';
    x.beginPath();
    x.ellipse(-0.42, -0.42, 0.22, 0.13, -0.8, 0, TAU);
    x.fill();
  } else {
    const hard = style === 'snow' ? 0.45 : 0.16;
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, style === 'snow' ? rgba(c, 1) : 'rgba(255,255,255,1)');
    g.addColorStop(hard, rgba(c, 0.9));
    g.addColorStop(hard + 0.12, rgba(c, style === 'snow' ? 0.4 : 0.35));
    g.addColorStop(1, rgba(c, 0));
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 1, 0, TAU);
    x.fill();
  }
}
const GLOWS = ['dust', 'firefly', 'ember'];
const RISE = ['ember', 'bubble'];
const FLOAT = ['dust', 'firefly'];
/** 半徑（圖的長邊的千分之幾） */
const BIG: Record<string, number> = {
  snow: 5,
  petal: 7,
  leaf: 9,
  dust: 4.5,
  firefly: 9,
  ember: 4,
  bubble: 9,
};
const PACE: Record<string, number> = {
  snow: 0.16,
  petal: 0.15,
  leaf: 0.17,
  ember: 0.3,
  bubble: 0.13,
};

export function fall(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { U } = plate;
  const { amount, speed, size, angle, near } = s.n as Record<string, number>;
  const { style } = s;
  const r = createRandom(`fall${s.seed}${style}`);
  const color = rgbOf(s.auto ? (FALL_COLOR[style] ?? s.color) : s.color);
  /* 幾種顏色深淺的小圖，畫的時候只貼圖 */
  const R = 24;
  const arts = [0, 0.35, 0.7, 1].map((v) => {
    const c = sheet(R * 3, R * 3);
    const x = ctxOf(c);
    x.translate(R * 1.5, R * 1.5);
    x.scale(R, R);
    piece(x, style, color, v);
    return c;
  });
  const room = Math.sqrt((a.w * a.h) / (U * U));
  const count = Math.max(
    1,
    Math.round((2 + (amount! / 100) * (FLOAT.includes(style) ? 90 : 150)) * room),
  );
  const slant = Math.tan(angle! * DEG);
  const list = Array.from({ length: count }, (_, i) => {
    /* 遠的多、近的少 */
    const z = r.next() ** 1.7;
    const depth = (near! / 100) * (z - 0.35);
    const rad = (BIG[style] ?? 5) * 0.001 * U * (0.35 + size! / 62) * (1 + depth * 1.6);
    return {
      x: r.next(),
      y: r.next(),
      rad: Math.max(0.6, rad),
      n: cycles(
        (PACE[style] ?? 0.1) * (0.35 + speed! / 55) * (1 + depth) * (0.85 + 0.3 * r.next()),
        T,
      ),
      sway: 0.006 + 0.02 * r.next(),
      sn: cycles(0.12 + 0.25 * r.next(), T),
      turn: cycles(0.08 + 0.2 * r.next(), T) * (r.next() < 0.5 ? -1 : 1),
      ph: r.next() * TAU,
      art: arts[i % arts.length]!,
      o: clamp(0.55 + 0.45 * z + (1 - near! / 100) * 0.4, 0, 1),
    };
  });
  const layer = sheet(a.w, a.h);
  const up = RISE.includes(style);
  return (out, t) => {
    const x = wipe(layer);
    if (GLOWS.includes(style)) x.globalCompositeOperation = 'lighter';
    const w = (t / T) * TAU;
    const edge = U * 0.03;
    const [tall, wide] = [a.h + edge * 2, a.w + edge * 2 + Math.abs(slant) * a.h];
    for (const v of list) {
      let [px, py, o] = [0, 0, v.o];
      if (FLOAT.includes(style)) {
        const far = U * 0.03 * (0.4 + speed! / 60);
        px = v.x * a.w + far * (Math.sin(w * v.sn + v.ph) + 0.5 * Math.sin(w * (v.sn + 1) - v.ph));
        py =
          v.y * a.h + far * 0.8 * (Math.cos(w * v.sn + v.ph * 2) + 0.4 * Math.sin(w * (v.sn + 2)));
        px += slant * far * Math.sin(w + v.ph);
        const beat = 0.5 + 0.5 * Math.sin(w * (v.sn * 2 + 1) + v.ph * 3);
        o *= style === 'firefly' ? ease(beat * 1.5 - 0.35) : 0.2 + 0.8 * beat;
      } else {
        const p = fract(v.y + (t / T) * v.n);
        const q = up ? 1 - p : p;
        py = q * tall - edge;
        px =
          v.x * wide -
          edge -
          (slant > 0 ? slant * a.h : 0) +
          slant * a.h * p +
          U * v.sway * Math.sin(w * v.sn + v.ph);
        if (style === 'ember')
          o *= (1 - p) ** 0.7 * (0.6 + 0.4 * Math.sin(w * (v.sn * 6 + 1) + v.ph));
      }
      if (o <= 0.01) continue;
      x.globalAlpha = o;
      const k = v.rad / R;
      const flat = style === 'petal' || style === 'leaf';
      const cos = flat ? Math.cos(w * v.turn + v.ph) : 1;
      const sin = flat ? Math.sin(w * v.turn + v.ph) : 0;
      /* 花瓣、葉子翻面：一邊壓扁 */
      const flip = flat
        ? 0.35 + 0.65 * Math.abs(Math.cos(w * (Math.abs(v.turn) + 1) + v.ph * 2))
        : 1;
      x.setTransform(cos * k * flip, sin * k * flip, -sin * k, cos * k, px, py);
      x.drawImage(v.art, -R * 1.5, -R * 1.5);
    }
    stamp(out, layer, a, 1, GLOWS.includes(style) ? 'lighter' : 'source-over');
  };
}

/* ---------- 熱氣 ---------- */

export function steam(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { W, H, U } = plate;
  const { amount, speed, curl, soft } = s.n as Record<string, number>;
  const pts = s.points.map(([x, y]): Pt => [x * W, y * H]);
  const far = steamWidth(s, U);
  /* 煙沒有細節：算小張的再放大 */
  const q = Math.max(1, Math.min(far / 9, 8));
  const [w, h] = [Math.ceil(a.w / q), Math.ceil(a.h / q)];
  const small = sheet(w, h);
  const img = ctxOf(small).createImageData(w, h);
  const [cr, cg, cb] = rgbOf(s.color);
  const N = 64;
  const line = Array.from({ length: N + 1 }, (_, i) => {
    const u = i / N;
    const p = curveAt(pts, u);
    const [b, c] = [curveAt(pts, Math.max(0, u - 0.02)), curveAt(pts, Math.min(1, u + 0.02))];
    const len = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    return [
      p[0],
      p[1],
      -(c[1] - b[1]) / len,
      (c[0] - b[0]) / len,
      far * (0.35 + 0.65 * u),
    ] as const;
  });
  /* 每個像素在路上的哪裡（u）、離中間多遠（v） */
  const us = new Uint8Array(w * h);
  const vs = new Float32Array(w * h).fill(9);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [x, y] = [a.x + (i + 0.5) * q, a.y + (j + 0.5) * q];
      let [best, at] = [Infinity, 0];
      for (let k = 0; k <= N; k++) {
        const d = (line[k]![0] - x) ** 2 + (line[k]![1] - y) ** 2;
        if (d < best) [best, at] = [d, k];
      }
      const c = line[at]!;
      if (best > (c[4] * 1.25) ** 2) continue;
      us[j * w + i] = at;
      vs[j * w + i] = ((x - c[0]) * c[2] + (y - c[1]) * c[3]) / c[4];
      img.data.set([cr, cg, cb], (j * w + i) * 4);
    }
  const n = cycles(0.12 + speed! * 0.009, T);
  const threads = [0, 1, 2, 3].map((i) => {
    const r = createRandom(`steam${s.seed}-${i}`);
    return {
      f: 0.8 + 0.5 * i * 0.6 + r.next() * 0.4,
      p: r.next() * TAU,
      m: n + (i % 2),
      side: r.signed() * 0.35,
    };
  });
  const wide = 0.1 + (soft! / 100) * 0.34;
  const bend = (curl! / 100) * 0.75;
  const spots = new Float32Array((N + 1) * threads.length * 3);
  const layer = sheet(a.w, a.h);
  return (out, t) => {
    const p = (t / T) * TAU;
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      const fade = ease(u / 0.1) * (1 - u) ** 1.15;
      for (const [i, v] of threads.entries()) {
        const o = (k * threads.length + i) * 3;
        const grow = 0.12 + u * 0.95;
        spots[o] =
          v.side * grow +
          bend *
            grow *
            (0.6 * Math.sin(TAU * v.f * u - p * v.m + v.p) +
              0.25 * Math.sin(TAU * v.f * 2.3 * u - p * (v.m + 1) + v.p * 2));
        spots[o + 1] = 1 / (wide * (0.45 + u)) ** 2;
        spots[o + 2] =
          fade *
          (0.62 + 0.38 * Math.sin(TAU * 1.7 * v.f * u - p * (v.m * 2) + v.p * 3)) *
          (amount! / 100) *
          0.85;
      }
    }
    for (let i = 0; i < us.length; i++) {
      const v = vs[i]!;
      if (v > 8) continue;
      let d = 0;
      const o = us[i]! * threads.length * 3;
      for (let k = 0; k < threads.length; k++) {
        const e = v - spots[o + k * 3]!;
        d += spots[o + k * 3 + 2]! * Math.exp(-e * e * spots[o + k * 3 + 1]!);
      }
      img.data[i * 4 + 3] = 255 * (1 - Math.exp(-d * 1.25)) * ease((1.25 - Math.abs(v)) * 2.5);
    }
    ctxOf(small).putImageData(img, 0, 0);
    const x = wipe(layer);
    x.imageSmoothingQuality = 'high';
    x.drawImage(small, 0, 0, w * q, h * q);
    if (s.strokes.some((v) => v.erase)) stamp(out, layer, a);
    else out.drawImage(layer, a.x, a.y);
  };
}

/* ---------- 燈光 ---------- */

/** 燈現在多亮：0 暗、0.5 和原本一樣、1 亮 */
export function lampLevel(
  style: string,
  u: number,
  T: number,
  speed: number,
  seed: number,
): number {
  if (style === 'breath') return 0.5 - 0.5 * Math.cos(u * TAU * cycles(0.1 + speed * 0.007, T));
  if (style === 'tv') {
    /* 換鏡頭：一段一段跳，中間接得快 */
    const n = Math.max(3, cycles(0.6 + speed * 0.05, T));
    const at = u * n;
    const i = Math.floor(at);
    const v = (k: number) => 0.15 + 0.7 * createRandom(`tv${seed}-${((k % n) + n) % n}`).next();
    return v(i - 1) + (v(i) - v(i - 1)) * ease((at - i) * 5);
  }
  if (style === 'neon') {
    const n = Math.max(2, cycles(0.12 + speed * 0.006, T));
    const at = u * n;
    const i = Math.floor(at) % n;
    const r = createRandom(`neon${seed}-${i}`);
    const start = 0.15 + 0.5 * r.next();
    const p = (fract(at) - start) / (0.06 + 0.14 * r.next());
    const hum = 0.02 * Math.sin(u * TAU * n * 9);
    if (p < 0 || p > 1) return 0.5 + hum;
    return Math.sin(p * Math.PI * (3 + Math.floor(r.next() * 3))) > 0.1 ? 0.02 : 0.46;
  }
  return 0.5 + 0.42 * wobble(u, cycles(0.35 + speed * 0.03, T), seed);
}
export function light(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { U } = plate;
  const { amount, speed, spill } = s.n as Record<string, number>;
  const lit = sheet(a.w, a.h);
  const x = ctxOf(lit);
  const c = rgbOf(s.color);
  x.drawImage(plate.crop(a), 0, 0);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = s.color;
  x.fillRect(0, 0, a.w, a.h);
  /* 很暗的地方也透一點光 */
  x.globalCompositeOperation = 'lighter';
  x.fillStyle = rgba(c, 0.07);
  x.fillRect(0, 0, a.w, a.h);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(a.mask, 0, 0);
  const dark = sheet(a.w, a.h);
  const y = ctxOf(dark);
  y.drawImage(a.mask, 0, 0);
  y.globalCompositeOperation = 'source-in';
  y.fillStyle = '#05060c';
  y.fillRect(0, 0, a.w, a.h);
  const glow = spill! > 0 ? halo(a, U, 0.03 + 0.0009 * spill!, s.color) : null;
  return (out, t) => {
    const v = (lampLevel(s.style, t / T, T, speed!, s.seed) - 0.5) * 2;
    const k = amount! / 100;
    if (glow) glow.draw(out, (spill! / 100) * 0.55 * (0.5 + 0.5 * v * Math.min(1, k * 1.6)));
    out.save();
    if (v > 0) {
      /* screen 不會亮到爆，燈罩才不會變色 */
      out.globalCompositeOperation = 'screen';
      out.globalAlpha = Math.min(1, v * k * 1.35);
      out.drawImage(lit, a.x, a.y);
    } else {
      out.globalAlpha = Math.min(1, -v * k * 0.85);
      out.drawImage(dark, a.x, a.y);
    }
    out.restore();
  };
}

/* ---------- 光點 ---------- */

export function twinkle(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { U } = plate;
  const { amount, speed, size, flick, level } = s.n as Record<string, number>;
  const crop = ctxOf(plate.crop(a), true).getImageData(0, 0, a.w, a.h).data;
  const found = findSparks(crop, a.alpha, a.w, a.h, level!, U * 0.012, 400);
  const r = createRandom(`twinkle${s.seed}`);
  const far = Math.max(2, Math.round(U * 0.012));
  const list = found
    .map((v) => ({ v, order: r.next() }))
    .sort((p, q) => p.order - q.order)
    .slice(0, Math.max(1, Math.round((amount! / 100) * Math.min(160, found.length))))
    .map(({ v }) => {
      const o = (v.y * a.w + v.x) * 4;
      const around = [
        [-far, 0],
        [far, 0],
        [0, -far],
        [0, far],
      ].map(([i, j]) => (clamp(v.y + j!, 0, a.h - 1) * a.w + clamp(v.x + i!, 0, a.w - 1)) * 4);
      return {
        /* 旁邊的顏色：變暗就是慢慢溶進去 */
        back: [0, 1, 2].map((c) => around.reduce((sum, q) => sum + crop[q + c]!, 0) / 4),
        x: v.x + 0.5,
        y: v.y + 0.5,
        color: s.auto
          ? [0, 1, 2].map((c) => Math.min(255, crop[o + c]! * 0.7 + 90))
          : rgbOf(s.color),
        n: cycles((0.1 + speed! * 0.012) * (0.6 + r.next()), T),
        ph: r.next() * TAU,
        rad: U * (0.003 + 0.00017 * size!) * (0.7 + 0.6 * r.next()),
      };
    });
  const layer = sheet(a.w, a.h);
  const star = s.style === 'star';
  return (out, t) => {
    const w = (t / T) * TAU;
    const x = wipe(layer);
    const y: { v: (typeof list)[number]; o: number }[] = [];
    for (const v of list) {
      const b = Math.sin(w * v.n + v.ph) * 0.75 + Math.sin(w * (v.n * 2 + 1) + v.ph * 2) * 0.25;
      if (b < 0) {
        const g = x.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.rad);
        g.addColorStop(0, rgba(v.back, (-b * flick!) / 105));
        g.addColorStop(0.4, rgba(v.back, (-b * flick!) / 130));
        g.addColorStop(1, rgba(v.back, 0));
        x.fillStyle = g;
        x.fillRect(v.x - v.rad, v.y - v.rad, v.rad * 2, v.rad * 2);
      } else y.push({ v, o: (b * flick!) / 100 });
    }
    stamp(out, layer, a);
    const z = wipe(layer);
    z.globalCompositeOperation = 'lighter';
    for (const { v, o } of y) {
      const rad = v.rad * (star ? 1.2 : 1.5);
      const g = z.createRadialGradient(v.x, v.y, 0, v.x, v.y, rad);
      g.addColorStop(0, rgba(v.color, o));
      g.addColorStop(0.25, rgba(v.color, o * 0.5));
      g.addColorStop(1, rgba(v.color, 0));
      z.fillStyle = g;
      z.fillRect(v.x - rad, v.y - rad, rad * 2, rad * 2);
      if (star) {
        const L = v.rad * 2.6 * (0.5 + 0.5 * o);
        z.fillStyle = rgba(v.color, Math.min(1, o * 1.1));
        z.beginPath();
        for (let i = 0; i < 8; i++) {
          const q = (i * Math.PI) / 4;
          const d = i % 2 ? L * 0.06 : L;
          z.lineTo(v.x + Math.cos(q) * d, v.y + Math.sin(q) * d);
        }
        z.fill();
      }
    }
    stamp(out, layer, a, 1, 'lighter');
  };
}

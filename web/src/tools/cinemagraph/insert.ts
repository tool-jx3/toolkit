/** 換掉圖的一塊：電視裡的影片（四個角貼進去）、眨眼（先畫好閉眼與半閉的樣子） */
import { blurCanvas } from '@/core/scene';
import { createRandom } from '@/core/timeline';
import type { Layer } from '@/core/vector/stage';
import { type Area, type Ctx, ctxOf, halo, type Plate, sheet } from './area';
import type { Spot } from './model';
import {
  blinkTimes,
  boxOf,
  clamp,
  cycles,
  DEG,
  filmTime,
  fract,
  lidAt,
  lumOf,
  mapPoint,
  type Pt,
  quadToUnit,
  roundPoly,
  TAU,
} from './rules';
import type { Paint } from './warp';

type Pic = CanvasImageSource & { width: number; height: number };
/** 拆成一格一格的影片或動圖 */
/** 影片裡要播的那一段（從設定的開始時間算起），每一格間隔一樣（films.ts 準備） */
export interface Film {
  frames: readonly Pic[];
  /** 秒 */
  duration: number;
}

/* ---------- 畫面裡的畫面 ---------- */

function cover(x: Ctx, pic: Pic, w: number, h: number, zoom = 1): void {
  const k = Math.max(w / pic.width, h / pic.height) * zoom;
  x.drawImage(
    pic,
    (w - pic.width * k) / 2,
    (h - pic.height * k) / 2,
    pic.width * k,
    pic.height * k,
  );
}
const side = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** 沒有放影片時的內建畫面 */
function snow(count: number, w: number, h: number): Layer[] {
  const [sw, sh] = [Math.max(24, Math.round(w / 2.5)), Math.max(16, Math.round(h / 2.5))];
  return Array.from({ length: count }, (_, k) => {
    const c = sheet(sw, sh);
    const x = ctxOf(c);
    const img = x.createImageData(sw, sh);
    const r = createRandom(`noise${k}`);
    for (let i = 0; i < sw * sh; i++) {
      const v = 30 + 200 * r.next() ** 1.4;
      img.data.set([v, v, v * 1.04, 255], i * 4);
    }
    x.putImageData(img, 0, 0);
    return c;
  });
}
/** 心電圖：一下一下往左跑 */
function pulse(x: Ctx, w: number, h: number, u: number, n: number, color: string): void {
  x.fillStyle = '#04100c';
  x.fillRect(0, 0, w, h);
  x.strokeStyle = color;
  x.globalAlpha = 0.16;
  x.lineWidth = 1;
  x.beginPath();
  for (let i = 1; i < 8; i++) {
    x.moveTo((w * i) / 8, 0);
    x.lineTo((w * i) / 8, h);
    x.moveTo(0, (h * i) / 8);
    x.lineTo(w, (h * i) / 8);
  }
  x.stroke();
  const beat = (p: number) => {
    const g = (c: number, s: number, k: number) => k * Math.exp(-(((p - c) / s) ** 2));
    return (
      g(0.22, 0.035, 0.12) +
      g(0.38, 0.012, -0.16) +
      g(0.42, 0.013, 1) +
      g(0.46, 0.014, -0.3) +
      g(0.66, 0.05, 0.2)
    );
  };
  const line = (from: number, to: number, alpha: number) => {
    x.globalAlpha = alpha;
    x.beginPath();
    for (let i = from; i <= to; i += 1) {
      const y = h * 0.6 - beat(fract((i / w) * 2.5)) * h * 0.42;
      if (i === from) x.moveTo(i, y);
      else x.lineTo(i, y);
    }
    x.stroke();
  };
  /* 掃過去的亮點，後面慢慢變暗 */
  const head = fract(u * n) * w;
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.lineWidth = Math.max(1.4, h * 0.022);
  for (let i = 0; i < 12; i++) {
    const [b, c] = [head - (w * 0.85 * (i + 1)) / 12, head - (w * 0.85 * i) / 12];
    const o = (1 - i / 12) ** 0.8;
    if (c > 0) line(Math.max(0, Math.floor(b)), Math.floor(c), o);
    if (b < 0) line(Math.floor(Math.max(0, b + w)), Math.floor(Math.min(w, c + w)), o);
  }
  x.globalAlpha = 1;
  x.fillStyle = '#ffffff';
  x.beginPath();
  x.arc(head, h * 0.6 - beat(fract((head / w) * 2.5)) * h * 0.42, h * 0.028, 0, TAU);
  x.fill();
}

export function screen(
  plate: Plate,
  a: Area,
  s: Spot,
  T: number,
  film: Film | null,
  picture: Pic | null,
): Paint | null {
  const { W, H, U } = plate;
  const quad = s.points.map(([x, y]): Pt => [x * W, y * H]);
  const m = quadToUnit(quad);
  if (!m) return null;
  const [q0, q1, q2, q3] = quad as [Pt, Pt, Pt, Pt];
  const cw = clamp(Math.round((side(q0, q1) + side(q3, q2)) / 2), 16, 1280);
  const ch = clamp(Math.round((side(q0, q3) + side(q1, q2)) / 2), 16, 1280);
  /* 每個像素拿畫面的哪裡 */
  const map = new Float32Array(a.w * a.h * 2);
  for (let j = 0; j < a.h; j++)
    for (let i = 0; i < a.w; i++) {
      const [u, v] = mapPoint(m, a.x + i + 0.5, a.y + j + 0.5);
      const o = (j * a.w + i) * 2;
      map[o] = clamp((s.flip ? 1 - u : u) * cw - 0.5, 0, cw - 1.001);
      map[o + 1] = clamp(v * ch - 0.5, 0, ch - 1.001);
    }
  const page = sheet(cw, ch);
  const px = ctxOf(page, true);
  const layer = sheet(a.w, a.h);
  const img = ctxOf(layer).createImageData(a.w, a.h);
  const n = s.n as Record<string, number>;
  const noise =
    s.style === 'noise' || (s.style === 'film' && !film?.frames.length) ? snow(6, cw, ch) : [];
  const tick = noise.length ? Math.max(1, Math.round((T * 15) / noise.length)) * noise.length : 1;
  const beats = cycles(0.5, T);
  const rows = Math.max(6, Math.round(ch / 4.5));
  const glow = n.spill! > 0 ? halo(a, U, 0.03 + 0.001 * n.spill!, '#ffffff') : null;
  const tiny = sheet(1, 1);

  const content = (t: number) => {
    px.globalAlpha = 1;
    px.fillStyle = '#000';
    px.fillRect(0, 0, cw, ch);
    px.imageSmoothingQuality = 'high';
    if (noise.length)
      px.drawImage(noise[Math.floor((t / T) * tick + 1e-6) % noise.length]!, 0, 0, cw, ch);
    else if (s.style === 'film' && film) {
      const at = (sec: number) =>
        film.frames[
          clamp(
            Math.floor((sec / film.duration) * film.frames.length + 1e-6),
            0,
            film.frames.length - 1,
          )
        ]!;
      const f = filmTime(t, T, film.duration, n.rate!, 0);
      cover(px, at(f.a), cw, ch);
      if (f.mix > 0) {
        px.globalAlpha = f.mix;
        cover(px, at(f.b), cw, ch);
        px.globalAlpha = 1;
      }
    } else if (s.style === 'image' && picture) {
      const k = 1 + (n.zoom! / 100) * 0.35 * (0.5 - 0.5 * Math.cos((t / T) * TAU));
      cover(px, picture, cw, ch, k);
    } else if (s.style === 'image') {
      const g = px.createLinearGradient(0, 0, cw, ch);
      g.addColorStop(0, '#31507d');
      g.addColorStop(1, '#0d1626');
      px.fillStyle = g;
      px.fillRect(0, 0, cw, ch);
    } else pulse(px, cw, ch, t / T, beats, s.color);
    if (n.blur! > 0) blurCanvas(page, (n.blur! / 100) * Math.max(cw, ch) * 0.05);
  };
  return (out, t) => {
    content(t);
    if (glow) {
      const x = ctxOf(tiny, true);
      x.imageSmoothingQuality = 'high';
      x.drawImage(page, 0, 0, 1, 1);
      const c = x.getImageData(0, 0, 1, 1).data;
      glow.tint(`rgb(${c[0]},${c[1]},${c[2]})`);
      glow.draw(out, (n.spill! / 100) * (n.bright! / 100) * 1.1);
    }
    const src = px.getImageData(0, 0, cw, ch).data;
    const to = img.data;
    const { alpha } = a;
    const row = cw * 4;
    const bright = n.bright! / 100;
    const dim = n.lines! / 100;
    const roll = fract((t / T) * cycles(0.25, T));
    for (let i = 0; i < alpha.length; i++) {
      const o = i * 4;
      const mk = alpha[i]!;
      if (!mk) {
        to[o + 3] = 0;
        continue;
      }
      const x = map[i * 2]!;
      const y = map[i * 2 + 1]!;
      const x0 = x | 0;
      const y0 = y | 0;
      const u = x - x0;
      const v = y - y0;
      const p = (y0 * cw + x0) * 4;
      const q = p + row;
      const a0 = (1 - u) * (1 - v);
      const a1 = u * (1 - v);
      const a2 = (1 - u) * v;
      const a3 = u * v;
      let k = bright;
      if (dim > 0) {
        const f = y / ch;
        const band = f - roll < 0 ? f - roll + 1 : f - roll;
        k *= 1 - dim * 0.4 * (0.5 + 0.5 * Math.sin(f * rows * TAU)) + (band > 0.9 ? dim * 0.18 : 0);
      }
      to[o] = (src[p]! * a0 + src[p + 4]! * a1 + src[q]! * a2 + src[q + 4]! * a3) * k;
      to[o + 1] = (src[p + 1]! * a0 + src[p + 5]! * a1 + src[q + 1]! * a2 + src[q + 5]! * a3) * k;
      to[o + 2] = (src[p + 2]! * a0 + src[p + 6]! * a1 + src[q + 2]! * a2 + src[q + 6]! * a3) * k;
      to[o + 3] = mk;
    }
    ctxOf(layer).putImageData(img, 0, 0);
    out.save();
    out.globalAlpha = n.alpha! / 100;
    out.drawImage(layer, a.x, a.y);
    out.restore();
  };
}

/* ---------- 眨眼 ---------- */

const middle = (list: number[][]): number[] => {
  const s = [...list].sort((p, q) => lumOf(p[0]!, p[1]!, p[2]!) - lumOf(q[0]!, q[1]!, q[2]!));
  return s[Math.floor(s.length * 0.6)] ?? [242, 205, 184];
};
/** 皮膚：眼睛下面一圈的顏色；線：眼睛裡最暗的顏色 */
export function eyeColors(
  plate: Plate,
  a: Area,
  pts: readonly Pt[],
): { skin: number[]; line: number[] } {
  const b = boxOf(pts);
  const d = plate.rgba;
  const at = (x: number, y: number): number[] => {
    const o =
      (clamp(Math.round(y), 0, plate.H - 1) * plate.W + clamp(Math.round(x), 0, plate.W - 1)) * 4;
    return [d[o]!, d[o + 1]!, d[o + 2]!, d[o + 3]!];
  };
  const below: number[][] = [];
  for (let i = 0; i <= 24; i++)
    for (const k of [0.12, 0.22, 0.32]) {
      const v = at(b.x + (b.w * (i + 2)) / 28, b.y + b.h + Math.max(2, b.h * k));
      if (v[3]! > 200) below.push(v);
    }
  const inside: number[][] = [];
  const step = Math.max(1, Math.floor(Math.sqrt((a.w * a.h) / 4000)));
  for (let j = 0; j < a.h; j += step)
    for (let i = 0; i < a.w; i += step)
      if (a.alpha[j * a.w + i]! > 200) inside.push(at(a.x + i, a.y + j));
  inside.sort((p, q) => lumOf(p[0]!, p[1]!, p[2]!) - lumOf(q[0]!, q[1]!, q[2]!));
  const dark = inside.slice(0, Math.max(1, Math.round(inside.length * 0.06)));
  return {
    skin: middle(below),
    line: [0, 1, 2].map((c) => dark.reduce((v, p) => v + p[c]!, 0) / Math.max(1, dark.length)),
  };
}
const css = (c: readonly number[]) => `rgb(${c.slice(0, 3).map(Math.round).join(',')})`;

export function blink(
  plate: Plate,
  a: Area,
  s: Spot,
  T: number,
  shut: Pic | null,
  half: Pic | null,
): Paint {
  const { W, H } = plate;
  const n = s.n as Record<string, number>;
  /* 兩隻眼睛設定一樣就一起眨：時間只看「幾秒眨一次」和亂數 */
  const times = blinkTimes(T, n.every!, n.length!, n.double!, s.seed);
  const closed = sheet(a.w, a.h);
  const mid = sheet(a.w, a.h);
  if (s.style === 'image' && shut) {
    const put = (c: Layer, pic: Pic, alpha = 1) => {
      const x = ctxOf(c);
      x.imageSmoothingQuality = 'high';
      x.globalAlpha = alpha;
      x.drawImage(pic, -a.x, -a.y, W, H);
      x.globalAlpha = 1;
    };
    put(closed, shut);
    if (half) put(mid, half);
    else {
      ctxOf(mid).drawImage(plate.crop(a), 0, 0);
      put(mid, shut, 0.5);
    }
  } else {
    const raw = s.points.map(([x, y]): Pt => [x * W, y * H]);
    const pts = s.round ? roundPoly(raw) : raw;
    const b = boxOf(pts);
    const auto = eyeColors(plate, a, pts);
    const skin = s.auto ? css(auto.skin) : s.color;
    const ink = s.auto2 ? css(auto.line.map((v) => v * 0.85)) : s.color2;
    const thick = b.w * (0.012 + 0.0011 * n.line!);
    const draw = (c: Layer, low: number, bow: number, open: boolean) => {
      const x = ctxOf(c);
      const [cx, cy] = [b.x + b.w / 2, b.y + (b.h * low) / 100];
      if (open) x.drawImage(plate.crop(a), 0, 0);
      x.translate(cx - a.x, cy - a.y);
      x.rotate(n.angle! * DEG);
      const r = b.w * 0.47;
      const d = bow * b.h * 0.7;
      x.fillStyle = skin;
      x.beginPath();
      if (open) {
        /* 只蓋住線以上的眼睛 */
        x.moveTo(-b.w, -b.h * 2);
        x.lineTo(b.w, -b.h * 2);
        x.lineTo(b.w, 0);
        x.lineTo(r, 0);
        x.quadraticCurveTo(0, d * 2, -r, 0);
        x.lineTo(-b.w, 0);
        x.closePath();
      } else x.rect(-b.w * 2, -b.h * 3, b.w * 4, b.h * 6);
      x.fill();
      /* 中間粗、兩頭細 */
      x.fillStyle = ink;
      x.beginPath();
      x.moveTo(-r, 0);
      x.quadraticCurveTo(0, d * 2 - thick, r, 0);
      x.quadraticCurveTo(0, d * 2 + thick * 1.4, -r, 0);
      x.fill();
      x.lineWidth = thick * 0.35;
      x.strokeStyle = ink;
      x.lineJoin = 'round';
      x.stroke();
      x.setTransform(1, 0, 0, 1, 0, 0);
    };
    draw(closed, n.low!, n.curve! / 100, false);
    draw(mid, n.low! * 0.62, -Math.abs(n.curve! / 100) * 0.35, true);
  }
  for (const c of [closed, mid]) {
    const x = ctxOf(c);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(a.mask, 0, 0);
    x.globalCompositeOperation = 'source-over';
  }
  return (out, t) => {
    const lid = lidAt(t, times, n.length!);
    if (!lid) return;
    if (!plate.opaque) {
      out.save();
      out.globalCompositeOperation = 'destination-out';
      out.drawImage(a.mask, a.x, a.y);
      out.restore();
    }
    out.drawImage(lid === 2 ? closed : mid, a.x, a.y);
  };
}

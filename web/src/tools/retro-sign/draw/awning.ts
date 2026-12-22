/**
 * 遮雨棚：從牆上斜斜撐出來的帆布，直條紋；前緣垂下一段布（垂片），店名寫在這裡，下緣是波浪或直邊。
 * 正面看過去，斜面是上窄下寬的梯形，骨架的位置繃緊、中間微微下垂。
 */
import { drawText, emLength, fitText, shift, type TextBlock, typedRows, wrapSmall } from '../text';
import { drawIcon } from './face';
import type { Job, Piece } from './job';
import { BAND, type Box, clamp01, fillBox, hexRgb, linear, ramp, sheet, stamp } from './kit';
import { weatherMetal } from './metal';
import { grain, rand } from './noise';

/** 斜面看到的高、垂片的高（小字三行時再長一點） */
const SLOPE = 290;
const FLAP = 138;
/** 上緣比下緣每邊窄多少 */
const TAPER = 58;
const BAR = 20;

interface Plan {
  w: number;
  stripe: number;
  count: number;
  name: TextBlock;
  icon: Box | null;
  sub: TextBlock | null;
  notes: TextBlock[];
  /** 垂片的高：小字三行時長一點 */
  flap: number;
}

function planAwning(job: Job): Plan {
  const { text } = job;
  const name = typedRows(text.name).join('　');
  const h = 88;
  const em = Math.max(1, emLength(name, job.name));
  const nameW = name ? Math.min(1100, em * h * 1.28) : 0;
  const sub = text.sub.trim();
  const notes = typedRows(text.notes).slice(0, 3);
  const subW = sub ? Math.min(330, emLength(sub, job.small) * 40 * 1.15 + 10) : 0;
  /* 副標太長時分行，字小一號 */
  const one = sub ? wrapSmall(sub, job.small, subW, 42, { air: 0.3 }) : null;
  const side = one && one.lines > 1 ? wrapSmall(sub, job.small, subW, 36, { air: 0.3 }) : one;
  /* 副標或小字有三行：垂片長一點 */
  const deep = Math.max(notes.length, side?.lines ?? 0) > 2;
  const flap = deep ? FLAP + 34 : FLAP;
  const noteW = notes.length
    ? Math.min(
        420,
        Math.max(...notes.map((n) => emLength(n, job.small))) *
          (notes.length > 1 ? 34 : 40) *
          1.12 +
          10,
      )
    : 0;
  const iconW = text.icon !== 'none' ? 96 : 0;
  const gap = 46;
  const parts = [iconW, subW, nameW, noteW].filter((v) => v > 0);
  const content = parts.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
  const least = Math.max(960, content + 130);
  /* 條紋是奇數條，兩邊同色 */
  let count = Math.round(least / 76);
  if (count % 2 === 0) count++;
  const w = Math.max(least, count * 70);
  const stripe = w / count;
  let x = (w - content) / 2;
  const y = SLOPE + (flap - h) / 2 - 6;
  const next = (width: number) => {
    const at = x;
    x += width + gap;
    return at;
  };
  const icon = iconW
    ? { x: next(iconW), y: SLOPE + (flap - iconW) / 2 - 4, w: iconW, h: iconW }
    : null;
  const subBlock = side
    ? shift(side.block, next(subW), SLOPE + (flap - side.h) / 2 - (side.lines > 2 ? 12 : 6))
    : null;
  const nameBlock = shift(
    fitText(name, job.name, nameW, h, { rows: 1, air: 0.4, squeeze: 0.6 }),
    name ? next(nameW) : 0,
    y,
  );
  const nx = notes.length ? next(noteW) : 0;
  const nh = notes.length > 2 ? 33 : notes.length > 1 ? 35 : 42;
  const total = notes.length * nh + (notes.length - 1) * 7;
  return {
    w,
    stripe,
    count,
    name: nameBlock,
    icon,
    sub: subBlock,
    flap,
    notes: notes.map((n, i) =>
      shift(
        fitText(n, job.small, noteW, nh, { rows: 1, air: 0.3 }),
        nx,
        SLOPE + (flap - total) / 2 - (notes.length > 2 ? 12 : 6) + i * (nh + 7),
      ),
    ),
  };
}

export function awning(job: Job): Piece {
  const look = job.doc.looks.awning;
  const p = planAwning(job);
  const { w, stripe, flap } = p;
  const bounds: Box = { x: 0, y: -BAR, w, h: SLOPE + flap + BAR + 6 };
  return {
    bounds,
    reach: 0,
    stand: 30,
    *make() {
      const { k, seed } = job;
      const area: Box = { x: 0, y: 0, w, h: SLOPE + flap + 6 };
      /* 攤平的布：條紋與字 */
      const flat = sheet(area, k);
      const { ctx } = flat;
      ctx.fillStyle = look.colors.trim;
      ctx.fillRect(-2, -2, w + 4, area.h + 4);
      ctx.fillStyle = look.colors.ground;
      for (let i = 0; i < p.count; i += 2) ctx.fillRect(i * stripe, -2, stripe, SLOPE + 2);
      /* 垂片的下緣滾一條邊 */
      ctx.fillStyle = look.colors.ink;
      if (p.icon && job.text.icon !== 'none')
        drawIcon(ctx, job.text.icon, p.icon, look.colors.ink, k);
      if (p.sub) drawText(ctx, p.sub);
      drawText(ctx, p.name);
      for (const n of p.notes) drawText(ctx, n);
      const from = ctx.getImageData(0, 0, flat.w, flat.h).data;

      const s = sheet(area, k);
      const img = s.ctx.createImageData(s.w, s.h);
      const fade = job.wear('fade');
      const stain = job.wear('stain');
      const hole = job.wear('hole');
      const edge = hexRgb(look.colors.ground);
      const cloud = grain(seed, 291, { size: 240 });
      const crease = grain(seed, 292, { size: 90, sy: 3.4 });
      const run = grain(seed, 293, { size: 46, sy: 12 });
      const rip = grain(seed, 294, { size: 150 });
      const fine = grain(seed, 295, { size: 7 });
      const [n1, n2, n3, n4, n5] = [0, 1, 2, 3, 4].map(() => new Float32Array(s.w));
      const bays = Math.max(2, Math.round(w / 420));
      const bay = w / bays;
      const waves = p.count;
      const step = 1 / k;
      const flutter = rand(seed, 296) * 6;
      for (let row = 0; row < s.h; row++) {
        if (row % BAND === 0) yield;
        const y = (s.py + row + 0.5) * step;
        const x0 = (s.px + 0.5) * step;
        cloud(n1, s.w, x0, y, step);
        crease(n2, s.w, x0, y, step);
        run(n3, s.w, x0, y, step);
        rip(n4, s.w, x0, y, step);
        fine(n5, s.w, x0, y, step);
        const hung = y >= SLOPE;
        const t = clamp01(y / SLOPE);
        const side = hung ? 0 : TAPER * (1 - t);
        for (let i = 0; i < s.w; i++) {
          const x = x0 + i * step;
          const inside = Math.min(x - side, w - side - x);
          let alpha = clamp01(inside * k + 0.5);
          if (alpha <= 0) continue;
          /* 斜面：上面的條紋收窄 */
          let sx = hung ? x : ((x - side) / (w - side * 2)) * w;
          const u = sx / bay - Math.floor(sx / bay);
          const sag = Math.sin(u * Math.PI);
          const swing =
            Math.sin((sx / stripe) * Math.PI * 0.55 + flutter) * 0.6 +
            Math.sin(sx / 61 + flutter * 2) * 0.4;
          let f: number;
          let trim = 0;
          if (hung) {
            const v = y - SLOPE;
            /* 下緣：波浪（每條紋一個半圓）或直邊 */
            const c = (sx / stripe) * (waves / p.count);
            const q = (c - Math.floor(c) - 0.5) * 2;
            const lip = look.wave
              ? flap - stripe * 0.5 + stripe * 0.46 * Math.sqrt(Math.max(0, 1 - q * q * 0.98))
              : flap - 6 + swing * 2;
            const left = lip - v;
            alpha *= clamp01(left * k + 0.5);
            if (left < 7.5) trim = 1;
            sx += swing * 2.4 * (v / flap);
            f =
              (0.86 + 0.1 * swing * (v / flap) - 0.05 * (v / flap)) *
              (v < 7 ? 0.62 + 0.36 * (v / 7) : 1);
          } else {
            /* 斜面朝上，比垂片亮；骨架的地方繃緊有一條亮線，中間下垂的地方暗 */
            const rib = Math.exp(-((Math.min(u, 1 - u) * bay) ** 2) / 70);
            f =
              1.08 -
              0.1 * sag * (0.3 + 0.7 * t) +
              0.1 * rib +
              0.12 * (n2[i] - 0.5) * (0.4 + 0.6 * t);
            f *= 0.8 + 0.2 * ramp(y, 0, 34);
            /* 前緣的管子撐起一條亮邊 */
            if (y > SLOPE - 13) f *= 1.12;
          }
          if (alpha <= 0) continue;
          /* 條紋的縫線 */
          const seam = Math.abs(sx / stripe - Math.round(sx / stripe)) * stripe;
          if (!hung && seam < 1.6) f *= 0.84;
          if (hole > 0) {
            const low = hung ? 1 : t;
            const v = n4[i] + 0.05 * (n5[i] - 0.5) + 0.12 * low;
            const h = ramp(v, 1.17 - 0.25 * hole, 1.18 - 0.25 * hole);
            if (h > 0) alpha *= 1 - h;
            else if (v > 1.155 - 0.25 * hole) f *= 1.16;
          }
          if (alpha <= 0) continue;
          const o = (row < flat.h ? row : flat.h - 1) * flat.w * 4;
          const ax = Math.min(flat.w - 1.001, Math.max(0, sx * k - 0.5));
          const x1 = Math.floor(ax);
          const q = ax - x1;
          const a = o + x1 * 4;
          let R = from[a] + (from[a + 4] - from[a]) * q;
          let G = from[a + 1] + (from[a + 5] - from[a + 1]) * q;
          let B = from[a + 2] + (from[a + 6] - from[a + 2]) * q;
          if (trim) [R, G, B] = edge;
          if (fade > 0) {
            const m = fade * (hung ? 0.34 : 0.62 - 0.26 * t) * (0.4 + 0.7 * n1[i]);
            R += (206 - R) * m;
            G += (200 - G) * m;
            B += (180 - B) * m;
          }
          if (stain > 0) {
            const m =
              stain *
              (0.42 * ramp(n3[i], 0.48, 1) * (0.35 + 0.65 * (hung ? 1 : t)) +
                (hung
                  ? 0.16 + 0.3 * ramp(y - SLOPE, flap * 0.5, flap)
                  : 0.42 * ramp(t, 0.72, 1) * n1[i]));
            R += (70 - R) * m;
            G += (64 - G) * m;
            B += (46 - B) * m;
          }
          f *= 0.98 + 0.05 * (n5[i] - 0.5);
          const at = (row * s.w + i) * 4;
          img.data[at] = R * f;
          img.data[at + 1] = G * f;
          img.data[at + 2] = B * f;
          img.data[at + 3] = alpha * 255;
        }
      }
      s.ctx.putImageData(img, 0, 0);

      /* 牆上的壓條 */
      const all = sheet(bounds, k);
      stamp(all, s);
      const bar: Box = { x: TAPER - 16, y: -BAR, w: w - TAPER * 2 + 32, h: BAR + 8 };
      const top = sheet(bar, k);
      fillBox(
        top.ctx,
        bar,
        3,
        linear(top.ctx, 0, bar.y, 0, bar.y + bar.h, [
          [0, '#b5b6b0'],
          [0.3, '#8f918c'],
          [1, '#4b4d4a'],
        ]),
      );
      yield* weatherMetal(top, {
        box: bar,
        radius: 3,
        holes: Array.from({ length: bays + 1 }, (_, i) => ({
          x: bar.x + 18 + ((bar.w - 36) * i) / bays,
          y: bar.y + bar.h / 2,
          r: 4,
        })),
        seed: seed + 31,
        chip: job.wear('rust') * 0.9,
        rust: job.wear('rust'),
        fade: 0,
        stain: stain * 0.5,
        coat: 'paint',
      });
      stamp(all, top);
      return { parts: [{ art: all, lift: 58, out: 30 }] };
    },
  };
}

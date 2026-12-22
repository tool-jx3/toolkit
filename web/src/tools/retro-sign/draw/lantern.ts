/**
 * 燈籠：竹骨撐起來的紙，上下各一個黑圈。筒形或圓形，可以整個店名寫在一個燈籠上，或一個字一個燈籠。
 * 字先寫在攤平的紙上，再照曲面捲起來；亮著的時候光從裡面透出來，竹骨和字是影子。
 */
import { drawText, fitText, shift, splitRows, typedRows, wrapSmall } from '../text';
import { type Patch, patchesIn } from './cloth';
import { drawIcon } from './face';
import type { Job, Lit, Piece } from './job';
import {
  alphaOf,
  BAND,
  type Box,
  blurField,
  clamp01,
  halo,
  hexRgb,
  inset,
  linear,
  lumaOf,
  type Rgb,
  ramp,
  rgbCss,
  type Sheet,
  sameSheet,
  sheet,
  spread,
  toEmission,
  type Work,
} from './kit';
import { grain, rand } from './noise';

/** 燈泡的顏色 */
const BULB: Rgb = [255, 206, 138];

interface Paper {
  /** 第幾盞燈 */
  lamp: number;
  /** 紙的範圍（最寬處） */
  box: Box;
  round: boolean;
  draw: (s: Sheet) => void;
}

interface Plan {
  papers: Paper[];
  bounds: Box;
  /** 掛燈籠的繩子（一字一個時橫的一條） */
  line: { x0: number; x1: number; y: number } | null;
}

const RING = 30;
const TOP = 62;
const FOOT = 40;

/** 攤平的紙比看得到的寬：半個圓周 */
const FLAT = Math.PI / 2;

function planLanterns(job: Job): Plan {
  const look = job.doc.looks.lantern;
  const round = look.shape === 'round';
  const ink = look.colors.ink;
  const icon = job.text.icon;
  if (look.each) {
    const chars = Array.from(job.text.name.replace(/\s/g, '')) as string[];
    const count = Math.max(1, chars.length + (icon !== 'none' ? 1 : 0));
    const w = round ? 262 : 216;
    const h = round ? 292 : 330;
    const gap = 44;
    const rows = count > 7 ? 2 : 1;
    const per = Math.ceil(count / rows);
    const papers: Paper[] = [];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / per);
      const inRow = Math.min(per, count - row * per);
      const x = (i - row * per) * (w + gap) + ((per - inRow) * (w + gap)) / 2;
      const box: Box = { x, y: row * (h + TOP + FOOT + 40), w, h };
      const isIcon = i >= chars.length;
      papers.push({
        lamp: i,
        box,
        round,
        draw: (s) => {
          const size = w * (round ? 0.74 : 0.8);
          if (isIcon) {
            if (icon !== 'none')
              drawIcon(
                s.ctx,
                icon,
                {
                  x: x + (w - size * 0.86) / 2,
                  y: box.y + (h - size * 0.86) / 2,
                  w: size * 0.86,
                  h: size * 0.86,
                },
                ink,
                s.k,
              );
            return;
          }
          s.ctx.fillStyle = ink;
          const b = fitText(chars[i] ?? '', job.name, size, size, { rows: 1 });
          drawText(s.ctx, shift(b, x + (w - size) / 2, box.y + (h - size) / 2));
        },
      });
    }
    const last = papers[papers.length - 1].box;
    const wide = per * (w + gap) - gap;
    return {
      papers,
      bounds: { x: -30, y: -TOP - 22, w: wide + 60, h: last.y + h + FOOT + TOP + 22 },
      line: { x0: -30, x1: wide + 30, y: -TOP - 10 },
    };
  }
  const typed = typedRows(job.text.name);
  /* 太長的寫成兩行，燈籠才不會變成一根管子 */
  const rows =
    typed.length === 1 && Array.from(typed[0]).length > 7 ? splitRows(typed[0], 2) : typed;
  const n = Math.max(1, ...rows.map((r) => Array.from(r).length));
  const sub = job.text.sub.trim();
  const cols = Math.max(1, rows.length);
  const letter = 200;
  const w = Math.max(round ? 440 : 330, cols * letter * 1.16 + (round ? 200 : 90));
  /* 沒有店名：圖案放在店名的位置，畫大一點 */
  const crest = icon !== 'none' && typed.length > 0;
  const foot = sub ? wrapSmall(sub, job.small, w * (round ? 0.62 : 0.7), 46, { air: 0.7 }) : null;
  const extra = (crest ? 118 : 0) + (foot ? foot.h + 20 : 0);
  const textH = Math.min(1500, n * letter * 1.02);
  const h = Math.max(round ? w * 1.02 : w * 1.25, textH + extra + (round ? 190 : 120));
  const box: Box = { x: 0, y: 0, w, h };
  return {
    papers: [
      {
        lamp: 0,
        box,
        round,
        draw: (s) => {
          let y = (h - textH - extra) / 2;
          if (crest) {
            drawIcon(s.ctx, icon, { x: w / 2 - 50, y: y - 6, w: 100, h: 100 }, ink, s.k);
            y += 118;
          } else if (icon !== 'none')
            drawIcon(
              s.ctx,
              icon,
              { x: w / 2 - 100, y: y + textH / 2 - 100, w: 200, h: 200 },
              ink,
              s.k,
            );
          s.ctx.fillStyle = ink;
          const b = fitText(rows.join('\n'), job.name, cols * letter * 1.06, textH, {
            vertical: true,
            rows: 1,
            squeeze: 0.6,
          });
          drawText(s.ctx, shift(b, (w - cols * letter * 1.06) / 2, y));
          if (foot) drawText(s.ctx, shift(foot.block, w * (round ? 0.19 : 0.15), y + textH + 18));
        },
      },
    ],
    bounds: { x: -14, y: -TOP - 34, w: w + 28, h: h + TOP + FOOT + 34 },
    line: null,
  };
}

/** 紙在這個高度（−1～1）的半寬，最寬處是 1 */
function girth(v: number, round: boolean): number {
  const a = Math.abs(v);
  if (round) return 0.36 + 0.64 * Math.sqrt(Math.max(0, 1 - (a * 0.94) ** 2.1));
  return 0.62 + 0.38 * Math.sqrt(Math.max(0, 1 - a ** 5.5));
}

/** 燈籠的補丁：糊上去的紙片（四邊不整齊、柔一點），回傳每個像素多厚（0～1） */
function paperPatches(like: Sheet, list: readonly Patch[]): Float32Array {
  const s = sameSheet(like);
  const { ctx } = s;
  ctx.fillStyle = '#000';
  list.forEach((p, i) => {
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
    ctx.rotate(p.turn);
    ctx.beginPath();
    /* 手撕的邊：每一邊幾個點，往裡或往外一點 */
    const corner: [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    corner.forEach(([ax, ay], side) => {
      const [bx, by] = corner[(side + 1) % 4];
      for (let j = 0; j < 6; j++) {
        const t = j / 6;
        const out = 1 + (rand(i * 31 + side, 285, j) - 0.5) * 0.07;
        ctx.lineTo((ax + (bx - ax) * t) * (p.w / 2) * out, (ay + (by - ay) * t) * (p.h / 2) * out);
      }
    });
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  return blurField(alphaOf(s), s.w, s.h, 1.5 * s.k);
}

interface Rolled {
  cold: Sheet;
  hot: Sheet;
}

/** 把攤平的紙捲成燈籠：同時算出不亮與亮著的樣子 */
function* roll(job: Job, p: Paper, n: number): Work<Rolled> {
  const { k, seed } = job;
  const { ground, ink } = job.doc.looks.lantern.colors;
  const { box: b } = p;
  const wide = b.w * FLAT;
  const flatBox: Box = { x: b.x + b.w / 2 - wide / 2, y: b.y, w: wide, h: b.h };
  const flat = sheet(flatBox, k);
  flat.ctx.fillStyle = ground;
  flat.ctx.fillRect(flatBox.x - 2, flatBox.y - 2, wide + 4, b.h + 4);
  p.draw(flat);
  const from = flat.ctx.getImageData(0, 0, flat.w, flat.h).data;
  const patch = job.wear('patch');
  const layer =
    patch > 0
      ? paperPatches(flat, patchesIn(inset(b, b.w * 0.05, 0), seed + n * 7, patch, 3))
      : null;
  const cold = sheet(b, k);
  const hot = sheet(b, k);
  const c = cold.ctx.createImageData(cold.w, cold.h);
  const g = hot.ctx.createImageData(hot.w, hot.h);
  const ribs = Math.max(9, Math.round(b.h / 25));
  const paper = hexRgb(ground);
  const dark = lumaOf(hexRgb(ink)) < lumaOf(paper);
  const yellow = job.wear('yellow');
  const stain = job.wear('stain');
  const hole = job.wear('hole');
  const wrinkle = grain(seed + n * 3, 281, { size: 40, sy: 0.6 });
  const fibre = grain(seed + n * 3, 282, { size: 9, sx: 2.6 });
  const cloud = grain(seed + n * 3, 283, { size: 200 });
  const rip = grain(seed + n * 3, 284, { size: 74, sy: 0.8 });
  const [n1, n2, n3, n4] = [0, 1, 2, 3].map(() => new Float32Array(cold.w));
  const step = 1 / k;
  const mid = b.x + b.w / 2;
  for (let row = 0; row < cold.h; row++) {
    if (row % BAND === 0) yield;
    const y = (cold.py + row + 0.5) * step;
    const x0 = (cold.px + 0.5) * step;
    wrinkle(n1, cold.w, x0, y, step);
    fibre(n2, cold.w, x0, y, step);
    cloud(n3, cold.w, x0, y, step);
    rip(n4, cold.w, x0, y, step);
    const t = (y - b.y) / b.h;
    if (t < 0 || t > 1) continue;
    const v = t * 2 - 1;
    /* 竹骨之間的紙往外鼓 */
    const rr = t * ribs;
    const q = rr - Math.floor(rr);
    const puff = Math.sin(q * Math.PI);
    const half = (b.w / 2) * (girth(v, p.round) - 0.012 * (1 - puff));
    const rib = 1 - ramp(Math.min(q, 1 - q), 0.02, 0.1);
    /* 上下的彎：越靠近兩頭，紙越朝上或朝下 */
    const slopeY = p.round ? v * 0.95 : Math.sign(v) * Math.abs(v) ** 5;
    const tilt = (q - 0.5) * 1.1 + slopeY;
    for (let i = 0; i < cold.w; i++) {
      const x = x0 + i * step;
      const u = (x - mid) / half;
      const a = clamp01((1 - Math.abs(u)) * half * k + 0.5);
      if (a <= 0) continue;
      const cu = u > 0.999 ? 0.999 : u < -0.999 ? -0.999 : u;
      const theta = Math.asin(cu);
      const nz = Math.sqrt(1 - cu * cu);
      const sx = mid + theta * (b.w / 2) * (0.35 + 0.65 * girth(v, p.round));
      const sy = y;
      const fx = Math.min(flat.w - 1.001, Math.max(0, sx * k - flat.px - 0.5));
      const fy = Math.min(flat.h - 1.001, Math.max(0, sy * k - flat.py - 0.5));
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const ax = fx - ix;
      const ay = fy - iy;
      const o = (iy * flat.w + ix) * 4;
      const o2 = o + flat.w * 4;
      const mix4 = (d: number) =>
        (from[o + d] * (1 - ax) + from[o + 4 + d] * ax) * (1 - ay) +
        (from[o2 + d] * (1 - ax) + from[o2 + 4 + d] * ax) * ay;
      let R = mix4(0);
      let G = mix4(1);
      let B = mix4(2);
      /* 補丁：外面多糊一層新一點的紙，字被蓋淡一點，比較不透光；竹骨照樣撐在底下 */
      const extra = layer ? layer[iy * flat.w + ix] : 0;
      if (extra > 0) {
        R += (paper[0] * 0.97 + 6 - R) * extra * 0.42;
        G += (paper[1] * 0.97 + 6 - G) * extra * 0.42;
        B += (paper[2] * 0.97 + 6 - B) * extra * 0.42;
      }
      if (yellow > 0) {
        const m = yellow * (1 - 0.5 * extra) * (0.3 + 0.55 * n3[i] + 0.2 * Math.abs(v));
        R += (R * 0.9 + 14 - R) * m;
        G += (G * 0.74 + 8 - G) * m;
        B += (B * 0.5 + 4 - B) * m;
      }
      if (stain > 0) {
        const m =
          stain * (0.42 * ramp(n3[i], 0.6, 0.95) + 0.36 * ramp(t, 0.7, 1) * n1[i] + 0.2 * rib);
        R += (74 - R) * m;
        G += (56 - G) * m;
        B += (36 - B) * m;
      }
      /* 不亮：外面來的光，左上亮 */
      const lit =
        0.5 +
        0.5 * clamp01(nz * 0.86 - cu * 0.34 - tilt * 0.3) +
        0.08 * (n1[i] - 0.5) +
        0.05 * (n2[i] - 0.5);
      const f = lit * (1 - 0.34 * rib);
      let cr = R * f;
      let cg = G * f;
      let cb = B * f;
      /* 亮著：靠燈泡的地方（中間偏下）最亮，邊緣的紙斜著看所以暗 */
      const bulb = Math.exp(-(((t - 0.56) / (p.round ? 0.42 : 0.36)) ** 2));
      const through = (0.3 + 1.12 * bulb * nz ** 1.3) * (0.5 + 0.5 * nz) * (0.94 + 0.12 * n2[i]);
      /* 紙有多透：顏色淺的地方透光，墨的地方擋住 */
      const clear = (Math.max(R, G, B) / 255) ** (dark ? 1.5 : 0.8);
      const gain = through * (1 - 0.42 * rib) * (0.1 + 1.2 * clear) * (1 - 0.4 * extra);
      const sat = (ch: number, w: number) => {
        const base = (ch / 255) ** 0.86 * w * gain * 1.2;
        /* 過亮的地方往暖白走 */
        return 255 * (1 - Math.exp(-base * 1.75));
      };
      let hr = sat(R, 1.12);
      let hg = sat(G, BULB[1] / 218);
      let hb = sat(B, BULB[2] / 196);
      if (hole > 0) {
        const h = ramp(
          n4[i] + 0.06 * (n2[i] - 0.5) + 0.06 * Math.abs(v),
          1.09 - 0.25 * hole,
          1.1 - 0.25 * hole,
        );
        if (h > 0) {
          /* 破洞：看得到裡面的竹骨和對面的紙 */
          const inside = rib > 0.3 ? 0.5 : 0.24 + 0.1 * puff;
          cr += (R * inside * 0.7 + 10 - cr) * h;
          cg += (G * inside * 0.7 + 7 - cg) * h;
          cb += (B * inside * 0.7 + 5 - cb) * h;
          const w = rib > 0.3 ? 0.34 : 0.7 + 0.4 * bulb;
          hr += (Math.min(255, 255 * w) - hr) * h;
          hg += (Math.min(255, 204 * w) - hg) * h;
          hb += (Math.min(255, 118 * w) - hb) * h;
        }
      }
      const at = (row * cold.w + i) * 4;
      c.data[at] = cr;
      c.data[at + 1] = cg;
      c.data[at + 2] = cb;
      c.data[at + 3] = a * 255;
      g.data[at] = hr;
      g.data[at + 1] = hg;
      g.data[at + 2] = hb;
      g.data[at + 3] = a * 255;
    }
  }
  cold.ctx.putImageData(c, 0, 0);
  hot.ctx.putImageData(g, 0, 0);
  return { cold, hot };
}

/** 上下的黑圈、提把、繩子 */
function drawRings(job: Job, s: Sheet, p: Paper, hang: number): void {
  const { ctx } = s;
  const { box: b } = p;
  const [r, g, bl] = hexRgb(job.doc.looks.lantern.colors.trim);
  const tone = (f: number, add = 0) => rgbCss([r * f + add, g * f + add, bl * f + add]);
  const mid = b.x + b.w / 2;
  const half = (b.w / 2) * girth(1, p.round) * 1.03;
  const ring = (y: number, h: number, flip: boolean) => {
    const dip = h * 0.34;
    const grad = linear(ctx, mid - half, 0, mid + half, 0, [
      [0, tone(0.5)],
      [0.2, tone(1.2, 34)],
      [0.34, tone(1, 12)],
      [0.72, tone(0.8)],
      [1, tone(0.4)],
    ]);
    ctx.beginPath();
    ctx.moveTo(mid - half, y);
    ctx.quadraticCurveTo(mid, y + (flip ? dip : -dip) * 0.4, mid + half, y);
    ctx.lineTo(mid + half * 0.97, y + h);
    ctx.quadraticCurveTo(mid, y + h + dip, mid - half * 0.97, y + h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,214,.24)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(mid - half * 0.96, y + 3);
    ctx.quadraticCurveTo(mid, y + 3 + (flip ? dip : -dip) * 0.4, mid + half * 0.96, y + 3);
    ctx.stroke();
  };
  /* 繩子與鐵環 */
  ctx.strokeStyle = '#2b2622';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mid, hang);
  ctx.lineTo(mid, b.y - RING - 16);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = '#4c4640';
  ctx.beginPath();
  ctx.moveTo(mid - half * 0.7, b.y - RING * 0.6);
  ctx.quadraticCurveTo(mid - half * 0.5, b.y - RING - 12, mid, b.y - RING - 14);
  ctx.quadraticCurveTo(mid + half * 0.5, b.y - RING - 12, mid + half * 0.7, b.y - RING * 0.6);
  ctx.stroke();
  ring(b.y - RING * 0.72, RING, false);
  ring(b.y + b.h - RING * 0.3, RING, true);
}

export function lantern(job: Job): Piece {
  const plan = planLanterns(job);
  const reach = 300;
  return {
    bounds: plan.bounds,
    reach,
    stand: 44,
    *make() {
      const rolled: Rolled[] = [];
      for (const [i, p] of plan.papers.entries()) rolled.push(yield* roll(job, p, i));
      const cold = sheet(plan.bounds, job.k);
      const { ctx } = cold;
      for (const r of rolled)
        ctx.drawImage(
          r.cold.canvas,
          r.cold.px / job.k,
          r.cold.py / job.k,
          r.cold.w / job.k,
          r.cold.h / job.k,
        );
      const fittings = sheet(plan.bounds, job.k);
      const f = fittings.ctx;
      if (plan.line) {
        /* 橫的一條繩子，兩頭綁在釘子上 */
        const { x0, x1, y } = plan.line;
        f.strokeStyle = '#3a322b';
        f.lineCap = 'round';
        f.lineWidth = 6;
        f.beginPath();
        f.moveTo(x0 + 6, y);
        f.quadraticCurveTo((x0 + x1) / 2, y + 14, x1 - 6, y);
        f.stroke();
      }
      for (const p of plan.papers) {
        const first = p.box.y === 0;
        drawRings(
          job,
          fittings,
          p,
          first ? (plan.line ? plan.line.y + 6 : plan.bounds.y + 12) : p.box.y - TOP - FOOT - 30,
        );
      }
      if (!plan.line) {
        /* 牆上的鐵鉤 */
        const x = plan.papers[0].box.x + plan.papers[0].box.w / 2;
        const y = plan.bounds.y + 12;
        f.strokeStyle = '#201e1d';
        f.lineCap = 'round';
        f.lineWidth = 7;
        f.beginPath();
        f.moveTo(x - 26, y - 6);
        f.lineTo(x, y - 6);
        f.arc(x, y + 2, 8, -Math.PI / 2, Math.PI * 0.7);
        f.stroke();
        f.fillStyle = '#201e1d';
        f.fillRect(x - 33, y - 13, 9, 24);
      }
      return {
        parts: [
          { art: cold, lift: 44 },
          { art: fittings, lift: 40 },
        ],
        *light(circuits) {
          const lits: Lit[] = [];
          const halos: Lit[] = [];
          for (const c of circuits) {
            const mine = rolled.filter((_, i) => c.has(plan.papers[i].lamp));
            if (!mine.length) continue;
            const hot = sheet(plan.bounds, job.k);
            for (const r of mine)
              hot.ctx.drawImage(
                r.hot.canvas,
                r.hot.px / job.k,
                r.hot.py / job.k,
                r.hot.w / job.k,
                r.hot.h / job.k,
              );
            lits.push({ circuit: c.id, art: hot });
            const source = sheet(plan.bounds, Math.min(job.k, 0.3));
            spread(source, hot);
            toEmission(source);
            halos.push({
              circuit: c.id,
              art: yield* halo(
                [source],
                inset(plan.bounds, -reach),
                [
                  { r: 26, gain: 0.45 },
                  { r: 80, gain: 0.7 },
                  { r: 170, gain: 1 },
                ],
                job.k,
              ),
            });
          }
          return { over: [{ part: 0, lits }], halos };
        },
      };
    },
  };
}

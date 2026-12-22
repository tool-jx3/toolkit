/** 燈箱：鐵框裡一塊乳白的壓克力，後面有日光燈管。側掛的燈箱面也用這裡的壓克力。 */
import { type Colors, letterCount } from '../model';
import { drawText } from '../text';
import { gapPath, spotIn, starCrack, strokeCrack } from './crack';
import { drawIcon, type FaceLayout, layFace } from './face';
import type { Circuit, Glow, Job, Lit, Piece } from './job';
import {
  type Box,
  blurField,
  clamp01,
  edgeDistance,
  fillBox,
  halo,
  hexRgb,
  inset,
  linear,
  ramp,
  roundBox,
  type Sheet,
  shade,
  sheet,
  spread,
  stamp,
} from './kit';
import { drawBolt, type Spot, weatherMetal } from './metal';
import { grain, rand } from './noise';

/** 日光燈的顏色 */
const TUBE = [255, 249, 230] as const;
const FRAME = 17;

export interface AcrylicLook {
  vertical: boolean;
  band: boolean;
  colors: Colors;
}

export function acrylicLayout(job: Job, look: AcrylicLook): { face: FaceLayout; pad: number } {
  const pad = 44;
  return {
    pad,
    face: trimFoot(
      layFace(job.text, job.name, job.small, {
        vertical: look.vertical,
        pad,
        noteAir: 17,
        noteH: 42,
        subH: 60,
        gap: 28,
        wideNotes: true,
      }),
      pad,
      look.band,
    ),
  };
}

/** 色帶貼到框邊：最下面不用再留白 */
const trimFoot = (f: FaceLayout, pad: number, band: boolean): FaceLayout =>
  band && f.noteBox ? { ...f, h: f.h - pad } : f;

/** 一盞燈照得到的範圍（中心與半徑，框的座標） */
interface Cell {
  lamp: number;
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/** 店名每個字一格，圖案一格，沒有字的地方也要有燈 */
export function lampCells(
  { name, icon }: FaceLayout,
  face: Box,
  vertical: boolean,
  count: number,
): Cell[] {
  const rows = name.lines;
  const cells: Cell[] = name.letters.map((l) => ({
    lamp: l.index,
    x: l.x,
    y: l.y,
    rx: vertical ? (rows > 1 ? l.sx * 0.6 : face.w * 0.75) : l.sx * 0.62,
    ry: vertical ? l.sy * 0.62 : rows > 1 ? l.sy * 0.62 : face.h * 0.75,
  }));
  if (icon)
    cells.push({
      lamp: count,
      x: icon.x + icon.w / 2,
      y: icon.y + icon.h / 2,
      rx: vertical ? face.w * 0.75 : icon.w * 0.62,
      ry: vertical ? icon.h * 0.7 : face.h * 0.75,
    });
  /* 沒有店名也沒有圖案：整面一格 */
  if (!cells.length) cells.push({ lamp: 0, x: face.w / 2, y: face.h / 2, rx: face.w, ry: face.h });
  return cells;
}

/** 壓克力的面：底色、字、色帶（還沒老） */
function printFace(job: Job, look: AcrylicLook, b: Box, layout: FaceLayout, s: Sheet): void {
  const { ctx } = s;
  const { ground, ink, trim } = look.colors;
  ctx.fillStyle = ground;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.save();
  ctx.translate(b.x, b.y);
  if (layout.noteBox && look.band) {
    /* 小字的色帶：滿版到框邊 */
    ctx.fillStyle = trim;
    ctx.fillRect(0, layout.noteBox.y, b.w, b.h - layout.noteBox.y);
  }
  if (layout.icon && job.text.icon !== 'none')
    drawIcon(ctx, job.text.icon, layout.icon, look.band ? trim : ink, s.k);
  if (layout.sub && layout.subBox) {
    if (look.band) {
      fillBox(ctx, layout.subBox, look.vertical ? 6 : layout.subBox.h / 2, trim);
      ctx.fillStyle = ground;
    } else ctx.fillStyle = trim;
    drawText(ctx, layout.sub);
  }
  ctx.fillStyle = ink;
  drawText(ctx, layout.name);
  ctx.fillStyle = look.band ? ground : trim;
  for (const n of layout.notes) drawText(ctx, n);
  ctx.restore();
}

/** 壓克力的面（b 是整個壓克力）。radius 是角的圓度 */
export function drawAcrylic(
  job: Job,
  look: AcrylicLook,
  b: Box,
  layout: FaceLayout,
  cells: readonly Cell[],
): Sheet {
  const { k, seed } = job;
  const s = sheet(b, k);
  printFace(job, look, b, layout, s);
  const yellow = job.wear('yellow');
  const fade = job.wear('fade');
  const stain = job.wear('stain');
  const crack = job.wear('crack');
  const cloud = grain(seed, 71, { size: 300 });
  const run = grain(seed, 72, { size: 40, sy: 18 });
  const fine = grain(seed, 73, { size: 11 });
  const [n1, n2, n3] = [0, 1, 2].map(() => new Float32Array(s.w));
  shade(s, (r) => {
    cloud(n1, r.n, r.x, r.y, r.step);
    run(n2, r.n, r.x, r.y, r.step);
    fine(n3, r.n, r.x, r.y, r.step);
    const down = clamp01((r.y - b.y) / b.h);
    for (let i = 0, p = r.at; i < r.n; i++, p += 4) {
      const x = r.x + i * r.step;
      const d = edgeDistance(b, 6, x, r.y);
      let R = r.data[p];
      let G = r.data[p + 1];
      let B = r.data[p + 2];
      if (fade > 0) {
        /* 紅色最先曬掉 */
        const red = clamp01((R - Math.max(G, B)) / 120);
        const f = fade * (0.12 + 0.46 * red) * (0.7 + 0.5 * n1[i]);
        R += (232 - R) * f;
        G += (214 - G) * f;
        B += (190 - B) * f;
      }
      if (yellow > 0) {
        /* 發黃：上面和邊緣深 */
        const t =
          yellow * clamp01(0.3 + 0.42 * (1 - down) + 0.36 * near(d, 60) + 0.3 * (n1[i] - 0.5));
        G *= 1 - 0.13 * t;
        B *= 1 - 0.44 * t;
        R *= 1 - 0.03 * t;
      }
      if (stain > 0) {
        const t =
          stain *
          (0.3 * ramp(n2[i], 0.5, 1) * (0.4 + 0.6 * down) +
            0.66 * ramp(down, 0.86, 1) * (0.5 + 0.5 * n1[i]) +
            0.06 * n3[i]);
        R += (92 - R) * t;
        G += (78 - G) * t;
        B += (54 - B) * t;
      }
      /* 壓克力的面：框在上面和左邊投下的影子、很淡的反光 */
      const inner = Math.min(r.y - b.y, (x - b.x) * 1.4);
      const f = (0.72 + 0.28 * ramp(inner, 0, 20)) * (0.985 + 0.03 * n1[i]);
      const sheen = 0.1 * (1 - ramp(r.y - b.y - (x - b.x) * 0.12, 10, b.h * 0.42));
      r.data[p] = R * f + (255 - R) * sheen;
      r.data[p + 1] = G * f + (255 - G) * sheen;
      r.data[p + 2] = B * f + (255 - B) * sheen;
    }
  });
  const { ctx } = s;
  /* 掉在底部的蟲和灰 */
  const bugs = Math.round(stain * (8 + b.w / 42));
  ctx.fillStyle = 'rgba(38,28,18,.62)';
  for (let i = 0; i < bugs; i++) {
    const x = b.x + 10 + (b.w - 20) * rand(seed, 74, i);
    const y = b.y + b.h - 3 - 16 * rand(seed, 75, i) ** 2.2;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      1.6 + 2.6 * rand(seed, 76, i),
      1.2 + 1.1 * rand(seed, 77, i),
      rand(seed, 78, i) * 3,
      0,
      7,
    );
    ctx.fill();
  }
  if (crack > 0) {
    const count = 1 + Math.round(crack * 2.2);
    for (let i = 0; i < count; i++) {
      const c = starCrack(
        seed,
        80 + i,
        spotIn(b, seed, 80 + i),
        Math.min(b.w, b.h) * (0.3 + 0.75 * crack),
      );
      if (i === 0 && crack > 0.35) {
        /* 破掉一塊：看得到裡面的燈管 */
        ctx.save();
        gapPath(ctx, c);
        ctx.clip();
        drawInside(s, b, cells, look.vertical, c.origin);
        ctx.restore();
        gapPath(ctx, c);
        ctx.strokeStyle = 'rgba(255,252,240,.75)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      strokeCrack(ctx, c, 1.5, 'rgba(52,40,26,.72)', 'rgba(255,255,255,.4)');
    }
  }
  return s;
}

const near = (d: number, r: number): number => 1 / (1 + (d / r) * (d / r));

/** 燈箱裡面：暗的鐵殼和燈管 */
function drawInside(
  s: Sheet,
  b: Box,
  cells: readonly Cell[],
  vertical: boolean,
  at: readonly [number, number],
): void {
  const { ctx } = s;
  ctx.fillStyle = '#4a4338';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  for (const c of cells) {
    const w = 17;
    const tube: Box = vertical
      ? { x: b.x + 14, y: b.y + c.y - w / 2, w: b.w - 28, h: w }
      : { x: b.x + c.x - w / 2, y: b.y + 14, w, h: b.h - 28 };
    const g = vertical
      ? linear(ctx, 0, tube.y, 0, tube.y + w, [
          [0, '#d8d4c6'],
          [0.35, '#fffdf4'],
          [1, '#a9a595'],
        ])
      : linear(ctx, tube.x, 0, tube.x + w, 0, [
          [0, '#d8d4c6'],
          [0.35, '#fffdf4'],
          [1, '#a9a595'],
        ]);
    fillBox(ctx, tube, w / 2, g);
  }
  const [x, y] = at;
  ctx.fillStyle = 'rgba(0,0,0,.26)';
  ctx.fillRect(x - 200, y - 200, 400, 180);
}

/**
 * 燈管照亮壓克力的樣子：每一格的光慢慢混到隔壁（全部亮時剛好均勻），燈管的位置稍亮、靠近框的地方暗。
 * b 是壓克力的範圍，cells 的座標從 b 的左上角算。
 */
export function backlight(
  b: Box,
  cells: readonly Cell[],
  circuits: readonly Circuit[],
  vertical: boolean,
  k: number,
): Lit[] {
  const small = Math.min(k, 0.16);
  const base = sheet(b, small);
  const n = base.w * base.h;
  const maps = circuits.map(() => new Float32Array(n));
  for (let y = 0; y < base.h; y++)
    for (let x = 0; x < base.w; x++) {
      const ux = (base.px + x + 0.5) / small - b.x;
      const uy = (base.py + y + 0.5) / small - b.y;
      let total = 1e-6;
      const w = cells.map((c) => {
        const dx = (ux - c.x) / c.rx;
        const dy = (uy - c.y) / c.ry;
        const q = Math.exp(-2.7 * (dx * dx + dy * dy)) + 1e-5 / (1 + dx * dx + dy * dy);
        total += q;
        return q;
      });
      const d = Math.min(ux, uy, b.w - ux, b.h - uy);
      const rim = 0.62 + 0.38 * ramp(d, 0, 46);
      circuits.forEach((c, ci) => {
        let v = 0;
        let hot = 0;
        cells.forEach((cell, i) => {
          if (!c.has(cell.lamp)) return;
          v += w[i];
          const off = vertical ? (uy - cell.y) / 26 : (ux - cell.x) / 26;
          hot += w[i] * Math.exp(-off * off);
        });
        maps[ci][y * base.w + x] = ((v / total) * 0.88 + (hot / total) * 0.2) * rim;
      });
    }
  return circuits.map((c, ci) => {
    const s = sheet(b, small);
    const img = s.ctx.createImageData(s.w, s.h);
    const f = blurField(maps[ci], s.w, s.h, 1);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const v = Math.min(1, f[i]);
      img.data[p] = TUBE[0] * v;
      img.data[p + 1] = TUBE[1] * v;
      img.data[p + 2] = TUBE[2] * v;
      img.data[p + 3] = 255;
    }
    s.ctx.putImageData(img, 0, 0);
    return { circuit: c.id, art: s };
  });
}

/** 燈箱照到外面的光：面的顏色 × 裡面的光，往外散 */
export function boxHalos(face: Sheet, lits: readonly Lit[], area: Box, k: number): Lit[] {
  return lits.map((l) => {
    const lit = sheet(
      { x: face.px / face.k, y: face.py / face.k, w: face.w / face.k, h: face.h / face.k },
      l.art.k,
    );
    spread(lit, face);
    spread(lit, l.art, 'multiply');
    /* 亮度當作不透明度：暗的地方不發光 */
    const img = lit.ctx.getImageData(0, 0, lit.w, lit.h);
    for (let p = 0; p < img.data.length; p += 4) {
      const v = Math.max(img.data[p], img.data[p + 1], img.data[p + 2]);
      if (v > 0) {
        const f = 255 / v;
        img.data[p] *= f;
        img.data[p + 1] *= f;
        img.data[p + 2] *= f;
      }
      img.data[p + 3] = v;
    }
    lit.ctx.putImageData(img, 0, 0);
    return {
      circuit: l.circuit,
      art: halo(
        [lit],
        area,
        [
          { r: 22, gain: 0.5 },
          { r: 74, gain: 0.7 },
          { r: 170, gain: 0.7 },
        ],
        k,
      ),
    };
  });
}

/** 鐵框（中間挖空） */
export function drawFrame(job: Job, b: Box, width: number, tone: string, radius = 10): Sheet {
  const s = sheet(b, job.k);
  const { ctx } = s;
  const [r, g, bl] = hexRgb(tone);
  const c = (f: number) => `rgb(${[r, g, bl].map((v) => Math.min(255, Math.round(v * f))).join()})`;
  fillBox(ctx, b, radius, c(0.94));
  /* 四邊的斜面 */
  const e = width;
  const quad = (pts: number[][], fill: string) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const { x, y, w, h } = b;
  ctx.save();
  ctx.beginPath();
  roundBox(ctx, b, radius);
  ctx.clip();
  quad(
    [
      [x, y],
      [x + w, y],
      [x + w - e, y + e],
      [x + e, y + e],
    ],
    c(1.2),
  );
  quad(
    [
      [x, y],
      [x + e, y + e],
      [x + e, y + h - e],
      [x, y + h],
    ],
    c(1.06),
  );
  quad(
    [
      [x + w, y],
      [x + w, y + h],
      [x + w - e, y + h - e],
      [x + w - e, y + e],
    ],
    c(0.74),
  );
  quad(
    [
      [x, y + h],
      [x + e, y + h - e],
      [x + w - e, y + h - e],
      [x + w, y + h],
    ],
    c(0.6),
  );
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  roundBox(ctx, inset(b, 0.8), radius);
  ctx.stroke();
  const holes: Spot[] = [
    [e / 2, e / 2],
    [w - e / 2, e / 2],
    [w - e / 2, h - e / 2],
    [e / 2, h - e / 2],
  ].map(([dx, dy]) => ({ x: x + dx, y: y + dy, r: 4.2 }));
  weatherMetal(s, {
    box: b,
    radius,
    holes,
    seed: job.seed + 5,
    chip: job.wear('rust') * 0.85,
    rust: job.wear('rust'),
    fade: job.wear('fade') * 0.5,
    stain: job.wear('stain') * 0.6,
    coat: 'paint',
  });
  for (const q of holes) drawBolt(s, q, 'screw', job.wear('rust'), job.seed);
  ctx.globalCompositeOperation = 'destination-out';
  fillBox(ctx, inset(b, e), 5, '#000');
  ctx.globalCompositeOperation = 'source-over';
  return s;
}

export function lightbox(job: Job): Piece {
  const look = job.doc.looks.lightbox;
  const { face } = acrylicLayout(job, look);
  const outer: Box = { x: 0, y: 0, w: face.w + FRAME * 2, h: face.h + FRAME * 2 };
  const inner = inset(outer, FRAME);
  const reach = 300;
  return {
    bounds: outer,
    reach,
    make: () => {
      const cells = lampCells(face, inner, look.vertical, letterCount(job.text.name));
      const acrylic = drawAcrylic(job, look, inner, face, cells);
      const frame = drawFrame(job, outer, FRAME, '#8d9391');
      /* 框的影子要包住整個箱子：先墊一塊實心的 */
      const back = sheet(outer, job.k);
      fillBox(back.ctx, outer, 10, '#2c2a26');
      stamp(back, acrylic);
      return {
        parts: [
          { art: back, lift: 26, thick: 26 },
          { art: frame, lift: 0, out: 26 },
        ],
        light: (circuits) =>
          glowOf(acrylic, inner, outer, cells, circuits, look.vertical, reach, job.k),
      };
    },
  };
}

function glowOf(
  acrylic: Sheet,
  inner: Box,
  outer: Box,
  cells: readonly Cell[],
  circuits: readonly Circuit[],
  vertical: boolean,
  reach: number,
  k: number,
): Glow {
  const lits = backlight(inner, cells, circuits, vertical, k);
  return {
    through: { part: 0, lits },
    halos: boxHalos(acrylic, lits, inset(outer, -reach), k),
  };
}

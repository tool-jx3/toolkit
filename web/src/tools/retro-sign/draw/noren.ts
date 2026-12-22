/**
 * 布簾：竹竿、布上面的環，幾片布上半部縫在一起、下半部開衩。
 * 先把字染在一整塊平的布上，再照每一片的擺動、皺摺把布「掛」起來——字跟著布走，開衩只是把布分開，不會少掉字的筆畫。
 */
import {
  drawText,
  fitText,
  type Letters,
  shift,
  splitRows,
  type TextBlock,
  typedRows,
} from '../text';
import { drawPatches, type Patch, patchesIn } from './cloth';
import { drawIcon } from './face';
import type { Job, Piece } from './job';
import {
  BAND,
  type Box,
  clamp01,
  fillBox,
  hexRgb,
  linear,
  lumaOf,
  ramp,
  rgbCss,
  type Sheet,
  sheet,
  stamp,
} from './kit';
import { grain, rand } from './noise';
import { baysOf, clearOf, layNotes, settle } from './slits';

const POLE = 27;
/** 竿子到布的上緣 */
const HANG = 30;
/** 竿子兩邊伸出布外多少 */
const OVER = 74;

/** 小字的高與行距 */
const NOTE_H = 42;
const NOTE_PITCH = 50;

export interface ClothPlan {
  cloths: number;
  w: number;
  h: number;
  /** 開衩從哪裡開始 */
  slit: number;
  name: TextBlock[];
  icon: Box | null;
  sub: TextBlock | null;
  notes: TextBlock[];
}

export function planCloth(job: Pick<Job, 'doc' | 'text' | 'name' | 'small'>): ClothPlan {
  const look = job.doc.looks.noren;
  const typed = typedRows(job.text.name || '　');
  const longest = Math.max(1, ...typed.map((t) => Array.from(t.replace(/\s/g, '')).length));
  const icon = job.text.icon !== 'none';
  const rows =
    typed.length > 1 ? typed : longest + (icon ? 1 : 0) > 9 ? splitRows(typed[0], 2) : typed;
  const perRow = Math.max(1, ...rows.map((t) => Array.from(t.replace(/\s/g, '')).length));
  const used = perRow + (icon ? 1 : 0);
  /* 自動的片數：每一片放一個字，或（太多片時）兩個字，開衩才會剛好在字和字的中間 */
  const cells = !look.cloths && used > 8 && used % 2 ? used + 1 : used;
  const cell = cells <= 2 ? 300 : 236;
  const w = Math.max(660, cells * cell);
  const auto = cells === 1 ? 3 : cells <= 7 ? cells : cells / 2;
  const cloths = look.cloths || auto;
  const sub = job.text.sub.trim();
  const notes = typedRows(job.text.notes);
  const letterH = 205;
  const top = sub ? 118 : 74;
  const block = rows.length * letterH + (rows.length - 1) * 22;
  const foot = 56 + (notes.length ? notes.length * NOTE_PITCH + 8 : 0) + (look.long ? 250 : 0);
  const h = top + block + foot;
  /* 每個字一格，圖案（像家紋）自己一格 */
  const step = w / cells;
  const bays = baysOf(w, cloths, 10);
  const iconSize = Math.min(step * 0.76, 196);
  let iconX = (step - iconSize) / 2;
  if (icon) {
    const r = settle([{ from: iconX, to: iconX + iconSize }], bays, 1);
    if (r) iconX += r.moves[0];
  }
  /* 圖案佔掉的地方不放字 */
  const free = bays.map((b) =>
    icon && b.from < iconX + iconSize && b.to > iconX + iconSize
      ? { ...b, from: iconX + iconSize + 8 }
      : b,
  );
  const place = (row: string, r: number, l: Letters): TextBlock => {
    const chars = Array.from(row.replace(/\s/g, ''));
    const y = top + r * (letterH + 22);
    /* 比較短的那一行空出整格：上面的行靠左、最後一行靠右 */
    const spare = cells - (icon ? 1 : 0) - chars.length;
    const lead = look.cloths
      ? spare / 2
      : r && r === rows.length - 1
        ? Math.ceil(spare / 2)
        : Math.floor(spare / 2);
    const from = ((icon ? 1 : 0) + lead) * step;
    const out: TextBlock = { letters: [], w, h: letterH, lines: 1 };
    chars.forEach((c, i) => {
      const b = fitText(c, l, step * 0.9, letterH, { rows: 1, stretch: 1.06 });
      for (const q of shift(b, from + i * step + step * 0.05, y).letters)
        out.letters.push({ ...q, index: i });
    });
    return clearOf(out, free, 0.74) ?? out;
  };
  return {
    cloths,
    w,
    h,
    slit: Math.min(top - 14, h * 0.3),
    name: rows.map((r, i) => place(r, i, job.name)),
    icon: icon ? { x: iconX, y: top + (block - iconSize) / 2, w: iconSize, h: iconSize } : null,
    sub: sub ? shift(fitText(sub, job.small, w * 0.6, 48, { rows: 1, air: 1 }), w * 0.2, 40) : null,
    /* 布會往旁邊推幾單位，小字離開衩遠一點 */
    notes: layNotes(notes, job.small, {
      w,
      bays: baysOf(w, cloths, 18),
      centre: icon ? (w + step) / 2 : w / 2,
      y: top + block + 24 + (look.long ? 60 : 0),
      h: NOTE_H,
      pitch: NOTE_PITCH,
    }),
  };
}

/** 平的布：染的底色、反白的字、縫線、補丁 */
function drawFlat(job: Job, p: ClothPlan, patches: readonly Patch[]): Sheet {
  const { ground, ink } = job.doc.looks.noren.colors;
  const s = sheet({ x: 0, y: 0, w: p.w, h: p.h }, job.k);
  const { ctx } = s;
  ctx.fillStyle = ground;
  ctx.fillRect(-2, -2, p.w + 4, p.h + 4);
  drawPatches(s, patches, ground, job.seed);
  ctx.fillStyle = ink;
  for (const b of p.name) drawText(ctx, b);
  if (p.icon && job.text.icon !== 'none') drawIcon(ctx, job.text.icon, p.icon, ink, job.k);
  if (p.sub) drawText(ctx, p.sub);
  for (const n of p.notes) drawText(ctx, n);
  /* 上緣與下襬的縫線 */
  ctx.strokeStyle = 'rgba(255,248,230,.34)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([9, 6]);
  for (const y of [16, p.h - 13]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(p.w, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  return s;
}

function drawPole(job: Job, w: number): Sheet {
  const b: Box = { x: -OVER, y: -HANG - POLE, w: w + OVER * 2, h: POLE + 20 };
  const s = sheet(b, job.k);
  const { ctx } = s;
  const y = b.y + 4;
  fillBox(
    ctx,
    { x: b.x, y, w: b.w, h: POLE },
    POLE * 0.4,
    linear(ctx, 0, y, 0, y + POLE, [
      [0, '#cdaa6b'],
      [0.24, '#e3c688'],
      [0.6, '#a57f42'],
      [1, '#5a4120'],
    ]),
  );
  /* 竹節 */
  let x = b.x + 60 + 50 * rand(job.seed, 241);
  for (let i = 0; x < b.x + b.w - 30; i++) {
    ctx.fillStyle = 'rgba(64,42,16,.62)';
    ctx.fillRect(x, y - 1, 2.4, POLE + 2);
    ctx.fillStyle = 'rgba(255,238,190,.42)';
    ctx.fillRect(x + 2.4, y - 1, 3, POLE + 1);
    x += 170 + 90 * rand(job.seed, 242, i);
  }
  /* 兩頭架在鐵鉤上 */
  for (const at of [b.x + 26, b.x + b.w - 26]) {
    ctx.strokeStyle = '#1e1d1d';
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(at, y + POLE / 2, POLE * 0.62, Math.PI * 0.05, Math.PI * 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(at + POLE * 0.62, y + POLE * 0.5);
    ctx.lineTo(at + POLE * 0.62, y - 2);
    ctx.stroke();
  }
  return s;
}

/** 布的環（乳）：包住竿子的一小段布 */
function drawLoops(job: Job, w: number, cloths: number): Sheet {
  const s = sheet({ x: 0, y: -HANG - POLE, w, h: HANG + POLE + 14 }, job.k);
  const { ctx } = s;
  const g = hexRgb(job.doc.looks.noren.colors.ground);
  const each = Math.max(2, Math.round(w / cloths / 105));
  const n = each * cloths;
  const tone = (f: number) => rgbCss(g.map((v) => Math.min(255, v * f + 8)));
  for (let i = 0; i < n; i++) {
    const cx = ((i + 0.5) * w) / n;
    const t = 25;
    const y = -HANG - POLE + 1;
    ctx.fillStyle = linear(ctx, 0, y, 0, y + HANG + POLE + 8, [
      [0, tone(0.9)],
      [0.16, tone(1.5)],
      [0.5, tone(0.86)],
      [0.66, tone(0.6)],
      [1, tone(1.02)],
    ]);
    ctx.beginPath();
    ctx.moveTo(cx - t / 2, y + 6);
    ctx.quadraticCurveTo(cx, y - 3, cx + t / 2, y + 6);
    ctx.lineTo(cx + t / 2 + 2, 8);
    ctx.lineTo(cx - t / 2 - 2, 8);
    ctx.closePath();
    ctx.fill();
  }
  return s;
}

export function noren(job: Job): Piece {
  const p = planCloth(job);
  const swing = 26;
  return {
    bounds: { x: -OVER, y: -HANG - POLE, w: p.w + OVER * 2, h: p.h + HANG + POLE + swing },
    reach: 0,
    *make() {
      const { k, seed } = job;
      const area: Box = { x: -34, y: 0, w: p.w + 68, h: p.h + swing };
      const patches = patchesIn({ x: 0, y: 0, w: p.w, h: p.h }, seed, job.wear('patch'), 5);
      const flat = drawFlat(job, p, patches);
      const from = flat.ctx.getImageData(0, 0, flat.w, flat.h).data;
      const s = sheet(area, k);
      const img = s.ctx.createImageData(s.w, s.h);
      const pw = p.w / p.cloths;
      const panels = Array.from({ length: p.cloths }, (_, i) => ({
        sway: (rand(seed, 251, i) - 0.5) * 26,
        gap: 3 + 9 * rand(seed, 252, i),
        hem: (rand(seed, 253, i) - 0.5) * 9,
        curl: (rand(seed, 254, i) - 0.5) * 12,
        a: rand(seed, 255, i) * 7,
        b: rand(seed, 256, i) * 7,
        waves: 1.6 + 1.1 * rand(seed, 257, i),
      }));
      const q0 = rand(seed, 258) * 7;
      const fade = job.wear('fade');
      const stain = job.wear('stain');
      const hole = job.wear('hole');
      const light = lumaOf(hexRgb(job.doc.looks.noren.colors.ground)) > 0.55;
      const fibre = grain(seed, 261, { size: 5, sy: 3 });
      const dye = grain(seed, 262, { size: 170, sy: 1.6 });
      const rip = grain(seed, 263, { size: 58, sy: 1.7 });
      const fray = grain(seed, 264, { size: 9, sy: 3 });
      const [n1, n2, n3, n4] = [0, 1, 2, 3].map(() => new Float32Array(s.w));
      const step = 1 / k;
      for (let row = 0; row < s.h; row++) {
        if (row % BAND === 0) yield;
        const y = (s.py + row + 0.5) * step;
        const x0 = (s.px + 0.5) * step;
        fibre(n1, s.w, x0, y, step);
        dye(n2, s.w, x0, y, step);
        rip(n3, s.w, x0, y, step);
        fray(n4, s.w, x0, y, step);
        const t = clamp01(y / p.h);
        const open = clamp01((y - p.slit) / (p.h - p.slit));
        const loose = t ** 1.5;
        for (let i = 0; i < s.w; i++) {
          const x = x0 + i * step;
          /* 找這一點落在哪一片：每一片往旁邊擺一點、下面收窄一點 */
          let hit = -1;
          let local = 0;
          let cover = 0;
          const guess = Math.min(p.cloths - 1, Math.max(0, Math.floor(x / pw)));
          for (let c = Math.max(0, guess - 1); c <= Math.min(p.cloths - 1, guess + 1); c++) {
            const q = panels[c];
            const mid = (c + 0.5) * pw + q.sway * loose * open;
            const half = pw / 2 - q.gap * open ** 0.8;
            const u = (x - mid) / half;
            const a = clamp01((1 - Math.abs(u)) * half * k + 0.5);
            /* 上半部是縫在一起的：片與片之間沒有縫 */
            const edge = open === 0 && c === guess ? (x >= 0 && x <= p.w ? 1 : 0) : a;
            if (edge > cover) {
              cover = edge;
              hit = c;
              local = open === 0 ? (x - (c + 0.5) * pw) / (pw / 2) : u;
            }
          }
          if (hit < 0 || cover <= 0) continue;
          const q = panels[hit];
          /* 皺摺：上面被環拉住比較平，往下越來越深 */
          const w1 = q.waves * Math.PI * local + q.a + t * 0.8;
          const w2 = q.waves * 2.3 * Math.PI * local + q.b - t * 1.1;
          const amp = 0.25 + 0.75 * loose;
          /* 還沒開衩的地方整塊布一起起伏，往下慢慢變成每一片自己的 */
          const own = ramp(open, 0, 0.3);
          const whole = Math.cos(x / 62 + q0) + 0.4 * Math.cos(x / 27 - q0 * 2);
          const slope =
            ((Math.cos(w1) + 0.45 * Math.cos(w2)) * own + whole * 0.8 * (1 - own)) * amp;
          const push = (Math.sin(w1) * 5 + Math.sin(w2) * 1.8) * amp * open;
          const hem = q.hem + q.curl * local + Math.sin(w1) * 3.4;
          const sy = y - hem * loose;
          if (sy >= p.h) continue;
          cover *= clamp01((p.h - sy) * k);
          const sx = (hit + 0.5) * pw + (clamp01((local + 1) / 2) - 0.5) * pw + push;
          let alpha = cover;
          if (hole > 0) {
            /* 破洞：下襬、開衩的邊最先磨破 */
            const rim = 1 - Math.min((p.h - sy) / 120, ((1 - Math.abs(local)) * pw) / 2 / 60, 1);
            const v = n3[i] * 0.72 + (n4[i] - 0.5) * 0.24 + 0.26 * rim * (0.4 + 0.6 * open);
            alpha *= 1 - ramp(v, 1.12 - 0.42 * hole, 1.14 - 0.42 * hole);
            /* 脫線的下襬 */
            const left = p.h - sy;
            if (left < 16 * hole) alpha *= n4[i] * 16 * hole < left ? 1 : 0;
          }
          if (alpha <= 0) continue;
          /* 雙線性取樣（平的布整塊不透明） */
          const fx = Math.min(flat.w - 1.001, Math.max(0, sx * k - 0.5));
          const fy = Math.min(flat.h - 1.001, Math.max(0, sy * k - 0.5));
          const ix = Math.floor(fx);
          const iy = Math.floor(fy);
          const ax = fx - ix;
          const ay = fy - iy;
          const o = (iy * flat.w + ix) * 4;
          const o2 = o + flat.w * 4;
          const w00 = (1 - ax) * (1 - ay);
          const w10 = ax * (1 - ay);
          const w01 = (1 - ax) * ay;
          const w11 = ax * ay;
          let R = from[o] * w00 + from[o + 4] * w10 + from[o2] * w01 + from[o2 + 4] * w11;
          let G = from[o + 1] * w00 + from[o + 5] * w10 + from[o2 + 1] * w01 + from[o2 + 5] * w11;
          let B = from[o + 2] * w00 + from[o + 6] * w10 + from[o2 + 2] * w01 + from[o2 + 6] * w11;
          /* 褪色：皺摺凸起來的地方和上半部曬得多 */
          if (fade > 0) {
            const m =
              fade *
              clamp01(0.2 + 0.34 * n2[i] + 0.2 * slope + 0.16 * (1 - t)) *
              (light ? 0.5 : 0.92);
            R += (188 - R) * m * 0.72;
            G += (182 - G) * m * 0.72;
            B += (166 - B) * m * 0.72;
          }
          if (stain > 0) {
            const hand = Math.exp(-(((t - 0.62) / 0.16) ** 2)) * ramp(Math.abs(local), 0.5, 1);
            const m = stain * (0.3 * ramp(t, 0.7, 1) + 0.34 * hand + 0.34 * ramp(n2[i], 0.7, 1));
            R += (72 - R) * m;
            G += (58 - G) * m;
            B += (38 - B) * m;
          }
          /* 布的光影與織紋 */
          const edgeDark = open > 0 ? 1 - 0.22 * ramp(Math.abs(local), 0.93, 1) : 1;
          const f =
            (0.9 + 0.25 * slope + 0.12 * (n1[i] - 0.5)) *
            (0.86 + 0.14 * ramp(y, 0, 26)) *
            edgeDark *
            (1.03 - 0.1 * t);
          const at = (row * s.w + i) * 4;
          img.data[at] = R * f;
          img.data[at + 1] = G * f;
          img.data[at + 2] = B * f;
          img.data[at + 3] = alpha * 255;
        }
      }
      s.ctx.putImageData(img, 0, 0);
      const cloth = s;
      const loops = drawLoops(job, p.w, p.cloths);
      const pole = drawPole(job, p.w);
      const all = sheet(
        { x: -OVER, y: -HANG - POLE, w: p.w + OVER * 2, h: p.h + HANG + POLE + swing },
        k,
      );
      stamp(all, pole);
      stamp(all, loops);
      stamp(all, cloth);
      return { parts: [{ art: all, lift: 26 }] };
    },
  };
}

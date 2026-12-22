/**
 * 木招牌：厚的實木板（橫的扁額或直的掛牌），字用刻的或寫的，可以貼金箔；外面可以有一圈木框。
 * 木紋是年輪的切面：一圈一圈的深色線順著木頭的方向走，遇到節會繞過去。
 */
import { drawText } from '../text';
import { drawIcon, type FaceLayout, layFace } from './face';
import type { Job, Piece } from './job';
import {
  alphaOf,
  type Box,
  clamp01,
  edgeDistance,
  fillBox,
  hexRgb,
  inset,
  legible,
  linear,
  lumaOf,
  mixRgb,
  ramp,
  type Sheet,
  sameSheet,
  shade,
  sheet,
  soften,
  softRow,
} from './kit';
import { drawBolt } from './metal';
import { grain, rand } from './noise';

const FRAME = 34;

function layout(job: Job): { face: FaceLayout; box: Box; edge: number } {
  const look = job.doc.looks.wood;
  const edge = look.frame ? FRAME : 0;
  const face = layFace(job.text, job.name, job.small, {
    vertical: look.vertical,
    pad: 52 + edge,
    subH: 62,
    noteH: 44,
    gap: 22,
  });
  return { face, edge, box: { x: 0, y: 0, w: face.w, h: face.h } };
}

/** 順著木頭裂開的縫：從一頭往裡，中間寬兩端尖 */
function drawSplits(s: Sheet, b: Box, vertical: boolean, seed: number, amount: number): void {
  const { ctx } = s;
  const long = vertical ? b.h : b.w;
  const wide = vertical ? b.w : b.h;
  const count = Math.round(amount * (5 + wide / 70));
  for (let i = 0; i < count; i++) {
    const at = wide * (0.05 + 0.9 * rand(seed, 201, i));
    const len = long * (0.08 + 0.42 * rand(seed, 202, i) ** 1.6) * (0.5 + 0.7 * amount);
    const start = rand(seed, 203, i) < 0.72 ? -2 : long * 0.5 * rand(seed, 204, i);
    const tail = rand(seed, 205, i) < 0.5;
    const thick = (1 + 4.6 * rand(seed, 206, i) ** 2) * (0.6 + amount);
    const edgeOf = (side: number): [number, number][] =>
      Array.from({ length: 13 }, (_, j) => {
        const t = j / 12;
        const body = start < 0 ? 1 - t ** 1.7 : Math.sin(Math.PI * t);
        const wob = (rand(seed, 207 + i, j) - 0.5) * 5;
        const u = start + len * t;
        const v = at + wob + side * thick * body * 0.5;
        const uu = tail ? long - u : u;
        return vertical ? [b.x + v, b.y + uu] : [b.x + uu, b.y + v];
      });
    const path = [...edgeOf(-1), ...edgeOf(1).reverse()];
    const draw = (d: number, fill: string) => {
      ctx.beginPath();
      path.forEach(([x, y], n) => {
        if (n) ctx.lineTo(x + d, y + d);
        else ctx.moveTo(x + d, y + d);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    draw(1.3, 'rgba(255,238,206,.26)');
    draw(0, 'rgba(18,11,7,.9)');
  }
}

export function wood(job: Job): Piece {
  const look = job.doc.looks.wood;
  const { face, box, edge } = layout(job);
  const { vertical } = look;
  return {
    bounds: { x: box.x, y: box.y - 26, w: box.w, h: box.h + 26 },
    reach: 0,
    stand: 20,
    *make() {
      const { k, seed } = job;
      const s = sheet(box, k);
      const { ctx } = s;
      fillBox(ctx, box, 5, '#000');

      /* 字先畫成形狀，刻痕的光影從形狀算 */
      const words = sameSheet(s);
      words.ctx.fillStyle = '#fff';
      drawText(words.ctx, face.name);
      if (face.icon && job.text.icon !== 'none')
        drawIcon(words.ctx, job.text.icon, face.icon, '#fff', k);
      const ink = alphaOf(words);
      /* 刻痕的深淺跟著字的大小：小的字刻得淺，影子不會蓋過筆畫 */
      const deep = Math.min(
        1,
        Math.max(0.3, Math.min(...face.name.letters.map((l) => Math.min(l.sx, l.sy)), 200) / 200),
      );
      const near = soften(ink, words, 3.4 * deep);
      /* 副標與小字刻了會糊掉：平平的漆上去 */
      const lines = sameSheet(s);
      if (face.sub) drawText(lines.ctx, face.sub);
      for (const n of face.notes) drawText(lines.ctx, n);
      const paint = alphaOf(lines);

      const fade = job.wear('fade');
      const chip = job.wear('chip');
      const stain = job.wear('stain');
      const carved = look.cut === 'carved';
      const base = hexRgb(look.colors.ground);
      const letter = hexRgb(look.gold ? look.colors.trim : look.colors.ink);
      const dark = lumaOf(base);
      /* 漆的顏色要和現在的木頭（風化之後偏灰）分得開 */
      const grey = 100 + 74 * dark;
      const plainInk = legible(
        letter,
        mixRgb(
          base.map((v) => v * 0.86),
          [grey, grey * 0.96, grey * 0.88],
          fade * 0.62,
        ),
        4.4,
      );
      const inner = inset(box, edge);
      const across = vertical ? inner.w : inner.h;
      const planks = Math.max(1, Math.round(across / 250));
      const plank = across / planks;
      const knots = Array.from(
        { length: Math.round((inner.w * inner.h) / 260000) + 1 },
        (_, i) => ({
          u: rand(seed, 211, i) * (vertical ? inner.h : inner.w),
          v: rand(seed, 212, i) * across,
          r: 9 + 12 * rand(seed, 213, i),
        }),
      );

      const wave = grain(seed, 221, { size: 360, sx: 5 });
      const fibre = grain(seed, 222, { size: 4.5, sx: 46 });
      const cloud = grain(seed, 223, { size: 260, sx: 1.8 });
      const flake = grain(seed, 224, { size: 30, sx: 2.4 });
      const leaf = grain(seed, 225, { size: 90 });
      const drip = grain(seed, 226, { size: 46, sy: 14 });
      const waveV = grain(seed, 221, { size: 360, sy: 5 });
      const fibreV = grain(seed, 222, { size: 4.5, sy: 46 });
      const flakeV = grain(seed, 224, { size: 30, sy: 2.4 });
      const buf = Array.from({ length: 9 }, () => new Float32Array(s.w));
      const [n1, n2, n3, n4, n5, n6, m1, m2, soft] = buf;

      yield* shade(s, (r) => {
        /* 兩個方向的紋路都取：框的左右兩邊、板子的方向不同 */
        wave(n1, r.n, r.x, r.y, r.step);
        fibre(n2, r.n, r.x, r.y, r.step);
        waveV(m1, r.n, r.x, r.y, r.step);
        fibreV(m2, r.n, r.x, r.y, r.step);
        cloud(n3, r.n, r.x, r.y, r.step);
        (vertical ? flakeV : flake)(n4, r.n, r.x, r.y, r.step);
        leaf(n5, r.n, r.x, r.y, r.step);
        drip(n6, r.n, r.x, r.y, r.step);
        softRow(soft, near, r.n, r.x - 2.8 * deep, r.y - 3.6 * deep, r.step);
        const row = r.row * s.w;
        const down = clamp01((r.y - box.y) / box.h);
        for (let i = 0, p = r.at; i < r.n; i++, p += 4) {
          if (r.data[p + 3] === 0) continue;
          const x = r.x + i * r.step;
          const d = edgeDistance(box, 5, x, r.y);
          const framed = d < edge;
          const left = Math.min(x - box.x, box.x + box.w - x);
          const top = Math.min(r.y - box.y, box.y + box.h - r.y);
          /* 這一點的木頭是直的還是橫的 */
          const up = framed ? left < top : vertical;
          const u = up ? r.y - inner.y : x - inner.x;
          let v = up ? x - inner.x : r.y - inner.y;
          let id = 0;
          let seam = 99;
          if (!framed) {
            id = Math.floor(v / plank);
            const q = v - id * plank;
            if (planks > 1) seam = Math.min(q, plank - q);
            v += id * 733;
          } else v += up ? 5000 : 7000;
          let t = v / 12.5 + ((up ? m1[i] : n1[i]) - 0.5) * 15;
          let knot = 0;
          if (!framed)
            for (const q of knots) {
              const du = (u - q.u) / (q.r * 5);
              const dv = (v - id * 733 - q.v) / (q.r * 1.7);
              const e = du * du + dv * dv;
              if (e < 9) {
                t += 7 * Math.exp(-e);
                knot = Math.max(knot, Math.exp(-e * 9));
              }
            }
          const ring = t - Math.floor(t);
          const late = ring ** 3 * (1 - ramp(ring, 0.93, 1));
          const fine = up ? m2[i] : n2[i];
          let f =
            (1.12 - 0.5 * late * (0.75 + 0.6 * fade)) *
            (0.88 + 0.22 * fine) *
            (0.9 + 0.18 * n3[i]) *
            (1 - 0.55 * knot);
          f *= 0.94 + 0.1 * rand(seed, 231, id + (framed ? (up ? 9 : 8) : 0));
          let R = base[0] * f;
          let G = base[1] * f;
          let B = base[2] * f;
          /* 風化：褪成銀灰，木紋浮出來 */
          if (fade > 0) {
            const g = 116 + 74 * dark + 34 * (fine - 0.5) - 62 * late;
            const m = fade * (0.42 + 0.46 * n3[i]) * (framed ? 0.75 : 1);
            R += (g * 1.03 - R) * m;
            G += (g * 0.98 - G) * m;
            B += (g * 0.9 - B) * m;
          }
          if (seam < 1.7) {
            R *= 0.4;
            G *= 0.4;
            B *= 0.4;
          }
          if (framed) {
            /* 框的線腳：外緣圓、中間一道溝 */
            const e = d / edge;
            const lit = left < top ? x < box.x + box.w / 2 : r.y < box.y + box.h / 2;
            const slope = Math.cos(e * Math.PI * 1.25) * (lit ? 0.42 : -0.42);
            const groove = Math.abs(e - 0.74) < 0.07 ? 0.52 : 1;
            const q = (0.8 + slope) * groove;
            R *= q;
            G *= q;
            B *= q;
            if (look.gold && e > 0.84) {
              const w = clamp01(0.9 - chip * 1.3 * n4[i]);
              const z = 0.62 + 0.5 * n5[i];
              R += (look.colors.trim ? letter[0] * z - R : 0) * w;
              G += (letter[1] * z - G) * w;
              B += (letter[2] * z - B) * w;
            }
            if (d < 1.4) {
              R *= 0.5;
              G *= 0.5;
              B *= 0.5;
            }
          } else {
            /* 框或板子邊緣的影子與倒角 */
            const e = d - edge;
            if (edge && e < 22) {
              const q = 0.58 + 0.42 * ramp(Math.min(r.y - inner.y, (x - inner.x) * 1.2), 0, 20);
              R *= q;
              G *= q;
              B *= q;
            } else if (!edge && e < 9) {
              const lit =
                Math.min(x - box.x, r.y - box.y) < Math.min(box.x + box.w - x, box.y + box.h - r.y);
              const q = lit ? 1.24 : 0.62;
              R *= q;
              G *= q;
              B *= q;
            }
            const a = ink[row + i];
            if (a > 0) {
              /* 金箔：一張一張貼的，亮暗不均；掉了就露出底下的紅漆和木頭 */
              let cr = letter[0];
              let cg = letter[1];
              let cb = letter[2];
              if (look.gold) {
                const gx = Math.abs(((x + 1000) % 74) - 37);
                const gy = Math.abs(((r.y + 1000) % 74) - 37);
                const z =
                  0.74 + 0.5 * n5[i] + 0.12 * (fine - 0.5) + (Math.max(gx, gy) > 36.4 ? 0.05 : 0);
                const hi = ramp(n5[i], 0.72, 1) * 0.34 * (1 - 0.7 * fade);
                cr = cr * z + (255 - cr) * hi;
                cg = cg * z + (240 - cg) * hi;
                cb = cb * z + (180 - cb) * hi;
              } else {
                const z = 0.94 + 0.16 * (fine - 0.5);
                cr *= z;
                cg *= z;
                cb *= z;
              }
              const worn = chip * (look.gold ? 1 : 0.66) * 0.74;
              const lost = ramp(n4[i] * 0.72 + fine * 0.28, 1.04 - worn, 1.1 - worn);
              let keep = 1 - lost * (0.94 - 0.2 * (1 - chip));
              if (!look.gold) keep *= 1 - 0.24 * fade * (0.4 + 0.6 * n3[i]);
              if (look.gold && lost > 0.02 && lost < 0.7) {
                cr *= 0.6;
                cg *= 0.42;
                cb *= 0.36;
              }
              let br = R;
              let bg = G;
              let bb = B;
              if (carved) {
                br *= 0.66;
                bg *= 0.62;
                bb *= 0.58;
              }
              cr = br + (cr - br) * keep;
              cg = bg + (cg - bg) * keep;
              cb = bb + (cb - bb) * keep;
              if (carved) {
                /* 刻進去：左上的刀口擋住光，右下的斜面受光 */
                const depth = 1 - 0.52 * (1 - soft[i]);
                const lip = 1 + 0.2 * clamp01(soft[i] - 0.8) * 2;
                cr *= depth * lip;
                cg *= depth * lip;
                cb *= depth * lip;
              }
              R += (cr - R) * a;
              G += (cg - G) * a;
              B += (cb - B) * a;
            } else if (carved && soft[i] > 0.02) {
              /* 刻痕外緣（右下）的亮邊 */
              const q = 1 + 0.4 * soft[i] * (1 - soft[i]) * 2;
              R *= q;
              G *= q;
              B *= q;
            }
            const flat = paint[row + i];
            if (flat > 0) {
              /* 掉漆只掉一點點，還讀得出來 */
              const lost = ramp(n4[i] * 0.72 + fine * 0.28, 1.04 - chip * 0.3, 1.1 - chip * 0.3);
              const z = 0.95 + 0.1 * n5[i];
              const m = flat * (1 - 0.7 * lost);
              R += (plainInk[0] * z - R) * m;
              G += (plainInk[1] * z - G) * m;
              B += (plainInk[2] * z - B) * m;
            }
          }
          if (stain > 0) {
            const t2 =
              stain *
              (0.36 * ramp(n6[i], 0.5, 1) * (0.5 + 0.5 * down) +
                0.5 * down * down * (0.2 + 0.8 * n3[i]) +
                0.26 * ramp(n3[i], 0.7, 1));
            R += (30 - R) * t2;
            G += (27 - G) * t2;
            B += (22 - B) * t2;
          }
          r.data[p] = R;
          r.data[p + 1] = G;
          r.data[p + 2] = B;
        }
      });
      const crack = job.wear('crack');
      if (crack > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(inner.x, inner.y, inner.w, inner.h);
        ctx.clip();
        drawSplits(s, inner, vertical, seed, crack);
        ctx.restore();
      }

      /* 掛在牆上的鐵鉤 */
      const hooks = sheet({ x: box.x, y: box.y - 26, w: box.w, h: 60 }, k);
      const at = vertical ? [box.w / 2] : [box.w * 0.16, box.w * 0.84];
      for (const x of at) {
        /* 一片鐵條：下面鎖在板子上，上面釘在牆上 */
        fillBox(
          hooks.ctx,
          { x: box.x + x - 11, y: box.y - 24, w: 22, h: 52 },
          7,
          linear(hooks.ctx, box.x + x - 11, 0, box.x + x + 11, 0, [
            [0, '#55524e'],
            [0.4, '#33312f'],
            [1, '#191817'],
          ]),
        );
        const rust = 0.25 + 0.6 * job.wear('stain');
        drawBolt(hooks, { x: box.x + x, y: box.y - 13, r: 5 }, 'screw', rust, seed);
        drawBolt(hooks, { x: box.x + x, y: box.y + 16, r: 5 }, 'screw', rust, seed);
      }
      return {
        parts: [
          { art: s, lift: 20, thick: 20 },
          { art: hooks, lift: 6, out: 20 },
        ],
      };
    },
  };
}

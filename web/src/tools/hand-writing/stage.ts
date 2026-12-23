/** 把字、墨、紙、筆畫到畫布上。同樣的時間一定畫出同樣的圖 */
import { fontCss } from '@/core/fonts';
import { type StrokeBook, skeletonStrokes } from '@/core/strokes';
import { drawPicture, type Picture } from '@/core/vector';
import { createRandom, mix } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import { type InkMap, inkAt, inkMap, penAt } from './glyph';
import { layout, type Slot, schedule } from './layout';
import type { HandDoc, InkId } from './model';
import { traces } from './own';
import { fogPicture, NIB_BOX, NIB_TIP, nibPicture, paperPicture } from './props';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function sheet(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d', { willReadFrequently: w * h < 700_000 })!];
}
const bake = (pic: Picture, k: number): HTMLCanvasElement => {
  const [c, ctx] = sheet(pic.width * k, pic.height * k);
  drawPicture(ctx, pic, k);
  return c;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const rgb = (c: string): [number, number, number] => [
  Number.parseInt(c.slice(1, 3), 16),
  Number.parseInt(c.slice(3, 5), 16),
  Number.parseInt(c.slice(5, 7), 16),
];

/** 剛寫好的墨怎麼變成最後的顏色：[幾秒後, 顏色] */
function freshInk(ink: InkId, color: string): (readonly [number, string])[] {
  switch (ink) {
    case 'pen':
      return [
        [0, mix(color, '#000000', 0.45)],
        [0.9, color],
      ];
    case 'brush':
      return [
        [0, '#000000'],
        [1.2, color],
      ];
    case 'blood':
      return [
        [0, mix(color, '#ff2a2a', 0.45)],
        [1.8, color],
      ];
    case 'gold':
      return [
        [0, '#fffbe6'],
        [0.35, mix(color, '#ffffff', 0.45)],
        [1.1, color],
      ];
    case 'ember':
      return [
        [0, '#fff6c0'],
        [0.2, '#ffb02e'],
        [0.6, '#e0431a'],
        [1.2, '#6b1a0c'],
        [1.8, color],
      ];
    case 'magic':
      return [
        [0, '#ffffff'],
        [0.8, color],
      ];
    case 'neon':
      return [[0, mix(color, '#ffffff', 0.78)]];
    default:
      return [[0, color]];
  }
}
/** 查表：年紀 0～cool 秒分成 64 格 */
function colorTable(stops: readonly (readonly [number, string])[]) {
  const cool = stops.at(-1)![0];
  const table = Array.from({ length: 65 }, (_, i): [number, number, number] => {
    const age = (i / 64) * cool;
    const n = stops.findIndex(([t]) => t >= age);
    const b = stops[Math.max(0, n)]!;
    const a = stops[Math.max(0, n - 1)]!;
    const u = b[0] > a[0] ? (age - a[0]) / (b[0] - a[0]) : 1;
    return rgb(mix(a[1], b[1], clamp(u)));
  });
  return {
    cool,
    at: (age: number) =>
      table[cool > 0 ? Math.min(64, Math.max(0, Math.round((age / cool) * 64))) : 64]!,
  };
}

/* ---------- 字形（字型、字、大小都一樣就不重做） ---------- */

const glyphs = new Map<string, InkMap>();
const FAKE = [
  [
    [0.02, 0.5],
    [0.98, 0.5],
  ],
] as const;
const HAN = /\p{Script=Han}/u;

function glyphMap(
  d: HandDoc,
  s: Slot,
  book: StrokeBook | null,
  tick: number,
): { map: InkMap; res: number } {
  /* 小字放大算，匯出 2 倍也清楚 */
  const res = Math.max(0.6, Math.min(2, 260 / d.size));
  const key = JSON.stringify([d.font, d.size, s.char, s.turn, s.nudge, !!book, tick]);
  const hit = glyphs.get(key);
  if (hit) return { map: hit, res };
  const px = d.size * res;
  const [w, h] = [Math.ceil(Math.max(px, s.w * res) * 1.24 + 8), Math.ceil(px * 1.5 + 8)];
  const side = s.turn ? Math.max(w, h) : 0;
  const [W, H] = s.turn ? [side, side] : [w, h];
  const [, ctx] = sheet(W, H);
  ctx.translate(W / 2, H / 2);
  if (s.turn) ctx.rotate(Math.PI / 2);
  if (s.nudge) ctx.translate(px * 0.55, -px * 0.55);
  ctx.font = fontCss(d.font, px);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s.char, 0, px * 0.37);
  const data = ctx.getImageData(0, 0, W, H).data;
  const ink = new Uint8Array(W * H);
  for (let i = 0; i < ink.length; i++) ink[i] = data[i * 4 + 3]!;
  const known = s.turn ? null : book?.get(s.char);
  const strokes = known ?? (HAN.test(s.char) && !book ? FAKE : fromShape(ink, W, H));
  const map = inkMap(ink, W, H, strokes);
  if (glyphs.size > 600) glyphs.clear();
  glyphs.set(key, map);
  return { map, res };
}
/** 縮小到約 96 px 再找骨架，快很多，毛刺也少 */
function fromShape(ink: Uint8Array, w: number, h: number) {
  const k = Math.max(1, Math.round(Math.max(w, h) / 96));
  const [sw, sh] = [Math.floor(w / k), Math.floor(h / k)];
  const small = new Uint8Array(sw * sh);
  for (let y = 0; y < sh; y++)
    for (let x = 0; x < sw; x++) {
      let sum = 0;
      for (let j = 0; j < k; j++)
        for (let i = 0; i < k; i++) sum += ink[(y * k + j) * w + x * k + i]!;
      small[y * sw + x] = sum / (k * k);
    }
  return skeletonStrokes(small, sw, sh);
}

/** 墨的顆粒：粉筆、鉛筆、乾掉的毛筆 */
function grainTile(ink: InkId, strength: number, seed: number): HTMLCanvasElement | null {
  const amount = { chalk: 0.44, pencil: 0.34, brush: 0.12, blood: 0.05 }[ink as 'chalk'] ?? 0;
  if (!amount || !strength) return null;
  const r = createRandom(`grain-${ink}-${seed}`);
  const [c, ctx] = sheet(256, 256);
  const img = ctx.createImageData(256, 256);
  /* 兩種粗細的雜訊疊起來，才像紙面的凹凸 */
  const cell = ink === 'pencil' ? 2 : 3;
  const n = Math.ceil(256 / cell);
  const coarse = Array.from({ length: n * n }, () => r.next());
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const v = coarse[Math.floor(y / cell) * n + Math.floor(x / cell)]! * 0.55 + r.next() * 0.45;
      const hole = clamp((amount * (strength / 100) - v * 0.9) * 3.2 + 0.32 * amount);
      img.data[(y * 256 + x) * 4 + 3] = hole * 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

interface Piece {
  from: number;
  to: number;
  /** 筆尖的位置（畫布座標） */
  tip: (p: number) => { x: number; y: number; up: boolean };
  draw: (ctx: Ctx, t: number) => void;
}
interface Drip {
  x: number;
  y: number;
  at: number;
  len: number;
  r: number;
}

export interface Writing {
  clip: PictureClip;
  /** 開始寫、寫完、結束（秒） */
  written: number;
  chars: number;
  strokes: number;
}

export function writing(d: HandDoc, book: StrokeBook | null, tick = 0): Writing {
  const table = colorTable(freshInk(d.ink, d.color));
  const pieces: Piece[] = [];
  const drips: Drip[] = [];
  const r = createRandom(`drip-${d.seed}`);
  const force = d.strength / 100;
  const runny = d.ink === 'blood' ? 0.5 : d.ink === 'frost' ? 0.4 : 0;
  const drip = (x: number, y: number, at: number, unit: number, chance = runny) => {
    if (r.next() < chance * Math.min(1.6, force))
      drips.push({
        x,
        y,
        at: at + r.range(0.1, 0.9),
        len: unit * r.range(0.25, 1.3) * force,
        r: unit * r.range(0.018, 0.036),
      });
  };
  let width = d.width;
  let height = d.height;
  let written = d.lead;
  let strokes = 0;
  let unit = d.size;
  let lineTall = 0;
  if (d.source === 'own') {
    const own = traces(d);
    ({ width, height } = own);
    written = own.end;
    strokes = own.list.length;
    unit = Math.max(40, d.penWidth * 9);
    for (const { points } of own.list) {
      const a = points[0]!;
      const b = points.at(-1)!;
      const low = points.reduce((m, p) => (p.y > m.y ? p : m), a);
      drip(low.x, low.y, b.t, unit, runny * 1.4);
      pieces.push({
        from: a.t,
        to: Math.max(b.t, a.t + 0.01),
        tip: (p) => {
          const t = a.t + (b.t - a.t) * p;
          const i = Math.max(
            1,
            points.findIndex((q) => q.t >= t),
          );
          const [u, v] = [points[i - 1]!, points[i] ?? b];
          const k = v.t > u.t ? clamp((t - u.t) / (v.t - u.t)) : 1;
          return { x: u.x + (v.x - u.x) * k, y: u.y + (v.y - u.y) * k, up: false };
        },
        draw: (ctx, t) => {
          ctx.lineCap = 'round';
          const [cr, cg, cb] = table.at(t - a.t);
          ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.r, 0, 7);
          ctx.fill();
          for (let i = 1; i < points.length; i++) {
            const [u, v] = [points[i - 1]!, points[i]!];
            if (u.t > t) break;
            const k = v.t > u.t ? clamp((t - u.t) / (v.t - u.t)) : 1;
            const c = table.at(t - u.t);
            ctx.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
            ctx.lineWidth = u.r + v.r;
            ctx.beginPath();
            ctx.moveTo(u.x, u.y);
            ctx.lineTo(u.x + (v.x - u.x) * k, u.y + (v.y - u.y) * k);
            ctx.stroke();
          }
        },
      });
    }
  } else {
    const [, m] = sheet(8, 8);
    m.font = fontCss(d.font, d.size);
    const page = layout(d, (c) => m.measureText(c).width || d.size * 0.4);
    ({ width, height } = page);
    lineTall = page.tall;
    const maps = page.slots.map((s) => (s.blank ? null : glyphMap(d, s, book, tick)));
    const plan = schedule(
      d,
      page.slots.map((s, i) => ({
        wait: s.wait,
        blank: s.blank,
        length: maps[i]?.map.length ?? 0,
      })),
    );
    written = plan.end;
    page.slots.forEach((s, i) => {
      const g = maps[i];
      if (!g) return;
      const { map, res } = g;
      const { from, to } = plan.times[i]!;
      strokes += map.strokes;
      const k = s.scale / res;
      const [cos, sin] = [Math.cos(s.tilt) * k, Math.sin(s.tilt) * k];
      const place = (x: number, y: number) => {
        const [a, b] = [x - map.w / 2, y - map.h / 2];
        return { x: s.x + a * cos - b * sin, y: s.y + a * sin + b * cos };
      };
      /* 往下滴的地方：字下半部的筆畫底 */
      if (runny)
        for (let n = 0; n < 3; n++) {
          const x = Math.round(map.w * r.range(0.25, 0.75));
          for (let y = map.h - 1; y > map.h * 0.35; y--)
            if (map.ink[y * map.w + x]! > 200) {
              const p = place(x, y - 2 * res);
              drip(p.x, p.y, from + (to - from) * map.when[y * map.w + x]!, d.size);
              break;
            }
        }
      let done: HTMLCanvasElement | null = null;
      const [cv, cx] = sheet(map.w, map.h);
      const img = cx.createImageData(map.w, map.h);
      const paint = (t: number) => {
        const p = (t - from) / (to - from);
        inkAt(map, p, img.data);
        for (let q = 0; q < map.ink.length; q++) {
          if (!img.data[q * 4 + 3]) continue;
          const c = table.at((p - map.when[q]!) * (to - from));
          img.data[q * 4] = c[0];
          img.data[q * 4 + 1] = c[1];
          img.data[q * 4 + 2] = c[2];
        }
        cx.putImageData(img, 0, 0);
      };
      pieces.push({
        from,
        to,
        tip: (p) => {
          const q = penAt(map, p);
          return { ...place(q.x, q.y), up: q.up };
        },
        draw: (ctx, t) => {
          const old = t >= to + table.cool + 0.05;
          if (old && !done) {
            paint(to + table.cool + 1);
            const [c, cc] = sheet(map.w, map.h);
            cc.drawImage(cv, 0, 0);
            done = c;
          }
          if (!old) paint(t);
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.tilt);
          ctx.scale(k, k);
          ctx.drawImage(old ? done! : cv, -map.w / 2, -map.h / 2);
          ctx.restore();
        },
      });
    });
  }
  const outro = { stay: 0, fade: 1, wipe: 0.9, unwrite: 1.3, smoke: 1.4 }[d.ending];
  const rest = written + d.hold;
  const duration = Math.max(0.5, rest + outro);
  const grain = grainTile(d.ink, d.strength, d.seed);
  const nibPic = nibPicture(d.nib, d.color);
  const nib = nibPic && bake(nibPic, 2);
  const nibScale = (d.nibSize / 100) * Math.max(0.35, Math.min(2.2, unit / 90));
  const pitch =
    d.source === 'own' ? 64 : d.size * (1 + (d.paper === 'lined' ? d.lineGap : d.letterGap) / 100);
  /* 筆記本的線在字的腳下 */
  const base = d.source === 'own' ? 0 : (height - lineTall) / 2 + d.size * 1.02;
  const fogged = d.ink === 'frost' && d.paper === 'glass';
  const baked = new Map<
    number,
    {
      paper: HTMLCanvasElement | null;
      fog: HTMLCanvasElement | null;
      ink: CanvasRenderingContext2D;
    }
  >();
  const layers = (k: number) => {
    let b = baked.get(k);
    if (!b) {
      const pic = paperPicture(
        d.paper,
        width,
        height,
        d.paperColor,
        d.seed,
        Math.max(16, pitch),
        base,
      );
      b = {
        paper: pic && bake(pic, k),
        fog: d.paper === 'glass' ? bake(fogPicture(width, height, d.seed), k) : null,
        ink: sheet(width * k, height * k)[1],
      };
      /* 只留最近兩種大小（預覽與匯出） */
      if (baked.size > 1) baked.delete(baked.keys().next().value!);
      baked.set(k, b);
    }
    return b;
  };
  /* 會飄的亮點：沿著筆尖走過的路灑出來 */
  const sparkRate = { magic: 46, gold: 20, ember: 30 }[d.ink as 'magic'] ?? 0;
  const penWhere = (t: number) => {
    let last: Piece | null = null;
    for (const p of pieces) {
      if (t < p.from) {
        if (!last) return { ...p.tip(0), up: true };
        const [a, b] = [last.tip(1), p.tip(0)];
        const u = clamp((t - last.to) / Math.max(0.01, p.from - last.to));
        const e = u * u * (3 - 2 * u);
        return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, up: true };
      }
      if (t <= p.to) return p.tip((t - p.from) / (p.to - p.from));
      last = p;
    }
    return last ? { ...last.tip(1), up: true } : null;
  };
  const sparks = (ctx: Ctx, t: number) => {
    const rate = sparkRate * force;
    if (!rate) return;
    const life = 1.3;
    ctx.save();
    ctx.globalCompositeOperation =
      d.ink === 'ember' && d.paper !== 'night' ? 'source-over' : 'lighter';
    for (let i = Math.max(0, Math.ceil((t - life) * rate)); i <= t * rate; i++) {
      const born = i / rate;
      if (born < d.lead || born > written) continue;
      const at = penWhere(born);
      if (!at || at.up) continue;
      const q = createRandom(`spark-${d.seed}-${i}`);
      const age = (t - born) / (life * q.range(0.5, 1));
      if (age > 1) continue;
      const far = unit * 0.34 * age ** 0.6;
      const a = q.range(0, Math.PI * 2);
      const x = at.x + Math.cos(a) * far;
      const y = at.y + Math.sin(a) * far + unit * (d.ink === 'ember' ? -0.35 : 0.22) * age * age;
      const rr = unit * q.range(0.008, 0.03) * (1 - age);
      ctx.fillStyle =
        d.ink === 'ember'
          ? q.pick(['#ff9a2e', '#ffd46b', '#e8501c'])
          : q.next() < 0.5
            ? '#ffffff'
            : d.color;
      ctx.globalAlpha = 1 - age;
      ctx.beginPath();
      /* 四角的閃光 */
      const long = d.ink === 'ember' ? 1 : 2.6;
      ctx.moveTo(x, y - rr * long);
      ctx.quadraticCurveTo(x, y, x + rr * long, y);
      ctx.quadraticCurveTo(x, y, x, y + rr * long);
      ctx.quadraticCurveTo(x, y, x - rr * long, y);
      ctx.quadraticCurveTo(x, y, x, y - rr * long);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, rr * 0.7, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  };
  const glow =
    d.ink === 'neon'
      ? [0.36, 0.12]
      : d.ink === 'magic'
        ? [0.22]
        : d.ink === 'gold' && force
          ? [0.1]
          : [];

  const render = (ctx: Ctx, time: number) => {
    const m = ctx.getTransform();
    const k = Math.max(0.05, m.a);
    const L = layers(k);
    const ink = L.ink;
    const gone = d.ending === 'stay' || time <= rest ? 0 : clamp((time - rest) / outro);
    const back = 1 - gone;
    const t = d.ending === 'unwrite' && gone ? d.lead + (written - d.lead) * back * back : time;
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.globalCompositeOperation = 'source-over';
    ink.clearRect(0, 0, ink.canvas.width, ink.canvas.height);
    ink.setTransform(k, 0, 0, k, 0, 0);
    for (const p of pieces) if (t >= p.from) p.draw(ink, t);
    for (const q of drips) {
      const u = clamp((t - q.at) / 3.2);
      if (!u) continue;
      const len = q.len * (1 - (1 - u) ** 2.2);
      ink.strokeStyle = d.color;
      ink.fillStyle = d.color;
      ink.lineCap = 'round';
      ink.lineWidth = q.r * 1.5;
      ink.beginPath();
      ink.moveTo(q.x, q.y);
      ink.lineTo(q.x, q.y + len);
      ink.stroke();
      ink.beginPath();
      ink.ellipse(q.x, q.y + len, q.r * 1.15, q.r * 1.7, 0, 0, 7);
      ink.fill();
    }
    if (grain) {
      ink.globalCompositeOperation = 'destination-out';
      ink.fillStyle = ink.createPattern(grain, 'repeat')!;
      ink.fillRect(0, 0, width, height);
    }
    if (d.ending === 'wipe' && gone) {
      ink.globalCompositeOperation = 'destination-out';
      const edge = gone * 1.35 * width;
      const g = ink.createLinearGradient(edge - width * 0.35, 0, edge, 0);
      g.addColorStop(0, '#000');
      g.addColorStop(1, '#0000');
      ink.fillStyle = g;
      ink.fillRect(0, 0, width, height);
    }
    ctx.save();
    if (L.paper) ctx.drawImage(L.paper, 0, 0, width, height);
    if (L.fog) {
      if (fogged) {
        /* 手指擦過的地方看得到外面 */
        ink.globalCompositeOperation = 'source-out';
        ink.globalAlpha = 1;
        ink.drawImage(L.fog, 0, 0, width, height);
        if (gone && d.ending !== 'unwrite' && d.ending !== 'wipe') {
          ink.globalCompositeOperation = 'source-over';
          ink.globalAlpha = gone;
          ink.drawImage(L.fog, 0, 0, width, height);
          ink.globalAlpha = 1;
        }
        ctx.drawImage(ink.canvas, 0, 0, width, height);
      } else ctx.drawImage(L.fog, 0, 0, width, height);
    }
    if (!fogged) {
      const soft = d.ending === 'fade' || d.ending === 'smoke' ? back : 1;
      ctx.globalAlpha = soft * (d.ink === 'frost' ? 0.82 : 1);
      if (d.ending === 'smoke' && gone) {
        /* 一邊變散一邊往上飄 */
        const n = 7;
        for (let i = 0; i < n; i++) {
          const a = i * 2.4 + d.seed;
          const far = unit * 0.22 * gone * (0.4 + (i / n) * 0.9);
          ctx.globalAlpha = (back ** 1.4 * 1.7) / n;
          ctx.drawImage(
            ink.canvas,
            Math.cos(a) * far + Math.sin(gone * 5 + i) * unit * 0.05 * gone,
            Math.sin(a) * far - unit * 0.5 * gone * gone,
            width,
            height,
          );
        }
      } else {
        for (const g of glow) {
          ctx.shadowColor = d.color;
          /* 陰影的模糊不跟著變形走，自己乘 */
          ctx.shadowBlur = unit * g * k * Math.min(2, force);
          ctx.drawImage(ink.canvas, 0, 0, width, height);
        }
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';
        ctx.drawImage(ink.canvas, 0, 0, width, height);
      }
    }
    ctx.globalAlpha = 1;
    if (!gone) sparks(ctx, time);
    if (nib && pieces.length && time > 0.02) {
      const at = penWhere(Math.min(time, written));
      const leave = clamp((time - written - 0.1) / 0.5);
      const come = clamp((time - d.lead) / Math.max(0.15, Math.min(0.5, d.lead)) + 1);
      if (at && leave < 1 && come > 0) {
        const e = leave * leave + (1 - come) ** 2;
        const lift = at.up ? unit * 0.07 : 0;
        const box = NIB_BOX * nibScale;
        ctx.globalAlpha = clamp(1 - e * 1.1);
        ctx.translate(at.x + e * unit * 1.3 + lift * 0.6, at.y - e * unit - lift);
        /* 手會跟著筆畫輕輕晃 */
        ctx.rotate(Math.sin(time * 9) * 0.025);
        ctx.shadowColor = '#00000055';
        ctx.shadowBlur = 5 * k * nibScale;
        ctx.shadowOffsetX = -4 * k * nibScale;
        ctx.shadowOffsetY = 5 * k * nibScale;
        ctx.drawImage(nib, -NIB_TIP * nibScale, -box + NIB_TIP * nibScale, box, box);
      }
    }
    ctx.restore();
  };
  return {
    clip: { width, height, duration, loop: d.ending !== 'stay', frame: () => NO_FRAME, render },
    written,
    chars: d.source === 'own' ? 0 : Array.from(d.text.replace(/\s/g, '')).length,
    strokes,
  };
}
const NO_FRAME: Picture = { width: 1, height: 1, items: [] };

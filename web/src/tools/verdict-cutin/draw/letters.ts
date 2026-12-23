/** 圖上的字：劇本名、判定的大字、小字、弧形的字、繞著形狀的一句話 */
import { type FontValue, fontFamilyCss } from '@/core/fonts';
import { hashSigned, hashUnit } from '@/core/timeline/random';
import type { CutinDoc } from '../model';
import { clamp01, easeInOut, easeOut, overshoot, span } from '../timeline';
import { alpha, type Ctx, legible, mix, type Scene } from './base';

const fontOf = (f: FontValue, size: number) =>
  `${f.weight} ${Math.max(1, size).toFixed(2)}px ${fontFamilyCss(f.family)}`;
/** 圖上會用到的字（載字型用） */
export const lettersOf = (d: CutinDoc) => ({
  title: d.title,
  big: d.verdicts.map((v) => v.title).join(''),
  small: `${d.motto}${d.verdicts.map((v) => v.sub + v.arc).join('')}`,
});

/** 中文一個字一塊，英文、數字整串一塊 */
export function pieces(text: string): string[] {
  return text.match(/[\p{Script=Latin}\p{N}'’.,!?%+\-−]+|\s+|./gsu)?.filter((s) => s.trim()) ?? [];
}

interface Glyph {
  text: string;
  x: number;
  y: number;
  size: number;
  turn: number;
  /** 出場的順序（0～1） */
  at: number;
}
/** 劇本名排在形狀上：每個字的位置（以半徑為 1） */
export function titleGlyphs(d: CutinDoc): Glyph[] {
  const rows = d.title
    .split('\n')
    .map((r) => pieces(r))
    .filter((r) => r.length)
    .slice(0, 5);
  if (!rows.length) return [];
  const out: Glyph[] = [];
  const most = Math.max(...rows.map((r) => r.reduce((n, p) => n + units(p), 0)));
  const k = d.titleSize / 100;
  if (d.titleLayout === 'arc') {
    const all = rows.flat();
    const size = Math.min(0.34, 3.4 / all.reduce((n, p) => n + units(p), 0)) * k;
    let at = (-all.reduce((n, p) => n + units(p), 0) / 2) * size * 1.12;
    for (const p of all) {
      const w = units(p) * size * 1.12;
      const a = (at + w / 2) / 0.72;
      at += w;
      out.push({
        text: p,
        x: 0.72 * Math.sin(a),
        y: 0.12 - 0.72 * Math.cos(a),
        size,
        turn: a,
        at: 0,
      });
    }
  } else if (d.titleLayout === 'vertical') {
    const size = Math.min(1.75 / most / 1.06, 1.7 / rows.length / 1.35) * k;
    rows.forEach((row, i) => {
      const x = ((rows.length - 1) / 2 - i) * size * 1.38;
      const drop = (i - (rows.length - 1) / 2) * size * 0.7;
      let y = -(row.length - 1) / 2;
      for (const p of row)
        out.push({ text: p, x, y: y++ * size * 1.06 + drop, size, turn: 0, at: 0 });
    });
  } else {
    const wide = d.titleLayout === 'scatter';
    const size =
      Math.min((wide ? 1.72 : 1.85) / most / (wide ? 1.16 : 1.04), 1.5 / rows.length / 1.18, 0.62) *
      k;
    rows.forEach((row, i) => {
      const n = row.reduce((s, p) => s + units(p), 0);
      const y = (i - (rows.length - 1) / 2) * size * (wide ? 1.22 : 1.2);
      /* 錯落：字少的那一行拉開，大小、高低各差一點 */
      const gap =
        wide && row.length > 1
          ? size * (0.08 + (0.75 * (most - n) + 0.25) / (row.length - 1) / 1.5)
          : size * 0.03;
      const total = n * size + gap * (row.length - 1);
      let x = -total / 2 + (wide ? Math.max(0, 0.9 - total / 2) * (i % 2 ? 0.55 : -0.55) : 0);
      row.forEach((p, j) => {
        const w = units(p) * size;
        out.push({
          text: p,
          x: x + w / 2 + (wide ? hashSigned(d.seed, i * 20 + j, 61) * size * 0.05 : 0),
          y: y + (wide ? hashSigned(d.seed, i * 20 + j, 62) * size * 0.15 : 0),
          size: size * (wide ? 1 + 0.13 * hashSigned(d.seed, i * 20 + j, 63) : 1),
          turn: 0,
          at: 0,
        });
        x += w + gap;
      });
    });
  }
  /* 出場大致照讀的順序，稍微打亂 */
  const order = out
    .map((_, i) => ({ i, key: i + (hashUnit(d.seed, i, 64) - 0.5) * 3.4 }))
    .sort((p, q) => p.key - q.key);
  order.forEach(({ i }, n) => {
    out[i]!.at = out.length > 1 ? n / (out.length - 1) : 0;
  });
  return out;
}
/** 一塊佔幾個全形字的寬 */
function units(p: string): number {
  return /^[\p{Script=Latin}\p{N}'’.,!?%+\-−]+$/u.test(p) ? Math.max(0.55, p.length * 0.55) : 1;
}

const setText = (ctx: Ctx, f: FontValue, size: number) => {
  ctx.font = fontOf(f, size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
};
/** 字的影子：疊在很亮的場景上也讀得到 */
function shade(ctx: Ctx, s: Scene, size: number, color = '#000000'): void {
  if (!s.d.shade) return;
  ctx.shadowColor = alpha(color, 0.75);
  ctx.shadowBlur = size * 0.16 * s.k;
}

export function drawTitle(ctx: Ctx, s: Scene): void {
  const { d, R, a, t } = s;
  const gone = span(t, a.turn[0], a.turn[0] + (a.turn[1] - a.turn[0]) * 0.55);
  if (gone >= 1) return;
  const step = a.type[1] - a.type[0];
  for (const [i, g] of titleGlyphs(d).entries()) {
    const p = easeOut(span(t, a.type[0] + g.at * step, a.type[0] + g.at * step + 0.16));
    if (p <= 0) continue;
    const size = g.size * R;
    const flash = 1 - span(t, a.type[0] + g.at * step, a.type[0] + g.at * step + 0.3);
    const lift = easeInOut(span(t, a.turn[0] - 0.12, a.turn[0] + 0.04));
    ctx.save();
    const out = easeOut(gone);
    ctx.translate(
      g.x * R * (1 + 0.35 * out) + hashSigned(d.seed, i, 65) * R * 0.06 * (1 - p),
      g.y * R * (1 + 0.35 * out) + (1 - p) * R * 0.05,
    );
    ctx.rotate(g.turn + hashSigned(d.seed, i, 66) * 0.3 * out);
    ctx.scale(1 + 0.12 * lift + 0.2 * out, 1 + 0.12 * lift + 0.2 * out);
    ctx.globalAlpha = p * (1 - gone);
    setText(ctx, d.titleFont, size);
    if (lift > 0) {
      ctx.shadowColor = s.tint.a;
      ctx.shadowBlur = size * 0.5 * lift * s.k;
    } else shade(ctx, s, size);
    ctx.fillStyle = mix(s.tint.ink, s.tint.a, Math.max(flash * 0.6, lift * 0.35));
    ctx.fillText(g.text, 0, 0);
    /* 劇本名下面常常什麼都沒有，影子畫兩次才壓得住亮的場景 */
    if (d.shade && lift <= 0) ctx.fillText(g.text, 0, 0);
    ctx.restore();
  }
}

/** 判定的大字：每一塊的位置、大小（以半徑為 1） */
export function bigGlyphs(
  ctx: Ctx,
  d: CutinDoc,
  title: string,
): { text: string; x: number; y: number; size: number }[] {
  const list = pieces(title);
  if (!list.length) return [];
  const rows =
    list.length > 5
      ? [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))]
      : [list];
  ctx.font = fontOf(d.font, 100);
  const em = (p: string) => Math.max(0.5, ctx.measureText(p).width / 100);
  const gap = 0.04;
  const width = (r: string[]) => r.reduce((n, p) => n + em(p), 0) + gap * (r.length - 1);
  const size =
    Math.min(rows.length > 1 ? 0.42 : 0.66, 1.62 / Math.max(...rows.map(width))) * (d.size / 100);
  const out: { text: string; x: number; y: number; size: number }[] = [];
  rows.forEach((r, i) => {
    let x = (-width(r) / 2) * size;
    r.forEach((p, j) => {
      const w = em(p) * size;
      const wave = r.length === 1 ? 0 : j % 2 ? 1 : -1;
      out.push({
        text: p,
        x: x + w / 2,
        y:
          -0.04 +
          (i - (rows.length - 1) / 2) * size * 1.12 +
          wave * size * 0.17 * (d.stagger / 100),
        size,
      });
      x += w + gap * size;
    });
  });
  return out;
}

export function drawBig(ctx: Ctx, s: Scene): void {
  const { d, R, a, t } = s;
  const all = bigGlyphs(ctx, d, s.v.title);
  const [from, to] = a.land;
  const long = to - from;
  const leave = easeInOut(span(t, ...a.exit));
  for (const [i, g] of all.entries()) {
    const n = all.length;
    const wait = d.arrival === 'write' || d.arrival === 'stamp' ? 0.55 : 0.3;
    const p0 = from + (n > 1 ? (i / (n - 1)) * long * wait : 0);
    const raw = span(t, p0, p0 + long * (1 - wait));
    if (raw <= 0) continue;
    const p = easeOut(raw);
    const back = overshoot(raw);
    let { x, y } = g;
    let sx = 1;
    let sy = 1;
    let turn = 0;
    let on = clamp01(raw * 3);
    const side = i % 2 ? 1 : -1;
    switch (d.arrival) {
      case 'drift':
        x += (i - (n - 1) / 2) * 0.16 * (1 - p);
        y += side * 0.34 * (1 - back);
        break;
      case 'drop':
        y -= 0.9 * (1 - back);
        turn = side * 0.25 * (1 - p);
        break;
      case 'zoom':
        sx = sy = 1 + 2.2 * (1 - p);
        break;
      case 'spread':
        x *= back;
        sx = sy = 0.5 + 0.5 * p;
        break;
      case 'flip':
        sx = Math.cos((1 - p) * Math.PI * 1.5);
        break;
      case 'stamp':
        sx = sy = 1 + 1.4 * (1 - clamp01(raw * 2.4)) ** 2;
        turn = side * 0.14 * (1 - clamp01(raw * 2.4));
        on = clamp01(raw * 5);
        break;
      case 'write':
        sy = 1;
        break;
    }
    const size = g.size * R;
    ctx.save();
    ctx.translate(x * R, y * R);
    ctx.rotate(turn);
    ctx.scale(sx, sy);
    ctx.globalAlpha = on * (1 - leave);
    if (d.arrival === 'write') {
      /* 從左上往右下刷出來 */
      const c = new Path2D();
      const w = size * Math.max(1.3, g.text.length * 0.7);
      c.moveTo(-w, -size);
      c.lineTo(-w + 2.6 * w * p, -size);
      c.lineTo(-w + 2.6 * w * p - size * 0.8, size);
      c.lineTo(-w - size, size);
      c.closePath();
      ctx.clip(c);
    }
    setText(ctx, d.font, size);
    const hot = 1 - span(t, p0, p0 + long * 1.3);
    if (hot > 0 && s.v.tone !== 'fail' && s.v.tone !== 'dark') {
      ctx.save();
      ctx.shadowColor = s.tint.hi;
      ctx.shadowBlur = size * 0.45 * hot * s.k;
      ctx.fillStyle = s.tint.ink;
      ctx.fillText(g.text, 0, 0);
      ctx.restore();
    }
    shade(ctx, s, size, s.tint.lo);
    ctx.fillStyle = s.tint.ink;
    ctx.fillText(g.text, 0, 0);
    ctx.restore();
  }
  /* 下面的小字 */
  const sub = s.v.sub.trim();
  const q = easeOut(span(t, to - long * 0.35, to + 0.18)) * (1 - leave);
  if (sub && q > 0 && all.length) {
    const low = Math.max(...all.map((g) => g.y + g.size * 0.52));
    const size = R * 0.105 * Math.min(1, 12 / Math.max(1, wideOf(sub)));
    ctx.save();
    ctx.globalAlpha = q;
    ctx.translate(0, Math.min(0.68, low + 0.13) * R);
    setText(ctx, d.subFont, size);
    shade(ctx, s, size, s.tint.lo);
    ctx.fillStyle = s.tint.ink;
    spaced(ctx, sub, size * (0.14 + 0.5 * (1 - q)));
    ctx.restore();
  }
}
const wideOf = (text: string) =>
  [...text].reduce((n, c) => n + (c.charCodeAt(0) < 0x2e80 ? 0.55 : 1), 0);
function spaced(ctx: Ctx, text: string, gap: number): void {
  const list = [...text];
  const w = list.map((c) => ctx.measureText(c).width);
  let x = -(w.reduce((n, v) => n + v, 0) + gap * (list.length - 1)) / 2;
  list.forEach((c, i) => {
    ctx.fillText(c, x + w[i]! / 2, 0);
    x += w[i]! + gap;
  });
}

interface ArcChar {
  text: string;
  color: string;
}
/** 沿著圓弧寫字；bottom＝寫在下緣（字的頭朝圓心） */
function arcText(
  ctx: Ctx,
  s: Scene,
  chars: readonly ArcChar[],
  o: {
    r: number;
    size: number;
    gap: number;
    bottom: boolean;
    turn: number;
    show: number;
    max?: number;
  },
): void {
  setText(ctx, s.d.subFont, o.size);
  let gap = o.gap;
  const w = chars.map((c) => ctx.measureText(c.text).width);
  const sum = w.reduce((n, v) => n + v, 0);
  /* 太長就擠一點 */
  const room = (o.max ?? 2.4) * o.r;
  let k = 1;
  if (sum + gap * chars.length > room) {
    gap = Math.max(0, (room - sum) / chars.length);
    k = Math.min(1, room / (sum + gap * chars.length));
  }
  const total = (sum + gap * (chars.length - 1)) * k;
  let at = -total / 2;
  chars.forEach((c, i) => {
    const step = w[i]! * k;
    const ang = (at + step / 2) / o.r;
    at += step + gap * k;
    const on = o.show * (chars.length + 3) - i;
    if (on <= 0) return;
    ctx.save();
    ctx.rotate(o.bottom ? o.turn - ang : o.turn + ang);
    ctx.translate(0, o.bottom ? o.r : -o.r);
    ctx.scale(k, k);
    ctx.globalAlpha *= Math.min(1, on / 3);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 0);
    ctx.restore();
  });
}
/** 圓裡面上下兩道弧形字 */
export function drawArcs(ctx: Ctx, s: Scene): void {
  const text = s.v.arc.trim();
  const leave = easeInOut(span(s.t, ...s.a.exit));
  const show = span(s.t, s.a.land[0] + 0.12, s.a.land[1] + 0.3);
  if (!text || show <= 0 || leave >= 1) return;
  const chars = [...text].map((c) => ({ text: c, color: s.tint.ink }));
  ctx.save();
  ctx.globalAlpha = 1 - leave;
  shade(ctx, s, s.R * 0.09, s.tint.lo);
  const o = { r: s.R * 0.79, size: s.R * 0.1, gap: s.R * 0.045, max: 1.9, show };
  const sway = 0.05 * Math.sin(s.t * 1.1) + 0.25 * (1 - easeOut(show));
  arcText(ctx, s, chars, { ...o, bottom: false, turn: sway });
  arcText(ctx, s, chars, { ...o, bottom: true, turn: sway });
  ctx.restore();
}
/** 一句話裡用星號包起來的字輪流用主色、配色 */
export function mottoChars(motto: string, s: Pick<Scene, 'tint'>): ArcChar[] {
  const out: ArcChar[] = [];
  let hits = 0;
  for (const [i, part] of motto.split('*').entries()) {
    const hot = i % 2 === 1;
    const color = hot ? legible(hits++ % 2 ? s.tint.b : s.tint.a) : s.tint.ink;
    for (const c of part.replace(/\s+/g, ' ')) out.push({ text: c, color });
  }
  return out;
}
/** 形狀外圈的一句話，上下各一次，慢慢轉 */
export function drawMotto(ctx: Ctx, s: Scene, r: number, max = 2.75): void {
  const chars = mottoChars(s.d.motto.trim(), s);
  const leave = easeInOut(span(s.t, ...s.a.exit));
  const show = span(s.t, s.a.land[0] + 0.2, s.a.land[1] + 0.65);
  if (!chars.length || show <= 0 || leave >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - leave;
  shade(ctx, s, s.R * 0.1);
  const turn = (s.t - s.a.land[1]) * 0.09 * (s.d.spin / 100);
  const o = { r: s.R * r, size: s.R * 0.112, gap: s.R * 0.06, max, show };
  arcText(ctx, s, chars, { ...o, bottom: false, turn });
  arcText(ctx, s, chars, { ...o, bottom: true, turn });
  ctx.restore();
}

/**
 * 證據小物的畫法（2026-12-07，規格 F46、3.12；形狀、筆觸、配色都是本站自己設計的）。
 * 每一個以中心為原點、旋轉後畫在 w × h 的範圍裡；亂數用小物自己的種子（複本長得一樣）。
 *
 * - 一般（normal）：塗黑條、紅圈、紅筆線、叉、文字印章、便利貼、血跡與污漬、修補膠帶。發現時與解讀後只畫這些
 *   （解讀後照每條塗黑條的設定拿掉）。
 * - 發光（glow，只在 UV・魯米諾）：隱形墨水、UV 印章・魔法陣、血跡（擦掉的也是）的魯米諾反應。
 */
import { makeCanvas } from '@/core/image';
import { createRandom, type Random } from '@/core/timeline';
import { type Mark, markDrawn, markGlows, type ViewState } from '../evidence';
import { DECOR_SERIF, FONT_SPECS } from '../fonts';
import { flowPlain } from '../layout';
import type { Handout } from '../model';
import { type Ctx, fontOf, measurer, rgba, roundRectPath } from './canvas';

/** 便利貼、隱形墨水的字型（手寫） */
export const HAND_FONT = FONT_SPECS.iansui.family;
/** 魯米諾反應的顏色 */
export const LUMINOL = '#b8ecff';
/** 便利貼的字色 */
const NOTE_INK = '#3a3220';

const rndOf = (m: Mark, salt = 0): Random => createRandom(m.seed * 7919 + salt);

/** 在小物自己的座標系（中心為原點、已旋轉）裡畫 */
function local(ctx: Ctx, m: Mark, draw: () => void): void {
  ctx.save();
  ctx.translate(m.cx, m.cy);
  if (m.rot) ctx.rotate((m.rot * Math.PI) / 180);
  draw();
  ctx.restore();
}

/** 畫這張的證據小物：phase normal＝看得到的一般小物；glow＝UV 下發光的（只在 UV 時呼叫） */
export function drawMarks(
  ctx: Ctx,
  h: Handout,
  scale: number,
  state: ViewState,
  phase: 'normal' | 'glow',
): void {
  const list = h.marks;
  if (!list?.length) return;
  for (const m of list) {
    if (phase === 'glow') {
      if (markGlows(m)) local(ctx, m, () => glow(ctx, m, scale));
      continue;
    }
    if (!markDrawn(m, state)) continue;
    local(ctx, m, () => normal(ctx, m, scale));
  }
}

/** 一般的畫法（每一種一個函式） */
const NORMAL: Partial<Record<Mark['kind'], (ctx: Ctx, m: Mark, scale: number) => void>> = {
  redact: (ctx, m) => redact(ctx, m),
  circle: (ctx, m) => circle(ctx, m),
  line: (ctx, m) => penLine(ctx, m),
  cross: (ctx, m) => cross(ctx, m),
  stamp: stamp,
  note: note,
  blood: (ctx, m) => blood(ctx, m, m.color, 0.85, 0),
  tape: (ctx, m) => tape(ctx, m),
};

function normal(ctx: Ctx, m: Mark, scale: number): void {
  NORMAL[m.kind]?.(ctx, m, scale);
}

function glow(ctx: Ctx, m: Mark, scale: number): void {
  if (m.kind === 'uvink') uvInk(ctx, m, scale);
  else if (m.kind === 'uvseal') uvSeal(ctx, m, scale);
  else if (m.kind === 'blood') blood(ctx, m, LUMINOL, 0.8, 12 * scale);
}

/* ---------- 一般 ---------- */

/** 塗黑條：麥克筆塗的長條（上下緣微微不平） */
function redact(ctx: Ctx, m: Mark): void {
  const r = rndOf(m);
  const w = m.w;
  const h = m.h;
  const amp = Math.min(1.4, h * 0.07);
  const step = 7;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2 + r.signed() * amp);
  for (let x = -w / 2 + step; x < w / 2; x += step) ctx.lineTo(x, -h / 2 + r.signed() * amp);
  ctx.lineTo(w / 2, -h / 2 + r.signed() * amp);
  ctx.lineTo(w / 2 + r.signed() * amp, h / 2);
  for (let x = w / 2 - step; x > -w / 2; x -= step) ctx.lineTo(x, h / 2 + r.signed() * amp);
  ctx.lineTo(-w / 2, h / 2 + r.signed() * amp);
  ctx.closePath();
  ctx.fillStyle = m.color;
  ctx.fill();
}

const penWidth = (m: Mark, k: number, min: number) => Math.max(min, Math.min(m.w, m.h) * k);

/** 手寫的紅圈：一圈多一點、半徑有起伏 */
function circle(ctx: Ctx, m: Mark): void {
  const r = rndOf(m);
  const lw = penWidth(m, 0.05, 2.2);
  const rx = Math.max(2, m.w / 2 - lw);
  const ry = Math.max(2, m.h / 2 - lw);
  const start = -Math.PI * 0.6 + r.signed() * 0.3;
  const turn = Math.PI * 2 * (1.08 + r.next() * 0.08);
  const ph = r.next() * Math.PI * 2;
  const steps = 72;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = start + turn * t;
    const k = 1 + 0.035 * Math.sin(a * 3 + ph) + (t > 0.85 ? (t - 0.85) * 0.25 : 0);
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.strokeStyle = rgba(m.color, 0.88);
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** 紅筆線：微微起伏的一條粗線 */
function penLine(ctx: Ctx, m: Mark): void {
  const r = rndOf(m);
  const lw = Math.max(2, m.h * 0.32);
  const amp = Math.min(m.h * 0.2, 2);
  const ph = r.next() * Math.PI * 2;
  const x0 = -m.w / 2 + lw / 2;
  const x1 = m.w / 2 - lw / 2;
  ctx.beginPath();
  const n = Math.max(2, Math.round((x1 - x0) / 8));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = Math.sin(i * 0.9 + ph) * amp * 0.6 + r.signed() * amp * 0.3;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.strokeStyle = rgba(m.color, 0.88);
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** 叉：兩筆，稍微彎 */
function cross(ctx: Ctx, m: Mark): void {
  const r = rndOf(m);
  const lw = penWidth(m, 0.09, 3);
  const hw = m.w / 2 - lw;
  const hh = m.h / 2 - lw;
  ctx.strokeStyle = rgba(m.color, 0.9);
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  for (const s of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(-hw * s, -hh);
    ctx.quadraticCurveTo(r.signed() * hw * 0.12, r.signed() * hh * 0.12, hw * s, hh);
    ctx.stroke();
  }
}

/** 文字印章：雙線的框＋粗字，墨色不均（隨機的小點透出紙色） */
function stamp(ctx: Ctx, m: Mark, scale: number): void {
  const pw = Math.max(1, Math.ceil(m.w * scale));
  const ph = Math.max(1, Math.ceil(m.h * scale));
  const off = makeCanvas(pw, ph);
  const o = off.getContext('2d') as Ctx | null;
  if (!o) return;
  o.scale(pw / m.w, ph / m.h);
  const lw = Math.max(2, m.h * 0.065);
  o.strokeStyle = m.color;
  o.lineWidth = lw;
  o.beginPath();
  roundRectPath(o, lw / 2, lw / 2, m.w - lw, m.h - lw, Math.min(8, m.h * 0.14));
  o.stroke();
  o.lineWidth = 1;
  o.beginPath();
  roundRectPath(o, lw + 3, lw + 3, m.w - lw * 2 - 6, m.h - lw * 2 - 6, Math.min(5, m.h * 0.1));
  o.stroke();
  const text = m.text.trim().replace(/\s+/g, ' ');
  if (text) {
    const n = Math.max(1, Array.from(text).length);
    const size = Math.max(6, Math.min(m.h * 0.5, ((m.w - lw * 2 - 16) / n) * 1.05));
    o.font = fontOf({ family: DECOR_SERIF, weight: 900, size });
    o.fillStyle = m.color;
    o.textAlign = 'center';
    o.textBaseline = 'middle';
    o.fillText(text, m.w / 2, m.h / 2 + size * 0.04, m.w - lw * 2 - 10);
  }
  /* 墨色不均：挖掉一些小點 */
  const r = rndOf(m, 1);
  o.globalCompositeOperation = 'destination-out';
  const dots = Math.round((m.w * m.h) / 30);
  for (let i = 0; i < dots; i++) {
    o.globalAlpha = 0.3 + r.next() * 0.7;
    const s = 0.6 + r.next() * 1.6;
    o.fillRect(r.next() * m.w, r.next() * m.h, s, s);
  }
  ctx.save();
  ctx.globalAlpha = 0.86;
  ctx.drawImage(off, -m.w / 2, -m.h / 2, m.w, m.h);
  ctx.restore();
}

/** 便利貼：紙、上緣的膠、淡淡的影子、手寫字 */
function note(ctx: Ctx, m: Mark, scale: number): void {
  const x = -m.w / 2;
  const y = -m.h / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 6 * scale;
  ctx.shadowOffsetY = 2 * scale;
  ctx.fillStyle = m.color;
  ctx.fillRect(x, y, m.w, m.h);
  ctx.restore();
  const g = ctx.createLinearGradient(0, y, 0, y + m.h);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.06)');
  g.addColorStop(0.14, 'rgba(0, 0, 0, 0.02)');
  g.addColorStop(0.15, 'rgba(255, 255, 255, 0.12)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.04)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, m.w, m.h);
  const text = m.text.trim();
  if (!text) return;
  const size = Math.max(8, Math.min(20, m.h * 0.17));
  const st = { family: HAND_FONT, weight: 400, size };
  const rows = flowPlain(text, { width: Math.max(8, m.w - 18), measure: measurer(ctx, st) });
  const lh = size * 1.35;
  ctx.save();
  ctx.font = fontOf(st);
  ctx.fillStyle = NOTE_INK;
  ctx.textBaseline = 'middle';
  const max = Math.max(1, Math.floor((m.h - 14) / lh));
  rows.slice(0, max).forEach((row, i) => {
    for (const c of row.cells) ctx.fillText(c.ch, x + 9 + c.x, y + 10 + lh * (i + 0.5));
  });
  ctx.restore();
}

/** 血跡的形狀：一大團（邊緣起伏、幾個突出）＋周圍的小滴 */
function bloodPath(ctx: Ctx, m: Mark): void {
  const r = rndOf(m, 2);
  const rx = m.w / 2;
  const ry = m.h / 2;
  const n = 28;
  const base = 0.5 + r.next() * 0.08;
  const spikes = new Set<number>();
  for (let i = 0; i < 4; i++) spikes.add(r.int(0, n - 1));
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    let k = base * (0.82 + r.next() * 0.3);
    if (spikes.has(i % n)) k = Math.min(0.95, k * (1.45 + r.next() * 0.3));
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
  const drops = 5 + r.int(0, 5);
  for (let i = 0; i < drops; i++) {
    const a = r.next() * Math.PI * 2;
    const d = 0.62 + r.next() * 0.33;
    const s = Math.max(1, Math.min(rx, ry) * (0.03 + r.next() * 0.07));
    const x = Math.cos(a) * rx * d;
    const y = Math.sin(a) * ry * d;
    ctx.moveTo(x + s, y);
    ctx.arc(x, y, s, 0, Math.PI * 2);
  }
}

function blood(ctx: Ctx, m: Mark, color: string, alpha: number, blur: number): void {
  ctx.save();
  bloodPath(ctx, m);
  if (blur) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
  }
  ctx.fillStyle = rgba(color, alpha);
  ctx.fill();
  ctx.shadowBlur = 0;
  /* 中間深一點 */
  ctx.scale(0.6, 0.6);
  bloodPath(ctx, m);
  ctx.fillStyle = blur ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.22)';
  ctx.fill();
  ctx.restore();
}

/** 修補膠帶：半透明、兩端撕成鋸齒 */
function tape(ctx: Ctx, m: Mark): void {
  const r = rndOf(m);
  const x0 = -m.w / 2;
  const x1 = m.w / 2;
  const y0 = -m.h / 2;
  const y1 = m.h / 2;
  const tooth = Math.min(4, m.w * 0.04);
  const teeth = Math.max(2, Math.round(m.h / 5));
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y0);
  for (let i = 1; i <= teeth; i++)
    ctx.lineTo(x1 - (i % 2 ? tooth * (0.4 + r.next() * 0.6) : 0), y0 + (m.h * i) / teeth);
  ctx.lineTo(x0, y1);
  for (let i = teeth - 1; i >= 0; i--)
    ctx.lineTo(x0 + (i % 2 ? tooth * (0.4 + r.next() * 0.6) : 0), y0 + (m.h * i) / teeth);
  ctx.closePath();
  ctx.fillStyle = rgba(m.color, 0.72);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  for (let y = y0 + 3; y < y1; y += 6) ctx.fillRect(x0, y, m.w, 1);
  ctx.restore();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/* ---------- UV 下發光 ---------- */

/** 隱形墨水：手寫字、螢光色、外面一圈光 */
function uvInk(ctx: Ctx, m: Mark, scale: number): void {
  const text = m.text.trim();
  if (!text) return;
  const lines = text.split('\n');
  const longest = Math.max(1, ...lines.map((l) => Array.from(l).length));
  const size = Math.max(8, Math.min(m.h / (lines.length * 1.3), (m.w / longest) * 1.05, 40));
  ctx.save();
  ctx.font = fontOf({ family: HAND_FONT, weight: 400, size });
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = m.color;
  ctx.shadowColor = m.color;
  const lh = size * 1.3;
  const top = -((lines.length - 1) * lh) / 2;
  for (const blur of [14, 4]) {
    ctx.shadowBlur = blur * scale;
    lines.forEach((l, i) => {
      ctx.fillText(l, 0, top + i * lh, m.w);
    });
  }
  ctx.restore();
}

/** UV 印章・魔法陣：兩圈、六芒星、圈之間的刻記，中間可以有字 */
function uvSeal(ctx: Ctx, m: Mark, scale: number): void {
  const R = Math.max(4, Math.min(m.w, m.h) / 2 - 3);
  const lw = Math.max(1.4, R * 0.025);
  ctx.save();
  ctx.scale(m.w / Math.min(m.w, m.h), m.h / Math.min(m.w, m.h));
  ctx.strokeStyle = m.color;
  ctx.fillStyle = m.color;
  ctx.lineWidth = lw;
  ctx.shadowColor = m.color;
  for (const blur of [12, 3]) {
    ctx.shadowBlur = blur * scale;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.moveTo(R * 0.82, 0);
    ctx.arc(0, 0, R * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    /* 六芒星 */
    const s = R * 0.78;
    ctx.beginPath();
    for (const off of [0, Math.PI / 3]) {
      for (let i = 0; i <= 3; i++) {
        const a = off - Math.PI / 2 + (i * Math.PI * 2) / 3;
        if (i) ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
        else ctx.moveTo(Math.cos(a) * s, Math.sin(a) * s);
      }
    }
    ctx.stroke();
    /* 圈之間的刻記 */
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      const k = i % 3 === 0 ? 0.86 : 0.9;
      ctx.moveTo(Math.cos(a) * R * k, Math.sin(a) * R * k);
      ctx.lineTo(Math.cos(a) * R * 0.96, Math.sin(a) * R * 0.96);
    }
    ctx.stroke();
    const text = m.text.trim();
    if (text) {
      const n = Math.max(1, Array.from(text).length);
      const size = Math.max(6, Math.min(R * 0.36, (R * 0.9) / n));
      ctx.font = fontOf({ family: DECOR_SERIF, weight: 700, size });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0, R * 0.9);
    }
  }
  ctx.restore();
}

/** UV・魯米諾：整張（外形以內）蓋一層深紫，透明的地方照樣透明 */
export function uvOverlay(ctx: Ctx, w: number, h: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(16, 6, 40, 0.84)';
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.2,
    w / 2,
    h / 2,
    Math.hypot(w, h) / 2,
  );
  g.addColorStop(0, 'rgba(90, 40, 170, 0.12)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** 證據小物要的字型（字型只下載用到的字） */
export function markFontNeeds(h: Handout): { family: string; weight: number; text: string }[] {
  const out: { family: string; weight: number; text: string }[] = [];
  let hand = '';
  let stampText = '';
  let seal = '';
  for (const m of h.marks ?? []) {
    if (m.kind === 'note' || m.kind === 'uvink') hand += m.text;
    else if (m.kind === 'stamp') stampText += m.text;
    else if (m.kind === 'uvseal') seal += m.text;
  }
  if (hand.trim()) out.push({ family: HAND_FONT, weight: 400, text: hand });
  if (stampText.trim()) out.push({ family: DECOR_SERIF, weight: 900, text: stampText });
  if (seal.trim()) out.push({ family: DECOR_SERIF, weight: 700, text: seal });
  return out;
}

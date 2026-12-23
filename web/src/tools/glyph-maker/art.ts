import type { Picture, Shape } from '@/core/vector';
import { PICTURE_MONO } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  line,
  mix,
  paperGrain,
  path,
  radial,
  rect,
  shuffled,
  text,
} from '@/core/vector/kit';
import { type Alphabet, glyphShapes } from './glyphs';
import { type GlyphDoc, isWitch, lettersOf } from './model';

/** 訊息排成行：null 是空格 */
export function wrapText(d: GlyphDoc): { rows: (string | null)[][]; missing: string[] } {
  const set = new Set<string>(lettersOf(d));
  const missing: string[] = [];
  const rows: (string | null)[][] = [];
  let words = d.text.normalize('NFKC');
  /* toUpperCase 會把 ß 變成 SS；魔女文字有自己的 ß */
  if (isWitch(d.style)) words = words.replaceAll('ß', 'ẞ');
  for (const src of words.toUpperCase().split('\n')) {
    let row: (string | null)[] = [];
    for (const word of src.trim().split(/\s+/)) {
      const cs = [...word].filter((c) => {
        if (set.has(c)) return true;
        if (!/[\p{P}\p{S}ˊˇˋ˙]/u.test(c) && !missing.includes(c)) missing.push(c);
        return false;
      });
      if (!cs.length) continue;
      if (row.length && row.length + 1 + cs.length > d.wrap) {
        rows.push(row);
        row = [];
      }
      if (row.length) row.push(null);
      for (const c of cs) {
        if (row.length >= d.wrap) {
          rows.push(row);
          row = [];
        }
        row.push(c);
      }
    }
    if (row.length) rows.push(row);
  }
  return { rows, missing };
}

function back(d: GlyphDoc, w: number, h: number): Shape[] {
  if (d.paper === 'none') return [];
  if (d.paper === 'night')
    return [
      rect(0, 0, w, h, { fill: '#14131a' }),
      rect(0, 0, w, h, {
        fill: radial(
          w / 2,
          h / 2,
          Math.hypot(w, h) / 2,
          [0, 'rgba(90,70,140,0.35)'],
          [1, 'rgba(0,0,0,0)'],
        ),
      }),
    ];
  const stone = d.paper === 'stone';
  const r = createRandom(`glyph-back-${d.paper}`);
  const spots: Shape[] = [];
  for (let i = 0; i < 26; i++) {
    const [x, y, s] = [r.range(0, w), r.range(0, h), r.range(60, 260)];
    const c = stone ? r.pick(['#6f6c66', '#b8b3a8']) : r.pick(['#a9803f', '#f7e8c0']);
    spots.push(circle(x, y, s, { fill: radial(x, y, s, [0, alpha(c, 0.24)], [1, alpha(c, 0)]) }));
  }
  let cracks = '';
  if (stone)
    for (let i = 0; i < 6; i++) {
      let [x, y] = [r.range(0, w), r.next() < 0.5 ? 0 : h];
      const dy = y ? -1 : 1;
      cracks += `M${x} ${y}`;
      for (let k = 0; k < r.int(4, 9); k++) {
        x += r.signed() * 34;
        y += dy * r.range(12, 40);
        cracks += `L${x.toFixed(1)} ${y.toFixed(1)}`;
      }
    }
  return [
    rect(0, 0, w, h, { fill: stone ? '#96928a' : '#e3cb96' }),
    ...spots,
    ...paperGrain(w, h, `glyph-${d.paper}`, {
      color: stone ? '#2f2d2a' : '#6b4418',
      amount: stone ? 2.4 : 1.2,
    }),
    ...(cracks ? [path(cracks, { stroke: '#3a3733', width: 2.2, opacity: 0.6 })] : []),
    rect(0, 0, w, h, {
      fill: radial(
        w / 2,
        h / 2,
        Math.hypot(w, h) / 2,
        [0, 'rgba(0,0,0,0)'],
        [0.65, 'rgba(0,0,0,0)'],
        [1, stone ? 'rgba(0,0,0,0.42)' : 'rgba(90,50,10,0.45)'],
      ),
    }),
  ];
}
/** 一個字：石板上是刻進去的（右下有亮邊） */
function put(d: GlyphDoc, a: Alphabet, c: string, x: number, y: number, k: number): Shape[] {
  const b = a.get(c);
  if (!b) return [];
  const w = d.weight / 100;
  const one = (color: string, dx = 0, opacity = 1): Shape => ({
    type: 'group',
    x: x + dx,
    y: y + dx,
    scale: k,
    opacity,
    items: glyphShapes(b, d.style, color, w),
  });
  return d.paper === 'stone' ? [one('#ffffff', 2.4, 0.4), one(d.ink)] : [one(d.ink)];
}

export function inscription(d: GlyphDoc, a: Alphabet): Picture {
  const { rows } = wrapText(d);
  const long = Math.max(1, ...rows.map((r) => r.length));
  const n = Math.max(1, rows.length);
  const cell = 108;
  const gap = 150;
  const m = 120;
  const down = d.flow === 'ttb';
  const w = Math.max(down ? 420 : 640, m * 2 + (down ? n * gap : long * cell));
  const h = Math.max(420, m * 2 + (down ? long * cell : n * gap));
  const items = back(d, w, h);
  if (d.frame) {
    const c = d.paper === 'stone' ? '#4b4741' : mix(d.ink, '#ffffff', 0.05);
    items.push(
      rect(34, 34, w - 68, h - 68, { stroke: c, width: 6, opacity: 0.8 }),
      rect(48, 48, w - 96, h - 96, { stroke: c, width: 2, opacity: 0.8 }),
    );
  }
  rows.forEach((row, i) => {
    const len = row.length * cell;
    row.forEach((c, k) => {
      const u = (k + 0.5) * cell;
      const v = (i - (n - 1) / 2) * gap;
      const [x, y] = down
        ? [w / 2 - v, m + u + (h - m * 2 - long * cell) / 2]
        : [d.flow === 'rtl' ? (w + len) / 2 - u : (w - len) / 2 + u, h / 2 + v];
      if (c === null) items.push(circle(x, y, 5, { fill: d.ink, opacity: 0.75 }));
      else items.push(...put(d, a, c, x, y, 0.92));
    });
  });
  return { width: w, height: h, items };
}

/** 殘缺的對照表留下哪些字 */
export function knownSet(d: GlyphDoc): Set<string> {
  const all = [...lettersOf(d)];
  const r = createRandom(`known-${d.seed}-${isWitch(d.style) ? 'witch' : d.set}`);
  return new Set(shuffled(all, r).slice(0, Math.round((all.length * d.known) / 100)));
}
export function keyTable(d: GlyphDoc, a: Alphabet, known: ReadonlySet<string> | null): Picture {
  const all = [...lettersOf(d)];
  const cols = 9;
  const cw = 150;
  const ch = 190;
  const m = 80;
  const w = m * 2 + cols * cw;
  const h = m * 2 + Math.ceil(all.length / cols) * ch;
  const t: GlyphDoc = d.paper === 'none' ? { ...d } : d;
  const items: Shape[] =
    d.paper === 'none' ? [rect(0, 0, w, h, { fill: '#ffffff' })] : back(t, w, h);
  all.forEach((c, i) => {
    const x = m + (i % cols) * cw;
    const y = m + Math.floor(i / cols) * ch;
    const show = !known || known.has(c);
    items.push(
      rect(x, y, cw, ch, { stroke: d.ink, width: 2, opacity: 0.55 }),
      line(x + 16, y + 138, x + cw - 16, y + 138, { stroke: d.ink, width: 1.5, opacity: 0.4 }),
      ...put(d, a, c, x + cw / 2, y + 72, 0.92),
      text(show ? c : '？', x + cw / 2, y + 164, 30, {
        anchor: 'middle',
        fill: d.ink,
        weight: 700,
        family: PICTURE_MONO,
        opacity: show ? 1 : 0.45,
      }),
    );
  });
  return { width: w, height: h, items };
}

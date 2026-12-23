import {
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
} from '@/core/vector';
import {
  alpha,
  createRandom,
  fitSize,
  lightness,
  linear,
  mix,
  paperGrain,
  path,
  radial,
  rect,
  shuffled,
  text,
} from '@/core/vector/kit';
import { type Look, parseQuotes, type Quote, type QuoteDoc, type Ratio } from './model';
import { type Block, pack } from './pack';

export const WIDTH = 1600;
const HEIGHT: Record<Exclude<Ratio, 'auto'>, number> = {
  '1:1': 1600,
  '4:5': 2000,
  '3:4': 2133,
  '9:16': 2844,
  '16:9': 900,
};
export interface Face {
  family: string;
  weight: number;
}
export const KAI = 'LXGW WenKai TC';
const SANS_BLACK: Face = { family: PICTURE_FONT, weight: 900 };
const SANS: Face = { family: PICTURE_FONT, weight: 500 };
const SERIF: Face = { family: PICTURE_SERIF, weight: 900 };
const PEN: Face = { family: `"${KAI}", ${PICTURE_SERIF}`, weight: 700 };
/** 量字寬：size 100 的寬度 */
export type Measure = (t: string, f: Face) => number;
export const estimate: Measure = (t) => estimateTextWidth(t, 100);

interface Skin {
  bg: string;
  ink: string;
  /** 一句一塊底色 */
  chip: boolean;
  colors: readonly string[];
}
export const SKIN: Record<Look, Skin> = {
  paper: {
    bg: '#f3ecdc',
    ink: '#201c18',
    chip: false,
    colors: ['#b3392c', '#27567a', '#4c6b2c', '#8a5a14', '#6a3d78', '#1f6f69'],
  },
  night: {
    bg: '#12151f',
    ink: '#f2efe6',
    chip: false,
    colors: ['#ff8f7a', '#7cc4ff', '#b7e07a', '#ffd166', '#d8a6ff', '#77e0cf'],
  },
  blocks: {
    bg: '#fbf7ee',
    ink: '#1d1a17',
    chip: true,
    colors: ['#ffd23f', '#ff8a5c', '#7ad3c1', '#a7c7ff', '#f6a6c8', '#c9e265'],
  },
  tape: {
    bg: '#8d7a63',
    ink: '#f7f4ee',
    chip: true,
    colors: ['#1c1c1e', '#8f2b25', '#23456b', '#2f5b3a', '#5b3a66', '#7a5a1c'],
  },
  neon: {
    bg: '#0b0714',
    ink: '#fdf6ff',
    chip: false,
    colors: ['#ff4fa3', '#3fd0ff', '#ffe14f', '#7dff8a', '#b07bff', '#ff8b3f'],
  },
};

const LEADING = 1.16;
const NAME = 0.36;
const NO_START = '，。、；：？！）」』》…,.!?)~～';
/** 折成差不多長的幾行；標點不放行首 */
export function breakLines(t: string, n: number): string[] {
  const c = [...t];
  const out: string[] = [];
  let at = 0;
  for (let i = 0; i < n; i++) {
    let end = i === n - 1 ? c.length : Math.round(((i + 1) * c.length) / n);
    while (end < c.length && NO_START.includes(c[end]!)) end++;
    /* 英文單字不切開 */
    while (end < c.length && end > at && /\w/.test(c[end]!) && /\w/.test(c[end - 1]!)) end++;
    if (end > at) out.push(c.slice(at, end).join('').trim());
    at = Math.max(at, end);
  }
  return out.filter(Boolean);
}
function faceOf(d: QuoteDoc, q: Quote, r: number): Face {
  if (d.font === 'sans') return q.loud || r < 0.7 ? SANS_BLACK : SANS;
  if (d.font === 'serif') return SERIF;
  if (q.loud >= 2) return SANS_BLACK;
  return r < 0.4 ? SANS_BLACK : r < 0.65 ? SERIF : r < 0.85 ? PEN : SANS;
}
interface Ready {
  quote: Quote;
  face: Face;
  wraps: string[][];
  color: string;
  tilt: number;
  named: boolean;
}

export const quoteCount = (d: Pick<QuoteDoc, 'lines' | 'names'>) =>
  parseQuotes(d.lines, d.names).length;

export function wallPicture(d: QuoteDoc, measure: Measure = estimate): Picture {
  const skin = SKIN[d.look];
  const r = createRandom(`quote-${d.seed}`);
  const list = parseQuotes(d.lines, d.names);
  const people = [...new Set(list.map((q) => q.name))];
  const ready: Ready[] = list.map((quote) => {
    const n = [...quote.text].length;
    const wraps = [[quote.text]];
    if (n >= 7) wraps.push(breakLines(quote.text, 2));
    if (n >= 14) wraps.push(breakLines(quote.text, 3));
    if (n >= 28) wraps.push(breakLines(quote.text, 4), breakLines(quote.text, 5));
    const tone =
      d.tint === 'person'
        ? skin.colors[Math.max(0, people.indexOf(quote.name)) % skin.colors.length]!
        : d.tint === 'random'
          ? skin.colors[r.int(0, skin.colors.length - 1)]!
          : quote.loud >= 2
            ? d.accent
            : skin.chip
              ? d.look === 'tape'
                ? '#1c1c1e'
                : '#ffffff'
              : skin.ink;
    return {
      quote,
      face: faceOf(d, quote, r.next()),
      wraps,
      color: tone,
      tilt: r.signed(),
      named: d.names === 'show' && !!quote.name,
    };
  });
  const pad = 70;
  const title = d.title.trim();
  const credit = d.credit.trim();
  const top = title ? 190 : pad;
  const bottom = credit ? 120 : pad;
  const inner = WIDTH - pad * 2;
  const room = d.ratio === 'auto' ? null : HEIGHT[d.ratio] - top - bottom;
  const chip = skin.chip ? 0.3 : 0;
  /* 一句的寬與高（字級＝1） */
  const box = (q: Ready, wrap: number) => {
    const lines = q.wraps[wrap]!;
    const w = Math.max(...lines.map((l) => measure(l, q.face) / 100), 0.5);
    return {
      w: w + chip * 2,
      h: lines.length * LEADING + (q.named ? NAME * 1.3 : 0) + chip * 0.8,
    };
  };
  const k = d.contrast / 100;
  const blocks: Block[] = ready.map((q, id) => {
    const n = [...q.quote.text].length;
    const base = [1, 2, 3.2, 4.8][q.quote.loud]! * (n <= 4 ? 1.35 : n >= 16 ? 0.8 : 1);
    return {
      id,
      ratios: q.wraps.map((_, i) => {
        const b = box(q, i);
        return b.w / b.h;
      }),
      want: base ** (k * 1.6),
    };
  });
  const order = d.shuffle ? shuffled(blocks, r) : blocks;
  const packed = pack(
    order,
    inner,
    room,
    d.gap,
    createRandom(`pack-${d.seed}`),
    (id, wrap) => ready[id]!.wraps[wrap]!.length,
    Math.round(40000 / Math.max(20, order.length)),
  );
  const height =
    room === null ? Math.max(400, packed.height + top + bottom) : HEIGHT[d.ratio as '1:1'];
  const items: Shape[] = [...backdrop(d.look, WIDTH, height, d.seed)];
  const strong = d.look === 'neon' ? mix(d.accent, '#ffffff', 0.35) : d.accent;
  const ink = skin.ink;
  if (title) {
    const size = fitSize(title, 74, inner - 40);
    items.push(
      text(title, WIDTH / 2, 100, size, { anchor: 'middle', weight: 900, fill: ink }),
      rect(WIDTH / 2 - 60, 152, 120, 8, { fill: strong }),
    );
  }
  const ox = pad + (inner - packed.width) / 2;
  const oy = top + (room === null ? 0 : (room - packed.height) / 2);
  for (const p of packed.items) {
    const q = ready[p.id]!;
    const b = box(q, p.wrap);
    const size = p.w / b.w;
    items.push(
      ...quoteShapes(q, q.wraps[p.wrap]!, ox + p.x, oy + p.y, p.w, p.h, size, d.look, chip),
    );
  }
  if (!list.length)
    items.push(
      text('還沒有句子', WIDTH / 2, height / 2, 60, { anchor: 'middle', fill: ink, opacity: 0.5 }),
    );
  if (credit)
    items.push(
      text(credit, WIDTH - pad, height - 60, fitSize(credit, 34, inner), {
        anchor: 'end',
        weight: 700,
        fill: ink,
        opacity: 0.75,
      }),
    );
  return { width: WIDTH, height: Math.round(height), background: skin.bg, items };
}

function quoteShapes(
  q: Ready,
  lines: readonly string[],
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
  look: Look,
  chip: number,
): Shape[] {
  const out: Shape[] = [];
  const onDark = lightness(q.color) < 0.55;
  const fill = !chip ? q.color : onDark ? '#ffffff' : '#1d1a17';
  let at = y + size * chip * 0.4;
  if (chip)
    out.push(
      rect(x + 3, y + 5, w, h, {
        fill: '#000000',
        opacity: 0.18,
        radius: look === 'tape' ? 2 : 10,
      }),
      rect(x, y, w, h, {
        fill: q.color,
        radius: look === 'tape' ? 2 : 10,
        ...(look === 'blocks' ? { stroke: '#1d1a17', width: 4 } : {}),
      }),
    );
  if (look === 'tape') out.push(rect(x, y, w, h * 0.14, { fill: '#ffffff', opacity: 0.12 }));
  const left = x + size * chip;
  if (q.named) {
    out.push(
      text(q.quote.name, left + size * 0.04, at + (size * NAME) / 1.6, size * NAME, {
        weight: 700,
        fill,
        opacity: 0.7,
        family: PICTURE_FONT,
      }),
    );
    at += size * NAME * 1.3;
  }
  for (const l of lines) {
    const o = {
      family: q.face.family,
      weight: q.face.weight,
    };
    const cy = at + (size * LEADING) / 2;
    if (look === 'neon')
      out.push(
        text(l, left, cy, size, {
          ...o,
          fill: 'none',
          stroke: q.color,
          width: size * 0.2,
          opacity: 0.16,
          join: 'round',
        }),
        text(l, left, cy, size, {
          ...o,
          fill: 'none',
          stroke: q.color,
          width: size * 0.09,
          opacity: 0.4,
          join: 'round',
        }),
        text(l, left, cy, size, { ...o, fill: mix(q.color, '#ffffff', 0.62) }),
      );
    else out.push(text(l, left, cy, size, { ...o, fill }));
    at += size * LEADING;
  }
  return chip && look === 'tape'
    ? [
        {
          type: 'group',
          x: x + w / 2,
          y: y + h / 2,
          rotate: (q.tilt * 40) / Math.max(w, 200),
          items: [{ type: 'group', x: -x - w / 2, y: -y - h / 2, items: out }],
        },
      ]
    : out;
}

function backdrop(look: Look, w: number, h: number, seed: number): Shape[] {
  if (look === 'paper') return paperGrain(w, h, seed, { amount: 0.7 });
  if (look === 'night')
    return [rect(0, 0, w, h, { fill: linear(0, 0, 0, h, [0, '#1d2233'], [1, '#0c0e15']) })];
  if (look === 'neon') {
    const r = createRandom(`neon-${seed}`);
    return Array.from({ length: 4 }, (_, i) => {
      const [x, y] = [r.range(0, w), r.range(0, h)];
      const c = SKIN.neon.colors[i]!;
      return rect(0, 0, w, h, {
        fill: radial(x, y, w * 0.7, [0, alpha(c, 0.16)], [1, alpha(c, 0)]),
      });
    });
  }
  if (look === 'tape') {
    /* 瓦楞紙 */
    let d = '';
    for (let y = 0; y < h; y += 14) d += `M0 ${y}H${w}`;
    return [
      rect(0, 0, w, h, { fill: '#a58d6f' }),
      path(d, { stroke: '#6f5b43', width: 2, opacity: 0.18 }),
      ...paperGrain(w, h, seed, { amount: 0.6 }),
    ];
  }
  let dots = '';
  for (let y = 20; y < h; y += 40)
    for (let x = 20; x < w; x += 40) dots += `M${x - 2} ${y}a2 2 0 1 0 4 0a2 2 0 1 0-4 0`;
  return [path(dots, { fill: '#1d1a17', opacity: 0.12 })];
}

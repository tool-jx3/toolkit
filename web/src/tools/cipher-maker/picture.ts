/** 排版：把密文、解答、對照表、格板排成向量圖（純函式；規格第 3 節） */
import {
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  BRAILLE,
  columnCount,
  type Encoded,
  encode,
  isSpaced,
  keyLetters,
  LETTERS,
  MORSE,
  normalizePlain,
  SEMAPHORE,
  SEMAPHORE_NUMBER,
  substitute,
  ZHUYIN_KEYS,
} from './ciphers';
import { glyph, isGraphic } from './glyphs';
import type { CipherDoc } from './model';
import type { LoadedBook } from './telegraph';

export type PictureKind = 'puzzle' | 'solution' | 'key';

interface Block {
  width: number;
  height: number;
  items: Shape[];
}
interface Look {
  family: string;
  ink: string;
  accent: string;
  paper: string;
}
const FAMILY = { sans: PICTURE_FONT, serif: PICTURE_SERIF, mono: PICTURE_MONO } as const;

const look = (d: CipherDoc): Look => ({
  family: FAMILY[d.font],
  ink: d.ink,
  accent: d.accent,
  paper: d.paper,
});

/* ---------- 密文 ---------- */

interface Cell {
  width: number;
  items: Shape[];
  /** 解答時寫在下面的明文 */
  plain: string;
}

function cells(d: CipherDoc, e: Encoded, L: Look): { cells: Cell[]; lineBreak?: boolean }[] {
  const c = d.params.cipher;
  const k = d.size / 100;
  const spaced = isSpaced(d.params);
  return e.words.map((w) => ({
    lineBreak: w.lineBreak,
    cells: w.tokens.map((t): Cell => {
      if (t.glyph !== undefined && isGraphic(c)) {
        const g = glyph(c, t.glyph, { ink: d.ink, paper: d.paper, brailleEmpty: d.brailleEmpty });
        return {
          width: g.width * k,
          items: [{ type: 'group', scale: k, items: g.items }],
          plain: t.plain,
        };
      }
      const size = d.size * 0.6;
      const width = Math.max(size * (spaced ? 1 : 0.8), estimateTextWidth(t.code, size) * 1.08);
      return {
        width,
        items: [
          {
            type: 'text',
            x: width / 2,
            y: size * 0.6,
            text: t.code,
            size,
            anchor: 'middle',
            family: L.family,
            fill: d.ink,
          },
        ],
        plain: t.plain,
      };
    }),
  }));
}

/** 一個詞放不下就在詞裡面換行；詞與詞之間空半格 */
function cipherBlock(d: CipherDoc, e: Encoded, inner: number, solution: boolean, L: Look): Block {
  const rowH =
    (isGraphic(d.params.cipher) ? (d.params.cipher === 'morse' ? 0.3 : 1) : 0.72) * d.size;
  const plainSize = Math.max(16, d.size * 0.3);
  const line = rowH + (solution ? plainSize * 1.5 : 0) + Math.max(d.gap, d.size * 0.12) * 1.4;
  const morse = d.params.cipher === 'morse';
  const wordGap = Math.max(d.gap * 1.5, d.size * (morse ? 1.1 : 0.45));
  /* 摩斯：字母之間要明顯比點劃之間寬，不然讀不出是哪個字母 */
  const tight = morse
    ? Math.max(d.gap, d.size * 0.45)
    : isGraphic(d.params.cipher) || isSpaced(d.params)
      ? d.gap
      : d.gap * 0.3;
  const items: Shape[] = [];
  let x = 0;
  let y = 0;
  let widest = 0;
  const newline = () => {
    x = 0;
    y += line;
  };
  for (const w of cells(d, e, L)) {
    const width = w.cells.reduce((s, c) => s + c.width + tight, -tight);
    if (x > 0 && x + width > inner) newline();
    for (const c of w.cells) {
      if (x > 0 && x + c.width > inner) newline();
      items.push({ type: 'group', x, y, items: c.items });
      if (solution && c.plain)
        items.push({
          type: 'text',
          x: x + c.width / 2,
          y: y + rowH + plainSize * 0.75,
          text: c.plain,
          size: plainSize,
          weight: 700,
          anchor: 'middle',
          family: PICTURE_FONT,
          fill: d.accent,
        });
      x += c.width + tight;
      widest = Math.max(widest, x - tight);
    }
    x += wordGap - tight;
    if (w.lineBreak) newline();
  }
  return {
    width: widest,
    height: x === 0 ? y : y + line - Math.max(d.gap, d.size * 0.12) * 1.4,
    items,
  };
}

function grilleBlock(d: CipherDoc, e: Encoded, inner: number, kind: PictureKind, L: Look): Block {
  const g = e.grille;
  if (!g) return { width: 0, height: 0, items: [] };
  const cell = Math.min(d.size + d.gap * 0.5, inner / g.size);
  const side = cell * g.size;
  const items: Shape[] = [];
  const holes = new Set(g.holes);
  if (kind === 'key') {
    /* 格板：挖掉白色的格子，疊在謎題上讀 */
    items.push({ type: 'rect', x: 0, y: 0, w: side, h: side, fill: d.ink, opacity: 0.18 });
    for (const h of g.holes)
      items.push({
        type: 'rect',
        x: (h % g.size) * cell + cell * 0.04,
        y: Math.floor(h / g.size) * cell + cell * 0.04,
        w: cell * 0.92,
        h: cell * 0.92,
        fill: d.transparent ? '#ffffff' : d.paper,
        stroke: d.ink,
        width: 2,
        dash: [6, 5],
      });
    items.push({ type: 'rect', x: 0, y: 0, w: side, h: side, stroke: d.ink, width: 3 });
    /* 左上角的記號：方向放對用 */
    items.push({ type: 'path', d: `M0 0H${cell * 0.45}L0 ${cell * 0.45}Z`, fill: d.ink });
  } else {
    g.cells.forEach((ch, i) => {
      const hit = kind === 'solution' && holes.has(i);
      const x = (i % g.size) * cell;
      const y = Math.floor(i / g.size) * cell;
      if (hit)
        items.push({
          type: 'rect',
          x: x + 3,
          y: y + 3,
          w: cell - 6,
          h: cell - 6,
          radius: 6,
          stroke: d.accent,
          width: 4,
        });
      items.push({
        type: 'text',
        x: x + cell / 2,
        y: y + cell / 2,
        text: ch,
        size: cell * 0.62,
        weight: hit ? 700 : 400,
        anchor: 'middle',
        family: L.family,
        fill: hit ? d.accent : d.ink,
        opacity: kind === 'solution' && !hit ? 0.45 : undefined,
      });
    });
    items.push({ type: 'path', d: `M0 0H${cell * 0.25}L0 ${cell * 0.25}Z`, fill: d.ink });
  }
  return { width: side, height: side, items };
}

/* ---------- 對照表 ---------- */

interface KeyCell {
  top: string;
  bottom?: string;
  glyph?: string;
}

function keyGrid(d: CipherDoc, list: readonly KeyCell[], inner: number, L: Look, min = 92): Block {
  const cipher = d.params.cipher;
  const graphic = list.some((c) => c.glyph !== undefined);
  const scale = graphic ? 0.6 : 0;
  const widest = Math.max(
    min,
    ...list.map((c) =>
      c.glyph !== undefined
        ? glyph(cipher, c.glyph, { ink: L.ink, paper: L.paper, brailleEmpty: d.brailleEmpty })
            .width *
            scale +
          24
        : estimateTextWidth(c.bottom ?? '', 26) + 28,
    ),
  );
  const cols = Math.max(1, Math.min(list.length, Math.floor(inner / widest)));
  const w = inner / cols;
  const h = graphic ? (cipher === 'morse' ? 74 : 112) : 82;
  const items: Shape[] = [];
  list.forEach((c, i) => {
    const x = (i % cols) * w;
    const y = Math.floor(i / cols) * h;
    items.push({ type: 'rect', x, y, w, h, stroke: L.ink, width: 1, opacity: 0.45 });
    items.push({
      type: 'text',
      x: x + w / 2,
      y: y + 21,
      text: c.top,
      size: 24,
      weight: 700,
      anchor: 'middle',
      family: PICTURE_FONT,
      fill: L.ink,
    });
    if (c.glyph !== undefined) {
      const g = glyph(cipher, c.glyph, {
        ink: L.ink,
        paper: L.paper,
        brailleEmpty: d.brailleEmpty,
      });
      items.push({
        type: 'group',
        x: x + (w - g.width * scale) / 2,
        y: y + 42,
        scale,
        items: g.items,
      });
    } else if (c.bottom)
      items.push({
        type: 'text',
        x: x + w / 2,
        y: y + 56,
        text: c.bottom,
        size: 26,
        anchor: 'middle',
        family: PICTURE_MONO,
        fill: L.accent,
      });
  });
  return { width: inner, height: Math.ceil(list.length / cols) * h, items };
}

const PHONE_PAD = [
  '1',
  '2 ABC',
  '3 DEF',
  '4 GHI',
  '5 JKL',
  '6 MNO',
  '7 PQRS',
  '8 TUV',
  '9 WXYZ',
  '＊',
  '0',
  '＃',
];

function keypad(L: Look): Block {
  const w = 130;
  const h = 96;
  const items: Shape[] = [];
  PHONE_PAD.forEach((k, i) => {
    const x = (i % 3) * (w + 14);
    const y = Math.floor(i / 3) * (h + 14);
    const [n, l] = k.split(' ');
    items.push({ type: 'rect', x, y, w, h, radius: 14, stroke: L.ink, width: 2.5 });
    items.push({
      type: 'text',
      x: x + w / 2,
      y: y + (l ? 36 : h / 2),
      text: n as string,
      size: 38,
      weight: 700,
      anchor: 'middle',
      family: PICTURE_FONT,
      fill: L.ink,
    });
    if (l)
      items.push({
        type: 'text',
        x: x + w / 2,
        y: y + 74,
        text: l,
        size: 22,
        anchor: 'middle',
        family: PICTURE_FONT,
        fill: L.accent,
      });
  });
  return { width: 3 * w + 28, height: 4 * h + 42, items };
}

const KEY_ROWS = ['1234567890-', 'qwertyuiop', 'asdfghjkl;', 'zxcvbnm,./'];
function zhuyinBoard(L: Look): Block {
  const byKey = new Map(Object.entries(ZHUYIN_KEYS).map(([z, k]) => [k, z]));
  const s = 88;
  const items: Shape[] = [];
  KEY_ROWS.forEach((row, r) => {
    [...row].forEach((k, i) => {
      const x = i * s + r * 28;
      const y = r * s;
      items.push({
        type: 'rect',
        x: x + 3,
        y: y + 3,
        w: s - 6,
        h: s - 6,
        radius: 9,
        stroke: L.ink,
        width: 2,
      });
      items.push({
        type: 'text',
        x: x + 14,
        y: y + 26,
        text: k.toUpperCase(),
        size: 24,
        weight: 700,
        family: PICTURE_FONT,
        fill: L.ink,
      });
      items.push({
        type: 'text',
        x: x + s - 26,
        y: y + s - 28,
        text: byKey.get(k) ?? '',
        size: 32,
        anchor: 'middle',
        family: PICTURE_FONT,
        fill: L.accent,
      });
    });
  });
  return { width: 11 * s, height: 4 * s, items };
}

function tabula(L: Look): Block {
  const s = 38;
  const items: Shape[] = [];
  for (let r = -1; r < 26; r++)
    for (let c = -1; c < 26; c++) {
      if (r < 0 && c < 0) continue;
      const head = r < 0 || c < 0;
      items.push({
        type: 'text',
        x: (c + 1.5) * s,
        y: (r + 1.5) * s,
        text: LETTERS[(Math.max(0, r) + Math.max(0, c)) % 26] as string,
        size: head ? 23 : 20,
        weight: head ? 700 : 400,
        anchor: 'middle',
        family: PICTURE_MONO,
        fill: head ? L.accent : L.ink,
      });
    }
  const side = 27 * s;
  items.push({ type: 'path', d: `M${s} 0V${side}M0 ${s}H${side}`, stroke: L.ink, width: 2 });
  return { width: side, height: side, items };
}

function railDiagram(d: CipherDoc, count: number, L: Look): Block {
  const rails = d.params.rails;
  const n = Math.min(count, 40);
  const s = 44;
  const period = Math.max(1, 2 * (rails - 1));
  const items: Shape[] = [];
  let path = '';
  for (let i = 0; i < n; i++) {
    const m = i % period;
    const r = m < rails ? m : period - m;
    const x = i * s + s / 2;
    const y = r * 52 + 26;
    path += `${i ? 'L' : 'M'}${x} ${y}`;
    items.push({
      type: 'rect',
      x: x - 17,
      y: y - 17,
      w: 34,
      h: 34,
      radius: 5,
      fill: L.paper,
      stroke: L.ink,
      width: 2,
    });
  }
  items.unshift({ type: 'path', d: path, stroke: L.accent, width: 2, dash: [5, 5] });
  return { width: n * s, height: rails * 52, items };
}

function columnTable(d: CipherDoc, count: number, L: Look): Block {
  const cols = columnCount(d.params);
  const key = keyLetters(d.params.key);
  const order = [...key]
    .map((c, i) => ({ c, i }))
    .sort((a, b) => a.c.localeCompare(b.c, 'en') || a.i - b.i)
    .map((x) => x.i);
  const rows = Math.min(20, Math.ceil(count / cols));
  const s = 56;
  const items: Shape[] = [];
  for (let c = 0; c < cols; c++) {
    items.push({
      type: 'text',
      x: c * s + s / 2,
      y: 22,
      text: key[c] ?? String(c + 1),
      size: 28,
      weight: 700,
      anchor: 'middle',
      family: PICTURE_FONT,
      fill: L.accent,
    });
    if (key)
      items.push({
        type: 'text',
        x: c * s + s / 2,
        y: 52,
        text: String(order.indexOf(c) + 1),
        size: 18,
        anchor: 'middle',
        family: PICTURE_FONT,
        fill: L.ink,
      });
    for (let r = 0; r < rows; r++)
      if (r * cols + c < count)
        items.push({
          type: 'rect',
          x: c * s,
          y: 70 + r * s,
          w: s,
          h: s,
          stroke: L.ink,
          width: 1.5,
        });
  }
  return { width: cols * s, height: 70 + rows * s, items };
}

function keyBlock(
  d: CipherDoc,
  e: Encoded,
  inner: number,
  L: Look,
  book: LoadedBook | null,
): Block {
  const p = d.params;
  const letters = [...LETTERS];
  const count = [...normalizePlain(d.plain, false).replace(/\s/g, '')].length;
  switch (p.cipher) {
    case 'morse':
      return keyGrid(
        d,
        [...letters, ...'0123456789'].map((c) => ({ top: c, glyph: MORSE[c] as string })),
        inner,
        L,
        120,
      );
    case 'braille':
      return keyGrid(
        d,
        [
          ...letters.map((c, i) => ({
            top: i < 10 ? `${c}・${(i + 1) % 10}` : c,
            glyph: BRAILLE[c] as string,
          })),
          { top: '數字', glyph: '3456' },
        ],
        inner,
        L,
      );
    case 'semaphore':
      return keyGrid(
        d,
        [
          ...letters.map((c, i) => ({
            top: i < 9 ? `${c}・${i + 1}` : c === 'K' ? 'K・0' : c,
            glyph: (SEMAPHORE[c] as readonly string[]).join('+'),
          })),
          { top: '數字', glyph: SEMAPHORE_NUMBER.join('+') },
        ],
        inner,
        L,
      );
    case 'pigpen':
    case 'flags':
      return keyGrid(
        d,
        letters.map((c) => ({ top: c, glyph: c })),
        inner,
        L,
      );
    case 'caesar':
    case 'atbash':
      return keyGrid(
        d,
        letters.map((c) => ({ top: c, bottom: substitute(c, p, 1) })),
        inner,
        L,
        70,
      );
    case 'vigenere':
    case 'autokey':
      return tabula(L);
    case 'number': {
      const list =
        p.numberMode === 'a1z26'
          ? letters
          : p.numberMode === 'unicode'
            ? [...new Set(normalizePlain(d.plain, false).replace(/\s/g, ''))].sort()
            : [...LETTERS, ...LETTERS.toLowerCase(), ...'0123456789'];
      return keyGrid(
        d,
        list.map((c) => ({ top: c, bottom: encode(c, p).text })),
        inner,
        L,
        70,
      );
    }
    case 'phone':
      return keypad(L);
    case 'zhuyin':
      return zhuyinBoard(L);
    case 'telegraph': {
      /* 只印用到的字會變成答案：混進電碼本裡前後相鄰的字，照號碼排 */
      const used = e.words.flatMap((w) => w.tokens.map((t) => t.code));
      const all = new Set(used);
      for (const c of used) for (const n of book?.neighbors(c) ?? []) all.add(n);
      return keyGrid(
        d,
        [...all].sort().map((c) => ({ top: c, bottom: book?.char(c) ?? '' })),
        inner,
        L,
      );
    }
    case 'rail':
      return railDiagram(d, count, L);
    case 'columns':
      return columnTable(d, count, L);
    case 'grille':
      return grilleBlock(d, e, inner, 'key', L);
  }
}

/* ---------- 整張圖 ---------- */

/** 太寬就縮小到放得下 */
const fitWidth = (b: Block, inner: number): Block =>
  b.width <= inner
    ? b
    : {
        width: inner,
        height: (b.height * inner) / b.width,
        items: [{ type: 'group', scale: inner / b.width, items: b.items }],
      };

function frame(d: CipherDoc, w: number, h: number): Shape[] {
  const m = 22;
  const line = (inset: number, width: number): Shape => ({
    type: 'rect',
    x: inset,
    y: inset,
    w: w - inset * 2,
    h: h - inset * 2,
    stroke: d.ink,
    width,
  });
  if (d.frame === 'line') return [line(m, 3)];
  if (d.frame === 'double') return [line(m, 4), line(m + 10, 1.5)];
  if (d.frame === 'corner') {
    const s = 46;
    const corner = (x: number, y: number, dx: number, dy: number) =>
      `M${x} ${y + dy * s}V${y}H${x + dx * s}`;
    return [
      {
        type: 'path',
        d:
          corner(m, m, 1, 1) +
          corner(w - m, m, -1, 1) +
          corner(m, h - m, 1, -1) +
          corner(w - m, h - m, -1, -1),
        stroke: d.ink,
        width: 4,
      },
    ];
  }
  return [];
}

export function composePicture(
  d: CipherDoc,
  e: Encoded,
  kind: PictureKind,
  book: LoadedBook | null = null,
): Picture {
  const L = look(d);
  const pad = 64;
  const inner = Math.max(200, d.width - pad * 2);
  const items: Shape[] = [];
  let y = pad;
  const put = (b: Block, center = true) => {
    const f = fitWidth(b, inner);
    items.push({ type: 'group', x: pad + (center ? (inner - f.width) / 2 : 0), y, items: f.items });
    y += f.height;
  };
  const text = (s: string, size: number, weight: number, color: string) => {
    for (const t of wrapEstimated(s, size, inner)) {
      items.push({
        type: 'text',
        x: d.width / 2,
        y: y + size * 0.6,
        text: t,
        size,
        weight,
        anchor: 'middle',
        family: L.family,
        fill: color,
      });
      y += size * 1.45;
    }
  };
  if (d.title && kind !== 'key') {
    text(d.title, 42, 700, d.ink);
    y += 18;
  }
  if (kind === 'key') put(keyBlock(d, e, inner, L, book));
  else {
    put(
      d.params.cipher === 'grille'
        ? grilleBlock(d, e, inner, kind, L)
        : cipherBlock(d, e, inner, kind === 'solution', L),
    );
    if (kind === 'solution') {
      y += 30;
      text(`解答：${normalizePlain(d.plain, false).replace(/\n/g, ' ')}`, 28, 700, d.accent);
    }
    if (d.note) {
      y += 26;
      text(d.note, 26, 400, d.ink);
    }
    if (d.showKey && kind === 'puzzle' && d.params.cipher !== 'grille') {
      y += 40;
      put(keyBlock(d, e, inner, L, book));
    }
  }
  const height = Math.round(y + pad);
  return {
    width: d.width,
    height,
    background: d.transparent ? undefined : d.paper,
    items: [...frame(d, d.width, height), ...items],
  };
}

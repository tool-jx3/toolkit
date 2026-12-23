/** 一頁上的圖形：字、方塊、圓點、圖。畫布與 PDF 都照同一份畫。座標是 px，原點在裁切後的左上角。 */
import { isWide, SMALL_KANA } from '@/core/typeset/chars';
import { BOPOMOFO, type Cell, type GlyphBox, type Measure, RUBY, rubyLength } from './flow';
import { type ShiftDir, splitGlyphs } from './markup';

export type Tone = 'ink' | 'paper';
export interface GlyphOp {
  k: 'g';
  ch: string;
  /** 字格的中心 */
  x: number;
  y: number;
  size: number;
  /** 順時針轉 90° */
  turn: boolean;
  /** 橫向壓縮 */
  sx: number;
  bold: boolean;
  tone: Tone;
  /** 左右翻轉的軸（沒有翻轉時不給） */
  mirror?: number;
}
export type Op =
  | GlyphOp
  | { k: 'r'; x: number; y: number; w: number; h: number; tone: Tone }
  | { k: 'c'; x: number; y: number; r: number; tone: Tone }
  | { k: 'i'; id: string; x: number; y: number; w: number; h: number };

/** 一行擺在頁面上的哪裡：x、y 是行首、行的中線 */
export interface Place {
  dir: 'v' | 'h';
  x: number;
  y: number;
}
export interface Hit {
  x: number;
  y: number;
  w: number;
  h: number;
  src: number;
  end: number;
}

export interface RunOptions {
  measure: Measure;
  /** 字身中心在基線上方多少（字級為 1） */
  central: number;
  punct: 'tw' | 'jp';
  voiced: { size: number; right: number; top: number };
  /** 偏移的字不超出的範圍 */
  bounds?: { x: number; y: number; w: number; h: number };
  /** 每一格的位置（點頁面找原稿用） */
  onHit?: (h: Hit) => void;
}

interface Pending {
  whole: boolean;
  lo: number;
  hi: number;
  ops: GlyphOp[];
  rest: { op: Extract<Op, { k: 'r' | 'c' }>; line: number }[];
  lines: { lo: number; hi: number; from: number; to: number }[];
}

/** 收集一頁的圖形 */
export class Pen {
  readonly ops: Op[] = [];
  private mirrors = new Map<number, Pending>();
  private shifts = new Map<number, number>();

  constructor(readonly o: RunOptions) {}

  private box(ch: string, bold: boolean): GlyphBox {
    return this.o.measure(ch, bold);
  }

  /** 墨跡的中心離字格中心多遠（字級為 1，y 往下） */
  private ink(ch: string, bold: boolean): { x: number; y: number } {
    const m = this.box(ch, bold);
    return { x: (m.r - m.l - m.w) / 2, y: this.o.central - (m.a - m.d) / 2 };
  }

  /** 排一行；mirrorWhole：這一段整段都是鏡像 */
  run(
    cells: readonly Cell[],
    at: Place,
    start: number,
    gap: number,
    extra: { wholeMirror?: boolean } = {},
  ): void {
    const v = at.dir === 'v';
    const pt = (inline: number, block: number): [number, number] =>
      v ? [at.x + block, at.y + inline] : [at.x + inline, at.y + block];
    /* 每一格的起點 */
    const pos: number[] = [];
    let p = start;
    cells.forEach((c, i) => {
      pos.push(p);
      p += c.adv + (i < cells.length - 1 ? gap : 0);
    });
    const endOf = (i: number) => pos[i] + cells[i].adv;

    /* 塗黑與反白的底 */
    for (const key of ['black', 'invert'] as const)
      for (let i = 0; i < cells.length; i++) {
        const id = cells[i].unit.style[key];
        if (!id || (key === 'invert' && cells[i].unit.style.black)) continue;
        let j = i;
        while (j + 1 < cells.length && cells[j + 1].unit.style[key] === id) j++;
        const group = cells.slice(i, j + 1);
        const half = Math.max(...group.map((c) => c.size)) / 2;
        const size = half * 2;
        /* 反白的底蓋住注音與著重號那一側 */
        const noted =
          key === 'invert' &&
          group.some((c) => c.unit.ruby || c.unit.rubyIn || c.unit.style.dots || c.unit.voiced);
        const above =
          half +
          (noted && (v || this.o.punct === 'jp' || !group[0].unit.style.dots) ? size * 0.55 : 0);
        const below = half + (noted && !v && group[0].unit.style.dots ? size * 0.4 : 0);
        const a = pos[i];
        const len = endOf(j) - a;
        if (v)
          this.ops.push({
            k: 'r',
            x: at.x - half,
            y: at.y + a,
            w: half + above,
            h: len,
            tone: 'ink',
          });
        else
          this.ops.push({
            k: 'r',
            x: at.x + a,
            y: at.y - above,
            w: len,
            h: above + below,
            tone: 'ink',
          });
        i = j;
      }

    cells.forEach((c, i) => {
      const { unit, size } = c;
      const st = unit.style;
      const tone: Tone = st.invert ? 'paper' : 'ink';
      const mid = pos[i] + c.before + c.body / 2;
      const [cx, cy] = pt(mid, 0);
      this.o.onHit?.({
        x: v ? cx - size / 2 : at.x + pos[i],
        y: v ? at.y + pos[i] : cy - size / 2,
        w: v ? size : c.adv,
        h: v ? c.adv : size,
        src: unit.src,
        end: unit.src + unit.text.length,
      });
      if (st.black) return;
      const out: Op[] = [];
      const glyph = (ch: string, x: number, y: number, s: number, g: Partial<GlyphOp> = {}) =>
        out.push({ k: 'g', ch, x, y, size: s, turn: false, sx: 1, bold: st.bold, tone, ...g });
      switch (unit.kind) {
        case 'upright':
          this.upright(unit.text, cx, cy, size, v, st.bold, glyph);
          break;
        case 'rotate':
          glyph(unit.text, cx, cy, size, { turn: true });
          break;
        case 'tcy': {
          const chars = splitGlyphs(unit.text);
          const ws = chars.map((ch) => this.box(ch, st.bold).w * size);
          const total = ws.reduce((a, b) => a + b, 0);
          const sx = total > size ? size / total : 1;
          let x = cx - (total * sx) / 2;
          chars.forEach((ch, k) => {
            glyph(ch, x + (ws[k] * sx) / 2, cy, size, { sx });
            x += ws[k] * sx;
          });
          break;
        }
        case 'word': {
          let q = pos[i] + c.before;
          for (const ch of splitGlyphs(unit.text)) {
            const w = this.box(ch, st.bold).w * size;
            const [x, y] = pt(q + w / 2, 0);
            glyph(ch, x, y, size, { turn: v });
            q += w;
          }
          break;
        }
        case 'dash': {
          const thick = Math.max(0.6, size * 0.055);
          const a = pos[i] + (unit.glue ? 0 : size * 0.06);
          const b =
            endOf(i) +
            (cells[i + 1]?.unit.kind === 'dash' && cells[i + 1].unit.glue
              ? gap + 0.2
              : -size * 0.06);
          const [x, y] = pt(a, 0);
          out.push(
            v
              ? { k: 'r', x: x - thick / 2, y, w: thick, h: b - a, tone }
              : { k: 'r', x, y: y - thick / 2, w: b - a, h: thick, tone },
          );
          break;
        }
        case 'dots': {
          const n = unit.text === '‥' ? 2 : 3;
          for (let k = 0; k < n; k++) {
            const [x, y] = pt(pos[i] + c.before + (c.body * (k + 0.5)) / n, 0);
            out.push({ k: 'c', x, y, r: size * 0.055, tone });
          }
          break;
        }
        default:
      }
      if (unit.voiced) {
        const s = size * this.o.voiced.size;
        glyph(
          unit.voiced,
          cx + size / 2 + size * this.o.voiced.right - s / 2,
          cy - size / 2 + size * this.o.voiced.top + s / 2,
          s,
        );
      }
      if (st.dots && unit.kind !== 'space') {
        const n = unit.kind === 'word' ? splitGlyphs(unit.text).length : 1;
        for (let k = 0; k < n; k++) {
          const q = pos[i] + c.before + (c.body * (k + 0.5)) / n;
          const off = v ? size * 0.68 : this.o.punct === 'tw' ? size * 0.66 : -size * 0.68;
          const [x, y] = pt(q, off);
          out.push({ k: 'c', x, y, r: size * 0.075, tone });
        }
      }
      if (unit.ruby)
        this.ruby(unit.ruby, cells.slice(i, i + unit.ruby.count), pos.slice(i), pt, v, out, tone);
      if (st.shift) this.shift(st.shift, out, size);
      if (st.mirror)
        this.collect(st.mirror, extra.wholeMirror ?? false, out, i, cells, cx, pos, at, v);
      else this.ops.push(...out);
    });
    /* 下一行的偏移從頭算 */
    this.shifts.clear();
    for (const m of this.mirrors.values()) {
      const line = m.lines[m.lines.length - 1];
      if (line && line.to < 0) line.to = m.ops.length;
    }
  }

  private upright(
    ch: string,
    cx: number,
    cy: number,
    size: number,
    v: boolean,
    bold: boolean,
    glyph: (ch: string, x: number, y: number, s: number) => void,
  ): void {
    if (/^[，。、．]$/.test(ch)) {
      /* 句讀照墨跡擺：台灣在字格正中，日文直書在右上、橫書在左下 */
      const k = this.ink(ch, bold);
      const [tx, ty] = this.o.punct === 'tw' ? [0, 0] : v ? [0.27, -0.27] : [-0.27, 0.27];
      glyph(ch, cx + (tx - k.x) * size, cy + (ty - k.y) * size, size);
    } else if (v && SMALL_KANA.has(ch)) glyph(ch, cx + size * 0.1, cy - size * 0.1, size);
    else glyph(ch, cx, cy, size);
  }

  private ruby(
    ruby: { text: string; bopomofo: boolean },
    base: readonly Cell[],
    pos: readonly number[],
    pt: (inline: number, block: number) => [number, number],
    v: boolean,
    out: Op[],
    tone: Tone,
  ): void {
    const size = base[0].size;
    const add = (ch: string, x: number, y: number, s: number, turn = false) =>
      out.push({ k: 'g', ch, x, y, size: s, turn, sx: 1, bold: false, tone });
    if (ruby.bopomofo) {
      const s = size * BOPOMOFO;
      const [x0, y0] = pt(pos[0] + base[0].before + base[0].body / 2, 0);
      const x = x0 + size / 2 + s * 0.6;
      const light = ruby.text.startsWith('˙');
      const tone4 = /[ˊˇˋ]$/.exec(ruby.text)?.[0];
      const body = Array.from(ruby.text).filter((c) => !/[˙ˊˇˋ]/.test(c));
      const y = (i: number) => y0 + (i - (body.length - 1) / 2) * s;
      const byInk = (ch: string, tx: number, ty: number, k: number) => {
        const d = this.ink(ch, false);
        add(ch, tx - d.x * k, ty - d.y * k, k);
      };
      body.forEach((ch, i) => {
        add(ch, x, y(i), s);
      });
      if (tone4) byInk(tone4, x + s * 0.72, y(body.length - 1) - s * 0.3, s);
      if (light) byInk('˙', x, y(0) - s * 0.62, s);
      return;
    }
    const s = size * RUBY;
    const chars = splitGlyphs(ruby.text);
    const last = base.length - 1;
    const from = pos[0];
    const to = pos[last] + base[last].adv;
    const len = rubyLength(ruby.text, this.o.measure) * s;
    const spare = Math.max(0, to - from - len) / chars.length;
    let q = from + (to - from - len - spare * (chars.length - 1)) / 2;
    const off = size / 2 + s * 0.52;
    for (const ch of chars) {
      const wide = isWide(ch);
      const w = (wide ? 1 : this.box(ch, false).w) * s;
      const [x, y] = pt(q + w / 2, v ? off : -off);
      add(ch, x, y, s, v && !wide);
      q += w + spare;
    }
  }

  /** 越後面的字偏得越遠，到上限為止；不超出頁面 */
  private shift(s: { id: number; dir: ShiftDir; strength: number }, out: Op[], size: number): void {
    const i = this.shifts.get(s.id) ?? 0;
    this.shifts.set(s.id, i + 1);
    const progress = i / 5;
    let d = size * 3 * s.strength * (1 - Math.exp(-progress * progress));
    const b = this.o.bounds;
    if (b)
      for (const op of out) {
        if (op.k !== 'g') continue;
        const h = op.size / 2;
        const room = {
          up: op.y - h - b.y,
          down: b.y + b.h - op.y - h,
          left: op.x - h - b.x,
          right: b.x + b.w - op.x - h,
        }[s.dir];
        d = Math.min(d, Math.max(0, room));
      }
    const dx = s.dir === 'left' ? -d : s.dir === 'right' ? d : 0;
    const dy = s.dir === 'up' ? -d : s.dir === 'down' ? d : 0;
    for (const op of out) {
      op.x += dx;
      op.y += dy;
    }
  }

  private collect(
    id: number,
    whole: boolean,
    out: Op[],
    i: number,
    cells: readonly Cell[],
    cx: number,
    pos: readonly number[],
    at: Place,
    v: boolean,
  ): void {
    let m = this.mirrors.get(id);
    if (!m) {
      m = {
        whole,
        lo: Number.POSITIVE_INFINITY,
        hi: Number.NEGATIVE_INFINITY,
        ops: [],
        rest: [],
        lines: [],
      };
      this.mirrors.set(id, m);
    }
    const c = cells[i];
    const lo = v ? cx - c.size / 2 : at.x + pos[i];
    const hi = v ? cx + c.size / 2 : at.x + pos[i] + c.adv;
    let line = m.lines[m.lines.length - 1];
    if (!line || line.to >= 0) {
      line = { lo, hi, from: m.ops.length, to: -1 };
      m.lines.push(line);
    }
    line.lo = Math.min(line.lo, lo);
    line.hi = Math.max(line.hi, hi);
    m.lo = Math.min(m.lo, lo);
    m.hi = Math.max(m.hi, hi);
    for (const op of out) {
      if (op.k === 'g') m.ops.push(op);
      else if (op.k !== 'i') m.rest.push({ op, line: m.lines.length - 1 });
    }
  }
  /** 收尾：鏡像的字照軸翻過來（整段都是鏡像時以整段為準，不然一行一個軸） */
  finish(): Op[] {
    for (const m of this.mirrors.values()) {
      const axis = (i: number) =>
        m.whole ? (m.lo + m.hi) / 2 : (m.lines[i].lo + m.lines[i].hi) / 2;
      m.lines.forEach((l, i) => {
        for (const op of m.ops.slice(l.from, l.to)) this.ops.push({ ...op, mirror: axis(i) });
      });
      for (const { op, line } of m.rest) {
        const a = axis(line);
        this.ops.push(
          op.k === 'r' ? { ...op, x: 2 * a - op.x - op.w } : { ...op, x: 2 * a - op.x },
        );
      }
    }
    this.mirrors.clear();
    return this.ops;
  }
}

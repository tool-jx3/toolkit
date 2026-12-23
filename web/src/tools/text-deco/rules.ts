/** 文字裝飾的排法：都是純函式，同一份設定每次排出來一樣 */
import { centeredLine, emWidth, isCommon } from '@/core/textart';
import { createRandom, type Random } from '@/core/timeline/random';
import { MOTIF_RULES, type Motif } from './motifs';

export const KINDS = ['mark', 'line', 'frame', 'banner', 'scene'] as const;
export type Kind = (typeof KINDS)[number];
/** 要填字的種類（滿天散落可以不填） */
export const hasText = (k: Kind): boolean => k === 'frame' || k === 'banner' || k === 'scene';
export const LETTERS = [
  'plain',
  'bold',
  'italic',
  'script',
  'gothic',
  'double',
  'sans',
  'mono',
  'caps',
  'wide',
  'circle',
] as const;
export type Letters = (typeof LETTERS)[number];
export interface Recipe {
  kind: Kind;
  motif: Motif;
  text: string;
  letters: Letters;
  /** 字和字中間空一格 */
  spaced: boolean;
  /** 分隔線、上下包住的寬度（大約幾個全形字） */
  width: number;
  /** 滿天散落的行數與多密（一行大約幾個） */
  rows: number;
  density: number;
  /** 用表情符號 */
  emoji: boolean;
  common: boolean;
  seed: number;
}
export const MAX_TEXT = 80;
export const LIMITS = { width: [6, 30], rows: [3, 9], density: [1, 6] } as const;

/* ---------- 英文與數字的字體 ---------- */
const A = 65;
const a = 97;
/** 每一種：大寫、小寫、數字的起點（沒有的不換） */
const STARTS: Partial<Record<Letters, [number, number, number]>> = {
  bold: [0x1d400, 0x1d41a, 0x1d7ce],
  italic: [0x1d468, 0x1d482, 0],
  script: [0x1d4d0, 0x1d4ea, 0],
  gothic: [0x1d56c, 0x1d586, 0],
  double: [0x1d538, 0x1d552, 0x1d7d8],
  sans: [0x1d5d4, 0x1d5ee, 0x1d7ec],
  mono: [0x1d670, 0x1d68a, 0x1d7f6],
  wide: [0xff21, 0xff41, 0xff10],
  circle: [0x24b6, 0x24d0, 0],
};
/** 空心字有幾個大寫字母早就收在別的地方 */
const DOUBLE: Record<string, string> = { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' };
const CAPS = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ';
export function styleText(text: string, letters: Letters): string {
  const start = STARTS[letters];
  return [...text]
    .map((c) => {
      const n = c.codePointAt(0)!;
      const [up, low, num] = [n >= A && n < A + 26, n >= a && n < a + 26, n >= 48 && n < 58];
      if (letters === 'caps') return up || low ? CAPS[(up ? n - A : n - a) as number]! : c;
      if (!start) return c;
      if (letters === 'double' && DOUBLE[c]) return DOUBLE[c]!;
      if (letters === 'circle' && num)
        return n === 48 ? '⓪' : String.fromCodePoint(0x2460 + n - 49);
      if (up) return String.fromCodePoint(start[0] + n - A);
      if (low) return String.fromCodePoint(start[1] + n - a);
      return num && start[2] ? String.fromCodePoint(start[2] + n - 48) : c;
    })
    .join('');
}
const spread = (text: string): string => [...text].join(' ').replace(/ {3}/g, '   ');

/* ---------- 零件 ---------- */
const FLIP: Record<string, string> = Object.fromEntries(
  [
    '꒰꒱',
    'ʚɞ',
    '୨୧',
    '()',
    '[]',
    '【】',
    '《》',
    '⟦⟧',
    '⟪⟫',
    '⟨⟩',
    '❨❩',
    '⟅⟆',
    '〔〕',
    '「」',
    '☾☽',
    '⟢⟣',
    '⊂⊃',
  ].flatMap((p) => {
    const [l, r] = [...p] as [string, string];
    return [
      [l, r],
      [r, l],
    ];
  }),
);
/** 左右對稱：順序倒過來，成對的括號換邊。本身就對稱的一組（୨୧、ʚ♡ɞ）不動 */
export const mirror = (parts: readonly string[]): string[] =>
  [...parts].reverse().map((p) => ([...p].length === 1 ? (FLIP[p] ?? p) : p));

class Palette {
  private readonly rule;
  constructor(
    motif: Motif,
    private readonly r: Random,
    private readonly o: { emoji: boolean; common: boolean },
  ) {
    this.rule = MOTIF_RULES[motif];
  }
  private from<T>(list: readonly T[], text: (x: T) => string, spare: T): T {
    const ok = this.o.common
      ? list.filter((x) => isCommon(text(x).replaceAll('\ufe0e', '')))
      : list;
    return ok.length ? this.r.pick(ok) : spare;
  }
  main = (): string => {
    const { emoji, main } = this.rule;
    return this.o.emoji && emoji.length && this.r.next() < 0.7
      ? this.r.pick(emoji)
      : this.from(main, (x) => x, '☆');
  };
  small = (): string => this.from(this.rule.small, (x) => x, '･');
  fill = (): string => this.from(this.rule.fill, (x) => x, '─');
  wrap = (): readonly [string, string] =>
    this.from(this.rule.wrap, (x) => x.join(''), ['(', ')'] as const);
}

/* ---------- 五種 ---------- */
function mark(p: Palette, r: Random): string {
  const [s, s2, m, m2] = [p.small(), p.small(), p.main(), p.main()];
  const [l, e] = p.wrap();
  return r.pick([
    () => `${s} ${m} ${s}`,
    () => `${s}${s2} ${m}`,
    () => `${m} ${s}${s2}`,
    () => `${l} ${m} ${e}`,
    () => `${s} ${l} ${m} ${e} ${s}`,
    () => `${m} ${m2} ${m}`,
    () => `${m}${s}${s2}${s}${m}`,
    () => `${s2} ${m} ${s} ${m2} ${s2}`,
    () => `${l}${s} ${m} ${s}${e}`,
    () => `${m} ${s} ${s} ${s} ${m2}`,
    () => `${s}${s2}${s} ${m} ${s}${s2}${s}`,
  ])();
}
/** 照寬度重複到差不多長（最多 80 個） */
const repeat = (unit: string, em: number): string =>
  unit.repeat(Math.max(1, Math.min(80, Math.round(em / Math.max(0.2, emWidth(unit))))));
function line(p: Palette, r: Random, width: number): string {
  const [s, s2, m, m2, f] = [p.small(), p.small(), p.main(), p.main(), p.fill()];
  const [l, e] = p.wrap();
  const center = (mid: string, ends: readonly string[] = []): string => {
    const [left, right] = [ends.join(''), mirror(ends).join('')];
    const half = repeat(f, (width - emWidth(left + right) - emWidth(mid)) / 2);
    return `${left}${half}${mid}${half}${right}`;
  };
  return r.pick([
    () => center(` ${m} `),
    () => center(` ${s} ${m} ${s} `),
    () => center(` ${l}${m}${e} `),
    () => center(` ${m2} ${m} ${m2} `, [s, ' ']),
    () => center('', [m, ' ']),
    () => center('', [s, m, ' ']),
    () => center(` ${m} `, [m2, ' ']),
    () => `${repeat(`${m}${f}${f}`, width)}${m}`,
    () => `${repeat(`${m} ${s} `, width)}${m}`,
    () => `${repeat(`${s}${f}${m}${f}`, width)}${s}`,
    () => `${repeat(`${s} ${m} ${s2} `, width)}${s}`,
    () => center(`${s}${s2} ${m} ${s2}${s}`),
  ])();
}
function sides(p: Palette, r: Random): string[] {
  const [s, s2, m, f] = [p.small(), p.small(), p.main(), p.fill()];
  const [l] = p.wrap();
  return r.pick([
    [s, ' ', m, ' '],
    [m, ' ', s, s2, ' '],
    [l, ' '],
    [m, ' ', l, ' '],
    [s, s2, ' ', l, ' ', m, ' '],
    [f, f, ' ', m, ' '],
    [m, f, f, ' '],
    [s, m, s2, ' '],
    [f, f, f, l, ' '],
    [l, m, ' '],
  ]);
}
const frame = (p: Palette, r: Random, text: string): string => {
  const left = sides(p, r);
  return left.join('') + text + mirror(left).join('');
};
function banner(p: Palette, r: Random, lines: readonly string[], width: number): string {
  const body = lines.map((t) => (r.next() < 0.5 && lines.length === 1 ? frame(p, r, t) : t));
  const wide = Math.max(width, ...body.map((t) => emWidth(t) + 2));
  const top = line(p, r, wide);
  const bottom = r.next() < 0.6 ? top : line(p, r, wide);
  const center = Math.max(emWidth(top), emWidth(bottom)) / 2;
  return [top, ...body, bottom].map((text) => centeredLine([{ text, center }])).join('\n');
}
function scene(p: Palette, r: Random, lines: readonly string[], o: Recipe): string {
  const wide = Math.max(14, ...lines.map((t) => emWidth(t) + 5));
  const rows = Math.max(o.rows, lines.length ? lines.length + 2 : 0);
  const first = Math.floor((rows - lines.length) / 2);
  const out: string[] = [];
  for (let y = 0; y < rows; y++) {
    const text = lines[y - first];
    const items = text ? [{ text, center: wide / 2 }] : [];
    /* 每一行分成幾格，一格最多一個，位置在格子裡隨便放 */
    const n = Math.max(1, Math.round(o.density * (0.7 + r.next() * 0.6)));
    for (let i = 0; i < n; i++) {
      const center = ((i + 0.2 + r.next() * 0.6) / n) * wide;
      const c = r.next() < 0.35 ? p.main() : p.small();
      if (text && Math.abs(center - wide / 2) < emWidth(text) / 2 + 1.2) continue;
      items.push({ text: c, center });
    }
    items.sort((x, z) => x.center - z.center);
    out.push(centeredLine(items) || '\u2800');
  }
  return out.join('\n');
}

export function render(o: Recipe): string {
  const r = createRandom(`deco-${o.kind}-${o.motif}-${o.seed}`);
  const p = new Palette(o.motif, r, o);
  const lines = o.text
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => styleText(o.spaced ? spread(t) : t, o.letters));
  if (o.kind === 'mark') return mark(p, r);
  if (o.kind === 'line') return line(p, r, o.width);
  if (o.kind === 'frame') return frame(p, r, lines.join(' ') || '…');
  if (o.kind === 'banner') return banner(p, r, lines.length ? lines : ['…'], o.width);
  return scene(p, r, lines, o);
}
/** 從這個種子開始，不重複的一頁 */
export function page(o: Recipe, count: number): Recipe[] {
  const seen = new Set<string>();
  const out: Recipe[] = [];
  for (let n = 0; out.length < count && n < count * 20; n++) {
    const x = { ...o, seed: o.seed + n };
    const t = render(x);
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(x);
  }
  return out;
}

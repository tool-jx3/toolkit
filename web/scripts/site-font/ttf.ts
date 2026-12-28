/**
 * 字形的外框 → 可以安裝、可以當網頁字型的 TrueType 檔（本站自己設計的字型共用）。
 */
import { nameTable, type SubsetSourceGlyph, sfnt, ttfSubset } from '../../src/core/fonts/subset.ts';

export type Commands = SubsetSourceGlyph['path']['commands'];

export interface GlyphOutline {
  advance: number;
  path: Commands;
}

export interface TtfSpec {
  family: string;
  postscript: string;
  version: number;
  unitsPerEm: number;
  /** 行高：上、下（中文字型混排時差不多高） */
  ascent: number;
  descent: number;
  capHeight: number;
  xHeight: number;
  /** OS/2 的寬度等級（5＝一般、7＝寬） */
  width: number;
  /** 字重（預設 900，標成粗體；只在安裝到電腦時有用） */
  weight?: number;
  glyphs: Readonly<Record<string, GlyphOutline>>;
  notdef: GlyphOutline;
  /** 同形的字：字 → 用哪個字的外框 */
  alias: Readonly<Record<string, string>>;
  /** 字距調整（左、右、格數）；空的就不寫 kern 表 */
  kern: readonly (readonly [string, string, number])[];
}

const words = (list: readonly number[]) => {
  const out = new Uint8Array(list.length * 2);
  list.forEach((v, i) => {
    out[i * 2] = (v >> 8) & 0xff;
    out[i * 2 + 1] = v & 0xff;
  });
  return out;
};

/** OS/2（第 4 版）：要安裝到 Windows 的字型一定要有 */
function os2(spec: TtfSpec, codes: readonly number[], widths: readonly number[]): Uint8Array {
  const avg = Math.round(widths.reduce((a, b) => a + b, 0) / widths.length);
  const vend = [0x544b, 0x5420]; // 'TKT '
  return words([
    4,
    avg,
    spec.weight ?? 900, // 字重
    spec.width,
    0, // 可以嵌入、可以安裝
    ...[650, 600, 0, 75, 650, 600, 0, 350], // 上下標
    50,
    300,
    0,
    ...[0x0200, 0x0a00, 0, 0, 0], // PANOSE
    ...[0x0000, 0x0003, 0, 0, 0, 0, 0, 0], // 拉丁字母
    ...vend,
    (spec.weight ?? 900) >= 700 ? 0x0020 | 0x0080 : 0x0040 | 0x0080, // 粗體或一般、用 typo 的行高
    Math.min(...codes),
    Math.max(...codes),
    spec.ascent,
    spec.descent,
    0,
    spec.ascent,
    -spec.descent,
    ...[0x0000, 0x0001, 0, 0], // 字碼頁：1252
    spec.xHeight,
    spec.capHeight,
    0,
    32,
    2,
  ]);
}

/** kern（format 0）：沒有 GPOS 時瀏覽器用這個 */
function kernTable(spec: TtfSpec, gid: (ch: string) => number): Uint8Array {
  const pairs = spec.kern
    .map(([l, r, v]) => [gid(l), gid(r), v] as const)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const n = pairs.length;
  const e = Math.floor(Math.log2(n));
  const sr = 2 ** e * 6;
  return words([0, 1, 0, 14 + n * 6, 1, n, sr, e, n * 6 - sr, ...pairs.flat()]);
}

function tablesOf(font: Uint8Array): Record<string, Uint8Array> {
  const v = new DataView(font.buffer, font.byteOffset, font.byteLength);
  const out: Record<string, Uint8Array> = {};
  for (let i = 0; i < v.getUint16(4); i++) {
    const p = 12 + i * 16;
    const tag = String.fromCharCode(...font.subarray(p, p + 4));
    out[tag] = font.slice(v.getUint32(p + 8), v.getUint32(p + 8) + v.getUint32(p + 12));
  }
  return out;
}

/** 整個字型檔（同樣的輸入每次產生同樣的位元組） */
export function buildTtf(spec: TtfSpec): Uint8Array {
  const chars = Object.keys(spec.glyphs);
  const list = [spec.notdef, ...chars.map((c) => spec.glyphs[c])];
  const glyphs: SubsetSourceGlyph[] = list.map((g, id) => ({
    id,
    advanceWidth: g.advance,
    path: { commands: g.path },
  }));
  const ids = new Map(chars.map((c, i) => [c.codePointAt(0) as number, i + 1]));
  for (const [from, to] of Object.entries(spec.alias))
    ids.set(from.codePointAt(0) as number, ids.get(to.codePointAt(0) as number) as number);
  const codes = [...ids.keys()].sort((a, b) => a - b);
  const base = ttfSubset(
    {
      unitsPerEm: spec.unitsPerEm,
      familyName: spec.family,
      subfamilyName: 'Regular',
      postscriptName: spec.postscript,
      hhea: { ascent: spec.ascent, descent: spec.descent, lineGap: 0 },
      head: { fontRevision: spec.version },
      post: { underlinePosition: -120, underlineThickness: 70 },
      getGlyph: (id) => glyphs[id],
      glyphForCodePoint: (cp) => glyphs[ids.get(cp) ?? 0],
      hasGlyphForCodePoint: (cp) => ids.has(cp),
    },
    codes,
  );
  /* ttfSubset 照碼位的順序重新編號 */
  const order = [...new Set(codes.map((c) => ids.get(c)))];
  const gid = (ch: string) => order.indexOf(ids.get(ch.codePointAt(0) as number)) + 1;
  return sfnt({
    ...tablesOf(base),
    'OS/2': os2(
      spec,
      codes,
      list.map((g) => g.advance),
    ),
    ...(spec.kern.length ? { kern: kernTable(spec, gid) } : {}),
    name: nameTable([
      [0, 'Copyright (c) 2026 tool-jx3'],
      [1, spec.family],
      [2, 'Regular'],
      [3, `${spec.family} ${spec.version}.0`],
      [4, spec.family],
      [5, `Version ${spec.version}.0`],
      [6, spec.postscript],
      [11, 'https://github.com/tool-jx3/toolkit'],
      [13, 'MIT License'],
    ]),
  });
}

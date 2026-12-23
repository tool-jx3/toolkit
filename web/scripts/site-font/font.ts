/**
 * 字形的多邊形 → 磨圓的外框 → TrueType 字型檔（艙壁體用；同樣的輸入每次產生同樣的位元組）。
 */
import polygonClipping, { type MultiPolygon } from 'polygon-clipping';
import { nameTable, type SubsetSourceGlyph, sfnt, ttfSubset } from '../../src/core/fonts/subset.ts';
import {
  ALIAS,
  CAP,
  GLYPHS,
  type Glyph,
  KERN,
  NOTDEF,
  type Poly,
  type Pt,
  ROUND,
  SIDE,
  UPM,
  XH,
} from './glyphs.ts';

export const FAMILY = 'TK Bulkhead';
const VERSION = 1;
/** 行高：上、下（中文字型混排時差不多高） */
const LINE = { ascent: 900, descent: -220 } as const;

type Commands = SubsetSourceGlyph['path']['commands'];

const multi = (list: readonly Poly[]): MultiPolygon[] =>
  list.map((p) => [[p.map(([x, y]) => [Math.round(x), Math.round(y)] as [number, number])]]);

function combine(base: MultiPolygon, add: readonly Poly[] = [], cut: readonly Poly[] = []) {
  let out = base;
  if (add.length) out = polygonClipping.union(out, ...multi(add));
  if (cut.length) out = polygonClipping.difference(out, ...multi(cut));
  return out;
}

const cross = (a: Pt, b: Pt, c: Pt) =>
  (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** 去掉重複的點、一直線上的點與相加時留下的小碎角 */
function clean(ring: readonly Pt[]): Pt[] {
  let pts = ring.slice(0, -1);
  for (;;) {
    const next = pts.filter((p, i) => {
      const a = pts[(i + pts.length - 1) % pts.length];
      const c = pts[(i + 1) % pts.length];
      if (dist(a, p) < 1.5) return false;
      return Math.abs(cross(a, p, c)) > 1.2 * dist(a, c);
    });
    if (next.length === pts.length || next.length < 3) return next;
    pts = next;
  }
}

/** 每個角換成一段二次曲線；ring 逆時針時，左轉是外角、右轉是內角 */
function roundRing(ring: readonly Pt[]): Commands {
  const pts = clean(ring);
  if (pts.length < 3) return [];
  const n = pts.length;
  const out: { command: string; args: number[] }[] = [];
  const toward = (p: Pt, q: Pt, d: number): Pt => {
    const k = d / dist(p, q);
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  };
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n];
    const c = pts[(i + 1) % n];
    const convex = cross(a, p, c) > 0;
    /* 轉得越少（斜切的鈍角）切得越短，看起來才一樣圓 */
    const cos =
      ((a[0] - p[0]) * (c[0] - p[0]) + (a[1] - p[1]) * (c[1] - p[1])) / (dist(a, p) * dist(p, c));
    const cut = Math.min(
      (convex ? ROUND.outer : ROUND.inner) * (cos < -0.5 ? 0.8 : 1),
      dist(a, p) * 0.45,
      dist(p, c) * 0.45,
    );
    const from = toward(p, a, cut);
    const to = toward(p, c, cut);
    out.push({ command: i ? 'lineTo' : 'moveTo', args: [...from] });
    out.push({ command: 'quadraticCurveTo', args: [...p, ...to] });
  });
  out.push({ command: 'closePath', args: [] });
  return out;
}

/** 一個字的外框（TrueType：外圈順時針、洞逆時針），已加上左邊的留白 */
export function outline(g: Glyph): Commands {
  if (!g.add.length) return [];
  let area = combine([], g.add, g.cut);
  area = combine(area, g.over, g.overCut);
  const side = g.side ?? SIDE;
  return area.flatMap((poly) =>
    poly.flatMap((ring) => {
      const cmds = roundRing(ring as Pt[]);
      return flip(cmds).map(({ command, args }) => ({
        command,
        args: args.map((v, i) => (i % 2 ? v : v + side)),
      }));
    }),
  );
}

/** 把一圈的方向反過來（polygon-clipping 的外圈是逆時針） */
function flip(cmds: Commands): { command: string; args: number[] }[] {
  const segs = cmds.filter((c) => c.command !== 'closePath');
  if (!segs.length) return [];
  /* 每個角是（直線到 from，曲線經過 p 到 to）；反過來是（直線到 to，曲線經過 p 到 from） */
  const corners: { from: number[]; p: number[]; to: number[] }[] = [];
  for (let i = 0; i < segs.length; i += 2) {
    const q = segs[i + 1].args;
    corners.push({ from: [...segs[i].args], p: q.slice(0, 2), to: q.slice(2) });
  }
  const out: { command: string; args: number[] }[] = [];
  corners.reverse().forEach((c, i) => {
    out.push({ command: i ? 'lineTo' : 'moveTo', args: c.to });
    out.push({ command: 'quadraticCurveTo', args: [...c.p, ...c.from] });
  });
  out.push({ command: 'closePath', args: [] });
  return out;
}

const advance = (g: Glyph) => g.w + (g.side ?? SIDE) * 2;

/* ---------- 其他的表 ---------- */

const words = (list: readonly number[]) => {
  const out = new Uint8Array(list.length * 2);
  list.forEach((v, i) => {
    out[i * 2] = (v >> 8) & 0xff;
    out[i * 2 + 1] = v & 0xff;
  });
  return out;
};

/** OS/2（第 4 版）：要安裝到 Windows 的字型一定要有 */
function os2(codes: readonly number[], widths: readonly number[]): Uint8Array {
  const avg = Math.round(widths.reduce((a, b) => a + b, 0) / widths.length);
  const vend = [0x544b, 0x5420]; // 'TKT '
  return words([
    4,
    avg,
    900, // 字重
    7, // 寬
    0, // 可以嵌入、可以安裝
    ...[650, 600, 0, 75, 650, 600, 0, 350], // 上下標
    50,
    300,
    0,
    ...[0x0200, 0x0a00, 0, 0, 0], // PANOSE
    ...[0x0000, 0x0003, 0, 0, 0, 0, 0, 0], // 拉丁字母
    ...vend,
    0x0020 | 0x0080, // 粗體、用 typo 的行高
    Math.min(...codes),
    Math.max(...codes),
    LINE.ascent,
    LINE.descent,
    0,
    LINE.ascent,
    -LINE.descent,
    ...[0x0000, 0x0001, 0, 0], // 字碼頁：1252
    XH,
    CAP,
    0,
    32,
    2,
  ]);
}

/** kern（format 0）：沒有 GPOS 時瀏覽器用這個 */
function kernTable(gid: (ch: string) => number): Uint8Array {
  const pairs = KERN.map(([l, r, v]) => [gid(l), gid(r), v] as const).sort(
    (a, b) => a[0] - b[0] || a[1] - b[1],
  );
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

/** 整個字型檔 */
export function buildFont(): Uint8Array {
  const chars = Object.keys(GLYPHS);
  const list = [NOTDEF, ...chars.map((c) => GLYPHS[c])];
  const glyphs: SubsetSourceGlyph[] = list.map((g, id) => ({
    id,
    advanceWidth: advance(g),
    path: { commands: outline(g) },
  }));
  const ids = new Map(chars.map((c, i) => [c.codePointAt(0) as number, i + 1]));
  for (const [from, to] of Object.entries(ALIAS))
    ids.set(from.codePointAt(0) as number, ids.get(to.codePointAt(0) as number) as number);
  const codes = [...ids.keys()].sort((a, b) => a - b);
  const base = ttfSubset(
    {
      unitsPerEm: UPM,
      familyName: FAMILY,
      subfamilyName: 'Regular',
      postscriptName: 'TKBulkhead-Regular',
      hhea: { ascent: LINE.ascent, descent: LINE.descent, lineGap: 0 },
      head: { fontRevision: VERSION },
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
    'OS/2': os2(codes, list.map(advance)),
    kern: kernTable(gid),
    name: nameTable([
      [0, 'Copyright (c) 2026 tool-jx3'],
      [1, FAMILY],
      [2, 'Regular'],
      [3, `${FAMILY} ${VERSION}.0`],
      [4, FAMILY],
      [5, `Version ${VERSION}.0`],
      [6, 'TKBulkhead-Regular'],
      [11, 'https://github.com/tool-jx3/toolkit'],
      [13, 'MIT License'],
    ]),
  });
}

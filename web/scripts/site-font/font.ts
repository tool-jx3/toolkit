/**
 * 字形的多邊形 → 磨圓的外框 → TrueType 字型檔（艙壁體用；同樣的輸入每次產生同樣的位元組）。
 */
import polygonClipping, { type MultiPolygon } from 'polygon-clipping';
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
import { buildTtf, type Commands } from './ttf.ts';

export const FAMILY = 'TK Bulkhead';
const VERSION = 1;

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

/** 整個字型檔 */
export const buildFont = (): Uint8Array =>
  buildTtf({
    family: FAMILY,
    postscript: 'TKBulkhead-Regular',
    version: VERSION,
    unitsPerEm: UPM,
    ascent: 900,
    descent: -220,
    capHeight: CAP,
    xHeight: XH,
    width: 7,
    glyphs: Object.fromEntries(
      Object.entries(GLYPHS).map(([ch, g]) => [ch, { advance: advance(g), path: outline(g) }]),
    ),
    notdef: { advance: advance(NOTDEF), path: outline(NOTDEF) },
    alias: ALIAS,
    kern: KERN,
  });

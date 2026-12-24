/** 一片紙型畫成線與字（公分，y 往上）；螢幕、SVG、PDF 都從這裡畫，內容才會一樣。純計算。 */
import type { Draft } from './draft';
import { type Allow, allowOf, cutLine, type Notch, netLine, notchesOf, opened } from './finish';
import { add, along, areaOf, boundsOf, type Line, lengthOf, lerp, type P2, slice } from './geom';
import { finished, isFold, type PartId, type Piece } from './pattern';
import { WHO_NAMES } from './strings';

export type InkKind =
  /** 剪的線、縫的線 */
  | 'cut'
  | 'net'
  /** 摺雙、往內摺 */
  | 'fold'
  | 'gather'
  | 'dart'
  | 'guide'
  | 'slit'
  | 'grain'
  | 'notch'
  | 'dot';
export interface Ink {
  kind: InkKind;
  pts: Line;
  closed?: boolean;
  fill?: boolean;
}
export interface Word {
  at: P2;
  text: string;
  /** 字高（公分） */
  size: number;
  /** 轉幾度（逆時針） */
  deg?: number;
  bold?: boolean;
  tone?: 'main' | 'gather' | 'fold' | 'soft';
  /** 寫在一條線旁邊的字：離開那條線的方向（字放大時要離遠一點） */
  away?: P2;
  /** 那條線旁邊放得下多寬（公分） */
  span?: number;
}
export interface Sheet {
  id: string;
  part: PartId;
  name: string;
  /** 剪的線 */
  outline: P2[];
  /** 展開以後一整片（排布用） */
  whole: P2[];
  inks: Ink[];
  words: Word[];
  piece: Piece;
}
export const cutText = (p: Piece): string => {
  if (isFold(p)) return p.count > 1 ? `摺雙剪 ${p.count} 片` : '摺雙剪 1 片';
  if (!p.pair) return `剪 ${p.count} 片`;
  return p.count === 2 ? '剪 2 片（左右各 1）' : `剪 ${p.count} 片（左右各 ${p.count / 2}）`;
};
export const cm = (v: number): string =>
  (v >= 20 ? v.toFixed(1) : v.toFixed(v < 5 ? 2 : 1)).replace(/\.?0+$/, '');

/** 字放在紙型裡面：找離邊最遠的地方 */
function middle(line: Line): { at: P2; r: number } {
  const b = boundsOf([line]);
  const inside = (x: number, y: number) => {
    let odd = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [p, q] = [line[i]!, line[j]!];
      if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0])
        odd = !odd;
    }
    return odd;
  };
  let best = { at: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2] as P2, r: 0 };
  for (let i = 1; i < 14; i++)
    for (let j = 1; j < 14; j++) {
      const at: P2 = [lerp(b.x0, b.x1, i / 14), lerp(b.y0, b.y1, j / 14)];
      if (!inside(...at)) continue;
      let r = Infinity;
      for (let k = 0; k < line.length; k++) {
        const [p, q] = [line[k]!, line[(k + 1) % line.length]!];
        const d: P2 = [q[0] - p[0], q[1] - p[1]];
        const t = Math.min(
          1,
          Math.max(
            0,
            ((at[0] - p[0]) * d[0] + (at[1] - p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1),
          ),
        );
        r = Math.min(r, Math.hypot(at[0] - p[0] - d[0] * t, at[1] - p[1] - d[1] * t));
      }
      if (r > best.r * 1.02) best = { at, r };
    }
  return best;
}
/** 字寬大約幾個字高 */
export const wordWidth = (t: string): number =>
  [...t].reduce((v, c) => v + (/[ -~]/.test(c) ? 0.56 : 1), 0);

export interface SheetOptions extends Allow {
  /** 不畫縫份：紙型就是縫的線 */
  net?: boolean;
}
export function sheetsOf(v: Draft, o: SheetOptions): Sheet[] {
  const notches = notchesOf(v);
  return v.pieces.map((p) => sheetOf(v, p, notches.get(p.id) ?? [], o));
}
function sheetOf(v: Draft, p: Piece, notches: readonly Notch[], o: SheetOptions): Sheet {
  const net = netLine(p);
  const outline = o.net ? net : cutLine(v, p, o);
  const inks: Ink[] = [];
  const words: Word[] = [];
  const b = boundsOf([outline]);
  const { at, r } = middle(net);
  /** 字的大小：人的紙型看得清楚，小娃娃的放得下 */
  const usual = Math.min(1.1, Math.max(0.2, Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.13));

  if (!o.net) inks.push({ kind: 'net', pts: net, closed: true });
  inks.push({ kind: 'cut', pts: outline, closed: true });
  for (const e of p.edges) {
    if (e.kind === 'fold') {
      inks.push({ kind: 'fold', pts: e.pts });
      const len = lengthOf(e.pts);
      const size = Math.min(usual * 0.8, len / 5);
      const [a, c] = [e.pts[0]!, e.pts.at(-1)!];
      words.push({
        at: [a[0] + size * 0.85, (a[1] + c[1]) / 2],
        text: '摺雙',
        size,
        deg: 90,
        tone: 'fold',
      });
    }
    for (const z of e.zones ?? []) {
      if (z.finish <= 0 || z.to - z.from < z.finish * 1.06) continue;
      const l = slice(e.pts, z.from, z.to);
      inks.push({ kind: 'gather', pts: l });
      const m = along(l, lengthOf(l) / 2);
      /* 摺雙的這一邊只有一半，數字寫整片的 */
      const k = isFold(p) ? 2 : 1;
      const [from, to] = [(z.to - z.from) * k, z.finish * k];
      const text = `${p.part === 'skirt' && v.skirt?.pleat ? '打褶' : '抽皺'} ${cm(from)} → ${cm(to)} 公分`;
      const size = Math.min(usual * 0.75, (lengthOf(l) * 0.9) / wordWidth(text));
      const [p0, p1] = [l[0]!, l.at(-1)!];
      const chord = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      let deg = (Math.atan2(m.dir[1], m.dir[0]) * 180) / Math.PI;
      if (deg > 91 || deg < -89) deg += 180;
      words.push({
        at: add(m.p, [-m.dir[1], m.dir[0]], size * 1.1),
        text,
        size,
        deg,
        tone: 'gather',
        away: [-m.dir[1], m.dir[0]],
        span: chord * (chord > lengthOf(l) * 0.995 ? 0.95 : 0.78),
      });
    }
  }
  for (const m of p.marks) {
    inks.push({ kind: m.kind, pts: m.pts });
    if (!m.note) continue;
    const mid = along(m.pts, lengthOf(m.pts) * 0.36);
    const size = Math.min(usual * 0.62, lengthOf(m.pts) / (wordWidth(m.note) + 1));
    let deg = (Math.atan2(mid.dir[1], mid.dir[0]) * 180) / Math.PI;
    if (deg > 91 || deg < -89) deg += 180;
    words.push({
      at: add(
        mid.p,
        [Math.sin((-deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)],
        size * 0.75,
      ),
      text: m.note,
      size,
      deg,
      tone: 'soft',
    });
  }
  const tick = Math.max(0.15, Math.min(0.6 * Math.max(0.5, v.s), Math.max(o.seam * 0.7, 0.2)));
  for (const n of notches)
    inks.push({
      kind: 'notch',
      pts: [add(n.at, n.out, o.net ? 0 : tick), add(n.at, n.out, o.net ? -tick : -tick * 0.35)],
    });
  const rDot = Math.max(0.1, 0.45 * v.s);
  for (const d of p.dots) {
    const ring = Array.from({ length: 20 }, (_, i): P2 => {
      const a = (i / 20) * Math.PI * 2;
      return [d.at[0] + Math.cos(a) * rDot, d.at[1] + Math.sin(a) * rDot];
    });
    inks.push({ kind: 'dot', pts: ring, closed: true, fill: d.kind === 'dot' });
    if (d.note)
      words.push({
        at: [d.at[0] + rDot * 1.4 + (wordWidth(d.note) * usual * 0.6) / 2, d.at[1]],
        text: d.note,
        size: usual * 0.6,
        tone: 'soft',
      });
  }
  /* 布紋線：直的，兩頭箭頭；放在字的右邊 */
  const lines = [p.name, cutText(p), p.stiff ? '貼布襯' : '', sizeText(v)].filter(Boolean);
  const wide = Math.max(...lines.map(wordWidth));
  const size = Math.min(usual, ((r * 1.75) / wide) * 1.35, (r * 1.7) / (lines.length * 1.35));
  const top = at[1] + ((lines.length - 1) * size * 1.35) / 2;
  words.push(
    ...lines.map(
      (text, i): Word => ({
        at: [at[0], top - i * size * 1.35],
        text,
        size: i ? size * 0.82 : size,
        bold: !i,
        tone: i === lines.length - 1 ? 'soft' : 'main',
      }),
    ),
  );
  const gx = Math.min(at[0] + (wide * size) / 2 + size * 0.6, at[0] + r * 0.92);
  const gl = Math.min(r * 0.75, (b.y1 - b.y0) * 0.3);
  const head = Math.min(size * 0.5, gl * 0.4);
  const g = (y: number): P2 => [gx, at[1] + y];
  inks.push(
    { kind: 'grain', pts: [g(-gl), g(gl)] },
    {
      kind: 'grain',
      pts: [add(g(gl), [-head * 0.6, -head]), g(gl), add(g(gl), [head * 0.6, -head])],
    },
    {
      kind: 'grain',
      pts: [add(g(-gl), [-head * 0.6, head]), g(-gl), add(g(-gl), [head * 0.6, head])],
    },
  );
  return {
    id: p.id,
    part: p.part,
    name: p.name,
    outline,
    whole: opened(p, outline),
    inks,
    words,
    piece: p,
  };
}
export const sizeText = (v: Draft): string => `${WHO_NAMES[v.who]}・胸圍 ${cm(v.m.bust)}`;

/** 一條邊的資料（檢查表用） */
export const edgeSize = (p: Piece, name: string): { from: number; to: number } => {
  const e = p.edges.find((q) => q.name === name)!;
  return { from: lengthOf(e.pts), to: finished(e) };
};
export { allowOf, areaOf };

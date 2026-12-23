/**
 * 《魔法少女小圓》的魔女文字（2026-12-23 使用者要求加入）：古體、現代體、樂譜體與拉丁體。
 *
 * 字形是作品裡的設計，看著畫面與 Puella Magi Wiki 的對照表用本站自己的點重新畫；
 * 網路上的魔女文字字型都沒有開放授權，所以不用它們的檔案，也不從裡面取輪廓。
 * 每個字的點在 `witchDrawings.ts`，這裡把它們變成路徑。
 */
import { num } from '@/core/vector';
import type { Pt } from '@/core/vector/kit';
import { ARCHAIC, LATIN, MODERN, MUSICAL } from './witchDrawings';

export type WitchKind = 'archaic' | 'modern' | 'musical' | 'latin';
const BOOKS: Record<WitchKind, Readonly<Record<string, string>>> = {
  archaic: ARCHAIC,
  modern: MODERN,
  musical: MUSICAL,
  latin: LATIN,
};

const UMLAUT: Readonly<Record<string, string>> = { Ä: 'A', Ö: 'O', Ü: 'U' };

/** 輪廓上的一點；round：0 尖角、大於 0 圓角的半徑、null 平滑經過 */
interface Node {
  at: Pt;
  round: number | null;
}
type Contour = { hole: boolean; nodes: Node[] };

const pair = (s: string): Pt => {
  const [x = 0, y = 0] = s.split(',').map(Number);
  return [x, y];
};
function parse(src: string): Contour[] {
  return src.split(';').map((part) => {
    const hole = part[0] === '-';
    const body = part.slice(1);
    if (body[0] === 'o') {
      const [c = '', r = '', turn = '0'] = body.slice(1).split(' ');
      const [[x, y], [rx, ry]] = [pair(c), pair(r)];
      const t = (Number(turn) * Math.PI) / 180;
      const nodes = Array.from({ length: 20 }, (_, i): Node => {
        const [u, v] = [rx * Math.cos((i * Math.PI) / 10), ry * Math.sin((i * Math.PI) / 10)];
        return {
          at: [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)],
          round: null,
        };
      });
      return { hole, nodes };
    }
    if (body[0] === 'r') {
      const [p = '', size = ''] = body.slice(1).split(' ');
      const [[x, y], [w, h]] = [pair(p), pair(size)];
      const at: Pt[] = [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ];
      return { hole, nodes: at.map((v): Node => ({ at: v, round: 0 })) };
    }
    const nodes = body.split(' ').map((s): Node => {
      const [p = '', r] = s.split('~');
      return { at: pair(p.replace('!', '')), round: r ? Number(r) : p.endsWith('!') ? 0 : null };
    });
    return { hole, nodes };
  });
}

const mapContours = (cs: readonly Contour[], f: (p: Pt) => Pt): Contour[] =>
  cs.map((c) => ({ ...c, nodes: c.nodes.map((n) => ({ ...n, at: f(n.at) })) }));

/** 上面加兩點：字縮矮，點放在上面 */
function withDots(cs: readonly Contour[]): Contour[] {
  const xs = cs.flatMap((c) => c.nodes.map((n) => n.at[0]));
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  return [
    ...mapContours(cs, ([x, y]) => [mid + (x - mid) * 0.9, 105 - (105 - y) * 0.78]),
    ...parse(`+o${mid - 20},4 11,11;+o${mid + 20},4 11,11`),
  ];
}

const area = (pts: readonly Pt[]): number =>
  pts.reduce((sum, [x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length]!;
    return sum + x * v - u * y;
  }, 0);
const toward = (a: Pt, b: Pt, d: number): Pt => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [a[0] + ((b[0] - a[0]) / len) * d, a[1] + ((b[1] - a[1]) / len) * d];
};

/** 一個輪廓 → 路徑。實心順時針、挖空逆時針，疊在一起就會留洞 */
function contourPath({ hole, nodes: raw }: Contour): string {
  const nodes = area(raw.map((n) => n.at)) > 0 === hole ? [...raw].reverse() : raw;
  const n = nodes.length;
  const at = (i: number) => nodes[(i + n) % n]!;
  const f = ([x, y]: Pt) => `${num(x)} ${num(y)}`;
  /* 平滑點的切線：前後三點外接圓的切線方向（單位長） */
  const tangent = (i: number): Pt => {
    const [a, b, c] = [at(i - 1).at, at(i).at, at(i + 1).at];
    const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const d2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const x = ((b[0] - a[0]) / d1) * d2 + ((c[0] - b[0]) / d2) * d1;
    const y = ((b[1] - a[1]) / d1) * d2 + ((c[1] - b[1]) / d2) * d1;
    const len = Math.hypot(x, y) || 1;
    return [x / len, y / len];
  };
  /* 這一點往 to 出發（或從 to 進來）的位置：圓角先讓開 */
  const gate = (i: number, to: number): Pt => {
    const { at: p, round } = at(i);
    return round ? toward(p, at(to).at, round) : p;
  };
  let d = `M${f(gate(0, 1))}`;
  for (let i = 0; i < n; i++) {
    const [p, q] = [gate(i, i + 1), gate(i + 1, i)];
    const [from, to] = [at(i), at(i + 1)];
    if (from.round !== null && to.round !== null) d += `L${f(q)}`;
    else {
      const k = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.36;
      const [t, u] = [tangent(i), tangent(i + 1)];
      const c2: Pt = to.round === null ? [q[0] - u[0] * k, q[1] - u[1] * k] : q;
      const c1: Pt = from.round === null ? [p[0] + t[0] * k, p[1] + t[1] * k] : p;
      d += `C${f(c1)} ${f(c2)} ${f(q)}`;
    }
    if (to.round) d += `Q${f(to.at)} ${f(gate(i + 1, i + 2))}`;
  }
  return `${d}Z`;
}

/** 高 105 縮成 86；太寬的字只壓扁左右 */
const SCALE = 0.82;
const MAX_WIDTH = 100;

/** 填滿的字形，放在 100 × 100 的格子裡（中心 (0, 0)）；edge 是輪廓經過的點 */
export interface Solid {
  d: string;
  edge: Pt[][];
}
export function witchGlyph(kind: WitchKind, letter: string): Solid | null {
  const book = BOOKS[kind];
  const base = UMLAUT[letter];
  const src = book[base ?? letter];
  if (!src) return null;
  const cs = base ? withDots(parse(src)) : parse(src);
  const xs = cs.flatMap((c) => c.nodes.map((n) => n.at[0]));
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const kx = Math.min(SCALE, MAX_WIDTH / (x1 - x0));
  const placed = mapContours(cs, ([x, y]) => [(x - (x0 + x1) / 2) * kx, (y - 52.5) * SCALE]);
  return { d: placed.map(contourPath).join(''), edge: placed.map((c) => c.nodes.map((n) => n.at)) };
}

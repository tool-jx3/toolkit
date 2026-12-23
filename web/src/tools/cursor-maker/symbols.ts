/** 游標符號（左上角）與縮放的箭頭：先畫形狀，再照選的質感上色。每個都回報熱點（真正點到的位置） */
import type { Role, SymbolKey, Symbols } from './parts';
import { SYMBOL_LISTS } from './parts';
import {
  and,
  blend,
  blob,
  chain,
  ell,
  from,
  grow,
  lightOf,
  limb,
  line,
  type Mask,
  N,
  or,
  type Pix,
  poly,
  rect,
  shadeOf,
  shift,
  stamp,
  sub,
} from './pix';

export interface SymbolStyle extends Symbols {
  /** 裡面、描邊、點綴 */
  fill: string;
  line: string;
  accent: string;
  /** 說明、背景工作…：箭頭旁邊加小圖示，而不是整個換掉 */
  badge: boolean;
}
export type Spot = readonly [number, number];
interface Shape {
  m: Mask;
  hot: Spot;
  /** 換顏色的部分（劍柄、肉球） */
  accent?: Mask;
  /** 用描邊的顏色畫的細節 */
  detail?: Mask;
}

export function finish(p: Pix, { m, accent, detail }: Omit<Shape, 'hot'>, s: SymbolStyle): void {
  const f = s.fill;
  p.paint(sub(grow(m), m), s.line);
  p.paint(m, f);
  const rim = sub(m, shift(m, 1, 1));
  const low = sub(m, shift(m, -1, -1));
  if (s.finish === 'bevel') p.paint(low, shadeOf(f, 0.4)).paint(sub(rim, low), lightOf(f, 0.42));
  if (s.finish === 'fade')
    p.paint(
      and(
        m,
        from((x, y) => y > 9 || (y > 6 && (x + y) % 2 === 0)),
      ),
      blend(f, s.accent, 0.5),
    ).paint(
      and(
        m,
        from((x, y) => y > 14 || (y > 11 && (x + y) % 2 === 0)),
      ),
      s.accent,
    );
  if (s.finish === 'hollow') {
    const core = sub(
      m,
      grow(
        sub(
          from(() => true),
          m,
        ),
      ),
    );
    p.paint(core, blend(s.line, '#ffffff', 0.25));
  }
  if (s.finish === 'gem')
    p.paint(
      and(
        m,
        from((x, y) => (x + y) % 9 < 2),
      ),
      lightOf(f, 0.62),
    ).paint(low, shadeOf(f, 0.45));
  if (accent)
    p.paint(and(m, accent), s.accent).paint(and(and(m, accent), low), shadeOf(s.accent, 0.35));
  if (detail) p.paint(and(m, detail), s.line);
}

/* ---------- 箭頭 ---------- */
const CLASSIC = [
  '#',
  '##',
  '###',
  '####',
  '#####',
  '######',
  '#######',
  '########',
  '#########',
  '##########',
  '######',
  '###.##',
  '##..##',
  '#....##',
  '.....##',
];
/** 最靠左上角的一點（一樣近時取最靠對角線的） */
function tipOf(m: Mask): Spot {
  let best: Spot = [0, 0];
  let score = Number.POSITIVE_INFINITY;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (m[y * N + x] && x + y + Math.abs(x - y) / 100 < score) {
        score = x + y + Math.abs(x - y) / 100;
        best = [x, y];
      }
  return best;
}
function arrowShape(id: Symbols['arrow']): Shape {
  /* 整個移到尖端剛好在（1, 1）：外框占掉 0 那一排，點到的就是尖端 */
  const at = (m: Mask, { accent, detail }: Partial<Shape> = {}): Shape => {
    const [x, y] = tipOf(m);
    const move = (q?: Mask) => q && shift(q, 1 - x, 1 - y);
    return { m: shift(m, 1 - x, 1 - y), accent: move(accent), detail: move(detail), hot: [1, 1] };
  };
  switch (id) {
    case 'classic':
      return at(stamp(1, 1, CLASSIC));
    case 'slim':
      return at(poly(1, 1, 1, 17, 5, 13, 12, 12.6));
    case 'dart':
      return at(poly(1, 1, 6.4, 17.4, 8.8, 8.8, 17.4, 6.4));
    case 'triangle':
      return at(poly(1, 1, 1, 17.6, 14.6, 10));
    case 'sword':
      return at(
        or(limb(1, 1, 12, 12, 0.7, 1.7), limb(8, 15, 15, 8, 1), limb(13, 13, 17, 17, 1.2)),
        { accent: or(limb(8, 15, 15, 8, 1), limb(14, 14, 17, 17, 1.4)) },
      );
    case 'dagger':
      return at(
        or(
          poly(1, 1, 5, 11, 8, 11.4, 11.4, 8, 11, 5),
          limb(6, 13, 13, 6, 1),
          limb(11, 11, 15, 15, 1.4),
        ),
        { accent: or(limb(6, 13, 13, 6, 1), limb(12, 12, 15, 15, 1.6)) },
      );
    case 'wand':
      return at(or(limb(1, 1, 5, 5, 0.6, 1), limb(5, 5, 16, 16, 1.2, 1.5)), {
        accent: or(rect(0, 0, 4, 4), limb(14, 14, 17, 17, 1.6)),
      });
    case 'quill':
      return at(or(limb(1, 1, 6, 6, 0.5, 0.9), blob(5, 5, 9, 5, 16, 11, 17, 18, 10, 15, 5, 9)), {
        detail: line(6, 6, 14, 15),
        accent: rect(0, 0, 4, 4),
      });
    case 'paw':
      return at(
        or(
          poly(1, 1, 3, 9, 9, 3),
          ell(10, 11, 5.4, 5),
          ell(4.6, 9.6, 2.2),
          ell(8.6, 4.8, 2.2),
          ell(14, 6.4, 2),
          ell(6.4, 15.4, 2),
        ),
        {
          accent: or(
            ell(10.6, 11.6, 2.9, 2.6),
            ell(4.8, 9.6, 1),
            ell(8.8, 4.8, 1),
            ell(14, 6.4, 1),
            ell(6.4, 15.4, 1),
          ),
        },
      );
    case 'claw':
      return at(
        or(
          poly(1, 1, 3, 9, 9, 17, 6, 8),
          poly(1, 1, 9, 3, 17, 9, 8, 6),
          limb(2, 2, 14, 14, 0.7, 1.5),
        ),
        { accent: or(rect(0, 0, 4, 4)) },
      );
    /* 轉 45 度的愛心，尖端在左上 */
    case 'heart':
      return at(or(rect(1, 1, 8, 8), ell(9.8, 4.8, 4.2), ell(4.8, 9.8, 4.2)));
    case 'star': {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5 - (3 * Math.PI) / 4;
        const q = i % 2 ? 4.2 : 9;
        return i === 0 ? [1, 1] : [8.4 + Math.cos(a) * q, 8.4 + Math.sin(a) * q];
      });
      return at(poly(...pts.flat()));
    }
    case 'leaf':
      return at(or(blob(1, 1, 9, 1.6, 14, 8, 13, 13, 8, 14, 1.8, 9), limb(12, 12, 17, 17, 1)), {
        detail: or(
          line(3, 3, 13, 13),
          line(7, 7, 11, 6),
          line(7, 7, 6, 11),
          line(10, 10, 13, 9),
          line(10, 10, 9, 13),
        ),
        accent: rect(14, 14, 6, 6),
      });
    case 'bolt':
      return at(poly(1, 1, 12, 6, 9, 9, 16, 12, 11.6, 13, 14, 18, 5, 11.6, 7.6, 10));
    case 'bone':
      return at(
        or(
          limb(3, 3, 13, 13, 1.4),
          ell(2.8, 4.6, 2),
          ell(4.6, 2.8, 2),
          poly(1, 1, 5, 2, 2, 5),
          ell(15, 12, 2.3),
          ell(12, 15, 2.3),
        ),
      );
    case 'candy':
      return at(or(limb(1, 1, 15, 15, 1.1, 2), chain([15, 15, 2], [18, 13, 2], [17, 9, 1.8])), {
        accent: from((x, y) => (x + y) % 8 < 4),
      });
  }
}

/* ---------- 手指 ---------- */
const FINGER = [
  '...##.........',
  '...##.........',
  '...##.........',
  '...##.........',
  '...##o##o.....',
  '...##o##o##o..',
  '##.##o##o##o##',
  '###o########o#',
  '.#############',
  '.#############',
  '..############',
  '..###########.',
  '...##########.',
  '...#########..',
  '....########..',
];
function handShape(id: Symbols['hand']): Shape {
  const base = stamp(1, 1, FINGER);
  const d = stamp(1, 1, FINGER, 'o');
  const hot: Spot = [4, 0];
  const cuff = rect(4, 16, 10, 3);
  switch (id) {
    case 'finger':
      return { m: base, hot, detail: d };
    case 'glove':
      return { m: or(base, cuff), hot, detail: or(d, rect(4, 15, 10, 1)), accent: cuff };
    case 'bone': {
      const joints = or(rect(3, 4, 4, 1), rect(3, 8, 12, 1), rect(6, 4, 1, 1), rect(1, 10, 14, 1));
      return { m: base, hot, detail: or(d, joints) };
    }
    case 'gauntlet':
      return {
        m: or(base, cuff),
        hot,
        detail: or(d, rect(4, 3, 2, 1), rect(4, 6, 2, 1), rect(3, 10, 11, 1), rect(4, 15, 10, 1)),
        accent: or(cuff, rect(7, 11, 4, 3)),
      };
    case 'magic':
      return {
        m: or(
          base,
          cuff,
          stamp(9, 1, ['..#..', '..#..', '##.##', '..#..', '..#..']),
          rect(11, 3, 1, 1),
        ),
        hot,
        detail: d,
        accent: or(cuff, rect(8, 0, 8, 5)),
      };
    case 'paw':
      return {
        m: or(ell(7, 5, 5.2, 4.4), rect(2, 5, 11, 12), ell(7.4, 16, 5.6, 2)),
        hot: [7, 0],
        detail: or(rect(5, 1, 1, 3), rect(9, 1, 1, 3)),
        accent: or(ell(7.4, 8.4, 2.3, 1.7), ell(3.8, 5.6, 1), ell(7.3, 4.6, 1), ell(11, 5.6, 1)),
      };
  }
}

/* ---------- 忙碌：會轉 ---------- */
function drawBusy(p: Pix, s: SymbolStyle, t: number, cx: number, cy: number, radius: number): void {
  /* 半徑不要剛好是整數，圓的四邊才不會多一個尖點 */
  const r = radius - 0.35;
  const a = (t / 16) * Math.PI * 2;
  const ring = (rr = r, w = r * 0.45) => sub(ell(cx, cy, rr), ell(cx, cy, rr - w));
  const at = (k: number, q: number): [number, number] => [
    cx + Math.sin(k) * q,
    cy - Math.cos(k) * q,
  ];
  switch (s.busy) {
    case 'ring': {
      const m = ring();
      finish(p, { m }, s);
      const arc = from((x, y) => {
        const g = (Math.atan2(x - cx, cy - y) - a + Math.PI * 4) % (Math.PI * 2);
        return g < 1.9;
      });
      p.paint(and(m, arc), s.accent);
      return;
    }
    case 'dots':
      for (let i = 0; i < 8; i++) {
        const [x, y] = at((i / 8) * Math.PI * 2, r - 1.2);
        const k = (((Math.floor(t / 2) - i) % 8) + 8) % 8;
        const m = ell(x, y, Math.max(1, r * 0.24));
        p.paint(sub(grow(m), m), s.line).paint(m, k < 3 ? blend(s.accent, s.fill, k / 3) : s.fill);
      }
      return;
    case 'hourglass': {
      const turn = t >= 12;
      const g = turn ? ((t - 12) / 4) * Math.PI : 0;
      const pt = (x: number, y: number) => [
        cx + x * Math.cos(g) - y * Math.sin(g),
        cy + x * Math.sin(g) + y * Math.cos(g),
      ];
      const w = r * 0.72;
      const h = r * 0.95;
      const m = poly(
        ...pt(-w, -h),
        ...pt(w, -h),
        ...pt(w * 0.9, -h * 0.55),
        ...pt(0.9, 0),
        ...pt(w * 0.9, h * 0.55),
        ...pt(w, h),
        ...pt(-w, h),
        ...pt(-w * 0.9, h * 0.55),
        ...pt(-0.9, 0),
        ...pt(-w * 0.9, -h * 0.55),
      );
      finish(p, { m }, s);
      const f = turn ? 1 : t / 12;
      if (!turn)
        p.paint(
          and(
            m,
            from(
              (x, y) =>
                (y < cy - 1 && y > cy - h * 0.8 + f * h * 0.7 && Math.abs(x - cx) < w * 0.7) ||
                (y > cy + h * 0.8 - f * h * 0.6 &&
                  y < cy + h * 0.85 &&
                  Math.abs(x - cx) < w * 0.75) ||
                (Math.round(x - cx) === 0 && y > cy),
            ),
          ),
          s.accent,
        );
      else
        p.paint(
          poly(...pt(-w * 0.7, h * 0.8), ...pt(w * 0.7, h * 0.8), ...pt(0, h * 0.2)),
          s.accent,
        );
      return;
    }
    case 'clock': {
      finish(p, { m: ell(cx, cy, r) }, s);
      p.paint(ell(cx, cy, r - 2), blend(s.line, '#ffffff', 0.4))
        .paint(line(cx, cy, ...at(a, r - 3)), s.fill)
        .paint(line(cx, cy, ...at(a / 12 + 1, r * 0.4)), s.accent);
      return;
    }
    case 'd20': {
      const w = a / 6;
      const pts = Array.from({ length: 6 }, (_, i) => at(w * 1 + (i * Math.PI) / 3, r + 0.4));
      const tri = [0, 2, 4].map((i) => at(w + (i * Math.PI) / 3, r * 0.62));
      const m = poly(...pts.flat());
      finish(p, { m }, s);
      p.paint(poly(...tri.flat()), s.accent);
      for (let i = 0; i < 3; i++) {
        const [x, y] = tri[i]!;
        const [u, v] = tri[(i + 1) % 3]!;
        p.paint(and(m, or(line(x, y, u, v), line(x, y, ...pts[i * 2]!))), s.line);
      }
      return;
    }
    case 'moon': {
      finish(p, { m: ell(cx, cy, r) }, s);
      const f = t / 16;
      const lit = from((x, y) => {
        const h = Math.sqrt(Math.max(0, (r - 0.6) ** 2 - (y - cy) ** 2));
        const e = Math.cos(f * Math.PI * 2) * h;
        const u = x - cx;
        return Math.abs(u) <= h && (f < 0.5 ? u > e : u < -e);
      });
      p.paint(lit, s.accent);
      return;
    }
    case 'circle': {
      const m = ring(r, 1.6);
      finish(p, { m }, s);
      const v = [0, 1, 2, 3, 4].map((i) => at(a / 5 + (i * 4 * Math.PI) / 5, r - 1.4));
      for (let i = 0; i < 5; i++)
        p.paint(line(...v[i]!, ...v[(i + 1) % 5]!), t % 4 < 2 ? s.accent : lightOf(s.accent, 0.4));
      return;
    }
    case 'gear': {
      const teeth = or(
        ...Array.from({ length: 8 }, (_, i) =>
          ell(...at(a / 8 + (i * Math.PI) / 4, r - 0.8), r * 0.22),
        ),
      );
      const m = sub(or(ell(cx, cy, r * 0.76), teeth), ell(cx, cy, r * 0.3));
      finish(p, { m, accent: ring(r * 0.52, r * 0.24) }, s);
      return;
    }
    case 'flower': {
      const m = or(
        ...Array.from({ length: 5 }, (_, i) =>
          ell(...at(a / 5 + (i * Math.PI * 2) / 5, r * 0.58), r * 0.42),
        ),
      );
      finish(p, { m, accent: ell(cx, cy, r * 0.32) }, s);
    }
  }
}

/* ---------- 其他的符號 ---------- */
const ASK = [
  '.####.',
  '######',
  '##..##',
  '....##',
  '...##.',
  '..##..',
  '..##..',
  '......',
  '..##..',
  '..##..',
];
const ASK_BIG = [
  '..#####..',
  '.#######.',
  '###...###',
  '###...###',
  '......###',
  '.....###.',
  '....###..',
  '...###...',
  '...###...',
  '.........',
  '...###...',
  '...###...',
];
const PIN = (x: number, y: number, r: number) =>
  sub(
    or(ell(x, y, r), poly(x - r * 0.9, y + r * 0.4, x + r * 0.9, y + r * 0.4, x, y + r * 2.1)),
    ell(x, y, r * 0.36),
  );
const PERSON = (x: number, y: number, k: number) =>
  or(
    ell(x, y, 2.6 * k),
    poly(
      x - 1.4 * k,
      y + 3 * k,
      x + 1.4 * k,
      y + 3 * k,
      x + 4 * k,
      y + 11 * k,
      x - 4 * k,
      y + 11 * k,
    ),
  );

/** 縮放箭頭：朝 dir（0 上、1 右上…順時針 45 度一格），離中心 d */
function sizer(id: Symbols['sizer'], dir: number, d: number): Mask {
  const a = (dir * Math.PI) / 4;
  const at = (...p: number[]) => {
    const out: number[] = [];
    for (let i = 0; i < p.length; i += 2) {
      const x = p[i]!;
      const y = p[i + 1]! - d;
      out.push(31.5 + x * Math.cos(a) - y * Math.sin(a), 31.5 + x * Math.sin(a) + y * Math.cos(a));
    }
    return out;
  };
  switch (id) {
    case 'chevron':
      return poly(...at(0, -6, 7.4, 1.4, 4, 4.8, 0, 1, -4, 4.8, -7.4, 1.4));
    case 'triangle':
      return poly(...at(0, -6, 7, 3.4, -7, 3.4));
    case 'double':
      return or(
        poly(...at(0, -7, 6, -1, 4, 1, 0, -3, -4, 1, -6, -1)),
        poly(...at(0, -1, 6, 5, 4, 7, 0, 3, -4, 7, -6, 5)),
      );
    case 'arrow':
      return poly(...at(0, -7, 6.4, -0.6, 2, -0.6, 2, 6, -2, 6, -2, -0.6, -6.4, -0.6));
    case 'spike':
      return poly(...at(0, -8, 3.6, 1, 6.4, 4, 0, 2, -6.4, 4, -3.6, 1));
  }
}
const DIRS: Partial<Record<Role, readonly number[]>> = {
  ns: [0, 4],
  we: [2, 6],
  nwse: [7, 3],
  nesw: [1, 5],
  move: [0, 2, 4, 6],
};

/** 畫一個符號，回傳熱點（64 × 64 的座標） */
export function drawSymbol(p: Pix, role: Role, s: SymbolStyle, t: number, hasMascot = true): Spot {
  const dirs = DIRS[role];
  if (dirs) {
    const pulse = [0, 0, 1, 2, 3, 3, 2, 1, 0, 0, 1, 2, 3, 3, 2, 1][t % 16]!;
    const d = (hasMascot ? 17 : 10) + pulse + (role === 'nwse' || role === 'nesw' ? 1 : 0);
    for (const k of dirs) finish(p, { m: sizer(s.sizer, k, d) }, s);
    return [31, 31];
  }
  const put = (q: Shape): Spot => {
    finish(p, q, s);
    return q.hot;
  };
  const arrow = () => put(arrowShape(s.arrow));
  const hand = () => put(handShape(s.hand));
  switch (role) {
    case 'arrow':
      return arrow();
    case 'help': {
      if (!s.badge) return put({ m: stamp(2, 1, ASK_BIG), hot: [1, 1] });
      const hot = arrow();
      const q = stamp(13, 8, ASK);
      p.paint(sub(grow(q, true), q), s.line).paint(q, s.accent);
      return hot;
    }
    case 'working': {
      if (!s.badge) {
        drawBusy(p, s, t, 8, 8, 7);
        return [0, 0];
      }
      const hot = arrow();
      drawBusy(p, s, t, 15.5, 14, 4.6);
      return hot;
    }
    case 'busy':
      drawBusy(p, s, t, 9, 9, 8);
      return [9, 9];
    case 'cross': {
      const m = or(rect(7, 1, 3, 15), rect(1, 7, 15, 3));
      finish(p, { m, detail: rect(8, 8, 1, 1), accent: rect(7, 7, 3, 3) }, s);
      return [8, 8];
    }
    case 'text': {
      const shapes = {
        beam: or(rect(2, 1, 9, 3), rect(5, 1, 3, 17), rect(2, 15, 9, 3)),
        plain: or(
          rect(3, 1, 3, 1),
          rect(7, 1, 3, 1),
          rect(6, 2, 1, 15),
          rect(3, 17, 3, 1),
          rect(7, 17, 3, 1),
        ),
        bold: or(rect(1, 1, 11, 4), rect(4, 1, 5, 17), rect(1, 14, 11, 4)),
        quill: or(rect(3, 16, 7, 2), rect(6, 6, 1, 12), blob(6, 11, 4, 6, 7, 1, 12, 1, 10, 7)),
      };
      return put({
        m: shapes[s.text],
        hot: [6, 9],
        ...(s.text === 'quill' ? { accent: rect(3, 16, 8, 2), detail: line(7, 10, 10, 4) } : {}),
      });
    }
    case 'pen': {
      const tip = from(
        (x, y) => x + y >= 2 && x + y <= 12 && Math.abs(x - y) <= (x + y - 2) * 0.45,
      );
      const m = or(tip, limb(5, 5, 14, 14, 2));
      return put({
        m,
        hot: [1, 1],
        accent: or(rect(0, 0, 3, 3), limb(13.4, 13.4, 16, 16, 2.4)),
        detail: line(12, 14, 14, 12),
      });
    }
    case 'no': {
      const m = or(sub(ell(9, 9, 7.7), ell(9, 9, 4.7)), and(ell(9, 9, 7), limb(3, 15, 15, 3, 1.5)));
      put({ m, hot: [9, 9] });
      p.paint(
        sub(and(ell(9, 9, 4.7), grow(limb(3, 15, 15, 3, 1.5))), limb(3, 15, 15, 3, 1.5)),
        s.line,
      );
      return [9, 9];
    }
    case 'up':
      return put({ m: or(poly(8, 1, 14.6, 8, 1.4, 8), rect(6, 7, 5, 11)), hot: [8, 0] });
    case 'hand':
      return hand();
    case 'pin': {
      if (!s.badge) return put({ m: PIN(7, 7, 6), hot: [7, 19], accent: ell(7, 7, 4) });
      const hot = hand();
      const q = PIN(17, 10, 3.6);
      p.paint(sub(grow(q, true), q), s.line).paint(q, s.accent);
      return hot;
    }
    case 'person': {
      if (!s.badge) return put({ m: PERSON(8, 4, 1.25), hot: [8, 1] });
      const hot = hand();
      const q = PERSON(17, 8, 0.86);
      p.paint(sub(grow(q, true), q), s.line).paint(q, s.accent);
      return hot;
    }
  }
  return [0, 0];
}
export const symbolIds = (k: SymbolKey) => SYMBOL_LISTS[k] as readonly string[];

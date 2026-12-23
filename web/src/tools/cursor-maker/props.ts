/** 小人拿的東西。身體前面的以 (38, 51) 為中心；舉在旁邊的握在 (26, 45)，往上長 */
import type { Colors, PropId } from './parts';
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
  lineOf,
  type Mask,
  or,
  type Pix,
  poly,
  rect,
  shadeOf,
  sub,
} from './pix';

const STEEL = '#cdd6ea';
const WOOD = '#9a6338';
const PAPER = '#fff8e8';
const PAPER_LINE = '#6a5d66';
const GOLD = '#f2bd4a';
const heart = (x: number, y: number, s: number): Mask =>
  or(
    ell(x - s * 0.5, y - s * 0.3, s * 0.62),
    ell(x + s * 0.5, y - s * 0.3, s * 0.62),
    poly(x - s * 1.08, y, x + s * 1.08, y, x, y + s * 1.2),
  );
const star = (x: number, y: number, r: number, k = 0.45, n = 5): Mask =>
  poly(
    ...Array.from({ length: n * 2 }, (_, i) => {
      const a = (i * Math.PI) / n - Math.PI / 2;
      const q = i % 2 ? r * k : r;
      return [x + Math.cos(a) * q, y + Math.sin(a) * q];
    }).flat(),
  );

/** 兩手離中線多遠（寬的東西握在兩邊），沒列的用 5 */
export const GRIP: Partial<Record<PropId, number>> = {
  paper: 8.6,
  book: 10.6,
  grimoire: 10.6,
  news: 13,
  map: 12,
  tablet: 9.4,
  laptop: 9,
  letter: 9.4,
  clipboard: 8.6,
  cake: 9,
  gift: 8.6,
  pumpkin: 9,
  shield: 7.6,
  bento: 10,
  pillow: 10,
  skull: 7,
  box: 10,
  gamepad: 10,
  d20: 7.6,
  d6: 7.6,
  heart: 7,
  ball: 6.6,
  mug: 6.4,
  puzzle: 7.6,
  mirror: 6,
  'sign-ask': 10,
  'sign-stop': 10,
  'sign-ok': 10,
  'sign-wait': 10,
  cards: 8,
};
/** t：0～15 的格數（反光、火光、指針會動） */
export function drawProp(p: Pix, prop: PropId, c: Colors, t: number): void {
  const k = c.item;
  const a = c.accent;
  const o = { shade: 2, light: 1 };
  const flat = { shade: 1 };
  const paper = { line: PAPER_LINE, shade: 1, shadeColor: '#e3d4bd' };
  /* 字：幾條短線 */
  const lines = (m: Mask, color = '#b9a999') =>
    p.paint(
      and(
        m,
        from((x, y) => y % 2 === 0 && (x + y) % 7 !== 0),
      ),
      color,
    );
  const inner = (m: Mask) => sub(m, grow(from((x, y) => !m[y * 64 + x])));
  switch (prop) {
    case 'none':
      return;
    case 'paper': {
      const m = poly(29, 46, 46, 46, 47.4, 57, 30.4, 57);
      p.part(m, PAPER, paper);
      lines(inner(m));
      return;
    }
    case 'book':
    case 'grimoire': {
      const big = prop === 'grimoire';
      const cover = big ? blend(k, '#2b1f4d', 0.35) : k;
      p.part(poly(27, 46, 38, 48, 49.6, 46, 49.6, 57, 38, 59, 27, 57), cover, { shade: 1 });
      p.paint(
        or(
          poly(28, 45, 37.6, 47, 37.6, 48, 28, 46.4),
          poly(48.6, 45, 38.6, 47, 38.6, 48, 48.6, 46.4),
        ),
        '#fffdf4',
      );
      p.paint(rect(38, 48, 1, 11), lineOf(cover));
      p.paint(
        big
          ? or(sub(ell(33, 52, 3), ell(33, 52, 1.9)), sub(ell(44, 52, 3), ell(44, 52, 1.9)))
          : or(rect(31, 51, 5, 1), rect(42, 51, 5, 1), rect(42, 53, 3, 1)),
        big ? GOLD : lightOf(cover, 0.6),
      );
      if (big && t % 8 < 4)
        p.paint(or(rect(31, 41, 1, 1), rect(45, 40, 1, 1), rect(38, 42, 1, 1)), GOLD);
      if (big && t % 8 >= 4)
        p.paint(or(rect(33, 39, 1, 1), rect(43, 42, 1, 1), rect(39, 40, 1, 1)), GOLD);
      return;
    }
    case 'news': {
      const m = poly(23.6, 44, 38, 45.6, 52.6, 44, 52.6, 58, 38, 59.4, 23.6, 58);
      p.part(m, '#ece8df', paper);
      p.paint(or(rect(26, 47, 10, 2), rect(41, 47, 9, 1)), '#4b4552').paint(
        or(rect(26, 51, 5, 4)),
        '#a9a3a8',
      );
      lines(or(rect(32, 51, 5, 6), rect(41, 50, 9, 7), rect(26, 56, 5, 2)), '#a59d9d');
      p.paint(rect(38, 46, 1, 13), '#b8ae9f');
      return;
    }
    case 'map': {
      const m = poly(
        25,
        46,
        31,
        44.4,
        38,
        46.4,
        45,
        44.4,
        51.6,
        46,
        51.6,
        57.4,
        45,
        56,
        38,
        58,
        31,
        56,
        25,
        57.6,
      );
      p.part(m, '#ecd3a0', { ...paper, shadeColor: '#cfae74' });
      p.paint(or(rect(31, 45, 1, 11), rect(45, 45, 1, 11)), '#cfae74').paint(
        rect(38, 47, 1, 11),
        '#cfae74',
      );
      p.paint(
        from(
          (x, y) =>
            (x + y) % 3 !== 0 && Math.abs(y - (54 - (x - 27) * 0.3)) < 0.6 && x > 27 && x < 44,
        ),
        '#8c5a35',
      );
      p.paint(or(line(45, 47, 48, 50), line(48, 47, 45, 50)), '#d0405a');
      return;
    }
    case 'tablet':
    case 'gamepad':
    case 'mirror': {
      if (prop === 'gamepad') {
        p.part(
          blob(28, 48, 38, 47, 48.6, 48, 51, 55, 47, 57, 43, 54, 33.6, 54, 30, 57, 26, 55),
          k,
          o,
        );
        p.paint(or(rect(30, 50, 3, 1), rect(31, 49, 1, 3)), lineOf(k))
          .paint(or(rect(44, 49, 1, 1), rect(46, 51, 1, 1)), a)
          .paint(or(rect(37, 50, 1, 1), rect(39, 50, 1, 1)), '#ffffff');
        return;
      }
      if (prop === 'mirror') {
        p.part(limb(38, 54, 38, 60, 1.2), GOLD, flat);
        p.part(ell(38, 50, 6.6), GOLD, flat)
          .paint(ell(38, 50, 4.8), '#bfe6f5')
          .paint(or(line(35, 51, 38, 47), line(37, 52, 40, 48)), '#ffffff');
        return;
      }
      p.part(rect(29, 46, 18, 12), '#2c2a38', { light: 1 }).paint(
        rect(31, 48, 14, 8),
        blend(a, '#9fe0ff', 0.75),
      );
      p.paint(or(rect(32, 49, 6, 1), rect(32, 51, 9, 1), rect(32, 53, 4, 1)), '#ffffff');
      return;
    }
    case 'laptop':
      p.part(poly(28, 45, 48.6, 45, 47.4, 56, 29.4, 56), '#b9c0d3', { light: 1, shade: 1 });
      p.part(poly(26, 56, 50.6, 56, 52, 59, 25, 59), '#dfe4f0', { shade: 1 });
      p.paint(star(38.4, 50.6, 2.6), a);
      return;
    case 'letter':
      p.part(rect(29, 46, 19, 11), PAPER, paper);
      p.paint(
        or(line(29, 46, 38, 52), line(47, 46, 39, 52), line(29, 56, 34, 51), line(47, 56, 42, 51)),
        '#c9b79f',
      );
      p.part(ell(38.5, 52, 1.9), a, flat);
      return;
    case 'clipboard': {
      p.part(rect(29, 45, 17, 14), WOOD, flat).paint(rect(31, 47, 13, 11), PAPER);
      p.part(rect(35, 44, 5, 2), STEEL, { shade: 0 });
      p.paint(or(...[49, 52, 55].map((y) => or(rect(32, y, 2, 1), rect(36, y, 6, 1)))), '#9b8f98');
      p.paint(line(32, 52, 33, 53, 35, 50), a);
      return;
    }
    case 'cards':
      for (const [d, x] of [
        [-26, 31],
        [0, 38],
        [26, 45],
      ] as const) {
        const cs = Math.cos((d * Math.PI) / 180);
        const sn = Math.sin((d * Math.PI) / 180);
        const at = (u: number, v: number) => [
          x + u * cs - v * sn,
          51 + Math.abs(d) * 0.05 + u * sn + v * cs,
        ];
        p.part(
          poly(...at(-3.4, -6), ...at(3.4, -6), ...at(3.4, 5), ...at(-3.4, 5)),
          d ? k : PAPER,
          { shade: 0 },
        );
        if (!d) p.part(star(38, 50, 2.6), GOLD, { line: '', shade: 0 });
        else
          p.paint(poly(...at(0, -3), ...at(1.8, 0), ...at(0, 3), ...at(-1.8, 0)), lightOf(k, 0.6));
      }
      return;
    case 'ball': {
      p.part(blob(32, 58, 38, 55.6, 45, 58, 44, 61, 33, 61), '#6b4a86', flat);
      p.part(ell(38.5, 51, 6.8), blend(a, '#cfe3ff', 0.62), { ...o, shade: 3 });
      p.paint(or(rect(35, 47, 2, 2), rect(34, 49, 1, 1)), '#ffffff');
      p.paint(star(39 + ((t >> 2) % 2), 52, 2, 0.35, 4), '#ffffff');
      return;
    }
    case 'd20': {
      const m = poly(38.5, 43, 46.4, 47.4, 46.4, 56, 38.5, 60, 30.6, 56, 30.6, 47.4);
      p.part(m, k, { shade: 0 });
      p.paint(and(m, poly(38.5, 43, 46.4, 47.4, 44, 55, 33, 55, 30.6, 47.4)), lightOf(k, 0.2));
      p.paint(poly(38.5, 46, 44, 55, 33, 55), lightOf(k, 0.42));
      p.paint(
        and(
          m,
          or(
            line(38, 46, 33, 55, 44, 55, 39, 46),
            line(38, 43, 38, 46),
            line(31, 48, 38, 46, 46, 48),
            line(31, 56, 33, 55, 38, 60, 44, 55, 46, 56),
          ),
        ),
        lineOf(k),
      );
      p.sprite(36, 50, ['WW.WW', '.W.W.', 'W..W.', 'WW.WW'], { W: lineOf(k) });
      return;
    }
    case 'd6': {
      p.part(poly(38.5, 44, 46.6, 47.6, 46.6, 56.4, 38.5, 60, 30.4, 56.4, 30.4, 47.6), k, {
        shade: 0,
      });
      p.paint(poly(38.5, 44, 46.6, 47.6, 38.5, 51.4, 30.4, 47.6), lightOf(k, 0.4)).paint(
        poly(39, 51.6, 46.7, 48, 46.7, 57, 39, 60.4),
        shadeOf(k, 0.3),
      );
      p.paint(
        or(
          rect(37, 47, 3, 1),
          rect(33, 50, 1, 2),
          rect(36, 56, 1, 2),
          rect(41, 55, 1, 2),
          rect(44, 52, 1, 2),
          rect(41, 52, 1, 1),
          rect(44, 55, 1, 1),
        ),
        '#ffffff',
      );
      return;
    }
    case 'heart':
      p.part(heart(38.5, 50.6 + (t % 8 < 2 ? 0.4 : 0), t % 8 < 2 ? 7.4 : 6.8), '#ff5f86', {
        ...o,
        shade: 2,
      }).paint(rect(33, 47, 2, 2), '#ffffff');
      return;
    case 'cake':
      p.part(rect(29, 50, 19, 8), '#fff1dc', {
        line: PAPER_LINE,
        shade: 1,
        shadeColor: '#e9cfae',
      }).paint(rect(29, 53, 19, 2), '#ff9fb6');
      p.part(
        blob(
          28.6,
          49,
          38,
          47.4,
          48,
          49,
          48,
          51.6,
          44,
          51,
          41,
          53,
          38,
          51,
          34,
          53,
          31,
          51,
          28.6,
          51.6,
        ),
        '#ffffff',
        { line: PAPER_LINE, shade: 0 },
      );
      p.part(ell(38.5, 46, 2), '#ef4b5f', { shade: 0 }).paint(rect(38, 45, 1, 1), '#ffffff');
      return;
    case 'gift':
      p.part(rect(30, 49, 17, 10), k, o).part(rect(29, 47, 19, 3), k, { shade: 1 });
      p.paint(rect(37, 47, 3, 12), a).part(
        or(ell(35.4, 45, 2.4, 1.8), ell(41.6, 45, 2.4, 1.8)),
        a,
        flat,
      );
      return;
    case 'teddy':
    case 'kitty': {
      const f = prop === 'teddy' ? '#b98352' : '#f2ede6';
      const ears =
        prop === 'teddy'
          ? or(ell(34, 45.4, 2.2), ell(43, 45.4, 2.2))
          : or(poly(33, 48, 33, 42.6, 37.6, 46), poly(44, 48, 44, 42.6, 39.6, 46));
      p.part(or(ell(38.5, 56, 5.6, 4.4), ell(33.6, 55, 1.9), ell(43.4, 55, 1.9)), f, { shade: 1 });
      p.part(ears, f, flat);
      p.part(ell(38.5, 49, 5.6, 4.8), f, { shade: 1, light: 1 });
      p.paint(or(rect(36, 48, 1, 2), rect(41, 48, 1, 2)), '#2c1d22').paint(
        rect(38, 50, 2, 1),
        prop === 'teddy' ? '#2c1d22' : '#ff8fa3',
      );
      if (prop === 'kitty')
        p.paint(or(rect(33, 50, 2, 1), rect(43, 50, 2, 1)), '#b9aeb4').paint(rect(36, 53, 6, 1), a);
      return;
    }
    case 'pumpkin': {
      const m = or(ell(33.6, 52, 5, 5.6), ell(43.4, 52, 5, 5.6), ell(38.5, 52, 6, 6.2));
      p.part(limb(38.5, 46, 40.4, 43, 1.1), '#5f8a3c', { shade: 0 }).part(m, '#f08a2c', o);
      p.paint(
        or(
          poly(32.6, 52, 35, 48.6, 37, 52),
          poly(40, 52, 42, 48.6, 44.4, 52),
          from(
            (x, y) =>
              y > 53 &&
              y < 57 &&
              Math.abs(x - 38.5) < 6 - (y - 54) * 1.4 &&
              !(y === 54 && x % 3 === 0),
          ),
        ),
        t % 8 < 5 ? '#ffe27a' : '#ffc64a',
      );
      return;
    }
    case 'shield': {
      const m = blob(30, 45, 38.5, 43.4, 47, 45, 46.4, 53, 38.5, 60.6, 30.6, 53);
      p.part(m, STEEL, { shade: 1, light: 1 });
      const n = inner(inner(m));
      p.paint(n, k).paint(and(n, or(rect(38, 40, 2, 24), rect(28, 49, 22, 2))), lightOf(k, 0.6));
      return;
    }
    case 'mug':
      p.part(sub(ell(45.6, 52, 3.4), ell(45.6, 52, 1.6)), k, { shade: 0 }).part(
        poly(32, 47, 45, 47, 44.2, 58, 33, 58),
        k,
        o,
      );
      p.paint(rect(33, 47, 12, 1), '#6a3d28').paint(heart(38.4, 52, 2), lightOf(k, 0.7));
      p.paint(
        t % 8 < 4
          ? or(line(35, 45, 36, 43, 35, 41), line(40, 45, 41, 43, 40, 41))
          : or(line(36, 45, 35, 43, 36, 41), line(41, 45, 40, 43, 41, 41)),
        '#ffffff',
        190,
      );
      return;
    case 'bento':
      p.part(rect(28, 48, 21, 10), '#a5392f', o)
        .paint(rect(30, 49, 8, 6), '#fffdf6')
        .paint(rect(39, 49, 8, 6), '#7ba24a');
      p.paint(ell(34, 52, 1.3), '#e0404f')
        .paint(or(rect(40, 50, 3, 2), rect(44, 52, 2, 2)), '#ffcf4a')
        .paint(rect(41, 53, 2, 1), '#ff8a5a');
      return;
    case 'pillow':
      p.part(blob(27, 45, 38, 47, 50, 45, 48.6, 52, 50, 59, 38, 57.4, 27, 59, 28.6, 52), k, o);
      p.paint(
        from((x, y) => x > 29 && x < 48 && y > 47 && y < 57 && (x + y * 3) % 10 === 0),
        lightOf(k, 0.7),
      );
      return;
    case 'skull':
      p.part(or(ell(38.5, 50, 6.6, 6), rect(35, 54, 8, 4)), '#fff5e4', {
        line: PAPER_LINE,
        shade: 1,
        shadeColor: '#dcc9b2',
      });
      p.paint(
        or(
          ell(36, 51, 1.8),
          ell(41.2, 51, 1.8),
          rect(38, 53, 1, 1),
          rect(37, 56, 1, 2),
          rect(40, 56, 1, 2),
        ),
        '#3a2a38',
      );
      return;
    case 'sign-ask':
    case 'sign-stop':
    case 'sign-ok':
    case 'sign-wait': {
      p.part(rect(37, 54, 3, 8), WOOD, flat);
      const face = prop === 'sign-stop' ? '#e2445a' : PAPER;
      p.part(rect(28, 43, 21, 12), face, prop === 'sign-stop' ? { shade: 1 } : paper);
      const rows = {
        'sign-ask': ['.RRR.', 'R...R', '...R.', '..R..', '.....', '..R..'],
        'sign-stop': ['W...W', '.W.W.', '..W..', '..W..', '.W.W.', 'W...W'],
        'sign-ok': ['....R', '....R', '...R.', 'R..R.', '.RR..', '.R...'],
        'sign-wait': ['', '', 'R.R.R', '', '', ''],
      }[prop];
      p.sprite(36, 46, rows, { R: a, W: '#ffffff' });
      return;
    }
    case 'box':
      p.part(poly(28, 49, 38.5, 46, 49, 49, 49, 58, 38.5, 61, 28, 58), '#c99a62', { shade: 1 });
      p.paint(poly(28, 49, 38.5, 46, 49, 49, 38.5, 52), '#e2bb85')
        .paint(line(38, 52, 38, 60), '#8c6237')
        .paint(rect(41, 53, 4, 1), '#8c6237');
      return;
    case 'puzzle':
      p.part(
        sub(or(rect(31, 47, 13, 12), ell(38, 45.4, 2.4), ell(45.6, 53, 2.4)), ell(31, 53, 2.2)),
        k,
        o,
      );
      return;

    /* ---------- 舉在旁邊的 ---------- */
    case 'lens': {
      p.part(limb(25.6, 45, 28.4, 51, 1.6), WOOD, flat);
      const g = ell(21, 35.6, 7);
      p.part(grow(g), a, { shade: 0 }).paint(g, '#cfeaf7', 255);
      p.paint(and(g, ell(23, 38, 6)), '#a9cfe4').paint(
        or(rect(17, 32, 2, 3), rect(19, 31, 2, 1)),
        '#ffffff',
      );
      const s = t - 4;
      if (s >= 0 && s < 6)
        p.paint(
          and(g, or(line(8 + s * 3, 44, 18 + s * 3, 26), line(9 + s * 3, 44, 19 + s * 3, 26))),
          '#ffffff',
        );
      if (s === 6 || s === 7) p.paint(star(26, 30, s === 6 ? 4 : 2.6, 0.2, 4), '#ffffff');
      return;
    }
    case 'pencil':
      p.part(limb(19.4, 32, 28.4, 49, 1.7), GOLD, flat);
      p.paint(poly(16, 26, 21.6, 31, 18, 33.6), '#ffe6c2')
        .paint(or(rect(16, 26, 2, 2), rect(17, 28, 1, 1)), '#33272e')
        .paint(limb(27.6, 47.6, 28.6, 49.4, 1.7), '#ff8d9e');
      return;
    case 'quill':
      p.part(blob(26, 42, 21, 38, 16, 27, 15, 20, 21, 24, 26, 33, 28, 41), '#ffffff', {
        line: '#6b6480',
        shade: 2,
        shadeColor: '#cdd2ea',
      });
      p.paint(line(16, 22, 22, 32, 27, 43, 29, 49), blend(k, '#2b1f4d', 0.3)).paint(
        or(line(18, 30, 21, 31), line(23, 28, 23, 32), line(21, 37, 24, 37)),
        '#a9aecb',
      );
      return;
    case 'sword':
    case 'dagger': {
      const long = prop === 'sword';
      p.part(
        long
          ? poly(24.6, 42, 14, 24, 13.4, 19, 17.6, 22, 28, 40)
          : poly(24.6, 42, 18, 32, 17.4, 28, 21, 30, 28, 40),
        STEEL,
        { shade: 1, light: 1 },
      );
      p.paint(long ? line(16, 23, 25, 39) : line(20, 32, 25, 39), '#ffffff');
      p.part(limb(22, 44.4, 30, 39.4, 1.1), GOLD, { shade: 0 })
        .part(limb(27, 44, 29, 48.4, 1.1), blend(k, '#2b1f4d', 0.3), { shade: 0 })
        .part(ell(29.6, 50, 1.4), a, { shade: 0 });
      if (t === 5 || t === 6) p.paint(star(long ? 16 : 20, long ? 23 : 32, 3.6, 0.2, 4), '#ffffff');
      return;
    }
    case 'wand':
      p.part(limb(20, 30, 28, 48, 0.8, 1.2), WOOD, { shade: 0 });
      p.paint(star(19, 28, t % 4 < 2 ? 5 : 3.6, 0.22, 4), t % 8 < 4 ? '#fff2a8' : '#ffffff');
      p.paint(
        t % 8 < 4
          ? or(rect(13, 32, 1, 1), rect(24, 25, 1, 1), rect(15, 24, 1, 1))
          : or(rect(14, 29, 1, 1), rect(23, 22, 1, 1), rect(12, 26, 1, 1)),
        a,
      );
      return;
    case 'star-wand':
      p.part(limb(21, 34, 28, 50, 1), '#ffffff', { line: lineOf(a), shade: 0 });
      p.part(or(poly(20.6, 37, 14, 40, 17, 33), poly(22, 36, 29, 35, 25, 41)), a, flat);
      p.part(star(19.6, 29, 7.4, 0.5), GOLD, o).paint(rect(17, 27, 2, 2), '#ffffff');
      if (t % 8 < 4) p.paint(star(27, 23, 2.6, 0.2, 4), '#ffffff');
      return;
    case 'staff':
      p.part(limb(20.4, 29, 28.4, 60, 1.1), WOOD, flat);
      p.part(sub(ell(19, 26, 6), ell(20.6, 25, 3.8)), WOOD, flat);
      p.part(ell(20.4, 25.4, 3), a, { shade: 1 }).paint(rect(19, 24, 1, 1), '#ffffff');
      if (t % 8 < 4)
        p.paint(or(rect(20, 18, 1, 2), rect(26, 24, 2, 1), rect(13, 22, 1, 1)), lightOf(a, 0.7));
      return;
    case 'scythe':
      p.part(limb(19, 27, 29, 61, 1), WOOD, flat);
      p.part(sub(ell(17, 37, 15, 13), ell(18.6, 42, 16, 14.6), rect(20, 0, 44, 64)), STEEL, {
        shade: 1,
        light: 1,
      });
      return;
    case 'axe':
      p.part(limb(20, 28, 28.6, 56, 1.2), WOOD, flat);
      p.part(blob(21, 30, 15, 26, 11, 33, 15, 41, 23, 38), STEEL, { shade: 1, light: 1 });
      return;
    case 'hammer':
      p.part(limb(21, 34, 28, 52, 1.2), WOOD, flat);
      p.part(poly(11.6, 34, 24.6, 26.6, 28, 32.6, 15, 40), k, o);
      return;
    case 'gun':
      p.part(
        or(poly(10, 38, 29, 38, 29, 42.6, 10, 42.6), poly(23, 42, 29, 42, 31, 50, 26, 50)),
        '#4b4a5c',
        { light: 1 },
      );
      p.paint(rect(11, 40, 12, 1), '#8a8aa3').part(
        poly(24.6, 43.6, 28.4, 43.6, 30, 49, 27, 49),
        WOOD,
        { line: '', shade: 0 },
      );
      return;
    case 'bow':
      p.part(sub(ell(29, 40, 15, 17), ell(31.6, 40, 15, 16.4), rect(30, 0, 34, 64)), WOOD, flat);
      p.paint(line(27, 24, 27, 56), '#fff6e0')
        .paint(line(10, 40, 30, 40), '#c9b79f')
        .part(poly(7, 40, 12, 37.6, 12, 42.4), STEEL, { shade: 0 });
      return;
    case 'key':
      p.part(
        or(limb(24, 38, 28, 50, 1), limb(27, 47, 23.6, 48.4, 0.8), limb(28, 50, 24.6, 51.4, 0.8)),
        GOLD,
        { shade: 0 },
      );
      p.part(sub(ell(22, 33, 5), ell(22, 33, 2)), GOLD, { shade: 1, light: 1 });
      return;
    case 'phone':
      p.part(poly(19.4, 33, 27, 31.4, 30, 46, 22.4, 47.6), '#33313f', { light: 0 }).paint(
        poly(20.6, 35, 26.6, 33.6, 28.6, 43.6, 22.6, 45),
        t % 8 < 4 ? '#bfeaff' : '#a4dcf7',
      );
      p.paint(or(rect(22, 37, 3, 1), rect(23, 40, 3, 1)), '#ffffff');
      return;
    case 'torch':
    case 'candle': {
      if (prop === 'torch')
        p.part(poly(23.4, 38, 29.4, 36.6, 29.4, 54, 27, 54), WOOD, flat).part(
          rect(23, 36, 7, 3),
          '#6b4a3a',
          { shade: 0 },
        );
      else {
        p.part(blob(19, 46, 26, 45, 33, 46, 31, 49, 21, 49), GOLD, flat);
        p.part(rect(23, 37, 6, 9), '#fff6e4', {
          line: PAPER_LINE,
          shade: 1,
          shadeColor: '#e4d2bd',
        }).paint(or(rect(24, 38, 1, 3), rect(27, 38, 1, 2)), '#ffffff');
      }
      const big = prop === 'torch' ? 1.5 : 1;
      const x = 26 + ((t >> 1) % 2 ? 0.6 : -0.4);
      p.paint(
        blob(26 - 2.6 * big, 34.6, x, 34 - 7 * big, 26 + 2.6 * big, 34.6, 26, 37),
        '#ff8f3a',
      ).paint(blob(26 - 1.3 * big, 35, x, 35 - 3.6 * big, 26 + 1.3 * big, 35, 26, 36.6), '#ffe27a');
      return;
    }
    case 'lantern':
      p.paint(line(26, 45, 23, 37, 20, 37), WOOD);
      p.paint(ell(20, 45, t % 8 < 4 ? 9.4 : 8.6), '#ffd978', 60);
      p.part(rect(17, 40, 7, 9), '#ffdf80', { line: '#4a3f4a', shade: 0 }).paint(
        rect(19, 43, 3, 5),
        t % 4 < 2 ? '#fff7cf' : '#ffb84f',
      );
      p.part(or(rect(16, 38, 9, 2), rect(16, 49, 9, 2)), '#5a4d5a', { shade: 0 });
      return;
    case 'umbrella': {
      p.part(limb(24, 24, 27, 50, 0.7), WOOD, { shade: 0 });
      const m = and(ell(23, 30, 14.6, 13), rect(0, 0, 64, 30));
      p.part(sub(m, ell(13, 31, 4.4, 3), ell(23, 31, 4.4, 3), ell(33, 31, 4.4, 3)), k, o);
      p.paint(and(m, or(line(23, 17, 18, 28), line(23, 17, 28, 28))), shadeOf(k, 0.4));
      return;
    }
    case 'flag':
    case 'white-flag': {
      const f = prop === 'flag' ? k : '#ffffff';
      p.part(limb(21, 24, 27.6, 58, 0.9), WOOD, { shade: 0 });
      const w = t % 8 < 4 ? 1 : -1;
      p.part(
        poly(20, 24, 14, 24 + w, 9, 26, 4, 25 - w, 6, 36 - w, 11, 37, 16, 35 + w, 22.6, 36),
        f,
        {
          shade: 2,
          light: 1,
          ...(f === '#ffffff' ? { line: '#6b6480', shadeColor: '#cfd5ea' } : {}),
        },
      );
      return;
    }
    case 'balloon': {
      const w = t % 16 < 8 ? 0 : 1;
      p.paint(line(26, 45, 23, 40, 20 + w, 36), '#cfc6d6');
      p.part(or(ell(19 + w, 27, 6.8, 8), poly(17 + w, 37, 21 + w, 37, 19 + w, 34)), a, o).paint(
        rect(15 + w, 22, 2, 3),
        '#ffffff',
      );
      return;
    }
    case 'rose':
    case 'bouquet': {
      p.paint(line(28, 50, 22, 36), '#4f7a3c').part(ell(26, 41, 2.2, 1.2, 30), '#6f9f4b', {
        shade: 0,
      });
      const bloom = (x: number, y: number, r: number, color: string) => {
        p.part(ell(x, y, r), color, { shade: 1 });
        p.paint(or(line(x - r * 0.4, y + 1, x, y - 1, x + r * 0.5, y)), shadeOf(color, 0.5));
      };
      if (prop === 'rose') {
        bloom(21, 32.6, 4.4, a);
        return;
      }
      p.part(poly(17, 38, 30, 34, 29.4, 52, 26, 52), PAPER, paper);
      for (const [x, y, q] of [
        [16, 34, a],
        [21, 29, k],
        [27.6, 30, a],
        [22.6, 35.4, '#ffffff'],
        [29, 36, k],
      ] as const)
        bloom(x, y, 3.2, q);
      return;
    }
    case 'candy':
      p.part(limb(23, 38, 28, 52, 0.8), '#ffffff', { line: '#8b7f92', shade: 0 }).part(
        ell(21, 33, 6),
        a,
        { shade: 1, light: 1 },
      );
      p.paint(or(line(21, 33, 24, 33, 24, 30, 19, 30, 18, 35, 22, 37)), '#ffffff');
      return;
    case 'ice':
      p.part(poly(20, 40, 28, 38, 27, 51), '#dfa564', { shade: 1 })
        .part(ell(23.4, 35.6, 5, 4.4), k, { shade: 1, light: 1 })
        .part(ell(22, 29.6, 3.9, 3.6), a, { shade: 1, light: 1 });
      return;
    case 'broom':
      p.part(limb(20, 40, 32, 58, 1), WOOD, { shade: 0 });
      p.part(blob(21.6, 40, 12, 24, 8, 27, 7, 33, 18, 43), '#e2b45c', o)
        .paint(or(line(10, 28, 18, 39), line(9, 31, 17, 41)), '#a87a34')
        .part(limb(17.6, 42, 22, 38, 1), a, { shade: 0 });
      return;
    case 'bell': {
      const w = [0, 1, 0, -1][t % 4]!;
      p.part(ell(23 + w * 2, 43.4, 1.6), '#8a5b1e', { shade: 0 })
        .part(blob(17 + w, 42, 19, 34, 23, 31, 27, 34, 29 - w, 42), GOLD, o)
        .part(ell(23, 30, 1.6), a, { shade: 0 });
      return;
    }
    case 'camera':
      p.part(or(rect(14, 36, 17, 11), rect(17, 34, 5, 3)), '#4d4a5e', o)
        .part(ell(23, 41.4, 4), '#2a2836', { shade: 0 })
        .paint(ell(23, 41.4, 2.6), '#8fc7ea')
        .paint(rect(22, 40, 1, 1), '#ffffff')
        .paint(rect(28, 37, 2, 1), a);
      if (t === 6 || t === 7) p.paint(star(19, 33, 6, 0.24, 8), '#ffffff');
      return;
    case 'glass':
      p.part(poly(18.6, 31, 28.6, 31, 26.6, 39, 20.6, 39), '#eaf5fb', {
        line: '#7e86a6',
        shade: 0,
      }).paint(poly(19.6, 34, 28, 34, 26.6, 39, 21, 39), a);
      p.part(or(rect(23, 40, 1, 7), rect(20, 47, 7, 1)), '#eaf5fb', {
        line: '#7e86a6',
        shade: 0,
      }).paint(rect(21, 32, 1, 3), '#ffffff');
      return;
    case 'potion': {
      p.part(rect(22, 29, 4, 7), '#eaf5fb', { line: '#66688c', shade: 0 }).part(
        ell(24, 40, 6.2),
        '#eaf5fb',
        { line: '#66688c', shade: 0 },
      );
      p.paint(and(ell(24, 40, 5.4), rect(0, 39, 64, 20)), a)
        .paint(rect(21, 36, 1, 3), '#ffffff')
        .part(rect(22, 27, 4, 2), WOOD, { shade: 0 });
      p.paint(
        or(
          rect(22 + ((t >> 2) % 3), 43 - ((t >> 1) % 4), 1, 1),
          rect(26, 44 - ((t >> 1) % 3), 1, 1),
        ),
        '#ffffff',
      );
      return;
    }
    case 'hourglass': {
      p.part(poly(19, 30, 29, 30, 25, 38.6, 29, 47, 19, 47, 23, 38.6), '#eaf5fb', {
        line: '#66688c',
        shade: 0,
      });
      const f = (t % 16) / 16;
      p.paint(and(poly(20, 31, 28, 31, 24.4, 38, 23.6, 38), rect(0, 31 + f * 6, 64, 8)), GOLD)
        .paint(and(poly(20, 46, 28, 46, 24.4, 39, 23.6, 39), rect(0, 46 - f * 5, 64, 8)), GOLD)
        .paint(rect(24, 38, 1, 8), GOLD);
      p.part(or(rect(18, 28, 12, 2), rect(18, 47, 12, 2)), WOOD, { shade: 0 });
      return;
    }
    case 'clock':
    case 'compass': {
      p.part(ell(22.4, 38, 7), GOLD, flat)
        .paint(ell(22.4, 38, 5.2), '#fffdf2')
        .part(ell(22.4, 29.6, 1.6), GOLD, { shade: 0 });
      const g = (t / 16) * Math.PI * 2;
      if (prop === 'clock')
        p.paint(line(22, 38, 22 + Math.sin(g) * 4, 38 - Math.cos(g) * 4), '#3a3040').paint(
          line(22, 38, 24, 39),
          a,
        );
      else {
        const w = Math.sin(g) * 0.5 + 0.6;
        p.paint(line(22, 38, 22 + Math.sin(w) * 4.4, 38 - Math.cos(w) * 4.4), '#e2445a').paint(
          line(22, 38, 22 - Math.sin(w) * 4.4, 38 + Math.cos(w) * 4.4),
          '#5a6b9c',
        );
      }
      return;
    }
    case 'fan': {
      const m = and(ell(26, 46, 15, 16), poly(26, 46, 8, 38, 6, 20, 26, 22, 36, 26));
      p.part(m, k, { shade: 0, light: 1 });
      p.paint(
        and(
          m,
          or(
            line(26, 46, 13, 36),
            line(26, 46, 17, 30),
            line(26, 46, 23, 28),
            line(26, 46, 29, 30),
          ),
        ),
        shadeOf(k, 0.4),
      ).paint(and(m, sub(ell(26, 46, 15, 16), ell(26, 46, 12.6, 13.6))), a);
      return;
    }
    case 'brush':
      p.part(limb(21, 36, 29, 53, 1), WOOD, { shade: 0 })
        .part(limb(19.6, 33, 21, 36, 1.5), STEEL, { shade: 0 })
        .part(blob(18, 32.6, 14, 25, 21, 28, 21.6, 32), a, { shade: 1 });
      return;
    case 'wrench':
      p.part(
        sub(or(limb(20, 34, 28.6, 52, 1.5), ell(19, 31, 4.8)), poly(14, 24, 20, 25, 19, 31.6)),
        STEEL,
        { shade: 1, light: 1 },
      );
      return;
    case 'syringe':
      p.paint(line(12, 26, 17, 32), STEEL)
        .part(limb(18, 33, 25.4, 42, 2.4), '#f2f7ff', { line: '#66688c', shade: 0 })
        .paint(limb(18.4, 33.6, 21.4, 37.2, 1.6), a);
      p.part(limb(26, 43, 29, 47, 0.8), STEEL, { shade: 0 }).part(
        limb(27, 49.6, 31, 46.4, 0.8),
        STEEL,
        { shade: 0 },
      );
      return;
    case 'pin':
      p.part(or(ell(22, 34, 5.8), poly(16.8, 36.4, 27.2, 36.4, 22, 46.4)), '#e2445a', o).paint(
        ell(22, 34, 2.2),
        '#ffffff',
      );
      return;
    case 'mic':
      p.part(limb(23, 38, 28, 50, 1.5), '#3a3848', { light: 1 })
        .part(ell(21.4, 34.4, 4.2), STEEL, o)
        .paint(
          from((x, y) => (x + y) % 2 === 0 && (x - 21.4) ** 2 + (y - 34.4) ** 2 < 12),
          '#97a0bd',
        );
      return;
    case 'cane':
      p.part(
        chain([16, 40, 1.2], [16, 35, 1.2], [20, 32.4, 1.2], [24, 35, 1.2], [28, 61, 1.1]),
        WOOD,
        flat,
      ).paint(rect(24, 38, 3, 2), GOLD);
      return;
    case 'talisman': {
      const m = poly(18, 26, 26, 24.6, 28.6, 45, 20.6, 46.4);
      p.part(m, '#ffe9a6', { line: '#6a4a3a', shade: 0 });
      p.paint(
        and(
          m,
          or(
            line(20, 30, 26, 29),
            line(23, 28, 24, 42),
            line(21, 34, 26, 33),
            line(21, 38, 24, 36, 26, 39),
          ),
        ),
        '#d0303f',
      );
    }
  }
}
export { heart, star };

import type { IconSet } from '../catalog';
import { box, ell, kit, MID, type Pen, sym, within } from '../pen';
import type { Ramp, Step } from '../ramps';

const { rect, poly, limb, line, or, sub, from } = kit;

/** 3 × 5 的數字 */
export const DIGITS: Record<string, readonly string[]> = {
  '0': ['kkk', 'k.k', 'k.k', 'k.k', 'kkk'],
  '1': ['.k.', 'kk.', '.k.', '.k.', 'kkk'],
  '2': ['kkk', '..k', 'kkk', 'k..', 'kkk'],
  '3': ['kkk', '..k', '.kk', '..k', 'kkk'],
  '4': ['k.k', 'k.k', 'kkk', '..k', '..k'],
  '5': ['kkk', 'k..', 'kkk', '..k', 'kkk'],
  '6': ['kkk', 'k..', 'kkk', 'k.k', 'kkk'],
  '7': ['kkk', '..k', '..k', '.k.', '.k.'],
  '8': ['kkk', 'k.k', 'kkk', 'k.k', 'kkk'],
  '9': ['kkk', 'k.k', 'kkk', '..k', 'kkk'],
  '+': ['...', '.k.', 'kkk', '.k.', '...'],
  '-': ['...', '...', 'kkk', '...', '...'],
  '×': ['...', 'k.k', '.k.', 'k.k', '...'],
  '!': ['.k.', '.k.', '.k.', '...', '.k.'],
  '?': ['kkk', '..k', '.kk', '...', '.k.'],
  '%': ['k.k', '..k', '.k.', 'k..', 'k.k'],
  '/': ['..k', '..k', '.k.', 'k..', 'k..'],
};
/** 一串小數字，x 是中間 */
export const digits = (
  p: Pen,
  text: string,
  cx: number,
  y: number,
  color: readonly [Ramp, Step?] | 'ink' = ['cream', 0],
): Pen => {
  const x0 = Math.round(cx - (text.length * 4 - 1) / 2);
  [...text].forEach((c, i) => {
    p.a(x0 + i * 4, y, DIGITS[c] ?? [], { k: color });
  });
  return p;
};
const HEX = poly(13.5, 1, 25, 7.4, 25, 20.6, 13.5, 27, 2, 20.6, 2, 7.4);
const d20 = (p: Pen, ramp: Ramp, text: string) => {
  p.o(within(HEX, rect(1, 1, 26, 26)), ramp, { g: 0, s: 0, l: 0 });
  p.on(poly(13.5, 1, 25, 7, 20, 18, 7, 18, 2, 7), ramp, 0)
    .on(poly(2, 7, 7, 18, 13.5, 27, 2, 21), ramp, 1)
    .on(poly(25, 7, 20, 18, 13.5, 27, 26, 21), ramp, 2)
    .on(poly(7, 18, 20, 18, 13.5, 27), ramp, 2);
  p.on(poly(13.5, 6, 20.6, 18, 6.4, 18), ramp, 1);
  p.on(
    or(
      line(13, 6, 6, 18, 21, 18, 14, 6),
      line(13, 1, 13, 6),
      line(2, 7, 13, 6),
      line(25, 7, 14, 6),
      line(2, 7, 6, 18),
      line(25, 7, 21, 18),
      line(6, 18, 2, 20),
      line(21, 18, 25, 20),
      line(6, 18, 13, 26),
      line(21, 18, 14, 26),
    ),
    ramp,
    3,
  );
  return digits(p, text, 14, 12);
};
/** 撲克牌 */
const card = (p: Pen, ramp: Ramp, rows: readonly string[]) => {
  p.o(box(5, 2, 18, 24, 1), 'cream', { g: 0, s: 1 });
  const w = rows[0]!.length;
  p.a(14 - Math.ceil(w / 2), 10, rows, { k: [ramp, ramp === 'dark' ? 2 : 1] });
  return p.d(
    ramp,
    ramp === 'dark' ? 2 : 1,
    7,
    4,
    8,
    4,
    7,
    5,
    8,
    5,
    7,
    6,
    8,
    6,
    19,
    22,
    20,
    22,
    19,
    23,
    20,
    23,
    19,
    21,
    20,
    21,
  );
};

export const DICE: IconSet = {
  d4: [
    '四面骰',
    (p) => {
      p.o(poly(13.5, 2, 26, 22, 13.5, 26, 1, 22), 'green', { g: 0, s: 0, l: 0 })
        .on(poly(13.5, 2, 26, 22, 13.5, 26), 'green', 2)
        .on(line(13, 2, 13, 26), 'green', 3)
        .on(line(12, 5, 3, 20), 'green', 0);
      digits(p, '4', 9.5, 15);
    },
  ],
  d6: [
    '六面骰',
    (p) => {
      p.o(poly(13.5, 1, 25, 6, 25, 20, 13.5, 27, 2, 20, 2, 6), 'cream', { g: 0, s: 0, l: 0 })
        .on(poly(13.5, 0, 26, 6, 13.5, 13, 1, 6), 'cream', 0)
        .on(poly(26, 6, 26, 21, 13.5, 28, 13.5, 13), 'cream', 2)
        .on(or(line(2, 7, 13, 13), line(25, 7, 14, 13), rect(13, 13, 1, 14)), 'cream', 3);
      p.f(ell(13.5, 7, 2, 1.2), 'red')
        .k(or(rect(5, 11, 2, 2), rect(9, 20, 2, 2), rect(7, 15, 2, 3)))
        .k(or(rect(17, 21, 2, 2), rect(22, 10, 2, 2), rect(17, 14, 2, 2), rect(22, 17, 2, 2)));
    },
  ],
  d6flat: [
    '骰子的正面',
    (p) => {
      p.o(box(2, 2, 24, 24, 2), 'cream', {});
      p.f(or(sym(ell(8, 8, 1.8)), sym(ell(8, 20, 1.8))), 'dark', 2).f(ell(MID, 14, 2.4), 'red');
    },
  ],
  d8: [
    '八面骰',
    (p) => {
      p.o(poly(13.5, 0, 25, 14, 13.5, 28, 2, 14), 'blue', { g: 0, s: 0, l: 0 })
        .on(poly(13.5, 0, 23, 18, 4, 18), 'blue', 0)
        .on(poly(13.5, 3, 21, 17, 6, 17), 'blue', 1)
        .on(poly(4, 18, 23, 18, 13.5, 28), 'blue', 2)
        .on(or(line(13, 1, 4, 18, 23, 18, 14, 1)), 'blue', 3);
      digits(p, '8', 14, 10);
    },
  ],
  d10: [
    '十面骰',
    (p) => {
      p.o(poly(13.5, 1, 26, 12, 25, 16, 13.5, 27, 2, 16, 1, 12), 'purple', { g: 0, s: 0, l: 0 })
        .on(poly(13.5, 1, 1, 12, 7, 17), 'purple', 0)
        .on(poly(13.5, 1, 26, 12, 20, 17), 'purple', 2)
        .on(poly(2, 15, 7, 17, 13.5, 21, 20, 17, 25, 15, 13.5, 28), 'purple', 2)
        .on(
          or(
            line(13, 1, 7, 17, 13, 21, 20, 17, 14, 1),
            line(2, 14, 7, 17),
            line(25, 14, 20, 17),
            line(13, 21, 13, 26),
          ),
          'purple',
          3,
        );
      digits(p, '10', 14, 11);
    },
  ],
  d12: [
    '十二面骰',
    (p) => {
      p.o(poly(13.5, 1, 22, 4, 26, 11, 25, 19, 19, 26, 8, 26, 2, 19, 1, 11, 5, 4), 'orange', {
        g: 0,
        s: 0,
        l: 0,
      })
        .on(poly(13.5, 1, 5, 4, 1, 11, 6, 12, 13.5, 6), 'orange', 0)
        .on(poly(26, 11, 25, 19, 19, 26, 8, 26, 9, 21, 18, 21, 21, 12), 'orange', 2)
        .on(
          or(
            line(13, 6, 6, 12, 9, 20, 18, 20, 21, 12, 14, 6),
            rect(13, 1, 1, 5),
            line(6, 12, 1, 11),
            line(21, 12, 26, 11),
            line(9, 20, 6, 24),
            line(18, 20, 21, 24),
          ),
          'orange',
          3,
        );
      digits(p, '12', 14, 11);
    },
  ],
  d20: ['二十面骰', (p) => d20(p, 'red', '20')],
  crit: [
    '大成功',
    (p) => {
      d20(p, 'yellow', '20');
      digits(p, '20', 14, 12, 'ink');
      for (const [x, y] of [
        [2, 3],
        [25, 24],
      ] as const)
        p.d(
          'orange',
          1,
          x,
          y - 2,
          x - 1,
          y - 1,
          x,
          y - 1,
          x + 1,
          y - 1,
          x - 2,
          y,
          x - 1,
          y,
          x + 1,
          y,
          x + 2,
          y,
          x - 1,
          y + 1,
          x,
          y + 1,
          x + 1,
          y + 1,
          x,
          y + 2,
        ).d('yellow', 0, x, y);
    },
  ],
  fumble: [
    '大失敗',
    (p) => {
      d20(p, 'dark', '1');
      p.on(
        or(
          line(16, 0, 14, 4, 18, 7, 15, 10),
          line(17, 17, 20, 20, 16, 23, 18, 27),
          line(1, 9, 5, 11, 3, 14, 7, 17),
        ),
        'red',
        1,
      );
    },
  ],
  d100: [
    '百面骰',
    (p) => {
      p.o(poly(9, 1, 17, 8, 16, 11, 9, 19, 2, 11, 1, 8), 'red', { g: 0, s: 1 });
      digits(p, '7', 9.5, 7);
      p.o(poly(18, 9, 26, 16, 25, 19, 18, 27, 11, 19, 10, 16), 'blue', { g: 0, s: 1 });
      digits(p, '00', 18.5, 15);
    },
  ],
  cup: [
    '骰盅',
    (p) => {
      p.o(poly(4, 6, 19, 2, 24, 17, 10, 22), 'brown', {})
        .on(poly(4, 9, 20, 5, 21, 8, 5, 12), 'yellow', 1)
        .k(ell(17, 20, 6.4, 2, -16));
      p.o(rect(4, 19, 7, 7), 'cream', { g: 0, s: 1 })
        .d('red', 1, 7, 22, 7, 23, 8, 22, 8, 23)
        .o(rect(17, 19, 7, 7), 'cream', { g: 0, s: 1 })
        .d('ink', 0, 18, 20, 22, 24, 20, 22);
    },
  ],
  spade: [
    '黑桃牌',
    (p) =>
      card(p, 'dark', [
        '...kk...',
        '..kkkk..',
        '.kkkkkk.',
        'kkkkkkkk',
        'kkkkkkkk',
        '.k.kk.k.',
        '...kk...',
        '..kkkk..',
      ]),
  ],
  hearts: [
    '紅心牌',
    (p) =>
      card(p, 'red', [
        '.kk..kk.',
        'kkkkkkkk',
        'kkkkkkkk',
        'kkkkkkkk',
        '.kkkkkk.',
        '..kkkk..',
        '...kk...',
      ]),
  ],
  club: [
    '梅花牌',
    (p) =>
      card(p, 'dark', [
        '..kkkk..',
        '..kkkk..',
        '...kk...',
        'kkkkkkkk',
        'kkkkkkkk',
        'kk.kk.kk',
        '...kk...',
        '..kkkk..',
      ]),
  ],
  diamond: [
    '方塊牌',
    (p) =>
      card(p, 'red', [
        '...kk...',
        '..kkkk..',
        '.kkkkkk.',
        'kkkkkkkk',
        '.kkkkkk.',
        '..kkkk..',
        '...kk...',
      ]),
  ],
  joker: [
    '鬼牌',
    (p) => {
      p.o(box(5, 2, 18, 24, 1), 'cream', { g: 0, s: 1 });
      p.o(poly(9, 13, 8, 7, 12, 9, 13.5, 5, 16, 9, 20, 7, 19, 13), 'purple', { g: 0, s: 1 })
        .d('yellow', 1, 8, 6, 14, 4, 20, 6)
        .o(ell(MID, 16, 4), 'orange', { g: 0, s: 1 })
        .k(sym(rect(11, 15, 1, 2)))
        .k(rect(12, 18, 4, 1))
        .f(rect(13, 16, 2, 1), 'red');
    },
  ],
  tarot: [
    '塔羅牌',
    (p) => {
      p.o(box(5, 1, 18, 26, 1), 'purple', { g: 0 })
        .k(rect(7, 3, 14, 22))
        .f(rect(8, 4, 12, 20), 'dark', 2)
        .f(ell(MID, 11, 3.6), 'yellow')
        .f(
          or(
            rect(13, 5, 2, 1),
            rect(13, 16, 2, 1),
            rect(8, 11, 1, 1),
            rect(19, 11, 1, 1),
            sym(rect(9, 7, 1, 1)),
            sym(rect(9, 15, 1, 1)),
          ),
          'yellow',
        )
        .k(sym(rect(12, 10, 1, 2)))
        .f(or(rect(10, 20, 8, 1), rect(12, 22, 4, 1)), 'yellow', 0);
    },
  ],
  cardback: [
    '牌背',
    (p) => {
      p.o(box(5, 2, 18, 24, 1), 'cream', { g: 0, s: 1 })
        .f(rect(7, 4, 14, 20), 'red')
        .on(
          from((x, y) => x > 6 && x < 21 && y > 3 && y < 24 && (x + y) % 4 === 0),
          'red',
          0,
        )
        .on(
          from((x, y) => x > 6 && x < 21 && y > 3 && y < 24 && (x - y + 40) % 4 === 0),
          'red',
          0,
        )
        .f(ell(MID, 14, 3), 'cream')
        .f(ell(MID, 14, 1.4), 'red', 2);
    },
  ],
  pawn: [
    '西洋棋兵',
    (p) => {
      p.o(poly(11, 11, 16, 11, 18, 21, 9, 21), 'cream', { g: 0 })
        .o(ell(MID, 7, 4.8), 'cream', {})
        .o(box(9, 11, 10, 2, 0), 'cream', { g: 0, s: 1 })
        .o(box(5, 21, 18, 5, 1), 'cream', { g: 0 });
    },
  ],
  knight: [
    '西洋棋騎士',
    (p) => {
      p.o(
        poly(9, 21, 10, 15, 13, 12, 6, 14, 4, 11, 9, 5, 12, 4, 13, 1, 16, 4, 21, 8, 22, 21),
        'dark',
        {},
      )
        .d('cream', 0, 11, 7, 11, 8)
        .o(box(5, 21, 18, 5, 1), 'dark', { g: 0 })
        .on(or(line(17, 6, 20, 10, 20, 18)), 'dark', 0);
    },
  ],
  meeple: [
    '米寶',
    (p) =>
      p.o(
        or(
          ell(MID, 6, 4.6),
          poly(
            1,
            12,
            10,
            9,
            17,
            9,
            26,
            12,
            26,
            16,
            19,
            16,
            24,
            26,
            16,
            26,
            13.5,
            21,
            11,
            26,
            3,
            26,
            8,
            16,
            1,
            16,
          ),
        ),
        'blue',
        {},
      ),
  ],
  token: [
    '指示物',
    (p) => {
      p.o(ell(MID, 14, 11.4), 'mint', { deep: true })
        .o(ell(MID, 14, 6.8), 'cream', { g: 0, s: 1 })
        .f(
          from((x, y) => {
            const r = Math.hypot(x - MID, y - 14);
            const a = Math.atan2(y - 14, x - MID);
            return r > 8.6 && r < 11.8 && Math.cos(a * 6) > 0.6;
          }),
          'cream',
        );
      p.a(11, 11, ['..rr..', '.rrrr.', 'rrrrrr', 'rrrrrr', '.rrrr.', '..rr..'], { r: ['red'] });
    },
  ],
  trophy: [
    '獎盃',
    (p) => {
      p.o(sym(sub(ell(6, 8, 4.6), ell(6, 8, 2))), 'yellow', { g: 0, s: 1 })
        .o(poly(7, 2, 20, 2, 20, 10, 16, 16, 11, 16, 7, 10), 'yellow', {})
        .o(rect(12, 16, 4, 5), 'yellow', { g: 0, s: 1 })
        .o(box(7, 21, 14, 5, 1), 'brown', { g: 0 })
        .a(
          11,
          5,
          ['.r.', 'rr.', '.r.', '.r.', 'rrr'].map((r) => ` ${r}`),
          { r: ['orange', 2] },
        );
    },
  ],
  medal: [
    '獎章',
    (p) => {
      p.o(poly(5, 1, 11, 1, 16, 11, 11, 13), 'blue', { g: 0, s: 1 })
        .o(poly(22, 1, 16, 1, 11, 11, 16, 13), 'red', { g: 0, s: 1 })
        .o(ell(MID, 18, 7.4), 'yellow', { g: 0 })
        .a(
          10,
          14,
          ['...kk...', '...kk...', 'kkkkkkkk', '.kkkkkk.', '..kkkk..', '.kk..kk.', '.k....k.'],
          { k: ['yellow', 3] },
        );
    },
  ],
  timer: [
    '碼錶',
    (p) => {
      p.o(rect(11, 1, 6, 3), 'gray', { g: 0, s: 1 })
        .o(limb(21, 7, 23, 5, 1), 'red', { g: 0, s: 0 })
        .o(ell(MID, 16, 10.4), 'gray', { g: 0 })
        .f(ell(MID, 16, 8), 'cream')
        .f(within(ell(MID, 16, 8), poly(13.5, 16, 13.5, 0, 28, 0, 28, 16)), 'mint')
        .k(or(line(13, 16, 13, 10), line(13, 16, 18, 16)));
    },
  ],
};

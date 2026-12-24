import type { IconSet } from '../catalog';
import { box, ell, face, kit, MID, type Pen, sym } from '../pen';
import type { Ramp } from '../ramps';

const { rect, poly, limb, line, blob, or, sub, from, chain } = kit;
const slime = (p: Pen, ramp: Ramp) => {
  p.o(blob(13.5, 5, 19, 8, 24, 15, 25, 22, 21, 25, 6, 25, 2, 22, 3, 15, 8, 8), ramp, {});
  return face(p, 15, 4, { big: true, mouth: 'smile' });
};

export const MONSTERS: IconSet = {
  slime: ['史萊姆', (p) => slime(p, 'blue')],
  slimeking: [
    '史萊姆王',
    (p) => {
      slime(p, 'green');
      p.o(poly(8, 1, 11, 4, 13.5, 0, 16, 4, 19, 1, 19, 8, 8, 8), 'yellow', { g: 0, s: 1 }).d(
        'red',
        1,
        13,
        5,
        14,
        5,
        13,
        6,
        14,
        6,
      );
    },
  ],
  ghost: [
    '幽靈',
    (p) => {
      p.o(
        sub(
          blob(13.5, 1, 21, 4, 24, 12, 24, 27, 14, 25, 3, 27, 3, 12, 6, 4),
          sym(poly(6, 28, 9, 22, 12, 28)),
          poly(11, 28, 13.5, 23, 16, 28),
        ),
        'cream',
        {},
      );
      face(p, 11, 4, { mouth: 'o', big: true });
    },
  ],
  bat: [
    '蝙蝠',
    (p) => {
      p.o(sym(sub(poly(1, 6, 12, 10, 12, 20, 7, 17, 5, 21, 1, 17), ell(2, 21, 2))), 'purple', {
        g: 0,
      })
        .o(sym(poly(7, 3, 12, 7, 9, 12)), 'purple', { g: 0, s: 0 })
        .o(ell(MID, 14, 6.4, 7), 'purple', {});
      face(p, 12, 2, { mouth: 'none' })
        .k(rect(12, 16, 4, 1))
        .d('cream', 0, 12, 17, 15, 17);
    },
  ],
  skeleton: [
    '骷髏兵',
    (p) => {
      p.o(rect(10, 16, 8, 9), 'cream', { g: 0, s: 1 })
        .k(or(...[18, 20, 22].flatMap((y) => [rect(10, y, 3, 1), rect(15, y, 3, 1)])))
        .o(box(8, 11, 11, 5, 1), 'cream', { g: 0, s: 1 })
        .o(ell(MID, 7, 8.4, 6.4), 'cream', {})
        .k(sym(ell(10, 8, 1.8)))
        .k(rect(13, 11, 2, 1))
        .k(or(rect(10, 13, 1, 3), rect(13, 13, 1, 3), rect(16, 13, 1, 3)));
      p.o(poly(22, 9, 24, 6, 25.4, 9, 25.4, 20, 22, 20), 'gray', { g: 0, s: 1 })
        .o(rect(20, 20, 7, 2), 'yellow', { g: 0, s: 0, l: 0 })
        .o(rect(23, 22, 2, 4), 'brown', { g: 0, s: 0, l: 0 });
    },
  ],
  mimic: [
    '寶箱怪',
    (p) => {
      p.o(box(2, 1, 24, 10, 3), 'brown', { g: 0 })
        .f(or(rect(4, 1, 3, 9), rect(21, 1, 3, 9)), 'yellow')
        .f(sym(ell(10, 6, 2)), 'cream')
        .k(sym(rect(10, 6, 2, 2)));
      p.k(rect(2, 11, 24, 7)).f(
        from(
          (x, y) =>
            (y === 11 || y === 12) && x > 2 && x < 25 && (y === 11 ? x % 4 !== 0 : x % 4 === 2),
        ),
        'cream',
        0,
      );
      p.o(rect(2, 18, 24, 7), 'brown', { g: 0 })
        .f(or(rect(4, 18, 3, 7), rect(21, 18, 3, 7)), 'yellow')
        .f(
          from(
            (x, y) =>
              (y === 17 || y === 16) && x > 2 && x < 25 && (y === 17 ? x % 4 !== 0 : x % 4 === 2),
          ),
          'cream',
          0,
        )
        .o(chain([13, 15, 2.4], [15, 19, 2.6], [15, 23, 2.4]), 'pink', { g: 0, s: 1 })
        .on(rect(15, 16, 1, 8), 'red', 1);
    },
  ],
  dragon: [
    '小龍',
    (p) => {
      p.o(sym(poly(7, 1, 10, 7, 5, 8)), 'yellow', { g: 0, s: 1 }).o(
        sym(poly(1, 8, 7, 10, 5, 15)),
        'red',
        { g: 0, s: 1 },
      );
      p.o(or(ell(MID, 12, 9, 7.4), ell(MID, 19, 7, 6.4)), 'red', {})
        .on(ell(MID, 20, 5, 4), 'orange', 0)
        .k(sym(rect(8, 11, 2, 3)))
        .d('cream', 0, 8, 11, 18, 11)
        .k(sym(rect(11, 17, 1, 2)))
        .k(rect(9, 21, 10, 1))
        .d('cream', 0, 10, 22, 17, 22)
        .o(poly(12, 1, 15, 1, 14, 6, 13, 6), 'orange', { g: 0, s: 0 });
    },
  ],
  goblin: [
    '哥布林',
    (p) => {
      p.o(sym(poly(0, 8, 8, 10, 7, 17)), 'green', { g: 0, s: 1 })
        .f(sym(poly(2, 9, 7, 11, 6, 14)), 'pink')
        .o(blob(13.5, 4, 20, 6, 22, 13, 20, 20, 13.5, 24, 7, 20, 5, 13, 7, 6), 'green', {})
        .f(sym(rect(8, 11, 3, 3)), 'yellow')
        .k(sym(rect(9, 12, 2, 2)))
        .k(sym(line(7, 9, 11, 11)))
        .o(ell(MID, 15, 1.4, 1.8), 'green', { g: 0, s: 1 })
        .k(rect(9, 19, 10, 1))
        .d('cream', 0, 10, 18, 17, 18, 10, 17, 17, 17);
    },
  ],
  orc: [
    '獸人',
    (p) => {
      p.o(blob(13.5, 3, 21, 5, 24, 13, 23, 21, 18, 25, 9, 25, 4, 21, 3, 13, 6, 5), 'mint', {})
        .o(poly(12, 0, 16, 0, 17, 6, 11, 6), 'dark', { g: 0, s: 1 })
        .k(sym(or(line(6, 9, 11, 11), line(6, 10, 11, 12))))
        .f(sym(rect(8, 12, 3, 2)), 'red')
        .k(sym(rect(12, 16, 1, 1)))
        .k(rect(8, 20, 12, 1))
        .o(sym(poly(7, 20, 9, 15, 10, 20)), 'cream', { g: 0, s: 0 });
    },
  ],
  spider: [
    '蜘蛛',
    (p) => {
      p.k(
        sym(
          or(
            line(9, 13, 4, 9, 2, 3),
            line(8, 15, 2, 14, 0, 10),
            line(8, 18, 2, 20, 1, 25),
            line(9, 20, 6, 24, 6, 27),
          ),
        ),
      )
        .o(ell(MID, 10, 5.4, 4.4), 'dark', { g: 0 })
        .o(ell(MID, 18, 7.4, 6.6), 'dark', {})
        .f(poly(11, 15, 16, 15, 14, 18, 16, 21, 11, 21, 13, 18), 'red')
        .f(sym(rect(10, 9, 2, 2)), 'red')
        .d('red', 0, 12, 7, 15, 7)
        .d('cream', 0, 12, 13, 15, 13);
    },
  ],
  eyeball: [
    '眼球怪',
    (p) => {
      p.o(chain([10, 22, 1.4], [8, 25, 1.2], [5, 26, 1]), 'red', { g: 0, s: 0 })
        .o(chain([17, 22, 1.4], [19, 25, 1.2], [22, 26, 1]), 'red', { g: 0, s: 0 })
        .o(ell(MID, 12, 10.8), 'cream', {})
        .f(or(line(4, 14, 7, 15, 9, 18), line(22, 16, 19, 17, 18, 20), line(19, 4, 18, 6)), 'red')
        .o(ell(13, 12, 5.4), 'purple', { g: 0 })
        .k(ell(13, 12, 2.6))
        .d('cream', 0, 11, 9, 12, 9, 11, 10);
    },
  ],
  mummy: [
    '木乃伊',
    (p) => {
      p.o(blob(13.5, 2, 21, 4, 24, 13, 22, 21, 17, 25, 10, 25, 5, 21, 3, 13, 6, 4), 'cream', {
        g: 0,
      })
        .on(
          or(
            line(6, 6, 20, 4),
            line(3, 11, 9, 9),
            line(19, 10, 24, 9),
            line(4, 18, 23, 20),
            line(6, 22, 20, 23),
            line(10, 3, 19, 8),
            line(4, 16, 23, 17),
          ),
          'cream',
          3,
        )
        .k(rect(5, 11, 18, 5))
        .f(sym(rect(8, 12, 3, 3)), 'yellow')
        .k(sym(rect(9, 13, 1, 2)));
    },
  ],
  zombie: [
    '殭屍',
    (p) => {
      p.o(sym(ell(4, 15, 2, 2.4)), 'mint', { g: 0, s: 1 })
        .o(box(5, 5, 18, 20, 3), 'mint', { g: 0 })
        .o(poly(5, 4, 22, 3, 23, 10, 19, 8, 16, 11, 13, 8, 9, 10, 5, 9), 'dark', { g: 0, s: 1 })
        .f(ell(9, 14, 2.4), 'cream')
        .f(ell(18.4, 14, 1.8), 'cream')
        .k(rect(9, 14, 1, 1))
        .k(rect(18, 14, 1, 1))
        .k(rect(9, 20, 10, 2))
        .d('cream', 0, 11, 20, 14, 21, 16, 20)
        .k(or(line(18, 5, 20, 5), line(6, 18, 8, 19)))
        .f(rect(16, 22, 2, 2), 'red');
    },
  ],
  vampire: [
    '吸血鬼',
    (p) => {
      p.o(sym(poly(1, 16, 7, 18, 12, 27, 3, 27)), 'red', { g: 0, s: 1 })
        .o(sym(poly(2, 11, 6, 13, 5, 17)), 'cream', { g: 0, s: 0 })
        .o(blob(6, 8, 21, 8, 22, 15, 18, 22, 13.5, 24, 9, 22, 5, 15), 'cream', { g: 0 })
        .o(poly(5, 11, 5, 4, 10, 1, 17, 1, 22, 4, 22, 11, 18, 8, 13.5, 12, 9, 8), 'dark', { g: 1 })
        .f(sym(rect(9, 14, 2, 2)), 'red')
        .k(sym(line(7, 12, 11, 13)))
        .k(rect(10, 19, 8, 1))
        .d('cream', 0, 11, 20, 16, 20)
        .d('red', 1, 16, 21);
    },
  ],
  witch: [
    '魔女',
    (p) => {
      p.o(sym(blob(4, 14, 8, 14, 8, 25, 3, 26)), 'orange', { g: 0, s: 1 }).o(
        ell(MID, 18, 7.4, 7),
        'cream',
        { g: 0 },
      );
      face(p, 17, 3, { mouth: 'smile' });
      p.o(poly(7, 13, 12, 3, 19, 1, 17, 6, 20, 13), 'purple', {})
        .o(ell(MID, 13.4, 12, 1.8), 'purple', { g: 0, s: 1 })
        .f(rect(8, 10, 12, 2), 'yellow')
        .f(rect(12, 10, 3, 2), 'orange', 2);
    },
  ],
  devil: [
    '小惡魔',
    (p) => {
      p.o(sym(blob(4, 1, 7, 4, 10, 6, 7, 10, 3, 6)), 'dark', { g: 0, s: 1 })
        .o(ell(MID, 15, 10.4, 9.8), 'red', {})
        .f(sym(rect(7, 12, 4, 4)), 'yellow')
        .k(sym(rect(9, 13, 2, 3)))
        .k(sym(line(6, 10, 11, 12)))
        .k(blob(8, 18, 19, 18, 17, 22, 10, 22))
        .d('cream', 0, 9, 18, 10, 18, 9, 19, 17, 18, 18, 18, 18, 19);
    },
  ],
  angel: [
    '小天使',
    (p) => {
      p.o(sub(ell(MID, 3.4, 6.4, 2.4), ell(MID, 3.4, 4, 0.8)), 'yellow', { g: 0, s: 1 })
        .o(sym(blob(0, 10, 6, 13, 7, 21, 3, 20)), 'cream', { g: 0, s: 1 })
        .o(ell(MID, 17, 8, 8), 'orange', { g: 0, l: 0, s: 0 })
        .f(ell(MID, 17, 8, 8), 'orange', 0)
        .o(blob(5, 15, 7, 9, 13.5, 7, 20, 9, 22, 15, 18, 13, 13, 14, 9, 12), 'yellow', {});
      face(p, 17, 3, { mouth: 'smile' });
    },
  ],
  jack: [
    '南瓜燈',
    (p) => {
      p.o(limb(14, 6, 16, 1, 1.4), 'green', { g: 0, s: 1 })
        .o(ell(MID, 15.4, 11.8, 9.8), 'orange', {})
        .on(sym(or(line(9, 7, 6, 15, 9, 24), rect(13, 6, 1, 3))), 'orange', 2)
        .k(sym(poly(6, 14, 8.4, 10, 11, 14)))
        .k(or(poly(6, 17, 21, 17, 18, 22, 9, 22)))
        .f(sym(rect(8, 12, 1, 2)), 'yellow')
        .f(or(rect(9, 18, 3, 3), rect(15, 18, 3, 3), rect(12, 20, 3, 1)), 'yellow')
        .k(or(rect(10, 18, 1, 1), rect(16, 18, 1, 1)));
    },
  ],
  mushman: [
    '香菇人',
    (p) => {
      p.o(sym(ell(9, 25, 2.4, 1.2)), 'cream', { g: 0, s: 0 })
        .o(box(7, 13, 14, 12, 2), 'cream', { g: 0 })
        .o(blob(1, 13, 4, 5, 13.5, 1, 23, 5, 26, 13, 20, 15, 7, 15), 'purple', {})
        .f(ell(9, 7, 2), 'pink', 0)
        .f(ell(18, 9, 2), 'pink', 0)
        .f(ell(14, 3.4, 1), 'pink', 0);
      face(p, 18, 3, { mouth: 'fang' });
    },
  ],
  golem: [
    '石巨人',
    (p) => {
      p.o(sym(box(1, 11, 6, 13, 1)), 'gray', { g: 0 })
        .o(sym(rect(8, 22, 5, 4)), 'gray', { g: 0, s: 1 })
        .o(box(6, 9, 16, 14, 2), 'gray', { g: 0 })
        .o(box(8, 2, 12, 9, 1), 'gray', { g: 1 })
        .f(sym(rect(10, 6, 2, 2)), 'mint')
        .k(line(16, 2, 15, 5))
        .k(line(10, 14, 12, 17, 11, 20))
        .f(or(ell(5, 12, 1.6), rect(16, 9, 4, 2)), 'green')
        .f(ell(16.4, 16, 1.6), 'mint', 0);
    },
  ],
  cthulhu: [
    '深海之神',
    (p) => {
      p.o(sym(poly(0, 7, 6, 6, 8, 15, 4, 13, 2, 16)), 'mint', { g: 0, s: 1 })
        .o(ell(MID, 11, 9, 9), 'green', {})
        .f(sym(rect(8, 11, 4, 3)), 'yellow')
        .k(sym(rect(10, 11, 1, 3)))
        .k(sym(line(6, 9, 11, 11)));
      for (const [x, a, b] of [
        [8, 6, 24],
        [19, 21, 24],
        [11, 10, 26],
        [16, 17, 26],
      ] as const)
        p.o(chain([x, 17, 1.4], [a, 21, 1.2], [(a + x) / 2, b, 0.8]), 'green', { g: 0, s: 1 });
    },
  ],
  medusa: [
    '蛇髮女妖',
    (p) => {
      for (const [x, y] of [
        [4, 6],
        [9, 2],
        [18, 2],
        [23, 6],
        [2, 14],
        [25, 14],
      ] as const)
        p.o(limb(MID + (x - MID) * 0.6, 12, x, y, 1.2), 'green', { g: 0, s: 0 })
          .o(ell(x, y, 1.6), 'green', { g: 0, s: 1 })
          .d('ink', 0, x, y);
      p.o(blob(7, 11, 13.5, 9, 20, 11, 21, 17, 17, 24, 13.5, 26, 10, 24, 6, 17), 'mint', { g: 0 })
        .o(blob(6, 13, 9, 8, 18, 8, 21, 13, 14, 12), 'green', { g: 0, s: 1 })
        .f(sym(rect(8, 16, 4, 3)), 'yellow', 0)
        .k(sym(rect(8, 15, 4, 1)))
        .k(sym(rect(10, 16, 1, 3)))
        .f(rect(12, 22, 4, 1), 'red')
        .f(rect(13, 23, 2, 1), 'red', 2);
    },
  ],
  unicorn: [
    '獨角獸',
    (p) => {
      p.o(poly(9, 9, 6, 1, 13, 7), 'yellow', { g: 0, s: 1 })
        .o(poly(15, 7, 17, 2, 20, 8), 'cream', { g: 0, s: 0 })
        .o(blob(10, 8, 17, 6, 22, 11, 23, 26, 12, 26, 13, 20, 6, 21, 3, 18, 4, 14), 'cream', {
          g: 0,
        })
        .o(chain([17, 6, 2.4], [21, 10, 2.6], [23, 16, 2.4], [23, 23, 2.2]), 'pink', { g: 0, s: 1 })
        .tone(rect(18, 12, 10, 5), 'purple')
        .tone(rect(18, 20, 10, 8), 'blue')
        .k(rect(11, 12, 2, 3))
        .d('cream', 0, 11, 12)
        .d('pink', 1, 10, 17, 11, 17)
        .k(rect(5, 17, 1, 1));
    },
  ],
  alien: [
    '外星人',
    (p) => {
      p.k(sym(line(9, 5, 7, 1)))
        .o(sym(ell(6.4, 1.8, 1.2)), 'pink', { g: 0, s: 0 })
        .o(blob(13.5, 4, 22, 7, 25, 13, 20, 21, 13.5, 26, 7, 21, 2, 13, 5, 7), 'green', {})
        .k(sym(ell(8, 14, 3.2, 4.2, -30)))
        .d('cream', 0, 6, 12, 7, 12, 6, 13, 17, 12, 18, 12, 18, 13)
        .k(rect(12, 22, 4, 1));
    },
  ],
  kraken: [
    '大海怪',
    (p) => {
      const arm = or(chain([5, 24, 2.2], [3, 18, 2], [4, 12, 1.7], [7, 10, 1.3], [8, 12, 1]));
      p.o(sym(arm), 'red', { g: 0, s: 1 }).o(
        blob(13.5, 1, 19, 4, 20.5, 11, 19, 16, 21, 25, 6, 25, 8, 16, 6.5, 11, 8, 4),
        'red',
        {},
      );
      face(p, 12, 3, { big: true, mouth: 'fang', blush: false });
      p.on(sym(or(rect(3, 17, 1, 2), rect(3, 13, 1, 2), rect(10, 20, 1, 1))), 'pink', 0);
      const wave = (h: number) => from((x, y) => y > h + Math.sin(x * 0.8 + h));
      p.k(wave(21)).f(wave(22), 'blue', 0).f(wave(23), 'blue').f(wave(25), 'blue', 2);
    },
  ],
};

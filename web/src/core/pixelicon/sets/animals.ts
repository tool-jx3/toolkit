import type { IconSet } from '../catalog';
import { box, ell, face, kit, MID, type Pen, sym, within } from '../pen';
import type { Ramp } from '../ramps';

const { rect, poly, limb, line, blob, or, sub, from, chain } = kit;

/** 尖耳朵的頭（貓、狐狸、狗）；inner 是耳朵裡面 */
function head(p: Pen, ramp: Ramp, inner: Ramp, tall = 0): Pen {
  p.o(sym(poly(3, 3 - tall, 6, 2 - tall, 11, 8, 4, 13)), ramp, { g: 0, s: 1 });
  p.f(sym(poly(5, 5 - tall, 6, 5 - tall, 8, 8, 5, 10)), inner);
  return p.o(blob(MID, 6, 20, 7, 25, 13, 24, 20, 19, 24, MID, 25, 8, 24, 3, 20, 2, 13, 7, 7), ramp);
}
/** 圓耳朵的頭（熊、熊貓、倉鼠） */
function bear(p: Pen, ramp: Ramp, ear: Ramp, inner: Ramp): Pen {
  p.o(sym(ell(6, 6, 3.6)), ear, { g: 0, s: 1 }).f(sym(ell(6, 6, 1.6)), inner);
  return p.o(ell(MID, 15, 11.4, 9.6), ramp);
}

export const ANIMALS: IconSet = {
  shiba: [
    '柴犬',
    (p) => {
      head(p, 'orange', 'pink');
      p.on(sym(blob(3, 17, 7, 14, 12, 17, 13, 24, 8, 23, 4, 21)), 'cream')
        .f(rect(10, 18, 8, 7), 'cream')
        .d('cream', 1, 9, 10, 10, 10, 17, 10, 18, 10);
      p.on(rect(8, 23, 12, 2), 'cream', 2);
      face(p, 13, 5, { mouth: 'none' })
        .k(rect(13, 16, 2, 1))
        .d('ink', 0, 12, 17, 13, 18, 14, 18, 15, 17);
    },
  ],
  cat: [
    '橘貓',
    (p) => {
      head(p, 'yellow', 'pink');
      p.on(
        or(
          rect(10, 6, 1, 4),
          rect(13, 6, 2, 5),
          rect(17, 6, 1, 4),
          rect(3, 14, 3, 1),
          rect(3, 17, 3, 1),
          rect(22, 14, 3, 1),
          rect(22, 17, 3, 1),
        ),
        'orange',
        2,
      );
      p.f(ell(MID, 19, 4, 3), 'cream');
      face(p, 14, 5, { big: true })
        .d('pink', 2, 13, 16, 14, 16)
        .d('ink', 0, 11, 17, 12, 18, 13, 17, 14, 17, 15, 18, 16, 17);
    },
  ],
  blackcat: [
    '黑貓',
    (p) => {
      head(p, 'dark', 'pink');
      p.f(sym(rect(6, 13, 4, 4)), 'yellow')
        .k(sym(rect(8, 13, 1, 4)))
        .d('cream', 0, 6, 13, 18, 13);
      p.d('pink', 1, 13, 18, 14, 18)
        .d('ink', 0, 11, 19, 12, 20, 13, 19, 14, 19, 15, 20, 16, 19)
        .d('pink', 2, 5, 19, 6, 19, 21, 19, 22, 19);
    },
  ],
  bunny: [
    '兔子',
    (p) => {
      p.o(sym(ell(8.6, 7, 2.8, 6)), 'cream', { g: 0, s: 1 }).f(sym(ell(8.6, 7.6, 1, 3.8)), 'pink');
      p.o(ell(MID, 18, 9.8, 7.6), 'cream');
      face(p, 17, 4);
    },
  ],
  panda: [
    '熊貓',
    (p) => {
      bear(p, 'cream', 'dark', 'dark');
      p.f(sym(ell(8, 15, 2.6, 3, 30)), 'dark').d(
        'cream',
        0,
        8,
        14,
        9,
        14,
        18,
        14,
        19,
        14,
        8,
        15,
        19,
        15,
      );
      p.k(rect(12, 18, 4, 2))
        .d('cream', 0, 12, 18)
        .d('ink', 0, 13, 21, 14, 21, 12, 20, 15, 20)
        .d('pink', 1, 5, 19, 6, 19, 21, 19, 22, 19);
    },
  ],
  bear: [
    '小熊',
    (p) => {
      bear(p, 'brown', 'brown', 'pink');
      p.f(ell(MID, 19, 4.4, 3.4), 'cream').on(rect(10, 22, 8, 1), 'cream', 2);
      face(p, 13, 5, { mouth: 'none' })
        .k(rect(12, 17, 4, 2))
        .d('cream', 0, 12, 17)
        .d('ink', 0, 13, 20, 14, 20, 12, 19, 15, 19);
    },
  ],
  fox: [
    '狐狸',
    (p) => {
      p.o(sym(poly(2, 1, 5, 1, 11, 8, 4, 13)), 'orange', { g: 0, s: 1 }).f(
        sym(poly(4, 4, 5, 4, 8, 8, 5, 10)),
        'dark',
      );
      p.o(poly(6, 7, 21, 7, 26, 14, 19, 22, 14, 26, 13, 26, 8, 22, 1, 14), 'orange');
      p.f(sym(poly(2, 14, 8, 14, 13, 20, 13, 26, 8, 22)), 'cream').on(
        sym(poly(6, 20, 10, 22, 13, 25, 13, 27, 9, 24)),
        'cream',
        2,
      );
      p.k(sym(rect(8, 14, 2, 2)))
        .k(rect(12, 22, 4, 2))
        .d('cream', 0, 12, 22)
        .d('pink', 1, 6, 17, 7, 17, 20, 17, 21, 17);
    },
  ],
  wolf: [
    '狼',
    (p) => {
      head(p, 'gray', 'dark', 1);
      p.f(sym(poly(3, 16, 9, 15, 13, 18, 13, 25, 6, 22)), 'cream').on(
        sym(poly(1, 18, 5, 19, 3, 24, 0, 24)),
        'gray',
        2,
      );
      p.f(sym(rect(7, 13, 3, 2)), 'yellow')
        .k(sym(rect(9, 13, 1, 2)))
        .k(sym(line(6, 11, 10, 12)));
      p.k(rect(12, 18, 4, 2))
        .d('cream', 0, 12, 18)
        .k(rect(11, 22, 6, 1))
        .d('cream', 0, 11, 23, 16, 23);
    },
  ],
  frog: [
    '青蛙',
    (p) => {
      p.o(sym(ell(7, 7, 4.2)), 'green', { g: 0, s: 1 });
      p.o(blob(MID, 8, 21, 9, 25, 15, 24, 21, 19, 24, 8, 24, 3, 21, 2, 15, 6, 9), 'green');
      p.f(sym(ell(7, 7, 2.6)), 'cream')
        .k(sym(rect(6, 6, 3, 3)))
        .d('cream', 0, 6, 6, 19, 6);
      p.k(or(rect(9, 16, 10, 1), rect(8, 15, 1, 1), rect(19, 15, 1, 1))).d(
        'pink',
        1,
        5,
        15,
        6,
        15,
        21,
        15,
        22,
        15,
      );
      p.on(ell(MID, 21.6, 6, 2.4), 'cream');
    },
  ],
  chick: [
    '小雞',
    (p) => {
      p.k(sym(or(rect(10, 24, 1, 3), rect(8, 26, 3, 1))));
      p.o(ell(MID, 14.6, 10, 9.6), 'yellow', {}).o(sym(ell(3.4, 16, 2, 4)), 'yellow', {
        g: 0,
        s: 1,
      });
      p.k(or(line(13, 4, 12, 2), line(15, 4, 16, 1)));
      face(p, 12, 4, { mouth: 'none' }).o(poly(12, 14, 15, 14, 14, 17, 13, 17), 'orange', {
        g: 0,
        s: 1,
      });
    },
  ],
  penguin: [
    '企鵝',
    (p) => {
      p.o(sym(ell(9.6, 25, 2.8, 1.4)), 'orange', { g: 0, s: 1 });
      p.o(sym(ell(3.6, 16, 2, 5, 14)), 'blue', { g: 0, s: 1 });
      p.o(blob(MID, 2, 20, 5, 23, 13, 22, 22, 17, 25, 10, 25, 5, 22, 4, 13, 7, 5), 'blue');
      p.f(or(sym(ell(10, 11, 3.6, 3.6)), ell(MID, 18, 6, 6)), 'cream').on(
        rect(8, 22, 12, 3),
        'cream',
        2,
      );
      face(p, 10, 3, { mouth: 'none' }).f(poly(12, 12, 15, 12, 14, 14, 13, 14), 'orange');
    },
  ],
  duck: [
    '小黃鴨',
    (p) => {
      p.o(blob(4, 15, 9, 17, 14, 15, 19, 16, 25, 12, 25, 20, 20, 25, 9, 25, 4, 21), 'yellow', {
        g: 0,
      });
      p.o(ell(11, 9, 6.6, 6.4), 'yellow').f(rect(7, 14, 8, 3), 'yellow');
      p.o(ell(3.6, 11, 2.6, 1.6), 'orange', { g: 0, s: 1 })
        .k(rect(9, 8, 2, 2))
        .d('cream', 0, 9, 8)
        .d('pink', 1, 10, 12, 11, 12);
      p.o(blob(13, 18, 19, 17, 22, 18, 18, 22, 14, 21), 'yellow', { g: 0, s: 1 });
    },
  ],
  pig: [
    '小豬',
    (p) => {
      p.o(sym(poly(3, 4, 9, 6, 9, 10, 4, 11)), 'pink', { g: 0, s: 1 });
      p.o(ell(MID, 15, 11.4, 9.8), 'pink');
      p.k(sym(rect(7, 12, 2, 2))).d('cream', 0, 7, 12, 19, 12);
      p.o(ell(MID, 17, 4, 2.8), 'pink', { g: 0, s: 1 })
        .k(sym(rect(12, 16, 1, 2)))
        .d('red', 0, 5, 16, 6, 16, 21, 16, 22, 16);
    },
  ],
  hamster: [
    '倉鼠',
    (p) => {
      bear(p, 'orange', 'orange', 'pink');
      p.on(or(sym(ell(7, 19, 5, 4.6)), rect(10, 15, 8, 10)), 'cream').on(
        rect(5, 23, 18, 2),
        'cream',
        2,
      );
      face(p, 14, 5, { big: true }).o(sym(ell(10.6, 23, 1.6)), 'pink', { g: 0, s: 0 });
    },
  ],
  mouse: [
    '老鼠',
    (p) => {
      p.o(sym(ell(6, 8, 5)), 'gray', { g: 0, s: 1 }).f(sym(ell(6, 8, 2.8)), 'pink');
      p.o(blob(MID, 8, 20, 10, 22, 17, 17, 23, MID, 25, 10, 23, 5, 17, 7, 10), 'gray');
      face(p, 14, 3, { mouth: 'none' })
        .o(ell(MID, 21, 1.4, 1), 'pink', { g: 0, s: 0 })
        .k(sym(or(rect(3, 19, 4, 1), rect(4, 22, 4, 1))));
    },
  ],
  koala: [
    '無尾熊',
    (p) => {
      p.o(sym(ell(5, 10, 4.4)), 'gray', { g: 0, s: 1 }).f(sym(ell(5, 10, 2.2)), 'pink', 0);
      p.o(ell(MID, 15, 9, 9), 'gray');
      face(p, 13, 4, { mouth: 'none' })
        .o(box(12, 13, 4, 6, 1), 'dark', { s: 1, g: 1 })
        .d('ink', 0, 12, 21, 13, 21, 14, 21, 15, 21);
    },
  ],
  sheep: [
    '綿羊',
    (p) => {
      p.o(
        or(
          sym(ell(6, 9, 4.6)),
          ell(MID, 7, 5.4),
          sym(ell(5, 16, 4.4)),
          sym(ell(9, 21, 4.4)),
          ell(MID, 21, 5),
        ),
        'cream',
        { g: 0 },
      );
      p.o(sym(ell(4.6, 14, 2.6, 1.6, 20)), 'brown', { g: 0, s: 1 });
      p.o(blob(MID, 10, 18, 11, 19, 16, 17, 21, MID, 23, 10, 21, 8, 16, 9, 11), 'brown', {
        g: 0,
      }).f(or(ell(MID, 9, 4, 2)), 'cream');
      face(p, 14, 3, { mouth: 'smile' });
    },
  ],
  owl: [
    '貓頭鷹',
    (p) => {
      p.o(sym(poly(4, 2, 10, 6, 4, 12)), 'purple', { g: 0, s: 1 });
      p.o(blob(MID, 5, 20, 5, 24, 12, 23, 21, 18, 26, 9, 26, 4, 21, 3, 12, 7, 5), 'purple', {
        g: 0,
      });
      p.f(ell(MID, 21, 5, 4.6), 'cream', 1).on(
        from((x, y) => y > 17 && y % 3 === 0 && x % 3 === y % 2),
        'purple',
        0,
      );
      p.o(sym(ell(9, 11, 3.8)), 'cream', { g: 0, s: 0 })
        .k(sym(ell(10, 11, 1.6)))
        .d('cream', 0, 9, 10, 17, 10);
      p.o(poly(12, 13, 15, 13, 14, 17, 13, 17), 'yellow', { g: 0, s: 1 });
    },
  ],
  hedgehog: [
    '刺蝟',
    (p) => {
      p.o(
        or(
          ell(15, 14, 10, 9),
          ...[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const a = -2.7 + i * 0.5;
            const [x, y] = [15 + Math.cos(a) * 9, 14 + Math.sin(a) * 8.4];
            return poly(
              x - 2.4,
              y + 2,
              x + Math.cos(a) * 3.4,
              y + Math.sin(a) * 3.4,
              x + 2.4,
              y + 2,
            );
          }),
        ),
        'brown',
        { g: 0 },
      );
      p.on(
        from((x, y) => (x + y * 2) % 5 === 0 && y < 19),
        'brown',
        3,
      );
      p.o(blob(3, 18, 7, 13, 13, 13, 16, 19, 14, 24, 7, 24, 4, 22), 'cream', { g: 0 });
      p.k(rect(8, 17, 2, 2))
        .k(rect(1, 18, 3, 2))
        .d('pink', 1, 10, 20, 11, 20)
        .k(rect(5, 22, 3, 1))
        .o(ell(10, 25, 1.6, 1), 'cream', { g: 0, s: 0 })
        .o(ell(19, 24, 1.8, 1), 'cream', { g: 0, s: 0 });
    },
  ],
  turtle: [
    '烏龜',
    (p) => {
      p.o(or(ell(8, 22, 2.4), ell(19, 22, 2.4)), 'green', { g: 0, s: 1 });
      p.o(blob(19, 14, 21, 9, 25, 9, 27, 13, 25, 17, 21, 19), 'green', { g: 0, s: 1 })
        .k(rect(23, 11, 1, 2))
        .d('pink', 1, 24, 14, 25, 14);
      p.o(within(ell(11.5, 19, 10, 13), rect(0, 0, 28, 20)), 'mint');
      p.on(
        or(
          line(11, 6, 11, 9),
          line(7, 13, 11, 10, 15, 13),
          line(7, 13, 7, 19),
          line(15, 13, 15, 19),
          line(2, 13, 7, 13),
          line(15, 13, 21, 13),
        ),
        'mint',
        3,
      );
      p.o(box(1, 19, 21, 3, 1), 'yellow', { g: 0, s: 1 });
    },
  ],
  whale: [
    '鯨魚',
    (p) => {
      p.o(poly(19, 6, 22, 8, 23, 5, 27, 5, 26, 10, 24, 12, 23, 17, 18, 17), 'blue', { g: 0, s: 1 });
      p.o(blob(2, 17, 5, 11, 12, 9, 18, 12, 23, 13, 24, 18, 20, 24, 9, 25, 3, 22), 'blue');
      p.f(
        within(
          blob(2, 17, 5, 11, 12, 9, 18, 12, 23, 13, 24, 18, 20, 24, 9, 25, 3, 22),
          from((x, y) => y > 19 + (x - 4) * 0.12),
        ),
        'cream',
        1,
      );
      p.on(
        from((x, y) => y > 20 && x % 3 === 0 && x < 16),
        'cream',
        2,
      )
        .k(rect(7, 15, 2, 2))
        .d('cream', 0, 7, 15)
        .d('pink', 1, 9, 18, 10, 18);
      p.f(or(line(11, 7, 11, 4), line(10, 3, 8, 3, 7, 5), line(12, 3, 14, 3, 15, 5)), 'blue', 0).k(
        rect(11, 8, 1, 1),
      );
    },
  ],
  dolphin: [
    '海豚',
    (p) => {
      p.o(poly(12, 7, 19, 2, 18, 10), 'blue', { g: 0, s: 1 });
      p.o(poly(20, 19, 27, 18, 24, 23, 26, 27, 19, 24), 'blue', { g: 0, s: 1 });
      p.o(blob(1, 14, 6, 9, 12, 6, 19, 9, 23, 15, 23, 22, 20, 22, 17, 18, 11, 18, 6, 17), 'blue');
      p.f(blob(3, 15, 8, 14, 14, 15, 18, 18, 11, 17.4, 6, 16.6), 'cream')
        .k(rect(8, 11, 2, 2))
        .d('pink', 1, 9, 14, 10, 14);
      p.o(poly(11, 16, 16, 17, 12, 23), 'blue', { g: 0, s: 1 });
    },
  ],
  octopus: [
    '章魚',
    (p) => {
      for (const [x, y] of [
        [4, 23],
        [9, 25],
        [18, 25],
        [23, 23],
      ] as const)
        p.o(limb(x < 14 ? x + 3 : x - 3, 17, x, y, 2.2, 1.6), 'red', { g: 0, s: 1 });
      p.o(limb(MID, 18, MID, 25, 2, 1.4), 'red', { g: 0, s: 1 });
      p.o(ell(MID, 11.6, 10, 9.4), 'red');
      face(p, 12, 4, { mouth: 'none', big: true })
        .o(ell(MID, 16.6, 1.6, 1.4), 'pink', { g: 0, s: 0 })
        .k(rect(13, 16, 2, 1));
    },
  ],
  jellyfish: [
    '水母',
    (p) => {
      for (const x of [6, 10, 17, 21])
        p.o(
          chain([x, 14, 1], [x + 1, 18, 1], [x - 1, 22, 1], [x + 0.6, 26, 0.6]),
          x % 4 === 2 ? 'purple' : 'pink',
          { g: 0, s: 0, l: 0 },
        );
      p.o(within(ell(MID, 13, 11, 11), rect(0, 0, 28, 15)), 'purple').f(
        rect(4, 13, 20, 1),
        'pink',
        0,
      );
      face(p, 9, 4).d('pink', 1, 18, 4, 19, 5, 20, 7);
    },
  ],
  fish: [
    '小丑魚',
    (p) => {
      p.o(poly(19, 14, 26, 8, 25, 14, 26, 21), 'orange', { g: 0, s: 1 }).o(
        poly(8, 7, 17, 4, 17, 10),
        'orange',
        { g: 0, s: 1 },
      );
      p.o(ell(11.5, 14.4, 9.6, 6.8), 'orange');
      p.on(or(rect(9, 7, 3, 16), rect(17, 7, 2, 16)), 'cream', 1).on(
        or(rect(8, 7, 1, 16), rect(12, 7, 1, 16)),
        'orange',
        3,
      );
      p.k(rect(5, 12, 2, 2))
        .d('cream', 0, 5, 12)
        .k(line(2, 17, 4, 17));
    },
  ],
  crab: [
    '螃蟹',
    (p) => {
      p.o(sym(ell(5, 7, 3.8)), 'red', { g: 0, s: 1 })
        .clear(sym(poly(4, 2, 7, 2, 5.4, 7)))
        .k(sym(line(5, 7, 5, 5)));
      p.o(sym(limb(5, 12, 7, 15, 1.2)), 'red', { g: 0, s: 0, l: 0 }).k(
        sym(or(line(6, 21, 2, 23), line(7, 22, 4, 26), line(6, 19, 1, 19))),
      );
      p.o(sym(limb(11, 13, 10, 9, 0.6)), 'red', { g: 0, s: 0, l: 0 });
      p.o(ell(MID, 18, 9, 6), 'red');
      face(p, 16, 4, { mouth: 'smile' });
    },
  ],
  snail: [
    '蝸牛',
    (p) => {
      p.k(or(line(4, 12, 3, 7), line(8, 12, 9, 7)))
        .o(ell(3, 6, 1), 'cream', { g: 0, s: 0 })
        .o(ell(9, 6, 1), 'cream', { g: 0, s: 0 });
      p.o(blob(2, 13, 6, 11, 10, 13, 11, 20, 24, 21, 26, 24, 6, 24, 3, 20), 'cream', { g: 0 });
      p.o(ell(17, 13, 8.2), 'mint', {})
        .f(sub(ell(17, 13.4, 5), ell(16.6, 13, 3.4)), 'mint', 3)
        .f(ell(17, 13, 1.4), 'mint', 3)
        .f(rect(16, 15, 3, 1), 'mint', 1);
      p.k(rect(5, 15, 1, 2)).d('pink', 1, 6, 18, 7, 18);
    },
  ],
  bee: [
    '蜜蜂',
    (p) => {
      p.o(ell(11, 7, 3.6, 4.6, -20), 'blue', { g: 1, s: 1 }).o(ell(18, 7, 3.6, 4.6, 20), 'blue', {
        g: 1,
        s: 1,
      });
      p.o(ell(14, 17, 10, 7.4), 'yellow');
      p.on(or(rect(13, 8, 3, 18), rect(19, 8, 3, 18)), 'dark', 1).on(
        or(rect(13, 20, 3, 6), rect(19, 19, 3, 6)),
        'dark',
        2,
      );
      p.k(rect(8, 15, 1, 2))
        .k(or(line(25, 17, 27, 17), line(6, 10, 5, 7), line(9, 9, 8, 6)))
        .d('pink', 1, 9, 19, 10, 19)
        .k(rect(5, 18, 2, 1));
    },
  ],
  ladybug: [
    '瓢蟲',
    (p) => {
      p.k(
        or(
          line(10, 5, 8, 2),
          line(17, 5, 19, 2),
          line(4, 12, 1, 10),
          line(23, 12, 26, 10),
          line(3, 18, 0, 19),
          line(24, 18, 27, 19),
        ),
      );
      p.o(ell(MID, 7, 5.6, 4), 'dark', { g: 0 }).d(
        'cream',
        0,
        10,
        6,
        11,
        6,
        16,
        6,
        17,
        6,
        10,
        7,
        16,
        7,
      );
      p.o(ell(MID, 17, 9.6, 8.6), 'red').k(rect(13, 9, 2, 17));
      p.on(sym(or(ell(8, 14, 1.6), ell(9, 20, 1.6))), 'dark', 2);
    },
  ],
  butterfly: [
    '蝴蝶',
    (p) => {
      p.o(sym(blob(2, 5, 8, 4, 13, 12, 9, 16, 3, 14)), 'purple', { g: 1 }).o(
        sym(blob(5, 17, 11, 16, 12, 20, 9, 25, 5, 23)),
        'pink',
        { g: 0, s: 1 },
      );
      p.f(sym(ell(6, 9, 1.8)), 'yellow').f(sym(ell(8, 20.4, 1.2)), 'cream');
      p.k(or(line(12, 8, 10, 3), line(15, 8, 17, 3))).o(box(13, 9, 2, 14, 0), 'dark', {
        g: 0,
        s: 0,
      });
    },
  ],
  parrot: [
    '鸚鵡',
    (p) => {
      p.o(limb(2, 24, 25, 24, 1), 'brown', { g: 0, s: 1 });
      p.o(poly(16, 18, 22, 20, 20, 27, 17, 27), 'blue', { g: 0, s: 1 });
      p.o(blob(8, 4, 15, 2, 19, 6, 21, 14, 19, 21, 13, 23, 8, 19, 7, 11), 'red');
      p.o(blob(15, 10, 20, 11, 22, 17, 20, 22, 16, 18), 'green', { g: 0, s: 1 }).on(
        poly(17, 17, 22, 17, 21, 23, 18, 21),
        'yellow',
        1,
      );
      p.f(ell(11, 7.6, 2.6), 'cream')
        .k(rect(10, 7, 2, 2))
        .o(blob(3, 8, 7, 6, 8, 11, 5, 13, 4, 11), 'yellow', { g: 0, s: 1 });
    },
  ],
  snake: [
    '蛇',
    (p) => {
      p.o(chain([18, 7, 3], [22, 11, 3], [17, 14.6, 3], [8, 16, 3]), 'green', { g: 0 });
      p.o(chain([8, 16, 3], [5, 20, 3], [10, 23.4, 3], [19, 23.6, 2.4], [25, 21, 0.8]), 'green', {
        g: 0,
      });
      p.on(
        from((x, y) => y > 12 && (x + (y >> 1)) % 5 === 0),
        'green',
        3,
      );
      p.o(ell(12, 7, 6, 4.6), 'green')
        .k(rect(9, 6, 2, 2))
        .d('cream', 0, 9, 6)
        .d('red', 1, 5, 9, 4, 9, 3, 9, 2, 8, 2, 10)
        .d('pink', 1, 11, 9, 12, 9);
    },
  ],
};

import type { IconSet } from '../catalog';
import { box, ell, face, kit, MID, type Pen, sym, within } from '../pen';
import type { Ramp } from '../ramps';

const { rect, poly, limb, line, blob, or, sub, from, chain } = kit;
const stem = (p: Pen, x = MID, y0 = 14, y1 = 26) =>
  p.o(limb(x, y0, x, y1, 0.7), 'green', { g: 0, s: 1, l: 0 });
const pot = (p: Pen, ramp: Ramp, y = 18) => {
  p.o(poly(6, y + 2, 21, y + 2, 19, 26, 8, 26), ramp, { g: 0 });
  return p.o(box(5, y, 18, 3, 0), ramp, { g: 0, s: 1 });
};
/** n 瓣的花 */
const petals = (cx: number, cy: number, n: number, far: number, r: number, turn = -90) =>
  or(
    ...Array.from({ length: n }, (_, i) => {
      const a = ((turn + (i * 360) / n) * Math.PI) / 180;
      return ell(cx + Math.cos(a) * far, cy + Math.sin(a) * far, r);
    }),
  );

export const PLANTS: IconSet = {
  sakura: [
    '櫻花',
    (p) => {
      p.o(petals(MID, 14, 5, 7, 4.6), 'pink', { g: 0 });
      for (let i = 0; i < 5; i++) {
        const a = ((-90 + i * 72) * Math.PI) / 180;
        p.clear(ell(MID + Math.cos(a) * 12.4, 14 + Math.sin(a) * 12.4, 0.8)).on(
          limb(MID, 14, MID + Math.cos(a) * 6, 14 + Math.sin(a) * 6, 0.6),
          'red',
          1,
        );
      }
      p.f(ell(MID, 14, 2.2), 'yellow').d('yellow', 0, 13, 13);
    },
  ],
  tulip: [
    '鬱金香',
    (p) => {
      stem(p);
      p.o(blob(13, 25, 6, 22, 4, 14, 9, 17), 'green', { g: 0, s: 1 }).o(
        blob(14, 25, 21, 22, 23, 15, 18, 18),
        'green',
        { g: 0, s: 1 },
      );
      p.o(poly(7, 3, 11, 7, 13.5, 2, 16, 7, 20, 3, 20, 12, 17, 16, 10, 16, 7, 12), 'red');
    },
  ],
  rose: [
    '玫瑰',
    (p) => {
      stem(p);
      p.o(ell(20, 20, 4, 2.2, -25), 'green', { g: 0, s: 1 }).o(ell(8, 22, 3.6, 2, 25), 'green', {
        g: 0,
        s: 1,
      });
      p.o(ell(MID, 9, 7.8, 7.4), 'red');
      p.k(
        or(
          line(9, 6, 13, 4, 17, 6, 17, 9, 14, 11, 11, 9, 13, 7),
          line(6, 11, 10, 15),
          line(21, 10, 16, 15),
        ),
      );
    },
  ],
  sunflower: [
    '向日葵',
    (p) => {
      stem(p, MID, 15);
      p.o(ell(20, 22, 4, 2, -25), 'green', { g: 0, s: 1 }).o(ell(7, 22, 4, 2, 25), 'green', {
        g: 0,
        s: 1,
      });
      p.o(petals(MID, 10, 10, 6.6, 2.4), 'yellow', { g: 0 })
        .o(ell(MID, 10, 4.6), 'brown', { g: 0, s: 1 })
        .on(
          from((x, y) => (x + y) % 2 === 0 && (x - MID) ** 2 + (y - 10) ** 2 < 14),
          'brown',
          3,
        );
    },
  ],
  daisy: [
    '雛菊',
    (p) => {
      stem(p, MID, 15);
      p.o(ell(20, 23, 4, 2, -25), 'green', { g: 0, s: 1 });
      p.o(petals(MID, 10, 8, 6, 2.8, -67.5), 'cream', { g: 0, s: 1 })
        .on(
          or(
            ...Array.from({ length: 8 }, (_, i) =>
              limb(
                MID,
                10,
                MID + Math.cos((i * Math.PI) / 4) * 9,
                10 + Math.sin((i * Math.PI) / 4) * 9,
                0.6,
              ),
            ),
          ),
          'cream',
          3,
        )
        .o(ell(MID, 10, 3), 'yellow', { g: 1, s: 1 });
    },
  ],
  lavender: [
    '薰衣草',
    (p) => {
      for (const [x, y] of [
        [7, 9],
        [20, 8],
        [13.5, 4],
      ] as const) {
        p.o(limb(x, y + 8, 13.5, 26, 0.5), 'green', { g: 0, s: 0, l: 0 });
        p.o(or(ell(x, y, 1.8, 2), ell(x, y + 3.4, 2.6, 2), ell(x, y + 7, 2.6, 2)), 'purple', {
          g: 0,
          s: 1,
        });
      }
      p.o(box(10, 21, 8, 3, 1), 'pink', { g: 0, s: 1 });
    },
  ],
  lotus: [
    '蓮花',
    (p) => {
      p.o(ell(MID, 23, 12, 2.6), 'green', { g: 0, s: 1 });
      p.o(sym(blob(1, 13, 7, 13, 12, 21, 5, 21)), 'pink', { g: 0, s: 1 })
        .o(sym(blob(6, 7, 11, 10, 12, 21, 7, 19)), 'pink', { g: 0, s: 1 })
        .o(blob(MID, 4, 17.6, 11, 17, 20, 10, 20, 9.4, 11), 'pink');
    },
  ],
  hydrangea: [
    '繡球花',
    (p) => {
      p.o(sym(blob(2, 20, 8, 17, 13, 24, 7, 26)), 'green', { g: 0, s: 1 });
      p.o(ell(MID, 12, 10.4, 9), 'blue', { g: 0 });
      const ball = ell(MID, 12, 10.4, 9);
      p.tone(
        within(
          ball,
          from((x, y) =>
            [
              [0, 0],
              [1, 0],
              [0, 1],
              [-1, 0],
              [0, -1],
            ].some(([a, b]) => (x + a! + (((y + b!) / 6) | 0) * 3) % 6 === 2 && (y + b!) % 6 === 4),
          ),
        ),
        'purple',
      ).on(
        within(
          ball,
          from((x, y) => (x + ((y / 6) | 0) * 3) % 6 === 2 && y % 6 === 4),
        ),
        'cream',
        0,
      );
    },
  ],
  bouquet: [
    '花束',
    (p) => {
      p.o(ell(7, 8, 4), 'red', { g: 1 })
        .o(ell(20, 8, 4), 'yellow', { g: 1 })
        .o(ell(13.5, 5, 4), 'purple', { g: 1 })
        .o(ell(10, 12, 3.6), 'cream', { g: 0 })
        .o(ell(17.4, 12, 3.6), 'pink', { g: 1 });
      p.k(or(rect(7, 8, 1, 1), rect(20, 8, 1, 1), rect(13, 5, 1, 1))).f(ell(10, 12, 1), 'yellow');
      p.o(poly(4, 13, 10, 16, 14, 15, 18, 16, 23, 13, 16, 26, 11, 26), 'mint', { g: 0 })
        .o(sym(ell(10, 21, 2.4, 1.6, 20)), 'pink', { g: 0, s: 1 })
        .o(rect(13, 20, 2, 2), 'pink', { g: 0, s: 0 });
    },
  ],
  clover: [
    '四葉草',
    (p) => {
      p.o(chain([14, 14, 0.8], [16, 21, 0.8], [20, 25, 0.8]), 'green', { g: 0, s: 0, l: 0 });
      for (const [x, y] of [
        [8.6, 8],
        [18.4, 8],
        [8.6, 17.4],
        [18.4, 17.4],
      ] as const) {
        p.o(
          or(ell(x - 1.6, y, 3.2), ell(x + 1.6, y, 3.2), ell(x, y + (y < 12 ? -1.8 : 1.8), 3)),
          'green',
          { g: 1 },
        );
      }
      p.f(ell(13.5, 12.6, 1.4), 'green', 0);
    },
  ],
  sprout: [
    '新芽',
    (p) => {
      pot(p, 'orange');
      p.o(limb(MID, 9, MID, 17, 0.7), 'green', { g: 0, s: 0, l: 0 })
        .o(ell(8, 7, 5, 3, 25), 'green')
        .o(ell(19.4, 6, 5, 3, -25), 'green');
    },
  ],
  cactus: [
    '仙人掌',
    (p) => {
      pot(p, 'red', 20);
      p.o(chain([5.6, 9, 1.8], [5.6, 13, 1.8], [10, 14.4, 1.6]), 'green', { g: 0, s: 1 })
        .o(chain([22, 7, 1.8], [22, 11, 1.8], [17, 12.6, 1.6]), 'green', { g: 0, s: 1 })
        .o(box(10, 3, 8, 17, 3), 'green');
      p.on(or(rect(12, 6, 1, 13), rect(15, 5, 1, 14)), 'green', 0);
      p.o(rect(12, 2, 4, 2), 'pink', { g: 0, s: 0 });
    },
  ],
  succulent: [
    '多肉植物',
    (p) => {
      pot(p, 'blue');
      p.o(sym(blob(2, 10, 8, 11, 12, 18, 6, 17)), 'mint', { g: 0, s: 1 })
        .o(sym(blob(6, 4, 11, 8, 12, 17, 7, 13)), 'mint', { g: 0, s: 1 })
        .o(blob(MID, 3, 17, 9, 16, 17, 11, 17, 10, 9), 'mint');
      p.d('pink', 1, 13, 3, 14, 3, 13, 4, 14, 4, 6, 5, 21, 5, 3, 11, 24, 11);
    },
  ],
  monstera: [
    '龜背芋',
    (p) => {
      p.o(limb(14, 16, 14, 26, 0.7), 'green', { g: 0, s: 0, l: 0 });
      p.o(
        sub(
          blob(MID, 21, 6, 19, 2, 12, 6, 4, 13, 5, 14, 5, 21, 4, 25, 12, 21, 19),
          or(sym(poly(0, 10, 7, 11.4, 0, 12.6)), sym(poly(1, 16, 8, 15, 4, 19.6))),
        ),
        'green',
        {},
      );
      p.on(or(rect(13, 5, 1, 15), sym(line(12, 11, 7, 8)), sym(line(12, 16, 8, 14))), 'green', 0);
    },
  ],
  maple: [
    '楓葉',
    (p) => {
      p.k(line(14, 18, 14, 26));
      p.o(
        poly(
          13.5,
          1,
          17,
          7,
          20,
          5,
          19.4,
          11,
          25.6,
          8,
          24,
          13,
          26,
          15,
          19,
          20,
          14,
          20,
          13,
          20,
          8,
          20,
          1,
          15,
          3,
          13,
          1.4,
          8,
          7.6,
          11,
          7,
          5,
          10,
          7,
        ),
        'red',
        {},
      );
      p.on(or(rect(13, 6, 1, 14), sym(line(12, 17, 6, 12))), 'orange', 1);
    },
  ],
  acorn: [
    '橡果',
    (p) => {
      p.o(blob(6, 12, 21, 12, 20, 19, 14, 26, 13, 26, 7, 19), 'orange', { g: 1 });
      p.o(limb(14, 5, 15, 2, 0.8), 'brown', { g: 0, s: 0, l: 0 }).o(
        blob(3, 12, 6, 6, 13, 5, 21, 6, 24, 12, 13.5, 14),
        'brown',
        { g: 0 },
      );
      p.on(
        from((x, y) => y < 14 && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0)),
        'brown',
        2,
      );
      face(p, 17, 3, { mouth: 'none' });
    },
  ],
  mushroom: [
    '蘑菇',
    (p) => {
      p.o(blob(9, 15, 18, 15, 20, 23, 18, 26, 9, 26, 7, 23), 'cream', { g: 0 });
      p.o(blob(2, 14, 4, 7, 10, 3, 17, 3, 23, 7, 25, 14, 22, 17, 5, 17), 'red');
      p.f(ell(13, 7, 2.4), 'cream')
        .f(ell(6, 13, 1.6), 'cream')
        .f(ell(20, 11, 2), 'cream')
        .d('cream', 2, 14, 9, 13, 9, 21, 13);
      face(p, 19, 3, { mouth: 'none' });
    },
  ],
  pine: [
    '松樹',
    (p) => {
      p.o(rect(12, 21, 4, 5), 'brown', { g: 0, s: 1 });
      p.o(poly(13.5, 11, 24, 22, 3, 22), 'green', { g: 0 })
        .o(poly(13.5, 6, 22, 16, 5, 16), 'green', { g: 0 })
        .o(poly(13.5, 1, 20, 10, 7, 10), 'green', { g: 0 });
    },
  ],
  tree: [
    '大樹',
    (p) => {
      p.o(poly(11, 15, 16, 15, 17, 26, 10, 26), 'brown', { g: 0 });
      p.o(or(ell(8, 12, 6), ell(19, 12, 6), ell(13.5, 7, 6.4)), 'green');
      p.on(or(ell(9, 14, 1.4), ell(17, 7, 1.4), ell(20, 13, 1)), 'green', 0)
        .f(ell(7, 10, 1), 'red')
        .f(ell(17, 12, 1), 'red')
        .f(ell(12, 6, 1), 'red');
    },
  ],
  bamboo: [
    '竹子',
    (p) => {
      p.o(rect(8, 2, 4, 24), 'green', { g: 0, s: 1 }).o(rect(17, 7, 4, 19), 'green', {
        g: 0,
        s: 1,
      });
      p.k(or(rect(8, 9, 4, 1), rect(8, 17, 4, 1), rect(17, 13, 4, 1), rect(17, 20, 4, 1)));
      p.o(ell(4, 6, 3.4, 1.4, 30), 'green', { g: 0, s: 0 })
        .o(ell(15, 5, 3, 1.4, -30), 'green', { g: 0, s: 0 })
        .o(ell(24, 10, 2.4, 1.2, -40), 'green', { g: 0, s: 0 });
    },
  ],
  pumpkin: [
    '南瓜',
    (p) => {
      p.o(limb(14, 8, 16, 3, 1.4), 'green', { g: 0, s: 1 });
      p.o(sym(ell(6.6, 16, 5, 8)), 'orange', { g: 0 })
        .o(sym(ell(10, 16, 4.6, 8.8)), 'orange', { g: 0 })
        .o(ell(MID, 16, 4, 9), 'orange', { g: 1 });
    },
  ],
  carrot: [
    '胡蘿蔔',
    (p) => {
      p.o(limb(18, 9, 22, 2, 1.2), 'green', { g: 0, s: 1 })
        .o(limb(19, 9, 26, 6, 1.2), 'green', { g: 0, s: 1 })
        .o(limb(17, 8, 17, 2, 1.2), 'green', { g: 0, s: 1 });
      p.o(poly(14, 7, 20, 9, 21, 14, 3, 25, 2, 24), 'orange', {});
      p.on(or(line(13, 12, 15, 14), line(9, 17, 11, 19), line(17, 13, 19, 12)), 'orange', 3);
    },
  ],
  terrarium: [
    '玻璃盆景',
    (p) => {
      p.o(box(3, 7, 22, 19, 5), 'blue', { g: 0 });
      p.f(box(5, 9, 18, 15, 4), 'blue', 0);
      p.f(within(box(5, 9, 18, 15, 4), rect(0, 19, 28, 9)), 'brown').f(rect(6, 19, 16, 1), 'green');
      p.o(blob(10, 18, 8, 13, 12, 11, 14, 18), 'green', { g: 0, s: 1 }).o(
        blob(14, 18, 16, 10, 20, 13, 18, 18),
        'mint',
        { g: 0, s: 1 },
      );
      p.d('cream', 0, 6, 12, 6, 13, 7, 11, 7, 10).o(box(8, 3, 12, 4, 1), 'brown', { g: 0, s: 1 });
    },
  ],
  bonsai: [
    '盆栽',
    (p) => {
      p.o(box(5, 21, 18, 5, 1), 'purple', { g: 0 });
      p.o(chain([13, 21, 2], [15, 16, 1.6], [11, 12, 1.4], [14, 8, 1.2]), 'brown', {
        g: 0,
        s: 1,
      }).o(limb(14, 15, 21, 13, 1.2), 'brown', { g: 0, s: 1 });
      p.o(ell(13, 6, 7, 3.6), 'green')
        .o(ell(21, 12.6, 4.4, 2.6), 'green', { g: 0 })
        .o(ell(6.4, 14, 4, 2.4), 'green', { g: 0 });
    },
  ],
};

import type { IconSet } from '../catalog';
import { box, ell, face, kit, MID, sym, within } from '../pen';

const { rect, poly, limb, line, blob, or, sub, from, chain } = kit;

export const DESK: IconSet = {
  camera: [
    '相機',
    (p) => {
      p.o(rect(9, 4, 9, 5), 'dark', { g: 0, s: 1 })
        .o(rect(20, 6, 4, 3), 'red', { g: 0, s: 1 })
        .o(box(2, 8, 24, 16, 1), 'cream', { g: 0 })
        .tone(rect(2, 13, 24, 7), 'mint');
      p.o(ell(MID, 16, 6), 'gray', { g: 0, s: 1 })
        .o(ell(MID, 16, 3.8), 'blue', { s: 2 })
        .f(rect(21, 10, 3, 2), 'yellow', 0)
        .f(rect(4, 10, 2, 2), 'red');
    },
  ],
  polaroid: [
    '拍立得照片',
    (p) => {
      p.o(poly(6, 2, 24, 5, 21, 26, 3, 23), 'cream', { g: 0 });
      p.k(poly(7, 4, 22, 6.6, 20, 20, 5, 17.6)).f(
        poly(8, 5, 21, 7.4, 19.4, 18.6, 6.4, 16.6),
        'blue',
        0,
      );
      p.f(
        within(
          poly(8, 5, 21, 7.4, 19.4, 18.6, 6.4, 16.6),
          from((x, y) => y > 13 + Math.sin(x * 0.9) * 1.4),
        ),
        'green',
      ).f(ell(17, 10, 1.6), 'yellow');
    },
  ],
  radio: [
    '收音機',
    (p) => {
      p.k(line(20, 7, 25, 1)).o(box(2, 8, 24, 16, 2), 'orange', {});
      p.k(ell(9, 16, 5))
        .f(ell(9, 16, 4), 'cream')
        .on(
          from((x, y) => (x + y) % 2 === 0 && (x - 9) ** 2 + (y - 16) ** 2 < 17),
          'brown',
          2,
        );
      p.k(rect(16, 11, 8, 4))
        .f(rect(17, 12, 6, 2), 'yellow', 0)
        .d('red', 1, 20, 12, 20, 13)
        .o(ell(18, 19, 1.4), 'cream', { g: 0, s: 0 })
        .o(ell(22.4, 19, 1.4), 'cream', { g: 0, s: 0 });
    },
  ],
  tv: [
    '老電視',
    (p) => {
      p.k(or(line(13, 6, 8, 1), line(14, 6, 19, 1))).k(sym(line(7, 25, 6, 27)));
      p.o(box(2, 6, 24, 18, 2), 'brown', { g: 0 })
        .k(box(4, 8, 15, 14, 1))
        .f(box(5, 9, 13, 12, 1), 'mint', 0)
        .on(
          from((x, y) => x < 18 && x > 4 && y > 8 && y < 21 && y % 3 === 0),
          'mint',
          1,
        );
      p.o(ell(22, 11, 1.4), 'yellow', { g: 0, s: 0 })
        .o(ell(22, 15, 1.4), 'yellow', { g: 0, s: 0 })
        .k(or(rect(21, 19, 3, 1), rect(21, 21, 3, 1)))
        .d('cream', 0, 7, 10, 8, 10, 7, 11);
    },
  ],
  cassette: [
    '錄音帶',
    (p) => {
      p.o(box(2, 6, 24, 17, 1), 'pink', { g: 0 })
        .f(rect(4, 8, 20, 9), 'cream')
        .f(rect(4, 8, 20, 2), 'yellow');
      p.k(box(6, 11, 16, 5, 1))
        .f(sym(ell(9, 13, 1)), 'cream')
        .k(sym(rect(9, 13, 1, 1)))
        .f(rect(12, 12, 4, 3), 'dark', 0);
      p.o(poly(8, 19, 19, 19, 21, 23, 6, 23), 'pink', { g: 0, s: 1 }).k(sym(rect(10, 21, 1, 1)));
    },
  ],
  record: [
    '黑膠唱片',
    (p) => {
      p.o(ell(MID, 14, 11.8), 'dark', { g: 0 })
        .f(sub(ell(MID, 14, 9), ell(MID, 14, 8.2)), 'dark', 3)
        .f(sub(ell(MID, 14, 6.8), ell(MID, 14, 6)), 'dark', 3);
      p.f(
        within(
          sub(ell(MID, 14, 10.6), ell(MID, 14, 5.4)),
          from((x, y) => x - MID < 0 && y - 14 < 0 && Math.abs(x - MID - (y - 14)) < 2.4),
        ),
        'dark',
        0,
      );
      p.f(ell(MID, 14, 4), 'red')
        .f(rect(10, 16, 8, 2), 'red', 2)
        .f(ell(MID, 14, 1), 'cream')
        .k(rect(13, 14, 1, 1));
    },
  ],
  headphones: [
    '耳機',
    (p) => {
      p.o(
        sub(within(ell(MID, 14, 11.4, 11), rect(0, 0, 28, 16)), ell(MID, 14.6, 8.4, 8.4)),
        'purple',
        { g: 1, s: 1 },
      );
      p.o(sym(box(2, 13, 6, 11, 2)), 'purple', { g: 1 }).o(sym(rect(7, 14, 2, 9)), 'dark', {
        g: 0,
        s: 1,
      });
    },
  ],
  phone: [
    '手機',
    (p) => {
      p.o(box(7, 1, 14, 25, 1), 'dark', { g: 0 }).f(rect(8, 4, 12, 19), 'blue', 0);
      p.f(rect(8, 4, 12, 3), 'blue')
        .o(box(10, 9, 8, 5, 1), 'cream', { g: 0, s: 0 })
        .f(rect(11, 11, 5, 1), 'gray')
        .f(box(9, 17, 7, 3, 1), 'mint')
        .k(rect(12, 24, 4, 1))
        .d('cream', 0, 9, 5, 10, 5)
        .d('red', 1, 19, 8);
    },
  ],
  laptop: [
    '筆電',
    (p) => {
      p.o(box(4, 4, 20, 15, 1), 'gray', { g: 0 }).f(rect(6, 6, 16, 11), 'dark', 2);
      p.f(rect(8, 8, 6, 1), 'mint')
        .f(rect(8, 10, 9, 1), 'pink')
        .f(rect(10, 12, 5, 1), 'yellow')
        .f(rect(8, 14, 3, 1), 'mint');
      p.o(poly(3, 20, 24, 20, 26, 24, 1, 24), 'gray', { g: 0, s: 1 }).on(
        from((x, y) => y === 21 && x > 4 && x < 23 && x % 2 === 0),
        'gray',
        3,
      );
    },
  ],
  clock: [
    '鬧鐘',
    (p) => {
      p.o(sym(ell(7, 5, 3.6, 2.6, -35)), 'yellow', { g: 1, s: 1 })
        .k(rect(13, 2, 2, 3))
        .o(sym(limb(8, 22, 5, 26, 0.8)), 'dark', { g: 0, s: 0 });
      p.o(ell(MID, 15, 9.8), 'red', { g: 1 })
        .f(ell(MID, 15, 7.4), 'cream')
        .f(within(ell(MID, 15, 7.4), rect(16, 17, 8, 8)), 'cream', 2);
      p.k(or(rect(13, 10, 1, 6), line(13, 15, 17, 17))).d(
        'red',
        1,
        13,
        8,
        14,
        8,
        13,
        22,
        14,
        22,
        6,
        15,
        21,
        15,
      );
    },
  ],
  lamp: [
    '檯燈',
    (p) => {
      p.o(box(5, 23, 13, 3, 1), 'mint', { g: 0, s: 1 });
      p.k(or(line(11, 23, 7, 14, 15, 7), line(12, 23, 8, 14, 15, 8)));
      p.f(poly(15, 13, 25, 13, 27, 20, 12, 20), 'yellow', 0);
      p.o(poly(16, 3, 21, 3, 26, 12, 13, 12), 'mint', {}).o(ell(19.5, 13, 2.4, 1.4), 'yellow', {
        g: 0,
        s: 0,
      });
    },
  ],
  candle: [
    '蠟燭',
    (p) => {
      p.o(blob(13.5, 1, 17, 6, 16, 10, 11, 10, 10, 6), 'yellow', { g: 0, s: 0 })
        .f(ell(13.5, 7.6, 1.4, 1.8), 'orange')
        .k(rect(13, 10, 1, 2));
      p.o(rect(9, 12, 10, 12), 'cream', { g: 0 }).on(
        or(rect(9, 14, 2, 4), rect(16, 14, 2, 6), rect(12, 14, 1, 2)),
        'cream',
        2,
      );
      p.o(box(4, 22, 20, 4, 1), 'yellow', { g: 1 });
    },
  ],
  pencil: [
    '鉛筆',
    (p) => {
      p.o(poly(3, 25, 5, 18, 10, 23), 'cream', { g: 0, s: 0 }).k(poly(2, 26, 3, 22, 6, 25));
      p.o(poly(5, 18, 18, 5, 23, 10, 10, 23), 'yellow', { g: 0 })
        .o(poly(17, 6, 20, 3, 25, 8, 22, 11), 'pink', { g: 0, s: 1 })
        .on(poly(16, 7, 18, 5, 23, 10, 21, 12), 'gray', 1);
      p.on(line(7, 19, 18, 8), 'yellow', 0);
    },
  ],
  pen: [
    '鋼筆',
    (p) => {
      p.o(poly(2, 26, 5, 17, 11, 23), 'yellow', { g: 0, s: 1 }).k(line(3, 25, 7, 21));
      p.o(poly(6, 16, 19, 3, 25, 9, 12, 22), 'purple', {}).on(
        poly(11, 11, 13, 9, 19, 15, 17, 17),
        'yellow',
        1,
      );
    },
  ],
  brush: [
    '畫筆',
    (p) => {
      p.o(limb(12, 16, 24, 4, 1.6), 'orange', { g: 0, s: 1 }).o(
        poly(8, 15, 12, 11, 17, 16, 13, 20),
        'gray',
        { g: 0, s: 1 },
      );
      p.o(blob(8, 15, 13, 20, 10, 24, 3, 26, 2, 25, 4, 18), 'blue', {}).f(
        blob(2, 25, 4, 21, 7, 23, 6, 26),
        'pink',
      );
    },
  ],
  scissors: [
    '剪刀',
    (p) => {
      p.o(poly(5, 1, 8, 2, 17, 17, 14, 18), 'gray', { g: 0, s: 1 }).o(
        poly(22, 1, 19, 2, 10, 17, 13, 18),
        'gray',
        { g: 0, s: 1 },
      );
      p.o(sub(ell(7, 21, 4.4), ell(7, 21, 2)), 'red', { g: 0, s: 1 })
        .o(sub(ell(20, 21, 4.4), ell(20, 21, 2)), 'red', { g: 0, s: 1 })
        .k(rect(13, 13, 2, 2));
    },
  ],
  notebook: [
    '筆記本',
    (p) => {
      p.o(box(5, 2, 19, 24, 1), 'pink', { g: 0 })
        .f(rect(9, 6, 11, 7), 'cream')
        .f(rect(11, 8, 7, 1), 'gray', 2)
        .f(rect(11, 10, 5, 1), 'gray', 2);
      p.a(12, 17, ['rr.rr', 'rrrrr', '.rrr.', '..r..'], { r: ['cream'] });
      for (const y of [5, 10, 15, 20]) p.o(rect(3, y, 4, 2), 'gray', { g: 0, s: 0 });
    },
  ],
  book: [
    '書',
    (p) => {
      p.o(box(4, 2, 20, 24, 1), 'blue', { g: 0 })
        .k(rect(6, 21, 18, 4))
        .f(rect(7, 22, 17, 2), 'cream')
        .on(rect(7, 23, 17, 1), 'cream', 2)
        .f(rect(6, 2, 1, 19), 'blue', 3);
      p.f(box(10, 7, 10, 7, 1), 'yellow')
        .f(rect(12, 9, 6, 1), 'yellow', 3)
        .f(rect(13, 11, 4, 1), 'yellow', 3);
    },
  ],
  letter: [
    '信',
    (p) => {
      p.o(box(2, 6, 24, 17, 0), 'cream', { g: 0 });
      p.k(or(line(3, 7, 13, 16), line(24, 7, 14, 16))).on(
        or(line(3, 22, 10, 15), line(24, 22, 17, 15)),
        'cream',
        3,
      );
      p.o(ell(MID, 15.6, 2.8), 'red', { g: 1, s: 1 });
    },
  ],
  scroll: [
    '畢業證書',
    (p) => {
      p.o(poly(3, 17, 18, 4, 24, 10, 9, 24), 'cream', { g: 0 })
        .o(ell(6, 20.6, 3.8, 4.2, 45), 'cream', { g: 0, s: 1 })
        .k(or(line(5, 19, 7, 21), line(7, 19, 5, 21)));
      p.o(poly(11, 10, 14, 7.6, 20, 14, 17, 16.6), 'red', { g: 0, s: 1 })
        .o(ell(18, 15, 2), 'red', { g: 1, s: 0 })
        .o(poly(17, 17, 19, 23, 21, 21, 24, 21, 20, 15), 'red', { g: 0, s: 1 });
    },
  ],
  glasses: [
    '眼鏡',
    (p) => {
      p.o(sym(sub(ell(7, 15, 5.4), ell(7, 15, 3.8))), 'red', { g: 0, s: 1 })
        .f(sym(ell(7, 15, 3.4)), 'blue', 0)
        .d('cream', 0, 5, 13, 6, 13, 5, 14, 18, 13, 19, 13, 18, 14)
        .o(rect(12, 13, 4, 1), 'red', { g: 0, s: 0 })
        .k(sym(line(1, 13, 1, 9, 3, 8)));
    },
  ],
  umbrella: [
    '雨傘',
    (p) => {
      p.o(chain([13.5, 12, 0.6], [13.5, 23, 0.6], [16, 25, 0.6], [18, 22.6, 0.6]), 'brown', {
        g: 0,
        s: 0,
        l: 0,
      });
      p.o(
        sub(
          within(ell(MID, 14, 12, 11.4), rect(0, 0, 28, 14)),
          ell(5, 14.6, 2.6, 2),
          ell(13.5, 14.6, 3, 2),
          ell(22, 14.6, 2.6, 2),
        ),
        'blue',
        {},
      );
      p.on(or(line(9, 13, 11, 6, 13, 3), line(18, 13, 16, 6, 14, 3)), 'blue', 3).k(
        rect(13, 1, 2, 2),
      );
    },
  ],
  suitcase: [
    '行李箱',
    (p) => {
      p.o(sub(box(9, 3, 10, 6, 1), rect(11, 5, 6, 4)), 'brown', { g: 0, s: 1 });
      p.o(box(2, 8, 24, 17, 2), 'orange', {})
        .on(sym(rect(6, 8, 3, 17)), 'brown', 1)
        .f(rect(12, 14, 4, 3), 'yellow')
        .k(rect(13, 15, 2, 1));
      p.f(ell(11, 21, 1.4), 'mint')
        .f(rect(16, 19, 4, 3), 'blue')
        .d('cream', 0, 17, 20);
    },
  ],
  plane: [
    '紙飛機',
    (p) => {
      p.o(poly(1, 12, 26, 2, 19, 23, 12, 17), 'cream', { g: 0, s: 0 })
        .f(poly(26, 2, 12, 17, 12, 24, 15, 19), 'cream', 3)
        .k(line(25, 3, 12, 17))
        .k(or(line(12, 17, 12, 24), line(12, 24, 15, 20)));
      p.on(poly(25, 3, 19, 22, 14, 18), 'cream', 2);
    },
  ],
  plug: [
    '充電器',
    (p) => {
      p.o(sym(rect(10, 1, 2, 6)), 'gray', { g: 0, s: 1 })
        .o(poly(7, 7, 20, 7, 20, 14, 17, 18, 10, 18, 7, 14), 'dark', { g: 1 })
        .o(chain([13.5, 19, 0.8], [13.5, 22, 0.8], [18, 24, 0.8], [25, 23, 0.8]), 'dark', {
          g: 0,
          s: 0,
          l: 0,
        })
        .a(12, 9, ['..y', '.yy', 'yyy', '.y.', 'y..'], { y: ['yellow'] });
    },
  ],
  trash: [
    '垃圾桶',
    (p) => {
      p.o(poly(5, 9, 22, 9, 20, 26, 7, 26), 'gray', { g: 0 }).on(
        or(rect(10, 12, 1, 11), rect(14, 12, 1, 11), rect(17, 12, 1, 11)),
        'gray',
        3,
      );
      p.o(box(3, 6, 22, 3, 1), 'gray', { g: 0, s: 1 }).o(rect(11, 3, 6, 2), 'gray', { g: 0, s: 1 });
    },
  ],
  bed: [
    '床',
    (p) => {
      p.o(box(2, 4, 4, 21, 1), 'brown', { g: 0, s: 1 })
        .o(rect(6, 18, 19, 4), 'brown', { g: 0, s: 1 })
        .o(rect(23, 14, 3, 11), 'brown', { g: 0, s: 1 });
      p.o(box(6, 9, 8, 7, 1), 'cream', { g: 0 })
        .o(box(6, 13, 18, 6, 2), 'blue', { g: 1 })
        .on(rect(6, 13, 4, 5), 'cream', 1);
    },
  ],
  bath: [
    '浴缸',
    (p) => {
      p.o(ell(9, 9, 3), 'cream', { g: 1, s: 1 })
        .o(ell(15, 8, 4), 'cream', { g: 1, s: 1 })
        .o(ell(20, 10, 2.4), 'cream', { g: 0, s: 1 });
      p.o(sym(ell(7, 24, 1.8)), 'yellow', { g: 0, s: 1 })
        .o(blob(2, 13, 25, 13, 24, 20, 20, 24, 7, 24, 3, 20), 'pink', {})
        .o(box(1, 11, 26, 3, 1), 'pink', { g: 0, s: 1 });
    },
  ],
  mug: [
    '馬克杯小貓',
    (p) => {
      p.o(sub(ell(21, 17, 4.6), ell(21, 17, 2.2)), 'mint', { g: 0, s: 1 })
        .o(sym(poly(6, 8, 7, 4, 11, 8)), 'orange', { g: 0, s: 0 })
        .o(box(6, 6, 14, 8, 3), 'orange', { g: 0 });
      face(p, 8, 2, { cx: 12.5, mouth: 'none' }).k(rect(12, 10, 2, 1));
      p.o(box(4, 12, 17, 13, 2), 'mint', {}).o(sym(rect(7, 12, 2, 2)), 'orange', {
        g: 0,
        s: 0,
        l: 0,
      });
    },
  ],
};

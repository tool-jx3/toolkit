import type { IconSet } from '../catalog';
import { box, ell, face, kit, MID, type Pen, sym, within } from '../pen';
import type { Ramp } from '../ramps';

const { rect, poly, line, blob, or, sub, from, limb } = kit;

/** 肩膀與衣服 */
const body = (p: Pen, ramp: Ramp) => p.o(box(5, 21, 18, 6, 2), ramp, { g: 0 });
/** 臉：奶白偏橘的皮膚 */
const skin = (p: Pen) => {
  p.o(blob(6, 9, 13.5, 6, 21, 9, 21.6, 16, 18, 21, 13.5, 22, 9, 21, 5.4, 16), 'orange', {
    g: 0,
    s: 0,
    l: 0,
  });
  const m = blob(6, 9, 13.5, 6, 21, 9, 21.6, 16, 18, 21, 13.5, 22, 9, 21, 5.4, 16);
  return p.f(m, 'orange', 0).on(within(m, rect(8, 20, 12, 3)), 'orange', 1);
};
const eyes = (p: Pen, mouth: 'smile' | 'flat' | 'none' | 'w' = 'smile') =>
  face(p, 14, 3, { mouth });
/** 短頭髮（瀏海） */
const short = (p: Pen, ramp: Ramp) =>
  p.o(
    blob(4, 13, 5, 6, 10, 2, 17, 2, 22, 6, 23, 13, 20, 12, 17, 9, 12, 11, 8, 10, 6, 13),
    ramp,
    {},
  );
/** 長頭髮：畫在臉的後面 */
const long = (p: Pen, ramp: Ramp) =>
  p.o(blob(13.5, 2, 21, 5, 24, 12, 24, 23, 3, 23, 3, 12, 6, 5), ramp, { g: 0 });

export const PEOPLE: IconSet = {
  hero: [
    '勇者',
    (p) => {
      p.o(poly(3, 19, 24, 19, 26, 27, 1, 27), 'red', { g: 0 });
      body(p, 'blue');
      skin(p);
      eyes(p);
      short(p, 'brown')
        .o(rect(5, 9, 18, 2), 'yellow', { g: 0, s: 0 })
        .f(rect(13, 9, 2, 2), 'red');
    },
  ],
  knightman: [
    '騎士',
    (p) => {
      body(p, 'gray');
      p.o(poly(5, 10, 8, 4, 13.5, 2, 19, 4, 22, 10, 22, 20, 17, 24, 10, 24, 5, 20), 'gray', {})
        .k(rect(7, 12, 14, 4))
        .f(sym(rect(9, 13, 2, 2)), 'blue', 0)
        .k(or(rect(13, 16, 2, 7), sym(rect(9, 18, 2, 1)), sym(rect(9, 20, 2, 1))))
        .o(blob(13, 2, 18, 0, 24, 3, 24, 9, 20, 5), 'red', { g: 0, s: 1 });
    },
  ],
  mage: [
    '法師',
    (p) => {
      body(p, 'blue');
      skin(p);
      p.o(blob(5, 16, 10, 18, 13.5, 17, 17, 18, 22, 16, 19, 23, 13.5, 27, 8, 23), 'cream', {
        g: 0,
        s: 1,
      }).k(rect(12, 20, 4, 1));
      eyes(p, 'none');
      p.f(sym(rect(8, 12, 3, 1)), 'cream');
      p.o(poly(7, 7, 11, 2, 18, -1, 17, 2, 20, 7), 'blue', {})
        .o(ell(MID, 8, 12, 1.6), 'blue', { g: 0, s: 1 })
        .d('yellow', 1, 13, 3, 12, 4, 13, 4, 14, 4, 13, 5, 16, 2);
    },
  ],
  thief: [
    '盜賊',
    (p) => {
      p.o(blob(13.5, 1, 21, 4, 24, 12, 23, 20, 25, 27, 2, 27, 4, 20, 3, 12, 6, 4), 'dark', {});
      const m = blob(7, 10, 13.5, 7, 20, 10, 20, 17, 13.5, 21, 7, 17);
      p.k(kit.grow(m))
        .f(m, 'orange', 0)
        .k(sym(rect(9, 12, 2, 2)))
        .f(within(m, rect(6, 16, 16, 8)), 'red')
        .on(within(m, rect(14, 16, 8, 8)), 'red', 2);
    },
  ],
  priest: [
    '神官',
    (p) => {
      long(p, 'yellow');
      body(p, 'cream')
        .f(rect(13, 22, 2, 5), 'yellow')
        .f(rect(11, 23, 6, 1), 'yellow');
      skin(p);
      eyes(p);
      short(p, 'yellow')
        .o(poly(8, 7, 8, 2, 13.5, 0, 19, 2, 19, 7), 'cream', { g: 0, s: 1 })
        .f(or(rect(13, 2, 2, 5), rect(12, 3, 4, 1)), 'yellow');
    },
  ],
  archer: [
    '弓手',
    (p) => {
      body(p, 'green');
      p.o(sym(poly(1, 13, 6, 12, 6, 16)), 'orange', { g: 0, s: 0 }).f(
        sym(poly(2, 13, 6, 13, 6, 15)),
        'orange',
        0,
      );
      skin(p);
      eyes(p);
      short(p, 'yellow')
        .o(blob(4, 9, 8, 4, 16, 3, 22, 6, 23, 9, 14, 8), 'green', { g: 1 })
        .o(poly(17, 5, 22, 0, 25, 1, 22, 7), 'red', { g: 0, s: 0 });
    },
  ],
  ninja: [
    '忍者',
    (p) => {
      body(p, 'dark');
      p.o(poly(21, 8, 27, 5, 26, 9, 27, 12, 21, 11), 'red', { g: 0, s: 1 })
        .o(ell(MID, 13, 9.4, 9.4), 'dark', {})
        .f(box(6, 11, 16, 6, 1), 'orange', 0)
        .k(sym(rect(9, 13, 2, 2)))
        .k(sym(line(7, 11, 11, 12)))
        .o(rect(5, 7, 18, 3), 'red', { g: 0, s: 1 })
        .f(rect(11, 7, 6, 3), 'gray');
    },
  ],
  pirate: [
    '海盜',
    (p) => {
      body(p, 'red').f(sym(rect(12, 22, 2, 5)), 'cream');
      skin(p);
      p.k(rect(16, 13, 4, 4))
        .k(line(5, 11, 17, 14))
        .k(rect(9, 14, 1, 2))
        .k(rect(11, 18, 6, 1))
        .o(blob(1, 11, 5, 6, 13.5, 1, 22, 6, 26, 11, 20, 10, 13.5, 9, 7, 10), 'dark', {})
        .a(11, 4, ['.www.', 'w.w.w', '.www.', '.w.w.'], { w: ['cream', 0] });
    },
  ],
  king: [
    '國王',
    (p) => {
      p.o(poly(2, 20, 25, 20, 27, 27, 0, 27), 'red', { g: 0 }).f(rect(7, 21, 14, 3), 'cream');
      skin(p);
      eyes(p, 'none');
      p.o(blob(5, 15, 9, 18, 13.5, 17, 18, 18, 22, 15, 20, 22, 13.5, 26, 7, 22), 'brown', { g: 0 })
        .k(rect(12, 19, 4, 1))
        .o(poly(5, 2, 9, 6, 13.5, 1, 18, 6, 22, 2, 22, 11, 5, 11), 'yellow', {})
        .f(rect(13, 8, 2, 2), 'red')
        .f(sym(rect(8, 8, 2, 2)), 'blue');
    },
  ],
  princess: [
    '公主',
    (p) => {
      long(p, 'pink');
      body(p, 'cream').f(ell(MID, 23, 1.4), 'red');
      skin(p);
      eyes(p);
      short(p, 'pink')
        .o(poly(8, 5, 7, 1, 11, 3, 13.5, 0, 16, 3, 20, 1, 19, 5), 'yellow', { g: 0, s: 1 })
        .d('red', 1, 13, 3, 14, 3);
    },
  ],
  detective: [
    '偵探',
    (p) => {
      body(p, 'brown')
        .f(sym(poly(9, 21, 13, 21, 13, 27)), 'brown', 0)
        .f(rect(13, 22, 2, 5), 'red');
      skin(p);
      eyes(p, 'flat');
      p.o(sym(rect(4, 9, 2, 6)), 'brown', { g: 0, s: 0 })
        .o(blob(4, 9, 7, 3, 13.5, 1, 20, 3, 23, 9, 13.5, 7), 'orange', { g: 1 })
        .o(ell(MID, 9, 11.4, 1.8), 'orange', { g: 0, s: 1 })
        .on(
          from((x, y) => y < 8 && x % 4 === 1),
          'orange',
          2,
        )
        .f(rect(7, 6, 14, 1), 'brown', 2);
    },
  ],
  police: [
    '警察',
    (p) => {
      body(p, 'blue')
        .f(rect(13, 22, 2, 5), 'dark', 2)
        .f(ell(18, 24, 1), 'yellow');
      skin(p);
      eyes(p, 'flat');
      p.o(sym(rect(5, 9, 1, 5)), 'dark', { g: 0, s: 0 })
        .o(blob(3, 6, 7, 2, 13.5, 0, 20, 2, 24, 6, 21, 9, 6, 9), 'blue', {})
        .o(poly(6, 9, 21, 9, 22, 11, 5, 11), 'dark', { g: 0, s: 0 })
        .o(ell(MID, 6, 1.6), 'yellow', { g: 0, s: 0 });
    },
  ],
  doctor: [
    '醫師',
    (p) => {
      body(p, 'cream')
        .f(rect(12, 21, 4, 6), 'mint')
        .k(or(line(8, 22, 9, 25, 11, 26), line(19, 22, 18, 25)))
        .f(ell(18, 26, 1), 'gray');
      skin(p);
      eyes(p);
      short(p, 'dark')
        .k(sym(sub(box(7, 13, 6, 5, 1), box(8, 14, 4, 3, 0))))
        .k(rect(13, 15, 2, 1));
    },
  ],
  nurse: [
    '護理師',
    (p) => {
      long(p, 'brown');
      body(p, 'pink').f(sym(poly(10, 21, 13, 21, 13, 25)), 'cream');
      skin(p);
      eyes(p);
      short(p, 'brown')
        .o(poly(7, 6, 6, 1, 13.5, 0, 21, 1, 20, 6), 'cream', { g: 0, s: 1 })
        .f(or(rect(13, 1, 2, 4), rect(12, 2, 4, 2)), 'red');
    },
  ],
  maid: [
    '女僕',
    (p) => {
      long(p, 'dark');
      body(p, 'dark').f(box(9, 22, 10, 5, 1), 'cream');
      skin(p);
      eyes(p);
      short(p, 'dark')
        .o(
          or(
            ...[6, 9, 12, 15, 18, 21].map((x, i) =>
              ell(x, 4 - (i === 2 || i === 3 ? 2 : i === 1 || i === 4 ? 1 : 0), 1.6),
            ),
          ),
          'cream',
          { g: 0, s: 1 },
        )
        .o(rect(12, 21, 4, 2), 'red', { g: 0, s: 0 });
    },
  ],
  butler: [
    '管家',
    (p) => {
      body(p, 'dark')
        .f(poly(10, 21, 17, 21, 13.5, 27), 'cream')
        .o(sym(poly(13, 22, 10, 21, 10, 24)), 'red', { g: 0, s: 0 });
      skin(p);
      eyes(p, 'none');
      p.f(sym(blob(9, 18, 13, 17, 13, 19, 10, 19)), 'gray', 2).k(rect(12, 20, 4, 1));
      short(p, 'gray').k(sub(ell(18, 15, 2.6), ell(18, 15, 1.6)));
    },
  ],
  student: [
    '學生',
    (p) => {
      long(p, 'dark');
      body(p, 'cream')
        .f(poly(9, 21, 18, 21, 13.5, 26), 'blue')
        .f(rect(12, 23, 4, 2), 'red');
      skin(p);
      eyes(p);
      short(p, 'dark').o(sym(rect(4, 9, 2, 3)), 'red', { g: 0, s: 0 });
    },
  ],
  scholar: [
    '學者',
    (p) => {
      body(p, 'green').f(rect(12, 21, 4, 6), 'cream');
      skin(p);
      eyes(p, 'flat');
      short(p, 'orange');
      p.k(sym(sub(ell(10, 15, 3), ell(10, 15, 1.8))))
        .o(poly(13.5, 0, 26, 4, 13.5, 8, 1, 4), 'dark', { g: 0, s: 1 })
        .k(line(24, 4, 24, 9))
        .f(rect(23, 9, 2, 3), 'yellow');
    },
  ],
  idol: [
    '偶像',
    (p) => {
      p.o(sym(blob(3, 4, 7, 6, 6, 12, 5, 21, 1, 22, 1, 10)), 'mint', { g: 0, s: 1 });
      body(p, 'pink');
      skin(p);
      eyes(p, 'w');
      short(p, 'mint')
        .o(sym(ell(5, 6, 1.4)), 'red', { g: 0, s: 0 })
        .o(limb(20, 25, 21, 21, 0.8), 'dark', { g: 0, s: 0 })
        .o(ell(21, 19, 1.8), 'gray', { g: 0, s: 1 });
    },
  ],
  cook: [
    '廚師',
    (p) => {
      body(p, 'cream')
        .d('red', 1, 12, 24, 15, 24, 12, 26, 15, 26)
        .f(poly(9, 21, 18, 21, 13.5, 24), 'red');
      skin(p);
      eyes(p);
      p.o(sym(rect(5, 10, 1, 4)), 'brown', { g: 0, s: 0 })
        .o(or(ell(7, 4, 3.6), ell(20, 4, 3.6), ell(MID, 3.4, 4.4), rect(6, 5, 16, 6)), 'cream', {
          g: 0,
        })
        .on(rect(6, 9, 16, 1), 'cream', 3);
    },
  ],
  cultist: [
    '教團信徒',
    (p) => {
      p.o(blob(13.5, 0, 19, 6, 23, 14, 25, 27, 2, 27, 4, 14, 8, 6), 'red', { g: 0 })
        .k(blob(13.5, 8, 19, 12, 19, 18, 13.5, 21, 8, 18, 8, 12))
        .f(sym(rect(10, 13, 2, 2)), 'yellow')
        .o(ell(MID, 23.6, 1.8), 'yellow', { g: 0, s: 1 })
        .k(rect(13, 23, 2, 1));
    },
  ],
  android: [
    '仿生人',
    (p) => {
      body(p, 'gray').f(ell(MID, 24, 1.4), 'blue', 0);
      skin(p);
      p.on(rect(14, 6, 9, 17), 'gray', 0)
        .k(rect(13, 7, 1, 6))
        .k(rect(9, 14, 1, 2))
        .f(rect(16, 13, 3, 3), 'blue')
        .f(rect(17, 14, 1, 1), 'blue', 0)
        .k(rect(12, 18, 4, 1))
        .k(line(20, 16, 19, 19));
      short(p, 'blue');
    },
  ],
};

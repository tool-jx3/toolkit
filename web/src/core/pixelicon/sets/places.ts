import type { IconSet } from '../catalog';
import { box, ell, kit, MID, sym, within } from '../pen';

const { rect, poly, limb, line, blob, or, sub, from } = kit;
const win = (...at: number[]) =>
  or(...Array.from({ length: at.length / 2 }, (_, i) => rect(at[i * 2]!, at[i * 2 + 1]!, 3, 3)));

export const PLACES: IconSet = {
  house: [
    '房子',
    (p) => {
      p.o(rect(18, 3, 4, 8), 'brown', { g: 0, s: 1 })
        .o(rect(5, 13, 18, 12), 'cream', { g: 0 })
        .o(poly(13.5, 2, 26, 14, 1, 14), 'red', {})
        .o(rect(11, 17, 5, 8), 'brown', { g: 0, s: 1 })
        .d('yellow', 1, 14, 21)
        .f(win(6, 16, 18, 16), 'blue', 0);
    },
  ],
  castle: [
    '城堡',
    (p) => {
      const top = (x: number, y: number) =>
        or(rect(x, y, 2, 2), rect(x + 3, y, 2, 2), rect(x + 6, y, 1, 2), rect(x, y + 2, 7, 1));
      p.o(rect(8, 11, 12, 15), 'gray', { g: 0 })
        .o(or(rect(2, 8, 7, 18), top(2, 6)), 'gray', { g: 0 })
        .o(or(rect(19, 8, 7, 18), top(19, 6)), 'gray', { g: 0 });
      p.k(or(ell(MID, 20, 3), rect(11, 20, 6, 6)))
        .f(or(ell(MID, 20.6, 1.8), rect(12, 21, 4, 5)), 'brown')
        .f(or(rect(5, 12, 1, 3), rect(22, 12, 1, 3)), 'yellow')
        .k(rect(13, 2, 1, 8))
        .f(poly(14, 2, 20, 4, 14, 6), 'red');
    },
  ],
  inn: [
    '旅店',
    (p) => {
      p.o(rect(3, 10, 22, 16), 'brown', { g: 0 })
        .o(poly(5, 2, 22, 2, 26, 11, 1, 11), 'orange', { g: 1 })
        .f(win(5, 14, 20, 14), 'yellow')
        .o(rect(11, 16, 6, 10), 'brown', { g: 0, s: 1 })
        .f(rect(12, 17, 4, 8), 'brown', 3)
        .o(rect(10, 11, 8, 4), 'cream', { g: 0, s: 0 })
        .a(11, 12, ['kk..kk', 'kkkkkk'], { k: ['red'] });
    },
  ],
  shop: [
    '商店',
    (p) => {
      p.o(rect(3, 11, 22, 15), 'cream', { g: 0 })
        .f(rect(5, 16, 9, 6), 'blue', 0)
        .o(rect(17, 15, 6, 11), 'mint', { g: 0, s: 1 });
      p.o(poly(4, 4, 23, 4, 26, 12, 1, 12), 'red', { g: 0, s: 0, l: 0 })
        .tone(
          from((x, y) => y > 3 && y < 13 && Math.floor((x + 1) / 4) % 2 === 1),
          'cream',
        )
        .on(rect(1, 11, 26, 2), 'red', 2)
        .f(ell(8, 20, 1), 'orange')
        .f(ell(11, 20, 1), 'purple');
    },
  ],
  church: [
    '教堂',
    (p) => {
      p.o(rect(4, 15, 20, 11), 'cream', { g: 0 })
        .o(rect(9, 8, 10, 18), 'cream', { g: 0 })
        .o(poly(13.5, 3, 20, 10, 7, 10), 'blue', { g: 0, s: 1 })
        .f(or(rect(13, 0, 1, 4), rect(12, 1, 3, 1)), 'yellow')
        .f(ell(MID, 13, 1.8), 'pink')
        .k(or(ell(MID, 21, 2), rect(11, 21, 6, 5)))
        .f(rect(12, 21, 4, 5), 'brown')
        .f(sym(rect(6, 18, 2, 4)), 'blue');
    },
  ],
  hospital: [
    '醫院',
    (p) => {
      p.o(rect(3, 8, 22, 18), 'cream', { g: 0 })
        .o(box(8, 1, 12, 12, 1), 'cream', { g: 0, s: 1 })
        .f(or(rect(13, 3, 2, 8), rect(10, 6, 8, 2)), 'red')
        .f(win(5, 13, 5, 19, 20, 13, 20, 19), 'blue')
        .o(rect(11, 17, 6, 9), 'blue', { g: 0, s: 0 })
        .k(rect(13, 17, 1, 9));
    },
  ],
  school: [
    '學校',
    (p) => {
      p.o(rect(1, 12, 26, 14), 'orange', { g: 0 })
        .o(rect(9, 7, 10, 19), 'orange', { g: 0, s: 1 })
        .o(poly(13.5, 1, 21, 8, 6, 8), 'red', { g: 0, s: 1 })
        .f(ell(MID, 11.4, 2.2), 'cream')
        .k(line(13, 10, 13, 12, 15, 12))
        .f(win(3, 15, 3, 20, 22, 15, 22, 20), 'blue', 0)
        .o(rect(11, 18, 6, 8), 'brown', { g: 0, s: 1 });
    },
  ],
  torii: [
    '神社',
    (p) => {
      p.o(sym(rect(5, 9, 3, 17)), 'red', { g: 0, s: 1 })
        .o(rect(2, 11, 24, 3), 'red', { g: 0, s: 1 })
        .o(poly(0, 2, 7, 4, 20, 4, 27, 2, 26, 8, 1, 8), 'red', { g: 0, s: 1 })
        .f(poly(0, 2, 7, 4, 20, 4, 27, 2, 27, 4, 20, 5, 7, 5, 0, 4), 'dark')
        .o(rect(12, 7, 4, 5), 'yellow', { g: 0, s: 1 });
    },
  ],
  temple: [
    '廟',
    (p) => {
      p.o(rect(4, 14, 20, 11), 'red', { g: 0 })
        .f(or(rect(6, 14, 2, 11), rect(20, 14, 2, 11)), 'yellow')
        .o(rect(11, 17, 6, 8), 'brown', { g: 0, s: 1 })
        .k(rect(13, 17, 1, 8))
        .o(blob(0, 10, 5, 11, 9, 6, 13.5, 5, 18, 6, 22, 11, 27, 10, 24, 15, 3, 15), 'orange', {
          g: 0,
        })
        .on(
          from((x, y) => y > 7 && y < 14 && x % 3 === 0),
          'orange',
          3,
        )
        .o(rect(8, 3, 12, 2), 'mint', { g: 0, s: 0 })
        .o(rect(2, 25, 24, 1), 'gray', { g: 0, s: 0 });
    },
  ],
  tower: [
    '魔法塔',
    (p) => {
      p.o(rect(8, 10, 12, 16), 'purple', { g: 0 })
        .on(
          from((x, y) => y % 4 === 1 && x % 5 < 3),
          'purple',
          2,
        )
        .o(poly(13.5, 0, 23, 12, 4, 12), 'blue', {})
        .f(or(ell(MID, 17, 1.6, 2)), 'yellow')
        .k(or(ell(MID, 24, 2), rect(12, 24, 4, 3)))
        .d('yellow', 1, 13, 5, 14, 5, 13, 6, 14, 6, 10, 9, 18, 9);
    },
  ],
  lighthouse: [
    '燈塔',
    (p) => {
      p.f(poly(17, 5, 27, 1, 27, 11, 17, 8), 'yellow', 0)
        .o(poly(9, 10, 18, 10, 20, 23, 7, 23), 'cream', { g: 0 })
        .tone(or(rect(6, 13, 16, 3), rect(6, 19, 16, 3)), 'red')
        .o(rect(10, 4, 7, 5), 'yellow', { g: 0, s: 1 })
        .o(poly(13.5, 0, 18, 4, 9, 4), 'red', { g: 0, s: 0 })
        .o(rect(8, 9, 11, 1), 'dark', { g: 0, s: 0 })
        .o(blob(1, 26, 6, 22, 13, 23, 21, 22, 26, 26), 'gray', { g: 0, s: 1 });
    },
  ],
  factory: [
    '工廠',
    (p) => {
      p.o(ell(9, 3, 2.6, 1.8), 'gray', { g: 0, s: 1 })
        .o(rect(4, 6, 4, 10), 'red', { g: 0, s: 1 })
        .o(poly(2, 14, 9, 14, 9, 10, 17, 15, 17, 10, 25, 15, 25, 26, 2, 26), 'brown', { g: 0 })
        .f(win(5, 19, 12, 19, 19, 19), 'yellow');
    },
  ],
  office: [
    '大樓',
    (p) => {
      p.o(rect(14, 9, 11, 17), 'blue', { g: 0 }).o(rect(4, 2, 12, 24), 'gray', { g: 0 });
      p.f(or(...[4, 8, 12, 16, 20].flatMap((y) => [rect(6, y, 3, 2), rect(11, y, 3, 2)])), 'yellow')
        .f(or(...[12, 16, 20].map((y) => rect(18, y, 5, 2))), 'blue', 0)
        .k(rect(9, 23, 3, 3));
      p.f(or(rect(11, 8, 3, 2), rect(6, 16, 3, 2)), 'dark');
    },
  ],
  mansion: [
    '洋館',
    (p) => {
      p.o(rect(2, 14, 24, 12), 'dark', { g: 0 })
        .o(rect(9, 9, 10, 17), 'dark', { g: 0, s: 1 })
        .o(poly(1, 15, 5, 8, 9, 15), 'purple', { g: 0, s: 1 })
        .o(poly(18, 15, 22, 8, 26, 15), 'purple', { g: 0, s: 1 })
        .o(poly(13.5, 1, 20, 10, 7, 10), 'purple', { g: 0, s: 1 })
        .f(win(4, 18, 21, 18), 'yellow')
        .f(ell(MID, 13, 1.6), 'yellow')
        .f(rect(12, 19, 4, 7), 'red', 2);
    },
  ],
  ruins: [
    '遺跡',
    (p) => {
      p.o(rect(3, 23, 22, 3), 'gray', { g: 0, s: 1 })
        .o(rect(4, 7, 4, 16), 'gray', { g: 0, s: 1 })
        .o(rect(3, 5, 6, 2), 'gray', { g: 0, s: 0 })
        .o(poly(12, 15, 13, 12, 16, 14, 16, 23, 12, 23), 'gray', { g: 0, s: 1 })
        .o(rect(20, 9, 4, 14), 'gray', { g: 0, s: 1 })
        .o(poly(2, 2, 14, 2, 12, 5, 2, 5), 'gray', { g: 0, s: 1 })
        .f(or(ell(5, 20, 1.4), ell(22, 11, 1.4), ell(14, 21, 1)), 'green');
    },
  ],
  cave: [
    '洞窟',
    (p) => {
      p.o(blob(1, 25, 3, 14, 8, 6, 14, 3, 20, 6, 25, 15, 26, 25), 'gray', {})
        .k(blob(7, 26, 8, 17, 13.5, 13, 19, 17, 20, 26))
        .f(sym(rect(11, 19, 2, 2)), 'yellow')
        .o(blob(20, 26, 21, 22, 25, 22, 26, 26), 'green', { g: 0, s: 0 })
        .on(or(line(5, 14, 8, 11), line(20, 10, 22, 14)), 'gray', 3);
    },
  ],
  mountain: [
    '山',
    (p) => {
      p.o(poly(18, 8, 27, 25, 9, 25), 'mint', { g: 0 })
        .o(poly(10, 2, 21, 25, 0, 25), 'blue', { g: 0 })
        .f(poly(10, 2, 14, 10, 12, 9, 10, 12, 8, 9, 6, 10), 'cream')
        .on(rect(1, 23, 26, 3), 'green', 1);
    },
  ],
  volcano: [
    '火山',
    (p) => {
      p.f(ell(9, 3, 3, 2), 'gray')
        .f(ell(15, 2, 3.4, 2), 'gray')
        .f(ell(19, 4, 2.4, 1.6), 'gray', 2)
        .o(poly(9, 9, 18, 9, 27, 25, 0, 25), 'brown', { g: 0 })
        .f(blob(9, 9, 18, 9, 19, 14, 17, 14, 16, 19, 14, 13, 12, 17, 11, 12, 8, 13), 'orange')
        .f(rect(10, 9, 8, 2), 'yellow')
        .o(limb(13.5, 5, 13.5, 8, 1), 'orange', { g: 0, s: 0 });
    },
  ],
  island: [
    '小島',
    (p) => {
      p.o(ell(MID, 23, 12, 3.4), 'blue', { g: 0, s: 1 })
        .o(within(ell(MID, 23, 8.6, 5), rect(0, 0, 28, 24)), 'yellow', { g: 0 })
        .o(limb(14, 19, 16, 9, 1), 'brown', { g: 0, s: 1 })
        .o(blob(16, 9, 10, 4, 5, 6, 4, 11, 10, 8), 'green', { g: 0, s: 1 })
        .o(blob(16, 9, 20, 3, 25, 6, 26, 11, 21, 8), 'green', { g: 0, s: 1 })
        .f(ell(15, 11, 1), 'brown', 3);
    },
  ],
  bridge: [
    '橋',
    (p) => {
      p.f(rect(1, 22, 26, 4), 'blue')
        .on(
          from((x, y) => y > 21 && (x + y * 2) % 7 < 3),
          'blue',
          0,
        )
        .o(
          sub(
            blob(1, 12, 7, 9, 13.5, 8, 20, 9, 26, 12, 26, 21, 1, 21),
            or(ell(7.6, 21, 4, 5.4), ell(19.4, 21, 4, 5.4)),
          ),
          'orange',
          { g: 0 },
        )
        .k(
          from(
            (x, y) => y > 4 && y < 9 + Math.abs(x - MID) * 0.24 && x % 4 === 1 && x > 1 && x < 26,
          ),
        )
        .k(from((x, y) => Math.abs(y - 4.5 - Math.abs(x - MID) * 0.24) < 0.6 && x > 0 && x < 27));
    },
  ],
  station: [
    '車站',
    (p) => {
      p.o(box(4, 2, 20, 21, 3), 'green', { g: 0 })
        .f(box(6, 5, 16, 9, 1), 'blue', 0)
        .k(rect(13, 5, 2, 9))
        .f(rect(8, 3, 12, 1), 'yellow')
        .f(sym(ell(8, 18, 1.4)), 'yellow')
        .k(rect(12, 18, 4, 1))
        .k(or(sym(line(7, 23, 4, 27)), rect(7, 25, 14, 1)));
    },
  ],
  ship: [
    '帆船',
    (p) => {
      p.o(limb(13, 2, 13, 19, 0.7), 'brown', { g: 0, s: 0 })
        .o(blob(14, 4, 22, 7, 23, 13, 21, 17, 14, 17), 'cream', { g: 0, s: 1 })
        .o(poly(11, 6, 11, 17, 4, 17), 'cream', { g: 0, s: 1 })
        .o(poly(2, 19, 26, 19, 22, 25, 6, 25), 'brown', { g: 0 })
        .f(poly(13, 1, 18, 2, 13, 4), 'red')
        .f(
          from((x, y) => y > 24 + Math.sin(x) * 0.6 && y < 27 && x > 0 && x < 27),
          'blue',
        );
    },
  ],
  well: [
    '水井',
    (p) => {
      p.o(sym(rect(5, 9, 2, 9)), 'brown', { g: 0, s: 0 })
        .o(poly(13.5, 1, 25, 9, 2, 9), 'red', { g: 1 })
        .k(line(13, 10, 13, 14))
        .o(poly(11, 13, 16, 13, 15, 17, 12, 17), 'brown', { g: 0, s: 1 })
        .o(box(3, 17, 22, 9, 1), 'gray', { g: 0 })
        .on(
          from((x, y) => y > 17 && (y === 21 || (y < 21 ? x % 6 === 2 : x % 6 === 5))),
          'gray',
          3,
        );
    },
  ],
  gate: [
    '傳送門',
    (p) => {
      p.o(ell(MID, 13.6, 10.4, 12.4), 'gray', { g: 0 })
        .k(ell(MID, 14, 7.6, 9.8))
        .f(ell(MID, 14, 6.8, 9), 'purple')
        .f(
          from((x, y) => {
            const [a, b] = [(x - MID) / 6.8, (y - 14) / 9];
            const r = Math.hypot(a, b);
            return r < 0.95 && (r * 2.2 - Math.atan2(b, a) / (Math.PI * 2) + 5) % 1 < 0.42;
          }),
          'pink',
          0,
        )
        .f(ell(MID, 14, 1), 'cream')
        .f(or(sym(rect(4, 13, 1, 2)), rect(13, 2, 2, 1)), 'mint');
    },
  ],
};

import type { IconSet } from '../catalog';
import { box, ell, face, kit, MID, sym, within } from '../pen';

const { rect, poly, limb, line, blob, or, sub, from } = kit;

export const TOYS: IconSet = {
  teddy: [
    '玩具熊',
    (p) => {
      p.o(sym(ell(7.6, 4.6, 2.6)), 'brown', { g: 0, s: 1 }).f(sym(ell(7.6, 4.6, 1)), 'pink');
      p.o(sym(ell(6, 18, 3, 2.4, 30)), 'brown', { g: 0, s: 1 }).o(
        sym(ell(8, 24, 3, 2.4)),
        'brown',
        { g: 0, s: 1 },
      );
      p.o(ell(MID, 20, 6.4, 5.6), 'brown', { g: 0 })
        .f(ell(MID, 21, 3.4, 3), 'cream')
        .o(ell(MID, 9, 8, 6.6), 'brown');
      p.f(ell(MID, 11.4, 3, 2.2), 'cream');
      face(p, 7, 3, { mouth: 'none' })
        .k(rect(13, 10, 2, 1))
        .d('ink', 0, 12, 11, 13, 12, 14, 12, 15, 11);
      p.o(sym(poly(13, 16, 9, 14, 9, 18)), 'red', { g: 0, s: 1 }).o(rect(13, 15, 2, 2), 'red', {
        g: 0,
        s: 0,
      });
    },
  ],
  handheld: [
    '掌上遊戲機',
    (p) => {
      p.o(box(5, 1, 18, 25, 1), 'purple', { g: 0 })
        .k(box(7, 3, 14, 11, 1))
        .f(rect(8, 4, 12, 9), 'green', 0);
      p.a(10, 5, ['..kk..k.', '.kkkk.k.', '.kkkk...', '..kk..kk', '........', 'kkkkkkkk'], {
        k: ['green', 3],
      });
      p.k(or(rect(9, 16, 2, 6), rect(7, 18, 6, 2)))
        .f(ell(19, 17.5, 1), 'red')
        .f(ell(16, 20, 1), 'red');
      p.f(or(rect(10, 24, 3, 1), rect(15, 24, 3, 1)), 'purple', 3);
    },
  ],
  gamepad: [
    '遊戲手把',
    (p) => {
      p.o(sym(blob(3, 9, 8, 7, 14, 8, 14, 17, 9, 18, 5, 23, 1, 21, 1, 15)), 'blue', {});
      p.k(or(rect(6, 11, 2, 6), rect(4, 13, 6, 2)));
      p.d('yellow', 1, 20, 11, 21, 11, 20, 12, 21, 12)
        .d('red', 1, 22, 13, 23, 13, 22, 14, 23, 14)
        .d('green', 1, 18, 13, 19, 13, 18, 14, 19, 14)
        .d('pink', 1, 20, 15, 21, 15, 20, 16, 21, 16);
      p.k(rect(12, 12, 1, 1)).k(rect(15, 12, 1, 1));
    },
  ],
  robot: [
    '玩具機器人',
    (p) => {
      p.k(rect(13, 1, 2, 4)).o(ell(MID, 2, 1.4), 'red', { g: 1, s: 0 });
      p.o(sym(rect(3, 16, 3, 7)), 'gray', { g: 0, s: 1 }).o(sym(rect(8, 23, 4, 3)), 'gray', {
        g: 0,
        s: 1,
      });
      p.o(box(5, 5, 18, 10, 2), 'mint', {})
        .k(box(7, 7, 14, 6, 1))
        .f(sym(rect(9, 9, 2, 2)), 'yellow')
        .d('yellow', 0, 9, 9, 17, 9)
        .f(rect(12, 11, 4, 1), 'cream');
      p.o(box(7, 16, 14, 7, 1), 'mint', { g: 0 })
        .f(rect(9, 18, 6, 3), 'cream')
        .d('red', 1, 10, 19)
        .d('yellow', 1, 12, 19)
        .d('blue', 1, 14, 19)
        .o(ell(18, 19, 1), 'orange', { g: 0, s: 0 });
    },
  ],
  rocket: [
    '玩具火箭',
    (p) => {
      p.o(poly(10, 20, 17, 20, 15, 25, 13.5, 27, 12, 25), 'yellow', { g: 0, s: 0 }).f(
        poly(12, 20, 16, 20, 14, 24),
        'orange',
      );
      p.o(sym(poly(3, 21, 7, 13, 9, 14, 9, 20)), 'red', { g: 0, s: 1 });
      p.o(blob(13.5, 0, 18, 6, 19, 14, 17, 21, 10, 21, 8, 14, 9, 6), 'cream', { g: 0 });
      p.tone(rect(8, 0, 12, 6), 'red').tone(rect(7, 18, 14, 3), 'blue');
      p.o(ell(MID, 11, 2.8), 'blue', { g: 1, s: 1 });
    },
  ],
  car: [
    '玩具車',
    (p) => {
      p.o(poly(6, 14, 9, 7, 19, 7, 22, 14), 'red', { g: 0 })
        .f(poly(8, 13, 10, 9, 13, 9, 13, 13), 'blue', 0)
        .f(poly(15, 13, 15, 9, 18, 9, 20, 13), 'blue', 0);
      p.o(box(2, 13, 24, 8, 2), 'red', { g: 1 })
        .f(rect(23, 15, 2, 2), 'yellow')
        .f(rect(3, 15, 2, 2), 'orange');
      p.o(ell(8, 21, 3), 'dark', { g: 0, s: 1 })
        .f(ell(8, 21, 1), 'cream')
        .o(ell(20, 21, 3), 'dark', { g: 0, s: 1 })
        .f(ell(20, 21, 1), 'cream');
    },
  ],
  train: [
    '小火車',
    (p) => {
      p.o(ell(8, 3, 2.6, 1.6), 'cream', { g: 0, s: 1 }).o(rect(6, 6, 4, 6), 'dark', { g: 0, s: 1 });
      p.o(rect(16, 4, 9, 16), 'blue', { g: 0 })
        .f(rect(18, 7, 5, 5), 'yellow', 0)
        .o(rect(15, 3, 11, 2), 'red', { g: 0, s: 1 });
      p.o(box(2, 11, 14, 9, 1), 'mint', {}).f(rect(4, 15, 2, 2), 'yellow');
      for (const x of [5, 12, 21])
        p.o(ell(x, 22, 2.8), 'red', { g: 0, s: 1 }).f(rect(x, 22, 1, 1), 'cream');
    },
  ],
  blocks: [
    '積木',
    (p) => {
      const one = (
        x: number,
        y: number,
        r: 'red' | 'blue' | 'yellow',
        rows: string[],
        ramp: 'cream',
      ) => p.o(rect(x, y, 10, 10), r, { g: 0 }).a(x + 3, y + 2, rows, { k: [ramp] });
      one(3, 16, 'blue', ['kkk.', 'k..k', 'kkk.', 'k..k', 'kkk.'], 'cream');
      one(15, 16, 'red', ['.kkk', 'k...', 'k...', 'k...', '.kkk'], 'cream');
      one(9, 4, 'yellow', ['.kk.', 'k..k', 'kkkk', 'k..k', 'k..k'], 'cream');
    },
  ],
  ball: [
    '皮球',
    (p) => {
      p.o(ell(MID, 14, 11.4), 'red', {});
      const r = ell(MID, 14, 11.4);
      p.tone(within(r, or(ell(2, 14, 7, 12), ell(25, 14, 7, 12))), 'blue')
        .tone(within(r, rect(10, 0, 8, 28)), 'yellow')
        .o(ell(MID, 6, 2.4, 1.4), 'cream', { g: 0, s: 0, bare: true });
      p.d('cream', 0, 7, 7, 8, 6, 6, 8, 6, 9);
    },
  ],
  yoyo: [
    '溜溜球',
    (p) => {
      p.k(or(line(20, 9, 23, 4, 23, 1), rect(22, 0, 4, 1)));
      p.o(ell(12, 16, 10), 'purple', {})
        .o(ell(12, 16, 5), 'yellow', { g: 0, s: 1 })
        .a(9, 14, ['..r...', '.rrr..', 'rrrrr.', '.r.r..'], { r: ['red'] });
    },
  ],
  drum: [
    '玩具鼓',
    (p) => {
      p.o(limb(4, 1, 13, 8, 0.8), 'brown', { g: 0, s: 0 }).o(limb(23, 1, 14, 8, 0.8), 'brown', {
        g: 0,
        s: 0,
      });
      p.o(box(3, 10, 22, 15, 3), 'red', { g: 0 });
      p.on(
        from((x, y) => y > 13 && y < 22 && (Math.abs(((x + 1) % 8) - 4) - (y - 13) / 2) ** 2 < 0.5),
        'yellow',
        1,
      );
      p.o(box(3, 21, 22, 4, 2), 'yellow', { g: 0, s: 1 }).o(ell(MID, 11, 11, 3.4), 'cream', {
        g: 0,
        s: 1,
      });
    },
  ],
  windmill: [
    '風車',
    (p) => {
      p.o(limb(MID, 12, MID, 26, 0.7), 'brown', { g: 0, s: 1 });
      p.o(poly(13, 11, 4, 11, 4, 3, 13, 3), 'red', { g: 0, s: 1 })
        .o(poly(14, 11, 14, 2, 23, 2, 23, 11), 'yellow', { g: 0, s: 1 })
        .o(poly(14, 12, 23, 12, 23, 20, 14, 20), 'blue', { g: 0, s: 1 })
        .o(poly(13, 12, 13, 20, 4, 20, 4, 12), 'mint', { g: 0, s: 1 });
      p.f(poly(13, 11, 4, 11, 4, 7), 'red', 2)
        .f(poly(14, 11, 14, 2, 18, 2), 'yellow', 2)
        .f(poly(14, 12, 23, 12, 23, 16), 'blue', 2)
        .f(poly(13, 12, 13, 20, 9, 20), 'mint', 2)
        .o(ell(MID, 11.5, 1.6), 'cream', { g: 0, s: 0 });
    },
  ],
  snowglobe: [
    '雪球',
    (p) => {
      p.o(ell(MID, 12, 10.6), 'blue', { g: 0 }).f(ell(MID, 12, 9), 'blue', 0);
      p.f(within(ell(MID, 12, 9), rect(0, 17, 28, 9)), 'cream', 0);
      p.o(rect(10, 12, 8, 6), 'red', { g: 0, s: 1 })
        .o(poly(8, 12, 13.5, 6, 19, 12), 'cream', { g: 0, s: 1 })
        .f(rect(13, 15, 2, 3), 'yellow');
      p.d('cream', 0, 7, 9, 10, 5, 19, 7, 21, 11, 16, 4, 6, 13);
      p.o(box(5, 21, 18, 5, 1), 'brown', { g: 1 });
    },
  ],
  gift: [
    '禮物',
    (p) => {
      p.o(rect(4, 13, 20, 13), 'mint', { g: 0 }).o(rect(3, 9, 22, 5), 'mint', { g: 0, s: 1 });
      p.f(rect(12, 9, 4, 17), 'red')
        .f(rect(15, 9, 1, 17), 'red', 2)
        .f(rect(12, 9, 1, 17), 'red', 0);
      p.o(sym(blob(13, 8, 9, 8, 5, 5, 8, 2, 12, 4)), 'red', { g: 1, s: 1 }).o(
        rect(12, 6, 4, 3),
        'red',
        { g: 0, s: 1 },
      );
    },
  ],
  balloon: [
    '氣球',
    (p) => {
      p.k(line(14, 20, 13, 23, 14, 26));
      p.o(ell(MID, 10, 8.6, 9.4), 'red', {}).o(poly(13.5, 18, 16, 21, 11, 21), 'red', {
        g: 0,
        s: 0,
      });
      face(p, 9, 3);
    },
  ],
  kite: [
    '風箏',
    (p) => {
      p.o(poly(14, 1, 24, 10, 14, 22, 5, 10), 'yellow', { g: 0 });
      p.tone(poly(14, 0, 25, 10, 14, 10), 'red')
        .tone(poly(14, 10, 4, 10, 14, 23), 'blue')
        .k(or(line(14, 2, 14, 21), line(6, 10, 23, 10)));
      p.k(line(14, 22, 11, 24, 8, 24, 6, 26)).o(ell(9, 24, 1), 'pink', { g: 0, s: 0 });
    },
  ],
  top: [
    '陀螺',
    (p) => {
      p.o(rect(12, 2, 3, 6), 'brown', { g: 0, s: 1 });
      p.o(poly(3, 10, 24, 10, 20, 18, 14, 26, 13, 26, 7, 18), 'red', { g: 0 });
      p.tone(rect(3, 14, 22, 3), 'yellow')
        .tone(rect(3, 20, 22, 2), 'blue')
        .o(box(3, 8, 22, 3, 1), 'orange', { g: 0, s: 1 });
    },
  ],
  cube: [
    '魔術方塊',
    (p) => {
      p.k(poly(14, 0, 26, 7, 26, 21, 14, 28, 13, 28, 1, 21, 1, 7, 13, 0));
      const put = (
        ax: number,
        ay: number,
        bx: number,
        by: number,
        cx: number,
        cy: number,
        ramp: 'yellow' | 'red' | 'blue',
        step: 0 | 1,
      ) => {
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++) {
            const at = (u: number, v: number) =>
              [
                ax + (bx * (i + u) + cx * (j + v)) / 3,
                ay + (by * (i + u) + cy * (j + v)) / 3,
              ] as const;
            const alt = (i * 2 + j) % 4 === 1;
            p.f(
              poly(...at(0.12, 0.12), ...at(0.88, 0.12), ...at(0.88, 0.88), ...at(0.12, 0.88)),
              alt ? 'mint' : ramp,
              step,
            );
          }
      };
      put(13.5, 1, 11.6, 6, -11.6, 6, 'yellow', 1);
      put(2, 7.6, 11.4, 6, 0, 13, 'red', 1);
      put(13.8, 13.8, 11.4, -6, 0, 13, 'blue', 1);
    },
  ],
  puzzle: [
    '拼圖片',
    (p) => {
      p.o(
        sub(
          or(
            rect(3, 9, 17, 16),
            rect(10, 7, 4, 2),
            rect(9, 3, 6, 4),
            rect(10, 2, 4, 1),
            rect(20, 15, 2, 4),
            rect(22, 14, 4, 6),
            rect(26, 15, 1, 4),
          ),
          or(rect(3, 15, 2, 4), rect(5, 14, 3, 6), rect(8, 15, 1, 4)),
          or(rect(10, 23, 4, 2), rect(9, 19, 6, 4), rect(10, 18, 4, 1)),
        ),
        'purple',
        {},
      );
    },
  ],
  ufo: [
    '玩具飛碟',
    (p) => {
      p.f(poly(9, 18, 18, 18, 22, 27, 5, 27), 'yellow', 0);
      p.o(ell(MID, 9, 6.4, 6), 'blue', {})
        .o(ell(MID, 10, 2.6, 3), 'green', { g: 0, s: 1 })
        .k(sym(rect(12, 9, 1, 2)));
      p.o(ell(MID, 15, 12, 4), 'purple', { g: 0 });
      for (const x of [5, 10, 16, 21]) p.f(rect(x, 15, 2, 2), 'yellow');
    },
  ],
};

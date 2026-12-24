import type { IconSet } from '../catalog';
import { box, ell, kit, MID, type Pen, sym, within } from '../pen';
import type { Ramp } from '../ramps';

const { rect, poly, limb, line, blob, or, sub, from, chain, grow } = kit;

/** 斜放的刀劍：刀身、護手、柄 */
const blade = (p: Pen, steel: Ramp, guard: Ramp, grip: Ramp) => {
  p.o(poly(9, 15, 22, 2, 26, 1, 25, 5, 12, 18), steel, { g: 0, s: 1 }).on(
    line(11, 16, 24, 3),
    steel,
    0,
  );
  return p
    .o(limb(5, 23, 9, 19, 1.1), grip, { g: 0, s: 1 })
    .o(limb(6, 14, 13, 21, 1), guard, { g: 0, s: 1 })
    .o(ell(4, 24, 1.4), guard, { g: 0, s: 0 });
};
/** 圓底燒瓶 */
const flask = (p: Pen, ramp: Ramp) => {
  p.o(or(ell(MID, 17, 9, 8.4), rect(10, 6, 8, 6)), 'cream', { g: 0, s: 1 });
  p.f(within(ell(MID, 17, 7.8, 7.2), rect(0, 14, 28, 14)), ramp)
    .f(within(sub(ell(MID, 17, 7.8, 7.2), ell(11.5, 15.4, 7.8, 7.2)), rect(0, 14, 28, 14)), ramp, 2)
    .f(rect(7, 14, 14, 1), ramp, 0);
  p.d(ramp, 0, 10, 18, 16, 20, 13, 22, 18, 17).d('cream', 0, 8, 11, 7, 12, 7, 16);
  return p
    .o(box(9, 6, 10, 2, 0), 'cream', { g: 0, s: 1 })
    .o(rect(11, 2, 6, 4), 'brown', { g: 0, s: 1 });
};

export const ADVENTURE: IconSet = {
  longsword: ['長劍', (p) => blade(p, 'gray', 'yellow', 'brown')],
  magicsword: [
    '魔劍',
    (p) => {
      blade(p, 'purple', 'dark', 'red');
      p.d('yellow', 0, 24, 9, 25, 8, 25, 10, 26, 9, 15, 3, 14, 4, 16, 4, 15, 5).f(
        ell(9.5, 17.5, 1),
        'red',
      );
    },
  ],
  dagger: [
    '匕首',
    (p) => {
      p.o(poly(11, 14, 19, 6, 23, 4, 21, 9, 14, 17), 'gray', { g: 0, s: 1 })
        .on(line(13, 15, 22, 5), 'gray', 0)
        .o(limb(5, 22, 9, 18, 1.4), 'red', { g: 0, s: 1 })
        .o(limb(8, 13, 14, 19, 0.9), 'yellow', { g: 0, s: 0 });
    },
  ],
  katana: [
    '武士刀',
    (p) => {
      p.o(blob(9, 17, 15, 12, 21, 6, 25, 1, 24, 7, 18, 14, 11, 19), 'gray', { g: 0, s: 1 })
        .o(limb(3, 25, 8, 20, 1.2), 'red', { g: 0, s: 1 })
        .on(
          from((x, y) => (x + y) % 2 === 0 && x < 8 && y > 20),
          'cream',
          1,
        )
        .o(limb(7, 16, 12, 21, 1), 'yellow', { g: 0, s: 0 });
    },
  ],
  axe: [
    '戰斧',
    (p) => {
      p.o(limb(5, 25, 20, 6, 1), 'brown', { g: 0, s: 1 });
      p.o(blob(16, 3, 11, 2, 7, 6, 7, 13, 12, 12, 17, 13), 'gray', { g: 1 })
        .o(blob(19, 7, 24, 7, 26, 11, 24, 17, 20, 15, 17, 12), 'gray', { g: 0, s: 1 })
        .o(limb(16, 11, 21, 5, 1), 'brown', { g: 0, s: 1 });
    },
  ],
  hammer: [
    '戰鎚',
    (p) => {
      p.o(limb(5, 25, 16, 13, 1.2), 'brown', { g: 0, s: 1 });
      p.o(poly(10, 7, 17, 1, 26, 11, 20, 17), 'gray', {}).on(
        poly(13, 9, 15, 7, 21, 13, 19, 15),
        'yellow',
        1,
      );
    },
  ],
  spear: [
    '長槍',
    (p) => {
      p.o(limb(3, 25, 18, 10, 0.8), 'brown', { g: 0, s: 0 })
        .o(poly(17, 6, 26, 1, 22, 11, 18, 11), 'gray', { g: 0, s: 1 })
        .on(line(19, 9, 25, 2), 'gray', 0)
        .o(poly(13, 13, 16, 10, 18, 13, 14, 19, 12, 17), 'red', { g: 0, s: 1 });
    },
  ],
  bow: [
    '弓箭',
    (p) => {
      p.k(line(6, 3, 24, 21)).o(
        chain([6, 3, 1], [14, 3, 1.2], [22, 8, 1.4], [24, 14, 1.2], [24, 21, 1]),
        'brown',
        { g: 0, s: 1 },
      );
      p.o(limb(4, 23, 20, 7, 0.4), 'cream', { g: 0, s: 0, l: 0 })
        .o(poly(20, 3, 25, 2, 24, 7), 'gray', { g: 0, s: 0 })
        .o(poly(1, 23, 5, 18, 8, 18, 9, 20, 9, 22, 4, 26), 'red', { g: 0, s: 1 });
    },
  ],
  crossbow: [
    '十字弓',
    (p) => {
      p.o(limb(6, 24, 20, 10, 1.4), 'brown', { g: 0, s: 1 }).k(
        or(line(5, 9, 14, 16), line(18, 22, 14, 16)),
      );
      p.o(chain([4, 8, 1], [12, 5, 1.2], [21, 6, 1.2], [22, 15, 1.2], [19, 23, 1]), 'gray', {
        g: 0,
        s: 1,
      }).o(poly(19, 5, 25, 2, 22, 8), 'red', { g: 0, s: 0 });
    },
  ],
  staff: [
    '法杖',
    (p) => {
      p.o(limb(4, 25, 17, 11, 1), 'brown', { g: 0, s: 1 })
        .o(sub(ell(19, 8, 6.4), ell(20, 7, 4)), 'brown', { g: 0, s: 1 })
        .o(ell(20, 7, 3), 'mint', { g: 1, s: 1 });
      p.d('yellow', 0, 9, 7, 8, 8, 10, 8, 9, 9, 24, 18, 23, 19, 25, 19, 24, 20);
    },
  ],
  wand: [
    '魔杖',
    (p) => {
      p.o(limb(5, 24, 15, 13, 0.9), 'purple', { g: 0, s: 0 });
      const st = poly(
        ...Array.from({ length: 10 }, (_, i) => {
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const r = i % 2 ? 3.6 : 8;
          return [18 + Math.cos(a) * r, 9.5 + Math.sin(a) * r];
        }).flat(),
      );
      p.o(st, 'yellow', {});
      p.d('pink', 1, 5, 8, 4, 9, 6, 9, 5, 10).d('blue', 1, 21, 22, 20, 23, 22, 23, 21, 24);
    },
  ],
  shield: [
    '盾牌',
    (p) => {
      const m = poly(13.5, 1, 24, 4, 24, 14, 20, 21, 13.5, 26, 7, 21, 3, 14, 3, 4);
      p.o(m, 'gray', { g: 0 });
      const i = poly(13.5, 4, 21, 6, 21, 14, 18, 19, 13.5, 23, 9, 19, 6, 14, 6, 6);
      p.k(sub(grow(i), i))
        .f(i, 'blue')
        .f(within(i, rect(14, 0, 14, 28)), 'blue', 2)
        .f(or(rect(12, 7, 4, 13), rect(8, 10, 12, 3)), 'yellow')
        .f(or(rect(15, 7, 1, 13), rect(8, 12, 12, 1)), 'yellow', 2);
    },
  ],
  helm: [
    '頭盔',
    (p) => {
      p.o(blob(13, 1, 20, 0, 25, 4, 25, 11, 21, 7, 15, 6), 'red', { g: 0, s: 1 });
      p.o(
        poly(5, 12, 8, 6, 14, 5, 20, 6, 23, 12, 23, 24, 16, 26, 14, 22, 12, 26, 5, 24),
        'gray',
        {},
      );
      p.k(or(rect(7, 13, 14, 3), rect(13, 13, 2, 11))).f(
        or(rect(9, 14, 2, 1), rect(17, 14, 2, 1)),
        'yellow',
      );
    },
  ],
  armor: [
    '胸甲',
    (p) => {
      p.o(sym(blob(2, 9, 5, 4, 10, 5, 9, 12, 4, 14)), 'gray', { g: 0, s: 1 });
      p.o(
        poly(8, 5, 11, 4, 13.5, 8, 16, 4, 20, 5, 21, 12, 19, 18, 21, 25, 6, 25, 8, 18, 6, 12),
        'gray',
        {},
      );
      p.k(or(rect(13, 10, 2, 8), rect(8, 18, 12, 1)))
        .on(rect(7, 20, 15, 2), 'yellow', 1)
        .f(ell(MID, 21, 1.4), 'red');
    },
  ],
  boots: [
    '靴子',
    (p) => {
      p.o(or(rect(3, 5, 8, 14), box(3, 16, 12, 7, 1)), 'brown', { g: 0 })
        .o(rect(3, 23, 13, 3), 'dark', { g: 0, s: 1 })
        .o(box(2, 4, 10, 4, 1), 'cream', { g: 0, s: 1 });
      p.o(or(rect(14, 2, 8, 14), box(14, 13, 12, 7, 1)), 'brown', { g: 0 })
        .o(rect(14, 20, 13, 3), 'dark', { g: 0, s: 1 })
        .o(box(13, 1, 10, 4, 1), 'cream', { g: 0, s: 1 });
    },
  ],
  gloves: [
    '手套',
    (p) => {
      p.o(
        or(
          box(8, 3, 3, 12, 1),
          box(12, 2, 3, 12, 1),
          box(16, 3, 3, 12, 1),
          box(20, 6, 3, 10, 1),
          rect(8, 10, 15, 9),
          limb(5, 11, 10, 17, 1.6),
        ),
        'orange',
        { g: 0 },
      );
      p.k(or(rect(11, 5, 1, 6), rect(15, 5, 1, 6), rect(19, 6, 1, 6)));
      p.o(box(7, 19, 16, 7, 1), 'red', { g: 0 }).f(rect(8, 21, 14, 2), 'yellow');
    },
  ],
  potion: [
    '治療藥水',
    (p) => {
      flask(p, 'red');
      p.f(or(rect(13, 16, 2, 6), rect(11, 18, 6, 2)), 'cream', 0);
    },
  ],
  mana: [
    '魔力藥水',
    (p) => {
      flask(p, 'blue');
      p.a(11, 16, ['..w..', '.www.', 'wwwww', '.www.', '..w..'], { w: ['cream', 0] });
    },
  ],
  antidote: [
    '解毒劑',
    (p) => {
      p.o(box(8, 8, 12, 18, 2), 'green', { g: 0 })
        .o(rect(10, 5, 8, 3), 'green', { g: 0, s: 1 })
        .o(rect(11, 1, 6, 4), 'brown', { g: 0, s: 1 });
      p.f(rect(9, 13, 10, 8), 'cream')
        .on(rect(9, 20, 10, 1), 'cream', 2)
        .a(11, 14, ['.g..g.', '..gg..', '..gg..', '.g..g.', '.g..g.'], { g: ['green', 3] })
        .d('cream', 0, 10, 10, 11, 10, 10, 11);
    },
  ],
  elixir: [
    '靈藥',
    (p) => {
      p.o(poly(13.5, 8, 23, 16, 13.5, 26, 4, 16), 'purple', {})
        .f(poly(7, 17, 20, 17, 13.5, 24), 'pink')
        .f(rect(7, 16, 14, 1), 'pink', 0)
        .o(rect(11, 4, 6, 5), 'yellow', { g: 0, s: 1 })
        .o(ell(MID, 2.4, 1.8), 'mint', { g: 1, s: 0 });
      p.d('cream', 0, 12, 19, 15, 18, 14, 21, 10, 13, 9, 14);
    },
  ],
  oldscroll: [
    '魔法卷軸',
    (p) => {
      p.o(rect(6, 5, 16, 18), 'yellow', { g: 0, l: 0 })
        .f(rect(6, 5, 16, 18), 'yellow', 0)
        .f(rect(20, 5, 2, 18), 'yellow', 1);
      p.f(sub(ell(MID, 14, 5), ell(MID, 14, 3.9)), 'red').f(
        or(line(13, 9, 10, 17, 18, 12, 9, 12, 17, 17, 14, 9)),
        'red',
      );
      p.o(box(3, 2, 22, 4, 1), 'yellow', { g: 1, s: 1 }).o(box(3, 22, 22, 4, 1), 'yellow', {
        g: 1,
        s: 1,
      });
    },
  ],
  spellbook: [
    '魔法書',
    (p) => {
      p.o(box(4, 2, 20, 24, 1), 'purple', { g: 0 })
        .k(rect(6, 21, 18, 4))
        .f(rect(7, 22, 17, 2), 'cream')
        .on(rect(7, 23, 17, 1), 'cream', 2)
        .f(rect(6, 2, 1, 19), 'purple', 3);
      p.f(
        or(rect(20, 2, 4, 2), rect(22, 2, 2, 4), rect(20, 19, 4, 2), rect(22, 17, 2, 4)),
        'yellow',
      )
        .o(ell(14, 11, 4.4), 'yellow', { g: 0, s: 1 })
        .f(ell(14, 11, 2.6), 'cream')
        .f(ell(14, 11, 1.4), 'red')
        .k(rect(14, 10, 1, 3));
    },
  ],
  map: [
    '藏寶圖',
    (p) => {
      p.o(poly(2, 6, 10, 3, 18, 6, 26, 3, 26, 21, 18, 24, 10, 21, 2, 24), 'yellow', { g: 0, s: 0 })
        .f(poly(10, 3, 18, 6, 18, 24, 10, 21), 'yellow', 2)
        .on(rect(18, 6, 8, 18), 'yellow', 1)
        .f(ell(6, 10, 2), 'green')
        .f(poly(11, 11, 14, 7, 16.6, 12), 'brown');
      p.d('red', 1, 5, 17, 7, 18, 9, 18, 12, 17, 14, 18, 16, 16).a(
        19,
        11,
        ['r...r', '.r.r.', '..r..', '.r.r.', 'r...r'],
        { r: ['red'] },
      );
    },
  ],
  compass: [
    '羅盤',
    (p) => {
      p.o(sub(ell(MID, 3.4, 2.6), ell(MID, 3.4, 1)), 'yellow', { g: 0, s: 0 })
        .o(ell(MID, 16, 10.4), 'yellow', { g: 0 })
        .k(ell(MID, 16, 8.4))
        .f(ell(MID, 16, 7.4), 'cream')
        .f(within(sub(ell(MID, 16, 7.4), ell(12, 14.6, 7.4)), rect(0, 0, 28, 28)), 'cream', 2);
      p.f(poly(18.6, 10, 15.6, 17.6, 12, 14.4), 'red')
        .f(poly(8.6, 22, 15.6, 17.6, 12, 14.4), 'gray', 2)
        .k(rect(13, 15, 2, 2));
    },
  ],
  key: [
    '鑰匙',
    (p) => {
      p.o(limb(12, 14, 23, 25, 1.2), 'yellow', { g: 0, s: 1 })
        .o(poly(20, 20, 24, 16, 26, 18, 23, 22), 'yellow', { g: 0, s: 1 })
        .o(poly(16, 16, 19, 13, 21, 15, 18, 18), 'yellow', { g: 0, s: 0 });
      p.o(sub(or(ell(8, 6, 3.6), ell(5, 10, 3.6), ell(10, 11, 3.8)), ell(7.6, 9, 1.8)), 'yellow', {
        g: 1,
      }).f(ell(7.6, 9, 1), 'red');
    },
  ],
  chest: [
    '寶箱',
    (p) => {
      p.o(box(2, 5, 24, 10, 3), 'brown', { g: 0 }).o(rect(2, 14, 24, 11), 'brown', { g: 0 });
      p.f(or(rect(4, 5, 3, 20), rect(21, 5, 3, 20)), 'yellow')
        .on(or(rect(6, 5, 1, 20), rect(23, 5, 1, 20)), 'yellow', 2)
        .k(rect(2, 13, 24, 1))
        .on(or(rect(8, 9, 12, 1), rect(8, 19, 12, 1)), 'brown', 2)
        .o(box(11, 11, 6, 7, 1), 'yellow', { g: 1, s: 1 })
        .k(rect(13, 14, 2, 2));
    },
  ],
  chestopen: [
    '打開的寶箱',
    (p) => {
      p.o(box(2, 2, 24, 9, 3), 'brown', { g: 0 })
        .k(rect(4, 5, 20, 8))
        .o(ell(9, 13, 4, 3), 'yellow', { g: 1, s: 1 })
        .o(ell(17, 12, 5, 4), 'yellow', { g: 1, s: 1 })
        .o(ell(13, 11, 2.6), 'red', { g: 1, s: 1 })
        .f(poly(21, 8, 23, 10, 21, 12, 19, 10), 'mint');
      p.o(rect(2, 15, 24, 10), 'brown', { g: 0 })
        .f(or(rect(4, 15, 3, 10), rect(21, 15, 3, 10)), 'yellow')
        .on(rect(8, 20, 12, 1), 'brown', 2)
        .o(box(11, 14, 6, 5, 1), 'yellow', { g: 0, s: 1 })
        .k(rect(13, 16, 2, 2));
    },
  ],
  coin: [
    '金幣',
    (p) => {
      p.o(ell(MID, 14, 10.8), 'yellow', { deep: true })
        .f(sub(ell(MID, 14, 8), ell(MID, 14, 7)), 'yellow', 2)
        .a(
          10,
          9,
          [
            '...kk...',
            '..kkkk..',
            '.kkkkkk.',
            'kkkkkkkk',
            '.kkkkkk.',
            '.kkkkkk.',
            '.kk..kk.',
            '.k....k.',
          ],
          { k: ['yellow', 3] },
        )
        .d('yellow', 0, 12, 10, 12, 11, 11, 12);
    },
  ],
  coins: [
    '一疊金幣',
    (p) => {
      for (const y of [23, 20, 17]) p.o(ell(8, y, 6, 2.4), 'yellow', { g: 0, s: 1 });
      for (const y of [23, 20, 17, 14, 11, 8]) p.o(ell(19, y, 6, 2.4), 'yellow', { g: 0, s: 1 });
      p.o(ell(8, 12, 3.4, 3.8), 'yellow', { g: 1, s: 1 });
    },
  ],
  moneybag: [
    '錢袋',
    (p) => {
      p.o(poly(8, 2, 11, 4, 13.5, 2, 16, 4, 19, 2, 17, 9, 10, 9), 'brown', { g: 0, s: 1 })
        .o(blob(10, 9, 17, 9, 23, 16, 23, 23, 18, 26, 9, 26, 4, 23, 4, 16), 'brown', {})
        .o(box(8, 8, 11, 2, 0), 'red', { g: 0, s: 1 });
      p.a(11, 14, ['.yyyy.', 'yy..y.', 'yy....', '.yyyy.', '....yy', '.y..yy', '.yyyy.'], {
        y: ['yellow'],
      }).d('yellow', 1, 13, 13, 14, 13, 13, 21, 14, 21);
    },
  ],
  gem: [
    '寶石',
    (p) => {
      p.o(poly(7, 4, 20, 4, 25, 11, 13.5, 25, 2, 11), 'mint', { g: 0, s: 0, l: 0 });
      p.f(poly(7, 4, 20, 4, 25, 11, 2, 11), 'mint', 0)
        .f(poly(20, 4, 25, 11, 18, 11), 'mint', 1)
        .f(poly(18, 11, 25, 11, 13.5, 25), 'mint', 2)
        .f(poly(2, 11, 9, 11, 13.5, 25), 'mint', 1)
        .f(poly(9, 11, 18, 11, 13.5, 24), 'mint', 0);
      p.on(
        or(
          rect(2, 11, 24, 1),
          line(9, 11, 13, 25),
          line(18, 11, 14, 25),
          line(9, 11, 12, 4),
          line(18, 11, 15, 4),
        ),
        'mint',
        3,
      ).d('cream', 0, 7, 6, 8, 6, 6, 7, 11, 13, 11, 14);
    },
  ],
  ring: [
    '戒指',
    (p) => {
      p.o(sub(ell(MID, 18, 8.4), ell(MID, 18.4, 5.4)), 'yellow', { g: 0, s: 1 });
      p.o(poly(9, 2, 18, 2, 21, 6, 13.5, 12, 6, 6), 'red', { g: 1 }).on(
        rect(6, 5, 16, 1),
        'red',
        0,
      );
    },
  ],
  crown: [
    '王冠',
    (p) => {
      p.o(poly(2, 7, 8, 13, 13.5, 4, 19, 13, 25, 7, 23, 22, 4, 22), 'yellow', {});
      for (const [x, y] of [
        [2, 6],
        [25, 6],
      ] as const)
        p.o(ell(x, y, 1), 'red', { g: 0, s: 0 });
      p.o(ell(13.5, 3.5, 1.4), 'red', { g: 0, s: 0 })
        .o(rect(4, 20, 20, 4), 'red', { g: 0, s: 1 })
        .f(rect(13, 21, 2, 2), 'mint')
        .f(sym(rect(7, 21, 2, 2)), 'blue', 0);
    },
  ],
  amulet: [
    '護身符',
    (p) => {
      p.k(or(line(5, 1, 5, 8, 11, 14), line(22, 1, 22, 8, 16, 14)));
      p.o(ell(MID, 18, 7.4), 'yellow', { g: 0 })
        .o(ell(MID, 18, 4), 'purple', { g: 1 })
        .f(poly(14, 15, 16, 18, 14, 21, 13, 18), 'purple', 0);
    },
  ],
  torch: [
    '火把',
    (p) => {
      p.o(poly(10, 14, 17, 14, 15, 26, 12, 26), 'brown', { g: 0 }).on(
        or(line(10, 18, 16, 21), line(11, 22, 15, 24)),
        'brown',
        3,
      );
      p.o(blob(13, 0, 18, 5, 21, 10, 18, 15, 9, 15, 6, 10, 9, 6, 11, 7), 'orange', { g: 0 })
        .f(blob(13.5, 5, 17, 10, 15, 14, 11, 14, 10, 10), 'yellow')
        .f(ell(13.5, 12, 1.4, 2), 'yellow', 0);
    },
  ],
  lantern: [
    '提燈',
    (p) => {
      p.k(or(line(9, 7, 9, 3, 12, 1, 15, 1, 18, 3, 18, 7)));
      p.o(rect(7, 9, 14, 13), 'yellow', { g: 0, l: 0, s: 0 })
        .f(rect(7, 9, 14, 13), 'yellow', 0)
        .f(blob(13.5, 11, 17, 17, 14, 21, 10, 17), 'orange')
        .f(ell(13.5, 18, 1.4), 'yellow');
      p.k(sym(rect(9, 9, 1, 13)))
        .o(box(6, 5, 16, 4, 1), 'red', { g: 1, s: 1 })
        .o(box(5, 22, 18, 4, 1), 'red', { g: 0, s: 1 });
    },
  ],
  rope: [
    '繩索',
    (p) => {
      p.o(sub(ell(MID, 13, 11, 8.6), ell(MID, 12, 5, 3)), 'brown', { g: 0 })
        .on(or(sub(ell(MID, 13, 9, 6.6), ell(MID, 12.6, 8, 5.6))), 'brown', 3)
        .on(
          from((x, y) => (x + y) % 4 === 0),
          'brown',
          0,
        );
      p.o(limb(18, 20, 24, 25, 1.2), 'brown', { g: 0, s: 1 }).o(rect(4, 10, 4, 7), 'orange', {
        g: 0,
        s: 1,
      });
    },
  ],
  backpack: [
    '背包',
    (p) => {
      p.o(sub(box(9, 0, 10, 6, 2), rect(11, 2, 6, 4)), 'red', { g: 0, s: 0 })
        .o(sym(box(1, 14, 5, 9, 1)), 'brown', { g: 0, s: 1 })
        .o(box(5, 3, 18, 23, 4), 'green', {})
        .o(box(5, 4, 18, 9, 3), 'green', { g: 0, s: 1 })
        .o(box(8, 16, 12, 8, 1), 'brown', { g: 0, s: 1 })
        .f(sym(rect(9, 10, 2, 6)), 'yellow')
        .f(rect(12, 18, 4, 2), 'yellow');
    },
  ],
  tent: [
    '帳篷',
    (p) => {
      p.o(poly(13.5, 4, 26, 24, 1, 24), 'orange', { g: 0 })
        .f(poly(13.5, 4, 26, 24, 18, 24), 'orange', 2)
        .k(poly(13.5, 9, 18, 24, 9, 24))
        .f(poly(13.5, 13, 16, 24, 11, 24), 'yellow')
        .k(or(line(13, 4, 11, 1), line(14, 4, 16, 1)));
      p.o(sym(rect(1, 24, 3, 2)), 'gray', { g: 0, s: 0 });
    },
  ],
  campfire: [
    '營火',
    (p) => {
      p.o(blob(13, 1, 18, 7, 21, 13, 19, 20, 8, 20, 6, 13, 9, 8, 11, 9), 'orange', { g: 0 })
        .f(blob(13.5, 8, 17, 14, 16, 19, 11, 19, 10, 14), 'yellow')
        .f(ell(13.5, 16.6, 1.8, 2.4), 'yellow', 0);
      p.o(limb(4, 20, 23, 25, 1.4), 'brown', { g: 0, s: 1 }).o(limb(23, 20, 4, 25, 1.4), 'brown', {
        g: 0,
        s: 1,
      });
    },
  ],
  bomb: [
    '炸彈',
    (p) => {
      p.o(ell(12, 17, 9), 'dark', {})
        .o(poly(15, 6, 21, 10, 19, 13, 13, 9), 'gray', { g: 0, s: 1 })
        .k(line(18, 8, 20, 4, 23, 4));
      p.o(ell(24, 4, 1.4), 'yellow', { g: 0, s: 0, bare: true }).d(
        'orange',
        1,
        24,
        1,
        26,
        2,
        27,
        4,
        26,
        6,
        24,
        7,
        22,
        2,
      );
    },
  ],
  telescope: [
    '望遠鏡',
    (p) => {
      p.o(poly(2, 20, 7, 25, 12, 20, 7, 15), 'yellow', { g: 0, s: 1 })
        .o(poly(8, 14, 13, 19, 18, 14, 13, 9), 'brown', { g: 1 })
        .o(poly(13, 7, 20, 14, 26, 8, 19, 1), 'yellow', {})
        .on(poly(17, 3, 24, 10, 26, 8, 19, 1), 'orange', 1);
    },
  ],
  pickaxe: [
    '十字鎬',
    (p) => {
      p.o(limb(5, 25, 19, 8, 1.1), 'brown', { g: 0, s: 1 }).o(
        blob(6, 4, 13, 2, 20, 5, 25, 12, 25, 21, 22, 13, 17, 8, 11, 5),
        'gray',
        { g: 0, s: 1 },
      );
    },
  ],
  fishing: [
    '釣竿',
    (p) => {
      p.k(line(24, 3, 24, 18))
        .o(chain([3, 25, 1.2], [14, 12, 0.8], [24, 2, 0.4]), 'brown', { g: 0, s: 0 })
        .o(ell(8, 20, 2.2), 'red', { g: 0, s: 1 })
        .o(ell(24, 19, 1.6), 'red', { g: 0, s: 0 })
        .on(rect(22, 20, 5, 2), 'cream', 1)
        .k(line(24, 22, 24, 24, 22, 25));
    },
  ],
  feather: [
    '羽毛',
    (p) => {
      p.k(line(3, 26, 10, 18))
        .o(blob(8, 20, 7, 12, 14, 4, 24, 1, 24, 9, 18, 18, 11, 21), 'blue', {})
        .on(line(9, 19, 22, 4), 'blue', 3)
        .k(or(line(17, 18, 15, 15), line(21, 12, 18, 11), line(8, 11, 11, 13)));
    },
  ],
  hourglass: [
    '沙漏',
    (p) => {
      p.o(poly(7, 5, 20, 5, 20, 9, 15, 14, 20, 19, 20, 23, 7, 23, 7, 19, 12, 14, 7, 9), 'blue', {
        g: 0,
        s: 0,
        l: 0,
      }).f(poly(8, 5, 19, 5, 19, 9, 14, 14, 19, 19, 19, 23, 8, 23, 8, 19, 13, 14, 8, 9), 'blue', 0);
      p.f(poly(9, 8, 18, 8, 14, 13, 13, 13), 'yellow')
        .f(rect(13, 13, 2, 7), 'yellow')
        .f(poly(8, 23, 13.5, 18, 19, 23), 'yellow')
        .f(rect(8, 22, 12, 1), 'yellow', 2);
      p.o(box(4, 2, 20, 3, 1), 'brown', { g: 0, s: 1 }).o(box(4, 23, 20, 3, 1), 'brown', {
        g: 0,
        s: 1,
      });
    },
  ],
  bell: [
    '鈴鐺',
    (p) => {
      p.o(ell(MID, 24, 2.4), 'orange', { g: 0, s: 1 })
        .o(blob(13.5, 3, 19, 6, 21, 14, 24, 21, 3, 21, 6, 14, 8, 6), 'yellow', {})
        .on(rect(4, 18, 20, 1), 'yellow', 3)
        .o(sub(ell(MID, 2.4, 2), ell(MID, 2.4, 0.4)), 'yellow', { g: 0, s: 0 });
    },
  ],
  flag: [
    '旗子',
    (p) => {
      p.o(limb(5, 2, 5, 26, 0.8), 'brown', { g: 0, s: 0 })
        .o(blob(7, 3, 13, 5, 19, 3, 25, 5, 23, 10, 25, 16, 19, 14, 13, 16, 7, 14), 'red', { g: 1 })
        .o(ell(5, 2, 1), 'yellow', { g: 0, s: 0 })
        .a(12, 7, ['..y..', 'yyyyy', '.yyy.', '.y.y.'], { y: ['yellow'] });
    },
  ],
  anvil: [
    '鐵砧',
    (p) => {
      p.o(
        poly(
          1,
          7,
          25,
          7,
          25,
          13,
          18,
          14,
          17,
          19,
          21,
          22,
          21,
          25,
          6,
          25,
          6,
          22,
          10,
          19,
          9,
          14,
          5,
          13,
        ),
        'gray',
        {},
      ).on(rect(2, 11, 23, 1), 'gray', 3);
    },
  ],
};

import type { IconSet } from '../catalog';
import { box, ell, face, kit, MID, sym, within } from '../pen';
import type { Ramp } from '../ramps';
import { starShape } from './status';

const { rect, poly, limb, line, blob, or, sub, from } = kit;
const cloud = (dx = 0, dy = 0) =>
  or(
    ell(8 + dx, 13 + dy, 5),
    ell(14 + dx, 9 + dy, 6),
    ell(20 + dx, 13 + dy, 4.6),
    rect(6 + dx, 13 + dy, 15, 6),
  );

export const SEASONS: IconSet = {
  sun: [
    '太陽',
    (p) => {
      p.o(
        or(
          ...Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            const [c, s] = [Math.cos(a), Math.sin(a)];
            return poly(
              MID + c * 13,
              14 + s * 13,
              MID + c * 8 - s * 3,
              14 + s * 8 + c * 3,
              MID + c * 8 + s * 3,
              14 + s * 8 - c * 3,
            );
          }),
        ),
        'orange',
        { g: 0, s: 0, l: 0 },
      ).o(ell(MID, 14, 7.6), 'yellow', {});
      face(p, 13, 3);
    },
  ],
  moon: [
    '月亮',
    (p) => {
      p.o(sub(ell(12, 14, 11.4), ell(18, 10, 9)), 'yellow', {})
        .d('yellow', 1, 21, 4, 20, 5, 22, 5, 21, 6, 24, 11, 23, 12, 25, 12, 24, 13)
        .d('yellow', 0, 21, 5, 24, 12);
    },
  ],
  cloud: [
    '雲',
    (p) => {
      p.o(cloud(0, 3), 'cream', {});
      face(p, 15, 3);
    },
  ],
  rain: [
    '下雨',
    (p) => {
      p.o(cloud(0, -1), 'gray', {});
      for (const [x, y] of [
        [6, 21],
        [12, 22],
        [18, 21],
        [9, 25],
        [15, 25],
        [21, 25],
      ] as const)
        p.f(limb(x + 0.6, y - 1, x - 0.4, y + 1, 0.8), 'blue');
    },
  ],
  thunder: [
    '打雷',
    (p) => {
      p.o(cloud(0, -1), 'dark', {}).o(
        poly(15, 13, 9, 20, 13, 20, 11, 27, 19, 18, 15, 18, 18, 13),
        'yellow',
        { g: 0, s: 1 },
      );
    },
  ],
  snow: [
    '雪花',
    (p) => {
      const m = or(
        rect(13, 2, 2, 24),
        limb(3.4, 8, 23.6, 20, 0.9),
        limb(23.6, 8, 3.4, 20, 0.9),
        sym(limb(10, 4, 13, 7, 0.7)),
        sym(limb(10, 24, 13, 21, 0.7)),
        sym(limb(4, 12, 7, 10.6, 0.7)),
        sym(limb(7, 6, 7, 10, 0.7)),
        sym(limb(4, 16, 7, 17.4, 0.7)),
        sym(limb(7, 22, 7, 18, 0.7)),
      );
      p.o(m, 'blue', { g: 0, s: 0, l: 0 })
        .f(m, 'blue', 0)
        .on(ell(MID, 14, 2), 'cream', 0);
    },
  ],
  rainbow: [
    '彩虹',
    (p) => {
      const top = rect(0, 0, 28, 21);
      const arc = (r: number) => within(ell(MID, 20, r, r), top);
      p.o(sub(arc(12), arc(4)), 'red', { g: 0, s: 0, l: 0 });
      for (const [r, c] of [
        [10.6, 'orange'],
        [9.2, 'yellow'],
        [7.8, 'green'],
        [6.4, 'blue'],
        [5, 'purple'],
      ] as const)
        p.f(sub(arc(r), arc(3.8)), c);
      p.k(sub(arc(4), arc(3))).clear(arc(3));
      p.o(sym(or(ell(4, 21, 3), ell(8, 22, 2.6), rect(4, 21, 5, 4))), 'cream', { g: 0, s: 1 });
    },
  ],
  comet: [
    '流星',
    (p) => {
      p.f(poly(17, 10, 1, 17, 3, 20, 1, 24, 6, 23, 8, 26, 20, 16), 'blue', 0)
        .f(poly(16, 12, 5, 19, 9, 21, 19, 16), 'blue')
        .o(starShape(18, 10, 8), 'yellow', {});
    },
  ],
  planet: [
    '星球',
    (p) => {
      p.o(ell(MID, 14, 8), 'purple', {}).on(
        within(ell(MID, 14, 8), or(rect(4, 10, 20, 2), rect(4, 16, 20, 2))),
        'pink',
        1,
      );
      const ring = sub(ell(MID, 14, 13, 4.4, -20), ell(MID, 13.6, 9.6, 2, -20));
      const front = within(
        ring,
        or(
          from((x, y) => y > 14 - (x - MID) * 0.36),
          sub(ring, ell(MID, 14, 8)),
        ),
      );
      p.k(sub(kit.grow(front), front))
        .f(front, 'yellow')
        .on(
          within(
            front,
            from((x, y) => x > 17 && y < 16),
          ),
          'yellow',
          0,
        );
    },
  ],
  earth: [
    '地球',
    (p) => {
      p.o(ell(MID, 14, 11.4), 'blue', {});
      const g = or(
        blob(6, 7, 12, 4, 14, 8, 11, 12, 8, 12, 9, 17, 6, 14),
        blob(15, 13, 21, 11, 24, 15, 20, 21, 17, 23, 15, 18),
        blob(18, 5, 21, 6, 21, 8, 18, 8),
      );
      p.tone(within(g, ell(MID, 14, 11)), 'green');
    },
  ],
  tornado: [
    '龍捲風',
    (p) => {
      for (const [x, y, r] of [
        [13, 25, 2],
        [12, 21, 4],
        [14, 17, 6],
        [13, 12.4, 8.6],
        [14, 7, 11.6],
      ] as const)
        p.o(ell(x, y, r, r > 5 ? 2.6 : 1.8), 'gray', { g: 0, s: 1 });
      p.f(ell(14, 7, 8, 1), 'gray', 3);
    },
  ],
  snowman: [
    '雪人',
    (p) => {
      p.k(sym(line(6, 17, 1, 13)))
        .o(ell(MID, 20, 8, 6.4), 'cream', { g: 0 })
        .o(ell(MID, 11, 6, 5.4), 'cream', { g: 0 })
        .k(sym(rect(11, 9, 1, 2)))
        .o(poly(13, 11, 19, 12, 13, 13), 'orange', { g: 0, s: 0 })
        .o(box(7, 15, 14, 3, 1), 'red', { g: 0, s: 1 })
        .o(rect(17, 17, 3, 5), 'red', { g: 0, s: 1 })
        .k(or(rect(13, 20, 1, 1), rect(13, 23, 1, 1)))
        .o(rect(9, 1, 10, 5), 'dark', { g: 0, s: 1 })
        .o(rect(6, 5, 16, 2), 'dark', { g: 0, s: 0 });
    },
  ],
  xmastree: [
    '聖誕樹',
    (p) => {
      p.o(rect(12, 22, 4, 4), 'brown', { g: 0, s: 1 })
        .o(poly(13.5, 12, 24, 23, 3, 23), 'green', { g: 0 })
        .o(poly(13.5, 7, 22, 17, 5, 17), 'green', { g: 0 })
        .o(poly(13.5, 3, 20, 11, 7, 11), 'green', { g: 0 })
        .o(starShape(MID, 3.6, 3.6), 'yellow', { g: 0, s: 0 });
      p.d('red', 1, 11, 9, 12, 9, 17, 14, 18, 14, 8, 20, 9, 20)
        .d('yellow', 1, 15, 8, 9, 15, 10, 15, 18, 21, 19, 21)
        .d('blue', 0, 14, 12, 13, 18, 14, 18, 14, 13);
    },
  ],
  santahat: [
    '聖誕帽',
    (p) => {
      p.o(poly(4, 19, 8, 8, 15, 3, 22, 5, 25, 11, 21, 11, 23, 19), 'red', {})
        .o(ell(23, 13, 3), 'cream', { g: 0, s: 1 })
        .o(box(2, 18, 24, 6, 2), 'cream', { g: 0 });
    },
  ],
  stocking: [
    '聖誕襪',
    (p) => {
      p.o(poly(9, 6, 21, 6, 21, 20, 15, 25, 6, 25, 3, 21, 5, 18, 9, 17), 'red', {})
        .on(or(rect(9, 11, 12, 1), rect(9, 14, 12, 1)), 'cream', 1)
        .on(within(ell(5, 22, 4), rect(0, 17, 12, 11)), 'green', 1)
        .o(box(7, 2, 16, 6, 1), 'cream', { g: 0, s: 1 });
    },
  ],
  candycane: [
    '拐杖糖',
    (p) => {
      const m = or(
        limb(9, 25, 9, 9, 2.2),
        sub(ell(14.6, 9, 7.8), ell(14.6, 9, 3.6), rect(0, 10, 28, 9)),
        rect(18, 9, 4, 4),
      );
      p.o(m, 'cream', { g: 0, s: 1 }).tone(
        within(
          m,
          from((x, y) => (x + y) % 6 < 3),
        ),
        'red',
      );
      p.o(or(poly(9, 19, 3, 16, 3, 23), poly(9, 19, 15, 16, 15, 23)), 'green', { g: 0, s: 1 }).o(
        rect(8, 18, 3, 3),
        'green',
        { g: 0, s: 0 },
      );
    },
  ],
  wreath: [
    '花圈',
    (p) => {
      p.o(
        sub(
          or(
            ...Array.from({ length: 10 }, (_, i) =>
              ell(MID + Math.cos((i * Math.PI) / 5) * 8, 13 + Math.sin((i * Math.PI) / 5) * 8, 4),
            ),
          ),
          ell(MID, 13, 4.4),
        ),
        'green',
        { g: 0 },
      )
        .d('red', 1, 7, 6, 8, 6, 20, 8, 20, 9, 4, 14, 5, 14, 22, 16, 21, 16)
        .d('yellow', 1, 13, 4, 14, 4, 5, 9, 23, 12);
      p.o(sym(poly(13, 21, 7, 18, 7, 25)), 'red', { g: 0, s: 1 }).o(rect(12, 20, 4, 3), 'red', {
        g: 0,
        s: 0,
      });
    },
  ],
  gingerbread: [
    '薑餅人',
    (p) => {
      p.o(
        or(
          ell(MID, 7, 6),
          limb(4, 15, 23, 15, 2.4),
          limb(12, 16, 9, 24, 2.6),
          limb(15, 16, 18, 24, 2.6),
          rect(10, 12, 8, 9),
        ),
        'brown',
        { g: 0 },
      );
      face(p, 6, 3, { mouth: 'smile' });
      p.d(
        'cream',
        0,
        3,
        13,
        3,
        14,
        3,
        15,
        3,
        16,
        24,
        13,
        24,
        14,
        24,
        15,
        24,
        16,
        8,
        25,
        9,
        25,
        10,
        25,
        17,
        25,
        18,
        25,
        19,
        25,
      )
        .d('red', 1, 13, 14, 14, 14, 13, 15, 14, 15)
        .d('green', 1, 13, 18, 14, 18, 13, 19, 14, 19);
    },
  ],
  firework: [
    '煙火',
    (p) => {
      const ray = (
        cx: number,
        cy: number,
        r0: number,
        r1: number,
        n: number,
        ramp: Ramp,
        turn = 0,
      ) => {
        for (let i = 0; i < n; i++) {
          const a = ((i + turn) * Math.PI * 2) / n;
          p.o(
            limb(
              cx + Math.cos(a) * r0,
              cy + Math.sin(a) * r0,
              cx + Math.cos(a) * r1,
              cy + Math.sin(a) * r1,
              0.8,
            ),
            ramp,
            { g: 0, s: 0, l: 0 },
          );
        }
      };
      ray(12, 11, 9, 10.4, 8, 'red', 0.5);
      ray(12, 11, 3.4, 7.4, 8, 'yellow');
      p.o(ell(12, 11, 1.4), 'cream', { g: 0, s: 0 });
      ray(22, 22, 3, 4, 6, 'blue', 0.5);
      p.o(ell(22, 22, 1), 'mint', { g: 0, s: 0, l: 0 }).o(ell(4, 22, 1), 'pink', {
        g: 0,
        s: 0,
        l: 0,
      });
    },
  ],
  redlantern: [
    '紅燈籠',
    (p) => {
      p.k(rect(13, 0, 2, 3))
        .o(ell(MID, 12, 11, 7.6), 'red', {})
        .on(or(sym(line(9, 5, 7, 12, 9, 19)), rect(13, 5, 1, 15)), 'red', 2)
        .o(rect(9, 3, 10, 2), 'yellow', { g: 0, s: 1 })
        .o(rect(9, 19, 10, 2), 'yellow', { g: 0, s: 1 })
        .f(or(rect(11, 22, 1, 4), rect(13, 22, 2, 5), rect(16, 22, 1, 4)), 'yellow')
        .a(11, 9, ['..kk..', 'kkkkkk', '.k..k.', 'kkkkkk', '..kk..', '..kk..'], { k: ['yellow'] });
    },
  ],
  redpacket: [
    '紅包',
    (p) => {
      p.o(box(5, 2, 18, 24, 1), 'red', {})
        .on(or(line(6, 8, 13, 12, 21, 8), line(6, 9, 13, 13, 21, 9)), 'red', 2)
        .o(ell(MID, 14, 4), 'yellow', { g: 0, s: 1 })
        .k(rect(13, 13, 2, 2))
        .f(sym(rect(8, 21, 3, 1)), 'yellow')
        .f(rect(12, 22, 4, 1), 'yellow');
    },
  ],
  firecracker: [
    '鞭炮',
    (p) => {
      p.k(rect(13, 1, 2, 25));
      for (let i = 0; i < 5; i++) {
        p.o(poly(4, 5 + i * 4, 12, 3 + i * 4, 12, 6 + i * 4, 4, 8 + i * 4), 'red', { g: 0, s: 1 })
          .o(poly(23, 5 + i * 4, 15, 3 + i * 4, 15, 6 + i * 4, 23, 8 + i * 4), 'red', {
            g: 0,
            s: 1,
          })
          .f(or(rect(4, 5 + i * 4, 1, 3), rect(22, 5 + i * 4, 1, 3)), 'yellow');
      }
      p.o(rect(11, 1, 6, 2), 'yellow', { g: 0, s: 0 }).d(
        'orange',
        1,
        12,
        26,
        15,
        26,
        13,
        27,
        14,
        25,
      );
    },
  ],
  mooncake: [
    '月餅',
    (p) => {
      p.o(
        or(
          ...Array.from({ length: 12 }, (_, i) =>
            ell(MID + Math.cos((i * Math.PI) / 6) * 9, 14 + Math.sin((i * Math.PI) / 6) * 9, 2.4),
          ),
          ell(MID, 14, 9),
        ),
        'orange',
        { g: 0 },
      )
        .f(sub(ell(MID, 14, 7.6), ell(MID, 14, 6.8)), 'brown', 2)
        .a(
          10,
          10,
          ['kkkkkkkk', 'k......k', 'k.kkkk.k', 'kkkkkkkk', 'k..kk..k', 'k.k..k.k', 'kkkkkkkk'],
          { k: ['brown', 2] },
        );
    },
  ],
  zongzi: [
    '粽子',
    (p) => {
      p.o(poly(13.5, 2, 26, 23, 20, 26, 7, 26, 1, 23), 'green', {})
        .on(poly(13.5, 2, 26, 23, 20, 26, 13, 16), 'green', 2)
        .on(or(line(13, 4, 5, 24), line(13, 16, 7, 26), line(14, 16, 24, 22)), 'green', 3)
        .f(or(line(6, 14, 21, 18), line(6, 15, 21, 19)), 'red')
        .f(ell(14, 17, 1.6), 'red')
        .f(line(14, 18, 11, 23), 'red')
        .f(line(15, 18, 18, 23), 'red');
    },
  ],
  easteregg: [
    '彩蛋',
    (p) => {
      const m = blob(13.5, 1, 20, 7, 23, 16, 20, 24, 13.5, 26, 7, 24, 4, 16, 7, 7);
      p.o(m, 'mint', {})
        .tone(
          within(
            m,
            from((x, y) => Math.abs(y - 13 - (Math.abs((x % 6) - 3) - 1.5)) < 1.6),
          ),
          'yellow',
        )
        .tone(within(m, rect(0, 18, 28, 3)), 'pink')
        .on(
          within(
            m,
            from(
              (x, y) =>
                (y === 5 && x % 4 === 2) ||
                (y === 8 && x % 4 === 0) ||
                (y === 19 && x % 3 === 0) ||
                (y === 23 && x % 4 === 2),
            ),
          ),
          'cream',
          0,
        );
    },
  ],
  kadomatsu: [
    '門松',
    (p) => {
      p.o(rect(12, 3, 4, 14), 'green', { g: 0, s: 1 })
        .o(rect(7, 7, 4, 11), 'green', { g: 0, s: 1 })
        .o(rect(17, 7, 4, 11), 'green', { g: 0, s: 1 })
        .f(or(rect(12, 3, 4, 2), rect(7, 7, 4, 2), rect(17, 7, 4, 2)), 'yellow', 0)
        .o(sym(blob(2, 17, 6, 13, 10, 18, 4, 20)), 'mint', { g: 0, s: 1 })
        .o(poly(6, 18, 21, 18, 20, 26, 7, 26), 'brown', { g: 0 })
        .f(rect(6, 21, 16, 2), 'yellow')
        .o(ell(MID, 20, 2), 'red', { g: 1, s: 0 });
    },
  ],
  fan: [
    '扇子',
    (p) => {
      const m = within(
        sub(ell(MID, 21, 13, 17), ell(MID, 22, 4, 4)),
        poly(13.5, 25, -4, 8, -4, -6, 31, -6, 31, 8),
      );
      p.o(m, 'red', { g: 0 })
        .tone(within(m, sub(ell(MID, 21, 13, 17), ell(MID, 21, 10, 13))), 'yellow')
        .on(
          or(
            ...[-6, -3, 0, 3, 6].map((d) =>
              line(MID + d * 0.4, 20, MID + d * 2, 4 + Math.abs(d) * 0.5),
            ),
          ),
          'red',
          3,
        )
        .o(poly(10, 19, 17, 19, 14, 26, 13, 26), 'brown', { g: 0, s: 1 });
    },
  ],
  valentine: [
    '情人節巧克力',
    (p) => {
      const m = or(sym(ell(8, 10, 6.4)), poly(1.2, 12, 25.8, 12, 13.5, 26));
      const inner = or(sym(ell(8.6, 10.6, 4.4)), poly(4, 13, 23, 13, 13.5, 23));
      p.o(m, 'red', {})
        .k(inner)
        .f(or(sym(ell(8.8, 10.8, 3.4)), poly(5.4, 13, 21.6, 13, 13.5, 21.4)), 'cream', 2);
      p.o(ell(8, 10, 1.8), 'brown', { g: 1, s: 1 })
        .o(rect(12, 9, 4, 4), 'pink', { g: 1, s: 1 })
        .o(ell(20, 10, 1.8), 'brown', { g: 1, s: 1 })
        .o(rect(9, 14, 3, 3), 'cream', { g: 0, s: 1 })
        .o(ell(16, 16, 1.8), 'brown', { g: 1, s: 1 });
    },
  ],
};

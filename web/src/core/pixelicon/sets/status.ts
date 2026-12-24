import type { IconSet } from '../catalog';
import { box, ell, kit, MID, type Pen, sym, within } from '../pen';
import type { Ramp } from '../ramps';

const { rect, poly, limb, line, blob, or, sub, from, chain } = kit;

export const heart = or(sym(ell(7.6, 9.4, 5.6)), poly(1.4, 11, 25.6, 11, 13.5, 25));
export const starShape = (cx: number, cy: number, r: number, k = 0.46, n = 5) =>
  poly(
    ...Array.from({ length: n * 2 }, (_, i) => {
      const a = (i * Math.PI) / n - Math.PI / 2;
      const q = i % 2 ? r * k : r;
      return [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
    }).flat(),
  );
const arrow = (p: Pen, ramp: Ramp, up: boolean) => {
  const y = (v: number) => (up ? v : 27 - v);
  return p.o(
    poly(13.5, y(2), 24, y(13), 18, y(13), 18, y(25), 9, y(25), 9, y(13), 3, y(13)),
    ramp,
    {},
  );
};
/** 小箭頭疊在右下角（上升、下降） */
const mark = (p: Pen, up: boolean) => {
  const y = (v: number) => (up ? v : 43 - v);
  return p.o(
    poly(20.5, y(16), 26, y(21), 23, y(21), 23, y(26), 18, y(26), 18, y(21), 15, y(21)),
    up ? 'green' : 'purple',
    { g: 0, s: 1 },
  );
};
const bolt = poly(16, 1, 6, 15, 12, 15, 9, 27, 21, 11, 15, 11, 20, 1);
const flame = blob(13, 1, 19, 7, 23, 14, 21, 22, 14, 26, 7, 23, 4, 16, 7, 9, 10, 11);

export const STATUS: IconSet = {
  heart: ['愛心', (p) => p.o(heart, 'red', {})],
  halfheart: [
    '半顆心',
    (p) => {
      p.o(heart, 'red', {});
      p.tone(rect(14, 0, 14, 28), 'dark').k(rect(14, 6, 1, 19));
    },
  ],
  emptyheart: [
    '空的心',
    (p) => {
      p.o(heart, 'gray', {});
    },
  ],
  brokenheart: [
    '心碎',
    (p) => {
      p.o(heart, 'red', {});
      p.clear(chain([14, 3, 1], [12, 9, 0.9], [16, 13, 0.9], [12, 18, 0.8], [14, 25, 0.8]));
      const crack = chain([14, 3, 2], [12, 9, 1.9], [16, 13, 1.9], [12, 18, 1.8], [14, 25, 1.8]);
      const gap = chain([14, 3, 1], [12, 9, 0.9], [16, 13, 0.9], [12, 18, 0.8], [14, 25, 0.8]);
      p.k(within(sub(crack, gap), p.mask()));
    },
  ],
  burn: [
    '燃燒',
    (p) => {
      p.o(flame, 'orange', { g: 0 })
        .f(blob(13.5, 10, 18, 16, 17, 22, 13.5, 24, 10, 22, 9, 17), 'yellow')
        .f(ell(13.5, 20.4, 2, 2.6), 'yellow', 0);
    },
  ],
  curseflame: [
    '鬼火',
    (p) => {
      p.o(flame, 'blue', { g: 0 })
        .f(blob(13.5, 9, 19, 16, 18, 22, 13.5, 24, 9, 22, 8, 17), 'blue', 0)
        .k(sym(rect(10, 16, 2, 3)))
        .k(rect(12, 21, 4, 1));
    },
  ],
  freeze: [
    '冰凍',
    (p) => {
      p.o(poly(7, 3, 20, 3, 25, 9, 25, 20, 19, 25, 7, 25, 2, 19, 2, 9), 'blue', {}).f(
        poly(7, 4, 20, 4, 23, 9, 5, 9),
        'blue',
        0,
      );
      p.f(or(rect(13, 10, 2, 13), line(8, 13, 19, 20), line(19, 13, 8, 20)), 'cream', 0).f(
        or(sym(line(11, 11, 13, 13)), sym(line(11, 22, 13, 20))),
        'cream',
        0,
      );
    },
  ],
  shock: ['觸電', (p) => p.o(bolt, 'yellow', { g: 0 })],
  poisoned: [
    '中毒',
    (p) => {
      p.o(blob(13.5, 1, 18, 8, 23, 15, 21, 22, 13.5, 26, 6, 22, 4, 15, 9, 8), 'purple', {});
      p.k(sym(rect(8, 15, 3, 3)))
        .k(or(rect(13, 18, 2, 1), rect(10, 21, 8, 1)))
        .d('cream', 0, 11, 22, 13, 22, 16, 22);
    },
  ],
  bleed: [
    '流血',
    (p) => {
      p.o(blob(13.5, 1, 18, 8, 23, 15, 21, 22, 13.5, 26, 6, 22, 4, 15, 9, 8), 'red', {}).f(
        chain([8, 16, 0.8], [9, 20, 0.8], [12, 22, 0.8]),
        'red',
        0,
      );
    },
  ],
  sleep: [
    '睡著',
    (p) => {
      const z = (x: number, y: number, s: number, t: number) => {
        const m = from((i, j) => {
          const [a, b] = [i - x, j - y];
          return (
            a >= 0 &&
            a < s &&
            b >= 0 &&
            b < s &&
            (b < t || b >= s - t || Math.abs(a + b - s + 1) < t)
          );
        });
        p.o(m, 'blue', { g: 0, s: 1, l: 0 });
      };
      z(2, 14, 12, 3);
      z(14, 7, 8, 2);
      z(21, 1, 5, 1);
    },
  ],
  stun: [
    '暈眩',
    (p) => {
      p.k(sub(ell(MID, 15, 11.4, 6), ell(MID, 15, 9.8, 4.6)))
        .o(starShape(6, 9, 4.6), 'yellow', { g: 0, s: 1 })
        .o(starShape(21, 11, 4.6), 'yellow', { g: 0, s: 1 })
        .o(starShape(12, 21, 5), 'yellow', { g: 0, s: 1 });
    },
  ],
  silence: [
    '沉默',
    (p) => {
      p.o(box(2, 3, 24, 17, 3), 'cream', { g: 0 })
        .o(poly(7, 20, 13, 20, 6, 26), 'cream', { g: 0, s: 0 })
        .f(rect(7, 18, 6, 3), 'cream', 2)
        .f(or(limb(9, 7, 18, 15, 1.1), limb(18, 7, 9, 15, 1.1)), 'red');
    },
  ],
  blind: [
    '看不見',
    (p) => {
      p.o(blob(1, 14, 7, 8, 13.5, 6, 20, 8, 26, 14, 20, 20, 13.5, 22, 7, 20), 'cream', {
        g: 0,
        s: 1,
      })
        .o(ell(MID, 14, 4.8), 'blue', { g: 1 })
        .k(ell(MID, 14, 1.8))
        .o(limb(5, 23, 23, 5, 1), 'red', { g: 0, s: 0 });
    },
  ],
  charm: [
    '魅惑',
    (p) => {
      p.o(or(sym(ell(9, 11, 4)), poly(4.6, 12.4, 22.4, 12.4, 13.5, 23)), 'pink', {});
      const small = ['.kk.kk.', 'kabkabk', 'kbbbbbk', '.kbbbk.', '..kbk..', '...k...'];
      for (const [x, y] of [
        [0, 1],
        [20, 20],
      ] as const)
        p.a(x, y, small, { k: 'ink', a: ['red', 0], b: ['red'] });
    },
  ],
  confuse: [
    '混亂',
    (p) => {
      const m = ell(MID, 14, 12);
      p.o(m, 'purple', { g: 0, l: 0, s: 0 })
        .tone(m, 'purple')
        .on(
          from((x, y) => {
            const r = Math.hypot(x - MID, y - 14);
            const v = (r / 5.2 - Math.atan2(y - 14, x - MID) / (Math.PI * 2) + 10) % 1;
            return v < 0.46;
          }),
          'dark',
          2,
        );
    },
  ],
  fear: [
    '恐懼',
    (p) => {
      const m = ell(MID, 14, 11.4);
      p.o(m, 'blue', {})
        .tone(
          within(
            m,
            from((x, y) => y < 9 && (x % 4 < 2 || y < 6)),
          ),
          'purple',
        )
        .f(sym(ell(8.6, 12, 2.6, 3)), 'cream')
        .k(sym(rect(9, 12, 1, 2)))
        .k(blob(8, 20, 11, 18, 16, 18, 19, 20, 18, 23, 9, 23))
        .f(rect(10, 19, 8, 1), 'cream');
    },
  ],
  rage: [
    '憤怒',
    (p) => {
      p.o(ell(MID, 14, 11.4), 'red', {})
        .k(sym(or(line(6, 9, 11, 12), line(6, 10, 11, 13), rect(9, 13, 2, 2))))
        .k(rect(9, 18, 10, 4))
        .f(or(rect(10, 19, 2, 2), rect(13, 19, 2, 2), rect(16, 19, 2, 2)), 'cream')
        .o(or(rect(20, 2, 2, 7), rect(18, 4, 7, 2)), 'orange', { g: 0, s: 0 });
    },
  ],
  happy: [
    '開心',
    (p) => {
      p.o(ell(MID, 14, 11.4), 'yellow', {})
        .k(sym(line(7, 12, 9, 10, 11, 12)))
        .k(blob(7, 15, 20, 15, 18, 21, 13.5, 23, 9, 21))
        .f(ell(13.5, 21, 3, 1.4), 'red')
        .d('pink', 1, 4, 15, 5, 15, 22, 15, 23, 15);
    },
  ],
  sad: [
    '難過',
    (p) => {
      p.o(ell(MID, 14, 11.4), 'yellow', {})
        .k(sym(rect(8, 11, 2, 3)))
        .k(line(10, 21, 12, 19, 15, 19, 17, 21))
        .f(chain([8, 15, 0.6], [7.6, 19, 1.4]), 'blue')
        .k(sym(line(6, 9, 9, 8)));
    },
  ],
  dizzy: [
    '失去意識',
    (p) => {
      p.o(ell(MID, 14, 11.4), 'gray', {})
        .k(sym(or(line(7, 9, 11, 13), line(11, 9, 7, 13))))
        .k(ell(MID, 19, 2.4));
    },
  ],
  heal: ['回復', (p) => p.o(or(rect(10, 2, 8, 24), rect(2, 10, 24, 8)), 'green', {})],
  regen: [
    '持續回復',
    (p) => {
      p.o(sub(ell(MID, 14, 11.4), ell(MID, 14, 8.2)), 'green', { g: 0 })
        .clear(poly(17, 0, 28, 0, 28, 10, 20, 10))
        .o(poly(17, 1, 26, 6, 17, 12), 'green', { g: 0, s: 1 })
        .f(or(rect(12, 10, 4, 8), rect(10, 12, 8, 4)), 'red');
    },
  ],
  shieldup: [
    '防禦上升',
    (p) => {
      p.o(poly(11, 1, 20, 4, 20, 13, 17, 20, 11, 25, 5, 20, 2, 13, 2, 4), 'blue', {}).on(
        poly(11, 0, 21, 4, 20, 13, 17, 20, 11, 26),
        'blue',
        2,
      );
      mark(p, true);
    },
  ],
  shielddown: [
    '防禦下降',
    (p) => {
      p.o(poly(11, 1, 20, 4, 20, 13, 17, 20, 11, 25, 5, 20, 2, 13, 2, 4), 'gray', {}).k(
        line(13, 2, 10, 8, 13, 12, 9, 17, 11, 24),
      );
      mark(p, false);
    },
  ],
  attackup: [
    '攻擊上升',
    (p) => {
      p.o(poly(7, 14, 18, 3, 22, 2, 21, 6, 10, 17), 'gray', { g: 0, s: 1 })
        .o(limb(2, 23, 7, 18, 1), 'brown', { g: 0, s: 1 })
        .o(limb(4, 13, 11, 20, 0.9), 'yellow', { g: 0, s: 0 });
      mark(p, true);
    },
  ],
  attackdown: [
    '攻擊下降',
    (p) => {
      p.o(poly(7, 14, 13, 8, 15, 11, 10, 17), 'gray', { g: 0, s: 1 })
        .o(poly(17, 7, 20, 2, 25, 2, 23, 7, 20, 9), 'gray', { g: 0, s: 1 })
        .o(limb(2, 23, 7, 18, 1), 'brown', { g: 0, s: 1 })
        .o(limb(4, 13, 11, 20, 0.9), 'yellow', { g: 0, s: 0 });
      mark(p, false);
    },
  ],
  haste: [
    '加速',
    (p) => {
      p.o(or(rect(12, 4, 8, 12), box(12, 14, 14, 7, 2)), 'red', { g: 1 })
        .o(rect(12, 21, 14, 3), 'cream', { g: 0, s: 1 })
        .o(poly(11, 6, 1, 3, 3, 9, 1, 11, 5, 13, 4, 16, 11, 16), 'cream', { g: 0, s: 1 })
        .k(or(line(4, 8, 10, 9), line(5, 12, 10, 12)));
      p.k(or(rect(3, 19, 6, 1), rect(5, 22, 5, 1)));
    },
  ],
  slow: [
    '減速',
    (p) => {
      p.o(sub(ell(MID, 6, 3.4), ell(MID, 6, 1.4)), 'gray', { g: 0, s: 1 })
        .o(poly(8, 10, 19, 10, 24, 25, 3, 25), 'gray', {})
        .a(8, 15, ['.k...kkk', 'kk...k.k', '.k...k.k', '.k...k.k', 'kkk..kkk'], { k: 'ink' });
    },
  ],
  dead: [
    '死亡',
    (p) => {
      p.o(box(8, 18, 12, 8, 1), 'cream', { g: 0, s: 1 })
        .o(ell(MID, 11.4, 11, 9.6), 'cream', {})
        .k(sym(ell(8.6, 13, 2.8)))
        .k(poly(13.5, 15, 15.4, 18, 11.6, 18))
        .k(or(rect(11, 21, 1, 5), rect(13, 21, 2, 5), rect(16, 21, 1, 5)));
    },
  ],
  sanity: [
    '理智',
    (p) => {
      p.o(
        or(sym(ell(8, 9, 5)), sym(ell(6, 15, 4.6)), sym(ell(9, 19, 4.6)), rect(9, 6, 10, 14)),
        'pink',
        {},
      )
        .k(rect(13, 4, 1, 19))
        .f(
          or(
            line(4, 13, 8, 12, 10, 14),
            line(7, 8, 10, 9),
            line(6, 19, 9, 18, 11, 20),
            line(17, 8, 20, 10),
            line(16, 14, 19, 13, 23, 15),
            line(17, 19, 21, 18),
          ),
          'red',
          2,
        );
    },
  ],
  luck: [
    '幸運',
    (p) => {
      p.o(
        or(sub(ell(MID, 12, 11, 11), ell(MID, 11.6, 5.8, 6.4)), sym(rect(3, 12, 5, 13))),
        'yellow',
        { g: 1 },
      )
        .clear(rect(9, 13, 10, 15))
        .k(sym(rect(8, 13, 1, 13)))
        .k(sym(or(rect(4, 14, 2, 2), rect(4, 20, 2, 2), rect(6, 7, 2, 2))))
        .k(rect(13, 3, 2, 2));
    },
  ],
  lock: [
    '上鎖',
    (p) => {
      p.o(or(sub(ell(MID, 9, 7, 7.4), ell(MID, 9, 4.4, 4.8)), sym(rect(7, 9, 2, 5))), 'gray', {
        g: 0,
        s: 1,
      })
        .clear(rect(10, 10, 8, 4))
        .o(box(4, 13, 20, 13, 1), 'yellow', {})
        .k(or(ell(MID, 18, 1.8), rect(13, 19, 2, 4)));
    },
  ],
  unlock: [
    '打開的鎖',
    (p) => {
      p.o(sub(within(ell(9, 9, 7, 7.4), rect(0, 0, 17, 10)), ell(9, 9, 4.4, 4.8)), 'gray', {
        g: 0,
        s: 1,
      })
        .o(rect(14, 9, 2, 5), 'gray', { g: 0, s: 1 })
        .o(box(6, 13, 20, 13, 1), 'mint', {})
        .k(or(ell(15.5, 18, 1.8), rect(15, 19, 2, 4)));
    },
  ],
  exclaim: [
    '驚嘆號',
    (p) => {
      p.o(poly(9, 2, 18, 2, 16, 17, 11, 17), 'red', { g: 1 }).o(box(10, 20, 8, 6, 1), 'red', {
        g: 1,
      });
    },
  ],
  question: [
    '問號',
    (p) => {
      p.o(
        or(
          sub(ell(MID, 9, 8.4, 7.4), ell(MID, 9.4, 3.6, 2.8), rect(0, 10, 13, 9)),
          rect(11, 13, 6, 5),
        ),
        'blue',
        { g: 1 },
      ).o(box(10, 21, 8, 5, 1), 'blue', { g: 1 });
    },
  ],
  check: ['成功', (p) => p.o(poly(2, 14, 6, 10, 11, 15, 22, 4, 26, 8, 11, 23), 'green', { g: 1 })],
  cross: [
    '失敗',
    (p) =>
      p.o(or(poly(3, 7, 7, 3, 24, 20, 20, 24), poly(20, 3, 24, 7, 7, 24, 3, 20)), 'red', { g: 1 }),
  ],
  up: ['往上', (p) => arrow(p, 'mint', true)],
  down: ['往下', (p) => arrow(p, 'purple', false)],
  star: ['星星', (p) => p.o(starShape(MID, 14.4, 13), 'yellow', {})],
  sparkle: [
    '閃亮',
    (p) => {
      p.o(starShape(11, 15, 11, 0.32, 4), 'yellow', { g: 0 })
        .o(starShape(22, 6, 5, 0.36, 4), 'pink', { g: 0, s: 0 })
        .o(starShape(22, 23, 4, 0.36, 4), 'blue', { g: 0, s: 0 });
    },
  ],
  anger: [
    '怒氣',
    (p) => {
      p.o(sym(or(rect(8, 2, 3, 8), rect(3, 8, 8, 3))), 'red', { g: 0, s: 1 }).o(
        sym(or(rect(8, 18, 3, 8), rect(3, 17, 8, 3))),
        'red',
        { g: 0, s: 1 },
      );
    },
  ],
  sweat: [
    '冒汗',
    (p) => {
      p.o(blob(16, 1, 20, 9, 22, 14, 16, 19, 10, 14, 12, 9), 'blue', {}).o(
        blob(6, 14, 8, 19, 9, 22, 6, 25, 3, 22, 4, 19),
        'blue',
        { g: 0, s: 1 },
      );
    },
  ],
  note: [
    '音符',
    (p) => {
      p.o(or(rect(9, 4, 3, 17), rect(20, 2, 3, 16), poly(9, 3, 23, 1, 23, 7, 9, 9)), 'purple', {
        g: 0,
        s: 1,
      })
        .o(ell(7.6, 21, 4, 3.2), 'purple', { g: 1 })
        .o(ell(18.6, 18.6, 4, 3.2), 'purple', { g: 1 });
    },
  ],
  bubble: [
    '對話',
    (p) => {
      p.o(box(2, 3, 24, 17, 3), 'cream', { g: 0 })
        .o(poly(7, 20, 14, 20, 7, 26), 'cream', { g: 0, s: 0 })
        .f(rect(8, 18, 6, 3), 'cream', 2)
        .f(or(rect(7, 10, 3, 3), rect(12, 10, 3, 3), rect(17, 10, 3, 3)), 'mint', 2);
    },
  ],
  idea: [
    '靈感',
    (p) => {
      p.o(or(ell(MID, 10, 8.6), rect(9, 14, 10, 6)), 'yellow', {})
        .f(or(line(11, 12, 12, 17), line(16, 12, 15, 17), rect(11, 12, 6, 1)), 'orange')
        .o(rect(10, 20, 8, 5), 'gray', { g: 0, s: 1 })
        .k(or(rect(10, 22, 8, 1), rect(12, 26, 4, 1)));
    },
  ],
};

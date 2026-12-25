/** 千禧年的東西、跑團的東西 */
import { cut, joined, offset, softened } from '@/core/path/clip';
import {
  arc,
  around,
  both,
  box,
  crescent,
  curve,
  disc,
  draw,
  glint,
  heart,
  hoop,
  move,
  pol,
  poly,
  put,
  range,
  ribbon,
  spark,
  spin,
  star,
  tail,
  wire,
} from '../pen';
import type { PieceMap } from './catalog';

export const THINGS: PieceMap = {
  'thing-disc': [
    '光碟',
    () =>
      joined(
        cut(
          disc(0, 0, 98),
          disc(0, 0, 34),
          ...[24, 204].map((a) =>
            spin(cut(poly([0, 0], [-15, -110], [15, -110]), disc(0, 0, 42)), a),
          ),
        ),
        hoop(0, 0, 29, 5),
        hoop(0, 0, 17, 4),
      ),
  ],
  'thing-flip': [
    '摺疊手機',
    () =>
      joined(
        cut(box(-40, -102, 80, 94, 15), box(-28, -88, 56, 58, 4), box(-10, -98, 20, 4, 2)),
        box(-32, -8, 64, 8, 2),
        cut(
          box(-40, 2, 80, 98, 15),
          box(-14, 11, 28, 17, 8),
          ...range(12, (i) => box(-29 + (i % 3) * 21, 36 + Math.floor(i / 3) * 14.4, 16, 9, 3)),
        ),
        box(42, -96, 7, 40, 3),
      ),
  ],
  'thing-player': [
    'MP3 隨身聽',
    () =>
      cut(
        box(-50, -98, 100, 196, 26),
        box(-36, -78, 72, 72, 6),
        around(4, () => poly([0, -31], [11, -17], [-11, -17]), 0).map((r) =>
          r.map(([x, y]) => [x, y + 48] as const),
        ),
        disc(0, 48, 8),
      ).concat(...[14, 30, 46, 24, 38, 18].map((h, i) => box(-29 + i * 10.4, -20 - h, 6, h, 1))),
  ],
  'thing-phones': [
    '耳罩耳機',
    () =>
      joined(
        ribbon(arc(74, -100, 100, { cy: -4, ry: 82 }), () => 13),
        both(joined(box(50, 4, 40, 72, 16), box(40, 10, 7, 60, 3))),
      ),
  ],
  'thing-shades': [
    '飛行墨鏡',
    () => {
      const lens = draw('M10 -26C30 -36 76 -38 94 -26C100 8 76 42 48 42C24 42 10 14 10 -26Z');
      return joined(
        both(
          cut(
            lens,
            ...[0, 1].map((i) =>
              poly([52 + i * 17, -40], [60 + i * 17, -40], [38 + i * 17, 50], [30 + i * 17, 50]),
            ),
          ),
        ),
        box(-14, -28, 28, 8),
        both(wire('M92 -26L104 -34', 7)),
      );
    },
  ],
  'thing-camera': [
    '數位相機',
    () =>
      cut(
        joined(box(-98, -54, 196, 118, 16), box(-70, -70, 44, 20, 5)),
        hoop(12, 8, 47, 6),
        hoop(12, 8, 33, 13),
        box(-82, -38, 28, 14, 3),
        disc(78, -36, 7),
      ),
  ],
  'thing-pad': [
    '遊戲手把',
    () =>
      cut(
        draw(
          'M-52 -50H52C88 -50 104 10 100 48C96 76 66 72 52 44C46 32 40 28 30 28H-30C-40 28 -46 32 -52 44C-66 72 -96 76 -100 48C-104 10 -88 -50 -52 -50Z',
        ),
        box(-66, -22, 34, 11),
        box(-54.5, -33.5, 11, 34),
        ...(
          [
            [50, -30],
            [50, -4],
            [37, -17],
            [63, -17],
          ] as const
        ).map(([x, y]) => disc(x, y, 6.5)),
        box(-14, -20, 11, 5, 2),
        box(4, -20, 11, 5, 2),
      ),
  ],
  'thing-floppy': [
    '磁碟片',
    () =>
      cut(
        draw('M-88 -94H66L92 -68V84Q92 94 82 94H-82Q-92 94 -92 84V-88Q-92 -94 -88 -94Z'),
        box(-46, -94, 88, 56, 2),
        box(-64, 6, 128, 80, 4),
      ).concat(
        cut(box(-40, -90, 76, 48, 2), box(10, -84, 16, 36, 2)),
        box(-54, 22, 108, 6),
        box(-54, 40, 108, 6),
        box(-54, 58, 72, 6),
      ),
  ],
  'thing-cassette': [
    '錄音帶',
    () =>
      cut(
        box(-98, -64, 196, 128, 10),
        box(-80, -48, 160, 66, 5),
        poly([-52, 64], [-42, 36], [42, 36], [52, 64]),
      ).concat(
        cut(
          box(-60, -26, 120, 36, 18),
          ...[-40, 40].map((x) => move(cut(disc(0, 0, 13), spark(6, 9, 5, 0)), x, -8)),
          box(-18, -16, 36, 16, 2),
        ),
        box(-70, -42, 140, 6),
      ),
  ],
  'thing-pager': [
    '呼叫器',
    () =>
      cut(
        box(-96, -56, 192, 112, 20),
        box(-76, -38, 152, 44, 5),
        box(-72, 22, 40, 16, 8),
        box(-22, 22, 40, 16, 8),
        disc(58, 30, 12),
      ).concat(...[0, 1, 2].map((i) => move(heart(0.16), -46 + i * 46, -16))),
  ],
  'thing-pet': [
    '電子寵物機',
    () =>
      cut(
        draw(
          'M0 -98C48 -98 84 -40 84 14C84 66 48 96 0 96C-48 96 -84 66 -84 14C-84 -40 -48 -98 0 -98Z',
        ),
        box(-46, -42, 92, 74, 10),
        ...[-30, 0, 30].map((x) => disc(x, x ? 58 : 66, 9)),
      ).concat(
        cut(
          joined(disc(0, -2, 22, 19), disc(-14, -20, 7), disc(14, -20, 7)),
          disc(-8, -4, 3),
          disc(8, -4, 3),
        ),
      ),
  ],
  'thing-lolly': [
    '棒棒糖',
    () =>
      joined(
        put(
          cut(
            disc(0, 0, 60),
            ribbon(
              range(80, (i) => pol(4 + i * 0.68, i * 11)),
              () => 5.4,
            ),
          ),
          0,
          -38,
        ),
        box(-5, 26, 10, 76, 5),
      ),
  ],
  'thing-cherry': [
    '櫻桃',
    () =>
      joined(
        cut(disc(-42, 48, 40), wire('M-62 38Q-58 22 -44 22', 7)),
        cut(disc(46, 58, 36), wire('M28 50Q32 36 44 36', 6)),
        wire('M-40 12C-34 -34 -4 -68 28 -84C36 -44 44 -8 46 26', 7),
        draw('M26 -86C46 -104 78 -100 94 -76C72 -62 42 -66 26 -86Z'),
      ),
  ],
  'thing-dice': [
    '骰子掛飾',
    () => {
      const face = (n: number) =>
        cut(
          box(-36, -36, 72, 72, 10),
          ...(
            [
              [0, 0],
              [-19, -19],
              [19, 19],
              [19, -19],
              [-19, 19],
            ] as const
          )
            .filter((_, i) => (n === 5 ? true : i === 1 || i === 2 || (n === 3 && i === 0)))
            .map(([x, y]) => disc(x, y, 7.4)),
        );
      const [a, b] = [put(face(5), -44, 34, 1, -14), put(face(3), 44, 50, 1, 16)];
      return joined(
        a,
        b,
        cut(wire('M-52 0C-44 -50 -10 -84 4 -98C16 -70 34 -30 36 14', 5), a, b),
        disc(4, -98, 7),
      );
    },
  ],
  'thing-shoe': [
    '厚底靴',
    () =>
      joined(
        cut(
          draw('M-46 -98H20C18 -60 22 -34 38 -18C62 -10 86 2 88 30V38H-54C-58 0 -42 -40 -46 -98Z'),
          ...range(5, (i) => box(-10 + i * 5, -78 + i * 16, 36, 5)),
        ),
        draw('M-58 46H92V84Q92 96 80 96H-46Q-58 96 -58 84Z'),
      ),
  ],
  'thing-candy': [
    '包裝糖',
    () =>
      spin(
        joined(
          cut(
            disc(0, 0, 44, 38),
            ribbon(
              curve([
                [-30, -34],
                [-10, 0],
                [-26, 36],
              ]),
              () => 8,
            ),
            ribbon(
              curve([
                [6, -44],
                [20, 0],
                [2, 44],
              ]),
              () => 8,
            ),
          ),
          both(
            cut(
              poly([46, 0], [98, -36], [88, -10], [102, 0], [88, 12], [98, 36]),
              wire('M60 0L86 -12M60 2L86 12', 3.4),
            ),
          ),
        ),
        -24,
      ),
  ],
};

const hex = (r: number) => range(6, (i) => pol(r, i * 60));
export const TRPG: PieceMap = {
  'dice-20': [
    'D20',
    () => {
      const h = hex(100);
      const t = range(3, (i) => pol(56, i * 120));
      const seg = (a: readonly [number, number], b: readonly [number, number]) => wire([a, b], 5.5);
      return joined(
        wire(h, 8, { closed: true, joint: 'sharp' }),
        wire(t, 5.5, { closed: true, joint: 'sharp' }),
        ...range(3, (i) =>
          joined(
            seg(t[i]!, h[i * 2]!),
            seg(t[i]!, h[(i * 2 + 1) % 6]!),
            seg(t[i]!, h[(i * 2 + 5) % 6]!),
          ),
        ),
      );
    },
  ],
  'dice-20-solid': [
    'D20 碎面',
    () => {
      const h = hex(102);
      const t = range(3, (i) => pol(56, i * 120));
      const tri = (...p: (readonly [number, number])[]) => offset(joined([p]), -3);
      return joined(
        tri(...t),
        ...range(3, (i) =>
          joined(
            tri(t[i]!, h[i * 2]!, h[(i * 2 + 1) % 6]!),
            tri(t[i]!, h[(i * 2 + 5) % 6]!, h[i * 2]!),
            tri(t[i]!, h[(i * 2 + 1) % 6]!, t[(i + 1) % 3]!),
          ),
        ),
      );
    },
  ],
  'dice-100': [
    '百分骰',
    () => {
      const top: [number, number] = [0, -98];
      const l: [number, number] = [-92, 14];
      const r: [number, number] = [92, 14];
      const b: [number, number] = [0, 98];
      const m: [number, number] = [0, 44];
      const f = (...p: [number, number][]) => offset(joined([p]), -3);
      return joined(
        f(top, [40, 24], m, [-40, 24]),
        f(top, r, [40, 24]),
        f(top, [-40, 24], l),
        f(l, [-40, 24], m, b),
        f(r, b, m, [40, 24]),
      );
    },
  ],
  'dice-6': [
    '六面骰',
    () => {
      const [a, b, c] = [
        poly([0, -98], [84, -52], [0, -6], [-84, -52]),
        poly([-84, -44], [-4, 0], [-4, 96], [-84, 50]),
        poly([84, -44], [4, 0], [4, 96], [84, 50]),
      ].map((f) => softened(offset(joined(f), -1), 4));
      const pip = (x: number, y: number, rx: number, ry: number, deg: number) =>
        put(disc(0, 0, rx, ry), x, y, 1, deg);
      return joined(
        cut(a!, pip(0, -52, 14, 8, 0)),
        cut(b!, pip(-62, -6, 7, 10, -14), pip(-44, 26, 7, 10, -14), pip(-26, 58, 7, 10, -14)),
        cut(
          c!,
          pip(28, 6, 7, 10, 14),
          pip(62, -10, 7, 10, 14),
          pip(28, 60, 7, 10, 14),
          pip(62, 42, 7, 10, 14),
        ),
      );
    },
  ],
  'trpg-sword': [
    '長劍',
    () =>
      spin(
        joined(
          cut(poly([-9, 34], [-9, -78], [0, -104], [9, -78], [9, 34]), box(-1.6, -76, 3.2, 104)),
          softened(both(draw('M0 34H26C36 34 40 28 46 22C44 40 34 48 22 48H0Z')), 1),
          box(-5, 48, 10, 34, 2),
          disc(0, 90, 11),
        ),
        38,
      ),
  ],
  'trpg-key': [
    '古鑰匙',
    () =>
      spin(
        joined(
          cut(
            joined(
              around(3, () => disc(0, -23, 24)),
              disc(0, 0, 18),
            ),
            around(3, () => disc(0, -24, 12)),
          ).map((r) => r.map(([x, y]) => [x, y - 56] as const)),
          box(-5.5, -34, 11, 134, 2),
          box(-12, -24, 24, 7, 2),
          box(4, 66, 28, 11),
          box(4, 84, 22, 13),
          box(26, 60, 6, 23),
        ),
        32,
      ),
  ],
  'trpg-skull': [
    '骷髏',
    () =>
      cut(
        joined(
          draw(
            'M0 -96C54 -96 86 -62 86 -16C86 12 74 30 56 40V74Q56 84 46 84H-46Q-56 84 -56 74V40C-74 30 -86 12 -86 -16C-86 -62 -54 -96 0 -96Z',
          ),
        ),
        both(draw('M14 -4C16 -28 60 -30 62 -4C62 20 44 28 30 24C18 20 12 12 14 -4Z')),
        poly([0, 22], [10, 44], [-10, 44]),
        ...[-28, -9.5, 9.5, 28].map((x) => box(x - 1.8, 58, 3.6, 40)),
      ),
  ],
  'trpg-ghost': [
    '幽靈',
    () =>
      cut(
        draw(
          'M0 -98C50 -98 72 -58 72 -10V84C60 104 46 70 36 86C24 104 12 72 0 88C-12 104 -24 72 -36 86C-46 100 -60 72 -72 84V-10C-72 -58 -50 -98 0 -98Z',
        ),
        disc(-25, -30, 10, 16),
        disc(25, -30, 10, 16),
        disc(0, 6, 9, 12),
      ),
  ],
  'trpg-candle': [
    '蠟燭',
    () =>
      joined(
        cut(joined(box(-30, -14, 60, 100, 6), box(-48, 82, 96, 14, 7)), box(-14, 6, 7, 40, 3)),
        cut(
          draw('M0 -100C24 -70 26 -50 15 -36Q0 -26 -15 -36C-26 -50 -14 -66 0 -100Z'),
          draw('M0 -66C9 -54 10 -46 5 -40H-5C-10 -46 -7 -54 0 -66Z'),
        ),
        box(-2, -34, 4, 22),
      ),
  ],
  'trpg-tome': [
    '魔法書',
    () =>
      joined(
        cut(
          box(-72, -96, 144, 192, 10),
          box(-54, -96, 5, 176),
          box(-60, 68, 132, 16),
          put(glint(40, 0.2, 1.25), 11, -18),
          hoop(11, -18, 47, 4),
        ),
        box(-56, 73, 122, 5),
      ),
  ],
  'trpg-lens': [
    '放大鏡',
    () =>
      joined(
        cut(disc(-22, -24, 70), disc(-22, -24, 55)),
        wire('M32 30L88 86', 23),
        wire(arc(40, -80, -10, { cx: -22, cy: -24 }), 7),
      ),
  ],
  'trpg-card': [
    '塔羅牌',
    () =>
      joined(
        cut(box(-60, -98, 120, 196, 10), box(-50, -88, 100, 176, 5)),
        put(crescent(27, 22, 10), 0, 0, 1, -30),
        put(glint(15, 0.2), 14, -4),
        around(12, (i) => box(-1.6, i % 2 ? -46 : -52, 3.2, i % 2 ? 9 : 15)),
        ...(
          [
            [-36, -74],
            [36, -74],
            [-36, 74],
            [36, 74],
          ] as const
        ).map(([x, y]) => put(star(8, 0.42), x, y)),
      ),
  ],
  'trpg-arms': [
    '觸手',
    () => {
      const t = ribbon(
        curve([
          [-26, 104],
          [-44, 50],
          [10, 20],
          [22, -34],
          [-22, -66],
          [-54, -34],
          [-30, -14],
        ]),
        (k) => 44 * (1 - k) ** 0.75 + 5,
      );
      const cups = joined(
        ...(
          [
            [-28, 78, 7],
            [-24, 54, 6.4],
            [-4, 31, 5.6],
            [18, 10, 5],
            [24, -16, 4.4],
            [16, -42, 3.8],
          ] as const
        ).map(([x, y, r]) => disc(x, y, r)),
      );
      return joined(
        cut(t, cups),
        ribbon(
          curve([
            [30, 104],
            [54, 60],
            [88, 40],
            [80, 4],
            [60, 14],
          ]),
          tail(27, 0.75),
        ),
      );
    },
  ],
  'trpg-potion': [
    '藥水',
    () =>
      joined(
        box(-20, -100, 40, 17, 4),
        cut(
          draw(
            'M-15 -80H15V-44C52 -32 74 0 74 32C74 72 42 94 0 94C-42 94 -74 72 -74 32C-74 0 -52 -32 -15 -44Z',
          ),
          draw(
            'M-6 -72H6V-36C42 -26 62 2 63 14C40 4 20 26 0 18C-20 10 -40 6 -63 14C-62 2 -42 -26 -6 -36Z',
          ),
          disc(-22, 48, 9),
          disc(16, 62, 6),
          disc(26, 38, 4),
        ),
      ),
  ],
  'trpg-door': [
    '傳送門',
    () => {
      const s = (k: number) =>
        ribbon(
          range(60, (i) => {
            const [x, y] = pol(92 - i * 1.4, k + i * 7);
            return [x * 0.72, y] as const;
          }),
          (t) => 17 * Math.min(1, t * 7) * (1 - t) ** 0.7,
        );
      return joined(s(0), s(120), s(240), glint(17, 0.24, 1.3));
    },
  ],
  'trpg-crit': [
    '大成功',
    () =>
      cut(
        spark(16, (i) => [100, 80, 93, 80][i % 4]!, 64, 0),
        hoop(0, 0, 54, 4.5),
        star(43, 0.44),
      ),
  ],
};

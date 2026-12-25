/** 箭頭與符號、分隔線、科技介面 */
import { cut, joined, offset, shared } from '@/core/path/clip';
import {
  arc,
  around,
  both,
  box,
  curve,
  disc,
  draw,
  glint,
  grow,
  hoop,
  poly,
  put,
  range,
  ribbon,
  spin,
  star,
  tail,
  taper,
  wire,
} from '../pen';
import type { PieceMap } from './catalog';

const chevron = (x: number, w: number, t: number, h: number) =>
  poly([x, -h], [x + t, -h], [x + t + w, 0], [x + t, h], [x, h], [x + w, 0]);

export const SIGNS: PieceMap = {
  'arrow-three': [
    '三連箭頭',
    () => joined(chevron(-94, 40, 24, 46), chevron(-36, 40, 24, 46), chevron(22, 40, 24, 46)),
  ],
  'arrow-fade': [
    '漸細箭頭',
    () => joined(...range(5, (i) => chevron(-96 + i * 32 + i * i * 1.6, 34, 5 + i * 4.4, 56))),
  ],
  'arrow-fat': [
    '空心大箭頭',
    () => {
      const a = poly([-92, -26], [4, -26], [4, -68], [96, 0], [4, 68], [4, 26], [-92, 26]);
      return joined(cut(a, offset(a, -8)), offset(a, -17));
    },
  ],
  'arrow-turn': [
    '循環箭頭',
    () =>
      around(3, () =>
        joined(
          ribbon(arc(74, 14, 96), () => 19),
          put(
            poly([-2, -27], [36, 0], [-2, 27]),
            74 * Math.sin(1.68),
            -74 * Math.cos(1.68),
            1,
            100,
          ),
        ),
      ),
  ],
  'arrow-north': [
    '導航箭頭',
    () =>
      joined(
        cut(poly([0, -102], [66, 86], [0, 48], [-66, 86]), poly([0, -58], [0, 32], [-42, 58])),
      ),
  ],
  'arrow-curl': [
    '捲箭頭',
    () =>
      joined(
        ribbon(
          curve([
            [-94, 60],
            [-66, -4],
            [-12, -50],
            [32, -42],
            [36, 0],
            [8, 24],
            [-18, 4],
            [-8, -34],
            [32, -54],
            [62, -46],
          ]),
          (t) => 4 + 10 * t,
        ),
        put(poly([-12, -26], [38, 0], [-12, 26], [-2, 0]), 66, -44, 1, 16),
      ),
  ],
  'arrow-split': [
    '雙向箭頭',
    () =>
      both(
        joined(
          box(14, -8, 40, 16),
          poly([48, -40], [100, 0], [48, 40], [60, 0]),
          box(3, -34, 5, 68),
        ),
      ),
  ],
  'sign-plus': [
    '加號陣',
    () =>
      joined(
        ...range(16, (i) => {
          const [x, y] = [-72 + (i % 4) * 48, -72 + Math.floor(i / 4) * 48];
          return joined(box(x - 12, y - 3, 24, 6), box(x - 3, y - 12, 6, 24));
        }),
      ),
  ],
  'sign-cross': ['叉叉', () => spin(joined(box(-100, -15, 200, 30), box(-15, -100, 30, 200)), 45)],
  'sign-slash': [
    '斜線條',
    () =>
      joined(
        ...range(7, (i) =>
          poly([-98 + i * 26, 40], [-58 + i * 26, -40], [-44 + i * 26, -40], [-84 + i * 26, 40]),
        ),
      ),
  ],
  'sign-aim': [
    '準心',
    () =>
      joined(
        cut(
          hoop(0, 0, 70, 8),
          around(4, () => box(-14, -90, 28, 40), 45),
        ),
        around(4, () => box(-3, -102, 6, 58)),
        disc(0, 0, 6),
      ),
  ],
  'sign-radio': [
    '輻射標誌',
    () =>
      joined(
        disc(0, 0, 17),
        around(3, () =>
          cut(
            poly([0, 0], [-58, -100], [58, -100]),
            disc(0, 0, 28),
            cut(box(-130, -130, 260, 260), disc(0, 0, 98)),
          ),
        ),
      ),
  ],
  'sign-peace': [
    '和平標誌',
    () =>
      joined(
        hoop(0, 0, 98, 15),
        shared(disc(0, 0, 92), joined(box(-7, -100, 14, 200), wire('M0 0L-80 80M0 0L80 80', 14))),
      ),
  ],
  'sign-yin': [
    '太極',
    () =>
      joined(
        cut(
          joined(cut(disc(0, 0, 96), box(0, -120, 120, 240)), disc(0, -48, 48)),
          disc(0, 48, 48),
          disc(0, -48, 14),
        ),
        disc(0, 48, 14),
        hoop(0, 0, 100, 5),
      ),
  ],
  'sign-infinity': [
    '無限',
    () =>
      ribbon(
        range(123, (i) => {
          const a = (i / 120) * Math.PI * 2;
          const k = 96 / (1 + Math.sin(a) ** 2);
          return [k * Math.cos(a), k * Math.sin(a) * Math.cos(a) * 1.25] as const;
        }),
        (t) => 13 + 9 * Math.cos(t * Math.PI * 4.0667),
      ),
  ],
  'sign-bolt': [
    '閃電',
    () => poly([20, -102], [-52, 14], [-6, 14], [-24, 102], [54, -24], [6, -24]),
  ],
  'sign-smile': [
    '笑臉',
    () =>
      cut(
        disc(0, 0, 98),
        disc(-30, -22, 9, 19),
        disc(30, -22, 9, 19),
        ribbon(arc(58, 100, 260, { cy: 4, ry: 56 }), taper(17, 0.45)),
      ),
  ],
  'sign-play': [
    '播放列',
    () =>
      joined(
        hoop(0, 0, 46, 7),
        poly([-13, -23], [27, 0], [-13, 23]),
        both(poly([62, -20], [84, 0], [62, 20]), box(86, -20, 7, 40)),
      ),
  ],
};

const dash = (y: number, from: number, to: number, h = 3) => box(from, y - h / 2, to - from, h);
export const LINES: PieceMap = {
  'line-glint': [
    '中央閃光線',
    () =>
      joined(
        glint(30, 0.2, 1.2),
        both(
          ribbon(
            [
              [34, 0],
              [100, 0],
            ],
            tail(5, 0.7),
          ),
        ),
        put(glint(9, 0.24), 62, 0),
        put(glint(9, 0.24), -62, 0),
      ),
  ],
  'line-star': [
    '星星線',
    () => joined(star(20, 0.42), both(dash(0, 26, 82), put(star(9, 0.42), 92, 0))),
  ],
  'line-beads': [
    '珠子線',
    () => joined(...range(15, (i) => disc(-98 + i * 14, 0, i % 7 === 0 ? 8 : i % 2 ? 2.4 : 4))),
  ],
  'line-spike': [
    '尖刺線',
    () =>
      both(
        ribbon(
          [
            [0, 0],
            [102, 0],
          ],
          tail(9, 0.8),
        ),
        ...[18, 38, 58].map((x, i) =>
          poly([x - 6, 0], [x + 10, -20 + i * 5], [x + 4, 0], [x + 10, 20 - i * 5]),
        ),
        poly([0, -26], [8, 0], [0, 26], [-8, 0]),
      ),
  ],
  'line-wave': [
    '波浪線',
    () =>
      joined(
        ...[-9, 9].map((y) =>
          ribbon(
            range(120, (i) => [-100 + i * 1.68, y + Math.sin(i / 5.8) * 9] as const),
            taper(6, 0.35),
          ),
        ),
      ),
  ],
  'line-chain': [
    '鎖鍊線',
    () => {
      const link = (i: number) =>
        i % 2
          ? box(-94 + i * 21, -3, 19, 6, 3)
          : cut(box(-100 + i * 21, -10, 31, 20, 10), box(-94 + i * 21, -4.5, 19, 9, 4.5));
      return joined(
        ...range(9, (i) =>
          i % 2
            ? link(i)
            : cut(
                link(i),
                ...[i - 1, i + 1].filter((k) => k > 0 && k < 9).map((k) => offset(link(k), 2)),
              ),
        ),
      );
    },
  ],
  'line-chevrons': [
    '箭頭線',
    () =>
      both(
        ...range(5, (i) => chevron(10 + i * 18, 11, 6 - i * 0.8, 13 - i * 1.6)),
        spin(box(-5, -5, 10, 10), 45),
      ),
  ],
  'line-heart': [
    '心跳線',
    () =>
      wire(
        [
          [-100, 0],
          [-52, 0],
          [-42, -14],
          [-32, 0],
          [-22, 0],
          [-12, 36],
          [4, -48],
          [18, 22],
          [26, 0],
          [44, 0],
          [54, -12],
          [64, 0],
          [100, 0],
        ],
        5,
        { joint: 'sharp', ends: 'flat' },
      ),
  ],
  'line-bars': [
    '音量線',
    () =>
      joined(
        ...range(27, (i) => {
          const h =
            6 + 40 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.62)) * (1 - Math.abs(i - 13) / 16);
          return box(-100 + i * 7.5, -h / 2, 4.4, h, 2.2);
        }),
      ),
  ],
  'line-hazard': [
    '警示線',
    () =>
      joined(
        ...range(12, (i) =>
          poly([-102 + i * 17, 9], [-92 + i * 17, -9], [-83 + i * 17, -9], [-93 + i * 17, 9]),
        ),
        dash(-16, -102, 104, 2.4),
        dash(16, -102, 104, 2.4),
      ),
  ],
  'line-orbit': [
    '軌道線',
    () =>
      joined(
        cut(disc(0, 0, 104, 12), disc(0, -1.6, 100, 9)),
        glint(17, 0.22, 1.5),
        disc(74, 8.5, 4.5),
        disc(-60, -9.6, 3.4),
      ),
  ],
  'line-swirl': [
    '捲花線',
    () =>
      both(
        ribbon(
          curve([
            [2, 0],
            [34, -12],
            [66, 10],
            [90, -8],
            [84, -22],
            [72, -14],
          ]),
          (t) => 7 * (1 - t) + 2,
        ),
        ribbon(
          curve([
            [18, -4],
            [30, 14],
            [46, 16],
            [44, 5],
          ]),
          (t) => 5 * (1 - t) + 1.6,
        ),
        spin(box(-5, -5, 10, 10), 45),
      ),
  ],
};

const corner = (x: number, y: number, l: number, w: number) =>
  joined(box(x, y, l, w), box(x, y, w, l));
export const TECH: PieceMap = {
  'hud-frame': [
    '觀景窗',
    () => {
      const q = corner(-98, -72, 38, 8);
      return joined(
        both(q, grow(q, 1, -1)),
        box(-14, -1.8, 28, 3.6),
        box(-1.8, -14, 3.6, 28),
        box(64, -58, 20, 9),
        disc(-80, -53, 5),
      );
    },
  ],
  'hud-gauge': [
    '儀表',
    () =>
      joined(
        cut(hoop(0, 0, 98, 5), poly([0, 0], [-90, 120], [90, 120])),
        ...range(21, (i) => spin(box(-1.7, -88, 3.4, i % 5 ? 9 : 19), -130 + i * 13)),
        spin(joined(poly([-6, 0], [0, -66], [6, 0]), disc(0, 0, 11)), 42),
        box(-26, 40, 52, 16, 3),
      ),
  ],
  'hud-bar': [
    '載入中',
    () =>
      joined(
        cut(box(-100, -20, 200, 40, 5), box(-94, -14, 188, 28, 2)),
        ...range(8, (i) => box(-88 + i * 18, -9, 13, 18, 1)),
      ),
  ],
  'hud-battery': [
    '電池',
    () =>
      joined(
        cut(box(-96, -44, 178, 88, 14), box(-86, -34, 158, 68, 7)),
        box(85, -18, 13, 36, 4),
        ...range(3, (i) => box(-78 + i * 38, -26, 30, 52, 3)),
      ),
  ],
  'hud-window': [
    '視窗',
    () =>
      joined(
        cut(
          box(-98, -74, 196, 148, 8),
          box(-91, -44, 182, 111, 3),
          ...[0, 1, 2].map((i) => box(48 + i * 15, -65, 10, 10, 1.5)),
          box(-88, -64, 70, 7, 2),
        ),
        poly([-14, -14], [28, 11], [-14, 36]),
      ),
  ],
  'hud-folder': [
    '資料夾',
    () =>
      cut(
        joined(
          box(-96, -52, 192, 120, 10),
          draw('M-96 -40V-62Q-96 -72 -86 -72H-34Q-28 -72 -24 -66L-14 -50Z'),
        ),
        box(-88, -36, 176, 5),
        put(star(26, 0.42), 0, 20),
      ),
  ],
  'hud-cursor': [
    '像素游標',
    () => {
      const rows = [
        '1..........',
        '11.........',
        '1.1........',
        '1..1.......',
        '1...1......',
        '1....1.....',
        '1.....1....',
        '1......1...',
        '1.......1..',
        '1........1.',
        '1.....11111',
        '1..1..1....',
        '1.1.1..1...',
        '11..1..1...',
        '1....1..1..',
        '.....1..1..',
        '......11...',
      ];
      const c = 13;
      return joined(
        ...rows.flatMap((r, y) =>
          [...r].map((v, x) =>
            v === '1' ? box(-58 + x * c, -91 + y * c, c + 0.02, c + 0.02) : [],
          ),
        ),
      );
    },
  ],
  'hud-hourglass': [
    '沙漏游標',
    () =>
      joined(
        box(-56, -98, 112, 13, 3),
        box(-56, 85, 112, 13, 3),
        cut(
          draw(
            'M-44 -82H44C44 -34 12 -18 12 0C12 18 44 34 44 82H-44C-44 34 -12 18 -12 0C-12 -18 -44 -34 -44 -82Z',
          ),
          draw(
            'M-35 -82H35C33 -40 5 -20 5 0C5 20 33 40 35 82H-35C-33 40 -5 20 -5 0C-5 -20 -33 -40 -35 -82Z',
          ),
        ),
        draw('M-24 -44H24C16 -26 4 -14 3 0H-3C-4 -14 -16 -26 -24 -44Z'),
        draw('M-29 80C-26 56 -8 46 0 38C8 46 26 56 29 80Z'),
      ),
  ],
  'hud-code': [
    '條碼',
    () =>
      joined(
        ...[2, 5, 1.6, 3, 7, 2, 2, 4, 1.6, 6, 2, 3, 1.6, 5, 2, 7, 3, 1.6, 4, 2].reduce<{
          x: number;
          out: ReturnType<typeof box>[];
        }>(
          (s, w, i) => ({
            x: s.x + w * 1.55 + [4, 3, 6][i % 3]!,
            out: [...s.out, box(s.x, -52, w * 1.55, i % 6 ? 90 : 104)],
          }),
          { x: -96, out: [] },
        ).out,
      ),
  ],
  'hud-tag': [
    '標籤牌',
    () =>
      cut(
        draw('M-98 -40H70L98 -14V40H-98Z'),
        disc(-78, 0, 9),
        box(-52, -20, 96, 7),
        box(-52, -4, 70, 7),
        box(-52, 12, 108, 14, 1),
        poly([66, -34], [80, -20], [66, -20]),
      ),
  ],
  'hud-signal': [
    '訊號',
    () =>
      joined(
        ...range(5, (i) => box(-90 + i * 38, 70 - 26 - i * 28, 26, 26 + i * 28, 3)),
        poly([-96, -76], [-40, -76], [-68, -40]),
        box(-71, -60, 6, 48),
      ),
  ],
  'hud-radar': [
    '雷達',
    () =>
      joined(
        hoop(0, 0, 98, 5),
        hoop(0, 0, 66, 3),
        hoop(0, 0, 34, 3),
        box(-96, -1.4, 192, 2.8),
        box(-1.4, -96, 2.8, 192),
        poly([0, 0], [34, -88], [70, -64]),
        disc(-40, 30, 7),
        disc(24, 52, 4.5),
        disc(-24, -50, 4.5),
      ),
  ],
  'hud-chip': [
    '晶片',
    () =>
      joined(
        cut(box(-58, -58, 116, 116, 8), box(-46, -46, 92, 92, 4)),
        box(-32, -32, 64, 64, 3),
        around(4, () => joined(...range(6, (i) => box(-48 + i * 17.4, -92, 9, 30)))),
      ),
  ],
  'hud-brackets': [
    '大括弧框',
    () =>
      both(
        wire('M66 -80C96 -80 82 -40 84 -22Q86 -2 102 0Q86 2 84 22C82 40 96 80 66 80', 7),
        box(20, -2, 30, 4),
        disc(8, 0, 4),
      ),
  ],
};

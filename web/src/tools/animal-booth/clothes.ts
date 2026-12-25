/** 衣服：上衣與連身裙、下身、外套、鞋襪。每一件是形狀＋三個預設顏色。 */
import { ball, box, chain, egg, type Field, plate, ring, type Shape, stick } from '@/core/sdf';
import { FOOT_Y, legSolid, put, sleeve, torso } from './base';
import { all, any, band, even, line, type Maker, oval, pair, stripes } from './kit';
import {
  bow,
  chest,
  cross,
  flower,
  heartPlate,
  hem,
  knob,
  opening,
  pants,
  pin,
  skirt,
  starPlate,
  top,
  waistband,
} from './shapes';

export interface Item {
  /** 兜帽：把耳朵收起來 */
  hideEars?: boolean;
  /** 戴在旁邊、不會壓到頭頂捲毛的 */
  light?: boolean;
  /** 背後有大東西：把尾巴收起來 */
  hideTail?: boolean;
  label: string;
  /** a、b、c */
  ink: readonly [string, string, string];
  make: (m: Maker) => void;
  /** 連身：不能再穿下身 */
  whole?: boolean;
}
const I = (label: string, ink: Item['ink'], make: Item['make'], whole = false): Item => ({
  label,
  ink,
  make,
  ...(whole ? { whole } : null),
});
const GOLD = '#e9bd55';
const WHITE = '#fffdf8';

/** 一排立體鈕釦 */
const studs = (m: Maker, ys: readonly number[], ink = 'c', x = 0, out = 0.3, r = 0.25) =>
  m.put(
    'body',
    ink,
    ys.map((y) => pin(knob(r), x, y, out)),
    { mat: 'plastic', cell: 0.09, print: false },
  );
const ribbon = (m: Maker, ink: string, y = 3.75, k = 1.15, tail = 0, out = 0.55, x = 0) =>
  m.put(
    'body',
    ink,
    bow(tail).map((s) => pin(s, x, y, out, 0, k)),
    { mat: 'satin', k: 0.08, cell: 0.11, print: false },
  );
/** 圓領子：兩片 */
const peter = (m: Maker, ink = 'b', out = 0.3) =>
  m.put('body', ink, [pair(pin(egg([0, 0, 0], [1.2, 0.78, 0.2]), 1.15, 3.95, out, 14))], {
    print: false,
    cell: 0.13,
  });
const sailorCollar = (wide: number): Field =>
  all(
    any(
      (x, y, z) => Math.max(3.9 - y + 0 * x, z - 0.6),
      even(
        line(
          [
            [2.9, 5.2],
            [0.25, 2.75],
          ],
          wide,
          0,
        ),
      ),
    ),
    (_x, y) => 0.6 - y,
  );
const frill = (m: Maker, y: number, len: number, wide: number, ink: string, n = 15, waist = 3.7) =>
  m.put('skirt', ink, put(skirt(len, wide, n, 0.26, waist), [0, y, 0]), {
    print: false,
    cell: 0.16,
  });
const collarUp = (m: Maker, ink: string, t = 0.62, gap = 0.7) =>
  m.put('body', ink, torso(t, 3.7, 4.75, 0.25), { cut: [opening(gap, 0.1)], print: false });
const lapel: Field = even(
  line(
    [
      [1.9, 4.6],
      [1.55, 3.4],
      [0.75, 2.4],
    ],
    0.46,
    0.3,
  ),
);
const pocket = (m: Maker, x: number, y: number, ink: string, out = 0.3, w = 0.62, h = 0.55) =>
  m.put('body', ink, pin(box([0, 0, 0], [w, h, 0.12], 0.1), x, y, out), {
    print: false,
    cell: 0.11,
  });
const pockets = (m: Maker, y: number, ink: string, out = 0.6, w = 0.68, h = 0.6, x = 2.1) => {
  pocket(m, x, y, ink, out, w, h);
  pocket(m, -x, y, ink, out, w, h);
};

export const TOP_LIST = {
  tee: I('短袖 T 恤', ['#8fb8ec', WHITE, '#5f86bd'], (m) => top(m, { hem: 'b', hemWide: 0.2 })),
  stripetee: I('橫條長袖', [WHITE, '#5b79b4', '#5b79b4'], (m) =>
    top(m, {
      sleeve: 'long',
      m1: stripes(0.95, 0.42, 0.1),
      ink1: 'b',
      arm: { m1: stripes(0.8, 0.36, 0.1), ink1: 'b' },
    }),
  ),
  sweat: I('大學 T', ['#f3c55f', '#e0ab3f', '#8b5a2b'], (m) => {
    top(m, { sleeve: 'long', t: 0.34, hem: 'b', hemWide: 0.45 });
    m.put('body', 'c', pin(starPlate(0.85, 0.16, 0.12), 0, 2.4, 0.42), { print: false, cell: 0.1 });
  }),
  hoodie: I('帽 T', ['#f2a6a0', WHITE, '#d97d78'], (m) => {
    top(m, { sleeve: 'long', t: 0.36, hem: 'c', hemWide: 0.42 });
    m.put('body', 'a', torso(0.95, 3.75, 5.2, 0.3), { print: true });
    m.put(
      'body',
      'c',
      pin(
        plate(
          [
            [-1.6, -0.7],
            [1.6, -0.7],
            [1.0, 0.7],
            [-1.0, 0.7],
          ],
          0.14,
          { round: 0.12 },
        ),
        0,
        1.35,
        0.42,
      ),
      { print: false, cell: 0.12 },
    );
    m.put(
      'body',
      'b',
      [0.55, -0.55].map((x) => {
        const p = chest(x, 3.6, 0.9);
        return stick(p, [x * 1.15, 2.35, p[2] + 0.1], 0.13, 0.15);
      }),
      { print: false, cell: 0.09 },
    );
  }),
  knit: I('麻花毛衣', ['#f1e4cd', '#dcc7a4', '#dcc7a4'], (m) => {
    top(m, { sleeve: 'long', t: 0.42, mat: 'knit', hem: 'b', hemWide: 0.45, high: 5.6 });
    for (const x of [-1.35, 0, 1.35])
      m.put(
        'body',
        'a',
        chain(
          Array.from({ length: 10 }, (_, i) => {
            const y = 1 + i * 0.34;
            return chest(x + Math.sin(i * 1.4) * 0.2, y, 0.42);
          }),
          Array(10).fill(0.24),
        ),
        { mat: 'knit', cell: 0.12 },
      );
  }),
  turtleneck: I('高領衫', ['#5a5468', '#4a4456', '#4a4456'], (m) => {
    top(m, { sleeve: 'long', mat: 'knit' });
    m.put('body', 'b', torso(0.42, 3.8, 5.2, 0.12), { mat: 'knit', print: false });
  }),
  nordic: I('雪花毛衣', ['#c8434b', WHITE, WHITE], (m) =>
    top(m, {
      sleeve: 'long',
      t: 0.4,
      mat: 'knit',
      hem: 'b',
      hemWide: 0.35,
      ink1: 'b',
      m1: (x, y, z) => {
        const a = Math.atan2(x, z) * 3.6;
        const u = Math.abs(((a + 60.6) % 1.2) - 0.6);
        return Math.min(
          Math.abs(y - 2.9 - Math.abs(u - 0.3) * 1.1) - 0.13,
          Math.abs(y - 1.9) - 0.1,
          Math.hypot(u - 0.3, y - 3.75) - 0.16,
        );
      },
    }),
  ),
  shirt: I('襯衫', [WHITE, '#e8e4ee', '#7c8fb8'], (m) => {
    top(m, { sleeve: 'long', hem: 'b' });
    m.put(
      'body',
      'b',
      [
        pair(
          pin(
            plate(
              [
                [-0.2, 0.75],
                [1.35, 0.6],
                [0.6, -0.75],
              ],
              0.14,
              { round: 0.12 },
            ),
            0.35,
            3.85,
            0.32,
          ),
        ),
      ],
      { print: false, cell: 0.11 },
    );
    studs(m, [2.9, 2.1, 1.3], 'c', 0, 0.28, 0.2);
  }),
  blouse: I('蓬袖罩衫', ['#fff6ee', '#ffffff', '#f2a0ae'], (m) => {
    top(m, { sleeve: 'puff', hem: 'b' });
    peter(m);
    ribbon(m, 'c', 3.5, 0.95, 0.9);
  }),
  sailor: I('水手服', [WHITE, '#3f5687', '#e0505c'], (m) => {
    top(m, {
      sleeve: 'short',
      hem: 'b',
      m1: sailorCollar(0.78),
      ink1: 'b',
      m2: all(
        even(
          line(
            [
              [2.55, 5.1],
              [0.3, 3.1],
            ],
            0.07,
            0,
          ),
        ),
        (_x, y) => 0.6 - y,
      ),
      ink2: WHITE,
    });
    ribbon(m, 'c', 2.75, 1.2, 1.1, 0.5);
  }),
  polo: I('Polo 衫', ['#6fb38c', WHITE, WHITE], (m) => {
    top(m, {
      hem: 'b',
      hemWide: 0.22,
      m1: (x, y, z) => Math.max(Math.abs(x) - 0.4, 2.7 - y, 0.3 - z),
      ink1: 'b',
    });
    m.put(
      'body',
      'b',
      [
        pair(
          pin(
            plate(
              [
                [-0.2, 0.7],
                [1.3, 0.55],
                [0.55, -0.6],
              ],
              0.14,
              { round: 0.12 },
            ),
            0.4,
            3.9,
            0.34,
          ),
        ),
      ],
      { print: false, cell: 0.11 },
    );
    studs(m, [3.2], 'c', 0, 0.32, 0.17);
  }),
  jersey: I('運動服', ['#4c6fc0', WHITE, WHITE], (m) =>
    top(m, {
      sleeve: 'long',
      t: 0.32,
      hem: 'b',
      hemWide: 0.24,
      ink1: 'b',
      m1: any(
        (x, _y, z) => Math.max(Math.abs(x) - 0.09, z < 0 ? 5 : -5),
        all(
          even(
            line(
              [
                [0, 2.5],
                [4.5, 3.6],
              ],
              0.16,
              -9,
            ),
          ),
          (_x, _y, z) => -z,
        ),
      ),
      arm: {
        m1: (x, y, z) => Math.min(Math.max(Math.abs(Math.abs(z) - 0.28) - 0.12, -x), y + 2.65),
        ink1: 'b',
      },
    }),
  ),
  number: I('球衣', ['#e2624f', WHITE, WHITE], (m) =>
    top(m, {
      sleeve: 'cap',
      t: 0.3,
      hem: 'b',
      hemWide: 0.24,
      ink1: 'b',
      m1: any(
        line(
          [
            [-0.75, 3.1],
            [-0.5, 3.35],
            [-0.5, 1.3],
          ],
          0.2,
          0.5,
        ),
        line(
          [
            [0.3, 3.2],
            [1.05, 3.2],
            [1.05, 2.3],
            [0.4, 2.3],
            [0.3, 1.45],
            [1.1, 1.45],
          ],
          0.19,
          0.5,
        ),
      ),
    }),
  ),
  tank: I('背心', ['#f7d77d', WHITE, WHITE], (m) =>
    top(m, { sleeve: 'none', hem: 'b', hemWide: 0.24, high: 4.3 }),
  ),
  pajama: I('睡衣', ['#bcd4f5', WHITE, '#7fa3da'], (m) => {
    top(m, { sleeve: 'long', t: 0.36, hem: 'b', hemWide: 0.24 });
    peter(m, 'b', 0.42);
    studs(m, [2.9, 2.0, 1.1], 'c', 0, 0.42);
    pocket(m, 1.35, 2.3, 'b', 0.4, 0.5, 0.42);
  }),
  scrubs: I('手術服', ['#6fbcb4', '#57a299', WHITE], (m) => {
    top(m, {
      sleeve: 'short',
      m1: any(
        even(
          line(
            [
              [1.7, 4.8],
              [0, 2.9],
            ],
            0.24,
            0.3,
          ),
        ),
        band(-1, 0.55),
      ),
      ink1: 'b',
    });
    pocket(m, 1.35, 2.0, 'b', 0.3, 0.55, 0.5);
  }),
  dress: I(
    '洋裝',
    ['#f7b4c2', WHITE, '#ee8ba0'],
    (m) => {
      top(m, { sleeve: 'puff', low: 1.6, hem: 'b' });
      m.put('skirt', 'a', skirt(3.0, 5.3, 12, 0.2), { m1: hem(3.0, 0.3), ink1: 'b' });
      waistband(m, 'c');
      peter(m);
    },
    true,
  ),
  frill: I(
    '荷葉洋裝',
    ['#cbb8f0', WHITE, '#9f83dd'],
    (m) => {
      top(m, { sleeve: 'puff', low: 1.6, hem: 'b' });
      frill(m, 0, 1.5, 4.9, 'a');
      frill(m, -1.15, 1.4, 5.35, 'b', 16, 4.3);
      frill(m, -2.1, 1.35, 5.8, 'a', 18, 4.8);
      waistband(m, 'c');
      ribbon(m, 'c', 3.55, 1.15, 0.9);
    },
    true,
  ),
  gothic: I(
    '哥德洋裝',
    ['#3b3444', '#f4eef6', '#9d3247'],
    (m) => {
      top(m, {
        sleeve: 'bell',
        low: 1.6,
        hem: 'b',
        m1: (x, y, z) => Math.max(Math.abs(x) - 0.85, z < 0 ? 5 : -5, 1.4 - y),
        ink1: 'b',
        m2: any(
          ...[3.3, 2.65, 2.0].map((y) =>
            line(
              [
                [-0.75, y + 0.2],
                [0.75, y - 0.2],
              ],
              0.07,
              0.5,
            ),
          ),
          ...[3.3, 2.65, 2.0].map((y) =>
            line(
              [
                [-0.75, y - 0.2],
                [0.75, y + 0.2],
              ],
              0.07,
              0.5,
            ),
          ),
        ),
        ink2: 'a',
      });
      m.put('skirt', 'a', skirt(3.1, 5.5, 13, 0.24), {});
      frill(m, -2.75, 0.75, 5.75, 'b', 20, 5.3);
      ribbon(m, 'c', 3.85, 1.35, 1.2);
      waistband(m, 'c');
    },
    true,
  ),
  maid: I(
    '女僕裝',
    ['#3d3f52', WHITE, WHITE],
    (m) => {
      top(m, { sleeve: 'puff', low: 1.6, hem: 'b' });
      m.put('skirt', 'a', skirt(3.0, 5.3, 12, 0.18), {});
      frill(m, -2.65, 0.65, 5.5, 'b', 20, 5.1);
      m.put('skirt', 'b', skirt(2.3, 5.05, 12, 0.16, 3.78), {
        cut: [
          {
            f: (x, y, z) => -Math.max(Math.hypot(x / 2.9, (y + 0.1) / 2.25) * 2.2 - 2.2, 0.8 - z),
            at: [0, 0, 0],
            r: 12,
          },
        ],
        print: false,
      });
      m.put('body', 'b', torso(0.36, 1.5, 3.4, 0), {
        cut: [{ f: (x, _y, z) => -Math.max(Math.abs(x) - 1.5, 0.6 - z), at: [0, 0, 0], r: 12 }],
        print: false,
      });
      waistband(m, 'b', 'cloth', 2.3, 0.3, 0.46);
      peter(m, 'b', 0.36);
      ribbon(m, 'a', 3.55, 0.95, 0.5, 0.6);
      m.put(
        'body',
        'b',
        bow(1.6).map((s) => put(s, [0, 2.2, -3.9], 0, 180, 0, 1.7)),
        { k: 0.1, print: false },
      );
    },
    true,
  ),
  sailordress: I(
    '水手洋裝',
    ['#4d6cab', WHITE, '#e0505c'],
    (m) => {
      top(m, { sleeve: 'short', low: 1.6, hem: 'b', m1: sailorCollar(0.78), ink1: 'b' });
      m.put('skirt', 'a', skirt(3.0, 5.2, 18, 0.2), {
        m1: any(band(-2.75, -2.5), band(-2.3, -2.15)),
        ink1: 'b',
      });
      ribbon(m, 'c', 2.75, 1.2, 1.1, 0.5);
    },
    true,
  ),
  gown: I(
    '公主禮服',
    ['#a9cdf4', WHITE, GOLD],
    (m) => {
      top(m, {
        sleeve: 'puff',
        low: 1.6,
        hem: 'b',
        mat: 'satin',
        high: 3.9,
        m1: (x, y, z) => Math.max(Math.abs(x) - 0.95 + (3.4 - y) * 0.2, z < 0 ? 5 : -5),
        ink1: 'b',
      });
      m.put('skirt', 'a', skirt(4.3, 6.6, 11, 0.32, 3.62, 0.75), {
        mat: 'satin',
        m1: any(
          (x, y, z) => Math.max(Math.abs(x) - 0.4 + y * 0.55, z < 0 ? 5 : -5),
          hem(4.3, 0.28),
        ),
        ink1: 'b',
      });
      waistband(m, 'c', 'satin');
      m.put(
        'body',
        'c',
        [starPlate(0.62, 0.22, 0.16)].map((s) => pin(s, 0, 3.4, 0.45)),
        { mat: 'metal', cell: 0.09, print: false },
      );
    },
    true,
  ),
  mermaid: I(
    '星夜長禮服',
    ['#3f4a86', '#8fa2e6', '#f6e3a1'],
    (m) => {
      top(m, { sleeve: 'none', low: 1.4, high: 3.7, mat: 'satin' });
      m.put('skirt', 'a', skirt(4.4, 5.7, 9, 0.3, 3.62, 1.8), {
        mat: 'satin',
        m1: hem(4.4, 0.9),
        ink1: 'b',
      });
      m.put(
        'body',
        'c',
        [
          [-1.7, 3.0],
          [-0.6, 2.6],
          [0.6, 3.1],
          [1.6, 2.4],
          [0, 1.9],
        ].map(([x, y]) => pin(starPlate(0.3, 0.12, 0.08), x as number, y as number, 0.3)),
        { mat: 'metal', cell: 0.07, print: false },
      );
      waistband(m, 'b', 'satin', 2.2, 0.2);
    },
    true,
  ),
  magical: I(
    '魔法少女',
    ['#ff9cc0', WHITE, '#f8cf5c'],
    (m) => {
      top(m, {
        sleeve: 'puff',
        low: 1.6,
        hem: 'b',
        m1: (x, _y, z) => Math.max(Math.abs(x) - 1.35, z < 0 ? 5 : -5),
        ink1: 'b',
        mat: 'satin',
      });
      frill(m, 0.1, 1.9, 5.3, 'a', 12);
      frill(m, -1.2, 1.4, 5.5, 'b', 14, 4.5);
      m.put(
        'body',
        'a',
        bow(1.5).map((s) => pin(s, 0, 3.35, 0.55, 0, 1.8)),
        { mat: 'satin', k: 0.1, print: false },
      );
      m.put('body', 'c', pin(heartPlate(0.5, 0.24, 0.18), 0, 3.35, 1.15), {
        mat: 'metal',
        cell: 0.08,
        print: false,
      });
      m.put(
        'body',
        'a',
        bow(2.2).map((s) => put(s, [0, 2.4, -3.9], 0, 180, 0, 2)),
        { mat: 'satin', k: 0.1, print: false },
      );
    },
    true,
  ),
  idol: I(
    '偶像舞台服',
    ['#6f6be0', '#f4f1ff', '#ffd45e'],
    (m) => {
      top(m, {
        sleeve: 'puff',
        low: 1.6,
        hem: 'c',
        hemWide: 0.24,
        mat: 'satin',
        m1: (x, y, z) => Math.max(Math.abs(Math.abs(x) - 1.3) - 0.12, z < 0 ? 5 : -5, 1.6 - y),
        ink1: 'c',
      });
      m.put('skirt', 'b', skirt(2.7, 5.4, 14, 0.24), {
        mat: 'satin',
        m1: hem(2.7, 0.24),
        ink1: 'c',
      });
      frill(m, -0.02, 1.7, 4.9, 'a', 14);
      studs(m, [3.2, 2.6, 2.0], 'c', 0.45, 0.3, 0.18);
      studs(m, [3.2, 2.6, 2.0], 'c', -0.45, 0.3, 0.18);
      m.put(
        'arm',
        'c',
        put(
          chain(
            [
              [-1, 0, 0],
              [0, 0.35, 0],
              [1, 0, 0],
            ],
            [0.2, 0.2, 0.2],
          ),
          [0.4, 0.95, 0.7],
        ),
        { mat: 'metal', cell: 0.1 },
      );
      waistband(m, 'c', 'satin', 2.3, 0.22);
    },
    true,
  ),
  tutu: I(
    '芭蕾舞裙',
    ['#ffd3de', '#fff3f6', '#f59db4'],
    (m) => {
      top(m, { sleeve: 'none', low: 1.5, high: 3.9, mat: 'satin' });
      m.put('skirt', 'a', put(skirt(0.9, 6.6, 17, 0.3, 3.7), [0, -0.1, 0]), { print: false });
      m.put('skirt', 'b', put(skirt(0.9, 6.2, 15, 0.3, 3.6), [0, -0.55, 0]), { print: false });
      ribbon(m, 'c', 3.2, 0.9, 0);
    },
    true,
  ),
  kimono: I(
    '和服',
    ['#e8717c', '#fbf3e2', '#5c4a8a'],
    (m) => {
      top(m, {
        sleeve: 'wide',
        t: 0.32,
        low: 0.6,
        m1: any(
          line(
            [
              [-1.7, 5],
              [0.9, 1.9],
            ],
            0.24,
            0.3,
          ),
          line(
            [
              [1.7, 5],
              [0, 3.1],
            ],
            0.24,
            0.3,
          ),
        ),
        ink1: 'b',
      });
      m.put('skirt', 'a', put(skirt(4.1, 4.35, 0, 0, 3.75), [0, 0, 0]), {
        m1: line(
          [
            [0.9, 0],
            [1.4, -4.2],
          ],
          0.12,
          0.3,
        ),
        ink1: 'b',
      });
      waistband(m, 'c', 'satin', 2.25, 0.75, 0.62);
      m.put('body', 'b', torso(0.75, 2.12, 2.4, 0), { print: false, cell: 0.12 });
      m.put(
        'body',
        'c',
        [
          box([0, 0, 0], [1.5, 1.1, 0.5], 0.4),
          pair(put(egg([0, 0, 0], [1.3, 0.8, 0.4]), [1.5, 0.7, 0], 0, 0, 24)),
        ].map((s) => put(s, [0, 2.6, -4.1])),
        { mat: 'satin', k: 0.2, print: false },
      );
    },
    true,
  ),
  yukata: I(
    '浴衣',
    ['#f7f3ea', '#5b7fc4', '#f0b545'],
    (m) => {
      top(m, {
        sleeve: 'wide',
        t: 0.3,
        low: 0.6,
        m1: any(
          line(
            [
              [-1.7, 5],
              [0.9, 1.9],
            ],
            0.24,
            0.3,
          ),
          line(
            [
              [1.7, 5],
              [0, 3.1],
            ],
            0.24,
            0.3,
          ),
        ),
        ink1: 'b',
      });
      m.put('skirt', 'a', skirt(3.8, 4.3, 0, 0, 3.72), {
        m1: line(
          [
            [0.9, 0],
            [1.4, -4],
          ],
          0.1,
          0.3,
        ),
        ink1: 'b',
      });
      waistband(m, 'c', 'cloth', 2.25, 0.5, 0.55);
      m.put(
        'body',
        'c',
        bow(0).map((s) => put(s, [0, 2.4, -4], 0, 180, 0, 1.7)),
        { k: 0.1, print: false },
      );
    },
    true,
  ),
  hanfu: I(
    '漢服',
    ['#8fc7bd', '#f8f4e8', '#d9717c'],
    (m) => {
      top(m, {
        sleeve: 'wide',
        t: 0.28,
        low: 1.5,
        ink: 'b',
        m1: any(
          line(
            [
              [-1.7, 5],
              [0.7, 2.2],
            ],
            0.22,
            0.3,
          ),
          line(
            [
              [1.7, 5],
              [0, 3.1],
            ],
            0.22,
            0.3,
          ),
        ),
        ink1: 'a',
        arm: { m1: (_x, y) => y + 2.4, ink1: 'a' },
      });
      m.put('skirt', 'a', put(skirt(4.9, 5.4, 16, 0.16, 3.5), [0, 0.7, 0]), {
        m1: hem(4.9, 0.3),
        ink1: 'b',
      });
      m.put('body', 'c', torso(0.42, 2.6, 3.25, 0), { print: false });
      m.put(
        'body',
        'c',
        bow(2.4).map((s) => pin(s, 0, 2.9, 0.65, 0, 0.8)),
        { mat: 'satin', k: 0.08, cell: 0.1, print: false },
      );
    },
    true,
  ),
  hanbok: I(
    '韓服',
    ['#f48fa3', '#fdf6e6', '#6d8fd6'],
    (m) => {
      top(m, {
        sleeve: 'bell',
        t: 0.28,
        low: 2.3,
        ink: 'b',
        m1: any(
          line(
            [
              [-1.7, 5],
              [0.5, 2.8],
            ],
            0.24,
            0.3,
          ),
          line(
            [
              [1.7, 5],
              [0, 3.2],
            ],
            0.24,
            0.3,
          ),
        ),
        ink1: 'c',
        arm: { m1: (_x, y) => y + 2.35, ink1: 'c' },
      });
      m.put('skirt', 'a', put(skirt(4.9, 6.0, 14, 0.2, 3.4, 0.7), [0, 0.9, 0]), {});
      m.put(
        'body',
        'c',
        [
          plate(
            [
              [-0.24, 0],
              [0.24, 0],
              [0.42, -2.3],
              [-0.42, -2.3],
            ],
            0.14,
            { round: 0.12 },
          ),
          egg([0.5, 0.05, 0.1], [0.7, 0.3, 0.2]),
        ].map((s) => pin(s, 0.35, 3.0, 0.6)),
        { mat: 'satin', print: false, cell: 0.12 },
      );
    },
    true,
  ),
  qipao: I(
    '旗袍',
    ['#cf3a48', GOLD, GOLD],
    (m) => {
      top(m, {
        sleeve: 'cap',
        mat: 'satin',
        hem: 'b',
        hemWide: 0.14,
        low: 0.6,
        m1: line(
          [
            [0, 4.8],
            [0.4, 3.6],
            [2.6, 3.2],
          ],
          0.1,
          0,
        ),
        ink1: 'b',
      });
      m.put('body', 'a', torso(0.42, 3.9, 4.7, 0.06), { mat: 'satin' });
      m.put('skirt', 'a', skirt(3.7, 4.05, 0, 0, 3.72), {
        mat: 'satin',
        m1: hem(3.7, 0.16),
        ink1: 'b',
      });
      m.put(
        'body',
        'b',
        [
          [0.45, 3.55],
          [1.7, 3.3],
        ].map(([x, y]) => pin(egg([0, 0, 0], [0.42, 0.15, 0.14]), x as number, y as number, 0.32)),
        { mat: 'metal', cell: 0.08, print: false },
      );
    },
    true,
  ),
  tang: I('唐裝', ['#b8323f', GOLD, GOLD], (m) => {
    top(m, {
      sleeve: 'long',
      mat: 'satin',
      hem: 'b',
      hemWide: 0.22,
      t: 0.32,
      m1: (x, y, z) => Math.max(Math.abs(x) - 0.07, z < 0 ? 5 : -5, y - 9),
      ink1: 'b',
    });
    m.put('body', 'a', torso(0.5, 3.9, 4.7, 0.06), { mat: 'satin' });
    m.put(
      'body',
      'b',
      [3.4, 2.6, 1.8, 1.0].map((y) => pin(egg([0, 0, 0], [0.62, 0.14, 0.14]), 0, y, 0.4)),
      { mat: 'metal', cell: 0.08, print: false },
    );
  }),
  robe: I(
    '法師長袍',
    ['#5f4f9c', '#f1d489', '#3f3470'],
    (m) => {
      top(m, {
        sleeve: 'wide',
        t: 0.32,
        low: 0.8,
        hem: 'b',
        hemWide: 0.2,
        m1: (x, y, z) => Math.max(Math.abs(x) - 0.14, z < 0 ? 5 : -5, y - 9),
        ink1: 'b',
      });
      m.put('skirt', 'a', skirt(4.3, 5.4, 8, 0.2, 3.75), {
        m1: any(hem(4.3, 0.3), (x, _y, z) => Math.max(Math.abs(x) - 0.14, z < 0 ? 5 : -5)),
        ink1: 'b',
      });
      waistband(m, 'c', 'leather', 2.25, 0.26, 0.55);
      m.put('body', 'b', pin(starPlate(0.5, 0.2, 0.14), 0, 2.25, 0.75), {
        mat: 'metal',
        cell: 0.09,
        print: false,
      });
    },
    true,
  ),
  priest: I(
    '神父服',
    ['#33303c', WHITE, GOLD],
    (m) => {
      top(m, { sleeve: 'long', low: 1.2 });
      m.put('body', 'b', torso(0.36, 3.95, 4.6, 0.02), {
        print: false,
        m1: (x, _y, z) => 0.62 - Math.abs(x) + (z < 0 ? -9 : 0),
        ink1: 'a',
      });
      m.put('skirt', 'a', skirt(4.0, 4.7, 0, 0, 3.7), {});
      studs(m, [3.3, 2.75, 2.2, 1.65, 1.1], 'c', 0, 0.27, 0.14);
    },
    true,
  ),
  nun: I(
    '修女服',
    ['#3a3848', WHITE, GOLD],
    (m) => {
      top(m, { sleeve: 'bell', low: 1.2, hem: 'b', hemWide: 0.25 });
      m.put('body', 'b', torso(0.46, 2.9, 5, 0.12), { print: false });
      m.put('skirt', 'a', skirt(4.0, 5.1, 9, 0.18, 3.7), {});
      m.put(
        'body',
        'c',
        cross(0.62, 0.14).map((s) => pin(s, 0, 2.35, 0.5)),
        { mat: 'metal', cell: 0.08, print: false },
      );
    },
    true,
  ),
  armor: I(
    '騎士盔甲',
    ['#cbd3de', '#4d69ad', GOLD],
    (m) => {
      top(m, { sleeve: 'long', t: 0.2, ink: '#5b6070', mat: 'knit', arm: { print: false } });
      m.put('body', 'a', torso(0.5, 1.9, 5, 0.05), {
        mat: 'metal',
        m1: any((x, _y, z) => Math.max(Math.abs(x) - 0.1, z < 0 ? 5 : -5), band(1.8, 2.15)),
        ink1: 'c',
      });
      m.put('body', 'b', torso(0.42, -0.2, 2.0, 0.35), { m1: band(-1, 0.05), ink1: 'c' });
      m.put(
        'arm',
        'a',
        [egg([0.15, 0.05, 0], [1.75, 1.15, 1.65]), egg([0.1, -0.65, 0], [1.6, 0.8, 1.5])],
        { mat: 'metal', m1: (_x, y) => Math.abs(y + 1.25) - 0.1, ink1: 'c' },
      );
      m.put('arm', 'a', sleeve(2.95, 0.45, 0.12), {
        mat: 'metal',
        cut: [box([0, 0, 0], [3, 1.6, 3])],
        m1: (_x, y) => Math.abs(y + 1.72) - 0.12,
        ink1: 'c',
      });
      m.put(
        'body',
        'c',
        cross(0.72, 0.16).map((s) => pin(s, 0, 3.2, 0.55)),
        { mat: 'metal', cell: 0.09, print: false },
      );
      pants(m, { ink: '#5b6070', low: 0.9, mat: 'knit', print: false });
      m.put(
        'leg',
        'a',
        {
          ...legSolid,
          f: (x, y, z) => Math.max(legSolid.f(x, y, z) - 0.34, y + 0.75),
          r: legSolid.r + 0.3,
        },
        { mat: 'metal', m1: band(-1.05, -0.8), ink1: 'c' },
      );
    },
    true,
  ),
  ninja: I(
    '忍者服',
    ['#3d4260', '#9aa3c7', '#c43f4c'],
    (m) => {
      top(m, {
        sleeve: 'long',
        t: 0.28,
        m1: any(
          line(
            [
              [-1.7, 5],
              [1.0, 1.9],
            ],
            0.2,
            0.3,
          ),
          line(
            [
              [1.7, 5],
              [0, 3.1],
            ],
            0.2,
            0.3,
          ),
        ),
        ink1: 'b',
        arm: { m1: all(stripes(0.42, 0.2), (_x, y) => y + 1.3), ink1: 'b' },
      });
      pants(m, { low: 0.7, m1: all(stripes(0.42, 0.2), (_x, y) => y + 0.8), ink1: 'b' });
      waistband(m, 'c', 'cloth', 2.2, 0.36, 0.48);
    },
    true,
  ),
  santa: I('聖誕裝', ['#d2404a', WHITE, '#3a3238'], (m) => {
    top(m, { sleeve: 'long', t: 0.36, hem: 'b', hemWide: 0.1, low: 0.2 });
    m.put('body', 'b', torso(0.62, 0.0, 0.62, 0.1), { mat: 'fur', print: false });
    m.put('body', 'b', torso(0.5, 0.3, 4.6, 0), {
      mat: 'fur',
      print: false,
      cut: [{ f: (x, _y, z) => -Math.max(Math.abs(x) - 0.42, 0.3 - z), at: [0, 0, 0], r: 12 }],
    });
    m.put('arm', 'b', put(ring([0, 0, 0], 1.25, 0.42), [0, -2.75, 0]), {
      mat: 'fur',
      print: false,
    });
    waistband(m, 'c', 'leather', 1.9, 0.32, 0.66);
    m.put('body', GOLD, pin(box([0, 0, 0], [0.55, 0.45, 0.14], 0.1), 0, 1.9, 0.75), {
      mat: 'metal',
      cell: 0.1,
      print: false,
    });
  }),
  santadress: I(
    '聖誕洋裝',
    ['#d2404a', WHITE, '#4f8a5b'],
    (m) => {
      top(m, { sleeve: 'puff', low: 1.5, high: 4 });
      m.put('body', 'b', torso(0.55, 3.35, 4.1, 0.05), { mat: 'fur', print: false });
      m.put('skirt', 'a', skirt(2.9, 5.2, 10, 0.2), {});
      m.put(
        'skirt',
        'b',
        {
          f: (x, y, z) => {
            const a = Math.atan2(x, z);
            const r = 5.2 + 0.2 * Math.cos(a * 10);
            return Math.hypot(Math.hypot(x, z * 1.09) - r, y + 2.9) * 0.85 - 0.42;
          },
          at: [0, -2.9, 0],
          r: 6,
        },
        { mat: 'fur', print: false },
      );
      waistband(m, 'c');
      ribbon(m, 'c', 3.3, 1.1, 0.9, 0.8);
    },
    true,
  ),
  onesie: I(
    '連身睡衣',
    ['#f6dfae', '#fff8e8', '#e3b968'],
    (m) => {
      top(m, {
        sleeve: 'long',
        t: 0.42,
        low: -1.2,
        mat: 'fur',
        m1: oval(0, 1.8, 2.3, 2.3, 0.4),
        ink1: 'b',
      });
      m.put(
        'leg',
        'a',
        { ...legSolid, f: (x, y, z) => legSolid.f(x, y, z) - 0.32, r: legSolid.r + 0.4 },
        { mat: 'fur' },
      );
      studs(m, [3.4, 2.7], 'c', 0, 0.45);
    },
    true,
  ),
  swim: I(
    '連身泳裝',
    ['#4f7bd0', WHITE, '#ffd45e'],
    (m) => {
      top(m, {
        sleeve: 'none',
        t: 0.18,
        low: -0.3,
        high: 3.9,
        m1: any(band(1.9, 2.25), band(2.6, 2.8)),
        ink1: 'b',
      });
      frill(m, -0.1, 1.2, 4.6, 'a', 14);
    },
    true,
  ),
  wetsuit: I(
    '潛水衣',
    ['#3a4258', '#4fc3c9', '#4fc3c9'],
    (m) => {
      top(m, {
        sleeve: 'long',
        t: 0.16,
        low: -1.2,
        mat: 'leather',
        m1: even((x, _y, z) => 2.4 - x + Math.abs(z) * 0.15),
        ink1: 'b',
      });
      m.put(
        'leg',
        'a',
        {
          ...legSolid,
          f: (x, y, z) => Math.max(legSolid.f(x, y, z) - 0.14, -1.6 - y),
          r: legSolid.r + 0.4,
        },
        { mat: 'leather', m1: (x) => 1.1 - x, ink1: 'b' },
      );
    },
    true,
  ),
  space: I(
    '太空裝',
    ['#f3f4f8', '#f0894b', '#5b8fe0'],
    (m) => {
      top(m, {
        sleeve: 'long',
        t: 0.6,
        low: -1.2,
        m1: any(band(1.9, 2.2)),
        ink1: 'b',
        arm: { m1: any(band(-1.4, -1.15), band(-3.1, -2.65)), ink1: 'b' },
      });
      m.put(
        'leg',
        'a',
        { ...legSolid, f: (x, y, z) => legSolid.f(x, y, z) - 0.42, r: legSolid.r + 0.5 },
        { m1: band(-0.75, -0.5), ink1: 'b' },
      );
      m.put('body', '#d5dae4', torso(1.0, 3.8, 4.7, 0), { mat: 'metal', print: false });
      m.put('body', '#dfe3ec', pin(box([0, 0, 0], [1.25, 0.85, 0.35], 0.2), 0, 2.95, 0.75), {
        mat: 'plastic',
        print: false,
      });
      m.put(
        'body',
        'c',
        [-0.7, 0, 0.7].map((x) => pin(knob(0.2), x, 3.2, 1.15)),
        { mat: 'plastic', print: false, cell: 0.08 },
      );
      m.put('body', 'b', pin(box([0, 0, 0], [0.8, 0.14, 0.1], 0.08), 0, 2.6, 1.15), {
        mat: 'plastic',
        print: false,
        cell: 0.08,
      });
    },
    true,
  ),
  giftbox: I(
    '禮物盒',
    ['#e35763', '#ffe08a', '#ffe08a'],
    (m) => {
      m.put('body', 'a', box([0, 1.7, 0], [4.5, 2.6, 4.3], 0.35), {
        m1: any(
          (x) => Math.abs(x) - 0.65,
          (_x, _y, z) => Math.abs(z) - 0.65,
        ),
        ink1: 'b',
      });
      m.put(
        'body',
        'b',
        bow(1.4).map((s) => put(s, [0, 2.7, 4.6], 0, 0, 0, 1.7)),
        { mat: 'satin', k: 0.1, print: false },
      );
      top(m, { sleeve: 'short', low: 2, print: false });
    },
    true,
  ),
  pumpkin: I(
    '南瓜裝',
    ['#f08a35', '#4f7a43', '#4b3a35'],
    (m) => {
      m.put(
        'body',
        'a',
        {
          f: (x, y, z) => {
            const a = Math.atan2(x, z);
            const r = 1 + 0.05 * Math.abs(Math.cos(a * 5));
            return (Math.hypot(x / (4.9 * r), (y - 1.6) / 3.0, z / (4.6 * r)) - 1) * 2.7;
          },
          at: [0, 1.6, 0],
          r: 5.4,
        },
        {
          m2: any(
            even((x, y, z) =>
              Math.max((Math.abs(x - 1.6) + (y - 2.3) * 0.9 - 0.75) * 0.6, 1.8 - y, 1 - z),
            ),
            all(
              oval(0, 1.1, 2.2, 0.95, 1),
              (x, y) => -Math.min(Math.abs(Math.abs(x) - 0.7) - 0.28 + (y < 1.1 ? 9 : 0), 9),
            ),
          ),
          ink2: 'c',
        },
      );
      m.put('body', 'b', torso(0.5, 3.9, 4.9, 0.35), { print: false });
    },
    true,
  ),
} as const satisfies Record<string, Item>;

export const BOTTOM_LIST = {
  shorts: I('短褲', ['#6f83b8', '#5a6c9c', WHITE], (m) =>
    pants(m, { low: 1.35, t: 0.28, hem: 'b' }),
  ),
  pants: I('長褲', ['#5b6178', '#474c60', WHITE], (m) => pants(m, { low: 0.55 })),
  jeans: I('牛仔褲', ['#5d84b8', '#cfdcee', '#e0a34d'], (m) => {
    pants(m, { low: 0.5, mat: 'denim', hem: 'b', t: 0.24 });
    waistband(m, 'a', 'denim', 2.2, 0.22, 0.34);
    m.put('body', 'c', pin(knob(0.2), 0, 2.2, 0.26), { mat: 'metal', cell: 0.08, print: false });
  }),
  track: I('運動褲', ['#4c6fc0', WHITE, WHITE], (m) =>
    pants(m, {
      low: 0.5,
      t: 0.28,
      m1: (x, _y, z) => Math.max(Math.abs(Math.abs(z) - 0.25) - 0.11, -x),
      ink1: 'b',
    }),
  ),
  cargo: I('工作褲', ['#8a8661', '#75714f', '#5c593e'], (m) => {
    pants(m, { low: 0.5, wide: 0.15, t: 0.3 });
    m.put('leg', 'b', put(box([0, 0, 0], [0.2, 0.6, 0.7], 0.15), [1.95, -0.7, 0]), {
      print: false,
    });
    waistband(m, 'c', 'leather', 2.2, 0.2, 0.4);
  }),
  overalls: I('吊帶褲', ['#5f88c4', '#476da6', '#f3c65a'], (m) => {
    pants(m, { low: 0.6, mat: 'denim', t: 0.3 });
    m.put('body', 'a', torso(0.42, 1.2, 3.5, 0), {
      mat: 'denim',
      cut: [{ f: (x, _y, z) => -Math.max(Math.abs(x) - 1.75, 0.2 - z), at: [0, 0, 0], r: 12 }],
    });
    m.put('body', 'b', torso(0.46, 2.6, 5.4, 0), {
      mat: 'denim',
      print: false,
      cut: [
        {
          f: (x, y, z) =>
            -(z > 0
              ? Math.abs(Math.abs(x) - 1.45) - 0.3
              : Math.abs(Math.abs(x) - Math.max(0.1, (y - 2) * 0.55)) - 0.3),
          at: [0, 0, 0],
          r: 12,
        },
      ],
    });
    studs(m, [3.15], 'c', 1.4, 0.55, 0.25);
    studs(m, [3.15], 'c', -1.4, 0.55, 0.25);
    pocket(m, 0, 2.2, 'b', 0.48, 0.75, 0.5);
  }),
  pleats: I('百褶裙', ['#5c6b9c', WHITE, '#3f4c78'], (m) => {
    m.put('skirt', 'a', skirt(2.7, 5.1, 18, 0.2), { m1: band(-2.45, -2.25), ink1: 'b' });
    waistband(m, 'c', 'cloth', 2.25, 0.22, 0.36);
  }),
  skirt: I('傘裙', ['#f3a0ab', WHITE, '#e37f8e'], (m) => {
    m.put('skirt', 'a', skirt(2.8, 5.3, 9, 0.24), {});
    waistband(m, 'c', 'cloth', 2.25, 0.22, 0.36);
  }),
  frillskirt: I('蛋糕裙', ['#fff1f4', '#f7b8c6', '#ec8fa4'], (m) => {
    frill(m, 0, 1.4, 4.7, 'a');
    frill(m, -1.05, 1.3, 5.2, 'b', 16, 4.2);
    frill(m, -1.95, 1.25, 5.6, 'a', 18, 4.7);
    waistband(m, 'c', 'satin', 2.25, 0.22, 0.38);
  }),
  denimskirt: I('牛仔裙', ['#5d84b8', '#e8b75c', '#466a9a'], (m) => {
    m.put('skirt', 'a', skirt(2.4, 4.5, 0), {
      mat: 'denim',
      m1: any((x, _y, z) => Math.max(Math.abs(x) - 0.06, z < 0 ? 5 : -5), band(-2.2, -2.1)),
      ink1: 'b',
    });
    waistband(m, 'c', 'denim', 2.25, 0.24, 0.36);
  }),
  longskirt: I('長裙', ['#8f7ab8', '#e9dff6', '#6e5a98'], (m) => {
    m.put('skirt', 'a', skirt(4.1, 5.2, 10, 0.22), { m1: hem(4.1, 0.25), ink1: 'b' });
    waistband(m, 'c', 'cloth', 2.25, 0.24, 0.38);
  }),
  tutuskirt: I('紗裙', ['#d8ecff', '#ffffff', '#8fb8ec'], (m) => {
    m.put('skirt', 'a', put(skirt(1.8, 6.0, 15, 0.3, 3.7), [0, 0, 0]), { print: false });
    m.put('skirt', 'b', put(skirt(1.8, 5.7, 13, 0.3, 3.6), [0, -0.7, 0]), { print: false });
    waistband(m, 'c', 'satin', 2.3, 0.26, 0.4);
  }),
  hakama: I('袴', ['#8c3a4c', '#fbf3e2', '#6d2a3a'], (m) => {
    m.put('skirt', 'a', put(skirt(4.4, 5.0, 12, 0.2, 3.7), [0, 0.3, 0]), {});
    waistband(m, 'c', 'cloth', 2.6, 0.3, 0.5);
    ribbon(m, 'c', 2.55, 1.0, 1.4, 0.7);
  }),
  bloomers: I('南瓜褲', ['#fff6ee', '#f2a0ae', '#f2a0ae'], (m) => {
    m.put('body', 'a', torso(0.45, -1.3, 2.4, 0), {});
    m.put('leg', 'a', egg([0.15, -0.45, 0.05], [2.15, 1.5, 2.1]), {});
    m.put('leg', 'b', put(ring([0, 0, 0], 1.45, 0.3), [0, -1.55, 0.1]), { print: false });
  }),
} as const satisfies Record<string, Item>;

/** 打開的外套：身體與袖子 */
const coat = (
  m: Maker,
  o: {
    t?: number;
    low?: number;
    gap?: number;
    mat?: 'cloth' | 'knit' | 'leather' | 'denim' | 'satin' | 'fur' | 'plastic';
    arm?: 'long' | 'wide' | 'short' | 'none' | 'bell';
    hem?: string;
    hemWide?: number;
    flare?: number;
    m1?: Field;
    ink1?: string;
    m2?: Field;
    ink2?: string;
    ink?: string;
    wider?: number;
  },
) => {
  const { t = 0.58, low = 0.2, gap = 0.85, mat = 'cloth', arm = 'long', wider = 0.1, ...rest } = o;
  top(m, {
    t,
    low,
    mat,
    sleeve: arm,
    flare: o.flare ?? 0.2,
    cut: [opening(gap, wider)],
    cutK: 0.12,
    ...rest,
  });
};
/** 長外套的下半身 */
const tails = (
  m: Maker,
  len: number,
  wide: number,
  gap: number,
  o: {
    ink?: string;
    mat?: 'cloth' | 'leather' | 'satin' | 'fur';
    m1?: Field;
    ink1?: string;
    n?: number;
  } = {},
) =>
  m.put('skirt', o.ink ?? 'a', skirt(len, wide, o.n ?? 0, o.n ? 0.16 : 0, 4.08), {
    mat: o.mat,
    m1: o.m1,
    ink1: o.ink1,
    cut: [
      { f: (x, y, z) => Math.max(Math.abs(x) - gap + y * 0.12, 0.2 - z), at: [0, 0, 0], r: 14 },
    ],
    cutK: 0.12,
  });
export const OUTER_LIST = {
  cardigan: I('針織外套', ['#f2c9a0', '#fff6ea', '#a9744c'], (m) => {
    coat(m, { mat: 'knit', hem: 'b', hemWide: 0.4 });
    studs(m, [2.6, 1.8, 1.0], 'c', 1.35, 0.72, 0.24);
  }),
  vest: I('學院背心', ['#7a5560', '#f3e2c8', '#f3e2c8'], (m) =>
    top(m, {
      t: 0.42,
      sleeve: 'none',
      mat: 'knit',
      high: 5,
      hem: 'b',
      hemWide: 0.35,
      cut: [
        {
          f: (x, y, z) => Math.max(2.3 + Math.abs(x) * 1.25 - y, 0.4 - z) * 0.6,
          at: [0, 4, 3],
          r: 9,
        },
      ],
      m1: (x, y, z) => Math.max((2.0 + Math.abs(x) * 1.25 - y) * 0.6, 0.4 - z),
      ink1: 'b',
    }),
  ),
  waistcoat: I('西裝背心', ['#5d5a6e', '#c9b98f', GOLD], (m) => {
    top(m, {
      t: 0.4,
      sleeve: 'none',
      high: 5,
      cut: [
        {
          f: (x, y, z) => Math.max(2.5 + Math.abs(x) * 1.2 - y, 0.4 - z) * 0.6,
          at: [0, 4, 3],
          r: 9,
        },
      ],
    });
    studs(m, [2.1, 1.4, 0.75], 'c', 0, 0.45, 0.2);
    m.put(
      'body',
      'c',
      chain(
        [
          [0.3, 1.5, 0],
          [1.1, 1.0, 0],
          [1.8, 1.45, 0],
        ].map(([x, y]) => chest(x as number, y as number, 0.5)),
        [0.09, 0.09, 0.09],
      ),
      { mat: 'metal', cell: 0.07 },
    );
  }),
  blazer: I('西裝外套', ['#46527c', '#35406a', GOLD], (m) => {
    coat(m, { gap: 0.55, m1: lapel, ink1: 'b' });
    studs(m, [1.9, 1.1], 'c', 0.95, 0.72, 0.24);
    pocket(m, 1.75, 3.0, 'b', 0.6, 0.5, 0.12);
    pockets(m, 0.95, 'b', 0.62, 0.62, 0.16);
  }),
  trench: I('風衣', ['#d5b384', '#b8935f', '#7c5b3b'], (m) => {
    coat(m, { gap: 0.5, low: 1.8, m1: lapel, ink1: 'b' });
    tails(m, 3.6, 5.1, 0.55);
    collarUp(m, 'b', 0.85, 0.9);
    waistband(m, 'c', 'leather', 2.2, 0.24, 0.76);
    m.put('body', GOLD, pin(put(ring([0, 0, 0], 0.42, 0.12), [0, 0, 0], 90), 0, 2.2, 0.85), {
      mat: 'metal',
      cell: 0.08,
      print: false,
    });
    studs(m, [3.1], 'c', 1.2, 0.65);
    studs(m, [3.1], 'c', -1.2, 0.65);
    m.put('arm', 'b', put(ring([0, 0, 0], 1.32, 0.2), [0, -1.9, 0]), { print: false });
  }),
  labcoat: I('實驗袍', ['#fbfcff', '#dfe6f0', '#7a93b8'], (m) => {
    coat(m, { gap: 0.8, low: 1.8, m1: lapel, ink1: 'b' });
    tails(m, 3.5, 4.95, 0.95);
    pocket(m, 1.75, 3.0, 'b', 0.6, 0.55, 0.5);
    m.put('body', '#e2574c', stick(chest(1.6, 3.1, 0.85), chest(1.6, 3.9, 0.85), 0.1), {
      mat: 'plastic',
      cell: 0.07,
    });
    m.put('body', '#4f7fd0', stick(chest(1.95, 3.1, 0.85), chest(1.95, 3.8, 0.85), 0.1), {
      mat: 'plastic',
      cell: 0.07,
    });
  }),
  leather: I('皮衣', ['#3e3a44', '#c9ced8', '#c9ced8'], (m) => {
    coat(m, {
      mat: 'leather',
      gap: 0.7,
      m1: even(
        line(
          [
            [1.2, 0.4],
            [1.0, 3.0],
          ],
          0.08,
          0.3,
        ),
      ),
      ink1: 'b',
      low: 0.7,
    });
    collarUp(m, 'a', 0.85, 0.8);
    m.put(
      'body',
      'b',
      [pair(pin(knob(0.15), 1.9, 3.7, 0.95)), pair(pin(knob(0.15), 1.5, 3.95, 0.95))],
      { mat: 'metal', cell: 0.06 },
    );
  }),
  denim: I('牛仔外套', ['#6a93c8', '#4b72a8', '#e8b75c'], (m) => {
    coat(m, { mat: 'denim', gap: 0.75, hem: 'b', hemWide: 0.35, low: 0.6 });
    collarUp(m, 'b', 0.82, 0.8);
    pocket(m, 1.8, 2.9, 'b', 0.6, 0.6, 0.42);
    pocket(m, -1.8, 2.9, 'b', 0.6, 0.6, 0.42);
    studs(m, [2.9], 'c', 1.8, 0.78, 0.14);
    studs(m, [2.9], 'c', -1.8, 0.78, 0.14);
  }),
  varsity: I('棒球外套', ['#3e5fa8', '#fbf4e4', '#f1c14e'], (m) => {
    coat(m, { gap: 0.55, hem: 'c', hemWide: 0.4, t: 0.62, low: 0.4 });
    const arm = m.pieces[m.pieces.length - 1];
    if (arm) arm.ink = 'b';
    m.put('body', 'c', pin(starPlate(0.62, 0.15, 0.12), 1.75, 3.0, 0.68), {
      print: false,
      cell: 0.1,
    });
    studs(m, [2.6, 1.8, 1.0], 'b', 0.95, 0.72, 0.18);
  }),
  puffer: I('羽絨外套', ['#f28d5a', '#fff1e2', '#d9703c'], (m) => {
    const rib: Field = (_x, y) => 0.2 * Math.cos(y * 5.2);
    m.put(
      'body',
      'a',
      {
        ...torso(0.85, 0, 5, 0.1),
        f: (
          (s: Shape): Field =>
          (x, y, z) =>
            (s.f(x, y, z) - rib(x, y, z)) * 0.7
        )(torso(0.72, 0.1, 5, 0.1)),
      },
      { cut: [opening(0.5, 0.06)], mat: 'satin', cutK: 0.2 },
    );
    m.put(
      'arm',
      'a',
      {
        ...sleeve(2.95, 0.7),
        f: (
          (s: Shape): Field =>
          (x, y, z) =>
            (s.f(x, y, z) - 0.16 * Math.cos(y * 5.2)) * 0.7
        )(sleeve(2.95, 0.5)),
      },
      { mat: 'satin' },
    );
    m.put('body', 'b', torso(1.05, 3.7, 4.9, 0.1), {
      mat: 'fur',
      cut: [opening(0.6, 0.1)],
      print: false,
    });
  }),
  duffle: I('牛角釦大衣', ['#b0884f', '#8a6637', '#f3e6cc'], (m) => {
    coat(m, { gap: 0.25, low: 1.8, wider: 0.02 });
    tails(m, 2.9, 4.8, 0.3);
    collarUp(m, 'b', 1.0, 0.9);
    m.put(
      'body',
      'c',
      [3.1, 2.2, 1.3].map((y) => pin(stick([-0.55, 0, 0], [0.55, 0, 0], 0.2, 0.16), 0, y, 0.85)),
      { mat: 'plastic', cell: 0.09, print: false },
    );
  }),
  raincoat: I('雨衣', ['#ffd34f', '#fff1b8', '#5b8fd8'], (m) => {
    coat(m, { gap: 0.12, low: 1.8, wider: 0, mat: 'plastic', flare: 0.4 });
    tails(m, 2.7, 5.2, 0.14, { mat: 'satin' });
    studs(m, [3.0, 2.1, 1.2], 'c', 0.1, 0.72, 0.28);
    collarUp(m, 'a', 1.0, 0.7);
  }),
  haori: I('羽織', ['#4f6b9c', '#f3ead6', '#f3ead6'], (m) => {
    coat(m, {
      arm: 'wide',
      gap: 0.95,
      low: 1.8,
      m1: even(
        line(
          [
            [1.35, 5],
            [1.1, 0],
          ],
          0.26,
          0.2,
        ),
      ),
      ink1: 'b',
    });
    tails(m, 2.4, 4.8, 1.05, { m1: hem(2.4, 0.3), ink1: 'b' });
    m.put(
      'body',
      'c',
      chain(
        [
          [-0.95, 2.6, 0],
          [0, 2.35, 0],
          [0.95, 2.6, 0],
        ].map(([x, y]) => chest(x as number, y as number, 0.75)),
        [0.12, 0.16, 0.12],
      ),
      { cell: 0.08 },
    );
  }),
  military: I('軍禮服外套', ['#39487a', GOLD, '#b83a44'], (m) => {
    coat(m, {
      gap: 0.1,
      wider: 0,
      low: 0.6,
      hem: 'b',
      hemWide: 0.2,
      m1: any(
        ...[3.4, 2.7, 2.0, 1.3].map((y) =>
          line(
            [
              [-1.25, y],
              [1.25, y],
            ],
            0.09,
            0.3,
          ),
        ),
      ),
      ink1: 'b',
    });
    for (const x of [-1.3, 1.3]) studs(m, [3.4, 2.7, 2.0, 1.3], 'b', x, 0.65, 0.18);
    m.put(
      'arm',
      'b',
      [
        egg([0.35, 0.95, 0], [1.05, 0.3, 0.85]),
        ...[-0.6, -0.3, 0, 0.3, 0.6].map((z) => stick([1.15, 0.8, z], [1.45, 0.05, z], 0.17)),
      ],
      { mat: 'metal', cell: 0.1 },
    );
    collarUp(m, 'c', 0.75, 0.25);
  }),
  tailcoat: I('燕尾服', ['#35323f', '#1f1d26', WHITE], (m) => {
    coat(m, { gap: 0.9, low: 1.5, m1: lapel, ink1: 'b' });
    m.put(
      'skirt',
      'a',
      {
        ...skirt(3.7, 4.7, 0, 0, 4.0),
        f: (
          (s: Shape): Field =>
          (x, y, z) =>
            Math.max(s.f(x, y, z), z + 1.2 - (y + 3.7) * 0.7, 0.16 + y * 0.05 - Math.abs(x))
        )(skirt(3.7, 4.7, 0, 0, 4.0)),
      },
      {},
    );
    m.put('body', '#c93f4d', pin(flower(0.42)[0] as Shape, -1.7, 3.3, 0.8), { cell: 0.08 });
  }),
  pirate: I('海盜大衣', ['#8f2f3a', GOLD, '#3a2e33'], (m) => {
    coat(m, {
      gap: 1.0,
      low: 1.8,
      m1: even(
        line(
          [
            [1.25, 5],
            [1.15, 0],
          ],
          0.13,
          0.2,
        ),
      ),
      ink1: 'b',
    });
    tails(m, 3.6, 5.3, 1.2, { m1: hem(3.6, 0.25), ink1: 'b' });
    collarUp(m, 'c', 0.95, 1.05);
    studs(m, [3.0, 2.1, 1.2], 'b', 1.65, 0.7, 0.24);
    studs(m, [3.0, 2.1, 1.2], 'b', -1.65, 0.7, 0.24);
    m.put('arm', 'c', sleeve(2.95, 0.62, 0.12), {
      cut: [box([0, 0, 0], [3, 1.6, 3])],
      m1: band(-1.9, -1.7),
      ink1: 'b',
      print: false,
    });
  }),
  cloak: I('旅人斗篷', ['#5d7a5c', '#e7d8ae', '#8a6a45'], (m) => {
    m.put('body', 'a', torso(0.8, 2.6, 5.2, 0.5), { cut: [opening(0.7, 0.3)] });
    m.put(
      'wing',
      'a',
      {
        f: (x, y, z) => {
          const v = y + 3.5;
          const t = Math.max(0, Math.min(1, (5 - (v + 3.5)) / 6.4));
          const a = Math.atan2(x, -(z - 2.6));
          const r = 3.3 + t * 1.9 + 0.2 * t * Math.cos(a * 9);
          const d = Math.abs(Math.hypot(x, (z - 2.6) * 1.06) - r) - 0.2;
          return Math.max(d, y - 1.6, -5.3 - y, Math.abs(a) - 2.0) * 0.8;
        },
        at: [0, -2, 1],
        r: 7.5,
      },
      { m1: band(-6, -4.95), ink1: 'b', cell: 0.16 },
    );
    m.put('body', GOLD, pin(knob(0.42), 0, 3.55, 1.0), { mat: 'metal', cell: 0.09 });
  }),
  poncho: I('披肩', ['#e6815f', '#fbe7c2', '#5f9aa0'], (m) =>
    m.put(
      'body',
      'a',
      {
        f: (x, y, z) => {
          const t = Math.max(0, Math.min(1, (5 - y) / 3.4));
          return (
            Math.max(
              Math.hypot(x, z * 1.08) - 2.7 - t * 2.4,
              y - 5.2,
              1.7 + Math.abs(Math.atan2(x, z)) * 0.35 - y,
            ) * 0.75
          );
        },
        at: [0, 3.2, 0],
        r: 6,
      },
      {
        mat: 'knit',
        m1: any(band(2.9, 3.2), band(0, 2.35)),
        ink1: 'b',
        m2: band(3.5, 3.7),
        ink2: 'c',
      },
    ),
  ),
} as const satisfies Record<string, Item>;

/* ---------- 腳上 ---------- */
const shoe = (t: number, high: number): Shape => ({
  ...legSolid,
  f: (x, y, z) => Math.max(legSolid.f(x, y, z) - t, y - high, FOOT_Y - 0.02 - y),
  r: legSolid.r + t,
});
const sole =
  (h: number, t = 0.3): Field =>
  (_x, y) =>
    y - FOOT_Y - h + 0 * t;
export const SHOE_LIST = {
  socks: I('短襪', [WHITE, '#f2a0ae', '#f2a0ae'], (m) =>
    m.put('leg', 'a', shoe(0.13, -0.95), { mat: 'knit', m1: band(-1.3, -1.1), ink1: 'b' }),
  ),
  kneesocks: I('長襪', ['#4d4a5c', WHITE, WHITE], (m) =>
    m.put('leg', 'a', shoe(0.13, -0.35), { mat: 'knit', m1: band(-0.75, -0.55), ink1: 'b' }),
  ),
  stripesocks: I('條紋襪', ['#f59db4', WHITE, WHITE], (m) =>
    m.put('leg', 'a', shoe(0.13, -0.35), { mat: 'knit', m1: stripes(0.6, 0.3, 0.1), ink1: 'b' }),
  ),
  sneakers: I('球鞋', ['#f0605c', WHITE, WHITE], (m) =>
    m.put('leg', 'a', shoe(0.24, -0.95), {
      m1: any(
        sole(0.42),
        all(
          (_x, y, z) => 2.45 - z + (y + 1.6) * 0.3,
          (x) => Math.abs(x) - 1.1,
        ),
      ),
      ink1: 'b',
      m2: any(
        ...[0, 1, 2].map(
          (i) => (x: number, y: number, z: number) =>
            Math.max(Math.abs(z - 1.35 - i * 0.42) - 0.1, Math.abs(x) - 0.6, -1.5 - y),
        ),
      ),
      ink2: 'c',
    }),
  ),
  maryjane: I('瑪莉珍鞋', ['#4a3a44', '#33272f', GOLD], (m) => {
    m.put(
      'leg',
      'a',
      {
        ...legSolid,
        f: (x, y, z) =>
          Math.max(
            legSolid.f(x, y, z) - 0.2,
            Math.min(
              y + 1.55 - Math.max(0, z - 1.6) * 0.4,
              Math.max(Math.abs(z - 0.75) - 0.24, y + 0.3),
            ),
          ),
        r: legSolid.r + 0.3,
      },
      { mat: 'leather', m1: sole(0.34), ink1: 'b', print: false },
    );
    m.put('leg', 'c', ball([1.45, -1.15, 0.8], 0.24), { mat: 'metal', cell: 0.08 });
  }),
  loafers: I('皮鞋', ['#7a4f38', '#50321f', GOLD], (m) =>
    m.put(
      'leg',
      'a',
      {
        ...legSolid,
        f: (x, y, z) => Math.max(legSolid.f(x, y, z) - 0.2, y + 1.35 - Math.max(0, z - 0.6) * 0.32),
        r: legSolid.r + 0.3,
      },
      { mat: 'leather', m1: sole(0.36), ink1: 'b', print: false },
    ),
  ),
  boots: I('短靴', ['#8a5a3c', '#5f3c27', '#f0d9b0'], (m) => {
    m.put('leg', 'a', shoe(0.3, -0.6), { mat: 'leather', m1: sole(0.42), ink1: 'b', print: false });
    m.put(
      'leg',
      'c',
      {
        ...legSolid,
        f: (x, y, z) => Math.hypot(Math.max(0, legSolid.f(x, y, z) - 0.2), y + 0.62) * 0.9 - 0.34,
        r: legSolid.r + 0.7,
      },
      { mat: 'fur', print: false },
    );
  }),
  longboots: I('長靴', ['#fdf7f0', '#e2c8b4', GOLD], (m) =>
    m.put('leg', 'a', shoe(0.28, 0.1), {
      mat: 'leather',
      m1: any(sole(0.36), band(-0.22, 1)),
      ink1: 'b',
      print: false,
    }),
  ),
  rainboots: I('雨鞋', ['#ffd34f', '#f0b52e', WHITE], (m) =>
    m.put('leg', 'a', shoe(0.34, -0.35), {
      mat: 'plastic',
      m1: any(sole(0.4), band(-0.75, -0.5)),
      ink1: 'b',
      print: false,
    }),
  ),
  slippers: I('動物拖鞋', ['#fbd0d8', WHITE, '#4a3330'], (m) => {
    m.put(
      'leg',
      'a',
      {
        ...legSolid,
        f: (x, y, z) =>
          Math.max(legSolid.f(x, y, z) - 0.36, Math.min(y + 2.1, Math.max(0.5 - z, y + 0.4))),
        r: legSolid.r + 0.5,
      },
      {
        mat: 'fur',
        print: false,
        m1: oval(0, -1.75, 0.6, 0.42, 2),
        ink1: 'b',
        m2: any(oval(0.75, -1.35, 0.15, 0.17, 2), oval(-0.75, -1.35, 0.15, 0.17, 2)),
        ink2: 'c',
      },
    );
    m.put(
      'leg',
      'a',
      pair(put(egg([0, 0.75, 0], [0.32, 0.9, 0.24]), [0.62, -0.5, 1.75], -14, 0, -10)),
      { mat: 'fur', print: false },
    );
  }),
  geta: I('木屐', ['#a9794e', '#c43f4c', '#8a5f3a'], (m) => {
    m.put('leg', 'a', [box([0, -2.42, 0.7], [1.72, 0.24, 2.45], 0.15)], { print: false });
    m.put(
      'leg',
      'b',
      pair(
        chain(
          [
            [0, -0.95, 2.1],
            [0.9, -0.5, 1.2],
            [1.65, -1.6, 0.2],
          ],
          [0.17, 0.2, 0.17],
        ),
      ),
      { cell: 0.1, print: false },
    );
  }),
  skates: I('溜冰鞋', ['#f7fbff', '#8fb8ec', '#cfd6e0'], (m) => {
    m.put('leg', 'a', shoe(0.26, -0.45), {
      mat: 'leather',
      print: false,
      m1: any(
        ...[0, 1, 2].map(
          (i) => (x: number, y: number, z: number) =>
            Math.max(Math.abs(z - 1.2 - i * 0.42) - 0.1, Math.abs(x) - 0.6, -1.5 - y),
        ),
      ),
      ink1: 'b',
    });
    m.put('leg', 'c', box([0, -2.75, 0.75], [0.14, 0.3, 2.5], 0.1), { mat: 'metal' });
  }),
  ballet: I('芭蕾舞鞋', ['#f9b9c6', '#f28ea5', '#f28ea5'], (m) => {
    m.put(
      'leg',
      'a',
      {
        ...legSolid,
        f: (x, y, z) => Math.max(legSolid.f(x, y, z) - 0.15, y + 1.55 - Math.max(0, z - 1.4) * 0.4),
        r: legSolid.r + 0.3,
      },
      { mat: 'satin', print: false },
    );
    m.put(
      'leg',
      'b',
      {
        ...legSolid,
        f: (x, y, z) =>
          Math.max(
            legSolid.f(x, y, z) - 0.17,
            Math.min(Math.abs(y + 0.95 + x * 0.35) - 0.11, Math.abs(y + 0.95 - x * 0.35) - 0.11),
          ),
        r: legSolid.r + 0.3,
      },
      { mat: 'satin', cell: 0.12, print: false },
    );
  }),
  warmers: I('襪套', ['#f4d9b0', '#d9b078', '#d9b078'], (m) =>
    m.put(
      'leg',
      'a',
      {
        ...legSolid,
        f: (
          (s: Field): Field =>
          (x, y, z) =>
            Math.max((s(x, y, z) - 0.42 - 0.1 * Math.cos(y * 9)) * 0.7, y - 0.05, -1.45 - y)
        )(legSolid.f),
        r: legSolid.r + 0.7,
      },
      { mat: 'knit' },
    ),
  ),
} as const satisfies Record<string, Item>;

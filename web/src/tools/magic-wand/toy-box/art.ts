import type { Gradient, Picture, Shape } from '@/core/vector';
import { num, wrapEstimated } from '@/core/vector';
import { charm, twinkle } from '@/core/vector/charms';
import { heroine } from '@/core/vector/heroine';
import {
  alpha,
  type Bitmap,
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  path,
  polygon,
  radial,
  rect,
  shadow,
  star,
  text,
} from '@/core/vector/kit';
import { type ItemLook, placedItem } from '@/core/vector/magicItems';
import { linesOf, type ToyDoc } from './model';

export const TITLE_FONT = 'Dela Gothic One';
export const ROUND_FONT = 'Huninn';
const CJK = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const FAT = `"${TITLE_FONT}", ${CJK}`;
const ROUND = `"${ROUND_FONT}", ${CJK}`;
export interface Pictures {
  item: Bitmap | null;
  hero: Bitmap | null;
}
/** 正面的左上角在 (X, Y)、大小 FW × FH；盒子右邊多一條側面 */
const [W, H] = [1160, 1540];
const [X, Y, FW, FH] = [80, 150, 940, 1330];
const DEPTH = 64;

/** 整張圖放進一塊範圍（不裁） */
const fitted = (b: Bitmap, x: number, y: number, w: number, h: number): Shape => {
  const k = Math.min(w / b.width, h / b.height);
  return {
    type: 'image',
    source: b.source,
    x: x - (b.width * k) / 2,
    y: y - (b.height * k) / 2,
    w: b.width * k,
    h: b.height * k,
  };
};
const box = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${num(x + r)} ${num(y)}H${num(x + w - r)}Q${num(x + w)} ${num(y)} ${num(x + w)} ${num(y + r)}V${num(y + h - r)}Q${num(x + w)} ${num(y + h)} ${num(x + w - r)} ${num(y + h)}H${num(x + r)}Q${num(x)} ${num(y + h)} ${num(x)} ${num(y + h - r)}V${num(y + r)}Q${num(x)} ${num(y)} ${num(x + r)} ${num(y)}Z`;
/** 粗體字外面兩圈邊 */
const loud = (
  s: string,
  x: number,
  y: number,
  size: number,
  fill: string | Gradient,
  rims: readonly [string, number][],
  extra: Parameters<typeof text>[4] = {},
): Shape[] => [
  ...rims.map(([stroke, width]) =>
    text(s, x, y, size, {
      anchor: 'middle',
      family: FAT,
      fill: stroke,
      stroke,
      width,
      ...extra,
    }),
  ),
  text(s, x, y, size, { anchor: 'middle', family: FAT, fill, ...extra }),
];
const look = (d: ToyDoc): ItemLook => ({ ...d, lit: false });

/** 包裝的外形：盒子（有側面與掛耳）或吊卡 */
function shell(d: ToyDoc, face: Shape[]): Shape[] {
  const dark = mix(d.main, '#2a0f36', 0.42);
  const radius = d.form === 'box' ? 6 : 46;
  const hang = (cy: number): string =>
    `M${X + FW / 2 - 78} ${cy}a16 16 0 0 1 16 -16h40q6 0 9 -8a14 14 0 0 1 26 0q3 8 9 8h40a16 16 0 0 1 0 32h-124a16 16 0 0 1 -16 -16Z`;
  const outline = box(X, Y, FW, FH, radius);
  const frontOf: Shape = { type: 'group', clip: outline, items: face };
  if (d.form === 'card')
    return [
      ...shadow(X, Y, FW, FH, { size: 30, opacity: 0.25, dy: 12, radius: 46 }),
      frontOf,
      path(outline, { stroke: '#ffffff', width: 10 }),
      path(hang(Y + 52), { fill: mix(d.main, '#2a0f36', 0.7) }),
      path(hang(Y + 52), { stroke: alpha('#ffffff', 0.8), width: 5 }),
    ];
  const [r, t] = [X + FW, Y - 34];
  return [
    path(
      polygon([
        [X + 16, Y + FH],
        [r, Y + FH],
        [r + DEPTH, Y + FH - 26],
        [r + DEPTH + 14, Y + FH - 12],
        [r + 8, Y + FH + 20],
        [X + 30, Y + FH + 20],
      ]),
      { fill: alpha('#1c0f28', 0.24) },
    ),
    /* 掛耳 */
    path(box(X + FW / 2 - 170, t - 84, 340, 150, 22), { fill: mix(d.main, '#ffffff', 0.12) }),
    path(hang(t - 34), { fill: mix(d.main, '#2a0f36', 0.75) }),
    /* 頂面與側面 */
    path(
      polygon([
        [X, Y],
        [X + DEPTH, t],
        [r + DEPTH, t],
        [r, Y],
      ]),
      {
        fill: linear(
          0,
          t,
          0,
          Y,
          [0, mix(d.main, '#ffffff', 0.38)],
          [1, mix(d.main, '#ffffff', 0.16)],
        ),
      },
    ),
    path(
      polygon([
        [r, Y],
        [r + DEPTH, t],
        [r + DEPTH, Y + FH - 26],
        [r, Y + FH],
      ]),
      { fill: linear(r, 0, r + DEPTH, 0, [0, dark], [1, mix(dark, '#12061c', 0.35)]) },
    ),
    frontOf,
    path(outline, { stroke: alpha('#ffffff', 0.55), width: 3 }),
  ];
}
/** 放射線、圓點與小圖案的底 */
function backdrop(d: ToyDoc): Shape[] {
  const [cx, cy] = [X + FW * 0.55, Y + FH * 0.55];
  const r = createRandom(`toy-${d.charm}-${d.seed}`);
  const pale = mix(d.main, '#ffffff', 0.55);
  const rays = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2;
    const w = Math.PI / 26;
    const at = (q: number): [number, number] => [cx + Math.cos(q) * 1500, cy + Math.sin(q) * 1500];
    return polygon([[cx, cy], at(a - w / 2), at(a + w / 2)]);
  }).join('');
  return [
    rect(X, Y, FW, FH, {
      fill: radial(
        cx,
        cy,
        980,
        [0, mix(d.main, '#ffffff', 0.45)],
        [0.55, d.main],
        [1, mix(d.main, d.sub, 0.7)],
      ),
    }),
    path(rays, { fill: pale, opacity: 0.4 }),
    ...Array.from({ length: 26 }, () => {
      const [x, y, s] = [r.range(X, X + FW), r.range(Y + 280, Y + FH), r.range(18, 46)];
      return r.next() < 0.5
        ? twinkle(x, y, s * 0.8, '#ffffff', r.range(0.5, 0.95))
        : charm(d.charm, x, y, s, { fill: '#ffffff', opacity: 0.4 }, r.range(-30, 30));
    }),
  ];
}
/** 透明窗：盒子是開窗，吊卡是凸出來的泡殼 */
function display(d: ToyDoc, pics: Pictures, empty: boolean): Shape[] {
  const [x, y, w, h] =
    d.form === 'box' ? [X + 330, Y + 330, 560, 760] : [X + 330, Y + 340, 550, 740];
  const [cx, cy] = [x + w / 2, y + h / 2];
  const r = d.form === 'box' ? 40 : 110;
  const outline = box(x, y, w, h, r);
  const tray = mix(d.sub, '#ffffff', 0.72);
  const stuff: Shape[] = empty
    ? [
        /* 底座的凹痕 */
        path(box(cx - 78, cy - 290, 156, 580, 78), {
          fill: linear(
            0,
            cy - 290,
            0,
            cy + 290,
            [0, mix(tray, '#3b2450', 0.34)],
            [1, mix(tray, '#3b2450', 0.12)],
          ),
        }),
        circle(cx, cy - 190, 132, {
          fill: linear(
            0,
            cy - 320,
            0,
            cy - 60,
            [0, mix(tray, '#3b2450', 0.36)],
            [1, mix(tray, '#3b2450', 0.14)],
          ),
        }),
        ...[-40, 150].flatMap((v) => [
          path(`M${cx - 112} ${cy + v}q-22 -22 -44 4M${cx + 112} ${cy + v}q18 26 46 8`, {
            stroke: '#ffffff',
            width: 7,
            cap: 'round',
          }),
        ]),
      ]
    : d.source === 'image'
      ? pics.item
        ? [fitted(pics.item, cx, cy, w - 60, h - 70)]
        : [
            path(box(x + 60, y + 80, w - 120, h - 160, 30), {
              stroke: mix(d.sub, '#ffffff', 0.35),
              width: 5,
              dash: [14, 14],
            }),
            text('放一張圖', cx, cy, 40, {
              anchor: 'middle',
              family: ROUND,
              fill: mix(d.sub, '#ffffff', 0.2),
            }),
          ]
      : [placedItem(look(d), cx, cy, w - 40, h - 50)];
  return [
    path(outline, { fill: alpha('#2a0f36', 0.35), width: 26, stroke: alpha('#2a0f36', 0.12) }),
    path(outline, { stroke: '#ffffff', width: d.form === 'box' ? 22 : 14 }),
    {
      type: 'group',
      clip: outline,
      items: [
        rect(x, y, w, h, {
          fill: radial(
            cx,
            cy - 60,
            h * 0.7,
            [0, mix(tray, '#ffffff', 0.55)],
            [1, mix(tray, d.sub, 0.22)],
          ),
        }),
        path(outline, { stroke: alpha('#3b2450', 0.18), width: 44 }),
        ...stuff,
        /* 塑膠的反光 */
        path(
          polygon([
            [x + w * 0.62, y],
            [x + w * 0.8, y],
            [x + w * 0.24, y + h],
            [x + w * 0.06, y + h],
          ]),
          {
            fill: '#ffffff',
            opacity: 0.17,
          },
        ),
        path(
          polygon([
            [x + w * 0.86, y],
            [x + w * 0.91, y],
            [x + w * 0.35, y + h],
            [x + w * 0.3, y + h],
          ]),
          {
            fill: '#ffffff',
            opacity: 0.2,
          },
        ),
      ],
    },
    ...(d.form === 'card'
      ? [
          path(box(x + 12, y + 12, w - 24, h - 24, r - 10), {
            stroke: '#ffffff',
            width: 5,
            opacity: 0.75,
          }),
          path(
            `M${x + 40} ${y + r + 40}V${y + r}Q${x + 40} ${y + 40} ${x + r} ${y + 40}H${x + r + 90}`,
            {
              stroke: '#ffffff',
              width: 13,
              cap: 'round',
              opacity: 0.9,
            },
          ),
        ]
      : []),
  ];
}
/** 正面 */
export function frontPicture(d: ToyDoc, pics: Pictures, empty = d.empty): Picture {
  const deep = mix(d.sub, '#2a0f36', 0.4);
  const L = X + 44;
  const R = X + FW - 44;
  const cx = X + FW / 2;
  const top = d.form === 'card' ? 34 : 0;
  const name = d.name.trim() || '？？？';
  const nameSize = fitSize(name, 134, FW - 130);
  const points = linesOf(d.points, 3);
  const face: Shape[] = [
    ...backdrop(d),
    /* 上面的帶子 */
    path(`M${X} ${Y}H${X + FW}V${Y + 226 + top}Q${cx} ${Y + 326 + top} ${X} ${Y + 246 + top}Z`, {
      fill: linear(0, Y, 0, Y + 300, [0, deep], [1, d.sub]),
    }),
    path(`M${X} ${Y + 246 + top}Q${cx} ${Y + 326 + top} ${X + FW} ${Y + 226 + top}`, {
      stroke: '#ffe27a',
      width: 12,
    }),
    ...display(d, pics, empty),
  ];
  if (d.brand.trim()) {
    const size = fitSize(d.brand.trim(), 30, 190);
    face.push(
      rect(L, Y + 30 + top, 220, 50, { fill: '#ffffff', radius: 25 }),
      text(d.brand.trim(), L + 110, Y + 56 + top, size, {
        anchor: 'middle',
        family: ROUND,
        weight: 700,
        fill: deep,
      }),
    );
  }
  if (d.series.trim())
    face.push(
      text(d.series.trim(), R, Y + 56 + top, fitSize(d.series.trim(), 38, FW - 340), {
        anchor: 'end',
        family: ROUND,
        weight: 700,
        fill: '#ffffff',
      }),
    );
  /* 人物站在左邊，蓋住窗的一角 */
  if (d.hero === 'image' && pics.hero) face.push(fitted(pics.hero, X + 205, Y + 890, 440, 720));
  if (d.hero === 'builtin')
    face.push({
      type: 'group',
      x: X + 210,
      y: Y + 872,
      scale: 0.86,
      items: [
        circle(0, 0, 210, { fill: '#ffffff', opacity: 0.28 }),
        ...heroine({
          hair: d.hair,
          hairColor: d.hairColor,
          dress: d.dress,
          main: d.main,
          sub: d.sub,
          charm: d.charm,
          weapon: 'none',
        }),
      ],
    });
  face.push(
    ...loud(name, cx, Y + 176 + top, nameSize, linearName(d, Y + 176 + top, nameSize), [
      [deep, nameSize * 0.24],
      ['#ffffff', nameSize * 0.13],
    ]),
  );
  /* 爆炸框 */
  if (d.burst.trim()) {
    const [bx, by] = [X + 164, Y + 412 + top];
    const lines = wrapEstimated(d.burst.trim(), 44, 180).slice(0, 2);
    const size = Math.min(56, ...lines.map((s) => fitSize(s, 56, 190)));
    face.push(
      path(polygon(star(bx + 6, by + 10, 142, 16, 0.8, -84)), { fill: alpha('#2a0f36', 0.3) }),
      path(polygon(star(bx, by, 142, 16, 0.8, -84)), {
        fill: '#ffe14d',
        stroke: '#e5352f',
        width: 9,
        join: 'round',
      }),
      ...lines.flatMap((s, i) =>
        loud(
          s,
          bx,
          by + (i - (lines.length - 1) / 2) * size * 1.16,
          size,
          '#e5352f',
          [['#ffffff', size * 0.2]],
          { rotate: -7 },
        ),
      ),
    );
  }
  /* 下面的帶子 */
  const base = Y + FH - 200;
  face.push(
    path(`M${X} ${base + 40}Q${cx} ${base - 40} ${X + FW} ${base + 20}V${Y + FH}H${X}Z`, {
      fill: '#ffffff',
    }),
    path(`M${X} ${base + 40}Q${cx} ${base - 40} ${X + FW} ${base + 20}`, {
      stroke: '#ffe27a',
      width: 12,
    }),
  );
  if (d.slogan.trim())
    face.push(
      text(d.slogan.trim(), L, base + 84, fitSize(d.slogan.trim(), 40, FW - 330), {
        family: ROUND,
        weight: 700,
        fill: mix(d.main, '#5a0f3a', lightness(d.main) > 0.6 ? 0.55 : 0.3),
      }),
    );
  const fine = [d.contents.trim() && `內容物：${d.contents.trim()}`].filter(Boolean) as string[];
  fine
    .flatMap((s) => wrapEstimated(s, 21, FW - 330).slice(0, 2))
    .forEach((s, i) => {
      face.push(text(s, L, base + 130 + i * 28, 21, { fill: '#5b4a66' }));
    });
  /* 年齡與電池 */
  if (d.age.trim()) {
    const [ax, ay] = [R - 70, base + 100];
    const s = d.age.trim();
    const cut = s.match(/^(\d+)\s*(.*)$/);
    face.push(circle(ax, ay, 72, { fill: '#ffffff', stroke: '#e5352f', width: 9 }));
    if (cut?.[2])
      face.push(
        text(cut[1]!, ax, ay - 12, 66, { anchor: 'middle', family: FAT, fill: '#e5352f' }),
        text(cut[2], ax, ay + 36, fitSize(cut[2], 25, 100), {
          anchor: 'middle',
          weight: 700,
          family: ROUND,
          fill: '#e5352f',
        }),
      );
    else
      face.push(
        text(s, ax, ay, fitSize(s, 36, 116), {
          anchor: 'middle',
          weight: 700,
          family: ROUND,
          fill: '#e5352f',
        }),
      );
  }
  if (d.note.trim()) {
    const s = d.note.trim();
    face.push(
      rect(R - 280, base + 122, 126, 46, { stroke: '#5b4a66', width: 3, radius: 8 }),
      text(s, R - 217, base + 146, fitSize(s, 24, 110), {
        anchor: 'middle',
        weight: 700,
        family: ROUND,
        fill: '#5b4a66',
      }),
    );
  }
  /* 特色：疊在窗的下緣 */
  points.forEach((s, i) => {
    const wide = 296;
    const px = X + FW - 26 - wide * (points.length - i) - (points.length - 1 - i) * 6;
    face.push(
      rect(px, base - 84, wide, 66, {
        fill: i % 2 ? d.main : d.sub,
        stroke: '#ffffff',
        width: 6,
        radius: 33,
      }),
      text(s, px + wide / 2, base - 50, fitSize(s, 30, wide - 40), {
        anchor: 'middle',
        weight: 700,
        family: ROUND,
        fill: '#ffffff',
      }),
    );
  });
  const out = shell(d, face);
  if (d.price.trim()) out.push(sticker(d.price.trim(), X + FW - 96, Y + 366 + top));
  return { width: W, height: H, items: out };
}
const linearName = (d: ToyDoc, y: number, size: number) =>
  linear(
    0,
    y - size / 2,
    0,
    y + size / 2,
    [0, mix(d.main, '#ffffff', 0.25)],
    [0.5, d.main],
    [1, mix(d.main, '#7a0f4a', 0.35)],
  );
/** 店家貼的價格 */
const sticker = (s: string, x: number, y: number): Shape => ({
  type: 'group',
  x,
  y,
  rotate: 8,
  items: [
    rect(-94, -44, 196, 96, { fill: alpha('#1c0f28', 0.22), radius: 8 }),
    rect(-98, -50, 196, 96, { fill: '#fff6d2', stroke: '#e58a2f', width: 4, radius: 8 }),
    rect(-98, -50, 196, 32, { fill: '#e58a2f', radius: 8 }),
    text('特價', 0, -33, 21, { anchor: 'middle', weight: 700, family: ROUND, fill: '#ffffff' }),
    text(s, 0, 15, fitSize(s, 38, 172), { anchor: 'middle', family: FAT, fill: '#c9341f' }),
  ],
});
/** 條碼的樣子：照品名排出來的，掃不出東西 */
function bars(seed: string, x: number, y: number, w: number, h: number): Shape[] {
  const r = createRandom(`bars-${seed}`);
  let d = '';
  let at = 0;
  while (at < w - 6) {
    const k = r.int(1, 4) * 1.7;
    d += `M${num(x + at)} ${num(y)}h${num(Math.min(k, w - at))}v${num(h)}h${num(-Math.min(k, w - at))}Z`;
    at += k + r.int(1, 3) * 1.9;
  }
  const digits = Array.from({ length: 13 }, () => r.int(0, 9)).join('');
  return [
    rect(x - 18, y - 16, w + 36, h + 52, { fill: '#ffffff', radius: 6 }),
    path(d, { fill: '#1d1626' }),
    text(digits, x + w / 2, y + h + 18, 21, { anchor: 'middle', fill: '#1d1626' }),
  ];
}
/** 背面中間的字：玩法、內容物、注意事項，從 y 往下排；k 是縮小的比例 */
function backText(
  d: ToyDoc,
  pics: Pictures,
  from: number,
  k: number,
): { items: Shape[]; end: number } {
  const ink = '#3b2a48';
  const red = '#e5352f';
  const L = X + 56;
  const wide = FW - 112;
  const items: Shape[] = [];
  let y = from;
  const head = (s: string) => {
    items.push(
      rect(L, y, 200 * k, 50 * k, { fill: d.main, radius: 25 * k }),
      text(s, L + 100 * k, y + 26 * k, 29 * k, {
        anchor: 'middle',
        family: ROUND,
        weight: 700,
        fill: '#ffffff',
      }),
    );
    y += 76 * k;
  };
  const steps = linesOf(d.steps, 4);
  if (steps.length) {
    head('玩法');
    const start = y;
    for (const [i, s] of steps.entries()) {
      const lines = wrapEstimated(s, 32 * k, wide - 385 + 60 * (1 - k)).slice(0, 3);
      items.push(
        circle(L + 30 * k, y + 24 * k, 30 * k, { fill: d.sub }),
        text(String(i + 1), L + 30 * k, y + 25 * k, 34 * k, {
          anchor: 'middle',
          family: FAT,
          fill: '#ffffff',
        }),
        ...lines.map((q, j) =>
          text(q, L + 78 * k, y + (25 + j * 46) * k, 31 * k, {
            fill: ink,
            weight: 700,
            family: ROUND,
          }),
        ),
      );
      y += (56 + lines.length * 46) * k;
    }
    y = Math.max(y, start + 330 * k) + 16 * k;
    /* 右邊放一個道具 */
    const [ix, iy] = [L + wide - 140, start + 130 * k];
    items.push(circle(ix, iy, 176 * k, { fill: '#ffffff' }));
    if (d.source === 'item') items.push(placedItem(look(d), ix, iy, 290 * k, 326 * k));
    else if (pics.item) items.push(fitted(pics.item, ix, iy, 260 * k, 300 * k));
  }
  if (d.contents.trim()) {
    head('內容物');
    for (const s of wrapEstimated(d.contents.trim(), 28 * k, wide - 20).slice(0, 3)) {
      items.push(text(s, L + 12, y + 10 * k, 28 * k, { fill: ink }));
      y += 42 * k;
    }
    y += 26 * k;
  }
  const warns = linesOf(d.warns, 5).flatMap((s) =>
    wrapEstimated(s, 30 * k, wide - 100)
      .slice(0, 2)
      .map((q, j) => ({ q, first: j === 0 })),
  );
  if (warns.length) {
    const h = (98 + warns.length * 52) * k;
    items.push(
      rect(L, y, wide, h, { fill: '#fffdf2', stroke: red, width: 5, radius: 16 }),
      path(
        polygon([
          [L + 46 * k, y + 20 * k],
          [L + 73 * k, y + 66 * k],
          [L + 19 * k, y + 66 * k],
        ]),
        {
          fill: red,
          stroke: red,
          width: 6 * k,
          join: 'round',
        },
      ),
      text('!', L + 46 * k, y + 50 * k, 32 * k, {
        anchor: 'middle',
        weight: 700,
        fill: '#ffffff',
      }),
      text('注意事項', L + 92 * k, y + 45 * k, 32 * k, { family: ROUND, weight: 700, fill: red }),
      ...warns.flatMap((v, i) => {
        const yy = y + (98 + i * 52) * k;
        return [
          ...(v.first ? [circle(L + 38 * k, yy, 5 * k, { fill: red })] : []),
          text(v.q, L + 58 * k, yy, 30 * k, { fill: ink }),
        ];
      }),
    );
    y += h;
  }
  return { items, end: y };
}
/** 背面：玩法、內容物、注意事項 */
export function backPicture(d: ToyDoc, pics: Pictures): Picture {
  const deep = mix(d.sub, '#2a0f36', 0.4);
  const ink = '#3b2a48';
  const L = X + 56;
  const wide = FW - 112;
  const cx = X + FW / 2;
  const top = d.form === 'card' ? 62 : 0;
  const name = d.name.trim() || '？？？';
  const face: Shape[] = [
    rect(X, Y, FW, FH, { fill: mix(d.main, '#ffffff', 0.84) }),
    rect(X, Y, FW, 176 + top, { fill: linear(0, Y, 0, Y + 176, [0, deep], [1, d.sub]) }),
    line(X, Y + 176 + top, X + FW, Y + 176 + top, { stroke: '#ffe27a', width: 10 }),
    text(d.series.trim(), cx, Y + 44 + top, 30, {
      anchor: 'middle',
      family: ROUND,
      weight: 700,
      fill: '#ffffff',
    }),
    ...loud(name, cx, Y + 112 + top, fitSize(name, 78, wide), '#ffffff', [[deep, 14]]),
  ];
  const foot = Y + FH - 150;
  /* 字多的時候整段一起縮，縮到放得下為止 */
  const from = Y + 226 + top;
  const body = [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52]
    .map((k) => backText(d, pics, from, k))
    .find((v, i, all) => v.end <= foot - 34 || i === all.length - 1)!;
  face.push(...body.items);
  face.push(
    ...bars(`${name}${d.brand}`, X + FW - 56 - 262, foot, 244, 74),
    text(d.brand.trim(), L, foot + 20, fitSize(d.brand.trim(), 36, 300), {
      family: ROUND,
      weight: 700,
      fill: deep,
    }),
    text([d.age.trim(), d.note.trim()].filter(Boolean).join('・'), L, foot + 66, 24, { fill: ink }),
  );
  return { width: W, height: H, items: shell(d, face) };
}

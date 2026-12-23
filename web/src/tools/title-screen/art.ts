import {
  drawPicture,
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
} from '@/core/vector';
import {
  type Bitmap,
  circle,
  coverImage,
  createRandom,
  fitSize,
  linear,
  mix,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import { type SceneKind, type SceneTime, scenery } from '@/core/vector/scenery';
import { H, type Look, type TitleDoc, W } from './model';
import { linesOf, S } from './strings';

const mid = { anchor: 'middle' } as const;
const FAMILY: Record<Look, string> = {
  novel: PICTURE_SERIF,
  fantasy: PICTURE_SERIF,
  retro: PICTURE_MONO,
  horror: PICTURE_SERIF,
  future: PICTURE_FONT,
};
const view = (w: number, h: number, scene: SceneKind, time: SceneTime, seed: number | string) =>
  scenery(w, h, {
    scene,
    time,
    seed,
    mist: 45,
    layers: 4,
    light: { x: 0.7, y: 0.26 },
    clouds: 34,
    front: scene !== 'city',
    details: true,
  });
/** 不會動的部分：背景與壓暗 */
export function basePicture(d: TitleDoc, img: Bitmap | null): Picture {
  const dim = d.dim / 100;
  return {
    width: W,
    height: H,
    background: '#000000',
    items: [
      ...(img ? [coverImage(img, 0, 0, W, H)] : view(W, H, d.scene, d.time, d.seed)),
      rect(0, 0, W, H, { fill: '#05060c', opacity: dim }),
      ...(d.look === 'horror' || d.kind === 'ending'
        ? [
            rect(0, 0, W, H, {
              fill: radial(
                W / 2,
                H / 2,
                W * 0.62,
                [0, '#00000000'],
                [0.55, '#00000022'],
                [1, '#000000cc'],
              ),
            }),
          ]
        : []),
      ...(d.kind === 'title' && d.look !== 'retro'
        ? [
            rect(0, 0, W, H, {
              fill: linear(0, 0, 0, H, [0, '#00000055'], [0.35, '#00000000'], [1, '#00000088']),
            }),
          ]
        : []),
    ],
  };
}
/** 飄著的東西：一輪剛好回到原位 */
function airShapes(d: TitleDoc, t: number): Shape[] {
  if (d.air === 'none') return [];
  const r = createRandom(`air-${d.seed}-${d.air}`);
  const n = { dust: 46, snow: 90, petals: 30, embers: 60 }[d.air];
  const phase = t / d.loop;
  const wrap = (v: number, m: number) => ((v % m) + m) % m;
  return Array.from({ length: n }, (): Shape => {
    const [x0, y0] = [r.range(0, W), r.range(0, H)];
    const speed = r.int(1, d.air === 'snow' ? 3 : 2);
    const a = r.range(0, 6.28);
    const size = r.range(0.5, 1);
    const sway = Math.sin(phase * 6.283 * r.int(1, 2) + a);
    const m = 40;
    const up = d.air === 'embers' || d.air === 'dust';
    const dist = d.air === 'dust' ? 0 : phase * speed * (H + m * 2);
    const y = wrap(y0 + (up ? -dist : dist), H + m * 2) - m;
    const x = x0 + sway * (d.air === 'snow' ? 16 : 34);
    const blink = 0.5 + 0.5 * Math.sin(phase * 6.283 * r.int(1, 3) + a * 2);
    if (d.air === 'petals')
      return {
        type: 'group',
        x,
        y,
        rotate: a * 57 + phase * 360 * speed,
        scale: size,
        stretch: 0.45 + 0.5 * Math.abs(sway),
        opacity: 0.85,
        items: [
          path('M0 -13Q12 -6 5 12L0 8L-5 12Q-12 -6 0 -13Z', {
            fill: mix('#f7b8c8', '#ffffff', size - 0.5),
          }),
        ],
      };
    if (d.air === 'snow') return circle(x, y, 1.4 + size * 3, { fill: '#ffffff', opacity: 0.8 });
    if (d.air === 'embers')
      return circle(x, y, 1 + size * 2.6, {
        fill: mix('#ff5a1f', '#ffd27a', blink),
        opacity: 0.35 + blink * 0.6,
      });
    const rr = 5 + size * 11;
    return circle(x, y + sway * 12, rr, {
      fill: radial(x, y + sway * 12, rr, [0, '#fff6d8'], [0.3, '#ffeeb888'], [1, '#ffeeb800']),
      opacity: 0.15 + blink * 0.75,
    });
  });
}
/** 選單前面的箭頭 */
const arrow = (d: TitleDoc, x: number, y: number, s: number, t: number): Shape => {
  const beat = (t / d.loop) * Math.max(1, Math.round(d.loop / 1.2));
  const wave = Math.sin(beat * 6.283);
  const on = d.look === 'retro' ? wave > -0.3 : true;
  return path(
    polygon([
      [x + wave * 3, y - s * 0.36],
      [x + s * 0.56 + wave * 3, y],
      [x + wave * 3, y + s * 0.36],
    ]),
    {
      fill: d.accent,
      opacity: on ? 0.72 + wave * 0.28 : 0,
    },
  );
};
/** 大標題：每種樣子的描邊與光 */
function bigTitle(
  d: TitleDoc,
  x: number,
  y: number,
  size: number,
  max: number,
  t: number,
  anchor: 'start' | 'middle',
): Shape[] {
  const s = fitSize(d.head.trim() || S.name, size, max);
  const h = d.head.trim() || S.name;
  const f = FAMILY[d.look];
  const base = { anchor, weight: 700, family: f } as const;
  const glow = 0.5 + 0.5 * Math.sin((t / d.loop) * 6.283);
  if (d.look === 'fantasy')
    return [
      text(h, x + 3, y + 5, s, { ...base, fill: '#000000', opacity: 0.6 }),
      text(h, x, y, s, {
        ...base,
        fill: mix(d.accent, '#ffffff', 0.25),
        stroke: '#3a2408',
        width: s * 0.13,
      }),
      text(h, x, y - s * 0.02, s, { ...base, fill: mix(d.accent, '#ffffff', 0.35 + glow * 0.3) }),
    ];
  if (d.look === 'retro')
    return [
      text(h, x + s * 0.06, y + s * 0.07, s, {
        ...base,
        fill: '#1a1446',
        stroke: '#1a1446',
        width: s * 0.1,
      }),
      text(h, x, y, s, { ...base, fill: '#ffffff', stroke: '#2b2f8f', width: s * 0.09 }),
      text(h, x, y, s, { ...base, fill: d.accent }),
    ];
  if (d.look === 'horror') {
    const r = createRandom(`shake-${Math.floor((t / d.loop) * 24)}`);
    const j = r.next() < 0.2 ? r.signed() * 7 : 0;
    return [
      text(h, x + j * 1.6, y, s, { ...base, fill: d.accent, opacity: 0.35 }),
      text(h, x - j, y, s * 1.01, {
        ...base,
        fill: mix(d.accent, '#ffffff', 0.05),
        stroke: '#120203',
        width: s * 0.07,
      }),
    ];
  }
  if (d.look === 'future')
    return [
      text(h, x, y, s, {
        ...base,
        fill: d.accent,
        stroke: d.accent,
        width: s * 0.12,
        opacity: 0.12 + glow * 0.16,
      }),
      text(h, x, y, s, { ...base, fill: '#f2fdff' }),
    ];
  return [
    text(h, x + 2, y + 4, s, { ...base, fill: '#000000', opacity: 0.55 }),
    text(h, x, y, s, { ...base, fill: '#fffaf0' }),
  ];
}
/** 框：讀檔的格子、遊戲結束的選單 */
function panel(d: TitleDoc, x: number, y: number, w: number, h: number, on: boolean): Shape[] {
  const c = on ? d.accent : mix(d.accent, '#1a1a22', 0.55);
  switch (d.look) {
    case 'fantasy':
      return [
        rect(x, y, w, h, {
          fill: linear(0, y, 0, y + h, [0, '#1d2440ee'], [1, '#0c1020ee']),
          radius: 8,
        }),
        rect(x, y, w, h, { stroke: c, width: on ? 4 : 2.4, radius: 8 }),
        rect(x + 7, y + 7, w - 14, h - 14, { stroke: c, width: 1, radius: 4, opacity: 0.7 }),
        ...[
          [x, y],
          [x + w, y],
          [x, y + h],
          [x + w, y + h],
        ].map(([a, b]) => path(polygon(star(a!, b!, 10, 4)), { fill: c })),
      ];
    case 'retro':
      return [
        rect(x, y, w, h, { fill: '#10144a' }),
        rect(x + 5, y + 5, w - 10, h - 10, { stroke: on ? d.accent : '#ffffff', width: 5 }),
      ];
    case 'horror':
      return [
        rect(x, y, w, h, { fill: '#080405', opacity: 0.8 }),
        path(`M${x} ${y}H${x + w}M${x} ${y + h}H${x + w}`, { stroke: c, width: on ? 3 : 1.4 }),
      ];
    case 'future':
      return [
        path(
          polygon([
            [x + 18, y],
            [x + w, y],
            [x + w, y + h - 18],
            [x + w - 18, y + h],
            [x, y + h],
            [x, y + 18],
          ]),
          {
            fill: on ? `${d.accent}33` : '#04121caa',
            stroke: c,
            width: on ? 3 : 1.6,
          },
        ),
        rect(x, y + 28, 5, h - 28, { fill: c }),
      ];
    default:
      return [
        rect(x, y, w, h, { fill: '#0d1018', opacity: on ? 0.82 : 0.6, radius: 6 }),
        rect(x, y, w, h, {
          stroke: on ? c : '#ffffff',
          width: on ? 3 : 1,
          radius: 6,
          opacity: on ? 1 : 0.35,
        }),
      ];
  }
}
const soft = (d: TitleDoc) => (d.look === 'retro' ? '#ffffff' : '#e9e6dc');

function titleItems(d: TitleDoc, t: number): Shape[] {
  const list = linesOf(d.list, 8).filter(Boolean);
  const f = FAMILY[d.look];
  /* 視覺小說、未來：標題在左、選單在左下；其他置中 */
  const side = d.look === 'novel' || d.look === 'future';
  const x = side ? 96 : W / 2;
  const anchor = side ? 'start' : 'middle';
  const ty = side ? 200 : 208;
  const size = Math.min(34, 320 / Math.max(1, list.length) / 1.55);
  const lead = size * 1.55;
  const top = side ? H - 100 - list.length * lead : 388 + (260 - list.length * lead) / 2;
  const sub = d.sub.trim();
  const wide = Math.max(...list.map((l) => estimateTextWidth(l, size)), 80);
  return [
    ...(d.look === 'fantasy'
      ? [
          path(`M${W / 2 - 330} 290H${W / 2 - 30}M${W / 2 + 30} 290H${W / 2 + 330}`, {
            stroke: d.accent,
            width: 2.4,
          }),
          path(polygon(star(W / 2, 290, 15, 4)), { fill: d.accent }),
        ]
      : []),
    ...(d.look === 'future'
      ? [rect(96, 264, 420, 3, { fill: d.accent }), rect(96, 264, 90, 8, { fill: d.accent })]
      : []),
    ...bigTitle(d, x, ty, 112, side ? W - 200 : W - 180, t, anchor),
    ...(sub
      ? [
          text(
            sub,
            side ? x + 4 : x,
            ty + (d.look === 'fantasy' ? 116 : 94),
            fitSize(sub, 30, W - 220),
            {
              anchor,
              fill: d.look === 'retro' ? '#ffffff' : mix(d.accent, '#ffffff', 0.45),
              family: f,
            },
          ),
        ]
      : []),
    ...list.flatMap((l, i): Shape[] => {
      const y = top + (i + 0.5) * lead;
      const on = d.pick === i + 1;
      const lx = side ? 130 : W / 2 - wide / 2;
      return [
        ...(on && side && d.look === 'novel'
          ? [
              rect(96, y - lead * 0.46, 400, lead * 0.92, {
                fill: linear(96, 0, 496, 0, [0, `${d.accent}66`], [1, `${d.accent}00`]),
              }),
            ]
          : []),
        ...(on ? [arrow(d, lx - size * 0.95, y, size, t)] : []),
        text(l, lx, y, size, {
          fill: on ? (d.look === 'novel' ? '#ffffff' : d.accent) : soft(d),
          family: f,
          weight: on || d.look === 'retro' ? 700 : 400,
          stroke: d.look === 'future' ? undefined : '#00000066',
          width: 5,
          opacity: on ? 1 : 0.86,
        }),
      ];
    }),
  ];
}
const THUMBS: readonly SceneKind[] = ['sea', 'ruins', 'forest', 'city', 'mountain', 'village'];
function loadItems(d: TitleDoc, t: number, thumbs: readonly (HTMLCanvasElement | null)[]): Shape[] {
  const list = linesOf(d.list, 6);
  const f = FAMILY[d.look];
  const n = Math.max(3, list.length);
  const cols = n > 4 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const gap = 18;
  const top = 138;
  const h = Math.min(132, (H - top - 84 - gap * (rows - 1)) / rows);
  const w = (W - 180 - (cols - 1) * 24) / cols;
  return [
    ...bigTitle(d, 90, 78, 54, 700, t, 'start'),
    ...Array.from({ length: n }, (_, i): Shape[] => {
      const [chapter = '', place = '', time = ''] = (list[i] ?? '')
        .split(/[｜|]/)
        .map((v) => v.trim());
      const x = 90 + (i % cols) * (w + 24);
      const y = top + Math.floor(i / cols) * (h + gap);
      const on = d.pick === i + 1;
      const pic = h - 28;
      const pw = pic * 1.6;
      const full = chapter || place || time;
      const tx = x + (full ? 18 + pw + 24 : 30) + 30;
      const room = x + w - tx - 20;
      const thumb = thumbs[i];
      return [
        ...panel(d, x, y, w, h, on),
        text(String(i + 1).padStart(2, '0'), x + 24, y + 26, 17, {
          ...mid,
          fill: d.accent,
          family: f,
          weight: 700,
        }),
        ...(on ? [arrow(d, x - 26, y + h / 2, 32, t)] : []),
        ...(full
          ? [
              ...(thumb
                ? [
                    {
                      type: 'image',
                      source: thumb,
                      x: x + 44,
                      y: y + 14,
                      w: pw - 18,
                      h: pic,
                    } as Shape,
                  ]
                : []),
              rect(x + 44, y + 14, pw - 18, pic, { stroke: '#ffffff', width: 1.6, opacity: 0.6 }),
              text(chapter, tx, y + h * 0.31, fitSize(chapter, h * 0.25, room), {
                fill: '#ffffff',
                family: f,
                weight: 700,
              }),
              text(place, tx, y + h * 0.66, fitSize(place, h * 0.17, room * 0.62), {
                fill: soft(d),
                family: f,
                opacity: 0.85,
              }),
              text(time, x + w - 22, y + h * 0.66, fitSize(time, h * 0.17, room * 0.36), {
                anchor: 'end',
                fill: d.accent,
                family: PICTURE_MONO,
              }),
            ]
          : [
              text('— 沒有資料 —', x + w / 2, y + h / 2, h * 0.19, {
                ...mid,
                fill: soft(d),
                family: f,
                opacity: 0.45,
              }),
            ]),
      ];
    }).flat(),
  ];
}
function endingItems(d: TitleDoc, t: number): Shape[] {
  const f = FAMILY[d.look];
  const list = linesOf(d.list, 8);
  const size = Math.min(29, 190 / Math.max(1, list.length) / 1.6);
  const bar = 78;
  /* 一行一行浮出來 */
  const show = (i: number) =>
    d.fade ? Math.min(1, Math.max(0, (t / d.loop) * 7 - 1.4 - i * 0.55)) : 1;
  return [
    rect(0, 0, W, bar, { fill: '#000000' }),
    rect(0, H - bar, W, bar, { fill: '#000000' }),
    text(d.sub.trim(), W / 2, 176, fitSize(d.sub.trim(), 34, W - 240), {
      ...mid,
      fill: mix(d.accent, '#ffffff', 0.35),
      family: f,
      opacity: show(0),
    }),
    ...bigTitle(d, W / 2, 272, 96, W - 220, t, 'middle'),
    path(`M${W / 2 - 210} 350H${W / 2 + 210}`, { stroke: d.accent, width: 2, opacity: 0.8 }),
    ...list.map((l, i) =>
      text(l, W / 2, 400 + (i + 0.5) * size * 1.6, fitSize(l, size, W - 220), {
        ...mid,
        fill: '#f6f3ea',
        family: f,
        opacity: show(i + 1),
        stroke: '#00000088',
        width: 4,
      }),
    ),
  ];
}
function overItems(d: TitleDoc, t: number): Shape[] {
  const f = FAMILY[d.look];
  const list = linesOf(d.list, 5).filter(Boolean);
  const size = 30;
  const wide = Math.max(...list.map((l) => estimateTextWidth(l, size)), 100);
  const sub = d.sub.trim();
  return [
    ...bigTitle(d, W / 2, 262, 148, W - 180, t, 'middle'),
    text(sub, W / 2, 384, fitSize(sub, 34, W - 260), { ...mid, fill: soft(d), family: f }),
    ...(list.length
      ? panel(d, W / 2 - wide / 2 - 70, 446, wide + 140, list.length * 52 + 34, false)
      : []),
    ...list.flatMap((l, i): Shape[] => {
      const y = 446 + 17 + (i + 0.5) * 52;
      const on = d.pick === i + 1;
      return [
        ...(on ? [arrow(d, W / 2 - wide / 2 - 34, y, size, t)] : []),
        text(l, W / 2 - wide / 2, y, size, {
          fill: on ? '#ffffff' : soft(d),
          opacity: on ? 1 : 0.6,
          family: f,
          weight: on ? 700 : 400,
        }),
      ];
    }),
  ];
}
/** 讀檔每一格的小圖（畫一次） */
export function makeThumbs(d: TitleDoc): (HTMLCanvasElement | null)[] {
  if (d.kind !== 'load') return [];
  return linesOf(d.list, 6).map((l, i) => {
    if (!l) return null;
    const c = document.createElement('canvas');
    [c.width, c.height] = [320, 214];
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const lost = /[?？■]/.test(l);
    drawPicture(ctx, {
      width: 320,
      height: 214,
      items: [
        ...view(
          320,
          214,
          THUMBS[(i + d.seed) % THUMBS.length]!,
          lost ? 'blood' : d.time,
          `${d.seed}-${i}`,
        ),
        ...(lost
          ? Array.from({ length: 22 }, (_, j) => {
              const r = createRandom(`lost-${d.seed}-${i}-${j}`);
              return rect(r.range(-40, 260), r.range(0, 214), r.range(40, 260), r.range(2, 12), {
                fill: r.next() < 0.5 ? '#000000' : '#c8d0d8',
                opacity: r.range(0.2, 0.7),
              });
            })
          : []),
      ],
    });
    return c;
  });
}
export function titleFrame(
  d: TitleDoc,
  t: number,
  base: CanvasImageSource | null,
  thumbs: readonly (HTMLCanvasElement | null)[] = [],
): Picture {
  const foot = d.foot.trim();
  const items = {
    title: () => titleItems(d, t),
    load: () => loadItems(d, t, thumbs),
    ending: () => endingItems(d, t),
    over: () => overItems(d, t),
  }[d.kind]();
  /* 開頭淡入、最後留一點時間淡出，接回開頭 */
  const at = t / d.loop;
  const black = d.fade ? Math.max(0, 1 - at / 0.16, (at - 0.95) / 0.05) : 0;
  return {
    width: W,
    height: H,
    items: [
      ...(base
        ? [{ type: 'image', source: base, x: 0, y: 0, w: W, h: H } as Shape]
        : basePicture(d, null).items),
      ...airShapes(d, t),
      ...items,
      ...(foot
        ? [
            text(
              foot,
              d.kind === 'load' ? 90 : W / 2,
              H - (d.kind === 'ending' ? 39 : 34),
              fitSize(foot, 19, W - 160),
              {
                anchor: d.kind === 'load' ? 'start' : 'middle',
                fill: '#ffffff',
                opacity: 0.72,
                family: FAMILY[d.look],
              },
            ),
          ]
        : []),
      ...(d.look === 'future'
        ? [
            path(Array.from({ length: 90 }, (_, i) => `M0 ${i * 8}H${W}`).join(''), {
              stroke: d.accent,
              width: 1,
              opacity: 0.07,
            }),
          ]
        : []),
      ...(black > 0 ? [rect(0, 0, W, H, { fill: '#000000', opacity: Math.min(1, black) })] : []),
    ],
  };
}

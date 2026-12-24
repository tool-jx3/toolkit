/** 橫幅、參考線、手機與電腦的預覽、對照圖。座標的說明在 logic.ts */
import { applyFilterToCanvas, makeCanvas } from '@/core/image';
import {
  drawPicture,
  estimateTextWidth,
  type Gradient,
  PICTURE_FONT,
  type Picture,
  type Shape,
} from '@/core/vector';
import { alpha, circle, fitSize, line, linear, path, rect, text } from '@/core/vector/kit';
import { sceneLayers } from '@/core/vector/scenery';
import {
  type Box,
  canvasOf,
  imageBox,
  markBox,
  SAFE,
  SIDE,
  seenOf,
  VIEW,
  type Zone,
  zonesOf,
} from './logic';
import type { BannerDoc } from './model';
import { ZONE_LABEL } from './strings';

/** 橫幅的圖（或範例）與補邊用的模糊小圖 */
export interface Source {
  image: CanvasImageSource;
  width: number;
  height: number;
  soft: CanvasImageSource;
}
type Canvas = HTMLCanvasElement | OffscreenCanvas;
const ctxOf = (c: Canvas) => c.getContext('2d') as CanvasRenderingContext2D;

export function makeSource(image: CanvasImageSource, width: number, height: number): Source {
  const soft = makeCanvas(180, 60);
  const ctx = ctxOf(soft);
  const k = Math.max(180 / width, 60 / height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 90 - (width * k) / 2, 30 - (height * k) / 2, width * k, height * k);
  applyFilterToCanvas(ctx, [{ op: 'blur', radius: 6, mix: 1 }]);
  return { image, width, height, soft };
}

/** 範例：夜晚的港都，標題放在看得到的地方 */
export function sampleArt(): Source {
  const [w, h] = [VIEW.w + SIDE * 2, VIEW.h];
  const pic: Picture = {
    width: w,
    height: h,
    items: [
      ...sceneLayers(w, h, {
        scene: 'city',
        time: 'dusk',
        seed: 11,
        mist: 45,
        layers: 4,
        light: { x: 0.8, y: 0.3 },
        clouds: 40,
        front: false,
        details: true,
      }).flatMap((l) => l.items),
      rect(0, 0, w, h, {
        fill: linear(0, 0, w * 0.8, 0, [0, 'rgba(16,14,34,0.62)'], [1, 'rgba(16,14,34,0)']),
      }),
      text('霧港偵探社', 1410, 590, 210, { anchor: 'middle', weight: 900, fill: '#ffffff' }),
      text('調查紀錄　隨時徵求新的調查員', 1410, 732, 66, {
        anchor: 'middle',
        weight: 700,
        fill: '#ffe2bd',
      }),
      rect(1610, 915, 1140, 130, { fill: 'rgba(16,14,34,0.55)', radius: 65 }),
      text('每週五晚上九點　線上開團', 2180, 981, 76, {
        anchor: 'middle',
        weight: 700,
        fill: '#ffffff',
      }),
    ],
  };
  const canvas = makeCanvas(w, h);
  drawPicture(ctxOf(canvas), pic);
  return makeSource(canvas, w, h);
}

const box = (b: Box, p: Parameters<typeof rect>[4]): Shape => rect(b.x, b.y, b.w, b.h, p);
const boxPath = (b: Box, r = 0): string => {
  const q = Math.min(r, b.w / 2, b.h / 2);
  const [x, y, X, Y] = [b.x, b.y, b.x + b.w, b.y + b.h];
  return q
    ? `M${x + q} ${y}H${X - q}A${q} ${q} 0 0 1 ${X} ${y + q}V${Y - q}A${q} ${q} 0 0 1 ${X - q} ${Y}H${x + q}A${q} ${q} 0 0 1 ${x} ${Y - q}V${y + q}A${q} ${q} 0 0 1 ${x + q} ${y}Z`
    : `M${x} ${y}H${X}V${Y}H${x}Z`;
};

/* ---------- 橫幅 ---------- */

/** 底稿的內容（看得到的範圍的座標） */
function bannerShapes(d: BannerDoc, s: Source): Shape[] {
  const c = canvasOf(d.frame);
  const b = imageBox(s, d.place);
  const items: Shape[] = [box(c, { fill: d.color })];
  if (d.fill === 'blur') items.push({ type: 'image', source: s.soft, ...c });
  if (d.fill === 'mirror')
    for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1]) {
        /* 多蓋 1 px，接縫才不會透出底色 */
        const t = { x: b.x + i * b.w, y: b.y + j * b.h };
        const out = t.x >= c.x + c.w || t.x + b.w <= c.x || t.y >= c.y + c.h || t.y + b.h <= c.y;
        if ((!i && !j) || out) continue;
        items.push({
          type: 'group',
          x: t.x + b.w / 2,
          y: t.y + b.h / 2,
          mirror: i !== 0,
          stretch: j ? -1 : 1,
          items: [
            {
              type: 'image',
              source: s.image,
              x: -b.w / 2 - 1,
              y: -b.h / 2 - 1,
              w: b.w + 2,
              h: b.h + 2,
            },
          ],
        });
      }
  items.push({ type: 'image', source: s.image, ...b });
  return items;
}
export function bannerPicture(d: BannerDoc, s: Source): Picture {
  const c = canvasOf(d.frame);
  return {
    width: c.w,
    height: c.h,
    background: d.color,
    items: [{ type: 'group', x: -c.x, y: -c.y, items: bannerShapes(d, s) }],
  };
}

/* ---------- 參考線 ---------- */

const RED = '#e11d48';
const GREEN = '#059669';
const AMBER = '#b45309';

/** 小標籤：置中，太長就縮小 */
function tag(t: string, x: number, y: number, size: number, color: string, max = 9999): Shape[] {
  const s = fitSize(t, size, max - size);
  const w = estimateTextWidth(t, s) + s * 1.1;
  return [
    rect(x - w / 2, y - s * 0.85, w, s * 1.7, { fill: 'rgba(255,255,255,0.94)', radius: s * 0.35 }),
    text(t, x, y, s, { anchor: 'middle', weight: 700, fill: color }),
  ];
}
const zoneTag = (z: Zone): Shape[] =>
  tag(
    ZONE_LABEL[z.id],
    z.x + z.w / 2,
    z.id === 'avatar' ? z.y + 210 : Math.max(z.y, 0) + (z.h + Math.min(z.y, 0)) / 2,
    54,
    RED,
    z.w,
  );

/** 上傳後看不到的地方：深色加斜線 */
function hiddenShapes(d: BannerDoc): Shape[] {
  const c = canvasOf(d.frame);
  const s = seenOf(d.frame, d.squeezed);
  const right = c.x + c.w;
  const bottom = c.y + c.h;
  const bars: Box[] = [
    { x: c.x, y: c.y, w: s.x - c.x, h: c.h },
    { x: s.x + s.w, y: c.y, w: right - s.x - s.w, h: c.h },
    { x: s.x, y: c.y, w: s.w, h: s.y - c.y },
    { x: s.x, y: s.y + s.h, w: s.w, h: bottom - s.y - s.h },
  ].filter((b) => b.w > 0 && b.h > 0);
  if (!bars.length) return [];
  let hatch = '';
  for (let x = c.x - c.h; x < right; x += 44) hatch += `M${x} ${bottom}L${x + c.h} ${c.y}`;
  return [
    {
      type: 'group',
      clip: bars.map((b) => boxPath(b)).join(''),
      items: [
        box(c, { fill: 'rgba(15,23,42,0.5)' }),
        path(hatch, { stroke: 'rgba(255,255,255,0.45)', width: 5 }),
      ],
    },
    box(s, { stroke: '#ffffff', width: 6 }),
    box(s, { stroke: '#0f172a', width: 2 }),
  ];
}

/** 參考線（底稿的座標）；marks：編輯畫面才有的「重要的地方」 */
export function guideShapes(d: BannerDoc, o: { words: boolean; source?: Source }): Shape[] {
  const c = canvasOf(d.frame);
  const s = seenOf(d.frame, d.squeezed);
  const k = s.w / VIEW.w;
  const zones = zonesOf(d.shape, d.camera);
  const main = SAFE.main;
  const low = SAFE.low;
  const inView: Shape[] = [
    ...zones.map((z) =>
      box(z, { radius: z.r, fill: alpha(RED, 0.3), stroke: alpha(RED, 0.9), width: 4 }),
    ),
    box(main, { stroke: '#ffffff', width: 12 }),
    box(main, { stroke: GREEN, width: 7 }),
    box(low, { stroke: '#ffffff', width: 12 }),
    box(low, { stroke: AMBER, width: 7, dash: [36, 20] }),
    ...(o.words
      ? [
          ...zones.flatMap(zoneTag),
          ...tag('臉、Logo、標題', main.x + main.w / 2, main.y + 6, 50, GREEN),
          ...tag('其他文字', low.x + low.w - 190, low.y + low.h - 4, 50, AMBER),
        ]
      : []),
  ];
  const image = o.source ? imageBox(o.source, d.place) : null;
  return [
    {
      type: 'group',
      x: -c.x,
      y: -c.y,
      items: [
        {
          type: 'group',
          x: s.x,
          y: s.y,
          scale: k,
          clip: boxPath({ x: 0, y: 0, ...VIEW }),
          items: inView,
        },
        ...hiddenShapes(d),
        ...(o.words && d.frame === 'safe'
          ? [-SIDE / 2, VIEW.w + SIDE / 2].map(
              (x): Shape => ({
                type: 'group',
                x,
                y: VIEW.h / 2,
                rotate: -90,
                items: tag('看不到，只放背景', 0, 0, 58, '#0f172a'),
              }),
            )
          : []),
        ...(image
          ? d.marks.flatMap((m) => {
              const b = markBox(m, image);
              return [
                box(b, { stroke: '#ffffff', width: 14, radius: 12 }),
                box(b, { stroke: '#2563eb', width: 8, radius: 12 }),
                ...(m.name
                  ? tag(
                      m.name,
                      b.x + estimateTextWidth(m.name, 46) / 2 + 26,
                      b.y - 26,
                      46,
                      '#1d4ed8',
                    )
                  : []),
              ];
            })
          : []),
      ],
    },
  ];
}
export function guidePicture(d: BannerDoc, words: boolean): Picture {
  const c = canvasOf(d.frame);
  return { width: c.w, height: c.h, items: guideShapes(d, { words }) };
}
/** 編輯畫面：橫幅加參考線 */
export function editPicture(d: BannerDoc, s: Source, guides: boolean): Picture {
  const pic = bannerPicture(d, s);
  return guides
    ? { ...pic, items: [...pic.items, ...guideShapes(d, { words: true, source: s })] }
    : pic;
}

/* ---------- 手機與電腦 ---------- */

/** 個人頁面的示意（不是 X 的畫面截圖，也沒有它的圖示） */
interface Look {
  page: string;
  ink: string;
  soft: string;
  line: string;
  field: string;
}
const lookOf = (dark: boolean): Look =>
  dark
    ? { page: '#000000', ink: '#e7e9ea', soft: '#71767b', line: '#2f3336', field: '#16181c' }
    : { page: '#ffffff', ink: '#0f1419', soft: '#536471', line: '#e3e8ec', field: '#eff3f4' };

export interface Avatar {
  image: CanvasImageSource;
  width: number;
  height: number;
}

/** 上傳之後看得到的橫幅，左上角在 (0, 0)，寬 w */
function seenShapes(d: BannerDoc, s: Source, w: number): Shape {
  const seen = seenOf(d.frame, d.squeezed);
  const k = w / seen.w;
  return {
    type: 'group',
    clip: boxPath({ x: 0, y: 0, w, h: (w * VIEW.h) / VIEW.w }),
    items: [{ type: 'group', x: -seen.x * k, y: -seen.y * k, scale: k, items: bannerShapes(d, s) }],
  };
}

/** 頭像：一圈頁面底色的邊，裡面是圖或簡單的人形 */
function avatarShapes(z: Zone, k: number, page: string, a?: Avatar): Shape[] {
  const outer = { x: z.x * k, y: z.y * k, w: z.w * k, h: z.h * k };
  const pad = outer.w * 0.03;
  const b = { x: outer.x + pad, y: outer.y + pad, w: outer.w - pad * 2, h: outer.h - pad * 2 };
  const clip = boxPath(b, z.r * k - pad);
  const inner: Shape[] = a
    ? (() => {
        const q = Math.max(b.w / a.width, b.h / a.height);
        const [w, h] = [a.width * q, a.height * q];
        return [
          { type: 'image', source: a.image, x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h },
        ];
      })()
    : [
        box(b, { fill: '#f3b562' }),
        circle(b.x + b.w / 2, b.y + b.h * 0.4, b.w * 0.19, { fill: '#3b2f4a' }),
        circle(b.x + b.w / 2, b.y + b.h * 1.02, b.w * 0.37, { fill: '#3b2f4a' }),
      ];
  return [path(boxPath(outer, z.r * k), { fill: page }), { type: 'group', clip, items: inner }];
}

/** 名字、帳號、簡介、分頁（左上角 x, y；字級 u） */
function profile(d: BannerDoc, L: Look, x: number, y: number, w: number, u: number): Shape[] {
  const name = d.name.trim() || '你的名字';
  const handle = `@${d.handle.trim().replace(/^@/, '') || 'your_id'}`;
  const tabs = ['貼文', '回覆', '影音', '喜歡'];
  return [
    text(name, x, y, fitSize(name, u * 1.4, w), { weight: 800, fill: L.ink }),
    text(handle, x, y + u * 1.6, u, { fill: L.soft }),
    text('跑團紀錄與招募', x, y + u * 3.5, u, { fill: L.ink }),
    text('128 正在跟隨　1,024 位跟隨者', x, y + u * 5.3, u * 0.95, { fill: L.soft }),
    ...tabs.map((t, i) =>
      text(t, x + ((i + 0.5) * w) / tabs.length, y + u * 7.7, u, {
        anchor: 'middle',
        weight: i ? 500 : 700,
        fill: i ? L.soft : L.ink,
      }),
    ),
    rect(x + w / 8 - u * 1.1, y + u * 8.7, u * 2.2, u * 0.24, {
      fill: '#1d9bf0',
      radius: u * 0.12,
    }),
  ];
}
const follow = (L: Look, right: number, y: number, u: number): Shape[] => [
  rect(right - u * 5.2, y, u * 5.2, u * 2.3, { fill: L.ink, radius: u * 1.15 }),
  text('跟隨', right - u * 2.6, y + u * 1.17, u, { anchor: 'middle', weight: 700, fill: L.page }),
];

const glyphs = {
  back: (x: number, y: number, r: number): Shape[] => [
    path(
      `M${x + r} ${y}H${x - r}M${x - r * 0.2} ${y - r * 0.8}L${x - r} ${y}L${x - r * 0.2} ${y + r * 0.8}`,
      {
        stroke: '#ffffff',
        width: r * 0.24,
        cap: 'round',
        join: 'round',
      },
    ),
  ],
  search: (x: number, y: number, r: number): Shape[] => [
    circle(x - r * 0.15, y - r * 0.15, r * 0.7, { stroke: '#ffffff', width: r * 0.24 }),
    line(x + r * 0.4, y + r * 0.4, x + r, y + r, {
      stroke: '#ffffff',
      width: r * 0.24,
      cap: 'round',
    }),
  ],
  share: (x: number, y: number, r: number): Shape[] => [
    path(
      `M${x} ${y + r * 0.35}V${y - r}M${x - r * 0.55} ${y - r * 0.45}L${x} ${y - r}L${x + r * 0.55} ${y - r * 0.45}M${x - r} ${y + r * 0.2}V${y + r}H${x + r}V${y + r * 0.2}`,
      { stroke: '#ffffff', width: r * 0.24, cap: 'round', join: 'round' },
    ),
  ],
  more: (x: number, y: number, r: number): Shape[] =>
    [-0.8, 0, 0.8].map((i) => circle(x + i * r, y, r * 0.2, { fill: '#ffffff' })),
};

export const PHONE = { w: 1200, h: 1080 } as const;
/** 手機 App 的示意，橫幅滿版寬 */
export function phonePicture(d: BannerDoc, s: Source, avatar?: Avatar): Picture {
  const L = lookOf(d.dark);
  const k = PHONE.w / VIEW.w;
  const zones = zonesOf(d.shape, d.camera);
  const of = (id: Zone['id']) => zones.find((z) => z.id === id)!;
  const camera = zones.find((z) => z.id === 'camera');
  const back = of('back');
  const menu = of('menu');
  const mid = back.y + back.h / 2;
  const shade = 'rgba(15,20,25,0.55)';
  const bars = [2180, 2222, 2264, 2306].map((x, i) =>
    rect(x, 299 - (48 + i * 18), 26, 48 + i * 18, { fill: '#ffffff', radius: 10 }),
  );
  const H = VIEW.h * k;
  const wifi = (r: number) =>
    `M${2464 - r * 0.72} ${290 - r * 0.72}A${r} ${r} 0 0 1 ${2464 + r * 0.72} ${290 - r * 0.72}`;
  const u = 39;
  return {
    width: PHONE.w,
    height: PHONE.h,
    items: [
      {
        type: 'group',
        clip: boxPath({ x: 0, y: 0, w: PHONE.w, h: PHONE.h + 200 }, 150),
        items: [
          rect(0, 0, PHONE.w, PHONE.h, { fill: L.page }),
          seenShapes(d, s, PHONE.w),
          {
            type: 'group',
            scale: k,
            items: [
              text('9:41', 498, 241, 128, { anchor: 'middle', weight: 700, fill: '#ffffff' }),
              ...bars,
              path(wifi(94) + wifi(58), { stroke: '#ffffff', width: 24, cap: 'round' }),
              circle(2464, 280, 18, { fill: '#ffffff' }),
              rect(2596, 192, 196, 101, { fill: '#ffffff', radius: 34 }),
              rect(2799, 222, 14, 40, { fill: '#ffffff', radius: 7 }),
              ...(camera ? [box(camera, { fill: '#000000', radius: camera.r })] : []),
              box(back, { fill: shade, radius: back.r }),
              box(menu, { fill: shade, radius: menu.r }),
              ...glyphs.back(back.x + back.w / 2, mid, 66),
              ...glyphs.search(menu.x + menu.w * 0.2, mid, 62),
              ...glyphs.share(menu.x + menu.w * 0.5, mid, 62),
              ...glyphs.more(menu.x + menu.w * 0.8, mid, 66),
            ],
          },
          ...avatarShapes(of('avatar'), k, L.page, avatar),
          ...follow(L, PHONE.w - 40, H + 28, u),
          ...profile(d, L, 44, H + 196, PHONE.w - 88, u),
          line(0, PHONE.h - 54, PHONE.w, PHONE.h - 54, { stroke: L.line, width: 3 }),
        ],
      },
      path(boxPath({ x: 3, y: 3, w: PHONE.w - 6, h: PHONE.h + 200 }, 147), {
        stroke: d.dark ? '#3a3f45' : '#c4ccd3',
        width: 6,
      }),
    ],
  };
}

export const WEB = { w: 1600, h: 860, x: 330, y: 84, col: 820 } as const;
/** 電腦網頁的示意：中間一欄放橫幅，只有頭像會蓋到 */
export function webPicture(d: BannerDoc, s: Source, avatar?: Avatar): Picture {
  const L = lookOf(d.dark);
  const k = WEB.col / VIEW.w;
  const H = VIEW.h * k;
  const z = zonesOf(d.shape, 'none').find((v) => v.id === 'avatar')!;
  const u = 21;
  const right = WEB.x + WEB.col;
  const name = d.name.trim() || '你的名字';
  return {
    width: WEB.w,
    height: WEB.h,
    background: L.page,
    items: [
      ...[0, 1, 2, 3, 4, 5].flatMap((i) => [
        circle(72, 60 + i * 78, 17, { fill: L.field }),
        rect(108, 48 + i * 78, 90 + ((i * 37) % 60), 24, { fill: L.field, radius: 12 }),
      ]),
      rect(right + 40, 24, 350, 52, { fill: L.field, radius: 26 }),
      rect(right + 40, 110, 350, 260, { fill: L.field, radius: 22 }),
      rect(right + 40, 400, 350, 320, { fill: L.field, radius: 22 }),
      line(WEB.x, 0, WEB.x, WEB.h, { stroke: L.line, width: 2 }),
      line(right, 0, right, WEB.h, { stroke: L.line, width: 2 }),
      path(`M${WEB.x + 50} 42H${WEB.x + 26}M${WEB.x + 36} 32L${WEB.x + 26} 42L${WEB.x + 36} 52`, {
        stroke: L.ink,
        width: 3,
        cap: 'round',
        join: 'round',
      }),
      text(name, WEB.x + 90, 30, fitSize(name, 26, WEB.col - 130), { weight: 800, fill: L.ink }),
      text('365 則貼文', WEB.x + 90, 60, 17, { fill: L.soft }),
      {
        type: 'group',
        x: WEB.x,
        y: WEB.y,
        items: [
          seenShapes(d, s, WEB.col),
          ...avatarShapes(z, k, L.page, avatar),
          ...follow(L, WEB.col - 22, H + 16, u),
          ...profile(d, L, 24, H + 122, WEB.col - 48, u),
        ],
      },
      line(WEB.x, WEB.h - 128, right, WEB.h - 128, { stroke: L.line, width: 2 }),
    ],
  };
}

/** 對照圖：手機、電腦、底稿加參考線放在同一張，給委託人或設計師看 */
export function comparePicture(d: BannerDoc, s: Source, avatar?: Avatar): Picture {
  const W = 2400;
  const phone = phonePicture(d, s, avatar);
  const web = webPicture(d, s, avatar);
  const edit = editPicture({ ...d, marks: [] }, s, true);
  const head: Gradient | string = '#0f172a';
  const label = (t: string, x: number, y: number) =>
    text(t, x, y, 44, { weight: 700, fill: head, family: PICTURE_FONT });
  const kp = 900 / phone.width;
  const kw = 1300 / web.width;
  const top = 150;
  const mid = top + phone.height * kp;
  const ke = 2280 / edit.width;
  const place = (p: Picture, x: number, y: number, scale: number): Shape => ({
    type: 'group',
    x,
    y,
    scale,
    clip: boxPath({ x: 0, y: 0, w: p.width, h: p.height }),
    items: [
      ...(p.background ? [rect(0, 0, p.width, p.height, { fill: p.background })] : []),
      ...p.items,
    ],
  });
  return {
    width: W,
    height: Math.round(mid + 160 + edit.height * ke + 60),
    background: '#eef1f5',
    items: [
      label('手機', 60, 90),
      place(phone, 60, top, kp),
      label('電腦', 1040, 90),
      place(web, 1040, top, kw),
      label(`上傳的圖　${edit.width} × ${edit.height}`, 60, mid + 90),
      place(edit, 60, mid + 150, ke),
    ],
  };
}

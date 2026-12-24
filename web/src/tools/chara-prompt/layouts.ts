/** 設定圖的其他版型（規格 3.6）：經典設定表、攝影棚四格、白底並排，和參考圖的拼圖。純資料，Node 也能產生。 */
import type { Gradient, Picture, Shape } from '@/core/vector';
import { lightness, mix } from '@/core/vector/kit';
import type { MoodId } from './figure/head';
import type { Chara, Sheet } from './model';
import { itemsOf } from './pieces';
import { profileOf } from './prompt';
import { type Given, REF_ZH } from './refs';
import {
  type Box,
  clipTo,
  FACING_ZH,
  FACINGS,
  fitted,
  headIn,
  headTop,
  lineUp,
  sheetPicture,
  standing,
  text,
  turned,
  zoomIn,
} from './sheet';
import { swatchesOf } from './swatches';

const box = (q: Box): string => `M${q.x} ${q.y}h${q.w}v${q.h}h${-q.w}Z`;
/** 設定表上的六種表情（目前的表情排第一個） */
const FACES: readonly (readonly [MoodId, string])[] = [
  ['smile', '微笑'],
  ['angry', '生氣'],
  ['sad', '難過'],
  ['surprised', '驚訝'],
  ['shy', '害羞'],
  ['calm', '平靜'],
];

/* ---------- 經典設定表 4:3 ---------- */

function classic(c: Chara, s: Sheet): Picture {
  const [W, H, M] = [1600, 1200, 48];
  const ink = lightness(s.paper) < 0.45 ? '#f6f2ea' : '#2b2622';
  const soft = mix(ink, s.paper, 0.45);
  const line = mix(ink, s.paper, 0.78);
  const card = mix(s.paper, '#ffffff', 0.55);
  const items: Shape[] = [];
  const heading = (label: string, x: number, y: number) =>
    items.push(
      { type: 'rect', x, y, w: 7, h: 22, fill: s.accent },
      text(x + 18, y + 11, label, 21, ink, { weight: 700 }),
    );

  /* 左：名字、個人資料、配色 */
  const left: Box = { x: M, y: M, w: 370, h: H - M * 2 };
  items.push(
    fitted(left.x, M + 30, c.name.trim() || '角色設定表', 50, left.w, ink, { weight: 700 }),
    { type: 'rect', x: left.x, y: M + 66, w: 96, h: 6, fill: s.accent },
  );
  const swatches = s.colors ? swatchesOf(c).slice(0, 12) : [];
  const chipH = 72;
  const chips = swatches.length ? Math.ceil(swatches.length / 4) * chipH + 36 : 0;
  const rows = profileOf(c);
  const top = M + 100;
  const step = Math.min(58, (left.h - 100 - chips - 24) / Math.max(1, rows.length));
  rows.forEach(([k, v], i) => {
    const y = top + step * i;
    items.push(
      fitted(left.x, y + step / 2, k, 20, 88, soft, { weight: 600 }),
      ...longText(v, left.x + 100, y + step / 2, left.w - 100, 22, ink),
      { type: 'rect', x: left.x, y: y + step - 1, w: left.w, h: 1.6, fill: line },
    );
  });
  if (swatches.length) {
    const y = left.y + left.h - chips;
    heading('配色', left.x, y);
    const w = left.w / 4;
    swatches.forEach((v, i) => {
      const x = left.x + (i % 4) * w;
      const cy = y + 36 + Math.floor(i / 4) * chipH;
      items.push(
        {
          type: 'rect',
          x,
          y: cy,
          w: w - 10,
          h: 34,
          radius: 6,
          fill: v.hex,
          stroke: line,
          width: 1.6,
        },
        fitted(x + 1, cy + 48, v.name, 15, w - 12, ink, { weight: 600 }),
      );
    });
  }

  /* 中：全身 */
  const facings = FACINGS.filter((v) => s.side || v !== 'side');
  const people = facings.map((v) => standing(turned(c, v)));
  const mid: Box = { x: left.x + left.w + 30, y: M, w: s.side ? 680 : 600, h: H - M * 2 };
  items.push(
    ...lineUp(people, mid, {
      shadow: mix(s.paper, ink, 0.12),
      labels: facings.map((v) => FACING_ZH[v]),
      ink: soft,
    }),
  );

  /* 右：頭的角度、表情、細節 */
  const x = mid.x + mid.w + 30;
  const right: Box = { x, y: M, w: W - M - x, h: H - M * 2 };
  const cell = (q: Box, draw: Shape[], label: string) =>
    items.push(
      { type: 'rect', ...q, radius: 9, fill: card, stroke: line, width: 1.6 },
      ...draw,
      text(q.x + q.w / 2, q.y + q.h - 13, label, 15, soft, { anchor: 'middle' }),
    );
  const inner = (q: Box): Box => ({ x: q.x + 6, y: q.y + 8, w: q.w - 12, h: q.h - 34 });
  const three = (n: number, row: number, y: number, h: number): Box => {
    const w = (right.w - 20) / 3;
    return { x: right.x + (w + 10) * n, y: y + (h + 10) * row, w, h };
  };
  heading('頭部', right.x, right.y);
  const heads = FACINGS.map((v) => standing(turned(c, v)));
  FACINGS.forEach((v, i) => {
    const q = three(i, 0, right.y + 34, 196);
    cell(q, headIn(heads[i]!, inner(q), headTop(heads)), FACING_ZH[v]);
  });
  const faceY = right.y + 34 + 196 + 26;
  heading('表情', right.x, faceY);
  FACES.forEach(([mood, label], i) => {
    const q = three(i % 3, Math.floor(i / 3), faceY + 34, 186);
    cell(
      q,
      headIn(
        standing(turned({ ...c, mood }, 'front')),
        inner(q),
        Math.max(-78, headTop(heads)),
        172,
        150,
      ),
      label,
    );
  });
  const partY = faceY + 34 + 186 * 2 + 10 + 26;
  const zooms = itemsOf(c).flatMap((it) =>
    it.zooms.map((z) => ({
      shapes: it.views[0]!.shapes,
      z: { ...z, label: `${it.zh}・${z.label}` },
    })),
  );
  if (zooms.length) {
    heading('細節', right.x, partY);
    const room: Box = {
      x: right.x,
      y: partY + 34,
      w: right.w,
      h: right.y + right.h - partY - 34,
    };
    const list = zooms.slice(0, 6);
    const cols = 3;
    const lines = Math.max(1, Math.ceil(list.length / cols));
    const r = Math.min(room.w / cols / 2 - 8, room.h / lines / 2 - 14);
    list.forEach(({ shapes, z }, i) => {
      items.push(
        ...zoomIn(
          shapes,
          z,
          {
            x: room.x + (room.w / cols) * ((i % cols) + 0.5),
            y: room.y + (room.h / lines) * Math.floor(i / cols) + r + 2,
            r,
          },
          { soft, card },
          14,
        ),
      );
    });
  }
  return { width: W, height: H, background: s.paper, items };
}
/** 太長的內容分兩行 */
function longText(v: string, x: number, y: number, w: number, size: number, ink: string): Shape[] {
  const wide = [...v].reduce((n, ch) => n + (ch.charCodeAt(0) < 256 ? 0.55 : 1), 0) * size;
  if (wide <= w * 1.25) return [fitted(x, y, v, size, w, ink)];
  const list = [...v];
  const at = Math.ceil(list.length / 2);
  return [
    fitted(x, y - size * 0.45, list.slice(0, at).join(''), size * 0.8, w, ink),
    fitted(x, y + size * 0.5, list.slice(at).join(''), size * 0.8, w, ink),
  ];
}

/* ---------- 攝影棚四格 3:2 ---------- */

function studio(c: Chara): Picture {
  const [W, H, G] = [1800, 1200, 8];
  const close = 660;
  const w = (W - close - G * 3) / 3;
  const people = FACINGS.map((v) => standing(turned(c, v)));
  const panels: Box[] = [
    { x: 0, y: 0, w: close, h: H },
    ...FACINGS.map((_, i) => ({ x: close + G + (w + G) * i, y: 0, w, h: H })),
  ];
  const back = (q: Box): Shape[] => {
    const wall: Gradient = {
      kind: 'radial',
      x: q.x + q.w / 2,
      y: H * 0.38,
      r: H * 0.75,
      stops: [
        [0, '#e6e8ea'],
        [1, '#b4b8bd'],
      ],
    };
    return [{ type: 'rect', x: q.x, y: q.y, w: q.w, h: q.h, fill: wall }];
  };
  const face = panels[0]!;
  const top = headTop([people[0]!]) - 34;
  const scale = Math.max(H / (345 - top), 0);
  /* 三格用一樣的倍率 */
  const k = Math.min(
    ...people.map((p) => (w - 30) / (Math.max(p.left, p.right) * 2)),
    (H - 110) / (985 - Math.min(...people.map((p) => p.top))),
  );
  const footing = H - 64;
  return {
    width: W,
    height: H,
    background: '#ffffff',
    items: [
      ...panels.flatMap(back),
      clipTo(box(face), [
        {
          type: 'group',
          x: face.w / 2,
          y: -top * scale,
          scale,
          items: people[0]!.shapes,
        },
      ]),
      ...people.flatMap((p, i): Shape[] => {
        const q = panels[i + 1]!;
        const cx = q.x + q.w / 2;
        const a = Math.min(q.w / 2 - 8, ((p.left + p.right) / 2) * k);
        return [
          {
            type: 'path',
            d: `M${cx - a} ${footing}A${a} ${18} 0 1 0 ${cx + a} ${footing}A${a} ${18} 0 1 0 ${cx - a} ${footing}Z`,
            fill: '#8d9298',
            opacity: 0.45,
          },
          { type: 'group', x: cx, y: footing - 985 * k + 3, scale: k, items: p.shapes },
        ];
      }),
    ],
  };
}

/* ---------- 白底並排 16:9 ---------- */

function lineup(c: Chara): Picture {
  const [W, H] = [1920, 1080];
  const people = FACINGS.map((v) => standing(turned(c, v)));
  const side: Box = { x: 1430, y: 30, w: 440, h: H - 60 };
  const h = side.h / 3;
  return {
    width: W,
    height: H,
    background: '#ffffff',
    items: [
      ...lineUp(people, { x: 40, y: 20, w: 1360, h: H - 30 }, { gap: 40 }),
      ...people.flatMap((p, i) =>
        headIn(p, { x: side.x, y: side.y + h * i, w: side.w, h: h - 18 }, headTop(people)),
      ),
    ],
  };
}

/** 設定圖：照選的版型 */
export function cardPicture(
  c: Chara,
  s: Sheet,
  pose: { image: CanvasImageSource; name: string } | null = null,
): Picture {
  switch (s.layout) {
    case 'classic':
      return classic(c, s);
    case 'studio':
      return studio(c);
    case 'lineup':
      return lineup(c);
    default:
      return sheetPicture(c, s, pose);
  }
}

/* ---------- 參考圖拼成一張（規格 3.9） ---------- */

/** 一張參考圖的內容：點陣圖或這一頁畫的圖；null＝還沒讀好 */
export type Tile =
  | { image: CanvasImageSource; width: number; height: number }
  | { picture: Picture }
  | null;
export function boardPicture(list: readonly { given: Given; tile: Tile }[]): Picture {
  const n = Math.max(1, list.length);
  const cols = n === 1 ? 1 : n <= 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const [cw, ch, gap] = [cols === 1 ? 1000 : 760, 800, 20];
  const items = list.flatMap(({ given, tile }, i): Shape[] => {
    const q: Box = {
      x: gap + (cw + gap) * (i % cols),
      y: gap + (ch + gap) * Math.floor(i / cols),
      w: cw,
      h: ch,
    };
    const size = tile ? ('picture' in tile ? tile.picture : tile) : { width: 1, height: 1 };
    const room = { x: q.x + 14, y: q.y + 76, w: q.w - 28, h: q.h - 90 };
    const k = Math.min(room.w / size.width, room.h / size.height);
    const at = {
      x: room.x + (room.w - size.width * k) / 2,
      y: room.y + (room.h - size.height * k) / 2,
      w: size.width * k,
      h: size.height * k,
    };
    return [
      { type: 'rect', ...q, radius: 14, fill: '#ffffff', stroke: '#c9ced6', width: 2 },
      ...(tile
        ? 'picture' in tile
          ? [
              { type: 'rect', ...at, fill: tile.picture.background ?? '#ffffff' } as const,
              { type: 'group', x: at.x, y: at.y, scale: k, items: tile.picture.items } as const,
            ]
          : [{ type: 'image', source: tile.image, ...at } as const]
        : [text(q.x + q.w / 2, q.y + q.h / 2, '讀取中…', 28, '#8a8f98', { anchor: 'middle' })]),
      { type: 'circle', x: q.x + 40, y: q.y + 40, r: 26, fill: '#1f2937' },
      text(q.x + 40, q.y + 41, String(i + 1), 30, '#ffffff', { anchor: 'middle', weight: 700 }),
      text(q.x + 80, q.y + 41, REF_ZH[given.kind], 30, '#1f2937', { weight: 700 }),
    ];
  });
  if (!list.length)
    items.push(
      text(cw / 2 + gap, ch / 2, '還沒有挑參考圖', 40, '#6b7280', {
        anchor: 'middle',
        weight: 600,
      }),
      text(cw / 2 + gap, ch / 2 + 56, '到「參考」分頁放圖、點一下挑起來', 28, '#8a8f98', {
        anchor: 'middle',
      }),
    );
  return {
    width: gap + (cw + gap) * cols,
    height: gap + (ch + gap) * rows,
    background: '#eef0f3',
    items,
  };
}

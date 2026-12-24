/** 角色設定圖（規格 3.6）：正面、背面、每一件衣服和配件、配色。純資料，Node 也能產生。 */
import type { Picture, Shape } from '@/core/vector';
import { shapeBounds } from '@/core/vector/bounds';
import { lightness, mix } from '@/core/vector/kit';
import { AGE, BUILD, SEX } from './catalog';
import { EYE_TINTS, HAIR_TINTS, nearest, SKINS, TINTS } from './colors';
import { GARMENT_BY_ID, SLOTS } from './figure/clothes';
import { EXTRA_BY_ID } from './figure/extras';
import { figure, frameFor, penOf } from './figure/figure';
import { HAIR_BY_ID, RACE_BY_ID } from './figure/head';
import { type Chara, personOf, type Sheet } from './model';

/** 畫在臉上、分開畫看不懂的 */
const ON_SKIN = new Set([
  'mole',
  'freckles',
  'scar',
  'bandage',
  'head-bandage',
  'stubble',
  'mustache',
  'goatee',
  'beard',
  'face-paint',
  'wrist-bandage',
  'backpack-straps',
]);

export interface Item {
  id: string;
  zh: string;
  en: string;
  shapes: Shape[];
}
const plain = (s: string) => s.replace(/（.*?）/gu, '');
/** 分開畫的每一件（正面） */
export function itemsOf(c: Chara): Item[] {
  const f = frameFor(personOf(c));
  const wear = SLOTS.flatMap((slot): Item[] => {
    const w = c.wear[slot];
    const g = w && GARMENT_BY_ID.get(w.id);
    if (!w || !g) return [];
    const d = g.draw(penOf(f, w, false));
    return [
      {
        id: g.id,
        zh: plain(g.zh),
        en: g.en,
        shapes: [...(d.back ?? []), ...(d.arms ?? []), ...d.items],
      },
    ];
  });
  const extras = c.extras.flatMap((e): Item[] => {
    const x = EXTRA_BY_ID.get(e.id);
    if (!x || ON_SKIN.has(e.id)) return [];
    /* 背在後面的，從背面看才完整 */
    const all = x.draw(penOf(f, e, x.z === 'back'));
    /* 手上的一對畫一隻就好，不然中間空一大塊 */
    const shapes = x.group === 'hand' ? all.filter((v) => v.type !== 'group' || !v.mirror) : all;
    return shapes.length ? [{ id: x.id, zh: x.zh, en: x.en, shapes }] : [];
  });
  return [...wear, ...extras];
}

/** 放進框裡（置中，不放大超過 max 倍） */
export function fitInto(
  shapes: readonly Shape[],
  x: number,
  y: number,
  w: number,
  h: number,
  max = 3,
): Shape {
  const b = shapeBounds(shapes) ?? { x: 0, y: 0, w: 1, h: 1 };
  const k = Math.min(max, w / Math.max(1, b.w), h / Math.max(1, b.h));
  return {
    type: 'group',
    x: x + w / 2 - (b.x + b.w / 2) * k,
    y: y + h / 2 - (b.y + b.h / 2) * k,
    scale: k,
    items: shapes,
  };
}
const text = (
  x: number,
  y: number,
  t: string,
  size: number,
  fill: string,
  more: Partial<Extract<Shape, { type: 'text' }>> = {},
): Shape => ({ type: 'text', x, y, text: t, size, fill, ...more });
/** 太長的字縮小（寬估計：中文一格、英文半格） */
const widthOf = (t: string, size: number) =>
  [...t].reduce((n, ch) => n + (ch.charCodeAt(0) < 256 ? 0.55 : 1), 0) * size;
const fitted = (
  x: number,
  y: number,
  t: string,
  size: number,
  room: number,
  fill: string,
  more: Parameters<typeof text>[5] = {},
): Shape =>
  text(
    x,
    y,
    t,
    Math.max(8, Math.min(size, (size * room) / Math.max(1, widthOf(t, size)))),
    fill,
    more,
  );

export interface Swatch {
  name: string;
  label: string;
  hex: string;
}
export function swatchesOf(c: Chara): Swatch[] {
  const list: Swatch[] = [
    { name: '皮膚', label: nearest(SKINS, c.skin).zh.replace(/的皮膚$/u, ''), hex: c.skin },
  ];
  if (c.hair !== 'bald')
    list.push({ name: '頭髮', label: nearest(HAIR_TINTS, c.hairColor).zh, hex: c.hairColor });
  if (c.hairTip)
    list.push({ name: '髮尾', label: nearest(HAIR_TINTS, c.hairTip).zh, hex: c.hairTip });
  list.push({ name: c.eye2 ? '右眼' : '眼睛', label: nearest(EYE_TINTS, c.eye).zh, hex: c.eye });
  if (c.eye2) list.push({ name: '左眼', label: nearest(EYE_TINTS, c.eye2).zh, hex: c.eye2 });
  const seen = new Set<string>();
  const add = (name: string, hex: string) => {
    if (seen.has(hex)) return;
    seen.add(hex);
    list.push({ name, label: nearest(TINTS, hex).zh, hex });
  };
  for (const slot of SLOTS) {
    const w = c.wear[slot];
    if (w) add(plain(GARMENT_BY_ID.get(w.id)!.zh), w.c);
  }
  for (const e of c.extras) if (!ON_SKIN.has(e.id)) add(EXTRA_BY_ID.get(e.id)!.zh, e.c);
  return list.slice(0, 12);
}

/** 一個人站在格子裡：頭頂到腳底固定，帽子、翅膀可以超出 */
export const stand = (c: Chara, rear: boolean, x: number, y: number, h: number): Shape => ({
  type: 'group',
  x,
  y,
  scale: h / 985,
  items: figure(personOf(c), rear),
});

/** 單獨一個角度：背景透明或素色 */
export function viewPicture(c: Chara, rear: boolean, background?: string): Picture {
  return { width: 820, height: 1240, background, items: [stand(c, rear, 410, 150, 1040)] };
}

export function sheetPicture(
  c: Chara,
  s: Sheet,
  pose: { image: CanvasImageSource; name: string } | null = null,
): Picture {
  const [W, H] = s.tall ? [1240, 1754] : [1754, 1240];
  const ink = lightness(s.paper) < 0.45 ? '#f6f2ea' : '#2b2622';
  const soft = mix(ink, s.paper, 0.45);
  const line = mix(ink, s.paper, 0.78);
  const card = mix(s.paper, '#ffffff', 0.55);
  const items: Shape[] = [];
  const M = 44;

  /* 標題 */
  const title = c.name.trim() || '角色設定圖';
  const race = RACE_BY_ID.get(c.race)!;
  const facts = [
    SEX[c.sex].zh,
    AGE[c.age].zh,
    race.id === 'human' ? '' : race.zh,
    BUILD[c.build].zh,
    plain(HAIR_BY_ID.get(c.hair)!.zh),
  ].filter(Boolean);
  items.push(
    { type: 'rect', x: M, y: M, w: 10, h: 62, fill: s.accent },
    fitted(M + 28, M + 30, title, 50, W * 0.5, ink, { weight: 700 }),
    fitted(W - M, M + 36, facts.join('・'), 24, W * 0.36, soft, { anchor: 'end' }),
    { type: 'rect', x: M, y: M + 82, w: W - M * 2, h: 2.5, fill: line },
  );
  const top = M + 106;

  /* 人：橫式在左邊，直式在上面 */
  const showItems = s.items;
  const people = s.tall
    ? { x: M, y: top, w: W - M * 2, h: showItems || s.colors || pose ? 860 : H - top - M }
    : { x: M, y: top, w: showItems || pose || s.colors ? 850 : W - M * 2, h: H - top - M };
  /* 帽子、角、背後的東西也要放得下 */
  const both = shapeBounds([figure(personOf(c), false), figure(personOf(c), true)].flat())!;
  const head = Math.min(-24, both.y);
  const side = Math.max(150, -both.x, both.x + both.w);
  const tall = 985 * Math.min((people.h - 66) / (985 - head), (people.w / 2 + 12) / (side * 2));
  const footing = people.y + people.h - 58;
  for (const [i, rear] of [false, true].entries()) {
    const cx = people.x + people.w * (i ? 0.755 : 0.245);
    items.push(
      {
        type: 'path',
        d: `M${cx - tall * 0.2} ${footing}A${tall * 0.2} ${tall * 0.022} 0 1 0 ${cx + tall * 0.2} ${footing}A${tall * 0.2} ${tall * 0.022} 0 1 0 ${cx - tall * 0.2} ${footing}Z`,
        fill: mix(s.paper, ink, 0.12),
      },
      stand(c, rear, cx, footing - tall + 4, tall),
      text(cx, people.y + people.h - 14, rear ? '背面' : '正面', 22, soft, {
        anchor: 'middle',
        weight: 600,
      }),
    );
  }

  /* 右邊（下面）：姿勢、每一件、配色 */
  const box = s.tall
    ? { x: M, y: people.y + people.h + 14, w: W - M * 2, h: H - M - (people.y + people.h + 14) }
    : {
        x: people.x + people.w + 26,
        y: top,
        w: W - M - (people.x + people.w + 26),
        h: H - M - top,
      };
  let y = box.y;
  const swatches = s.colors ? swatchesOf(c) : [];
  const cols = s.tall ? 12 : 6;
  const chipH = 98;
  const chips = swatches.length ? Math.ceil(swatches.length / cols) * chipH + 34 : 0;
  const room = box.y + box.h - chips - y;
  const heading = (label: string, at: number) =>
    items.push(
      { type: 'rect', x: box.x, y: at + 4, w: 7, h: 22, fill: s.accent },
      text(box.x + 18, at + 15, label, 22, ink, { weight: 700 }),
    );
  const list = showItems ? itemsOf(c) : [];
  if (list.length || pose) {
    heading(list.length ? '服裝與配件' : '姿勢', y);
    y += 38;
    const area = { w: box.w, h: room - 38 - 12 };
    /* 姿勢圖佔第一個位置的兩格寬 */
    const cells = list.length + (pose ? 2 : 0);
    const gap = 12;
    let best = { n: 1, size: 0 };
    for (let n = pose ? 2 : 1; n <= 8; n++) {
      const rows = Math.ceil(cells / n);
      const w = (area.w - gap * (n - 1)) / n;
      const h = (area.h - gap * (rows - 1)) / rows;
      const size = Math.min(w, h - 44);
      if (size > best.size) best = { n, size };
    }
    const { n } = best;
    const rows = Math.ceil(cells / n);
    const w = (area.w - gap * (n - 1)) / n;
    const h = Math.min((area.h - gap * (rows - 1)) / rows, w * 1.7 + 44);
    const cell = (i: number, span = 1) => ({
      x: box.x + (i % n) * (w + gap),
      y: y + Math.floor(i / n) * (h + gap),
      w: w * span + gap * (span - 1),
    });
    const frame = (q: { x: number; y: number; w: number }, zh: string, en: string) => {
      items.push({
        type: 'rect',
        x: q.x,
        y: q.y,
        w: q.w,
        h,
        radius: 10,
        fill: card,
        stroke: line,
        width: 1.6,
      });
      items.push(
        fitted(q.x + q.w / 2, q.y + h - (s.english && en ? 34 : 22), zh, 19, q.w - 14, ink, {
          anchor: 'middle',
          weight: 600,
        }),
      );
      if (s.english && en)
        items.push(
          fitted(q.x + q.w / 2, q.y + h - 13, en, 13, q.w - 14, soft, { anchor: 'middle' }),
        );
    };
    if (pose) {
      const q = cell(0, 2);
      frame(q, `姿勢：${pose.name}`, '');
      const side = Math.min(q.w - 16, ((h - 52) * 4) / 3);
      items.push({
        type: 'image',
        source: pose.image,
        x: q.x + (q.w - side) / 2,
        y: q.y + 8,
        w: side,
        h: (side * 3) / 4,
      });
    }
    list.forEach((it, i) => {
      const q = cell(i + (pose ? 2 : 0));
      frame(q, it.zh, it.en);
      items.push(fitInto(it.shapes, q.x + 12, q.y + 12, q.w - 24, h - (s.english ? 66 : 54), 1.6));
    });
  }
  if (swatches.length) {
    const at = s.tall || list.length || pose ? box.y + box.h - chips : box.y;
    heading('配色', at);
    const w = box.w / cols;
    swatches.forEach((v, i) => {
      const x = box.x + (i % cols) * w;
      const cy = at + 38 + Math.floor(i / cols) * chipH;
      items.push(
        {
          type: 'rect',
          x,
          y: cy,
          w: w - 10,
          h: 34,
          radius: 7,
          fill: v.hex,
          stroke: line,
          width: 1.6,
        },
        fitted(x + 1, cy + 48, v.name, 15, w - 12, ink, { weight: 600 }),
        fitted(x + 1, cy + 66, v.label, 14, w - 12, soft),
        fitted(x + 1, cy + 83, v.hex, 13, w - 12, soft),
      );
    });
  }
  return { width: W, height: H, background: s.paper, items };
}

/** 角色設定圖（規格 3.6）：三視圖、頭部、每一件衣服和配件、配色。純資料，Node 也能產生。 */
import type { Picture, Shape } from '@/core/vector';
import { shapeBounds } from '@/core/vector/bounds';
import { lightness, mix } from '@/core/vector/kit';
import { AGE, BUILD, SEX } from './catalog';
import { figure } from './figure/figure';
import { HAIR_BY_ID, RACE_BY_ID } from './figure/head';
import { sideFigure } from './figure/side/figure';
import { type Chara, personOf, type Sheet } from './model';
import { type Item, itemsOf, plain } from './pieces';
import { swatchesOf } from './swatches';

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

export const FACINGS = ['front', 'side', 'back'] as const;
export type Facing = (typeof FACINGS)[number];
export const FACING_ZH: Record<Facing, string> = { front: '正面', side: '側面', back: '背面' };
export const turned = (c: Chara, facing: Facing): Shape[] =>
  facing === 'side' ? sideFigure(personOf(c)) : figure(personOf(c), facing === 'back');

/** 單獨一個角度：背景透明或素色 */
export function viewPicture(c: Chara, facing: Facing, background?: string): Picture {
  return {
    width: 820,
    height: 1240,
    background,
    items: [{ type: 'group', x: 410, y: 150, scale: 1040 / 985, items: turned(c, facing) }],
  };
}

const clipTo = (d: string, items: readonly Shape[]): Shape => ({ type: 'group', clip: d, items });
const disc = (x: number, y: number, r: number) =>
  `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Ink {
  ink: string;
  soft: string;
  line: string;
  card: string;
}
/** 一件衣服的格子裡：正面、背面並排，右邊一欄是放大的細節 */
function spread(it: Item, q: Box, zooms: boolean, k: Ink): Shape[] {
  const out: Shape[] = [];
  const list = zooms ? it.zooms : [];
  const column = list.length ? Math.min(q.w * 0.25, (q.h - 8) / list.length - 16) : 0;
  const w = (q.w - (column ? column + 10 : 0)) / it.views.length;
  /* 每一面用一樣的倍率，看得出是同一件 */
  const b = it.views.map((v) => shapeBounds(v.shapes) ?? { x: 0, y: 0, w: 1, h: 1 });
  const scale = Math.min(1.6, ...b.map((v) => Math.min((w - 8) / v.w, (q.h - 20) / v.h)));
  it.views.forEach((v, i) => {
    const n = b[i]!;
    const cx = q.x + w * (i + 0.5);
    out.push(
      {
        type: 'group',
        x: cx - (n.x + n.w / 2) * scale,
        y: q.y + (q.h - 20) / 2 - (n.y + n.h / 2) * scale,
        scale,
        items: v.shapes,
      },
      text(cx, q.y + q.h - 7, v.label, 13, k.soft, { anchor: 'middle' }),
    );
  });
  const r = column / 2;
  list.forEach((z, i) => {
    const cx = q.x + q.w - r;
    const step = q.h / list.length;
    const cy = q.y + step * i + (step - 16) / 2;
    const s = r / z.r;
    out.push(
      { type: 'circle', x: cx, y: cy, r, fill: k.card },
      clipTo(disc(cx, cy, r), [
        { type: 'group', x: cx - z.x * s, y: cy - z.y * s, scale: s, items: it.views[0]!.shapes },
      ]),
      { type: 'circle', x: cx, y: cy, r, stroke: k.soft, width: 1.8 },
      text(cx, cy + r + 10, z.label, 12, k.soft, { anchor: 'middle' }),
    );
  });
  return out;
}

/** 一格：佔幾格寬、名稱、裡面畫什麼 */
interface Cell {
  span: number;
  zh: string;
  en: string;
  draw: (q: Box) => Shape[];
}
/** 排進 n 欄：每一格找最前面放得下的位置。回傳每一格的欄、列，和總共幾列 */
function pack(cells: readonly Cell[], n: number): { at: [number, number][]; rows: number } {
  const used: number[] = [];
  const at = cells.map((c): [number, number] => {
    /* 小格子可以補前面剩下的位置，兩格寬的往後排 */
    let row = 0;
    while ((used[row] ?? 0) + c.span > n) row++;
    const col = used[row] ?? 0;
    used[row] = col + c.span;
    return [col, row];
  });
  return { at, rows: used.length };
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
    c.height ? `${c.height} 公分` : '',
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
  const facings = FACINGS.filter((v) => s.side || v !== 'side');
  const people = facings.map((v) => {
    const shapes = turned(c, v);
    const b = shapeBounds(shapes)!;
    /* 腳底的陰影至少這麼寬 */
    return {
      v,
      shapes,
      left: Math.max(100, -b.x),
      right: Math.max(100, b.x + b.w),
      top: Math.min(-24, b.y),
    };
  });
  const rest = s.items || s.heads || s.colors || pose;
  const stage: Box = s.tall
    ? { x: M, y: top, w: W - M * 2, h: rest ? (s.side ? 800 : 860) : H - top - M }
    : { x: M, y: top, w: rest ? (s.side ? 900 : 780) : W - M * 2, h: H - top - M };
  const wide = people.reduce((n, p) => n + p.left + p.right, 0);
  const room = stage.w - 14 * (people.length - 1);
  const k = Math.min(room / wide, (stage.h - 66) / (985 - Math.min(...people.map((p) => p.top))));
  const footing = stage.y + stage.h - 58;
  /* 多出來的寬度平均放在兩個人中間和兩邊 */
  const gap = (stage.w - wide * k) / people.length;
  let x = stage.x + gap / 2;
  for (const p of people) {
    const cx = x + p.left * k;
    x += (p.left + p.right) * k + gap;
    const a = ((p.left + p.right) / 2) * k * 0.92;
    const b = 20 * k;
    items.push(
      {
        type: 'path',
        d: `M${cx - a} ${footing}A${a} ${b} 0 1 0 ${cx + a} ${footing}A${a} ${b} 0 1 0 ${cx - a} ${footing}Z`,
        fill: mix(s.paper, ink, 0.12),
      },
      { type: 'group', x: cx, y: footing - 985 * k + 4, scale: k, items: p.shapes },
      text(cx, stage.y + stage.h - 14, FACING_ZH[p.v], 22, soft, { anchor: 'middle', weight: 600 }),
    );
  }

  /* 右邊（下面）：姿勢、頭、每一件、配色 */
  const box: Box = s.tall
    ? { x: M, y: stage.y + stage.h + 14, w: W - M * 2, h: H - M - (stage.y + stage.h + 14) }
    : { x: stage.x + stage.w + 22, y: top, w: W - M - (stage.x + stage.w + 22), h: H - M - top };
  const swatches = s.colors ? swatchesOf(c) : [];
  const cols = s.tall ? 12 : 6;
  const chipH = 98;
  const chips = swatches.length ? Math.ceil(swatches.length / cols) * chipH + 34 : 0;
  const heading = (label: string, y: number) =>
    items.push(
      { type: 'rect', x: box.x, y: y + 4, w: 7, h: 22, fill: s.accent },
      text(box.x + 18, y + 15, label, 22, ink, { weight: 700 }),
    );

  const look: Ink = { ink, soft, line, card };
  const cells: Cell[] = [];
  if (pose)
    cells.push({
      span: 2,
      zh: `姿勢：${pose.name}`,
      en: '',
      draw: (q) => {
        const w = Math.min(q.w, (q.h * 4) / 3);
        return [
          { type: 'image', source: pose.image, x: q.x + (q.w - w) / 2, y: q.y, w, h: (w * 3) / 4 },
        ];
      },
    });
  if (s.heads)
    cells.push({
      span: 2,
      zh: '頭部',
      en: `head: ${facings.join(', ')}`,
      draw: (q) =>
        people.flatMap((p, i): Shape[] => {
          const w = q.w / people.length;
          const y0 = Math.max(-150, Math.min(...people.map((v) => v.top))) - 6;
          const scale = Math.min((w - 6) / 196, q.h / (212 - y0));
          const cx = q.x + w * (i + 0.5);
          const [half, h] = [Math.min(w / 2 - 3, 112 * scale), (212 - y0) * scale];
          const y = q.y + (q.h - h) / 2;
          return [
            clipTo(`M${cx - half} ${y}H${cx + half}V${y + h}H${cx - half}Z`, [
              { type: 'group', x: cx, y: y - y0 * scale, scale, items: p.shapes },
            ]),
          ];
        }),
    });
  if (s.items)
    for (const it of itemsOf(c)) {
      const both = s.detail && it.views.length > 1;
      cells.push({
        span: both ? 2 : 1,
        zh: it.zh,
        en: it.en,
        draw: (q) =>
          both
            ? spread(it, q, true, look)
            : [fitInto(it.views[0]!.shapes, q.x + 4, q.y + 4, q.w - 8, q.h - 6, 1.6)],
      });
    }
  if (cells.length) {
    heading(s.items ? '服裝與配件' : cells[0]!.zh.split('：')[0]!, box.y);
    const area = { y: box.y + 38, h: box.h - chips - 38 - (chips ? 12 : 0) };
    const space = 12;
    const foot = s.english ? 46 : 34;
    const size = (n: number) => {
      const { rows } = pack(cells, n);
      return {
        n,
        w: (box.w - space * (n - 1)) / n,
        h: (area.h - space * (rows - 1)) / rows,
      };
    };
    const least = Math.max(...cells.map((v) => v.span));
    let best = size(least);
    for (let n = least + 1; n <= 10; n++) {
      const v = size(n);
      if (Math.min(v.w, v.h - foot) > Math.min(best.w, best.h - foot)) best = v;
    }
    const { at } = pack(cells, best.n);
    const h = Math.min(best.h, best.w * 1.75 + foot);
    cells.forEach((v, i) => {
      const [col, row] = at[i]!;
      const q = {
        x: box.x + col * (best.w + space),
        y: area.y + row * (h + space),
        w: best.w * v.span + space * (v.span - 1),
      };
      items.push(
        { type: 'rect', ...q, h, radius: 10, fill: card, stroke: line, width: 1.6 },
        ...v.draw({ x: q.x + 9, y: q.y + 9, w: q.w - 18, h: h - foot - 12 }),
        fitted(q.x + q.w / 2, q.y + h - (s.english && v.en ? 34 : 20), v.zh, 19, q.w - 14, ink, {
          anchor: 'middle',
          weight: 600,
        }),
      );
      if (s.english && v.en)
        items.push(
          fitted(q.x + q.w / 2, q.y + h - 13, v.en, 13, q.w - 14, soft, { anchor: 'middle' }),
        );
    });
  }
  if (swatches.length) {
    const y = s.tall || cells.length ? box.y + box.h - chips : box.y;
    heading('配色', y);
    const w = box.w / cols;
    swatches.forEach((v, i) => {
      const x = box.x + (i % cols) * w;
      const cy = y + 38 + Math.floor(i / cols) * chipH;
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

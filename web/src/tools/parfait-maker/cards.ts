/** 圖卡：圖解、菜單、手寫信、夜色、道具卡。照片是 3D 拍的，其他是向量圖。 */
import { fontFamilyCss } from '@/core/fonts';
import {
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  alpha,
  circle,
  fitSize,
  line,
  linear,
  mix,
  path,
  radial,
  rect,
  text,
} from '@/core/vector/kit';
import { type CardStyle, layerLabel, type ParfaitDoc, type Recipe, topLabel } from './model';
import type { Callouts } from './stage';

/** 卡片多大、照片放哪裡（px）；scene：照片用自己的背景還是透明的 */
export const CARD: Record<
  CardStyle,
  { w: number; h: number; box: readonly [number, number, number, number]; scene: boolean }
> = {
  guide: { w: 1200, h: 1560, box: [240, 230, 720, 1000], scene: false },
  menu: { w: 1000, h: 1440, box: [80, 80, 840, 760], scene: true },
  letter: { w: 1480, h: 1040, box: [90, 110, 560, 760], scene: true },
  night: { w: 1080, h: 1440, box: [0, 0, 1080, 1440], scene: true },
  item: { w: 900, h: 1260, box: [70, 190, 760, 560], scene: true },
};

/** 同名的合成一個，數有幾個 */
export function ingredients(r: Recipe): string[] {
  const count = new Map<string, number>();
  for (const l of [...r.layers].reverse()) count.set(layerLabel(l), 0);
  for (const t of r.tops) count.set(topLabel(t), (count.get(topLabel(t)) ?? 0) + t.count);
  return [...count].map(([n, k]) => (k > 1 ? `${n} × ${k}` : n));
}
interface Mark {
  text: string;
  x: number;
  y: number;
}
/** 標籤排成一欄，彼此至少隔 gap，盡量靠近自己指的地方 */
export function spreadOut(
  marks: readonly Mark[],
  gap: number,
  low: number,
  high: number,
): (Mark & { at: number })[] {
  const list = [...marks]
    .sort((a, b) => a.y - b.y)
    .map((m) => ({ ...m, at: Math.min(high, Math.max(low, m.y)) }));
  for (let k = 0; k < 60; k++) {
    let moved = false;
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]] as [Mark & { at: number }, Mark & { at: number }];
      const over = gap - (b.at - a.at);
      if (over > 0.5) {
        a.at = Math.max(low, a.at - over / 2);
        b.at = Math.min(high, b.at + over / 2);
        moved = true;
      }
    }
    if (!moved) break;
  }
  return list;
}

export interface CardInput {
  recipe: Recipe;
  style: CardStyle;
  color: string;
  labels: boolean;
  hand: ParfaitDoc['hand'];
  back1: string;
  back2: string;
  photo: CanvasImageSource | null;
  marks: Callouts | null;
}
export function cardPicture({
  recipe: r,
  style,
  color,
  labels,
  hand,
  back1,
  back2,
  photo,
  marks,
}: CardInput): Picture {
  const { w: W, h: H, box } = CARD[style];
  const [bx, by, bw, bh] = box;
  const name = r.name.trim() || '還沒有名字的芭菲';
  const sub = r.sub.trim();
  const from = r.from.trim();
  const written = `${fontFamilyCss(hand.family)}, ${PICTURE_FONT}`;
  const items: Shape[] = [];
  const shot: Shape[] = photo ? [{ type: 'image', source: photo, x: bx, y: by, w: bw, h: bh }] : [];
  const lines = (size: number, width: number, max: number): string[] => {
    const all = r.note
      .split('\n')
      .flatMap((l) => (l.trim() ? wrapEstimated(l, size, width) : ['']));
    while (all.length && !all[all.length - 1]) all.pop();
    return all.slice(0, max);
  };

  if (style === 'guide') {
    const ink = '#3c2f2b';
    items.push(rect(0, 0, W, H, { fill: '#fbf7f0' }));
    items.push(rect(28, 28, W - 56, H - 56, { stroke: alpha(color, 0.75), width: 3 }));
    items.push(rect(40, 40, W - 80, H - 80, { stroke: alpha(color, 0.35), width: 1.5 }));
    items.push(
      circle(W / 2, by + bh * 0.52, 430, {
        fill: radial(W / 2, by + bh * 0.5, 430, [0, alpha(color, 0.13)], [1, alpha(color, 0.03)]),
      }),
    );
    items.push(
      text(name, W / 2, 124, fitSize(name, 74, W - 220), {
        fill: ink,
        anchor: 'middle',
        weight: 900,
        family: PICTURE_SERIF,
      }),
    );
    if (sub)
      items.push(
        text(sub, W / 2, 192, fitSize(sub, 30, W - 320), {
          fill: color,
          anchor: 'middle',
          family: PICTURE_SERIF,
        }),
      );
    items.push(...shot);
    if (labels && marks) {
      const seen = new Set<string>();
      const all: (Mark & { edge?: number; layer: boolean })[] = [];
      for (const t of marks.tops) {
        const top = r.tops.find((v) => v.id === t.id);
        if (!top) continue;
        const n = `${topLabel(top)}${top.count > 1 ? ` × ${top.count}` : ''}`;
        if (seen.has(n)) continue;
        seen.add(n);
        all.push({ text: n, x: bx + t.x * bw, y: by + t.y * bh, layer: false });
      }
      const layers = marks.layers.flatMap((l) => {
        const layer = r.layers.find((v) => v.id === l.id);
        return layer
          ? [{ text: layerLabel(layer), x: bx + l.edge * bw, y: by + l.y * bh, layer: true }]
          : [];
      });
      /* 配料左右分兩邊，夾層都在右邊；右邊擠的時候多給左邊 */
      const tops = all.sort((a, b) => a.x - b.x);
      const lefts = Math.min(
        tops.length,
        Math.ceil((tops.length + Math.max(0, layers.length - 3)) / 2),
      );
      const size = Math.max(21, Math.min(29, 29 - Math.max(0, tops.length - 10) * 0.7));
      const draw = (list: Mark[], right: boolean) => {
        for (const m of spreadOut(list, size * 1.75, by + 30, by + bh - 40)) {
          const s = fitSize(m.text, size, 214, 13);
          const wide = estimateTextWidth(m.text, s);
          const x = right ? W - 66 - wide : 66;
          const from1 = right ? x - 12 : x + wide + 12;
          const elbow = right ? Math.min(from1 - 16, W - 300) : Math.max(from1 + 16, 300);
          items.push(
            path(`M${from1} ${m.at}L${elbow} ${m.at}L${m.x} ${m.y}`, {
              stroke: '#ffffff',
              width: 5,
              join: 'round',
              cap: 'round',
            }),
          );
          items.push(
            path(`M${from1} ${m.at}L${elbow} ${m.at}L${m.x} ${m.y}`, {
              stroke: alpha(ink, 0.78),
              width: 2,
              join: 'round',
              cap: 'round',
            }),
          );
          items.push(circle(m.x, m.y, 5.5, { fill: color, stroke: '#ffffff', width: 2 }));
          items.push(text(m.text, x, m.at, s, { fill: ink, weight: 700 }));
        }
      };
      draw(tops.slice(0, lefts), false);
      draw([...tops.slice(lefts), ...layers], true);
    }
    const said = lines(32, W - 300, 4);
    const y0 = H - 82 - (from ? 34 : 0) - (said.length - 1) * 50 - 30;
    if (said.length)
      items.push(line(W / 2 - 60, y0 - 46, W / 2 + 60, y0 - 46, { stroke: color, width: 3 }));
    said.forEach((l, i) => {
      items.push(
        text(l, W / 2, y0 + i * 50, 34, {
          fill: ink,
          anchor: 'middle',
          family: written,
          weight: hand.weight,
        }),
      );
    });
    if (from)
      items.push(
        text(from, W - 90, H - 78, fitSize(from, 26, 500), {
          fill: alpha(ink, 0.7),
          anchor: 'end',
          family: written,
          weight: hand.weight,
        }),
      );
  } else if (style === 'menu') {
    const ink = '#33271f';
    items.push(
      rect(0, 0, W, H, { fill: mix(color, '#ffffff', 0.9) }),
      rect(40, 40, W - 80, H - 80, { fill: '#fffdf8', stroke: color, width: 4 }),
    );
    items.push(...shot, rect(bx, by, bw, bh, { stroke: alpha(ink, 0.35), width: 1.5 }));
    const price = r.price.trim();
    const pw = price ? Math.min(230, estimateTextWidth(price, 40)) + 40 : 0;
    items.push(
      text(name, 90, 916, fitSize(name, 62, 820 - pw), {
        fill: ink,
        weight: 900,
        family: PICTURE_SERIF,
      }),
    );
    if (price)
      items.push(
        text(price, 910, 918, fitSize(price, 40, 230), { fill: color, weight: 700, anchor: 'end' }),
      );
    if (sub)
      items.push(text(sub, 90, 976, fitSize(sub, 28, 800), { fill: color, family: PICTURE_SERIF }));
    items.push(
      line(90, 1012, 910, 1012, {
        stroke: alpha(ink, 0.35),
        width: 1.5,
        dash: [3, 7],
        cap: 'round',
      }),
    );
    const said = lines(29, 820, 4);
    said.forEach((l, i) => {
      items.push(text(l, 90, 1054 + i * 45, 29, { fill: ink }));
    });
    const top = 1054 + said.length * 45 + 4;
    if (labels) {
      items.push(text('內容', 90, top + 14, 23, { fill: color, weight: 700 }));
      wrapEstimated(ingredients(r).join('・'), 23, 740)
        .slice(0, Math.max(1, Math.floor((H - 96 - top) / 34)))
        .forEach((l, i) => {
          items.push(text(l, 160, top + 14 + i * 34, 23, { fill: alpha(ink, 0.82) }));
        });
    }
    if (from)
      items.push(
        text(from, 910, H - 72, fitSize(from, 23, 500), { fill: alpha(ink, 0.65), anchor: 'end' }),
      );
  } else if (style === 'letter') {
    const ink = '#38302c';
    items.push(
      rect(0, 0, W, H, {
        fill: linear(0, 0, W, H, [0, mix(color, '#ffffff', 0.72)], [1, mix(color, '#ffffff', 0.5)]),
      }),
    );
    const photoCard: Shape[] = [
      rect(bx - 22 + 8, by - 22 + 12, bw + 44, bh + 130, { fill: 'rgba(40,20,20,.18)' }),
      rect(bx - 22, by - 22, bw + 44, bh + 130, { fill: '#ffffff' }),
      ...shot,
      text(name, bx + bw / 2, by + bh + 44, fitSize(name, 42, bw - 20), {
        fill: ink,
        anchor: 'middle',
        family: written,
        weight: hand.weight,
      }),
      ...(sub
        ? [
            text(sub, bx + bw / 2, by + bh + 86, fitSize(sub, 21, bw - 40), {
              fill: alpha(ink, 0.6),
              anchor: 'middle',
              family: PICTURE_SERIF,
            }),
          ]
        : []),
    ];
    const [px, py, pw, ph] = [720, 110, 680, 820];
    items.push({
      type: 'group',
      rotate: 1.4,
      items: [
        rect(px + 8, py + 12, pw, ph, { fill: 'rgba(40,20,20,.16)' }),
        rect(px, py, pw, ph, { fill: '#fffcf4' }),
        ...Array.from({ length: 12 }, (_, i) =>
          line(px + 50, py + 130 + i * 56, px + pw - 50, py + 130 + i * 56, {
            stroke: alpha(color, 0.3),
            width: 1.5,
          }),
        ),
        ...lines(34, pw - 116, 11).map((l, i) =>
          text(l, px + 58, py + 106 + i * 56, 35, {
            fill: ink,
            family: written,
            weight: hand.weight,
          }),
        ),
        ...(from
          ? [
              text(from, px + pw - 60, py + ph - 72, fitSize(from, 36, 480), {
                fill: color,
                anchor: 'end',
                family: written,
                weight: hand.weight,
              }),
            ]
          : []),
      ],
    });
    items.push({ type: 'group', rotate: -2.2, items: photoCard });
    const tape = (x: number, y: number, turn: number): Shape => ({
      type: 'group',
      x,
      y,
      rotate: turn,
      items: [
        rect(-74, -19, 148, 38, { fill: alpha(mix(color, '#ffffff', 0.35), 0.72) }),
        ...[-50, -25, 0, 25, 50].map((v) =>
          line(v, -19, v, 19, { stroke: alpha('#ffffff', 0.45), width: 5 }),
        ),
      ],
    });
    items.push(tape(bx + bw / 2 - 4, by - 38, -5), tape(px + pw - 60, py + 16, 38));
  } else if (style === 'night') {
    const dark = mix(back2, '#05040a', 0.55);
    items.push(rect(0, 0, W, H, { fill: linear(0, 0, 0, H, [0, back1], [1, back2]) }), ...shot);
    items.push(
      rect(0, H * 0.58, W, H * 0.42, {
        fill: linear(
          0,
          H * 0.58,
          0,
          H,
          [0, alpha(dark, 0)],
          [0.5, alpha(dark, 0.78)],
          [1, alpha(dark, 0.97)],
        ),
      }),
    );
    const said = lines(33, 880, 4);
    const foot = H - 80 - (from ? 44 : 0);
    const y0 = foot - (said.length - 1) * 50;
    const ty = y0 - (said.length ? 76 : 20) - (sub ? 46 : 0);
    items.push(
      text(name, 84, ty, fitSize(name, 84, 900), {
        fill: '#ffffff',
        weight: 900,
        family: PICTURE_SERIF,
      }),
    );
    if (sub)
      items.push(
        text(sub, 88, ty + 66, fitSize(sub, 30, 860), {
          fill: mix(color, '#ffffff', 0.55),
          family: PICTURE_SERIF,
        }),
      );
    said.forEach((l, i) => {
      items.push(
        text(l, 88, y0 + i * 50, 33, {
          fill: 'rgba(255,255,255,.9)',
          family: written,
          weight: hand.weight,
        }),
      );
    });
    if (from)
      items.push(
        text(from, W - 88, H - 70, fitSize(from, 27, 500), {
          fill: 'rgba(255,255,255,.72)',
          anchor: 'end',
          family: written,
          weight: hand.weight,
        }),
      );
  } else {
    const ink = '#2b2330';
    const deep = mix(color, '#120c16', 0.62);
    items.push(
      rect(0, 0, W, H, { fill: deep, radius: 40 }),
      rect(22, 22, W - 44, H - 44, { stroke: mix(color, '#ffffff', 0.35), width: 3, radius: 26 }),
    );
    items.push(rect(50, 52, W - 100, 110, { fill: mix(color, '#ffffff', 0.86), radius: 16 }));
    items.push(text(name, 82, 108, fitSize(name, 50, W - 290), { fill: ink, weight: 900 }));
    items.push(
      text('消耗品', W - 82, 108, 27, { fill: mix(color, ink, 0.25), weight: 700, anchor: 'end' }),
    );
    items.push(...shot, rect(bx, by, bw, bh, { stroke: mix(color, '#ffffff', 0.55), width: 6 }));
    items.push(rect(50, 782, W - 100, 412, { fill: '#fdf9f2', radius: 16 }));
    if (sub)
      items.push(
        text(sub, 84, 824, fitSize(sub, 26, 700), {
          fill: mix(color, ink, 0.2),
          family: PICTURE_SERIF,
          weight: 700,
        }),
      );
    const start = sub ? 874 : 834;
    const said = lines(30, 728, 5);
    said.forEach((l, i) => {
      items.push(text(l, 84, start + i * 45, 30, { fill: ink }));
    });
    const y = start + said.length * 45 + 6;
    if (labels) {
      items.push(line(84, y - 10, W - 84, y - 10, { stroke: alpha(ink, 0.25), width: 1.5 }));
      wrapEstimated(`材料：${ingredients(r).join('、')}`, 22, 728)
        .slice(0, Math.max(0, Math.floor((1150 - y) / 32)))
        .forEach((l, i) => {
          items.push(text(l, 84, y + 18 + i * 32, 22, { fill: alpha(ink, 0.74) }));
        });
    }
    if (from)
      items.push(
        text(from, W - 82, 1168, fitSize(from, 23, 500), { fill: alpha(ink, 0.66), anchor: 'end' }),
      );
  }
  return { width: W, height: H, items };
}

/** 桌上的小立牌：名字和一兩句話 */
export function signCanvas(r: Recipe, color: string, hand: ParfaitDoc['hand']): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [528, 708];
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const written = `${fontFamilyCss(hand.family)}, ${PICTURE_FONT}`;
  ctx.fillStyle = '#fdf9f0';
  ctx.fillRect(0, 0, 528, 708);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 480, 660);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const say = (t: string, y: number, size: number, ink: string) => {
    ctx.fillStyle = ink;
    ctx.font = `${hand.weight} ${fitSize(t, size, 430)}px ${written}`;
    ctx.fillText(t, 264, y);
  };
  const title = r.name.trim() || '今日特調';
  const half = [...title].length > 7 ? wrapEstimated(title, 70, 440).slice(0, 2) : [title];
  half.forEach((l, i) => {
    say(l, 124 + i * 78, 74, '#3a2c26');
  });
  const y = 124 + half.length * 78;
  ctx.fillStyle = color;
  ctx.fillRect(204, y - 14, 120, 5);
  r.note
    .split('\n')
    .flatMap((l) => (l.trim() ? wrapEstimated(l, 34, 420) : []))
    .slice(0, Math.floor((600 - y) / 50))
    .forEach((l, i) => {
      say(l, y + 44 + i * 50, 35, '#5a4a42');
    });
  if (r.price.trim()) say(r.price.trim(), 636, 42, color);
  return canvas;
}

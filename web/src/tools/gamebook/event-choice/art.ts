import {
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  coverImage,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  num,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { Choice, EventDoc, Look, Scene } from './model';
import { bonusOf, checkOdds, parsePeople, rollCheck } from './rules';
import { CHECK_LABEL, checkText, hintText, S, toText, whoOdds } from './strings';

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
export const W = 1280;
export const H = 720;
export interface Skin {
  bg: string;
  panel: string;
  ink: string;
  soft: string;
  main: string;
  edge: string;
  font: string;
}
export const SKIN: Record<Look, Skin> = {
  ember: {
    bg: '#120d0c',
    panel: '#241917',
    ink: '#f3e9dc',
    soft: '#c3ab97',
    main: '#e2843a',
    edge: '#7c4a2c',
    font: PICTURE_FONT,
  },
  clinic: {
    bg: '#e8efed',
    panel: '#ffffff',
    ink: '#1d2b2c',
    soft: '#4d6365',
    main: '#1f7a78',
    edge: '#9db8b6',
    font: PICTURE_FONT,
  },
  story: {
    bg: '#efe3c6',
    panel: '#f9f1dd',
    ink: '#3a2718',
    soft: '#6f5640',
    main: '#9c3b2e',
    edge: '#b79a6c',
    font: PICTURE_SERIF,
  },
};
export const OK = '#3d9b62';
export const BAD = '#c4473f';

/** 場面的圖：放到 (x, y)，w × h */
export function scenery(
  d: EventDoc,
  s: Scene,
  images: Images,
  x: number,
  y: number,
  w: number,
  h: number,
): Shape[] {
  const P = SKIN[d.look];
  const im = s.image && images.get(s.image.id);
  const [cx, cy, r] = [x + w / 2, y + h / 2, Math.min(w, h)];
  const items: Shape[] = [];
  if (im) items.push(coverImage({ source: im, width: im.width, height: im.height }, x, y, w, h));
  else {
    const dark = d.look !== 'story';
    const base = d.look === 'ember' ? '#1b1210' : d.look === 'clinic' ? '#16302f' : '#e2cf9f';
    items.push(
      rect(x, y, w, h, { fill: linear(x, y, x, y + h, [0, mix(base, P.main, 0.2)], [1, base]) }),
      circle(cx, cy, r * 0.62, {
        fill: radial(cx, cy, r * 0.62, [0, alpha(P.main, 0.5)], [1, alpha(P.main, 0)]),
      }),
    );
    if (d.look === 'story') {
      items.push(
        path(
          Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return `M${num(cx + Math.cos(a) * r * 0.33)} ${num(cy + Math.sin(a) * r * 0.33)}L${num(cx + Math.cos(a) * r * (i % 2 ? 0.4 : 0.45))} ${num(cy + Math.sin(a) * r * (i % 2 ? 0.4 : 0.45))}`;
          }).join(''),
          { stroke: P.main, width: 4, cap: 'round' },
        ),
      );
    } else {
      const q = createRandom(`event-${s.id}`);
      for (let i = 0; i < 46; i++) {
        const px = x + q.range(0, w);
        const py = y + q.range(0, h);
        items.push(
          d.look === 'ember'
            ? circle(px, py, q.range(1, 4), {
                fill: mix(P.main, '#ffe2a8', q.next()),
                opacity: q.range(0.2, 0.9),
              })
            : line(px, py, px, py + q.range(10, 60), {
                stroke: P.main,
                width: 1.5,
                opacity: q.range(0.15, 0.6),
              }),
        );
      }
      items.push(circle(cx, cy, r * 0.34, { stroke: alpha(P.main, 0.8), width: 3, dash: [2, 9] }));
    }
    items.push(
      emblem(s.emblem, cx, cy, r * 0.46, { fill: dark ? mix(P.main, '#fff4df', 0.55) : P.ink }),
    );
  }
  return [
    { type: 'group', clip: `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`, items },
    rect(x, y, w, h, { stroke: P.edge, width: 5 }),
    ...[
      [x, y, 1, 1],
      [x + w, y, -1, 1],
      [x, y + h, 1, -1],
      [x + w, y + h, -1, -1],
    ].map(([a, b, i, j]) =>
      path(`M${a! + i! * 46} ${b! - j! * 8}H${a! - i! * 8}V${b! + j! * 46}`, {
        stroke: P.main,
        width: 6,
      }),
    ),
  ];
}
function frame(d: EventDoc): Shape[] {
  const P = SKIN[d.look];
  if (d.look === 'story')
    return [
      rect(0, 0, W, H, { fill: P.bg }),
      ...paperGrain(W, H, 'story'),
      rect(16, 16, W - 32, H - 32, { stroke: P.edge, width: 3 }),
      rect(24, 24, W - 48, H - 48, { stroke: P.edge, width: 1.5 }),
    ];
  if (d.look === 'clinic')
    return [
      rect(0, 0, W, H, { fill: P.bg }),
      path(
        [
          ...Array.from({ length: 32 }, (_, i) => `M${i * 40} 0V${H}`),
          ...Array.from({ length: 18 }, (_, i) => `M0 ${i * 40}H${W}`),
        ].join(''),
        { stroke: '#d3dfdc', width: 1 },
      ),
      rect(0, 0, W, 12, { fill: P.main }),
    ];
  return [
    rect(0, 0, W, H, { fill: P.bg }),
    rect(0, 0, W, H, { fill: radial(900, 720, 900, [0, '#4a2314'], [1, '#4a231400']) }),
    path(
      `M0 ${H - 8}L${W * 0.3} ${H - 22}L${W * 0.5} ${H - 6}L${W * 0.8} ${H - 26}L${W} ${H - 10}V${H}H0Z`,
      { fill: P.main, opacity: 0.35 },
    ),
  ];
}
const IMG = { x: 48, y: 92, w: 470, h: 580 };
const RX = 560;
const RW = W - RX - 48;
/** 字放得進 h 高：先縮字，再截掉 */
function fitText(
  t: string,
  size: number,
  w: number,
  h: number,
): { size: number; rows: string[]; pitch: number } {
  let s = size;
  for (;;) {
    const rows = wrapEstimated(t, s, w);
    const pitch = s * 1.55;
    if (rows.length * pitch <= h || s <= 13) {
      const max = Math.max(1, Math.floor(h / pitch));
      return { size: s, pitch, rows: rows.length > max ? [...rows.slice(0, max - 1), '……'] : rows };
    }
    s -= 1;
  }
}
const head = (d: EventDoc, s: Scene): Shape[] => {
  const P = SKIN[d.look];
  const at = { family: P.font, fill: P.ink };
  const title = d.title.trim();
  const name = s.name.trim();
  return [
    text(title, 48, 54, fitSize(title, 34, 800), { ...at, weight: 900 }),
    text(name, W - 48, 54, fitSize(name, 24, 300), {
      ...at,
      weight: 700,
      anchor: 'end',
      fill: P.soft,
    }),
  ];
};
/** 選項的檢定寫什麼 */
export function badge(d: EventDoc, c: Choice): string {
  if (c.check.kind === 'none') return '';
  const best = Math.max(
    checkOdds(c.check),
    ...parsePeople(d.people).map((p) => checkOdds(c.check, bonusOf(p, c.skill))),
  );
  const h = hintText(best, d.hint);
  return [c.skill.trim() || CHECK_LABEL[c.check.kind], h ? `成功率 ${h}` : '']
    .filter(Boolean)
    .join('　');
}
export function scenePicture(d: EventDoc, s: Scene, images: Images): Picture {
  const P = SKIN[d.look];
  const at = { family: P.font, fill: P.ink };
  const items: Shape[] = [
    ...frame(d),
    ...scenery(d, s, images, IMG.x, IMG.y, IMG.w, IMG.h),
    ...head(d, s),
  ];
  const n = s.choices.length;
  const rowH = n > 4 ? 66 : 74;
  const top = 672 - n * (rowH + 12) + 12;
  const body = fitText(s.text.trim(), 27, RW, top - 24 - IMG.y);
  body.rows.forEach((r, i) => {
    items.push(text(r, RX, IMG.y + body.pitch * (i + 0.5), body.size, at));
  });
  s.choices.forEach((c, i) => {
    const y = top + i * (rowH + 12);
    const mark = badge(d, c);
    const mw = mark ? Math.min(250, estimateTextWidth(mark, 19) + 28) : 0;
    const t = c.text.trim();
    items.push(
      rect(RX, y, RW, rowH, {
        fill: P.panel,
        stroke: P.edge,
        width: 2,
        radius: d.look === 'story' ? 2 : 8,
      }),
      rect(RX, y, 8, rowH, { fill: P.main }),
      text(`${i + 1}`, RX + 36, y + rowH / 2, 28, {
        ...at,
        weight: 900,
        anchor: 'middle',
        fill: P.main,
      }),
      text(t, RX + 64, y + rowH / 2, fitSize(t, 25, RW - 90 - mw), { ...at, weight: 700 }),
    );
    if (mark)
      items.push(
        rect(RX + RW - mw - 12, y + rowH / 2 - 18, mw, 36, {
          stroke: P.main,
          width: 2,
          radius: 18,
        }),
        text(mark, RX + RW - 12 - mw / 2, y + rowH / 2, fitSize(mark, 19, mw - 18), {
          ...at,
          weight: 700,
          anchor: 'middle',
        }),
      );
  });
  return { width: W, height: H, items };
}
/** 示範用的擲骰結果：找一個成功（失敗）的 */
function sample(c: Choice, ok: boolean) {
  const r = createRandom(`event-${c.id}-${ok}`);
  for (let i = 0; i < 400; i++) {
    const v = rollCheck(c.check, 0, r.next);
    if (v.ok === ok) return v;
  }
  return null;
}
export function resultPicture(
  d: EventDoc,
  s: Scene,
  c: Choice | undefined,
  ok: boolean,
  images: Images,
): Picture {
  const P = SKIN[d.look];
  const at = { family: P.font, fill: P.ink };
  const items: Shape[] = [
    ...frame(d),
    ...scenery(d, s, images, IMG.x, IMG.y, IMG.w, IMG.h),
    ...head(d, s),
  ];
  if (!c)
    return { width: W, height: H, items: [...items, text('這個場面沒有選項', RX, 360, 28, at)] };
  const chosen = c.text.trim();
  const checked = c.check.kind !== 'none';
  items.push(
    rect(RX, IMG.y, RW, 60, { fill: P.panel, stroke: P.edge, width: 2 }),
    rect(RX, IMG.y, 8, 60, { fill: P.main }),
    text(chosen, RX + 28, IMG.y + 30, fitSize(chosen, 25, RW - 50), { ...at, weight: 700 }),
  );
  let y = IMG.y + 84;
  if (checked) {
    const color = ok ? OK : BAD;
    const v = sample(c, ok);
    if (v && c.check.kind === 'coin') {
      const gap = Math.min(76, 400 / v.each.length);
      v.each.forEach((h, i) => {
        const x = RX + 36 + i * gap;
        const k = Math.min(30, gap * 0.42);
        items.push(
          circle(x, y + 40, k, {
            fill: h ? '#e9b43c' : '#565b65',
            stroke: h ? '#8a5a12' : '#2b2e34',
            width: 4,
          }),
          h
            ? path(polygon(star(x, y + 40, k * 0.62, 5, 0.45)), { fill: '#7a4e0d' })
            : line(x - k * 0.4, y + 40, x + k * 0.4, y + 40, {
                stroke: '#23262c',
                width: 5,
                cap: 'round',
              }),
        );
      });
    } else if (v) {
      const list = v.each.slice(0, 7);
      list.forEach((n, i) => {
        items.push(
          rect(RX + i * 66, y + 12, 56, 56, { fill: P.panel, stroke: P.ink, width: 3, radius: 9 }),
          text(String(n), RX + 28 + i * 66, y + 40, n > 99 ? 24 : 30, {
            ...at,
            weight: 900,
            anchor: 'middle',
          }),
        );
      });
    }
    const word = ok ? S.player.ok : S.player.bad;
    items.push({
      type: 'group',
      x: RX + RW - 90,
      y: y + 40,
      rotate: -6,
      items: [
        rect(-82, -34, 164, 68, { stroke: color, width: 6, radius: 8 }),
        text(word, 0, 0, 42, { ...at, weight: 900, anchor: 'middle', fill: color }),
      ],
    });
    y += 104;
  }
  const said =
    checked || ok
      ? (ok ? c.okText : c.badText).trim() || '（還沒寫結果）'
      : '這個選項不用檢定，不會失敗。';
  const body = fitText(said, 29, RW, 672 - y);
  body.rows.forEach((r, i) => {
    items.push(text(r, RX, y + body.pitch * (i + 0.5), body.size, at));
  });
  return { width: W, height: H, items };
}
/** 主持人：每一個場面的全部選項與結果 */
export function hostPicture(d: EventDoc): Picture {
  const P = SKIN.clinic;
  const at = { family: PICTURE_FONT, fill: P.ink };
  const items: Shape[] = [];
  const M = 60;
  let y = 60;
  const write = (t: string, x: number, size: number, p: object = {}) => {
    for (const r of wrapEstimated(t, size, W - M - x)) {
      items.push(text(r, x, y, size, { ...at, ...p }));
      y += size * 1.5;
    }
  };
  write(`${d.title.trim() || S.name}　主持人用`, M, 36, { weight: 900 });
  d.scenes.forEach((s, i) => {
    y += 22;
    items.push(rect(M, y - 24, W - M * 2, 48, { fill: P.main }));
    const name = s.name.trim() || `場面 ${i + 1}`;
    items.push(
      text(name, M + 18, y, fitSize(name, 26, 900), { ...at, fill: '#ffffff', weight: 700 }),
    );
    y += 46;
    write(s.text.trim().replace(/\n+/g, ' '), M, 21, { fill: P.soft });
    s.choices.forEach((c, k) => {
      y += 10;
      items.push(line(M, y - 14, W - M, y - 14, { stroke: P.edge, width: 1.5 }));
      y += 8;
      write(`${k + 1}. ${c.text.trim()}`, M, 25, { weight: 700 });
      const checked = c.check.kind !== 'none';
      if (checked) {
        const skill = c.skill.trim();
        write(
          `${skill ? `${skill}　` : ''}${checkText(c.check)}　成功率：${whoOdds(d, c.check, skill)}`,
          M + 28,
          20,
          {
            fill: P.main,
            weight: 700,
          },
        );
      }
      const rows: [string, string, string, string][] = [
        [checked ? S.player.ok : '結果', c.okText, c.okTo, checked ? OK : P.main],
        ...(checked
          ? ([[S.player.bad, c.badText, c.badTo, BAD]] as [string, string, string, string][])
          : []),
      ];
      for (const [label, t, to, color] of rows) {
        items.push(
          rect(M + 28, y - 15, 62, 30, { fill: color, radius: 5 }),
          text(label, M + 59, y, 19, { ...at, fill: '#ffffff', weight: 700, anchor: 'middle' }),
        );
        write(`${t.trim() || '（還沒寫）'}（${toText(d, to)}）`, M + 104, 21);
        y += 6;
      }
    });
  });
  return { width: W, height: Math.round(y + 40), background: '#fbfdfc', items };
}

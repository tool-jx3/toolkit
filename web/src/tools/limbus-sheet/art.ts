import { PICTURE_FONT, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  fitSize,
  lightness,
  linear,
  text as middleText,
  mix,
  path,
  polygon,
  rect,
} from '@/core/vector/kit';
import { type EgoTier, HURTS, type Resist, type SheetDoc, type Sin, type Sinner } from './model';
import { HURT_LABEL, nameOf, PASSIVE_LABEL, RESIST_LABEL, tacticTags } from './strings';

/** y 是字的底線（`text` 的 y 是字的中線） */
const text: typeof middleText = (t, x, y, size, p) => middleText(t, x, y - size * 0.36, size, p);

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
const W = 1240;
const M = 48;
export const SIN_COLOR: Record<Sin, string> = {
  none: '#7a7f88',
  wrath: '#b5362c',
  lust: '#c8662a',
  sloth: '#b8962a',
  gluttony: '#5c8a2f',
  gloom: '#2f7f94',
  pride: '#2f59a6',
  envy: '#7c3f9c',
};
const TIER_COLOR: Record<EgoTier, string> = {
  ZAYIN: '#3f9166',
  TETH: '#3b7cb4',
  HE: '#b3841f',
  WAW: '#8c4bb0',
  ALEPH: '#b52f35',
};
const RESIST_COLOR: Record<Resist, string> = {
  resist: '#3f8f6a',
  normal: '#7a7f88',
  weak: '#c07a22',
  fatal: '#b5362c',
};
const SKIN = {
  dark: { bg: '#14151a', panel: '#1f2128', ink: '#f2ede1', soft: '#a9a599', rule: '#3a3d47' },
  paper: { bg: '#f3eee1', panel: '#fffcf4', ink: '#22232a', soft: '#6b665a', rule: '#cfc6b0' },
} as const;
type Skin = (typeof SKIN)[keyof typeof SKIN];
const font = (P: Skin) => ({ family: PICTURE_FONT, fill: P.ink });

/** 由上往下排；每一塊畫完把 y 往下推 */
function flow(P: Skin, color: string, start: number) {
  const items: Shape[] = [];
  let y = start;
  const f = font(P);
  return {
    items,
    get y() {
      return y;
    },
    skip(v: number) {
      y += v;
    },
    head(t: string) {
      items.push(
        path(
          polygon([
            [M, y],
            [M + 250, y],
            [M + 226, y + 42],
            [M, y + 42],
          ]),
          { fill: color },
        ),
        text(t, M + 18, y + 30, 24, {
          ...f,
          weight: 900,
          fill: lightness(color) > 0.6 ? '#17181b' : '#ffffff',
        }),
        rect(M + 226, y + 39, W - M * 2 - 226, 3, { fill: color }),
      );
      y += 58;
    },
    /** 一塊：左邊色塊寫 mark，標題、右邊的標籤、幾段文字 */
    block(o: {
      mark: string;
      tint: string;
      title: string;
      tags?: readonly string[];
      parts: readonly (readonly [string, string])[];
    }) {
      const x = M + 116;
      const w = W - M - 24 - x;
      const rows = o.parts
        .filter(([, t]) => t.trim())
        .flatMap(([k, t]) =>
          wrapEstimated(t.trim(), 21, w - (k ? 74 : 0)).map(
            (r, i) => [i ? '' : k, r, k ? 74 : 0] as const,
          ),
        );
      const h = Math.max(84, 58 + rows.length * 31 + (rows.length ? 12 : 0));
      const on = lightness(o.tint) > 0.6 ? '#17181b' : '#ffffff';
      items.push(
        rect(M, y, W - M * 2, h, { fill: P.panel, stroke: P.rule, width: 1.5 }),
        path(
          polygon([
            [M, y],
            [M + 92, y],
            [M + 76, y + h],
            [M, y + h],
          ]),
          { fill: o.tint },
        ),
        text(o.mark, M + 42, y + 52, fitSize(o.mark, 36, 66), {
          ...f,
          weight: 900,
          anchor: 'middle',
          fill: on,
        }),
      );
      const tags = (o.tags ?? []).join('　');
      const tw = tags ? 30 + Array.from(tags).length * 20 : 0;
      items.push(
        text(o.title.trim() || '—', x, y + 40, fitSize(o.title, 27, w - tw), { ...f, weight: 700 }),
      );
      if (tags)
        items.push(
          text(tags, W - M - 24, y + 39, 20, { ...f, anchor: 'end', fill: P.soft, weight: 700 }),
        );
      rows.forEach(([k, r, dx], i) => {
        const at = y + 74 + i * 31;
        if (k)
          items.push(
            text(k, x, at, 19, {
              ...f,
              weight: 700,
              fill: o.tint === '#7a7f88' ? P.soft : mix(o.tint, P.ink, 0.35),
            }),
          );
        items.push(text(r, x + dx, at, 21, f));
      });
      y += h + 12;
    },
    lines(t: string) {
      for (const r of wrapEstimated(t.trim(), 22, W - M * 2 - 20)) {
        items.push(text(r, M + 10, y + 24, 22, f));
        y += 34;
      }
      y += 10;
    },
  };
}
const close = (P: Skin, color: string, items: Shape[], y: number): Picture => {
  const h = Math.max(760, Math.ceil(y + 40));
  return {
    width: W,
    height: h,
    background: P.bg,
    items: [...items, rect(14, 14, W - 28, h - 28, { stroke: alpha(color, 0.75), width: 3 })],
  };
};
export function frontPicture(d: SheetDoc, c: Sinner, images: Images): Picture {
  const P = SKIN[d.look];
  const f = font(P);
  const items: Shape[] = [];
  /* 立繪 */
  const [pw, ph] = [360, 470];
  const im = c.image && images.get(c.image.id);
  const inside: Shape[] = [
    rect(0, 0, pw, ph, {
      fill: linear(0, 0, pw, ph, [0, mix(c.color, P.bg, 0.35)], [1, mix(c.color, '#101116', 0.8)]),
    }),
  ];
  if (im) {
    const k = Math.max(pw / im.width, ph / im.height);
    const [w, h] = [im.width * k, im.height * k];
    inside.push({
      type: 'image',
      source: im,
      x: (pw - w) / 2,
      y: Math.min(0, (ph - h) * 0.15),
      w,
      h,
    });
  } else
    inside.push(emblem(c.emblem, pw / 2, ph / 2, 250, { fill: mix(c.color, '#ffffff', 0.55) }));
  items.push(
    { type: 'group', x: M, y: M, clip: `M0 0H${pw}V${ph - 60}L${pw - 60} ${ph}H0Z`, items: inside },
    path(`M${M} ${M}H${M + pw}V${M + ph - 60}L${M + pw - 60} ${M + ph}H${M}Z`, {
      stroke: c.color,
      width: 4,
    }),
  );
  /* 名字與能力 */
  const x = M + pw + 36;
  const w = W - M - x;
  const persona = c.persona.trim();
  items.push(
    text(persona, x, 92, fitSize(persona, 30, w), {
      ...f,
      weight: 700,
      fill: mix(c.color, P.ink, 0.25),
    }),
    text(nameOf(c), x, 158, fitSize(nameOf(c), 60, w - 150), { ...f, weight: 900 }),
  );
  if (c.player.trim())
    items.push(
      text(`PL ${c.player.trim()}`, W - M, 156, fitSize(`PL ${c.player.trim()}`, 24, 140), {
        ...f,
        fill: P.soft,
        anchor: 'end',
      }),
    );
  const cell = (w - 24) / 3;
  (
    [
      ['HP', String(c.hp), '#b5362c'],
      ['SAN', String(c.san), '#2f7f94'],
      ['速度', c.speed.trim() || '—', '#b3841f'],
    ] as const
  ).forEach(([k, v, tint], i) => {
    const cx = x + i * (cell + 12);
    items.push(
      rect(cx, 184, cell, 112, { fill: P.panel, stroke: P.rule, width: 1.5 }),
      rect(cx, 184, cell, 7, { fill: tint }),
      text(k, cx + 16, 222, 22, { ...f, weight: 700, fill: P.soft }),
      text(v, cx + cell / 2, 276, fitSize(v, 52, cell - 30), {
        ...f,
        weight: 900,
        anchor: 'middle',
      }),
    );
  });
  const small = (w - 36) / 4;
  HURTS.forEach((h, i) => {
    const cx = x + i * (small + 12);
    const r = c.resist[h];
    items.push(
      rect(cx, 312, small, 86, { fill: P.panel, stroke: P.rule, width: 1.5 }),
      text(HURT_LABEL[h], cx + small / 2, 344, 21, {
        ...f,
        fill: P.soft,
        weight: 700,
        anchor: 'middle',
      }),
      rect(cx + 14, 356, small - 28, 32, { fill: RESIST_COLOR[r], radius: 4 }),
      text(RESIST_LABEL[r], cx + small / 2, 380, 22, {
        ...f,
        weight: 900,
        anchor: 'middle',
        fill: '#ffffff',
      }),
    );
  });
  let y = 432;
  if (c.mindText.trim())
    for (const r of wrapEstimated(`精神效果：${c.mindText.trim()}`, 21, w).slice(0, 3)) {
      items.push(text(r, x, y, 21, f));
      y += 31;
    }
  const F = flow(P, c.color, M + ph + 34);
  const tactics = c.tactics.filter((t) => t.name.trim() || t.effect.trim());
  if (tactics.length) {
    F.head('戰術');
    for (const t of tactics)
      F.block({
        mark: t.no.trim() || '—',
        tint: SIN_COLOR[t.sin],
        title: t.name,
        tags: tacticTags(t),
        parts: [['', t.effect]],
      });
    F.skip(14);
  }
  const passives = c.passives.filter((p) => p.name.trim() || p.effect.trim());
  if (passives.length) {
    F.head('被動');
    for (const p of passives)
      F.block({
        mark: PASSIVE_LABEL[p.kind].slice(0, 2),
        tint: mix(c.color, '#5b5f69', 0.45),
        title: p.name,
        tags: p.kind === 'passive' ? [] : [PASSIVE_LABEL[p.kind]],
        parts: [
          ['條件', p.when],
          ['效果', p.effect],
        ],
      });
  }
  return close(P, c.color, [...items, ...F.items], F.y);
}
export function backPicture(d: SheetDoc, c: Sinner): Picture {
  const P = SKIN[d.look];
  const f = font(P);
  const F = flow(P, c.color, 120);
  F.items.push(
    text(nameOf(c), M, 86, fitSize(nameOf(c), 40, 760), { ...f, weight: 900 }),
    text(`LP ${c.lp}　自我碎片 ${c.shards}`, W - M, 84, 26, {
      ...f,
      weight: 700,
      fill: P.soft,
      anchor: 'end',
    }),
  );
  const egos = c.egos.filter((e) => e.name.trim() || e.effect.trim() || e.awake.trim());
  if (egos.length) {
    F.head('E.G.O');
    for (const e of egos)
      F.block({
        mark: e.tier,
        tint: TIER_COLOR[e.tier],
        title: e.name,
        parts: [
          ['條件', e.when],
          ['效果', e.effect],
          ['覺醒', e.awake],
          ['侵蝕', e.corrode],
        ],
      });
    F.skip(14);
  }
  if (c.items.trim()) {
    F.head('持有物品');
    F.lines(c.items);
    F.skip(10);
  }
  if (c.notes.trim()) {
    F.head('筆記');
    F.lines(c.notes);
  }
  return close(P, c.color, F.items, F.y);
}

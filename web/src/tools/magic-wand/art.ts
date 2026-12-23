import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, wrapEstimated } from '@/core/vector';
import { charm, charmName, METAL_LABEL, twinkle } from '@/core/vector/charms';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  radial,
  rect,
  text,
} from '@/core/vector/kit';
import {
  ITEM_FRAME_LABEL,
  ITEM_KINDS,
  ITEM_LABEL,
  type ItemKind,
  type ItemLook,
  magicItem,
  magicItemBox,
  placedItem,
} from '@/core/vector/magicItems';
import type { WandDoc } from './model';

export const ROUND_FONT = 'Huninn';
const ROUND = `"${ROUND_FONT}", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;

/** 透明的一個道具 */
export function itemPicture(l: ItemLook): Picture {
  const b = magicItemBox(l.kind);
  return {
    width: b.width,
    height: b.height,
    items: [{ type: 'group', x: b.width / 2, y: b.height / 2 - b.y, items: magicItem(l) }],
  };
}
/** 五種一起（透明） */
export function setPicture(l: ItemLook): Picture {
  const at: Record<ItemKind, readonly [number, number, number, number]> = {
    wand: [240, 520, 560, 1030],
    mirror: [1500, 520, 560, 1030],
    compact: [870, 310, 560, 610],
    brooch: [640, 800, 450, 450],
    watch: [1100, 800, 450, 450],
  };
  return {
    width: 1760,
    height: 1040,
    items: ITEM_KINDS.map((kind) => placedItem({ ...l, kind }, ...at[kind])),
  };
}

export function cardPicture(d: WandDoc): Picture {
  const [W, H, P] = [1400, 960, 600];
  const dark = d.dark;
  const paper = dark ? '#1b1626' : '#fffafc';
  const ink = dark ? '#f3ecfa' : '#33263f';
  const soft = dark ? '#a99bbd' : '#7d6d8c';
  const tint = dark
    ? mix(d.main, '#ffffff', 0.3)
    : mix(d.main, '#30103c', lightness(d.main) > 0.6 ? 0.42 : 0.16);
  const X = P + 60;
  const wide = W - X - 60;
  const r = createRandom(`wand-card-${d.name}`);
  const notes = d.notes.filter((n) => n.text.trim());
  const say = wrapEstimated(d.phrase.trim(), 30, wide - 80).slice(0, 2);
  const top = say[0] ? 330 : 232;
  const bottom = H - 128;
  const step = Math.min(118, (bottom - top) / Math.max(1, notes.length));
  const labelW = Math.max(84, ...notes.map((n) => estimateTextWidth(n.label, 24) + 34));
  const chips = [
    `${ITEM_LABEL[d.kind]}・${ITEM_FRAME_LABEL[d.frame]}`,
    METAL_LABEL[d.metal],
    charmName(d.charm),
  ];
  let cx = X;
  return {
    width: W,
    height: H,
    background: paper,
    items: [
      rect(0, 0, P, H, {
        fill: linear(
          0,
          0,
          P,
          H,
          [0, mix(d.main, '#ffffff', dark ? 0 : 0.62)],
          [1, mix(d.sub, dark ? '#160d24' : '#ffffff', dark ? 0.55 : 0.55)],
        ),
      }),
      {
        type: 'group',
        clip: `M0 0H${P}V${H}H0Z`,
        items: [
          ...Array.from({ length: 18 }, () =>
            charm(
              d.charm,
              r.range(10, P - 10),
              r.range(10, H - 10),
              r.range(20, 60),
              { fill: '#ffffff', opacity: r.range(0.15, 0.5) },
              r.range(-30, 30),
            ),
          ),
          circle(P / 2, H / 2, 380, {
            fill: radial(
              P / 2,
              H / 2,
              380,
              [0, alpha('#ffffff', dark ? 0.35 : 0.9)],
              [1, alpha('#ffffff', 0)],
            ),
          }),
          ...[340, 356].map((q, i) =>
            circle(P / 2, H / 2, q * 0.78, {
              stroke: '#ffffff',
              width: i ? 2 : 6,
              dash: i ? [2, 12] : [],
              cap: 'round',
              opacity: 0.8,
            }),
          ),
          placedItem(d, P / 2, H / 2, P - 60, H - 90),
        ],
      },
      rect(P, 0, 8, H, { fill: d.main }),
      line(P + 17, 0, P + 17, H, { stroke: d.sub, width: 3, dash: [4, 12], cap: 'round' }),
      text(d.name.trim() || '？？？', X, 100, fitSize(d.name.trim(), 74, wide), {
        fill: tint,
        weight: 700,
        family: ROUND,
      }),
      ...(d.owner.trim()
        ? [text(`持有者　${d.owner.trim()}`, X + 2, 168, 27, { fill: soft, weight: 500 })]
        : []),
      ...(say[0]
        ? [
            rect(X, 212, wide, say.length > 1 ? 104 : 78, {
              fill: alpha(d.main, dark ? 0.28 : 0.14),
              radius: 39,
            }),
            ...say.map((l, j) =>
              text(
                `${j ? '' : '「'}${l}${j === say.length - 1 ? '」' : ''}`,
                X + wide / 2,
                (say.length > 1 ? 264 : 251) + (j - (say.length - 1) / 2) * 40,
                30,
                { anchor: 'middle', fill: tint, weight: 700, family: ROUND },
              ),
            ),
          ]
        : []),
      ...notes.flatMap((n, i): Shape[] => {
        const y = top + step * (i + 0.5);
        const lines = wrapEstimated(n.text.trim(), 28, wide - labelW - 22).slice(0, 3);
        return [
          ...(n.label.trim()
            ? [
                rect(X, y - 21, labelW, 42, { fill: d.sub, radius: 21 }),
                text(n.label.trim(), X + labelW / 2, y, 24, {
                  anchor: 'middle',
                  fill: lightness(d.sub) > 0.66 ? '#33203f' : '#ffffff',
                  weight: 700,
                  family: ROUND,
                }),
              ]
            : [charm(d.charm, X + labelW / 2, y, 26, { fill: d.sub })]),
          ...lines.map((l, j) =>
            text(l, X + labelW + 22, y + (j - (lines.length - 1) / 2) * 37, 28, { fill: ink }),
          ),
        ];
      }),
      line(X, H - 104, W - 60, H - 104, {
        stroke: d.main,
        width: 2,
        dash: [2, 9],
        cap: 'round',
        opacity: 0.6,
      }),
      ...chips.flatMap((t): Shape[] => {
        const w = estimateTextWidth(t, 22) + 32;
        const x = cx;
        cx += w + 12;
        return [
          rect(x, H - 80, w, 40, { stroke: alpha(tint, 0.6), width: 2, radius: 20 }),
          text(t, x + w / 2, H - 60, 22, { anchor: 'middle', fill: soft }),
        ];
      }),
      ...[d.main, d.sub, d.gem].flatMap((c, i): Shape[] => [
        circle(W - 78 - (2 - i) * 46, H - 60, 18, { fill: c, stroke: soft, width: 1.5 }),
      ]),
      twinkle(P - 70, 90, 34, '#ffffff', 0.9),
    ],
  };
}

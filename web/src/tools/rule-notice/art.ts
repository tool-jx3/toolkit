import {
  estimateTextWidth,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  path,
  rect,
  shadow,
  text,
} from '@/core/vector/kit';
import { fingerprint, HAND_FONT, paperSheet, squareSeal } from '@/core/vector/paper';
import { type Look, MAX_RULES, type NoticeDoc } from './model';
import { numberText, parseRules, plainRule, type Rule, wrapRuns } from './rules';
import { S } from './strings';

const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
interface Skin {
  w: number;
  size: number;
  title: number;
  family?: string;
  center: boolean;
}
const SKIN: Record<Look, Skin> = {
  office: { w: 1080, size: 33, title: 62, center: true },
  hotel: { w: 900, size: 31, title: 60, family: PICTURE_SERIF, center: true },
  school: { w: 1080, size: 35, title: 66, family: PICTURE_SERIF, center: true },
  note: { w: 960, size: 40, title: 54, family: HAND, center: false },
  board: { w: 1240, size: 36, title: 76, center: true },
};
const PAD = 44;

export function noticePicture(d: NoticeDoc): Picture {
  const K = SKIN[d.look];
  const W = K.w;
  const M = d.look === 'hotel' ? 110 : 96;
  const inner = W - M * 2;
  const lead = K.size * 1.62;
  const note = d.look === 'note';
  const items: Shape[] = [];
  const r = createRandom(`notice-${d.seed}`);
  let y = d.look === 'hotel' ? 100 : 84;
  const put = (
    t: string,
    size: number,
    o: { center?: boolean; fill?: string; weight?: number; gap?: number } = {},
  ) => {
    for (const l of wrapEstimated(t.trim(), size, inner)) {
      items.push(
        text(l, o.center ? W / 2 : M, y + size * 0.6, size, {
          anchor: o.center ? 'middle' : 'start',
          fill: o.fill ?? d.ink,
          weight: o.weight,
          family: K.family,
          rotate: note ? r.signed() * 0.5 : 0,
        }),
      );
      y += size * 1.55;
    }
    y += o.gap ?? 0;
  };
  const title = d.title.trim() || S.name;
  if (d.look === 'hotel') {
    items.push(
      path(`M${W / 2 - 90} ${y}H${W / 2 - 16}M${W / 2 + 16} ${y}H${W / 2 + 90}`, {
        stroke: d.accent,
        width: 2.5,
      }),
      path(`M${W / 2} ${y - 11}L${W / 2 + 11} ${y}L${W / 2} ${y + 11}L${W / 2 - 11} ${y}Z`, {
        fill: d.accent,
      }),
    );
    y += 40;
  }
  if (d.look === 'office') items.push(rect(0, 0, W, 26, { fill: d.accent }));
  const ts = fitSize(title, K.title, inner);
  items.push(
    text(title, K.center ? W / 2 : M, y + ts * 0.55, ts, {
      anchor: K.center ? 'middle' : 'start',
      weight: note ? 400 : 700,
      family: K.family,
      fill: d.look === 'board' ? d.accent : d.ink,
    }),
  );
  y += ts * 1.35;
  if (d.look === 'office' || d.look === 'board') {
    items.push(line(M, y, W - M, y, { stroke: d.accent, width: 4 }));
    y += 26;
  } else if (note) {
    items.push(
      path(
        `M${M} ${y - 4}Q${M + ts * 4} ${y + 6} ${M + Math.min(inner, ts * [...title].length)} ${y - 6}`,
        {
          stroke: d.ink,
          width: 3,
          cap: 'round',
        },
      ),
    );
    y += 22;
  } else y += 14;
  if (d.intro.trim()) put(d.intro, K.size * 0.95, { gap: 24, center: d.look === 'hotel' });

  const rules = parseRules(d.rules, MAX_RULES);
  const label = (v: Rule) => numberText(v.no, d.numbering);
  const indent =
    d.numbering === 'none'
      ? K.size * 1.3
      : d.numbering === 'article'
        ? K.size * (rules.some((v) => v.no > 10) ? 5.2 : 4.1)
        : d.numbering === 'han'
          ? K.size * (rules.some((v) => v.no > 10) ? 3.2 : 2.2)
          : K.size * (rules.some((v) => v.no > 9) ? 2 : 1.5);
  for (const v of rules) {
    const size = v.added ? K.size * 1.16 : K.size;
    const x0 = M + (v.added ? r.range(6, indent) : indent);
    const lines = wrapRuns(v.runs, size, W - M - x0);
    if (v.added) y += 8;
    if (!v.added)
      items.push(
        d.numbering === 'none'
          ? circle(M + K.size * 0.4, y + lead * 0.46, 6, { fill: d.accent })
          : text(label(v), M, y + lead * 0.46, K.size, {
              weight: note ? 400 : 700,
              fill: d.look === 'board' ? d.accent : d.ink,
              family: K.family,
            }),
      );
    const tilt = v.added ? r.range(-1.8, -0.4) : 0;
    const red = v.added ? d.accent : d.look === 'board' ? '#ff8d7a' : '#b8241c';
    for (const row of lines) {
      const cy = y + lead * 0.46;
      const end = row.at(-1)!;
      const group: Shape[] = [];
      for (const p of row)
        if (p.run.style === 'black')
          group.push(blackout(p.x - 2, p.w + 4, size, `${d.seed}-${v.no}-${p.x}-${y}`, note));
        else
          group.push(
            text(p.run.text, p.x, 0, size, {
              fill: v.added || p.run.style === 'red' ? red : d.ink,
              weight: p.run.style === 'red' && !note && !v.added ? 700 : undefined,
              family: v.added ? HAND : K.family,
            }),
          );
      if (v.struck) {
        const w = end.x + end.w;
        group.push(
          path(`M-6 ${r.signed() * 4}Q${w / 2} ${r.signed() * 6} ${w + 8} ${r.signed() * 5}`, {
            stroke: note ? d.ink : red,
            width: 4,
            cap: 'round',
            opacity: 0.85,
          }),
        );
      }
      items.push({ type: 'group', x: x0, y: cy, rotate: tilt, items: group });
      y += lead * (v.added ? 1.12 : 1);
    }
    y += K.size * 0.42;
  }
  y += 18;
  if (d.outro.trim()) put(d.outro, K.size * 0.95, { gap: 14, center: d.look === 'hotel' });
  const issuer = d.issuer.trim();
  const date = d.date.trim();
  if (issuer || date) {
    y += 22;
    const s = K.size * 0.96;
    const cx = d.look === 'hotel' ? W / 2 : W - M;
    const anchor = d.look === 'hotel' ? 'middle' : 'end';
    for (const [t, w] of [
      [issuer, 700],
      [date, 400],
    ] as const)
      if (t) {
        items.push(
          text(t, cx, y + s * 0.6, fitSize(t, s, inner), {
            anchor,
            weight: note ? 400 : w,
            fill: d.ink,
            family: K.family,
          }),
        );
        y += s * 1.6;
      }
    if (d.seal && issuer)
      items.push(
        ...squareSeal(
          issuer.replace(/[^\p{L}]/gu, '').slice(0, 9),
          W - M - 96 - estimateTextWidth(issuer, K.size * 0.8),
          y - 62,
          118,
          d.accent,
          3,
        ).map((s2): Shape => ({ type: 'group', opacity: 0.8, items: [s2] })),
      );
  }
  if (d.scrawl.trim()) {
    const s = fitSize(d.scrawl.trim(), 92, inner * 0.9);
    y += 24;
    items.push({
      type: 'group',
      x: M + 10,
      y: y + s * 0.55,
      rotate: -5,
      items: [text(d.scrawl.trim(), 0, 0, s, { fill: d.accent, family: HAND, opacity: 0.92 })],
    });
    y += s * 1.35;
  }
  if (d.print)
    items.push(
      ...fingerprint(W - 120, y - 70, 118, d.accent, d.seed),
      ...fingerprint(W - 210, y - 40, 104, d.accent, d.seed + 7),
    );
  const H = Math.round(y + 76);
  if (d.look === 'hotel')
    items.push(
      rect(34, 34, W - 68, H - 68, { stroke: d.accent, width: 3 }),
      rect(44, 44, W - 88, H - 88, { stroke: d.accent, width: 1.2 }),
    );
  if (note)
    items.unshift(
      ...Array.from({ length: Math.floor(H / lead) }, (_, i) =>
        line(0, (i + 1) * lead + 40, W, (i + 1) * lead + 40, {
          stroke: mix(d.paper, '#4a7fae', 0.35),
          width: 1.4,
        }),
      ),
      line(64, 0, 64, H, { stroke: mix(d.paper, '#c0392b', 0.4), width: 2 }),
    );
  const board = d.look === 'board';
  return {
    width: W + PAD * 2,
    height: H + PAD * 2 + (board ? 90 : 0),
    items: [
      ...(board
        ? [0.16, 0.84].map((k) =>
            rect(PAD + W * k - 20, PAD + 20, 40, H + 90, {
              fill: linear(
                PAD + W * k - 20,
                0,
                PAD + W * k + 20,
                0,
                [0, '#6b4a2c'],
                [0.5, '#8a6440'],
                [1, '#573a20'],
              ),
            }),
          )
        : []),
      ...shadow(PAD + 4, PAD + 6, W - 8, H - 10),
      {
        type: 'group',
        x: PAD,
        y: PAD,
        items: board
          ? boardSheet(W, H, d, items)
          : paperSheet(
              W,
              H,
              { color: d.paper, wear: d.wear, seed: `notice${d.seed}`, folds: note || d.wear > 45 },
              items,
            ),
      },
      ...(d.look === 'office' || d.look === 'school'
        ? [
            [PAD + 40, PAD + 48],
            [PAD + W - 40, PAD + 48],
          ].flatMap(([x, y2]) => pin(x!, y2!, d.accent))
        : []),
    ],
  };
}
const pin = (x: number, y: number, color: string): Shape[] => [
  circle(x + 3, y + 6, 13, { fill: '#000000', opacity: 0.25 }),
  circle(x, y, 13, { fill: mix(color, '#000000', 0.15) }),
  circle(x - 3, y - 4, 5, { fill: '#ffffff', opacity: 0.55 }),
];
/** 塗黑：印刷的用直條，手寫的用來回塗 */
function blackout(x: number, w: number, size: number, seed: string, messy: boolean): Shape {
  const r = createRandom(`black-${seed}`);
  const h = size * 1.06;
  if (!messy) return rect(x, -h / 2 + r.signed() * 1.5, w, h, { fill: '#101114', radius: 3 });
  let d = `M${x} ${-h * 0.3}`;
  const n = Math.max(4, Math.round(w / 9));
  for (let i = 1; i <= n; i++)
    d += `L${x + (i / n) * w} ${(i % 2 ? 1 : -1) * h * r.range(0.3, 0.5)}`;
  return {
    type: 'group',
    items: [
      rect(x, -h * 0.34, w, h * 0.68, { fill: '#14161f', radius: 8 }),
      path(d, { stroke: '#14161f', width: 9, cap: 'round', join: 'round' }),
    ],
  };
}
/** 漆過的鐵板：褪色、鏽、四角的螺絲 */
function boardSheet(w: number, h: number, d: NoticeDoc, content: readonly Shape[]): Shape[] {
  const r = createRandom(`board-${d.seed}`);
  const k = d.wear / 100;
  const clip = `M24 0H${w - 24}Q${w} 0 ${w} 24V${h - 24}Q${w} ${h} ${w - 24} ${h}H24Q0 ${h} 0 ${h - 24}V24Q0 0 24 0Z`;
  return [
    {
      type: 'group',
      clip,
      items: [
        rect(0, 0, w, h, {
          fill: linear(
            0,
            0,
            w,
            h,
            [0, mix(d.paper, '#ffffff', 0.08)],
            [1, mix(d.paper, '#000000', 0.12)],
          ),
        }),
        rect(18, 18, w - 36, h - 36, { stroke: d.ink, width: 5, radius: 14, opacity: 0.85 }),
        ...content,
        ...Array.from({ length: Math.round(k * 26) }, (): Shape => {
          const x =
            r.next() < 0.6 ? (r.next() < 0.5 ? r.range(0, 70) : w - r.range(0, 70)) : r.range(0, w);
          const y = r.range(0, h);
          const s = r.range(6, 30);
          return {
            type: 'group',
            opacity: 0.55,
            items: [
              circle(x, y, s, { fill: '#7a3f1c', opacity: 0.5 }),
              circle(x + s * 0.2, y + s * 0.1, s * 0.6, { fill: '#4e2510' }),
              rect(x - s * 0.18, y, s * 0.36, s * r.range(1.5, 5), {
                fill: '#7a3f1c',
                opacity: 0.45,
                radius: 4,
              }),
            ],
          };
        }),
      ],
    },
    ...[
      [38, 38],
      [w - 38, 38],
      [38, h - 38],
      [w - 38, h - 38],
    ].flatMap(([x, y]): Shape[] => [
      circle(x!, y!, 11, { fill: '#b9bcc0', stroke: '#55585c', width: 2 }),
      line(x! - 7, y! - 3, x! + 7, y! + 3, { stroke: '#55585c', width: 2.5 }),
    ]),
  ];
}
export const noticeText = (d: NoticeDoc): string =>
  [
    d.title.trim() || S.name,
    d.intro.trim(),
    ...parseRules(d.rules, MAX_RULES).map((v) => plainRule(v, d.numbering)),
    d.outro.trim(),
    [d.issuer.trim(), d.date.trim()].filter(Boolean).join('　'),
    d.scrawl.trim() ? `（手寫）${d.scrawl.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

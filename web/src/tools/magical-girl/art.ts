import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, num, wrapEstimated } from '@/core/vector';
import { bow, charm, charmName, twinkle } from '@/core/vector/charms';
import { heroine, WEAPON_LABEL } from '@/core/vector/heroine';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  path,
  polygon,
  radial,
  rect,
  text,
} from '@/core/vector/kit';
import type { FieldId, Girl, GirlDoc } from './model';
import { bondPair, FIELD_LABEL, shownFields } from './strings';

export const ROUND_FONT = 'Huninn';
const ROUND = `"${ROUND_FONT}", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;

export const CARD = { width: 1280, height: 860 };
export function cardPicture(g: Girl, dark: boolean, secrets: boolean): Picture {
  const { width: W, height: H } = CARD;
  const paper = dark ? '#1b1626' : '#fffafc';
  const ink = dark ? '#f3ecfa' : '#33263f';
  const soft = dark ? '#a99bbd' : '#8a7a98';
  const tint = dark
    ? mix(g.main, '#ffffff', 0.25)
    : mix(g.main, '#30103c', lightness(g.main) > 0.6 ? 0.36 : 0.14);
  const P = 470;
  const r = createRandom(`card-${g.title}`);
  const deco: Shape[] = Array.from({ length: 16 }, () =>
    charm(
      g.charm,
      r.range(10, P - 10),
      r.range(10, H - 10),
      r.range(18, 54),
      { fill: '#ffffff', opacity: r.range(0.18, 0.5) },
      r.range(-30, 30),
    ),
  );
  const X = P + 52;
  const wide = W - X - 56;
  const rows = shownFields(secrets).filter(
    (f): f is FieldId => !['name', 'title', 'call'].includes(f) && !!g[f].trim(),
  );
  const top = 246;
  const say = wrapEstimated(g.call, 29, wide - 90).slice(0, 2);
  const bottom = H - (say[0] ? 150 : 50);
  const step = (bottom - top) / Math.max(5, rows.length);
  const tag = (t: string, x: number): Shape[] => {
    const w = estimateTextWidth(t, 22) + 34;
    return [
      rect(x, 176, w, 38, { fill: alpha(g.main, dark ? 0.32 : 0.16), radius: 19 }),
      text(t, x + w / 2, 196, 22, { anchor: 'middle', fill: tint, weight: 700, family: ROUND }),
    ];
  };
  const tags = [`象徵・${charmName(g.charm)}`, `武器・${WEAPON_LABEL[g.weapon]}`];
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
          [0, mix(g.main, '#ffffff', dark ? 0.02 : 0.38)],
          [1, mix(g.sub, dark ? '#160d24' : '#ffffff', dark ? 0.6 : 0.3)],
        ),
      }),
      circle(P / 2, 400, 330, {
        fill: radial(
          P / 2,
          400,
          330,
          [0, alpha('#ffffff', dark ? 0.35 : 0.8)],
          [1, alpha('#ffffff', 0)],
        ),
      }),
      ...deco,
      charm(g.charm, P / 2, 410, 520, { fill: '#ffffff', opacity: dark ? 0.16 : 0.42 }),
      {
        type: 'group',
        clip: `M0 0H${P}V${H}H0Z`,
        items: [{ type: 'group', x: P / 2 + 22, y: 512, scale: 1.04, items: heroine(g) }],
      },
      twinkle(70, 700, 30, '#ffffff', 0.9),
      twinkle(400, 120, 40, '#ffffff', 0.9),
      twinkle(428, 176, 18, '#ffffff', 0.9),
      rect(P, 0, 8, H, { fill: g.main }),
      line(P + 16, 0, P + 16, H, { stroke: g.sub, width: 3, dash: [4, 12], cap: 'round' }),
      text(g.title, X, 92, fitSize(g.title, 66, wide), { fill: tint, weight: 700, family: ROUND }),
      text(g.name, X + 2, 148, 28, { fill: soft, weight: 500 }),
      ...tag(tags[0]!, X),
      ...tag(tags[1]!, X + estimateTextWidth(tags[0]!, 22) + 48),
      ...rows.flatMap((f, i): Shape[] => {
        const y = top + step * (i + 0.5);
        const lines = wrapEstimated(g[f], 28, wide - 140).slice(0, 2);
        const hide = f === 'wish' || f === 'price';
        return [
          ...(i
            ? [
                line(X, y - step / 2, W - 56, y - step / 2, {
                  stroke: g.main,
                  width: 2,
                  dash: [2, 9],
                  cap: 'round',
                  opacity: 0.5,
                }),
              ]
            : []),
          charm(g.charm, X + 11, y, 22, { fill: hide ? g.sub : g.main }),
          text(FIELD_LABEL[f], X + 32, y, 23, {
            fill: hide ? (dark ? mix(g.sub, '#ffffff', 0.4) : mix(g.sub, '#30103c', 0.25)) : tint,
            weight: 700,
            family: ROUND,
          }),
          ...lines.map((l, j) =>
            text(l, X + 144, y + (j - (lines.length - 1) / 2) * 35, 28, { fill: ink }),
          ),
        ];
      }),
      ...(say[0]
        ? [
            rect(X, H - 132, wide, 92, { fill: alpha(g.main, dark ? 0.28 : 0.14), radius: 46 }),
            ...say.map((l, j) =>
              text(
                `${j ? '' : '「'}${l}${j === say.length - 1 ? '」' : ''}`,
                X + wide / 2,
                H - 86 + (j - (say.length - 1) / 2) * 38,
                29,
                { anchor: 'middle', fill: tint, weight: 700, family: ROUND },
              ),
            ),
            bow(W - 78, H - 128, 76, g.sub, { tails: 40, rotate: 12 }),
          ]
        : []),
    ],
  };
}

/** 隊伍圖：一人一條斜的色帶，下面寫關係 */
export function teamPicture(d: GirlDoc): Picture {
  const n = d.team.length;
  const cell = n > 5 ? 290 : 330;
  const W = Math.max(960, n * cell + 60);
  const dark = d.tone === 'dark';
  const rows = d.bonds.filter((b) => b.trim()).length;
  const V = 900;
  const cols = W > 1300 ? 2 : 1;
  const H = V + (rows ? 56 + Math.ceil(d.bonds.length / cols) * 48 + 30 : 0);
  const slant = 70;
  const band = W / n;
  const items: Shape[] = [];
  const paper = dark ? '#15101f' : '#fffafc';
  const ink = dark ? '#f0e8f8' : '#3a2c46';
  d.team.forEach((g, i) => {
    const x0 = i * band;
    const a = i ? slant / 2 : -slant * 2;
    const b = i === n - 1 ? slant * 2 : slant / 2;
    const clip = polygon([
      [x0 + a, 0],
      [x0 + band + b, 0],
      [x0 + band - (i === n - 1 ? -b : b), V],
      [x0 - (i ? a : -a), V],
    ]);
    const r = createRandom(`team-${g.title}-${i}`);
    const cx = x0 + band / 2;
    items.push({
      type: 'group',
      clip,
      items: [
        rect(x0 - 200, 0, band + 400, V, {
          fill: linear(
            0,
            0,
            0,
            V,
            [0, mix(g.main, '#ffffff', dark ? 0.05 : 0.5)],
            [1, mix(g.main, dark ? '#120a1c' : '#ffffff', dark ? 0.7 : 0.08)],
          ),
        }),
        ...Array.from({ length: 12 }, () =>
          charm(
            g.charm,
            r.range(x0 - 20, x0 + band + 20),
            r.range(0, V),
            r.range(22, 70),
            { fill: '#ffffff', opacity: r.range(0.14, 0.42) },
            r.range(-30, 30),
          ),
        ),
        circle(cx, 420, 260, {
          fill: radial(
            cx,
            420,
            260,
            [0, alpha('#ffffff', dark ? 0.3 : 0.75)],
            [1, alpha('#ffffff', 0)],
          ),
        }),
      ],
    });
    if (i) items.push(line(x0 + slant / 2, 0, x0 - slant / 2, V, { stroke: paper, width: 10 }));
  });
  const k = Math.min(1, (band / 330) * 0.88);
  d.team.forEach((g, i) => {
    const cx = i * band + band / 2;
    items.push({
      type: 'group',
      x: cx + 14,
      y: 492 + (i % 2 ? 22 : 0),
      scale: k,
      items: heroine(g),
    });
  });
  d.team.forEach((g, i) => {
    const w = band - 34;
    const cx = Math.max(w / 2 + 14, i * band + band / 2 - slant * 0.38);
    items.push(
      rect(cx - w / 2, V - 118, w, 92, { fill: paper, radius: 20, opacity: 0.94 }),
      text(g.title, cx, V - 84, fitSize(g.title, 32, w - 28), {
        anchor: 'middle',
        weight: 700,
        family: ROUND,
        fill: dark
          ? mix(g.main, '#ffffff', 0.4)
          : mix(g.main, '#30103c', lightness(g.main) > 0.6 ? 0.4 : 0.16),
      }),
      text(g.name, cx, V - 48, 22, { anchor: 'middle', fill: ink }),
      charm(g.charm, cx, V - 124, 40, { fill: g.main, stroke: paper, width: 16 }),
    );
  });
  if (rows) {
    items.push(rect(0, V, W, H - V, { fill: paper }));
    const list = d.bonds.map((b, i) => ({ b, pair: bondPair(d, i) })).filter((v) => v.b.trim());
    const cw = (W - 100) / cols;
    list.forEach(({ b, pair: [p, q] }, i) => {
      const x = 50 + (i % cols) * cw;
      const y = V + 64 + Math.floor(i / cols) * 48;
      const who = `${p.name} → ${q.name}`;
      items.push(
        circle(x + 9, y, 9, { fill: p.main }),
        path(`M${num(x + 26)} ${y - 9}L${num(x + 40)} ${y}L${num(x + 26)} ${y + 9}Z`, {
          fill: q.main,
        }),
        text(who, x + 54, y, 22, { fill: ink, weight: 700, family: ROUND }),
        text(
          b,
          x + 66 + estimateTextWidth(who, 22) + 10,
          y,
          fitSize(b, 22, cw - 90 - estimateTextWidth(who, 22)),
          { fill: ink },
        ),
      );
    });
  }
  return { width: W, height: H, background: paper, items };
}

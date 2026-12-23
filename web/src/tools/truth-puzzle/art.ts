import type { Picture, Shape } from '@/core/vector';
import { PICTURE_SERIF, wrapEstimated } from '@/core/vector';
import { circle, createRandom, fitSize, mix, path, rect, shadow, text } from '@/core/vector/kit';
import type { Look, TruthDoc } from './model';
import type { Truth } from './rules';
import { claimText, nameAt, ruleText, S } from './strings';

export const LOOK: Record<
  Look,
  { bg: string; card: string; ink: string; soft: string; accent: string; bubble: string }
> = {
  file: {
    bg: '#d9d3c4',
    card: '#fbf8ef',
    ink: '#25221c',
    soft: '#6b6455',
    accent: '#8a2f28',
    bubble: '#ece5d3',
  },
  tavern: {
    bg: '#5a3d25',
    card: '#f0dfb8',
    ink: '#33210f',
    soft: '#6f5430',
    accent: '#7d3c12',
    bubble: '#fbf0d4',
  },
  dark: {
    bg: '#14161c',
    card: '#232731',
    ink: '#eef0f4',
    soft: '#a2a9b8',
    accent: '#e0a93a',
    bubble: '#323845',
  },
};
/** 半身的剪影，中心在 (0, 0)、半徑約 60；同一個名字每次都一樣 */
export function faceShapes(name: string, i: number, look: Look): Shape[] {
  const c = LOOK[look];
  const r = createRandom(`face-${name}-${i}`);
  const back = mix(c.card, c.accent, r.range(0.12, 0.34));
  const dark = mix(c.ink, c.accent, r.range(0, 0.3));
  const body = look === 'dark' ? mix('#0c0e13', c.accent, r.range(0.05, 0.25)) : dark;
  const p = (d: string): Shape => path(d, { fill: body });
  const hair = r.int(0, 4);
  return [
    circle(0, 0, 60, { fill: back }),
    {
      type: 'group',
      clip: 'M-60 0A60 60 0 1 1 60 0A60 60 0 1 1 -60 0Z',
      items: [
        p('M-52 66C-50 34 -26 26 0 26C26 26 50 34 52 66Z'),
        rect(-9, 12, 18, 20, { fill: body }),
        p('M-22 -8C-22 -34 22 -34 22 -8C22 12 12 24 0 24C-12 24 -22 12 -22 -8Z'),
        [
          p('M-26 -6C-32 -46 32 -46 26 -6C22 -22 -10 -26 -26 -6Z'),
          p('M-28 24C-36 -48 36 -48 28 24L20 22L20 -14L-20 -14L-20 22Z'),
          p('M-24 -16C-20 -40 20 -40 24 -16ZM-8 -36A11 11 0 1 1 8 -36A11 11 0 1 1 -8 -36Z'),
          p('M-42 -20C-20 -28 20 -28 42 -20L40 -15L-40 -15ZM-22 -22L-18 -46L18 -46L22 -22Z'),
          p('M-27 -8C-30 -40 -4 -46 6 -38C24 -42 32 -22 25 -4C20 -18 4 -24 -27 -8Z'),
        ][hair]!,
      ],
    },
    circle(0, 0, 60, { stroke: c.accent, width: 3 }),
  ];
}
const W = 1240;
const PAD = 56;
export function truthPicture(d: TruthDoc, t: Truth, answer: boolean): Picture {
  const c = LOOK[d.look];
  const n = t.claims.length;
  const cols = 2;
  const cw = (W - PAD * 2 - 28) / cols;
  const ch = answer ? 216 : 178;
  const intro = d.intro.trim() ? wrapEstimated(d.intro.trim(), 26, W - PAD * 2 - 60) : [];
  const top = 150 + intro.length * 40 + 24;
  const rows = Math.ceil(n / cols);
  const H = top + rows * (ch + 24) + 100;
  const title = d.title.trim() || S.name;
  const items: Shape[] = [
    text(title, PAD, 78, fitSize(title, 50, W - PAD * 2 - (answer ? 170 : 0)), {
      weight: 700,
      fill: d.look === 'file' ? c.ink : d.look === 'dark' ? c.ink : '#f6e6c3',
      family: PICTURE_SERIF,
    }),
    ...(answer
      ? [
          text('主持人看的解答', W - PAD, 78, 24, {
            anchor: 'end',
            fill: d.look === 'tavern' ? '#ffd98a' : c.accent,
          }),
        ]
      : []),
    ...intro.map((l, i) =>
      text(l, PAD, 142 + i * 40, 26, {
        fill: d.look === 'tavern' ? '#ead3a4' : c.soft,
        family: PICTURE_SERIF,
      }),
    ),
  ];
  t.claims.forEach((claim, i) => {
    /* 單數時最後一張放中間 */
    const last = i === n - 1 && n % 2 === 1;
    const x = last ? (W - cw) / 2 : PAD + (i % cols) * (cw + 28);
    const y = top + Math.floor(i / cols) * (ch + 24);
    const name = nameAt(d.names, i);
    const lines = wrapEstimated(claimText(claim, i, d.names, t.mode), 28, cw - 220).slice(0, 3);
    const lie = t.answer.liars[i];
    items.push(
      ...shadow(x, y, cw, ch, { size: 12, dy: 5, radius: 10 }),
      rect(x, y, cw, ch, { fill: c.card, radius: 10 }),
      { type: 'group', x: x + 84, y: y + 76, items: faceShapes(name, i, d.look) },
      text(name, x + 84, y + 156, fitSize(name, 25, 146), {
        anchor: 'middle',
        weight: 700,
        fill: c.ink,
      }),
      path(
        `M${x + 176} ${y + 24}H${x + cw - 22}V${y + 154}H${x + 176}V${y + 104}L${x + 154} ${y + 84}L${x + 176} ${y + 76}Z`,
        { fill: c.bubble, join: 'round', stroke: mix(c.bubble, c.ink, 0.25), width: 2 },
      ),
      ...lines.map((l, k) =>
        text(l, x + 198, y + 89 + (k - (lines.length - 1) / 2) * 40, 28, {
          fill: c.ink,
          family: PICTURE_SERIF,
        }),
      ),
    );
    if (answer) {
      const kind = t.mode === 'kinds' ? (lie ? '騙子' : '老實人') : lie ? '說謊' : '真話';
      items.push(
        text(kind, x + 176, y + 187, 27, { weight: 700, fill: lie ? c.accent : '#3f8f5b' }),
        ...(t.answer.who === i
          ? [
              rect(x + cw - 150, y + 168, 128, 38, { fill: c.accent, radius: 6 }),
              text('是他做的', x + cw - 86, y + 187, 24, {
                anchor: 'middle',
                weight: 700,
                fill: d.look === 'dark' ? '#17181b' : '#ffffff',
              }),
            ]
          : []),
      );
    }
  });
  const rule = ruleText(t, n);
  items.push(
    text(rule, W / 2, H - 58, fitSize(rule, 28, W - PAD * 2), {
      anchor: 'middle',
      weight: 700,
      fill: d.look === 'tavern' ? '#ffd98a' : c.accent,
    }),
  );
  return { width: W, height: H, background: c.bg, items };
}

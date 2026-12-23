import type { Picture, Shape } from '@/core/vector';
import { PICTURE_SERIF, wrapEstimated } from '@/core/vector';
import {
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  path,
  rect,
  text,
} from '@/core/vector/kit';
import type { Era, Npc } from './model';
import { ERA_LABEL, FIELD_LABEL, shownFields } from './strings';

const TONE: Record<
  Era,
  { paper: string; ink: string; soft: string; accent: string; back: string }
> = {
  modern: { paper: '#fbfaf6', ink: '#23272e', soft: '#7b8089', accent: '#d9583b', back: '#dfe5e8' },
  twenties: {
    paper: '#f3e8cd',
    ink: '#2c2118',
    soft: '#8b7550',
    accent: '#8c3b26',
    back: '#dccaa0',
  },
  fantasy: {
    paper: '#efe3c6',
    ink: '#2b2418',
    soft: '#86744c',
    accent: '#3f6a4c',
    back: '#d3c79c',
  },
  scifi: { paper: '#161c29', ink: '#e8eef8', soft: '#8494b0', accent: '#46c7d8', back: '#243044' },
};
/** 剪影：頭、頭髮、帽子、衣領；中心 (0, 0) 是臉的中間，寬高約 300 × 360 */
export function bust(n: Npc, dark: string, back: string, accent: string): Shape[] {
  const r = createRandom(`bust-${n.seed}`);
  const old = /六十|七十/.test(n.age);
  const hair = old
    ? mix(dark, back, 0.62)
    : mix(dark, r.pick(['#5a3a22', '#2b2b33', '#7a4a26', '#1b1b1f']), 0.6);
  const face = mix(back, dark, 0.42);
  const coat = mix(dark, back, 0.1);
  const wide = r.range(0.92, 1.12);
  const p = (d: string, fill: string): Shape => path(d, { fill });
  const g = (items: Shape[]): Shape => ({ type: 'group', items });
  const long = n.gender === 'female' ? r.next() < 0.62 : r.next() < 0.1;
  const style = r.int(0, 3);
  const hat = r.next() < { modern: 0.22, twenties: 0.62, fantasy: 0.45, scifi: 0.3 }[n.era];
  const glasses = r.next() < 0.26;
  const beard = n.gender === 'male' && r.next() < 0.36;
  const out: Shape[] = [];
  /* 後面的頭髮 */
  if (long)
    out.push(
      p(
        style % 2
          ? 'M-84 -40C-104 60 -96 120 -74 168L74 168C96 120 104 60 84 -40Z'
          : 'M-80 -30C-92 30 -90 84 -98 112C-60 132 60 132 98 112C90 84 92 30 80 -30Z',
        hair,
      ),
    );
  if (n.era === 'fantasy' && !hat && r.next() < 0.5)
    out.push(
      p(
        'M-112 70C-126 -60 -70 -134 0 -134C70 -134 126 -60 112 70L150 220L-150 220Z',
        mix(coat, accent, 0.35),
      ),
    );
  /* 肩膀、脖子 */
  out.push(
    p(
      `M${-168 * wide} 262C${-162 * wide} 176 ${-96 * wide} 150 -34 134L34 134C${96 * wide} 150 ${162 * wide} 176 ${168 * wide} 262Z`,
      coat,
    ),
  );
  out.push(p('M-31 60L-33 142C-18 162 18 162 33 142L31 60Z', mix(face, dark, 0.22)));
  /* 衣領 */
  if (n.era === 'twenties')
    out.push(
      p('M-36 134L0 176L36 134L52 146L16 262L-16 262L-52 146Z', mix(back, '#ffffff', 0.55)),
      p(
        n.gender === 'male'
          ? 'M-9 170L9 170L14 184L8 262L-8 262L-14 184Z'
          : 'M-20 166L0 176L20 166L20 190L0 180L-20 190Z',
        accent,
      ),
    );
  else if (n.era === 'fantasy')
    out.push(
      p('M-52 138C-30 178 30 178 52 138L64 150C36 200 -36 200 -64 150Z', accent),
      circle(0, 184, 9, { fill: mix(accent, '#ffffff', 0.55) }),
    );
  else if (n.era === 'scifi')
    out.push(
      p(
        'M-46 118L-54 158C-24 180 24 180 54 158L46 118C20 134 -20 134 -46 118Z',
        mix(coat, '#ffffff', 0.16),
      ),
      rect(-98, 206, 44, 10, { fill: accent }),
      rect(-98, 222, 26, 6, { fill: accent, opacity: 0.6 }),
    );
  else
    out.push(
      p(
        style < 2
          ? 'M-38 136L0 182L38 136L50 144L6 222L-6 222L-50 144Z'
          : 'M-44 138C-24 172 24 172 44 138L54 144C28 188 -28 188 -54 144Z',
        mix(coat, accent, 0.65),
      ),
    );
  /* 臉與耳朵 */
  out.push(circle(-66, 8, 14, { fill: face }), circle(66, 8, 14, { fill: face }));
  out.push(
    p(
      `M-66 -30C-68 -92 68 -92 66 -30C68 32 ${44 * wide} 92 0 96C${-44 * wide} 92 -68 32 -66 -30Z`,
      face,
    ),
  );
  if (beard)
    out.push(
      p(
        style < 2
          ? 'M-65 10C-60 78 -36 124 0 126C36 124 60 78 65 10C52 44 30 48 0 46C-30 48 -52 44 -65 10Z'
          : 'M-34 44C-20 34 20 34 34 44C28 58 14 54 0 52C-14 54 -28 58 -34 44Z',
        hair,
      ),
    );
  /* 頭髮 */
  const bald = n.gender === 'male' && old && r.next() < 0.5;
  if (bald)
    out.push(
      p(
        'M-70 14C-80 -14 -76 -40 -64 -48C-60 -26 -62 -6 -60 14ZM70 14C80 -14 76 -40 64 -48C60 -26 62 -6 60 14Z',
        hair,
      ),
    );
  else
    out.push(
      p(
        [
          'M-76 6C-92 -84 -50 -122 6 -120C64 -118 92 -78 76 6C68 -28 58 -46 40 -58C4 -38 -40 -40 -58 -50C-66 -34 -70 -16 -76 6Z',
          'M-74 10C-96 -70 -62 -126 0 -124C62 -126 96 -70 74 10C70 -20 66 -44 44 -66C20 -52 -20 -52 -44 -66C-66 -44 -70 -20 -74 10Z',
          'M-72 2C-94 -60 -78 -118 -20 -122C-8 -138 40 -136 54 -112C88 -98 88 -46 72 4C68 -30 60 -52 30 -62C6 -52 -30 -58 -50 -44C-62 -30 -68 -16 -72 2Z',
          'M-76 34C-98 -60 -66 -120 0 -120C66 -120 98 -60 76 34C70 6 68 -20 62 -38C20 -26 -20 -26 -62 -38C-68 -20 -70 6 -76 34Z',
        ][style]!,
        hair,
      ),
    );
  if (hat) {
    const band = mix(accent, dark, 0.2);
    if (n.era === 'twenties' && n.gender === 'female')
      out.push(
        p('M-84 -18C-94 -104 -52 -142 0 -142C52 -142 94 -104 84 -18C40 -40 -40 -40 -84 -18Z', coat),
        p('M-86 -20C-40 -44 40 -44 86 -20L85 -40C40 -64 -40 -64 -85 -40Z', band),
      );
    else if (n.era === 'twenties')
      out.push(
        p('M-128 -44C-70 -70 70 -70 128 -44C80 -28 -80 -28 -128 -44Z', coat),
        p(
          'M-78 -52C-78 -128 -58 -150 -14 -140C0 -132 20 -146 40 -142C70 -136 78 -108 78 -52Z',
          coat,
        ),
        p('M-78 -52L-78 -74C-30 -88 30 -88 78 -74L78 -52C30 -66 -30 -66 -78 -52Z', band),
      );
    else if (n.era === 'fantasy')
      out.push(
        p('M-150 -34C-80 -66 80 -66 150 -34C90 -18 -90 -18 -150 -34Z', coat),
        p('M-76 -44C-66 -110 -30 -170 46 -190C36 -160 74 -100 78 -44Z', coat),
        p('M-76 -42L-73 -64C-30 -78 34 -78 76 -62L78 -42C30 -58 -30 -58 -76 -42Z', band),
      );
    else if (n.era === 'scifi')
      out.push(
        p(
          'M-84 -22C-92 -110 -50 -140 0 -140C50 -140 92 -110 84 -22L64 -30C50 -58 -50 -58 -64 -30Z',
          mix(coat, '#ffffff', 0.12),
        ),
        rect(-70, -62, 140, 16, { fill: accent, radius: 8 }),
      );
    else
      out.push(
        p('M-82 -34C-88 -108 -46 -134 0 -134C46 -134 88 -108 82 -34Z', coat),
        p('M-20 -40C30 -52 96 -46 128 -24C92 -20 30 -22 -20 -28Z', mix(coat, '#000000', 0.25)),
      );
  }
  if (glasses) {
    const st = { stroke: mix(dark, '#000000', 0.3), width: 5 };
    out.push(
      circle(-28, 2, 20, st),
      circle(28, 2, 20, st),
      line(-8, 2, 8, 2, st),
      line(-48, 0, -66, -6, st),
      line(48, 0, 66, -6, st),
    );
  } else if (n.era === 'scifi' && r.next() < 0.45)
    out.push(
      p('M10 -12L50 -12L52 12L14 12Z', accent),
      line(52, 0, 68, 2, { stroke: accent, width: 5 }),
    );
  return [g(out)];
}
export const CARD = { width: 1200, height: 780 };
export function cardPicture(n: Npc, secrets: boolean): Picture {
  const { width: W, height: H } = CARD;
  const c = TONE[n.era];
  const rows = shownFields(secrets).filter(
    (f) => !['name', 'age', 'job', 'line'].includes(f) && n[f].trim(),
  );
  const X = 440;
  const wide = W - X - 60;
  const top = 236;
  const step = (H - top - 40) / Math.max(5, rows.length);
  const dark = n.era === 'scifi' ? '#0a0e17' : c.ink;
  const say = wrapEstimated(n.line, 27, 300).slice(0, 5);
  return {
    width: W,
    height: H,
    background: c.paper,
    items: [
      rect(0, 0, 380, H, { fill: linear(0, 0, 0, H, [0, c.back], [1, mix(c.back, dark, 0.22)]) }),
      circle(190, 230, 158, { fill: n.era === 'scifi' ? '#30405c' : mix(c.back, '#ffffff', 0.42) }),
      {
        type: 'group',
        clip: 'M0 0H380V470H0Z',
        items: [
          {
            type: 'group',
            x: 190,
            y: 236,
            scale: 0.93,
            items: bust(
              n,
              n.era === 'scifi' ? '#0f1420' : dark,
              n.era === 'scifi' ? '#7f8ea8' : mix(c.back, '#ffffff', 0.2),
              c.accent,
            ),
          },
        ],
      },
      rect(0, 470, 380, 6, { fill: c.accent }),
      ...say.map((l, i) =>
        text(l, 190, 470 + (H - 470) / 2 + (i - (say.length - 1) / 2) * 44, 28, {
          anchor: 'middle',
          fill: n.era === 'scifi' ? c.ink : dark,
          family: PICTURE_SERIF,
          weight: 700,
        }),
      ),
      text(n.name, X, 88, fitSize(n.name, 66, wide - 130), {
        fill: c.ink,
        weight: 700,
        family: PICTURE_SERIF,
      }),
      text(ERA_LABEL[n.era], W - 60, 60, 22, { anchor: 'end', fill: c.soft }),
      text(`${n.age}　${n.job}`, X, 160, fitSize(`${n.age}　${n.job}`, 30, wide), { fill: c.soft }),
      line(X, 204, W - 60, 204, { stroke: c.accent, width: 4 }),
      ...rows.flatMap((f, i): Shape[] => {
        const y = top + step * (i + 0.5);
        const lines = wrapEstimated(n[f], 30, wide - 150).slice(0, 2);
        const hide = f === 'want' || f === 'secret';
        return [
          ...(i
            ? [
                line(X, y - step / 2, W - 60, y - step / 2, {
                  stroke: c.soft,
                  width: 1,
                  opacity: 0.35,
                }),
              ]
            : []),
          text(FIELD_LABEL[f], X, y, 24, { fill: hide ? c.accent : c.soft, weight: 700 }),
          ...lines.map((l, j) =>
            text(l, X + 134, y + (j - (lines.length - 1) / 2) * 38, 30, { fill: c.ink }),
          ),
        ];
      }),
    ],
  };
}

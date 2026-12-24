import { figureLayers } from '@/core/figure/art';
import type { Picture, Shape } from '@/core/vector';
import { PICTURE_SERIF, wrapEstimated } from '@/core/vector';
import { circle, fitSize, line, linear, mix, rect, text } from '@/core/vector/kit';
import { npcPerson } from './face';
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
            y: 258,
            scale: 0.4,
            items: figureLayers(npcPerson(n)).flatMap((l) => l.items),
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

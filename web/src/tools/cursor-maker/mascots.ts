/** 縮放游標中間的小臉；cx、cy 是中心，約 17 × 15 點 */
import type { MascotId } from './parts';
import {
  and,
  blend,
  ell,
  flipX,
  from,
  limb,
  line,
  lineOf,
  or,
  type Pix,
  poly,
  rect,
  shadeOf,
  stamp,
  sub,
} from './pix';
import { heart, star } from './props';

export const MASCOT_COLOR: Record<MascotId, string> = {
  cat: '#4a4656',
  dog: '#d9a066',
  rabbit: '#fdf6f2',
  fox: '#ea8a3e',
  bear: '#a9744a',
  panda: '#ffffff',
  wolf: '#8b95b5',
  frog: '#7fbf5a',
  chick: '#ffd95a',
  owl: '#9a7452',
  ghost: '#f0f4ff',
  slime: '#6fc7e8',
  skull: '#fff5e4',
  pumpkin: '#f08a2c',
  dragon: '#5fae8a',
  demon: '#b0445c',
  robot: '#b4bfd6',
  d20: '#7a5fc0',
  star: '#ffd04a',
  heart: '#ff6f91',
  none: '#ffffff',
};
/** blink：眼睛閉起來 */
export function drawMascot(
  p: Pix,
  id: MascotId,
  color: string,
  cx: number,
  cy: number,
  blink: boolean,
): void {
  if (id === 'none') return;
  const both = (m: Uint8Array) => or(m, flipX(m, cx));
  const pale = id === 'panda' || id === 'ghost' || id === 'rabbit' || id === 'skull';
  const o = {
    shade: 1,
    light: 1,
    ...(pale ? { line: '#6b6480', shadeColor: shadeOf(color, 0.18) } : {}),
  };
  const face = ell(cx, cy + 1, 7, 5.8);
  const dark = blend(lineOf(color), '#1b1220', 0.5);
  const light = '#ffffff';
  const onDark = id === 'cat' || id === 'demon' || id === 'd20';
  const eyes = (dx = 3, dy = 1, c = onDark ? '#fff3c9' : dark) => {
    const x = cx + dx;
    const y = cy + dy;
    p.paint(both(blink ? rect(x - 1, y + 1, 2, 1) : rect(x, y, 1, 3)), c);
    if (!blink && !onDark) p.paint(both(rect(x, y, 1, 1)), blend(c, '#ffffff', 0.5));
  };
  const tri = (h: number, w = 0) =>
    both(poly(cx - 7 - w, cy + 1, cx - 6.6 - w, cy - h, cx - 1, cy - 4));
  const nose = (c = dark, y = cy + 3) => p.paint(rect(cx, y, 1, 1), c);
  switch (id) {
    case 'cat':
      p.part(or(face, tri(8)), color, o).paint(
        both(rect(cx - 5, cy - 5, 1, 2)),
        blend(color, '#ff9fb0', 0.6),
      );
      eyes();
      nose('#ff9fb0');
      return;
    case 'fox':
      p.part(or(face, tri(9, 1)), color, o)
        .paint(and(face, both(ell(cx - 5, cy + 5, 4, 3))), '#fff6ea')
        .paint(both(rect(cx - 6, cy - 6, 1, 3)), dark);
      eyes();
      nose(dark, cy + 4);
      return;
    case 'wolf':
      p.part(
        or(face, tri(8, 1), both(poly(cx - 6, cy + 1, cx - 9, cy + 4, cx - 4, cy + 6))),
        color,
        o,
      ).paint(and(face, ell(cx, cy + 5, 4, 3)), '#f2f4fb');
      eyes();
      nose(dark, cy + 3);
      return;
    case 'dog':
      p.part(face, color, o)
        .part(both(ell(cx - 6.4, cy, 2.2, 4)), blend(color, '#5a3420', 0.5), { shade: 0 })
        .paint(ell(cx, cy + 4, 2.8, 2), '#fff6ea');
      eyes();
      nose();
      return;
    case 'rabbit':
      p.part(or(face, both(limb(cx - 3, cy - 4, cx - 4, cy - 10, 1.9))), color, o).paint(
        both(limb(cx - 3, cy - 5, cx - 4, cy - 9, 0.7)),
        '#ffb3c0',
      );
      eyes();
      p.paint(both(rect(cx - 5, cy + 4, 2, 1)), '#ffb3c0');
      nose('#ff8fa3');
      return;
    case 'bear':
    case 'panda': {
      p.part(
        both(ell(cx - 5.4, cy - 4, 2.6)),
        id === 'panda' ? '#3a3444' : color,
        id === 'panda' ? { shade: 0 } : o,
      ).part(face, color, o);
      if (id === 'panda') p.paint(both(ell(cx - 3, cy + 1.4, 1.9, 2.2)), '#3a3444');
      else p.paint(ell(cx, cy + 4, 2.6, 1.8), '#fbe5cb');
      eyes(3, 1, id === 'panda' ? '#ffffff' : dark);
      nose(dark, cy + 3);
      return;
    }
    case 'frog':
      p.part(or(face, both(ell(cx - 4, cy - 4, 2.8))), color, o).paint(
        both(ell(cx - 4, cy - 4, 1.6)),
        light,
      );
      p.paint(both(blink ? rect(cx - 5, cy - 4, 3, 1) : rect(cx - 4, cy - 4, 1, 2)), dark)
        .paint(or(line(cx - 3, cy + 3, cx - 1, cy + 4, cx + 1, cy + 4, cx + 3, cy + 3)), dark)
        .paint(both(rect(cx - 6, cy + 2, 2, 1)), '#ff9fb0');
      return;
    case 'chick':
      p.part(or(face, ell(cx, cy - 5, 1.4, 2)), color, o).part(
        poly(cx - 2, cy + 2, cx + 2.4, cy + 2, cx, cy + 5),
        '#ff9d3a',
        { shade: 0 },
      );
      eyes(4, 0);
      return;
    case 'owl':
      p.part(or(face, tri(7)), color, o)
        .paint(both(ell(cx - 3, cy + 1, 2.7)), '#fff3dc')
        .part(poly(cx - 1, cy + 2, cx + 1.4, cy + 2, cx, cy + 5), '#ffb03a', {
          line: '',
          shade: 0,
        });
      eyes(3, 0);
      return;
    case 'ghost':
      p.part(
        or(
          ell(cx, cy - 1, 6.4, 6),
          and(
            rect(cx - 6, cy - 1, 13, 9),
            from((x, y) => y < cy + 6 || (x - cx + 60) % 4 < 2),
          ),
        ),
        color,
        o,
      );
      eyes(2, -1);
      p.paint(both(rect(cx - 5, cy + 2, 2, 1)), '#ffb3c8');
      return;
    case 'slime':
      p.part(
        or(ell(cx, cy + 3, 7.6, 4.4), poly(cx - 5, cy + 2, cx + 5.4, cy + 2, cx + 1, cy - 7)),
        color,
        { shade: 2, light: 1 },
      ).paint(rect(cx - 3, cy - 1, 1, 2), light);
      eyes(3, 2);
      p.paint(rect(cx - 1, cy + 5, 3, 1), dark);
      return;
    case 'skull':
      p.part(or(ell(cx, cy - 0.4, 6.6, 5.6), rect(cx - 3, cy + 3, 7, 4)), color, o)
        .paint(both(blink ? rect(cx - 4, cy + 1, 3, 1) : ell(cx - 2.6, cy + 0.4, 1.7)), dark)
        .paint(
          or(rect(cx, cy + 3, 1, 1), rect(cx - 1, cy + 5, 1, 2), rect(cx + 1, cy + 5, 1, 2)),
          dark,
        );
      return;
    case 'pumpkin':
      p.part(limb(cx, cy - 4, cx + 1, cy - 7, 1), '#5f8a3c', { shade: 0 }).part(
        or(both(ell(cx - 4, cy + 1, 4, 5.4)), ell(cx, cy + 1, 4, 5.8)),
        color,
        { shade: 2, light: 1 },
      );
      p.paint(
        or(
          both(
            blink
              ? rect(cx - 4, cy + 1, 3, 1)
              : poly(cx - 5, cy + 2, cx - 3, cy - 2, cx - 1.4, cy + 2),
          ),
          stamp(cx - 4, cy + 4, ['#.##.##.#', '.#######.']),
        ),
        '#ffe27a',
      );
      return;
    case 'dragon':
      p.part(both(poly(cx - 5, cy - 2, cx - 7, cy - 9, cx - 2, cy - 4)), '#fff1cf', { shade: 0 })
        .part(or(face, both(poly(cx - 6, cy, cx - 10, cy + 1, cx - 6, cy + 4))), color, o)
        .paint(ell(cx, cy + 4, 4, 2.2), blend(color, '#ffffff', 0.45))
        .paint(both(rect(cx - 1, cy + 4, 1, 1)), dark);
      eyes(3, 0);
      return;
    case 'demon':
      p.part(both(poly(cx - 6, cy - 2, cx - 6, cy - 9, cx - 1.6, cy - 4)), '#3a2434', {
        shade: 0,
      }).part(face, color, o);
      eyes(3, 0);
      p.paint(line(cx - 3, cy + 4, cx + 3, cy + 4), dark).paint(
        both(rect(cx - 2, cy + 5, 1, 1)),
        light,
      );
      return;
    case 'robot':
      p.paint(line(cx, cy - 8, cx, cy - 5), lineOf(color))
        .part(ell(cx, cy - 8, 1.2), '#ff6f7f', { shade: 0 })
        .part(or(rect(cx - 7, cy - 4, 15, 11)), color, o)
        .paint(rect(cx - 5, cy - 1, 11, 5), '#2d3348')
        .paint(both(blink ? rect(cx - 3, cy + 1, 2, 1) : rect(cx - 3, cy, 2, 3)), '#7ff0e0')
        .paint(rect(cx - 2, cy + 5, 5, 1), shadeOf(color, 0.4));
      return;
    case 'd20': {
      const m = poly(
        cx,
        cy - 8,
        cx + 7.4,
        cy - 3.6,
        cx + 7.4,
        cy + 4.4,
        cx,
        cy + 8.6,
        cx - 7.4,
        cy + 4.4,
        cx - 7.4,
        cy - 3.6,
      );
      p.part(m, color, { shade: 0 }).paint(
        poly(cx, cy - 5, cx + 5.4, cy + 4, cx - 5.4, cy + 4),
        blend(color, '#ffffff', 0.32),
      );
      p.paint(
        and(
          m,
          or(
            line(cx, cy - 8, cx, cy - 5, cx - 5, cy + 4, cx + 5, cy + 4, cx, cy - 5),
            line(cx - 7, cy - 3, cx, cy - 5, cx + 7, cy - 3),
            line(cx - 7, cy + 4, cx - 5, cy + 4, cx, cy + 8, cx + 5, cy + 4, cx + 7, cy + 4),
          ),
        ),
        dark,
      );
      p.paint(both(blink ? rect(cx - 2, cy + 1, 2, 1) : rect(cx - 2, cy, 1, 2)), dark);
      return;
    }
    case 'star':
      p.part(star(cx, cy + 0.6, 9, 0.52), color, o);
      eyes(2, 0);
      return;
    case 'heart':
      p.part(heart(cx, cy, 7), color, o).paint(rect(cx - 5, cy - 4, 2, 2), light);
      eyes(2, 0);
      return;
  }
  p.paint(sub(face, face), color);
}

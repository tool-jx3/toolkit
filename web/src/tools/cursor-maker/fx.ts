/** 小人右上角會動的小符號（中心約在 (55, 9)），t 是 0～15 格 */
import type { FxId } from './parts';
import { ell, from, grow, limb, line, or, type Pix, poly, rect, sub } from './pix';
import { heart, star } from './props';

const INK = '#4a4058';
export function drawFx(p: Pix, id: FxId, t: number): void {
  const X = 55;
  const Y = 9;
  const up = (t % 16) / 16;
  const half = t % 8 < 4;
  const o = { shade: 0 };
  switch (id) {
    case 'none':
      return;
    case 'zzz': {
      const z = (x: number, y: number, s: number) => {
        const m = or(rect(x, y, s, 1), line(x + s - 1, y, x, y + s - 1), rect(x, y + s - 1, s, 1));
        p.paint(sub(grow(m), m), INK).paint(m, '#ffffff');
      };
      const n = Math.floor(t / 4);
      z(50, 15, 3);
      if (n > 0) z(54, 9, 4);
      if (n > 1) z(58, 2, 5);
      return;
    }
    case 'dots': {
      p.part(or(ell(X, Y, 7.4, 5), poly(50, 12, 54, 13, 49, 17)), '#ffffff', {
        line: INK,
        shade: 0,
      });
      const n = Math.floor(t / 4);
      for (let i = 0; i < 3; i++)
        if (i < n || n === 0) p.paint(rect(51 + i * 3, 8, 2, 2), n === 0 ? '#c9c2d3' : INK);
      return;
    }
    case 'ask':
      p.sprite(
        51,
        half ? 2 : 3,
        [
          '.KKKKK.',
          'KYYYYYK',
          'KYKKKYK',
          '.K.KYYK',
          '..KYYK.',
          '..KYK..',
          '..KKK..',
          '..KYK..',
          '..KKK..',
        ],
        { K: INK, Y: '#7fd0ff' },
      );
      return;
    case 'bang':
      p.sprite(
        53,
        half ? 1 : 2,
        ['KKKKK', 'KRRRK', 'KRRRK', 'KRRRK', 'KRRRK', '.KRK.', '.KKK.', 'KRRRK', 'KRRRK', '.KKK.'],
        { K: INK, R: '#ff5a6b' },
      );
      return;
    case 'sweat': {
      const y = Math.min(4, Math.floor(t / 2));
      const drop = (x: number, q: number, r: number) =>
        p
          .part(or(ell(x, q, r), poly(x - r, q, x + r, q, x, q - r * 2.4)), '#8fd8ff', {
            line: '#3f6d9c',
            shade: 0,
          })
          .paint(rect(x - 1, q, 1, 1), '#ffffff');
      drop(56, 9 + y, 2.3);
      drop(61, 15 + y, 1.4);
      return;
    }
    case 'heart':
      for (const [x, y, d] of [
        [54, 14, 0],
        [59, 11, 8],
      ] as const) {
        const q = (up + d / 16) % 1;
        if (q < 0.85)
          p.part(heart(x + Math.round(Math.sin(q * 9)), y - q * 9, 3.2), '#ff6f91', {
            line: '#8f2f50',
            shade: 0,
          });
      }
      return;
    case 'sparkle': {
      const pop = (x: number, y: number, r: number, d: number) => {
        const q = (t + d) % 16;
        const k = [0.4, 0.8, 1, 1, 0.8, 0.4, 0, 0, 0, 0, 0, 0][Math.floor(q * 0.75)]!;
        if (k) p.part(star(x, y, r * k + 1, 0.3, 4), '#fff2a0', { line: '#a8742a', shade: 0 });
      };
      pop(56, 8, 5.4, 0);
      pop(49, 3, 2.6, 5);
      pop(60, 17, 3, 10);
      return;
    }
    case 'note': {
      const y = half ? 0 : 1;
      p.part(
        or(
          ell(52, 13 + y, 2),
          ell(59, 11 + y, 2),
          rect(53, 4 + y, 1, 9),
          rect(60, 2 + y, 1, 9),
          poly(53, 4 + y, 61, 2 + y, 61, 5 + y, 53, 7 + y),
        ),
        '#ffffff',
        { line: INK, shade: 0 },
      );
      return;
    }
    case 'anger':
      p.sprite(
        50,
        half ? 3 : 4,
        [
          '..R...R..',
          '..R...R..',
          'RRR...RRR',
          '.........',
          '.........',
          '.........',
          'RRR...RRR',
          '..R...R..',
          '..R...R..',
        ],
        { R: '#f2415c' },
      );
      return;
    case 'spin': {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const k = (((Math.floor(t / 2) - i) % 8) + 8) % 8;
        const m = ell(X + Math.sin(a) * 5, Y - Math.cos(a) * 5, 1.1);
        p.paint(sub(grow(m), m), INK).paint(m, k === 0 ? '#ffffff' : k < 3 ? '#cfc8dd' : '#857c99');
      }
      return;
    }
    case 'bulb':
      p.part(or(ell(X, 7.6, 4.4), rect(53, 11, 5, 2)), half ? '#ffe36b' : '#fff6c4', {
        line: INK,
        shade: 0,
      })
        .part(rect(54, 13, 3, 2), '#a9a3b8', o)
        .paint(rect(53, 5, 1, 2), '#ffffff');
      if (half)
        p.paint(
          or(
            rect(55, 0, 1, 2),
            rect(48, 6, 2, 1),
            rect(61, 6, 2, 1),
            rect(50, 1, 1, 1),
            rect(60, 1, 1, 1),
          ),
          '#ffe36b',
        );
      return;
    case 'steam':
      for (const [x, d] of [
        [52, 0],
        [58, 8],
      ] as const) {
        const q = ((t + d) % 16) / 16;
        const r = 1.4 + q * 2.6;
        if (q < 0.9)
          p.part(ell(x + q * 2, 14 - q * 11, r, r * 0.9), '#ffffff', { line: '#a9a3b8', shade: 0 });
      }
      return;
    case 'dizzy':
      for (let i = 0; i < 3; i++) {
        const a = (t / 16) * Math.PI * 2 + (i * Math.PI * 2) / 3;
        p.part(star(41 + Math.cos(a) * 13, 11 + Math.sin(a) * 3.6, 3.8, 0.4), '#ffd84f', {
          line: '#9a6420',
          shade: 0,
        });
      }
      return;
    case 'snow':
      for (const [x, y] of [
        [24, 0],
        [52, 3],
        [60, 9],
        [57, 0],
        [46, 11],
        [30, 8],
      ] as const) {
        const q = (y + t) % 16;
        p.part(rect(x + (q % 8 < 4 ? 0 : 1), q + 1, 2, 2), '#ffffff', {
          line: '#8c9ac4',
          shade: 0,
        });
      }
      return;
    case 'petal':
      for (const [x, y] of [
        [50, 0],
        [58, 6],
        [54, 11],
        [26, 4],
      ] as const) {
        const q = (y + t) % 16;
        const w = Math.round(Math.sin(q * 0.8) * 2);
        p.part(ell(x + w, q + 2, q % 8 < 4 ? 1.8 : 1.2, q % 8 < 4 ? 1.2 : 1.8), '#ffb9cf', {
          line: '#b0587c',
          shade: 0,
        });
      }
      return;
    case 'flame': {
      const w = [0, 1, 0, -1][(t >> 1) % 4]!;
      p.part(poly(51, 12, 50, 8, 53 + w, 6, 54 + w, 1, 58, 5, 60, 9, 58, 14, 53, 14), '#6fb4ff', {
        line: '#34508f',
        shade: 0,
      }).paint(poly(53, 13, 53, 10, 55 + w, 6, 57, 10, 57, 13), '#e2f3ff');
      return;
    }
    case 'dice': {
      const y = [0, -2, -4, -5, -4, -2, 0, 0][t % 8]!;
      const k = Math.floor(t / 4) % 4;
      p.part(
        k % 2
          ? poly(55, 4 + y + 4, 60, 9 + y + 4, 55, 14 + y + 4, 50, 9 + y + 4)
          : rect(51, 9 + y, 9, 9),
        '#ffffff',
        { line: INK, shade: 1 },
      );
      p.paint(
        k % 2
          ? or(rect(54, 9 + y + 3, 2, 2))
          : or(rect(53, 11 + y, 1, 1), rect(57, 15 + y, 1, 1), rect(55, 13 + y, 1, 1)),
        '#e2445a',
      );
      return;
    }
    case 'ghosts': {
      const y = Math.round(Math.sin(up * Math.PI * 2) * 1.6);
      p.part(
        or(
          ell(56, 7 + y, 4.4),
          from(
            (x, q) =>
              x >= 52 && x <= 60 && q >= 7 + y && q < 13 + y && (q < 11 + y || (x + t) % 4 < 2),
          ),
        ),
        '#eef4ff',
        { line: '#7c86b8', shade: 0 },
      ).paint(or(rect(54, 6 + y, 1, 2), rect(57, 6 + y, 1, 2)), '#39405f');
      return;
    }
    case 'stop':
      p.part(ell(X, Y, 6), '#ef4358', { line: '#7c1f33', shade: 1 }).paint(
        rect(51, 8, 9, 3),
        '#ffffff',
      );
      if (half) p.paint(or(limb(47, 2, 48, 3, 0.5), limb(62, 2, 62, 2, 0.6)), '#ef4358');
  }
}

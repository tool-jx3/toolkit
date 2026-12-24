/** 頭上的東西：耳朵、角（在頭髮後面或前面）、帽子與頭飾 */
import type { Colors, EarsId, HatId } from '../parts';
import {
  and,
  blend,
  blob,
  chain,
  ell,
  from,
  limb,
  line,
  or,
  poly,
  ramp,
  rect,
  type Sprite,
  sub,
} from './pen';

const PINK = '#f3a9b4';
const GOLD = '#e8bd52';

/** 帽子把頭頂蓋住：這時候動物的耳朵畫在帽子前面、頭髮的呆毛不畫 */
export const COVERS: ReadonlySet<HatId> = new Set<HatId>([
  'beret',
  'cap',
  'fedora',
  'deerstalker',
  'topHat',
  'straw',
  'witch',
  'hood',
  'nurse',
  'officer',
  'helmet',
  'knight',
  'santa',
  'bandana',
]);

/** 頭髮後面的部分 */
export function earsBehind(s: Sprite, id: EarsId, c: Colors): void {
  const horn = blend(c.back, '#2a1b2c', 0.45);
  switch (id) {
    case 'ram':
      return;
    case 'demon':
      s.part(chain([22, 9, 2.2], [17.6, 5, 1.7], [17, -0.4, 0.6]), horn, { light: 1 });
      s.part(chain([42, 8, 2.2], [47, 4, 1.7], [48, -1, 0.6]), horn, { light: 1 });
      return;
    case 'dragon':
      s.part(chain([23, 8, 2], [17, 5, 1.6], [12, 5.4, 0.6]), GOLD, { light: 1 });
      s.part(chain([41, 7, 2], [46, 3, 1.6], [51, 2.4, 0.6]), GOLD, { light: 1 });
      return;
    case 'deer':
      s.part(
        or(
          limb(24, 7, 20, -3, 1.1, 0.8),
          limb(22, 2, 16, -1, 0.9, 0.6),
          limb(20, -3, 23, -7, 0.8, 0.5),
        ),
        '#a8784c',
        { shade: 0 },
      );
      s.part(
        or(
          limb(40, 7, 44, -3, 1.1, 0.8),
          limb(42, 2, 48, -1, 0.9, 0.6),
          limb(44, -3, 41, -7, 0.8, 0.5),
        ),
        '#a8784c',
        { shade: 0 },
      );
      return;
    case 'lop':
      s.part(blob(45, 9, 50, 14, 51, 24, 48, 29, 45.4, 25, 44.6, 16), c.hair, { shade: 1 });
      return;
    default:
      return;
  }
}
/** 頭髮前面的部分 */
export function earsFront(s: Sprite, id: EarsId, c: Colors): void {
  const fur = c.hair;
  switch (id) {
    case 'cat':
      s.part(poly(19, 14, 19.4, 0.6, 29, 7), fur, { light: 1 }).paint(
        poly(21.4, 10.6, 21.4, 4.4, 26, 8),
        PINK,
      );
      s.part(poly(37, 6.4, 45.4, 0.6, 46, 13), fur, { light: 1 }).paint(
        poly(40, 7.4, 44, 4, 44.2, 10),
        PINK,
      );
      return;
    case 'fox':
      s.part(poly(17.4, 13, 17.6, -3, 29, 6.4), fur, { light: 1 }).paint(
        poly(20.4, 9.4, 20, 2, 25.6, 7),
        '#fff3e6',
      );
      s.part(poly(36.6, 6, 46.6, -3, 47, 12), fur, { light: 1 }).paint(
        poly(40, 6.8, 44.6, 2, 44.8, 9),
        '#fff3e6',
      );
      s.tint(rect(16, -4, 5, 4), ramp(fur).deep).tint(rect(44, -4, 5, 4), ramp(fur).deep);
      return;
    case 'wolf':
      s.part(poly(18, 14, 20.6, 0.6, 25, 3.4, 29, 8), fur, { light: 1 }).paint(
        poly(21, 10, 22, 5, 26, 8),
        ramp(fur).deep,
      );
      s.part(poly(37, 7, 41, 3, 45, 0.6, 46.6, 13), fur, { light: 1 }).paint(
        poly(40, 7.6, 43.6, 5, 44.2, 9.6),
        ramp(fur).deep,
      );
      return;
    case 'rabbit':
      s.part(ell(25, -3.6, 3.4, 10.4, -8), fur, { light: 1 }).paint(
        ell(25.2, -3, 1.5, 7.4, -8),
        PINK,
      );
      s.part(ell(39.4, -4, 3.4, 10.4, 9), fur, { light: 1 }).paint(
        ell(39.4, -3.4, 1.5, 7.4, 9),
        PINK,
      );
      return;
    case 'lop':
      s.part(blob(21, 7, 25, 9, 22, 20, 19.4, 31, 14.6, 31, 13.4, 22, 16, 11), fur, { light: 1 });
      s.tint(blob(18, 15, 19.6, 20, 18, 28, 16, 28, 15.6, 21), PINK);
      return;
    case 'bear':
      s.part(ell(21.6, 6.6, 4.2), fur, { light: 1 }).paint(ell(22, 7, 2.1), PINK);
      s.part(ell(43.6, 6, 4), fur, { light: 1 }).paint(ell(43.4, 6.6, 2), PINK);
      return;
    case 'mouse':
      s.part(ell(18.6, 6, 6.2), fur, { light: 1 }).paint(ell(18.8, 6.4, 3.8), PINK);
      s.part(ell(45.8, 4.6, 5.8), fur, { light: 1 }).paint(ell(45.6, 5, 3.5), PINK);
      return;
    case 'elf':
      s.part(poly(26.4, 22, 26, 28, 13.6, 20.6), c.skin, { shade: 1 });
      s.tint(line(17, 22, 24, 25), ramp(c.skin).shade);
      return;
    case 'ram': {
      const h = '#d8c3a0';
      s.part(
        or(
          chain(
            [22, 11, 3.2],
            [16, 13, 3.4],
            [13.4, 19, 3.2],
            [16.4, 24.4, 2.6],
            [20.6, 23, 1.6],
            [20, 20, 0.8],
          ),
        ),
        h,
        { light: 1 },
      );
      s.part(chain([43, 9, 2.4], [47.4, 12, 2.4], [48.6, 17, 2], [46, 20.4, 1.2]), h, { light: 1 });
      for (const [x0, y0, x1, y1] of [
        [18, 10, 18, 15],
        [12, 14, 16, 17],
        [11, 20, 16, 20],
      ] as const)
        s.tint(line(x0, y0, x1, y1), ramp(h).shade);
      return;
    }
    case 'robot':
      s.part(rect(17, 17, 5, 9), '#aeb8ca', { light: 1 }).paint(rect(18, 20, 2, 3), c.accent);
      s.part(limb(19, 16, 17, 3, 0.7), '#aeb8ca', { shade: 0 }).part(ell(17, 2, 1.6), c.accent, {
        light: 1,
      });
      return;
    default:
      return;
  }
}

/** 光環：畫在外框之後，不描黑邊 */
export function halo(s: Sprite, dx: number, dy: number, lift: number): void {
  const [x, y] = [32.5 + dx, -1.5 + dy - lift];
  s.paint(sub(ell(x, y, 10, 3.4), ell(x, y, 7.6, 1.6)), '#ffd34d');
  s.paint(sub(ell(x, y - 0.6, 9, 2.6), ell(x, y, 8, 2.2)), '#fff3b0');
}
/** 帽子、頭飾 */
export function hat(s: Sprite, id: HatId, c: Colors, hairTop: boolean): void {
  const k = c.hat;
  const R = ramp(k);
  const A = c.accent;
  const top = hairTop ? 0 : 1;
  switch (id) {
    case 'none':
      return;
    case 'headband':
      s.part(sub(ell(32.5, 18.6, 14.8, 14.2), ell(32.5, 21.4, 14.6, 14.4)), k, { light: 1 });
      return;
    case 'ribbon':
      s.part(poly(19, 5, 13.4, 0.6, 12.4, 10, 18, 9.4), k, { light: 1 });
      s.part(poly(21, 5, 27, -0.4, 28, 8.4, 22, 9), k, { light: 1 });
      s.part(rect(18, 5, 4, 4), k, { light: 1 });
      return;
    case 'flower':
      for (const [x, y] of [
        [21, 6],
        [25.4, 8],
        [24.4, 12.4],
        [19.6, 12.4],
        [18, 8.6],
      ] as const)
        s.part(ell(x, y, 2.5), k, { shade: 0 });
      s.paint(ell(21.8, 9.6, 1.7), '#ffe27a');
      return;
    case 'hairpin':
      s.part(limb(21, 15, 28, 12, 1), k, { shade: 0 });
      s.part(limb(21, 18.4, 28, 15.4, 1), k, { shade: 0 });
      return;
    case 'maid': {
      const w = '#ffffff';
      s.part(
        or(...[-3, -2, -1, 0, 1, 2, 3].map((i) => ell(32.5 + i * 4, 5.6 + i * i * 0.75, 2.6))),
        w,
        { shade: 1 },
      );
      s.tint(sub(ell(32.5, 20, 14.8, 14), ell(32.5, 21.4, 14.8, 14)), k);
      return;
    }
    case 'tiara':
      s.part(
        poly(24, 11, 27, 5, 29.4, 8, 32.5, 1.6, 35.6, 7.6, 38.6, 4.4, 41, 10, 32.5, 8.6),
        GOLD,
        { light: 1 },
      );
      s.paint(ell(32.5, 6.4, 1.2), k);
      return;
    case 'crown':
      s.part(poly(23, 8.6, 22, -3, 27, 2.4, 32.5, -5, 38, 2.4, 43, -3, 42, 8.6, 32.5, 7), GOLD, {
        shade: 2,
        light: 1,
      });
      s.paint(ell(32.5, 3.4, 1.4), k)
        .dot(26, 5, k)
        .dot(39, 5, k);
      return;
    case 'halo':
      return;
    case 'headphones':
      s.part(sub(ell(32.5, 18, 15.6, 15.6), ell(32.5, 19.6, 14.4, 15), rect(-20, 16, 100, 40)), k, {
        shade: 0,
      });
      s.part(ell(20.6, 21, 3.8, 5), k, { light: 1 }).paint(ell(20.4, 21, 1.8, 2.8), A);
      return;
    case 'goggles':
      s.tint(sub(ell(32.5, 18.6, 14.6, 14), ell(32.5, 21, 14.6, 14)), '#5c3a2a');
      s.part(ell(28, 9.6, 4), k, { shade: 0 })
        .paint(ell(28, 9.6, 2.6), '#9fdcf0')
        .paint(ell(29, 8.6, 1), '#ffffff');
      s.part(ell(38, 9.2, 4), k, { shade: 0 })
        .paint(ell(38, 9.2, 2.6), '#9fdcf0')
        .paint(ell(39, 8.2, 1), '#ffffff');
      return;
    case 'bandana':
      s.part(
        and(
          ell(32.5, 18.4, 14.6, 14.4),
          from((x, y) => y < 14 - (x - 32) * 0.05),
        ),
        k,
        { shade: 1, light: 1 },
      );
      s.part(poly(19, 13, 12, 12, 13, 18), k, { shade: 0 }).part(poly(19, 14, 14, 20, 18, 20), k, {
        shade: 0,
      });
      for (const [x, y] of [
        [26, 9],
        [32, 6],
        [38, 9],
        [32, 11],
        [22, 12],
        [43, 11],
      ] as const)
        s.dot(x, y, '#ffffff');
      return;
    case 'beret':
      s.part(blob(15, 9, 20, 0.6, 32, -1.4, 43, 2, 46.6, 9.4, 36, 11, 22, 12.6), k, {
        shade: 2,
        light: 1,
      });
      s.part(limb(30, -1.6, 31, -3.6, 0.7), k, { shade: 0 });
      return;
    case 'cap':
      s.part(
        and(
          ell(31.6, 16, 15, 15),
          from((_, y) => y < 12.5),
        ),
        k,
        { shade: 2, light: 1 },
      );
      s.part(poly(37, 9.6, 46, 9.6, 54, 13, 53, 14.6, 37, 13.4), R.shade, { light: 1 });
      s.tint(line(32, 1, 31, 12), R.shade)
        .dot(32, 1, A)
        .dot(31, 1, A);
      s.paint(rect(36, 6, 4, 3), A);
      return;
    case 'fedora':
      s.part(poly(21, 9, 23, -0.6, 28, -2.6, 33, -0.6, 39, -2, 43, 1.4, 44.6, 9), k, {
        shade: 2,
        light: 1,
      });
      s.tint(poly(18, 6, 48, 6, 48, 9.4, 18, 9.4), A);
      s.part(
        blob(12.6, 11.6, 20, 8.6, 34, 8.8, 46, 7.8, 53.6, 9.4, 47, 12.6, 32, 13.6, 18, 14),
        k,
        { shade: 1, light: 1 },
      );
      return;
    case 'deerstalker':
      s.part(
        and(
          ell(32, 14, 15.6, 14),
          from((_, y) => y < 12),
        ),
        k,
        { shade: 2, light: 1 },
      );
      for (let x = 20; x < 46; x += 4) s.tint(line(x, 0, x, 11), R.shade);
      for (let y = 2; y < 12; y += 4) s.tint(line(16, y, 48, y), R.shade);
      s.part(poly(40, 9, 47, 9, 54, 13.4, 41, 13), k, { shade: 0 }).part(
        poly(24, 9.6, 17, 9.6, 11, 14, 23, 13.4),
        k,
        { shade: 1 },
      );
      s.part(ell(32, -1, 1.8), A, { shade: 0 });
      return;
    case 'topHat':
      s.part(poly(23, 8.6, 21.6, -10, 43.4, -10, 42, 8.6), k, { shade: 2, light: 1 });
      s.tint(rect(18, 3, 30, 3), A);
      s.part(blob(15.4, 9.4, 32, 7.4, 49.6, 9.4, 46, 12, 32, 12.4, 19, 12), k, {
        shade: 1,
        light: 1,
      });
      return;
    case 'straw': {
      const w = '#e9c877';
      s.part(
        and(
          ell(32, 9, 11.6, 11),
          from((_, y) => y < 9),
        ),
        w,
        { shade: 2, light: 1 },
      );
      s.tint(rect(16, 5, 32, 3), k);
      s.part(blob(9, 11, 20, 7.4, 44, 7.4, 55.6, 11, 46, 14.4, 32, 15, 18, 14.6), w, {
        shade: 1,
        light: 1,
      });
      for (let x = 12; x < 54; x += 3) s.tint(rect(x, 11, 1, 1), ramp(w).shade);
      return;
    }
    case 'witch':
      s.part(poly(20.6, 9, 23, -1, 20, -10, 12.6, -14.6, 25, -16, 33, -8, 38, 0, 44.4, 9), k, {
        shade: 2,
        light: 1,
      });
      s.tint(poly(16, 4, 50, 4, 50, 8, 16, 8), A);
      s.part(rect(33, 3, 5, 5), GOLD, { shade: 0 }).paint(rect(34, 4, 3, 3), A);
      s.part(blob(8.4, 12.4, 19, 7.8, 45, 7.4, 56.4, 11, 46, 13.6, 32, 14.2, 18, 15), k, {
        shade: 1,
        light: 1,
      });
      return;
    case 'hood': {
      const m = sub(
        or(ell(32, 18, 16.6, 16.4), poly(17, 2, 13.4, 6, 22, 4), rect(17, 18, 12, 17)),
        ell(36, 22, 10.4, 11.6),
        rect(28, 24, 18, 14),
      );
      s.part(m, k, { shade: 2, light: 1 });
      s.tint(sub(ell(36, 22, 11.4, 12.6), ell(36, 22, 10.4, 11.6)), A);
      return;
    }
    case 'nurse':
      s.part(poly(23, 9, 22, 0, 32.5, -2, 43, 0, 42, 9, 32.5, 7), '#ffffff', { shade: 1 });
      s.paint(rect(32, 0, 2, 6), k).paint(rect(30, 2, 6, 2), k);
      return;
    case 'officer':
      s.part(blob(16, 5, 24, -2.6, 36, -4.4, 47, 0, 49, 5, 44, 9, 22, 10), k, {
        shade: 2,
        light: 1,
      });
      s.tint(rect(18, 7, 30, 3), R.deep);
      s.part(poly(30, 10, 46, 9, 51, 13.6, 33, 13), '#2a2333', { light: 1 });
      s.part(ell(37, 3, 2.2), GOLD, { shade: 0 }).dot(37, 3, A);
      return;
    case 'helmet': {
      const m = or(
        and(
          ell(32.4, 17.4, 15.4, 15.4),
          from((_, y) => y < 14),
        ),
        rect(17, 13, 6, 16),
      );
      s.part(m, k, { shade: 2, light: 1 });
      s.tint(rect(16, 12, 34, 2), R.shade);
      s.part(poly(31, 1, 34, 1, 34, 14, 32.4, 17, 31, 14), k, { shade: 1 });
      for (const x of [20, 26, 38, 44]) s.dot(x, 12, R.light);
      return;
    }
    case 'knight': {
      s.part(
        or(ell(32.4, 18, 15.4, 15.4), poly(18, 18, 46, 18, 44, 31, 37, 34, 26, 33, 20, 30)),
        k,
        { shade: 2, light: 1 },
      );
      s.paint(poly(26, 20, 46.6, 19.4, 46, 23, 26, 23.6), '#1a1420');
      s.paint(rect(30, 21, 2, 2), c.eye).paint(rect(39, 21, 2, 2), c.eye);
      s.tint(line(36, 24, 37, 33), R.deep);
      for (const x of [30, 33, 40, 43]) s.tint(rect(x, 27, 1, 2), R.deep);
      s.part(chain([32, 3, 1.8], [26, -3, 2.6], [18, -3, 2.6], [13, 2, 1]), A, { light: 1 });
      return;
    }
    case 'miko':
      s.part(poly(18, 9, 12.4, 6, 12, 14, 18, 12), '#ffffff', { shade: 0 }).part(
        poly(20, 9, 26, 6, 26.4, 13.4, 20, 12),
        '#ffffff',
        { shade: 0 },
      );
      s.paint(line(13, 8, 13, 12), k).paint(line(25, 7, 25, 12), k);
      s.part(rect(18, 9, 2, 4), k, { shade: 0 });
      return;
    case 'santa':
      s.part(poly(19, 9, 24, -4, 14, -8, 9, -1, 15, -12, 28, -13, 38, -4, 45, 9), k, {
        shade: 2,
        light: 1,
      });
      s.part(blob(16.4, 9.4, 32, 6, 48.6, 9.4, 47, 13, 32, 11.4, 18, 13.4), '#ffffff', {
        shade: 1,
      });
      s.part(ell(9.4, 0.6 + top, 3), '#ffffff', { shade: 1 });
  }
}

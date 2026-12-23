/** 身體：背後的東西、坐的東西、衣服、腳、手 */
import type { Colors, Look, PoseId } from './parts';
import {
  and,
  blend,
  blob,
  chain,
  ell,
  flipX,
  from,
  lightOf,
  limb,
  line,
  lineOf,
  type Mask,
  N,
  or,
  type Pix,
  poly,
  rect,
  shadeOf,
  sub,
} from './pix';

/** 身體的中線 */
export const BX = 38.5;
const both = (m: Mask) => or(m, flipX(m, BX));

/* ---------- 背後 ---------- */
/** wag：尾巴、翅膀擺動 -1～1 */
export function behind(p: Pix, look: Look, c: Colors, wag: number): void {
  const a = c.accent;
  const o = { shade: 2, light: 1 };
  const w = Math.round(wag);
  switch (look.behind) {
    case 'wings': {
      const m = blob(
        47,
        45,
        52,
        37 + w,
        61,
        34 + w,
        62,
        41 + w,
        60,
        46 + w,
        58,
        50,
        53,
        52,
        47,
        51,
      );
      p.part(both(m), '#ffffff', { line: '#8a83a8', shade: 2, shadeColor: '#d9dcf3' });
      p.paint(both(or(line(53, 43 + w, 59, 41 + w), line(52, 47 + w, 57, 46 + w))), '#c3c8e6');
      return;
    }
    case 'bat': {
      const m = poly(
        46,
        47,
        51,
        38 + w,
        61,
        32 + w,
        60,
        39 + w,
        63,
        45 + w,
        58,
        45 + w,
        58,
        50,
        53,
        48,
        50,
        53,
      );
      p.part(both(m), blend(a, '#1b0f20', 0.45), { shade: 1, light: 1 });
      p.paint(both(or(line(51, 45, 60, 34 + w), line(52, 46, 59, 44 + w))), a);
      return;
    }
    case 'fairy': {
      const up = ell(55, 41 + w, 7, 3.6, -38);
      const down = ell(53.5, 50, 5, 2.6, 28);
      p.part(both(or(up, down)), lightOf(a, 0.55), {
        line: blend(a, '#5b5470', 0.3),
        shade: 1,
        shadeColor: lightOf(a, 0.2),
      });
      return;
    }
    case 'cat-tail':
      p.part(
        chain([44, 55, 1.8], [51, 57, 1.9], [56 + w, 52, 1.9], [56 + w * 2, 44, 1.8]),
        c.hair,
        { shade: 1, light: 1 },
      );
      return;
    case 'fox-tail': {
      const m = chain(
        [43, 56, 2],
        [51, 57, 4.4],
        [57 + w, 49, 5],
        [57 + w * 2, 41, 3],
        [55 + w * 2, 36, 0.8],
      );
      p.part(m, c.hair, o);
      p.paint(
        and(
          m,
          from((x, y) => y < 43 + ((x * 7) % 3)),
        ),
        '#fff6ea',
      );
      return;
    }
    case 'wolf-tail': {
      const m = chain([43, 54, 2], [50, 56, 4], [56 + w, 58, 3.8], [61 + w, 55, 1]);
      p.part(m, c.hair, o);
      p.paint(and(m, rect(57, 0, 9, N)), lightOf(c.hair, 0.5));
      return;
    }
    case 'demon-tail': {
      const k = blend(a, '#1b0f20', 0.4);
      p.part(poly(53 + w * 2, 42, 60 + w * 2, 42, 57 + w * 2, 35), k, { light: 1 });
      p.part(chain([44, 55, 1], [52, 58, 1], [58 + w, 52, 1], [56.6 + w * 2, 43, 0.9]), k, {
        shade: 0,
      });
      return;
    }
    case 'dragon-tail': {
      const m = chain([42, 54, 3.8], [50, 58, 3.4], [58 + w, 55, 2.4], [60 + w * 2, 46, 0.8]);
      p.part(poly(47, 54, 50, 50, 52, 54, 55, 50, 57, 54), c.hat, { shade: 0 });
      p.part(m, a, o);
      return;
    }
    case 'cape':
      p.part(blob(31, 42, 46, 42, 53 + w, 53, 54 + w, 60, 23 - w, 60, 24 - w, 53), c.hat, {
        shade: 3,
        light: 1,
      });
      return;
    case 'backpack':
      p.part(blob(28, 42, 49, 42, 53, 47, 52.6, 57, 24.4, 57, 24, 47), a, o);
      p.part(limb(25, 41, 52, 41, 2.6), c.hat, { shade: 1, light: 1 });
      return;
    case 'sword':
      p.part(limb(27, 59, 55, 32, 1.4), '#c9d2e6', { light: 1 });
      p.part(limb(49, 32, 56.6, 39.4, 1), a, { shade: 0 }).part(limb(54, 33, 59, 28, 1.3), c.hat, {
        shade: 0,
      });
      p.part(ell(60, 27, 1.6), a, { shade: 0 });
      return;
    case 'big-bow':
      p.part(both(blob(40, 49, 49, 42 + w, 57, 43 + w, 56, 51, 49, 54)), a, o);
      p.part(both(poly(41, 51, 47, 60, 52, 58)), a, { shade: 1 });
      return;
    case 'ghost': {
      const y = 38 + w;
      p.part(
        or(
          ell(56, y, 5, 5),
          poly(51, y, 61, y, 62, y + 9, 59, y + 7, 57, y + 10, 54, y + 7, 51, y + 9),
        ),
        '#eef4ff',
        { line: '#8c94bd', shade: 1, shadeColor: '#c6d2f0' },
      );
      p.paint(or(rect(54, y - 1, 1, 2), rect(57, y - 1, 1, 2)), '#39405f');
    }
  }
}

/* ---------- 坐的東西 ---------- */
export const isSeated = (s: Look['seat']): boolean => s !== 'stand' && s !== 'float';
/** 坐著的時候整個上半身往下幾格 */
export const seatDrop = (s: Look['seat']): number => (s === 'sit' ? 2 : 0);
function seat(p: Pix, look: Look, c: Colors): void {
  const a = c.item;
  const o = { shade: 2, light: 1 };
  switch (look.seat) {
    case 'cushion':
      p.part(blob(24, 56, 38, 54.6, 53, 56, 55, 60, 38, 61.6, 22, 60), a, o);
      return;
    case 'books':
      for (const [x, y, w, k] of [
        [25, 58, 28, c.hat],
        [27, 55, 25, a],
      ] as const) {
        p.part(rect(x, y, w, 3), k, { shade: 0, light: 0 });
        p.paint(rect(x + 3, y + 1, w - 3, 1), '#fff3dc').paint(
          rect(x + 3, y + 2, w - 3, 1),
          '#d8c7ae',
        );
      }
      return;
    case 'moon':
      p.part(sub(ell(39, 47, 19, 15), ell(39.4, 39, 18.4, 15.6)), '#ffdf7a', {
        line: '#a5722b',
        shade: 2,
        shadeColor: '#f2b84b',
        light: 1,
        lightColor: '#fff3bd',
      });
      return;
    case 'cloud':
      p.part(or(ell(28, 57, 6, 4.4), ell(38, 56, 8, 5), ell(49, 57, 6.4, 4.4)), '#ffffff', {
        line: '#8c94bd',
        shade: 2,
        shadeColor: '#cfd9f2',
      });
      return;
    case 'pumpkin': {
      const m = or(ell(29, 57, 6.6, 5), ell(48, 57, 6.6, 5), ell(38.5, 57, 8, 5.4));
      p.part(m, '#f08a2c', { shade: 2, light: 1 });
      p.paint(and(m, or(line(33, 53, 32, 62), line(44, 53, 45, 62))), '#b9551f');
      return;
    }
    case 'box':
      p.part(rect(25, 52, 28, 10), '#c99a62', { shade: 2, light: 1 });
      p.part(poly(20, 55, 25, 51, 25, 54, 22, 58), '#ddb27c', { shade: 0 }).part(
        poly(57, 55, 52, 51, 52, 54, 55, 58),
        '#ddb27c',
        { shade: 0 },
      );
      return;
    case 'chair':
      p.part(rect(27, 40, 24, 15), c.hat, { shade: 2, light: 1 });
      p.part(
        or(rect(26, 54, 26, 4), rect(27, 58, 2, 4), rect(49, 58, 2, 4)),
        blend(a, '#3a2418', 0.3),
        { shade: 1 },
      );
      return;
    case 'die': {
      p.part(poly(39, 50, 53, 54, 53, 61.9, 39, 63, 25, 61.9, 25, 54), a, { shade: 2, light: 1 });
      p.paint(or(line(26, 55, 38, 58, 52, 55), line(39, 58, 39, 62)), lineOf(a));
      p.paint(or(rect(31, 59, 2, 2), rect(45, 58, 1, 2), rect(48, 60, 1, 1)), '#ffffff');
      return;
    }
    case 'coffin':
      p.part(poly(24, 52, 53, 52, 57, 55.6, 53, 62, 24, 62, 20, 55.6), blend(a, '#2a1c26', 0.55), {
        shade: 2,
        light: 1,
      });
      p.paint(or(rect(38, 55, 2, 6), rect(36, 57, 6, 1)), c.accent);
  }
}

/* ---------- 腳 ---------- */
const LONG: readonly Look['clothes'][] = ['robe', 'nun', 'kimono', 'miko'];
/** 腳的顏色：褲子、襪子或皮膚 */
function legColor(look: Look, c: Colors): string {
  if (look.clothes === 'school' || look.clothes === 'sailor') return c.skin;
  if (look.clothes === 'dress' || look.clothes === 'maid' || look.clothes === 'nurse')
    return '#fff7f2';
  if (look.clothes === 'armor') return shadeOf(c.cloth, 0.2);
  if (look.clothes === 'overalls') return c.cloth;
  return blend(c.cloth2, '#2b1f4d', 0.3);
}
const shoe = (c: Colors) => blend(c.cloth, '#1a121f', 0.55);
function legs(p: Pix, look: Look, c: Colors, kick: number): void {
  const s = shoe(c);
  const leg = legColor(look, c);
  if (look.seat === 'stand' || look.seat === 'float') {
    const f = look.seat === 'float' ? 1 : 0;
    if (LONG.includes(look.clothes) && !f) {
      p.part(or(rect(33, 59, 5, 3), rect(40, 59, 5, 3)), s, { shade: 0 });
      return;
    }
    p.part(or(rect(34, 53, 4, 7 - f), rect(40, 53, 4, 7 - f * 2)), leg, { shade: 1 });
    p.part(or(rect(32, 59 - f, 6, 3), rect(40, 59 - f * 2, 5, 3)), s, { shade: 0, light: 0 });
    p.paint(or(rect(33, 59 - f, 2, 1), rect(41, 59 - f * 2, 2, 1)), lightOf(s, 0.35));
    return;
  }
  /* 坐著：腳往前伸，看得到鞋底 */
  const y = look.seat === 'sit' ? 57 : 55;
  p.part(or(limb(35, y - 2, 32, y + 2, 2.1), limb(42, y - 2, 44, y + 2, 2.1)), leg, { shade: 1 });
  p.part(or(ell(31.4, y + 3 - kick, 2.8, 2.6), ell(45, y + 3 + Math.min(0, kick), 2.8, 2.6)), s, {
    shade: 1,
    light: 1,
  });
}

/* ---------- 衣服 ---------- */
const TORSO = (long: boolean) =>
  long
    ? blob(33.6, 43, 43.4, 43, 45, 50, 46.4, 59.6, 38.5, 60.6, 30.6, 59.6, 32, 50)
    : poly(33, 43, 44.6, 43, 46, 54.8, 31, 54.8);
const SKIRT = () => blob(33.4, 49, 43.6, 49, 48, 55.4, 38.5, 57, 29, 55.4);
export function clothes(p: Pix, look: Look, c: Colors): void {
  const k = c.cloth;
  const u = c.cloth2;
  const a = c.accent;
  const long = LONG.includes(look.clothes) && !isSeated(look.seat);
  const t = TORSO(long);
  const line1 = blend(k, lineOf(k), 0.55);
  const base = (color = k, shade = 2) => p.part(t, color, { shade, light: 1 });
  const vee = (color: string, to = 50) => p.paint(and(t, poly(35, 42, 42.4, 42, 38.6, to)), color);
  const skirt = (color: string) => {
    const m = SKIRT();
    p.part(m, color, { shade: 2, light: 0 });
    p.paint(
      and(m, or(line(35, 52, 34, 57), line(39, 52, 39, 58), line(43, 52, 44, 57))),
      shadeOf(color, 0.36),
    );
  };
  switch (look.clothes) {
    case 'coat':
      base();
      vee(u);
      p.paint(line(38, 50, 38, 54), line1).paint(
        or(line(35, 43, 38, 49), line(42, 43, 39, 49)),
        lightOf(k, 0.3),
      );
      p.paint(or(rect(40, 50, 1, 1), rect(40, 53, 1, 1)), a);
      p.part(and(t, rect(30, 51, 18, 2)), blend(k, '#1b1020', 0.35), { line: '', shade: 0 }).paint(
        rect(37, 51, 3, 2),
        a,
      );
      return;
    case 'suit':
      base();
      vee('#ffffff');
      p.paint(or(rect(38, 44, 1, 6), rect(37, 43, 3, 1)), a).paint(
        or(line(35, 43, 38, 50), line(42, 43, 39, 50)),
        line1,
      );
      return;
    case 'school':
      base();
      vee('#ffffff', 48);
      p.paint(or(rect(37, 45, 4, 2), rect(36, 44, 1, 3), rect(41, 44, 1, 3)), a);
      skirt(u);
      return;
    case 'sailor':
      base('#ffffff', 1);
      p.paint(and(t, or(poly(32, 42, 38, 42, 38, 48), poly(46, 42, 39, 42, 39, 48))), k);
      p.part(or(poly(38.5, 47, 34, 46, 35, 50), poly(38.5, 47, 43, 46, 42, 50)), a, { shade: 0 });
      skirt(k);
      return;
    case 'hoodie':
      base();
      p.part(blob(32, 43, 38.5, 41.4, 45, 43, 42, 46, 35, 46), lightOf(k, 0.16), { shade: 1 });
      p.paint(or(rect(37, 46, 1, 4), rect(40, 46, 1, 3)), u).paint(
        or(line(34, 51, 43, 51), line(34, 51, 33, 54), line(43, 51, 44, 54)),
        line1,
      );
      return;
    case 'dress':
      base();
      skirt(k);
      p.paint(and(SKIRT(), rect(28, 55, 22, 1)), u)
        .paint(rect(34, 49, 10, 1), a)
        .paint(or(rect(37, 43, 4, 2)), u);
      return;
    case 'maid':
      base();
      skirt(k);
      p.part(blob(35.6, 50, 41.6, 50, 44, 54.6, 38.5, 56, 33, 54.6), '#ffffff', {
        line: '',
        shade: 1,
        shadeColor: '#d8d6ea',
      });
      p.paint(and(t, poly(35.4, 42, 42, 42, 41, 50, 36, 50)), '#ffffff').paint(
        or(rect(37, 44, 4, 2)),
        a,
      );
      return;
    case 'robe':
      base();
      p.paint(and(t, rect(38, 43, 1, 20)), line1).paint(
        and(t, or(line(35, 43, 37, 47, 37, 60), line(42, 43, 40, 47, 40, 60))),
        a,
      );
      p.paint(and(t, rect(30, 50, 18, 1)), u);
      return;
    case 'armor':
      base(k, 3);
      p.paint(rect(38, 44, 1, 8), lightOf(k, 0.6)).paint(and(t, rect(30, 51, 18, 2)), a);
      p.part(both(ell(31.4, 44.6, 3.6, 2.8)), k, { shade: 1, light: 1 });
      p.paint(rect(36, 46, 5, 1), a);
      return;
    case 'lab':
      base('#fbfbff', 2);
      p.paint(and(t, poly(35, 42, 42.4, 42, 40, 55, 37.4, 55)), k).paint(
        or(line(35, 43, 37, 55), line(42, 43, 40, 55)),
        '#a9a6c4',
      );
      p.paint(rect(42, 48, 2, 3), a);
      return;
    case 'nun':
      base();
      p.part(blob(32, 43, 38.5, 42, 45, 43, 43, 47, 38.5, 48, 34, 47), '#fffaf2', {
        line: '',
        shade: 1,
      });
      p.paint(or(rect(38, 48, 1, 6), rect(37, 50, 3, 1)), a);
      return;
    case 'kimono':
    case 'miko': {
      const top = look.clothes === 'miko' ? '#fffaf6' : k;
      const low = look.clothes === 'miko' ? k : k;
      base(low);
      p.paint(and(t, rect(28, 40, 22, 11)), top);
      p.paint(
        and(t, or(line(35, 42, 40, 48), line(42, 42, 37, 48))),
        look.clothes === 'miko' ? a : u,
      );
      p.paint(and(t, rect(28, 49, 22, 3)), look.clothes === 'miko' ? low : a);
      if (look.clothes === 'kimono')
        p.paint(and(t, or(rect(34, 56, 2, 2), rect(41, 54, 2, 2), rect(43, 58, 1, 1))), u).paint(
          and(t, rect(38, 52, 1, 9)),
          line1,
        );
      else p.paint(and(t, or(line(36, 52, 35, 60), line(41, 52, 42, 60))), line1);
      return;
    }
    case 'vest':
      base(u);
      p.paint(
        and(
          t,
          or(
            poly(31, 42, 36, 42, 37.4, 49, 37.4, 56, 30, 56),
            poly(47, 42, 42, 42, 39.6, 49, 39.6, 56, 48, 56),
          ),
        ),
        k,
      );
      p.paint(or(rect(37, 43, 4, 2)), a).paint(or(rect(41, 50, 1, 1), rect(41, 52, 1, 1)), a);
      return;
    case 'sweater':
      base();
      p.paint(
        and(
          t,
          from((x, y) => (y === 47 || y === 50) && x % 3 !== 0),
        ),
        u,
      ).paint(
        and(
          t,
          from((x, y) => y > 52 && x % 2 === 0),
        ),
        line1,
      );
      p.part(blob(34, 43, 38.5, 41.6, 43, 43, 41, 45, 36, 45), lightOf(k, 0.2), { shade: 0 });
      return;
    case 'pirate':
      base(u);
      p.paint(
        and(
          t,
          from((_x, y) => y % 3 === 0),
        ),
        shadeOf(u, 0.4),
      );
      p.paint(
        and(t, or(poly(30, 42, 35, 42, 36, 56, 28, 56), poly(48, 42, 43, 42, 42, 56, 50, 56))),
        k,
      );
      p.paint(and(t, rect(30, 51, 18, 2)), a);
      return;
    case 'army':
      base();
      p.paint(and(t, line(33, 43, 45, 52)), blend(k, '#1b1020', 0.5))
        .paint(and(t, rect(30, 51, 18, 2)), blend(k, '#1b1020', 0.55))
        .paint(rect(37, 51, 3, 2), a);
      p.paint(or(rect(41, 46, 3, 1), rect(41, 47, 2, 1)), a).paint(
        or(rect(36, 43, 2, 1), rect(40, 43, 2, 1)),
        u,
      );
      return;
    case 'tunic':
      base();
      vee(u, 47);
      p.paint(and(t, rect(30, 50, 18, 2)), blend(a, '#3a2418', 0.4)).paint(rect(38, 50, 2, 2), a);
      p.paint(and(t, rect(30, 54, 18, 1)), a);
      return;
    case 'nurse':
      base('#ffffff', 2);
      p.part(SKIRT(), '#ffffff', { shade: 2, shadeColor: '#d5d9ea', line: '#6b6480' });
      p.paint(or(rect(41, 46, 1, 3), rect(40, 47, 3, 1)), a)
        .paint(or(line(35, 43, 38, 46), line(42, 43, 39, 46)), k)
        .paint(rect(34, 50, 10, 1), k);
      return;
    case 'overalls':
      base(u, 1);
      p.paint(
        and(
          t,
          or(rect(34, 47, 10, 9), rect(28, 51, 22, 6), rect(34, 43, 2, 5), rect(42, 43, 2, 5)),
        ),
        k,
      );
      p.paint(or(rect(34, 47, 1, 1), rect(43, 47, 1, 1)), a).paint(
        or(rect(37, 48, 4, 1), rect(37, 51, 4, 1)),
        shadeOf(k, 0.4),
      );
  }
}
function sleeve(look: Look, c: Colors): string {
  const s = look.clothes;
  if (s === 'sailor' || s === 'lab' || s === 'nurse' || s === 'miko') return '#fbfbff';
  if (s === 'vest' || s === 'overalls') return c.cloth2;
  return c.cloth;
}

function neckwear(p: Pix, look: Look, c: Colors): void {
  const a = c.accent;
  switch (look.neck) {
    case 'scarf':
      p.part(limb(43, 45, 46, 54, 1.8), a, { shade: 1 });
      p.part(blob(30.6, 43, 38.5, 41.8, 46.6, 43, 45, 47, 38.5, 48, 32, 47), a, {
        shade: 1,
        light: 1,
      });
      p.paint(or(line(34, 44, 35, 47), line(41, 44, 40, 47)), shadeOf(a, 0.4));
      return;
    case 'tie':
      p.part(poly(37, 44, 40.6, 44, 41, 52, 38.8, 54, 36.6, 52), a, { shade: 1 });
      return;
    case 'bow':
      p.part(or(poly(38.6, 46.6, 32, 43, 32, 50), poly(38.6, 46.6, 45.4, 43, 45.4, 50)), a, {
        shade: 1,
      }).part(ell(38.6, 46.4, 1.4), a, { shade: 0 });
      return;
    case 'collar':
      p.part(rect(34, 43, 10, 2), blend(a, '#1b1020', 0.5), { shade: 0 }).part(
        ell(38.6, 46.6, 1.8),
        '#ffd65c',
        { shade: 1 },
      );
      return;
    case 'necklace':
      p.paint(or(line(34, 43, 38, 48), line(43, 43, 39, 48)), '#e9d9a6').part(
        poly(38.6, 47, 41, 49.6, 38.6, 52.6, 36.4, 49.6),
        a,
        { shade: 1 },
      );
      return;
    case 'cape':
      p.part(blob(30, 44, 38.5, 41.8, 47, 44, 49, 50.6, 38.5, 49, 28, 50.6), c.hat, {
        shade: 2,
        light: 1,
      }).part(ell(38.6, 45.4, 1.6), a, { shade: 0 });
      return;
    case 'ruff':
      p.part(
        or(
          ...[31, 34.6, 38.4, 42.2, 45.8].map((x) =>
            ell(x, 44.4 + (Math.abs(x - 38.4) < 2 ? 1 : 0), 2.6, 2),
          ),
        ),
        '#ffffff',
        { line: '#8a83a8', shade: 1, shadeColor: '#d8d6ea' },
      );
  }
}

/* ---------- 手 ---------- */
interface Arm {
  /** 肩、肘、手 */
  l: readonly [number, number, number, number];
  r: readonly [number, number, number, number];
}
export const ARMS: Record<Exclude<PoseId, 'auto'>, Arm> = {
  rest: { l: [30, 49, 30, 53], r: [47, 49, 47, 53] },
  hold: { l: [30, 50, 33.4, 51], r: [47, 50, 43.6, 51] },
  raise: { l: [29, 48, 26, 45], r: [47, 49, 45, 52.6] },
  cheer: { l: [28, 45, 24.6, 40], r: [49, 45, 52.4, 40] },
  chin: { l: [30, 50, 33.6, 45.4], r: [47, 50, 42, 50.6] },
  point: { l: [29, 47, 23.6, 45], r: [47, 49, 47, 53] },
  wave: { l: [30, 49, 30, 53], r: [49, 46, 53, 39.6] },
  hips: { l: [28, 47.6, 32, 51.4], r: [49, 47.6, 45, 51.4] },
  cover: { l: [30, 48, 33, 43], r: [47, 48, 43.4, 43] },
  wrap: { l: [30, 49, 34, 50], r: [47, 49, 43, 50] },
};
/** 舉起來的手要畫在頭的前面，其他的畫在後面 */
export const isRaised = (pose: PoseId): boolean =>
  ['raise', 'cheer', 'chin', 'point', 'cover'].includes(pose);
/** 一隻手的袖子或手掌（dx、dy：手擺動） */
export function arm(
  p: Pix,
  look: Look,
  c: Colors,
  pose: Exclude<PoseId, 'auto'>,
  side: 'l' | 'r',
  what: 'sleeve' | 'hand',
  dx = 0,
  dy = 0,
): void {
  const [ex, ey, hx, hy] = ARMS[pose][side];
  const sx = side === 'l' ? 33 : 44.4;
  const k = sleeve(look, c);
  const wide = ['robe', 'kimono', 'miko', 'nun'].includes(look.clothes);
  const x = hx + dx;
  const y = hy + dy;
  if (what === 'hand') {
    p.part(ell(x, y, 1.9, 1.8), c.skin, { shade: 1 });
    return;
  }
  const m = 0.72;
  const end = [ex + (x - ex) * m, ey + (y - ey) * m] as const;
  p.part(or(limb(sx, 45.4, ex, ey, 2, 2), limb(ex, ey, end[0], end[1], 2, wide ? 2.9 : 1.9)), k, {
    shade: 1,
    light: 0,
    ...(k === '#fbfbff' ? { line: '#6b6480', shadeColor: '#d5d9ea' } : {}),
  });
}

/** 身體（不含手） */
export function drawBody(p: Pix, look: Look, c: Colors, kick: number): void {
  seat(p, look, c);
  if (!isSeated(look.seat)) legs(p, look, c, 0);
  clothes(p, look, c);
  if (isSeated(look.seat)) legs(p, look, c, kick);
  if (look.seat === 'box')
    p.part(rect(25, 55, 28, 7), '#c99a62', { shade: 2, light: 1 }).paint(
      rect(37, 55, 4, 7),
      '#e8cf9f',
    );
  neckwear(p, look, c);
}
/** 毛毯：整個人包起來，只露出臉 */
export function blanket(p: Pix, c: Colors): void {
  const m = blob(27, 44, 38, 45.4, 50, 43, 54, 51, 55, 60, 38, 62, 22, 60, 24, 51);
  p.part(m, c.item, { shade: 3, light: 1 });
  p.paint(
    and(m, or(line(38, 46, 36, 53, 37, 62), line(31, 50, 29, 60), line(46, 50, 49, 60))),
    shadeOf(c.item, 0.38),
  );
  p.paint(
    and(
      m,
      from((x, y) => (x * 3 + y * 5) % 23 === 0 && y > 49),
    ),
    lightOf(c.item, 0.6),
  );
  p.part(or(ell(34, 47, 1.7, 1.5), ell(43, 47, 1.7, 1.5)), c.skin, { shade: 0 });
}

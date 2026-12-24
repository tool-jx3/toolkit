/** 手上的東西：以握的地方為原點，u 朝著東西的方向、v 是它的左邊（往上的時候是左） */
import type { Colors, ItemId, OffhandId } from '../parts';
import { blob, chain, ell, limb, line, or, poly, ramp, type Sprite, sub } from './pen';
import type { P2 } from './rig';

const WOOD = '#8a5a36';
const GOLD = '#e8bd52';
const STEEL = '#cfd8e6';
type Axis = {
  p: (...uv: number[]) => number[];
  at: (u: number, v: number) => P2;
  deg: number;
};
function axis([x, y]: P2, deg: number): Axis {
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const at = (u: number, v: number): P2 => [x + u * c - v * s, y - u * s - v * c];
  return {
    at,
    deg,
    p: (...uv) => {
      const out: number[] = [];
      for (let i = 0; i < uv.length; i += 2) out.push(...at(uv[i]!, uv[i + 1]!));
      return out;
    },
  };
}
export function item(s: Sprite, id: ItemId, c: Colors, hand: P2, deg: number, sway = 0): void {
  if (id === 'none') return;
  const a = axis(hand, deg);
  const k = c.item;
  const R = ramp(k);
  const rod = (u0: number, u1: number, r: number, color: string, v = 0) => {
    const [x0, y0] = a.at(u0, v);
    const [x1, y1] = a.at(u1, v);
    s.part(limb(x0, y0, x1, y1, r), color, { shade: r > 1 ? 1 : 0 });
  };
  const shape = (color: string, ...uv: number[]) =>
    s.part(poly(...a.p(...uv)), color, { light: 1 });
  const stroke = (color: string, ...uv: number[]) => s.tint(line(...a.p(...uv)), color);
  const ball = (u: number, v: number, r: number, color: string) => {
    const [x, y] = a.at(u, v);
    s.part(ell(x, y, r), color, { light: r > 1.6 ? 1 : 0 });
  };
  switch (id) {
    case 'sword':
      rod(-3, 0, 0.8, WOOD);
      shape(k, 2, 1.3, 14, 1.3, 17.6, 0, 14, -1.3, 2, -1.3);
      stroke(R.shade, 3, 0, 14, 0);
      s.part(limb(...(a.p(2, 3, 2, -3) as [number, number, number, number]), 0.9), GOLD, {
        shade: 0,
      });
      break;
    case 'greatsword':
      rod(-5, 1, 0.8, WOOD);
      shape(k, 3, 2.4, 20, 2.4, 25, 0, 20, -2.4, 3, -2.4);
      stroke(R.shade, 4, 0, 21, 0);
      s.part(limb(...(a.p(2.4, 4.6, 2.4, -4.6) as [number, number, number, number]), 1.1), GOLD, {
        shade: 0,
      });
      break;
    case 'katana': {
      rod(-4, 1, 0.8, '#3a2f4a');
      const q = [a.at(2, 0), a.at(9, 0.7), a.at(18, 2.6)];
      s.part(chain([...q[0]!, 1], [...q[1]!, 1], [...q[2]!, 0.5]), k, { shade: 0, light: 0 });
      s.tint(line(...q.flat()), R.light);
      ball(1.6, 0, 1.4, GOLD);
      break;
    }
    case 'rapier':
      rod(-3, 0, 0.8, WOOD);
      rod(2, 19, 0.6, k);
      ball(1, 0, 2, GOLD);
      break;
    case 'dagger':
      rod(-2, 0, 0.8, WOOD);
      shape(k, 1.6, 1.1, 6.6, 1.1, 9.4, 0, 6.6, -1.1, 1.6, -1.1);
      s.part(limb(...(a.p(1.6, 1.8, 1.6, -1.8) as [number, number, number, number]), 0.7), GOLD, {
        shade: 0,
      });
      break;
    case 'axe':
      rod(-4, 14, 0.9, WOOD);
      s.part(poly(...a.p(8.6, -0.8, 7, -6.4, 11.6, -7.4, 15.8, -5.6, 14, -0.8)), k, { light: 1 });
      break;
    case 'hammer':
      rod(-4, 13, 0.9, WOOD);
      s.part(poly(...a.p(11, 5, 17, 5, 17, -5, 11, -5)), k, { shade: 2, light: 1 });
      stroke(R.deep, 12, 2.4, 17, 2.4);
      break;
    case 'spear':
      rod(-14, 17, 0.8, WOOD);
      shape(k, 17, 2, 20, 2, 25, 0, 20, -2, 17, -2);
      ball(16.4, 0, 1.3, c.accent);
      break;
    case 'scythe':
      rod(-14, 17, 0.9, WOOD);
      s.part(blob(...a.p(17.4, 1, 18.4, -5, 15, -11, 8.4, -14.4, 12, -9, 14, -4)), k, {
        shade: 1,
        light: 1,
      });
      break;
    case 'staff': {
      rod(-14, 13, 0.9, WOOD);
      ball(17.4, 0, 3.4, c.accent);
      s.part(limb(...(a.p(13.4, 3.4, 16, 5) as [number, number, number, number]), 0.8), GOLD, {
        shade: 0,
      });
      s.part(limb(...(a.p(13.4, -3.4, 16, -5) as [number, number, number, number]), 0.8), GOLD, {
        shade: 0,
      });
      s.part(limb(...(a.p(13.2, 3.2, 13.2, -3.2) as [number, number, number, number]), 0.7), GOLD, {
        shade: 0,
      });
      break;
    }
    case 'wand': {
      rod(-2, 8, 0.6, '#ffffff');
      const [x, y] = a.at(11, 0);
      const star = poly(
        ...Array.from({ length: 10 }, (_, i) => {
          const r = i % 2 ? 1.7 : 4;
          const t = (i * Math.PI) / 5;
          return [x + Math.sin(t) * r, y - Math.cos(t) * r];
        }).flat(),
      );
      s.part(star, c.accent, { light: 1 });
      break;
    }
    case 'broom':
      rod(-15, 9, 0.8, WOOD);
      s.part(poly(...a.p(8, 1.4, 12, 3.4, 18, 3, 18, -3, 12, -3.4, 8, -1.4)), '#d9b25a', {
        shade: 1,
        light: 1,
      });
      s.part(limb(...(a.p(10, 2.2, 10, -2.2) as [number, number, number, number]), 0.7), c.accent, {
        shade: 0,
      });
      stroke('#a9803a', 12, 1, 18, 1);
      stroke('#a9803a', 12, -1, 18, -1);
      break;
    case 'bow': {
      const q = [a.at(11, 2.4), a.at(8, -2.2), a.at(0, -3.4 + 3), a.at(-8, -2.2), a.at(-11, 2.4)];
      s.paint(line(...q[0]!, ...a.at(0, 3.2), ...q[4]!), '#f2efe6');
      s.part(
        or(
          limb(...q[0]!, ...q[1]!, 0.8),
          limb(...q[1]!, ...q[2]!, 1),
          limb(...q[2]!, ...q[3]!, 1),
          limb(...q[3]!, ...q[4]!, 0.8),
        ),
        k,
        { shade: 0 },
      );
      break;
    }
    case 'pistol':
      s.part(poly(...a.p(-1.6, -2, 0.8, -2, 1.4, 1, -1, 1)), ramp(k).deep, { shade: 0 });
      s.part(poly(...a.p(-1.6, 0.6, 7, 0.6, 7, 3, -1.6, 3)), k, { light: 1 });
      break;
    case 'rifle':
      s.part(poly(...a.p(-8, -2.4, -3, 0, 5, 0, 5, 2, -4, 2, -8, 1)), WOOD, { light: 1 });
      rod(4, 17, 0.8, k, 1.4);
      rod(-1, 5, 0.6, ramp(k).deep, 3.2);
      break;
    case 'bat':
      s.part(
        limb(...(a.p(-3, 0, 16, 0) as [number, number, number, number]), 0.7, 2),
        k === STEEL ? WOOD : k,
        { light: 1 },
      );
      break;
    case 'umbrella':
      rod(-5, 2, 0.7, WOOD);
      s.part(poly(...a.p(2, 2.4, 15, 0.8, 18, 0, 15, -0.8, 2, -2.4)), c.accent, { light: 1 });
      stroke(ramp(c.accent).shade, 3, 0, 15, 0);
      break;
    case 'fan':
      s.part(poly(...a.p(0, 0, 8, 6.4, 10.6, 2, 10.6, -2, 8, -6.4)), c.accent, { light: 1 });
      stroke('#ffffff', 0, 0, 9, 0);
      stroke('#ffffff', 0, 0, 7.4, 4);
      stroke('#ffffff', 0, 0, 7.4, -4);
      break;
    case 'flag': {
      rod(-14, 20, 0.8, WOOD);
      const w = sway * 0.6;
      s.part(
        poly(...a.p(19, -0.6, 18.4 + w, -7, 19 - w, -14, 9 - w, -14, 8.4 + w, -7, 9, -0.6)),
        c.accent,
        { shade: 1, light: 1 },
      );
      ball(20.6, 0, 1.2, GOLD);
      break;
    }
    case 'mic':
      rod(-2, 4, 0.9, '#3a3644');
      ball(6, 0, 2.4, k);
      break;
    case 'magnifier': {
      rod(-3, 4, 0.9, WOOD);
      const [x, y] = a.at(8.4, 0);
      const ring = ell(x, y, 4.4);
      s.part(ring, GOLD, { shade: 0 });
      s.paint(ell(x, y, 3), '#bfe6f5').paint(ell(x + 1, y - 1, 1), '#ffffff');
      break;
    }
    case 'flashlight':
      rod(-2, 4, 1.1, '#3a3644');
      s.part(poly(...a.p(4, 1.6, 7, 2.4, 7, -2.4, 4, -1.6)), k, { shade: 0 });
      break;
    case 'torch':
    case 'lantern':
      if (id === 'torch') {
        rod(-4, 7, 0.9, WOOD);
        const [x, y] = a.at(9.4, 0);
        flame(s, x, y, sway);
      } else lantern(s, hand, c, sway);
      break;
    case 'fish':
      s.part(
        blob(...a.p(0, 0.6, 5, 2.6, 11, 2.4, 14.6, 0, 11, -2.4, 5, -2.6, 0, -0.6)),
        '#8fb4d8',
        { shade: 1, light: 1 },
      );
      s.part(poly(...a.p(0.6, 0, -3.4, 2.8, -2.4, 0, -3.4, -2.8)), '#8fb4d8', { shade: 0 });
      s.dot(...(a.at(12, 0.6).map(Math.round) as [number, number]), '#1d1a2a');
      break;
  }
}
/** 手電筒的光：畫在外框之後 */
export function beam(s: Sprite, hand: P2, deg: number): void {
  const a = axis(hand, deg);
  s.paint(sub(poly(...a.p(8, 2.4, 26, 8, 26, -8, 8, -2.4)), s.mask()), '#fff3b0', 110);
}
function flame(s: Sprite, x: number, y: number, sway: number): void {
  const w = -Math.sign(sway) * Math.min(2, Math.abs(sway));
  s.part(
    poly(x - 2.8, y + 1, x - 2, y - 3, x + w, y - 7, x + 2.4, y - 3, x + 2.8, y + 1, x, y + 2.6),
    '#f0803a',
    { shade: 0 },
  );
  s.paint(poly(x - 1.4, y + 1, x + w * 0.5, y - 3.6, x + 1.6, y + 1, x, y + 2), '#ffe27a');
}
function lantern(s: Sprite, [x, y]: P2, c: Colors, sway: number): void {
  const w = -Math.max(-1, Math.min(1, sway * 0.5));
  s.paint(line(x, y, x + w, y + 3), '#2a2333');
  const cx = x + w;
  s.part(poly(cx - 3, y + 4, cx + 3, y + 4, cx + 3, y + 10, cx - 3, y + 10), '#ffe27a', {
    shade: 0,
  });
  s.paint(poly(cx - 1, y + 5.6, cx + 1.4, y + 5.6, cx + 1.4, y + 8.6, cx - 1, y + 8.6), '#ffffff');
  s.part(limb(cx - 2.6, y + 3.4, cx + 2.6, y + 3.4, 0.7), c.accent, { shade: 0 });
  s.part(limb(cx - 2.6, y + 10.4, cx + 2.6, y + 10.4, 0.7), c.accent, { shade: 0 });
}
export function offhand(
  s: Sprite,
  id: OffhandId,
  c: Colors,
  [x, y]: P2,
  sway: number,
  lift: number,
): void {
  const R = ramp(c.item);
  switch (id) {
    case 'none':
      return;
    case 'shield':
      s.part(ell(x, y - 1, 5.6), c.item, { shade: 1, light: 1 });
      s.paint(ell(x, y - 1, 3.6), c.accent).paint(ell(x, y - 1, 1.4), GOLD);
      return;
    case 'kite': {
      const m = poly(x - 5, y - 7, x, y - 8.4, x + 5, y - 7, x + 4.6, y, x, y + 6.4, x - 4.6, y);
      s.part(m, c.accent, { shade: 1, light: 1 });
      s.tint(or(line(x, y - 8, x, y + 5), line(x - 4, y - 3, x + 4, y - 3)), R.light);
      return;
    }
    case 'book':
      s.part(poly(x - 4, y - 4, x + 3.4, y - 4, x + 3.4, y + 4.4, x - 4, y + 4.4), c.accent, {
        light: 1,
      });
      s.tint(line(x + 3, y - 3, x + 3, y + 4), '#fff6e0');
      s.paint(ell(x - 0.4, y, 1.4), GOLD);
      return;
    case 'orb':
      s.part(ell(x, y + 1, 3.6), c.accent, { shade: 1, light: 1 });
      s.paint(ell(x + 1, y - 0.6, 1), '#ffffff');
      return;
    case 'lantern':
      lantern(s, [x, y], c, sway);
      return;
    case 'torch':
      s.part(limb(x - 1, y + 4, x, y - 5, 0.9), WOOD, { shade: 0 });
      flame(s, x, y - 8, sway);
      return;
    case 'dagger':
      item(s, 'dagger', c, [x, y], lift > 40 ? 10 : -60);
      return;
    case 'pistol':
      item(s, 'pistol', c, [x, y], lift > 40 ? 0 : -70);
      return;
    case 'bag':
      s.part(poly(x - 4.4, y + 2, x + 4.4, y + 2, x + 4.4, y + 8, x - 4.4, y + 8), c.accent, {
        light: 1,
      });
      s.paint(
        line(x - 2, y + 1, x - 1.4, y - 1, x + 1.4, y - 1, x + 2, y + 1),
        ramp(c.accent).line,
      );
      s.dot(Math.round(x), Math.round(y + 4), GOLD);
      return;
    case 'teddy': {
      const f = '#c08a56';
      s.part(or(ell(x - 2.6, y + 0.4, 1.5), ell(x + 2.6, y + 0.4, 1.5)), f, { shade: 0 });
      s.part(ell(x, y + 7, 2.8, 2.6), f);
      s.part(ell(x, y + 3, 3.4, 3), f, { light: 1 });
      const [X, Y] = [Math.round(x), Math.round(y)];
      s.dot(X - 1, Y + 3, '#2a1a1c')
        .dot(X + 2, Y + 3, '#2a1a1c')
        .dot(X, Y + 4, '#5c3a2a')
        .dot(X + 1, Y + 4, '#5c3a2a');
      return;
    }
    case 'bouquet':
      s.part(poly(x - 3.4, y - 3, x + 3.4, y - 3, x + 0.8, y + 5, x - 0.8, y + 5), '#fff6ea', {
        shade: 1,
      });
      for (const [dx, dy, k] of [
        [-3, -4, c.accent],
        [3, -4, c.accent],
        [0, -6.4, '#ffffff'],
        [0, -3, c.accent],
      ] as const)
        s.part(ell(x + dx, y + dy, 1.9), k, { shade: 1 });
      return;
    case 'potion':
      s.part(
        or(ell(x, y + 2, 3), poly(x - 1, y - 3, x + 1, y - 3, x + 1, y, x - 1, y)),
        '#dff1fa',
        { shade: 0 },
      );
      s.paint(
        sub(ell(x, y + 2, 2.4), poly(x - 4, y - 3, x + 4, y - 3, x + 4, y + 1, x - 4, y + 1)),
        c.accent,
      );
      s.part(limb(x - 0.6, y - 3.6, x + 0.6, y - 3.6, 0.7), WOOD, { shade: 0 });
      return;
    case 'balloon': {
      const w = -sway;
      s.paint(line(x, y, x - 2 + w * 0.5, y - 12, x - 3 + w, y - 22), '#4a4358');
      s.part(
        blob(x - 3 + w, y - 36, x + 2.6 + w, y - 31, x - 2.8 + w, y - 22.6, x - 8.6 + w, y - 31),
        c.accent,
        { shade: 1, light: 1 },
      );
      s.paint(ell(x - 1 + w, y - 32, 1), '#ffffff');
    }
  }
}

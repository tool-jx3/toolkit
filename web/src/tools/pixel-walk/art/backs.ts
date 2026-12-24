/** 背上與尾巴（都在身體後面；圍巾的前半另外畫在身體前面） */
import type { BackId, Colors, TailId } from '../parts';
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
} from './pen';
import type { Joints, Pose } from './rig';

export function tail(s: Sprite, id: TailId, c: Colors, j: Joints, pose: Pose): void {
  if (id === 'none') return;
  const x = 27 + j.body[0];
  const y = 46 + j.body[1];
  const w = pose.wag * 1.6;
  const k = pose.sway * 0.7;
  const fur = c.hair;
  const at = (...p: [number, number, number][]) =>
    chain(...p.map(([a, b, r]) => [x + a, y + b, r] as const));
  switch (id) {
    case 'cat':
      s.part(
        at(
          [1, 0, 1.6],
          [-5, 3, 1.7],
          [-10 - k, 1 - w * 0.4, 1.7],
          [-12 - k, -6 - w, 1.7],
          [-9 - k - w, -11 - w, 1.4],
        ),
        fur,
        { light: 1 },
      );
      return;
    case 'mouse':
      s.part(
        at(
          [1, 1, 1],
          [-6, 6, 0.9],
          [-12 - k, 5 - w, 0.8],
          [-15 - k, -1 - w, 0.7],
          [-12 - k, -5 - w, 0.5],
        ),
        '#eba9a9',
        { shade: 0 },
      );
      return;
    case 'fox':
    case 'nine': {
      const one = (dx: number, dy: number) => {
        const m = at(
          [1, 1, 1.8],
          [-5, 3 + dy * 0.3, 3.4],
          [-11 - k + dx * 0.6, dy * 0.7 - w * 0.5, 4.4],
          [-14 - k + dx, -8 + dy - w, 3.4],
          [-13 - k + dx, -14 + dy - w, 0.8],
        );
        s.part(m, fur, { shade: 1, light: 1 });
        s.tint(
          and(
            m,
            from((a, b) => b < y - 8 + dy - w + ((a * 7) % 3)),
          ),
          '#fff6ea',
        );
      };
      if (id === 'nine')
        for (const [dx, dy] of [
          [8, -8],
          [3, -6],
          [-3, -3],
          [-4, 4],
          [-1, 9],
        ] as const)
          one(dx, dy);
      else one(0, 0);
      return;
    }
    case 'wolf': {
      const m = at([1, 1, 2], [-6, 4, 3.6], [-12 - k, 5 - w, 3.4], [-17 - k, 2 - w * 1.6, 1]);
      s.part(m, fur, { shade: 1, light: 1 });
      s.tint(
        and(
          m,
          from((a) => a < x - 12 - k),
        ),
        ramp(fur).light,
      );
      return;
    }
    case 'rabbit':
      s.part(ell(x - 2, y + 1 - w * 0.3, 3.2), '#ffffff', { shade: 1 });
      return;
    case 'demon': {
      const h = blend(c.back, '#2a1b2c', 0.4);
      const [tx, ty] = [x - 12 - k - w, y - 11 - w];
      s.part(
        at([1, 1, 0.9], [-6, 5, 0.9], [-12 - k, 3 - w * 0.5, 0.9], [-12 - k - w, -8 - w, 0.8]),
        h,
        { shade: 0 },
      );
      s.part(poly(tx - 3.4, ty + 2, tx + 3.4, ty + 2, tx, ty - 4), h, { light: 1 });
      return;
    }
    case 'dragon': {
      const m = at([2, 0, 3.4], [-5, 5, 3.2], [-12 - k, 6 - w * 0.5, 2.3], [-17 - k, 1 - w, 0.9]);
      s.part(
        poly(
          x - 2,
          y - 1,
          x - 4,
          y - 4,
          x - 6,
          y + 1,
          x - 9,
          y - 1.6,
          x - 10,
          y + 3,
          x - 14 - k,
          y,
          x - 14 - k,
          y + 5,
        ),
        c.accent,
        { shade: 0 },
      );
      s.part(m, c.back, { shade: 1, light: 1 });
    }
  }
}

export function back(s: Sprite, id: BackId, c: Colors, j: Joints, pose: Pose): void {
  const [bx, by] = j.body;
  const k = c.back;
  const w = pose.wag;
  const sway = pose.sway;
  const o = { shade: 1, light: 1 };
  /** 照身體的位置 */
  const p = (...xy: number[]) => xy.map((v, i) => v + (i % 2 ? by : bx));
  /** 遠的那一側的翅膀：小一點、左右相反 */
  const far = (...xy: number[]) =>
    p(...xy.map((v, i) => (i % 2 ? 40 + (v - 40) * 0.8 : 36 + (30 - v) * 0.68)));
  switch (id) {
    case 'none':
    case 'scarf':
      return;
    case 'cape':
    case 'tornCape': {
      const long = pose.sit ? 57 : 56.6 + pose.y;
      const l = 18 - sway * 2.2;
      const m = poly(
        ...p(27, 33, 39, 33, 42, 42),
        41 + bx - sway * 0.6,
        long,
        l + bx,
        long - Math.max(0, sway - 2) * 1.6,
        ...p(20 - sway, 44),
      );
      const torn = id === 'tornCape';
      const cut = torn
        ? or(
            ...[0, 1, 2, 3, 4].map((i) =>
              poly(
                l + bx + i * 5 + 1,
                long + 2,
                l + bx + i * 5 + 3,
                long - 5 - (i % 2) * 2,
                l + bx + i * 5 + 5,
                long + 2,
              ),
            ),
          )
        : null;
      const shape = cut ? m.map((v, i) => (v && !cut[i] ? 1 : 0)) : m;
      s.part(shape, k, { shade: 2, light: 1 });
      const r = ramp(k);
      s.tint(and(shape, line(...p(24 - sway * 0.5, 40), l + 5 + bx, long)), r.deep);
      s.tint(and(shape, line(...p(27 - sway * 0.3, 40), l + 11 + bx, long)), r.shade);
      return;
    }
    case 'backpack':
      s.part(blob(...p(18, 36, 28, 34, 29, 47, 18, 48, 16.4, 42)), k, { shade: 2, light: 1 });
      s.part(
        limb(...(p(17.4, 34, 27, 32.6) as [number, number, number, number]), 2.4),
        c.accent,
        o,
      );
      s.tint(rect(Math.round(18 + bx), Math.round(42 + by), 8, 1), ramp(k).line);
      return;
    case 'satchel':
      return;
    case 'quiver': {
      for (const [dx, c1] of [
        [0, '#ffffff'],
        [3, c.accent],
        [-2.6, c.accent],
      ] as const) {
        s.paint(line(...p(22, 36, 17 + dx, 27)), '#8a5a36');
        s.part(ell(17 + dx + bx, 26 + by, 1.4, 2), c1, { shade: 0 });
      }
      s.part(poly(...p(16.6, 32, 22, 29.6, 30, 44, 25, 47)), k, { shade: 1, light: 1 });
      return;
    }
    case 'swordBack': {
      s.part(limb(...(p(42, 52, 19, 30) as [number, number, number, number]), 1.7), k, o);
      s.part(
        limb(...(p(15.6, 32.4, 21.4, 26.4) as [number, number, number, number]), 0.9),
        '#e8bd52',
        { shade: 0 },
      );
      s.part(limb(...(p(17, 28, 11.4, 22.6) as [number, number, number, number]), 0.9), '#8a5a36', {
        shade: 0,
      });
      return;
    }
    case 'guitar': {
      s.part(limb(...(p(22, 40, 11, 19) as [number, number, number, number]), 1), '#5c3a2a', {
        shade: 0,
      });
      s.part(limb(...(p(11.6, 20, 10, 16.6) as [number, number, number, number]), 1.7), '#3a2a24', {
        shade: 0,
      });
      s.part(or(ell(25 + bx, 46 + by, 6.8), ell(21.4 + bx, 39 + by, 4.8)), k, {
        shade: 2,
        light: 1,
      });
      s.paint(ell(22.6 + bx, 41.4 + by, 1.7), '#3a2a24');
      return;
    }
    case 'angel': {
      const f = w * 2.4;
      const wing = (d: number, q: number) =>
        blob(
          ...p(
            30,
            40,
            24 - d,
            32 - f * q,
            14 - d,
            27 - f * 1.6 * q,
            6 - d,
            28 - f * 2 * q,
            8 - d,
            35 - f * q,
            11 - d,
            40,
            17 - d,
            43,
            24 - d,
            45,
          ),
        );
      s.part(
        blob(
          ...far(
            30,
            40,
            24,
            32 - f,
            14,
            27 - f * 1.6,
            6,
            28 - f * 2,
            8,
            35 - f,
            11,
            40,
            17,
            43,
            24,
            45,
          ),
        ),
        '#dfe3f2',
        { shade: 1 },
      );
      s.part(wing(-2, 1.2), '#dfe3f2', { shade: 1 });
      const m = wing(0, 1);
      s.part(m, '#ffffff', { shade: 1 });
      for (const [x0, y0, x1, y1] of [
        [10, 32, 17, 34],
        [12, 37, 20, 38],
        [16, 41, 23, 41],
      ] as const)
        s.tint(line(...p(x0, y0 - f, x1, y1 - f * 0.5)), '#c3c8e2');
      return;
    }
    case 'bat':
    case 'dragonWings': {
      const f = w * 2.6;
      const big = id === 'dragonWings' ? 4 : 0;
      const bone = id === 'bat' ? blend(k, '#1b0f20', 0.45) : k;
      const wing = (d: number, at = p) =>
        poly(
          ...at(
            30,
            40,
            23 + d,
            28 - big - f,
            8 + d - big,
            24 - big - f * 2,
            5 + d - big,
            36 - f * 1.4,
            10 + d - big,
            35 - f,
            11 + d,
            43 - f * 0.6,
            17 + d,
            39 - f * 0.4,
            21 + d,
            46,
            25 + d,
            42,
          ),
        );
      s.part(wing(0, far), ramp(bone).shade, { shade: 0 });
      s.part(wing(3), ramp(bone).shade, { shade: 0 });
      s.part(wing(0), bone, { shade: 1, light: 1 });
      s.tint(
        or(
          line(...p(23, 29 - big - f, 11, 42 - f * 0.6)),
          line(...p(23, 29 - big - f, 6 - big, 34 - f * 1.4)),
          line(...p(23, 29 - big - f, 21, 44)),
        ),
        ramp(bone).deep,
      );
      return;
    }
    case 'fairy': {
      const f = w * 2;
      const color = blend(k, '#ffffff', 0.55);
      s.part(ell(45 + bx, 33 + by - f, 8, 4, -34), ramp(color).shade, { shade: 0 });
      s.part(ell(17 + bx, 33 + by - f, 10, 5, 30), color, { shade: 0 });
      s.part(ell(19 + bx, 44 + by + f * 0.4, 7.4, 3.8, -28), color, { shade: 0 });
      s.tint(or(line(...p(28, 38, 10, 29 - f)), line(...p(28, 41, 14, 46 + f * 0.4))), '#ffffff');
      return;
    }
    case 'bow':
      s.part(poly(...p(25, 41, 14 - sway, 35 - w, 13 - sway, 46 - w)), k, { shade: 1, light: 1 });
      s.part(poly(...p(25, 43, 17 - sway, 56, 23 - sway, 57)), k, { shade: 1 });
  }
}
/** 身體前面的部分：圍巾、背帶 */
export function backFront(s: Sprite, id: BackId, c: Colors, j: Joints, pose: Pose): void {
  const [bx, by] = j.body;
  const k = c.back;
  const R = ramp(k);
  const p = (...xy: number[]) => xy.map((v, i) => v + (i % 2 ? by : bx));
  switch (id) {
    case 'scarf': {
      const w = pose.sway;
      s.part(
        chain(
          [27 + bx, 34 + by, 1.8],
          [20 + bx - w, 36 + by - w * 0.6, 2.2],
          [13 + bx - w * 1.6, 38 + by - w * 1.4 + pose.wag, 2.2],
        ),
        k,
        { shade: 1, light: 1 },
      );
      s.part(limb(28 + bx, 33.4 + by, 39 + bx, 33.4 + by, 2.2), k, { shade: 1, light: 1 });
      s.tint(rect(Math.round(32 + bx), 30 + by, 1, 6), R.shade);
      return;
    }
    case 'cape':
    case 'tornCape':
      s.part(limb(28 + bx, 33.4 + by, 38 + bx, 33.4 + by, 1.2), k, { shade: 0, light: 1 });
      s.part(ell(35 + bx, 34 + by, 1.3), '#e8bd52', { shade: 0 });
      return;
    case 'backpack':
    case 'guitar':
    case 'swordBack':
    case 'quiver':
      s.tint(line(...p(29, 34, 30, 41)), id === 'backpack' ? R.deep : '#5c3a2a');
      if (id !== 'backpack') s.tint(line(...p(28, 34, 38, 43)), '#5c3a2a');
      return;
    case 'satchel':
      s.tint(line(...p(38, 33, 29, 43)), R.deep);
      s.part(poly(...p(23, 43, 31, 43, 31, 50, 23, 50)), k, { shade: 1, light: 1 });
      s.tint(line(...p(23, 46, 31, 46)), R.line);
      s.dot(Math.round(27 + bx), Math.round(46 + by), '#e8bd52');
  }
}

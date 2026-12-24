/** 動作的特效：揮砍的光、法陣、槍火、灰塵。畫在外框之後，不描黑邊 */
import type { Colors, ItemId } from '../parts';
import { and, blend, ell, from, GROUND, limb, line, or, poly, rect, type Sprite, sub } from './pen';
import type { Joints, P2, Pose } from './rig';

const star = (x: number, y: number, r: number) =>
  or(
    poly(
      x,
      y - r,
      x + r * 0.3,
      y - r * 0.3,
      x + r,
      y,
      x + r * 0.3,
      y + r * 0.3,
      x,
      y + r,
      x - r * 0.3,
      y + r * 0.3,
      x - r,
      y,
      x - r * 0.3,
      y - r * 0.3,
    ),
    rect(Math.round(x), Math.round(y - r), 1, Math.round(r * 2) + 1),
    rect(Math.round(x - r), Math.round(y), Math.round(r * 2) + 1, 1),
  );
const LONG: ReadonlySet<ItemId> = new Set<ItemId>([
  'greatsword',
  'scythe',
  'broom',
  'flag',
  'spear',
]);

/** behind：身體後面的（法陣）；不給就是前面的 */
export function fx(
  s: Sprite,
  pose: Pose,
  j: Joints,
  c: Colors,
  item: ItemId,
  behind: boolean,
): void {
  if (!pose.fx) return;
  const [kind, k] = pose.fx;
  const A = c.accent;
  const pale = blend(A, '#ffffff', 0.72);
  const [hx, hy] = j.far.hand;
  const chest: P2 = [33 + j.body[0], 40 + j.body[1]];
  if (behind) {
    if (kind === 'magic') {
      const grow0 = Math.min(1, k * 2.4) * (k > 0.8 ? 0.7 : 1);
      const r = 21 * grow0;
      const cy = GROUND - 0.4;
      if (r < 4) return;
      s.paint(sub(ell(MIDX, cy, r, r * 0.26), ell(MIDX, cy, r - 1.4, r * 0.26 - 1.1)), A);
      s.paint(
        sub(ell(MIDX, cy, r * 0.66, r * 0.16), ell(MIDX, cy, r * 0.66 - 1.3, r * 0.16 - 0.9)),
        pale,
      );
    }
    return;
  }
  switch (kind) {
    case 'slash': {
      const R = LONG.has(item) ? 30 : 23;
      const [cx, cy] = [chest[0] + 2, chest[1] - 1];
      const a0 = [-56, -58, -10][k < 0.3 ? 0 : k < 0.7 ? 1 : 2]!;
      const a1 = [2, 48, 58][k < 0.3 ? 0 : k < 0.7 ? 1 : 2]!;
      const thin = [6.5, 7.5, 2.2][k < 0.3 ? 0 : k < 0.7 ? 1 : 2]!;
      const band = (grow0: number) =>
        from((x, y) => {
          const d = Math.hypot(x - cx, (y - cy) * 1.05);
          const a = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
          if (a < a0 || a > a1) return false;
          const t = (a - a0) / (a1 - a0);
          return (
            d <= R &&
            d >= R - thin * grow0 * Math.sin(Math.min(1, t * 1.25 + 0.1) * Math.PI * 0.9 + 0.1)
          );
        });
      s.paint(band(1), A, 235).paint(band(0.62), pale).paint(band(0.3), '#ffffff');
      return;
    }
    case 'thrust': {
      const long = LONG.has(item) || item === 'umbrella' || item === 'rapier' ? 24 : 12;
      const x = hx + long;
      const n = k < 0.3 ? 1 : 0.55;
      for (const dy of [-4, 0, 4])
        s.paint(
          limb(x - 12 * n, hy + dy, x + 6 * n - Math.abs(dy), hy + dy * 0.5, 0.6, 0.4),
          dy ? A : '#ffffff',
        );
      if (k < 0.3) s.paint(star(x + 5, hy, 5), pale).paint(star(x + 5, hy, 3), '#ffffff');
      return;
    }
    case 'punch': {
      const x = hx + 5;
      s.paint(star(x, hy, k < 0.3 ? 7 : 4), A).paint(star(x, hy, k < 0.3 ? 4 : 2), '#ffffff');
      return;
    }
    case 'muzzle': {
      const x = hx + (item === 'rifle' ? 18 : 8);
      const y = hy - (k < 0.3 ? (item === 'rifle' ? 6 : 5) : 2.4);
      if (k < 0.3) {
        s.paint(star(x + 3, y, 6), '#ffb13d').paint(star(x + 3, y, 3.6), '#fff3b0');
        s.paint(line(x + 11, y, x + 18, y), '#ffe27a');
      } else
        s.paint(ell(x + 1, y - 2, 1.8), '#d5d9e2', 190).paint(
          ell(x + 3, y - 5, 1.2),
          '#d5d9e2',
          150,
        );
      return;
    }
    case 'arrow': {
      const pull = k < 0 ? -(1 + k) * 8 : 0;
      const x = k < 0 ? hx + 4 + pull : hx + 8 + k * 26;
      const y = hy;
      if (k > 0.7) return;
      s.paint(line(x - 10, y, x + 2, y), '#6b4530').paint(
        poly(x + 2, y - 2, x + 6, y, x + 2, y + 2),
        '#e6ecf5',
      );
      s.paint(or(line(x - 11, y - 1, x - 9, y - 1), line(x - 11, y + 1, x - 9, y + 1)), A);
      if (k >= 0) s.paint(line(x - 20, y, x - 13, y), pale, 180);
      return;
    }
    case 'magic': {
      const up = k * 30;
      const tip = [hx + Math.cos(((pose.tool ?? 90) * Math.PI) / 180) * 14, hy - 14] as const;
      [0, 1, 2, 3, 4, 5].forEach((i) => {
        const x = MIDX + [-17, 18, -11, 14, -20, 21][i]!;
        const y = GROUND - 2 - ((up + i * 7) % 30);
        const r = [1.4, 1, 2, 1.4, 1, 2][i]!;
        s.paint(
          r > 1.6 ? star(x, y, 2) : rect(Math.round(x), Math.round(y), 1, 2),
          i % 2 ? A : pale,
        );
      });
      if (k > 0.3 && k < 0.85)
        s.paint(star(tip[0], tip[1] - 3, 5), pale).paint(star(tip[0], tip[1] - 3, 3), '#ffffff');
      return;
    }
    case 'burst': {
      const out = item === 'staff' ? 18 : item === 'wand' ? 12 : 9;
      const a = ((pose.tool ?? 0) * Math.PI) / 180;
      const [tx, ty] = [hx + Math.cos(a) * out, hy - Math.sin(a) * out];
      if (k < 0.5) {
        const r = 2 + k * 6;
        s.paint(star(tx, ty, r + 1.6), A).paint(ell(tx, ty, r * 0.6), '#ffffff');
        return;
      }
      const x = Math.max(54, tx + 5) + (k - 0.5) * 44;
      const y = Math.min(chest[1], ty + 1);
      const r = k > 0.8 ? 4 : 5.4;
      s.paint(or(limb(x - 14, y - 2, x, y, 0.5, 2), limb(x - 17, y + 2, x, y, 0.4, 2.4)), A, 200);
      s.paint(ell(x, y, r), A)
        .paint(ell(x + 0.6, y, r * 0.66), pale)
        .paint(ell(x + 1, y - 0.6, r * 0.34), '#ffffff');
      return;
    }
    case 'impact': {
      const x = 45 + pose.x;
      const y = 33;
      if (k < 0.3) s.paint(star(x, y, 9), '#ffcf4a').paint(star(x, y, 5.6), '#ffffff');
      else
        for (const [dx, dy] of [
          [6, -6],
          [8, 3],
          [3, 8],
          [-2, -9],
        ] as const)
          s.paint(ell(x + dx * (0.6 + k), y + dy * (0.6 + k), 1), '#ffcf4a');
      return;
    }
    case 'guard': {
      const x = 50 + pose.x;
      const m = and(
        sub(ell(x - 14, 40, 19, 22), ell(x - 17, 40, 19, 22)),
        from((a) => a > x - 3),
      );
      const on = Math.sin(k * Math.PI * 2) > 0.4;
      s.paint(m, on ? '#ffffff' : A, on ? 235 : 170);
      return;
    }
    case 'dust': {
      const p = (k * 2) % 1;
      const x = MIDX - 9 + pose.x;
      s.paint(ell(x - p * 6, GROUND - 1 - p * 2, 2.4 - p), '#efe9dc', 210);
      s.paint(ell(x - 5 - p * 6, GROUND - 1.6 - p * 2.4, 1.8 - p), '#efe9dc', 170);
      if (k === 0) s.paint(ell(MIDX + 12, GROUND - 1, 2.2), '#efe9dc', 200);
      return;
    }
    case 'zzz': {
      const z = (x: number, y: number, n: number) => {
        s.paint(or(line(x, y, x + n, y, x, y + n, x + n, y + n)), '#ffffff');
      };
      const p = (k * 3) % 3;
      z(15 + (p > 1 ? 1 : 0), 26, 3);
      if (p >= 1) z(20, 18, 4);
      if (p >= 2) z(26, 9, 5);
      return;
    }
    case 'words': {
      const n = Math.floor(k * 4 + 0.01) % 4;
      const [x, y] = [46 + j.head[0], 3 + j.head[1]];
      s.paint(
        or(
          rect(x + 1, y - 1, 14, 10),
          rect(x, y, 16, 8),
          poly(x + 1, y + 7, x + 5, y + 8, x - 1, y + 13),
        ),
        '#2a2333',
      );
      s.paint(
        or(rect(x + 1, y, 14, 8), poly(x + 2, y + 7, x + 4, y + 7, x + 1, y + 11)),
        '#ffffff',
      );
      for (let i = 0; i < Math.max(1, n); i++) s.paint(rect(x + 3 + i * 4, y + 3, 2, 2), '#2a2333');
      return;
    }
    case 'notes':
      return;
  }
}
const MIDX = 32;

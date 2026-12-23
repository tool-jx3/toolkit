/**
 * 手上拿的東西與場景的家具（規格 3.4）：簡單的形狀，全部是本站自己做的。
 *
 * 手上的東西：原點是握把，+y＝大拇指的方向（劍身往上），+z＝手指的方向（槍口、箭頭），
 * 左手掌心在 −x、右手掌心在 +x（out＝手背那一邊，左手 1、右手 −1）。單位是公分。
 */
import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { join, loft, rod } from './flesh';
import type { V3 } from './skeleton';

export const HELD = [
  'sword',
  'katana',
  'greatsword',
  'rapier',
  'dagger',
  'axe',
  'hammer',
  'mace',
  'spear',
  'halberd',
  'scythe',
  'whip',
  'shield',
  'towershield',
  'bow',
  'arrow',
  'crossbow',
  'pistol',
  'rifle',
  'staff',
  'wand',
  'orb',
  'book',
  'scroll',
  'potion',
  'torch',
  'flashlight',
  'lantern',
  'magnifier',
  'pen',
  'phone',
  'camera',
  'mic',
  'cup',
  'glass',
  'umbrella',
  'parasol',
  'fan',
  'cane',
  'flag',
  'flower',
  'bag',
  'mask',
  'guitar',
  'violin',
  'flute',
  'tray',
  'broom',
  'ladle',
] as const;
export type Held = (typeof HELD)[number];

export const SCENERY = [
  'chair',
  'stool',
  'throne',
  'sofa',
  'box',
  'stairs',
  'table',
  'desk',
  'bed',
  'wall',
  'door',
  'pillar',
  'rail',
  'rock',
  'barrel',
  'crate',
  'grave',
  'ladder',
] as const;
export type Scenery = (typeof SCENERY)[number];

/** 深淺：0＝主色、−1＝暗、1＝亮 */
export interface Part {
  geometry: BufferGeometry;
  shade: -1 | 0 | 1;
}
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0): BufferGeometry =>
  new BoxGeometry(w, h, d).translate(x, y, z);
/** 直的圓柱：從 y0 到 y1 */
const tube = (r0: number, r1: number, y0: number, y1: number, x = 0, z = 0, n = 20) =>
  new CylinderGeometry(r1, r0, y1 - y0, n).translate(x, (y0 + y1) / 2, z);
const bar = (a: V3, b: V3, r: number) => rod({ a: new Vector3(...a), b: new Vector3(...b), r });
const orb = (r: number, x = 0, y = 0, z = 0) => new SphereGeometry(r, 24, 16).translate(x, y, z);
const ring = (r: number, t: number) => new TorusGeometry(r, t, 8, 30);
/** 扁的刀身：[y, 半寬（z）, 往 z 偏多少]，厚度在 x */
function blade(
  rows: readonly (readonly [number, number, number?])[],
  thick: number,
): BufferGeometry {
  return loft(
    rows.map(([y, w, z = 0]) => [y, thick, z + w, z - w, 0, 1.5] as const),
    { around: 12, steps: 3, cap: [0.2, 0.4] },
  );
}
const part = (shade: Part['shade'], ...list: BufferGeometry[]): Part => ({
  shade,
  geometry: join(list),
});
/** 一條線彎成的棒子 */
function bent(points: readonly V3[], r: number): BufferGeometry[] {
  return points.slice(1).map((p, i) => bar(points[i]!, p, r));
}
const arc = (n: number, f: (t: number) => V3): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** pull：弓拉開多少（0～1），其他東西用不到 */
export function heldParts(kind: Held, out: 1 | -1, pull = 0): Part[] {
  const palm = -out;
  switch (kind) {
    case 'sword':
      return [
        part(
          1,
          blade(
            [
              [7, 2.4],
              [20, 2.3],
              [62, 1.9],
              [72, 1.4],
              [79, 0.3],
            ],
            0.45,
          ),
        ),
        part(0, box(2.2, 1.8, 17, 0, 6.2), orb(2, 0, -9.5)),
        part(-1, tube(1.4, 1.4, -8, 5.4)),
      ];
    case 'rapier':
      return [
        part(
          1,
          blade(
            [
              [7, 0.9],
              [60, 0.7],
              [90, 0.2],
            ],
            0.45,
          ),
        ),
        part(
          0,
          new SphereGeometry(5.6, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.4)
            .rotateX(Math.PI)
            .translate(0, 10.5, 0),
          box(1.2, 1.2, 18, 0, 6),
          orb(1.7, 0, -9),
        ),
        part(-1, tube(1.2, 1.2, -8, 6)),
      ];
    case 'katana':
      return [
        part(
          1,
          blade(
            [
              [5, 1.7],
              [30, 1.6, -0.6],
              [58, 1.5, -2.4],
              [72, 1.3, -4.2],
              [78, 0.3, -5.6],
            ],
            0.42,
          ),
        ),
        part(0, tube(3.9, 3.9, 4.2, 5)),
        part(-1, tube(1.6, 1.5, -20, 4.2)),
      ];
    case 'greatsword':
      return [
        part(
          1,
          blade(
            [
              [8, 4.4],
              [30, 4.4],
              [92, 3.9],
              [106, 3],
              [118, 0.4],
            ],
            0.7,
          ),
        ),
        part(0, box(3, 2.6, 27, 0, 6.6), orb(2.8, 0, -27)),
        part(-1, tube(1.7, 1.6, -25, 5.4)),
      ];
    case 'dagger':
      return [
        part(
          1,
          blade(
            [
              [5, 1.7],
              [16, 1.6],
              [24, 0.2],
            ],
            0.4,
          ),
        ),
        part(0, box(2, 1.4, 8, 0, 4.4), orb(1.6, 0, -7)),
        part(-1, tube(1.3, 1.3, -6, 4)),
      ];
    case 'axe':
      return [
        part(-1, tube(1.6, 1.5, -24, 50)),
        part(
          1,
          loft(
            [
              [2, 1.4, 6, -6, 0, 3],
              [10, 1, 8, -8, 0, 3],
              [15, 0.2, 12, -12, 0, 3],
            ],
            { around: 16, cap: [0.3, 0.1] },
          )
            .rotateX(Math.PI / 2)
            .translate(0, 42, 0),
        ),
        part(0, box(4, 9, 5.4, 0, 42)),
      ];
    case 'hammer':
      return [
        part(-1, tube(1.8, 1.7, -26, 62)),
        part(0, new CylinderGeometry(7.4, 7.4, 28, 8).rotateX(Math.PI / 2).translate(0, 64, 0)),
        part(
          1,
          ...[-14.6, 14.6].map((z) =>
            new CylinderGeometry(8.2, 8.2, 3, 8).rotateX(Math.PI / 2).translate(0, 64, z),
          ),
        ),
      ];
    case 'mace':
      return [
        part(-1, tube(1.4, 1.4, -10, 38)),
        part(
          0,
          orb(5, 0, 42),
          ...[0, 1, 2, 3, 4, 5].map((i) => box(1.1, 10, 4, 0, 42, 5.2).rotateY((i * Math.PI) / 3)),
        ),
      ];
    case 'spear':
      return [
        part(-1, tube(1.5, 1.4, -72, 96)),
        part(
          1,
          blade(
            [
              [96, 1.6],
              [101, 3.4],
              [110, 2.2],
              [122, 0.2],
            ],
            0.7,
          ),
        ),
        part(0, tube(2.1, 2.1, 92, 96.5)),
      ];
    case 'halberd':
      return [
        part(-1, tube(1.6, 1.5, -78, 94)),
        part(
          1,
          blade(
            [
              [94, 1.6],
              [100, 2.4],
              [120, 0.2],
            ],
            0.7,
          ),
          loft(
            [
              [1, 1, 5, -5, 0, 3],
              [9, 0.8, 8, -9, 0, 3],
              [15, 0.2, 13, -14, 0, 3],
            ],
            { around: 16, cap: [0.2, 0.1] },
          )
            .rotateX(Math.PI / 2)
            .translate(0, 84, 0),
          new ConeGeometry(2.4, 12, 8).rotateX(-Math.PI / 2).translate(0, 84, -8),
        ),
        part(0, tube(2.3, 2.3, 76, 94)),
      ];
    case 'scythe':
      return [
        part(-1, tube(1.6, 1.5, -70, 86)),
        part(
          1,
          ...arc(10, (t) => [0, 85 - t * t * 26, t * 62])
            .slice(0, -1)
            .map((a, i, l) => {
              const b = l[i + 1] ?? ([0, 59, 62] as V3);
              return rod({
                a: new Vector3(...a),
                b: new Vector3(...b),
                r: 3.4 * (1 - i / 10.5),
              }).scale(0.28, 1, 1);
            }),
        ),
        part(0, tube(2.6, 2.6, 81, 88)),
      ];
    case 'whip':
      return [
        part(-1, tube(1.4, 1.2, -9, 8)),
        part(
          0,
          ...bent(
            arc(26, (t) => [
              Math.sin(t * 9) * 5 * t,
              8 + Math.sin(t * 5.2) * 30 * (1 - t * 0.2),
              t * 95,
            ]),
            0.8,
          ),
        ),
      ];
    case 'shield':
      return [
        part(
          0,
          new CylinderGeometry(27, 27, 2.4, 36).rotateZ(Math.PI / 2).translate(8.5 * out, 0, 0),
        ),
        part(
          1,
          ring(27, 1.6)
            .rotateY(Math.PI / 2)
            .translate(8.5 * out, 0, 0),
          new SphereGeometry(6, 20, 12).scale(0.6, 1, 1).translate(10 * out, 0, 0),
        ),
        part(
          -1,
          bar([4 * out, 8, 0], [0, 6, 0], 1),
          bar([4 * out, -8, 0], [0, -6, 0], 1),
          tube(1.2, 1.2, -6, 6),
        ),
      ];
    case 'towershield':
      return [
        part(0, box(2.6, 92, 48, 8.5 * out, 0, 0)),
        part(1, box(1.6, 96, 5, 10.2 * out, 0, 0), box(1.6, 5, 50, 10.2 * out, 14, 0)),
        part(
          -1,
          bar([5 * out, 7, 0], [0, 6, 0], 1),
          bar([5 * out, -7, 0], [0, -6, 0], 1),
          tube(1.2, 1.2, -6, 6),
        ),
      ];
    case 'bow': {
      const flex = pull * 11;
      const side = (s: 1 | -1) =>
        bent(
          arc(12, (t) => [
            0,
            s * (5 + t * (57 - pull * 7)),
            3 - (t * t * (20 + flex) - Math.max(0, t - 0.8) * 38),
          ]),
          1.15,
        );
      const tipY = 62 - pull * 7;
      const tipZ = 3 - (20 + flex) + 7.6;
      const nock = tipZ - pull * 46;
      return [
        part(0, ...side(1), ...side(-1)),
        part(-1, tube(1.7, 1.7, -6, 6, 0, 2)),
        part(
          1,
          bar([0, tipY, tipZ], [0, 0, nock], 0.28),
          bar([0, -tipY, tipZ], [0, 0, nock], 0.28),
        ),
        ...(pull > 0
          ? [
              part(
                1,
                bar([0, 2.6, nock], [0, 2.6, nock + 76], 0.45),
                new ConeGeometry(1.4, 5, 8).rotateX(Math.PI / 2).translate(0, 2.6, nock + 78),
              ),
            ]
          : []),
      ];
    }
    case 'arrow':
      return [
        part(0, bar([0, -12, 0], [0, 58, 0], 0.45)),
        part(
          1,
          new ConeGeometry(1.5, 5, 8).translate(0, 60, 0),
          box(0.4, 9, 3.6, 0, -8),
          box(3.6, 9, 0.4, 0, -8),
        ),
      ];
    case 'crossbow':
      return [
        part(-1, box(4, 5, 62, 0, 6, 16), tube(1.7, 1.7, -7, 5)),
        part(
          0,
          ...bent(
            arc(12, (t) => [(t - 0.5) * 66, 8, 42 - (t - 0.5) ** 2 * 60]),
            1.4,
          ),
        ),
        part(
          1,
          bar([-32, 8, 27], [0, 8, 8], 0.3),
          bar([32, 8, 27], [0, 8, 8], 0.3),
          bar([0, 9.4, 8], [0, 9.4, 48], 0.5),
        ),
      ];
    case 'pistol':
      return [
        part(0, box(2.6, 3.6, 19, 0, 5.4, 6.5), box(1, 1.2, 1.4, 0, 7.7, 14.6)),
        part(
          -1,
          box(2.5, 10.5, 4.2, 0, -1.4, 0).applyQuaternion(
            new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.16),
          ),
          ring(2.2, 0.4)
            .rotateY(Math.PI / 2)
            .translate(0, 2.2, 4),
        ),
      ];
    case 'rifle':
      return [
        part(
          0,
          box(3.4, 5.4, 34, 0, 6, 12),
          tube(1.1, 1.1, 28, 72)
            .rotateX(Math.PI / 2)
            .translate(0, 7, 0),
        ),
        part(
          -1,
          loft(
            [
              [-3, 1.7, 7.4, 2.6, 0, 3],
              [-14, 1.8, 7, 0.4, 0, 3],
              [-31, 1.9, 7.4, -5.6, 0, 3],
            ],
            { around: 16, cap: [0.4, 0.4] },
          )
            .rotateX(Math.PI / 2)
            .scale(1, -1, 1),
          box(3, 11, 4, 0, -1, 0),
          box(4, 5, 22, 0, 5.4, 38),
        ),
        part(
          1,
          tube(1.9, 1.9, 2, 22)
            .rotateX(Math.PI / 2)
            .translate(0, 11.6, 0),
          box(2.4, 14, 5, 0, -2, 16),
        ),
      ];
    case 'staff':
      return [
        part(-1, tube(1.6, 1.5, -92, 62)),
        part(0, ring(8, 1.3).translate(0, 71, 0), tube(2.4, 2.4, 58, 63)),
        part(1, orb(5, 0, 71)),
      ];
    case 'wand':
      return [part(-1, tube(1.3, 0.6, -6, 30)), part(1, orb(1.8, 0, 31))];
    case 'orb':
      return [part(1, orb(8, palm * 9, 0, 1))];
    case 'book':
      return [
        part(
          0,
          box(0.8, 17, 25, palm * 2.2, 8.7, 2).rotateZ(palm * 0.12),
          box(0.8, 17, 25, palm * 2.2, -8.7, 2).rotateZ(-palm * 0.12),
        ),
        part(
          1,
          box(2, 15.6, 23, palm * 3.7, 8.2, 2).rotateZ(palm * 0.12),
          box(2, 15.6, 23, palm * 3.7, -8.2, 2).rotateZ(-palm * 0.12),
        ),
      ];
    case 'scroll':
      return [
        part(1, box(0.4, 24, 32, 0, 0, 14)),
        part(-1, tube(1.7, 1.7, -15, 15, 0, -2), tube(1.7, 1.7, -15, 15, 0, 30)),
      ];
    case 'potion':
      return [part(0, orb(5.4, 0, -4), tube(1.7, 1.7, 0, 7)), part(-1, tube(1.6, 1.9, 7, 10))];
    case 'torch':
      return [
        part(-1, tube(1.3, 2, -14, 30)),
        part(0, tube(2.8, 3.6, 28, 36)),
        part(
          1,
          loft(
            [
              [36, 3.6, 3.6, -3.6],
              [42, 4.6, 4.6, -4.6],
              [50, 2.6, 2.6, -2.6],
              [58, 0.3, 0.3, -0.3],
            ],
            { cap: [1, 0.2] },
          ),
        ),
      ];
    case 'flashlight':
      return [
        part(-1, tube(1.7, 1.7, -9, 11)),
        part(0, tube(1.8, 3.2, 11, 15), tube(3.2, 3.2, 15, 18)),
      ];
    case 'lantern':
      return [
        part(
          -1,
          ring(6, 0.5)
            .rotateY(Math.PI / 2)
            .translate(0, 0, 6),
          new CylinderGeometry(3, 6.4, 4, 6).rotateX(-Math.PI / 2).translate(0, 0, 13),
          new CylinderGeometry(6.4, 6.4, 2, 6).rotateX(Math.PI / 2).translate(0, 0, 31),
        ),
        part(1, new CylinderGeometry(4.8, 4.8, 15, 6).rotateX(Math.PI / 2).translate(0, 0, 22.5)),
      ];
    case 'magnifier':
      return [
        part(-1, tube(1.3, 1.1, -9, 7)),
        part(
          0,
          ring(7, 0.8)
            .rotateY(Math.PI / 2)
            .translate(0, 14.5, 0),
        ),
        part(1, new CylinderGeometry(6.6, 6.6, 0.6, 28).rotateZ(Math.PI / 2).translate(0, 14.5, 0)),
      ];
    case 'pen':
      return [
        part(0, tube(0.5, 0.6, -6, 8, palm * -0.6, 2)),
        part(-1, tube(0.1, 0.5, -8, -6, palm * -0.6, 2)),
      ];
    case 'phone':
      return [
        part(-1, box(1, 7.6, 15.6, palm * 0.6, 0, 3)),
        part(1, box(0.3, 6.6, 13.6, palm * 1.2, 0, 3)),
      ];
    case 'camera':
      return [
        part(-1, box(12, 8.4, 5, palm * 5, 0, 2)),
        part(
          0,
          new CylinderGeometry(3.6, 3.6, 7, 24).rotateX(Math.PI / 2).translate(palm * 6, 0, 7),
          box(4, 2, 3.6, palm * 6, 5, 2),
        ),
      ];
    case 'mic':
      return [part(-1, tube(1.2, 1.7, -10, 8)), part(1, orb(2.9, 0, 10.4))];
    case 'cup':
      return [
        part(0, tube(3.2, 3.7, -4, 5, palm * 1.2)),
        part(1, new CylinderGeometry(3.1, 3.1, 0.4, 24).translate(palm * 1.2, 5.1, 0)),
      ];
    case 'glass':
      return [
        part(
          1,
          loft(
            [
              [5, 1, 1, -1],
              [8, 3.8, 3.8, -3.8],
              [12, 4.2, 4.2, -4.2],
              [16, 3.4, 3.4, -3.4],
            ],
            { cap: [0.4, 0.2] },
          ),
        ),
        part(0, tube(0.5, 0.5, -6, 5), tube(3.6, 3.4, -7, -6.2)),
      ];
    case 'umbrella':
      return [
        part(
          -1,
          tube(0.8, 0.8, -14, 86),
          ...bent(
            arc(6, (t) => [0, -14 - Math.sin(t * Math.PI) * 4, 3 - Math.cos(t * Math.PI) * 3]),
            1,
          ),
        ),
        part(
          0,
          new ConeGeometry(52, 22, 8, 1, true).translate(0, 76, 0),
          new ConeGeometry(51.6, 21, 8, 1, false)
            .scale(1, -1, 1)
            .scale(1, 0.02, 1)
            .translate(0, 65.2, 0),
        ),
      ];
    case 'parasol':
      return [
        part(-1, tube(0.9, 0.9, -40, 60)),
        part(
          0,
          loft(
            [
              [-36, 1.4, 1.4, -1.4],
              [10, 3, 3, -3],
              [44, 1.6, 1.6, -1.6],
            ],
            { cap: [0.4, 1] },
          ).translate(0, 14, 0),
        ),
      ];
    case 'fan':
      return [
        part(
          1,
          ...Array.from({ length: 11 }, (_, i) =>
            box(0.5, 24, 5, 0, 15, 0).rotateX(((i - 5) / 5) * 1.15),
          ),
        ),
        part(-1, orb(1.3)),
      ];
    case 'cane':
      return [part(-1, tube(1, 1.1, -84, 1)), part(0, bar([0, 1.6, -4], [0, 1.6, 8], 1.5))];
    case 'flag':
      return [
        part(-1, tube(1.4, 1.3, -70, 120)),
        part(0, box(0.6, 44, 66, 0, 94, 34)),
        part(1, orb(2.4, 0, 121)),
      ];
    case 'flower':
      return [
        part(-1, tube(0.4, 0.4, -10, 22), box(0.4, 7, 3, 0, 8, 1.6)),
        part(
          1,
          ...Array.from({ length: 6 }, (_, i) =>
            orb(2.6)
              .scale(1, 0.7, 1)
              .translate(2.6, 23, 0)
              .rotateY((i * Math.PI) / 3),
          ),
        ),
        part(0, orb(1.9, 0, 23.8)),
      ];
    case 'bag':
      return [
        part(0, box(38, 26, 11, 0, 0, 20).rotateZ(Math.PI / 2)),
        part(
          -1,
          ...bent(
            arc(8, (t) => [0, -8 + t * 16, 7 - Math.sin(t * Math.PI) * 7]),
            0.9,
          ),
        ),
      ];
    case 'mask':
      return [
        part(
          1,
          new SphereGeometry(10, 26, 16, 0, Math.PI)
            .scale(0.85, 1.15, 0.5)
            .rotateY(palm > 0 ? Math.PI / 2 : -Math.PI / 2)
            .translate(palm * 1.6, 0, 8),
        ),
      ];
    case 'guitar':
      return [
        part(-1, box(2.4, 62, 5, 0, 24, 0), box(2.4, 14, 7, 0, 61, 0)),
        part(
          0,
          new CylinderGeometry(17, 17, 9, 32).rotateZ(Math.PI / 2).translate(0, -34, 0),
          new CylinderGeometry(13, 13, 9, 32).rotateZ(Math.PI / 2).translate(0, -13, 0),
        ),
        part(1, new CylinderGeometry(5, 5, 9.4, 24).rotateZ(Math.PI / 2).translate(0, -20, 0)),
      ];
    case 'violin':
      return [
        part(-1, box(1.6, 26, 3, 0, -4), box(2.4, 8, 3.4, 0, 11), box(1, 14, 3.4, palm * -3, -30)),
        part(
          0,
          new CylinderGeometry(10, 10, 4.4, 32).rotateZ(Math.PI / 2).translate(0, -42, 0),
          new CylinderGeometry(8.4, 8.4, 4.4, 32).rotateZ(Math.PI / 2).translate(0, -26, 0),
          box(4.4, 16, 12, 0, -34),
        ),
      ];
    case 'flute':
      return [
        part(1, tube(1, 1, -48, 20)),
        part(0, tube(1.35, 1.35, -35, -32), tube(1.35, 1.35, 4, 6), tube(1.2, 1.2, -48.4, -46)),
      ];
    case 'tray':
      return [
        part(
          0,
          new CylinderGeometry(20, 18, 1.8, 40)
            .rotateZ((-palm * Math.PI) / 2)
            .translate(-palm * -1.4, 0, 2),
        ),
        part(
          1,
          new CylinderGeometry(17.4, 17.4, 0.5, 40)
            .rotateZ(Math.PI / 2)
            .translate(palm * 2.4, 0, 2),
        ),
      ];
    case 'broom':
      return [
        part(-1, tube(1.2, 1.2, -44, 78)),
        part(0, box(6, 6, 24, 0, 80)),
        part(
          1,
          loft(
            [
              [82, 2.4, 11, -11],
              [98, 3.4, 15, -15],
            ],
            { cap: [0, 0.2] },
          ),
        ),
      ];
    case 'ladle':
      return [
        part(-1, tube(0.8, 0.8, -12, 24)),
        part(
          0,
          new SphereGeometry(4.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 22, 3.4),
          new CylinderGeometry(4.6, 4.6, 0.4, 24).translate(0, 22, 3.4),
        ),
      ];
  }
}

/** 場景的東西：原點在地面，正面朝 +z；height 是坐的面、桌面的高度（公分） */
export function sceneryParts(kind: Scenery): Part[] {
  const legs = (w: number, d: number, h: number, r: number) =>
    [1, -1].flatMap((x) => [1, -1].map((z) => tube(r, r, 0, h, x * w, z * d, 10)));
  switch (kind) {
    case 'chair':
      return [
        part(0, box(44, 4, 42, 0, 43, 0), box(44, 26, 3, 0, 76, -20.5)),
        part(-1, ...legs(19, 18, 41, 2), ...[1, -1].map((x) => tube(2, 2, 41, 88, x * 19, -20))),
      ];
    case 'stool':
      return [part(0, tube(18, 19, 41, 45)), part(-1, ...legs(11, 11, 41, 2))];
    case 'throne':
      return [
        part(
          0,
          box(66, 45, 56, 0, 22.5, 0),
          box(66, 100, 10, 0, 95, -28),
          new ConeGeometry(33, 26, 4)
            .rotateY(Math.PI / 4)
            .scale(1.42, 1, 0.22)
            .translate(0, 158.2, -28),
        ),
        part(
          1,
          ...[1, -1].map((x) => box(10, 24, 54, x * 33, 57, 1)),
          ...[1, -1].map((x) => orb(6.5, x * 33, 152, -28)),
        ),
      ];
    case 'sofa':
      return [
        part(0, box(150, 24, 74, 0, 14, 0), box(150, 46, 18, 0, 60, -30)),
        part(
          1,
          box(62, 14, 58, -32, 34, 6),
          box(62, 14, 58, 32, 34, 6),
          ...[1, -1].map((x) => box(16, 34, 74, x * 74, 42, 0)),
        ),
      ];
    case 'box':
      return [part(0, box(60, 45, 60, 0, 22.5, 0))];
    case 'stairs':
      return [
        part(0, ...[0, 1, 2, 3].map((i) => box(120, 18 * (i + 1), 32, 0, 9 * (i + 1), -i * 32))),
      ];
    case 'table':
      return [part(0, tube(48, 48, 69, 73)), part(-1, tube(4, 4, 3, 69), tube(24, 22, 0, 3))];
    case 'desk':
      return [
        part(0, box(120, 4, 60, 0, 71, 0)),
        part(-1, ...[1, -1].map((x) => box(4, 69, 54, x * 54, 34.5, 0))),
      ];
    case 'bed':
      return [
        part(-1, box(104, 24, 204, 0, 12, 0), box(104, 78, 5, 0, 39, -103)),
        part(1, box(98, 18, 196, 0, 33, 1)),
        part(0, box(62, 11, 34, 0, 46, -78)),
      ];
    case 'wall':
      return [part(0, box(180, 230, 12, 0, 115, 0))];
    case 'door':
      return [
        part(0, box(84, 204, 5, 0, 102, 0)),
        part(
          -1,
          box(8, 212, 9, -46, 106, 0),
          box(8, 212, 9, 46, 106, 0),
          box(100, 8, 9, 0, 208, 0),
        ),
        part(1, orb(3.4, 33, 100, 5), orb(3.4, 33, 100, -5)),
      ];
    case 'pillar':
      return [
        part(0, tube(19, 17, 12, 226, 0, 0, 28)),
        part(1, box(52, 12, 52, 0, 6, 0), box(48, 10, 48, 0, 231, 0)),
      ];
    case 'rail':
      return [
        part(0, bar([-90, 100, 0], [90, 100, 0], 3)),
        part(
          -1,
          ...[-80, -40, 0, 40, 80].map((x) => tube(2, 2, 0, 98, x, 0)),
          bar([-90, 52, 0], [90, 52, 0], 1.6),
        ),
      ];
    case 'rock': {
      const g = new SphereGeometry(34, 9, 7).toNonIndexed();
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
        const k = 1 + 0.16 * Math.sin(x * 0.17 + 2) * Math.cos(z * 0.13 + y * 0.11);
        p.setXYZ(i, x * k * 1.15, Math.max(0, Math.min(45, y * k * 0.95 + 20)), z * k);
      }
      g.computeVertexNormals();
      return [part(0, g)];
    }
    case 'barrel':
      return [
        part(
          0,
          loft(
            [
              [0, 22, 22, -22],
              [22, 28, 28, -28],
              [45, 28, 28, -28],
              [68, 22, 22, -22],
            ],
            { cap: [0.2, 0.2] },
          ),
        ),
        part(
          -1,
          ...[14, 54].map((y) =>
            ring(26.4, 1.2)
              .rotateX(Math.PI / 2)
              .translate(0, y, 0),
          ),
        ),
      ];
    case 'crate':
      return [
        part(0, box(64, 64, 64, 0, 32, 0)),
        part(
          -1,
          ...[1, -1].flatMap((s) => [
            box(68, 7, 4, 0, 60, s * 32),
            box(68, 7, 4, 0, 4, s * 32),
            box(4, 7, 68, s * 32, 60, 0),
            box(4, 7, 68, s * 32, 4, 0),
          ]),
        ),
      ];
    case 'grave':
      return [
        part(
          0,
          box(56, 62, 13, 0, 31, 0),
          new CylinderGeometry(28, 28, 13, 32, 1, false, 0, Math.PI)
            .rotateX(Math.PI / 2)
            .rotateZ(Math.PI / 2)
            .translate(0, 62, 0),
        ),
        part(-1, box(70, 7, 26, 0, 3.5, 2)),
      ];
    case 'ladder':
      return [
        part(
          0,
          ...[1, -1].map((x) => bar([x * 22, 0, 0], [x * 22, 280, 0], 2.4)),
          ...Array.from({ length: 9 }, (_, i) =>
            bar([-22, 18 + i * 30, 0], [22, 18 + i * 30, 0], 1.8),
          ),
        ),
      ];
  }
}

/** 腰帶、手套、背著的東西、加長的頭髮 */
import { bowShape, light, strand, WHITE } from '@/core/flat/draw';
import type { Look } from '@/core/flat/parts';
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle, mix, rect } from '@/core/vector/kit';
import { type Body, cel, curved, type Limb, tube, widthAt } from './body';
import { bar, type Colors, dark, fill, group, pair, rows } from './kit';

export const BELTS = [
  'none',
  'belt',
  'wide',
  'pouches',
  'chain',
  'sash',
  'obi',
  'holster',
  'cross',
  'swordbelt',
  'ribbon',
  'potions',
] as const;
export type BeltId = (typeof BELTS)[number];
export const GLOVES = [
  'none',
  'short',
  'long',
  'fingerless',
  'gauntlet',
  'bandage',
  'bracelet',
  'cuffs',
] as const;
export type GloveId = (typeof GLOVES)[number];
export const PACKS = [
  'none',
  'backpack',
  'school',
  'quiver',
  'swordback',
  'shieldback',
  'guitarcase',
  'bigbow',
  'jetpack',
  'scroll',
  'tail',
  'dragontail',
  'cattail',
] as const;
export type PackId = (typeof PACKS)[number];
export const HAIR_LENGTHS = [
  'none',
  'waist',
  'hip',
  'knee',
  'twinlong',
  'ponylong',
  'braidlong',
  'wavylong',
] as const;
export type HairLengthId = (typeof HAIR_LENGTHS)[number];

/** 腰帶：ease 是蓋在多寬的衣服外面 */
export function belt(id: BeltId, b: Body, c: Colors, ease: number): Shape[] {
  const a = c.gear;
  const m = c.metal;
  const y = b.waist + 26;
  const w = widthAt(b, y) + ease + 6;
  const ring = (y0: number, y1: number, color: string, more = 6): Shape[] =>
    cel(tube(b, y0, y1, ease + more, curved(7), 7), color, [
      fill(`M${num(w * 0.5)} 0H600V3000H${num(w * 0.5)}Z`, dark(color, 0.17)),
    ]);
  const pouch = (x: number, yy: number, s = 1, color = c.gear2): Shape =>
    group(
      [
        rect(-36, 0, 72, 78, { fill: color, radius: 12 }),
        rect(-41, -8, 82, 38, { fill: dark(color, 0.16), radius: 10 }),
        circle(0, 26, 7, { fill: m }),
      ],
      { x, y: yy, scale: s },
    );
  const buckle = (x = 0, s = 1): Shape =>
    group(
      [
        rect(-30, -26, 60, 56, { fill: m, radius: 9 }),
        rect(-16, -12, 32, 28, { fill: dark(a, 0.2), radius: 4 }),
      ],
      { x, y: y + 24, scale: s },
    );
  switch (id) {
    case 'none':
      return [];
    case 'belt':
      return [...ring(y, y + 34, a), buckle()];
    case 'wide':
      return [
        ...ring(y - 44, y + 52, a),
        ...rows(y - 24, y + 36, 3).map((yy) =>
          bar(
            `M-20 ${num(yy)}L20 ${num(yy + 14)}M20 ${num(yy)}L-20 ${num(yy + 14)}`,
            light(a, 0.4),
            6,
          ),
        ),
        ...pair([bar(`M34 ${num(y - 34)}V${num(y + 60)}`, dark(a, 0.24), 5)]),
      ];
    case 'pouches':
      return [
        ...ring(y, y + 32, a),
        pouch(w * 0.66, y + 24),
        pouch(-w * 0.62, y + 26, 0.9),
        pouch(-w * 0.98, y + 20, 0.76),
        buckle(0, 0.9),
      ];
    case 'chain':
      return [
        ...ring(y, y + 24, a),
        bar(
          `M${num(w * 0.3)} ${num(y + 20)}Q${num(w * 0.8)} ${num(y + 170)} ${num(w)} ${num(y + 24)}M${num(w * 0.4)} ${num(y + 20)}Q${num(w * 0.8)} ${num(y + 120)} ${num(w)} ${num(y + 24)}`,
          m,
          7,
        ),
        buckle(0, 0.8),
      ];
    case 'sash':
      return [
        ...ring(y - 24, y + 44, c.accent),
        bar(
          `M${num(-w)} ${num(y)}Q0 ${num(y + 24)} ${num(w)} ${num(y - 4)}`,
          dark(c.accent, 0.2),
          6,
        ),
        fill(
          `M${num(w * 0.4)} ${num(y + 20)}L${num(w * 0.24)} ${num(y + 330)}L${num(w * 0.46)} ${num(y + 310)}L${num(w * 0.58)} ${num(y + 30)}L${num(w * 0.7)} ${num(y + 270)}L${num(w * 0.92)} ${num(y + 250)}L${num(w * 0.68)} ${num(y + 16)}Z`,
          dark(c.accent, 0.08),
          5,
        ),
        circle(w * 0.54, y + 18, 26, { fill: c.accent }),
      ];
    case 'obi':
      return [
        ...ring(b.waist - 96, b.waist + 56, c.accent, 10),
        ...ring(b.waist - 34, b.waist - 8, light(c.accent, 0.6), 12),
        circle(0, b.waist - 16, 17, { fill: m }),
      ];
    case 'holster':
      return [
        ...ring(y, y + 34, a),
        buckle(),
        group(
          [
            rect(-26, -20, 60, 150, { fill: dark(a, 0.2), radius: 14 }),
            fill('M-20 -60H30L24 0H-14Z', c.gear2, 6),
            bar('M-40 110H46', a, 16),
          ],
          { x: b.wHip + ease + 4, y: b.hip + 40, rotate: -6 },
        ),
      ];
    case 'cross':
      return [
        bar(`M${num(-w)} ${num(y - 20)}Q0 ${num(y + 60)} ${num(w * 1.1)} ${num(y + 76)}`, a, 26),
        bar(
          `M${num(w)} ${num(y - 20)}Q0 ${num(y + 60)} ${num(-w * 1.1)} ${num(y + 76)}`,
          dark(a, 0.14),
          26,
        ),
        circle(0, y + 34, 25, { fill: m }),
        circle(0, y + 34, 12, { fill: c.accent }),
      ];
    case 'swordbelt':
      return [
        ...ring(y, y + 32, a),
        buckle(),
        group(
          [
            bar('M0 -70V-14', c.gear2, 17),
            fill('M-46 -20H46L38 2H-38Z', m, 6),
            rect(-19, 4, 38, 470, { fill: dark(a, 0.24), radius: 10 }),
            rect(-22, 4, 44, 44, { fill: m, radius: 6 }),
            fill('M-22 440H22L0 500Z', m, 5),
          ],
          { x: b.wHip + ease + 16, y: b.hip - 70, rotate: -14 },
        ),
      ];
    case 'ribbon':
      return [
        ...ring(y - 10, y + 34, c.accent),
        group(bowShape(c.accent, dark(c.accent)), { x: 0, y: y + 22, scale: 0.86 }),
        fill(
          `M-10 ${num(y + 40)}L-54 ${num(y + 190)}L-16 ${num(y + 170)}L0 ${num(y + 60)}L16 ${num(y + 170)}L54 ${num(y + 190)}L10 ${num(y + 40)}Z`,
          c.accent,
          5,
        ),
      ];
    case 'potions':
      return [
        ...ring(y, y + 30, a),
        buckle(0, 0.8),
        ...[
          [-0.86, '#e07a8a'],
          [-0.5, '#7fc4a4'],
          [0.5, '#8f9be8'],
          [0.86, '#f0b860'],
        ].map(([k, col]) =>
          group(
            [
              rect(-10, -6, 20, 18, { fill: '#8a5f42', radius: 4 }),
              fill(
                'M-9 10H9V30C30 38 30 78 14 84H-14C-30 78 -30 38 -9 30Z',
                light(col as string, 0.6),
                4,
              ),
              fill('M-20 52H20C24 70 18 80 12 80H-12C-18 80 -24 70 -20 52Z', col as string, 3),
            ],
            { x: w * (k as number), y: y + 20 },
          ),
        ),
      ];
  }
}
/** 手套套在前臂上的部分；手的顏色另外換 */
export function gloveArm(id: GloveId, b: Body, arm: Limb, c: Colors): Shape[] {
  const a = c.gear;
  const at = (
    from: number,
    to: number,
    more: number,
    color: string,
    inside: Shape[] = [],
  ): Shape[] => {
    const w = (t: number) =>
      b.arm[1] +
      (b.arm[2] - b.arm[1]) * Math.max(0, t - 1) +
      more +
      (t < 1 ? (1 - t) * (b.arm[0] - b.arm[1]) : 0);
    return cel(arm.path(from, to, w), color, [
      fill(arm.shade(from, to, w), dark(color, 0.17)),
      ...inside,
    ]);
  };
  switch (id) {
    case 'none':
      return [];
    case 'short':
    case 'fingerless':
      return at(1.86, 2.06, 12, a, [
        fill(
          arm.path(1.86, 1.9, () => 120),
          dark(a, 0.2),
        ),
      ]);
    case 'long':
      return [...at(0.62, 2.05, 8, a), ...at(0.62, 0.68, 13, light(a, 0.25))];
    case 'gauntlet':
      return [
        ...at(1.2, 2.04, 26, c.metal, [
          fill(
            arm.path(1.2, 1.27, () => 200),
            c.accent,
          ),
          ...[1.5, 1.7].map((t) =>
            fill(
              arm.path(t, t + 0.03, () => 200),
              dark(c.metal, 0.3),
            ),
          ),
        ]),
      ];
    case 'bandage':
      return at(
        1.24,
        2.05,
        7,
        WHITE,
        [1.36, 1.5, 1.64, 1.78, 1.92].map((t) =>
          fill(
            arm.path(t, t + 0.025, () => 200),
            dark(WHITE, 0.16),
          ),
        ),
      );
    case 'bracelet':
      return [...at(1.86, 1.91, 12, c.metal), ...at(1.78, 1.81, 12, c.accent)];
    case 'cuffs':
      return at(1.8, 1.97, 20, WHITE, [
        fill(
          arm.path(1.86, 1.89, () => 200),
          dark(WHITE, 0.14),
        ),
      ]);
  }
}
export const handColor = (id: GloveId, c: Colors): string =>
  id === 'short' || id === 'long' ? c.gear : id === 'gauntlet' ? dark(c.metal, 0.14) : c.skin;

/** 背後的東西：back 在身體後面，front 是胸前的背帶 */
export function pack(id: PackId, b: Body, c: Colors): { back: Shape[]; front: Shape[] } {
  const a = c.gear2;
  const strap = (color = dark(a, 0.24)): Shape[] =>
    pair([
      bar(
        `M${num(b.wNeck + 62)} ${num(b.shoulder - 26)}Q${num(b.wChest * 0.86)} ${num(b.shoulder + 80)} ${num(b.wChest * 0.94)} ${num(b.bust + 120)}`,
        color,
        26,
      ),
    ]);
  const one = (color: string): Shape[] => [
    bar(
      `M${num(-b.wNeck - 54)} ${num(b.shoulder - 22)}L${num(widthAt(b, b.waist) + 6)} ${num(b.waist - 30)}`,
      color,
      24,
    ),
  ];
  const W = b.wShoulder;
  switch (id) {
    case 'none':
      return { back: [], front: [] };
    case 'backpack':
      return {
        back: [
          rect(-W - 60, b.shoulder - 60, 2 * W + 120, 520, { fill: a, radius: 70 }),
          rect(-W - 96, b.shoulder + 220, 90, 190, { fill: dark(a, 0.16), radius: 24 }),
          rect(W + 6, b.shoulder + 220, 90, 190, { fill: dark(a, 0.2), radius: 24 }),
          rect(-W - 30, b.shoulder - 130, 2 * W + 60, 96, { fill: c.accent, radius: 48 }),
          ...pair([bar(`M${num(W * 0.6)} ${num(b.shoulder - 134)}v104`, dark(c.accent), 15)]),
        ],
        front: strap(),
      };
    case 'school':
      return {
        back: [
          rect(-W - 34, b.shoulder - 10, 2 * W + 68, 430, { fill: a, radius: 26 }),
          rect(-W - 34, b.shoulder - 10, 2 * W + 68, 60, { fill: light(a, 0.2), radius: 24 }),
        ],
        front: strap(light(a, 0.1)),
      };
    case 'quiver':
      return {
        back: [
          group(
            [
              ...[-34, -8, 20, 42].map((x, i) =>
                group(
                  [
                    bar('M0 60V-90', '#8a5f42', 8),
                    fill(
                      'M-4 -70L-24 -110V-160L0 -130L24 -160V-110L4 -70Z',
                      i % 2 ? c.accent : WHITE,
                      4,
                    ),
                  ],
                  { x, y: -190 + i * 12 },
                ),
              ),
              rect(-60, -190, 120, 520, { fill: a, radius: 30 }),
              rect(-66, -194, 132, 48, { fill: dark(a, 0.24), radius: 14 }),
              rect(-66, 180, 132, 38, { fill: dark(a, 0.24), radius: 12 }),
            ],
            { x: W * 0.8, y: b.shoulder + 120, rotate: 24 },
          ),
        ],
        front: one(dark(a, 0.24)),
      };
    case 'swordback':
      return {
        back: [
          group(
            [
              rect(-36, -40, 72, 760, { fill: dark(a, 0.2), radius: 12 }),
              fill('M-36 690H36L0 760Z', c.metal, 5),
              rect(-40, -44, 80, 60, { fill: c.metal, radius: 8 }),
              fill('M-116 -70H116L96 -36H-96Z', c.metal, 8),
              bar('M0 -74V-190', c.gear, 26),
              circle(0, -208, 24, { fill: c.metal }),
              circle(0, -54, 14, { fill: c.accent }),
            ],
            { x: W * 1.02, y: b.shoulder - 80, rotate: 32 },
          ),
        ],
        front: one(dark(a, 0.24)),
      };
    case 'shieldback':
      return {
        back: [
          circle(0, b.bust + 80, W + 120, { fill: c.metal }),
          circle(0, b.bust + 80, W + 84, { fill: a }),
          circle(0, b.bust + 80, W + 20, { stroke: c.metal, width: 18 }),
        ],
        front: one(dark(c.gear, 0.1)),
      };
    case 'guitarcase':
      return {
        back: [
          group(
            [
              fill(
                'M-50 -480H50V-120C130 -110 140 -20 104 40C180 110 170 330 0 334C-170 330 -180 110 -104 40C-140 -20 -130 -110 -50 -120Z',
                a,
                20,
              ),
              bar(
                'M-30 -440V-100C-90 -90 -110 -30 -76 40C-140 110 -130 296 0 300',
                light(a, 0.2),
                9,
              ),
            ],
            { x: W * 0.7, y: b.bust + 60, rotate: 20 },
          ),
        ],
        front: one(dark(a, 0.3)),
      };
    case 'bigbow':
      return {
        back: [
          group(bowShape(c.accent, dark(c.accent)), { x: 0, y: b.waist - 10, scale: 3.1 }),
          ...pair([
            fill(
              `M20 ${num(b.waist + 10)}L${num(b.wHip + 40)} ${num(b.knee - 120)}L${num(b.wHip + 120)} ${num(b.knee - 90)}L${num(b.wHip + 150)} ${num(b.knee - 190)}L60 ${num(b.waist)}Z`,
              dark(c.accent, 0.12),
              6,
            ),
          ]),
        ],
        front: [],
      };
    case 'jetpack':
      return {
        back: pair([
          group(
            [
              fill('M-50 210H50L30 330C20 400 -20 400 -30 330Z', '#ff9c4a', 6),
              fill('M-26 210H26L10 300H-10Z', '#fff3c4', 4),
              rect(-74, -150, 148, 340, { fill: c.metal, radius: 66 }),
              rect(8, -150, 66, 340, { fill: dark(c.metal, 0.2), radius: 40 }),
              rect(-78, 20, 156, 40, { fill: c.accent }),
              fill('M-60 186H60L44 220H-44Z', dark(c.metal, 0.44), 6),
            ],
            { x: W + 30, y: b.shoulder + 190 },
          ),
        ]),
        front: strap(dark(c.metal, 0.4)),
      };
    case 'scroll':
      return {
        back: [
          group(
            [
              rect(-390, -56, 780, 112, { fill: '#f0e4c4', radius: 24 }),
              rect(-430, -34, 860, 68, { fill: a, radius: 14 }),
              rect(-370, -56, 740, 112, { fill: '#f6efdd', radius: 20 }),
              rect(-60, -60, 60, 120, { fill: c.accent }),
            ],
            { x: 0, y: b.bust + 40, rotate: -28 },
          ),
        ],
        front: one(c.accent),
      };
    case 'tail':
      return {
        back: [
          fill(
            `M0 ${num(b.hip - 40)}C160 ${num(b.hip + 60)} 300 ${num(b.hip + 20)} 420 ${num(b.hip - 160)}C520 ${num(b.hip - 300)} 640 ${num(b.hip - 280)} 660 ${num(b.hip - 380)}C720 ${num(b.hip - 160)} 680 ${num(b.hip + 160)} 440 ${num(b.hip + 260)}C240 ${num(b.hip + 330)} 60 ${num(b.hip + 200)} 0 ${num(b.hip + 60)}Z`,
            c.hair,
            8,
          ),
          fill(
            `M660 ${num(b.hip - 380)}C720 ${num(b.hip - 160)} 680 ${num(b.hip - 10)} 620 ${num(b.hip + 90)}C610 ${num(b.hip + 10)} 570 ${num(b.hip + 20)} 540 ${num(b.hip + 40)}C570 ${num(b.hip - 90)} 530 ${num(b.hip - 90)} 490 ${num(b.hip - 90)}C560 ${num(b.hip - 290)} 640 ${num(b.hip - 280)} 660 ${num(b.hip - 380)}Z`,
            light(c.hair, 0.7),
            6,
          ),
        ],
        front: [],
      };
    case 'dragontail': {
      const d = `M-20 ${num(b.hip - 30)}C80 ${num(b.hip + 160)} 160 ${num(b.knee - 60)} 330 ${num(b.knee + 60)}C460 ${num(b.knee + 140)} 560 ${num(b.knee + 40)} 640 ${num(b.knee - 100)}C640 ${num(b.knee + 120)} 520 ${num(b.knee + 300)} 320 ${num(b.knee + 240)}C40 ${num(b.knee + 150)} -80 ${num(b.crotch + 200)} -60 ${num(b.hip)}Z`;
      return {
        back: [
          ...cel(d, c.gear2, [
            bar(
              `M-40 ${num(b.hip + 60)}C-20 ${num(b.crotch + 260)} 80 ${num(b.knee + 120)} 320 ${num(b.knee + 200)}C470 ${num(b.knee + 240)} 600 ${num(b.knee + 60)} 640 ${num(b.knee - 80)}`,
              dark(c.gear2, 0.2),
              60,
            ),
          ]),
          ...[
            [150, b.knee - 190, 40],
            [236, b.knee - 50, 26],
            [360, b.knee + 34, 4],
            [476, b.knee + 42, -20],
          ].map(([x, y, r]) =>
            group([fill('M-34 14L0 -58L34 14Z', c.accent, 6)], { x, y, rotate: r }),
          ),
          fill(
            `M640 ${num(b.knee - 100)}L600 ${num(b.knee - 200)}L700 ${num(b.knee - 230)}L720 ${num(b.knee - 120)}Z`,
            c.accent,
            8,
          ),
        ],
        front: [],
      };
    }
    case 'cattail':
      return {
        back: [
          bar(
            `M10 ${num(b.hip)}C160 ${num(b.hip + 130)} 330 ${num(b.hip + 120)} 370 ${num(b.hip - 60)}C400 ${num(b.hip - 200)} 330 ${num(b.hip - 300)} 420 ${num(b.hip - 390)}`,
            c.hair,
            54,
          ),
          bar(
            `M382 ${num(b.hip - 320)}Q392 ${num(b.hip - 364)} 420 ${num(b.hip - 390)}`,
            light(c.hair, 0.6),
            54,
          ),
        ],
        front: [],
      };
  }
}
/** 比肩膀更長的頭髮（接在扁平風的後髮後面） */
export function longHair(id: HairLengthId, b: Body, c: Colors): Shape[] {
  const color = c.shade;
  const deep = mix(c.shade, c.line, 0.3);
  const fall = (y1: number, w: number, wave = 0): Shape[] => {
    const p = (k: number, y: number): string => `${num(k)} ${num(y)}`;
    const s = wave;
    const d = `M${p(-246, 40)}C${p(-290 - s, 240)} ${p(-w + s, y1 * 0.4)} ${p(-w - s, y1 * 0.62)}C${p(-w - s * 2, y1 * 0.78)} ${p(-w + s, y1 * 0.88)} ${p(-w * 0.86, y1 * 0.96)}L${p(-w * 0.62, y1 * 0.9)}L${p(-w * 0.4, y1)}L${p(-w * 0.16, y1 * 0.92)}L${p(w * 0.08, y1 * 1.02)}L${p(w * 0.34, y1 * 0.92)}L${p(w * 0.58, y1)}L${p(w * 0.72, y1 * 0.9)}L${p(w * 0.9, y1 * 0.95)}C${p(w - s, y1 * 0.88)} ${p(w + s * 2, y1 * 0.78)} ${p(w + s, y1 * 0.62)}C${p(w - s, y1 * 0.4)} ${p(290 + s, 240)} ${p(246, 40)}Z`;
    return cel(d, color, [
      ...[-0.7, -0.3, 0.2, 0.62].map((k) =>
        fill(strand([k * 240, 100], [k * w * 1.05, y1 * 0.94], 34, k * 30), deep),
      ),
      ...[-0.92, 0.84].map((k) =>
        fill(strand([k * 250, 120], [k * w, y1 * 0.8], 26, k * 24), c.hair),
      ),
    ]);
  };
  const lock = (x0: number, y0: number, x1: number, y1: number, w: number): Shape[] => {
    const d = `M${num(x0 - w * 0.3)} ${num(y0)}C${num(x0 + w)} ${num(y0 - 40)} ${num(x1 + w * 0.9)} ${num(y0 + (y1 - y0) * 0.3)} ${num(x1 + w * 0.7)} ${num(y0 + (y1 - y0) * 0.6)}C${num(x1 + w * 0.6)} ${num(y0 + (y1 - y0) * 0.8)} ${num(x1 + w * 0.3)} ${num(y1 - 60)} ${num(x1 - w * 0.1)} ${num(y1)}C${num(x1 - w * 0.2)} ${num(y1 - 100)} ${num(x1 - w * 0.6)} ${num(y1 - 60)} ${num(x1 - w * 0.6)} ${num(y0 + (y1 - y0) * 0.66)}C${num(x1 - w * 0.6)} ${num(y0 + (y1 - y0) * 0.4)} ${num(x0 - w * 0.2)} ${num(y0 + (y1 - y0) * 0.3)} ${num(x0 - w * 0.3)} ${num(y0)}Z`;
    return cel(d, c.hair, [
      fill(strand([x0 + w * 0.2, y0], [x1 + w * 0.2, y1 - 60], w * 0.34, -w * 0.3), c.shade),
      fill(strand([x0, y0 + 40], [x1 - w * 0.2, y1 - 20], w * 0.2, -w * 0.2), c.shade),
    ]);
  };
  switch (id) {
    case 'none':
      return [];
    case 'waist':
      return fall(b.waist + 40, 268);
    case 'hip':
      return fall(b.crotch + 60, 292);
    case 'knee':
      return fall(b.knee + 60, 320);
    case 'wavylong':
      return fall(b.crotch + 120, 300, 46);
    case 'twinlong':
      return pair([
        ...lock(228, -170, 318, b.crotch + 100, 104),
        fill('M196 -236C226 -250 252 -214 240 -176C226 -146 196 -150 184 -170Z', c.accent, 6),
      ]);
    case 'ponylong':
      return [
        ...lock(90, -230, 320, b.waist + 120, 128),
        group(bowShape(c.accent, dark(c.accent)), { x: 60, y: -238, scale: 0.5, rotate: 20 }),
      ];
    case 'braidlong': {
      const n = 11;
      const end = b.crotch - 60;
      return [
        ...Array.from({ length: n }, (_, i) => {
          const y = 200 + ((end - 200) * i) / n;
          const s = 1 - (i / n) * 0.34;
          return group(
            [
              fill('M0 -46C60 -50 74 0 0 62C-14 20 -14 -10 0 -46Z', c.hair, 5),
              fill('M0 -46C-60 -50 -74 0 0 62C14 20 14 -10 0 -46Z', c.shade, 5),
            ],
            { x: 250 + Math.sin(i * 0.5) * 16, y, scale: s },
          );
        }),
        circle(258, end + 10, 22, { fill: c.accent }),
        fill(
          `M234 ${num(end + 20)}C230 ${num(end + 90)} 250 ${num(end + 110)} 258 ${num(end + 140)}C270 ${num(end + 110)} 290 ${num(end + 90)} 282 ${num(end + 20)}Z`,
          c.hair,
          4,
        ),
      ];
    }
  }
}
/** 長髮配哪一種扁平風的後髮才接得起來 */
export const hidesBack = (id: HairLengthId): boolean =>
  id === 'waist' || id === 'hip' || id === 'knee' || id === 'wavylong';
export type HeadLook = Omit<Look, 'clothes'>;

/** 背後的東西：翅膀、尾巴、光芒。在所有零件的最下面，從肩膀後面（y 約 260）往外長 */
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle, mix } from '@/core/vector/kit';
import { bar, dark, fill, group, light, pair, strand, WHITE } from './draw';
import type { Colors, Look } from './parts';

const polar = (deg: number, r: number, cx = 0, cy = 0): string => {
  const a = (deg * Math.PI) / 180;
  return `${num(cx + Math.cos(a) * r)} ${num(cy + Math.sin(a) * r)}`;
};

export function behind(look: Look, c: Colors): Shape[] {
  switch (look.behind) {
    case 'angel': {
      const soft = mix(c.back, '#ffffff', 0.62);
      return pair([
        /* 三層羽毛，外面的最長 */
        ...[0, 1, 2, 3, 4, 5].map((i) =>
          fill(
            strand([190 + i * 14, 250 - i * 34], [530 - i * 14, 330 - i * 112], 92, 26),
            i % 2 ? WHITE : mix(WHITE, soft, 0.4),
            6,
          ),
        ),
        fill(
          'M150 320C190 160 300 -60 470 -230C440 -110 400 20 330 130C290 210 230 290 170 340Z',
          WHITE,
          8,
        ),
        ...[0, 1, 2, 3].map((i) =>
          bar(
            `M${244 + i * 38} ${196 - i * 72}C${280 + i * 36} ${196 - i * 74} ${312 + i * 32} ${186 - i * 76} ${340 + i * 28} ${166 - i * 78}`,
            soft,
            9,
          ),
        ),
      ]);
    }
    case 'devil':
      return pair([
        fill(
          'M150 330C190 160 280 -20 440 -210C452 -120 490 -40 560 30C510 40 480 70 474 116C430 100 390 120 376 172C330 160 290 190 280 240C240 240 190 280 160 350Z',
          c.gear2,
          8,
        ),
        bar(
          'M190 270C260 120 340 -40 440 -200M330 -40C400 -20 460 60 474 112M274 90C330 90 366 130 376 168',
          light(c.gear2, 0.26),
          11,
        ),
        fill('M440 -216C436 -246 444 -270 460 -286C470 -258 466 -234 452 -212Z', c.accent, 5),
      ]);
    case 'butterfly':
      return pair([
        fill(
          'M140 220C200 0 380 -220 530 -190C590 -80 500 120 330 210C270 240 190 250 140 240Z',
          c.accent,
          10,
        ),
        fill(
          'M140 260C250 220 420 250 460 370C450 490 340 520 250 440C200 390 160 330 140 260Z',
          c.accent,
          10,
        ),
        fill(
          'M230 150C290 0 400 -120 486 -120C520 -40 450 90 330 150C290 170 260 170 230 150Z',
          light(c.accent, 0.5),
          4,
        ),
        fill(
          'M240 300C310 280 390 310 404 370C390 430 330 440 280 390C256 366 244 334 240 300Z',
          light(c.accent, 0.5),
          4,
        ),
        ...[
          [496, -10, 17],
          [470, 60, 14],
          [420, 124, 12],
          [438, 410, 13],
        ].map(([x, y, r]) => circle(x!, y!, r!, { fill: WHITE })),
        bar('M190 200C280 60 380 -60 470 -110M200 290C280 310 340 340 380 380', dark(c.accent), 8),
      ]);
    case 'fairy': {
      const wing = mix(c.back, '#ffffff', 0.72);
      const vein = mix(c.accent, '#ffffff', 0.3);
      return pair([
        fill('M140 240C200 40 380 -190 540 -230C560 -90 440 120 160 270Z', wing, 8),
        fill('M150 280C280 220 450 240 520 330C430 400 270 390 160 310Z', wing, 8),
        fill('M150 310C230 330 330 410 350 510C260 500 180 420 140 330Z', wing, 8),
        bar(
          'M170 240C280 100 400 -80 510 -190M250 130C330 100 400 40 450 -30M190 290C290 280 400 300 480 330M170 330C230 380 290 430 326 486',
          vein,
          7,
        ),
      ]);
    }
    case 'mech':
      return pair([
        bar('M150 330L260 140', c.gear2, 40),
        ...[0, 1, 2].map((i) =>
          group(
            [
              fill('M0 0L60 -30L330 -60L290 6L70 40Z', i === 1 ? light(c.gear, 0.22) : c.gear, 10),
              bar('M80 6L280 -26', c.accent, 11),
            ],
            { x: 236, y: 190 - i * 46, rotate: 14 - i * 34 },
          ),
        ),
        circle(256, 150, 40, { fill: c.gear2 }),
        circle(256, 150, 18, { fill: c.accent }),
      ]);
    case 'tail':
      return [
        bar('M150 480C330 500 440 380 380 240C340 150 400 60 470 100', c.hair, 62),
        bar('M452 86C470 84 484 92 490 108', c.shade, 58),
      ];
    case 'foxtails':
      return [0, -84, 84, -62, 62, -40, 40, -19, 19].map((deg, i) =>
        group(
          [
            fill(
              'M0 0C-80 -160 -104 -360 0 -560C104 -360 80 -160 0 0Z',
              i % 4 === 1 || i % 4 === 2 ? c.hair : mix(c.hair, c.shade, 0.5),
              8,
            ),
            fill(
              'M-71 -380C-60 -450 -34 -510 0 -560C34 -510 60 -450 71 -380C46 -412 30 -372 0 -402C-30 -372 -46 -412 -71 -380Z',
              WHITE,
              6,
            ),
          ],
          { y: 350, rotate: deg, scale: 1.34 },
        ),
      );
    case 'tentacle': {
      const suck = light(c.accent, 0.55);
      return pair([
        bar('M140 400C300 380 360 240 320 100C290 -10 380 -90 450 -30', c.accent, 58),
        bar('M160 480C360 520 480 420 460 290C446 210 500 160 550 190', dark(c.accent, 0.14), 54),
        ...[
          [292, 292, 13],
          [324, 232, 12],
          [330, 164, 11],
          [316, 100, 10],
          [318, 34, 9],
          [350, -18, 8],
          [420, 412, 12],
          [448, 350, 11],
          [454, 286, 10],
          [474, 226, 9],
        ].map(([x, y, r]) => circle(x!, y!, r!, { fill: suck })),
      ]);
    }
    case 'flame': {
      const hot = mix(c.accent, '#ffe27a', 0.7);
      return [
        fill(
          'M-330 420C-460 260 -420 60 -340 -60C-330 0 -310 20 -290 30C-330 -120 -270 -260 -180 -360C-170 -290 -140 -260 -110 -250C-100 -360 -40 -440 40 -500C40 -400 90 -350 130 -280C160 -300 180 -330 184 -370C290 -260 320 -120 290 20C320 10 340 -20 346 -60C430 80 450 270 330 420Z',
          c.accent,
          10,
        ),
        fill(
          'M-290 420C-370 300 -350 170 -300 90C-290 130 -270 150 -250 156C-280 20 -230 -110 -160 -200C-150 -150 -120 -130 -96 -130C-80 -220 -20 -300 34 -350C40 -270 80 -230 116 -170C140 -180 154 -200 160 -220C240 -120 270 20 246 156C270 150 290 124 300 90C360 180 370 310 290 420Z',
          hot,
          6,
        ),
      ];
    }
    case 'rays':
      return [
        fill(
          Array.from({ length: 18 }, (_, i) => {
            const a = -90 + i * 20;
            const long = i % 2 ? 440 : 520;
            return `M${polar(a - 5, 250, 0, -40)}L${polar(a, long, 0, -40)}L${polar(a + 5, 250, 0, -40)}Z`;
          }).join(''),
          c.accent,
          9,
        ),
        circle(0, -40, 356, { stroke: c.accent, width: 16 }),
      ];
    case 'sword':
      return [
        group(
          [
            fill('M-30 -60L-26 560L0 620L26 560L30 -60Z', c.gear, 8),
            fill(
              'M-104 -92C-60 -108 60 -108 104 -92C112 -70 104 -56 90 -54H-90C-104 -56 -112 -70 -104 -92Z',
              c.accent,
              8,
            ),
            bar('M0 -110V-226', c.gear2, 34),
            bar('M-14 -126L14 -146M-14 -160L14 -180M-14 -194L14 -214', light(c.gear2, 0.3), 7),
            circle(0, -254, 30, { fill: c.accent }),
            circle(0, -76, 14, { fill: light(c.accent, 0.5) }),
          ],
          { x: 262, y: -8, rotate: 38, scale: 1.05 },
        ),
      ];
    default:
      return [];
  }
}

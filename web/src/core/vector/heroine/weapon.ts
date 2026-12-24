/** 小人拿的武器：握著的地方是 (0, 0)；外面有一圈深色的線，疊在頭髮與裙子上才看得清楚 */
import { bow, type CharmId, charm, twinkle } from '../charms';
import type { Shape } from '../index';
import { circle, line, mix, path, rect } from '../kit';
import { silhouette } from '../silhouette';

export const WEAPONS = [
  'staff',
  'sword',
  'spear',
  'scythe',
  'hammer',
  'bow',
  'parasol',
  'book',
  'none',
] as const;
export type WeaponId = (typeof WEAPONS)[number];
interface WeaponLook {
  main: string;
  sub: string;
  charm: CharmId;
  weapon: WeaponId;
}
const GOLD = '#f0c25a';

/** 拿在右手（畫面左邊）的長柄：中心 (0, 0) 是手握的地方 */
function shapes(l: WeaponLook): Shape[] {
  const { main, sub } = l;
  const steel = '#e8edf6';
  const edge = '#a9b4cc';
  const pole = (top: number, bottom: number, color = GOLD): Shape[] => [
    line(0, top, 0, bottom, { stroke: mix(color, '#5a3410', 0.35), width: 10, cap: 'round' }),
    line(-1.5, top, -1.5, bottom, { stroke: color, width: 5, cap: 'round' }),
  ];
  switch (l.weapon) {
    case 'staff':
      return [
        ...pole(-120, 170),
        circle(0, 172, 9, { fill: main }),
        circle(0, -172, 47, { stroke: mix(GOLD, '#5a3410', 0.3), width: 11 }),
        circle(0, -172, 47, { stroke: GOLD, width: 6 }),
        charm(l.charm, 0, -172, 58, { fill: main, stroke: '#ffffff', width: 5 }),
        path(
          'M-46 -160C-78 -176 -92 -204 -92 -226C-74 -214 -56 -204 -44 -186ZM46 -160C78 -176 92 -204 92 -226C74 -214 56 -204 44 -186Z',
          { fill: '#ffffff', stroke: mix(sub, '#ffffff', 0.3), width: 3 },
        ),
        bow(0, -112, 52, sub, { tails: 70 }),
      ];
    case 'sword':
      return [
        path('M-13 -26L-15 -214L0 -244L15 -214L13 -26Z', {
          fill: steel,
          stroke: edge,
          width: 2.5,
          join: 'round',
        }),
        path('M0 -26L0 -238', { stroke: mix(main, '#ffffff', 0.4), width: 5 }),
        path('M-44 -34C-30 -14 30 -14 44 -34L50 -22C32 2 -32 2 -50 -22Z', { fill: GOLD }),
        line(0, -8, 0, 34, { stroke: mix(main, '#241030', 0.35), width: 12, cap: 'round' }),
        circle(0, 42, 10, { fill: GOLD }),
        charm(l.charm, 0, -18, 30, { fill: main, stroke: '#ffffff', width: 6 }),
      ];
    case 'spear':
      return [
        ...pole(-150, 230),
        path('M0 -262C20 -226 22 -190 9 -150L-9 -150C-22 -190 -20 -226 0 -262Z', {
          fill: steel,
          stroke: edge,
          width: 2.5,
        }),
        path(
          'M-9 -168C-34 -170 -44 -188 -42 -206C-30 -194 -18 -190 -10 -190ZM9 -168C34 -170 44 -188 42 -206C30 -194 18 -190 10 -190Z',
          { fill: main },
        ),
        bow(0, -140, 44, sub, { tails: 90 }),
      ];
    case 'scythe':
      return [
        ...pole(-200, 230, mix(sub, '#3a2348', 0.6)),
        path('M-6 -206C50 -250 128 -226 158 -150C118 -186 60 -190 -4 -172Z', {
          fill: steel,
          stroke: edge,
          width: 2.5,
          join: 'round',
        }),
        path('M2 -200C56 -232 112 -216 142 -174C104 -200 56 -200 0 -184Z', {
          fill: mix(main, '#ffffff', 0.35),
        }),
        charm(l.charm, 0, -192, 44, { fill: main, stroke: '#ffffff', width: 5 }),
      ];
    case 'hammer':
      return [
        ...pole(-150, 190),
        rect(-66, -222, 132, 84, { fill: main, radius: 14 }),
        rect(-66, -222, 132, 26, { fill: mix(main, '#ffffff', 0.35), radius: 12 }),
        rect(-80, -228, 22, 96, { fill: GOLD, radius: 8 }),
        rect(58, -228, 22, 96, { fill: GOLD, radius: 8 }),
        charm(l.charm, 0, -178, 54, { fill: '#ffffff' }),
        bow(0, -130, 46, sub, { tails: 60 }),
      ];
    case 'bow':
      return [
        path('M20 -172L-30 0L20 172', { stroke: '#ffffff', width: 2.5, opacity: 0.9 }),
        path(
          'M26 -186C16 -186 14 -174 22 -168C-22 -120 6 -46 0 0C6 46 -22 120 22 168C14 174 16 186 26 186',
          { stroke: mix(GOLD, '#5a3410', 0.35), width: 12, cap: 'round' },
        ),
        path(
          'M26 -186C16 -186 14 -174 22 -168C-22 -120 6 -46 0 0C6 46 -22 120 22 168C14 174 16 186 26 186',
          { stroke: GOLD, width: 6, cap: 'round' },
        ),
        line(-106, 0, 44, 0, { stroke: main, width: 5, cap: 'round' }),
        path('M-126 0L-100 -11L-100 11Z', { fill: main }),
        twinkle(-122, 0, 30, '#ffffff'),
      ];
    case 'parasol':
      return [
        ...pole(-190, 120),
        path('M0 120C0 146 28 146 28 124', { stroke: GOLD, width: 7, cap: 'round' }),
        path(
          'M-126 -116C-112 -200 -56 -232 0 -236C56 -232 112 -200 126 -116Q105 -136 84 -116Q63 -136 42 -116Q21 -136 0 -116Q-21 -136 -42 -116Q-63 -136 -84 -116Q-105 -136 -126 -116Z',
          { fill: main },
        ),
        path(
          'M0 -236C-28 -204 -42 -160 -42 -116Q-21 -136 0 -116Q21 -136 42 -116C42 -160 28 -204 0 -236Z',
          { fill: mix(main, '#ffffff', 0.3) },
        ),
        path('M-84 -116C-80 -168 -48 -214 0 -236C48 -214 80 -168 84 -116', {
          stroke: mix(main, '#2a0f30', 0.2),
          width: 2.5,
        }),
        circle(0, -242, 8, { fill: GOLD }),
        charm(l.charm, 0, -172, 32, { fill: '#ffffff' }),
      ];
    case 'book':
      return [
        path(
          'M-58 -66C-34 -80 -12 -78 0 -66C12 -78 34 -80 58 -66L58 -4C34 -16 12 -14 0 -2C-12 -14 -34 -16 -58 -4Z',
          { fill: mix(main, '#241030', 0.25) },
        ),
        path(
          'M-52 -74C-32 -84 -12 -82 0 -70C12 -82 32 -84 52 -74L52 -14C32 -24 12 -22 0 -10C-12 -22 -32 -24 -52 -14Z',
          { fill: '#fffaf0' },
        ),
        path(
          'M0 -70L0 -10M-42 -62C-30 -68 -20 -67 -10 -60M-42 -48C-30 -54 -20 -53 -10 -46M-42 -34C-30 -40 -20 -39 -10 -32M42 -34C30 -40 20 -39 10 -32',
          { stroke: '#cbb9a0', width: 2.5, cap: 'round' },
        ),
        charm(l.charm, 27, -56, 22, { fill: main }),
        charm(l.charm, 0, -124, 40, { fill: main, stroke: '#ffffff', width: 5 }),
        twinkle(-40, -110, 16, '#ffffff'),
        twinkle(42, -112, 12, '#ffffff'),
      ];
    case 'none':
      return [
        charm(l.charm, 0, -58, 52, { fill: main, stroke: '#ffffff', width: 5 }),
        twinkle(-42, -80, 16, '#ffffff'),
        twinkle(38, -30, 12, '#ffffff'),
      ];
  }
}

export function weaponShapes(l: WeaponLook): Shape[] {
  const items = shapes(l);
  return [...silhouette(items, mix(l.main, '#260f38', 0.68), 1.7), ...items];
}

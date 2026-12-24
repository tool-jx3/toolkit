/** 光線：攝影棚的房間（反射用）、主要的光、玻璃邊緣的顏色、從後面透過來多亮。 */
import type { Lamp } from './model';

/** 燈箱：方向（度，0 是正前方，順時針）、高度、寬、高、顏色、亮度 */
export type Panel = readonly [
  az: number,
  el: number,
  w: number,
  h: number,
  color: string,
  power: number,
];
export interface Light {
  /** 天花板、牆、地板 */
  room: readonly [string, string, string];
  /** 房間多亮 */
  wall: number;
  panels: readonly Panel[];
  key: string;
  power: number;
  high: number;
  /** 整體環境光 */
  fill: number;
  /** 玻璃邊緣 */
  edge: string;
  /** 透光的材料後面的光 */
  behind: string;
  glow: number;
  back: readonly [string, string];
}
export const LIGHT: Record<Lamp, Light> = {
  day: {
    room: ['#ffffff', '#e6e4e2', '#cfc6be'],
    wall: 0.78,
    panels: [
      [-62, 26, 34, 74, '#ffffff', 5],
      [74, 18, 22, 80, '#ffffff', 3],
      [168, 30, 60, 40, '#ffffff', 1.8],
    ],
    key: '#fff3e2',
    power: 2.5,
    high: 46,
    fill: 0.78,
    edge: '#6d7780',
    behind: '#ffffff',
    glow: 1,
    back: ['#fffdf9', '#f3e9e4'],
  },
  cafe: {
    room: ['#7a5a40', '#8a6a4e', '#5a3d2a'],
    wall: 0.75,
    panels: [
      [-70, 16, 46, 66, '#fff3dc', 6],
      [58, 42, 16, 16, '#ffd08a', 14],
      [96, 34, 12, 12, '#ffc46e', 14],
      [160, 24, 50, 30, '#ffdcae', 1.6],
    ],
    key: '#ffe6c2',
    power: 2,
    high: 44,
    fill: 0.95,
    edge: '#4b3626',
    behind: '#ffe9c8',
    glow: 0.92,
    back: ['#e9cfa8', '#8a5f3e'],
  },
  sunset: {
    room: ['#7d6aa8', '#f7b596', '#9a6a6a'],
    wall: 0.72,
    panels: [
      [-104, 10, 60, 34, '#ffc89c', 7],
      [64, 26, 24, 70, '#cdb4ff', 2.4],
      [150, 14, 70, 30, '#ffb096', 2.6],
    ],
    key: '#ffd0a6',
    power: 2.5,
    high: 24,
    fill: 0.9,
    edge: '#5e3050',
    behind: '#ffe0c4',
    glow: 1,
    back: ['#ffcf9c', '#b05c86'],
  },
  candle: {
    room: ['#241a16', '#46301f', '#2e2018'],
    wall: 0.6,
    panels: [
      [-46, 4, 10, 20, '#ffd19a', 30],
      [66, 8, 8, 18, '#ffc27c', 24],
      [178, 30, 50, 24, '#c08a5a', 1.8],
    ],
    key: '#ffd3a0',
    power: 2.4,
    high: 26,
    fill: 1.1,
    edge: '#e09a5a',
    behind: '#ffd9a8',
    glow: 0.75,
    back: ['#5a2f18', '#160b06'],
  },
  night: {
    room: ['#07080b', '#101218', '#050608'],
    wall: 0.6,
    panels: [
      [-74, 20, 12, 96, '#ffffff', 11],
      [84, 14, 8, 96, '#dfeaff', 9],
      [6, 76, 44, 26, '#ffffff', 5],
      [176, 12, 34, 40, '#8d9cc0', 1.2],
    ],
    key: '#fff4e4',
    power: 2.3,
    high: 60,
    fill: 1.15,
    edge: '#c9d6ea',
    behind: '#f6efe6',
    glow: 0.8,
    back: ['#14161c', '#000000'],
  },
  moon: {
    room: ['#1a2a52', '#233a6a', '#0f1a36'],
    wall: 0.62,
    panels: [
      [-54, 44, 26, 26, '#e6f0ff', 14],
      [92, 16, 12, 90, '#7fa8ff', 5],
      [170, 24, 70, 34, '#5a7fd8', 2],
    ],
    key: '#cfe0ff',
    power: 1.9,
    high: 56,
    fill: 1.15,
    edge: '#a8c4ff',
    behind: '#c4d8ff',
    glow: 0.8,
    back: ['#2c4684', '#0a1230'],
  },
  neon: {
    room: ['#14061f', '#260a38', '#0a0414'],
    wall: 0.7,
    panels: [
      [-80, 14, 14, 96, '#ff3fa8', 13],
      [82, 14, 14, 96, '#28d6ff', 13],
      [0, 72, 40, 18, '#ffffff', 4],
      [176, 20, 70, 40, '#7a3cff', 2],
    ],
    key: '#ffe6ff',
    power: 1.7,
    high: 54,
    fill: 1.1,
    edge: '#c79aff',
    behind: '#f0d6ff',
    glow: 0.8,
    back: ['#4a1a78', '#0c0418'],
  },
  stage: {
    room: ['#1a1620', '#0e0b12', '#141018'],
    wall: 0.5,
    panels: [
      [-24, 66, 26, 26, '#fff6df', 24],
      [100, 20, 10, 90, '#ffd9a0', 6],
      [-112, 20, 10, 90, '#ffd9a0', 6],
      [180, 40, 40, 24, '#c9a0ff', 2],
    ],
    key: '#fff2d6',
    power: 3,
    high: 66,
    fill: 1,
    edge: '#e6d2b0',
    behind: '#fff0d8',
    glow: 0.85,
    back: ['#4a2333', '#120810'],
  },
};

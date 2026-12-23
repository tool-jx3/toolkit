import type { Rand } from './math';
import type { Scene } from './scene';

/** 8 個顏色：前五個是火、水、光用的，後三個是冷掉的煙 */
export const CORE = 0;
export const LIGHT = 1;
export const MID = 2;
export const DARK = 3;
export const LINE = 4;
export type Tone = number;
export type Rgb = readonly [number, number, number];

/** 0～1 的調整；後五個可以是負的（-1～1） */
export interface Look {
  size: number;
  grain: number;
  power: number;
  density: number;
  snap: number;
  breakup: number;
  rough: number;
  line: number;
  glow: number;
  angle: number;
  stretch: number;
  twist: number;
  spin: number;
  lift: number;
}
export const LOOK_KEYS = [
  'size',
  'grain',
  'power',
  'density',
  'snap',
  'breakup',
  'rough',
  'line',
  'glow',
  'angle',
  'stretch',
  'twist',
  'spin',
  'lift',
] as const satisfies readonly (keyof Look)[];
export const SIGNED: ReadonlySet<keyof Look> = new Set([
  'angle',
  'stretch',
  'twist',
  'spin',
  'lift',
]);

/** 畫一格需要的東西 */
export interface Shot {
  /** 進度 0～1 */
  t: number;
  /** 第幾格（兩格換一次形狀的閃爍用） */
  frame: number;
  look: Look;
  rand: Rand;
  scene: Scene;
}
/** 固定的演法：variant 是第幾種 */
export type Act = (shot: Shot, variant: number) => void;

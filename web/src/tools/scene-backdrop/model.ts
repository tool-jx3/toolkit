import { withPolish } from '@/core/polish';
import { asBool, asInt, asOneOf, asRecord, createDocTool } from '@/core/storage';
import { SCENES, type SceneKind, type SceneTime, TIMES } from '@/core/vector/scenery';

export const TOOL_ID = 'scene-backdrop';
export const SIZES = ['wide', 'tall', 'square', 'banner'] as const;
export type Size = (typeof SIZES)[number];
export const SIZE: Record<Size, readonly [number, number]> = {
  wide: [1920, 1080],
  tall: [1080, 1920],
  square: [1200, 1200],
  banner: [1500, 500],
};
export interface BackdropDoc {
  scene: SceneKind;
  time: SceneTime;
  size: Size;
  mist: number;
  layers: number;
  clouds: number;
  /** 太陽、月亮 */
  light: boolean;
  /** 位置，圖的寬高的百分比 */
  x: number;
  y: number;
  front: boolean;
  details: boolean;
  seed: number;
}
export const initialDoc = (): BackdropDoc => ({
  scene: 'sea',
  time: 'dusk',
  size: 'wide',
  mist: 40,
  layers: 4,
  clouds: 36,
  light: true,
  x: 68,
  y: 30,
  front: true,
  details: true,
  seed: 1,
});
export function normalize(raw: unknown): BackdropDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    scene: asOneOf(d.scene, SCENES, f.scene),
    time: asOneOf(d.time, TIMES, f.time),
    size: asOneOf(d.size, SIZES, f.size),
    mist: asInt(d.mist, f.mist, 0, 100),
    layers: asInt(d.layers, f.layers, 2, 6),
    clouds: asInt(d.clouds, f.clouds, 0, 100),
    light: asBool(d.light, f.light),
    x: asInt(d.x, f.x, 0, 100),
    y: asInt(d.y, f.y, 0, 100),
    front: asBool(d.front, f.front),
    details: asBool(d.details, f.details),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<BackdropDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);

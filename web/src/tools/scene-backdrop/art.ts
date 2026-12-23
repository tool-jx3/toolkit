import type { Picture } from '@/core/vector';
import {
  type SceneLayer,
  type SceneTime,
  sceneLayers,
  TIME_LABEL,
  TIMES,
} from '@/core/vector/scenery';
import { type BackdropDoc, SIZE } from './model';

export const layersOf = (d: BackdropDoc): SceneLayer[] => {
  const [w, h] = SIZE[d.size];
  return sceneLayers(w, h, {
    scene: d.scene,
    time: d.time,
    seed: d.seed,
    mist: d.mist,
    layers: d.layers,
    clouds: d.clouds,
    light: d.light ? { x: d.x / 100, y: d.y / 100 } : null,
    front: d.front,
    details: d.details,
  });
};
const picture = (d: BackdropDoc, layers: readonly SceneLayer[]): Picture => {
  const [width, height] = SIZE[d.size];
  return { width, height, items: layers.flatMap((l) => l.items) };
};
export const backdropPicture = (d: BackdropDoc): Picture => picture(d, layersOf(d));
/** 一層一張（除了天空都是透明底） */
export const layerPictures = (d: BackdropDoc): { name: string; picture: Picture }[] =>
  layersOf(d).map((l, i) => ({ name: `${i + 1}-${l.name}`, picture: picture(d, [l]) }));
export const timePictures = (d: BackdropDoc): { name: string; picture: Picture }[] =>
  TIMES.map((time: SceneTime) => ({
    name: TIME_LABEL[time],
    picture: backdropPicture({ ...d, time }),
  }));

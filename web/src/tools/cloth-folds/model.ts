/** 布料皺褶參考的資料：人偶與畫法沿用 `@/core/doll/doc`，再加衣服、布、風、動作。規格 docs/refactor/specs/cloth-folds.md */
import { FABRIC_IDS, FABRICS, type FabricId } from '@/core/cloth';
import { type DollDoc, initialDoc as dollInitial, normalizeDoc } from '@/core/doll/doc';
import {
  asBool,
  asHex,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { type Job, MOTIONS, type Motion } from './play';
import { SCENES, sceneOf } from './scenes';
import { garmentOf, SLOT_IDS, type Slot } from './wardrobe';

export { ASPECTS, aspectOf, frameSize } from '@/core/doll/doc';
export const TOOL_ID = 'cloth-folds';

export interface Worn {
  /** ''＝這一格沒穿 */
  garment: string;
  fabric: FabricId;
  color: string;
  /** 滾邊、領子、腰帶 */
  trim: string;
  /** 百分比 */
  loose: number;
  long: number;
}
export const QUALITIES = ['rough', 'normal', 'fine'] as const;
export type Quality = (typeof QUALITIES)[number];
/** 一格多大（公分） */
export const CELL: Record<Quality, number> = { rough: 3.2, normal: 2.4, fine: 1.8 };

export interface ClothDoc extends DollDoc {
  mode: 'figure' | 'scene';
  wear: Record<Slot, Worn>;
  tuck: boolean;
  body: boolean;
  scene: { id: string; fabric: FabricId; color: string; size: number };
  /** 風：強弱 0～100、從哪裡吹來（度，0＝正面）、往上吹多少、陣風 */
  wind: { power: number; from: number; up: number; gust: number };
  motion: Motion;
  quality: Quality;
  /** 皺褶線多寡（0＝不畫）、凹處變暗多少、明暗分幾階 */
  folds: number;
  deep: number;
  steps: number;
}

export const COLORS: Record<Slot, string> = {
  top: '#e8e4dc',
  bottom: '#5b6f8e',
  outer: '#8a5a4b',
  neck: '#b0483f',
};
export const wornOf = (slot: Slot, garment = ''): Worn => ({
  garment,
  fabric: garmentOf(garment)?.fabric ?? 'cotton',
  color: COLORS[slot],
  trim: '#3b4252',
  loose: 100,
  long: 100,
});
export const initialDoc = (): ClothDoc => ({
  ...dollInitial(),
  mode: 'figure',
  wear: {
    top: wornOf('top', 'shirt'),
    bottom: wornOf('bottom', 'skirt'),
    outer: wornOf('outer'),
    neck: wornOf('neck'),
  },
  tuck: true,
  body: true,
  scene: { id: 'pipe', fabric: 'cotton', color: '#d9d2c5', size: 100 },
  wind: { power: 0, from: 0, up: 0, gust: 40 },
  motion: 'none',
  quality: 'normal',
  folds: 45,
  deep: 45,
  steps: 3,
  cross: false,
  detail: 'outline',
  props: true,
});

export function normalize(raw: unknown): ClothDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const base = normalizeDoc({ ...d, ...r });
  const wear = asRecord(r.wear);
  const scene = asRecord(r.scene);
  const wind = asRecord(r.wind);
  const fabric = (v: unknown, or: FabricId) => asOneOf(v, FABRIC_IDS, or);
  const start = r.wear === undefined;
  return {
    ...base,
    figures: base.figures.slice(0, 1),
    mode: asOneOf(r.mode, ['figure', 'scene'] as const, d.mode),
    wear: Object.fromEntries(
      SLOT_IDS.map((slot) => {
        const w = asRecord(wear[slot]);
        const or = d.wear[slot];
        const id = start ? or.garment : asText(w.garment, '', 40);
        const g = garmentOf(id);
        const ok = g?.slot === slot;
        return [
          slot,
          {
            garment: ok ? id : '',
            fabric: fabric(w.fabric, ok ? g.fabric : or.fabric),
            color: asHex(w.color, or.color),
            trim: asHex(w.trim, or.trim),
            loose: asNumber(w.loose, 100, 85, 150),
            long: asNumber(w.long, 100, 50, 150),
          },
        ];
      }),
    ) as Record<Slot, Worn>,
    tuck: asBool(r.tuck, d.tuck),
    body: asBool(r.body, d.body),
    scene: {
      id: sceneOf(asText(scene.id, '', 40))?.id ?? SCENES[0]!.id,
      fabric: fabric(scene.fabric, d.scene.fabric),
      color: asHex(scene.color, d.scene.color),
      size: asNumber(scene.size, 100, 70, 130),
    },
    wind: {
      power: asNumber(wind.power, 0, 0, 100),
      from: asNumber(wind.from, 0, -180, 180),
      up: asNumber(wind.up, 0, -60, 90),
      gust: asNumber(wind.gust, 40, 0, 100),
    },
    motion: asOneOf(r.motion, MOTIONS, 'none'),
    quality: asOneOf(r.quality, QUALITIES, d.quality),
    folds: asNumber(r.folds, d.folds, 0, 100),
    deep: asNumber(r.deep, d.deep, 0, 100),
    steps: asNumber(r.steps, d.steps, 2, 5),
  };
}

export const tool = createDocTool<ClothDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/* ---------- 給模擬的 ---------- */

export const figureOfDoc = (d: ClothDoc) => d.figures[0]!;
export function jobOf(d: ClothDoc): Job {
  const cell = CELL[d.quality];
  if (d.mode === 'scene')
    return {
      kind: 'scene',
      scene: d.scene.id,
      fabric: d.scene.fabric,
      size: d.scene.size / 100,
      cell,
    };
  return {
    kind: 'figure',
    figure: figureOfDoc(d),
    things: d.things,
    tuck: d.tuck,
    cell,
    wear: SLOT_IDS.flatMap((slot) => {
      const w = d.wear[slot];
      return w.garment
        ? [{ slot, garment: w.garment, fabric: w.fabric, loose: w.loose / 100, long: w.long / 100 }]
        : [];
    }),
  };
}
/** 這幾樣變了就要重新穿一次 */
export function dressKey(d: ClothDoc): string {
  const job = jobOf(d);
  return JSON.stringify(
    job.kind === 'scene' ? job : [job.wear, job.tuck, job.cell, job.figure.body],
  );
}
/** 這幾樣變了就動過去（衣服不脫） */
export function moveKey(d: ClothDoc): string {
  if (d.mode === 'scene') return '';
  const { joints, hip, lift, turn, x, z } = figureOfDoc(d);
  return JSON.stringify([
    joints,
    hip,
    lift,
    turn,
    x,
    z,
    d.things.map((t) => [t.kind, t.x, t.z, t.turn, t.size, t.tall, t.raise]),
  ]);
}
/** 風：弱的是微風、強的像颱風（公分／秒，舞台的方向） */
export function windOf(d: ClothDoc): { x: number; y: number; z: number; gust: number } {
  const { power, from, up, gust } = d.wind;
  if (!power) return { x: 0, y: 0, z: 0, gust: 0 };
  const v = 90 + (power / 100) ** 1.4 * 1300;
  const a = (from * Math.PI) / 180;
  const b = (up * Math.PI) / 180;
  return {
    x: -Math.sin(a) * Math.cos(b) * v,
    y: Math.sin(b) * v,
    z: -Math.cos(a) * Math.cos(b) * v,
    gust: gust / 100,
  };
}
export const fabricOf = (id: FabricId) => FABRICS[id];

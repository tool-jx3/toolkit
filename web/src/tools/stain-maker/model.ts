import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { KIND_COLOR } from './strings';

export const TOOL_ID = 'stain-maker';
export const KINDS = [
  'splat',
  'drip',
  'pool',
  'smear',
  'hand',
  'shoe',
  'coffee',
  'ink',
  'bullet',
  'crack',
  'claw',
  'burn',
] as const;
export type StainKind = (typeof KINDS)[number];
export const MAX_STAINS = 20;
export interface Stain {
  id: string;
  kind: StainKind;
  color: string;
  /** 噴濺、裂縫、破損的程度，% */
  mess: number;
  /** 濃淡，% */
  alpha: number;
  rotate: number;
  seed: number;
  /** 蓋在圖上的位置（圖的寬高的千分比）與大小（圖的短邊的 %） */
  x: number;
  y: number;
  size: number;
}
export interface StainDoc {
  stains: Stain[];
  image: AssetImageRef | null;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const makeStain = (kind: StainKind, over: Partial<Stain> = {}): Stain => ({
  id: uid(),
  kind,
  color: KIND_COLOR[kind],
  mess: 50,
  alpha: 92,
  rotate: 0,
  seed: 1,
  x: 500,
  y: 500,
  size: 40,
  ...over,
});
export const initialDoc = (): StainDoc => ({
  stains: [
    makeStain('splat', { id: 's1', x: 700, y: 300, size: 62 }),
    makeStain('hand', { id: 's2', x: 300, y: 640, size: 40, rotate: -14 }),
    makeStain('coffee', { id: 's3', x: 250, y: 220, size: 42, alpha: 75 }),
  ],
  image: null,
});
export function normalize(raw: unknown): StainDoc {
  const d = asRecord(raw);
  const ids = new Set<string>();
  const stains = asArray(d.stains)
    .slice(0, MAX_STAINS)
    .map((v, i): Stain => {
      const s = asRecord(v);
      const kind = asOneOf(s.kind, KINDS, 'splat');
      let id = asText(s.id, '', 40);
      for (let n = i + 1; !id || ids.has(id); n++) id = `s${n}`;
      ids.add(id);
      return {
        id,
        kind,
        color: asHex(s.color, KIND_COLOR[kind]),
        mess: asInt(s.mess, 50, 0, 100),
        alpha: asInt(s.alpha, 92, 10, 100),
        rotate: asInt(s.rotate, 0, -180, 180),
        seed: asInt(s.seed, 1, 1, 99999),
        x: asInt(s.x, 500, 0, 1000),
        y: asInt(s.y, 500, 0, 1000),
        size: asInt(s.size, 40, 4, 250),
      };
    });
  return { stains: stains.length ? stains : initialDoc().stains, image: asImageRef(d.image) };
}
export const tool = createDocTool<StainDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: StainDoc) => [d.image?.id];

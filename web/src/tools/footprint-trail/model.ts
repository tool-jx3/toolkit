import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { PRINT_IDS, PRINTS, type Print } from './prints';
import type { Pt } from './rules';

export const TOOL_ID = 'footprint-trail';
export const LOOKS = ['flat', 'snow', 'mud', 'blood'] as const;
export type Look = (typeof LOOKS)[number];
export const LOOK_COLOR: Record<Look, string> = {
  flat: '#2b2622',
  snow: '#6d86a8',
  mud: '#4a321e',
  blood: '#8e1414',
};
export const GROUNDS = ['none', 'snow', 'sand', 'wood', 'stone', 'paper'] as const;
export type Ground = (typeof GROUNDS)[number];
export interface Trail {
  id: string;
  print: Print;
  look: Look;
  color: string;
  size: number;
  stride: number;
  spread: number;
  limp: number;
  sway: number;
  /** 跛的那一腳在地上拖 */
  drag: boolean;
  /** 越走越淡 */
  fade: boolean;
  alpha: number;
  seed: number;
  points: Pt[];
}
export interface TrailDoc {
  trails: Trail[];
  ground: Ground;
  image: AssetImageRef | null;
  /** 匯出時連底圖一起 */
  withGround: boolean;
}
export const [W, H] = [1600, 1000];
export const MAX_TRAILS = 8;
export const MAX_POINTS = 12;
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const makeTrail = (print: Print, over: Partial<Trail> = {}): Trail => ({
  id: uid(),
  print,
  look: 'flat',
  color: LOOK_COLOR.flat,
  size: PRINTS[print].size,
  stride: PRINTS[print].stride,
  spread: 100,
  limp: 0,
  sway: 20,
  drag: false,
  fade: false,
  alpha: 90,
  seed: 1,
  points: [
    [200, 500],
    [800, 420],
    [1400, 560],
  ],
  ...over,
});
export const initialDoc = (): TrailDoc => ({
  trails: [
    makeTrail('boot', {
      id: 't1',
      look: 'snow',
      color: LOOK_COLOR.snow,
      points: [
        [90, 880],
        [420, 700],
        [760, 640],
        [1060, 420],
      ],
    }),
    makeTrail('wolf', {
      id: 't2',
      look: 'snow',
      color: LOOK_COLOR.snow,
      seed: 4,
      points: [
        [1540, 90],
        [1300, 250],
        [1090, 400],
      ],
    }),
    makeTrail('barefoot', {
      id: 't3',
      look: 'blood',
      color: LOOK_COLOR.blood,
      limp: 60,
      drag: true,
      fade: true,
      sway: 45,
      seed: 2,
      points: [
        [1080, 450],
        [1240, 640],
        [1230, 960],
      ],
    }),
  ],
  ground: 'snow',
  image: null,
  withGround: true,
});
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: TrailDoc) => [d.image?.id];
const asPoints = (v: unknown): Pt[] => {
  const list = asArray(v)
    .slice(0, MAX_POINTS)
    .flatMap((p): Pt[] => {
      const a = asArray(p);
      return typeof a[0] === 'number' && typeof a[1] === 'number'
        ? [[asInt(a[0], 0, 0, W), asInt(a[1], 0, 0, H)]]
        : [];
    });
  return list.length > 1
    ? list
    : [
        [200, 500],
        [1400, 500],
      ];
};
export function normalize(raw: unknown): TrailDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const ids = new Set<string>();
  const trails = asArray(d.trails)
    .slice(0, MAX_TRAILS)
    .map((v, i): Trail => {
      const t = asRecord(v);
      const print = asOneOf(t.print, PRINT_IDS, 'shoe');
      const look = asOneOf(t.look, LOOKS, 'flat');
      const b = makeTrail(print);
      let id = asText(t.id, '', 40);
      for (let n = i + 1; !id || ids.has(id); n++) id = `t${n}`;
      ids.add(id);
      return {
        id,
        print,
        look,
        color: asHex(t.color, LOOK_COLOR[look]),
        size: asInt(t.size, b.size, 12, 260),
        stride: asInt(t.stride, b.stride, 60, 500),
        spread: asInt(t.spread, b.spread, 0, 250),
        limp: asInt(t.limp, 0, 0, 100),
        sway: asInt(t.sway, 20, 0, 100),
        drag: asBool(t.drag, false),
        fade: asBool(t.fade, false),
        alpha: asInt(t.alpha, 90, 10, 100),
        seed: asInt(t.seed, 1, 1, 99999),
        points: asPoints(t.points),
      };
    });
  return {
    trails: trails.length ? trails : f.trails,
    ground: asOneOf(d.ground, GROUNDS, f.ground),
    image: asImageRef(d.image),
    withGround: asBool(d.withGround, f.withGround),
  };
}
export const tool = createDocTool<TrailDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { POSES, type PoseId, SLEEVES, type SleeveId } from './hand';
import { PROPS, propOf } from './props';

export const uid = (): string => Math.random().toString(36).slice(2, 10);
/** 橡皮擦的一筆：座標與半徑是東西自己的單位（手掌約 100 寬） */
export interface Erase {
  r: number;
  pts: number[];
}
export interface Item {
  id: string;
  /** 手勢；'none'＝沒有手 */
  pose: PoseId | 'none';
  /** 道具的代號；''＝沒有、'image'＝自己的圖 */
  prop: string;
  image: AssetImageRef | null;
  /** 道具另外放大（%）、上下左右移、轉 */
  propScale: number;
  propX: number;
  propY: number;
  propTurn: number;
  main: string;
  sub: string;
  /** 位置（立繪的千分比）、大小（手掌寬是立繪高的千分之幾） */
  x: number;
  y: number;
  size: number;
  turn: number;
  /** 手臂多長（%） */
  arm: number;
  mirror: boolean;
  behind: boolean;
  erase: Erase[];
}
export interface HandDoc {
  title: string;
  image: AssetImageRef | null;
  sample: number;
  /** 四周加大（立繪高的 %） */
  pad: number;
  /** 下面也加大（半身的立繪通常不要） */
  foot: boolean;
  items: Item[];
  skin: string;
  nail: string;
  sleeve: SleeveId;
  sleeveColor: string;
  line: string;
  auto: boolean;
  width: number;
  shade: boolean;
  outline: number;
  outlineColor: string;
  back: string;
  backOn: boolean;
}
export const MAX_ITEMS = 24;
export const MAX_STROKES = 60;
export const MAX_POINTS = 600;
export const SKINS = [
  '#ffe9dc',
  '#ffdcc8',
  '#f7cba8',
  '#e5ab82',
  '#c98d66',
  '#9a6244',
  '#6f4431',
  '#cfd8e6',
  '#b9d3b0',
  '#c7b3e0',
];
/** 範例立繪的人（heroine 的寬 468、高 800 上下） */
export const SAMPLE_COUNT = 4;

export const newItem = (prop: string, pose?: PoseId | 'none'): Item => {
  const def = propOf(prop);
  const wear = def?.group === 'head' || def?.group === 'face';
  return {
    id: uid(),
    pose: pose ?? (def ? (def.pose ?? 'none') : 'grip'),
    prop,
    image: null,
    propScale: 100,
    propX: 0,
    propY: 0,
    propTurn: 0,
    main: def?.main ?? '#8899cc',
    sub: def?.sub ?? '#ffffff',
    x: 500,
    y: wear ? 200 : 600,
    size: wear ? 170 : 110,
    turn: 0,
    arm: 100,
    mirror: false,
    behind: false,
    erase: [],
  };
};
export const initialDoc = (): HandDoc => ({
  title: '',
  image: null,
  sample: 0,
  pad: 6,
  foot: false,
  items: [
    { ...newItem('mug'), x: 610, y: 800, size: 112, turn: -4 },
    { ...newItem('catears'), x: 582, y: 186, size: 232 },
  ],
  skin: '#ffe2d3',
  nail: '',
  sleeve: 'lace',
  sleeveColor: '#d94c73',
  line: '#4a2c3c',
  auto: true,
  width: 34,
  shade: true,
  outline: 0,
  outlineColor: '#ffffff',
  back: '#ffffff',
  backOn: false,
});
export function asItem(raw: unknown, seen: Set<string>): Item {
  const r = asRecord(raw);
  const prop =
    r.prop === 'image' || r.prop === ''
      ? r.prop
      : PROPS.some((p) => p.id === r.prop)
        ? String(r.prop)
        : '';
  const f = newItem(prop);
  let id = asText(r.id, '', 40);
  if (!id || seen.has(id)) id = uid();
  seen.add(id);
  return {
    id,
    pose: asOneOf(r.pose, ['none', ...POSES] as const, f.pose),
    prop,
    image: asImageRef(r.image),
    propScale: asInt(r.propScale, 100, 20, 400),
    propX: asInt(r.propX, 0, -200, 200),
    propY: asInt(r.propY, 0, -200, 200),
    propTurn: asInt(r.propTurn, 0, -180, 180),
    main: asHex(r.main, f.main),
    sub: asHex(r.sub, f.sub),
    x: asInt(r.x, f.x, -500, 1500),
    y: asInt(r.y, f.y, -500, 1500),
    size: asInt(r.size, f.size, 10, 800),
    turn: asInt(r.turn, 0, -180, 180),
    arm: asInt(r.arm, 100, 55, 220),
    mirror: asBool(r.mirror, false),
    behind: asBool(r.behind, false),
    erase: asArray(r.erase)
      .slice(0, MAX_STROKES)
      .map((e) => {
        const s = asRecord(e);
        const pts = asArray(s.pts)
          .slice(0, MAX_POINTS)
          .map((n) => asNumber(n, 0, -5000, 5000));
        return { r: asNumber(s.r, 10, 0.5, 400), pts: pts.slice(0, pts.length - (pts.length % 2)) };
      })
      .filter((e) => e.pts.length > 1),
  };
}
export function normalize(raw: unknown): HandDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  return {
    title: asText(d.title, '', 60),
    image: asImageRef(d.image),
    sample: asInt(d.sample, 0, 0, SAMPLE_COUNT - 1),
    pad: asInt(d.pad, f.pad, 0, 100),
    foot: asBool(d.foot, false),
    items: Array.isArray(d.items)
      ? d.items.slice(0, MAX_ITEMS).map((i) => asItem(i, seen))
      : f.items,
    skin: asHex(d.skin, f.skin),
    nail: d.nail === '' ? '' : asHex(d.nail, ''),
    sleeve: asOneOf(d.sleeve, SLEEVES, f.sleeve),
    sleeveColor: asHex(d.sleeveColor, f.sleeveColor),
    line: asHex(d.line, f.line),
    auto: asBool(d.auto, f.auto),
    width: asInt(d.width, f.width, 0, 120),
    shade: asBool(d.shade, f.shade),
    outline: asInt(d.outline, 0, 0, 60),
    outlineColor: asHex(d.outlineColor, f.outlineColor),
    back: asHex(d.back, f.back),
    backOn: asBool(d.backOn, f.backOn),
  };
}
export const assets = createAssetStore('hand-prop');
export const assetIds = (d: HandDoc) => [
  d.image?.id,
  ...d.items.map((i) => (i.prop === 'image' ? i.image?.id : null)),
];
export const tool = createDocTool({ id: 'hand-prop', initial: initialDoc, normalize });

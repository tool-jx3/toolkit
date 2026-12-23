import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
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
import { SHUFFLES, type Shuffle, SORTS, type Sort } from './sorts';

export const TOOL_ID = 'sort-reveal';
export const assets = createAssetStore(TOOL_ID);
export const CUTS = ['col', 'row', 'tile'] as const;
export type Cut = (typeof CUTS)[number];
export const PANELS = ['none', 'bar', 'log'] as const;
export type PanelKind = (typeof PANELS)[number];
export interface SortDoc {
  title: string;
  image: AssetImageRef | null;
  cut: Cut;
  pieces: number;
  sort: Sort;
  shuffle: Shuffle;
  seed: number;
  /** 先看到完整的圖，再打散 */
  whole: boolean;
  intro: number;
  time: number;
  hold: number;
  /** 還沒回到位置的那幾條：往旁邊錯開、染色 */
  slip: number;
  tint: number;
  color: string;
  marker: boolean;
  bars: boolean;
  panel: PanelKind;
  text: string;
  flash: boolean;
  volume: number;
}
export const initialDoc = (): SortDoc => ({
  title: '監視畫面復原',
  image: null,
  cut: 'col',
  pieces: 64,
  sort: 'quick',
  shuffle: 'random',
  seed: 4,
  whole: false,
  intro: 0.6,
  time: 4,
  hold: 1.5,
  slip: 18,
  tint: 25,
  color: '#46e6c8',
  marker: true,
  bars: false,
  panel: 'bar',
  text: '影像復原中',
  flash: true,
  volume: 60,
});
export function normalize(raw: unknown): SortDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    image: asImageRef(d.image),
    cut: asOneOf(d.cut, CUTS, f.cut),
    pieces: asInt(d.pieces, f.pieces, 6, 160),
    sort: asOneOf(d.sort, SORTS, f.sort),
    shuffle: asOneOf(d.shuffle, SHUFFLES, f.shuffle),
    seed: asInt(d.seed, f.seed, 1, 99999),
    whole: asBool(d.whole, f.whole),
    intro: asNumber(d.intro, f.intro, 0, 5),
    time: asNumber(d.time, f.time, 0.5, 20),
    hold: asNumber(d.hold, f.hold, 0, 10),
    slip: asNumber(d.slip, f.slip, 0, 100),
    tint: asNumber(d.tint, f.tint, 0, 100),
    color: asHex(d.color, f.color),
    marker: asBool(d.marker, f.marker),
    bars: asBool(d.bars, f.bars),
    panel: asOneOf(d.panel, PANELS, f.panel),
    text: asText(d.text, f.text, 40),
    flash: asBool(d.flash, f.flash),
    volume: asNumber(d.volume, f.volume, 0, 100),
  };
}
export const tool = createDocTool<SortDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const imageIds = (d: SortDoc) => [d.image?.id];
/** 畫面大小：長邊最多 1280 */
export function sizeOf(d: Pick<SortDoc, 'image'>): { w: number; h: number } {
  if (!d.image) return { w: 1280, h: 720 };
  const k = Math.min(1, 1280 / Math.max(d.image.width, d.image.height));
  return {
    w: Math.max(32, Math.round(d.image.width * k)),
    h: Math.max(32, Math.round(d.image.height * k)),
  };
}

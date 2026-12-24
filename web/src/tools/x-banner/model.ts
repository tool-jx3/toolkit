import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import {
  AVATARS,
  type AvatarShape,
  CAMERAS,
  type Camera,
  FRAMES,
  type Frame,
  type Mark,
  type Place,
  ZOOM,
} from './logic';

export const TOOL_ID = 'x-banner';
export const FILLS = ['mirror', 'blur', 'color'] as const;
export type Fill = (typeof FILLS)[number];
export const MAX_MARKS = 6;

export interface BannerDoc {
  image: AssetImageRef | null;
  frame: Frame;
  /** 選 5:2 時，照 X 現在選圖的裁法預覽 */
  squeezed: boolean;
  place: Place;
  /** 圖沒蓋到的地方 */
  fill: Fill;
  color: string;
  marks: Mark[];
  /* 預覽用，不會存進成品 */
  avatar: AssetImageRef | null;
  shape: AvatarShape;
  camera: Camera;
  dark: boolean;
  name: string;
  handle: string;
}

export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: BannerDoc) => [d.image?.id, d.avatar?.id];

let count = 0;
export const newId = (): string => `m${Date.now().toString(36)}${(count++).toString(36)}`;

/** 範例圖（art.ts 的 sampleArt，3600 × 1200）上的標題與副標 */
export const SAMPLE_MARKS: readonly Mark[] = [
  { id: 'title', name: '標題', x: 0.226, y: 0.39, w: 0.33, h: 0.26 },
  { id: 'line', name: '開團時間', x: 0.44, y: 0.75, w: 0.33, h: 0.13 },
];

export const initial = (): BannerDoc => ({
  image: null,
  frame: 'safe',
  squeezed: true,
  place: { zoom: 100, x: 0, y: 0 },
  fill: 'mirror',
  color: '#1f2937',
  marks: SAMPLE_MARKS.map((m) => ({ ...m })),
  avatar: null,
  shape: 'circle',
  camera: 'island',
  dark: false,
  name: '霧港偵探社',
  handle: 'fogharbor_trpg',
});

export function normalize(raw: unknown): BannerDoc {
  const f = initial();
  const d = asRecord(raw);
  const p = asRecord(d.place);
  const seen = new Set<string>();
  return {
    image: asImageRef(d.image),
    frame: asOneOf(d.frame, FRAMES, f.frame),
    squeezed: asBool(d.squeezed, f.squeezed),
    place: {
      zoom: asNumber(p.zoom, f.place.zoom, ZOOM.min, ZOOM.max),
      x: asNumber(p.x, 0, -20000, 20000),
      y: asNumber(p.y, 0, -20000, 20000),
    },
    fill: asOneOf(d.fill, FILLS, f.fill),
    color: asHex(d.color, f.color),
    marks: Array.isArray(d.marks)
      ? asArray(d.marks)
          .slice(0, MAX_MARKS)
          .map((v) => {
            const m = asRecord(v);
            let id = asText(m.id, '', 40);
            if (!id || seen.has(id)) id = newId();
            seen.add(id);
            return {
              id,
              name: asText(m.name, '', 20),
              x: asNumber(m.x, 0.4, -1, 1),
              y: asNumber(m.y, 0.4, -1, 1),
              w: asNumber(m.w, 0.2, 0.01, 1),
              h: asNumber(m.h, 0.2, 0.01, 1),
            };
          })
      : f.marks,
    avatar: asImageRef(d.avatar),
    shape: asOneOf(d.shape, AVATARS, f.shape),
    camera: asOneOf(d.camera, CAMERAS, f.camera),
    dark: asBool(d.dark, f.dark),
    name: asText(d.name, f.name, 40),
    handle: asText(d.handle, f.handle, 20),
  };
}

export const tool = createDocTool<BannerDoc>({ id: TOOL_ID, initial, normalize });

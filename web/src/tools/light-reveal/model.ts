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
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'light-reveal';
export const W = 1280;
export const H = 800;
export const LIGHTS = ['torch', 'uv', 'candle'] as const;
export type Light = (typeof LIGHTS)[number];
export const SCENES = ['room', 'cellar', 'plaster', 'image'] as const;
export type Scene = (typeof SCENES)[number];
export const MAX_ITEMS = 24;
export interface Mark {
  id: string;
  kind: 'text' | 'emblem' | 'prints';
  text: string;
  emblem: EmblemId;
  x: number;
  y: number;
  size: number;
  rotate: number;
  color: string;
  /** 照到之後寫在下面的說明 */
  note: string;
}
export interface LightDoc {
  title: string;
  intro: string;
  done: string;
  light: Light;
  scene: Scene;
  image: AssetImageRef | null;
  /** 光的半徑（px） */
  radius: number;
  /** 沒照到的地方還看得到多少（%） */
  dim: number;
  /** 顯示找到幾個 */
  count: boolean;
  marks: Mark[];
  seed: number;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const LIGHT_COLOR: Record<Light, string> = {
  torch: '#7a1f1a',
  uv: '#7dffd0',
  candle: '#6a3413',
};
export const newMark = (light: Light, i = 0): Mark => ({
  id: uid(),
  kind: 'text',
  text: '救我',
  emblem: 'eye',
  x: 260 + ((i * 230) % 800),
  y: 220 + ((i * 170) % 420),
  size: 80,
  rotate: 0,
  color: LIGHT_COLOR[light],
  note: '',
});
export const initialDoc = (): LightDoc => ({
  title: '停電的客房',
  intro: '電燈一閃就滅了。你從口袋裡摸出紫外線燈。',
  done: '全部的痕跡都連起來了：有人從窗戶被拖到牆後面。',
  light: 'uv',
  scene: 'room',
  image: null,
  radius: 150,
  dim: 16,
  count: true,
  marks: [
    {
      ...newMark('uv'),
      id: 'k1',
      text: '不要看鏡子',
      x: 330,
      y: 200,
      size: 62,
      rotate: -6,
      note: '字是用手指寫的，寫得很急。',
    },
    {
      ...newMark('uv'),
      id: 'k2',
      kind: 'prints',
      x: 770,
      y: 660,
      size: 120,
      rotate: 78,
      note: '一排腳印，走到牆邊就停了。',
    },
    {
      ...newMark('uv'),
      id: 'k3',
      kind: 'emblem',
      emblem: 'hand',
      x: 1090,
      y: 330,
      size: 120,
      rotate: 14,
      note: '一個手印，比你的手大很多。',
    },
  ],
  seed: 1,
});
export function normalize(raw: unknown): LightDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const light = asOneOf(d.light, LIGHTS, f.light);
  const seen = new Set<string>();
  const image = asImageRef(d.image);
  const scene = asOneOf(d.scene, SCENES, f.scene);
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    done: asText(d.done, f.done, 300),
    light,
    scene,
    image,
    radius: asInt(d.radius, f.radius, 60, 320),
    dim: asInt(d.dim, f.dim, 0, 60),
    count: asBool(d.count, f.count),
    marks: Array.isArray(d.marks)
      ? asArray(d.marks)
          .slice(0, MAX_ITEMS)
          .map((v): Mark => {
            const m = asRecord(v);
            let id = asText(m.id, '', 40) || uid();
            if (seen.has(id)) id = uid();
            seen.add(id);
            return {
              id,
              kind: asOneOf(m.kind, ['text', 'emblem', 'prints'] as const, 'text'),
              text: asText(m.text, '', 40),
              emblem: asOneOf(m.emblem, EMBLEM_IDS, 'eye'),
              x: asInt(m.x, W / 2, 0, W),
              y: asInt(m.y, H / 2, 0, H),
              size: asInt(m.size, 80, 20, 400),
              rotate: asInt(m.rotate, 0, -180, 180),
              color: asHex(m.color, LIGHT_COLOR[light]),
              note: asText(m.note, '', 120),
            };
          })
      : f.marks,
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<LightDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: LightDoc) => [d.image?.id];
export const markName = (m: Mark, i: number): string =>
  m.kind === 'text'
    ? m.text.trim() || `第 ${i + 1} 個`
    : m.kind === 'prints'
      ? '腳印'
      : `圖案 ${i + 1}`;

/** 不列入復原的狀態：目前的分頁、看哪一種圖、鏡頭、選了誰、匯出設定；自己存的姿勢；這次開頁的 3D 畫面。 */
import { useSyncExternalStore } from 'react';
import type { AngleId } from '@/core/doll/angles';
import type { Body, Joint, Side } from '@/core/doll/skeleton';
import type { Crop, DollStage, Look, MapKind } from '@/core/doll/stage';
import { asArray, asRecord, asText, createPreviewStore } from '@/core/storage';
import {
  bodyOf,
  type DollDoc,
  type Figure,
  figureOf,
  normalizeDoc,
  type Thing,
  TOOL_ID,
} from './model';
import type { PromptKind } from './prompt';

export const TABS = ['poses', 'adjust', 'people', 'camera', 'scene', 'film', 'output'] as const;
export type TabId = (typeof TABS)[number];
export const MODES = ['pose', 'move', 'look'] as const;
/** 滑鼠做什麼：拖關節、搬位置、只轉鏡頭 */
export type Mode = (typeof MODES)[number];

interface View {
  tab: TabId;
  mode: Mode;
  kind: MapKind;
  /** null＝還沒取過景 */
  look: Look | null;
  crop: Crop;
  /** 換姿勢時轉到看得最清楚的角度 */
  follow: boolean;
  figure: string;
  thing: string;
  joint: Joint;
  hand: Side;
  pinFeet: boolean;
  pinHands: boolean;
  output: 'image' | 'film' | 'prompt';
  kinds: MapKind[];
  angles: AngleId[];
  /** 斜前、側面、斜後從另一邊看 */
  flip: boolean;
  /** 預覽下面一起看三個角度 */
  three: boolean;
  sheet: boolean;
  mirror: boolean;
  names: boolean;
  prompt: PromptKind;
  english: boolean;
  who: string;
  keep: string;
  pose: boolean;
  /** 從照片做姿勢：用大的模型、手指也照照片 */
  photoHeavy: boolean;
  photoFingers: boolean;
}

export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'poses',
  mode: 'pose',
  kind: 'doll',
  look: null,
  crop: 'full',
  follow: true,
  figure: '',
  thing: '',
  joint: 'armR',
  hand: 'R',
  pinFeet: true,
  pinHands: false,
  output: 'image',
  kinds: ['doll'],
  angles: ['now'],
  flip: false,
  three: false,
  sheet: false,
  mirror: false,
  names: true,
  prompt: 'swap',
  english: false,
  who: '',
  keep: '',
  pose: true,
  photoHeavy: false,
  photoFingers: false,
});
/** 預覽正在播動畫 */
export const showsFilm = (v: Pick<View, 'tab' | 'output'>): boolean =>
  v.tab === 'film' || (v.tab === 'output' && v.output === 'film');
/** 正在存動畫：預覽先停住，不和它搶著畫 */
let recording = false;
export const isRecording = () => recording;
export async function whileRecording<T>(run: () => Promise<T>): Promise<T> {
  recording = true;
  try {
    return await run();
  } finally {
    recording = false;
  }
}
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

/* ---------- 自己存的姿勢 ---------- */

export interface Saved {
  id: string;
  name: string;
  figures: Figure[];
  things: Thing[];
}
export const MAX_SAVED = 60;
export const useMine = createPreviewStore<{ items: Saved[] }>(`${TOOL_ID}-mine`, { items: [] });
/** 舊的或被改壞的內容不會讓整頁停擺 */
export const savedOf = (raw: unknown): Saved => {
  const r = asRecord(raw);
  const d = normalizeDoc({ figures: asArray(r.figures).map(figureOf), things: r.things });
  return { id: asText(r.id, '', 40), name: asText(r.name, '', 30), ...pickScene(d) };
};
const pickScene = (d: DollDoc) => ({ figures: d.figures, things: d.things });

/* ---------- 自己存的體型 ---------- */

export interface SavedBody {
  id: string;
  name: string;
  body: Body;
}
export const MAX_BODIES = 30;
export const useBodies = createPreviewStore<{ items: SavedBody[] }>(`${TOOL_ID}-bodies`, {
  items: [],
});
export const savedBodyOf = (raw: unknown): SavedBody => {
  const r = asRecord(raw);
  return { id: asText(r.id, '', 40), name: asText(r.name, '', 30), body: bodyOf(r.body) };
};

/* ---------- 3D 畫面 ---------- */

/** 換比例時預覽會重新取景；鏡頭已經另外算好的那一次不要 */
let held = false;
export const holdLook = (v: boolean): void => {
  held = v;
};
export const takeHold = (): boolean => {
  const v = held;
  held = false;
  return v;
};

let stage: DollStage | null = null;
const watchers = new Set<() => void>();
export const getStage = (): DollStage | null => stage;
export const setStage = (s: DollStage | null): void => {
  stage = s;
  for (const w of watchers) w();
};
const watch = (w: () => void) => {
  watchers.add(w);
  return () => {
    watchers.delete(w);
  };
};
export const useStage = (): DollStage | null => useSyncExternalStore(watch, getStage, () => null);

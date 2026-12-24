/** 歌聲和聲產生器的一份文件 */
import type { AssetImageRef } from '@/core/assets';
import { createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
  type DocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { LAYERS, type Section } from './arrange';
import { DEESS, FX_RANGE, type Fx, type FxNumber, plainFx } from './fx';
import { PALETTE_IDS, type PaletteId } from './palettes';

export const TOOL_ID = 'vocal-harmony';
/** 一次最多處理幾秒 */
export const MAX_SECONDS = 360;
const MAX_FILE_SECONDS = 36000;
const MAX_SECTIONS = 200;
const MAX_EDITS = 4000;

export const PARTS = ['up', 'lo'] as const;
export type VoicePart = (typeof PARTS)[number];

/* ---------- 影片 ---------- */

export const RATIOS = { wide: [1920, 1080], tall: [1080, 1920], square: [1080, 1080] } as const;
export type Ratio = keyof typeof RATIOS;
export const RATIO_IDS = Object.keys(RATIOS) as Ratio[];
export const STYLES = [
  'film',
  'track',
  'ribbon',
  'aurora',
  'ring',
  'lanes',
  'score',
  'choir',
] as const;
export type Style = (typeof STYLES)[number];

/* ---------- 文件 ---------- */

/** 音檔或影片 */
export interface MediaRef {
  id: string;
  name: string;
  /** 整個檔案幾秒 */
  seconds: number;
  /** 影片的寬高；只有聲音時沒有 */
  video?: { width: number; height: number };
}
/** 手動改過的音：part 的第 at 格開始的那個音唱 midi；null＝不唱 */
export interface Edit {
  part: VoicePart;
  at: number;
  midi: number | null;
}
export interface HarmonyDoc {
  /** null＝示範的歌聲 */
  voice: MediaRef | null;
  inst: MediaRef | null;
  /** 秒；to＝0 是到最後 */
  from: number;
  to: number;
  /** 0～11；null＝自動 */
  key: number | null;
  endOnTonic: boolean;
  up: boolean;
  lo: boolean;
  edits: Edit[];
  /** null＝自動分段 */
  sections: Section[] | null;
  mellow: number;
  width: number;
  /** 百分比 */
  leadGain: number;
  harmonyGain: number;
  instGain: number;
  room: number;
  /** 伴奏晚幾毫秒 */
  instDelay: number;
  fx: Fx;
  title: string;
  artist: string;
  ratio: Ratio;
  style: Style;
  palette: PaletteId;
  labels: boolean;
  image: AssetImageRef | null;
  /** 用原本影片的畫面 */
  footage: boolean;
  /** 在原本的畫面上疊演出 */
  overlay: boolean;
}

export const initialDoc = (): HarmonyDoc => ({
  voice: null,
  inst: null,
  from: 0,
  to: 0,
  key: null,
  endOnTonic: true,
  up: true,
  lo: true,
  edits: [],
  sections: null,
  mellow: 100,
  width: 50,
  leadGain: 100,
  harmonyGain: 100,
  instGain: 70,
  room: 100,
  instDelay: 0,
  fx: plainFx(),
  title: '',
  artist: '',
  ratio: 'wide',
  style: 'film',
  palette: 'clear',
  labels: true,
  image: null,
  footage: true,
  overlay: true,
});

/** 實際要處理的範圍（秒） */
export function rangeOf(d: Pick<HarmonyDoc, 'from' | 'to'>, seconds: number): [number, number] {
  const from = Math.max(0, Math.min(d.from, seconds - 0.5));
  const to = d.to > from + 0.5 ? Math.min(d.to, seconds) : seconds;
  return [from, Math.min(to, from + MAX_SECONDS)];
}

function mediaRef(raw: unknown): MediaRef | null {
  const r = asRecord(raw);
  const seconds = asNumber(r.seconds, 0, 0, MAX_FILE_SECONDS);
  if (typeof r.id !== 'string' || !r.id || !seconds) return null;
  const video = asRecord(r.video);
  const size = [asInt(video.width, 0, 0, 16384), asInt(video.height, 0, 0, 16384)] as const;
  return {
    id: r.id.slice(0, 100),
    name: asText(r.name, '', 200),
    seconds,
    ...(size[0] && size[1] ? { video: { width: size[0], height: size[1] } } : {}),
  };
}

export function normalize(raw: unknown): HarmonyDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const fx = asRecord(d.fx);
  const percent = (
    k: 'mellow' | 'width' | 'leadGain' | 'harmonyGain' | 'instGain' | 'room',
    max: number,
  ) => asInt(d[k], b[k], 0, max);
  const from = asNumber(d.from, 0, 0, MAX_FILE_SECONDS);
  const to = asNumber(d.to, 0, 0, MAX_FILE_SECONDS);
  const sections = asArray(d.sections)
    .slice(0, MAX_SECTIONS)
    .map((v): Section => {
      const s = asRecord(v);
      return {
        start: asNumber(s.start, 0, 0, MAX_SECONDS),
        end: asNumber(s.end, 0, 0, MAX_SECONDS),
        layer: asOneOf(s.layer, LAYERS, 'both'),
      };
    })
    .filter((s) => s.end > s.start);
  return {
    voice: mediaRef(d.voice),
    inst: mediaRef(d.inst),
    from,
    to: to > from ? to : 0,
    key: typeof d.key === 'number' ? asInt(d.key, 0, 0, 11) : null,
    endOnTonic: asBool(d.endOnTonic, b.endOnTonic),
    up: asBool(d.up, b.up),
    lo: asBool(d.lo, b.lo),
    edits: asArray(d.edits)
      .slice(0, MAX_EDITS)
      .map((v): Edit => {
        const e = asRecord(v);
        return {
          part: asOneOf(e.part, PARTS, 'up'),
          at: asInt(e.at, 0, 0, MAX_SECONDS * 100),
          midi: e.midi === null ? null : asInt(e.midi, 60, 12, 120),
        };
      }),
    sections: sections.length ? sections : null,
    mellow: percent('mellow', 100),
    width: percent('width', 100),
    leadGain: percent('leadGain', 150),
    harmonyGain: percent('harmonyGain', 200),
    instGain: percent('instGain', 150),
    room: percent('room', 200),
    instDelay: asInt(d.instDelay, 0, -5000, 5000),
    fx: {
      ...(Object.fromEntries(
        (Object.keys(FX_RANGE) as FxNumber[]).map((k) => [
          k,
          asNumber(fx[k], b.fx[k], FX_RANGE[k][0], FX_RANGE[k][1]),
        ]),
      ) as Omit<Fx, 'deessHz'>),
      deessHz: asOneOf(fx.deessHz, DEESS, b.fx.deessHz),
    },
    title: asText(d.title, '', 80),
    artist: asText(d.artist, '', 80),
    ratio: asOneOf(d.ratio, RATIO_IDS, b.ratio),
    style: asOneOf(d.style, STYLES, b.style),
    palette: asOneOf(d.palette, PALETTE_IDS, b.palette),
    labels: asBool(d.labels, b.labels),
    image: asImageRef(d.image),
    footage: asBool(d.footage, b.footage),
    overlay: asBool(d.overlay, b.overlay),
  };
}

export const tool: DocTool<HarmonyDoc> = createDocTool<HarmonyDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize,
});
export const assets = createAssetStore(TOOL_ID, { name: 'media' });
export const assetIds = (d: HarmonyDoc): string[] =>
  [d.voice, d.inst, d.image].flatMap((x) => (x ? [x.id] : []));

/** 影片交件檢查的文件（規格第 1 節）。影片本身不存；鏡頭的縮圖、要改的那一格和設定圖存在資產庫。 */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import {
  type CheckItem,
  FORMATS,
  GROUPS,
  isCode,
  kitItems,
  PRESET,
  PRESETS,
  type Spec,
  VIEWS,
} from './checks';
import type { Finding, Loudness } from './findings';
import { SAMPLE_ID } from './sampleInfo';

export const TOOL_ID = 'video-check';
export const MAX_VIDEOS = 60;
export const MAX_SHOTS = 600;
export const MAX_NOTES = 400;
export const MAX_ITEMS = 80;
export const MAX_REFS = 12;

export interface VideoInfo {
  width: number;
  height: number;
  seconds: number;
  fps: number;
  /** 每一格的間隔一樣長 */
  even: boolean;
  /** 影像、聲音的編碼；讀不出來時空白 */
  codec: string;
  sound: string;
  loop: number;
  clear: number;
  /** 只用跳的看過（這個瀏覽器讀不到每一格） */
  rough: boolean;
}
export interface Shot {
  id: string;
  start: number;
  end: number;
  scene: number;
  /** 看過、沒問題 */
  ok: boolean;
  /** 頭、中間、尾三格排成一張圖 */
  strip: string | null;
  luma: number;
  cb: number;
  cr: number;
  bright: number;
  dark: number;
}
export interface Note {
  id: string;
  time: number;
  /** 檢查表的哪一項；空的＝其他 */
  item: string;
  text: string;
  must: boolean;
  done: boolean;
  /** 圈起來的地方：x、y、寬、高（0～1） */
  box: [number, number, number, number] | null;
  /** 記下來那時候的畫面 */
  frame: string | null;
  /** 在第幾版記的 */
  version: number;
}
export interface Video {
  id: string;
  name: string;
  size: number;
  version: number;
  info: VideoInfo | null;
  loud: Loudness | null;
  shots: Shot[];
  findings: Finding[];
  notes: Note[];
  /** 檢查表的每一項：看過了、這支不用看 */
  checks: Record<string, 'ok' | 'skip'>;
}
export interface RefImage {
  id: string;
  name: string;
  image: AssetImageRef;
}
export interface CheckDoc {
  title: string;
  by: string;
  pattern: string;
  spec: Spec;
  /** 切鏡頭的敏感度 1～10 */
  sense: number;
  items: CheckItem[];
  refs: RefImage[];
  videos: Video[];
  current: string;
}

let counter = 0;
export const newId = (head: string): string =>
  `${head}${Date.now().toString(36)}${(++counter).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const initialDoc = (): CheckDoc => ({
  title: '',
  by: '',
  pattern: '',
  spec: { ...PRESET.wide.spec, formats: [...PRESET.wide.spec.formats] },
  sense: 6,
  items: kitItems('film'),
  refs: [],
  videos: [],
  current: '',
});

const asId = (v: unknown): string | null => (typeof v === 'string' && v ? v.slice(0, 80) : null);
const list = <T>(v: unknown, max: number, read: (r: Record<string, unknown>) => T | null): T[] => {
  const seen = new Set<string>();
  return asArray(v)
    .slice(0, max)
    .map((x) => read(asRecord(x)))
    .filter((x): x is T & {} => {
      const id = (x as { id?: string } | null)?.id;
      if (!x || !id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
};
const SECONDS = 24 * 3600;
const time = (v: unknown): number => asNumber(v, 0, 0, SECONDS);

const readShot = (r: Record<string, unknown>): Shot | null => {
  const id = asId(r.id);
  return id
    ? {
        id,
        start: time(r.start),
        end: time(r.end),
        scene: asInt(r.scene, 1, 1, 999),
        ok: asBool(r.ok, false),
        strip: asId(r.strip),
        luma: asNumber(r.luma, 0, 0, 255),
        cb: asNumber(r.cb, 0, -200, 200),
        cr: asNumber(r.cr, 0, -200, 200),
        bright: asNumber(r.bright, 0, 0, 1),
        dark: asNumber(r.dark, 0, 0, 1),
      }
    : null;
};
const readBox = (v: unknown): Note['box'] => {
  const b = asArray(v).map((n) => asNumber(n, -1, 0, 1));
  return b.length === 4 && b.every((n) => n >= 0) && b[2]! > 0 && b[3]! > 0
    ? (b as [number, number, number, number])
    : null;
};
const readNote = (r: Record<string, unknown>): Note | null => {
  const id = asId(r.id);
  return id
    ? {
        id,
        time: time(r.time),
        item: asText(r.item, '', 80),
        text: asText(r.text, '', 2000),
        must: asBool(r.must, true),
        done: asBool(r.done, false),
        box: readBox(r.box),
        frame: asId(r.frame),
        version: asInt(r.version, 1, 1, 999),
      }
    : null;
};
const readFinding = (r: Record<string, unknown>): Finding | null => {
  const id = asId(r.id);
  return id && isCode(r.code)
    ? {
        id,
        code: r.code,
        level: asOneOf(r.level, ['error', 'warning', 'info'] as const, 'info'),
        start: time(r.start),
        end: time(r.end),
        value: asNumber(r.value, 0, -1e6, 1e6),
        hidden: asBool(r.hidden, false),
      }
    : null;
};
const readInfo = (v: unknown): VideoInfo | null => {
  if (!v || typeof v !== 'object') return null;
  const r = asRecord(v);
  return {
    width: asInt(r.width, 1, 1, 32768),
    height: asInt(r.height, 1, 1, 32768),
    seconds: time(r.seconds),
    fps: asNumber(r.fps, 0, 0, 1000),
    even: asBool(r.even, true),
    codec: asText(r.codec, '', 40),
    sound: asText(r.sound, '', 40),
    loop: asNumber(r.loop, 0, 0, 1),
    clear: asNumber(r.clear, 0, 0, 1),
    rough: asBool(r.rough, false),
  };
};
const readChecks = (v: unknown): Video['checks'] => {
  const out: Video['checks'] = {};
  for (const [k, s] of Object.entries(asRecord(v)).slice(0, MAX_ITEMS * 2))
    if (s === 'ok' || s === 'skip') out[k.slice(0, 80)] = s;
  return out;
};
const readVideo = (r: Record<string, unknown>): Video | null => {
  const id = asId(r.id);
  if (!id) return null;
  const loud = r.loud ? asRecord(r.loud) : null;
  return {
    id,
    name: asText(r.name, '影片', 300),
    size: asNumber(r.size, 0, 0, 1e12),
    version: asInt(r.version, 1, 1, 999),
    info: readInfo(r.info),
    loud: loud
      ? { lufs: asNumber(loud.lufs, -99, -99, 20), peak: asNumber(loud.peak, -99, -99, 20) }
      : null,
    shots: list(r.shots, MAX_SHOTS, readShot),
    findings: list(r.findings, 2000, readFinding),
    notes: list(r.notes, MAX_NOTES, readNote),
    checks: readChecks(r.checks),
  };
};
const readItem = (r: Record<string, unknown>): CheckItem | null => {
  const id = asId(r.id);
  return id
    ? {
        id,
        group: asOneOf(r.group, GROUPS, '畫面'),
        text: asText(r.text, '', 200),
        codes: asArray(r.codes).filter(isCode),
        machine: asOneOf(r.machine, ['', 'spec', 'names'] as const, ''),
        view: asOneOf(r.view, VIEWS, 'play'),
        on: asBool(r.on, true),
      }
    : null;
};
const readSpec = (v: unknown): Spec => {
  const r = asRecord(v);
  const base = PRESET.wide.spec;
  return {
    preset: asOneOf(r.preset, PRESETS, base.preset),
    width: asInt(r.width, base.width, 0, 16384),
    height: asInt(r.height, base.height, 0, 16384),
    ratioOnly: asBool(r.ratioOnly, false),
    fps: asNumber(r.fps, 0, 0, 240),
    maxSeconds: asNumber(r.maxSeconds, 0, 0, SECONDS),
    maxMB: asNumber(r.maxMB, 0, 0, 1e6),
    formats: r.formats ? FORMATS.filter((f) => asArray(r.formats).includes(f)) : [...base.formats],
    sound: asOneOf(r.sound, ['any', 'need', 'none'] as const, base.sound),
    loop: asBool(r.loop, false),
    alpha: asBool(r.alpha, false),
  };
};
export function normalize(raw: unknown): CheckDoc {
  const r = asRecord(raw);
  const videos = list(r.videos, MAX_VIDEOS, readVideo);
  const current = asText(r.current, '', 80);
  return {
    title: asText(r.title, '', 120),
    by: asText(r.by, '', 60),
    pattern: asText(r.pattern, '', 120),
    spec: readSpec(r.spec),
    sense: asInt(r.sense, 6, 1, 10),
    items: Array.isArray(r.items) ? list(r.items, MAX_ITEMS, readItem) : kitItems('film'),
    refs: list(r.refs, MAX_REFS, (x) => {
      const id = asId(x.id);
      const image = asImageRef(x.image);
      return id && image ? { id, name: asText(x.name, '', 60), image } : null;
    }),
    videos,
    current: videos.some((v) => v.id === current) ? current : (videos[0]?.id ?? ''),
  };
}

export const assets = createAssetStore(TOOL_ID);
export const tool = createDocTool<CheckDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assetIds = (d: CheckDoc): (string | null)[] => [
  ...d.refs.map((r) => r.image.id),
  ...d.videos.flatMap((v) => [...v.shots.map((s) => s.strip), ...v.notes.map((n) => n.frame)]),
];
export const videoOf = (d: CheckDoc, id: string): Video | undefined =>
  d.videos.find((v) => v.id === id);
export const currentOf = (d: CheckDoc): Video | undefined => videoOf(d, d.current) ?? d.videos[0];
export const isSample = (v: Pick<Video, 'id'>): boolean => v.id === SAMPLE_ID;

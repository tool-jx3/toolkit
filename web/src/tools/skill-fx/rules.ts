/** 固定的選項與範圍（不含畫面，測試也會用到） */
import { asNumber, asOneOf, asRecord } from '@/core/storage/docTool';

export const TOOL_ID = 'skill-fx';

/* ---------- 聲音 ---------- */
/** 一層可以配的聲音，每一種是二、三個錄音疊起來的 */
export const VOICES = [
  'impact',
  'explosion',
  'fireball',
  'nova',
  'thunder',
  'electric',
  'ice',
  'glass',
  'stone',
  'steel',
  'wood',
  'water',
  'rain',
  'flame',
  'embers',
  'wind',
  'leaves',
  'rush',
  'flight',
  'charge',
  'swirl',
  'orbit',
  'bloom',
  'sparkle',
] as const;
export type Voice = (typeof VOICES)[number];
export interface Sound {
  /** auto＝照這一層的動作和顏色自己挑 */
  voice: Voice | 'auto' | 'silent';
  /** 分貝 */
  gain: number;
  /** 半音 */
  pitch: number;
  /** 比畫面早（負）或晚幾秒 */
  delay: number;
  pan: number;
}
export const PLAIN_SOUND: Sound = { voice: 'auto', gain: 0, pitch: 0, delay: 0, pan: 0 };
export const SOUND_LIMITS = {
  gain: [-36, 6, 0.5],
  pitch: [-12, 12, 0.5],
  delay: [-0.5, 3, 0.01],
  pan: [-1, 1, 0.01],
} as const;
export function normalizeSound(raw: unknown): Sound {
  const d = asRecord(raw);
  const num = (k: keyof typeof SOUND_LIMITS) =>
    asNumber(d[k], 0, SOUND_LIMITS[k][0], SOUND_LIMITS[k][1]);
  return {
    voice: asOneOf(d.voice, ['auto', 'silent', ...VOICES] as const, 'auto'),
    gain: num('gain'),
    pitch: num('pitch'),
    delay: num('delay'),
    pan: num('pan'),
  };
}
export const isPlainSound = (s: Sound) =>
  (Object.keys(PLAIN_SOUND) as (keyof Sound)[]).every((k) => s[k] === PLAIN_SOUND[k]);

export const STYLES = ['cinematic', 'natural', 'game'] as const;
export type Style = (typeof STYLES)[number];
/** 同一份特效可以換幾種配法 */
export const TAKES = 8;
/** 整份特效的混音 */
export interface Mix {
  on: boolean;
  style: Style;
  take: number;
  /** 打擊、主體、細節、殘響各多少 */
  attack: number;
  body: number;
  detail: number;
  space: number;
}
export const PLAIN_MIX: Mix = {
  on: true,
  style: 'cinematic',
  take: 0,
  attack: 1,
  body: 1,
  detail: 1,
  space: 1,
};

/* ---------- 招式的分段 ---------- */
export const ACT_IDS = ['charge', 'release', 'hit', 'guard', 'ground', 'cancel'] as const;
export type Act = (typeof ACT_IDS)[number];
/** 每一段在時間軸上的開始與結束（秒），順序同 ACT_IDS */
export type Marks = [Span, Span, Span, Span, Span, Span];
export type Span = [from: number, to: number];
/** 放出去之後的結果 */
export const OUTCOMES = ['hit', 'guard', 'ground'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export function normalizeMarks(raw: unknown, duration: number): Marks | null {
  if (!Array.isArray(raw) || raw.length !== ACT_IDS.length) return null;
  const spans = raw.map((s): Span => {
    const from = asNumber(Array.isArray(s) ? s[0] : 0, 0, 0, duration);
    return [from, asNumber(Array.isArray(s) ? s[1] : 0, 0, 0, duration)];
  });
  return spans.every(([a, b]) => b - a >= 0.05) ? (spans as Marks) : null;
}

/* ---------- 放進一個零件 ---------- */
export interface Fit {
  scale: number;
  start: number;
  lift: number;
  glow: number;
  hue: number;
  speed: number;
}
export const PLAIN_FIT: Fit = { scale: 1, start: 0, lift: 0, glow: 1, hue: 0, speed: 1 };
export const FIT_LIMITS: Record<keyof Fit, readonly [number, number, number]> = {
  scale: [0.25, 2, 0.05],
  start: [0, 12, 0.05],
  lift: [-150, 150, 1],
  glow: [0.25, 2, 0.05],
  hue: [-180, 180, 1],
  speed: [0.5, 2, 0.05],
};

/* ---------- 畫面 ---------- */
export const SIZES = [
  '800x800',
  '1280x720',
  '1920x1080',
  '720x1280',
  '960x540',
  '400x400',
] as const;
/** 鏡頭離開正面以後自己繞幾圈 */
export const MAX_SPIN = 3;
export const FPS_CHOICES = [12, 15, 20, 24, 30] as const;

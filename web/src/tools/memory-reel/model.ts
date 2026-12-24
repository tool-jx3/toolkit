import type { AssetImageRef } from '@/core/assets';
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
  type DocTool,
} from '@/core/storage';
import { MOOD_IDS, type MoodId } from '@/tools/bgm-maker/moods';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'memory-reel';
export const RATIOS = {
  wide: [1280, 720],
  tall: [720, 1280],
  square: [960, 960],
  old: [1200, 900],
} as const;
export type Ratio = keyof typeof RATIOS;
export const RATIO_IDS = Object.keys(RATIOS) as Ratio[];
/** 放映方式 */
export const MODES = ['dissolve', 'strip', 'pile', 'lantern', 'drift'] as const;
export type Mode = (typeof MODES)[number];
/** 鏡頭 */
export const MOVES = ['auto', 'in', 'out', 'left', 'right', 'up', 'down', 'still'] as const;
export type Move = (typeof MOVES)[number];
export const TONES = ['color', 'faded', 'sepia', 'mono', 'cold', 'red'] as const;
export type Tone = (typeof TONES)[number];
export const CAPTIONS = ['bottom', 'center', 'side', 'type', 'none'] as const;
export type CaptionStyle = (typeof CAPTIONS)[number];
export const LASTS = ['fade', 'white', 'burn', 'cut'] as const;
export type Last = (typeof LASTS)[number];
/** 舊底片的效果，各 0～100 */
export const FILM = ['grain', 'scratch', 'leak', 'flicker', 'vignette', 'gate', 'specks'] as const;
export type FilmKey = (typeof FILM)[number];
export type Film = Record<FilmKey, number>;
export interface Slide {
  id: string;
  image: AssetImageRef | null;
  text: string;
  /** 0＝照預設 */
  seconds: number;
  move: Move;
  /** 放大時對準哪裡（0～100） */
  fx: number;
  fy: number;
}
export interface ReelDoc {
  title: string;
  ratio: Ratio;
  mode: Mode;
  slides: Slide[];
  seconds: number;
  fade: number;
  /** 推近多少（百分比） */
  zoom: number;
  leader: boolean;
  opening: string;
  openSeconds: number;
  ending: string;
  endSeconds: number;
  /** 結尾的字往上捲（工作人員名單） */
  roll: boolean;
  last: Last;
  caption: CaptionStyle;
  captionSize: number;
  captionColor: string;
  serif: boolean;
  tone: Tone;
  /** 越後面越沒有顏色 */
  forget: boolean;
  film: Film;
  chat: { on: boolean; amount: number; size: number; seed: number; own: string; onlyOwn: boolean };
  music: {
    from: 'mood' | 'file' | 'none';
    mood: MoodId;
    seed: number;
    volume: number;
    start: number;
    projector: number;
  };
  /** 自己的音檔（在資產庫裡） */
  file: { id: string; name: string } | null;
}
export const MAX_SLIDES = 40;
export const freshId = (p: string): string => `${p}${Math.random().toString(36).slice(2, 10)}`;
export const newSlide = (image: AssetImageRef | null = null, text = ''): Slide => ({
  id: freshId('p'),
  image,
  text,
  seconds: 0,
  move: 'auto',
  fx: 50,
  fy: 50,
});
export const noFilm = (): Film => ({
  grain: 0,
  scratch: 0,
  leak: 0,
  flicker: 0,
  vignette: 0,
  gate: 0,
  specks: 0,
});
/** 按一下換成整組的樣子 */
export const LOOKS: Readonly<Record<string, { label: string; tone: Tone; film: Partial<Film> }>> = {
  clean: { label: '乾淨', tone: 'color', film: {} },
  eight: {
    label: '八釐米底片',
    tone: 'faded',
    film: { grain: 40, scratch: 35, leak: 60, flicker: 30, vignette: 40, gate: 60 },
  },
  silent: {
    label: '黑白默片',
    tone: 'mono',
    film: { grain: 60, scratch: 80, flicker: 60, vignette: 70, gate: 35 },
  },
  album: { label: '泛黃相簿', tone: 'sepia', film: { grain: 30, vignette: 45, scratch: 15 } },
  dream: { label: '夢裡', tone: 'faded', film: { specks: 70, leak: 35, vignette: 25 } },
  last: {
    label: '最後一刻',
    tone: 'red',
    film: { grain: 45, flicker: 70, vignette: 85, scratch: 30, specks: 30 },
  },
};
const SAMPLE_TEXT = [
  '那年夏天，村子裡的人都還在。',
  '妳說，走到海的盡頭就會想起來。',
  '第一次一起過的夜晚，誰都沒有睡。',
  '城裡的燈一盞一盞熄掉。',
  '雪下了三天，信還是沒有寄出去。',
  '最後，我們在這裡道別。',
];
export const initialDoc = (): ReelDoc => ({
  title: '',
  ratio: 'wide',
  mode: 'dissolve',
  slides: SAMPLE_TEXT.map((t, i) => ({ ...newSlide(null, t), id: `s${i + 1}` })),
  seconds: 4.5,
  fade: 1.2,
  zoom: 14,
  leader: true,
  opening: '想起來了嗎\n那些還沒說完的事',
  openSeconds: 3.5,
  ending: '謝謝你陪我走到這裡',
  endSeconds: 4,
  roll: false,
  last: 'burn',
  caption: 'bottom',
  captionSize: 100,
  captionColor: '#ffffff',
  serif: true,
  tone: 'faded',
  forget: false,
  film: { ...noFilm(), ...LOOKS.eight!.film },
  chat: { on: false, amount: 40, size: 100, seed: 3, own: '', onlyOwn: false },
  music: { from: 'mood', mood: 'sad', seed: 1204, volume: 80, start: 0, projector: 25 },
  file: null,
});
export function normalize(raw: unknown): ReelDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const film = asRecord(d.film);
  const chat = asRecord(d.chat);
  const music = asRecord(d.music);
  const file = asRecord(d.file);
  const seen = new Set<string>();
  const slides = Array.isArray(d.slides)
    ? asArray(d.slides)
        .slice(0, MAX_SLIDES)
        .map((x, i): Slide => {
          const s = asRecord(x);
          let id = asText(s.id, `p${i}`, 40) || `p${i}`;
          while (seen.has(id)) id += '-';
          seen.add(id);
          return {
            id,
            image: asImageRef(s.image),
            text: asText(s.text, '', 160),
            seconds: s.seconds === 0 ? 0 : asNumber(s.seconds, 0, 0, 30),
            move: asOneOf(s.move, MOVES, 'auto'),
            fx: asInt(s.fx, 50, 0, 100),
            fy: asInt(s.fy, 50, 0, 100),
          };
        })
    : b.slides;
  return {
    title: asText(d.title, '', 60),
    ratio: asOneOf(d.ratio, RATIO_IDS, b.ratio),
    mode: asOneOf(d.mode, MODES, b.mode),
    slides: slides.length ? slides : b.slides,
    seconds: asNumber(d.seconds, b.seconds, 1, 15),
    fade: asNumber(d.fade, b.fade, 0, 4),
    zoom: asInt(d.zoom, b.zoom, 0, 60),
    leader: asBool(d.leader, b.leader),
    opening: asText(d.opening, b.opening, 200),
    openSeconds: asNumber(d.openSeconds, b.openSeconds, 1.5, 12),
    ending: asText(d.ending, b.ending, 1200),
    endSeconds: asNumber(d.endSeconds, b.endSeconds, 1.5, 60),
    roll: asBool(d.roll, b.roll),
    last: asOneOf(d.last, LASTS, b.last),
    caption: asOneOf(d.caption, CAPTIONS, b.caption),
    captionSize: asInt(d.captionSize, b.captionSize, 50, 200),
    captionColor: asHex(d.captionColor, b.captionColor),
    serif: asBool(d.serif, b.serif),
    tone: asOneOf(d.tone, TONES, b.tone),
    forget: asBool(d.forget, b.forget),
    film: Object.fromEntries(
      FILM.map((k) => [k, asInt(film[k], d.film ? 0 : b.film[k], 0, 100)]),
    ) as Film,
    chat: {
      on: asBool(chat.on, b.chat.on),
      amount: asInt(chat.amount, b.chat.amount, 0, 100),
      size: asInt(chat.size, b.chat.size, 50, 200),
      seed: asInt(chat.seed, b.chat.seed, 1, 9999),
      own: asText(chat.own, '', 2000),
      onlyOwn: asBool(chat.onlyOwn, b.chat.onlyOwn),
    },
    music: {
      from: asOneOf(music.from, ['mood', 'file', 'none'] as const, b.music.from),
      mood: asOneOf(music.mood, MOOD_IDS, b.music.mood),
      seed: asInt(music.seed, b.music.seed, 1, 99999),
      volume: asInt(music.volume, b.music.volume, 0, 150),
      start: asNumber(music.start, 0, 0, 3600),
      projector: asInt(music.projector, b.music.projector, 0, 100),
    },
    file:
      typeof file.id === 'string' && file.id
        ? { id: file.id.slice(0, 80), name: asText(file.name, '音檔', 200) }
        : null,
  };
}
export const tool: DocTool<ReelDoc> = createDocTool<ReelDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize,
});
export const imageIds = (d: ReelDoc): string[] =>
  d.slides.flatMap((s) => (s.image ? [s.image.id] : []));
/** 圖和音檔 */
export const assetIds = (d: ReelDoc): string[] => [...imageIds(d), ...(d.file ? [d.file.id] : [])];

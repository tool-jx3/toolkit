/**
 * 氣氛與短曲：每一種氣氛是一組「速度、調式、和弦進行、伴奏型、鼓、建議的樂器」。
 * 前 19 種與 11 種短曲改寫自かんたんBGMメーカー（MIT，見 UPSTREAM_LICENSE）；〔本站〕是為跑團另外加的，
 * 其中「深海」「霓虹」「夢境」的方向參考 Infinite BGM（MIT）的 dark ambient、synthwave、dream。
 */
import type { BassName, CompName, DrumStyleName } from './patterns';
import type { ScaleName } from './theory';
import type { AccentId, KitId, VoiceId } from './voices';

export const PARTS = ['melody', 'chords', 'pad', 'bass', 'drums', 'accent'] as const;
export type Part = (typeof PARTS)[number];
export type Pitched = Exclude<Part, 'drums' | 'accent'>;
export interface Band {
  melody: VoiceId;
  chords: VoiceId;
  pad: VoiceId;
  bass: VoiceId;
  drums: KitId;
  /** 一開始關掉的聲部 */
  off?: readonly Part[];
}
type Three<T> = readonly [T, T, T];
export interface Mood {
  bpm: number;
  minor?: boolean;
  scale: ScaleName;
  keys: readonly number[];
  /** 三段的和弦進行（A 段、B 段、C 段；沒有 C 就用 B） */
  a: readonly string[];
  b: readonly string[];
  c?: readonly string[];
  /** 旋律：密度、副歌的密度、中心音高、跳進的多寡、斷奏的程度 */
  tune: { density: number; chorus: number; center: number; leap: number; gate: number };
  comp?: { keys?: Three<CompName>; strum?: Three<CompName>; sustain?: Three<CompName> };
  bass: Three<BassName>;
  drums: DrumStyleName;
  swing?: number;
  swing16?: boolean;
  /** 幾小節換一個和弦（預設 1） */
  slow?: number;
  chromatic?: boolean;
  endings?: readonly string[];
  last?: string;
  lead?: string;
  reverb: readonly [seconds: number, amount: number];
  lofi?: boolean;
  stiff?: boolean;
  band: Band;
  accents: readonly AccentId[];
}
const tune = (density: number, chorus: number, center: number, leap: number, gate: number) => ({
  density,
  chorus,
  center,
  leap,
  gate,
});
const band = (
  melody: VoiceId,
  chords: VoiceId,
  pad: VoiceId,
  bass: VoiceId,
  drums: KitId,
  ...off: Part[]
): Band => ({ melody, chords, pad, bass, drums, off });
const OOMPAH: Three<CompName> = ['offbeat', 'oompah', 'oompah'];
const STRUM: Three<CompName> = ['strumSlow', 'strum8', 'strum8'];

export const MOODS = {
  bright: {
    bpm: 128,
    scale: 'major',
    keys: [0, 2, 5, 7, 9],
    a: ['I V vi IV', 'I vi IV V', 'I IV V IV', 'I V IV V', 'I iii IV V'],
    b: ['IV V iii vi', 'vi IV I V', 'IV V I vi', 'ii V I vi', 'IV I V vi'],
    c: ['vi IV ii V', 'IV iv I V'],
    tune: tune(0.55, 0.65, 74, 0.25, 0.85),
    comp: {
      keys: ['sustain', 'push', 'eighths'],
      strum: ['strumSlow', 'strum8', 'strum16'],
    },
    bass: ['whole', 'pop', 'eighths'],
    drums: 'pop',
    reverb: [1.6, 0.16],
    band: band('lead', 'piano', 'strings', 'eBass', 'standard', 'pad', 'accent'),
    accents: ['sparkle', 'pop', 'wind'],
  },
  fresh: {
    bpm: 116,
    scale: 'major',
    keys: [0, 2, 4, 7, 9],
    a: ['I IV vi V', 'IM7 IVM7 iii7 vi7', 'I II IV I', 'I V vi IV'],
    b: ['IV V iii vi', 'ii7 V7 IM7 IVM7', 'IV I V vi'],
    c: ['vi7 ii7 V I', 'IVM7 V7 iii7 vi7'],
    tune: tune(0.5, 0.6, 74, 0.25, 0.85),
    comp: { keys: ['sustain', 'arpUp', 'push'], strum: STRUM },
    bass: ['whole', 'rootFifth', 'pop'],
    drums: 'pop',
    reverb: [1.8, 0.18],
    band: band('flute', 'guitar', 'strings', 'eBass', 'light', 'pad', 'accent'),
    accents: ['birds', 'sparkle', 'chimes'],
  },
  relaxed: {
    bpm: 100,
    scale: 'majorPenta',
    keys: [0, 2, 5, 7],
    swing: 0.45,
    a: ['I vi IV V', 'I IV I V', 'I iii IV I', 'I vi ii V'],
    b: ['IV V I vi', 'IV I ii V', 'IV iii ii V'],
    tune: tune(0.45, 0.55, 72, 0.3, 0.8),
    comp: { keys: ['sustain', 'quarters', 'push'], strum: STRUM },
    bass: ['whole', 'rootFifth', 'pop'],
    drums: 'shuffle',
    reverb: [1.4, 0.14],
    band: band('whistle', 'guitar', 'strings', 'woodBass', 'light', 'pad'),
    accents: ['birds', 'cuckoo', 'pop'],
  },
  healing: {
    bpm: 72,
    scale: 'majorPenta',
    keys: [0, 2, 5, 7, 9],
    a: ['IM7 IVM7 IM7 IVM7', 'IVM7 iii7 ii7 IM7', 'IM7 iii7 IVM7 V'],
    b: ['IVM7 V iii7 vi7', 'ii7 iii7 IVM7 V', 'vi7 IVM7 IM7 V'],
    tune: tune(0.3, 0.38, 74, 0.3, 1),
    comp: {
      keys: ['arpSlow', 'arpWave', 'arpWave'],
      strum: ['strumSlow', 'strumSlow', 'strumSlow'],
    },
    bass: ['whole', 'whole', 'half'],
    drums: 'calm',
    reverb: [3, 0.3],
    band: band('musicBox', 'piano', 'pad', 'woodBass', 'light', 'drums', 'accent'),
    accents: ['chimes', 'birds'],
  },
  sad: {
    bpm: 80,
    scale: 'major',
    keys: [0, 2, 5, 7, 9],
    a: ['vi IV I V', 'IV V iii vi', 'I V vi iii IV I IV V', 'vi ii V I'],
    b: ['IV V iii vi', 'IV V I vi', 'ii V I IV', 'IV V vi I'],
    tune: tune(0.4, 0.5, 74, 0.25, 0.95),
    comp: {
      keys: ['arpBallad', 'arpBallad', 'arpBallad'],
      strum: ['strumSlow', 'strumSlow', 'strum8'],
    },
    bass: ['whole', 'ballad', 'ballad'],
    drums: 'ballad',
    reverb: [2.4, 0.24],
    band: band('flute', 'piano', 'strings', 'eBass', 'standard', 'accent'),
    accents: ['chimes'],
  },
  epic: {
    bpm: 112,
    minor: true,
    scale: 'minor',
    keys: [2, 4, 7, 9, 0],
    a: ['i bVI bIII bVII', 'i bVII bVI bVII', 'i iv bVI V'],
    b: ['bVI bVII i i', 'iv bVI bVII i', 'bVI bIII bVII i'],
    c: ['bVI bVII bIII bVI', 'iv i bVII bIII'],
    tune: tune(0.45, 0.5, 72, 0.3, 0.92),
    comp: { keys: ['sustain', 'stabs', 'eighths'], sustain: ['sustain', 'quarters', 'eighths'] },
    bass: ['whole', 'eighths', 'eighths'],
    drums: 'epic',
    endings: ['bVI bVII', 'iv V', 'bVI V'],
    reverb: [2.6, 0.24],
    band: band('brass', 'strings', 'choir', 'strings', 'orchestral', 'accent'),
    accents: ['wind'],
  },
  battle: {
    bpm: 156,
    minor: true,
    scale: 'minor',
    keys: [4, 9, 2, 7, 0],
    a: ['i bVI bVII i', 'i i bVI bVII', 'i bVII bVI V'],
    b: ['bVI bVII i i', 'iv V i i', 'bII i bVII i'],
    c: ['bVI bVI bVII bVII', 'iv iv V V'],
    tune: tune(0.65, 0.72, 74, 0.3, 0.8),
    comp: { keys: ['sustain', 'stabs', 'arpFast'], sustain: ['sustain', 'stabs', 'eighths'] },
    bass: ['eighths', 'gallop', 'drive'],
    drums: 'battle',
    endings: ['bVI bVII', 'iv V'],
    reverb: [1.4, 0.14],
    band: band('lead', 'brass', 'strings', 'synthBass', 'standard', 'accent'),
    accents: ['wind', 'thunder'],
  },
  mystery: {
    bpm: 92,
    minor: true,
    scale: 'dorian',
    keys: [2, 4, 9, 7],
    a: ['i IV i IV', 'i bVII bVI bVII', 'i7 iv7 i7 bVIM7'],
    b: ['bVIM7 bVII i i', 'iv7 bVII i i', 'bVI bVII iv i'],
    tune: tune(0.38, 0.45, 74, 0.35, 0.95),
    comp: { keys: ['arpUp', 'arpUp', 'arpFast'], sustain: ['sustain', 'sustain', 'half'] },
    bass: ['whole', 'half', 'rootFifth'],
    drums: 'ballad',
    endings: ['iv bVII', 'bVI bVII'],
    lead: 'bVII',
    reverb: [2.8, 0.3],
    band: band('bell', 'harp', 'pad', 'subBass', 'light', 'accent'),
    accents: ['chimes', 'sparkle'],
  },
  horror: {
    bpm: 66,
    minor: true,
    scale: 'harmonicMinor',
    keys: [2, 4, 7, 9],
    slow: 2,
    a: ['i bII i bII', 'i iv i bvi', 'i i bII i'],
    b: ['io7 io7 i i', 'bvi bII i V', 'iv io7 i V'],
    tune: tune(0.25, 0.3, 76, 0.4, 1),
    comp: { keys: ['sustain', 'arpSlow', 'arpSlow'] },
    bass: ['whole', 'whole', 'half'],
    drums: 'horror',
    endings: ['bII V', 'iv V'],
    reverb: [3.5, 0.35],
    band: band('musicBox', 'pad', 'choir', 'subBass', 'orchestral', 'accent'),
    accents: ['ghost'],
  },
  comical: {
    bpm: 118,
    scale: 'major',
    keys: [0, 5, 7, 10],
    swing: 0.3,
    a: ['I V I V', 'I IV V I', 'I vi ii V', 'I I7 IV iv'],
    b: ['IV I V I', 'ii V I I', 'IV iv I V'],
    tune: tune(0.6, 0.65, 72, 0.45, 0.5),
    comp: { keys: OOMPAH, strum: STRUM, sustain: ['sustain', 'oompah', 'oompah'] },
    bass: ['oompah', 'oompah', 'oompah'],
    drums: 'oompah',
    reverb: [1.2, 0.12],
    band: band('marimba', 'piano', 'strings', 'tuba', 'light', 'pad'),
    accents: ['spring', 'slide', 'pop', 'whistleFx'],
  },
  retro: {
    bpm: 140,
    scale: 'major',
    keys: [0, 2, 7, 9, 5],
    a: ['I vi IV V', 'I bVII IV I', 'vi IV V I', 'I IV vi V'],
    b: ['IV V iii vi', 'ii V I I', 'IV V vi I'],
    tune: tune(0.6, 0.68, 76, 0.3, 0.85),
    comp: { keys: ['arpFast', 'arpFast', 'arpFast'] },
    bass: ['chip', 'chip', 'octave'],
    drums: 'chip',
    reverb: [0.8, 0.05],
    stiff: true,
    band: band('square', 'pulse', 'organ', 'triangle', 'chip', 'pad', 'accent'),
    accents: ['blip'],
  },
  lofi: {
    bpm: 80,
    scale: 'majorPenta',
    keys: [0, 2, 5, 7, 9, 3],
    swing: 0.5,
    swing16: true,
    a: ['ii7 V7 IM7 vi7', 'IVM7 iii7 ii7 IM7', 'IM7 vi7 ii7 V7', 'IVM7 V7 iii7 vi7'],
    b: ['vi7 ii7 V7 IM7', 'IVM7 iv7 iii7 vi7', 'ii7 iii7 IVM7 V7'],
    tune: tune(0.35, 0.42, 74, 0.3, 0.9),
    comp: {
      keys: ['lazy', 'lazy', 'charleston'],
      strum: ['strumSlow', 'strumSlow', 'strum8'],
    },
    bass: ['whole', 'lofi', 'walking'],
    drums: 'boombap',
    chromatic: true,
    reverb: [1.8, 0.2],
    lofi: true,
    band: band('flute', 'ePiano', 'pad', 'woodBass', 'lofi', 'pad', 'accent'),
    accents: ['chimes', 'birds'],
  },
  wafu: {
    bpm: 96,
    minor: true,
    scale: 'inScale',
    keys: [2, 4, 9, 7],
    a: ['i bVI bVII i', 'i iv bVII i', 'i bVI iv i'],
    b: ['bVI bVII i i', 'iv bVII i i', 'bVI iv bVII i'],
    tune: tune(0.45, 0.55, 74, 0.3, 0.92),
    comp: { keys: ['arpSlow', 'arpWave', 'arpWave'] },
    bass: ['wafu', 'wafu', 'rootFifth'],
    drums: 'taiko',
    endings: ['iv bVII', 'bVI bVII'],
    lead: 'bVII',
    reverb: [2.2, 0.22],
    band: band('shakuhachi', 'koto', 'strings', 'woodBass', 'taiko', 'pad', 'accent'),
    accents: ['clappers'],
  },
  dance: {
    bpm: 126,
    minor: true,
    scale: 'minor',
    keys: [9, 2, 4, 7],
    a: ['i bVI bIII bVII', 'i bVII bVI bVII', 'i iv bVI bVII'],
    b: ['bVI bVII i i', 'iv bVI bVII i', 'bVI bIII bVII bVII'],
    tune: tune(0.55, 0.6, 74, 0.25, 0.75),
    comp: { keys: ['offbeat', 'offbeat', 'arpFast'], sustain: ['sustain', 'offbeat', 'offbeat'] },
    bass: ['offbeat', 'offbeat', 'octave'],
    drums: 'four',
    endings: ['bVI bVII'],
    lead: 'bVII',
    reverb: [1.8, 0.18],
    band: band('lead', 'pad', 'pad', 'synthBass', 'electro', 'pad', 'accent'),
    accents: ['wind', 'sparkle'],
  },
  jazz: {
    bpm: 132,
    scale: 'major',
    keys: [0, 5, 10, 3, 7],
    swing: 0.8,
    a: [
      'IM7 vi7 ii7 V7',
      'ii7 V7 IM7 IM7',
      'IM7 VI7 ii7 V7',
      'iii7 VI7 ii7 V7',
      'IM7 IV7 iii7 VI7',
    ],
    b: ['IVM7 iv7 iii7 VI7', 'ii7 V7 iii7 VI7', 'vi7 II7 ii7 V7', 'IVM7 IVM7 iii7 VI7'],
    c: ['ii7 V7 IM7 VI7', 'IVM7 iv7 IM7 V7'],
    tune: tune(0.5, 0.58, 72, 0.35, 0.8),
    comp: {
      keys: ['charleston', 'charleston', 'stabs'],
      strum: ['strumSlow', 'quarters', 'quarters'],
      sustain: ['sustain', 'half', 'half'],
    },
    bass: ['half', 'walking', 'walking'],
    drums: 'jazz',
    chromatic: true,
    endings: ['ii7 V7', 'IVM7 V7'],
    last: 'IM9',
    reverb: [1.8, 0.18],
    band: band('sax', 'piano', 'strings', 'woodBass', 'brush', 'pad', 'accent'),
    accents: ['sparkle', 'pop'],
  },
  christmas: {
    bpm: 138,
    scale: 'major',
    keys: [0, 2, 5, 7, 10],
    swing: 0.35,
    a: ['I vi ii V', 'I IV I V', 'I I7 IV iv', 'I iii IV V', 'I VI7 ii V'],
    b: ['IV V iii vi', 'IV iv I VI7', 'ii V I I', 'IV I ii V'],
    c: ['vi II7 ii V', 'IV iv iii VI7'],
    tune: tune(0.55, 0.6, 74, 0.3, 0.82),
    comp: {
      keys: ['sustain', 'quarters', 'push'],
      strum: STRUM,
      sustain: ['sustain', 'half', 'quarters'],
    },
    bass: ['half', 'steady', 'walking'],
    drums: 'sleigh',
    reverb: [2.2, 0.22],
    band: band('celesta', 'piano', 'strings', 'woodBass', 'sleigh', 'accent'),
    accents: ['jingle', 'sparkle'],
  },
  celtic: {
    bpm: 112,
    scale: 'mixolydian',
    keys: [2, 7, 9, 0],
    a: ['I bVII I bVII', 'I IV I V', 'I bVII IV I', 'I V vi IV'],
    b: ['IV I bVII I', 'vi IV I V', 'IV V I I', 'vi bVII I I'],
    c: ['ii IV I V', 'vi bVII IV I'],
    tune: tune(0.65, 0.7, 74, 0.3, 0.85),
    comp: {
      keys: ['sustain', 'quarters', 'eighths'],
      strum: STRUM,
      sustain: ['sustain', 'half', 'quarters'],
    },
    bass: ['whole', 'rootFifth', 'steady'],
    drums: 'celtic',
    endings: ['IV V', 'bVII IV'],
    reverb: [2, 0.2],
    band: band('tinWhistle', 'guitar', 'accordion', 'woodBass', 'folk', 'bass', 'accent'),
    accents: ['birds', 'cuckoo'],
  },
  halloween: {
    bpm: 112,
    minor: true,
    scale: 'harmonicMinor',
    keys: [2, 4, 7, 9],
    a: ['i iv V i', 'i bVI V i', 'i i iv V', 'i bII i V'],
    b: ['iv i V i', 'bVI bII V V', 'iv V i i'],
    c: ['bVI iv V V', 'iv iv bII V'],
    tune: tune(0.55, 0.6, 72, 0.45, 0.6),
    comp: { keys: OOMPAH, strum: STRUM, sustain: ['sustain', 'oompah', 'oompah'] },
    bass: ['oompah', 'oompah', 'oompah'],
    drums: 'oompah',
    endings: ['iv V', 'bVI V', 'bII V'],
    reverb: [2.4, 0.24],
    band: band('theremin', 'pizzicato', 'organ', 'tuba', 'light', 'pad'),
    accents: ['ghost', 'spring', 'pop'],
  },
  andes: {
    bpm: 116,
    minor: true,
    scale: 'minorPenta',
    keys: [9, 4, 2, 7],
    a: ['i bIII bVII i', 'i bVII bIII bVII', 'i iv bVII bIII', 'bIII bVII i i'],
    b: ['bIII bVII i V', 'iv i V i', 'bVI bIII bVII i'],
    c: ['bVI bVII bIII bIII', 'iv bVII bIII V'],
    tune: tune(0.55, 0.62, 74, 0.3, 0.9),
    comp: {
      keys: ['arpUp', 'arpWave', 'arpFast'],
      strum: ['strumSlow', 'strum16', 'strum16'],
      sustain: ['sustain', 'half', 'half'],
    },
    bass: ['rootFifth', 'huayno', 'huayno'],
    drums: 'andes',
    endings: ['iv V', 'bVI bVII'],
    reverb: [2.4, 0.24],
    band: band('quena', 'charango', 'strings', 'woodBass', 'folk', 'pad', 'accent'),
    accents: ['birds'],
  },
  /* 〔本站〕跑團常用的場面 */
  detective: {
    bpm: 98,
    minor: true,
    scale: 'dorian',
    keys: [0, 2, 5, 7],
    swing: 0.4,
    a: ['i7 IV7 i7 IV7', 'i7 bVIM7 iv7 V7', 'i i7 iv7 bVII7'],
    b: ['iv7 bVII7 bIIIM7 bVIM7', 'bVIM7 V7 i7 i7', 'iv7 i7 bVI V7'],
    tune: tune(0.4, 0.48, 71, 0.35, 0.7),
    comp: {
      keys: ['charleston', 'tick', 'lazy'],
      strum: ['strumSlow', 'tick', 'tick'],
      sustain: ['sustain', 'half', 'half'],
    },
    bass: ['half', 'sneak', 'walking'],
    drums: 'ticking',
    chromatic: true,
    endings: ['iv7 V7', 'bVI V7'],
    last: 'i7',
    reverb: [1.6, 0.18],
    band: band('vibraphone', 'pizzicato', 'strings', 'woodBass', 'brush', 'pad', 'accent'),
    accents: ['clock', 'chimes'],
  },
  ritual: {
    bpm: 84,
    minor: true,
    scale: 'phrygian',
    keys: [2, 4, 0],
    slow: 2,
    a: ['i bII i i', 'i bII bVII i', 'i5 i5 bII i5'],
    b: ['bVI bII i i', 'bVII bVI bII i', 'iv bII i i'],
    tune: tune(0.32, 0.4, 67, 0.2, 1),
    comp: { keys: ['sustain', 'arpSlow', 'half'], sustain: ['sustain', 'sustain', 'half'] },
    bass: ['whole', 'heartbeat', 'half'],
    drums: 'ritual',
    endings: ['bII bII', 'bVII bII'],
    lead: 'bII',
    reverb: [3.6, 0.34],
    band: band('choir', 'organ', 'choir', 'subBass', 'taiko', 'accent'),
    accents: ['gong', 'ghost'],
  },
  abyss: {
    bpm: 58,
    minor: true,
    scale: 'phrygian',
    keys: [0, 2, 4],
    slow: 2,
    a: ['i5 i5 bII bII', 'i io7 i bvi', 'i5 bII io7 i5'],
    b: ['io7 bII i i', 'bvi io7 bII i5'],
    tune: tune(0.12, 0.2, 79, 0.5, 1),
    comp: { keys: ['sustain', 'sustain', 'arpSlow'] },
    bass: ['whole', 'whole', 'whole'],
    drums: 'horror',
    endings: ['bII io7'],
    last: 'i5',
    lead: 'bII',
    reverb: [4.6, 0.42],
    band: band('bell', 'pad', 'choir', 'subBass', 'orchestral', 'drums'),
    accents: ['bubble', 'ghost', 'gong'],
  },
  chase: {
    bpm: 168,
    minor: true,
    scale: 'minor',
    keys: [4, 9, 2],
    a: ['i i bVI bVII', 'i i iv V', 'i bII i bII'],
    b: ['iv iv i i', 'bVI bVII i V', 'bII bII V V'],
    tune: tune(0.5, 0.62, 72, 0.3, 0.6),
    comp: { keys: ['tick', 'gate', 'eighths'], sustain: ['quarters', 'gate', 'eighths'] },
    bass: ['eighths', 'drive', 'gallop'],
    drums: 'battle',
    endings: ['iv V', 'bII V'],
    reverb: [1.2, 0.12],
    band: band('strings', 'pizzicato', 'strings', 'synthBass', 'orchestral', 'pad', 'accent'),
    accents: ['wind'],
  },
  neon: {
    bpm: 104,
    minor: true,
    scale: 'minor',
    keys: [9, 4, 6, 2],
    a: ['i bVI bIII bVII', 'i bVII bVI bVI', 'bVI bVII i i'],
    b: ['bVI bIII bVII i', 'iv bVI bVII bVII'],
    tune: tune(0.4, 0.5, 76, 0.3, 0.9),
    comp: { keys: ['arpFast', 'arpFast', 'arpFast'], sustain: ['sustain', 'sustain', 'half'] },
    bass: ['eighths', 'octave', 'octave'],
    drums: 'four',
    endings: ['bVI bVII'],
    lead: 'bVII',
    reverb: [2.4, 0.24],
    stiff: true,
    band: band('lead', 'pulse', 'pad', 'synthBass', 'electro', 'accent'),
    accents: ['wind', 'blip'],
  },
  magical: {
    bpm: 152,
    scale: 'lydian',
    keys: [0, 2, 5, 7],
    a: ['I II iii vi', 'IV V iii vi', 'I III IV V', 'IM7 V vi IV'],
    b: ['IV V iii vi', 'IV V I III', 'ii V iii VI'],
    c: ['bVI bVII I I', 'vi IV ii V'],
    tune: tune(0.6, 0.7, 77, 0.35, 0.85),
    comp: {
      keys: ['arpUp', 'eighths', 'eighths'],
      strum: ['strumSlow', 'strum8', 'strum16'],
      sustain: ['sustain', 'half', 'quarters'],
    },
    bass: ['whole', 'eighths', 'octave'],
    drums: 'pop',
    endings: ['bVI bVII', 'IV V'],
    reverb: [2.2, 0.22],
    band: band('celesta', 'harp', 'strings', 'eBass', 'standard'),
    accents: ['sparkle', 'chimes'],
  },
  chapel: {
    bpm: 70,
    scale: 'major',
    keys: [0, 2, 5, 7],
    a: ['I IV I V', 'I V vi iii IV I IV V', 'I vi IV V'],
    b: ['vi iii IV I', 'IV I ii V', 'ii V iii vi'],
    tune: tune(0.3, 0.38, 72, 0.2, 1),
    comp: { keys: ['sustain', 'half', 'quarters'], sustain: ['sustain', 'half', 'half'] },
    bass: ['whole', 'half', 'half'],
    drums: 'calm',
    endings: ['IV iv', 'IV V'],
    reverb: [4.2, 0.38],
    band: band('organ', 'organ', 'choir', 'organ', 'orchestral', 'drums', 'accent'),
    accents: ['gong', 'chimes'],
  },
  dream: {
    bpm: 64,
    scale: 'lydian',
    keys: [0, 3, 5, 7],
    slow: 2,
    a: ['IM7 II IM7 II', 'IM9 IVM7 IM9 IVM7', 'IM7 iii7 IVM7 II'],
    b: ['vi7 II IM7 IM7', 'IVM7 iii7 vi7 II'],
    tune: tune(0.24, 0.32, 78, 0.4, 1),
    comp: { keys: ['arpSlow', 'arpWave', 'arpWave'] },
    bass: ['whole', 'whole', 'half'],
    drums: 'calm',
    endings: ['IVM7 II'],
    last: 'IM9',
    reverb: [4, 0.4],
    band: band('celesta', 'harp', 'pad', 'subBass', 'light', 'drums', 'accent'),
    accents: ['chimes', 'bubble', 'sparkle'],
  },
} as const satisfies Record<string, Mood>;
export type MoodId = keyof typeof MOODS;
export const MOOD_IDS = Object.keys(MOODS) as MoodId[];
export const moodOf = (id: MoodId): Mood => MOODS[id];

export type BuildStyle = 'rise' | 'gentle' | 'sad' | 'tiptoe' | 'tension';
export interface Jingle {
  bpm: number;
  minor?: boolean;
  /** 要拉長時，前面那一段怎麼鋪陳 */
  build: BuildStyle;
  band: Band;
  accents: readonly AccentId[];
  accentDown?: boolean;
  stiff?: boolean;
}
export const JINGLES = {
  fanfare: {
    bpm: 140,
    build: 'rise',
    band: band('brass', 'brass', 'strings', 'tuba', 'orchestral', 'accent'),
    accents: ['sparkle'],
  },
  clear: {
    bpm: 132,
    build: 'rise',
    band: band('bell', 'piano', 'pad', 'woodBass', 'light', 'pad', 'bass', 'accent'),
    accents: ['sparkle'],
  },
  levelUp: {
    bpm: 150,
    build: 'rise',
    band: band('square', 'pulse', 'organ', 'triangle', 'chip', 'pad', 'accent'),
    accents: ['blip'],
    stiff: true,
  },
  discover: {
    bpm: 112,
    build: 'gentle',
    band: band('musicBox', 'harp', 'pad', 'woodBass', 'light', 'bass', 'drums', 'accent'),
    accents: ['sparkle', 'chimes'],
  },
  chime: {
    bpm: 120,
    build: 'gentle',
    band: band('bell', 'piano', 'pad', 'woodBass', 'light', 'chords', 'bass', 'drums', 'accent'),
    accents: ['chimes', 'sparkle'],
  },
  logo: {
    bpm: 96,
    build: 'rise',
    band: band('bell', 'brass', 'strings', 'strings', 'orchestral', 'accent'),
    accents: ['wind', 'sparkle'],
  },
  transition: {
    bpm: 132,
    build: 'rise',
    band: band('lead', 'piano', 'strings', 'eBass', 'standard', 'pad', 'accent'),
    accents: ['wind'],
  },
  fail: {
    bpm: 72,
    minor: true,
    build: 'sad',
    band: band('piano', 'piano', 'strings', 'strings', 'orchestral', 'chords', 'accent'),
    accents: ['slide'],
    accentDown: true,
  },
  oops: {
    bpm: 100,
    build: 'tiptoe',
    band: band('brass', 'piano', 'strings', 'tuba', 'light', 'chords', 'pad', 'drums'),
    accents: ['spring', 'slide'],
    accentDown: true,
  },
  shock: {
    bpm: 90,
    minor: true,
    build: 'tension',
    band: band('strings', 'brass', 'choir', 'strings', 'orchestral', 'pad', 'accent'),
    accents: ['wind', 'ghost'],
  },
  radio: {
    bpm: 120,
    build: 'rise',
    band: band('choir', 'ePiano', 'strings', 'eBass', 'standard'),
    accents: ['sparkle', 'wind'],
  },
  /* 〔本站〕跑團常用的短曲 */
  critical: {
    bpm: 160,
    build: 'rise',
    band: band('lead', 'brass', 'strings', 'eBass', 'standard'),
    accents: ['sparkle'],
  },
  madness: {
    bpm: 84,
    minor: true,
    build: 'tension',
    band: band('musicBox', 'strings', 'choir', 'subBass', 'orchestral'),
    accents: ['ghost', 'gong'],
    accentDown: true,
  },
  reveal: {
    bpm: 120,
    build: 'tension',
    band: band('brass', 'strings', 'strings', 'tuba', 'orchestral', 'accent'),
    accents: ['wind'],
  },
  transform: {
    bpm: 150,
    build: 'gentle',
    band: band('celesta', 'harp', 'strings', 'eBass', 'standard'),
    accents: ['sparkle', 'chimes'],
  },
  rest: {
    bpm: 84,
    build: 'gentle',
    band: band('musicBox', 'harp', 'pad', 'woodBass', 'light', 'drums', 'accent'),
    accents: ['chimes'],
  },
} as const satisfies Record<string, Jingle>;
export type JingleId = keyof typeof JINGLES;
export const JINGLE_IDS = Object.keys(JINGLES) as JingleId[];
export const jingleOf = (id: JingleId): Jingle => JINGLES[id];

/** 一次換掉全部聲部的樂器 */
export const BANDS = {
  pop: band('lead', 'piano', 'strings', 'eBass', 'standard'),
  rock: band('eGuitar', 'eGuitar', 'organ', 'eBass', 'standard'),
  acoustic: band('flute', 'guitar', 'strings', 'woodBass', 'light'),
  orchestra: band('strings', 'harp', 'choir', 'strings', 'orchestral'),
  retro: band('square', 'pulse', 'organ', 'triangle', 'chip'),
  cute: band('musicBox', 'marimba', 'pad', 'woodBass', 'light'),
  koto: band('shakuhachi', 'koto', 'strings', 'woodBass', 'taiko'),
  shamisen: band('shamisen', 'koto', 'strings', 'woodBass', 'taiko'),
  electro: band('lead', 'pad', 'pad', 'synthBass', 'electro'),
  jazz: band('sax', 'piano', 'strings', 'woodBass', 'brush'),
  lofi: band('flute', 'ePiano', 'pad', 'woodBass', 'lofi'),
  christmas: band('celesta', 'piano', 'strings', 'woodBass', 'sleigh'),
  celtic: band('tinWhistle', 'guitar', 'accordion', 'woodBass', 'folk'),
  halloween: band('theremin', 'pizzicato', 'organ', 'tuba', 'light'),
  andes: band('quena', 'charango', 'strings', 'woodBass', 'folk'),
  church: band('organ', 'organ', 'choir', 'organ', 'orchestral'),
  baroque: band('fiddle', 'harpsichord', 'strings', 'strings', 'orchestral'),
} as const satisfies Record<string, Band>;
export type BandId = keyof typeof BANDS;
export const BAND_IDS = Object.keys(BANDS) as BandId[];

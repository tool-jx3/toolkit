/**
 * 樂器的清單與音色參數（資料；算波形在 synth.ts）。樂器的種類照かんたんBGMメーカー（MIT，見 UPSTREAM_LICENSE），
 * 音色是本站自己調的：四種做法——疊泛音的波形、撥弦（Karplus–Strong）、調頻、打擊的共鳴。
 */
export type Family = 'keys' | 'strum' | 'sustain';
export type Tone =
  | {
      kind: 'wave';
      /** 每個泛音的音量（第 1 個開始） */
      harmonics: readonly number[] | 'saw' | 'square' | 'pulse' | 'steps';
      /** 起音秒數、衰減的時間常數、延長的音量（0＝一直衰減到沒有）、收尾秒數 */
      env: readonly [attack: number, decay: number, hold: number, release: number];
      /** 疊幾條、各差幾音分 */
      layers?: readonly number[];
      /** 低通：開頭、之後（基頻的倍數）、變化的時間常數 */
      cut?: readonly [number, number, number];
      vibrato?: readonly [cents: number, hz: number];
      breath?: number;
      drive?: number;
      /** 起音時從低一點滑上來（音分） */
      scoop?: number;
    }
  | { kind: 'pluck'; bright: number; ring: number; bend?: number; drive?: number; body?: number }
  | {
      kind: 'fm';
      ratio: number;
      index: number;
      hold: number;
      fall: number;
      decay: number;
      tine?: number;
    }
  /** [倍率, 音量, 衰減的時間常數] */
  | { kind: 'modes'; parts: readonly (readonly [number, number, number])[]; click?: number };
export interface Voice {
  family: Family;
  roles: readonly ('melody' | 'chords' | 'pad' | 'bass')[];
  /** GM 音色編號（0 起算；MIDI 用） */
  gm: number;
  /** 整個移高幾個半音 */
  shift?: number;
  tone: Tone;
}
const wave = (o: Omit<Extract<Tone, { kind: 'wave' }>, 'kind'>): Tone => ({ kind: 'wave', ...o });
const PIANO = [1, 0.55, 0.32, 0.22, 0.16, 0.1, 0.07, 0.05, 0.035, 0.025, 0.02];
const AIR = [1, 0.18, 0.08, 0.03];
const v = (family: Family, roles: Voice['roles'], gm: number, tone: Tone, shift = 0): Voice => ({
  family,
  roles,
  gm,
  tone,
  shift,
});
const TUNE = ['melody'] as const;
const PLAY = ['melody', 'chords'] as const;
const FULL = ['melody', 'chords', 'pad'] as const;
const ALL = ['melody', 'chords', 'pad', 'bass'] as const;
const LOW = ['bass'] as const;

export const VOICES = {
  piano: v(
    'keys',
    ['melody', 'chords', 'bass'],
    0,
    wave({ harmonics: PIANO, env: [0.002, 0.9, 0, 0.22], layers: [0, 4], cut: [11, 3, 0.35] }),
  ),
  ePiano: v('keys', PLAY, 4, {
    kind: 'fm',
    ratio: 1,
    index: 1.7,
    hold: 0.2,
    fall: 0.3,
    decay: 1.4,
    tine: 0.15,
  }),
  musicBox: v(
    'keys',
    PLAY,
    10,
    {
      kind: 'modes',
      parts: [
        [1, 1, 1.1],
        [2, 0.28, 0.25],
        [5.04, 0.14, 0.05],
      ],
    },
    12,
  ),
  bell: v(
    'keys',
    PLAY,
    14,
    { kind: 'fm', ratio: 3.5, index: 2.2, hold: 0, fall: 0.25, decay: 1.3 },
    12,
  ),
  marimba: v('keys', PLAY, 12, {
    kind: 'modes',
    parts: [
      [1, 1, 0.32],
      [3.98, 0.3, 0.07],
      [9.9, 0.1, 0.025],
    ],
    click: 0.12,
  }),
  vibraphone: v('keys', PLAY, 11, {
    kind: 'modes',
    parts: [
      [1, 1, 1.5],
      [4, 0.22, 0.5],
      [10, 0.05, 0.08],
    ],
  }),
  celesta: v(
    'keys',
    PLAY,
    8,
    {
      kind: 'modes',
      parts: [
        [1, 1, 0.7],
        [3.01, 0.16, 0.18],
        [4.1, 0.2, 0.12],
      ],
      click: 0.04,
    },
    12,
  ),
  harpsichord: v('keys', PLAY, 6, { kind: 'pluck', bright: 0.95, ring: 2.2, body: 9 }),
  harp: v('keys', PLAY, 46, { kind: 'pluck', bright: 0.4, ring: 3.2, body: 6 }),
  koto: v('keys', PLAY, 107, { kind: 'pluck', bright: 0.75, ring: 2.2, bend: 1.012, body: 8 }),
  shamisen: v('keys', PLAY, 106, { kind: 'pluck', bright: 0.9, ring: 0.7, bend: 1.02, body: 7 }),
  pizzicato: v('keys', ['melody', 'chords', 'bass'], 45, {
    kind: 'pluck',
    bright: 0.35,
    ring: 0.35,
    body: 5,
  }),
  guitar: v('strum', PLAY, 24, { kind: 'pluck', bright: 0.55, ring: 2.4, body: 6 }),
  charango: v('strum', PLAY, 105, { kind: 'pluck', bright: 0.8, ring: 1.1, body: 8 }, 12),
  eGuitar: v('strum', PLAY, 29, { kind: 'pluck', bright: 0.8, ring: 3.5, drive: 7, body: 5 }),
  flute: v(
    'sustain',
    TUNE,
    73,
    wave({ harmonics: AIR, env: [0.05, 0.1, 0.9, 0.12], breath: 0.05, vibrato: [10, 5.2] }),
  ),
  whistle: v(
    'sustain',
    TUNE,
    78,
    wave({
      harmonics: [1, 0.03],
      env: [0.04, 0.1, 0.9, 0.1],
      breath: 0.03,
      vibrato: [14, 5.8],
      scoop: -60,
    }),
    12,
  ),
  shakuhachi: v(
    'sustain',
    TUNE,
    77,
    wave({
      harmonics: [1, 0.3, 0.2, 0.06, 0.03],
      env: [0.07, 0.15, 0.85, 0.16],
      breath: 0.16,
      vibrato: [18, 4.6],
      scoop: -120,
    }),
  ),
  tinWhistle: v(
    'sustain',
    TUNE,
    72,
    wave({
      harmonics: [1, 0.35, 0.1, 0.03],
      env: [0.02, 0.1, 0.9, 0.06],
      breath: 0.04,
      vibrato: [6, 5.5],
    }),
    12,
  ),
  quena: v(
    'sustain',
    TUNE,
    75,
    wave({
      harmonics: [1, 0.22, 0.24, 0.06, 0.04],
      env: [0.04, 0.12, 0.88, 0.12],
      breath: 0.1,
      vibrato: [14, 5.4],
    }),
  ),
  panFlute: v(
    'sustain',
    TUNE,
    75,
    wave({
      harmonics: [1, 0.05, 0.16, 0.02],
      env: [0.03, 0.25, 0.65, 0.1],
      breath: 0.14,
      vibrato: [5, 5],
    }),
  ),
  sax: v(
    'sustain',
    TUNE,
    65,
    wave({
      harmonics: [0.8, 1, 0.7, 0.55, 0.4, 0.3, 0.22, 0.16, 0.12, 0.08],
      env: [0.03, 0.12, 0.8, 0.09],
      cut: [4, 6, 0.08],
      breath: 0.03,
      vibrato: [12, 5.2],
      drive: 1.6,
      scoop: -70,
    }),
  ),
  fiddle: v(
    'sustain',
    TUNE,
    40,
    wave({
      harmonics: 'saw',
      env: [0.04, 0.1, 0.9, 0.08],
      cut: [4, 6, 0.1],
      breath: 0.012,
      vibrato: [11, 5.8],
    }),
  ),
  strings: v(
    'sustain',
    ALL,
    48,
    wave({
      harmonics: 'saw',
      env: [0.09, 0.2, 0.9, 0.28],
      layers: [-9, 0, 8],
      cut: [3.2, 5, 0.2],
      vibrato: [7, 5.3],
    }),
  ),
  brass: v(
    'sustain',
    FULL,
    61,
    wave({
      harmonics: 'saw',
      env: [0.035, 0.12, 0.8, 0.1],
      layers: [-5, 5],
      cut: [2, 7, 0.05],
      vibrato: [5, 5],
    }),
  ),
  choir: v(
    'sustain',
    FULL,
    52,
    wave({
      harmonics: [1, 0.72, 0.5, 0.2, 0.12, 0.1, 0.12, 0.08, 0.03],
      env: [0.12, 0.3, 0.9, 0.35],
      layers: [-11, 0, 10],
      breath: 0.02,
      vibrato: [10, 5],
    }),
  ),
  organ: v(
    'sustain',
    ALL,
    19,
    wave({
      harmonics: [1, 0.8, 0.6, 0.5, 0, 0.32, 0, 0.28],
      env: [0.012, 0.1, 1, 0.09],
      vibrato: [5, 6.3],
    }),
  ),
  accordion: v(
    'sustain',
    FULL,
    21,
    wave({
      harmonics: [1, 0.7, 0.75, 0.4, 0.45, 0.2, 0.22, 0.1, 0.1],
      env: [0.04, 0.1, 0.95, 0.08],
      layers: [-8, 8],
    }),
  ),
  theremin: v(
    'sustain',
    TUNE,
    82,
    wave({
      harmonics: [1, 0.25, 0.1, 0.04],
      env: [0.08, 0.1, 1, 0.14],
      vibrato: [30, 6.2],
      scoop: -200,
    }),
    12,
  ),
  birdsong: v(
    'sustain',
    TUNE,
    123,
    wave({ harmonics: [1, 0.06], env: [0.01, 0.06, 0.55, 0.05], vibrato: [170, 17], scoop: 420 }),
    24,
  ),
  lead: v(
    'sustain',
    TUNE,
    81,
    wave({
      harmonics: 'saw',
      env: [0.008, 0.18, 0.75, 0.1],
      layers: [-7, 7],
      cut: [9, 4, 0.12],
      vibrato: [8, 5.5],
    }),
  ),
  pad: v(
    'sustain',
    ['chords', 'pad'],
    89,
    wave({
      harmonics: 'saw',
      env: [0.3, 0.5, 0.9, 0.7],
      layers: [-12, -4, 5, 12],
      cut: [1.4, 2.6, 0.7],
      vibrato: [4, 4],
    }),
  ),
  square: v('keys', PLAY, 80, wave({ harmonics: 'square', env: [0.002, 0.25, 0.55, 0.03] })),
  pulse: v('keys', PLAY, 80, wave({ harmonics: 'pulse', env: [0.002, 0.14, 0.4, 0.03] })),
  triangle: v(
    'keys',
    ['melody', 'bass'],
    80,
    wave({ harmonics: 'steps', env: [0.002, 1, 1, 0.02] }),
  ),
  eBass: v('keys', LOW, 33, {
    kind: 'pluck',
    bright: 0.42,
    ring: 2.6,
    body: 7,
  }),
  woodBass: v(
    'keys',
    LOW,
    32,
    wave({
      harmonics: [1, 0.6, 0.3, 0.14, 0.08, 0.04],
      env: [0.006, 0.42, 0, 0.09],
      cut: [9, 2.5, 0.09],
    }),
  ),
  synthBass: v(
    'keys',
    LOW,
    38,
    wave({
      harmonics: 'saw',
      env: [0.003, 0.2, 0.7, 0.04],
      layers: [-4, 4],
      cut: [12, 3, 0.09],
      drive: 1.8,
    }),
  ),
  subBass: v(
    'keys',
    LOW,
    39,
    wave({ harmonics: [1, 0.22, 0.06], env: [0.01, 0.6, 0.75, 0.12], drive: 1.4 }),
  ),
  tuba: v(
    'sustain',
    LOW,
    58,
    wave({
      harmonics: [1, 0.85, 0.5, 0.28, 0.15, 0.08, 0.04],
      env: [0.03, 0.12, 0.7, 0.07],
      cut: [3, 5, 0.05],
    }),
  ),
} as const satisfies Record<string, Voice>;
export type VoiceId = keyof typeof VOICES;
export const VOICE_IDS = Object.keys(VOICES) as VoiceId[];
export const voiceOf = (id: VoiceId): Voice => VOICES[id];
export const voicesFor = (part: 'melody' | 'chords' | 'pad' | 'bass'): VoiceId[] =>
  VOICE_IDS.filter((id) => voiceOf(id).roles.includes(part));

export const KIT_IDS = [
  'standard',
  'light',
  'brush',
  'lofi',
  'electro',
  'chip',
  'orchestral',
  'taiko',
  'folk',
  'sleigh',
] as const;
export type KitId = (typeof KIT_IDS)[number];

/** 點綴音 */
export const ACCENT_IDS = [
  'sparkle',
  'chimes',
  'jingle',
  'gong',
  'birds',
  'cuckoo',
  'pop',
  'spring',
  'slide',
  'whistleFx',
  'blip',
  'clappers',
  'clock',
  'bubble',
  'wind',
  'ghost',
  'thunder',
] as const;
export type AccentId = (typeof ACCENT_IDS)[number];

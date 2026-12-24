/**
 * 自動配音：看每一層是什麼動作、什麼顏色、什麼時候開始，排出「哪個錄音、第幾秒、多大聲」。
 * 規則與數值參考 TsubuNova（MIT）。只算數字，不碰聲音檔。
 */
import { isSteady, rgbOf, schedule, type Timed } from '@/core/spellfx';
import type { FxLayer, FxSpell } from '../catalog';
import type { Marks, Mix, Style, Voice } from '../rules';
import { type Clip, loopsOver, secondsOf } from './clips';

/** 一疊：[可以換著用的錄音, 音量, 晚幾秒, 升幾個半音, 左右, 往右掃多少] */
type Part = readonly [
  clips: string,
  gain: number,
  late?: number,
  pitch?: number,
  pan?: number,
  sweep?: number,
];
/** 第一個是打擊、第二個是主體、第三個是細節 */
const STACKS: Record<Voice, readonly Part[]> = {
  thunder: [
    ['clap crack', 1],
    ['thunder', 0.89, 0.039, -1, 0.1],
    ['current', 0.27, 0.02, 2, -0.37, 1],
  ],
  ice: [
    ['fracture splinter', 0.95],
    ['hail shatter', 0.79, 0.055, -2, 0.17],
    ['chip', 0.62, 0.147, 3, -0.47, 1],
  ],
  glass: [
    ['shatter hail', 0.9],
    ['chip', 0.57, 0.06, -4, 0.24],
    ['spark', 0.22, 0.26, 3, -0.32],
  ],
  stone: [
    ['rock hammer', 1],
    ['rubble', 0.88, 0.017, -2, 0.14],
    ['wood', 0.59, 0.113, -3, -0.29],
  ],
  steel: [
    ['blade hammer', 0.88],
    ['anvil', 0.75, 0.021, 0, 0.19],
    ['chip', 0.24, 0.057, 1, -0.3],
  ],
  wood: [
    ['wood', 1],
    ['thud', 0.72, 0.016, 3],
    ['rustle', 0.58, 0.095, -1, 0.23],
  ],
  impact: [
    ['punch thud', 1],
    ['hammer wood', 0.53, 0.018, 1, 0.06],
    ['chip', 0.34, 0.083, -1, -0.38],
  ],
  fireball: [
    ['ignite', 0.92],
    ['blast boom', 1, 0.016, -1],
    ['fire', 0.83, 0.061, 0, 0.09, 0.24],
  ],
  nova: [
    ['flare', 0.93],
    ['rumble', 1, 0.009, 2],
    ['chimes', 0.6, 0.06, 1, 0.21, 0.7],
  ],
  explosion: [
    ['blast boom', 1],
    ['rumble', 0.91, 0.019, -1],
    ['rubble', 0.75, 0.091, 1, 0.38, 0.32],
  ],
  leaves: [
    ['leaves rustle', 0.8],
    ['forest', 0.55, 0, 0, -0.09, 0.32],
    ['flow', 0.19, 0.1, 4, 0.25, -0.72],
  ],
  water: [
    ['splash plunge', 0.8],
    ['river', 0.62, 0.063],
    ['drops', 0.6, 0.18, -1, 0.43],
  ],
  rain: [
    ['rain', 0.73],
    ['river', 0.28, 0, 2, 0.18],
    ['drops', 0.4, 0.25, 4, -0.31],
  ],
  flame: [
    ['ignite', 0.71],
    ['fire', 0.9, 0.051, -1],
    ['embers', 0.59, 0.08, 0, 0.26, -0.29],
  ],
  embers: [
    ['embers', 0.88],
    ['fire', 0.38, 0, 3, -0.12],
    ['rustle', 0.38, 0.14, 2, 0.24],
  ],
  rush: [
    ['whip pass gust', 1, 0, 1, -0.36, 0.95],
    ['flow', 0.38, 0.011, 2],
    ['blade', 0.31, 0.082, 1, 0.22],
  ],
  flight: [
    ['whip', 0.76],
    ['pass gust', 1, 0, -2],
    ['current', 0.29, 0.018, 4, 0.15],
  ],
  charge: [
    ['charge', 0.88],
    ['halo', 0.52, 0, -2],
    ['vacuum', 0.58, 0, 1, -0.34, 0.65],
  ],
  orbit: [
    ['halo', 0.66, 0, 0, -0.22, 0.55],
    ['flow', 0.4, 0, -2],
    ['glint', 0.26, 0.17, 0, 0.47, -0.84],
  ],
  sparkle: [
    ['glint spark', 0.78],
    ['chimes', 0.46, 0.1, 2, -0.22],
    ['drops', 0.28, 0.33, 5, 0.43],
  ],
  wind: [
    ['flow', 0.74],
    ['forest', 0.64, 0, 1, -0.2, 0.27],
    ['gust', 0.42, 0.057, -1, 0.22, -0.57],
  ],
  swirl: [
    ['vacuum', 0.8],
    ['flow', 0.44, 0.004, -1, 0.24, -0.6],
    ['pass', 0.48, 0.087, 2, -0.38, 0.91],
  ],
  bloom: [
    ['spark glint', 0.7],
    ['halo', 0.5, 0.018, 2],
    ['chimes', 0.48, 0.11, 0, 0.27, 0.56],
  ],
  electric: [
    ['crack', 0.61],
    ['current', 0.8, 0.015],
    ['spark', 0.49, 0.06, 4, 0.31, -0.45],
  ],
};
/** 蓄力與飛行照顏色分成火、冰、雷，和別的招式聽得出不同 */
const ELEMENTS: Record<'fire' | 'frost' | 'storm', Record<'charge' | 'flight', readonly Part[]>> = {
  fire: {
    charge: [
      ['embers', 0.65, 0, -2],
      ['vacuum', 0.56, 0, -3],
      ['fire', 0.48, 0.064, 2, 0.17],
    ],
    flight: [
      ['ignite', 0.98, 0, 2],
      ['gust', 0.87],
      ['fire', 0.6, 0.034, -2, -0.09],
    ],
  },
  frost: {
    charge: [
      ['glint', 0.42, 0, -3],
      ['halo', 0.67, 0, 2],
      ['chip', 0.42, 0.17, 5, 0.16],
    ],
    flight: [
      ['blade', 0.68, 0, 5],
      ['pass', 0.81],
      ['chimes', 0.4, 0.035, 3],
    ],
  },
  storm: {
    charge: [
      ['spark', 0.62, 0, -4],
      ['current', 0.79, 0, 2],
      ['charge', 0.62, 0.025, 1, 0.1],
    ],
    flight: [
      ['crack', 0.7, 0, 6],
      ['whip', 0.88, 0, -3],
      ['current', 0.57, 0.04, -2],
    ],
  },
};
type Tinted = Pick<FxLayer, 'color' | 'endColor'>;
const isWarm = (l: Tinted) =>
  [l.color, l.endColor].some((c) => {
    const [r, g, b] = rgbOf(c);
    return r > b * 1.65 && g > b * 1.12 && r > g;
  });
function elementOf(l: Tinted): keyof typeof ELEMENTS | null {
  if (isWarm(l)) return 'fire';
  for (const c of [l.color, l.endColor]) {
    const [r, g, b] = rgbOf(c);
    if (b > 1.15 * r && g > 1.2 * r && b > g) return 'frost';
    if (b > 1.17 * g && r > 1.1 * g) return 'storm';
  }
  return null;
}
const BY_SHAPE: Record<'blade' | 'beam', Partial<Record<FxLayer['shape'], Voice>>> = {
  blade: { spark: 'steel', star: 'charge', mist: 'rush', shard: 'electric' },
  beam: { spark: 'electric', star: 'charge', mist: 'rush', shard: 'steel' },
};
/** 這一層適合什麼聲音；leafy／fiery＝整份特效裡有花瓣、有火 */
export function voiceFor(l: FxLayer, { leafy = false, fiery = false } = {}): Voice {
  if (l.shape === 'petal') return 'leaves';
  const warm = isWarm(l);
  const t = l.travel;
  switch (l.motion) {
    case 'blade':
    case 'beam':
      return BY_SHAPE[l.motion][l.shape] ?? 'steel';
    case 'bolt':
      return 'thunder';
    case 'ice':
      return 'ice';
    case 'fireball':
      return 'fireball';
    case 'burst':
      return 'impact';
    case 'nova':
      return 'nova';
    case 'debris':
    case 'rock':
      return 'stone';
    case 'arc':
      return t ? 'flight' : 'rush';
    case 'surge':
    case 'wave':
      return 'rush';
    case 'vortex':
      return leafy ? 'wind' : 'swirl';
    case 'volume':
      if (l.shape === 'dust') return 'stone';
      return l.shape === 'star' ? 'explosion' : warm ? 'flame' : 'wind';
    case 'fountain':
      return warm ? 'embers' : 'water';
    case 'rain':
      return warm ? 'embers' : 'rain';
    case 'shader':
      if (t) return t.x !== t.toX || t.y !== t.toY ? 'flight' : 'charge';
      if (l.surface === 'petals') return 'bloom';
      return l.pattern === 'pic' ? 'sparkle' : warm ? 'flame' : 'orbit';
    case 'orbit':
      if (fiery && warm) return 'flame';
      return l.shape === 'star' ? 'sparkle' : leafy ? 'wind' : 'orbit';
    case 'drift':
      return l.shape === 'star' ? 'sparkle' : fiery && warm ? 'embers' : 'wind';
    case 'ground':
      return 'embers';
    case 'gather':
      return 'charge';
    case 'horizon':
    case 'infall':
      return 'swirl';
  }
}
/** 同時很多聲音時誰最重要；前面的蓋過後面的 */
const RANK: readonly Voice[] = [
  'thunder',
  'ice',
  'fireball',
  'explosion',
  'flight',
  'charge',
  'leaves',
  'stone',
  'nova',
  'water',
  'rain',
  'sparkle',
  'impact',
  'bloom',
  'rush',
  'swirl',
  'flame',
  'wind',
  'orbit',
  'embers',
];
const HEAVY: ReadonlySet<Voice> = new Set(['ice', 'thunder', 'fireball', 'explosion', 'nova']);
/** 一直持續的聲音 */
const LASTING: ReadonlySet<Voice> = new Set([
  'rain',
  'leaves',
  'water',
  'flame',
  'embers',
  'orbit',
  'wind',
  'swirl',
  'bloom',
  'charge',
  'flight',
  'electric',
]);
/** 招式的每一段各自獨立，聲音不可以拖到下一段 */
export const cutsOf = (marks: Marks | null, duration: number): number[] =>
  marks
    ? [...new Set(marks.flat())].filter((t) => t > 0 && t < duration).sort((a, b) => a - b)
    : [];
const stopAt = (cuts: readonly number[], t: number) =>
  cuts.find((c) => c > t + 1e-4) ?? Number.POSITIVE_INFINITY;

interface Cue {
  layer: Timed & FxLayer;
  index: number;
  voice: Voice;
  start: number;
  end: number;
  lasting: boolean;
  gain: number;
  /** 使用者自己指定的：不合併、不壓低 */
  own: boolean;
}
export function cueSheet(spell: FxSpell, marks: Marks | null, solo: number | null = null): Cue[] {
  const layers = schedule(spell.layers) as (Timed & FxLayer)[];
  const cuts = cutsOf(marks, spell.duration);
  const on = layers.filter((l) => l.on);
  const leafy = on.some((l) => l.shape === 'petal');
  const fiery =
    !leafy &&
    on.some((l) => ['rain', 'volume', 'vortex', 'fireball'].includes(l.motion) && isWarm(l));
  const found: Cue[] = [];
  for (const [index, l] of layers.entries()) {
    const { voice: chosen, gain, pitch, pan, delay } = l.sound;
    if (!l.on || chosen === 'silent' || (solo !== null && l.id !== solo)) continue;
    const start = Math.max(0, l.delay + delay);
    if (start >= spell.duration) continue;
    const voice = chosen === 'auto' ? voiceFor(l, { leafy, fiery }) : chosen;
    const lasting = LASTING.has(voice);
    const until = isSteady(l.motion) && lasting ? spell.duration : start + l.life + l.linger;
    found.push({
      layer: l,
      index,
      voice,
      start,
      end: Math.min(spell.duration, until, stopAt(cuts, start)),
      lasting,
      gain: 10 ** (gain / 20),
      own: chosen !== 'auto' || !!(gain || pitch || pan || delay),
    });
  }
  const cues: Cue[] = [];
  const together = (a: Cue, b: Cue) => stopAt(cuts, a.start) === stopAt(cuts, b.start);
  for (const c of found.sort((a, b) => a.start - b.start)) {
    const twin = c.own
      ? undefined
      : cues.find(
          (x) =>
            !x.own &&
            x.voice === c.voice &&
            x.end >= c.start &&
            together(x, c) &&
            (x.lasting || c.start - x.start < 0.085),
        );
    if (twin) twin.end = Math.max(twin.end, c.end);
    else cues.push(c);
  }
  /* 同一瞬間有很多層：讓最有代表性的聲音跑出來 */
  for (const c of cues) {
    if (c.own) continue;
    const over = cues.filter(
      (x) =>
        !x.own &&
        RANK.indexOf(x.voice) < RANK.indexOf(c.voice) &&
        together(x, c) &&
        Math.abs(x.start - c.start) < 0.115,
    );
    if (over.length) c.gain *= 0.41 / over.length;
    if (c.voice === 'impact' && over.some((x) => HEAVY.has(x.voice))) c.gain = 0;
    if (c.voice === 'swirl' && over.some((x) => x.voice === 'charge')) c.gain = 0;
  }
  return cues.filter((c) => c.gain > 0);
}

const PROFILES: Record<Style, { mix: readonly number[]; tune: number; room: number }> = {
  natural: { mix: [1, 0.82, 0.63], tune: 0, room: 0.34 },
  cinematic: { mix: [1, 1.14, 0.85], tune: -1.85, room: 0.84 },
  game: { mix: [1.13, 0.61, 0.96], tune: 1.3, room: 0.18 },
};
/** 真的要播的一個錄音 */
export interface Note {
  clip: Clip;
  /** 哪一層（用來跟著它左右移動） */
  layer: Timed & FxLayer;
  start: number;
  end: number;
  loop: boolean;
  rate: number;
  gain: number;
  pan: number;
  sweep: number;
  room: number;
  seed: number;
}
function chance(n: number): number {
  let x = (n ^ (n >>> 16)) >>> 0;
  x = Math.imul(x, 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** 這幾個會拉長、縮短到剛好和飛行一樣久 */
const STRETCH: ReadonlySet<Clip> = new Set(['charge', 'pass', 'gust', 'vacuum']);

export function score(
  spell: FxSpell,
  marks: Marks | null,
  mix: Mix,
  solo: number | null = null,
): Note[] {
  const profile = PROFILES[mix.style];
  const cuts = cutsOf(marks, spell.duration);
  const levels = [mix.attack, mix.body, mix.detail];
  const notes: Note[] = [];
  for (const c of cueSheet(spell, marks, solo)) {
    const l = c.layer;
    const seed = spell.seed + c.index * 89;
    const flying = c.voice === 'charge' || c.voice === 'flight';
    const element = flying && l.sound.voice === 'auto' ? elementOf(l) : null;
    const stack = element ? ELEMENTS[element][c.voice as 'charge' | 'flight'] : STACKS[c.voice];
    const step = mix.take + Math.floor(c.start * 100);
    const force = clamp(Math.sqrt(l.glow), 0.55, 1.3);
    for (const [i, [names, gain, late = 0, pitch = 0, pan = 0, sweep = 0]] of stack.entries()) {
      const clips = names.split(' ') as Clip[];
      const clip =
        clips[(Math.floor(chance(seed + i * 75 + 1) * clips.length) + step) % clips.length]!;
      const luck = chance(seed + i * 133 + 1027 * step) - 0.5;
      const start = c.start + late + (i === 2 ? 0.028 * (luck + 0.5) : 0);
      const volume = c.gain * force * gain * profile.mix[i]! * levels[i]!;
      if (start >= c.end || !volume) continue;
      const loop = loopsOver(clip);
      const tune = pitch + l.sound.pitch + profile.tune + luck * (i === 0 ? 0.72 : 1.54);
      const rate =
        flying && !loop && STRETCH.has(clip)
          ? clamp(secondsOf(clip) / (c.end - c.start), 0.62, 1.82) * 2 ** (l.sound.pitch / 12)
          : 2 ** (tune / 12);
      /* 閃一下的畫面很短，打擊的聲音還是讓它自然收完 */
      const tail =
        c.lasting || loop
          ? c.end
          : Math.max(c.end, start + (mix.style === 'game' ? 0.67 : secondsOf(clip) / rate));
      notes.push({
        clip,
        layer: l,
        start,
        end: Math.min(tail, spell.duration, stopAt(cuts, c.start)),
        loop,
        rate,
        gain: volume * clamp(1 + luck * (i === 2 ? 0.29 : 0.09), 0.8, 1.2),
        pan: pan + l.sound.pan + luck * (i === 2 ? 0.48 : 0.13),
        sweep,
        room: profile.room * mix.space * (i === 0 ? 0.71 : 1),
        seed,
      });
    }
  }
  return notes;
}
/** 介面用：這一層自動挑到什麼 */
export function autoVoice(spell: FxSpell, l: FxLayer): Voice {
  const on = spell.layers.filter((x) => x.on);
  const leafy = on.some((x) => x.shape === 'petal');
  return voiceFor(l, {
    leafy,
    fiery:
      !leafy &&
      on.some((x) => ['rain', 'volume', 'vortex', 'fireball'].includes(x.motion) && isWarm(x)),
  });
}

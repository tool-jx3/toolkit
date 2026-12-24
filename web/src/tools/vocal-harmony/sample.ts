/** 示範的歌聲：自己寫的短旋律，用程式合成（不是真人錄音）。聽不出字，但有母音、抖音和換氣，可以先試和聲 */
import { createRandom } from '@/core/timeline/random';
import { filter, RATE } from './signal';
import { midiToHz } from './theory';

/** 母音的前四個共振峰（Hz）與大小 */
const VOWELS = {
  a: [800, 1200, 2700, 3500],
  i: [320, 2250, 3050, 3700],
  u: [380, 900, 2450, 3400],
  e: [500, 1900, 2600, 3600],
  o: [500, 880, 2550, 3450],
} as const;
type Vowel = keyof typeof VOWELS;
const WEIGHT = [1, 0.6, 0.35, 0.22] as const;

const BEAT = 60 / 96;
/** 一句＝[音高（0＝休息）, 幾拍, 母音]…；第二個數字是多大聲 */
const PHRASES: readonly [readonly [number, number, Vowel][], number][] = [
  [
    [
      [62, 0.5, 'a'],
      [64, 0.5, 'i'],
      [67, 1, 'o'],
      [66, 0.5, 'e'],
      [64, 0.5, 'a'],
      [62, 2, 'u'],
      [0, 0.75, 'a'],
    ],
    0.5,
  ],
  [
    [
      [64, 0.5, 'o'],
      [66, 0.5, 'a'],
      [67, 1, 'i'],
      [69, 0.5, 'a'],
      [71, 0.5, 'e'],
      [69, 2, 'o'],
      [0, 0.75, 'a'],
    ],
    0.65,
  ],
  [
    [
      [71, 1, 'a'],
      [74, 1, 'a'],
      [72, 0.5, 'i'],
      [71, 0.5, 'o'],
      [69, 1, 'e'],
      [67, 0.5, 'a'],
      [69, 0.5, 'u'],
      [71, 2, 'a'],
      [0, 0.75, 'a'],
    ],
    1,
  ],
  [
    [
      [72, 0.5, 'o'],
      [71, 0.5, 'a'],
      [69, 1, 'i'],
      [66, 0.5, 'e'],
      [69, 0.5, 'a'],
      [67, 3, 'o'],
    ],
    0.9,
  ],
];

export function sampleVoice(): Float32Array {
  const notes: { midi: number; from: number; to: number; vowel: Vowel; loud: number }[] = [];
  let t = 0.25;
  for (const [phrase, loud] of PHRASES)
    for (const [midi, beats, vowel] of phrase) {
      if (midi) notes.push({ midi, from: t, to: t + beats * BEAT, vowel, loud });
      t += beats * BEAT;
    }
  const total = Math.round((t + 0.3) * RATE);
  const rng = createRandom('vocal-harmony-sample');
  /* 聲門：慢慢開、很快關；音高滑過去，拉長後才開始抖 */
  const source = new Float32Array(total);
  const level = new Float32Array(total);
  let phase = 0;
  let midi = notes[0]?.midi ?? 60;
  let loud = 0;
  let k = 0;
  for (let i = 0; i < total; i++) {
    const at = i / RATE;
    while (k < notes.length - 1 && at >= (notes[k + 1]?.from ?? 0)) k++;
    const n = notes[k];
    if (!n) break;
    const on = at >= n.from && at < n.to - 0.02;
    midi += (n.midi - midi) * (loud < 0.02 ? 1 : 0.0009);
    const held = at - n.from;
    const shake = Math.min(1, Math.max(0, (held - 0.4) / 0.4));
    phase += midiToHz(midi + 0.22 * shake * Math.sin(2 * Math.PI * 5.4 * at)) / RATE;
    const p = phase % 1;
    const open = p < 0.62 ? Math.sin((Math.PI * p) / 0.62) ** 2 : 0;
    source[i] = open * 0.8 - (p > 0.56 && p < 0.63 ? 1.2 : 0) + (rng.next() - 0.5) * 0.05;
    loud += ((on ? n.loud : 0) - loud) * (on ? 0.0008 : 0.0005);
    level[i] = loud;
  }
  const out = new Float32Array(total);
  for (const vowel of Object.keys(VOWELS) as Vowel[]) {
    /* 這個母音什麼時候出現（換字時交疊一點點） */
    const mouth = new Float32Array(total);
    let open = 0;
    let j = 0;
    for (let i = 0; i < total; i++) {
      while (j < notes.length - 1 && i / RATE >= (notes[j + 1]?.from ?? 0)) j++;
      open += ((notes[j]?.vowel === vowel ? 1 : 0) - open) * 0.0012;
      mouth[i] = open;
    }
    VOWELS[vowel].forEach((hz, f) => {
      const band = filter(source.slice(), 'bandpass', hz, { q: 6 + f * 3 });
      const w = WEIGHT[f] as number;
      for (let i = 0; i < total; i++)
        out[i] = (out[i] as number) + (band[i] as number) * (mouth[i] as number) * w;
    });
  }
  let peak = 1e-6;
  for (let i = 0; i < total; i++) {
    out[i] = (out[i] as number) * (level[i] as number);
    peak = Math.max(peak, Math.abs(out[i] as number));
  }
  for (let i = 0; i < total; i++) out[i] = ((out[i] as number) * 0.7) / peak;
  return out;
}
/** 示範旋律的音（單元測試比對用） */
export const SAMPLE_NOTES: readonly number[] = PHRASES.flatMap(([p]) =>
  p.flatMap(([m]) => (m ? [m] : [])),
);

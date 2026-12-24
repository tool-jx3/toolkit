/** 音名、調、音階、和弦：和聲用到的樂理（純資料與純函式） */

export const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
export const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;

export const pc = (n: number): number => ((n % 12) + 12) % 12;
export const hzToMidi = (f: number): number => 69 + 12 * Math.log2(f / 440);
export const midiToHz = (m: number): number => 440 * 2 ** ((m - 69) / 12);
export const db = (v: number): number => 10 ** (v / 20);

export const pitchName = (midi: number): string => NAMES[pc(midi)] ?? 'C';
export const noteName = (midi: number): string => `${pitchName(midi)}${Math.floor(midi / 12) - 1}`;
/** 一個調號同時是一個大調和它的關係小調：「C 大調／A 小調」 */
export const keyName = (key: number): string =>
  `${pitchName(key)} 大調／${pitchName(key + 9)} 小調`;

/** 一個音離音階最近的音有幾個半音（0～1） */
export const inScale = (midi: number, key: number): boolean =>
  (MAJOR as readonly number[]).includes(pc(midi - key));

/** 照這個調的音階往上（steps 正）或往下幾階；音階外的音保留原本差的半音 */
export function scaleStep(midi: number, key: number, steps: number): number {
  if (!steps) return midi;
  const rel = pc(midi - key);
  let degree = 0;
  MAJOR.forEach((m, i) => {
    if (Math.abs(m - rel) < Math.abs((MAJOR[degree] as number) - rel)) degree = i;
  });
  const to = degree + steps;
  const octave = Math.floor(to / 7);
  const moved =
    midi + ((MAJOR[to - octave * 7] as number) + octave * 12) - (MAJOR[degree] as number);
  return moved === midi ? midi + Math.sign(steps) : moved;
}

export interface Chord {
  name: string;
  /** 三個音（0～11） */
  tones: readonly number[];
}
/** 這個調常用的六個三和弦（不用減和弦） */
export const chordsOf = (key: number): Chord[] =>
  (
    [
      [0, false],
      [2, true],
      [4, true],
      [5, false],
      [7, false],
      [9, true],
    ] as const
  ).map(([root, minor]) => ({
    name: pitchName(key + root) + (minor ? 'm' : ''),
    tones: [0, minor ? 3 : 4, 7].map((d) => pc(key + root + d)),
  }));

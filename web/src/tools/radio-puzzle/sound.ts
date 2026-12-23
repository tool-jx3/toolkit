/** 每一台播的音：算成「什麼時候、多長、幾赫」的清單，玩家的 HTML 照著播、播完重來 */
import type { Station } from './model';

/** [開始（秒）, 長度（秒）, 頻率] */
export type Beep = [number, number, number];
export interface Loop {
  beeps: Beep[];
  /** 一輪幾秒 */
  period: number;
  wave: 'sine' | 'triangle' | 'square';
}
const CODE: Readonly<Record<string, string>> = Object.fromEntries(
  `A .- B -... C -.-. D -.. E . F ..-. G --. H .... I .. J .--- K -.- L .-.. M -- N -. O --- P .--. Q --.- R .-. S ...
T - U ..- V ...- W .-- X -..- Y -.-- Z --.. 0 ----- 1 .---- 2 ..--- 3 ...-- 4 ....- 5 ..... 6 -.... 7 --... 8 ---.. 9 ----.
? ..--.. / -..-. = -...-`
    .split(/\s+/)
    .reduce<[string, string][]>((all, v, i, list) => {
      if (i % 2) all.push([list[i - 1]!, v]);
      return all;
    }, []),
);
/** 摩斯電碼的寫法（字母之間空一格、單字之間用 /） */
export const morseText = (t: string): string =>
  t
    .normalize('NFKC')
    .toUpperCase()
    .trim()
    .split(/\s+/)
    .map((w) =>
      [...w]
        .map((c) => CODE[c] ?? '')
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
    .join(' / ');

export function morseLoop(t: string, unit = 0.09): Loop {
  const beeps: Beep[] = [];
  let at = 0.4;
  for (const c of morseText(t)) {
    if (c === '.' || c === '-') {
      const len = unit * (c === '.' ? 1 : 3);
      beeps.push([at, len, 680]);
      at += len + unit;
    } else at += c === '/' ? unit * 2 : unit * 2;
  }
  return { beeps, period: at + 2.2, wave: 'sine' };
}

export const digitsOf = (t: string): number[] =>
  (t.normalize('NFKC').match(/\d/g) ?? []).map(Number);
export function numbersLoop(t: string): Loop {
  /* 開頭的三個音是「要開始了」 */
  const beeps: Beep[] = [
    [0.2, 0.35, 523],
    [0.6, 0.35, 659],
    [1.0, 0.6, 440],
  ];
  let at = 2.6;
  for (const n of digitsOf(t)) {
    for (let i = 0; i < (n || 10); i++) {
      beeps.push([at, 0.13, 880]);
      at += 0.26;
    }
    at += 0.95;
  }
  return { beeps, period: at + 1.6, wave: 'triangle' };
}

export const TUNES = {
  lullaby: 'G4 E4 - G4 E4 - G4 C5 B4 A4 A4 G4 - D4 F4 - D4 F4 - D4 F4 B4 A4 G4 B4 C5 - -',
  carousel: 'C5 G4 E4 G4 C5 E5 D5 - B4 G4 D5 - C5 A4 F4 A4 C5 F5 E5 - C5 G4 E5 -',
  dirge: 'A3 - A3 A3 A3 - C4 - B3 B3 A3 - A3 G#3 A3 - - -',
} as const;
const SEMI: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const noteHz = (n: string): number | null => {
  const m = /^([A-G])([#b]?)([2-6])$/.exec(n);
  if (!m) return null;
  const k = SEMI[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((k - 69) / 12);
};
export function melodyLoop(s: Pick<Station, 'melody' | 'notes'>): Loop {
  const step = s.melody === 'dirge' ? 0.46 : s.melody === 'carousel' ? 0.24 : 0.36;
  const list = (s.melody === 'custom' ? s.notes : TUNES[s.melody]).trim().split(/\s+/);
  const beeps: Beep[] = [];
  list.forEach((n, i) => {
    const hz = noteHz(n);
    if (hz) beeps.push([0.2 + i * step, step * 2.4, hz * (s.melody === 'dirge' ? 1 : 2)]);
  });
  return { beeps, period: 0.2 + list.length * step + 1.4, wave: 'triangle' };
}
export function stationLoop(s: Station): Loop | null {
  if (s.kind === 'morse') return morseLoop(s.text);
  if (s.kind === 'numbers') return numbersLoop(s.text);
  if (s.kind === 'melody') return melodyLoop(s);
  return null;
}
/** 不能用的原因 */
export function stationProblem(s: Station): string | null {
  if (s.kind === 'morse' && !morseText(s.text)) return '摩斯電碼的內容要有英文字母或數字。';
  if (s.kind === 'numbers' && !digitsOf(s.text).length) return '數字電台的內容要有數字。';
  if (s.kind === 'melody' && s.melody === 'custom') {
    const bad = s.notes
      .trim()
      .split(/\s+/)
      .find((n) => n !== '-' && !noteHz(n));
    if (bad !== undefined) return bad ? `看不懂音名「${bad}」。` : '還沒有寫音名。';
  }
  return null;
}

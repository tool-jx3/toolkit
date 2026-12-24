/** 簡譜的文字 ↔ 音符（純計算） */
export const KEYS = ['C', 'G', 'D', 'F', 'Bb'] as const;
export type Key = (typeof KEYS)[number];
/** 主音的 MIDI 號碼、主音是第幾個音名（C＝0）、調號（正的是升、負的是降） */
export const KEY_INFO: Record<Key, { tonic: number; letter: number; sharps: number }> = {
  C: { tonic: 60, letter: 0, sharps: 0 },
  G: { tonic: 67, letter: 4, sharps: 1 },
  D: { tonic: 62, letter: 1, sharps: 2 },
  F: { tonic: 65, letter: 3, sharps: -1 },
  Bb: { tonic: 58, letter: 6, sharps: -2 },
};
const SCALE = [0, 2, 4, 5, 7, 9, 11];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const MAX_NOTES = 64;

export interface Note {
  /** 1～7；0 是休止 */
  degree: number;
  /** 升 1、降 -1 */
  acc: number;
  /** 高（正）、低（負）幾個八度 */
  oct: number;
  /** 幾拍 */
  beats: number;
}
export interface Melody {
  /** 每一小節 */
  bars: Note[][];
  /** 看不懂的字 */
  bad: string[];
}
/** `1 2 3#`：1～7 是音、0 是休止；#、b 在數字前或後；' 高八度、, 低八度；- 多一拍、_ 減半、. 附點；| 分小節 */
export function parseMelody(src: string, max = MAX_NOTES): Melody {
  const bars: Note[][] = [[]];
  const bad: string[] = [];
  let count = 0;
  const s = src
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[’‘]/g, "'")
    .replace(/，/g, ',')
    .replace(/[－—–]/g, '-')
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/｜/g, '|');
  /* 隔了空白的 b、# 是下一個音的（「3 b7」） */
  const re = /([#b]?)([0-7])((?:[#b',_.-]|\s+(?![#b]))*)|(\|)|(\S)|\s+/g;
  for (const m of s.matchAll(re)) {
    if (m[4]) {
      if (bars.at(-1)!.length) bars.push([]);
    } else if (m[5]) bad.push(m[5]);
    else if (m[2]) {
      if (count >= max) continue;
      count++;
      const tail = m[3]!;
      const n: Note = { degree: Number(m[2]), acc: 0, oct: 0, beats: 1 };
      const sign = m[1] || /[#b]/.exec(tail)?.[0];
      if (n.degree) {
        if (sign) n.acc = sign === '#' ? 1 : -1;
        n.oct = Math.max(-2, Math.min(2, tail.split("'").length - tail.split(',').length));
      }
      let half = 0;
      let more = 0;
      for (const c of tail) {
        if (c === '_') half++;
        if (c === '-') more++;
      }
      n.beats = (1 + more) / 2 ** Math.min(2, half);
      if (tail.includes('.')) n.beats *= 1.5;
      n.beats = Math.min(8, n.beats);
      bars.at(-1)!.push(n);
    }
  }
  if (!bars.at(-1)!.length && bars.length > 1) bars.pop();
  return { bars, bad };
}
export const midiOf = (n: Note, key: Key): number =>
  KEY_INFO[key].tonic + SCALE[n.degree - 1]! + n.acc + 12 * n.oct;
/** 五線譜上的高度（E4，最下面那條線＝0，一格半是 1），和要不要寫升降記號（null＝不寫） */
export function staffOf(
  n: Note,
  key: Key,
): { step: number; sign: -1 | 0 | 1 | null; name: string } {
  const k = KEY_INFO[key];
  const at = k.letter + n.degree - 1;
  const letter = at % 7;
  const base = Math.floor(k.tonic / 12) - 1 + Math.floor(at / 7) + n.oct;
  /* 調號裡這個音名本來就升或降 */
  const order = k.sharps > 0 ? [3, 0, 4, 1, 5, 2, 6] : [6, 2, 5, 1, 4, 0, 3];
  const own = order.slice(0, Math.abs(k.sharps)).includes(letter) ? Math.sign(k.sharps) : 0;
  const now = Math.max(-1, Math.min(1, own + n.acc)) as -1 | 0 | 1;
  return {
    step: base * 7 + letter - (4 * 7 + 2),
    sign: n.acc ? now : null,
    name: `${LETTERS[letter]}${now > 0 ? '♯' : now < 0 ? '♭' : ''}`,
  };
}
export const notesOf = (m: Melody): Note[] => m.bars.flat();
/** 要彈的音（不含休止） */
export const answerOf = (m: Melody, key: Key): number[] =>
  notesOf(m).flatMap((n) => (n.degree ? [midiOf(n, key)] : []));
export const codeOf = (midi: readonly number[]): string => midi.join('-');
/** 鍵盤的範圍：從 C 到 C（或 B），至少一個八度，蓋得住所有的音 */
export function keyboardOf(midi: readonly number[]): { from: number; to: number } {
  const lo = midi.length ? Math.min(...midi) : 60;
  const hi = midi.length ? Math.max(...midi) : 72;
  const from = Math.floor(lo / 12) * 12;
  return { from, to: Math.max(from + 12, Math.ceil(hi / 12) * 12) };
}
export const isBlack = (midi: number): boolean => [1, 3, 6, 8, 10].includes(midi % 12);
/** 這個鍵的簡譜數字（不在音階上的是空的） */
export function degreeName(midi: number, key: Key): string {
  const d = SCALE.indexOf((((midi - KEY_INFO[key].tonic) % 12) + 12) % 12);
  return d < 0 ? '' : String(d + 1);
}
export const letterName = (midi: number): string => {
  const i = SCALE.indexOf(midi % 12);
  return i < 0 ? '' : LETTERS[i]!;
};

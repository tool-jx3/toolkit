/** 三視錯視立體的測試用字：左右、上下都不對稱的點陣（鏡像錯了一定看得出來） */
import { type Ink, inkToMask } from '../../src/tools/three-view/mask';

const LETTERS: Record<string, string[]> = {
  F: ['#####', '#####', '##...', '####.', '####.', '##...', '##...'],
  R: ['####.', '##.##', '##.##', '####.', '####.', '##.##', '##..#'],
  G: ['.####', '##...', '##...', '##.##', '##..#', '##..#', '.####'],
  '4': ['...##', '..###', '.#.##', '#####', '#####', '...##', '...##'],
  '7': ['#####', '#####', '...##', '..##.', '..##.', '.##..', '.##..'],
  '2': ['.###.', '##.##', '...##', '..##.', '.##..', '#####', '#####'],
};

/** 上面那些：筆畫兩格粗 */
export const LETTER_NAMES = Object.keys(LETTERS);

/** 筆畫一格粗、中間空很多的：零件最多，最難接 */
const THIN: Record<string, string[]> = {
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  V: ['#...#', '#...#', '#...#', '.#.#.', '.#.#.', '.#.#.', '..#..'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
};
export const THIN_NAMES = Object.keys(THIN);

export function letterInk(name: string, scale = 20): Ink {
  const rows = LETTERS[name] ?? THIN[name];
  const width = 5 * scale;
  const height = 7 * scale;
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (rows[Math.floor(y / scale)][Math.floor(x / scale)] === '#') data[y * width + x] = 255;
  return { width, height, data };
}

export function letterMask(name: string, n: number): Uint8Array {
  const m = inkToMask(letterInk(name), n, 'fill');
  if (!m) throw new Error('空的字');
  return m;
}

/** 剪影寫成文字（測試失敗時看得懂） */
export const asText = (m: ArrayLike<number>, n: number): string =>
  Array.from({ length: n }, (_, y) =>
    Array.from({ length: n }, (_, x) => (m[y * n + x] ? '#' : '.')).join(''),
  ).join('\n');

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

export function letterInk(name: string, scale = 20): Ink {
  const rows = LETTERS[name];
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

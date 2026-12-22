/**
 * 本站自己畫的符號（規格 F14）：100 × 100 的格子裡的實心圖案，填色用 evenodd（裡面的圈是洞）。
 * 線條都留得粗、盡量碰到四邊：三個面才湊得起來，做小的時候也不會斷。
 */

/** 正多角星：外圈 R、內圈 r、尖角數 */
function spikes(points: number, R: number, r: number, cx = 50, cy = 50, turn = -90): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = ((turn + (i * 180) / points) * Math.PI) / 180;
    const q = i % 2 ? r : R;
    d += `${i ? 'L' : 'M'}${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
}

/** 漩渦：turns 圈，中心線的半徑從 from 到 to，一樣粗 */
function coil(turns: number, from: number, to: number, width: number): string {
  const steps = 72;
  const edge = (side: 1 | -1) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const a = t * turns * 2 * Math.PI;
      const r = Math.max(0, from + (to - from) * t + (side * width) / 2);
      return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
    });
  return `M${[...edge(1), ...edge(-1).reverse()].join('L')}Z`;
}

const disc = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

export interface Glyph {
  id: string;
  name: string;
  d: string;
}

export const GLYPHS: readonly Glyph[] = [
  {
    id: 'eye',
    name: '眼睛',
    d: `M0 50Q50-10 100 50Q50 110 0 50Z${disc(50, 50, 20)}${disc(50, 50, 9)}`,
  },
  { id: 'moon', name: '月亮', d: 'M72 2A49 49 0 1 0 98 74A42 42 0 0 1 72 2Z' },
  { id: 'star', name: '星星', d: spikes(5, 53, 24, 50, 54) },
  {
    id: 'sun',
    name: '太陽',
    d: `${spikes(10, 50, 34)}${disc(50, 50, 25)}${disc(50, 50, 13)}`,
  },
  {
    id: 'key',
    name: '鑰匙',
    d: `${disc(50, 26, 26)}${disc(50, 26, 11)}M42 50.7A26 26 0 0 0 58 50.7V66H80V78H70V84H80V98H42Z`,
  },
  {
    id: 'dagger',
    name: '匕首',
    d: 'M40 0H60V22H92V37H63V72L50 100L37 72V37H8V22H40Z',
  },
  {
    id: 'skull',
    name: '骷髏',
    d: `M50 0C80 0 98 18 98 44C98 58 91 66 80 71V98H64V86H57V98H43V86H36V98H20V71C9 66 2 58 2 44C2 18 20 0 50 0Z${disc(31, 44, 12)}${disc(69, 44, 12)}M50 56L57 70H43Z`,
  },
  { id: 'drop', name: '血滴', d: 'M50 0C66 28 90 44 90 66A40 34 0 0 1 10 66C10 44 34 28 50 0Z' },
  {
    id: 'flame',
    name: '火焰',
    d: 'M54 0C58 22 92 34 92 66C92 88 74 100 50 100C26 100 8 86 8 64C8 48 18 40 22 26C32 32 34 38 36 44C46 34 52 18 54 0ZM51 54C46 66 34 70 34 80C34 90 41 94 50 94C60 94 67 89 67 80C67 70 56 66 51 54Z',
  },
  {
    id: 'hourglass',
    name: '沙漏',
    d: 'M6 0H94V16H84C84 36 70 44 60 50C70 56 84 64 84 84H94V100H6V84H16C16 64 30 56 40 50C30 44 16 36 16 16H6Z',
  },
  { id: 'spiral', name: '漩渦', d: coil(2.1, 5, 43.5, 13) },
  {
    id: 'crown',
    name: '王冠',
    d: 'M0 16L26 44L50 4L74 44L100 16L90 74H10ZM10 82H90V98H10Z',
  },
  {
    id: 'candle',
    name: '蠟燭',
    d: 'M50 0C58 12 65 18 65 27A15 15 0 0 1 35 27C35 18 42 12 50 0ZM45 41.1A15 15 0 0 0 55 41.1V46H72V82H96V100H4V82H28V46H45Z',
  },
  {
    id: 'hand',
    name: '手掌',
    d: 'M24 12Q24 4 32 4Q39 4 39 12V44H43V8Q43 0 51 0Q58 0 58 8V44H62V13Q62 5 69 5Q77 5 77 13V50H80V27Q80 20 87 20Q94 20 94 27V66C94 88 80 100 58 100C40 100 30 92 22 78L4 52Q0 44 7 40Q13 38 18 44L24 52Z',
  },
  {
    id: 'cross',
    name: '十字架',
    d: 'M36 0H64V24H94V50H64V100H36V50H6V24H36Z',
  },
  {
    id: 'keyhole',
    name: '鎖孔',
    d: 'M0 0H100V100H0ZM50 18A21 21 0 0 0 38 56L30 84H70L62 56A21 21 0 0 0 50 18Z',
  },
  {
    id: 'heart',
    name: '心',
    d: 'M50 98C18 72 0 54 0 30C0 12 13 2 27 2C38 2 46 8 50 18C54 8 62 2 73 2C87 2 100 12 100 30C100 54 82 72 50 98Z',
  },
  {
    id: 'raven',
    name: '烏鴉',
    d: 'M0 28L22 14C28 2 48 0 58 12C66 22 68 30 80 40L100 62L84 64L100 80L76 78C70 84 62 87 54 87V100H42V86C24 80 14 64 16 40L18 34ZM30 18A5 5 0 1 0 30 28A5 5 0 1 0 30 18Z',
  },
];

export const glyphById = (id: string): Glyph => GLYPHS.find((g) => g.id === id) ?? GLYPHS[0];

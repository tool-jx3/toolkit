/** 亮度 → 字：照每個字真正的濃淡排序；點字與半格方塊另外算 */
export const CHARSETS = {
  standard: { label: '標準', chars: ' .:-=+*#%@' },
  fine: {
    label: '細緻',
    chars: ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$',
  },
  code: { label: '駭客', chars: ' 01' },
  hex: { label: '十六進位', chars: ' 0123456789ABCDEF' },
  kana: { label: '半形片假名', chars: ' ･ｰｨｯｲﾊﾐﾋｼﾂｳｸｹｺｻｽｾﾀﾁﾃﾄﾅﾆﾇﾈﾉﾎﾏﾑﾒﾓﾔﾕﾗﾘﾙﾚﾛﾜﾝ' },
  shade: { label: '方塊', chars: ' ░▒▓█' },
  dots: { label: '圓點', chars: ' ·•●' },
  stars: { label: '星星', chars: ' ·.˚*⋆✦✧★' },
  slash: { label: '斜線', chars: ' ./\\|/X' },
  han: { label: '漢字', chars: '　一二三人大木水火土山石林森魔龍霧鬱' },
  incant: { label: '咒文', chars: '　ヽノハメ爻冥禁封鬼靈魂獻' },
  love: { label: '愛心', chars: ' ·♡♥' },
} as const;
export type CharsetId = keyof typeof CHARSETS;
export const CHARSET_IDS = Object.keys(CHARSETS) as CharsetId[];

/** 全形的字與胖胖的符號（一格要變成正方形） */
const WIDE =
  /[\u1100-\u115f\u22c6\u25cb-\u25cf\u2600-\u27bf\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/u;
export const isWide = (chars: string): boolean => WIDE.test(chars);

/** 由淡到濃；同樣濃的留一個，第一個一定是空白 */
export function byDensity(chars: string, weigh: (c: string) => number): string[] {
  const blank = isWide(chars) ? '　' : ' ';
  const list = [...new Set(Array.from(chars))].filter((c) => c.trim());
  const max = Math.max(1e-6, ...list.map(weigh));
  return [
    blank,
    ...list
      .map((c) => ({ c, w: weigh(c) / max }))
      .sort((a, b) => a.w - b.w)
      .map((x) => x.c),
  ];
}
/** 2 × 4 個點 → 點字 */
export const BRAILLE_BIT = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
] as const;
export const braille = (bits: number): string => String.fromCharCode(0x2800 + bits);
/** 8 × 8 的有序抖動（0～1） */
export const BAYER = (() => {
  const m = [0];
  let out = m;
  for (let n = 1; n < 8; n *= 2) {
    const next: number[] = new Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = out[y * n + x]! * 4;
        next[y * n * 2 + x] = v;
        next[y * n * 2 + x + n] = v + 2;
        next[(y + n) * n * 2 + x] = v + 3;
        next[(y + n) * n * 2 + x + n] = v + 1;
      }
    out = next;
  }
  return out.map((v) => (v + 0.5) / 64);
})();
export const bayer = (x: number, y: number): number => BAYER[(y & 7) * 8 + (x & 7)]!;

/** 身體的尺寸（公分）。預設的尺寸是一般的參考值，不是任何廠牌的尺寸表；做之前要量自己的。 */
export const WHOS = ['woman', 'man', 'child', 'doll', 'plush'] as const;
export type Who = (typeof WHOS)[number];
export const isToy = (w: Who): boolean => w === 'doll' || w === 'plush';

export interface Measures {
  height: number;
  /** 頭圍 */
  head: number;
  /** 脖子根部一圈 */
  neck: number;
  /** 背後量，左肩點到右肩點 */
  shoulder: number;
  bust: number;
  waist: number;
  hip: number;
  /** 後頸點到腰 */
  back: number;
  /** 頸側（肩膀最高的地方）往下到腋下，垂直的高度 */
  armDepth: number;
  /** 肩點到手腕 */
  arm: number;
  upper: number;
  wrist: number;
  /** 手掌最寬的地方一圈 */
  hand: number;
  /** 腰到臀部最寬的地方 */
  hipDrop: number;
  /** 腰到褲襠（坐著量） */
  rise: number;
  /** 腰到地板 */
  leg: number;
}
export const MEASURES = [
  'bust',
  'waist',
  'hip',
  'height',
  'shoulder',
  'neck',
  'back',
  'armDepth',
  'arm',
  'upper',
  'wrist',
  'hand',
  'hipDrop',
  'rise',
  'leg',
  'head',
] as const satisfies readonly (keyof Measures)[];
export type MeasureId = (typeof MEASURES)[number];

export interface Size {
  id: string;
  name: string;
  m: Measures;
}
type Row = readonly [
  id: string,
  name: string,
  height: number,
  head: number,
  neck: number,
  shoulder: number,
  bust: number,
  waist: number,
  hip: number,
  back: number,
  armDepth: number,
  arm: number,
  upper: number,
  wrist: number,
  hand: number,
  hipDrop: number,
  rise: number,
  leg: number,
];
const size = (r: Row): Size => ({
  id: r[0],
  name: r[1],
  m: {
    height: r[2],
    head: r[3],
    neck: r[4],
    shoulder: r[5],
    bust: r[6],
    waist: r[7],
    hip: r[8],
    back: r[9],
    armDepth: r[10],
    arm: r[11],
    upper: r[12],
    wrist: r[13],
    hand: r[14],
    hipDrop: r[15],
    rise: r[16],
    leg: r[17],
  },
});
// biome-ignore format: 一列一個尺寸比較好對
export const SIZES: Record<Who, readonly Size[]> = {
  woman: (
    [
      ['XS', 'XS', 150, 54, 34, 36.5, 76, 59, 84, 36, 18.8, 50, 24.5, 14.5, 18.5, 17, 24, 92],
      ['S', 'S', 154, 55, 35, 37.5, 80, 62, 88, 37, 19.4, 51.5, 25.5, 15, 19, 17.5, 25, 95],
      ['M', 'M', 158, 56, 36, 38.5, 84, 66, 92, 38, 20, 53, 27, 15.5, 19.5, 18, 26, 97],
      ['L', 'L', 162, 57, 37.5, 39.5, 89, 71, 96, 39, 20.7, 54.5, 28.5, 16, 20, 18.5, 27, 100],
      ['XL', 'XL', 165, 57, 39, 40.5, 95, 77, 101, 40, 21.5, 55.5, 30.5, 16.5, 20.5, 19, 28, 102],
      ['2L', '2XL', 166, 58, 40.5, 41.5, 102, 85, 107, 40.5, 22.4, 56, 33, 17, 21, 19.5, 29, 102],
      ['3L', '3XL', 167, 58, 42, 42.5, 110, 94, 114, 41, 23.4, 56, 36, 17.5, 21.5, 20, 30, 102],
    ] as Row[]
  ).map(size),
  man: (
    [
      ['S', 'S', 165, 56, 37.5, 42, 86, 72, 88, 42, 20.8, 56, 28, 16.5, 21, 19, 25, 100],
      ['M', 'M', 171, 57, 39, 43.5, 92, 78, 93, 44, 21.8, 58, 30, 17, 21.5, 19.5, 26, 104],
      ['L', 'L', 176, 58, 40.5, 45, 98, 84, 97, 45.5, 22.8, 60, 32, 17.5, 22, 20, 27, 107],
      ['XL', 'XL', 180, 59, 42, 46.5, 105, 92, 102, 47, 23.8, 61.5, 34, 18, 22.5, 20.5, 28, 109],
      ['2L', '2XL', 182, 59, 44, 48, 113, 101, 109, 48, 25, 62, 36.5, 18.5, 23, 21, 29, 110],
      ['3L', '3XL', 184, 60, 46, 49.5, 122, 111, 117, 49, 26.2, 62.5, 39.5, 19, 23.5, 21.5, 30.5, 111],
    ] as Row[]
  ).map(size),
  child: (
    [
      ['90', '身高 90', 90, 48, 24.5, 24, 51, 48, 53, 22, 11.6, 28, 16, 11, 13, 10, 17, 52],
      ['100', '身高 100', 100, 50, 25.5, 26, 54, 50, 56, 24, 12.4, 32, 16.8, 11.4, 13.8, 11, 18, 59],
      ['110', '身高 110', 110, 51, 26.5, 28, 57, 52, 60, 26, 13.2, 35.5, 17.6, 11.8, 14.6, 12, 19, 66],
      ['120', '身高 120', 120, 52, 27.5, 30, 61, 54, 64, 28, 14.1, 39, 18.6, 12.2, 15.4, 13, 20, 73],
      ['130', '身高 130', 130, 53, 28.8, 32, 65, 56, 69, 30, 15, 42.5, 19.7, 12.8, 16.2, 14, 21, 80],
      ['140', '身高 140', 140, 54, 30.2, 34, 70, 59, 75, 32, 16.1, 46, 21, 13.4, 17, 15, 22.5, 87],
      ['150', '身高 150', 150, 55, 32, 36, 76, 62, 82, 35, 17.6, 49.5, 23, 14.2, 18, 16.5, 24, 93],
    ] as Row[]
  ).map(size),
  doll: (
    [
      ['11', '約 11 公分的娃', 11, 15, 2.6, 2.7, 6.4, 5.4, 7.2, 2.2, 1.5, 3.3, 2.2, 1.5, 2.2, 1.1, 1.8, 4.9],
      ['22', '約 22 公分（1/6 小型）', 22, 24, 4.6, 4.4, 10.4, 8, 11.2, 4.2, 2.4, 6.6, 3.3, 2.3, 3.2, 2, 3, 12.2],
      ['27', '約 27 公分（1/6）', 27, 12, 5.4, 5.6, 13.4, 9, 13.2, 5.4, 3, 8, 3.9, 2.4, 3.2, 2.7, 3.7, 16.6],
      ['42', '約 42 公分（1/4）', 42, 18, 7.6, 8.8, 18.6, 14.4, 20, 8.2, 4.4, 12.6, 6, 4.2, 5.2, 4.2, 5.8, 24.6],
      ['58', '約 58 公分（1/3）', 58, 22, 9.6, 12, 25.6, 18.6, 26.4, 11.6, 6.1, 17.8, 8, 5.4, 6.8, 5.8, 8, 34],
      ['65', '約 65 公分（1/3 大）', 65, 23, 11.4, 14.8, 29, 23, 28.5, 13.8, 7, 20.6, 9.2, 6.2, 7.8, 6.4, 8.8, 38.5],
    ] as Row[]
  ).map(size),
  plush: (
    [
      ['10', '約 10 公分', 10, 17.5, 7, 3.6, 9.4, 10, 10.6, 2.5, 1.35, 2.6, 4, 3.6, 3.8, 0.9, 1.6, 2.9],
      ['15', '約 15 公分', 15, 25, 9.6, 5.2, 13.4, 14.2, 15.2, 3.7, 1.95, 3.9, 5.8, 5.2, 5.5, 1.3, 2.4, 4.4],
      ['20', '約 20 公分', 20, 32, 12.6, 7, 17.8, 18.8, 20.2, 5, 2.6, 5.2, 7.6, 6.8, 7.2, 1.8, 3.2, 6],
      ['30', '約 30 公分', 30, 46, 18.6, 10.4, 26.4, 28, 30, 7.4, 3.9, 7.8, 11.2, 10, 10.6, 2.7, 4.8, 9],
      ['40', '約 40 公分', 40, 60, 24.4, 13.8, 35, 37, 39.6, 9.8, 5.1, 10.4, 14.8, 13.2, 14, 3.6, 6.4, 12],
    ] as Row[]
  ).map(size),
};
export const DEFAULT_SIZE: Record<Who, string> = {
  woman: 'M',
  man: 'M',
  child: '110',
  doll: '27',
  plush: '20',
};
export const sizeOf = (who: Who, id: string): Size =>
  SIZES[who].find((s) => s.id === id) ?? SIZES[who].find((s) => s.id === DEFAULT_SIZE[who])!;
/** 寫死的公分數要乘多少：胸圍 84 的人是 1，娃娃小很多 */
export const scaleOf = (m: Measures): number => m.bust / 84;
/** 每一項可以填的範圍：成人的一半到將近兩倍，娃娃照自己的大小 */
export const rangeOf = (who: Who, id: string, k: MeasureId): [number, number] => {
  const v = sizeOf(who, id).m[k];
  const r = (x: number) => Math.round(x * 10) / 10;
  return [Math.max(0.5, r(v * 0.6)), r(v * 1.7)];
};

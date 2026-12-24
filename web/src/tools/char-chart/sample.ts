/** 還沒有角色時給人看的範例：六個內建的人放在三頁四象限，關係圖連好六條線 */
import { samplePhotoFile } from '@/core/figure/photo';
import { storeSampleImages } from '@/core/figure/store';
import { sameData } from '@/core/storage';
import { mix } from '@/core/vector/kit';
import { type ChartState, createCharacter, IMAGE_MAX_SIDE, initialState } from './model';
import { assets, chartNow, edit } from './store';

type Row = [name: string, person: string, color: string, spots: [number, number][]];
/** 位置是占半邊的比例，依三頁的順序 */
const ROWS: readonly Row[] = [
  [
    '羅恩',
    '王國的騎士',
    '#3a6fd8',
    [
      [0.5, -0.42],
      [-0.1, -0.62],
      [-0.62, 0.2],
    ],
  ],
  [
    '米菈',
    '見習法師',
    '#8a5bd1',
    [
      [0.62, 0.36],
      [0.5, 0.3],
      [0.1, -0.68],
    ],
  ],
  [
    '沈墨',
    '巷口的偵探',
    '#8a6a3c',
    [
      [0.24, 0.66],
      [-0.62, -0.34],
      [-0.4, -0.5],
    ],
  ],
  [
    '小夏',
    '轉學生',
    '#e8457a',
    [
      [-0.34, 0.5],
      [0.62, -0.44],
      [-0.12, 0.62],
    ],
  ],
  [
    '緋焰',
    '紅龍的後裔',
    '#e0532f',
    [
      [-0.62, -0.5],
      [-0.4, 0.58],
      [0.6, -0.36],
    ],
  ],
  [
    '葛雷',
    '喝醉的船長',
    '#2b9a66',
    [
      [-0.14, -0.66],
      [0.2, 0.66],
      [0.56, 0.4],
    ],
  ],
];
const LINKS: [from: number, to: number, legend: string][] = [
  [0, 1, 'l4'],
  [2, 3, 'l5'],
  [4, 0, 'l3'],
  [3, 1, 'l2'],
  [5, 4, 'l4'],
  [2, 5, 'l3'],
];

export const isFresh = (d: ChartState): boolean =>
  !d.characters.length && sameData(d, initialState());

export async function loadSample(): Promise<void> {
  const images = await storeSampleImages(
    assets,
    ROWS.map(([name, person, color]) =>
      samplePhotoFile(
        {
          width: 480,
          height: 480,
          back: mix(color, '#ffffff', 0.72),
          people: [{ person, view: 'bust', size: 0.94 }],
        },
        name,
      ),
    ),
    IMAGE_MAX_SIDE,
  );
  if (!isFresh(chartNow())) return;
  edit((d) => {
    const half = 400;
    const ids = ROWS.map(([name, , color, spots], i) => {
      const c = createCharacter(d.characters, { name, color, image: images[i] });
      d.characters.push(c);
      spots.forEach(([x, y], k) => {
        const page = d.pages[k];
        if (page) page.positions[c.id] = { x: x * half, y: y * half };
      });
      return c.id;
    });
    d.relation.links = LINKS.map(([a, b, legend]) => ({ from: ids[a]!, to: ids[b]!, legend }));
  });
}

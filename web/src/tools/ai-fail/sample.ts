/** 還沒放照片時給人看的範例：做了什麼就算不再是剛打開的樣子；範例是一張自己畫的「照片」加三個認錯的框 */
import { samplePhotoFile } from '@/core/figure/photo';
import { storeSampleImages } from '@/core/figure/store';
import { sameData } from '@/core/storage';
import { createBox, initialState, type MemeState } from './model';
import { applyPhoto, assets, edit, memeNow, useMeme } from './store';

export const isFresh = (d: MemeState): boolean => !d.photo && sameData(d, initialState());

export async function loadSample(): Promise<void> {
  const photo = samplePhotoFile(
    {
      width: 1200,
      height: 900,
      scene: 'tunnel',
      people: [
        { person: '紅龍的後裔', x: 0.34, foot: 1.2, size: 1.1 },
        { person: '迷路的小朋友', x: 0.73, foot: 1.1, size: 0.8 },
      ],
    },
    '範例照片',
  );
  const [ref] = await storeSampleImages(assets, [photo]);
  if (!ref || !isFresh(memeNow())) return;
  useMeme.beginGesture(); // 照片與字算一步
  applyPhoto(ref);
  edit((d) => {
    d.boxes = [
      {
        ...createBox({ x: 196, y: 96, width: 430, height: 780 }, 'b1'),
        label: '烤全雞 97%',
        color: '#7dff6a',
        fontSize: 52,
      },
      {
        ...createBox({ x: 700, y: 274, width: 350, height: 610 }, 'b2'),
        label: '幕後黑手 99%',
        color: '#ffd23d',
        fontSize: 52,
      },
    ];
  });
  useMeme.endGesture();
}

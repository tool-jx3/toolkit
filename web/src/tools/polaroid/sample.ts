/** 還沒放照片時給人看的範例：一張自己畫的「照片」加手寫的一句話 */
import { samplePhotoFile } from '@/core/figure/photo';
import { storeSampleImages } from '@/core/figure/store';
import { sameData } from '@/core/storage';
import { initialState, type PolaroidState } from './model';
import { applyPhoto, assets, docNow, edit, useDoc } from './store';

export const isFresh = (d: PolaroidState): boolean => !d.photo && sameData(d, initialState());

export async function loadSample(): Promise<void> {
  const photo = samplePhotoFile(
    {
      width: 1200,
      height: 1200,
      scene: 'platform',
      sceneX: 0.3,
      people: [
        { person: '大正的讀書人', x: 0.32, foot: 1.42, size: 1.24 },
        { person: '巷口的偵探', x: 0.7, foot: 1.46, size: 1.34 },
      ],
    },
    '範例照片',
  );
  const [ref] = await storeSampleImages(assets, [photo]);
  if (!ref || !isFresh(docNow())) return;
  useDoc.beginGesture(); // 照片與字算一步
  applyPhoto(ref);
  edit((d) => {
    d.caption.text = '末班車之前 10.31';
  });
  useDoc.endGesture();
}

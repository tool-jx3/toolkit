/** 還沒放照片時給人看的範例：一張自己畫的「監視器畫面」 */
import { samplePhotoFile } from '@/core/figure/photo';
import { storeSampleImages } from '@/core/figure/store';
import { sameData } from '@/core/storage';
import { initialState, type VhsState } from './model';
import { assets, docNow, setPhoto } from './store';

export const isFresh = (d: VhsState): boolean => !d.photo && sameData(d, initialState());

export async function loadSample(): Promise<void> {
  const photo = samplePhotoFile(
    {
      width: 1440,
      height: 1080,
      scene: 'ward',
      people: [{ person: '值夜班的醫師', x: 0.56, foot: 1.06, size: 0.86 }],
    },
    '範例照片',
  );
  const [ref] = await storeSampleImages(assets, [photo]);
  if (ref && isFresh(docNow())) setPhoto(ref);
}

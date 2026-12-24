/** 還沒放大圖時給人看的範例：一張 2560 × 1440 的場景，照預設切成 3 × 2 六塊 */
import { samplePhotoFile } from '@/core/figure/photo';
import { loadImageFile } from './actions';
import { splitNow } from './store';

export async function loadSample(notify: Parameters<typeof loadImageFile>[1]): Promise<void> {
  const file = await samplePhotoFile(
    {
      width: 2560,
      height: 1440,
      scene: 'alley',
      people: [
        { person: '霓虹街駭客', x: 0.36, foot: 1.02, size: 0.66 },
        { person: '巷子裡的拳師', x: 0.58, foot: 1.02, size: 0.66 },
      ],
    },
    '範例場景',
  );
  if (!splitNow().image) await loadImageFile([file], notify);
}

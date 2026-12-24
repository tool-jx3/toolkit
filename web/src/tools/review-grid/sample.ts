/** 還沒填格子時給人看的範例：九個自己編的劇本，圖是自己畫的場景與人 */
import { type PhotoSpec, samplePhotoFile } from '@/core/figure/photo';
import { storeSampleImages } from '@/core/figure/store';
import { sameData } from '@/core/storage';
import type { OpeningId } from '@/core/vector/openingIds';
import { DEFAULT_TAGS, IMAGE_MAX_SIDE, initialState, type ReviewState } from './model';
import { assets, edit, reviewNow } from './store';

type Row = [title: string, rule: string, scene: OpeningId, person: string, tags: number[]];
const ROWS: readonly Row[] = [
  ['末班車之後', 'CoC 7版', 'platform', '巷口的偵探', [1, 13]],
  ['守門人的天平', 'D&D 5e', 'scales', '王國的騎士', [9]],
  ['第十三層樓', 'CoC 7版', 'elevator', '轉學生', [7, 2]],
  ['煉金術師的遺囑', 'CoC 7版', 'lab', '見習法師', [8, 3]],
  ['霓虹雨', '電馭叛客', 'alley', '霓虹街駭客', [9, 0]],
  ['值夜班的人', 'CoC 7版', 'ward', '值夜班的醫師', [7]],
  ['藍調與謊言', 'CoC 7版', 'bar', '月下的吸血鬼', [6, 13]],
  ['沉船寶藏', 'D&D 5e', 'hold', '喝醉的船長', [4]],
  ['森林裡的泉水', 'D&D 5e', 'fountain', '森林的遊俠', [12, 5]],
];

export const isFresh = (d: ReviewState): boolean => sameData(d, initialState());

export async function loadSample(): Promise<void> {
  const photo = (scene: OpeningId, person: string, name: string) => {
    const spec: PhotoSpec = {
      width: 720,
      height: 720,
      scene,
      people: [{ person, foot: 1.62, size: 1.5 }],
    };
    return samplePhotoFile(spec, name);
  };
  const images = await storeSampleImages(
    assets,
    ROWS.map(([title, , scene, who]) => photo(scene, who, title)),
    IMAGE_MAX_SIDE,
  );
  if (!isFresh(reviewNow())) return;
  edit((d) => {
    ROWS.forEach(([title, rule, , , tags], i) => {
      const c = d.cells[i];
      if (c)
        Object.assign(c, { title, rule, image: images[i], tags: tags.map((t) => DEFAULT_TAGS[t]) });
    });
    d.profile.name = '今年跑的九團';
    d.profile.handle = '範例';
  });
}

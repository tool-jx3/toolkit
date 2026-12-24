/** 還沒有棋子時給人看的範例：六個內建的人，各一個棋子 */
import { samplePhotoFile } from '@/core/figure/photo';
import { storeSampleImages } from '@/core/figure/store';
import { sameData } from '@/core/storage';
import { type DocState, initialState } from './model';
import { addTokens, assets, docNow, selectToken } from './store';

const WHO = ['見習法師', '王國的騎士', '森林的遊俠', '夜間的司祭', '紅龍的後裔', '喝醉的船長'];

export const isFresh = (d: DocState): boolean => !d.tokens.length && sameData(d, initialState());

export async function loadSample(): Promise<void> {
  const refs = await storeSampleImages(
    assets,
    WHO.map((person) =>
      samplePhotoFile(
        { width: 900, height: 900, people: [{ person, view: 'bust', size: 0.8 }] },
        person,
      ),
    ),
  );
  if (!isFresh(docNow())) return;
  const ids = addTokens(refs.map((image, i) => ({ image, name: WHO[i] })));
  selectToken(ids[0] ?? null);
}

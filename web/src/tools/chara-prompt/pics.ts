/** 自己的參考圖的檔案：圖片庫、讀進畫面、裁一塊、打包（規格 3.9）。 */
import { useMemo } from 'react';
import { addImageFile, createAssetStore, useAssetBitmaps } from '@/core/assets';
import { downloadBytes, zipFiles } from '@/core/files';
import { canvasToBlob, cropImage, type Rect } from '@/core/image';
import { type Picture, pictureBlob } from '@/core/vector';
import { boardPicture, cardPicture, type Tile } from './layouts';
import { type CharaDoc, TOOL_ID } from './model';
import { givenNow, usedOf } from './prompt';
import { type Given, REF_ZH, type Ref, type RefKind } from './refs';
import { usePoseImage } from './stage';

export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: CharaDoc): string[] => d.refs.map((r) => r.image.id);
export const MAX_SIDE = 1600;

const refId = () => `r${crypto.randomUUID().slice(0, 12)}`;
/** 檔名是相機、下載器給的亂碼時不當名字 */
const nameOf = (file: string): string => {
  const base = file.replace(/\.[^.]*$/, '').trim();
  return /\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}/u.test(base)
    ? [...base].slice(0, 40).join('')
    : '';
};
export async function refFromFile(
  file: Blob,
  kind: RefKind,
  name = file instanceof File ? nameOf(file.name) : '',
): Promise<{ ref: Ref; persisted: boolean }> {
  const added = await addImageFile(assets, file, { maxSide: MAX_SIDE, name: name || '參考圖' });
  return {
    ref: { id: refId(), kind, image: added.ref, name, tags: '', note: '' },
    persisted: added.persisted,
  };
}
/** 從一張參考圖裁一塊，變成新的一張 */
export async function cutRef(
  from: Ref,
  bitmap: ImageBitmap,
  rect: Rect,
): Promise<{ ref: Ref; persisted: boolean }> {
  const blob = await canvasToBlob(cropImage(bitmap, rect), 'image/png');
  const made = await refFromFile(blob, from.kind, from.name);
  return { ...made, ref: { ...made.ref, tags: from.tags } };
}

/** 挑起來、現在的畫法用得到的：每一張的內容和拼好的圖 */
export function useBoard(d: CharaDoc): {
  list: { given: Given; tile: Tile }[];
  picture: () => Picture;
} {
  const { now, sheet, shot } = d;
  const given = useMemo(() => usedOf(givenNow(d), shot.aim), [d, shot.aim]);
  const { bitmaps } = useAssetBitmaps(
    assets,
    given.flatMap((g) => (g.ref ? [g.ref.image.id] : [])),
  );
  const pose = usePoseImage(
    shot,
    given.some((g) => g.kind === 'pose' && !g.ref),
  );
  return useMemo(() => {
    const list = given.map((g) => ({
      given: g,
      tile: ((): Tile => {
        if (g.ref) {
          const b = bitmaps.get(g.ref.image.id);
          return b ? { image: b, width: b.width, height: b.height } : null;
        }
        if (g.kind === 'pose')
          return pose && { image: pose.image, width: pose.image.width, height: pose.image.height };
        return { picture: cardPicture(now, sheet) };
      })(),
    }));
    return { list, picture: () => boardPicture(list) };
  }, [given, bitmaps, pose, now, sheet]);
}

/** 一張圖的檔案 */
export async function tileBlob(tile: Tile): Promise<Blob | null> {
  if (!tile) return null;
  const pic: Picture =
    'picture' in tile
      ? tile.picture
      : {
          width: tile.width,
          height: tile.height,
          items: [{ type: 'image', source: tile.image, x: 0, y: 0, w: tile.width, h: tile.height }],
        };
  return (await pictureBlob(pic, 'png')).blob;
}
/** 編好號的圖和提示詞打包下載。回傳少了幾張 */
export async function downloadGiven(
  list: readonly { given: Given; tile: Tile }[],
  prompt: string,
  name: string,
): Promise<number> {
  const files: { name: string; data: Uint8Array | string; level?: 0 }[] = [
    { name: '提示詞.txt', data: prompt },
  ];
  let lost = 0;
  for (const [i, { given, tile }] of list.entries()) {
    const blob = await tileBlob(tile);
    if (blob)
      files.push({
        name: `${i + 1}-${REF_ZH[given.kind]}.png`,
        data: new Uint8Array(await blob.arrayBuffer()),
        level: 0,
      });
    else lost++;
  }
  downloadBytes(zipFiles(files), name, 'application/zip');
  return lost;
}

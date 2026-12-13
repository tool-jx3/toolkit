/**
 * 加圖的流程（讀檔 → 存進資產庫 → 寫進版面）。都登記在這一頁的 pageImageSaves（存專案檔、匯出 PNG 前會等）。
 */
import { splitImageFiles } from '@/core/assets';
import { formatBytes } from '@/core/files';
import { regionPixels } from '@/core/image';
import { pageImageSaves } from '@/core/storage';
import { addImageItems } from './actions';
import { harmoniesFromPixels } from './autoPalette';
import { addPhoto, addRawImage, assets, ImageReadError } from './images';
import type { ImageRef } from './model';
import { docNow, edit } from './store';
import { mapFieldFor } from './zipPlan';

export interface AddImagesResult {
  added: number;
  apng: number;
  failed: string[];
  notImages: number;
  notPersisted: boolean;
  full: boolean;
}

/** 加入圖片部件（at：放開的位置，格） */
export function addImagesFromFiles(
  files: readonly File[],
  at?: { x: number; y: number },
): Promise<AddImagesResult> {
  return pageImageSaves().track(
    (async () => {
      const { images, others } = await splitImageFiles(files);
      const refs: ImageRef[] = [];
      const failed: string[] = [];
      let notPersisted = false;
      for (const f of images) {
        try {
          const r = await addRawImage(f);
          refs.push(r.ref);
          if (!r.persisted) notPersisted = true;
        } catch (e) {
          failed.push(e instanceof ImageReadError ? e.fileName || f.name : f.name);
        }
      }
      const added = refs.length ? addImageItems(refs, at) : 0;
      return {
        added,
        apng: refs.slice(0, added).filter((r) => r.apng).length,
        failed,
        notImages: others.length,
        notPersisted,
        full: added < refs.length,
      };
    })(),
  );
}

/** 從前景圖抽三組配色 */
async function harmoniesOf(ref: ImageRef) {
  const bmp = await assets.bitmap(ref.id);
  if (!bmp) return [];
  const px = regionPixels(bmp, bmp, { x: 0, y: 0, width: bmp.width, height: bmp.height }, 96);
  return harmoniesFromPixels(px);
}

export interface PhotoResult {
  persisted: boolean;
  compressed: boolean;
  /** 壓縮前後的大小（顯示用） */
  from: string;
  to: string;
  harmonies: number;
}

/** 背景或前景的照片（自動壓到 1 MB 以下）；前景另外抽三組配色 */
export function setPhoto(which: 'bg' | 'fg', file: File): Promise<PhotoResult> {
  return pageImageSaves().track(
    (async () => {
      const r = await addPhoto(file);
      const harmonies = which === 'fg' ? await harmoniesOf(r.ref).catch(() => []) : [];
      edit((d) => {
        if (which === 'bg') {
          d.room.bgPhoto = r.ref;
          d.room.bgMode = 'photo';
        } else {
          d.room.fgPhoto = r.ref;
          d.harmonies = harmonies;
        }
      });
      return {
        persisted: r.persisted,
        compressed: r.compressed,
        from: formatBytes(r.originalBytes),
        to: formatBytes(r.ref.bytes),
        harmonies: harmonies.length,
      };
    })(),
  );
}

export function clearPhoto(which: 'bg' | 'fg'): void {
  edit((d) => {
    if (which === 'bg') {
      d.room.bgPhoto = null;
      d.room.bgMode = 'solid';
    } else {
      d.room.fgPhoto = null;
      d.harmonies = [];
    }
  });
}

/**
 * 探索地圖場景的地圖（原樣保留；匯出時才壓縮，規格 F118）：打開這個場景，盤面換成寬 36 格、高照圖片比例。
 */
export function setMapImage(file: File): Promise<{ persisted: boolean }> {
  return pageImageSaves().track(
    (async () => {
      const r = await addRawImage(file);
      edit((d) => {
        d.mapScene.image = r.ref;
        d.mapScene.enabled = true;
        Object.assign(d.mapScene, mapFieldFor(r.ref));
      });
      return { persisted: r.persisted };
    })(),
  );
}

/** 地圖窗的圖放進探索地圖場景（同上） */
export function mapSceneFromSlot(itemId: string): boolean {
  const it = docNow().items.find((x) => x.id === itemId);
  if (it?.kind !== 'mapSlot' || !it.image) return false;
  const ref = it.image;
  edit((d) => {
    d.mapScene.image = ref;
    d.mapScene.enabled = true;
    Object.assign(d.mapScene, mapFieldFor(ref));
  });
  return true;
}

export function clearMapImage(): void {
  edit((d) => {
    d.mapScene.image = null;
  });
}

/** 地圖窗、拍立得的圖（原樣保留） */
export function setSlotImage(itemId: string, file: File): Promise<{ persisted: boolean }> {
  return pageImageSaves().track(
    (async () => {
      const r = await addRawImage(file);
      edit((d) => {
        const it = d.items.find((x) => x.id === itemId);
        if (it && (it.kind === 'mapSlot' || it.kind === 'polaroid')) it.image = r.ref;
      });
      return { persisted: r.persisted };
    })(),
  );
}

/** 圖片部件換一張圖（挖洞的結果拿掉） */
export function replaceItemImage(itemId: string, file: File): Promise<{ persisted: boolean }> {
  return pageImageSaves().track(
    (async () => {
      const r = await addRawImage(file);
      edit((d) => {
        const it = d.items.find((x) => x.id === itemId);
        if (it?.kind === 'image') {
          it.image = r.ref;
          it.edited = null;
        }
      });
      return { persisted: r.persisted };
    })(),
  );
}

/** 現在的前景圖重新抽配色（開舊的專案檔、原作的作業檔沒有配色時） */
export async function refreshHarmonies(): Promise<void> {
  const fg = docNow().room.fgPhoto;
  if (!fg) return;
  const h = await harmoniesOf(fg).catch(() => []);
  if (!h.length) return;
  patchHarmonies(fg.id, h);
}

function patchHarmonies(fgId: string, h: Awaited<ReturnType<typeof harmoniesOf>>) {
  if (docNow().room.fgPhoto?.id !== fgId) return;
  edit((d) => {
    d.harmonies = h;
  });
}

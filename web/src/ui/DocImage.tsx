/**
 * 一份文件的工具放圖片（2026-12-23，線索板、紙立牌、新聞畫面、招團貼）：一個放圖的欄位（縮小、存進資產庫、換掉、拿掉）
 * 與專案檔夾帶圖片的接法（`docAssets`）。
 */
import { useEffect } from 'react';
import {
  type AssetImageRef,
  type AssetStore,
  addImageFile,
  importAssetFiles,
  referencedAssetIds,
} from '@/core/assets';
import type { ProjectBinary } from '@/core/storage';
import { asInt, asRecord, asText, type DocTool } from '@/core/storage';
import type { LibraryTab } from './ArtLibraryButton';
import { Button } from './Button';
import { AssetCutout } from './CutoutButton';
import { ImageDrop } from './ImageDrop';
import { useToast } from './Toast';

/** 讀回的圖片參照（看不懂＝沒有圖） */
export function asImageRef(v: unknown): AssetImageRef | null {
  const r = asRecord(v);
  return typeof r.id === 'string' && r.id
    ? {
        ...(r as unknown as AssetImageRef),
        id: r.id.slice(0, 80),
        name: asText(r.name, '圖片', 200),
        width: asInt(r.width, 1, 1, 20000),
        height: asInt(r.height, 1, 1, 20000),
      }
    : null;
}

export function DocImage({
  assets,
  value,
  onChange,
  maxSide = 1600,
  label = '拖放或貼上圖片',
  library,
  cutout,
}: {
  assets: AssetStore;
  value: AssetImageRef | null;
  onChange: (v: AssetImageRef | null) => void;
  maxSide?: number;
  label?: string;
  /** 多一顆「從素材庫選」；值是先開哪一類（見 FileDrop 的 library） */
  library?: LibraryTab;
  /** 沒去背的圖多一顆「去背」（立繪、徽章、貼紙這種去過背才好看的欄位給） */
  cutout?: boolean;
}) {
  const toast = useToast();
  const place = async (file: File | undefined) => {
    if (!file) return;
    try {
      const added = await addImageFile(assets, file, { maxSide });
      onChange(added.ref);
      if (!added.persisted)
        toast({ title: '這張圖沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
    } catch {
      toast({ title: `讀不了「${file.name}」`, tone: 'danger' });
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <ImageDrop
        label={label}
        library={library}
        hint={`長邊超過 ${maxSide} px 會縮小。`}
        compact
        onFiles={(files) => place(files[0])}
      />
      {value ? (
        <div className="flex items-center gap-2 text-sm">
          <span className="min-w-0 flex-1 truncate">
            {value.name || '圖片'}（{value.width} × {value.height}）
          </span>
          {cutout ? (
            <AssetCutout assets={assets} image={value} onDone={(file) => void place(file)} />
          ) : null}
          <Button size="sm" onClick={() => onChange(null)}>
            拿掉
          </Button>
        </div>
      ) : null}
    </div>
  );
}

type Ids<D> = (d: D) => (string | null | undefined)[];

/** DocToolShell 的 getFiles／beforeLoad：專案檔夾帶用到的圖 */
export function docAssets<D extends object>(tool: DocTool<D>, assets: AssetStore, ids: Ids<D>) {
  const used = (d: D) => ids(d).filter((x): x is string => !!x);
  return {
    getFiles: async (): Promise<ProjectBinary[]> => {
      const list = used(tool.now());
      return list.length ? assets.exportFiles(list) : [];
    },
    beforeLoad: async (next: D, files: Map<string, Uint8Array>): Promise<void> => {
      await importAssetFiles(assets, files.entries());
      for (const id of used(next))
        if (!(await assets.get(id))) throw new Error('專案檔裡少了用到的圖片。');
    },
  };
}

/** 開頁一陣子後清掉沒人用的圖（復原紀錄裡用到的留著） */
export function useAssetCleanup<D extends object>(
  tool: DocTool<D>,
  assets: AssetStore,
  ids: Ids<D>,
): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在開頁時做一次
  useEffect(() => {
    const t = setTimeout(() => {
      void assets.gcStale(referencedAssetIds(tool.store, ids)).catch(() => undefined);
    }, 5000);
    return () => clearTimeout(t);
  }, []);
}

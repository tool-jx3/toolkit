/**
 * 「從素材庫選」按鈕：打開本站的素材庫，選一張、選顏色，變成一個圖檔交給工具。
 * 放圖的欄位用 `FileDrop`／`ImageDrop`／`DocImage` 的 `library` 就好；沒有拖放區的地方才自己放這顆。
 * 素材庫本身（圖的清單、小圖、剪紙的畫法）按了才下載，頁面不會變大。
 */
import { Images } from 'lucide-react';
import { type ComponentType, useRef, useState } from 'react';
import type { ArtLibraryProps } from './ArtLibrary';
import { Button } from './Button';
import { useToast } from './Toast';

/** 去背物品、照片與景、古典版畫、剪紙、小圖案、手繪、像素圖示、Y2K */
export type LibraryTab = 'item' | 'photo' | 'print' | 'cut' | 'motif' | 'drawn' | 'pixel' | 'y2k';

export function ArtLibraryButton({
  onFile,
  first = 'item',
  multiple,
  disabled,
  label = '從素材庫選',
}: {
  onFile: (file: File) => void;
  /** 先開哪一類 */
  first?: LibraryTab;
  /** 選完不關，可以接著選下一張 */
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  const toast = useToast();
  const [Library, setLibrary] = useState<ComponentType<ArtLibraryProps> | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const show = async () => {
    if (!Library) {
      setBusy(true);
      try {
        const m = await import('./ArtLibrary');
        setLibrary(() => m.ArtLibrary);
      } catch {
        toast({ title: '沒有打開素材庫', tone: 'danger' });
        return;
      } finally {
        setBusy(false);
      }
    }
    setOpen(true);
  };
  return (
    <>
      <Button
        ref={button}
        size="sm"
        icon={<Images />}
        loading={busy}
        disabled={disabled}
        onClick={() => void show()}
      >
        {label}
      </Button>
      {Library && open ? (
        <Library
          first={first}
          multiple={multiple}
          onFile={onFile}
          onClose={() => setOpen(false)}
          returnFocus={button.current}
        />
      ) : null}
    </>
  );
}

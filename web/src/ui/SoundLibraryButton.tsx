/**
 * 「從聲音庫選」按鈕（2026-12-25）：本站自己合成的配樂、短曲、環境音、音效，選一個變成 MP3 檔交給工具。
 * `FileDrop`／`AudioDrop` 收聲音時自動有（只收人聲的欄位給 `sounds={false}`）。聲音庫按了才下載。
 */
import { Library } from 'lucide-react';
import { type ComponentType, useRef, useState } from 'react';
import { Button } from './Button';
import type { SoundLibraryProps } from './SoundLibrary';
import { useToast } from './Toast';

/** 配樂、短曲、環境音、音效 */
export type SoundTab = 'bgm' | 'jingle' | 'ambience' | 'effect';

export function SoundLibraryButton({
  onFile,
  first = 'bgm',
  multiple,
  disabled,
  label = '從聲音庫選',
}: {
  onFile: (file: File) => void;
  /** 先開哪一類 */
  first?: SoundTab;
  /** 選完不關，可以接著選下一個 */
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  const toast = useToast();
  const [Sounds, setSounds] = useState<ComponentType<SoundLibraryProps> | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const show = async () => {
    if (!Sounds) {
      setBusy(true);
      try {
        const m = await import('./SoundLibrary');
        setSounds(() => m.SoundLibrary);
      } catch {
        toast({ title: '沒有打開聲音庫', tone: 'danger' });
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
        icon={<Library />}
        loading={busy}
        disabled={disabled}
        onClick={() => void show()}
      >
        {label}
      </Button>
      {Sounds && open ? (
        <Sounds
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

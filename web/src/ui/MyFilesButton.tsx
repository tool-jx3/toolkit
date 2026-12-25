/**
 * 「我的聲音」「剛才的日誌」「我的動作」「我的 3D 模型」按鈕（2026-12-25）：在任何工具放過、做好的檔案，直接拿來用。
 * 還沒有收過時不出現。`FileDrop` 收聲音、動作、3D 模型時自動有；日誌的欄位給 `mineFiles="log"`。對話框按了才下載。
 */
import { Box, FileAudio, PersonStanding, Puzzle, ScrollText } from 'lucide-react';
import { type ComponentType, type ReactNode, useRef, useState } from 'react';
import { type FileKind, useFilesState } from '@/core/mine/shelf';
import { Button } from './Button';
import type { MyFilesProps } from './MyFiles';
import { useToast } from './Toast';

const LOOK: Record<FileKind, { label: string; icon: ReactNode }> = {
  sound: { label: '我的聲音', icon: <FileAudio /> },
  log: { label: '剛才的日誌', icon: <ScrollText /> },
  motion: { label: '我的動作', icon: <PersonStanding /> },
  model: { label: '我的 3D 模型', icon: <Box /> },
  puzzle: { label: '我的謎題', icon: <Puzzle /> },
};

export interface MyFilesButtonProps {
  kind: FileKind;
  /** 選了一份（日誌可能有好幾個檔，其他都是一個） */
  onFiles: (files: File[]) => void;
  /** 同 <input accept>：不能用的格式不列 */
  accept?: string;
  /** 選完不關，可以接著選下一個 */
  multiple?: boolean;
  disabled?: boolean;
}

export function MyFilesButton(props: MyFilesButtonProps) {
  const n = useFilesState().n[props.kind];
  /* 在對話框裡刪到一個不剩時，對話框還要留著 */
  const [had, setHad] = useState(n > 0);
  if (n > 0 && !had) setHad(true);
  return had ? <Opener {...props} shown={n > 0} /> : null;
}

function Opener({
  kind,
  onFiles,
  accept,
  multiple,
  disabled,
  shown,
}: MyFilesButtonProps & { shown: boolean }) {
  const toast = useToast();
  const { label, icon } = LOOK[kind];
  const [Files, setFiles] = useState<ComponentType<MyFilesProps> | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const show = async () => {
    if (!Files) {
      setBusy(true);
      try {
        const m = await import('./MyFiles');
        setFiles(() => m.MyFiles);
      } catch {
        toast({ title: `沒有打開「${label}」`, tone: 'danger' });
        return;
      } finally {
        setBusy(false);
      }
    }
    setOpen(true);
  };
  return (
    <>
      {shown ? (
        <Button
          ref={button}
          size="sm"
          icon={icon}
          loading={busy}
          disabled={disabled}
          onClick={() => void show()}
        >
          {label}
        </Button>
      ) : null}
      {Files && open ? (
        <Files
          kind={kind}
          title={label}
          accept={accept}
          multiple={multiple}
          onFiles={onFiles}
          onClose={() => setOpen(false)}
          returnFocus={button.current}
        />
      ) : null}
    </>
  );
}

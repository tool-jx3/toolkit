/**
 * 「我的圖」按鈕（2026-12-24）：在任何工具放過的圖、做好的成品，直接拿來用。還沒有收過圖時不出現。
 * `FileDrop`／`ImageDrop`／`DocImage` 收圖片時自動有；沒有拖放區的地方才自己放這顆。對話框按了才下載。
 */
import { History } from 'lucide-react';
import { type ComponentType, useRef, useState } from 'react';
import { usePicsState } from '@/core/mine/shelf';
import { Button, IconButton } from './Button';
import type { MyPicsProps } from './MyPics';
import { useToast } from './Toast';

interface MyPicsButtonProps {
  onFile: (file: File) => void;
  /** 同 <input accept>：不能用的格式不列 */
  accept?: string;
  /** 選完不關，可以接著選下一張 */
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
  /** 只有圖示（工具列用）：文字變成提示 */
  iconOnly?: boolean;
}

export function MyPicsButton(props: MyPicsButtonProps) {
  const { n } = usePicsState();
  /* 在對話框裡刪到一張不剩時，對話框還要留著 */
  const [had, setHad] = useState(n > 0);
  if (n > 0 && !had) setHad(true);
  return had ? <Opener {...props} shown={n > 0} /> : null;
}

function Opener({
  onFile,
  accept,
  multiple,
  disabled,
  label = '我的圖',
  iconOnly,
  shown,
}: MyPicsButtonProps & { shown: boolean }) {
  const toast = useToast();
  const [Pics, setPics] = useState<ComponentType<MyPicsProps> | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const show = async () => {
    if (!Pics) {
      setBusy(true);
      try {
        const m = await import('./MyPics');
        setPics(() => m.MyPics);
      } catch {
        toast({ title: '沒有打開「我的圖」', tone: 'danger' });
        return;
      } finally {
        setBusy(false);
      }
    }
    setOpen(true);
  };
  return (
    <>
      {shown && iconOnly ? (
        <IconButton
          ref={button}
          size="sm"
          variant="ghost"
          icon={<History />}
          label={label}
          className="shrink-0"
          disabled={disabled || busy}
          onClick={() => void show()}
        />
      ) : shown ? (
        <Button
          ref={button}
          size="sm"
          icon={<History />}
          loading={busy}
          disabled={disabled}
          onClick={() => void show()}
        >
          {label}
        </Button>
      ) : null}
      {Pics && open ? (
        <Pics
          accept={accept}
          multiple={multiple}
          onFile={onFile}
          onClose={() => setOpen(false)}
          returnFocus={button.current}
        />
      ) : null}
    </>
  );
}

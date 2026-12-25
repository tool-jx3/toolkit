/** 按了才下載對話框的按鈕（帶入一團、我的隨機表、我的角色共用） */
import { type ComponentType, type ReactNode, useRef, useState } from 'react';
import { Button } from './Button';
import { useToast } from './Toast';

/** 對話框一定收得到的 */
export interface LazyDialogProps {
  title: string;
  onClose: () => void;
  returnFocus?: HTMLElement | null;
}
export function LazyPick<P extends object>({
  label,
  icon,
  load,
  disabled,
  ...rest
}: {
  label: string;
  icon: ReactNode;
  load: () => Promise<ComponentType<P & LazyDialogProps>>;
  disabled?: boolean;
  /** 給對話框的其他內容 */
  pass: P;
}) {
  const toast = useToast();
  const [View, setView] = useState<ComponentType<P & LazyDialogProps> | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const show = async () => {
    if (!View) {
      setBusy(true);
      try {
        const v = await load();
        setView(() => v);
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
      <Button
        ref={button}
        size="sm"
        className="self-start"
        icon={icon}
        loading={busy}
        disabled={disabled}
        onClick={() => void show()}
      >
        {label}
      </Button>
      {View && open ? (
        <View
          {...rest.pass}
          title={label}
          onClose={() => setOpen(false)}
          returnFocus={button.current}
        />
      ) : null}
    </>
  );
}

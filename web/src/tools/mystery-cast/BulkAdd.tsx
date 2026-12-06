/**
 * 「貼上清單」：一次加好幾個角色或玩家（規格 F13、F17）。按鈕打開對話框，一行一個，按「加入 N 個」。
 */
import { type ReactNode, useRef, useState } from 'react';
import { Button, Dialog, DialogClose, Field, TextArea } from '@/ui';
import { S } from './strings';

export interface BulkAddButtonProps {
  label: string;
  icon: ReactNode;
  title: string;
  lead: string;
  placeholder: string;
  /** 這段文字會加入幾個（還沒扣上限） */
  count: (text: string) => number;
  /** 還能加幾個 */
  room: number;
  /** 加入，回傳實際加了幾個 */
  onAdd: (text: string) => number;
  disabled?: boolean;
}

export function BulkAddButton({
  label,
  icon,
  title,
  lead,
  placeholder,
  count,
  room,
  onAdd,
  disabled,
}: BulkAddButtonProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const n = count(text);
  const take = Math.min(n, Math.max(0, room));
  return (
    <>
      <Button
        ref={trigger}
        size="sm"
        variant="secondary"
        icon={icon}
        onClick={() => setOpen(true)}
        disabled={disabled}
      >
        {label}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setText('');
        }}
        title={title}
        description={lead}
        returnFocus={trigger.current}
        footer={
          <>
            <DialogClose>{S.bulk.cancel}</DialogClose>
            <Button
              variant="primary"
              disabled={!take}
              onClick={() => {
                onAdd(text);
                setOpen(false);
                setText('');
              }}
            >
              {S.bulk.add(take)}
            </Button>
          </>
        }
      >
        <Field label={S.bulk.field} hint={n > room ? S.bulk.over(Math.max(0, room)) : undefined}>
          <TextArea
            rows={8}
            value={text}
            placeholder={placeholder}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
      </Dialog>
    </>
  );
}

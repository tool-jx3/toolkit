/** 「檢查年代」的對話框（由 EraCheckButton 用到才載入） */
import { useState } from 'react';
import { CheckPanel } from '@/tools/era-check/CheckPanel';
import { Dialog } from './Dialog';
import type { LazyDialogProps } from './LazyPick';

export function EraCheckDialog({
  title,
  text,
  onClose,
  returnFocus,
}: LazyDialogProps & { text: () => string }) {
  const [all] = useState(text);
  return (
    <Dialog
      title={title}
      description="找出那一年還沒有的東西。只查有收錄的，不會改劇本。"
      placement="right"
      size="sm"
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      returnFocus={returnFocus ?? null}
    >
      <CheckPanel text={all} />
    </Dialog>
  );
}

/** 「帶入魔法少女」的對話框（由 MagicPickButton 用到才載入） */
import { useState } from 'react';
import { type MagicLook, readMagic } from '@/core/magic';
import { charmName } from '@/core/vector/charms';
import { getTool } from '@/registry';
import { Dialog } from './Dialog';
import type { LazyDialogProps } from './LazyPick';
import { useToast } from './Toast';

export interface MagicPick {
  /** 自己的工具 id：自己的不列 */
  tool: string;
  /** 會帶什麼過來（對話框的說明） */
  fills: string;
  onPick: (m: MagicLook) => void;
}
export function MagicPicker({
  title,
  tool,
  fills,
  onPick,
  onClose,
  returnFocus,
}: MagicPick & LazyDialogProps) {
  const toast = useToast();
  const [all] = useState(() => readMagic(tool));
  return (
    <Dialog
      title={title}
      description={`在別的魔法少女工具做好的設定。會帶：${fills}。`}
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      returnFocus={returnFocus ?? null}
    >
      {all.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="my-magic">
          {all.map((m) => {
            const name = m.name || m.title || getTool(m.tool)?.name || '';
            return (
              <li key={m.id}>
                <button
                  type="button"
                  aria-label={`用「${name}」（${getTool(m.tool)?.name}）`}
                  onClick={() => {
                    onPick(m);
                    toast({ title: `「${name}」的設定拿過來了`, tone: 'success', replace: true });
                    onClose();
                  }}
                  className="focus-visible:focus-ring flex w-full min-w-0 items-center gap-2.5 rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-left hover:bg-surface-3"
                >
                  <span aria-hidden className="flex shrink-0">
                    {[m.main, m.sub, m.hairColor].filter(Boolean).map((c, i) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: 兩個顏色可能一樣
                        key={i}
                        className="-ml-2 size-6 rounded-full border-2 border-surface-2 first:ml-0"
                        style={{ background: c }}
                      />
                    ))}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm">{name}</span>
                    <span className="truncate text-xs text-muted">
                      {[
                        m.charm ? charmName(m.charm) : '',
                        m.name ? m.title : '',
                        getTool(m.tool)?.name,
                      ]
                        .filter(Boolean)
                        .join('・')}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">
          還沒有。先在
          {['magical-girl', 'magic-outfit']
            .filter((t) => t !== tool)
            .map((t) => getTool(t)?.name)
            .join('、')}
          做一位，這裡就會有。
        </p>
      )}
    </Dialog>
  );
}

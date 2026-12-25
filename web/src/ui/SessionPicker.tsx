/** 「帶入一團」的對話框（由 SessionPickButton 用到才載入）：紀錄簿與行事曆的團，還沒跑的排前面 */
import { useMemo, useState } from 'react';
import { readSessions, type Session, whenText } from '@/core/sessions/book';
import { getTool, hrefToToolId } from '@/registry';
import { Button } from './Button';
import { Dialog } from './Dialog';
import type { LazyDialogProps } from './LazyPick';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

export interface SessionPick {
  /** 會換掉哪些欄位（對話框的說明） */
  fills: string;
  onPick: (s: Session) => void;
  /** 選完不關，可以接著選下一團 */
  multiple?: boolean;
}
const SOURCES = ['session-calendar', 'session-log'] as const;
const allOf = (s: Session): string =>
  [s.title, s.system, s.gm, ...s.players.flatMap((p) => [p.pl, p.pc])].join(' ').toLowerCase();

export function SessionPicker({
  title,
  fills,
  multiple,
  onPick,
  onClose,
  returnFocus,
}: SessionPick & LazyDialogProps) {
  const toast = useToast();
  const [all, setAll] = useState(() => readSessions());
  const [find, setFind] = useState('');
  const shown = useMemo(() => {
    const words = find.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((s) => words.every((w) => allOf(s).includes(w)));
  }, [all, find]);
  return (
    <Dialog
      title={title}
      description={`從跑團紀錄簿、團期行事曆挑一團。會填：${fills}；按「復原」可以回到原本的。`}
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      returnFocus={returnFocus ?? null}
    >
      {all.length ? (
        <div className="flex min-w-0 flex-col gap-3">
          {all.length > 6 ? (
            <TextInput
              type="search"
              aria-label="找一團"
              placeholder="劇本、系統、主持人、玩家"
              value={find}
              onChange={(e) => setFind(e.target.value)}
            />
          ) : null}
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="sessions">
            {shown.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPick(s);
                    toast({ title: `帶入「${s.title}」了`, tone: 'success' });
                    if (!multiple) onClose();
                  }}
                  className="focus-visible:focus-ring flex w-full min-w-0 flex-col rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-left hover:bg-surface-3"
                >
                  <span className="w-full truncate text-sm">{s.title}</span>
                  <span className="w-full truncate text-xs text-muted">
                    {[whenText(s), s.system, s.gm && `主持：${s.gm}`, s.status]
                      .filter(Boolean)
                      .join('・')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {shown.length ? null : (
            <p className="m-0 py-6 text-center text-sm text-muted">沒有符合的團。</p>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 py-6 text-center text-sm text-muted">
          <p className="m-0">
            這個瀏覽器裡還沒有團。先在
            {SOURCES.map((id, i) => (
              <span key={id}>
                {i ? '或' : ''}
                <a href={hrefToToolId(id)} target="_blank" rel="noreferrer">
                  {getTool(id)?.name}
                </a>
              </span>
            ))}
            記一團，再回來按「重新找」。
          </p>
          <Button size="sm" onClick={() => setAll(readSessions())}>
            重新找
          </Button>
        </div>
      )}
    </Dialog>
  );
}

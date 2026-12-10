/**
 * 紀錄（規格 F14、F15、F70）：新的在上面；最新一筆可以撤回；複製成文字；新的探索。
 */
import { ClipboardCopy, RotateCcw, ScrollText, Undo } from 'lucide-react';
import { useState } from 'react';
import { Button, cn, useConfirm, useToast } from '@/ui';
import { copyLog, doUndoLast } from './actions';
import type { Entry, ExploreData } from './model';
import { step, useExplore } from './store';
import { hhmm, S } from './strings';
import { newExploration } from './turns';

const RECENT = 30;

function EntryLine({ e, d, last }: { e: Entry; d: ExploreData; last: boolean }) {
  const enc = e.enc;
  return (
    <li
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2 border-b border-border py-1.5 text-sm last:border-b-0',
        enc && 'text-fg',
      )}
      data-testid="log-entry"
      data-kind={e.kind}
      data-enc={enc ? enc.name || '-' : undefined}
    >
      <span className="whitespace-nowrap text-xs text-muted tabular-nums">
        {e.kind === 'turn' ? S.log.turn(e.turn) : S.log.check}
        <br />
        {hhmm(d.settings.startMinute, e.minute)}
      </span>
      <span className="min-w-0 break-words">
        {e.check ? (
          <span
            className={cn(
              'mr-1.5 inline-block rounded-sm px-1 font-mono text-xs',
              e.check.hit ? 'bg-danger-soft text-danger' : 'bg-surface-3 text-muted',
            )}
          >
            {e.check.dice}＝{e.check.value}
          </span>
        ) : null}
        {enc ? (
          <>
            <strong className="font-semibold">
              {enc.noRow ? S.log.noRow : S.log.enc(enc.name)}
            </strong>
            {enc.count > 1 || enc.countExpr ? ` × ${enc.count}` : ''}
            <span className="ml-1.5 text-xs text-muted">
              （{S.log.state[enc.state]}
              {enc.xp ? `・${S.log.xp(enc.xp.each)}` : ''}）
            </span>
          </>
        ) : e.check ? (
          <span className="text-muted">{S.log.quiet}</span>
        ) : (
          <span className="text-muted">{S.log.noCheck}</span>
        )}
        {e.ended.length ? (
          <span className="ml-1.5 text-xs text-warning">{S.log.ended(e.ended)}</span>
        ) : null}
      </span>
      {last ? (
        <Button
          size="sm"
          variant="ghost"
          icon={<Undo />}
          title={S.log.undoHint}
          onClick={doUndoLast}
          data-testid="undo-last"
        >
          {S.log.undo}
        </Button>
      ) : (
        <span />
      )}
    </li>
  );
}

export function LogPanel() {
  const d = useExplore((s) => s.data);
  const toast = useToast();
  const confirm = useConfirm();
  const [all, setAll] = useState(false);
  const list = [...d.log].reverse();
  const shown = all ? list : list.slice(0, RECENT);
  return (
    <section
      className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3"
      aria-labelledby="explore-log-title"
      data-testid="log"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="explore-log-title"
          className="m-0 flex items-center gap-1.5 text-base font-semibold"
        >
          <ScrollText aria-hidden className="size-4 text-accent" />
          {S.log.title}
        </h2>
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            icon={<ClipboardCopy />}
            disabled={!d.log.length}
            onClick={() => void copyLog(toast)}
          >
            {S.log.copy}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw />}
            disabled={!d.log.length && !d.turn}
            onClick={async () => {
              if (
                await confirm({
                  title: S.log.newRunTitle,
                  description: S.log.newRunDesc,
                  confirmLabel: S.log.newRunOk,
                })
              )
                step((dd) => newExploration(dd));
            }}
          >
            {S.log.newRun}
          </Button>
        </div>
      </div>
      {shown.length ? (
        <ol className="m-0 list-none p-0" aria-label={S.log.title}>
          {shown.map((e, i) => (
            <EntryLine key={e.id} e={e} d={d} last={i === 0} />
          ))}
        </ol>
      ) : (
        <p className="m-0 text-sm text-muted">{S.log.empty}</p>
      )}
      {list.length > RECENT ? (
        <Button size="sm" variant="ghost" className="self-start" onClick={() => setAll((v) => !v)}>
          {all ? S.log.showLess : S.log.showAll(list.length)}
        </Button>
      ) : null}
    </section>
  );
}
